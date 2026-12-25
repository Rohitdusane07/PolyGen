import time
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.job import GenerationJobModel
from app.models.asset import AssetModel
from app.schemas.generation import (
    GenerationRequest,
    GenerationJobResponse,
    GenerationStatusResponse,
)
from app.workers.job_queue import enqueue_generation_job, cancel_generation_job
from app.services.ai_provider.manager import provider_manager

router = APIRouter(prefix="/generation", tags=["Generation"])


@router.post("", response_model=GenerationJobResponse, status_code=status.HTTP_201_CREATED)
async def create_generation_job(req: GenerationRequest, db: Session = Depends(get_db)):
    """
    Validate prompt and create an asynchronous text-to-3D generation job.
    """
    provider_name = req.provider or provider_manager.get_provider().name
    job = GenerationJobModel(
        prompt=req.prompt.strip(),
        negative_prompt=req.negativePrompt or "",
        style=req.style or "Stylized",
        quality=req.quality or "standard",
        category=req.category or "prop",
        provider=provider_name,
        status="queued",
        stage="Queued",
        progress=0.0,
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    # Launch background inference task
    enqueue_generation_job(job.id)

    return job.to_dict()


@router.get("/history", response_model=List[GenerationJobResponse])
def get_generation_history(limit: int = 50, db: Session = Depends(get_db)):
    """List past generation jobs."""
    jobs = db.query(GenerationJobModel).order_by(GenerationJobModel.created_at.desc()).limit(limit).all()
    return [j.to_dict() for j in jobs]


@router.get("/{job_id}", response_model=GenerationJobResponse)
def get_generation_job(job_id: str, db: Session = Depends(get_db)):
    """Retrieve full details of a generation job."""
    job = db.query(GenerationJobModel).filter(GenerationJobModel.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Generation job not found")
    return job.to_dict()


@router.get("/{job_id}/status", response_model=GenerationStatusResponse)
def get_generation_status(job_id: str, db: Session = Depends(get_db)):
    """Check live status and progress of a generation job."""
    job = db.query(GenerationJobModel).filter(GenerationJobModel.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Generation job not found")

    asset_dict = None
    if job.asset_id:
        asset = db.query(AssetModel).filter(AssetModel.id == job.asset_id).first()
        if asset:
            asset_dict = asset.to_dict()

    return {
        "id": job.id,
        "status": job.status,
        "stage": job.stage,
        "progress": job.progress,
        "error": job.error,
        "assetId": job.asset_id,
        "asset": asset_dict,
    }


@router.delete("/{job_id}")
def cancel_or_delete_job(job_id: str, db: Session = Depends(get_db)):
    """Cancel an active generation job or remove it from history."""
    job = db.query(GenerationJobModel).filter(GenerationJobModel.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Generation job not found")

    if job.status not in ("completed", "failed"):
        cancel_generation_job(job_id)

    db.delete(job)
    db.commit()
    return {"success": True, "message": f"Job {job_id} deleted."}
