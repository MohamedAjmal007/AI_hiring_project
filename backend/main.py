from fastapi import FastAPI
from pydantic import BaseModel
app=FastAPI()
jobs=[]
class Job(BaseModel):
    title: str
    company: str
    location: str
    salary: int
    skills: list[str]
@app.get("/jobs")
def home():
    return jobs
@app.post("/jobs")
def create_job(job: Job):
    new_job = {
        "id": len(jobs) + 1,
        **job.model_dump()
    }
    jobs.append(new_job)
    return {
        "message": "Job created successfully",
        "job": new_job
    }
@app.put("/jobs/{job_id}")
def update_job(job_id: int, updated_job: Job):
    for index, job in enumerate(jobs):
        if job["id"] == job_id:
            jobs[index] = {
                "id": job_id,
                **updated_job.model_dump()
            }
            return {
                "message": "Job updated successfully",
                "job": jobs[index]
            }
    return {"message": "Job not found"}
@app.delete("/jobs/{job_id}")
def delete_job(job_id: int):
    for index, job in enumerate(jobs):
        if job["id"] == job_id:
            deleted_job = jobs.pop(index)
            return {
                "message": "Job deleted successfully",
                "job": deleted_job
            }
    return {"message": "Job not found"}
