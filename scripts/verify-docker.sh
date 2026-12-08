#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
origin=${1:-http://127.0.0.1:5196}
case "$origin" in http://127.0.0.1:*|http://localhost:*) ;; *) exit 2 ;; esac
for route in / /nhan-dien /ket-qua /thu-vien-benh /dang-nhap /lich-su /admin /admin/diseases /admin/users /admin/feedbacks /admin/models /admin/system; do
    curl -fsS "$origin$route" | grep -q '<div id="root"></div>'
done
curl -fsS "$origin/api/health/live" >/dev/null
curl -fsS "$origin/api/health/ready" | node -e '
const h = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
if (h.predictionMode !== "onnx" || !h.modelLoaded || !h.modelReady ||
    h.model?.version !== "fp32-500087cc5768") process.exit(1);
console.log(JSON.stringify(h));
'
test "$(curl -s -o /dev/null -w '%{http_code}' "$origin/api/nonexistent")" = 404
test "$(curl -s -o /dev/null -w '%{http_code}' "$origin/api/admin/dashboard")" = 401
! curl -fsS "$origin/openapi/v1.json" | grep -q '"openapi"'
