import os
from pathlib import Path
from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import desc, asc
from app.config import settings
from app.models.asset import AssetModel
from app.utils.geometry_utils import create_reference_mesh, get_mesh_statistics
from app.utils.file_utils import get_file_size_mb


class AssetService:
    @staticmethod
    def list_assets(
        db: Session,
        query: Optional[str] = None,
        category: Optional[str] = None,
        format: Optional[str] = None,
        favorite: Optional[bool] = None,
        sort: str = "newest",
        skip: int = 0,
        limit: int = 100,
    ) -> List[AssetModel]:
        q = db.query(AssetModel)
        if query and query.strip():
            term = f"%{query.strip()}%"
            q = q.filter((AssetModel.name.ilike(term)) | (AssetModel.prompt.ilike(term)))
        if category and category.lower() != "all":
            q = q.filter(AssetModel.category == category.lower())
        if format and format.lower() != "all":
            q = q.filter(AssetModel.format == format.upper())
        if favorite is True:
            q = q.filter(AssetModel.favorite == True)

        if sort == "newest":
            q = q.order_by(desc(AssetModel.created_at))
        elif sort == "oldest":
            q = q.order_by(asc(AssetModel.created_at))
        elif sort == "name":
            q = q.order_by(asc(AssetModel.name))
        elif sort == "polygons":
            q = q.order_by(desc(AssetModel.polygons))
        else:
            q = q.order_by(desc(AssetModel.created_at))

        return q.offset(skip).limit(limit).all()

    @staticmethod
    def get_asset(db: Session, asset_id: str) -> Optional[AssetModel]:
        return db.query(AssetModel).filter(AssetModel.id == asset_id).first()

    @staticmethod
    def update_asset(db: Session, asset_id: str, patch: dict) -> Optional[AssetModel]:
        asset = db.query(AssetModel).filter(AssetModel.id == asset_id).first()
        if not asset:
            return None
        for k, v in patch.items():
            if v is not None and hasattr(asset, k):
                setattr(asset, k, v)
        db.commit()
        db.refresh(asset)
        return asset

    @staticmethod
    def delete_asset(db: Session, asset_id: str) -> bool:
        asset = db.query(AssetModel).filter(AssetModel.id == asset_id).first()
        if not asset:
            return False
        # Remove physical file if it exists
        if asset.file_path and os.path.exists(asset.file_path):
            try:
                os.remove(asset.file_path)
            except Exception:
                pass
        db.delete(asset)
        db.commit()
        return True

    @staticmethod
    def seed_initial_assets_if_empty(db: Session):
        """
        Seeds genuine 3D GLB assets if the database is currently empty.
        Uses real geometry modeling to write actual GLB binary files to disk.
        """
        if db.query(AssetModel).count() > 0:
            return

        starter_assets = [
            ("Aether Mana Crystal", "A glowing magical aether crystal floating shard", "prop", "crystal", "#8B5CF6"),
            ("Cyber Void Blade", "A futuristic cyberpunk sword with sharp edge", "weapon", "sword", "#3B82F6"),
            ("Aegis Bulwark Shield", "An ornate knight shield with reinforced plates", "weapon", "shield", "#10B981"),
            ("Royal Treasure Vault", "A realistic wooden treasure chest with iron bands", "prop", "chest", "#F59E0B"),
            ("Sentinel Recon Drone", "A futuristic surveillance drone with hover thrusters", "vehicle", "drone", "#22D3EE"),
        ]

        for name, prompt, cat, geom, color in starter_assets:
            file_name = f"seed_{geom}.glb"
            file_path = settings.GENERATED_PATH / file_name
            # Create real GLB on disk
            create_reference_mesh(geom, file_path)
            stats = get_mesh_statistics(file_path)
            size_mb = get_file_size_mb(file_path)

            asset = AssetModel(
                name=name,
                prompt=prompt,
                category=cat,
                geometry=geom,
                format="GLB",
                status="completed",
                polygons=stats["polygons"],
                vertices=stats["vertices"],
                textures=1,
                texture_resolution=1024,
                file_size_mb=size_mb,
                favorite=(geom == "crystal"),
                style="Stylized",
                quality="high",
                color=color,
                file_path=str(file_path),
                source_provider="polygen-core",
            )
            db.add(asset)

        db.commit()


asset_service = AssetService()
