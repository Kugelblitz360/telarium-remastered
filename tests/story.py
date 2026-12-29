"""Check the four 2026 story edits after building Dragonworld and Fahrenheit 451.
Optional argument is the directory containing the two build folders.
"""
import hashlib
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "out"
games = json.loads((ROOT / "media.json").read_text(encoding="utf-8"))


def number(data, p, size=2):
    return int.from_bytes(data[p:p + size], "little")


def flash_files(crt):
    rom = bytearray(b"\xff" * 1048576)
    p = int.from_bytes(crt[16:20], "big")
    while p < len(crt):
        assert crt[p:p + 4] == b"CHIP"
        size = int.from_bytes(crt[p + 4:p + 8], "big")
        assert size > 16
        bank = int.from_bytes(crt[p + 10:p + 12], "big")
        addr = int.from_bytes(crt[p + 12:p + 14], "big")
        a = bank * 16384 + addr - 32768
        rom[a:a + size - 16] = crt[p + 16:p + size]
        p += size
    for i in range(number(rom, 0x4008)):
        p = 0x4040 + 24 * i
        start = number(rom, p + 14, 3)
        name = rom[p + 2:p + 2 + rom[p + 23]].decode()
        yield chr(rom[p]) + ":" + name, rom[start + 2:start + number(rom, p + 17)]


def disk_files(image):
    # Raw logical sectors start at 200. Skip track 40 and the boot area.
    assert len(image) == 819200
    data = bytes(200 * 256) + image[:1360 * 256] + image[1600 * 256:]
    for page in range(200, 328):
        for slot in range(12):
            p = page * 256 + slot * 20
            if data[p]:
                start = number(data, p + 14, 3)
                name = data[p + 2:p + 2 + data[p + 1]].decode()
                yield chr(data[p]) + ":" + name, data[start:start + number(data, p + 17)]


def read_game(game):
    def checked(ext):
        data = (OUT / game / (game + "." + ext)).read_bytes()
        assert hashlib.sha256(data).hexdigest() == games[game]["outputs"][ext]
        return data
    flash = dict(flash_files(checked("crt")))
    disk = dict(disk_files(checked("d81")))
    assert flash.keys() == disk.keys()

    def module(key):
        raw = bytes(flash[key])
        assert raw == disk[key], key
        table = 11 + number(raw, 9)
        count = number(raw, table)
        strings = [raw[11 + number(raw, table + 2 + 2*i):].split(b"\0")[0]
                   for i in range(count)]
        return strings, raw[table + 2 + count * 2:number(raw, 7)]
    return module


def main():
    dragon = read_game("dragonworld")
    assert b"pickup sticks" in dragon("A:D2")[0][42]
    mirrors, _ = dragon("D:D126")
    cupola, code = dragon("D:D130")
    assert mirrors[15] == mirrors[30] == mirrors[36] == cupola[8] == b"dgwtfork"
    assert code[0x4e:0x52] == bytes.fromhex("35 12 80 e1")
    assert 0x50 + 0xe1 == 0x131 and code[0x131:0x134] == bytes.fromhex("01 1a 94")
    assert code[0x52:0x5a] == bytes.fromhex("01 5a 08 1a 0d 26 ee 00")
    fahrenheit = read_game("fahrenheit-451")
    park, code = fahrenheit("A:PARK")
    assert len(park) == 22 and b"open drainpipe" in park[21]
    assert code.count(bytes.fromhex("01 1a 15")) == 2
    assert bytes.fromhex("01 1a 0f") in code
    messages, code = fahrenheit("B:PHONE_ME")
    assert code[0xe3:0xe5] == bytes.fromhex("1b 0e")
    assert b"Full heart, empty mind." in messages[14]
    print("Both formats match for the corrected modules and the pickup-sticks control.")


if __name__ == "__main__":
    main()
