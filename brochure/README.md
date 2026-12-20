# SolarCare tri-fold brochure

## Files

| File | Use |
| --- | --- |
| `output/SolarCare_Trifold_Print_300dpi.pdf` | Print-ready PDF, 2 pages, with bleed |
| `output/SolarCare_Trifold_Page1_Outside_300dpi.png` | 300 dpi preview, outside |
| `output/SolarCare_Trifold_Page2_Inside_300dpi.png` | 300 dpi preview, inside |
| `output/SolarCare_Trifold_Editable.svg` | Master editable file, both page frames |
| `output/SolarCare_Trifold_Page1_Outside.svg` | Editable page 1 only |
| `output/SolarCare_Trifold_Page2_Inside.svg` | Editable page 2 only |
| `build_brochure.py` | Rebuilds the PDF, PNGs and SVGs |
| `assets/fonts/` | Inter 400, 500, 600 and 700 |
| `assets/photos/` | Cropped print photos and original stock files |

## Print specification

- A4 landscape, 297 × 210 mm trim, 303 × 216 mm with 3 mm bleed.
- Three equal 99 mm panels. Folds at 99 mm and 198 mm from the trim edge.
- Page 1 outside, left to right: inside flap, back cover, front cover.
- Page 2 inside, left to right: crew, packages, booking steps.
- Double-sided, full colour, 130–150 gsm art paper. No special finishes.
- Standard tri-fold / letter fold. Ask for a folded proof before the full run.
- Print at 100%. Use the PDF TrimBox for the finished size and the BleedBox for the bleed.
- The PDF has no crop marks. The printer should use the TrimBox and BleedBox.
- The PDF is flat RGB with no transparency or gradients. Ask the printer to convert to its normal CMYK profile.
- The fold guides are a hidden, non-printing layer in the SVG files. They are not in the print PDF.

## Editable source

The SVG master has two named frames and opens in Illustrator, Inkscape or Figma. Text remains editable. Inter is embedded, so the file renders the same on a machine without Inter installed.

- `Frame — Page 1 Outside (303 × 216 mm incl. bleed)`
- `Frame — Page 2 Inside (303 × 216 mm incl. bleed)`

Each frame has named layers for backgrounds, each panel and a hidden guides layer. The guides layer is set to `display:none` and `data-print="false"`.

Colour classes: `fill-forest`, `fill-mint`, `fill-mist`, `fill-white`, `fill-ink`, and the matching `stroke-*` and `c-*` classes.

Text classes: `ts-display`, `ts-h1`, `ts-h2`, `ts-h3`, `ts-lead`, `ts-body`, `ts-body-sm`, `ts-answer`, `ts-q`, `ts-label`, `ts-micro`, `ts-price`, `ts-price-sm`, `ts-step`, `ts-logo`, `ts-logo-sm`, `ts-tagline`, `ts-callout`, plus the one-off classes in the SVG stylesheet.

## Brand styles

- Forest green `#0F4C2E`
- Mint green `#7FD1A0`
- Light grey `#F3F6F4`
- White `#FFFFFF`
- Near-black `#1A1A1A`
- Font: Inter. Bold 700 for main headings, Regular 400 for body, SemiBold 600 for short labels and emphasis.
- Main headings are 21–26 pt. Body is 9–10 pt. No text is below 8 pt.
- All strokes are 0.6 pt or more.

## Checks run

- PDF has 2 pages, 303 × 216 mm media, 297 × 210 mm trim, 3 mm bleed.
- All text is inside the 6 mm trim margin and 5 mm fold margin.
- All text is 8 pt or larger. Body text is 9–10 pt.
- All used fonts are embedded.
- Both photos are 461.8 dpi effective at their placed size.
- The QR code decodes to `https://solarcare.com`.
- The SVG master and both page SVGs parse correctly and keep their named layers and hidden guides layer.
- Both PNG previews are 300 dpi and carry 300 dpi metadata.
- No statistics, percentages or testimonials were added. All prices and Q&A wording come from the brief.

## To confirm before print

1. **Missing source files.** Only the site map PDF was attached. The business proposal, lecture slides and current brochure were not in the chat. This layout uses your brief and the SolarCare website brand tokens. The logo, icons, phone image and layout are recreated, not copied from the old brochure. Send the current brochure if the old layout must be matched exactly.
2. **Photos and phone image.** The rooftop and crew photos are free Pexels stock photos from Lahore. They are labelled “Illustrative image” and are not SolarCare jobs. The phone image is a vector mock-up, not the original. Replace the photos with real SolarCare photos and remove the labels before print.
3. **QR destination.** The QR code opens `https://solarcare.com`. Confirm the live domain, or give the exact booking-page URL.
4. **Package names and “from”.** The cards use the short names from your brief: Annual and Commercial. The website uses “Annual maintenance” and “Commercial contract”, and shows Commercial as “from PKR 15,000”. Confirm which wording is final.
5. **Free demo.** The call-out uses your exact wording: one panel section, free. Confirm the offer and the service area before print.
6. **Colour.** The PDF is flat RGB. If your printer needs CMYK, ask for their profile and convert before printing.

## Rebuild

```bash
python brochure/build_brochure.py
```

The script needs Python 3.12 with `reportlab`, `pypdf`, `pymupdf`, `qrcode`, `Pillow`, `fonttools` and `brotli`.
