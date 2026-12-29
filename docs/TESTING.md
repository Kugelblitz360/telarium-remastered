# Verification record

## Version 1.2.0

Targeted scene tests in VICE x64sc 3.10 passed on PAL and NTSC, with drive 8 disabled for EasyFlash and true 1581 emulation for D81. The tests supplied keyboard input and resumed checkpoints reached through play. They used no room selectors or direct game-state edits.

- Dragonworld reached the mirror hall with the fork. SOUND FORK shattered the mirrors. The cupola refused USE FORK after DROP FORK, accepted it after GET FORK and remembered the break. The 25 SID frequency pairs in the successful cupola sequence matched across the four runs. The two refusals produced no fork tone. The mirror hall started at $70C0. On PAL, D81 continued for two additional frequency changes before the transition.
- Fahrenheit 451 showed the closed and open descriptions, recognized a second OPEN GRATE and allowed passage through the pipe to the plaza. NYC-645 returned the recovered slogan. NYC-635, NYC-655 and NYC-555 retained their previous messages.

[Reproduction steps and binary checks](STORY-FIXES.md) cover the updated modules. These checks do not constitute full playthroughs or hardware validation. The other twelve output hashes are unchanged.

## Version 1.1.0

The [PAL comparison](BENCHMARKS.md) covers 48 paired inventory checks. Targeted command and F1 checks ran on 16 images. The [multi-line tests](MULTILINE.md) cover matched clock times in Rama and three MORE prompts in Oz. The complete playthroughs and power-cycle checks below belong to v1.0.0.

## Version 1.0.0 playthroughs

The first six titles have NTSC cartridge runs and PAL and NTSC disk runs. The two Windham Classics walkthroughs used PAL for both formats. These are emulator results for selected routes. They do not establish coverage of every puzzle branch, difficulty or physical device.

|Game|Route or regression checkpoint|
|---|---|
|Amazon|Novice route through the monkey and Huni helicopter sequences. Check the sentence-case text and examine the backpack immediately after receiving it. The note must appear without a prior inventory command.|
|Dragonworld|Flute sequence and prince encounter. Both affected D111 predicates accept at least three cowls. Compare three and four with the insufficient case of two.|
|Fahrenheit 451|Central Park, grate, tunnel and plaza through the final microcassette transmission.|
|Nine Princes in Amber|Pattern route to the coronation.|
|Perry Mason|Trial through case closed and restart. The corrected resource reference resolves PMNCRAK2 in place of PMCRAK2.|
|Rendezvous with Rama|Try GET BELT at the start to exercise the object bounds check. The emergency landing route reaches the escape ending.|
|The Wizard of Oz|Rescue Jack with the brass Tik-Tok and reach Kansas. Check pictures whose shorter headers encode different dimensions.|
|Treasure Island|Find Captain Flint's treasure and return with Silver. Check the page-crossing trampoline and save journal padding.|

## Repeatable checks

Run `python tests/check_release.py` from the repository root to check the manifest against the documentation, local links, table sizes and font fingerprint without game media. After building all eight games, run `python tests/check_release.py --outputs out` to verify every pristine image.

1. Follow [BUILD.md](BUILD.md) and count two `reference match` results per game. Verify pristine copies before enabling writes. Compare the output fingerprints in [media.json](../media.json) if needed.
2. Run a writable copy in VICE. At an adventure prompt press F1, examine newly printed text, then switch back. Compare the letters, wrapping and picture area. A previously printed bitmap may remain unchanged.
3. Move to a distinctive room, take an object and record the location and inventory. SAVE to a digit. Wait for the prompt. Move elsewhere, then close VICE normally so it flushes writes.
4. Launch a new VICE process with the same writable image, without loading a snapshot. RESTORE the same digit and compare room and inventory. Repeat on the other format with its own save. The disk version needs no cartridge. The cartridge version needs no drive.
5. For a bug report include the game ID, source digest, emulator revision, video standard, format and shortest command sequence that reproduces the problem. Keep game files and RAM dumps private.

Separate PAL and NTSC save tests checked restoration in a fresh emulator process on both formats, including comparison of saved state bytes. A successful cold restore alone says nothing about whether an entire route was tested on that video standard.
