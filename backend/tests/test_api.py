import sys
import os
import unittest
from pathlib import Path
from fastapi.testclient import TestClient

# Put backend root on sys.path
BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from app.main import app
from app.database import Base, engine, SessionLocal
from app.services.asset_service import asset_service


class TestPolyGenAPI(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        Base.metadata.create_all(bind=engine)
        db = SessionLocal()
        try:
            asset_service.seed_initial_assets_if_empty(db)
        finally:
            db.close()
        cls.client = TestClient(app)

    def test_01_health_check(self):
        res = self.client.get("/health")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["status"], "healthy")

    def test_02_list_assets(self):
        res = self.client.get("/api/v1/assets")
        self.assertEqual(res.status_code, 200)
        assets = res.json()
        self.assertIsInstance(assets, list)
        self.assertGreater(len(assets), 0)
        first = assets[0]
        self.assertIn("id", first)
        self.assertIn("polygons", first)
        self.assertIn("fileSizeMb", first)

    def test_03_dashboard_stats(self):
        res = self.client.get("/api/v1/stats")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("totalAssets", data)
        self.assertIn("storageUsedMb", data)
        self.assertGreater(data["totalAssets"], 0)

    def test_04_provider_settings(self):
        res = self.client.get("/api/v1/settings/providers")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("activeProvider", data)
        self.assertIn("providers", data)
        self.assertIn("tripo", data["providers"])

    def test_05_mesh_optimization(self):
        # Fetch an asset
        assets_res = self.client.get("/api/v1/assets")
        assets = assets_res.json()
        asset_id = assets[0]["id"]

        opt_res = self.client.post(
            f"/api/v1/assets/{asset_id}/optimize",
            json={"platform": "mobile", "targetReduction": 50}
        )
        self.assertEqual(opt_res.status_code, 200)
        data = opt_res.json()
        self.assertTrue(data["success"])
        self.assertIn("optimizedPolygons", data)
        self.assertIn("actualReductionPct", data)
        self.assertIn("processingTimeMs", data)

    def test_06_export_asset(self):
        assets_res = self.client.get("/api/v1/assets")
        assets = assets_res.json()
        asset_id = assets[0]["id"]

        exp_res = self.client.post(
            f"/api/v1/assets/{asset_id}/export",
            json={"format": "OBJ", "textureResolution": 1024}
        )
        self.assertEqual(exp_res.status_code, 201)
        data = exp_res.json()
        self.assertEqual(data["format"], "OBJ")
        self.assertIn("downloadUrl", data)


if __name__ == "__main__":
    unittest.main()
