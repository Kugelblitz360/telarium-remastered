"""Build from four verified images per title, without modifying the inputs."""
from pathlib import Path
import argparse
import hashlib
import json
import os
import runpy
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parent
GAMES = json.loads((ROOT / "media.json").read_text(encoding="utf-8"))


def digest(data):
    return hashlib.sha256(data).hexdigest()


def inputs(base, games):
    """Match literal filenames even when they contain glob metacharacters."""
    wanted = {name: h for g in games for name, h in zip(
        GAMES[g]["sources"], GAMES[g]["sha256"], strict=True)}
    found = {}
    for folder, _, names in os.walk(base):
        for name in wanted.keys() & set(names):
            p = Path(folder) / name
            if digest(p.read_bytes()) == wanted[name]:
                found[name] = p
    missing = wanted.keys() - found.keys()
    if missing:
        raise SystemExit("Missing or incorrect SHA-256\n" + "\n".join(sorted(missing)))
    print("Verified", len(found), "disk sides", flush=True)
    return found


def build(game, files, work, node, env):
    cfg = GAMES[game]
    common = work / "telarium"
    root = work / game
    disks = root / "input/disk"
    disks.mkdir(parents=True)
    for name in cfg["sources"]:
        shutil.copyfile(files[name], disks / name)

    def invoke(script, *args, cwd=common):
        print(game, script, flush=True)
        subprocess.run([node, script, *args], cwd=cwd, env=env, check=True)

    # Fahrenheit has its own SAL compiler and kernel. The other seven
    # games share a parameterized runtime, with revision-specific sites.
    if game == "fahrenheit-451":
        invoke("build-ef.mjs", "9", cwd=root)
        invoke("world.mjs", cwd=root)
        cart = root / "build/Fahrenheit451-Save.crt"
    else:
        (root / "src").mkdir()
        (root / "src/game.json").write_text(json.dumps(cfg), encoding="utf-8")
        invoke("extract.mjs", game)
        invoke("build.mjs", game)
        cart = root / "build" / (game + ".crt")

    # Capture the initialized interpreter before user input. This RAM dump
    # belongs only in the build tree. No cartridge is needed to play a D81.
    invoke("bootram.mjs", game)
    invoke("diskbuild.mjs", game)
    out = ROOT / "out" / game
    out.mkdir(parents=True, exist_ok=True)
    for src in (cart, common / "d81" / (game + ".d81")):
        data = src.read_bytes()
        dest = out / (game + src.suffix)
        if dest.exists() and dest.read_bytes() != data:
            raise SystemExit(f"Preserving existing file {dest}. Move it before rebuilding.")
        if digest(data) != cfg["outputs"][src.suffix[1:]]:
            raise SystemExit(f"Unexpected {src.name} SHA-256 {digest(data)}. Inspect {src}")
        dest.write_bytes(data)
        h = digest(data)
        print(dest, h, "reference match", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("game", choices=["all", *GAMES])
    parser.add_argument("--media", type=Path, default=ROOT / "media")
    parser.add_argument("--check", action="store_true", help="verify input hashes only")
    opt = parser.parse_args()
    games = list(GAMES) if opt.game == "all" else [opt.game]
    files = inputs(opt.media, games)
    if opt.check:
        return
    env = dict(os.environ, BUILD_PYTHON=sys.executable)
    node = shutil.which(os.getenv("NODE", "node"))
    tass = shutil.which(os.getenv("TASS", "64tass"))
    vice = Path(os.environ.get("VICE_BIN", ".")).resolve()
    if not node or not tass or not all((vice / (name + ".exe")).is_file()
                                       for name in ("x64sc", "cartconv", "c1541")):
        raise SystemExit("Check NODE, TASS and VICE_BIN as described in docs/BUILD.md")
    env.update(TASS=str(Path(tass).resolve()), VICE_BIN=vice.as_posix())
    node = str(Path(node).resolve())
    # New staging tree on every run prevents stale monitor dumps or analyses.
    (ROOT / "work").mkdir(exist_ok=True)
    work = Path(tempfile.mkdtemp(dir=ROOT / "work"))
    print("Private build tree", work, flush=True)
    shutil.copytree(ROOT / "src", work, dirs_exist_ok=True)
    font = work / "c64_mc_aa_font.py"
    shutil.copyfile(ROOT / font.name, font)
    runpy.run_path(str(font))["export_charset"](work / "telarium/aa.bin")
    for game in games:
        build(game, files, work, node, env)


if __name__ == "__main__":
    main()


