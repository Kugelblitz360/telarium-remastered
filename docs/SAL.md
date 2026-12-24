# SAL on the Commodore 64

## Three layers of execution

A command such as **EXAMINE LEAVES** eventually runs on the 6510, but its room rule is several dispatches away from the processor. Start by identifying which instruction stream you are reading.

| Layer | Instruction pointer | What executes |
|---|---|---|
| C64 machine code | Processor PC | Kernel, TRILL virtual machine, display and I/O helpers |
| TRILL VM | Little-endian word at $08 | Compiled functions implementing parsing, SAL dispatch and individual operations |
| Spinnaker Adventure Language | Word at $8477 in Fahrenheit 451 2.40 | Global and room rules, predicates, actions and references to game text |

All addresses and opcode numbers below are hexadecimal unless otherwise stated. The reference is **Telarium Fahrenheit 451 2.40**. Addresses and even opcode assignments can move between games. The labels here are descriptive reconstructions, not recovered authoring source. The build retains the original compiled rules except for the specific edits documented in [TESTING.md](TESTING.md).

## Locate a room program

Use the original PRG file, including its two load-address bytes. For the reference edition the decoder in [world.mjs](../src/fahrenheit-451/world.mjs) uses these offsets. `u16le` reads an unsigned little-endian word at a file offset.

```text
text_start = 13                         (decimal)
table      = text_start + u16le(11)
count      = u16le(table)
rules      = table + 2 + 2 * count
limit      = 2 + u16le(9)               (exclusive)
```

The local pool contains NUL-terminated messages followed by the count and offset table. A reference can also select a global message. Do not consume a file's padding as executable rules. PARK has 21 strings, its table at +$05E3 and 386 rule bytes beginning at +$060F. A live copy was observed at $B958. That last value depends on allocation order. Use offsets relative to the rule stream in a debugger.

## From keyboard to a rule

1. The global module F451 runs its entry rules. B12 selects initialization or normal play. B1E gates whether to ask for a new command. A room entry can run before the first prompt.
2. At F451+$00AD, A4D supplies 39 argument bytes to the parser. Two initial bytes precede bindings covering 17 byte slots, 17 text slots and three word slots. The parser entry is $3183. Its vocabulary lookup produces identifiers rather than passing raw text to every room.
3. W01 reports parser status. In a recorded run an unknown token gave status 2. The direction path at +$00EE can synthesize GO. Global verbs such as LOOK, INVENTORY, SAVE and RESTORE can consume a command before a room sees it.
4. At +$05F4, P03 dispatches on room B13. The case for room zero calls PARK with A03. Room predicates compare the parsed slots, inspect state, then select actions. A55 advances time and A36 applies turn effects on the normal global tail. Some returns bypass it.

| Input in the clearing | Parser values | Room observations |
|---|---|---|
| GO WEST | B02 = $19, B03 = $03 | PARK +$54 checks the verb and +$8C tests the direction. At the pond B34 becomes zero. |
| EXAMINE LEAVES | B02 = $01, B07 = $2C | +$128 checks the verb, +$133 tests the noun and +$144 selects local text 5. |

An abbreviated description of the second path follows. It omits unrelated branches and does not reproduce the original message.

```text
if verb == EXAMINE and noun == LEAVES and room_state_allows_it
    print local_message[5]
    return according to the rule terminator
```

### Moving and calling

A03 calls a **module** through the directory. A3C changes **room** B13 and clears the entry flag B1E. The next global pass dispatches the new room. For example, room $3F calls module $2D, while calling module $3F directly invokes PHONE_ME. Do not index the file list with a room number.

On the grate route, GO DOWN reaches PARK+$00B6, selects room 1 and reaches the global call at +$0680. The destination is TUNNEL. UP after SE reaches TUNNEL+$008E and the global call at +$0686 for SMALL_PL. Multiple modules can coexist in RAM. A SAL call does not imply a physical read.

## Decode an instruction

The dispatcher at $3B88 fetches and advances the SAL pointer. Its table is at $896D. In test mode the bias at $848B is zero. In action mode it is $24. For a nonzero opcode the handler word is at `$896D + 2 * (opcode + bias)`. The prefix P or A in [handlers.csv](handlers.csv) records the current mode.

| Opcode | Interpretation |
|---|---|
| P01 / A01 | Switch to actions / return to tests |
| P02 / A02 | Jump and return to tests |
| P03 / P04 | Indexed case table / literal cases with default |
| P06–P0B | Word versus signed constant, in order EQ, GE, GT, LE, LT, NE |
| P11 / P12 / P13 | Byte equals, differs or falls in an inclusive interval |
| P14–P19 | Two words, same comparison order as P06–P0B |
| A0E / A26 | Assign a word / assign a byte |
| A1A / A1C | Print a string / bind a text pointer |
| A03 / A3C / A4D | Call module / change room / parse command |
| A50 / A51 | Enable / disable interpreter tracing |

### Reading the operand column

| Code | Encoding |
|---|---|
| b | Byte index, address $8787 + index |
| w | Word index, address $8752 + 2 × index |
| t | Text pointer index, address $8718 + 2 × index |
| i | Raw single byte |
| n | Signed literal. Bit 7 selects the two-byte form. Sign-extend 7 or 15 data bits. |
| s | Bit 7 chooses the global pool. Bit 6 adds a low index byte. Otherwise bits 0–5 are the index. |

For a long number, combine `((first & $7F) << 8) | second` before sign extension. Thus $7F as a short number denotes minus one. For a string, $97 selects global index $17. The operand column excludes branch fields and variable case tails.

### Worked branch

A regular predicate has operands followed by a failure displacement. Its **base is the first displacement byte**. For a successful test, skip the displacement field. For a failed test, add its unsigned distance to that base. Short distances occupy one byte. Extended distances use bit 7 followed by a low byte. At PARK+$48 the displacement field begins at +$4B. A distance of $106 lands at +$151. Adding it after consuming both bytes would be two bytes late.

P03 reads a byte-variable index and a count, then count plus one big-endian word offsets. Each word is relative to that word's own address. The last is the default. P04 uses literal-byte cases and variable-length distances, followed by a default.

Opcode zero terminates a rule stream. The interpreter returns the **following byte** to the wrapper at $426D. A zero result resumes the caller after the call operand. A nonzero result restores the global continuation from $8479 and resets test mode. This distinction affects the clock. In PARK, drinking could return early while a move consumed time.

## TRILL beneath SAL

TRILL uses a downward software stack at $04, a frame pointer at $06 and a VM PC at $08. Virtual X and Y are words at $0A and $0E. A native JSR to the frame entry at $7504 precedes a signed frame size and VM code. Saved state covers $02–$09. VM $CF returns, $AC calls an absolute address and $DD calls via virtual X.

The fetch loop at $7548 uses split low and high tables at $7BA0 and $7C08. Bytes $00–$7F dispatch by high nibble, with the low nibble selecting a local or small constant. Bytes $80–$DF address 96 extended slots. VM $D6, $D7 and $D8 use absolute targets for jump, nonzero and zero. These targets follow different rules from SAL displacements.

[trill.csv](trill.csv) lists 104 slots. T0A denotes Telarium 2.40 side A and TRA denotes the earlier Trillium 1.3 comparison. The native handlers moved by $FB between them. Do not apply that delta to interpreted functions. The parser moved from $2DEA to $3183 and the SAL table moved from $8DEF to $896D. The earlier reference disk is unnecessary for building.

## Reproduce the analysis

Build `fahrenheit-451`. The builder runs the decoder on the four supplied sides and writes private CSVs in the reported work tree.

| File | How to use it |
|---|---|
| handlers.csv | Match each predicate/action to a VM entry, operand pattern and static count |
| modules.csv | Check each module's decoded size and target count |
| rules.csv | Inspect byte offsets, original bytes, operands and destinations locally |
| dispatch.csv | Map rooms to their primary modules |
| links.csv | Distinguish calls from moves |

The reference audit counted 65 streams including the global program, 14,177 records and 7,511 targets. All targets landed on decoded predicate boundaries. The table covers 35 predicate and 86 action slots. Only 92 slots appear in the corpus. Counts describe static use, not execution frequency. Names of rarely used handlers, especially A49–A4B, remain provisional. Structural validity alone does not establish semantic equivalence.

For a live comparison on the original 2.40 game, enter TRACEON in the clearing and use a key at each MORE prompt. TRACEOFF ends the trace. Bit 0 at $8BFC controls the trace path. At handler entry the rule pointer has already advanced past the opcode. To compare a remastered build, use the generated labels to locate the replacement dispatch path. Do not post the generated rule streams or RAM dumps.
