#!/usr/bin/env sh
set -eu

cd "$(dirname "$0")/.."

if [ "${2:-}" = "--mock" ]; then
    export Prediction__Mode=mock VITE_PREDICTION_MODE=mock
elif [ "$#" -gt 1 ]; then
    echo "Usage: sh scripts/start-dev.sh [frontend|api] [--mock]" >&2
    exit 2
fi

case "${1:-frontend}" in
  frontend) cd frontend; exec npm run dev ;;
  api)
    if [ -x .tools/dotnet/dotnet ]; then
      exec .tools/dotnet/dotnet run --project backend/TomatoCare.Api --no-restore
    fi
    exec dotnet run --project backend/TomatoCare.Api --no-restore ;;
  *) echo "Usage: sh scripts/start-dev.sh [frontend|api] [--mock]" >&2; exit 2 ;;
esac

