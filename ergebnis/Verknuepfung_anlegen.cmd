@echo off
rem Legt auf dem Desktop eine Verknuepfung "AIanPlan" mit eigenem Bild an.
rem Diese Datei muss im selben Ordner liegen wie AIanPlan.html und AIanPlan.ico.
rem Wird AIanPlan.html spaeter verschoben, einfach dort noch einmal ausfuehren.
setlocal
title AIanPlan: Verknuepfung anlegen
set "AP_ORDNER=%~dp0"

powershell.exe -NoLogo -NoProfile -NonInteractive -Command ^
 "$ErrorActionPreference = 'Stop';" ^
 "try {" ^
 "  $ordner = $env:AP_ORDNER;" ^
 "  $html = Join-Path $ordner 'AIanPlan.html';" ^
 "  $bild = Join-Path $ordner 'AIanPlan.ico';" ^
 "  if (-not (Test-Path -LiteralPath $html)) { Write-Host 'Nicht gefunden: AIanPlan.html. Leg diese Datei in denselben Ordner.'; exit 1 };" ^
 "  $edge = $null;" ^
 "  foreach ($wo in 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe', 'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe') { if (-not $edge -and (Test-Path -LiteralPath $wo)) { $edge = (Get-Item -LiteralPath $wo).GetValue('') } };" ^
 "  if ($edge) { $edge = $edge.Trim([char]34) };" ^
 "  if (-not $edge -or -not (Test-Path -LiteralPath $edge)) { Write-Host 'Microsoft Edge wurde nicht gefunden.'; exit 1 };" ^
 "  $adresse = ([Uri]$html).AbsoluteUri;" ^
 "  $desktop = [Environment]::GetFolderPath('Desktop');" ^
 "  $v = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $desktop 'AIanPlan.lnk'));" ^
 "  $v.TargetPath = $edge;" ^
 "  $v.Arguments = '--start-maximized --app=' + [char]34 + $adresse + [char]34;" ^
 "  $v.WorkingDirectory = $ordner;" ^
 "  $v.Description = 'AIanPlan';" ^
 "  if (Test-Path -LiteralPath $bild) { $v.IconLocation = $bild + ',0' } else { Write-Host 'Hinweis: AIanPlan.ico fehlt, deshalb zeigt die Verknuepfung das Bild von Edge.' };" ^
 "  $v.Save();" ^
 "  Write-Host 'Fertig. Auf deinem Desktop liegt jetzt AIanPlan.'" ^
 "} catch { Write-Host ('Das hat nicht geklappt: ' + $_.Exception.Message); exit 1 }"

echo.
pause
endlocal
