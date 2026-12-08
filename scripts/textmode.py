"""textmode — read ANSI/ASCII art (CP437), its SAUCE record, and render a PNG preview.

Pure standard library, so CI needs no image dependency. Used by prodcheck.py for the
`textmode` category: observed facts (SAUCE, size, half-block share) and the gallery preview.

The parser is deliberately small: it understands what textmode art uses (SGR colours,
cursor moves, clear screen, line wrap at the declared width) and ignores the rest. It never
runs anything; a file is only ever read as bytes.

Glyphs: font8x8 (public domain, https://github.com/dhepper/font8x8), remapped to CP437 order
and drawn at 8x16 (each row doubled), with a dozen CP437 math symbols drawn for this file.
"""
from __future__ import annotations

import re
import struct
import zlib

EXTENSIONS = (".ans", ".asc", ".txt")
MAX_ROWS = 1000          # a preview, not an archive: very long scrollers are cut here
WIDTH_DEFAULT = 80

# VGA text-mode palette, ANSI order: 0-7 normal, 8-15 bright.
PALETTE = (
    (0, 0, 0), (170, 0, 0), (0, 170, 0), (170, 85, 0),
    (0, 0, 170), (170, 0, 170), (0, 170, 170), (170, 170, 170),
    (85, 85, 85), (255, 85, 85), (85, 255, 85), (255, 255, 85),
    (85, 85, 255), (255, 85, 255), (85, 255, 255), (255, 255, 255),
)
HALF_BLOCKS = {0xDC, 0xDF}   # ▄ ▀ : the two "pixels per cell" trick converters live on
BLANKS = {0x00, 0x20, 0xFF}
MIN_SHAPED = 100         # below this, the half-block share is not worth reporting

FONT = (  # 256 glyphs, CP437 order, 8 bytes each as hex (row-wise, LSB = leftmost pixel)
    "0000000000000000", "0000000000000000", "0000000000000000", "0000000000000000",
    "0000000000000000", "0000000000000000", "0000000000000000", "0000000000000000",
    "0000000000000000", "0000000000000000", "0000000000000000", "0000000000000000",
    "0000000000000000", "0000000000000000", "0000000000000000", "0000000000000000",
    "0000000000000000", "0000000000000000", "0000000000000000", "0000000000000000",
    "0000000000000000", "0000000000000000", "0000000000000000", "0000000000000000",
    "0000000000000000", "0000000000000000", "0000000000000000", "0000000000000000",
    "0000000000000000", "0000000000000000", "0000000000000000", "0000000000000000",
    "0000000000000000", "183c3c1818001800", "3636000000000000", "36367f367f363600",
    "0c3e031e301f0c00", "006333180c666300", "1c361c6e3b336e00", "0606030000000000",
    "180c0606060c1800", "060c1818180c0600", "00663cff3c660000", "000c0c3f0c0c0000",
    "00000000000c0c06", "0000003f00000000", "00000000000c0c00", "6030180c06030100",
    "3e63737b6f673e00", "0c0e0c0c0c0c3f00", "1e33301c06333f00", "1e33301c30331e00",
    "383c36337f307800", "3f031f3030331e00", "1c06031f33331e00", "3f3330180c0c0c00",
    "1e33331e33331e00", "1e33333e30180e00", "000c0c00000c0c00", "000c0c00000c0c06",
    "180c0603060c1800", "00003f00003f0000", "060c1830180c0600", "1e3330180c000c00",
    "3e637b7b7b031e00", "0c1e33333f333300", "3f66663e66663f00", "3c66030303663c00",
    "1f36666666361f00", "7f46161e16467f00", "7f46161e16060f00", "3c66030373667c00",
    "3333333f33333300", "1e0c0c0c0c0c1e00", "7830303033331e00", "6766361e36666700",
    "0f06060646667f00", "63777f7f6b636300", "63676f7b73636300", "1c36636363361c00",
    "3f66663e06060f00", "1e3333333b1e3800", "3f66663e36666700", "1e33070e38331e00",
    "3f2d0c0c0c0c1e00", "3333333333333f00", "33333333331e0c00", "6363636b7f776300",
    "6363361c1c366300", "3333331e0c0c1e00", "7f6331184c667f00", "1e06060606061e00",
    "03060c1830604000", "1e18181818181e00", "081c366300000000", "00000000000000ff",
    "0c0c180000000000", "00001e303e336e00", "0706063e66663b00", "00001e3303331e00",
    "3830303e33336e00", "00001e333f031e00", "1c36060f06060f00", "00006e33333e301f",
    "0706366e66666700", "0c000e0c0c0c1e00", "300030303033331e", "070666361e366700",
    "0e0c0c0c0c0c1e00", "0000337f7f6b6300", "00001f3333333300", "00001e3333331e00",
    "00003b66663e060f", "00006e33333e3078", "00003b6e66060f00", "00003e031e301f00",
    "080c3e0c0c2c1800", "0000333333336e00", "00003333331e0c00", "0000636b7f7f3600",
    "000063361c366300", "00003333333e301f", "00003f190c263f00", "380c0c070c0c3800",
    "1818180018181800", "070c0c380c0c0700", "6e3b000000000000", "0000000000000000",
    "1e3303331e18301e", "0033003333337e00", "38001e333f031e00", "7ec33c607c66fc00",
    "33001e303e337e00", "07001e303e337e00", "0c0c1e303e337e00", "00001e03031e301c",
    "7ec33c667e063c00", "33001e333f031e00", "07001e333f031e00", "33000e0c0c0c1e00",
    "3e631c1818183c00", "07000e0c0c0c1e00", "631c36637f636300", "0c0c001e333f3300",
    "38003f061e063f00", "0000fe30fe33fe00", "7c36337f33337300", "1e33001e33331e00",
    "0033001e33331e00", "0007001e33331e00", "1e33003333337e00", "0007003333337e00",
    "00330033333e301f", "c3183c66663c1800", "3300333333331e00", "18187e03037e1818",
    "1c36260f06673f00", "33331e3f0c3f0c0c", "1f33335f63f363e3", "70d8183c18181b0e",
    "38001e303e337e00", "1c000e0c0c0c1e00", "0038001e33331e00", "0038003333337e00",
    "001f001f33333300", "3f0033373f3b3300", "3c36367c00000000", "1c36361c00000000",
    "0c000c0603331e00", "0000003f03030000", "0000003f30300000", "c363337bcc6633f0",
    "c36333bdecf6f303", "1818001818181800", "00cc663366cc0000", "003366cc66330000",
    "5500aa005500aa00", "55aa55aa55aa55aa", "ffaaff55ffaaff55", "0808080808080808",
    "080808080f080808", "0808080f080f0808", "1414141417141414", "000000001f141414",
    "0000000f080f0808", "1414141710171414", "1414141414141414", "0000001f10171414",
    "14141417101f0000", "141414141f000000", "0808080f080f0000", "000000000f080808",
    "08080808f8000000", "08080808ff000000", "00000000ff080808", "08080808f8080808",
    "00000000ff000000", "08080808ff080808", "080808f808f80808", "14141414f4141414",
    "141414f404fc0000", "000000fc04f41414", "141414f700ff0000", "000000ff00f71414",
    "141414f404f41414", "000000ff00ff0000", "141414f700f71414", "080808ff00ff0000",
    "14141414ff000000", "000000ff00ff0808", "00000000ff141414", "14141414fc000000",
    "080808f808f80000", "000000f808f80808", "00000000fc141414", "14141414ff141414",
    "080808ff08ff0808", "080808080f000000", "00000000f8080808", "ffffffffffffffff",
    "00000000ffffffff", "0f0f0f0f0f0f0f0f", "f0f0f0f0f0f0f0f0", "ffffffff00000000",
    "00006e3b133b6e00", "001e331f331f0303", "3f33030303030300", "00007f3636363600",
    "7f63060c06637f00", "00007e1b1b1b0e00", "00006666663e0603", "00007e1818583000",
    "187edbdbdb7e1800", "1c36637f63361c00", "3e63636336367700", "380c183e33331e00",
    "00007edbdb7e0000", "000076dbdb7e1800", "00001e030e031e00", "1e33333333333300",
    "007e007e007e0000", "18187e1818007e00", "0c1830180c007e00", "30180c1830007e00",
    "70d8d81818181818", "181818181b1b0e00", "1818007e00181800", "006e3b006e3b0000",
    "1c36361c00000000", "0000001818000000", "0000001818000000", "f030303037363c38",
    "1e36363600000000", "1c30180c3c000000", "00003c3c3c3c0000", "0000000000000000",
)



def read_sauce(raw: bytes) -> dict | None:
    """The 128-byte SAUCE record at the end of the file, if there is one."""
    if len(raw) < 128 or raw[-128:-121] != b"SAUCE00":
        return None
    s = raw[-128:]
    text = lambda a, b: s[a:b].decode("cp437").rstrip(" \x00")
    tinfo1, tinfo2 = struct.unpack_from("<HH", s, 96)
    return {
        "title": text(7, 42), "author": text(42, 62), "group": text(62, 82), "date": text(82, 90),
        "datatype": s[94], "filetype": s[95], "width": tinfo1 or None, "lines": tinfo2 or None,
        "ice": bool(s[105] & 1), "font": text(106, 128),
    }


def sauce_field(value: str, width: int) -> str:
    """How `value` reads back from a SAUCE field `width` bytes wide (CP437, cut, right-trimmed)."""
    return value.encode("cp437", "replace")[:width].decode("cp437").rstrip(" ")


def art_bytes(raw: bytes) -> bytes:
    """The art itself: everything before the DOS end-of-file mark (and so before SAUCE)."""
    cut = raw.find(b"\x1a")
    if cut < 0 and read_sauce(raw):
        cut = len(raw) - 128
    return raw if cut < 0 else raw[:cut]


_CSI = re.compile(rb"\x1b\[([0-9;?]*)([A-Za-z])")


def parse(raw: bytes, width: int | None = None, ice: bool | None = None) -> list[list[tuple[int, int, int]]]:
    """Return rows of cells (cp437 byte, fg 0-15, bg 0-15). Width and iCE default from SAUCE."""
    sauce = read_sauce(raw) or {}
    width = width or (sauce.get("width") if sauce.get("datatype") == 1 else None) or WIDTH_DEFAULT
    width = max(1, min(width, 400))
    ice = sauce.get("ice", True) if ice is None else ice  # most scene viewers show iCE colours
    data = art_bytes(raw)
    grid: dict[int, dict[int, tuple[int, int, int]]] = {}
    x = y = 0
    fg, bg, bold, blink = 7, 0, False, False
    saved = (0, 0)
    i, n = 0, len(data)

    def put(ch: int) -> None:
        nonlocal x, y
        if x >= width:  # wrap only when the next character arrives (a CR/LF right at
            x, y = 0, y + 1  # column 80 must not make an empty line)
        if y < MAX_ROWS:
            f = fg + (8 if bold else 0)
            b = bg + (8 if blink and ice else 0)
            grid.setdefault(y, {})[x] = (ch, f, b)
        x += 1

    while i < n:
        c = data[i]
        if c == 0x1B:
            m = _CSI.match(data, i)
            if not m:
                i += 1
                continue
            i = m.end()
            # At most 5 digits per parameter: no art needs more, and a huge number must not
            # cost time or raise (int() refuses very long digit strings).
            params = [int(p[:5]) if p.isdigit() else 0 for p in m.group(1).replace(b"?", b"").split(b";")] or [0]
            cmd = m.group(2)
            first = params[0] if params and params[0] else 1
            if cmd == b"m":
                for p in params:
                    if p == 0:
                        fg, bg, bold, blink = 7, 0, False, False
                    elif p == 1:
                        bold = True
                    elif p == 5:
                        blink = True
                    elif p in (22,):
                        bold = False
                    elif p in (25,):
                        blink = False
                    elif p == 39:
                        fg = 7
                    elif p == 49:
                        bg, blink = 0, False
                    elif 30 <= p <= 37:
                        fg = p - 30
                    elif 40 <= p <= 47:
                        bg = p - 40
                    elif 90 <= p <= 97:
                        fg, bold = p - 90, True
                    elif 100 <= p <= 107:
                        bg, blink = p - 100, True
            elif cmd == b"C":
                x = min(width - 1, x + first)
            elif cmd == b"D":
                x = max(0, x - first)
            elif cmd == b"A":
                y = max(0, y - first)
            elif cmd == b"B":
                y += first
            elif cmd in (b"H", b"f"):
                row = params[0] if len(params) > 0 and params[0] else 1
                col = params[1] if len(params) > 1 and params[1] else 1
                y, x = row - 1, min(width - 1, col - 1)
            elif cmd == b"J" and params[0] == 2:
                grid.clear()
                x = y = 0
            elif cmd == b"s":
                saved = (x, y)
            elif cmd == b"u":
                x, y = saved
            continue  # anything else (K, h, l, t, ...) is ignored
        i += 1
        if c == 0x0D:
            x = 0
        elif c == 0x0A:
            x, y = 0, y + 1
        elif c == 0x09:
            for _ in range(8 - x % 8):
                put(0x20)
        else:
            put(c)
    rows = (max(grid) + 1) if grid else 0
    rows = min(rows, MAX_ROWS)
    blank = (0x20, 7, 0)
    return [[grid.get(r, {}).get(col, blank) for col in range(width)] for r in range(rows)]


def halfblock_share(cells: list[list[tuple[int, int, int]]]) -> float | None:
    """Of the cells that draw a shape (not an empty or one-colour cell), the share that are a
    half-block with two different colours: one cell used as two pixels. A converter draws
    every shape that way; hand-drawn art mixes in shades, lines and letters. A claim for the
    drift report, never a verdict. None when the art has too few shaped cells to say."""
    shaped = halves = 0
    for row in cells:
        for ch, fg, bg in row:
            if ch in BLANKS or ch == 0xDB or (ch in HALF_BLOCKS and fg == bg):
                continue  # empty, or one solid colour: says nothing about method
            shaped += 1
            if ch in HALF_BLOCKS:
                halves += 1
    return round(halves / shaped, 3) if shaped >= MIN_SHAPED else None


def render_png(cells: list[list[tuple[int, int, int]]]) -> bytes:
    """An 8x16-per-cell PNG of the art (palette PNG, no dependencies)."""
    rows = max(1, len(cells))
    width = len(cells[0]) if cells else WIDTH_DEFAULT
    glyphs = [bytes.fromhex(g) for g in FONT]
    lines = []
    for r in range(rows):
        row = cells[r] if r < len(cells) else [(0x20, 7, 0)] * width
        for py in range(16):
            out = bytearray(b"\x00")  # filter: none
            gy = py // 2
            for ch, fg, bg in row:
                bits = glyphs[ch][gy]
                for px in range(8):
                    out.append(fg if (bits >> px) & 1 else bg)
            lines.append(bytes(out))

    def chunk(kind: bytes, body: bytes) -> bytes:
        return struct.pack(">I", len(body)) + kind + body + struct.pack(">I", zlib.crc32(kind + body))

    ihdr = struct.pack(">IIBBBBB", width * 8, rows * 16, 8, 3, 0, 0, 0)
    plte = b"".join(bytes(c) for c in PALETTE)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"PLTE", plte)
            + chunk(b"IDAT", zlib.compress(b"".join(lines), 9)) + chunk(b"IEND", b""))


def observe(raw: bytes) -> dict:
    """The facts prodcheck records for a textmode entry."""
    sauce = read_sauce(raw)
    cells = parse(raw)
    return {
        "sauce": sauce,
        "columns": len(cells[0]) if cells else 0,
        "rows": len(cells),
        "halfblock_share": halfblock_share(cells),
    }
