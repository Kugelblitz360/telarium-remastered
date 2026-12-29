# Dragonworld and Fahrenheit 451 story corrections

These are build-time edits to the C64 adventure modules. The original disk images stay unchanged. The two games use the v1.1.0 scrolling and font code. The loader, vocabulary, original SID assets, journal and disk save layout remain unchanged. The six other builds retain their previous output hashes.

## Build and verification

Follow [the build guide](BUILD.md) and build both games. Preserve older builds under another name if necessary. Run the following from the repository root.

    python build.py dragonworld
    python build.py fahrenheit-451
    python tests/story.py

The test opens the four pristine outputs, checks their hashes and independently reads the EasyFlash and D81 catalogs. It checks matching module bytes on both formats, selected branch encodings, the new responses and a control from Dragonworld's pickup-sticks joke.

The builder in [story-fixes.mjs](../src/telarium/story-fixes.mjs) verifies each original PRG by SHA-256 before making a change. File hashes describe inputs in the media manifest. The Fahrenheit resource catalog describes the transformed data actually packed. The existing Fahrenheit world disassembly still describes the original disks. Apply the differences below when interpreting that listing.

Offsets below are hexadecimal relative to the beginning of each SAL rule stream. String indices are decimal. TRILL measures a branch from the first displacement byte. Jump distances with a high bit set have a second byte.

## Dragonworld

The existing Dragonworld dispatch retains the D111 cowl correction. The two additional edits run as part of the same packaging step. The resource pool shares duplicate NUL-terminated strings to accommodate the longer sound name without changing PRG sizes, the offset table location or any rule boundaries. Only offsets to literals change.

* D126 strings 30 and 36 and D130 string 8 now point to DGWTFORK, matching D126 string 15 and the files on sides C and D. The original DGWFORK is absent. DGWGLASS remains the paired shattering effect. Both sound opcodes and the original sound data are retained.
* D130 at $44 tests USE and FORK. Both mismatches branch directly to $64. An already broken cupola branches to $5D. That eliminates two redundant jumps, leaving space for the check at $4E.
* Predicate $35 with noun $12 checks the tuning fork, matching D126. On failure $50 + $E1 reaches $131, the original refusal using global string 20. This path rejoins the existing room tail without playing the effect or writing to the cupola flag.
* On success the original combined sound, string 13 and write of zero to byte $EE still run. The separate starsword path starts at $64 and is unchanged.

Test from the start using the ordinary journey through Kandesh, collect the fork with the other loot and carry it into Dragonmount. In the mirror hall SOUND FORK should shatter the mirrors. After the fight prepare the cure and climb the rope to the cupola. Before inserting the ivory, issue DROP FORK, USE FORK, GET FORK, USE FORK, USE FORK, LOOK. Expect a refusal, one successful break and an already-broken message. The two refusals must produce no fork note. The sound trace uses the original pitch stores at $85E0 and $85EA, writing the low and high SID frequency bytes. The mirror action and the cupola have different effects.

## Fahrenheit 451

PARK retains its original 21 strings and appends a view of the open drainpipe and ladder at index 21. Only this PRG grows. The normal resource layout pass recomputes container offsets before the D81 builder reads the cartridge. Rule addresses relative to the code start stay fixed.

* $C5–$102 covers examining the grating and the lift, open and pick cases. Tests share the existing byte $21. When closed, retain the original description and opening event. When open, describe the exposed ladder. A second attempt to open it uses the original string 15 without replaying the opening effect.
* $128–$14E handles the leaves. Both original noun IDs and the alternate KICK verb remain recognized. The new path checks $21 before using the old buried-grate description. Fallback and continuation stay in place. The original DOWN logic is unchanged.
* PHONE_ME at $E3 now prints string 14 instead of 5. The single changed operand is $E4. The internal selector is 65 decimal, reached by dialing NYC-645. The intentional repeat of string 5 at selectors 56 and 86 remains available.

From the park, examine the leaves and grate before and after OPEN GRATE. Try opening twice. DOWN, SE, U should reach the plaza. In a separate playthrough use OPEN GRATE, D, SE, U, SW, ENTER HOTEL, GET LIGHTER, N, E, S, ENTER BOOTH. Advance any page prompts. DIAL NYC-645 should return “Full heart, empty mind.” Check NYC-635, NYC-655 and NYC-555 as controls and HANG UP to finish.

## Scope

The [verification record](TESTING.md) covers targeted PAL and NTSC runs on both formats. The tests used checkpoints reached through gameplay. The two [player guides](../README.md) include spoilers.
