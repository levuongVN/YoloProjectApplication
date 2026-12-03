#!/usr/bin/env sh
set -eu

cd "$(dirname "$0")/.."

case "${1:-frontend}" in
  frontend) cd frontend; exec npm run dev ;;
  api)
    if [ -x .tools/dotnet/dotnet ]; then
      exec .tools/dotnet/dotnet run --project backend/TomatoCare.Api --no-restore
    fi
    exec dotnet run --project backend/TomatoCare.Api --no-restore ;;
  *) echo "Usage: sh scripts/start-dev.sh [frontend|api]" >&2; exit 2 ;;
esac

