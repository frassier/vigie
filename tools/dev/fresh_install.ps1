# P14: follow INSTALL.md on a FRESH Home Assistant (port 8125), then check the card in a browser.
# Run from the repo root on Windows:  powershell -File tools/dev/fresh_install.ps1
# Continue: docker writes harmless notices to stderr; the steps that matter are checked explicitly.
$ErrorActionPreference = "Continue"
Set-Location (Split-Path -Parent (Split-Path -Parent $PSScriptRoot))
$dc = "dev/compose.yaml"
$cfg = "dev/fresh-config"
$envFile = "/work/dev/.env.fresh"

Write-Host "== reset the fresh HA"
docker compose -f $dc --profile fresh rm -sf ha-fresh 2>$null | Out-Null
if (Test-Path $cfg) { Remove-Item -Recurse -Force $cfg }
New-Item -ItemType Directory -Force "$cfg/custom_components" | Out-Null
Remove-Item -Force -ErrorAction SilentlyContinue "dev/.env.fresh"
# a plain configuration, as after a default install
Set-Content -Path "$cfg/configuration.yaml" -Value "default_config:`n" -Encoding ascii

Write-Host "== INSTALL step 3: the Marketplace 'Download' copies the integration folder"
Copy-Item -Recurse "custom_components/vigie" "$cfg/custom_components/vigie"
docker volume rm vigie-dev_fresh_vigie_db 2>$null | Out-Null
docker compose -f $dc --profile fresh up -d ha-fresh | Out-Null
$deadline = (Get-Date).AddMinutes(4)
while ((Get-Date) -lt $deadline) { try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 3 http://127.0.0.1:8125/manifest.json | Out-Null; break } catch { Start-Sleep 3 } }

$run = { docker compose -f $dc exec -e HA_URL=http://ha-fresh:8123 -e VIGIE_ENV_FILE=$envFile -w /work devbox @args }
Write-Host "== onboarding (the user's existing HA is already onboarded)"
& $run uv run python tools/dev/onboard.py

Write-Host "== INSTALL step 4: add the integration with the prefilled defaults"
& $run uv run python tools/dev/setup_entry.py
if ($LASTEXITCODE -ne 0) {
  Write-Host "== the flow refused the folder: apply INSTALL step 4's allowlist note, restart, retry"
  Add-Content -Path "$cfg/configuration.yaml" -Value "homeassistant:`n  allowlist_external_dirs:`n    - /media`n" -Encoding ascii
  docker compose -f $dc --profile fresh restart ha-fresh | Out-Null
  $deadline = (Get-Date).AddMinutes(4)
  while ((Get-Date) -lt $deadline) { try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 3 http://127.0.0.1:8125/manifest.json | Out-Null; break } catch { Start-Sleep 3 } }
  Start-Sleep 5
  & $run uv run python tools/dev/setup_entry.py
  if ($LASTEXITCODE -ne 0) { throw "config flow failed even with the allowlist" }
  "allowlist_needed=yes" | Set-Content dev/fresh-result.txt
} else {
  "allowlist_needed=no" | Set-Content dev/fresh-result.txt
}

Write-Host "== INSTALL step 5b: the dashboard view, exactly as written"
& $run uv run python tools/dev/setup_dashboard.py

Write-Host "== check in a browser"
docker compose -f $dc exec -e HA_URL=http://ha-fresh:8123 -e VIGIE_ENV_FILE=$envFile -w /work/e2e devbox npx playwright test fresh --project=chrome-phone --reporter=line
$ok = $LASTEXITCODE -eq 0
Get-Content dev/fresh-result.txt
docker compose -f $dc --profile fresh stop ha-fresh | Out-Null
if (-not $ok) { throw "fresh install check failed" }
Write-Host "P14 OK: INSTALL.md works on a fresh Home Assistant"
