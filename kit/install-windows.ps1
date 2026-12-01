# Astrelle's test kit for Windows: puts Astrelle's interface (ui\) into Firefox ESR, the Firefox
# that Astrelle is built on. It still says Firefox, with Firefox's icon; the rest is Astrelle.
# Run from the downloaded Astrelle folder, in PowerShell opened as administrator:
#   powershell -ExecutionPolicy Bypass -File kit\install-windows.ps1
# Firefox ESR somewhere else:   ... -File kit\install-windows.ps1 -Firefox "D:\Firefox ESR"
# Undo:   ... -File kit\install-windows.ps1 -Remove
param([string]$Firefox = "$env:ProgramFiles\Mozilla Firefox", [switch]$Remove)
$ErrorActionPreference = "Stop"
if (-not (Test-Path "$Firefox\firefox.exe")) {
  throw "Firefox ESR isn't in $Firefox. Install it first (mozilla.org/firefox/enterprise), or give its folder with -Firefox."
}
$here = Split-Path -Parent $PSScriptRoot
foreach ($old in "$Firefox\aether-ui", "$Firefox\aether.cfg", "$Firefox\defaults\pref\autoconfig.js", "$Firefox\distribution\policies.json", "$Firefox\distribution\extensions\sip@osamafoda.github.io.xpi") {
  if (Test-Path $old) { Remove-Item -Recurse -Force $old }
}
if ($Remove) { Write-Host "Astrelle's interface removed: it's plain Firefox again."; exit }
Copy-Item -Recurse "$here\ui" "$Firefox\aether-ui"
Copy-Item "$here\ui\aether.cfg" "$Firefox\aether.cfg"
New-Item -ItemType Directory -Force "$Firefox\defaults\pref" | Out-Null
Copy-Item "$here\ui\autoconfig.js" "$Firefox\defaults\pref\autoconfig.js"
# As Astrelle's own builds have them (scripts/install_ui.sh): its settings (Veil's among them) and Sip, built in.
New-Item -ItemType Directory -Force "$Firefox\distribution\extensions" | Out-Null
Copy-Item "$here\ui\policies.json" "$Firefox\distribution\policies.json"
Copy-Item "$here\ui\extensions\*.xpi" "$Firefox\distribution\extensions\"
Write-Host "Done: open Firefox (close it first if it's open)."
