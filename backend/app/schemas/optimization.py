from typing import Optional
from pydantic import BaseModel, Field


class OptimizationRequest(BaseModel):
    platform: Optional[str] = Field(default="pc", description="mobile, pc, vr, ar, web, custom")
    targetReduction: Optional[float] = Field(default=None, ge=5, le=95, description="Target reduction percentage (5 to 95)")
    targetPolygons: Optional[int] = Field(default=None, ge=100, description="Target polygon count")
    preserveTexture: Optional[bool] = Field(default=True)


class OptimizationResponse(BaseModel):
    success: bool
    assetId: str
    originalPolygons: int
    originalVertices: int
    optimizedPolygons: int
    optimizedVertices: int
    actualReductionPct: float
    processingTimeMs: float
    newAsset: dict
    modelUrl: str
