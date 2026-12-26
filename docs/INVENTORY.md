> Historical baseline for the [scrolling revision](SCROLL.md). Timings below predate the row copier.

# Faster INVENTORY on PAL

The inventory-only development build changed the TRILL interpreter in eight C64 games. The earlier player and source releases remain separate. Use fresh copies of the new images. Keep your saved cartridges and disks. Replacing a writable image also replaces its saves.

## What was slow

The original VM repeatedly reads the location of each possible object. Even an empty list takes a full scan. Printing some items also requires a reverse vocabulary lookup. The game has an object number and must find the matching word and tag in its dictionary. On the Dragonworld beach the original INVENTORY took 4,988,960 PAL cycles. A VICE trace attributed about 2.77 million cycles to code on TRILL page $51, which includes the reverse lookup loop. This was the largest single cost.

[The 64tass assembly](../src/telarium/inventory.tas) now scans object locations directly and returns to the game's existing print path on each match. [The linker](../src/telarium/inventory.mjs) selects the appropriate code for the exact media revision, verifies patch sites and applies sparse blocks. Fahrenheit uses the separate 2.40 build path. Rama's second interpreter copy receives the same patch.

- Fahrenheit, Perry Mason, Oz and Treasure Island scan byte locations in ascending order. Oz uses $33 for carried. The other three use $01.
- Dragonworld and Amber walk backwards over word locations. Both bytes must be $FF. Dragonworld retains its special money, cowl, ivory and named-object handling.
- Amazon uses five-byte records and distinct carried and worn passes. Rama tests 16-bit locations. Both use an older dictionary layout. A high bit set in the second word means the tag pair is embedded directly in the record. Otherwise the value indexes the extension table. The other six titles retain the existing vocabulary loader and scan length-prefixed stems followed by tag pairs.
- No inventory text is cached. The renderer, SAL scripts, object records, save formats and flash journal layouts are unchanged. The reverse lookup routine is shared with commands outside INVENTORY, so testing also included movement and object commands.

## Measurements

PAL x64sc in VICE 3.10, in emulated seconds at 985,248 cycles per second. Each measurement starts at a stable keyboard poll, injects INVENTORY plus Return via the emulator keyboard buffer, and ends back at the poll. These numbers include input processing and drawing. The first two columns compare the previous remaster against this build on EasyFlash. Both D81 columns are this build with a true 1581 in drive 8.

|Game|Previous CRT|New CRT|Time saved|New D81 first|New D81 repeat|
|---|---:|---:|---:|---:|---:|
|Amazon|1.958|1.413|27.8%|1.413|1.514|
|Dragonworld|5.064|2.307|54.4%|2.308|2.307|
|Fahrenheit 451|0.679|0.637|6.2%|0.637|0.634|
|Nine Princes in Amber|1.082|1.065|1.5%|8.530|0.968|
|Perry Mason - The Case of the Mandarin Murder|0.777|0.761|2.0%|0.761|0.761|
|Rendezvous with Rama|1.300|1.269|2.4%|1.269|1.269|
|The Wizard of Oz|0.766|0.740|3.4%|8.717|0.636|
|Treasure Island|1.089|1.061|2.6%|9.004|0.958|

See [raw cycle counts](inventory-cycles.csv). These are single deterministic routes, not averages across the game. Results depend on what the character is carrying, text scrolling, the room and which resources are already resident. Amazon starts after WAIT and the opening transmission. The other games start near their initial prompts.

The first D81 inventory still incurs a substantial delay in Amber, Oz and Treasure Island. Their repeat times are much lower. This is consistent with loading additional resources on demand. The native scan does not eliminate drive transfers. These columns do not measure changes versus the previous D81.

## Validation and limits

All eight EasyFlash and eight D81 builds reproduced from matching local media. Across the two formats, 64 opening checks (prompt, two inventories and LOOK per image) matched the earlier EasyFlash screenshots byte for byte. Across the eight cartridge pairs, neither inventory introduced a new difference in the saved-state regions. Some initial state bytes in Fahrenheit and Perry already differed at the first prompt. Comparisons account for those differences. This is not a guarantee of matching random outcomes on subsequent turns.

Additional PAL cartridge tests used the alternate font in Amazon and Dragonworld. A previous Amazon slot 3 journal was carried into a disposable image and restored through the game. Taking and examining the backpack, listing its contents and examining the note matched the reference. The populated list took 8.74 seconds before and 8.13 after, so long lists still take time. Dragonworld retained the same inventory after attempts to take the sail and sword. Rama travelled east, north and west, took a knife, listed it, dropped it and reported an empty inventory. The time display changed a digit at different moments in the two runs. Inventory text and the saved-state bytes matched at both list prompts.

These are targeted PAL tests. Previous full walkthroughs and NTSC tests apply to the previous release. No physical hardware was tested.

## Repeat the test

Build using [BUILD.md](BUILD.md). Keep VICE_BIN set. From the repository root run the following for one game or replace dragonworld with all.

~~~powershell
python tests/inventory.py dragonworld
python tests/inventory.py dragonworld --disk
~~~

Each line reports cycles for INVENTORY, INVENTORY, LOOK. The runner works on disposable copies and saves monitor logs, screenshots and RAM in a fresh private work folder. Use --out with an alternate build directory to profile older images. An explicit alternate directory skips the new image hash check. Do not commit the working directory.
