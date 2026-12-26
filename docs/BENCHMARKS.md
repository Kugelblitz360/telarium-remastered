# INVENTORY in Telarium Remastered

## v1.0.0 compared with v1.1.0

[Download the raw cycles](v1.1-cycles.csv) · [How to repeat the checks](V1.1.md)

Measured in PAL VICE x64sc 3.10 with the same commands and positions for both builds. SHA-256 hashes of the 16 v1.0 and 16 v1.1 outputs matched their respective manifests. Elapsed time is measured from keyboard-buffer submission to the next settled prompt at 985,248 emulated cycles per second. It includes processing, rendering and applicable disk activity. Each pair is a specific scenario. Changing the room, items or free space in the window can change the outcome.

All 48 pairs matched in logical scroll count, final screenshot, bitmap, screen bytes, character tags and color RAM. Compare percentages within each row. The cumulative changes include native inventory scans, faster name searches, row copying and multi-line scrolling.

## EasyFlash with scrolling, multicolor

Amazon uses the 13-item backpack after EXAMINE BACKPACK. Dragonworld uses the five carried items on the beach. The other six use the second INVENTORY after three LOOK commands in the opening position.

|Game|Scrolls|v1.0 (s)|Current (s)|Saved (s)|Saved (%)|
|---|---:|---:|---:|---:|---:|
|Amazon|16|8.740|4.184|4.556|52.1|
|Dragonworld|7|5.381|1.768|3.613|67.2|
|Fahrenheit 451|3|1.191|0.805|0.386|32.4|
|Nine Princes in Amber|2|1.075|0.873|0.202|18.8|
|Perry Mason|2|1.361|1.015|0.345|25.4|
|Rendezvous with Rama|2|1.389|1.308|0.082|5.9|
|The Wizard of Oz|2|0.964|0.778|0.186|19.3|
|Treasure Island|2|1.074|0.872|0.202|18.8|

## EasyFlash with scrolling, original font

Same positions and scroll counts as the multicolor table.

|Game|Scrolls|v1.0 (s)|Current (s)|Saved (s)|Saved (%)|
|---|---:|---:|---:|---:|---:|
|Amazon|16|7.431|3.977|3.454|46.5|
|Dragonworld|7|5.064|1.689|3.375|66.6|
|Fahrenheit 451|3|1.058|0.766|0.291|27.5|
|Nine Princes in Amber|2|0.985|0.835|0.150|15.2|
|Perry Mason|2|1.202|0.951|0.251|20.9|
|Rendezvous with Rama|2|1.300|1.237|0.063|4.9|
|The Wizard of Oz|2|0.882|0.742|0.140|15.8|
|Treasure Island|2|0.987|0.834|0.153|15.5|

## EasyFlash first request

Opening positions. Amazon uses WAIT and an empty inventory.

|Game|Scrolls|v1.0 (s)|Current (s)|Saved (s)|Saved (%)|
|---|---:|---:|---:|---:|---:|
|Amazon|0|1.958|1.415|0.543|27.7|
|Dragonworld|7|5.064|1.689|3.375|66.6|
|Fahrenheit 451|0|0.679|0.639|0.041|6.0|
|Nine Princes in Amber|2|1.082|0.932|0.150|13.8|
|Perry Mason|0|0.777|0.763|0.014|1.8|
|Rendezvous with Rama|2|1.300|1.237|0.064|4.9|
|The Wizard of Oz|0|0.766|0.742|0.024|3.1|
|Treasure Island|2|1.089|0.937|0.152|14.0|

## D81 first request

Opening positions, true 1581 emulation. The first request can require additional resource reads.

|Game|Scrolls|v1.0 (s)|Current (s)|Saved (s)|Saved (%)|
|---|---:|---:|---:|---:|---:|
|Amazon|0|1.959|1.415|0.543|27.8|
|Dragonworld|7|5.063|1.689|3.375|66.6|
|Fahrenheit 451|0|0.679|0.639|0.041|6.0|
|Nine Princes in Amber|2|8.527|8.370|0.157|1.8|
|Perry Mason|0|0.777|0.763|0.013|1.7|
|Rendezvous with Rama|2|1.300|1.236|0.064|4.9|
|The Wizard of Oz|0|8.742|8.686|0.057|0.6|
|Treasure Island|2|8.999|8.838|0.162|1.8|

## D81 immediate repeat

The next request in the same position. Some windows now have less space.

|Game|Scrolls|v1.0 (s)|Current (s)|Saved (s)|Saved (%)|
|---|---:|---:|---:|---:|---:|
|Amazon|2|2.060|1.503|0.556|27.0|
|Dragonworld|7|5.064|1.688|3.375|66.7|
|Fahrenheit 451|0|0.677|0.636|0.041|6.0|
|Nine Princes in Amber|2|0.985|0.835|0.150|15.2|
|Perry Mason|0|0.777|0.763|0.014|1.8|
|Rendezvous with Rama|2|1.300|1.237|0.064|4.9|
|The Wizard of Oz|0|0.661|0.638|0.023|3.5|
|Treasure Island|2|0.986|0.835|0.151|15.4|

## D81 after LOOK

Second request following the original-font sequence, three LOOK commands and F1. Amazon still has an empty inventory.

|Game|Scrolls|v1.0 (s)|Current (s)|Saved (s)|Saved (%)|
|---|---:|---:|---:|---:|---:|
|Amazon|1|2.030|1.478|0.552|27.2|
|Dragonworld|7|5.377|1.766|3.611|67.1|
|Fahrenheit 451|3|1.191|0.805|0.386|32.4|
|Nine Princes in Amber|2|1.075|0.873|0.202|18.8|
|Perry Mason|2|1.366|1.018|0.348|25.5|
|Rendezvous with Rama|2|1.389|1.307|0.082|5.9|
|The Wizard of Oz|2|0.964|0.778|0.187|19.4|
|Treasure Island|2|1.074|0.872|0.202|18.8|
