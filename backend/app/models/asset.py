import time
import uuid
from sqlalchemy import Column, String, Integer, Float, Boolean, Text
from app.database import Base


class AssetModel(Base):
    __tablename__ = "assets"

    id = Column(String(64), primary_key=True, default=lambda: f"asset_{uuid.uuid4().hex[:12]}")
    name = Column(String(255), nullable=False)
    prompt = Column(Text, nullable=False)
    negative_prompt = Column(Text, nullable=True, default="")
    category = Column(String(64), nullable=False, default="prop")
    geometry = Column(String(64), nullable=False, default="generic")
    format = Column(String(16), nullable=False, default="GLB")
    status = Column(String(32), nullable=False, default="completed")
    created_at = Column(Float, nullable=False, default=lambda: time.time() * 1000)
    polygons = Column(Integer, nullable=False, default=0)
    vertices = Column(Integer, nullable=False, default=0)
    textures = Column(Integer, nullable=False, default=1)
    texture_resolution = Column(Integer, nullable=False, default=1024)
    file_size_mb = Column(Float, nullable=False, default=0.0)
    favorite = Column(Boolean, nullable=False, default=False)
    style = Column(String(64), nullable=False, default="Stylized")
    quality = Column(String(32), nullable=False, default="standard")
    color = Column(String(32), nullable=False, default="#8B5CF6")

    # Real file references
    file_path = Column(String(512), nullable=False)
    thumbnail_path = Column(String(512), nullable=True)
    optimized_from_id = Column(String(64), nullable=True)
    source_provider = Column(String(64), nullable=True, default="tripo")

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "prompt": self.prompt,
            "negativePrompt": self.negative_prompt or "",
            "category": self.category,
            "geometry": self.geometry,
            "format": self.format,
            "status": self.status,
            "createdAt": int(self.created_at),
            "polygons": self.polygons,
            "vertices": self.vertices,
            "textures": self.textures,
            "textureResolution": self.texture_resolution,
            "fileSizeMb": round(self.file_size_mb, 2),
            "favorite": self.favorite,
            "style": self.style,
            "quality": self.quality,
            "color": self.color,
            "modelUrl": f"/api/v1/assets/{self.id}/model.glb",
            "downloadUrl": f"/api/v1/assets/{self.id}/download",
            "thumbnailUrl": f"/api/v1/assets/{self.id}/model.glb",
            "optimizedFromId": self.optimized_from_id,
            "sourceProvider": self.source_provider,
        }
