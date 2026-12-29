"""Idempotent seed script for HireSense AI."""

from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.database import SessionLocal
from app.models import (
    Application,
    ApplicationStageHistory,
    CandidateProfile,
    Interview,
    Job,
    JobSkill,
    MockInterviewQuestion,
    Quiz,
    QuizQuestion,
    RecruiterNote,
    RecruiterProfile,
    Resume,
    User,
)
from app.services.ai_service import compute_job_match
from sqlalchemy import select

QUIZ_COMPANIES_SEED = [
    (
        "tcs",
        "TCS",
        "TCS-Style Practice Set",
        "Timed numerical, logical, verbal, and programming fundamentals modeled on typical IT campus assessments.",
        15,
        10,
        ["Aptitude", "Reasoning", "Verbal", "Technical"],
    ),
    (
        "infosys",
        "Infosys",
        "Infosys-Style Practice Set",
        "Analytical reasoning, quantitative word problems, reading precision, and SQL/OOP fundamentals.",
        15,
        10,
        ["Aptitude", "Reasoning", "Verbal", "Technical"],
    ),
    (
        "wipro",
        "Wipro",
        "Wipro-Style Practice Set",
        "Balanced speed drills covering ratios, seating/series logic, grammar usage, and core CS concepts.",
        15,
        10,
        ["Aptitude", "Reasoning", "Verbal", "Technical"],
    ),
    (
        "zoho",
        "Zoho",
        "Zoho-Style Practice Set",
        "Problem-solving oriented aptitude, tricky code output reasoning, clear writing, and data structure basics.",
        18,
        10,
        ["Aptitude", "Reasoning", "Verbal", "Technical"],
    ),
]


def _sync_job_skills(db: Session, job: Job) -> None:
    existing = {
        s.skill_name.lower()
        for s in db.scalars(select(JobSkill).where(JobSkill.job_id == job.id)).all()
    }
    for skill in job.skills or []:
        cleaned = str(skill).strip()
        if cleaned and cleaned.lower() not in existing:
            db.add(JobSkill(job_id=job.id, skill_name=cleaned[:120]))
            existing.add(cleaned.lower())


def _ensure_recruiter_profiles(db: Session) -> None:
    existing_users = {
        rp.user_id for rp in db.scalars(select(RecruiterProfile)).all()
    }
    for user in db.scalars(select(User).where(User.role == "recruiter")).all():
        if user.id not in existing_users:
            db.add(
                RecruiterProfile(
                    user_id=user.id,
                    company_name=user.company or "",
                    title=user.title or "",
                    phone="",
                )
            )


def _dt(iso: str) -> datetime:
    return datetime.fromisoformat(iso.replace("Z", "+00:00")).astimezone(timezone.utc)


def seed_quiz_and_mock_banks(db: Session) -> None:
    for qid, name, full_name, desc, dur, qcount, sections in QUIZ_COMPANIES_SEED:
        if not db.get(Quiz, qid):
            db.add(
                Quiz(
                    id=qid,
                    name=name,
                    full_name=full_name,
                    description=desc,
                    duration_minutes=dur,
                    question_count=qcount,
                    sections=sections,
                )
            )
    db.flush()

    if not db.get(QuizQuestion, "tcs-1"):
        quiz_rows = [
            # TCS (10 original)
            ("tcs-1", "tcs", "Aptitude", "Percentages & Profit", "A laptop is marked at $800 and sold after two successive discounts of 10% and 5%. What is the final selling price?", ["$680", "$684", "$690", "$700"], 1, "After 10% off: $800 × 0.90 = $720. After 5% off: $720 × 0.95 = $684."),
            ("tcs-2", "tcs", "Aptitude", "Time & Work", "Ananya can complete a report in 12 days and Ben can complete it in 18 days. Working together, how many days will they take?", ["6.5 days", "7.2 days", "8 days", "9 days"], 1, "Combined rate = 1/12 + 1/18 = 5/36 per day. Total time = 36/5 = 7.2 days."),
            ("tcs-3", "tcs", "Aptitude", "Speed & Distance", "A shuttle travels 180 km at 60 km/h and returns along the same route at 45 km/h. What is the average speed for the round trip?", ["51.4 km/h", "52.5 km/h", "54.0 km/h", "50.0 km/h"], 0, "Average speed = (2 × 60 × 45) / (60 + 45) = 5400 / 105 ≈ 51.43 km/h."),
            ("tcs-4", "tcs", "Reasoning", "Number Series", "Find the next number in the sequence: 3, 7, 15, 31, 63, ?", ["95", "125", "127", "131"], 2, "Each term follows (previous × 2) + 1: 63 × 2 + 1 = 127."),
            ("tcs-5", "tcs", "Reasoning", "Blood Relations", 'Pointing to a photograph, Rhea says, "He is the only son of my mother’s father." How is the person related to Rhea?', ["Brother", "Maternal uncle", "Cousin", "Father"], 1, "Rhea’s mother’s father is her maternal grandfather. His only son is her maternal uncle."),
            ("tcs-6", "tcs", "Verbal", "Subject-Verb Agreement", "Choose the grammatically correct sentence.", ["Neither the manager nor the analysts were notified.", "Neither the manager nor the analysts was notified.", "Neither the manager nor the analysts has notified.", "Neither the manager nor the analysts is being notified yesterday."], 0, 'With "neither...nor", the verb agrees with the nearest subject ("analysts", plural -> "were").'),
            ("tcs-7", "tcs", "Verbal", "Vocabulary in Context", 'Select the word closest in meaning to "PRAGMATIC".', ["Idealistic", "Practical", "Ambiguous", "Hasty"], 1, "Pragmatic means dealing with things sensibly and realistically, i.e., practical."),
            ("tcs-8", "tcs", "Technical", "Time Complexity", "What is the worst-case time complexity of binary search on a sorted array of n elements?", ["O(1)", "O(log n)", "O(n)", "O(n log n)"], 1, "Binary search halves the search range at every step, yielding O(log n) worst-case time."),
            ("tcs-9", "tcs", "Technical", "SQL Basics", "Which SQL clause filters grouped rows AFTER aggregation?", ["WHERE", "GROUP BY", "HAVING", "ORDER BY"], 2, "WHERE filters individual rows before grouping; HAVING filters aggregated groups."),
            ("tcs-10", "tcs", "Technical", "Data Structures", "Which data structure follows the First-In, First-Out (FIFO) principle?", ["Stack", "Queue", "Binary Heap", "Graph"], 1, "A queue removes elements in the exact order they were inserted (FIFO)."),
            # Infosys (10 original)
            ("inf-1", "infosys", "Aptitude", "Ratios & Mixtures", "Two numbers are in the ratio 3:5. If 9 is subtracted from each, the new ratio is 12:23. What is the smaller number?", ["27", "33", "45", "55"], 1, "(3x−9)/(5x−9)=12/23 → 9x=99 → x=11. Smaller number = 33."),
            ("inf-2", "infosys", "Aptitude", "Probability", "A bag holds 4 blue, 3 green, and 5 red tokens. If one token is drawn at random, what is the probability it is NOT red?", ["5/12", "7/12", "1/3", "3/4"], 1, "Non-red tokens = 7 out of 12 total, so probability = 7/12."),
            ("inf-3", "infosys", "Aptitude", "Simple & Compound Interest", "What is the compound interest on $1,000 at 10% per annum for 2 years, compounded annually?", ["$200", "$205", "$210", "$220"], 2, "Amount = 1000 × 1.1² = $1,210. Compound interest = $210."),
            ("inf-4", "infosys", "Reasoning", "Syllogisms", "All APIs are services. Some services are cached. Which conclusion definitely follows?", ["All APIs are cached.", "Some cached items are APIs.", "All services are APIs.", "None of these definitely follows."], 3, "Cached services may not overlap with APIs, so no conclusion is guaranteed."),
            ("inf-5", "infosys", "Reasoning", "Coding-Decoding", 'If each letter shifts forward by +2 positions (A→C, B→D), how is "NODE" coded?', ["PQFG", "PQEG", "MPFG", "OPFG"], 0, "N+2=P, O+2=Q, D+2=F, E+2=G → PQFG."),
            ("inf-6", "infosys", "Verbal", "Sentence Improvement", 'Best replacement: "She suggested [to revise] the deployment checklist."', ["revising", "revise", "to revising", "having revise"], 0, 'The verb "suggest" takes a gerund ("suggested revising").'),
            ("inf-7", "infosys", "Verbal", "Antonyms", 'Choose the word most opposite in meaning to "CONCISE".', ["Brief", "Verbose", "Accurate", "Coherent"], 1, "Concise means brief and clear; verbose means overly wordy."),
            ("inf-8", "infosys", "Technical", "OOP Concepts", "Which OOP principle hides internal object state and exposes only controlled methods?", ["Inheritance", "Polymorphism", "Encapsulation", "Overloading"], 2, "Encapsulation restricts direct access to internal state."),
            ("inf-9", "infosys", "Technical", "Database Normalization", "No repeating groups and every non-key attribute depends on the full primary key. Which normal form?", ["1NF only", "2NF", "BCNF", "5NF"], 1, "Removing partial dependencies satisfies 2NF."),
            ("inf-10", "infosys", "Technical", "HTTP Status Codes", "Which HTTP status code indicates a newly created resource after a POST request?", ["200 OK", "201 Created", "204 No Content", "409 Conflict"], 1, "201 Created confirms a new resource was created."),
            # Wipro (10 original)
            ("wip-1", "wipro", "Aptitude", "Averages", "The average score of 5 candidates is 72. When a sixth score is added, the average rises to 75. What was the sixth score?", ["85", "88", "90", "92"], 2, "450 − 360 = 90."),
            ("wip-2", "wipro", "Aptitude", "Permutations", "In how many distinct ways can 4 different books be arranged on a shelf?", ["12", "16", "24", "32"], 2, "4! = 24 arrangements."),
            ("wip-3", "wipro", "Aptitude", "Ratios", "A project budget of $9,000 is divided among Design, Build, and QA in the ratio 2:4:3. How much does QA receive?", ["$2,000", "$3,000", "$3,600", "$4,000"], 1, "9 parts total ($1,000 each). QA gets 3 × $1,000 = $3,000."),
            ("wip-4", "wipro", "Reasoning", "Directions", "Arun walks 4 km north, then turns right and walks 3 km east. How far is he from his starting point?", ["5 km", "6 km", "7 km", "4.5 km"], 0, "√(4² + 3²) = 5 km."),
            ("wip-5", "wipro", "Reasoning", "Linear Arrangement", "Five desks A, B, C, D, E are in a row. C is in the middle. A is to the immediate left of C, and E is at the far right. Which desk is at the far left?", ["B or D", "A", "D only", "B only"], 0, "Positions: [?, A, C, ?, E]. Either B or D can be first."),
            ("wip-6", "wipro", "Verbal", "Prepositions", '"The release was delayed ___ a critical security patch."', ["due to", "because", "despite of", "in spite"], 0, '"Due to" precedes a noun phrase.'),
            ("wip-7", "wipro", "Verbal", "Active/Passive Clarity", "Which option expresses the idea most clearly and concisely?", ["The report was completed by the team on Friday.", "The team completed the report on Friday.", "Completion of the report was done on Friday by the team.", "On Friday it was the report that got completed by the team."], 1, "Active voice is direct and concise."),
            ("wip-8", "wipro", "Technical", "Networking", "Which protocol translates domain names into IP addresses?", ["HTTP", "FTP", "DNS", "SMTP"], 2, "DNS resolves domain names to IP addresses."),
            ("wip-9", "wipro", "Technical", "Git Basics", "Which Git command creates a new commit undoing an earlier commit without rewriting shared history?", ["git reset --hard", "git revert", "git rebase -i", "git clean -fd"], 1, "git revert adds an inverse commit safely."),
            ("wip-10", "wipro", "Technical", "Operating Systems", "Which condition is NOT one of the four Coffman conditions for a deadlock?", ["Mutual Exclusion", "Hold and Wait", "Preemption Allowed", "Circular Wait"], 2, "Deadlock requires NO preemption."),
            # Zoho (10 original)
            ("zoh-1", "zoho", "Aptitude", "Number Properties", "What is the remainder when 7^100 is divided by 4?", ["0", "1", "2", "3"], 1, "7 ≡ -1 (mod 4), so (-1)^100 = 1 (mod 4)."),
            ("zoh-2", "zoho", "Aptitude", "Work & Efficiency", "Machine A fills a tank in 6 hours, and a leak drains it in 12 hours. With both active, how long to fill an empty tank?", ["8 hours", "10 hours", "12 hours", "18 hours"], 2, "Net rate = 1/6 − 1/12 = 1/12 tank/hr → 12 hours."),
            ("zoh-3", "zoho", "Aptitude", "Clocks", "What is the smaller angle between hour and minute hands at 3:30?", ["60°", "75°", "80°", "90°"], 1, "180° − 105° = 75°."),
            ("zoh-4", "zoho", "Reasoning", "Pattern Logic", "In a pattern: 2→6, 3→12, 4→20, 5→30. What does 7 map to?", ["42", "49", "56", "64"], 2, "n × (n + 1): 7 × 8 = 56."),
            ("zoh-5", "zoho", "Reasoning", "Puzzles", "9 identical-looking coins, one heavier. Minimum balance weighings to guarantee finding it?", ["1", "2", "3", "4"], 1, "Split 3-3-3; weighing 1 isolates the heavy trio, weighing 2 isolates the coin."),
            ("zoh-6", "zoho", "Verbal", "Precision Writing", "Choose the sentence with no redundancy.", ["Please return back the signed contract.", "We held a brief meeting at 10 AM.", "The final end result exceeded targets.", "They collaborated together on the API."], 1, "Avoid redundant pairs like 'return back' or 'final end'."),
            ("zoh-7", "zoho", "Verbal", "Reading Inference", '"Automated checks surface signals quickly, yet context from human reviewers prevents costly false positives." What is implied?', ["Automated checks are useless.", "Human review complements automation for better decisions.", "Human reviewers are faster than computers.", "False positives never happen with automation."], 1, "Combining automation with human context yields better decisions."),
            ("zoh-8", "zoho", "Technical", "Code Output Tracing", "In Python: print([1, 2, 3] == [1, 2, 3], [1, 2, 3] is [1, 2, 3])", ["True True", "True False", "False True", "False False"], 1, "== checks value equality (True); 'is' checks identity (False)."),
            ("zoh-9", "zoho", "Technical", "Hash Maps", "Average-case lookup time complexity of a well-sized hash map?", ["O(1)", "O(log n)", "O(n)", "O(n²)"], 0, "Hashing provides O(1) average lookup."),
            ("zoh-10", "zoho", "Technical", "Algorithms", "Which approach solves overlapping subproblems efficiently by storing intermediate results?", ["Brute Force", "Dynamic Programming", "Bubble Sort", "Random Sampling"], 1, "Dynamic programming caches subproblem solutions."),
        ]
        for qid, comp, sec, topic, prompt, opts, cidx, expl in quiz_rows:
            db.add(
                QuizQuestion(
                    id=qid,
                    company_id=comp,
                    section=sec,
                    topic=topic,
                    prompt=prompt,
                    options=opts,
                    correct_index=cidx,
                    explanation=expl,
                )
            )

    if not db.get(MockInterviewQuestion, "mq-1"):
        mocks = [
            ("mq-1", "Behavioral", "Tell me about a time you resolved a technical disagreement with a teammate or designer without slowing down delivery.", ["situation", "listen", "data", "trade-off", "outcome", "team"], "In a dashboard redesign, our designer wanted a multi-panel drawer while I worried about mobile layout complexity. I built a quick prototype comparing both options and tested keyboard navigation with two teammates. We agreed on a progressive disclosure modal on mobile and kept the side panel on desktop, hitting our deadline and improving task completion by 18%."),
            ("mq-2", "Frontend", "How do you approach accessibility and state handling when building a complex search-and-filter interface in React?", ["aria", "keyboard", "label", "debounce", "loading", "error", "empty"], "I start with semantic HTML controls, explicit labels, and clear focus states. I debounce keyword inputs so API calls stay calm, persist key filters in URL parameters, and render distinct loading skeletons, empty-state recovery actions, and accessible error alerts."),
            ("mq-3", "Backend", "How would you design a safe resume upload endpoint supporting PDF and DOCX files up to 5 MB?", ["size", "type", "mime", "validate", "storage", "auth", "sanitize"], "I authenticate the caller and check role ownership first, validate extension and magic bytes/MIME type, enforce a 5 MB cap, store files outside the public web root under random UUID filenames, and treat extracted text strictly as untrusted data."),
            ("mq-4", "System Design", "How would you prevent race conditions when two recruiters move the same candidate card on a Kanban pipeline at the same time?", ["transaction", "version", "optimistic", "lock", "conflict", "audit", "idempotent"], "I would use optimistic concurrency control with a version token checked in the UPDATE statement. If zero rows match, return 409 Conflict with the latest state so updates never silently overwrite each other, and record every change in an append-only history table."),
            ("mq-5", "Problem Solving", "A production page suddenly feels sluggish after adding a chart and filter table. Walk through how you diagnose and fix it.", ["measure", "profile", "network", "render", "memo", "paginate", "verify"], "I measure first using DevTools Performance and Network panels to isolate slow API queries, excessive re-renders, or large DOM size, then fix the root cause (pagination, memoization, indexing, lazy loading) and re-measure to verify."),
        ]
        for mid, cat, prompt, kps, ans in mocks:
            db.add(MockInterviewQuestion(id=mid, category=cat, prompt=prompt, key_points=kps, sample_strong_answer=ans))


def seed_database(db: Session) -> None:
    seed_quiz_and_mock_banks(db)

    if db.get(User, "user-cand-1"):
        _ensure_recruiter_profiles(db)
        for job in db.scalars(select(Job)).all():
            _sync_job_skills(db, job)
        db.commit()
        return

    cand = User(
        id="user-cand-1",
        email="maya.patel@demo.hiresense.ai",
        password_hash=hash_password("DemoPass123!"),
        name="Maya Patel",
        role="candidate",
        title="Senior Frontend Engineer",
        avatar_initials="MP",
        created_at=_dt("2026-09-12T09:00:00Z"),
    )
    rec = User(
        id="user-rec-1",
        email="alex.chen@demo.hiresense.ai",
        password_hash=hash_password("DemoPass123!"),
        name="Alex Chen",
        role="recruiter",
        title="Lead Technical Recruiter",
        company="Northstar Systems",
        avatar_initials="AC",
        created_at=_dt("2026-06-04T09:00:00Z"),
    )
    db.add_all([cand, rec])
    db.flush()

    res1 = Resume(
        id="res-1",
        candidate_id=cand.id,
        original_file_name="Maya_Patel_Senior_Frontend_2026.pdf",
        stored_file_name="seed-maya-frontend.pdf",
        file_type="pdf",
        file_size_bytes=248320,
        extracted_text="Senior Frontend Engineer with 6 years building accessible React and TypeScript web applications, Tailwind CSS design systems, REST APIs, and Testing Library.",
        parsed_summary="Senior Frontend Engineer with 6 years building accessible React and TypeScript web applications, design systems, and data-heavy SaaS dashboards.",
        extracted_skills=["React", "TypeScript", "Tailwind CSS", "Accessibility", "REST APIs", "Testing", "Node.js"],
        is_primary=True,
        parse_status="parsed",
        uploaded_at=_dt("2026-12-05T16:20:00Z"),
    )
    res2 = Resume(
        id="res-2",
        candidate_id=cand.id,
        original_file_name="Maya_Patel_FullStack_Archive.docx",
        stored_file_name="seed-maya-fullstack.docx",
        file_type="docx",
        file_size_bytes=184320,
        extracted_text="Full-stack summary highlighting Node.js API development, PostgreSQL schema design, GraphQL, and React frontend leadership.",
        parsed_summary="Full-stack summary highlighting earlier Node.js API development, PostgreSQL schema design, and React frontend leadership.",
        extracted_skills=["React", "TypeScript", "Node.js", "PostgreSQL", "GraphQL"],
        is_primary=False,
        parse_status="parsed",
        uploaded_at=_dt("2026-10-18T11:05:00Z"),
    )
    db.add_all([res1, res2])
    db.flush()

    db.add(
        CandidateProfile(
            id="prof-cand-1",
            user_id=cand.id,
            phone="+1 (415) 555-0194",
            location="San Francisco, CA",
            headline="Senior Frontend Engineer specializing in React, TypeScript & Design Systems",
            summary="Product-minded frontend engineer with 6 years of experience building calm, accessible B2B interfaces. Previously led the component library migration at Meadow Cloud.",
            years_experience=6,
            skills=["React", "TypeScript", "Tailwind CSS", "Accessibility", "REST APIs", "Testing", "Node.js", "GraphQL"],
            preferred_work_mode="hybrid",
            expected_salary=170000,
            portfolio_url="https://mayapatel.dev",
            linkedin_url="https://linkedin.com/in/maya-patel-demo",
            github_url="https://github.com/mayapatel-demo",
            experience=[
                {"id": "exp-1", "company": "Meadow Cloud", "role": "Senior Frontend Engineer", "period": "2023 – Present", "summary": "Led React analytics workspace and WCAG AA checks in CI."},
                {"id": "exp-2", "company": "Gridline Software", "role": "Frontend Engineer", "period": "2020 – 2023", "summary": "Built collaborative workflow tables and reusable form patterns."},
            ],
            education=[{"id": "edu-1", "institution": "University of California, Davis", "degree": "B.S. in Computer Science", "year": "2020"}],
            active_resume_id=res1.id,
        )
    )

    jobs = [
        Job(
            id="job-1", title="Senior Frontend Engineer", company="Northstar Systems", department="Engineering",
            location="San Francisco, CA", work_mode="hybrid", employment_type="full-time", experience_level="senior",
            salary_min=155000, salary_max=185000, currency="USD",
            summary="Lead architecture for our analytics workspace in React and TypeScript, keeping complex workflows fast and calm.",
            description="Northstar Systems builds collaborative planning tools used by over 4,000 product and finance teams. Own high-impact interfaces and shape our shared component system.",
            responsibilities=["Architect accessible React + TypeScript modules.", "Partner with designers on tokens and visualizations.", "Improve performance and automated test coverage."],
            requirements=["5+ years frontend development experience.", "Deep React, TypeScript, and CSS expertise.", "Track record shipping WCAG AA apps."],
            nice_to_have=["Recharts or D3 experience.", "Tailwind CSS and Vite tooling."],
            skills=["React", "TypeScript", "Tailwind CSS", "Accessibility", "REST APIs", "Testing"],
            status="open", posted_by=rec.id, closing_date="2027-01-31", posted_at=_dt("2026-12-08T10:00:00Z"),
        ),
        Job(
            id="job-2", title="Backend Engineer (Python / FastAPI)", company="Northstar Systems", department="Engineering",
            location="Austin, TX", work_mode="remote", employment_type="full-time", experience_level="mid",
            salary_min=130000, salary_max=160000, currency="USD",
            summary="Build resilient FastAPI services, background pipelines, and PostgreSQL data models.",
            description="Value clean API contracts, observability, and pragmatic architecture. Build FastAPI services serving real-time insights while ensuring privacy and reliability.",
            responsibilities=["Design REST endpoints in Python and FastAPI.", "Optimize PostgreSQL queries and migrations.", "Write API docs and integration tests."],
            requirements=["3+ years Python backend experience.", "Hands-on FastAPI, PostgreSQL, and Docker.", "Understanding of REST auth and security."],
            nice_to_have=["Redis caching and AWS.", "Structured logging."],
            skills=["Python", "FastAPI", "PostgreSQL", "Docker", "REST APIs", "Redis"],
            status="open", posted_by=rec.id, closing_date="2027-02-15", posted_at=_dt("2026-12-10T14:00:00Z"),
        ),
        Job(
            id="job-3", title="Product Designer, Design Systems", company="Northstar Systems", department="Design",
            location="New York, NY", work_mode="hybrid", employment_type="full-time", experience_level="senior",
            salary_min=145000, salary_max=172000, currency="USD",
            summary="Own visual clarity, component tokens, and interaction guidelines across candidate and recruiter views.",
            description="Join Product Design to shape a calm, trustworthy interface system translating user research into accessible components.",
            responsibilities=["Maintain Figma component library and tokens.", "Facilitate usability sessions.", "Document accessibility and spacing guidelines."],
            requirements=["4+ years B2B SaaS design systems.", "Strong workflow clarity portfolio.", "Fluency in Figma variables and WCAG contrast."],
            nice_to_have=["HTML, CSS, and React component API familiarity."],
            skills=["Figma", "Design Systems", "User Research", "Prototyping", "Accessibility"],
            status="open", posted_by=rec.id, closing_date="2027-01-25", posted_at=_dt("2026-12-12T08:30:00Z"),
        ),
        Job(
            id="job-4", title="Applied ML Engineer", company="Veridian Health Tech", department="Data & AI",
            location="Seattle, WA", work_mode="remote", employment_type="full-time", experience_level="senior",
            salary_min=165000, salary_max=205000, currency="USD",
            summary="Develop transparent, auditable ranking and extraction models that assist human reviewers.",
            description="Build human-in-the-loop NLP software where explainability matters as much as accuracy.",
            responsibilities=["Train and monitor extraction and matching pipelines.", "Run bias testing and score calibration."],
            requirements=["4+ years applied ML/NLP.", "Python, PyTorch, SQL, and evaluation methodology."],
            nice_to_have=["Model explainability experience."],
            skills=["Python", "Machine Learning", "NLP", "PyTorch", "SQL", "Evaluation"],
            status="open", posted_by=rec.id, closing_date="2027-02-20", posted_at=_dt("2026-12-14T11:15:00Z"),
        ),
        Job(
            id="job-5", title="Full-Stack Software Engineer", company="Cloudbridge Labs", department="Engineering",
            location="Boston, MA", work_mode="remote", employment_type="full-time", experience_level="mid",
            salary_min=125000, salary_max=152000, currency="USD",
            summary="Ship end-to-end features across React, Node.js, and PostgreSQL for deployment analytics.",
            description="Own features from schema design through responsive UI implementation in a supportive remote engineering culture.",
            responsibilities=["Build customer views in React and TypeScript.", "Develop Node.js/Python services backed by PostgreSQL."],
            requirements=["3+ years full-stack web experience.", "TypeScript, React, SQL, and Git workflows."],
            nice_to_have=["Tailwind CSS and GraphQL."],
            skills=["React", "TypeScript", "Node.js", "PostgreSQL", "Tailwind CSS", "GraphQL"],
            status="open", posted_by=rec.id, closing_date="2027-02-10", posted_at=_dt("2026-12-18T15:00:00Z"),
        ),
        Job(
            id="job-6", title="Staff Data Analyst", company="Harborline Financial", department="Analytics",
            location="Chicago, IL", work_mode="hybrid", employment_type="full-time", experience_level="lead",
            salary_min=140000, salary_max=168000, currency="USD",
            summary="Turn hiring, operations, and product funnel data into executive-ready narratives.",
            description="Define north-star metrics, spot bottlenecks across conversion funnels, and mentor analysts.",
            responsibilities=["Build semantic SQL models and dashboards.", "Design cohort analyses and experiments."],
            requirements=["6+ years product or business analytics.", "Expert SQL and Python or R."],
            nice_to_have=["Recruiting funnel analytics."],
            skills=["SQL", "Python", "Analytics", "Data Visualization", "Experimentation"],
            status="open", posted_by=rec.id, closing_date="2027-03-01", posted_at=_dt("2026-12-20T09:00:00Z"),
        ),
        Job(
            id="job-7", title="Frontend Engineering Intern", company="Northstar Systems", department="Engineering",
            location="Remote (US & Canada)", work_mode="remote", employment_type="internship", experience_level="entry",
            salary_min=58000, salary_max=68000, currency="USD",
            summary="12-week paid internship shipping accessible React components with dedicated mentorship.",
            description="Pair with senior engineers, attend design critiques, and ship real customer features.",
            responsibilities=["Implement responsive UI components.", "Fix accessibility and polish bugs."],
            requirements=["Foundational HTML, CSS, JavaScript, and React."],
            nice_to_have=["Coursework using TypeScript or Git."],
            skills=["React", "JavaScript", "HTML", "CSS", "TypeScript"],
            status="open", posted_by=rec.id, closing_date="2027-02-28", posted_at=_dt("2026-12-22T12:00:00Z"),
        ),
        Job(
            id="job-8", title="Technical Product Manager", company="Northstar Systems", department="Product",
            location="San Francisco, CA", work_mode="hybrid", employment_type="full-time", experience_level="senior",
            salary_min=158000, salary_max=192000, currency="USD",
            summary="Shape roadmap priorities for our recruiter workflow suite, balancing speed and transparency.",
            description="Currently paused while calibrating Q2 scope. Define clear specs alongside engineering and design.",
            responsibilities=["Own roadmap discovery and quarterly OKRs."],
            requirements=["5+ years managing B2B workflow products."],
            nice_to_have=["Explainable AI products."],
            skills=["Product Strategy", "SQL", "User Research", "Roadmapping", "Agile"],
            status="paused", posted_by=rec.id, posted_at=_dt("2026-11-28T10:00:00Z"),
        ),
    ]
    db.add_all(jobs)
    db.flush()
    for job in jobs:
        _sync_job_skills(db, job)
    _ensure_recruiter_profiles(db)
    db.flush()
    job_by_id = {j.id: j for j in jobs}

    seed_apps = [
        ("app-1", "job-1", cand.id, "Maya Patel", cand.email, "Senior Frontend Engineer specializing in React, TypeScript & Design Systems", "San Francisco, CA", 6, res1.id, res1.original_file_name, "I have spent the past three years architecting accessible React and TypeScript workspaces with Tailwind design tokens.", ["React", "TypeScript", "Tailwind CSS", "Accessibility", "REST APIs", "Testing"], "hybrid", "Interview", "2026-12-11T14:20:00Z"),
        ("app-2", "job-5", cand.id, "Maya Patel", cand.email, "Senior Frontend Engineer specializing in React, TypeScript & Design Systems", "San Francisco, CA", 6, res2.id, res2.original_file_name, "I regularly contribute Node.js and GraphQL API endpoints and enjoy owning features end to end.", ["React", "TypeScript", "Node.js", "Tailwind CSS", "GraphQL"], "hybrid", "Screening", "2026-12-19T17:10:00Z"),
        ("app-3", "job-1", "cand-2", "Daniel Okafor", "daniel.okafor@example.com", "Frontend Engineer — React, TypeScript & Performance", "Oakland, CA", 5, None, "Daniel_Okafor_Resume.pdf", "Built high-density financial dashboards; excited to contribute to accessible UI systems.", ["React", "TypeScript", "REST APIs", "Testing"], "hybrid", "Screening", "2026-12-13T10:05:00Z"),
        ("app-4", "job-1", "cand-3", "Lucas Meyer", "lucas.meyer@example.com", "UI Developer focused on Vue & JavaScript SPAs", "Denver, CO", 3, None, "Lucas_Meyer_CV.pdf", "Shipped customer portals in Vue.js and transitioning toward React and TypeScript.", ["REST APIs", "Tailwind CSS"], "remote", "Rejected", "2026-12-09T19:00:00Z"),
        ("app-5", "job-2", "cand-4", "Priya Nair", "priya.nair@example.com", "Backend Engineer | Python, FastAPI & PostgreSQL", "Austin, TX", 4, None, "Priya_Nair_Backend_2026.pdf", "Build production FastAPI microservices processing 2M+ daily events with PostgreSQL and Redis.", ["Python", "FastAPI", "PostgreSQL", "Docker", "REST APIs", "Redis"], "remote", "Offer", "2026-12-11T08:15:00Z"),
        ("app-6", "job-2", "cand-5", "Tomasz Kowalski", "tomasz.k@example.com", "Python Developer with Flask & SQL background", "Toronto, ON", 3, None, "Tomasz_Kowalski_Python.pdf", "Maintained Flask monoliths and migrated reporting queries to PostgreSQL.", ["Python", "PostgreSQL", "REST APIs"], "remote", "Applied", "2026-12-23T13:45:00Z"),
        ("app-7", "job-3", "cand-6", "Elena Alvarez", "elena.alvarez@example.com", "Senior Product Designer | Systems Thinking", "Brooklyn, NY", 6, None, "Elena_Alvarez_Portfolio_CV.pdf", "Built a multi-brand Figma token system and ran quarterly accessibility audits.", ["Figma", "Design Systems", "User Research", "Prototyping", "Accessibility"], "hybrid", "Interview", "2026-12-14T15:30:00Z"),
        ("app-8", "job-3", "cand-7", "Hannah Kim", "hannah.kim@example.com", "Product Designer focused on Consumer Mobile", "Jersey City, NJ", 3, None, "Hannah_Kim_Design.pdf", "Rapid prototyping and moderating user research sessions.", ["Figma", "User Research", "Prototyping"], "hybrid", "Applied", "2026-12-24T12:10:00Z"),
        ("app-9", "job-4", "cand-8", "Dr. Omar Farooq", "omar.farooq@example.com", "Applied ML Engineer — Explainable NLP", "Seattle, WA", 7, None, "Omar_Farooq_ML_2026.pdf", "Focused on calibrated document extraction pipelines with human override workflows.", ["Python", "Machine Learning", "NLP", "PyTorch", "Evaluation"], "remote", "Screening", "2026-12-21T10:00:00Z"),
        ("app-10", "job-6", "cand-9", "Rachel Lin", "rachel.lin@example.com", "Lead Product Analyst — Funnel Attribution", "Chicago, IL", 7, None, "Rachel_Lin_Analytics.pdf", "Build transparent SQL metric layers and self-serve funnel diagnostics.", ["SQL", "Analytics", "Data Visualization", "Experimentation"], "hybrid", "Applied", "2026-12-26T11:20:00Z"),
    ]

    # Create stub candidate user rows for non-demo seeded applicants so FK stays strict
    stub_users = {}
    for _, _, cid, cname, cemail, cheadline, _, _, _, _, _, _, _, _, _ in seed_apps:
        if cid != cand.id and cid not in stub_users:
            u = User(
                id=cid,
                email=cemail,
                password_hash=hash_password("SeededStubPass123!"),
                name=cname,
                role="candidate",
                title=cheadline,
                avatar_initials="".join(p[0] for p in cname.split()[:2]).upper(),
            )
            stub_users[cid] = u
            db.add(u)
    db.flush()

    for aid, jid, cid, cname, cemail, cheadline, cloc, yrs, rid, rname, cover, cskills, pref, stage, applied_iso in seed_apps:
        job = job_by_id[jid]
        ai_match = compute_job_match(
            candidate_skills=cskills,
            years_experience=yrs,
            preferred_work_mode=pref,
            job_skills=job.skills,
            job_experience_level=job.experience_level,
            job_work_mode=job.work_mode,
        )
        db.add(
            Application(
                id=aid,
                job_id=jid,
                candidate_id=cid,
                candidate_name=cname,
                candidate_email=cemail,
                candidate_headline=cheadline,
                candidate_location=cloc,
                years_experience=yrs,
                resume_id=rid,
                resume_file_name=rname,
                cover_note=cover,
                portfolio_url="https://mayapatel.dev" if cid == cand.id else None,
                stage=stage,
                ai_overall_score=ai_match["overallScore"],
                ai_tier=ai_match["tier"],
                ai_match_json=ai_match,
                decision_note="Unanimous positive panel feedback." if stage == "Offer" else None,
                decided_by="Alex Chen" if stage in {"Offer", "Rejected"} else None,
                decided_at=_dt("2026-12-26T18:00:00Z") if stage in {"Offer", "Rejected"} else None,
                applied_at=_dt(applied_iso),
            )
        )
        db.flush()
        db.add(
            ApplicationStageHistory(
                application_id=aid,
                stage="Applied",
                actor_id=cid,
                actor_name=cname,
                actor_role="candidate",
                note="Submitted application.",
                created_at=_dt(applied_iso),
            )
        )
        if stage != "Applied":
            db.add(
                ApplicationStageHistory(
                    application_id=aid,
                    stage=stage,
                    actor_id=rec.id,
                    actor_name=rec.name,
                    actor_role="recruiter",
                    note=f"Updated to {stage} by recruiter.",
                    created_at=_dt(applied_iso),
                )
            )

    db.add(
        RecruiterNote(
            application_id="app-1",
            author_id=rec.id,
            author_name=rec.name,
            content="Strong clarity in cover note and clean portfolio. Discuss design token governance in panel.",
            created_at=_dt("2026-12-14T11:15:00Z"),
        )
    )

    db.add_all(
        [
            Interview(
                id="int-1", application_id="app-1", job_id="job-1", job_title="Senior Frontend Engineer",
                company="Northstar Systems", candidate_id=cand.id, candidate_name="Maya Patel", candidate_email=cand.email,
                interviewer_name="Jordan Brooks", interviewer_title="Frontend Engineering Lead",
                scheduled_at=_dt("2026-12-30T17:30:00Z"), duration_minutes=60, format="video",
                location_or_link="Google Meet", meeting_link=None, round_name="Technical Architecture & Pairing",
                status="confirmed", notes="Focus on React composition, accessibility, and realistic API error handling.",
            ),
            Interview(
                id="int-2", application_id="app-7", job_id="job-3", job_title="Product Designer, Design Systems",
                company="Northstar Systems", candidate_id="cand-6", candidate_name="Elena Alvarez", candidate_email="elena.alvarez@example.com",
                interviewer_name="Samira Haddad", interviewer_title="Head of Design",
                scheduled_at=_dt("2026-12-31T16:00:00Z"), duration_minutes=45, format="video",
                location_or_link="Google Meet", meeting_link=None, round_name="Design Systems Critique",
                status="scheduled", notes="Walk through one token migration case study.",
            ),
            Interview(
                id="int-3", application_id="app-5", job_id="job-2", job_title="Backend Engineer (Python / FastAPI)",
                company="Northstar Systems", candidate_id="cand-4", candidate_name="Priya Nair", candidate_email="priya.nair@example.com",
                interviewer_name="Alex Chen", interviewer_title="Lead Technical Recruiter",
                scheduled_at=_dt("2026-12-24T18:00:00Z"), duration_minutes=30, format="phone",
                location_or_link="+1 (512) 555-0148", meeting_link=None, round_name="Recruiter Debrief & Offer Prep",
                status="completed", notes="Aligned on start date and remote stipend.",
            ),
            Interview(
                id="int-4", application_id="app-2", job_id="job-5", job_title="Full-Stack Software Engineer",
                company="Cloudbridge Labs", candidate_id=cand.id, candidate_name="Maya Patel", candidate_email=cand.email,
                interviewer_name="Nina Alvarez", interviewer_title="Engineering Manager",
                scheduled_at=_dt("2027-01-04T19:00:00Z"), duration_minutes=30, format="video",
                location_or_link="Google Meet", meeting_link=None, round_name="Hiring Manager Intro",
                status="scheduled", notes="Casual conversation about team scope and remote collaboration.",
            ),
        ]
    )

    db.commit()


if __name__ == "__main__":
    from app.database import Base, engine
    Base.metadata.create_all(bind=engine)
    session = SessionLocal()
    try:
        seed_database(session)
        print("Database seeded successfully.")
    finally:
        session.close()
