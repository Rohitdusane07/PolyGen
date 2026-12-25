import os
from pathlib import Path
from typing import List

# Base backend paths
BACKEND_DIR = Path(__file__).resolve().parent.parent
BASE_DIR = BACKEND_DIR
STORAGE_DIR = BACKEND_DIR / "storage"
GENERATED_DIR = STORAGE_DIR / "generated"
TEXTURES_DIR = STORAGE_DIR / "textures"
EXPORTS_DIR = STORAGE_DIR / "exports"
THUMBNAILS_DIR = STORAGE_DIR / "thumbnails"

# Ensure all storage directories exist
for directory in [STORAGE_DIR, GENERATED_DIR, TEXTURES_DIR, EXPORTS_DIR, THUMBNAILS_DIR]:
    directory.mkdir(parents=True, exist_ok=True)


def load_env_file():
    env_file = BACKEND_DIR / ".env"
    if env_file.exists():
        with open(env_file, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    key, val = line.split("=", 1)
                    key = key.strip()
                    val = val.strip().strip('"').strip("'")
                    if key not in os.environ:
                        os.environ[key] = val


load_env_file()


class Settings:
    PROJECT_NAME: str = "PolyGen AI Backend"
    VERSION: str = "2.0.0"
    API_V1_PREFIX: str = "/api/v1"

    HOST: str = os.getenv("HOST", "0.0.0.0")
    PORT: int = int(os.getenv("PORT", "8000"))

    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", f"sqlite:///{BACKEND_DIR / 'polygen.db'}")

    # Storage paths
    STORAGE_PATH: Path = STORAGE_DIR
    GENERATED_PATH: Path = GENERATED_DIR
    TEXTURES_PATH: Path = TEXTURES_DIR
    EXPORTS_PATH: Path = EXPORTS_DIR
    THUMBNAILS_PATH: Path = THUMBNAILS_DIR

    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ]

    # AI Text-to-3D Providers
    ACTIVE_PROVIDER: str = os.getenv("ACTIVE_PROVIDER", "builtin")
    TRIPO_API_KEY: str = os.getenv("TRIPO_API_KEY", "")
    MESHY_API_KEY: str = os.getenv("MESHY_API_KEY", "")
    HF_TOKEN: str = os.getenv("HF_TOKEN", "")
    LOCAL_INFERENCE_URL: str = os.getenv("LOCAL_INFERENCE_URL", "")

    # Optimization Platform Profiles
    PLATFORM_PROFILES = {
        "mobile": {"target_reduction": 0.75, "max_polygons": 15000, "texture_res": 512},
        "pc": {"target_reduction": 0.40, "max_polygons": 65000, "texture_res": 2048},
        "vr": {"target_reduction": 0.60, "max_polygons": 30000, "texture_res": 1024},
        "ar": {"target_reduction": 0.65, "max_polygons": 25000, "texture_res": 1024},
        "web": {"target_reduction": 0.80, "max_polygons": 12000, "texture_res": 512},
        "custom": {"target_reduction": 0.50, "max_polygons": 50000, "texture_res": 1024},
    }

    def update_provider_key(self, provider: str, key: str):
        if provider == "tripo":
            self.TRIPO_API_KEY = key
            os.environ["TRIPO_API_KEY"] = key
        elif provider == "meshy":
            self.MESHY_API_KEY = key
            os.environ["MESHY_API_KEY"] = key
        elif provider == "huggingface":
            self.HF_TOKEN = key
            os.environ["HF_TOKEN"] = key
        elif provider == "local":
            self.LOCAL_INFERENCE_URL = key
            os.environ["LOCAL_INFERENCE_URL"] = key


settings = Settings()
