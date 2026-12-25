import os
import asyncio
from pathlib import Path
from typing import Optional, Callable, Tuple, Any
import httpx
from app.config import settings
from app.services.ai_provider.base import BaseAIProvider


class TripoAIProvider(BaseAIProvider):
    name = "tripo"
    BASE_URL = "https://api.tripo3d.ai/v2/openapi"

    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or settings.TRIPO_API_KEY

    def is_configured(self) -> bool:
        key = self.api_key or settings.TRIPO_API_KEY or os.getenv("TRIPO_API_KEY", "")
        return bool(key and key.strip())

    def _get_headers(self, key: Optional[str] = None):
        auth_key = key or self.api_key or settings.TRIPO_API_KEY or os.getenv("TRIPO_API_KEY", "")
        return {
            "Authorization": f"Bearer {auth_key}",
            "Content-Type": "application/json"
        }

    async def test_connection(self, api_key: Optional[str] = None) -> Tuple[bool, str]:
        key = api_key or self.api_key or settings.TRIPO_API_KEY
        if not key or not key.strip():
            return False, "Tripo API Key is empty. Please enter a valid API key."

        headers = self._get_headers(key)
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                # Test query to task list or user info endpoint
                resp = await client.get(f"{self.BASE_URL}/task", headers=headers, params={"page": 1, "size": 1})
                if resp.status_code == 200:
                    return True, "Successfully connected to Tripo3D API."
                elif resp.status_code in (401, 403):
                    return False, f"Authentication failed: Invalid Tripo API key (HTTP {resp.status_code})."
                else:
                    return False, f"Tripo API error: HTTP {resp.status_code} - {resp.text}"
        except Exception as e:
            return False, f"Connection to Tripo3D failed: {str(e)}"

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
                "Tripo3D API Key is not configured. Please set TRIPO_API_KEY in backend/.env or configure it in Settings."
            )

        if not output_path:
            raise ValueError("output_path must be specified.")

        headers = self._get_headers()

        if progress_callback:
            await progress_callback("initializing", 5.0)

        # 1. Create text-to-model task
        payload = {
            "type": "text_to_model",
            "prompt": prompt,
            "negative_prompt": negative_prompt or "",
            "model_version": "v2.0-20240919",
        }

        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(f"{self.BASE_URL}/task", headers=headers, json=payload)
            if resp.status_code != 200:
                raise RuntimeError(f"Failed to create Tripo generation task: {resp.status_code} - {resp.text}")

            data = resp.json()
            if data.get("code") != 0:
                raise RuntimeError(f"Tripo API returned error: {data.get('message', 'Unknown error')}")

            task_id = data["data"]["task_id"]

            if progress_callback:
                await progress_callback("generating_mesh", 20.0)

            # 2. Poll for task completion
            model_url = None
            max_attempts = 120  # ~4 minutes
            for attempt in range(max_attempts):
                await asyncio.sleep(2.5)

                poll_resp = await client.get(f"{self.BASE_URL}/task/{task_id}", headers=headers)
                if poll_resp.status_code != 200:
                    continue

                poll_data = poll_resp.json().get("data", {})
                task_status = poll_data.get("status")
                remote_progress = float(poll_data.get("progress", 0))

                if task_status == "running":
                    mapped_stage = "generating_mesh" if remote_progress < 60 else "generating_texture"
                    if progress_callback:
                        await progress_callback(mapped_stage, min(90.0, 20.0 + remote_progress * 0.7))

                elif task_status == "success":
                    output_data = poll_data.get("output", {})
                    # Look for GLB output
                    model_url = (
                        output_data.get("model")
                        or output_data.get("pbr_model")
                        or output_data.get("base_model")
                    )
                    break
                elif task_status in ("failed", "cancelled"):
                    err_msg = poll_data.get("error", "Task failed on provider side")
                    raise RuntimeError(f"Tripo3D task {task_id} failed: {err_msg}")

            if not model_url:
                raise TimeoutError("Tripo3D generation timed out before output was ready.")

            if progress_callback:
                await progress_callback("optimizing", 92.0)

            # 3. Download the actual GLB file
            model_resp = await client.get(model_url, timeout=120.0)
            if model_resp.status_code != 200:
                raise RuntimeError(f"Failed to download generated model from {model_url}")

            output_path.parent.mkdir(parents=True, exist_ok=True)
            with open(output_path, "wb") as f:
                f.write(model_resp.content)

            if progress_callback:
                await progress_callback("completed", 100.0)

            return output_path
