#!/usr/bin/env python3
"""
SolarCare tri-fold brochure builder.

Outputs:
  output/SolarCare_Trifold_Print_300dpi.pdf
  output/SolarCare_Trifold_Page1_Outside_300dpi.png
  output/SolarCare_Trifold_Page2_Inside_300dpi.png
  output/SolarCare_Trifold_Editable.svg
  output/SolarCare_Trifold_Page1_Outside.svg
  output/SolarCare_Trifold_Page2_Inside.svg

The PDF is flattened for print. The SVG files keep the two page frames,
named layers, colour classes and text styles editable.
"""

from __future__ import annotations

import base64
import html
import re
from dataclasses import dataclass, field
from pathlib import Path
from typing import Iterable

import pymupdf
import qrcode
from PIL import Image
from pypdf import PdfReader, PdfWriter
from pypdf.generic import RectangleObject
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

ROOT = Path(__file__).resolve().parent
ASSETS = ROOT / "assets"
OUT = ROOT / "output"
OUT.mkdir(parents=True, exist_ok=True)

MM = 72 / 25.4
PAGE_W_MM = 303.0
PAGE_H_MM = 216.0
TRIM_MM = 3.0
TRIM_W_MM = 297.0
TRIM_H_MM = 210.0
FOLD_1_MM = 102.0
FOLD_2_MM = 201.0
SAFE_TOP_MM = 14.0
SAFE_BOTTOM_MM = 198.0
PANEL_SAFE = [
    (9.0, 9.0, 97.0, 207.0),
    (107.5, 9.0, 195.5, 207.0),
    (206.0, 9.0, 294.0, 207.0),
]

COLORS = {
    "forest": "#0F4C2E",
    "mint": "#7FD1A0",
    "mist": "#F3F6F4",
    "white": "#FFFFFF",
    "ink": "#1A1A1A",
}
COLOR_NAMES = {v.upper(): k for k, v in COLORS.items()}

FONT_FILES = {
    400: ASSETS / "fonts" / "Inter-400.ttf",
    500: ASSETS / "fonts" / "Inter-500.ttf",
    600: ASSETS / "fonts" / "Inter-600.ttf",
    700: ASSETS / "fonts" / "Inter-700.ttf",
}
for weight, path in FONT_FILES.items():
    pdfmetrics.registerFont(TTFont(f"Inter-{weight}", str(path)))


@dataclass(frozen=True)
class TextStyle:
    name: str
    font: str
    size: float
    leading: float
    tracking: float = 0.0


STYLES = {
    "display": TextStyle("display", "Inter-700", 26, 28, -0.7),
    "h1": TextStyle("h1", "Inter-700", 24, 26, -0.5),
    "h2": TextStyle("h2", "Inter-700", 21, 23.5, -0.4),
    "h3": TextStyle("h3", "Inter-700", 12.5, 14, -0.1),
    "lead": TextStyle("lead", "Inter-400", 10.5, 14, 0),
    "body": TextStyle("body", "Inter-400", 10, 14, 0),
    "body-sm": TextStyle("body-sm", "Inter-400", 9.2, 12, 0),
    "answer": TextStyle("answer", "Inter-400", 9, 11.5, 0),
    "q": TextStyle("q", "Inter-700", 9.5, 11.5, 0),
    "label": TextStyle("label", "Inter-700", 8.5, 10, 0.5),
    "micro": TextStyle("micro", "Inter-600", 8, 9.5, 0.2),
    "price": TextStyle("price", "Inter-700", 13, 15, -0.2),
    "price-sm": TextStyle("price-sm", "Inter-700", 9.5, 11, 0),
    "step": TextStyle("step", "Inter-600", 10, 12, 0),
    "logo": TextStyle("logo", "Inter-700", 12.5, 14, 2.1),
    "logo-sm": TextStyle("logo-sm", "Inter-700", 11.5, 13, 1.9),
    "logo-s": TextStyle("logo-s", "Inter-700", 14, 16, 0),
    "logo-s-sm": TextStyle("logo-s", "Inter-700", 13.3, 15, 0),
    "phone-brand": TextStyle("phone-brand", "Inter-700", 8, 9.5, 0),
    "phone-title": TextStyle("phone-title", "Inter-700", 10, 12, -0.1),
    "phone-label": TextStyle("phone-label", "Inter-400", 8, 9.5, 0),
    "phone-price": TextStyle("phone-price", "Inter-700", 8.5, 10, 0),
    "phone-button": TextStyle("phone-button", "Inter-700", 8, 9.5, 0),
    "contact": TextStyle("contact", "Inter-600", 10.5, 12.5, 0),
    "contact-sm": TextStyle("contact-sm", "Inter-400", 9.5, 12, 0),
    "contact-xs": TextStyle("contact-xs", "Inter-700", 9, 11, 0),
    "contact-xs-reg": TextStyle("contact-xs-reg", "Inter-400", 9, 11, 0),
    "tagline": TextStyle("tagline", "Inter-600", 11, 15, -0.1),
    "callout": TextStyle("callout", "Inter-600", 10.5, 14.5, -0.1),
}


@dataclass
class Rect:
    x: float
    y: float
    w: float
    h: float
    fill: str | None = None
    stroke: str | None = None
    sw: float = 0.75
    r: float = 0.0


@dataclass
class Line:
    x1: float
    y1: float
    x2: float
    y2: float
    color: str
    sw: float = 0.75


@dataclass
class Circle:
    cx: float
    cy: float
    r: float
    fill: str | None = None
    stroke: str | None = None
    sw: float = 0.75


@dataclass
class Poly:
    points: list[tuple[float, float]]
    fill: str | None = None
    stroke: str | None = None
    sw: float = 0.75
    close: bool = True


@dataclass
class PathEl:
    d: str
    x: float
    y: float
    size: float
    fill: str | None = None
    stroke: str | None = None
    sw: float = 1.1


@dataclass
class TextEl:
    x: float
    y: float
    text: str
    style: TextStyle
    color: str
    anchor: str = "start"


@dataclass
class ImageEl:
    path: Path
    x: float
    y: float
    w: float
    h: float
    r: float = 0.0


@dataclass
class QREl:
    x: float
    y: float
    size: float
    matrix: list[list[bool]]
    color: str


@dataclass
class Layer:
    name: str
    hidden: bool = False
    elements: list[object] = field(default_factory=list)


@dataclass
class Page:
    name: str
    layers: list[Layer] = field(default_factory=list)

    def layer(self, name: str, hidden: bool = False) -> Layer:
        layer = Layer(name=name, hidden=hidden)
        self.layers.append(layer)
        return layer

    def add(self, element: object) -> None:
        if not self.layers:
            raise RuntimeError("Add a layer before adding elements")
        self.layers[-1].elements.append(element)


# ---------------------------------------------------------------------------
# Text helpers
# ---------------------------------------------------------------------------


def text_width(text: str, style: TextStyle) -> float:
    width_pt = pdfmetrics.stringWidth(text, style.font, style.size)
    width_pt += style.tracking * max(0, len(text) - 1)
    return width_pt / MM


def wrap_text(text: str, style: TextStyle, width_mm: float) -> list[str]:
    lines: list[str] = []
    for paragraph in text.split("\n"):
        words = paragraph.split()
        if not words:
            lines.append("")
            continue
        current = words[0]
        for word in words[1:]:
            candidate = f"{current} {word}"
            if text_width(candidate, style) <= width_mm + 0.05:
                current = candidate
            else:
                lines.append(current)
                current = word
        lines.append(current)
    for line in lines:
        if text_width(line, style) > width_mm + 0.15:
            raise ValueError(
                f"Text overflows {width_mm:.1f} mm: {line!r} "
                f"({text_width(line, style):.1f} mm, {style.name})"
            )
    return lines


def add_text_line(
    page: Page,
    x: float,
    baseline: float,
    text: str,
    style: TextStyle,
    color: str,
    anchor: str = "start",
) -> None:
    page.add(TextEl(x=x, y=baseline, text=text, style=style, color=color, anchor=anchor))


def add_paragraph(
    page: Page,
    x: float,
    top: float,
    text: str,
    style: TextStyle,
    width: float,
    color: str,
    leading: float | None = None,
) -> float:
    lines = wrap_text(text, style, width)
    lead = leading if leading is not None else style.leading
    cap = style.size * 0.72 / MM
    desc = style.size * 0.22 / MM
    baseline = top + cap
    for line in lines:
        add_text_line(page, x, baseline, line, style, color)
        baseline += lead / MM
    return baseline - lead / MM + desc


def add_paragraph_centered(
    page: Page,
    x: float,
    top: float,
    h: float,
    text: str,
    style: TextStyle,
    width: float,
    color: str,
    leading: float | None = None,
) -> float:
    lines = wrap_text(text, style, width)
    lead = leading if leading is not None else style.leading
    cap = style.size * 0.72 / MM
    desc = style.size * 0.22 / MM
    block_h = (len(lines) - 1) * lead / MM + cap + desc
    baseline = top + (h - block_h) / 2 + cap
    for line in lines:
        add_text_line(page, x, baseline, line, style, color)
        baseline += lead / MM
    return top + (h + block_h) / 2


def add_rich_line(
    page: Page,
    x: float,
    top: float,
    label: str,
    value: str,
    label_style: TextStyle,
    value_style: TextStyle,
    width: float,
    label_color: str,
    value_color: str,
    gap: float = 1.0,
) -> float:
    label_w = text_width(label, label_style)
    value_x = x + label_w + gap
    value_w = width - label_w - gap
    lines = wrap_text(value, value_style, value_w)
    cap = label_style.size * 0.72 / MM
    baseline = top + cap
    add_text_line(page, x, baseline, label, label_style, label_color)
    for line in lines:
        add_text_line(page, value_x, baseline, line, value_style, value_color)
        baseline += value_style.leading / MM
    return baseline - value_style.leading / MM + value_style.size * 0.22 / MM


# ---------------------------------------------------------------------------
# Shape helpers
# ---------------------------------------------------------------------------


def add_rect(
    page: Page,
    x: float,
    y: float,
    w: float,
    h: float,
    fill: str | None = None,
    stroke: str | None = None,
    sw: float = 0.75,
    r: float = 0.0,
) -> None:
    page.add(Rect(x=x, y=y, w=w, h=h, fill=fill, stroke=stroke, sw=sw, r=r))


def add_line(page: Page, x1: float, y1: float, x2: float, y2: float, color: str, sw: float = 0.75) -> None:
    page.add(Line(x1=x1, y1=y1, x2=x2, y2=y2, color=color, sw=sw))


def add_circle(
    page: Page,
    cx: float,
    cy: float,
    r: float,
    fill: str | None = None,
    stroke: str | None = None,
    sw: float = 0.75,
) -> None:
    page.add(Circle(cx=cx, cy=cy, r=r, fill=fill, stroke=stroke, sw=sw))


def add_poly(
    page: Page,
    points: list[tuple[float, float]],
    fill: str | None = None,
    stroke: str | None = None,
    sw: float = 0.75,
    close: bool = True,
) -> None:
    page.add(Poly(points=points, fill=fill, stroke=stroke, sw=sw, close=close))


def add_path(
    page: Page,
    d: str,
    x: float,
    y: float,
    size: float,
    fill: str | None = None,
    stroke: str | None = None,
    sw: float = 1.1,
) -> None:
    page.add(PathEl(d=d, x=x, y=y, size=size, fill=fill, stroke=stroke, sw=sw))


# ---------------------------------------------------------------------------
# Icons
# ---------------------------------------------------------------------------


def add_icon(page: Page, name: str, x: float, y: float, size: float, color: str, sw: float = 1.1) -> None:
    """Simple 24-unit line icons, drawn with flat strokes."""
    s = size / 24.0
    cx, cy = x + size / 2, y + size / 2

    def px(v: float) -> float:
        return x + v * s

    def py(v: float) -> float:
        return y + v * s

    if name == "globe":
        add_circle(page, cx, cy, size * 0.36, stroke=color, sw=sw)
        add_line(page, px(2.5), cy, px(21.5), cy, color, sw)
        add_line(page, cx, py(2.5), cx, py(21.5), color, sw)
        add_line(page, px(6.5), py(7.5), px(17.5), py(7.5), color, sw * 0.8)
        add_line(page, px(6.5), py(16.5), px(17.5), py(16.5), color, sw * 0.8)
    elif name == "phone":
        add_rect(page, px(7), py(2.5), size * 0.42, size * 0.79, stroke=color, sw=sw, r=size * 0.08)
        add_line(page, px(10.5), py(18.5), px(13.5), py(18.5), color, sw)
        add_circle(page, cx, py(20.5), size * 0.018, fill=color)
    elif name == "mail":
        add_rect(page, px(2.5), py(5), size * 0.79, size * 0.58, stroke=color, sw=sw, r=size * 0.06)
        add_poly(page, [(px(3.5), py(6.5)), (px(12), py(13)), (px(20.5), py(6.5))], stroke=color, sw=sw, close=False)
    elif name == "pin":
        add_circle(page, cx, py(9.5), size * 0.22, stroke=color, sw=sw)
        add_poly(page, [(px(6.5), py(12)), (cx, py(21.5)), (px(17.5), py(12))], stroke=color, sw=sw, close=False)
        add_circle(page, cx, py(9.5), size * 0.055, fill=color)
    elif name == "card":
        add_rect(page, px(2.5), py(5.5), size * 0.79, size * 0.54, stroke=color, sw=sw, r=size * 0.06)
        add_line(page, px(2.5), py(10), px(21.5), py(10), color, sw)
        add_line(page, px(5), py(15.5), px(10), py(15.5), color, sw)
    elif name == "sparkle":
        add_poly(
            page,
            [
                (cx, py(2.5)),
                (px(13.2), py(10.8)),
                (px(21.5), cy),
                (px(13.2), py(13.2)),
                (cx, py(21.5)),
                (px(10.8), py(13.2)),
                (px(2.5), cy),
                (px(10.8), py(10.8)),
            ],
            fill=None,
            stroke=color,
            sw=sw,
        )
    elif name == "droplet":
        add_path(
            page,
            "M12 3 C9.2 7.4 5 11.2 5 15.2 C5 19.1 8.1 22 12 22 C15.9 22 19 19.1 19 15.2 C19 11.2 14.8 7.4 12 3 Z",
            x,
            y,
            size,
            fill=None,
            stroke=color,
            sw=sw,
        )
    elif name == "camera":
        add_rect(page, px(2.5), py(6.5), size * 0.79, size * 0.54, stroke=color, sw=sw, r=size * 0.06)
        add_rect(page, px(8.5), py(4), size * 0.29, size * 0.09, stroke=color, sw=sw, r=size * 0.03)
        add_circle(page, cx, py(13.5), size * 0.15, stroke=color, sw=sw)
    elif name == "file":
        add_rect(page, px(4.5), py(2.5), size * 0.62, size * 0.79, stroke=color, sw=sw, r=size * 0.05)
        add_line(page, px(8), py(8), px(16), py(8), color, sw * 0.8)
        add_line(page, px(8), py(12), px(16), py(12), color, sw * 0.8)
        add_poly(page, [(px(8), py(16.5)), (px(10.5), py(19)), (px(16), py(13.5))], stroke=color, sw=sw, close=False)
    elif name == "check":
        add_poly(page, [(px(5), py(12.5)), (px(10), py(17.5)), (px(19), py(7))], stroke=color, sw=sw, close=False)
    elif name == "arrow":
        add_line(page, px(3), cy, px(21), cy, color, sw)
        add_poly(page, [(px(14), py(7)), (px(21), cy), (px(14), py(17))], stroke=color, sw=sw, close=False)
    else:
        raise ValueError(f"Unknown icon: {name}")


# ---------------------------------------------------------------------------
# Logo, photo, QR and illustration helpers
# ---------------------------------------------------------------------------


def add_logo(page: Page, x: float, y: float, mark: float, variant: str = "dark", wordmark_style: TextStyle = STYLES["logo"]) -> None:
    light = variant == "light"
    disc = COLORS["mint"] if light else COLORS["forest"]
    accent = COLORS["forest"] if light else COLORS["mint"]
    letter = COLORS["forest"] if light else COLORS["white"]
    word = COLORS["white"] if light else COLORS["forest"]

    add_circle(page, x + mark / 2, y + mark / 2, mark / 2, fill=disc)
    add_circle(page, x + mark * 0.76, y + mark * 0.24, mark * 0.068, fill=accent)
    s_style = STYLES["logo-s"] if mark >= 10 else STYLES["logo-s-sm"]
    s_cap = s_style.size * 0.72 / MM
    add_text_line(
        page,
        x + mark * 0.48,
        y + mark * 0.5 + s_cap / 2,
        "S",
        s_style,
        letter,
        anchor="middle",
    )
    add_text_line(page, x + mark + 3.2, y + mark * 0.5 + wordmark_style.size * 0.72 / MM / 2, "SOLARCARE", wordmark_style, word)


def add_photo(page: Page, path: Path, x: float, y: float, w: float, h: float, r: float = 3.5) -> None:
    page.add(ImageEl(path=path, x=x, y=y, w=w, h=h, r=r))


def add_illustration_tag(page: Page, x: float, y: float, w: float = 30.0) -> None:
    add_rect(page, x, y, w, 5.5, fill=COLORS["forest"], r=1.8)
    add_text_line(page, x + 2.2, y + 3.85, "Illustrative image", STYLES["micro"], COLORS["white"])


def add_qr(page: Page, x: float, y: float, size: float, color: str = COLORS["forest"]) -> None:
    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=1,
        border=4,
    )
    qr.add_data("https://solarcare.com")
    qr.make(fit=True)
    matrix = qr.get_matrix()
    page.add(QREl(x=x, y=y, size=size, matrix=matrix, color=color))


def add_before_after(page: Page, x: float, y: float, w: float = 88.0, h: float = 54.0) -> None:
    add_rect(page, x, y, w, h, fill=COLORS["white"], stroke=COLORS["mint"], sw=0.8, r=4.0)

    # Labels
    add_rect(page, x + 4, y + 5, 17, 5.4, fill=COLORS["mist"], r=1.8)
    add_text_line(page, x + 6.2, y + 8.55, "Before", STYLES["label"], COLORS["ink"])
    add_rect(page, x + 48, y + 5, 15, 5.4, fill=COLORS["mint"], r=1.8)
    add_text_line(page, x + 50.2, y + 8.55, "After", STYLES["label"], COLORS["forest"])

    panel_y = y + 13
    panel_w, panel_h = 32.0, 30.0
    before_x, after_x = x + 4, x + 48

    # Dusty panel
    add_rect(page, before_x, panel_y, panel_w, panel_h, fill=COLORS["mist"], stroke=COLORS["forest"], sw=0.9, r=2.0)
    for i in range(1, 3):
        add_line(page, before_x + i * panel_w / 3, panel_y + 1.5, before_x + i * panel_w / 3, panel_y + panel_h - 1.5, COLORS["forest"], 0.7)
    add_line(page, before_x + 1.5, panel_y + panel_h / 2, before_x + panel_w - 1.5, panel_y + panel_h / 2, COLORS["forest"], 0.7)
    dust = [
        (6, 7, 0.55), (12, 10, 0.4), (19, 6, 0.65), (25, 12, 0.45),
        (8, 17, 0.5), (15, 20, 0.7), (22, 18, 0.4), (27, 23, 0.55),
        (5, 25, 0.35), (13, 26, 0.45), (18, 14, 0.35), (24, 8, 0.35),
    ]
    for dx, dy, r in dust:
        add_circle(page, before_x + dx, panel_y + dy, r, fill=COLORS["ink"])
    add_line(page, before_x + 5, panel_y + 22, before_x + 11, panel_y + 21, COLORS["ink"], 0.7)
    add_line(page, before_x + 18, panel_y + 9, before_x + 25, panel_y + 8, COLORS["ink"], 0.7)

    # Clean panel
    add_rect(page, after_x, panel_y, panel_w, panel_h, fill=COLORS["white"], stroke=COLORS["forest"], sw=0.9, r=2.0)
    add_poly(
        page,
        [
            (after_x + 4, panel_y + panel_h - 2),
            (after_x + 18, panel_y + 2),
            (after_x + 23, panel_y + 2),
            (after_x + 9, panel_y + panel_h - 2),
        ],
        fill=COLORS["mint"],
    )
    for i in range(1, 3):
        add_line(page, after_x + i * panel_w / 3, panel_y + 1.5, after_x + i * panel_w / 3, panel_y + panel_h - 1.5, COLORS["forest"], 0.7)
    add_line(page, after_x + 1.5, panel_y + panel_h / 2, after_x + panel_w - 1.5, panel_y + panel_h / 2, COLORS["forest"], 0.7)
    # Sparkle
    sx, sy = after_x + 26, panel_y + 7
    add_poly(
        page,
        [(sx, sy - 3.2), (sx + 0.8, sy - 0.8), (sx + 3.2, sy), (sx + 0.8, sy + 0.8), (sx, sy + 3.2), (sx - 0.8, sy + 0.8), (sx - 3.2, sy), (sx - 0.8, sy - 0.8)],
        fill=COLORS["mint"],
        stroke=COLORS["forest"],
        sw=0.6,
    )

    # Arrow between panels
    ax1, ax2, ay = x + 39.5, x + 46.5, panel_y + panel_h / 2
    add_line(page, ax1, ay, ax2, ay, COLORS["forest"], 1.6)
    add_poly(page, [(ax2 - 2.2, ay - 2.2), (ax2, ay), (ax2 - 2.2, ay + 2.2)], stroke=COLORS["forest"], sw=1.6, close=False)


def add_phone_mockup(page: Page, x: float, y: float, w: float = 88.0, h: float = 72.0) -> None:
    add_rect(page, x, y, w, h, fill=COLORS["mist"], r=4.5)
    add_circle(page, x + w / 2, y + h / 2, 23.0, fill=COLORS["mint"])

    phone_w, phone_h = 33.0, 62.0
    px = x + (w - phone_w) / 2
    py = y + 5.0
    add_rect(page, px, py, phone_w, phone_h, fill=COLORS["forest"], r=5.0)
    sx, sy = px + 1.6, py + 1.6
    sw, sh = phone_w - 3.2, phone_h - 3.2
    add_rect(page, sx, sy, sw, sh, fill=COLORS["white"], r=3.8)

    # Screen content
    tx = sx + 2.2
    tw = sw - 4.4
    add_circle(page, tx + 2.5, sy + 4.5, 2.5, fill=COLORS["forest"])
    add_text_line(page, tx + 2.5, sy + 5.7, "S", STYLES["phone-brand"], COLORS["white"], anchor="middle")
    add_text_line(page, tx + 6.3, sy + 5.7, "SolarCare", STYLES["phone-brand"], COLORS["forest"])
    add_text_line(page, tx, sy + 13.0, "Book online", STYLES["phone-title"], COLORS["forest"])
    add_text_line(page, tx, sy + 18.0, "Choose a plan", STYLES["phone-label"], COLORS["ink"])

    add_rect(page, tx, sy + 21.0, tw, 14.5, fill=COLORS["mist"], r=2.0)
    add_text_line(page, tx + 2.0, sy + 26.0, "Quarterly", STYLES["phone-price"], COLORS["forest"])
    add_text_line(page, tx + 2.0, sy + 31.0, "PKR 2,200", STYLES["phone-price"], COLORS["forest"])

    add_text_line(page, tx, sy + 40.0, "One-time", STYLES["phone-label"], COLORS["ink"])
    add_text_line(page, tx, sy + 44.0, "PKR 3,500", STYLES["phone-price"], COLORS["forest"])

    add_rect(page, tx, sy + 47.5, tw, 6.5, fill=COLORS["mint"], r=2.0)
    add_text_line(page, tx + 2.0, sy + 51.7, "Continue", STYLES["phone-button"], COLORS["forest"])

    for i in range(3):
        add_circle(page, tx + 1.0 + i * 3.0, sy + 57.0, 0.8, fill=COLORS["forest"] if i == 0 else COLORS["mint"])

    # Check badge
    add_circle(page, x + 73.0, y + 57.0, 5.2, fill=COLORS["mint"])
    add_icon(page, "check", x + 69.8, y + 53.8, 6.4, COLORS["forest"], 1.5)


# ---------------------------------------------------------------------------
# Page 1
# ---------------------------------------------------------------------------


def build_page_1() -> Page:
    page = Page("Page 1 — Outside")

    page.layer("Page 1 — Backgrounds")
    add_rect(page, 0, 0, FOLD_1_MM, PAGE_H_MM, fill=COLORS["mist"])
    add_rect(page, FOLD_1_MM, 0, PAGE_W_MM - FOLD_1_MM, PAGE_H_MM, fill=COLORS["forest"])

    # 1. Inside flap
    page.layer("Page 1 — Inside flap: Why dirty panels matter")
    x = 9.0
    add_paragraph(page, x, 14.0, "Why dirty panels\nmatter", STYLES["h1"], 88.0, COLORS["forest"])
    add_before_after(page, x, 38.0, 88.0, 54.0)
    add_paragraph(
        page,
        x,
        100.0,
        "Dust, soot, pollen and droppings settle on the glass. They block light before it reaches the cells, so your panels produce less.",
        STYLES["body"],
        88.0,
        COLORS["ink"],
    )
    add_paragraph(
        page,
        x,
        117.0,
        "Rain removes loose dust, but leaves the oily film and streaks that come from traffic, brick kilns and industry.",
        STYLES["body"],
        88.0,
        COLORS["ink"],
    )
    add_rect(page, x, 156.0, 88.0, 34.0, fill=COLORS["forest"], r=4.0)
    add_rect(page, x + 6.0, 164.0, 1.6, 18.0, fill=COLORS["mint"], r=0.8)
    add_paragraph(
        page,
        x + 11.5,
        163.0,
        "Don't let dust reduce the value of your solar investment. Keep your panels clean with SolarCare!",
        STYLES["tagline"],
        70.5,
        COLORS["white"],
    )

    # 2. Back cover
    page.layer("Page 1 — Back cover: Book online")
    x = 107.5
    add_logo(page, x, 14.0, 9.5, variant="light", wordmark_style=STYLES["logo-sm"])
    add_paragraph(page, x, 32.0, "Book online", STYLES["display"], 88.0, COLORS["white"])

    contact_rows = [
        ("globe", "SolarCare.com", STYLES["contact"], COLORS["white"], 52.0),
        ("phone", "0334 1403786", STYLES["contact"], COLORS["white"], 66.0),
        ("mail", "solarcare@gmail.com", STYLES["contact"], COLORS["white"], 80.0),
    ]
    for icon, value, style, color, top in contact_rows:
        add_icon(page, icon, x, top - 0.2, 5.2, COLORS["mint"], 1.1)
        add_text_line(page, x + 8.8, top + 3.7, value, style, color)

    add_icon(page, "pin", x, 93.8, 5.2, COLORS["mint"], 1.1)
    add_paragraph(page, x + 8.8, 94.0, "GIFT University, Gujranwala, Punjab, Pakistan", STYLES["contact-sm"], 79.0, COLORS["white"])

    add_line(page, x, 111.0, x + 88.0, 111.0, COLORS["mint"], 0.75)
    payment_label = "Payment:"
    payment_value = " cash on completion, bank transfer, mobile wallet"
    payment_baseline = 117.0 + STYLES["contact-xs"].size * 0.72 / MM
    add_text_line(page, x, payment_baseline, payment_label, STYLES["contact-xs"], COLORS["white"])
    add_text_line(
        page,
        x + text_width(payment_label, STYLES["contact-xs"]),
        payment_baseline,
        payment_value,
        STYLES["contact-xs-reg"],
        COLORS["white"],
    )
    add_rich_line(
        page,
        x,
        133.5,
        "Service area:",
        "Gujranwala",
        STYLES["contact-sm"],
        STYLES["contact-sm"],
        88.0,
        COLORS["white"],
        COLORS["white"],
    )

    add_rect(page, x, 156.0, 88.0, 34.0, fill=COLORS["mint"], r=4.0)
    add_icon(page, "sparkle", x + 5.0, 164.0, 7.0, COLORS["forest"], 1.2)
    add_paragraph_centered(
        page,
        x + 15.0,
        160.0,
        26.0,
        "Free demo: we clean one panel section so you can see the difference.",
        STYLES["callout"],
        68.0,
        COLORS["forest"],
    )

    # 3. Front cover
    page.layer("Page 1 — Front cover")
    x = 206.0
    add_logo(page, x, 14.0, 10.5, variant="light", wordmark_style=STYLES["logo"])
    add_paragraph(page, x, 33.0, "Clean Panels.\nFull Power.", STYLES["display"], 88.0, COLORS["white"])
    add_paragraph(
        page,
        x,
        58.0,
        "Professional solar panel cleaning in Gujranwala. Book in under 3 minutes.",
        STYLES["lead"],
        88.0,
        COLORS["white"],
    )
    add_photo(page, ASSETS / "photos" / "roof_cover.jpg", x, 74.0, 88.0, 70.0, 4.0)
    add_illustration_tag(page, x + 3.0, 137.0, 30.0)

    add_text_line(page, x, 162.5, "SolarCare.com", TextStyle("url", "Inter-700", 15, 17, -0.2), COLORS["white"])
    add_rect(page, x + 58.5, 154.0, 29.0, 33.0, fill=COLORS["white"], r=2.5)
    add_qr(page, x + 62.5, 157.0, 21.0, COLORS["forest"])
    add_text_line(page, x + 62.5, 186.2, "Scan to book", STYLES["label"], COLORS["forest"])

    page.layer("Page 1 — Guides (hidden, non-printing)", hidden=True)
    add_guides(page)

    return page


# ---------------------------------------------------------------------------
# Page 2
# ---------------------------------------------------------------------------


def build_page_2() -> Page:
    page = Page("Page 2 — Inside")

    page.layer("Page 2 — Backgrounds")
    add_rect(page, 0, 0, FOLD_2_MM, PAGE_H_MM, fill=COLORS["mist"])
    add_rect(page, FOLD_2_MM, 0, PAGE_W_MM - FOLD_2_MM, PAGE_H_MM, fill=COLORS["forest"])

    # 4. Inside left
    page.layer("Page 2 — Inside left: The trained two-person crew")
    x = 9.0
    add_paragraph(page, x, 14.0, "The trained\ntwo-person crew", STYLES["h2"], 88.0, COLORS["forest"])
    add_photo(page, ASSETS / "photos" / "crew_photo.jpg", x, 33.0, 88.0, 46.0, 3.5)
    add_illustration_tag(page, x + 3.0, 72.5, 30.0)

    features = [
        ("droplet", "Method and equipment", "Soft microfibre and deionised water. One on the roof, one on the ground."),
        ("camera", "Before-and-after photographs", "Every visit starts and ends with photos, so you see the result."),
        ("file", "Completion note", "You get a short completion note with your photos after every clean."),
    ]
    row_tops = [84.5, 99.0, 113.5]
    for (icon, title, body), top in zip(features, row_tops):
        add_rect(page, x, top, 8.5, 8.5, fill=COLORS["mint"], r=2.2)
        add_icon(page, icon, x + 1.65, top + 1.65, 5.2, COLORS["forest"], 1.1)
        add_text_line(page, x + 12.0, top + 3.0, title, TextStyle("feature", "Inter-700", 10.5, 12, -0.1), COLORS["forest"])
        add_paragraph(page, x + 12.0, top + 5.2, body, STYLES["body-sm"], 76.0, COLORS["ink"])

    add_rect(page, x, 130.0, 88.0, 60.0, fill=COLORS["white"], stroke=COLORS["mint"], sw=0.8, r=4.0)
    add_text_line(page, x + 5.5, 136.5, "Quick answers", TextStyle("qa-title", "Inter-700", 13, 15, -0.2), COLORS["forest"])
    add_line(page, x + 5.5, 140.0, x + 82.5, 140.0, COLORS["mint"], 0.75)

    qa = [
        ("Does rain clean panels?", "Rain removes loose dust but leaves an oily film and streaks."),
        ("Is it safe?", "Soft tools, a harnessed two-person crew, photos before and after."),
        ("Guaranteed % gain?", "No. We promise a professional clean, a condition report and a safe crew."),
    ]
    qa_tops = [144.0, 159.0, 174.0]
    for (question, answer), top in zip(qa, qa_tops):
        add_text_line(page, x + 5.5, top + 2.6, question, STYLES["q"], COLORS["ink"])
        add_paragraph(page, x + 5.5, top + 4.6, answer, STYLES["answer"], 77.0, COLORS["ink"])

    # 5. Inside middle
    page.layer("Page 2 — Inside middle: Packages & pricing")
    x = 107.5
    add_paragraph(page, x, 14.0, "Packages & pricing", STYLES["h1"], 88.0, COLORS["forest"])

    packages = [
        ("One-time", "PKR 3,500", False),
        ("Monthly", "PKR 2,500", False),
        ("Quarterly", "PKR 2,200", True),
        ("Annual", "PKR 1,800", False),
        ("Commercial", "PKR 15,000", False),
    ]
    card_top = 29.5
    card_h = 15.2
    card_gap = 2.2
    for i, (name, price, popular) in enumerate(packages):
        top = card_top + i * (card_h + card_gap)
        add_rect(page, x, top, 88.0, card_h, fill=COLORS["mint"] if popular else COLORS["white"], r=3.0)
        add_text_line(page, x + 5.0, top + 9.7, name, TextStyle("pkg", "Inter-700", 10.5, 12, -0.1), COLORS["forest"])
        add_text_line(page, x + 47.5, top + 9.7, price, STYLES["price"], COLORS["forest"])

    add_paragraph(page, x, 118.5, "All figures are planning estimates, not a price list.", STYLES["body-sm"], 88.0, COLORS["ink"])

    add_rect(page, x, 130.0, 88.0, 68.0, fill=COLORS["forest"], r=4.0)
    add_text_line(page, x + 5.5, 138.5, "Estimated average price per visit", TextStyle("strip-title", "Inter-700", 10, 12, 0), COLORS["mint"])
    add_line(page, x + 5.5, 142.0, x + 82.5, 142.0, COLORS["mint"], 0.6)

    averages = [
        ("Home", "PKR 2,200"),
        ("Shop", "PKR 2,800"),
        ("School or college", "PKR 6,500"),
        ("Factory", "PKR 15,000"),
        ("Hospital or commercial", "PKR 18,000"),
    ]
    row_top = 148.5
    row_h = 8.8
    for i, (label, price) in enumerate(averages):
        top = row_top + i * row_h
        add_text_line(page, x + 5.5, top + 3.4, label, TextStyle("avg", "Inter-400", 9, 11, 0), COLORS["white"])
        add_text_line(page, x + 50.5, top + 3.4, price, STYLES["price-sm"], COLORS["white"])
        if i < len(averages) - 1:
            add_line(page, x + 5.5, top + row_h - 1.2, x + 82.5, top + row_h - 1.2, COLORS["mint"], 0.6)

    # 6. Inside right
    page.layer("Page 2 — Inside right: How a booking works")
    x = 206.0
    add_paragraph(page, x, 14.0, "How a booking works", STYLES["h2"], 88.0, COLORS["white"])
    add_phone_mockup(page, x, 27.0, 88.0, 72.0)

    steps = [
        "Visit the website",
        "Select a package",
        "Enter details",
        "Confirm by SMS or WhatsApp",
        "Crew cleans",
        "Completion note with photos",
    ]
    steps_top = 106.5
    step_h = 13.2
    first_center = steps_top + 3.7
    last_center = steps_top + (len(steps) - 1) * step_h + 3.7
    add_line(page, x + 3.7, first_center, x + 3.7, last_center, COLORS["mint"], 0.75)
    for i, step in enumerate(steps):
        top = steps_top + i * step_h
        add_circle(page, x + 3.7, top + 3.7, 3.7, fill=COLORS["mint"])
        add_text_line(page, x + 3.7, top + 4.95, str(i + 1), TextStyle("stepnum", "Inter-700", 10, 12, 0), COLORS["forest"], anchor="middle")
        add_text_line(page, x + 11.0, top + 4.95, step, STYLES["step"], COLORS["white"])

    page.layer("Page 2 — Guides (hidden, non-printing)", hidden=True)
    add_guides(page)

    return page


# ---------------------------------------------------------------------------
# Guides
# ---------------------------------------------------------------------------


def add_guides(page: Page) -> None:
    # These elements are only written to SVG, never to the print PDF.
    add_rect(page, TRIM_MM, TRIM_MM, TRIM_W_MM, TRIM_H_MM, stroke="#00A0E9", sw=0.5)
    add_rect(page, 0, 0, PAGE_W_MM, PAGE_H_MM, stroke="#FF00AA", sw=0.5)
    for fold in (FOLD_1_MM, FOLD_2_MM):
        add_line(page, fold, 0, fold, PAGE_H_MM, "#FF00AA", 0.5)
    add_text_line(page, TRIM_MM + 2, TRIM_MM + 4, "TRIM 297 × 210 mm", STYLES["micro"], "#00A0E9")
    add_text_line(page, TRIM_MM + 2, PAGE_H_MM - 2, "BLEED 3 mm · FOLD at 99 / 198 mm", STYLES["micro"], "#FF00AA")


# ---------------------------------------------------------------------------
# PDF output
# ---------------------------------------------------------------------------


def draw_pdf_element(c: canvas.Canvas, el: object) -> None:
    if isinstance(el, Rect):
        c.saveState()
        if el.fill:
            c.setFillColor(HexColor(el.fill))
        if el.stroke:
            c.setStrokeColor(HexColor(el.stroke))
            c.setLineWidth(el.sw)
        x = el.x * MM
        y = (PAGE_H_MM - el.y - el.h) * MM
        w = el.w * MM
        h = el.h * MM
        if el.r:
            c.roundRect(x, y, w, h, el.r * MM, stroke=1 if el.stroke else 0, fill=1 if el.fill else 0)
        else:
            c.rect(x, y, w, h, stroke=1 if el.stroke else 0, fill=1 if el.fill else 0)
        c.restoreState()
    elif isinstance(el, Line):
        c.saveState()
        c.setStrokeColor(HexColor(el.color))
        c.setLineWidth(el.sw)
        c.setLineCap(1)
        c.setLineJoin(1)
        c.line(el.x1 * MM, (PAGE_H_MM - el.y1) * MM, el.x2 * MM, (PAGE_H_MM - el.y2) * MM)
        c.restoreState()
    elif isinstance(el, Circle):
        c.saveState()
        if el.fill:
            c.setFillColor(HexColor(el.fill))
        if el.stroke:
            c.setStrokeColor(HexColor(el.stroke))
            c.setLineWidth(el.sw)
        c.circle(el.cx * MM, (PAGE_H_MM - el.cy) * MM, el.r * MM, stroke=1 if el.stroke else 0, fill=1 if el.fill else 0)
        c.restoreState()
    elif isinstance(el, Poly):
        c.saveState()
        if el.fill:
            c.setFillColor(HexColor(el.fill))
        if el.stroke:
            c.setStrokeColor(HexColor(el.stroke))
            c.setLineWidth(el.sw)
            c.setLineCap(1)
            c.setLineJoin(1)
        p = c.beginPath()
        p.moveTo(el.points[0][0] * MM, (PAGE_H_MM - el.points[0][1]) * MM)
        for x, y in el.points[1:]:
            p.lineTo(x * MM, (PAGE_H_MM - y) * MM)
        if el.close:
            p.close()
        c.drawPath(p, stroke=1 if el.stroke else 0, fill=1 if el.fill else 0)
        c.restoreState()
    elif isinstance(el, PathEl):
        c.saveState()
        if el.fill:
            c.setFillColor(HexColor(el.fill))
        if el.stroke:
            c.setStrokeColor(HexColor(el.stroke))
            c.setLineWidth(el.sw)
            c.setLineCap(1)
            c.setLineJoin(1)
        scale = el.size / 24.0
        p = c.beginPath()
        tokens = re.findall(r"([MCLZ])([^MCLZ]*)", el.d)
        for cmd, args in tokens:
            nums = [float(v) for v in re.findall(r"-?\d+(?:\.\d+)?", args)]
            if cmd == "M":
                p.moveTo((el.x + nums[0] * scale) * MM, (PAGE_H_MM - (el.y + nums[1] * scale)) * MM)
            elif cmd == "L":
                p.lineTo((el.x + nums[0] * scale) * MM, (PAGE_H_MM - (el.y + nums[1] * scale)) * MM)
            elif cmd == "C":
                p.curveTo(
                    (el.x + nums[0] * scale) * MM,
                    (PAGE_H_MM - (el.y + nums[1] * scale)) * MM,
                    (el.x + nums[2] * scale) * MM,
                    (PAGE_H_MM - (el.y + nums[3] * scale)) * MM,
                    (el.x + nums[4] * scale) * MM,
                    (PAGE_H_MM - (el.y + nums[5] * scale)) * MM,
                )
            elif cmd == "Z":
                p.close()
        c.drawPath(p, stroke=1 if el.stroke else 0, fill=1 if el.fill else 0)
        c.restoreState()
    elif isinstance(el, TextEl):
        c.saveState()
        y = (PAGE_H_MM - el.y) * MM
        x = el.x * MM
        width_pt = text_width(el.text, el.style) * MM
        if el.anchor == "middle":
            x -= width_pt / 2
        elif el.anchor == "end":
            x -= width_pt
        to = c.beginText()
        to.setTextOrigin(x, y)
        to.setFont(el.style.font, el.style.size)
        to.setCharSpace(el.style.tracking)
        to.setFillColor(HexColor(el.color))
        to.textOut(el.text)
        c.drawText(to)
        c.restoreState()
    elif isinstance(el, ImageEl):
        c.saveState()
        p = c.beginPath()
        p.roundRect(el.x * MM, (PAGE_H_MM - el.y - el.h) * MM, el.w * MM, el.h * MM, el.r * MM)
        c.clipPath(p, stroke=0, fill=0)
        c.drawImage(
            str(el.path),
            el.x * MM,
            (PAGE_H_MM - el.y - el.h) * MM,
            el.w * MM,
            el.h * MM,
            preserveAspectRatio=False,
            mask=None,
        )
        c.restoreState()
    elif isinstance(el, QREl):
        c.saveState()
        c.setFillColor(HexColor(el.color))
        n = len(el.matrix)
        module = el.size / n
        for row, values in enumerate(el.matrix):
            for col, dark in enumerate(values):
                if dark:
                    c.rect(
                        (el.x + col * module) * MM,
                        (PAGE_H_MM - el.y - (row + 1) * module) * MM,
                        module * MM,
                        module * MM,
                        stroke=0,
                        fill=1,
                    )
        c.restoreState()
    else:
        raise TypeError(f"Unknown element: {type(el)}")


def build_pdf(pages: list[Page], raw_path: Path, final_path: Path) -> None:
    c = canvas.Canvas(str(raw_path), pagesize=(PAGE_W_MM * MM, PAGE_H_MM * MM), pageCompression=1)
    c.setTitle("SolarCare Tri-fold Brochure — Print")
    c.setAuthor("SolarCare")
    c.setSubject("A4 landscape tri-fold brochure, 3 mm bleed, 300 dpi images")
    c.setCreator("SolarCare brochure build")
    c.setKeywords("SolarCare, solar panel cleaning, Gujranwala, tri-fold, brochure")
    for page in pages:
        c.setPageSize((PAGE_W_MM * MM, PAGE_H_MM * MM))
        for layer in page.layers:
            if layer.hidden:
                continue
            for el in layer.elements:
                draw_pdf_element(c, el)
        c.showPage()
    c.save()

    reader = PdfReader(str(raw_path))
    writer = PdfWriter()
    media = RectangleObject([0, 0, PAGE_W_MM * MM, PAGE_H_MM * MM])
    trim = RectangleObject([TRIM_MM * MM, TRIM_MM * MM, (TRIM_MM + TRIM_W_MM) * MM, (TRIM_MM + TRIM_H_MM) * MM])
    for p in reader.pages:
        p.mediabox = media
        p.cropbox = media
        p.bleedbox = media
        p.trimbox = trim
        p.artbox = trim
        writer.add_page(p)
    writer.add_metadata(
        {
            "/Title": "SolarCare Tri-fold Brochure — Print",
            "/Author": "SolarCare",
            "/Subject": "A4 landscape tri-fold brochure, 3 mm bleed, 300 dpi images",
            "/Creator": "SolarCare brochure build",
            "/Keywords": "SolarCare, solar panel cleaning, Gujranwala, tri-fold, brochure",
        }
    )
    with final_path.open("wb") as f:
        writer.write(f)


# ---------------------------------------------------------------------------
# SVG output
# ---------------------------------------------------------------------------


def svg_paint(fill: str | None, stroke: str | None, sw: float) -> str:
    classes: list[str] = []
    attrs: list[str] = []
    if fill:
        name = COLOR_NAMES.get(fill.upper())
        if name:
            classes.append(f"fill-{name}")
        else:
            attrs.append(f'fill="{fill}"')
    else:
        attrs.append('fill="none"')
    if stroke:
        name = COLOR_NAMES.get(stroke.upper())
        if name:
            classes.append(f"stroke-{name}")
        else:
            attrs.append(f'stroke="{stroke}"')
        attrs.append(f'stroke-width="{sw:g}"')
        attrs.append('stroke-linecap="round" stroke-linejoin="round"')
    else:
        attrs.append('stroke="none"')
    if classes:
        attrs.insert(0, f'class="{" ".join(classes)}"')
    return " ".join(attrs)


def svg_text_attrs(el: TextEl) -> str:
    color_name = COLOR_NAMES.get(el.color.upper())
    classes = [f"ts-{el.style.name}"]
    attrs = []
    if color_name:
        classes.append(f"c-{color_name}")
    else:
        attrs.append(f'fill="{el.color}"')
    attrs.insert(0, f'class="{" ".join(classes)}"')
    if el.anchor != "start":
        attrs.append(f'text-anchor="{el.anchor}"')
    return " ".join(attrs)


def svg_page_body(page: Page, page_id: str, offset_x_mm: float = 0.0) -> tuple[str, list[str]]:
    body: list[str] = []
    defs: list[str] = []
    image_counter = 0

    for layer in page.layers:
        layer_attrs = [
            'inkscape:groupmode="layer"',
            f'inkscape:label="{html.escape(layer.name, quote=True)}"',
            f'id="{page_id}-{re.sub(r"[^a-z0-9]+", "-", layer.name.lower()).strip("-")}"',
        ]
        if layer.hidden:
            layer_attrs.append('style="display:none"')
            layer_attrs.append('data-print="false"')
        body.append(f'<g {" ".join(layer_attrs)}>')
        for el in layer.elements:
            if isinstance(el, Rect):
                x = (el.x + offset_x_mm) * MM
                y = el.y * MM
                w = el.w * MM
                h = el.h * MM
                rx = el.r * MM
                body.append(
                    f'<rect x="{x:.3f}" y="{y:.3f}" width="{w:.3f}" height="{h:.3f}" rx="{rx:.3f}" '
                    f'{svg_paint(el.fill, el.stroke, el.sw)}/>'
                )
            elif isinstance(el, Line):
                body.append(
                    f'<line x1="{(el.x1 + offset_x_mm) * MM:.3f}" y1="{el.y1 * MM:.3f}" '
                    f'x2="{(el.x2 + offset_x_mm) * MM:.3f}" y2="{el.y2 * MM:.3f}" '
                    f'{svg_paint(None, el.color, el.sw)}/>'
                )
            elif isinstance(el, Circle):
                body.append(
                    f'<circle cx="{(el.cx + offset_x_mm) * MM:.3f}" cy="{el.cy * MM:.3f}" r="{el.r * MM:.3f}" '
                    f'{svg_paint(el.fill, el.stroke, el.sw)}/>'
                )
            elif isinstance(el, Poly):
                pts = " ".join(f"{(x + offset_x_mm) * MM:.3f},{(y) * MM:.3f}" for x, y in el.points)
                tag = "polygon" if el.close else "polyline"
                body.append(f'<{tag} points="{pts}" {svg_paint(el.fill, el.stroke, el.sw)}/>')
            elif isinstance(el, PathEl):
                body.append(
                    f'<path d="{el.d}" transform="translate({(el.x + offset_x_mm) * MM:.3f},{el.y * MM:.3f}) '
                    f'scale({el.size * MM / 24:.6f})" vector-effect="non-scaling-stroke" '
                    f'{svg_paint(el.fill, el.stroke, el.sw)}/>'
                )
            elif isinstance(el, TextEl):
                body.append(
                    f'<text x="{(el.x + offset_x_mm) * MM:.3f}" y="{el.y * MM:.3f}" '
                    f'{svg_text_attrs(el)} xml:space="preserve">{html.escape(el.text)}</text>'
                )
            elif isinstance(el, ImageEl):
                image_counter += 1
                clip_id = f"clip-{page_id}-{image_counter}"
                x = (el.x + offset_x_mm) * MM
                y = el.y * MM
                w = el.w * MM
                h = el.h * MM
                defs.append(
                    f'<clipPath id="{clip_id}" clipPathUnits="userSpaceOnUse">'
                    f'<rect x="{x:.3f}" y="{y:.3f}" width="{w:.3f}" height="{h:.3f}" rx="{el.r * MM:.3f}"/>'
                    f"</clipPath>"
                )
                data = base64.b64encode(el.path.read_bytes()).decode("ascii")
                body.append(
                    f'<image x="{x:.3f}" y="{y:.3f}" width="{w:.3f}" height="{h:.3f}" '
                    f'preserveAspectRatio="none" clip-path="url(#{clip_id})" '
                    f'href="data:image/jpeg;base64,{data}"/>'
                )
            elif isinstance(el, QREl):
                n = len(el.matrix)
                module = el.size / n
                body.append('<g shape-rendering="crispEdges">')
                for row, values in enumerate(el.matrix):
                    for col, dark in enumerate(values):
                        if dark:
                            body.append(
                                f'<rect x="{(el.x + offset_x_mm + col * module) * MM:.3f}" '
                                f'y="{(el.y + row * module) * MM:.3f}" '
                                f'width="{module * MM:.3f}" height="{module * MM:.3f}" '
                                f'{svg_paint(el.color, None, 0)}/>'
                            )
                body.append("</g>")
            else:
                raise TypeError(f"Unknown element: {type(el)}")
        body.append("</g>")
    return "\n".join(body), defs


def svg_css() -> str:
    lines = [
        "/* 1 SVG user unit = 1 pt. The page viewBox is in pt, so 26px here = 26 pt on paper. */",
        "/* Inter is embedded so the editable file renders the same on any machine. */",
    ]
    for weight in (400, 600, 700):
        data = base64.b64encode(FONT_FILES[weight].read_bytes()).decode("ascii")
        lines.append(
            f"@font-face {{ font-family:'Inter'; font-style:normal; font-weight:{weight}; "
            f"src:url(data:font/ttf;base64,{data}) format('truetype'); }}"
        )
    lines += [
        ":root { --forest:#0F4C2E; --mint:#7FD1A0; --mist:#F3F6F4; --white:#FFFFFF; --ink:#1A1A1A; }",
        ".fill-forest { fill:#0F4C2E; } .stroke-forest { stroke:#0F4C2E; }",
        ".fill-mint { fill:#7FD1A0; } .stroke-mint { stroke:#7FD1A0; }",
        ".fill-mist { fill:#F3F6F4; } .stroke-mist { stroke:#F3F6F4; }",
        ".fill-white { fill:#FFFFFF; } .stroke-white { stroke:#FFFFFF; }",
        ".fill-ink { fill:#1A1A1A; } .stroke-ink { stroke:#1A1A1A; }",
        ".c-forest { fill:#0F4C2E; } .c-mint { fill:#7FD1A0; } .c-mist { fill:#F3F6F4; }",
        ".c-white { fill:#FFFFFF; } .c-ink { fill:#1A1A1A; }",
    ]
    for style in STYLES.values():
        weight = style.font.split("-")[-1]
        lines.append(
            f".ts-{style.name} {{ font-family:'Inter', Arial, sans-serif; font-weight:{weight}; "
            f"font-size:{style.size:g}px; letter-spacing:{style.tracking:g}px; }}"
        )
    # One-off text styles used in the layout.
    for name, size, weight, tracking in [
        ("url", 15, 700, -0.2),
        ("feature", 10.5, 700, -0.1),
        ("qa-title", 13, 700, -0.2),
        ("pkg", 10.5, 700, -0.1),
        ("strip-title", 10, 700, 0),
        ("avg", 9, 400, 0),
        ("stepnum", 10, 700, 0),
    ]:
        lines.append(
            f".ts-{name} {{ font-family:'Inter', Arial, sans-serif; font-weight:{weight}; "
            f"font-size:{size:g}px; letter-spacing:{tracking:g}px; }}"
        )
    return "\n".join(lines)


def svg_document(pages: list[Page], master: bool) -> str:
    width_mm = 626.0 if master else PAGE_W_MM
    height_mm = PAGE_H_MM
    view_w = width_mm * MM
    view_h = height_mm * MM
    parts = [
        '<?xml version="1.0" encoding="UTF-8" standalone="no"?>',
        f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" '
        f'xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" '
        f'xmlns:sodipodi="http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd" '
        f'version="1.1" width="{width_mm:g}mm" height="{height_mm:g}mm" '
        f'viewBox="0 0 {view_w:.3f} {view_h:.3f}">',
        "<title>SolarCare tri-fold brochure — editable frames</title>",
        "<desc>A4 landscape tri-fold, 297 × 210 mm trim, 3 mm bleed, three 99 mm panels. "
        "The Guides layer is hidden and must not print. Colours and text styles are CSS classes.</desc>",
        f'<sodipodi:namedview id="namedview" pagecolor="#ffffff" bordercolor="#666666" '
        f'inkscape:document-units="mm" showgrid="false"/>',
        "<defs>",
        f"<style><![CDATA[\n{svg_css()}\n]]></style>",
    ]
    all_defs: list[str] = []
    bodies: list[str] = []
    for index, page in enumerate(pages):
        page_id = f"page-{index + 1}"
        offset = (PAGE_W_MM + 20.0) * index if master else 0.0
        body, defs = svg_page_body(page, page_id, offset)
        all_defs.extend(defs)
        frame_label = (
            "Frame — Page 1 Outside (303 × 216 mm incl. bleed)"
            if index == 0
            else "Frame — Page 2 Inside (303 × 216 mm incl. bleed)"
        )
        bodies.append(
            f'<g inkscape:groupmode="layer" inkscape:label="{html.escape(frame_label, quote=True)}" '
            f'id="frame-{page_id}" transform="translate({offset * MM:.3f},0)" '
            f'data-trim-mm="297x210" data-bleed-mm="3" data-panel-mm="99">\n{body}\n</g>'
        )
    parts.extend(all_defs)
    parts.append("</defs>")
    parts.extend(bodies)
    parts.append("</svg>")
    return "\n".join(parts)


# ---------------------------------------------------------------------------
# QA
# ---------------------------------------------------------------------------


def qa_pdf(pdf_path: Path) -> dict[str, object]:
    doc = pymupdf.open(pdf_path)
    assert len(doc) == 2, f"Expected 2 pages, got {len(doc)}"
    report: dict[str, object] = {"pages": len(doc), "text_sizes": [], "images": []}
    expected = [
        "Why dirty panels",
        "matter",
        "Before",
        "After",
        "Don't let dust reduce the value of your solar investment. Keep your panels clean with SolarCare!",
        "Book online",
        "SolarCare.com",
        "0334 1403786",
        "solarcare@gmail.com",
        "GIFT University, Gujranwala, Punjab, Pakistan",
        "Payment: cash on completion, bank transfer, mobile wallet",
        "Service area: Gujranwala",
        "Free demo: we clean one panel section so you can see the difference.",
        "Clean Panels.",
        "Full Power.",
        "Professional solar panel cleaning in Gujranwala. Book in under 3 minutes.",
        "Scan to book",
        "The trained",
        "two-person crew",
        "Method and equipment",
        "Before-and-after photographs",
        "Completion note",
        "Quick answers",
        "Does rain clean panels?",
        "Rain removes loose dust but leaves an oily film and streaks.",
        "Is it safe?",
        "Soft tools, a harnessed two-person crew, photos before and after.",
        "Guaranteed % gain?",
        "No. We promise a professional clean, a condition report and a safe crew.",
        "Packages & pricing",
        "One-time",
        "PKR 3,500",
        "Monthly",
        "PKR 2,500",
        "Quarterly",
        "PKR 2,200",
        "Annual",
        "PKR 1,800",
        "Commercial",
        "PKR 15,000",
        "All figures are planning estimates, not a price list.",
        "Estimated average price per visit",
        "Home",
        "PKR 2,800",
        "Shop",
        "School or college",
        "PKR 6,500",
        "Factory",
        "PKR 18,000",
        "Hospital or commercial",
        "How a booking works",
        "Visit the website",
        "Select a package",
        "Enter details",
        "Confirm by SMS or WhatsApp",
        "Crew cleans",
        "Completion note with photos",
    ]
    all_text = ""
    for i, page in enumerate(doc):
        assert abs(page.rect.width - PAGE_W_MM * MM) < 0.2, page.rect
        assert abs(page.rect.height - PAGE_H_MM * MM) < 0.2, page.rect
        assert abs(page.trimbox.width - TRIM_W_MM * MM) < 0.2, page.trimbox
        assert abs(page.trimbox.height - TRIM_H_MM * MM) < 0.2, page.trimbox
        assert abs(page.trimbox.x0 - TRIM_MM * MM) < 0.2, page.trimbox
        assert abs(page.trimbox.y0 - TRIM_MM * MM) < 0.2, page.trimbox
        text = page.get_text()
        all_text += "\n" + text
        d = page.get_text("dict")
        for block in d["blocks"]:
            for line in block.get("lines", []):
                for span in line["spans"]:
                    if not span["text"].strip():
                        continue
                    size = span["size"]
                    report["text_sizes"].append(round(size, 2))
                    assert size >= 7.95, f"Text below 8 pt: {span['text']!r} at {size:.2f} pt"
                    x0, y0, x1, y1 = [v / MM for v in span["bbox"]]
                    inside = any(
                        x0 >= sx0 - 0.6 and x1 <= sx1 + 0.6 and y0 >= sy0 - 0.6 and y1 <= sy1 + 0.6
                        for sx0, sy0, sx1, sy1 in PANEL_SAFE
                    )
                    assert inside, f"Text outside safe area: {span['text']!r} bbox=({x0:.1f},{y0:.1f},{x1:.1f},{y1:.1f})"
        used_fonts = set()
        for block in d["blocks"]:
            for line in block.get("lines", []):
                for span in line["spans"]:
                    if span["text"].strip():
                        used_fonts.add(span["font"])
        for font in doc.get_page_fonts(i):
            xref = font[0]
            name = font[3]
            base = name.split("+")[-1]
            if base not in used_fonts:
                continue
            _base, _ext, _type, buf = doc.extract_font(xref)
            assert buf, f"Font not embedded: {name}"
        for image in page.get_images(full=True):
            xref, width, height = image[0], image[2], image[3]
            rects = page.get_image_rects(xref)
            for rect in rects:
                dpi_x = width / (rect.width / 72)
                dpi_y = height / (rect.height / 72)
                report["images"].append((width, height, round(dpi_x, 1), round(dpi_y, 1)))
                assert dpi_x >= 300 and dpi_y >= 300, f"Image below 300 dpi: {dpi_x:.1f} x {dpi_y:.1f}"
    normalized = re.sub(r"\s+", " ", all_text)
    for phrase in expected:
        assert phrase in normalized, f"Missing expected text: {phrase!r}"
    report["text_sizes"] = sorted(set(report["text_sizes"]))
    return report


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------


def main() -> None:
    pages = [build_page_1(), build_page_2()]

    raw_pdf = OUT / "_SolarCare_Trifold_raw.pdf"
    final_pdf = OUT / "SolarCare_Trifold_Print_300dpi.pdf"
    build_pdf(pages, raw_pdf, final_pdf)

    doc = pymupdf.open(final_pdf)
    for i, page in enumerate(doc):
        pix = page.get_pixmap(dpi=300, alpha=False, colorspace=pymupdf.csRGB)
        name = "Page1_Outside" if i == 0 else "Page2_Inside"
        png_path = OUT / f"SolarCare_Trifold_{name}_300dpi.png"
        pix.save(png_path)
        # Add a 300 dpi pHYs chunk so the preview opens at the correct physical size.
        with Image.open(png_path) as im:
            im.save(png_path, dpi=(300, 300), optimize=True)
    doc.close()

    master_svg = svg_document(pages, master=True)
    (OUT / "SolarCare_Trifold_Editable.svg").write_text(master_svg, encoding="utf-8")
    for i, page in enumerate(pages):
        single = svg_document([page], master=False)
        name = "Page1_Outside" if i == 0 else "Page2_Inside"
        (OUT / f"SolarCare_Trifold_{name}.svg").write_text(single, encoding="utf-8")

    report = qa_pdf(final_pdf)
    raw_pdf.unlink(missing_ok=True)
    print("Built:", final_pdf)
    print("QA:", report)


if __name__ == "__main__":
    main()
