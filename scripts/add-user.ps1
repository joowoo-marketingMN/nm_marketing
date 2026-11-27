# wiseMate 계정 만들기 (add-user.bat 에서 실행돼요)
# PowerShell 입력창은 한글 입력이 잘 돼서 이 방식을 써요.
$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)

Write-Host ""
Write-Host "=== wiseMate 계정 만들기 ===" -ForegroundColor Cyan
Write-Host ""

$id = Read-Host "아이디 (영어·숫자)"
$name = Read-Host "화면에 보일 이름 (한글 가능)"
$pw1 = Read-Host "비밀번호 (8자 이상)" -AsSecureString
$pw2 = Read-Host "비밀번호 한 번 더" -AsSecureString

function ConvertTo-PlainText($secure) {
  $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
}
$plain1 = ConvertTo-PlainText $pw1
$plain2 = ConvertTo-PlainText $pw2
if ($plain1 -ne $plain2) {
  Write-Host ""
  Write-Host "비밀번호가 서로 달라요. 다시 실행해 주세요." -ForegroundColor Red
  exit 1
}

$pick = Read-Host "구분 색 (1 파랑, 2 보라, 3 초록, 4 주황, 5 빨강) [1]"
$colors = @{ "1" = "#3b82f6"; "2" = "#a855f7"; "3" = "#22c55e"; "4" = "#f59e0b"; "5" = "#ef4444" }
$color = $colors[$pick]
if (-not $color) { $color = "#3b82f6" }

# 비밀번호는 화면·명령줄에 남지 않도록 환경변수로 넘겨요.
$env:WISEMATE_NEW_PASSWORD = $plain1
try {
  & node scripts/add-user.mjs $id $name $color
} finally {
  Remove-Item Env:WISEMATE_NEW_PASSWORD -ErrorAction SilentlyContinue
}
