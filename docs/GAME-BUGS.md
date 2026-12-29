# Game Bugs fixed

**Telarium Remastered v1.2.0** · Text edition · Contains spoilers

Four early corrections and four new fixes in v1.2 change what players encounter in the adventures. Other repairs keep the C64 conversions working when they load a scene, draw a picture or restore a save.

### Which version do you have?

The first four corrections below shipped with v1.0 and remain in v1.1. Version 1.2 adds the Dragonworld and Fahrenheit 451 fixes to both EasyFlash and D81. All eight corrections are included here.

- **Original four** — Amazon’s backpack, Dragonworld’s cowls, Perry Mason’s guest list and Rama’s opening crash.
- **Later four** — Dragonworld’s missing fork and mistyped sound references. Fahrenheit 451’s displaced grate and skipped telephone message.
- **Conversion repairs** — Disk-side selection, overlay loading, the return after a verdict, image dimensions, interpreter control flow and saved-state integrity.
- **Reading order** — The guide covers the eight adventures and shared conversion code.

> **Spoilers.** This record includes late puzzles and courtroom evidence. Keep your original writable cartridges and disk images. Replacing an image can also replace the saves stored inside it.

## Dragonworld — Cowls, crystal and a missing note

The first bug rejected players who had collected too much. The second allowed a player to solve a puzzle without carrying the required object.

### 01 · Giving a cowl to Prince Alyn

**Since v1.0.** Two conditions in D111 required exactly three cowls. With four or five, the prince could still demand a third. At decimal offsets 481 and 514, the comparison changed from equal to greater than or equal. This agrees with the existing `WEAR COWLS` rule. Two remain insufficient. Three and four now work without dropping the extras.

### 02 · Using a fork you do not have

**New in v1.2.** The cupola script tested the crystal but forgot the fork. D130 now uses the possession check already present in the mirror hall. On failure it gives the existing refusal without changing the crystal or starting the sound. The separate starsword route is unchanged.

### 03 · Restoring the fork sound

**New in v1.2.** D126 entries 30 and 36 and D130 entry 8 named DGWFORK. The actual sound is DGWTFORK. All three now use that name. The original sound data and playback routines remain intact.

> **PAL and NTSC · Both formats.** We acquired the fork normally and used `SOUND FORK` in the mirror hall. At the cupola, `DROP FORK` → `USE FORK` failed as intended. `GET FORK` → `USE FORK` worked once. The cupola produced the same 25 SID frequency pairs on both formats. The mirror hall starts at $70C0. On PAL, D81 played two more frequency changes than EasyFlash before the next scene.

## Fahrenheit 451 — What lies under the leaves?

Opening the grate worked in Telarium 2.40. The puzzle remembered what Montag had done, but the descriptions did not.

### 04 · Central Park after opening the grate

**New in v1.2.** The original PARK module cleared byte $21 when the grate was moved. DOWN checked the flag. EXAMINE GRATE and EXAMINE LEAVES ignored it. They could still place the grating in solid concrete after the narrative said you had set it aside.

Both descriptions now use the same flag as descent. The 21 original strings remain in place. A new string describes the open shaft. A second `OPEN GRATE` uses the previously unused “The grating is already open.” The PAL and NTSC tests continued down the ladder, through the tunnel and up to the plaza.

### The missing telephone slogan

**New in v1.2.** The phone exchange selected string 5 twice in a sequence that should have reached string 14. PHONE_ME now selects 14 at operand $E4. The number to dial is `NYC-645`. The script’s internal selector is 65 decimal.

- **`DIAL NYC-635`** — “Fire is health.” The previous entry is unchanged.
- **`DIAL NYC-645`** — “Full heart, empty mind.” The missing message is restored.
- **`DIAL NYC-655`** — “Be a survivor.” The next entry is unchanged.
- **`DIAL NYC-555`** — “Don’t think. Act!” The earlier slogan is still available.

> We reached the booth outside the hospital by walking from Central Park. Both formats returned the four expected messages and accepted HANG UP.

## Amazon — One hidden clue, one hard crash

The same early interpreter hid a clue in one game and crashed in the other.

### 06 · Amazon’s backpack

**Since v1.0.** The manual directs players to examine the backpack. Its description omitted the inventory listing, so a player could miss the note containing the access code. When the pack is carried, the AMZ message 76 path now lists its contents. `GET BACKPACK` → `EXAMINE BACKPACK` reveals the note without first typing INVENTORY. `READ NOTE` still reveals the message.

### Amazon · Three conversion repairs

- **Monkey chase** — The overlay loader could repeatedly request disk A. The remaster recognizes that all sides are present while retaining actual open and read error handling.
- **Radio sequence** — On D81, AMAZINT saved temporary data over part of its own copy routine. Moving that temporary data to $02B0 prevents the slower disk path from executing damaged code.
- **Browser edition** — The cursor row is now visible. Left and right tune the radio. Fire and vertical movement have no effect. Progression remains automatic.

### 07 · Rama’s GET BELT failure

**Since v1.0.** At the first prompt, `GET BELT` could trigger BAD OBJ and end the session. The GET handler looked up an object number outside its 22-entry location table. Both copies of TRILL now check for IDs 0–21 before the lookup, including the copy loaded after the side B arcade programs. Invalid requests use “That isn’t here.”

## Perry Mason — The missing letter in the evidence

In The Case of the Mandarin Murder, a missing N could interrupt a courtroom presentation. The next question might still work, making the error easy to overlook.

### 08 · Showing the guest list

**Since v1.0.** During Ed Burns’s cross-examination, `SHOW LIST` could request PMCRAK2. The asset on the disk is PMNCRAK2. Entry 33 of ED_CR2.STR now uses the correct name. The builder adjusts following offsets and uses an unused trailing byte, preserving the file length. The repaired 3,474-byte payload was compared with the supplied Atari ST version.

### Perry Mason · Starting another trial

After CASE CLOSED, the interpreter could read a zero exit address and transfer control to $0000. The EasyFlash version now routes Return to a safe cartridge restart. The D81 version redirects that exit to the C64 reset routine. On disk, reload START after the reset. This does not change the verdict or scoring rules.

### Nine Princes in Amber · Choosing the right disk side

Different sides can contain different resources with the same filename. The loader keeps each logical side in its catalog and prefers the selected side. Identical bytes can share storage without making distinct versions interchangeable. The fencing and battle programs still run. No Amber story rule was rewritten.

> **What remains open.** The 33 Amber diagnostic strings do not prove a broken story branch. The reported D_DO description in Rama and claims of unavoidable dead ends still lack a reproducible C64 case. They are not listed as repaired.

## Windham Classics — Repairs beneath the adventure

The Windham games exposed assumptions in the conversion tools. Fixing those assumptions preserved the original puzzles and endings.

### The Wizard of Oz · Picture dimensions

The EasyFlash picture cache read two dimension bytes at offsets 6 and 7. Oz uses a shorter header, with the dimensions at 4 and 5. The old path could start the opening picture with zero counters and copy far too much data. The corrected decoder reads the shorter header. The magic charms and extended adventure remain available.

### Treasure Island · Two boundary errors

**Interpreter.** At $32D1, two return paths cross from memory page $32 to $33. A small bridge now advances the high byte for invocation and termination. The shorter trace return still stays on page $32.

**EasyFlash saves.** The game’s state begins at offset $17, inside the space ordinarily used by the save record header. An additional page now separates the header from the saved bytes on write and restore. The fixed-sector D81 layout needs no padding. A fresh VICE process restored the saved state on both formats.

### Shared conversion safeguards

- **Program loading** — Some arcade routines bypassed the normal loader. Their direct read and seek calls now use the remaster’s storage layer. Long starter names use catalog aliases where needed.
- **Font and graphics** — A font change checks the previous character against the live bitmap before redrawing. Pictures that have replaced text survive. Save operations and 1581 transfers preserve shared font memory.
- **Speed improvements** — Amazon sentence case, F1 lettering and the v1.1 inventory and scrolling optimizations are enhancements. The slow inventory issue involved repeated scanning and display work. No infinite SAL loop was established.

> **Scope.** The original eight-game campaign reached an ending in each game on both formats in VICE. The four v1.2 fixes passed targeted PAL and NTSC tests in VICE. We did not test physical hardware or replay all eight games to the end. The older standalone browser games were not rebuilt with these story edits.
