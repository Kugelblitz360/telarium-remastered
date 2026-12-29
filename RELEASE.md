# Telarium Remastered v1.2.0

This source release fixes four issues in Dragonworld and Fahrenheit 451 on EasyFlash and Commodore 1581. The other six games build byte-for-byte identically to v1.1.0.

## Dragonworld

- The crystal cupola now checks that you are carrying the tuning fork. Dropping it prevents the action. Retrieving it lets you break the crystal once.
- Three references in the mirror hall and cupola now load DGWTFORK. The original SID sound data is unchanged.

## Fahrenheit 451

- Examining the grate or leaves after opening the grate now reveals the exposed drainpipe. Opening the grate twice gives the original already-open response.
- DIAL NYC-645 restores the missing thought for the day. The neighboring messages and NYC-555 remain available.

## Documentation and checks

The text editions of Easter Eggs and other Secrets and Game Bugs fixed cover all eight adventures. The technical notes explain the SAL edits and how to reproduce them. Run `python tests/story.py` after building the two affected titles to check the four image hashes and compare the corrected modules across formats.

Targeted gameplay checks passed in PAL and NTSC VICE on both formats, including SID register traces. These were scene checks, not new full playthroughs. Physical hardware was not tested.

## Building and upgrading

Use the [build guide](https://github.com/Kugelblitz360/telarium-remastered/blob/v1.2.0/docs/BUILD.md) and supply your own matching disk sides. The source archive includes the tools, documentation, tests, font generator and input checksums. No game images, extracted game files, screenshots, saved positions or emulator ROMs are included.

Build into a fresh directory. Keep your previous writable images because they contain your saves. No automatic migration is provided.
