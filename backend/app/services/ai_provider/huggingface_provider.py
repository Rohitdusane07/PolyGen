import os
from pathlib import Path
from typing import Optional, Callable, Tuple, Any
import httpx
from app.config import settings
from app.services.ai_provider.base import BaseAIProvider


class HuggingFaceProvider(BaseAIProvider):
    name = "huggingface"

    def __init__(self, token: Optional[str] = None):
        self.token = token or settings.HF_TOKEN

    def is_configured(self) -> bool:
        token = self.token or settings.HF_TOKEN or os.getenv("HF_TOKEN", "")
        return bool(token and token.strip())

    async def test_connection(self, token: Optional[str] = None) -> Tuple[bool, str]:
        tok = token or self.token or settings.HF_TOKEN
        if not tok or not tok.strip():
            return False, "Hugging Face Token is empty."

        headers = {"Authorization": f"Bearer {tok}"}
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.get("https://huggingface.co/api/whoami-v2", headers=headers)
                if resp.status_code == 200:
                    user_data = resp.json()
                    return True, f"Connected to Hugging Face as {user_data.get('name', 'user')}."
                else:
                    return False, f"Hugging Face auth failed (HTTP {resp.status_code})."
        except Exception as e:
            return False, f"Connection failed: {str(e)}"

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
                "Hugging Face Token is not configured. Set HF_TOKEN in backend/.env or configure in Settings."
            )
        # HF space or inference API invocation
        raise NotImplementedError("Direct Hugging Face Space pipeline is in preview. Please use Tripo3D or Meshy.")
