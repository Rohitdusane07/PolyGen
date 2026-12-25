from typing import Dict, Any, Optional
from pydantic import BaseModel


class ProviderInfo(BaseModel):
    id: str
    name: str
    configured: bool
    description: str
    requiredEnv: str


class ProviderSettingsResponse(BaseModel):
    activeProvider: str
    providers: Dict[str, ProviderInfo]


class UpdateProviderRequest(BaseModel):
    provider: str
    apiKey: Optional[str] = ""


class TestConnectionRequest(BaseModel):
    provider: str
    apiKey: Optional[str] = None


class TestConnectionResponse(BaseModel):
    success: bool
    provider: str
    message: str
