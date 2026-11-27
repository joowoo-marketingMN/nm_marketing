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

New-Shortcut (Join-Path $folder "wiseMate 켜기.lnk") `
  (Join-Path $root "start-wisemate.bat") $null "$shell32,137" `
  "wiseMate를 켭니다. 이 창을 닫으면 모두가 쓸 수 없게 돼요." $null

New-Shortcut (Join-Path $folder "wiseMate 업데이트.lnk") `
  (Join-Path $root "update-wisemate.bat") $null "$shell32,46" `
  "코드 수정분을 실제 프로그램에 반영합니다. 먼저 서버 창을 닫으세요." $null

New-Shortcut (Join-Path $folder "wiseMate 계정 만들기.lnk") `
  (Join-Path $root "add-user.bat") $null "$shell32,269" `
  "쓰는 사람의 아이디와 비밀번호를 만듭니다." $null

New-Shortcut (Join-Path $folder "wiseMate 수정 요청 메모.lnk") `
  (Join-Path $env:SystemRoot "system32\notepad.exe") `
  ("`"" + (Join-Path $root "docs\수정요청.md") + "`"") "$shell32,70" `
  "고치고 싶은 점을 적어두는 메모장이에요." $null

# 웹 주소 바로가기 (.url 파일)
$urlFile = Join-Path $folder "wiseMate 열기.url"
Set-Content -Path $urlFile -Value "[InternetShortcut]`r`nURL=http://localhost:3000" -Encoding ASCII

# PC를 켜면 자동으로 시작 (창은 최소화)
New-Shortcut (Join-Path $startup "wiseMate 자동 시작.lnk") `
  (Join-Path $root "start-wisemate.bat") $null "$shell32,137" `
  "PC를 켜면 wiseMate 서버를 자동으로 시작합니다." 7

Write-Output "바로가기를 만들었습니다: $folder"
Write-Output "PC를 켜면 자동으로 실행되도록 등록했습니다."
