#!/usr/bin/env python3
"""Build clean source bundles, copy final videos, and write release checksums."""

from __future__ import annotations

import argparse
import hashlib
import shutil
import zipfile
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
PROJECTS = {
    "desktop": ["desktop"],
    "story-video": ["story-video"],
    "tutorial-video": ["tutorial-video"],
    "complete": ["desktop", "story-video", "tutorial-video"],
}
SKIP_DIRS = {".git", ".checks", "node_modules", "__pycache__", ".cache"}
SKIP_FILES = {".DS_Store", "Thumbs.db"}


def included(path: Path) -> bool:
    parts = path.parts
    if any(part in SKIP_DIRS for part in parts) or path.name in SKIP_FILES:
        return False
    if path.suffix.lower() in {".pyc", ".log"}:
        return False
    if any(part == "output" or part.startswith("output-") for part in parts):
        return False
    return True


def add_project(zf: zipfile.ZipFile, project: str) -> None:
    for path in sorted((ROOT / project).rglob("*")):
        if not path.is_file() or not included(path.relative_to(ROOT)):
            continue
        zf.write(path, Path("millennium-desktop-video") / path.relative_to(ROOT))


def make_zip(name: str, projects: list[str], output: Path) -> None:
    with zipfile.ZipFile(output, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for project in projects:
            add_project(zf, project)
        zf.write(ROOT / "THIRD_PARTY_NOTICES.md", "millennium-desktop-video/THIRD_PARTY_NOTICES.md")
        if name == "complete":
            for filename in ("README.md", ".gitignore"):
                zf.write(ROOT / filename, Path("millennium-desktop-video") / filename)


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--story-video", type=Path, required=True, help="Final 2K story film")
    parser.add_argument("--tutorial-1080p", type=Path, required=True, help="Final tutorial 1080p render")
    parser.add_argument("--tutorial-2k", type=Path, required=True, help="Final tutorial 2K render")
    parser.add_argument("--output", type=Path, default=ROOT / "release-assets")
    args = parser.parse_args()
    output = args.output.resolve()
    output.mkdir(parents=True, exist_ok=True)

    for key, projects in PROJECTS.items():
        filename = f"millennium-{key}-source.zip"
        make_zip(key, projects, output / filename)

    videos = {
        "story-rules-horror-2k-180s.mp4": args.story_video,
        "tutorial-full-1080p.mp4": args.tutorial_1080p,
        "tutorial-full-2k.mp4": args.tutorial_2k,
    }
    for filename, source in videos.items():
        source = source.resolve(strict=True)
        if source.suffix.lower() != ".mp4":
            raise SystemExit(f"Expected an MP4 file: {source}")
        shutil.copy2(source, output / filename)

    artifacts = sorted(p for p in output.iterdir() if p.is_file() and p.name != "release-SHA256SUMS.txt")
    sums = "".join(f"{sha256(path)}  {path.name}\n" for path in artifacts)
    (output / "release-SHA256SUMS.txt").write_text(sums, encoding="utf-8", newline="\n")
    for path in artifacts:
        print(f"{path.name}\t{path.stat().st_size}\t{sha256(path)}")
    print(f"release-SHA256SUMS.txt\t{len(sums.encode('utf-8'))}")


if __name__ == "__main__":
    main()
