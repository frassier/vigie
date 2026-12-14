#!/usr/bin/env python3
"""Show what a camera JPEG carries besides the picture (for smart crops, ROADMAP 4.6).

Plain Python 3, no extra packages; it only reads the file. Usage:
    python3 jpeg_meta.py /tmp/vigie-sample.jpg

It lists the file's sections and the readable text inside them (EXIF/XMP/comments) and any data
appended after the image. Review the output before sharing: blank out anything like a serial
number or UID.
"""

import re
import struct
import sys

NAMES = {
    0xE0: "APP0 (JFIF)",
    0xE1: "APP1 (EXIF/XMP)",
    0xE2: "APP2",
    0xED: "APP13 (IPTC)",
    0xEE: "APP14",
    0xFE: "COM (comment)",
    0xC0: "SOF0 (size)",
    0xC2: "SOF2 (size)",
    0xDB: "DQT",
    0xC4: "DHT",
    0xDD: "DRI",
}


def strings(blob: bytes, limit: int = 80) -> list[str]:
    return [s[:200].decode("ascii") for s in re.findall(rb"[ -~]{4,}", blob)[:limit]]


def main(path: str) -> None:
    with open(path, "rb") as f:
        d = f.read()
    print(f"file size: {len(d)} bytes")
    if d[:2] != b"\xff\xd8":
        print("not a JPEG")
        return
    i = 2
    while i + 4 <= len(d) and d[i] == 0xFF:
        m = d[i + 1]
        if m == 0xDA:
            print("SOS: compressed picture data follows")
            break
        (length,) = struct.unpack(">H", d[i + 2 : i + 4])
        seg = d[i + 4 : i + 2 + length]
        print(f"{NAMES.get(m, f'FF{m:02X}')}: {length} bytes")
        if m in (0xC0, 0xC2):
            h, w = struct.unpack(">HH", seg[1:5])
            print(f"    picture: {w} x {h}")
        if 0xE0 <= m <= 0xEF or m == 0xFE:
            for s in strings(seg):
                print(f"    {s}")
        i += 2 + length
    end = d.rfind(b"\xff\xd9")
    tail = d[end + 2 :] if end >= 0 else b""
    print(f"data after the end of the picture: {len(tail)} bytes")
    for s in strings(tail, 40):
        print(f"    {s}")


if __name__ == "__main__":
    main(sys.argv[1])
