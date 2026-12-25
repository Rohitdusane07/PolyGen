import time
import uuid
from sqlalchemy import Column, String, Float, Text
from app.database import Base


class GenerationJobModel(Base):
    __tablename__ = "generation_jobs"

    id = Column(String(64), primary_key=True, default=lambda: f"job_{uuid.uuid4().hex[:12]}")
    type = Column(String(32), nullable=False, default="generation")
    # 'queued' | 'initializing' | 'generating_mesh' | 'generating_texture' | 'optimizing' | 'completed' | 'failed'
    status = Column(String(32), nullable=False, default="queued")
    stage = Column(String(64), nullable=False, default="Queued")
    progress = Column(Float, nullable=False, default=0.0)
    prompt = Column(Text, nullable=False)
    negative_prompt = Column(Text, nullable=True, default="")
    style = Column(String(64), nullable=False, default="Stylized")
    quality = Column(String(32), nullable=False, default="standard")
    category = Column(String(64), nullable=False, default="prop")
    provider = Column(String(64), nullable=False, default="tripo")
    asset_id = Column(String(64), nullable=True)
    error = Column(Text, nullable=True)

    created_at = Column(Float, nullable=False, default=lambda: time.time() * 1000)
    updated_at = Column(Float, nullable=False, default=lambda: time.time() * 1000)
    completed_at = Column(Float, nullable=True)

    def to_dict(self):
        return {
            "id": self.id,
            "type": self.type,
            "status": self.status,
            "stage": self.stage,
            "progress": round(self.progress, 1),
            "prompt": self.prompt,
            "negativePrompt": self.negative_prompt or "",
            "style": self.style,
            "quality": self.quality,
            "category": self.category,
            "provider": self.provider,
            "assetId": self.asset_id,
            "error": self.error,
            "createdAt": int(self.created_at),
            "updatedAt": int(self.updated_at),
            "completedAt": int(self.completed_at) if self.completed_at else None,
        }
