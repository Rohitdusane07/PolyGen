from typing import Optional
from pydantic import BaseModel, Field


class ExportRequest(BaseModel):
    format: str = Field(default="GLB", description="GLB, GLTF, OBJ, STL")
    textureResolution: Optional[int] = Field(default=1024, description="256, 512, 1024, 2048")
    optimizationLevel: Optional[str] = Field(default="None", description="None, Light, Balanced, Aggressive")


class ExportResponse(BaseModel):
    id: str
    assetId: str
    assetName: str
    format: str
    textureResolution: int
    polygons: int
    fileSizeMb: float
    status: str
    downloadUrl: str
    createdAt: int
