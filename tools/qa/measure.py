"""Measures a picture the way the cutaway skill asks: bounding box of the object, dark-pixel share (luma under 80)
inside that box, plus a few mass centroids so two pictures of the same object can be compared as numbers.

usage: python3 measure.py <image> [--bg r,g,b] [--thr 34] [--json out.json]
"""
import json
import sys

import cv2
import numpy as np
from PIL import Image


def load(path):
    im = Image.open(path)
    if im.mode == "RGBA":
        bg = Image.new("RGB", im.size, (255, 255, 255))
        bg.paste(im, mask=im.split()[3])
        im = bg
    return np.asarray(im.convert("RGB")).astype(np.float32)


def segment(img, bg=None, thr=34):
    h, w, _ = img.shape
    if bg is None:
        border = np.concatenate([img[:8].reshape(-1, 3), img[-8:].reshape(-1, 3), img[:, :8].reshape(-1, 3), img[:, -8:].reshape(-1, 3)])
        bg = np.median(border, axis=0)
    d = np.sqrt(((img - np.array(bg)) ** 2).sum(-1))
    m = (d > thr).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    n, lab, stats, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    keep = np.zeros_like(m)
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] > 0.004 * h * w:
            keep[lab == i] = 1
    return keep.astype(bool), bg


def measure(path, bg=None, thr=34):
    img = load(path)
    mask, bgc = segment(img, bg, thr)
    ys, xs = np.where(mask)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    bw, bh = int(x1 - x0 + 1), int(y1 - y0 + 1)
    box = img[y0:y1 + 1, x0:x1 + 1]
    bm = mask[y0:y1 + 1, x0:x1 + 1]
    luma = 0.299 * box[..., 0] + 0.587 * box[..., 1] + 0.114 * box[..., 2]
    mx, mn = box.max(-1), box.min(-1)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0)
    dark = luma < 80
    light = (luma > 150) & bm
    vivid = (sat > 0.55) & (mx > 110) & bm

    def centroid(m):
        if m.sum() == 0:
            return [None, None]
        yy, xx = np.where(m)
        return [round(float(xx.mean() / bw), 3), round(float(yy.mean() / bh), 3)]

    return {
        "path": path,
        "image": [img.shape[1], img.shape[0]],
        "bg_rgb": [round(float(v)) for v in bgc],
        "bbox": [int(x0), int(y0), bw, bh],
        "bbox_aspect_w_over_h": round(bw / bh, 3),
        "bbox_share_of_frame": round(bw * bh / (img.shape[0] * img.shape[1]), 3),
        "fill_ratio": round(float(bm.sum() / (bw * bh)), 3),
        "dark_share_in_bbox": round(float(dark.sum() / (bw * bh)), 3),
        "dark_share_in_object": round(float((dark & bm).sum() / max(bm.sum(), 1)), 3),
        "light_share_in_object": round(float(light.sum() / max(bm.sum(), 1)), 3),
        "vivid_share_in_object": round(float(vivid.sum() / max(bm.sum(), 1)), 4),
        "dark_centroid_xy": centroid(dark & bm),
        "light_centroid_xy": centroid(light),
        "vivid_centroid_xy": centroid(vivid),
    }


if __name__ == "__main__":
    args = sys.argv[1:]
    path = args[0]
    bg = None
    thr = 34
    out = None
    if "--bg" in args:
        bg = [float(v) for v in args[args.index("--bg") + 1].split(",")]
    if "--thr" in args:
        thr = float(args[args.index("--thr") + 1])
    if "--json" in args:
        out = args[args.index("--json") + 1]
    res = measure(path, bg, thr)
    print(json.dumps(res, indent=1))
    if out:
        json.dump(res, open(out, "w"), indent=1)
