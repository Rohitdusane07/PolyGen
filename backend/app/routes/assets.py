import os
import io
import zipfile
from pathlib import Path
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form, status
from fastapi.responses import FileResponse, StreamingResponse
from sqlalchemy.orm import Session
from app.database import get_db
from app.config import settings
from app.models.asset import AssetModel
from app.schemas.asset import AssetResponse, AssetUpdate
from app.services.asset_service import asset_service
from app.utils.geometry_utils import get_mesh_statistics
from app.utils.file_utils import get_file_size_mb, sanitize_filename

router = APIRouter(prefix="/assets", tags=["Assets"])


@router.get("", response_model=List[AssetResponse])
def list_assets(
    query: Optional[str] = None,
    category: Optional[str] = None,
    format: Optional[str] = None,
    favorite: Optional[bool] = None,
    sort: str = "newest",
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
):
    """List assets with real search, category, and format filtering."""
    assets = asset_service.list_assets(
        db, query=query, category=category, format=format, favorite=favorite, sort=sort, skip=skip, limit=limit
    )
    return [a.to_dict() for a in assets]


@router.get("/{asset_id}", response_model=AssetResponse)
def get_asset(asset_id: str, db: Session = Depends(get_db)):
    """Retrieve metadata and real statistics for an asset."""
    asset = asset_service.get_asset(db, asset_id)
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    return asset.to_dict()


@router.patch("/{asset_id}", response_model=AssetResponse)
def update_asset(asset_id: str, update_data: AssetUpdate, db: Session = Depends(get_db)):
    """Update asset metadata (e.g. favorite toggle, rename)."""
    asset = asset_service.update_asset(db, asset_id, update_data.model_dump(exclude_unset=True))
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    return asset.to_dict()


@router.delete("/{asset_id}")
def delete_asset(asset_id: str, db: Session = Depends(get_db)):
    """Delete an asset and its physical model file from storage."""
    deleted = asset_service.delete_asset(db, asset_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Asset not found")
    return {"success": True, "message": f"Asset {asset_id} deleted"}


@router.get("/{asset_id}/download")
def download_asset(asset_id: str, db: Session = Depends(get_db)):
    """Download the actual 3D model file (GLB, OBJ, STL)."""
    asset = asset_service.get_asset(db, asset_id)
    if not asset or not asset.file_path or not os.path.exists(asset.file_path):
        raise HTTPException(status_code=404, detail="Asset or model file not found")

    ext = Path(asset.file_path).suffix or f".{asset.format.lower()}"
    filename = f"{sanitize_filename(asset.name)}{ext}"
    return FileResponse(
        path=asset.file_path,
        filename=filename,
        media_type="application/octet-stream",
    )


@router.get("/{asset_id}/model.glb")
@router.get("/{asset_id}/preview")
def preview_asset(asset_id: str, db: Session = Depends(get_db)):
    """Serve the 3D model file for real Three.js rendering."""
    asset = asset_service.get_asset(db, asset_id)
    if not asset or not asset.file_path or not os.path.exists(asset.file_path):
        raise HTTPException(status_code=404, detail="Model file not found")

    ext = Path(asset.file_path).suffix.lower()
    media_type = "model/gltf-binary" if ext == ".glb" else "model/gltf+json" if ext == ".gltf" else "application/octet-stream"
    return FileResponse(
        path=asset.file_path,
        media_type=media_type,
        headers={
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
            "Cache-Control": "public, max-age=3600",
        },
    )


@router.post("/upload", response_model=AssetResponse, status_code=status.HTTP_201_CREATED)
async def upload_asset_file(
    file: UploadFile = File(...),
    name: str = Form("Imported Model"),
    category: str = Form("prop"),
    style: str = Form("Stylized"),
    db: Session = Depends(get_db),
):
    """Import an actual 3D model file (GLB, OBJ, STL) directly into PolyGen."""
    filename = sanitize_filename(file.filename or "model.glb")
    dest_path = settings.GENERATED_PATH / f"uploaded_{filename}"

    with open(dest_path, "wb") as f:
        content = await file.read()
        f.write(content)

    stats = get_mesh_statistics(dest_path)
    file_size = get_file_size_mb(dest_path)
    ext = dest_path.suffix.lstrip(".").upper()

    asset = AssetModel(
        name=name,
        prompt=f"Imported from {filename}",
        category=category,
        geometry="generic",
        format=ext if ext in ("GLB", "GLTF", "OBJ", "STL") else "GLB",
        status="completed",
        polygons=stats["polygons"],
        vertices=stats["vertices"],
        textures=1,
        texture_resolution=1024,
        file_size_mb=file_size,
        favorite=False,
        style=style,
        quality="standard",
        color="#8B5CF6",
        file_path=str(dest_path),
        source_provider="import",
    )
    db.add(asset)
    db.commit()
    db.refresh(asset)
    return asset.to_dict()


@router.post("/bulk-download")
def bulk_download_assets(asset_ids: List[str], db: Session = Depends(get_db)):
    """Create and stream a real zip archive containing the selected 3D model files."""
    if not asset_ids:
        raise HTTPException(status_code=400, detail="No asset IDs provided")

    assets = db.query(AssetModel).filter(AssetModel.id.in_(asset_ids)).all()
    if not assets:
        raise HTTPException(status_code=404, detail="No matching assets found")

    zip_buffer = io.BytesIO()
    with zipfile.ZipFile(zip_buffer, "w", zipfile.ZIP_DEFLATED) as zf:
        for a in assets:
            if a.file_path and os.path.exists(a.file_path):
                ext = Path(a.file_path).suffix or f".{a.format.lower()}"
                arcname = f"{sanitize_filename(a.name)}_{a.id[:6]}{ext}"
                zf.write(a.file_path, arcname=arcname)

    zip_buffer.seek(0)
    return StreamingResponse(
        zip_buffer,
        media_type="application/zip",
        headers={"Content-Disposition": "attachment; filename=polygen_assets_bundle.zip"},
    )
