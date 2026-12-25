from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.config import settings
from app.models.asset import AssetModel
from app.schemas.settings import (
    ProviderSettingsResponse,
    UpdateProviderRequest,
    TestConnectionRequest,
    TestConnectionResponse,
)
from app.services.ai_provider.manager import provider_manager
from app.services.asset_service import asset_service

router = APIRouter(prefix="/settings", tags=["Settings"])


@router.get("/providers", response_model=ProviderSettingsResponse)
def get_provider_settings():
    """Retrieve all available 3D generation providers and their configuration states."""
    return {
        "activeProvider": settings.ACTIVE_PROVIDER,
        "providers": provider_manager.get_provider_status(),
    }


@router.post("/providers")
def update_provider_settings(req: UpdateProviderRequest):
    """Save an API key and update the active generation provider."""
    provider_name = req.provider.lower()
    if provider_name not in provider_manager.providers:
        raise HTTPException(status_code=400, detail=f"Unsupported provider: {req.provider}")

    if req.apiKey and req.apiKey.strip():
        provider_manager.set_key(provider_name, req.apiKey.strip())
    settings.ACTIVE_PROVIDER = provider_name
    return {"success": True, "message": f"Active provider set to {req.provider}"}


@router.post("/test-connection", response_model=TestConnectionResponse)
async def test_provider_connection(req: TestConnectionRequest):
    """Test connection and authentication with a 3D AI provider."""
    success, message = await provider_manager.test_provider(req.provider, req.apiKey)
    return {
        "success": success,
        "provider": req.provider,
        "message": message,
    }


@router.delete("/library")
def clear_asset_library(db: Session = Depends(get_db)):
    """Reset and clear all assets in the library."""
    assets = db.query(AssetModel).all()
    count = 0
    for a in assets:
        asset_service.delete_asset(db, a.id)
        count += 1
    return {"success": True, "deletedCount": count}
