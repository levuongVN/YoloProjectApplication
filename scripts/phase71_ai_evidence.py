"""Record local HTTP inference evidence for byte-verified samples from the locked split."""
import argparse
import hashlib
import json
import subprocess
import tempfile
import time
import zipfile
from pathlib import Path
from urllib.parse import urlsplit

from model_parity import SHA256, write_json

CLASSES = (
    "early_blight", "healthy", "late_blight", "leaf_miner", "leaf_mold",
    "mosaic_virus", "septoria_leaf_spot", "spider_mites", "tomato_yellow_leaf_curl_virus",
)


def iou(first, second):
    x1, y1 = max(first[0], second[0]), max(first[1], second[1])
    x2, y2 = min(first[2], second[2]), min(first[3], second[3])
    intersection = max(0, x2 - x1) * max(0, y2 - y1)
    return intersection / ((first[2] - first[0]) * (first[3] - first[1])
                           + (second[2] - second[0]) * (second[3] - second[1]) - intersection)


def labels(archive, name, split="val"):
    rows = []
    for line in archive.read(f"labels/{split}/{Path(name).stem}.txt").decode().splitlines():
        kind, x, y, width, height = line.split()
        x, y, width, height = map(float, (x, y, width, height))
        rows.append({"classId": int(kind), "xyxy": [round(value, 9) for value in
                    (x - width / 2, y - height / 2, x + width / 2, y + height / 2)]})
    return rows


def choose(samples):
    remaining = set(range(len(CLASSES)))
    selected = []
    while remaining:
        candidate = max(samples, key=lambda item: len(item["coverage"] & remaining))
        covered = candidate["coverage"] & remaining
        if not covered:
            raise ValueError(f"Insufficient annotated references, missing classes: {remaining}")
        selected.append(candidate)
        remaining -= covered
    return selected


def predict(origin, path):
    started = time.monotonic()
    output = subprocess.check_output([
        "curl", "--fail", "--silent", "--show-error", "--max-time", "25",
        "-F", f"image=@{path};type=image/jpeg", origin.rstrip("/") + "/api/predictions"])
    body = json.loads(output)
    assert body["mode"] == "model" and body["model"]["version"] == f"fp32-{SHA256[:12]}"
    assert body["model"]["taskType"] == "detection" and body["inferenceTimeMs"] > 0
    return body, round((time.monotonic() - started) * 1000, 2)


def detections(body):
    for box in body["detections"]:
        x1, y1, x2, y2 = box["box"]
        assert 0 <= x1 < x2 <= 1 and 0 <= y1 < y2 <= 1
        yield {"classId": CLASSES.index(box["className"]), "confidence": box["confidence"], "xyxy": box["box"]}


def verify_test_sample(args, archive, destination, split_counts):
    # Pick the first Test image by filename before sending it to the fixed model.
    member = min(name for name in archive.namelist() if name.startswith("images/test/") and name.endswith(".jpg"))
    path = Path(destination, Path(member).name)
    contents = archive.read(member)
    path.write_bytes(contents)
    body, elapsed = predict(args.origin, path)
    result = list(detections(body))
    write_json(args.output, {"artifactSha256": SHA256, "splitCounts": split_counts, "samples": [{
        "image": path.name, "split": "test", "sha256": hashlib.sha256(contents).hexdigest(),
        "width": body["imageWidth"], "height": body["imageHeight"],
        "groundTruth": labels(archive, path.name, "test"), "detections": result, "httpStatus": 200,
        "detectionCount": len(result), "inferenceMs": body["inferenceTimeMs"], "httpMs": elapsed,
        "status": "PASS", "scope": "HTTP contract and box validation; archive bytes have no separate manifest checksum"
    }]})



def run(args):
    origin = urlsplit(args.origin)
    if origin.scheme != "http" or origin.hostname not in {"localhost", "127.0.0.1", "::1"}:
        raise ValueError("Use a local TomatoCare API.")
    reference = json.loads(args.reference.read_text())
    assert reference["artifactSha256"] == SHA256
    with zipfile.ZipFile(args.dataset) as archive, tempfile.TemporaryDirectory() as temp:
        split_counts = {split: sum(name.startswith(f"images/{split}/") for name in archive.namelist())
                        for split in ("train", "val", "test")}
        assert list(split_counts.values()) == [3431, 404, 404]
        if args.test_one:
            verify_test_sample(args, archive, temp, split_counts)
            return
        samples = []
        for sample in reference["samples"]:
            name = sample["image"]
            if not name.startswith("sample_"):
                continue
            contents = archive.read(f"images/val/{name}")
            assert hashlib.sha256(contents).hexdigest() == sample["sha256"], name
            ground_truth = labels(archive, name)
            coverage = {label["classId"] for label in ground_truth if any(
                box["classId"] == label["classId"] and iou(box["box"], label["xyxy"]) >= .5
                for box in sample["detections"])}
            samples.append({"sample": sample, "contents": contents, "truth": ground_truth, "coverage": coverage})

        selected = choose(samples)
        for item in samples:
            kinds = {label["classId"] for label in item["truth"]}
            if kinds == {1} and item["coverage"] == {1} and item not in selected:
                selected.append(item)
                break
        results = []
        for item in selected:
            sample = item["sample"]
            path = Path(temp, sample["image"])
            path.write_bytes(item["contents"])
            body, elapsed = predict(args.origin, path)
            assert (body["imageWidth"], body["imageHeight"]) == (sample["imageWidth"], sample["imageHeight"])
            unmatched = list(sample["detections"])
            predicted = []
            for box in detections(body):
                choices = [item for item in unmatched if item["classId"] == box["classId"]]
                matched = max(choices, key=lambda item: iou(item["box"], box["xyxy"]))
                overlap = iou(matched["box"], box["xyxy"])
                delta = abs(matched["confidence"] - box["confidence"])
                assert overlap >= .9 and delta <= .01
                unmatched.remove(matched)
                predicted.append({**box, "iouVsReference": round(overlap, 7), "deltaConfidence": round(delta, 7)})
            assert not unmatched and body["inferenceTimeMs"] > 0
            results.append({
                "image": path.name, "split": "val", "sha256": sample["sha256"],
                "width": sample["imageWidth"], "height": sample["imageHeight"],
                "groundTruth": item["truth"], "detections": predicted, "httpStatus": 200,
                "detectionCount": len(predicted), "inferenceMs": body["inferenceTimeMs"],
                "httpMs": round(elapsed, 2), "status": "PASS",
            })
        write_json(args.output, {"artifactSha256": SHA256, "splitCounts": split_counts, "samples": results})


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dataset", type=Path)
    parser.add_argument("reference", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--origin", default="http://localhost:5080")
    parser.add_argument("--test-one", action="store_true")
    run(parser.parse_args())
