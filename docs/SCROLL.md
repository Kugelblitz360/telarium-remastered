> Historical baseline for [multi-line scrolling](MULTILINE.md). These measurements refer to the earlier single-row release.

# Native bitmap scrolling on PAL

The previous inventory revision already used 6502 code to copy eight bytes per character. This revision moves the screen, character tags and bitmap by row. It also batches color RAM writes. SAL still decides what to print, where to wrap and when to pause. No story data, save layout or font design changed.

## INVENTORY under controlled conditions

PAL x64sc 3.10, revision 46467M, EasyFlash. Elapsed time runs from command submission to the next settled input prompt at 985,248 emulated cycles per second. VICE warp changes the host waiting time only. Each comparison starts with the same font, items, previous output and scroll count. The baseline includes the native inventory and vocabulary improvements.

|Location and font|Scrolls|Before|After|Time saved|Scroll cycles before → after|
|---|---:|---:|---:|---:|---:|
|Amazon, original|16|6.824 s|6.205 s|9.1%|3,396,884 → 2,787,054|
|Amazon, multicolor|16|8.133 s|7.234 s|11.1%|4,659,706 → 3,773,843|
|Dragonworld, original|7|2.307 s|2.161 s|6.4%|838,711 → 694,411|
|Dragonworld, multicolor|7|2.624 s|2.413 s|8.1%|1,140,393 → 932,683|

Amazon used a previous courtesy-booth save in slot 3 on a disposable cartridge. Select the font before GET BACKPACK, then EXAMINE BACKPACK and INVENTORY. The list includes 13 item lines. Dragonworld used the opening beach with five carried objects and 100 talmas. The scroll measurements run from $0CF5 to $0DE5 in Amazon and $0BDA to $0CCA in Dragonworld. They include the bottom-row clear. Small differences from older profiles reflect the measurement boundaries. The scroll time is included in the total.

Scrolling alone consumed 17.2–19.0% fewer cycles in these four runs. Amazon still moves 122,880 bitmap bytes across 16 full-width scrolls. A command that fits in the window gains essentially nothing from this change.

## Additional EasyFlash checks

Last LOOK in a series of three, preceded by two INVENTORY commands. Percentages are reductions in elapsed command time. Window height and scroll count differ between games.

|Game|Original font|Multicolor|
|---|---:|---:|
|Fahrenheit 451|7.6%|9.3%|
|Nine Princes in Amber|4.6%|6.1%|
|Perry Mason|8.0%|9.9%|
|Rendezvous with Rama|5.6%|7.1%|
|The Wizard of Oz|6.6%|8.2%|
|Treasure Island|7.4%|9.0%|

## Implementation

- [row.tas](../src/telarium/row.tas) replaces 105 bytes at $0C30–$0C98, shifted by $011B on Amazon and Rama. [font-hooks.mjs](../src/telarium/font-hooks.mjs) verifies the original bytes on the common linker path. Fahrenheit includes the same routines through its sparse font overlay.
- [scroll.tas](../src/telarium/scroll.tas) uses the caller's width in $5C and borrows $5D/$5E until the blanker reinitializes them. Each source row starts 40 cells or 320 bitmap bytes above its destination in address space. Rows move top to bottom. Within a row the source and destination do not overlap. The descending loop copies eight bytes per iteration. A zero byte count means 256 bytes. For widths over 32 the high portion moves first.
- Tags and screen bytes use separate loops. The original font skips the ink flush. Multicolor mode reconstructs the original core inks from screen bytes, stacking up to 40 values right to left. The resident stub briefly masks IRQs and exposes I/O once per row to write $D800 color RAM left to right. The original last-line blanker still runs. F1 can redraw surviving text using the same metadata.
- D81 uses the same installed kernel and renderer. The disk test used a 1581 with true drive emulation. The Amazon disk test starts at the opening with an empty inventory. The loaded backpack measurement above is cartridge only.

## Screen verification

All 206 matched screen pairs passed. This includes 16 starting screens, 186 command and font-toggle checkpoints, and four separate controlled inventory comparisons.

The [cycle log](scroll-cycles.csv) uses the initial letter of each game, with W for Wizard and T for Treasure. Each row represents one command or F1 press. The repeated Amazon cartridge sequence changes fonts between two passes, so its second inventory has 17 scrolls. The separate controlled timings above use 16 for both fonts.

For each matched checkpoint compare the screenshot PNG, 8,000 bitmap bytes at $E000, 1,000 screen bytes behind I/O at $D800, 1,000 tags at $DC00, the font flag at $D600 and the 1,000 physical color RAM nibbles. The upper four bits of a color RAM read are open bus. Screens are compared **within each font**, before versus after the patch. This covers settled screens and F1 transitions, not every raster during a scroll or a complete playthrough. Observed game windows were full width. NTSC and hardware were not tested.

After building, set VICE_BIN as in [BUILD.md](BUILD.md). Provide a separate pristine output tree from the inventory revision. The [test runner](../tests/scroll.py) uses the opening positions without private save data. It stores disposable copies and monitor captures under work.

~~~powershell
python tests/scroll.py all --reference ..\inventory\out
python tests/scroll.py all --reference ..\inventory\out --disk
~~~

