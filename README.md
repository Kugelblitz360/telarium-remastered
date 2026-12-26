# Telarium Remastered v1.1.0

Remastered in December 2026 by Boris Schneider-Johne (docbobo) and GPT-6.3 Astra

**Faster INVENTORY and bitmap scrolling across eight C64 adventures.** In PAL VICE the multicolor Amazon backpack took 4.18 seconds, down from 8.74. Dragonworld's opening inventory took 1.77 seconds, down from 5.38. The gains depend on the items and the number of lines that scroll.

[Release notes](RELEASE.md) · [Implementation guide](docs/V1.1.md) · [All 48 measurements](docs/BENCHMARKS.md) · [Build instructions](docs/BUILD.md)

Build a standalone **EasyFlash CRT** and **Commodore 1581 D81** for any of eight Commodore 64 adventures. This is a source release. It contains the conversion tools, 6502 assembly, font generator and research notes. Supply your own four matching disk sides per game. No game images, extracted resources, emulator ROMs or ready-to-play binaries are included.

| Telarium | Windham Classics |
|---|---|
| Amazon | The Wizard of Oz |
| Dragonworld | Treasure Island |
| Fahrenheit 451 | |
| Nine Princes in Amber | |
| Perry Mason – The Case of the Mandarin Murder | |
| Rendezvous with Rama | |

## Start here

1. Check the [32 original filenames and SHA-256 digests](docs/MEDIA.md). Only the selected title's four sides are required for an individual build.
2. Follow the [Windows build instructions](docs/BUILD.md) to configure Python, Node.js, 64tass and VICE.
3. For example, put the four Oz images in `media` and run the following from the repository root.

```powershell
python build.py wizard-of-oz --check
python build.py wizard-of-oz
```

The builder checks the resulting files against [the release hashes](media.json). Build results, disk dumps and analysis intermediates stay local.

## What changed

Version 1.1 adds native inventory searches, a row copier and a buffer that combines up to six scroll requests. See [the changes from v1.0](docs/V1.1.md) for the call sites and memory layout. Save formats and original media requirements are unchanged. Back up writable images before upgrading.

The remaster keeps the original story interpreters and replaces selected hot paths with native 6502 code. Each volume includes the original logical sides. EasyFlash adds a cache of decoded illustrations. The disk version reads compressed pictures to keep serial transfers smaller. Press **F1** at an adventure prompt to switch between the original lettering and a shaded multicolor font.

**No separate save game disks are needed.** Use SAVE and RESTORE with slots 0–9 on a writable copy. Keep the whole image. The original manuals, maps and inserts remain important for puzzles.

## Developer guide

- [SAL and TRILL](docs/SAL.md) follows a command from the parser to a room, decodes a branch and shows how to reproduce the rule audit.
- [SAL handler table](docs/handlers.csv) and [TRILL VM slots](docs/trill.csv) record distinct instruction sets.
- [Runtime and storage](docs/RUNTIME.md) covers memory layout, image encoding, text, bank switching, disk sectors and saves.
- [Title changes and verification](docs/TESTING.md) separates release playthroughs from source reproducibility checks.
- [Credits and rights](CREDITS.md) identifies the original teams, tools and contributions. [Release notes](RELEASE.md) summarize this source edition.

This is an independent preservation and development project. Please keep games, saved states, generated rule listings and proprietary data out of issues and pull requests.
