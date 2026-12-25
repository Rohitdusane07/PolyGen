from abc import ABC, abstractmethod
from pathlib import Path
from typing import Optional, Callable, Tuple, Any, Dict


class BaseAIProvider(ABC):
    name: str

    @abstractmethod
    def is_configured(self) -> bool:
        """Return True if required API keys / credentials are provided."""
        pass

    @abstractmethod
    async def test_connection(self, api_key: Optional[str] = None) -> Tuple[bool, str]:
        """Test authentication and connectivity with the provider."""
        pass

    @abstractmethod
    async def generate_text_to_3d(
        self,
        prompt: str,
        negative_prompt: str = "",
        style: str = "Stylized",
        quality: str = "standard",
        output_path: Optional[Path] = None,
        progress_callback: Optional[Callable[[str, float], Any]] = None,
    ) -> Path:
        """
        Execute actual text-to-3D inference and write the resulting 3D model (GLB) to disk.
        Reports real progress and stages via progress_callback(stage, progress_percent).
        """
        pass
