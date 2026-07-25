from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "outputs" / "momenza-logo-concept.png"
DESTINATION = ROOT / "public" / "brand"


def cover_font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = (
        Path("C:/Windows/Fonts/ariblk.ttf"),
        Path("C:/Windows/Fonts/arialbd.ttf"),
    )
    for candidate in candidates:
        if candidate.exists():
            return ImageFont.truetype(str(candidate), size)
    return ImageFont.load_default()


def contain(image: Image.Image, size: tuple[int, int]) -> Image.Image:
    result = Image.new("RGB", size, (253, 249, 239))
    scaled = image.copy()
    scaled.thumbnail(size, Image.Resampling.LANCZOS)
    result.paste(scaled, ((size[0] - scaled.width) // 2, (size[1] - scaled.height) // 2))
    return result


def main() -> None:
    DESTINATION.mkdir(parents=True, exist_ok=True)
    source = Image.open(SOURCE).convert("RGB")

    # These bounds follow the approved artwork's actual painted pixels, with
    # deliberate breathing room retained around both the mark and wordmark.
    horizontal = source.crop((114, 183, 1683, 638))
    horizontal.thumbnail((1400, 420), Image.Resampling.LANCZOS)
    horizontal.save(DESTINATION / "momenza-logo-horizontal.png", optimize=True)

    mark = source.crop((122, 188, 579, 641))
    icon_512 = contain(mark, (512, 512))
    icon_512.save(DESTINATION / "momenza-icon-512.png", optimize=True)
    contain(mark, (192, 192)).save(DESTINATION / "momenza-icon-192.png", optimize=True)
    contain(mark, (64, 64)).save(DESTINATION / "momenza-favicon-64.png", optimize=True)

    card = Image.new("RGB", (1200, 630), (255, 216, 77))
    draw = ImageDraw.Draw(card)
    draw.rectangle((30, 30, 1170, 600), fill=(253, 249, 239), outline=(17, 17, 17), width=8)
    draw.rectangle((48, 48, 488, 582), fill=(77, 150, 255), outline=(17, 17, 17), width=6)
    card.paste(contain(mark, (380, 380)), (78, 92))
    logo = horizontal.copy()
    logo.thumbnail((620, 190), Image.Resampling.LANCZOS)
    card.paste(logo, (520, 88))
    draw.rectangle((520, 300, 1118, 386), fill=(255, 92, 154), outline=(17, 17, 17), width=5)
    draw.text((548, 311), "SNAP IT. PLAY IT. KEEP IT.", fill=(17, 17, 17), font=cover_font(38))
    draw.text((523, 426), "Jepret. Main. Jadi Cerita.", fill=(17, 17, 17), font=cover_font(34))
    draw.text((523, 490), "PRIVATE PHOTO PLAYGROUND", fill=(17, 17, 17), font=cover_font(22))
    card.save(ROOT / "public" / "og.png", optimize=True)


if __name__ == "__main__":
    main()
