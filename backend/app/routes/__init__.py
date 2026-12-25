from fastapi import APIRouter
from app.routes.generation import router as generation_router
from app.routes.assets import router as assets_router
from app.routes.optimization import router as optimization_router
from app.routes.exports import router as exports_router
from app.routes.stats import router as stats_router
from app.routes.settings import router as settings_router

api_router = APIRouter()
api_router.include_router(generation_router)
api_router.include_router(assets_router)
api_router.include_router(optimization_router)
api_router.include_router(exports_router)
api_router.include_router(stats_router)
api_router.include_router(settings_router)

__all__ = ["api_router"]
