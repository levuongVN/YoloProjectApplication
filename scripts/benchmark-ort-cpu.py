"""Run sequential ORT resource comparisons on isolated Linux API containers."""
import argparse
import collections
import concurrent.futures
import json
import re
import runpy
import statistics
import subprocess
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path

from model_parity import SHA256, digest, write_json

support = runpy.run_path(str(Path(__file__).with_name("benchmark-linux.py")))
docker, metrics, request, state = (support[key] for key in ("docker", "metrics", "request", "state"))
IMAGE_SHA = support["IMAGE_SHA256"]
CASES = {
    "1c1g-default": (1, "1g", 0), "1c1g-i1": (1, "1g", 1),
    "2c1g-default": (2, "1g", 0), "2c1g-i1": (2, "1g", 1), "2c1g-i2": (2, "1g", 2),
    "2c2g-default": (2, "2g", 0), "2c2g-i2": (2, "2g", 2),
    "4c2g-default": (4, "2g", 0), "4c2g-i2": (4, "2g", 2), "4c2g-i4": (4, "2g", 4),
}
TIMINGS = re.compile(r"preprocess=([\d.]+)ms inference=([\d.]+)ms postprocess=([\d.]+)ms total=([\d.]+)ms")


def proc(name):
    return {
        "cgroup": metrics(name),
        "process": docker("exec", name, "sh", "-c",
            "awk '/^(VmRSS|VmHWM|Threads|Cpus_allowed_list):/' /proc/1/status; "
            "printf 'affinityCount: '; nproc; printf 'onlineCount: '; getconf _NPROCESSORS_ONLN"),
    }


def log_lines(name):
    return subprocess.check_output(["docker", "logs", name], stderr=subprocess.STDOUT, text=True).splitlines()


def summary(values):
    if not values:
        return None
    return dict(zip(("median", "p95"), map(lambda value: round(value, 2),
        (statistics.median(values), statistics.quantiles(values, n=100, method="inclusive")[94]
         if len(values) > 1 else values[0]))))


def prediction(origin, sample, timeout=23):
    reply = request(origin + "/api/predictions", sample, timeout)
    body = reply["body"]
    return {"status": reply["status"], "httpMs": reply["elapsedMs"], "code": body.get("code"),
            "mode": body.get("mode"), "boxes": len(body.get("detections", [])),
            "nativeMs": body.get("inferenceTimeMs")}


def testrun(args, name, origin, result):
    result["afterReadiness"] = proc(name)
    result["warmups"] = [prediction(origin, args.sample) for _ in range(3)]
    result["afterWarmup"] = proc(name)
    records, snapshots = [], []
    result.update(samples=records, memoryTimeline=snapshots)
    started, next_snapshot = time.monotonic(), 0
    while (time.monotonic() - started < args.seconds if args.seconds else len(records) < args.samples):
        records.append(prediction(origin, args.sample))
        elapsed = time.monotonic() - started
        if args.seconds and elapsed >= next_snapshot:
            snapshots.append({"elapsedSeconds": round(elapsed, 2), **proc(name)})
            next_snapshot = elapsed + 30
    wall_time = time.monotonic() - started
    result["afterSamples"] = proc(name)
    logs = log_lines(name)
    rows = [TIMINGS.search(line).groups() for line in logs if TIMINGS.search(line)]
    result["ortDiagnostics"] = [line.strip() for line in logs if "ORT bench sees" in line or "with ONNX Runtime" in line]
    successes = [record for record in records if record["status"] == 200]
    warmup_successes = sum(record["status"] == 200 for record in result["warmups"])
    # This container receives requests from this runner only. Failed calls emit no stage timing.
    assert len(rows) == warmup_successes + len(successes), (len(rows), warmup_successes, len(successes))
    for record, row in zip(successes, rows[warmup_successes:]):
        (record["preprocessMs"], observed, record["postprocessMs"], record["pipelineMs"]) = map(float, row)
        # The F2 log text and the rounded API number can differ by 0.01 ms.
        assert abs(record["nativeMs"] - observed) <= .011, (record["nativeMs"], observed)
        assert record["mode"] == "model" and record["boxes"] == 5
    result["statusCounts"] = dict(collections.Counter(str(record["status"]) for record in records))
    result["wallSeconds"] = round(wall_time, 2)
    result["successPerSecond"] = round(len(successes) / wall_time, 4)
    result["latencyMs"] = {field: summary([r[field] for r in successes])
                           for field in ("nativeMs", "pipelineMs", "httpMs")}
    if args.seconds:
        # Use controlled overlap after sustained traffic, separate from throughput.
        with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
            pending = pool.submit(prediction, origin, args.sample, .17)
            time.sleep(.09)
            competitors = [pool.submit(prediction, origin, args.sample) for _ in range(2)]
            result["clientCancellation"] = pending.result()
            result["whileClientCancels"] = [job.result() for job in competitors]
        result["afterCancellation"] = []
        for _ in range(5):
            recovery = prediction(origin, args.sample)
            result["afterCancellation"].append(recovery)
            if recovery["status"] == 200:
                break
            time.sleep(.2)
    readiness = request(origin + "/api/health/ready", timeout=2)
    result["readinessAfterRun"] = {"status": readiness["status"], "modelReady": readiness["body"].get("modelReady")}


def run(args, case):
    cpus, memory, threads = CASES[case]
    name = "tomatocare-resource-" + uuid.uuid4().hex[:10]
    started = time.monotonic()
    docker("run", "-d", "--name", name, "--platform", "linux/arm64", "--cpus", str(cpus),
           "--memory", memory, "--memory-swap", memory, "--cap-drop", "ALL",
           "--security-opt", "no-new-privileges", "--read-only", "--tmpfs", "/tmp:rw,nosuid,nodev,size=64m",
           "--mount", f"type=bind,source={args.model},target=/models/YOLO26-M_FP32.onnx,readonly",
           "-p", "127.0.0.1::8080", "-e", "ASPNETCORE_ENVIRONMENT=Testing", "-e", "Database__Mode=demo",
           "-e", "Prediction__Mode=onnx", "-e", "Prediction__ModelPath=/models/YOLO26-M_FP32.onnx",
           "-e", f"Prediction__TimeoutSeconds={args.timeout}",
           "-e", f"TOMATOCARE_BENCH_INTRA_OP={threads}", "-e", "Benchmark__RaisedLimit=true", args.image)
    result = {"case": case, "cpus": cpus, "memory": memory, "intraOp": threads,
              "image": args.image, "modelTimeoutSeconds": args.timeout,
              "artifactSha256": SHA256, "sampleSha256": IMAGE_SHA,
              "startedAt": datetime.now(timezone.utc).isoformat()}
    try:
        origin = "http://" + docker("port", name, "8080/tcp")
        for _ in range(150):
            if state(name)["Status"] != "running":
                break
            ready = request(origin + "/api/health/ready", timeout=2)
            if ready["status"] == 200 and ready["body"].get("modelReady"):
                result["readinessMs"] = round((time.monotonic() - started) * 1000, 2)
                break
            time.sleep(.35)
        if "readinessMs" in result:
            testrun(args, name, origin, result)
    finally:
        result["state"] = state(name)
        result["finishedAt"] = datetime.now(timezone.utc).isoformat()
        write_json(args.output / f"{case}.json", result)
        docker("rm", "-f", name)
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("image")
    parser.add_argument("model", type=Path)
    parser.add_argument("sample", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--cases", choices=CASES, nargs="+", default=list(CASES))
    parser.add_argument("--samples", type=int, default=30)
    parser.add_argument("--seconds", type=int, default=0)
    parser.add_argument("--timeout", type=int, default=15)
    args = parser.parse_args()
    args.model, args.sample = args.model.resolve(), args.sample.resolve()
    if digest(args.model) != SHA256 or digest(args.sample) != IMAGE_SHA:
        parser.error("Use the official model and the locked Validation sample.")
    if args.samples < 1 or args.seconds < 0 or not 1 <= args.timeout <= 120:
        parser.error("Use a positive sample count, a nonnegative duration and a model timeout from 1 to 120 seconds.")
    args.output.mkdir(parents=True, exist_ok=True)
    for case in args.cases:
        result = run(args, case)
        print(case, result.get("statusCounts"), result.get("latencyMs"), flush=True)
        time.sleep(4)
