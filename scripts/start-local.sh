#!/usr/bin/env sh
set -eu

cd "$(dirname "$0")/.."
root=$PWD

fail() { printf '%s\n' "$*" >&2; exit 1; }
need() { command -v "$1" >/dev/null 2>&1 || fail "Thiếu lệnh $1."; }

need docker
need node
need curl
docker info >/dev/null 2>&1 || fail "Docker chưa sẵn sàng. Hãy mở Docker trước."

if [ -x "$root/.tools/dotnet/dotnet" ]; then
    dotnet="$root/.tools/dotnet/dotnet"
else
    need dotnet
    dotnet=$(command -v dotnet)
fi
"$dotnet" --list-sdks | grep -q '^10\.' || fail "Cần .NET SDK 10."

config=${TOMATOCARE_LOCAL_ENV_FILE:-}
if [ -z "$config" ] && [ -f .tools/phase4/local.env ]; then
    config="$root/.tools/phase4/local.env"
fi
if [ -n "$config" ]; then
    case "$config" in /*|./*|../*) ;; *) config="./$config" ;; esac
    [ -r "$config" ] || fail "Không đọc được tệp môi trường local."
    set -a
    . "$config"
    set +a
fi

export Supabase__Url="${Supabase__Url:-${VITE_SUPABASE_URL:-http://127.0.0.1:54321}}"
export VITE_SUPABASE_URL="${VITE_SUPABASE_URL:-$Supabase__Url}"
node <<'JS' || fail "Cần Project URL local khớp giữa API và Vite, publishable key, secret key và DSN local của runtime. Xem docs/SUPABASE_SETUP.md."
const env = process.env;
const loopback = ["localhost", "127.0.0.1", "[::1]"];
try {
  const supabase = new URL(env.Supabase__Url);
  const frontend = new URL(env.VITE_SUPABASE_URL);
  const dsn = env.ConnectionStrings__DefaultConnection ?? "";
  // Require one explicit loopback Host, with no alternative server in the connection string.
  const fields = dsn.match(/(?:[^;"']+|"[^"]*"|'[^']*')+/g) ?? [];
  const hosts = fields.flatMap((field) => {
    const match = /^\s*(?:host|server)\s*=\s*(.*?)\s*$/i.exec(field);
    return match ? [match[1].replace(/^(['"])(.*)\1$/, "$2")] : [];
  });
  if (supabase.protocol !== "http:" || !loopback.includes(supabase.hostname) ||
      supabase.origin !== frontend.origin || supabase.pathname !== "/" ||
      supabase.username || supabase.password || supabase.search || supabase.hash ||
      frontend.pathname !== "/" || frontend.username || frontend.password || frontend.search || frontend.hash ||
      hosts.length !== 1 || !["localhost", "127.0.0.1", "::1", "[::1]"].includes(hosts[0]) ||
      !env.VITE_SUPABASE_PUBLISHABLE_KEY?.startsWith("sb_publishable_") ||
      !env.Supabase__SecretKey?.startsWith("sb_secret_")) process.exit(1);
} catch { process.exit(1); }
JS
curl -fsS --max-time 5 -H "apikey: $VITE_SUPABASE_PUBLISHABLE_KEY" \
    "${Supabase__Url%/}/auth/v1/health" >/dev/null ||
    fail "Supabase Auth local chưa sẵn sàng. Kiểm tra stack và publishable key theo docs/SUPABASE_SETUP.md."

model="$root/backend/models/YOLO26-M_FP32.onnx"
[ -f "$model" ] || fail "Thiếu model backend/models/YOLO26-M_FP32.onnx."
node - "$model" <<'JS' || fail "Dung lượng hoặc SHA-256 của model không khớp. Xem docs/ONNX_INTEGRATION.md."
const fs = require("node:fs");
const { createHash } = require("node:crypto");
const model = process.argv[2];
if (fs.statSync(model).size !== 81680450) process.exit(1);
const hash = createHash("sha256");
fs.createReadStream(model).on("error", () => process.exit(1))
  .on("data", (chunk) => hash.update(chunk))
  .on("end", () => { if (hash.digest("hex") !== "500087cc57688606f85bb43ef0a58c0421d6f5211b4fc0c2007c19a18ae75248") process.exitCode = 1; });
JS

[ -f frontend/node_modules/vite/bin/vite.js ] || fail "Thiếu dependency frontend. Chạy npm --prefix frontend ci."

port_free() {
    node - "$1" <<'JS'
const net = require("node:net");
const port = Number(process.argv[2]);
if (!Number.isInteger(port) || port < 1024 || port > 65535) process.exit(1);
function test(host, done) {
  const server = net.createServer();
  server.once("error", (error) => {
    if (host === "::1" && ["EAFNOSUPPORT", "EADDRNOTAVAIL"].includes(error.code)) done();
    else process.exitCode = 1;
  });
  server.listen({ port, host }, () => server.close(done));
}
test("127.0.0.1", () => test("::1", () => {}));
JS
}

api_port=${TOMATOCARE_API_PORT:-5080}
port_free "$api_port" || fail "Cổng API $api_port đang được dùng hoặc không hợp lệ. Chọn TOMATOCARE_API_PORT khác."
ui_port=${TOMATOCARE_FRONTEND_PORT:-5173}
if [ -z "${TOMATOCARE_FRONTEND_PORT:-}" ] && ! port_free "$ui_port"; then
    ui_port=5186
    printf '%s\n' "Cổng 5173 đang được dùng. TomatoCare sẽ dùng cổng 5186."
fi
[ "$api_port" != "$ui_port" ] && port_free "$ui_port" ||
    fail "Cổng frontend $ui_port đang được dùng hoặc không hợp lệ. Chọn TOMATOCARE_FRONTEND_PORT khác."

api="http://localhost:$api_port"
ui="http://127.0.0.1:$ui_port"
studio="${TOMATOCARE_STUDIO_URL:-http://127.0.0.1:54323}"

api_pid=
ui_pid=
cleanup() {
    for pid in "$ui_pid" "$api_pid"; do
        [ -z "$pid" ] || kill -TERM "$pid" 2>/dev/null || :
    done
    for pid in "$ui_pid" "$api_pid"; do
        [ -z "$pid" ] || wait "$pid" 2>/dev/null || :
    done
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM HUP

"$dotnet" build backend/TomatoCare.Api -c Release --no-restore
(
    cd backend/TomatoCare.Api
    export ASPNETCORE_ENVIRONMENT=Development DOTNET_ENVIRONMENT=Development ASPNETCORE_URLS="$api"
    export Prediction__Mode=onnx Prediction__ModelPath="$model" Database__Mode=postgres
    export Cors__AllowedOrigins__0="$ui"
    exec "$dotnet" bin/Release/net10.0/TomatoCare.Api.dll
) &
api_pid=$!

wait_http() {
    url=$1 pid=$2 count=0
    while [ "$count" -lt 80 ]; do
        kill -0 "$pid" 2>/dev/null || return 1
        if reply=$(curl -fsS --max-time 2 "$url" 2>/dev/null); then return 0; fi
        count=$((count+1))
        sleep 1
    done
    return 1
}
wait_http "$api/api/health" "$api_pid" || fail "API local chưa khởi động. Kiểm tra log ở trên."
printf '%s' "$reply" | node -e '
const h = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
if (h.predictionMode !== "onnx" || !h.modelLoaded || !h.modelReady || h.model?.name !== "YOLO26-M") {
  console.error("YOLO26-M chưa sẵn sàng:", h.failureCode ?? h.predictionMode);
  process.exit(1);
}
' || fail "API đã phản hồi nhưng model chưa qua kiểm tra readiness."

(
    cd frontend
    unset ConnectionStrings__DefaultConnection Supabase__SecretKey
    export VITE_PREDICTION_MODE=api VITE_API_URL="$api/api"
    exec node node_modules/vite/bin/vite.js --host 127.0.0.1 --port "$ui_port" --strictPort
) &
ui_pid=$!
wait_http "$ui/" "$ui_pid" || fail "Frontend local chưa khởi động. Kiểm tra log ở trên."

printf '\n%s\n' "YOLO26-M ONNX đã sẵn sàng." "Frontend: $ui" "Backend: $api" "Health: $api/api/health" "Swagger: $api/swagger"
if curl -fsS --max-time 3 "$studio/" >/dev/null 2>&1; then
    printf '%s\n' "Supabase Studio: $studio"
else
    printf '%s\n' "Supabase Studio: $studio (hiện chưa bật hoặc chưa sẵn sàng)"
fi
printf '%s\n' "Ctrl+C sẽ dừng frontend và API do lệnh này khởi chạy."
while kill -0 "$api_pid" 2>/dev/null && kill -0 "$ui_pid" 2>/dev/null; do sleep 1; done
fail "Một dịch vụ đã dừng. Kiểm tra log ở trên."
