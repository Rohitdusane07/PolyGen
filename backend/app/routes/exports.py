import os
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.export import ExportRecordModel
from app.schemas.export import ExportRequest, ExportResponse
from app.services.export_service import export_service

router = APIRouter(tags=["Exports"])


@router.post("/assets/{asset_id}/export", response_model=ExportResponse, status_code=status.HTTP_201_CREATED)
def export_asset_model(
    asset_id: str,
    req: ExportRequest,
    db: Session = Depends(get_db),
):
    """
    Export a 3D model into GLB, GLTF, OBJ, or STL with real format conversion.
    """
    try:
        record = export_service.export_asset(
            db=db,
            asset_id=asset_id,
            target_format=req.format,
            texture_resolution=req.textureResolution or 1024,
            optimization_level=req.optimizationLevel or "None",
        )
        return record.to_dict()
    except ValueError as ve:
        raise HTTPException(status_code=404, detail=str(ve))
    except FileNotFoundError as fe:
        raise HTTPException(status_code=404, detail=str(fe))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Export failed: {str(e)}")


@router.get("/exports", response_model=List[ExportResponse])
def list_exports(limit: int = 50, db: Session = Depends(get_db)):
    """List historical exported 3D model files."""
    records = export_service.list_exports(db, limit=limit)
    return [r.to_dict() for r in records]


@router.get("/exports/{export_id}/download")
def download_export_file(export_id: str, db: Session = Depends(get_db)):
    """Download an exported 3D asset file."""
    record = db.query(ExportRecordModel).filter(ExportRecordModel.id == export_id).first()
    if not record or not record.file_path or not os.path.exists(record.file_path):
        raise HTTPException(status_code=404, detail="Export record or file not found")

    filename = os.path.basename(record.file_path)
    return FileResponse(
        path=record.file_path,
        filename=filename,
        media_type="application/octet-stream",
    )
