# Local release checks only. Use the installed, version-matched Playwright browsers.
[CmdletBinding()]
param([string]$BrowsersPath = $env:PLAYWRIGHT_BROWSERS_PATH)
$ErrorActionPreference = "Stop"
$previous = @{}
foreach ($key in @("PLAYWRIGHT_BROWSERS_PATH","KIT_BROWSER","KEYTEMPO_ENGINE","BASELINE_DIR")) {
    $previous[$key] = [Environment]::GetEnvironmentVariable($key, "Process")
}
Push-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
try {
    if (-not $BrowsersPath) { $BrowsersPath = Join-Path (Get-Location).Path ".browsers" }
    $env:PLAYWRIGHT_BROWSERS_PATH = (Resolve-Path -LiteralPath $BrowsersPath).Path
    $env:KIT_BROWSER = "shell"
    $env:KEYTEMPO_ENGINE = "chromium"
    $env:BASELINE_DIR = $null
    node tools/build.mjs
    if ($LASTEXITCODE -ne 0) { throw "Build failed" }
    node node_modules/@playwright/test/cli.js test --output=artifacts/chromium
    $playwrightExit = $LASTEXITCODE
    node tools/audit.mjs
    $lighthouseExit = $LASTEXITCODE
    Write-Output "Chromium exit $playwrightExit | Lighthouse exit $lighthouseExit"
    if ($playwrightExit -ne 0 -or $lighthouseExit -ne 0) { throw "Local browser checks did not pass" }
} finally {
    foreach ($key in $previous.Keys) {
        [Environment]::SetEnvironmentVariable($key, $previous[$key], "Process")
    }
    Pop-Location
}
