import os
from pathlib import Path
from typing import Optional, Callable, Tuple, Any
import httpx
from app.config import settings
from app.services.ai_provider.base import BaseAIProvider


class LocalInferenceProvider(BaseAIProvider):
    name = "local"

    def __init__(self, endpoint_url: Optional[str] = None):
        self.endpoint_url = endpoint_url or settings.LOCAL_INFERENCE_URL

    def is_configured(self) -> bool:
        url = self.endpoint_url or settings.LOCAL_INFERENCE_URL or os.getenv("LOCAL_INFERENCE_URL", "")
        return bool(url and url.strip())

    async def test_connection(self, endpoint_url: Optional[str] = None) -> Tuple[bool, str]:
        url = endpoint_url or self.endpoint_url or settings.LOCAL_INFERENCE_URL
        if not url:
            return False, "No local inference URL provided."
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                resp = await client.get(f"{url.rstrip('/')}/health")
                if resp.status_code == 200:
                    return True, "Local inference service is healthy and reachable."
                return False, f"Local service returned status {resp.status_code}."
        except Exception as e:
            return False, f"Could not connect to local inference service: {str(e)}"

    async def generate_text_to_3d(
        self,
        prompt: str,
        negative_prompt: str = "",
        style: str = "Stylized",
        quality: str = "standard",
        output_path: Optional[Path] = None,
        progress_callback: Optional[Callable[[str, float], Any]] = None,
    ) -> Path:
        if not self.is_configured():
            raise ValueError(
                "Local inference URL is not configured. Set LOCAL_INFERENCE_URL in backend/.env."
            )
        if not output_path:
            raise ValueError("output_path must be specified.")

        url = self.endpoint_url.rstrip("/")
        if progress_callback:
            await progress_callback("generating_mesh", 30.0)

        async with httpx.AsyncClient(timeout=180.0) as client:
            resp = await client.post(f"{url}/generate", json={"prompt": prompt, "style": style})
            if resp.status_code != 200:
                raise RuntimeError(f"Local inference failed: {resp.status_code} - {resp.text}")

            with open(output_path, "wb") as f:
                f.write(resp.content)

        if progress_callback:
            await progress_callback("completed", 100.0)

        return output_path
