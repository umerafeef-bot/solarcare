"""Build optimised web images in public/images from the licensed local photos.

Sources are the Pexels photos already used by the brochure (see brochure/PHOTO_SOURCES.md).
The dusty 'before' image is a visual edit of the clean roof photo and is labelled
illustrative on the site.

Run: python scripts/build-images.py
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
import random

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "brochure" / "assets" / "photos"
OUT = ROOT / "public" / "images"
OUT.mkdir(parents=True, exist_ok=True)


def save(img: Image.Image, name: str, quality: int = 78) -> None:
    img = img.convert("RGB")
    path = OUT / name
    img.save(path, "WEBP" if name.endswith(".webp") else "JPEG", quality=quality, optimize=True, progressive=True)
    print(f"{name}: {img.size} {path.stat().st_size // 1024} KB")


def cover_crop(img: Image.Image, ratio: float) -> Image.Image:
    w, h = img.size
    target = ratio
    if w / h > target:
        nw = int(h * target)
        left = (w - nw) // 2
        return img.crop((left, 0, left + nw, h))
    nh = int(w / target)
    top = (h - nh) // 2
    return img.crop((0, top, w, top + nh))


roof = Image.open(SRC / "roof_source.jpg").convert("RGB")
crew = Image.open(SRC / "crew_source.jpg").convert("RGB")

# Hero: 16:9, 1280 wide
hero = cover_crop(roof, 16 / 9).resize((1280, 720), Image.LANCZOS)
save(hero, "hero-solar.jpg", 76)

# Crew: 4:3, 1100 wide
crew_img = cover_crop(crew, 4 / 3).resize((1100, 825), Image.LANCZOS)
save(crew_img, "crew-cleaning.jpg", 76)

# Clean panel (after): 4:3, 960 wide
clean = cover_crop(roof, 4 / 3).resize((960, 720), Image.LANCZOS)
save(clean, "panel-after.jpg", 76)


def add_dust(img: Image.Image) -> Image.Image:
    """Overlay a brown dust film, streaks and speckles to show a dusty array."""
    rnd = random.Random(7)
    w, h = img.size
    base = ImageEnhance.Color(img).enhance(0.45)
    base = ImageEnhance.Brightness(base).enhance(0.82)
    base = ImageEnhance.Contrast(base).enhance(0.9)
    layer = Image.new("RGB", (w, h), (146, 122, 88))
    mask = Image.new("L", (w, h), 0)
    md = ImageDraw.Draw(mask)
    # Broad dust film, heavier at the bottom of each panel row.
    for y in range(0, h, 6):
        md.rectangle((0, y, w, y + 6), fill=70 + int(50 * (y / h)))
    # Diagonal streaks from uneven rain and dust runs.
    for _ in range(70):
        x = rnd.randint(-100, w)
        length = rnd.randint(120, 420)
        md.line((x, 0, x + rnd.randint(40, 140), length), fill=rnd.randint(60, 130), width=rnd.randint(2, 6))
    overlay = Image.composite(layer, Image.new("RGB", (w, h), (0, 0, 0)), mask)
    dusty = Image.blend(base, overlay, 0.34)
    # Soft edge darkening and speckle.
    dusty = ImageEnhance.Brightness(dusty).enhance(0.94)
    specks = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    sd = ImageDraw.Draw(specks)
    for _ in range(4200):
        x, y = rnd.randint(0, w - 1), rnd.randint(0, h - 1)
        r = rnd.choice([1, 1, 1, 2, 2, 3])
        c = rnd.choice([(120, 98, 70), (104, 86, 62), (166, 140, 104), (88, 78, 66)])
        sd.ellipse((x, y, x + r, y + r), fill=c + (rnd.randint(70, 170),))
    specks = specks.filter(ImageFilter.GaussianBlur(0.4))
    out = Image.alpha_composite(dusty.convert("RGBA"), specks).convert("RGB")
    # Subtle overall blur to feel matte.
    return out.filter(ImageFilter.GaussianBlur(0.3))


save(add_dust(clean), "panel-before.jpg", 76)

# Hero crew photo: cropped from the owner-supplied reference mock-up (desktop home).
# It is a generated illustrative photo, labelled "Illustrative image" on the site.
REF_HOME = ROOT / ".cloud-attachments" / "6929eb88e06eaa493aa0b2b5e7c30c1255b177820ec428c66daf72c68a4b879c.jpg"
if REF_HOME.exists():
    ref = Image.open(REF_HOME).convert("RGB")
    crop = ref.crop((690, 191, 1119, 478))  # photo panel inside the reference browser mock-up
    hero_crew = crop.resize((1032, 690), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.2, percent=70, threshold=2))
    save(hero_crew, "hero-crew.jpg", 80)

# Open Graph card: hero crop 1200x630
og = cover_crop(roof, 1200 / 630).resize((1200, 630), Image.LANCZOS)
save(og, "og-cover.jpg", 78)
