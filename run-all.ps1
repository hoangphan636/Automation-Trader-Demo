param(
  [string]$Grep
)

$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

function Write-FileIfMissing([string]$Path, [string]$Content) {
  if (Test-Path $Path) { return }
  [System.IO.File]::WriteAllText((Join-Path $PSScriptRoot $Path), $Content, (New-Object System.Text.UTF8Encoding($false)))
  Write-Host "created $Path"
}

function Invoke-Step([string]$Title, [scriptblock]$Command) {
  Write-Host "`n== $Title" -ForegroundColor Cyan
  & $Command
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

$packageJson = @'
{
  "name": "aqx-trader-automation",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "bddgen": "bddgen",
    "test": "bddgen && playwright test",
    "test:smoke": "bddgen && playwright test --grep @smoke",
    "lint:features": "node ../../scripts/lint-features.js features",
    "typecheck": "tsc --noEmit"
  },
  "devDependencies": {
    "@playwright/test": "1.64.1",
    "@types/node": "^22.10.0",
    "dotenv": "^16.4.7",
    "playwright-bdd": "9.2.1",
    "typescript": "^5.7.2"
  }
}
'@

$tsconfigJson = @'
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "commonjs",
    "moduleResolution": "node",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "noEmit": true,
    "types": ["node"]
  },
  "include": ["config", "pages", "steps", "src", "tests", "playwright.config.ts"],
  "exclude": ["node_modules", ".features-gen"]
}
'@

if (-not (Test-Path '.env')) {
  Copy-Item '.env.example' '.env'
  Write-Host 'created .env from .env.example' -ForegroundColor Yellow
}

Write-FileIfMissing 'package.json' $packageJson
Write-FileIfMissing 'tsconfig.json' $tsconfigJson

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
