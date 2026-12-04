[CmdletBinding()]
param([ValidateSet("frontend", "api")][string]$Service = "frontend", [switch]$Mock)

$ErrorActionPreference = "Stop"
$PreviousApiMode = $env:Prediction__Mode
$PreviousFrontendMode = $env:VITE_PREDICTION_MODE
if ($Mock) {
    $env:Prediction__Mode = "mock"
    $env:VITE_PREDICTION_MODE = "mock"
}
Push-Location (Join-Path $PSScriptRoot "..")
try {
    if ($Service -eq "api") {
        $Dotnet = Get-Command dotnet -ErrorAction SilentlyContinue
        $LocalDotnet = Join-Path ".tools" "dotnet/dotnet"
        if (Test-Path "$LocalDotnet.exe") { & "$LocalDotnet.exe" run --project backend/TomatoCare.Api --no-restore }
        elseif (Test-Path $LocalDotnet) { & $LocalDotnet run --project backend/TomatoCare.Api --no-restore }
        elseif ($Dotnet) { & $Dotnet.Source run --project backend/TomatoCare.Api --no-restore }
        else { throw ".NET 10 SDK is required." }
    } else {
        Set-Location frontend
        npm run dev
    }
    exit $LASTEXITCODE
} finally {
    $env:Prediction__Mode = $PreviousApiMode
    $env:VITE_PREDICTION_MODE = $PreviousFrontendMode
    Pop-Location
}
