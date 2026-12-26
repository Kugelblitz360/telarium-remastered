# Multi-line bitmap scrolling

This revision keeps TRILL's word wrapping, logical cursor, line counts and page decisions. It combines consecutive physical moves of the same text window. The comparison build is the single-row renderer, which already includes the native inventory improvements.

## PAL measurements

VICE x64sc 3.10, revision 46467M, PAL, 985,248 emulated cycles per second. Timings cover command submission through the settled prompt and include parsing, drawing and the end of the turn. The controlled measurements use EasyFlash with no drive. Each pair starts in the same position with the same preceding text.

|INVENTORY|Font|Single row|Multi-line|Elapsed time saved|Moves|
|---|---|---:|---:|---:|---|
|Amazon|Original|6.205 s|3.977 s|35.9%|16 → 3|
|Amazon|Multicolor|7.234 s|4.184 s|42.2%|16 → 3|
|Dragonworld|Original|2.161 s|1.689 s|21.8%|7 → 2|
|Dragonworld|Multicolor|2.413 s|1.767 s|26.7%|7 → 2|

For Amazon, restore the courtesy-booth position, select the font, GET BACKPACK, EXAMINE BACKPACK, then INVENTORY. The 13-item list took 6,113,021 → 3,918,614 cycles in the original font and 7,126,923 → 4,122,157 in multicolor. The buffer committed 6 + 6 + 4 lines. Dragonworld's opening beach had 100 talmas and five items. The corresponding cycle counts were 2,128,725 → 1,664,079 and 2,377,044 → 1,741,394, with 6 + 1 lines. No save data is distributed.

The [command log](multiline-cycles.csv) records a second sequence. Amazon on cartridge switches fonts between two passes, so the second list involves 17 scroll requests. Amazon on D81 uses the opening position with an empty inventory. Other titles use two INVENTORY and three LOOK commands in each font, with F1 between passes and again at the end. The scroll column counts logical one-line requests. The final LOOK on EasyFlash gave these reductions.

|Game|Original font|Multicolor|
|---|---:|---:|
|Dragonworld|23.8%|29.0%|
|Fahrenheit 451|30.5%|36.4%|
|Nine Princes in Amber|14.6%|18.4%|
|Perry Mason|25.7%|30.7%|
|Rendezvous with Rama|18.4%|23.0%|
|The Wizard of Oz|23.6%|28.8%|
|Treasure Island|30.6%|36.7%|

Single lines separated by other screen writes cannot combine. Small commands can be slightly slower. For instance Rama's two isolated inventory scrolls cost about 0.5% extra in the original font.

## How the code works

[The assembly](../src/telarium/multi.tas) occupies the former 1541 transfer block at $0400–$0825 or $04C0–$08E5 in Amazon and Rama. The 1,062 bytes include two 240-byte planes for glyphs and ink indices. Each line has a pitch of 40 cells. A reserved ink value of $FF marks cells that retain the kernel's blank fill. No save area or VM heap is used.

1. At the end of window setup, request records the original pointers and checks the rectangle. A new bottom line starts with blank cells. Windows shorter than seven rows keep the immediate path. The buffer can never displace the entire window.
2. batchemit checks the physical column and row. It records only writes to the newest line. Input checks, blocking key reads, graphics dispatch, clears, incompatible writes, a changed window or a seventh request flush pending output. The original routines still receive the same input.
3. For N pending lines the retained bitmap source starts N × 320 bytes beyond the destination. [The row loop](../src/telarium/row.tas) and [metadata copier](../src/telarium/scroll.tas) move the surviving cells once, including tags and reconstructed multicolor ink. Source and destination each advance one physical row. The original first-cell ink is propagated for blank rows.
4. The renderer replays new glyphs with the existing font code, skipping margins in narrow windows. It restores the memory mapping, VM argument pointer and kernel scratch bytes. The buffer is empty before F1 redraws text or the game waits for a page key. The intermediate animation now advances in groups of lines.

## Verification and reproduction

All eight CRT and eight D81 builds were tested on PAL against the previous native scrolling build. Each checkpoint compares the PNG, 8,000 bitmap bytes, 1,000 screen bytes, 1,000 character tags, physical color RAM low nibbles and font mode. The comparison is between versions using the same font. The upper half of a color RAM read is open bus.

Rama's live clock crossed a minute boundary during the cartridge test. At the second multicolor LOOK the faster run still showed 00:00 where the baseline showed 00:01. Only the clock digit differed. Waiting 122 timer interrupts before that command brought the captures within one PAL frame of each other and matched the entire screen. The CSV retains the original unpaced timings and flags the difference.

The dedicated EasyFlash pagination test uses the Wizard of Oz opening. The first three waits show <MORE> at cell offset 748 in the 28-column window. Both transitions to the next page issue 15 logical scrolls, combined as 6 + 6 + 3. The test compares those waits, the closing text and the illustrated first room in both fonts. The F1 run switches at the first page. Other games were checked at their command boundaries for identical logical scroll sequences and input behavior. This is targeted coverage, not an end-to-end replay, hardware test or NTSC certification.

Set VICE_BIN as described in [BUILD.md](BUILD.md). Provide a pristine output directory from the intermediate single-row build. The general runner starts from the opening positions without private saves. All tests run on disposable copies.

~~~powershell
python tests/scroll.py all --reference ..\single-row\out
python tests/scroll.py all --reference ..\single-row\out --disk
python tests/pagination.py --reference ..\single-row\out
~~~
