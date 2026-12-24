"""Check source metadata without game media. Optionally verify a pristine out/ tree."""
import argparse
import csv
import hashlib
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]


def require(condition, label):
    if not condition:
        raise SystemExit(f"Check failed: {label}")


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--outputs", type=Path, help="directory with the eight build folders")
    args = parser.parse_args()
    games = json.loads((ROOT / "media.json").read_text(encoding="utf-8"))
    sites = json.loads((ROOT / "src/telarium/sites.json").read_text(encoding="utf-8"))
    require(len(games) == 8 and set(sites) == set(games) - {"fahrenheit-451"}, "game IDs")
    table = (ROOT / "docs/MEDIA.md").read_text(encoding="utf-8")
    commands = (ROOT / "docs/BUILD.md").read_text(encoding="utf-8")
    names = set()
    for game, entry in games.items():
        require(f"python build.py {game}" in commands, game)
        require(len(entry["sources"]) == len(entry["sha256"]) == 4, game)
        for name, sha in zip(entry["sources"], entry["sha256"]):
            require(re.fullmatch("[0-9a-f]{64}", sha) and f"`{name}`|`{sha}`" in table, name)
            names.add(name)
        require(set(entry["outputs"]) == {"crt", "d81"}, game)
        for ext, sha in entry["outputs"].items():
            require(re.fullmatch("[0-9a-f]{64}", sha), game)
            if args.outputs:
                path = args.outputs / game / f"{game}.{ext}"
                require(digest(path) == sha, path)
    require(len(names) == 32, "unique input names")
    for filename, rows in [("handlers.csv", 121), ("trill.csv", 104)]:
        with (ROOT / "docs" / filename).open(encoding="utf-8", newline="") as stream:
            require(len(list(csv.DictReader(stream))) == rows, filename)
    for page in [*ROOT.glob("*.md"), *(ROOT / "docs").glob("*.md")]:
        prose = re.sub(r"`[^`\n]+`", "", page.read_text(encoding="utf-8"))
        for link in re.findall(r"\]\(([^)]+)\)", prose):
            if "://" not in link:
                target = (page.parent / link.split("#")[0]).resolve()
                require(target.is_relative_to(ROOT) and target.exists(), f"{page.name} -> {link}")
    require(digest(ROOT / "c64_mc_aa_font.py") ==
            "6b0a42d3e6804f5abc85da76ad2d201f9cbac80fbf5c207969425fda97448780", "font")
    print("Source checks passed for eight titles and 32 input records.")
    if args.outputs:
        print("All 16 reference outputs match.")


if __name__ == "__main__":
    main()

