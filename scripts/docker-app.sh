#!/bin/sh
set -eu
cd "$(dirname "$0")/.."

env_file=${TOMATOCARE_DOCKER_ENV_FILE:-.env.docker.local}
project=${TOMATOCARE_DOCKER_PROJECT:-tomatocare}
compose() { docker compose --env-file "$env_file" -p "$project" "$@"; }
need() { command -v "$1" >/dev/null || { echo "Thiếu lệnh $1." >&2; exit 1; }; }

need docker
docker info >/dev/null
docker compose version >/dev/null
test -r "$env_file" || { echo "Cần file cấu hình Docker. Xem .env.docker.example." >&2; exit 1; }

case "${1:-start}" in
    build)
        compose build
        ;;
    start|deploy)
        need node
        running=$(compose ps -q --status running frontend)
        compose config --format json | CHECK_PORT="$([ -z "$running" ] && echo yes || echo no)" node -e '
const fs = require("node:fs");
const crypto = require("node:crypto");
const net = require("node:net");
const c = JSON.parse(fs.readFileSync(0, "utf8"));
const file = c.services.backend.volumes.find((v) => v.target === "/models/YOLO26-M_FP32.onnx").source;
const port = Number(c.services.frontend.ports[0].published);
(async () => {
  if (fs.statSync(file).size !== 81680450) throw new Error("Dung lượng ONNX không khớp");
  const hash = crypto.createHash("sha256");
  for await (const bytes of fs.createReadStream(file)) hash.update(bytes);
  if (hash.digest("hex") !== "500087cc57688606f85bb43ef0a58c0421d6f5211b4fc0c2007c19a18ae75248")
    throw new Error("SHA-256 của ONNX không khớp");
  if (process.env.CHECK_PORT === "yes") {
    await new Promise((resolve, reject) => {
      const server = net.createServer();
      server.once("error", () => reject(new Error(`Cổng ${port} đang bận hoặc không hợp lệ`)));
      server.listen(port, "127.0.0.1", () => server.close(resolve));
    });
  }
})().catch((error) => { console.error(error.message); process.exitCode = 1; });
'
        compose up -d --build --wait --wait-timeout 120
        origin=$(compose port frontend 8080)
        printf '%s\n' "Frontend: http://$origin/" "Admin: http://$origin/admin" "ONNX readiness: http://$origin/api/health/ready"
        ;;
    stop)
        compose down
        ;;
    status)
        compose ps
        ;;
    *)
        echo 'Cách dùng: sh scripts/docker-app.sh [build|start|status|stop]' >&2
        exit 2
        ;;
esac
