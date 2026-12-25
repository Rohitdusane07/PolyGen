import os
import asyncio
from pathlib import Path
from typing import Optional, Callable, Tuple, Any
import httpx
from app.config import settings
from app.services.ai_provider.base import BaseAIProvider


class MeshyAIProvider(BaseAIProvider):
    name = "meshy"
    BASE_URL = "https://api.meshy.ai/v2/text-to-3d"

    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or settings.MESHY_API_KEY

    def is_configured(self) -> bool:
        key = self.api_key or settings.MESHY_API_KEY or os.getenv("MESHY_API_KEY", "")
        return bool(key and key.strip())

    def _get_headers(self, key: Optional[str] = None):
        auth_key = key or self.api_key or settings.MESHY_API_KEY or os.getenv("MESHY_API_KEY", "")
        return {
            "Authorization": f"Bearer {auth_key}",
            "Content-Type": "application/json"
        }

    async def test_connection(self, api_key: Optional[str] = None) -> Tuple[bool, str]:
        key = api_key or self.api_key or settings.MESHY_API_KEY
        if not key or not key.strip():
            return False, "Meshy API Key is empty. Please enter a valid API key."

        headers = self._get_headers(key)
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                # Test query to task list
                resp = await client.get(self.BASE_URL, headers=headers, params={"page_size": 1})
                if resp.status_code == 200:
                    return True, "Successfully connected to Meshy AI API."
                elif resp.status_code in (401, 403):
                    return False, f"Authentication failed: Invalid Meshy API key (HTTP {resp.status_code})."
                else:
                    return False, f"Meshy API error: HTTP {resp.status_code} - {resp.text}"
        except Exception as e:
            return False, f"Connection to Meshy failed: {str(e)}"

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
                "Meshy API Key is not configured. Please set MESHY_API_KEY in backend/.env or configure it in Settings."
            )

        if not output_path:
            raise ValueError("output_path must be specified.")

        headers = self._get_headers()

        if progress_callback:
            await progress_callback("initializing", 5.0)

        # Map style
        art_style = "realistic"
        style_lower = style.lower()
        if "styl" in style_lower or "toon" in style_lower or "cartoon" in style_lower:
            art_style = "cartoon"
        elif "low" in style_lower:
            art_style = "low-poly"

        payload = {
            "mode": "preview",
            "prompt": prompt,
            "art_style": art_style,
            "negative_prompt": negative_prompt or "low quality, bad topology, blurry",
        }

        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(self.BASE_URL, headers=headers, json=payload)
            if resp.status_code not in (200, 201, 202):
                raise RuntimeError(f"Failed to create Meshy generation task: {resp.status_code} - {resp.text}")

            data = resp.json()
            task_id = data.get("result") or data.get("id")
            if not task_id:
                raise RuntimeError("No task ID returned from Meshy API.")

            if progress_callback:
                await progress_callback("generating_mesh", 20.0)

            # Poll for completion
            model_url = None
            max_attempts = 120
            for attempt in range(max_attempts):
                await asyncio.sleep(3.0)

                poll_resp = await client.get(f"{self.BASE_URL}/{task_id}", headers=headers)
                if poll_resp.status_code != 200:
                    continue

                poll_data = poll_resp.json()
                status = poll_data.get("status")
                remote_progress = float(poll_data.get("progress", 0))

                if status == "IN_PROGRESS":
                    mapped_stage = "generating_mesh" if remote_progress < 60 else "generating_texture"
                    if progress_callback:
                        await progress_callback(mapped_stage, min(90.0, 20.0 + remote_progress * 0.7))
                elif status == "SUCCEEDED":
                    model_urls = poll_data.get("model_urls", {})
                    model_url = model_urls.get("glb") or model_urls.get("obj")
                    break
                elif status in ("FAILED", "CANCELED", "EXPIRED"):
                    err = poll_data.get("task_error", {}).get("message", "Task failed")
                    raise RuntimeError(f"Meshy generation failed: {err}")

            if not model_url:
                raise TimeoutError("Meshy generation timed out before output was ready.")

            if progress_callback:
                await progress_callback("optimizing", 92.0)

            # Download GLB
            model_resp = await client.get(model_url, timeout=120.0)
            if model_resp.status_code != 200:
                raise RuntimeError(f"Failed to download generated model from {model_url}")

            output_path.parent.mkdir(parents=True, exist_ok=True)
            with open(output_path, "wb") as f:
                f.write(model_resp.content)

            if progress_callback:
                await progress_callback("completed", 100.0)

            return output_path
