from typing import Dict, Optional, Tuple
from app.config import settings
from app.services.ai_provider.base import BaseAIProvider
from app.services.ai_provider.builtin_provider import BuiltinProceduralProvider
from app.services.ai_provider.tripo_provider import TripoAIProvider
from app.services.ai_provider.meshy_provider import MeshyAIProvider
from app.services.ai_provider.huggingface_provider import HuggingFaceProvider
from app.services.ai_provider.local_provider import LocalInferenceProvider


class AIProviderManager:
    def __init__(self):
        self.providers: Dict[str, BaseAIProvider] = {
            "builtin": BuiltinProceduralProvider(),
            "tripo": TripoAIProvider(),
            "meshy": MeshyAIProvider(),
            "huggingface": HuggingFaceProvider(),
            "local": LocalInferenceProvider(),
        }

    def get_provider(self, name: Optional[str] = None) -> BaseAIProvider:
        provider_name = (name or settings.ACTIVE_PROVIDER or "builtin").lower()
        if provider_name in self.providers and self.providers[provider_name].is_configured():
            return self.providers[provider_name]
        # Always fallback to builtin if requested provider is not configured
        return self.providers.get("builtin", self.providers.get("tripo"))

    def is_any_configured(self) -> bool:
        return any(p.is_configured() for p in self.providers.values())

    def get_provider_status(self) -> Dict[str, Dict]:
        return {
            "builtin": {
                "id": "builtin",
                "name": "Built-in Procedural Generator",
                "configured": True,
                "description": "Generates 3D meshes from text prompts using procedural geometry. No API key required.",
                "requiredEnv": "",
            },
            "tripo": {
                "id": "tripo",
                "name": "Tripo3D API",
                "configured": self.providers["tripo"].is_configured(),
                "description": "State-of-the-art fast text-to-3D PBR mesh generation.",
                "requiredEnv": "TRIPO_API_KEY",
            },
            "meshy": {
                "id": "meshy",
                "name": "Meshy AI API",
                "configured": self.providers["meshy"].is_configured(),
                "description": "High-fidelity 3D generative model with stylization options.",
                "requiredEnv": "MESHY_API_KEY",
            },
            "huggingface": {
                "id": "huggingface",
                "name": "Hugging Face (TRELLIS / Hunyuan3D)",
                "configured": self.providers["huggingface"].is_configured(),
                "description": "Open-weights text-to-3D models via Hugging Face Inference.",
                "requiredEnv": "HF_TOKEN",
            },
            "local": {
                "id": "local",
                "name": "Local Self-Hosted Endpoint",
                "configured": self.providers["local"].is_configured(),
                "description": "Self-hosted Hunyuan3D / TRELLIS GPU server.",
                "requiredEnv": "LOCAL_INFERENCE_URL",
            },
        }

    async def test_provider(self, provider_name: str, key: Optional[str] = None) -> Tuple[bool, str]:
        p = self.get_provider(provider_name)
        return await p.test_connection(key)

    def set_key(self, provider_name: str, key: str):
        settings.update_provider_key(provider_name, key)
        if provider_name == "tripo":
            self.providers["tripo"] = TripoAIProvider(key)
        elif provider_name == "meshy":
            self.providers["meshy"] = MeshyAIProvider(key)
        elif provider_name == "huggingface":
            self.providers["huggingface"] = HuggingFaceProvider(key)
        elif provider_name == "local":
            self.providers["local"] = LocalInferenceProvider(key)


provider_manager = AIProviderManager()
