"""Export independent Ultralytics detections and compare them to the .NET fixture run."""
import argparse
import hashlib
import io
import json
import zipfile
from collections import Counter, defaultdict
from pathlib import Path

SHA256 = "500087cc57688606f85bb43ef0a58c0421d6f5211b4fc0c2007c19a18ae75248"
ORIGINAL_NAMES = (
    "Early Blight", "Healthy", "Late Blight", "Leaf Miner", "Leaf Mold",
    "Mosaic Virus", "Septoria", "Spider Mites", "Yellow Leaf Curl Virus",
)
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
REPORT_12C_SAMPLES = (3835, 3861, 3888, 3915, 3942, 3969, 3996, 4023, 4049, 4076, 4103, 4130, 4157, 4184, 4211, 4238)


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def prepare(dataset, photos, destination):
    from PIL import Image

    destination.mkdir(parents=True, exist_ok=False)
    with zipfile.ZipFile(dataset) as archive:
        images = {Path(name).stem: name for name in archive.namelist()
                  if name.startswith("images/val/") and name.endswith(".jpg")}
        selected = [f"sample_{index:06}" for index in REPORT_12C_SAMPLES]
        by_class = defaultdict(list)
        for key in images:
            labels = archive.read(f"labels/val/{key}.txt").decode().splitlines()
            counts = Counter(int(line.split()[0]) for line in labels if line.strip())
            for class_id, count in counts.items():
                by_class[class_id].append((len(counts), -count, key))
        for kind in range(len(ORIGINAL_NAMES)):
            selected.extend(key for _, _, key in sorted(by_class[kind])[:2] if key not in selected)
        mixed = sorted((item for items in by_class.values() for item in items if item[0] > 1),
                       key=lambda item: (-item[0], item[2]))
        additional = next((key for _, _, key in mixed if key not in selected), None)
        if additional:
            selected.append(additional)
        for key in selected:
            (destination / f"{key}.jpg").write_bytes(archive.read(images[key]))
        for key in selected:
            with Image.open(io.BytesIO(archive.read(images[key]))) as image:
                if image.width != image.height or key == selected[-1]:
                    source = image.convert("RGB")
                    break
        if source.width == source.height:
            with Image.open(io.BytesIO(archive.read(images[selected[0]]))) as image:
                source = image.convert("RGB")
        width, height = source.size
        source.resize((max(width, height), max(1, min(width, height) // 2))).save(
            destination / "fixture-landscape.jpg", quality=95)
        exif = Image.Exif()
        exif[274] = 6
        source.transpose(Image.Transpose.ROTATE_90).save(
            destination / "fixture-exif-orientation-6.jpg", quality=95, exif=exif)
    Image.new("RGB", (257, 521), (225, 220, 210)).save(destination / "fixture-no-leaf.png")
    with Image.open(photos / "late.jpg") as image:
        if image.width >= image.height:
            portrait = Image.new("RGB", (image.width, image.width + 100), (114, 114, 114))
            portrait.paste(image, (0, (portrait.height - image.height) // 2))
        else:
            portrait = image.copy()
        portrait.transpose(Image.Transpose.ROTATE_90).save(
            destination / "fixture-photo-exif-portrait.jpg", quality=95, exif=exif)
    with Image.open(photos / "healthy.jpg") as image:
        image.resize((913, round(image.height * 913 / image.width))).save(
            destination / "fixture-photo-resized-landscape.jpg", quality=93)


def export_reference(model_path, images, destination):
    import ultralytics
    from ultralytics import YOLO

    if digest(model_path) != SHA256 or ultralytics.__version__ != "8.4.202":
        raise ValueError("Use the exact Phase 5 artifact and Ultralytics 8.4.202.")
    model = YOLO(str(model_path), task="detect")
    paths = sorted(path for path in images.iterdir() if path.suffix.lower() in IMAGE_EXTENSIONS)
    if not paths:
        raise ValueError("Validation directory contains no input images.")
    samples = []
    for path in paths:
        result = model.predict(
            source=str(path), device="cpu", imgsz=640, conf=0.50, iou=0.50,
            batch=1, rect=False, agnostic_nms=False, max_det=300, verbose=False,
        )[0]
        if tuple(result.names[index] for index in range(9)) != ORIGINAL_NAMES:
            raise ValueError("Unexpected class order.")
        height, width = result.orig_shape
        detections = [
            {"classId": int(kind), "className": result.names[int(kind)],
             "confidence": float(confidence), "box": [float(value) for value in box]}
            for kind, confidence, box in zip(result.boxes.cls, result.boxes.conf, result.boxes.xyxyn)
        ]
        samples.append({"image": path.name, "sha256": digest(path), "imageWidth": width,
                        "imageHeight": height, "detections": detections})
    write_json(destination, {"artifactSha256": SHA256, "ultralytics": ultralytics.__version__,
                             "config": {"imgsz": 640, "conf": .50, "iou": .50, "rect": False,
                                        "agnostic_nms": False, "max_det": 300, "box": "normalized xyxy"},
                             "samples": samples})


def box_iou(a, b):
    area_a = (a[2] - a[0]) * (a[3] - a[1])
    area_b = (b[2] - b[0]) * (b[3] - b[1])
    intersection = max(0, min(a[2], b[2]) - max(a[0], b[0])) * max(0, min(a[3], b[3]) - max(a[1], b[1]))
    return intersection / (area_a + area_b - intersection)


def match(reference, actual):
    from scipy.optimize import linear_sum_assignment

    remaining_reference = set(range(len(reference)))
    remaining_actual = set(range(len(actual)))
    pairs = []
    if reference and actual:
        # The bonus makes matching cardinality take priority over total IoU.
        weights = [[
            (min(len(reference), len(actual)) + 1 + iou)
            if a["classId"] == b["classId"] and (iou := box_iou(a["box"], b["box"])) >= .90 else 0
            for b in actual] for a in reference]
        rows, cols = linear_sum_assignment(weights, maximize=True)
        for row, col in zip(rows, cols):
            if not weights[row][col]:
                continue
            remaining_reference.remove(row)
            remaining_actual.remove(col)
            pairs.append({"classId": reference[row]["classId"], "referenceIndex": int(row), "dotnetIndex": int(col),
                          "iou": box_iou(reference[row]["box"], actual[col]["box"]),
                          "confidenceAbsoluteDifference": abs(reference[row]["confidence"] - actual[col]["confidence"])})
    return pairs, [reference[i] for i in sorted(remaining_reference)], [actual[i] for i in sorted(remaining_actual)]


def compare(reference, actual, destination):
    ref_file = json.loads(reference.read_text())
    if ref_file["artifactSha256"] != SHA256:
        raise ValueError("Reference artifact hash differs.")
    expected = {item["image"]: item for item in ref_file["samples"]}
    actual_run = json.loads(actual.read_text())
    observed = {item["image"]: item for item in actual_run["samples"]}
    if not expected or expected.keys() != observed.keys():
        raise ValueError(f"Different image sets: only reference {expected.keys() - observed.keys()}; only .NET {observed.keys() - expected.keys()}.")

    by_image, matched = [], []
    for name, ref in expected.items():
        got = observed[name]
        if any(ref[key] != got[key] for key in ("sha256", "imageWidth", "imageHeight")):
            raise ValueError(f"Input bytes or oriented dimensions do not match for {name}.")
        pairs, missing, extra = match(ref["detections"], got["detections"])
        matched.extend(pairs)
        by_image.append({"image": name, "width": ref["imageWidth"], "height": ref["imageHeight"], "sha256": ref["sha256"],
                         "referenceBoxes": len(ref["detections"]), "dotnetBoxes": len(got["detections"]), "matched": pairs,
                         "unmatchedReference": missing, "unmatchedDotnet": extra})
    totals = {"images": len(by_image), "matchedBoxes": len(matched),
              "referenceBoxes": sum(row["referenceBoxes"] for row in by_image),
              "dotnetBoxes": sum(row["dotnetBoxes"] for row in by_image),
              "unmatchedReference": sum(len(row["unmatchedReference"]) for row in by_image),
              "unmatchedDotnet": sum(len(row["unmatchedDotnet"]) for row in by_image),
              "classesMatched": sorted({pair["classId"] for pair in matched}),
              "meanIou": sum(pair["iou"] for pair in matched) / len(matched) if matched else None,
              "minIou": min((pair["iou"] for pair in matched), default=None),
              "maxConfidenceDelta": max((pair["confidenceAbsoluteDifference"] for pair in matched), default=None)}
    write_json(destination, {"totals": totals, "images": by_image})
    print(json.dumps(totals))
    return (totals["unmatchedReference"] == totals["unmatchedDotnet"] == 0
            and len(totals["classesMatched"]) == 9 and (totals["meanIou"] or 0) >= .99
            and totals["maxConfidenceDelta"] is not None and totals["maxConfidenceDelta"] <= .01)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    actions = parser.add_subparsers(dest="command", required=True)
    fixtures = actions.add_parser("prepare")
    fixtures.add_argument("dataset", type=Path)
    fixtures.add_argument("photos", type=Path)
    fixtures.add_argument("destination", type=Path)
    export = actions.add_parser("reference")
    export.add_argument("model", type=Path)
    export.add_argument("images", type=Path)
    export.add_argument("destination", type=Path)
    check = actions.add_parser("compare")
    check.add_argument("reference", type=Path)
    check.add_argument("dotnet", type=Path)
    check.add_argument("destination", type=Path)
    args = parser.parse_args()
    if args.command == "prepare":
        prepare(args.dataset, args.photos, args.destination)
        return 0
    if args.command == "reference":
        export_reference(args.model, args.images, args.destination)
        return 0
    return 0 if compare(args.reference, args.dotnet, args.destination) else 1


if __name__ == "__main__":
    raise SystemExit(main())
