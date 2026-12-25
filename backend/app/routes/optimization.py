from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas.optimization import OptimizationRequest, OptimizationResponse
from app.services.mesh_service import mesh_service

router = APIRouter(prefix="/assets", tags=["Optimization"])


@router.post("/{asset_id}/optimize", response_model=OptimizationResponse)
def optimize_asset_mesh(
    asset_id: str,
    req: OptimizationRequest,
    db: Session = Depends(get_db),
):
    """
    Perform real mesh optimization and polygon decimation on a 3D model.
    """
    try:
        result = mesh_service.optimize_asset(
            db=db,
            asset_id=asset_id,
            platform=req.platform or "pc",
            target_reduction=req.targetReduction,
            target_polygons=req.targetPolygons,
        )
        return result
    except ValueError as ve:
        raise HTTPException(status_code=404, detail=str(ve))
    except FileNotFoundError as fe:
        raise HTTPException(status_code=404, detail=str(fe))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Mesh optimization failed: {str(e)}")
