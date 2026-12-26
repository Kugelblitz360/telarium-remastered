# From original sectors to a running C64

## Catalog and boot

The common linker is [build.mjs](../src/telarium/build.mjs). Fahrenheit uses [build-ef.mjs](../src/fahrenheit-451/build-ef.mjs) and its own parameterized assembly. The stages first verify media, then unpack resources, locate interpreter routines, generate patches and finally construct both delivery formats. The compiled story remains in the player's files.

[The sector reader](../src/telarium/g64.mjs) decodes GCR on G64 tracks and verifies header and data checksums. D64 input supplies sectors directly. Both paths follow directory and file chains. The SHA-256 keyed cache can share bytes without merging logical side identities.

A logical EasyFlash bank is 16 KiB, ROML then ROMH. These are offsets in the flat flash image. CRT files also have headers.

| Region | Purpose |
|---|---|
| Bank 0 | Kernel, reset vectors, RAM installer and native helpers |
| Bank 1, flat offset $4000 | Catalog header. Little-endian record count at +8. |
| $4040 onward | 24-byte directory entries |
| $8000 onward | Deduplicated PRGs, including the original two-byte load address |
| Remaining suitable space | Packed row cache. Fahrenheit starts at $80000. |
| Banks $30–$37 and $38–$3F, ROML only | Two 64 KiB save sectors. The common linker can use ROMH in these banks for cache entries. |

Each record has the volume at +0, up to 12 filename bytes at +2, 24-bit file offset at +14, 16-bit size at +17, a type or reserved field at +19, optional 24-bit picture pointer at +20 and name length at +23. These offsets are decimal. Duplicate names can select different data on different volumes.

Reset copies a bridge to $0500 and the next installer to $C100. The kernel is restored to $0400 in Amazon and Rama or $0340 in the later layout. The interpreter loads at $1900. Original font data is copied under I/O at $D000. Code executing while banks change must be resident in RAM. $DE00 selects a bank and $DE02 controls mapping. See [boot.tas](../src/telarium/boot.tas) and [io.tas](../src/telarium/io.tas).

The file vectors implement open, close, read, seek and tell using the existing descriptors. Reads split at bank boundaries. Some overlays call the old loader directly. The linker handles these sites separately to preserve relocation and the return to TRILL after an action sequence.

## What becomes native

- [accelerate.mjs](../src/telarium/accelerate.mjs) links the scanner, parser lookup, string length, uppercase conversion, printable spans, dictionary search on compatible kernels and picture dispatch.
- [native.mjs](../src/telarium/native.mjs) validates the VM tables, five operand readers and branch sites. [native.tas](../src/telarium/native.tas) accelerates SAL fetch, predicate/action dispatch, operand loads, branch continuations and numeric decoding. [vm-extra.tas](../src/telarium/vm-extra.tas) handles compact and extended VM paths.
- [sal-native.mjs](../src/fahrenheit-451/sal-native.mjs) recognizes the 2.40 P11/P12 comparison bodies, checks both branch destinations and emits sparse 6502 code. [vm.tas](../src/fahrenheit-451/src/vm.tas) accelerates common VM operations. The game still decides which rules run.

## Pictures and lettering

Version 1.1 also uses part of the former drive-transfer area. See the [new memory allocations and rendering path](V1.1.md).

[The picture decoder](../src/telarium/picture-codec.mjs) reads height and width at PRG bytes 4 and 5. Width counts multicolor pixels. Each of three planes has a little-endian run count and repeated dimensions. A complete run pair occupies three bytes. The first and last are values. The middle byte carries the first length in its upper nibble and the second in its lower nibble. A single final run uses the first two bytes.

For W by H pixels there are W/4 by H/8 cells. The screen and color planes each supply one byte per cell. The bitmap supplies eight. Cartridge preparation turns column-oriented data into rows for direct copying. A cached picture must fit its bank. The original drawing code remains available for misses. On D81, compressed data reduces serial traffic.

The [font generator](../c64_mc_aa_font.py) emits 96 glyphs of eight bytes each. A row is four two-bit samples. The renderer uses the background, two screen color nibbles and color RAM. Native loops draw ordinary runs while TRILL retains line breaks and control handling. Behind I/O, the alternate glyphs occupy $D300–$D5FF and the common font mode lives at $D600. Text cell tags at $DC00–$DFE7 move with scrolling. F1 checks a cell's old pixels and ink before repainting. A later illustration may have invalidated the tag.

## EasyFlash saves

The original menu still selects slots 0–9. [saves.mjs](../src/telarium/saves.mjs) identifies each title's serializer, state range and menu frame. [swap.tas](../src/telarium/swap.tas) temporarily installs the journal engine. [journal.tas](../src/telarium/journal.tas) and Fahrenheit's [save.tas](../src/fahrenheit-451/src/save.tas) implement the transaction.

1. Select the newest published generation in the two ROML sectors. $FF marks erased storage.
2. Walk fixed-size records. A reservation consumes space even if its body never finished. Accept a slot only after seeing the $A5 commit byte at offset 2. The newest committed entry for each slot wins.
3. Append the new state and comment, then commit. When space runs out, erase the inactive sector, copy the surviving slots and write the replacement record. Publish the generation last.
4. RESTORE reads only the selected interval. Treasure Island needs an additional page because its state starts at offset $17, inside the ordinary header area.

The design avoids an in-place flash overwrite. It cannot guarantee recovery from hardware faults. Let every write finish.

## D81 layout

[The disk linker](../src/telarium/diskbuild.mjs) captures the initialized environment and assembles [diskio.tas](../src/telarium/diskio.tas). BASIC boots START, which loads SYSTEM. A copy loop at $C100 restores the runtime and memory beneath I/O. There is no runtime dependency on EasyFlash.

| Logical sectors, decimal | Use |
|---|---|
| 200–327 | 128 directory buckets. Up to 12 entries of 20 bytes in each sector. |
| 328 onward | Resource bodies with the two PRG address bytes removed |
| 2938–2939 | Save comments, with shorter entries in the early kernels |
| 2940–3159 | Ten slots of 22 sectors each |

For logical sector L, the zero-based image sector is `L - 200 + (L >= 1560 ? 240 : 0)`. Divide by 40 and add one for the physical track. The remainder is the sector. This leaves tracks 35–40 for DOS files and directory space. For example the first saved state begins at image sector 2980, track 75 sector 20. The builder reserves the private sectors in the BAM.

The disk buffer shares $D300 with font storage. Entry saves its contents before IEC access and restores them on exit. Fahrenheit and Perry Mason use the earlier embedded helper layout. Other titles keep the helpers resident across TRILL reloads. Amazon uses a dedicated temporary range during its radio sequence. A disk save writes fixed sectors directly and has no flash journal.
