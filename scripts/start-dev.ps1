$ErrorActionPreference = "Stop"
Write-Host "Starting the Phase 2 frontend. Backend and AI service are not implemented yet."
Push-Location frontend
try { npm run dev } finally { Pop-Location }
