"""Evaluate the checked-in Phase 7.2.1 fixtures against an isolated loopback ONNX API."""
import argparse
import hashlib
import json
import subprocess
import time
from pathlib import Path
from urllib.parse import urlsplit

from model_parity import SHA256, write_json

BASE = Path("docs/test-evidence/phase-7.2.1")
PHOTOS = Path("frontend/src/assets/photos")
MODEL = "fp32-" + SHA256[:12]


def call(url, *args):
    output = subprocess.check_output(["curl", "-sS", "--max-time", "45", "-w", "\n%{http_code}", *args, url])
    body, _, status = output.rpartition(b"\n")
    return int(status), json.loads(body)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("origin", help="HTTP origin for a disposable local ONNX API")
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    origin = args.origin.rstrip("/")
    url = urlsplit(origin)
    if url.scheme != "http" or url.hostname != "127.0.0.1" or not url.port or url.path or url.query or url.fragment or url.username:
        parser.error("Use a loopback origin, for example http://127.0.0.1:5089.")
    status, ready = call(origin + "/api/health/ready")
    assert status == 200 and ready["modelReady"] and ready["predictionMode"] == "onnx"
    assert ready["model"]["version"] == MODEL

    spec = json.loads((BASE / "fixture-manifest.json").read_text())
    samples = []
    for index, fixture in enumerate(spec, start=1):
        path = Path(fixture["path"])
        assert path.parent in (BASE / "fixtures", PHOTOS)
        sha = hashlib.sha256(path.read_bytes()).hexdigest()
        assert sha == fixture["sha256"]
        media = "image/png" if path.suffix == ".png" else "image/jpeg"
        status, data = call(origin + "/api/predictions", "-F", f"image=@{path};type={media}")
        assert status == 200 and data["mode"] == "model" and data["model"]["version"] == MODEL, (path, status)
        boxes = data["detections"]
        assert all(0 <= item["box"][0] < item["box"][2] <= 1 and 0 <= item["box"][1] < item["box"][3] <= 1 for item in boxes)
        samples.append({
            **fixture, "httpStatus": status, "size": [data["imageWidth"], data["imageHeight"]],
            "nativeInferenceMs": data["inferenceTimeMs"], "detections": boxes,
            "falsePositiveOnOutsideScopeImage": fixture["outOfDomain"] and bool(boxes),
        })
        print(path.name, len(boxes), flush=True)
        # Keep the normal per-IP rate limit. Reserve capacity for auxiliary integration probes.
        if index % 8 == 0 and index < len(spec):
            time.sleep(61)
    write_json(args.output, {
        "model": ready["model"], "modelArtifactSha256": SHA256, "samples": samples,
        "total": len(samples), "noDetection": sum(not row["detections"] for row in samples),
        "outOfDomain": sum(row["outOfDomain"] for row in samples),
        "outsideScopeImagesWithDetection": sum(row["falsePositiveOnOutsideScopeImage"] for row in samples),
    })


if __name__ == "__main__":
    main()
