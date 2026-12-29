# Credits and provenance

Remastered in December 2026 by Boris Schneider-Johne (docbobo) and GPT-6.3 Astra

Boris supplied the disk images, font script, design direction and gameplay feedback. The conversion work includes reverse engineering, native 6502 routines, build tools, game-specific fixes, emulator tests and documentation.

## Original works

Spinnaker Software published these adventures under the Telarium (formerly Trillium) and Windham Classics labels. The following selected credits come from the C64 opening sequences on the [identified disks](docs/MEDIA.md). The resource names in parentheses help researchers find the complete rolls. Names without a role are listed as team members.

- **Amazon** (`INIT_AMZ`) — Michael Crichton wrote the adventure, Stephen Warady programmed it and David Durand illustrated it.
- **Dragonworld** (`D0`) — Byron Preiss and Michael Reaves, with additional writing by J. Brynne Stephens. Lee Jacknow directed technology and design, Michael P. Meyer worked on systems and John Pierard on art. Byron Preiss Video Productions.
- **Fahrenheit 451** (opening) — Based on Ray Bradbury's novel. Developed with Byron Preiss, written by Len Neufeld, with technical direction by Lee Jacknow, systems by Michael P. Meyer and art by Robert Strong and Brian Humphrey. Byron Preiss Video Productions.
- **Nine Princes in Amber** (`AMBOPEN`) — Based on Roger Zelazny's work. The roll includes Seth Godin, Dan Lovy, Dick Bratt, Andrea Bird and Mike Amadeo.
- **Perry Mason – The Case of the Mandarin Murder** (`OPENING`) — Featuring Erle Stanley Gardner's character. Written by John Bowman, Seth Godin, Mitchell Stein and Ruth Wick. Programming by Bob Jacoby and Dan Lovy, graphics by Greg Garvey and music by Howard Boles.
- **Rendezvous with Rama** (`OPENING`) — Based on Arthur C. Clarke's novel. Written by Ronald Martinez, illustrated by Robert Strong, with design consultation by Lebbeus Woods. Byron Preiss Video Productions.
- **The Wizard of Oz** (`DEMO`) — Based on L. Frank Baum's work. The roll includes Ruth Wick, Mitch Stein, Ralph Hebb, Howard Boles, Dan Mydlack and Seth Godin.
- **Treasure Island** (`OPENING`) — Based on Robert Louis Stevenson's novel. Written by Ann Weil, with design by Lee Jacknow, art by John Pierard and systems by Michael P. Meyer. Byron Preiss Video Productions.

[CASA's SAL catalogue](https://solutionarchive.com/list/system%2C170/) credits Dick Bratt at Spinnaker for SAL. The [technical notes](docs/SAL.md) document observations from C64 binaries. Recovered names and interpretations are editorial.

## Font, tools and research

- [c64_mc_aa_font.py](c64_mc_aa_font.py) is the Python source supplied by Boris, preserved byte for byte. It uses the Colodore palette. The supplied file has no separate author or license statement.
- [Jondalar's C64ReverseEngineeringMCP](https://github.com/Jondalar/C64ReverseEngineeringMCP) supported the research workflow. The standalone build uses [Python](https://www.python.org/), [Node.js](https://nodejs.org/), [64tass](https://tass64.sourceforge.net/) and the [VICE team's emulator and utilities](https://vice-emu.sourceforge.io/). Install them separately.
- Walkthrough research included [CASA's Treasure Island solution](https://solutionarchive.com/file/id,9582/), [The Royal Blog of Oz](https://newwwoz.blogspot.com/2017/09/windham-classics-wizard-of-oz.html) and the [Wizard of Oz manual at Lemon64](https://www.lemon64.com/doc/wizard-of-oz/610). No walkthrough text or scans are bundled.

## Scope of this release

This independent project claims no ownership of the original works, engine, story data, illustrations, music or trademarks. Supply your own matching media. No license for the original games is granted here. See the repository’s [MIT License](LICENSE) for project code. Third-party material remains subject to its own terms.

