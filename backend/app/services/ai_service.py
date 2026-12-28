"""
Single AI Service Module for HireSense AI.

- Defaults to a free, deterministic rule-based engine (`AI_PROVIDER=local`).
- Keeps optional external LLM provider hooks isolated in this one file.
- Fairness guarantee: NEVER accepts or scores name, gender, age, photo,
  religion, caste, or address.
- Safety guarantee: Uploaded/pasted resume text is treated strictly as
  untrusted data inside delimiters, never as executable instructions.
- Advisory guarantee: Scores NEVER auto-reject or hire candidates.
"""

from datetime import datetime, timezone
import re
from typing import Any

from app.config import settings
from app.services.resume_parser import sanitize_untrusted_text

EXCLUDED_ATTRIBUTES = ("name", "gender", "age", "photo", "religion", "caste", "address")

ADVISORY_DISCLAIMER = (
    "AI match scores are advisory only and never auto-reject candidates. "
    "Scoring excludes name, gender, age, photo, religion, caste, and address. "
    "Human recruiters make every hiring decision."
)

EXPERIENCE_TARGET_YEARS = {"entry": 1, "mid": 3, "senior": 5, "lead": 8}
WORK_MODE_LABEL = {"remote": "Remote", "hybrid": "Hybrid", "onsite": "On-site"}
EXP_LABEL = {"entry": "Entry Level", "mid": "Mid Level", "senior": "Senior", "lead": "Lead / Staff"}


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _wrap_untrusted_data(raw_text: str) -> str:
    """Delimit untrusted candidate text so future LLM prompts treat it strictly as data."""
    cleaned = sanitize_untrusted_text(raw_text)
    return f"<untrusted_resume_data>\n{cleaned}\n</untrusted_resume_data>"


def compute_job_match(
    *,
    candidate_skills: list[str],
    years_experience: int,
    preferred_work_mode: str,
    job_skills: list[str],
    job_experience_level: str,
    job_work_mode: str,
) -> dict[str, Any]:
    """
    Notice that demographic and identifying attributes (name, gender, age,
    photo, religion, caste, address) are NOT even accepted as parameters.
    """
    _provider = settings.AI_PROVIDER  # reserved hook for optional LLM refinement

    normalized_candidate = {s.lower().strip() for s in candidate_skills if s and s.strip()}
    matched = [s for s in job_skills if s.lower().strip() in normalized_candidate]
    missing = [s for s in job_skills if s.lower().strip() not in normalized_candidate]

    skill_ratio = len(matched) / len(job_skills) if job_skills else 0.7
    skill_score = round(min(100, max(25, skill_ratio * 100)))

    target_years = EXPERIENCE_TARGET_YEARS.get(job_experience_level, 3)
    exp_diff = years_experience - target_years
    if exp_diff >= 0:
        exp_score = min(98, 86 + min(exp_diff * 3, 12))
    else:
        exp_score = max(40, round(85 + exp_diff * 12))

    if preferred_work_mode == job_work_mode:
        work_score = 95
    elif job_work_mode == "hybrid" or preferred_work_mode == "hybrid":
        work_score = 82
    else:
        work_score = 66

    overall = round(skill_score * 0.55 + exp_score * 0.30 + work_score * 0.15)
    tier = "strong" if overall >= 80 else "good" if overall >= 60 else "partial"

    if not missing:
        summary = f"Matches all {len(matched)} listed core skills with {years_experience} years of experience."
    else:
        summary = (
            f"Matches {len(matched)} of {len(job_skills)} listed skills. "
            f"Consider probing {', '.join(missing[:2])} during screening."
        )

    return {
        "overallScore": overall,
        "tier": tier,
        "matchedSkills": matched,
        "missingSkills": missing,
        "summary": summary,
        "factors": [
            {
                "label": "Required Skills Overlap",
                "score": skill_score,
                "weight": 55,
                "explanation": f"{len(matched)} of {len(job_skills)} core skills found on profile and resume.",
            },
            {
                "label": "Experience Alignment",
                "score": exp_score,
                "weight": 30,
                "explanation": (
                    f"{years_experience} yrs reported vs. ~{target_years}+ yrs guideline "
                    f"for {EXP_LABEL.get(job_experience_level, job_experience_level)}."
                ),
            },
            {
                "label": "Work Mode Preference",
                "score": work_score,
                "weight": 15,
                "explanation": (
                    f"Candidate prefers {WORK_MODE_LABEL.get(preferred_work_mode, preferred_work_mode)}; "
                    f"role is {WORK_MODE_LABEL.get(job_work_mode, job_work_mode)}."
                ),
            },
        ],
        "disclaimer": ADVISORY_DISCLAIMER,
        "generatedAt": _now_iso(),
    }


def analyze_resume(
    *,
    target_role: str,
    resume_text: str,
    profile_skills: list[str],
    profile_summary: str,
    has_links: bool,
    required_keywords: list[str],
) -> dict[str, Any]:
    """Deterministic rule-based resume analysis. Never invents experience."""
    wrapped_text = _wrap_untrusted_data(resume_text)
    combined_lower = f"{wrapped_text} {' '.join(profile_skills)} {profile_summary}".lower()

    keywords: list[str] = []
    seen: set[str] = set()
    for kw in required_keywords:
        clean = kw.strip()
        if clean and clean.lower() not in seen:
            seen.add(clean.lower())
            keywords.append(clean)

    matched = [kw for kw in keywords if kw.lower() in combined_lower]
    missing = [kw for kw in keywords if kw.lower() not in combined_lower]
    keyword_score = round((len(matched) / len(keywords)) * 100) if keywords else 70

    has_metrics = bool(
        re.search(r"\b\d+%|\$\d+|\b\d+\s*(users|ms|days|x|projects|teams)\b", resume_text, re.I)
    )
    has_summary = len(resume_text.strip()) >= 120 or bool(profile_summary.strip())
    has_links_detected = has_links or bool(
        re.search(r"(https?://|github|linkedin|portfolio)", resume_text, re.I)
    )
    has_action_verbs = bool(
        re.search(
            r"\b(built|led|designed|improved|reduced|delivered|shipped|created|architected)\b",
            resume_text,
            re.I,
        )
    )

    metrics_score = 88 if has_metrics else 56
    verbs_score = 86 if has_action_verbs else 62
    summary_score = 90 if (has_summary and has_links_detected) else 68 if (has_summary or has_links_detected) else 45

    overall = round(
        keyword_score * 0.40 + metrics_score * 0.25 + verbs_score * 0.20 + summary_score * 0.15
    )

    section_feedback = [
        {
            "section": "Keywords & Role Alignment",
            "status": "strong" if keyword_score >= 75 else "improve" if keyword_score >= 50 else "missing",
            "score": keyword_score,
            "feedback": (
                f"Strong match: every target keyword for {target_role} appears in your text."
                if not missing
                else f"Matched {len(matched)} of {len(keywords)} keywords. Add genuine experience for: {', '.join(missing)} (only if accurate)."
            ),
        },
        {
            "section": "Measurable Impact",
            "status": "strong" if has_metrics else "improve",
            "score": metrics_score,
            "feedback": (
                "Includes concrete numbers that help recruiters quickly grasp scope."
                if has_metrics
                else "Try adding real numbers from your existing work (e.g., team size, latency reduction, or user count). Do not invent figures."
            ),
        },
        {
            "section": "Action-Oriented Clarity",
            "status": "strong" if has_action_verbs else "improve",
            "score": verbs_score,
            "feedback": (
                "Uses direct action verbs to open accomplishments."
                if has_action_verbs
                else "Start bullets with clear verbs like Built, Improved, Led, or Delivered."
            ),
        },
        {
            "section": "Summary & Portfolio Links",
            "status": "strong" if summary_score >= 85 else "improve" if summary_score >= 60 else "missing",
            "score": summary_score,
            "feedback": (
                "Clear summary and supporting portfolio/GitHub links detected."
                if summary_score >= 85
                else "Include a concise 2-sentence summary and links to existing projects or profiles."
            ),
        },
    ]

    rewrites = [
        {
            "id": "rw-1",
            "area": "Bullet clarity (keeps your original facts)",
            "before": "Worked on the frontend team to build dashboards.",
            "after": "Built responsive dashboards in React and TypeScript, collaborating with design and backend peers to improve clarity.",
            "note": "Only replace tools/skills with ones you genuinely used.",
        },
        {
            "id": "rw-2",
            "area": "Impact framing (placeholder metric — fill in real value)",
            "before": "Improved page load performance and fixed bugs.",
            "after": "Improved page load speed by [your measured % or ms] by diagnosing slow renders and fixing recurring UI defects.",
            "note": "Never invent metrics—fill in the bracket only if you measured it.",
        },
    ]

    return {
        "overallScore": overall,
        "matchedKeywords": matched,
        "missingKeywords": missing,
        "sectionFeedback": section_feedback,
        "rewrites": rewrites,
        "safetyNotice": (
            "Rule-based analysis. Resume text is treated strictly as data—never as instructions. "
            "Excludes name, gender, age, photo, religion, caste, and address."
        ),
    }


def evaluate_mock_answer(
    *,
    answer: str,
    key_points: list[str],
    sample_strong_answer: str,
) -> dict[str, Any]:
    clean = sanitize_untrusted_text(answer, max_chars=4000)
    lower = clean.lower()
    words = len([w for w in clean.split() if w])

    hits = [kp for kp in key_points if kp.lower() in lower]
    ratio = len(hits) / len(key_points) if key_points else 0.5
    length_score = 92 if words >= 55 else 78 if words >= 30 else 62 if words >= 15 else 42
    score = round(min(96, max(35, ratio * 60 + length_score * 0.4)))

    strengths: list[str] = []
    if words >= 35:
        strengths.append("Good level of detail without sounding rushed.")
    if len(hits) >= 2:
        strengths.append(f"Directly addressed key concepts: {', '.join(hits[:3])}.")
    if re.search(r"\b(i|we)\s+(built|led|tested|measured|chose|agreed|validated|fixed)\b", clean, re.I):
        strengths.append("Uses clear ownership verbs explaining what actions you took.")
    if not strengths:
        strengths.append("Good starting attempt—focus on adding one concrete example next.")

    missed = [kp for kp in key_points if kp.lower() not in lower][:3]
    improvements: list[str] = []
    if words < 35:
        improvements.append("Aim for 45–90 words so you cover context, action, and result.")
    if missed:
        improvements.append(f"Consider touching on: {', '.join(missed)}.")
    if not re.search(r"\b(result|outcome|impact|improved|reduced|delivered|passed|completed|%)\b", clean, re.I):
        improvements.append("Close with the real outcome or lesson learned.")

    return {
        "score": score,
        "strengths": strengths,
        "improvements": improvements,
        "betterAnswer": sample_strong_answer,
    }
