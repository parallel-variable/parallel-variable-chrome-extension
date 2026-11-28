"""Compliance and packaging tests for Parallel Variable Chrome/Edge MV3 extension."""

from __future__ import annotations

import json
import re
import struct
import sys
import zipfile
from pathlib import Path

EXT_ROOT = Path(__file__).resolve().parents[1]
if str(EXT_ROOT) not in sys.path:
    sys.path.insert(0, str(EXT_ROOT))

from build_zip import ALLOWED_FILES, build_extension_zip


def _read_png_dimensions(path: Path) -> tuple[int, int]:
    raw = path.read_bytes()
    assert raw[:8] == b"\x89PNG\r\n\x1a\n", f"{path.name} is not a valid PNG"
    width, height = struct.unpack(">II", raw[16:24])
    return width, height


def test_manifest_mv3_strict_minimal_permissions():
    manifest = json.loads((EXT_ROOT / "manifest.json").read_text(encoding="utf-8"))
    assert manifest["manifest_version"] == 3
    assert set(manifest["permissions"]) == {"contextMenus", "sidePanel", "storage"}
    assert manifest["host_permissions"] == ["https://api.parallelvariable.com/*"]

    # Ensure dangerous/broad permissions are absent
    raw_manifest = json.dumps(manifest)
    for forbidden in ("<all_urls>", "http://*/*", "https://*/*", '"tabs"', '"cookies"', '"history"'):
        assert forbidden not in raw_manifest

    assert (EXT_ROOT / manifest["background"]["service_worker"]).is_file()
    assert (EXT_ROOT / manifest["side_panel"]["default_path"]).is_file()


def test_extension_icons_exist_and_match_exact_dimensions():
    manifest = json.loads((EXT_ROOT / "manifest.json").read_text(encoding="utf-8"))
    icons = manifest["icons"]
    for size_str in ("16", "48", "128"):
        icon_path = EXT_ROOT / icons[size_str]
        assert icon_path.is_file()
        w, h = _read_png_dimensions(icon_path)
        expected = int(size_str)
        assert (w, h) == (expected, expected)


def test_blackbox_security_zero_internal_ports_or_key_leaks():
    runtime_files = [
        EXT_ROOT / "manifest.json",
        EXT_ROOT / "background.js",
        EXT_ROOT / "api.js",
        EXT_ROOT / "sidepanel.html",
        EXT_ROOT / "sidepanel.css",
        EXT_ROOT / "sidepanel.js",
    ]
    secret_pattern = re.compile(r"pv_sk_[A-Za-z0-9_-]{12,}")
    for path in runtime_files:
        text = path.read_text(encoding="utf-8")
        assert "18201" not in text, f"Internal port 18201 found in {path.name}"
        assert "18202" not in text, f"Internal port 18202 found in {path.name}"
        assert "127.0.0.1" not in text and "localhost" not in text, f"Localhost URL found in {path.name}"
        assert not secret_pattern.search(text), f"Hardcoded API key found in {path.name}"
        assert "console.log(" not in text, f"console.log should not appear in {path.name}"


def test_build_zip_produces_clean_store_package(tmp_path):
    zip_path = build_extension_zip(tmp_path / "pv-ext.zip")
    assert zip_path.is_file()
    with zipfile.ZipFile(zip_path, "r") as zf:
        names = set(zf.namelist())
    assert names == set(ALLOWED_FILES)
    assert all(not n.startswith("tests/") for n in names)
    assert all(not n.endswith(".md") for n in names)
    assert "build_zip.py" not in names
