from typing import Optional
from pydantic import BaseModel, Field


class AssetBase(BaseModel):
    name: str
    prompt: str
    negativePrompt: Optional[str] = ""
    category: str = "prop"
    geometry: str = "generic"
    format: str = "GLB"
    style: str = "Stylized"
    quality: str = "standard"
    color: str = "#8B5CF6"


class AssetCreate(AssetBase):
    pass


class AssetUpdate(BaseModel):
    name: Optional[str] = None
    favorite: Optional[bool] = None
    category: Optional[str] = None
    style: Optional[str] = None
    color: Optional[str] = None


class AssetResponse(BaseModel):
    id: str
    name: str
    prompt: str
    negativePrompt: Optional[str] = ""
    category: str
    geometry: str
    format: str
    status: str
    createdAt: int
    polygons: int
    vertices: int
    textures: int
    textureResolution: int
    fileSizeMb: float
    favorite: bool
    style: str
    quality: str
    color: str
    modelUrl: Optional[str] = None
    downloadUrl: Optional[str] = None
    thumbnailUrl: Optional[str] = None
    optimizedFromId: Optional[str] = None
    sourceProvider: Optional[str] = None

    class Config:
        from_attributes = True
