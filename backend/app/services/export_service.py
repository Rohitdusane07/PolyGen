from pathlib import Path
from typing import Dict, Any, List
from sqlalchemy.orm import Session
from app.config import settings
from app.models.asset import AssetModel
from app.models.export import ExportRecordModel
from app.utils.geometry_utils import convert_mesh_format, get_mesh_statistics
from app.utils.file_utils import get_file_size_mb, sanitize_filename


class ExportService:
    @staticmethod
    def export_asset(
        db: Session,
        asset_id: str,
        target_format: str = "GLB",
        texture_resolution: int = 1024,
        optimization_level: str = "None"
    ) -> ExportRecordModel:
        asset = db.query(AssetModel).filter(AssetModel.id == asset_id).first()
        if not asset:
            raise ValueError(f"Asset not found: {asset_id}")

        input_path = Path(asset.file_path)
        if not input_path.exists():
            raise FileNotFoundError(f"Model file not found on disk: {asset.file_path}")

        fmt = target_format.upper()
        clean_name = sanitize_filename(asset.name)
        out_filename = f"{clean_name}_{asset.id[:6]}.{fmt.lower()}"
        out_path = settings.EXPORTS_PATH / out_filename

        # Convert geometry
        convert_mesh_format(input_path, out_path, fmt)

        stats = get_mesh_statistics(out_path)
        file_size = get_file_size_mb(out_path)

        record = ExportRecordModel(
            asset_id=asset.id,
            asset_name=asset.name,
            format=fmt,
            texture_resolution=texture_resolution,
            polygons=stats["polygons"],
            file_size_mb=file_size,
            file_path=str(out_path),
            status="completed",
        )
        db.add(record)
        db.commit()
        db.refresh(record)
        return record

    @staticmethod
    def list_exports(db: Session, limit: int = 50) -> List[ExportRecordModel]:
        return db.query(ExportRecordModel).order_by(ExportRecordModel.created_at.desc()).limit(limit).all()


export_service = ExportService()
