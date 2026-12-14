"""Measure the Docker Release API in disposable, resource-limited ONNX containers."""
import argparse
import concurrent.futures
import json
import math
import statistics
import subprocess
import time
import uuid
from pathlib import Path

from model_parity import SHA256, digest, write_json

IMAGE_SHA256 = "90f7e7eb5438ab7cb16d68c19a3d83a5eeb7d762bffbf32f3ca30db73a30030e"
CONFIGURATIONS = (("D", 2, "2g"), ("C", 2, "1g"), ("E", 4, "2g"), ("B", 1, "1g"), ("A", 1, "512m"), ("F", 1, "256m"))


def docker(*command):
    return subprocess.check_output(["docker", *command], stderr=subprocess.DEVNULL, text=True).strip()


def metrics(name):
    result = {}
    for file in ("cpu.max", "cpu.stat", "memory.current", "memory.max", "memory.peak", "memory.events", "memory.swap.max"):
        try:
            result[file] = docker("exec", name, "cat", "/sys/fs/cgroup/" + file)
        except subprocess.CalledProcessError:
            continue
    return result


def state(name):
    result = json.loads(docker("inspect", "--format", "{{json .State}}", name))
    return {key: result[key] for key in ("Status", "OOMKilled", "ExitCode")}


def request(url, image=None, timeout=25):
    form = [] if image is None else ["-F", f"image=@{image};type=image/jpeg"]
    start = time.monotonic()
    curl = subprocess.run(["curl", "-sS", "--max-time", str(timeout), "-w", "\n%{http_code}", *form, url],
                          capture_output=True, text=True, check=False)
    body, _, status = curl.stdout.rpartition("\n")
    return {"status": int(status or 0), "elapsedMs": round((time.monotonic() - start) * 1000, 2),
            "body": json.loads(body) if body else {}}


def summarize(response):
    data = response["body"]
    return {"status": response["status"], "httpMs": response["elapsedMs"],
            "nativeMs": data.get("inferenceTimeMs"), "failureCode": data.get("code"),
            "boxes": len(data.get("detections", [])), "mode": data.get("mode")}


def measure_burst(origin, sample):
    results = []
    def scenario(name, count, concurrency, timeout=25):
        with concurrent.futures.ThreadPoolExecutor(max_workers=concurrency) as pool:
            start = time.monotonic()
            jobs = [pool.submit(request, origin + "/api/predictions", sample, timeout) for _ in range(count)]
            records = [summarize(job.result()) for job in jobs]
            elapsed = time.monotonic() - start
        results.append({"scenario": name, "concurrency": concurrency, "durationSeconds": round(elapsed, 3),
                        "requests": records})

    scenario("sequential", 2, 1)
    scenario("parallel-2", 2, 2)
    scenario("parallel-4", 4, 4)
    scenario("client-cancellation", 1, 1, .1)
    scenario("after-cancellation", 1, 1)
    time.sleep(62)
    scenario("parallel-8", 8, 8)
    scenario("rate-limit", 3, 1)
    time.sleep(62)
    scenario("after-burst", 2, 1)
    return results


def run_case(args, label, cpus, memory, model):
    name = "tomatocare-phase72-bench-" + uuid.uuid4().hex[:10]
    start = time.monotonic()
    docker("run", "-d", "--name", name, "--platform", args.platform, "--cpus", str(cpus),
           "--memory", memory, "--memory-swap", memory,
           "--security-opt", "no-new-privileges", "--cap-drop", "ALL",
           "--read-only", "--tmpfs", "/tmp:rw,nosuid,nodev,size=64m",
           "--mount", f"type=bind,source={model},target=/models/YOLO26-M_FP32.onnx,readonly",
           "-p", "127.0.0.1::8080", "-e", "ASPNETCORE_ENVIRONMENT=Testing",
           "-e", "Database__Mode=demo", "-e", "Prediction__Mode=onnx",
           "-e", f"Prediction__IntraOpNumThreads={args.intra_op}",
           "-e", "Prediction__ModelPath=/models/YOLO26-M_FP32.onnx", args.image)
    result = {"configuration": label, "requestedCpus": cpus, "requestedRam": memory, "platform": args.platform}
    try:
        result["limits"] = json.loads(docker("inspect", "--format", """{"nanoCpus":{{.HostConfig.NanoCpus}},"memory":{{.HostConfig.Memory}},"memorySwap":{{.HostConfig.MemorySwap}}}""", name))
        result["starting"] = metrics(name)
        origin = "http://" + docker("port", name, "8080/tcp")
        for _ in range(90):
            if state(name)["Status"] != "running":
                break
            live = request(origin + "/api/health/live")
            if live["status"] == 200:
                result["livenessMs"] = round((time.monotonic() - start) * 1000, 2)
                health = request(origin + "/api/health/ready")
                result["readinessStatus"] = health["status"]
                result["health"] = health["body"]
                if health["status"] == 200 and health["body"].get("modelReady"):
                    result["readinessMs"] = round((time.monotonic() - start) * 1000, 2)
                break
            time.sleep(.35)
        if "readinessMs" in result:
            result["afterStartup"] = metrics(name)
        if "readinessMs" in result and args.burst:
            result["scenarios"] = measure_burst(origin, args.sample.resolve())
            result["afterSamples"] = metrics(name)
            scenarios = result["scenarios"]
            result["passes"] = (
                all(sample["status"] == 200 for sample in scenarios[-1]["requests"]) and
                not any(sample["status"] >= 500 for scenario in scenarios for sample in scenario["requests"])
            )
        if "readinessMs" in result and not args.burst:
            samples = []
            for index in range(8):
                response = request(origin + "/api/predictions", args.sample.resolve())
                samples.append(summarize(response))
                if index == 2:
                    result["afterExplicitWarmup"] = metrics(name)
            result["explicitWarmups"] = 3
            result["samples"] = samples
            successful = sorted(sample["httpMs"] for sample in samples[3:] if sample["status"] == 200)
            if successful:
                result["httpMedianMs"] = statistics.median(successful)
                result["httpP95Ms"] = successful[math.ceil(.95 * len(successful)) - 1]
            result["afterSamples"] = metrics(name)
            time.sleep(3)
            result["afterIdle3s"] = metrics(name)
            result["passes"] = all(sample["status"] == 200 and sample["mode"] == "model" and
                                   sample["boxes"] == 5 for sample in samples)
        result["finalState"] = state(name)
        if "passes" not in result:
            result["passes"] = False
        return result
    finally:
        docker("rm", "-f", name)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("image")
    parser.add_argument("model", type=Path)
    parser.add_argument("sample", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--platform", choices=["linux/arm64", "linux/amd64"], default="linux/arm64")
    parser.add_argument("--cases", default="DCBAE", help="Select resource configurations by letter")
    parser.add_argument("--burst", action="store_true", help="Run the HTTP concurrency and recovery scenarios instead")
    parser.add_argument("--intra-op", type=int, default=0, help="ONNX intra-op threads (0 uses runtime defaults)")
    args = parser.parse_args()
    assert digest(args.model) == SHA256 and digest(args.sample) == IMAGE_SHA256
    if not args.cases or not set(args.cases) <= set("ABCDEF"):
        parser.error("Select one or more of A, B, C, D, E, F.")
    if not 0 <= args.intra_op <= min(cpus for label, cpus, _ in CONFIGURATIONS if label in args.cases):
        parser.error("Intra-op thread count must fit the selected CPU quotas.")
    context = {"image": args.image, "platform": args.platform, "artifactSha256": SHA256,
               "sampleSha256": IMAGE_SHA256, "concurrency": 1, "intraOp": args.intra_op, "runs": []}
    for label, cpus, memory in CONFIGURATIONS:
        if label in args.cases:
            context["runs"].append(run_case(args, label, cpus, memory, args.model.resolve()))
            write_json(args.output, context)
