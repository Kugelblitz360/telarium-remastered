# Building all eight games

## Environment

The verified workflow uses Windows, PowerShell, Python 3.15, Node.js 24.24.0, 64tass 1.60.3243 and GTK3VICE 3.10 for Windows (x64sc revision 46467M). The wrapper invokes Windows executables. Use a standard VICE installation with its supporting files. Python 3.10 or later is required by the wrapper. Other tool versions may change binary output.

Obtain [Python](https://www.python.org/downloads/windows/), [Node.js](https://nodejs.org/), [64tass](https://tass64.sourceforge.net/) and [VICE](https://vice-emu.sourceforge.io/). No npm packages or pip packages are needed for the build. Pillow is optional for the generator's preview functions. Keep the original font script's bytes unchanged. The Fahrenheit build checks its hash.

Extract this source tree to a writable directory. Open PowerShell there. Replace the sample tool paths with your installations. NODE and TASS can be omitted if `node` and `64tass` are on PATH.

```powershell
$env:NODE = (Get-Command node.exe).Source
$env:TASS = 'C:\Tools\64tass\64tass.exe'
$env:VICE_BIN = 'C:\Tools\VICE\bin'
python --version
& $env:NODE --version
& $env:TASS --version
Get-Item "$env:VICE_BIN\x64sc.exe", "$env:VICE_BIN\cartconv.exe", "$env:VICE_BIN\c1541.exe"
```

## Supply media and build

Use [MEDIA.md](MEDIA.md) to identify the exact revisions. Place the uncompressed images under `media` or use an external folder. The search is recursive and case-sensitive for filenames. Do not rename a different revision to match. A single byte of difference fails the hash check. Use PowerShell's `-LiteralPath` when checking a name with square brackets.

```powershell
python build.py all --media 'D:\C64\Disks' --check
python build.py all --media 'D:\C64\Disks'
```

For one game, run just one of these commands. Each builds both formats. Add `--media` as above if your disks are outside `media`. Append `--check` to verify inputs without invoking the assembler or VICE.

```powershell
python build.py amazon
python build.py dragonworld
python build.py fahrenheit-451
python build.py nine-princes-in-amber
python build.py perry-mason
python build.py rendezvous-with-rama
python build.py wizard-of-oz
python build.py treasure-island
```

Each result is written under `out/<game>/<game>.crt` or `out/<game>/<game>.d81`. Keep working saves elsewhere. The builder refuses to replace a different existing output. A full reference build prints 16 lines ending in `reference match`.

## Pipeline

1. [build.py](../build.py) checks whole-image hashes against [media.json](../media.json), stages only selected sides in a fresh `work` subdirectory and calls `export_charset` to produce the 768-byte alternate font.
2. The common path decodes GCR or flat sectors, follows the DOS chains and validates the file cache. Each original side retains its identity. `sites.json` supplies revision-specific locations so the other seven games can build without any Fahrenheit disks. Its hexadecimal keys reference the Fahrenheit routine, and its decimal pairs give a matched target address and count of matching bytes in the original comparison window. Native installation still checks the instructions and pointer relationships.
3. Fahrenheit uses `build-ef.mjs 9` for the cumulative save-enabled build. Its `world.mjs` regenerates the SAL tables under `work/<run>/fahrenheit-451/analysis/sal`. The other seven use `extract.mjs` and `build.mjs` with the full game ID.
4. 64tass assembles the kernel, helpers and sparse overlays. The linker applies patches to local copies and passes the ROM image to cartconv as EasyFlash type 32.
5. The builder runs x64sc in PAL warp mode with cartridge write-back disabled. It stops first at $C100, then at $1900 and saves 64 KiB of RAM. This step gives the D81 builder the initialized program after the cartridge installer has run. The resulting disk runs independently.
6. `diskbuild.mjs` assembles the 1581 loader, replaces flash-specific services, formats a D81 with c1541 and writes the private sector area. `padding.json` reproduces sparse VICE power-on bit flips only in unused RAM behind color memory and the final rounded page. The builder bounds these addresses before applying the masks.
7. SHA-256 checks cover the entire CRT including its name field and all 819,200 D81 bytes. The Treasure Island release uses the CRT name EasyFlash. Do not enable write-back on build outputs before comparing hashes.

## Troubleshooting

- **Missing or incorrect SHA-256** — Check names, archive extraction and sides A to D. Use `Get-FileHash -Algorithm SHA256 -LiteralPath 'path'`.
- **Assembler or monitor failure** — Check the tool paths and VICE ROM installation. The capture times out after 120 seconds. Check the generated `telarium/d81/<game>.mon` in the reported private work tree.
- **Different output digest** — Check tool versions and line endings, then compare the staged linker maps. Changes to program code intentionally invalidate a reference digest. Inspect modified output inside the work tree before updating a fork's expectations.
- **Disk space** — Every build has its own private working directory. After closing VICE, discard only the particular generated work directory you no longer need. Never upload it.

## Playing the results

For EasyFlash attach a writable copy of the CRT, enable VICE cartridge write-back (`-easyflashcrtwrite`) and exit normally to persist changes. No drive is required. For D81 detach the cartridge, use a 1581 as device 8, enable true drive emulation, disable virtual device traps and mount a writable copy. At BASIC enter

```text
LOAD "START",8
RUN
```

Wait for the prompt after a scene change. Use G when offered a game or demo. Use SAVE and RESTORE and select a digit. Ignore instructions to prepare a save disk. Do not transfer saves between formats. Never validate, reformat or add unrelated files to these D81 images. Back up the entire image.


## Comparing builds

Use separate checkout directories when comparing releases. After building Dragonworld and Fahrenheit 451 for v1.2.0, run `python tests/story.py` to check the four corrected modules across both formats. See [the story checks](STORY-FIXES.md). The builder preserves existing outputs if the expected bytes change. See [version comparison instructions](V1.1.md) for test commands and the distinction between release measurements and intermediate profiles.
