import time
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.models.asset import AssetModel
from app.models.job import GenerationJobModel
from app.models.export import ExportRecordModel
from app.schemas.stats import DashboardStatsResponse

router = APIRouter(prefix="/stats", tags=["Statistics"])


@router.get("", response_model=DashboardStatsResponse)
def get_dashboard_statistics(db: Session = Depends(get_db)):
    """
    Calculate real live statistics from database records.
    """
    total_assets = db.query(func.count(AssetModel.id)).scalar() or 0
    successful_gens = (
        db.query(func.count(GenerationJobModel.id))
        .filter(GenerationJobModel.status == "completed")
        .scalar()
        or 0
    )
    optimized_assets = (
        db.query(func.count(AssetModel.id))
        .filter(AssetModel.optimized_from_id.isnot(None))
        .scalar()
        or 0
    )
    total_exports = db.query(func.count(ExportRecordModel.id)).scalar() or 0

    storage_used = db.query(func.sum(AssetModel.file_size_mb)).scalar() or 0.0

    one_week_ago = (time.time() - 7 * 86400) * 1000
    recent_gens = (
        db.query(func.count(AssetModel.id))
        .filter(AssetModel.created_at >= one_week_ago)
        .scalar()
        or 0
    )

    return {
        "totalAssets": total_assets,
        "successfulGenerations": successful_gens,
        "optimizedAssets": optimized_assets,
        "totalExports": total_exports,
        "storageUsedMb": round(float(storage_used), 2),
        "recentGenerations": recent_gens,
    }
