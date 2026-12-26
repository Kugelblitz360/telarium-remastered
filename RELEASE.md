# Telarium Remastered v1.1.0

This developer release builds all eight C64 adventures for EasyFlash and the Commodore 1581. Supply the same 32 original disk sides used by v1.0.0. The archive contains source, build tools, tests, documentation and hashes. Game media and personal saves stay out of the repository.

## Changes since v1.0.0

- Native 6502 code scans carried objects and resolves vocabulary names. Each game retains its own item order and special cases.
- Bitmap scrolling moves rows of pixels, tracks character identity for F1 and writes multicolor ink in batches.
- The renderer groups up to six consecutive line moves. TRILL keeps control of line wrapping, page breaks and input.
- The source includes PAL test runners, a 48-case comparison and a verification record for all 16 output images.

In PAL VICE with multicolor text on EasyFlash, Amazon's 13-item backpack went from 8.74 to 4.18 seconds. Dragonworld's five-item beach inventory went from 5.38 to 1.77 seconds. These are command timings. They do not predict the duration of a complete game.

## Upgrading and testing

Use a fresh build directory. Keep old writable images, which contain your saved positions. No save conversion or automatic migration is included. The initial D81 inventory may still take about nine seconds in Amber, Oz and Treasure Island.

All eight adventures reached successful endings on both formats in the v1.0 campaign. Version 1.1 received targeted PAL tests in VICE with both fonts, including all three opening MORE prompts in Oz on cartridge. Full playthroughs and NTSC tests were not repeated for this version. No physical hardware verification is claimed.

See docs/BUILD.md for installation, docs/V1.1.md for implementation details and docs/BENCHMARKS.md for results. Use the original manuals, maps and inserts when playing. They contain clues absent from the game files.
