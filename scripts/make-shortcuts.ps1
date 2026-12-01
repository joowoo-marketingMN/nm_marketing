# 바탕화면 wiseMate 폴더에 바로가기를 만들고, 윈도우 시작 프로그램에 자동 시작을 등록합니다.
# 설치할 때 한 번 실행됩니다. (다시 실행해도 덮어쓰기만 해서 안전해요)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [Text.Encoding]::UTF8

$root = Split-Path -Parent $PSScriptRoot      # 프로그램 폴더
$desktop = [Environment]::GetFolderPath("Desktop")
$folder = Join-Path $desktop "wiseMate"
$startup = [Environment]::GetFolderPath("Startup")
$shell = New-Object -ComObject WScript.Shell

if (-not (Test-Path $folder)) { New-Item -ItemType Directory -Path $folder | Out-Null }

function New-Shortcut($path, $target, $arguments, $icon, $description, $windowStyle) {
  $sc = $shell.CreateShortcut($path)
  $sc.TargetPath = $target
  if ($arguments) { $sc.Arguments = $arguments }
  $sc.WorkingDirectory = $root
  $sc.Description = $description
  $sc.IconLocation = $icon
  if ($windowStyle) { $sc.WindowStyle = $windowStyle }
  $sc.Save()
}

$shell32 = Join-Path $env:SystemRoot "System32\shell32.dll"
$logo = Join-Path $root "public\brand\logo.ico"
$wisemateIcon = if (Test-Path $logo) { $logo } else { "$shell32,137" }
$wscript = Join-Path $env:SystemRoot "System32\wscript.exe"
$startVbs = Join-Path $root "wiseMate 켜기 (앱으로).vbs"

# 켜기 = 서버를 창 없이 띄우고, 주소창 없는 앱 창으로 화면을 엽니다.
# 이미 켜져 있으면 서버는 그대로 두고 창만 엽니다. (여러 번 눌러도 안전)
New-Shortcut (Join-Path $folder "wiseMate 켜기.lnk") `
  $wscript ("`"" + $startVbs + "`"") $wisemateIcon `
  "wiseMate를 켜고 화면을 엽니다. 이미 켜져 있으면 화면만 열려요." $null

New-Shortcut (Join-Path $folder "wiseMate 끄기.lnk") `
  (Join-Path $root "wiseMate 끄기.bat") $null "$shell32,109" `
  "wiseMate를 끕니다. 업데이트하기 전에 눌러주세요." $null

New-Shortcut (Join-Path $folder "wiseMate 업데이트.lnk") `
  (Join-Path $root "update-wisemate.bat") $null "$shell32,46" `
  "코드 수정분을 실제 프로그램에 반영합니다. 먼저 [wiseMate 끄기]를 누르세요." $null

New-Shortcut (Join-Path $folder "wiseMate 계정 만들기.lnk") `
  (Join-Path $root "add-user.bat") $null "$shell32,269" `
  "쓰는 사람의 아이디와 비밀번호를 만듭니다." $null

New-Shortcut (Join-Path $folder "wiseMate 수정 요청 메모.lnk") `
  (Join-Path $env:SystemRoot "system32\notepad.exe") `
  ("`"" + (Join-Path $root "docs\수정요청.md") + "`"") "$shell32,70" `
  "고치고 싶은 점을 적어두는 메모장이에요." $null

# 예전에 만들어 둔 "wiseMate 열기.url" 은 이제 [켜기]가 대신하므로 지웁니다.
$oldUrl = Join-Path $folder "wiseMate 열기.url"
if (Test-Path $oldUrl) { Remove-Item $oldUrl -Force }

# PC를 켜면 자동으로 시작 (창 없이 뜨고, 앱 창이 바로 열립니다)
New-Shortcut (Join-Path $startup "wiseMate 자동 시작.lnk") `
  $wscript ("`"" + $startVbs + "`"") $wisemateIcon `
  "PC를 켜면 wiseMate를 자동으로 띄웁니다." $null

Write-Output "바로가기를 만들었습니다: $folder"
Write-Output "PC를 켜면 창 없이 뜨고, wiseMate 화면이 자동으로 열립니다."
