from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


UserRole = Literal["candidate", "recruiter"]
JobStatus = Literal["open", "paused", "closed"]
WorkMode = Literal["remote", "hybrid", "onsite"]
EmploymentType = Literal["full-time", "part-time", "contract", "internship"]
ExperienceLevel = Literal["entry", "mid", "senior", "lead"]
PipelineStage = Literal["Applied", "Screening", "Interview", "Offer", "Rejected"]
InterviewFormat = Literal["video", "phone", "onsite"]
InterviewStatus = Literal["scheduled", "confirmed", "reschedule_requested", "completed", "cancelled"]
QuizCompanyId = Literal["tcs", "infosys", "wipro", "zoho"]


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    role: UserRole
    title: Optional[str] = Field(default="", max_length=160)
    company: Optional[str] = Field(default=None, max_length=160)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return str(value).strip().lower()

    @field_validator("name", "title", "company")
    @classmethod
    def trim_optional_strings(cls, value: Optional[str]) -> Optional[str]:
        return value.strip() if value is not None else None


class JobCreateRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")

    title: str = Field(min_length=3, max_length=180)
    company: str = Field(min_length=2, max_length=160)
    department: str = Field(min_length=2, max_length=100)
    location: str = Field(min_length=2, max_length=160)
    workMode: WorkMode
    employmentType: EmploymentType
    experienceLevel: ExperienceLevel
    salaryMin: int = Field(ge=10000)
    salaryMax: int = Field(ge=10000)
    currency: str = Field(default="USD", max_length=8)
    summary: str = Field(min_length=10, max_length=320)
    description: str = Field(min_length=20)
    responsibilities: list[str] = Field(default_factory=list)
    requirements: list[str] = Field(default_factory=list)
    niceToHave: list[str] = Field(default_factory=list)
    skills: list[str] = Field(min_length=1)
    status: JobStatus = "open"
    closingDate: Optional[str] = None

    @field_validator("salaryMax")
    @classmethod
    def check_salary_range(cls, value: int, info):
        salary_min = info.data.get("salaryMin")
        if salary_min is not None and value < salary_min:
            raise ValueError("salaryMax must be greater than or equal to salaryMin.")
        return value


class JobUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")

    title: Optional[str] = Field(default=None, min_length=3, max_length=180)
    company: Optional[str] = None
    department: Optional[str] = None
    location: Optional[str] = None
    workMode: Optional[WorkMode] = None
    employmentType: Optional[EmploymentType] = None
    experienceLevel: Optional[ExperienceLevel] = None
    salaryMin: Optional[int] = Field(default=None, ge=10000)
    salaryMax: Optional[int] = Field(default=None, ge=10000)
    currency: Optional[str] = None
    summary: Optional[str] = None
    description: Optional[str] = None
    responsibilities: Optional[list[str]] = None
    requirements: Optional[list[str]] = None
    niceToHave: Optional[list[str]] = None
    skills: Optional[list[str]] = None
    status: Optional[JobStatus] = None
    closingDate: Optional[str] = None


class JobStatusUpdateRequest(BaseModel):
    status: JobStatus


class ProfileUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")

    name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    phone: Optional[str] = None
    location: Optional[str] = None
    headline: Optional[str] = None
    summary: Optional[str] = None
    yearsExperience: Optional[int] = Field(default=None, ge=0, le=50)
    skills: Optional[list[str]] = None
    preferredWorkMode: Optional[WorkMode] = None
    expectedSalary: Optional[int] = Field(default=None, ge=0)
    portfolioUrl: Optional[str] = None
    linkedinUrl: Optional[str] = None
    githubUrl: Optional[str] = None
    experience: Optional[list[dict]] = None
    education: Optional[list[dict]] = None


class ApplicationCreateRequest(BaseModel):
    jobId: str
    resumeId: Optional[str] = None
    resumeFileName: Optional[str] = None
    coverNote: str = Field(min_length=30, max_length=2000)
    portfolioUrl: Optional[str] = None


class StageUpdateRequest(BaseModel):
    stage: PipelineStage
    note: Optional[str] = None


class RecruiterNoteRequest(BaseModel):
    content: str = Field(min_length=1, max_length=2000)


class InterviewCreateRequest(BaseModel):
    applicationId: str
    roundName: str = Field(min_length=2, max_length=160)
    interviewerName: str = Field(min_length=2, max_length=120)
    interviewerTitle: str = Field(min_length=2, max_length=160)
    scheduledAt: str
    durationMinutes: int = Field(ge=15, le=180)
    format: InterviewFormat
    locationOrLink: str = Field(default="", max_length=300)
    meetingLink: Optional[str] = Field(default=None, max_length=300)
    notes: Optional[str] = None


class InterviewMeetingLinkRequest(BaseModel):
    meetingLink: Optional[str] = Field(default=None, max_length=300)


class InterviewStatusRequest(BaseModel):
    status: InterviewStatus
    responseNote: Optional[str] = None


class QuizSubmitRequest(BaseModel):
    answers: dict[str, int] = Field(default_factory=dict)
    autoSubmitted: bool = False


class ResumeAnalyzeRequest(BaseModel):
    targetRole: str = Field(min_length=2, max_length=160)
    resumeText: str = Field(min_length=20, max_length=20000)
    requiredKeywords: list[str] = Field(default_factory=list)


class RoadmapRegenerateRequest(BaseModel):
    missingSkills: list[str] = Field(default_factory=list)


class MockAnswerRequest(BaseModel):
    questionId: str
    answer: str = Field(min_length=10, max_length=4000)
