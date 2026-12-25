import time
import uuid
from sqlalchemy import Column, String, Integer, Float, Text
from app.database import Base


class ExportRecordModel(Base):
    __tablename__ = "export_records"

    id = Column(String(64), primary_key=True, default=lambda: f"exp_{uuid.uuid4().hex[:12]}")
    asset_id = Column(String(64), nullable=False)
    asset_name = Column(String(255), nullable=False)
    format = Column(String(16), nullable=False, default="GLB")
    texture_resolution = Column(Integer, nullable=False, default=1024)
    polygons = Column(Integer, nullable=False, default=0)
    file_size_mb = Column(Float, nullable=False, default=0.0)
    file_path = Column(String(512), nullable=False)
    status = Column(String(32), nullable=False, default="completed")
    error = Column(Text, nullable=True)
    created_at = Column(Float, nullable=False, default=lambda: time.time() * 1000)

    def to_dict(self):
        return {
            "id": self.id,
            "assetId": self.asset_id,
            "assetName": self.asset_name,
            "format": self.format,
            "textureResolution": self.texture_resolution,
            "polygons": self.polygons,
            "fileSizeMb": round(self.file_size_mb, 2),
            "status": self.status,
            "error": self.error,
            "createdAt": int(self.created_at),
            "downloadUrl": f"/api/v1/exports/{self.id}/download",
        }
