import os
import re
from pathlib import Path
from typing import Optional
from app.config import settings


def sanitize_filename(name: str) -> str:
    # Remove unsafe characters
    clean = re.sub(r'[^a-zA-Z0-9_\-\.]', '_', name)
    return clean[:120]


def get_file_size_mb(path: Path | str) -> float:
    p = Path(path)
    if not p.exists() or not p.is_file():
        return 0.0
    return round(p.stat().st_size / (1024 * 1024), 2)


def is_safe_path(target_path: Path | str, base_dir: Path = settings.STORAGE_PATH) -> bool:
    try:
        resolved_target = Path(target_path).resolve()
        resolved_base = base_dir.resolve()
        return resolved_base in resolved_target.parents or resolved_target == resolved_base
    except Exception:
        return False
