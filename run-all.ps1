param(
  [string]$Grep
)

$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

function Invoke-Step([string]$Title, [scriptblock]$Command) {
  Write-Host "`n== $Title" -ForegroundColor Cyan
  & $Command
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

if (-not (Test-Path '.env')) {
  Copy-Item '.env.example' '.env'
  Write-Host 'created .env from .env.example' -ForegroundColor Yellow
}

Invoke-Step 'npm install' { npm install }
Invoke-Step 'install Chromium' { npx playwright install chromium }
Invoke-Step 'generate specs from features (bddgen)' { npx bddgen }

if ($Grep) {
  Invoke-Step "run tests ($Grep)" { npx playwright test --grep $Grep }
} else {
  Invoke-Step 'run all tests' { npx playwright test }
}

Write-Host "`nDone. Extent report (steps + screenshot per step): playwright-report\extent-report.html" -ForegroundColor Green
Write-Host 'Playwright report: npx playwright show-report' -ForegroundColor Green
