# Measure thumbnails: how bright, how colourful and how busy each one is.
#
#   py tools/thumb-stats.py                      his whole catalogue, every gallery search result and every pick
#   py tools/thumb-stats.py --local NAME FILE    measure one picture on this machine (a draft) and save its figures as NAME
#   py tools/thumb-stats.py --local NAME FILE --undim auto
#                                                the same, for a picture captured under a see-through dark layer
#                                                (a hover overlay): it is scaled back up by what its own whites say
#
# It reads each video's public thumbnail (i.ytimg.com, the same picture the site shows), works the
# figures out in memory and keeps only the figures: no picture is saved. Paced, a few minutes for
# several thousand. A second run only reads what is new. A local picture is never sent anywhere and
# only its figures are kept.
#
# Figures, each on the picture shrunk to 160 x 90:
#   luma      average brightness, 0 (black) to 1 (white)
#   dark      share of the picture that is dark (brightness under 0.25)
#   contrast  spread of brightness
#   sat       average colour saturation, 0 to 1
#   colour    colourfulness (Hasler and Susstrunk 2003), on the 0-255 scale
#   edges     average strength of edges: a standard stand-in for clutter
#   busy      share of the picture that is on an edge
#   flat      share of the picture in its three commonest colours: high means a plain backdrop
#
# Output: data/thumbs/stats.json (by video id) and data/thumbs/local.json (by name).
import io
import json
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "thumbs"
OUT.mkdir(parents=True, exist_ok=True)
STATS = OUT / "stats.json"
LOCAL = OUT / "local.json"
UA = "idea-lab-site/1.0 (public thumbnails only)"


def whites(img):
    """Brightness of the picture's near-white areas (0 to 1): cartoon eye whites and highlights are
    normally pure white, so a figure well under 1 means something see-through sits over the picture."""
    a = np.asarray(img.convert("RGB"), dtype=np.float64)
    luma = 0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]
    neutral = (a.max(axis=2) - a.min(axis=2) < 18) & (luma > 120)
    return round(float(np.percentile(luma[neutral], 95)) / 255.0, 3) if neutral.sum() > 200 else None


def measure(img, undim=1.0):
    im = img.convert("RGB").resize((160, 90), Image.LANCZOS)
    a = np.clip(np.asarray(im, dtype=np.float64) / 255.0 / undim, 0.0, 1.0)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    luma = 0.299 * r + 0.587 * g + 0.114 * b
    mx = a.max(axis=2)
    mn = a.min(axis=2)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-9), 0.0)
    rg = (r - g) * 255.0
    yb = (0.5 * (r + g) - b) * 255.0
    colour = float(np.sqrt(rg.std() ** 2 + yb.std() ** 2) + 0.3 * np.sqrt(rg.mean() ** 2 + yb.mean() ** 2))
    # Sobel edges on brightness
    p = np.pad(luma, 1, mode="edge")
    gx = (p[:-2, 2:] + 2 * p[1:-1, 2:] + p[2:, 2:]) - (p[:-2, :-2] + 2 * p[1:-1, :-2] + p[2:, :-2])
    gy = (p[2:, :-2] + 2 * p[2:, 1:-1] + p[2:, 2:]) - (p[:-2, :-2] + 2 * p[:-2, 1:-1] + p[:-2, 2:])
    mag = np.sqrt(gx * gx + gy * gy) / 4.0
    q = (np.clip(a, 0, 0.999) * 4).astype(np.int64)
    bins = np.bincount((q[..., 0] * 16 + q[..., 1] * 4 + q[..., 2]).ravel(), minlength=64)
    flat = float(np.sort(bins)[-3:].sum() / bins.sum())
    return {
        "luma": round(float(luma.mean()), 4), "dark": round(float((luma < 0.25).mean()), 4),
        "contrast": round(float(luma.std()), 4), "sat": round(float(sat.mean()), 4), "colour": round(colour, 2),
        "edges": round(float(mag.mean()), 4), "busy": round(float((mag > 0.1).mean()), 4), "flat": round(flat, 4),
    }


def load(path, fallback):
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else fallback


def save(path, data):
    path.write_bytes(json.dumps(data, indent=0, sort_keys=True).encode("utf-8"))


args = sys.argv[1:]
if args[:1] == ["--local"]:
    name, file = args[1], args[2]
    # --undim: the picture was captured under a see-through dark layer (a hover overlay). Its whites
    # then read below pure white; every pixel is scaled back up by that much before measuring.
    # "--undim auto" reads the figure off the picture's own whites; a number sets it by hand.
    undim = 1.0
    img = Image.open(file)
    if "--undim" in args:
        given = args[args.index("--undim") + 1]
        undim = (whites(img) or 1.0) if given == "auto" else float(given)
    local = load(LOCAL, {})
    as_measured = measure(img)
    local[name] = {**measure(img, undim), "measured_on": date.today().isoformat()}
    if undim != 1.0:
        local[name]["undim"] = undim
        local[name]["as_measured"] = {k: as_measured[k] for k in ("luma", "colour", "edges")}
    save(LOCAL, local)
    print(f"{name}: {local[name]}")
    sys.exit(0)

pulls = sorted(p for p in (ROOT / "data" / "pulls").iterdir() if p.is_dir())
wanted = []
for folder in reversed(pulls):
    f = folder / "ssundee-catalog.json"
    if f.exists():
        wanted += [v["video_id"] for v in json.loads(f.read_text(encoding="utf-8")).get("videos", [])]
        break
for folder in pulls:
    f = folder / "searches.json"
    if f.exists():
        for s in json.loads(f.read_text(encoding="utf-8")).get("searches", []):
            if "gallery" in s.get("kinds", []):
                wanted += [r["video_id"] for r in s.get("results", [])]
drafts = sorted((ROOT / "sets" / "drafts").glob("????-??-??.json"))
if drafts:
    for section in json.loads(drafts[-1].read_text(encoding="utf-8")).get("sections", []):
        wanted += [p["video"] for p in section.get("picks", [])]

stats = load(STATS, {})
todo = [v for v in dict.fromkeys(wanted) if v not in stats]
print(f"{len(dict.fromkeys(wanted))} thumbnails wanted, {len(todo)} still to read")


def read(video):
    time.sleep(0.25)
    try:
        req = urllib.request.Request(f"https://i.ytimg.com/vi/{video}/mqdefault.jpg", headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=20) as res:
            body = res.read()
        return video, {**measure(Image.open(io.BytesIO(body))), "bytes": len(body)}
    except Exception as e:  # a removed video has no thumbnail: remember that, do not ask again
        code = getattr(e, "code", None)
        return video, ({"missing": True} if code == 404 else None)


done = 0
failed = 0
with ThreadPoolExecutor(max_workers=4) as pool:
    for video, result in pool.map(read, todo):
        if result is None:
            failed += 1
            if failed >= 25 and done < 25:
                print("The thumbnails are not answering: stopping.")
                break
            continue
        stats[video] = result
        done += 1
        if done % 400 == 0:
            save(STATS, stats)
            print(f"  measured {done}...")
save(STATS, stats)
print(f"Measured {done} thumbnails ({failed} could not be read). {len(stats)} saved in data/thumbs/stats.json")
