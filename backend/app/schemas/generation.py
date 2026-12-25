from typing import Optional
from pydantic import BaseModel, Field


class GenerationRequest(BaseModel):
    prompt: str = Field(..., min_length=2, max_length=1000, description="Text prompt describing the 3D model")
    negativePrompt: Optional[str] = Field(default="", max_length=500)
    style: Optional[str] = Field(default="Stylized")
    model: Optional[str] = Field(default="polygen-v2")
    quality: Optional[str] = Field(default="standard")
    category: Optional[str] = Field(default="prop")
    seed: Optional[int] = Field(default=None)
    provider: Optional[str] = Field(default=None)


class GenerationJobResponse(BaseModel):
    id: str
    type: str
    status: str
    stage: str
    progress: float
    prompt: str
    negativePrompt: Optional[str] = ""
    style: str
    quality: str
    category: str
    provider: str
    assetId: Optional[str] = None
    error: Optional[str] = None
    createdAt: int
    updatedAt: int
    completedAt: Optional[int] = None

    class Config:
        from_attributes = True


class GenerationStatusResponse(BaseModel):
    id: str
    status: str
    stage: str
    progress: float
    error: Optional[str] = None
    assetId: Optional[str] = None
    asset: Optional[dict] = None
