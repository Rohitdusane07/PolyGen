import asyncio
import time
from pathlib import Path
from typing import Dict
from sqlalchemy.orm import Session
from app.config import settings
from app.database import SessionLocal
from app.models.job import GenerationJobModel
from app.models.asset import AssetModel
from app.services.ai_provider.manager import provider_manager
from app.utils.geometry_utils import get_mesh_statistics, infer_geometry_kind
from app.utils.file_utils import get_file_size_mb, sanitize_filename

# Active task references for cancellation support
active_tasks: Dict[str, asyncio.Task] = {}


async def process_generation_job(job_id: str):
    db: Session = SessionLocal()
    try:
        job = db.query(GenerationJobModel).filter(GenerationJobModel.id == job_id).first()
        if not job:
            return

        provider = provider_manager.get_provider(job.provider)

        # Ensure we have a working provider; fallback to builtin if unconfigured
        if not provider.is_configured():
            provider = provider_manager.get_provider("builtin")

        if not provider or not provider.is_configured():
            job.status = "failed"
            job.stage = "Configuration Error"
            job.error = (
                f"No working 3D generator available. "
                f"Please configure an AI provider in Settings or check backend configuration."
            )
            job.completed_at = time.time() * 1000
            db.commit()
            return

        # Update to initializing
        job.status = "initializing"
        job.stage = "Initializing AI model"
        job.progress = 5.0
        job.updated_at = time.time() * 1000
        db.commit()

        # Target file path
        clean_prompt = sanitize_filename(job.prompt[:30])
        output_filename = f"{job.id}_{clean_prompt}.glb"
        output_path = settings.GENERATED_PATH / output_filename

        async def on_progress(stage: str, progress_val: float):
            job.stage = stage.replace("_", " ").title()
            job.status = stage if stage != "completed" else "completed"
            job.progress = progress_val
            job.updated_at = time.time() * 1000
            db.commit()

        # Run actual AI inference
        await provider.generate_text_to_3d(
            prompt=job.prompt,
            negative_prompt=job.negative_prompt,
            style=job.style,
            quality=job.quality,
            output_path=output_path,
            progress_callback=on_progress,
        )

        # Mesh analysis
        mesh_stats = get_mesh_statistics(output_path)
        file_size = get_file_size_mb(output_path)

        # Create Asset in database
        asset = AssetModel(
            name=f"{job.prompt[:25].strip().title()} 3D",
            prompt=job.prompt,
            negative_prompt=job.negative_prompt,
            category=job.category,
            geometry=infer_geometry_kind(job.prompt),
            format="GLB",
            status="completed",
            polygons=mesh_stats["polygons"],
            vertices=mesh_stats["vertices"],
            textures=1,
            texture_resolution=1024,
            file_size_mb=file_size,
            favorite=False,
            style=job.style,
            quality=job.quality,
            color="#8B5CF6",
            file_path=str(output_path),
            source_provider=job.provider,
        )
        db.add(asset)
        db.commit()
        db.refresh(asset)

        # Update Job as completed
        job.status = "completed"
        job.stage = "Complete"
        job.progress = 100.0
        job.asset_id = asset.id
        job.completed_at = time.time() * 1000
        job.updated_at = time.time() * 1000
        db.commit()

    except asyncio.CancelledError:
        job = db.query(GenerationJobModel).filter(GenerationJobModel.id == job_id).first()
        if job:
            job.status = "failed"
            job.stage = "Cancelled"
            job.error = "Generation job was cancelled by user."
            job.completed_at = time.time() * 1000
            db.commit()
    except Exception as e:
        job = db.query(GenerationJobModel).filter(GenerationJobModel.id == job_id).first()
        if job:
            job.status = "failed"
            job.stage = "Failed"
            job.error = str(e)
            job.completed_at = time.time() * 1000
            db.commit()
    finally:
        active_tasks.pop(job_id, None)
        db.close()


def enqueue_generation_job(job_id: str) -> asyncio.Task:
    task = asyncio.create_task(process_generation_job(job_id))
    active_tasks[job_id] = task
    return task


def cancel_generation_job(job_id: str) -> bool:
    task = active_tasks.get(job_id)
    if task and not task.done():
        task.cancel()
        return True
    return False
