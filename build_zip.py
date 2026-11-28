#!/usr/bin/env python3
"""Build a clean Chrome Web Store / Edge Add-ons submission ZIP package."""

from __future__ import annotations

import argparse
import json
import zipfile
from pathlib import Path

EXT_ROOT = Path(__file__).resolve().parent

ALLOWED_FILES = (
    "manifest.json",
    "background.js",
    "api.js",
    "sidepanel.html",
    "sidepanel.css",
    "sidepanel.js",
    "icons/icon16.png",
    "icons/icon48.png",
    "icons/icon128.png",
)


def build_extension_zip(output_path: Path | None = None) -> Path:
    manifest = json.loads((EXT_ROOT / "manifest.json").read_text(encoding="utf-8"))
    version = str(manifest.get("version") or "1.0.0")
    if output_path is None:
        dist_dir = EXT_ROOT / "dist"
        dist_dir.mkdir(parents=True, exist_ok=True)
        output_path = dist_dir / f"parallel-variable-chrome-extension-v{version}.zip"
    else:
        output_path.parent.mkdir(parents=True, exist_ok=True)

    with zipfile.ZipFile(output_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for rel in ALLOWED_FILES:
            src = EXT_ROOT / rel
            if not src.is_file():
                raise FileNotFoundError(f"Missing required extension file: {rel}")
            zf.write(src, arcname=rel)
    return output_path


def main() -> int:
    parser = argparse.ArgumentParser(description="Package Parallel Variable Chrome/Edge MV3 extension.")
    parser.add_argument("--output", type=Path, default=None, help="Output ZIP file path.")
    args = parser.parse_args()
    out = build_extension_zip(args.output)
    print(f"Built extension package: {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
