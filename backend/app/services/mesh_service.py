import time
from pathlib import Path
from typing import Dict, Any, Tuple
from sqlalchemy.orm import Session
from app.config import settings
from app.models.asset import AssetModel
from app.utils.geometry_utils import simplify_mesh, get_mesh_statistics
from app.utils.file_utils import get_file_size_mb


class MeshOptimizationService:
    @staticmethod
    def optimize_asset(
        db: Session,
        asset_id: str,
        platform: str = "pc",
        target_reduction: float = None,
        target_polygons: int = None,
    ) -> Dict[str, Any]:
        asset = db.query(AssetModel).filter(AssetModel.id == asset_id).first()
        if not asset:
            raise ValueError(f"Asset not found: {asset_id}")

        input_path = Path(asset.file_path)
        if not input_path.exists():
            raise FileNotFoundError(f"Source 3D model file does not exist on disk: {asset.file_path}")

        # Resolve reduction target based on platform profile if not explicitly given
        profile = settings.PLATFORM_PROFILES.get(platform.lower(), settings.PLATFORM_PROFILES["pc"])
        if target_reduction is None and target_polygons is None:
            reduction_ratio = profile["target_reduction"]
        elif target_reduction is not None:
            reduction_ratio = target_reduction / 100.0
        else:
            reduction_ratio = 0.5

        # Define output path
        output_filename = f"opt_{platform}_{input_path.name}"
        output_path = settings.EXPORTS_PATH / output_filename

        start_time = time.time()
        orig_polys, orig_verts, opt_polys, opt_verts = simplify_mesh(
            input_path=input_path,
            output_path=output_path,
            target_reduction=reduction_ratio,
            target_polygons=target_polygons or profile.get("max_polygons"),
        )
        duration_ms = (time.time() - start_time) * 1000

        actual_reduction = round(((orig_polys - opt_polys) / max(1, orig_polys)) * 100, 1)

        # Create new optimized asset entry in DB
        new_asset = AssetModel(
            name=f"{asset.name} ({platform.upper()})",
            prompt=asset.prompt,
            negative_prompt=asset.negative_prompt,
            category=asset.category,
            geometry=asset.geometry,
            format=asset.format,
            status="completed",
            polygons=opt_polys,
            vertices=opt_verts,
            textures=asset.textures,
            texture_resolution=profile.get("texture_res", asset.texture_resolution),
            file_size_mb=get_file_size_mb(output_path),
            style=asset.style,
            quality="high",
            color="#22D3EE",
            file_path=str(output_path),
            optimized_from_id=asset.id,
            source_provider=asset.source_provider,
        )
        db.add(new_asset)
        db.commit()
        db.refresh(new_asset)

        return {
            "success": True,
            "assetId": asset.id,
            "originalPolygons": orig_polys,
            "originalVertices": orig_verts,
            "optimizedPolygons": opt_polys,
            "optimizedVertices": opt_verts,
            "actualReductionPct": actual_reduction,
            "processingTimeMs": round(duration_ms, 2),
            "newAsset": new_asset.to_dict(),
            "modelUrl": f"/api/v1/assets/{new_asset.id}/preview",
        }


mesh_service = MeshOptimizationService()
