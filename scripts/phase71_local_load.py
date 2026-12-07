"""Measure a bounded number of requests against a local TomatoCare ONNX process."""
import argparse
import concurrent.futures
import json
import math
import statistics
import subprocess
import time
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit

from model_parity import write_json


def resources(pid):
    cpu, rss = subprocess.check_output(["ps", "-p", str(pid), "-o", "%cpu=,rss="], text=True).split()
    return {"cpuPercent": float(cpu), "rssMiB": round(int(rss) / 1024, 2)}


def post(origin, image, timeout=25):
    start = time.monotonic()
    command = ["curl", "--silent", "--max-time", str(timeout), "-w", "\n%{http_code}",
               "-F", f"image=@{image};type=image/jpeg", origin + "/api/predictions"]
    response = subprocess.run(command, capture_output=True, text=True, check=False)
    elapsed = round((time.monotonic() - start) * 1000, 2)
    raw, _, status = response.stdout.rpartition("\n")
    body = json.loads(raw) if raw else {}
    if status == "200" and body.get("mode") != "model":
        raise ValueError("Expected ONNX inference.")
    return {"status": int(status or 0), "httpMs": elapsed, "nativeInferenceMs": body.get("inferenceTimeMs"),
            "errorCode": body.get("code"), "clientTimedOut": response.returncode == 28}


def measure(origin, image, pid, label, count, concurrency, timeout=25):
    start = time.monotonic()
    with concurrent.futures.ThreadPoolExecutor(max_workers=concurrency) as pool:
        futures = [pool.submit(post, origin, image, timeout) for _ in range(count)]
        samples = []
        while not all(future.done() for future in futures):
            samples.append(resources(pid))
            time.sleep(.2)
        results = [future.result() for future in futures]
    duration = time.monotonic() - start
    latencies = sorted(row["httpMs"] for row in results if row["status"] == 200)
    return {"scenario": label, "concurrency": concurrency, "statusCounts": dict(Counter(row["status"] for row in results)),
            "httpSuccessMedianMs": round(statistics.median(latencies), 2) if latencies else None,
            "httpSuccessP95Ms": latencies[math.ceil(.95 * len(latencies)) - 1] if latencies else None,
            "successPerSecond": round(len(latencies) / duration, 2),
            "peakRssMiBObserved": max((row["rssMiB"] for row in samples), default=None),
            "peakCpuPercentObserved": max((row["cpuPercent"] for row in samples), default=None),
            "requests": results}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("origin")
    parser.add_argument("image", type=Path)
    parser.add_argument("pid", type=int)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    address = urlsplit(args.origin)
    if address.scheme != "http" or address.hostname not in {"127.0.0.1", "::1", "localhost"}:
        raise ValueError("Only local, pre-authorized services are supported.")
    origin = args.origin.rstrip("/")
    health = json.loads(subprocess.check_output(["curl", "--silent", "--fail", origin + "/api/health"]))
    if not health["modelReady"]:
        raise ValueError("Expected a warm ONNX service.")
    baseline = resources(args.pid)
    scenarios = [measure(origin, args.image, args.pid, label, count, concurrency, timeout)
                 for label, count, concurrency, timeout in (
                     ("sequential", 2, 1, 25), ("parallel-2", 2, 2, 25), ("parallel-4", 4, 4, 25),
                     ("client-cancellation", 1, 1, .1), ("after-cancellation", 1, 1, 25))]
    time.sleep(62)
    scenarios.append(measure(origin, args.image, args.pid, "burst-8-plus-1", 9, 8))
    scenarios.append(measure(origin, args.image, args.pid, "rate-limit", 2, 1))
    time.sleep(62)
    scenarios.append(measure(origin, args.image, args.pid, "after-burst", 2, 1))
    write_json(args.output, {"endpoint": "/api/predictions", "baselineAfterWarmup": baseline,
                             "after": resources(args.pid), "scenarios": scenarios})
