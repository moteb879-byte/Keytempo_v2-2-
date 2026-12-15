# Local Keytempo release checks. No installation, elevation or execution policy changes.
[CmdletBinding()]
param(
    [string]$BrowsersPath,
    [switch]$Preview,
    [ValidateRange(0,65535)][int]$Port = 43178
)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Push-Location -LiteralPath $root
try {
    $node = (Get-Command node.exe -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
    if (-not (Test-Path -LiteralPath "node_modules/playwright-core/browsers.json")) {
        throw "Missing local dev dependencies. See README.md before running the tests."
    }
    $registry = Get-Content -LiteralPath "node_modules/playwright-core/browsers.json" -Raw | ConvertFrom-Json
    $revision = ($registry.browsers | Where-Object { $_.name -eq "chromium-headless-shell" }).revision
    $relative = "chromium_headless_shell-$revision\chrome-headless-shell-win64\chrome-headless-shell.exe"
    $kit = Join-Path $root "..\..\..\master-orchestrator-verify-that-all-14\outputs\Engineering-Kit-Sandbox\.browsers"
    $paths = @($BrowsersPath)
    if (-not $BrowsersPath) {
        $paths = @((Join-Path $root ".browsers"), $kit, $env:PLAYWRIGHT_BROWSERS_PATH, (Join-Path $env:LOCALAPPDATA "ms-playwright"))
    }
    $found = $null
    foreach ($candidate in $paths) {
        if ($candidate -and (Test-Path -LiteralPath (Join-Path $candidate $relative) -PathType Leaf)) {
            $found = (Resolve-Path -LiteralPath $candidate).Path
            break
        }
    }
    if (-not $found) { throw "Chromium Shell $revision missing. Specify -BrowsersPath with the matching Playwright browser folder." }
    Write-Host "Project  $root"
    Write-Host "Browser  $found\$relative"
    $options = @("tools/local-check.mjs", $found, "$Port")
    if ($Preview) { $options += "--preview" }
    & $node @options
    if ($LASTEXITCODE -ne 0) { throw "Local checks incomplete or failed. See artifacts\local\LATEST.md and the logs in the run folder." }
} finally {
    Pop-Location
}
