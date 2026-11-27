// "압축만 풀면 바로 돌아가는" 꾸러미를 만듭니다. (설치 과정이 없습니다)
//
// 사용법: npm run portable          ← 먼저 npm run build 가 되어 있어야 해요
//         npm run portable -- --from "다른 폴더"   (그 폴더의 빌드 결과를 씁니다)
//
// 담는 것: 프로그램 본체(standalone 빌드) + Node 실행 파일 + 켜기/계정 만들기 파일
// 빼는 것: 업무 데이터, 소스 코드, 개발용 도구
//
// 받는 PC는 Node.js 를 깔지 않아도 되고, 인터넷도 필요 없습니다.

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const root = process.cwd();
const fromIndex = process.argv.indexOf("--from");
const src = fromIndex > -1 ? path.resolve(process.argv[fromIndex + 1]) : root;

const standalone = path.join(src, ".next", "standalone");
if (!fs.existsSync(standalone)) {
  console.error(`빌드 결과를 찾을 수 없습니다: ${standalone}`);
  console.error(`먼저 "wiseMate 업데이트" 를 실행하거나 npm run build 를 해주세요.`);
  process.exit(1);
}

function stamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
}

const work = fs.mkdtempSync(path.join(os.tmpdir(), "wisemate-portable-"));
const stage = path.join(work, "wiseMate");
fs.mkdirSync(stage);

const copy = (from, to) => fs.cpSync(from, path.join(stage, to), { recursive: true });

// 1) 프로그램 본체 (standalone 빌드 결과: server.js, node_modules, src/lib/schema.sql)
console.log("프로그램 본체를 담는 중...");
fs.cpSync(standalone, stage, { recursive: true });

// 2) 화면에 쓰는 파일들 (standalone 에는 들어가지 않아 따로 넣습니다)
copy(path.join(src, ".next", "static"), path.join(".next", "static"));
copy(path.join(src, "public"), "public");

// 3) 관리 스크립트 (계정 만들기, 백업)
console.log("관리 도구를 담는 중...");
fs.mkdirSync(path.join(stage, "scripts"), { recursive: true });
for (const f of ["db-helper.mjs", "add-user.mjs", "backup.mjs"]) {
  copy(path.join(root, "scripts", f), path.join("scripts", f));
}
// db-helper 가 불러 쓰는 파일
copy(path.join(root, "src", "lib", "setup-db.mjs"), path.join("src", "lib", "setup-db.mjs"));
if (!fs.existsSync(path.join(stage, "src", "lib", "schema.sql"))) {
  copy(path.join(root, "src", "lib", "schema.sql"), path.join("src", "lib", "schema.sql"));
}

// 4) 수정 요청 메모
copy(path.join(root, "docs", "수정요청.md"), path.join("docs", "수정요청.md"));

// 5) Node 실행 파일 (지금 이 PC 의 것을 그대로 복사)
console.log(`Node 실행 파일을 담는 중... (${path.basename(process.execPath)})`);
fs.copyFileSync(process.execPath, path.join(stage, "node.exe"));

// 6) 실행용 배치 파일 — cmd 창에서 한글이 깨져서 메시지는 영어로 씁니다
const BATS = {
  "wiseMate 켜기.bat": `@echo off
chcp 65001 >nul
title wiseMate server (do not close)
cd /d "%~dp0"

netstat -an | findstr /C:":3000" | findstr /C:"LISTENING" >nul
if not errorlevel 1 (
  echo [wiseMate] Already running. Open http://localhost:3000
  timeout /t 5 >nul
  exit /b 0
)

echo [wiseMate] Backing up data...
node.exe scripts\\backup.mjs

echo.
echo [wiseMate] Running.  This PC: http://localhost:3000
echo [wiseMate] Closing this window stops wiseMate for everyone.
echo.
set NODE_ENV=production
node.exe server.js
pause
`,
  "wiseMate 계정 만들기.bat": `@echo off
chcp 65001 >nul
title wiseMate - add user
cd /d "%~dp0"
set NODE_ENV=production
node.exe scripts\\add-user.mjs
pause
`,
  "바탕화면 바로가기 만들기.bat": `@echo off
chcp 65001 >nul
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0바로가기.ps1"
pause
`,
};
for (const [name, body] of Object.entries(BATS)) {
  fs.writeFileSync(path.join(stage, name), body.replace(/\n/g, "\r\n"), "utf8");
}

// 7) 바로가기 만드는 스크립트 (포터블용)
const shortcutPs1 = `\uFEFF# 바탕화면 wiseMate 폴더에 바로가기를 만들고 자동 시작을 등록합니다.
$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$root = $PSScriptRoot
$folder = Join-Path ([Environment]::GetFolderPath("Desktop")) "wiseMate"
if (-not (Test-Path $folder)) { New-Item -ItemType Directory -Path $folder | Out-Null }
$shell = New-Object -ComObject WScript.Shell
$shell32 = Join-Path $env:SystemRoot "System32\\shell32.dll"

$sc = $shell.CreateShortcut((Join-Path $folder "wiseMate 켜기.lnk"))
$sc.TargetPath = Join-Path $root "wiseMate 켜기.bat"
$sc.WorkingDirectory = $root
$sc.IconLocation = "$shell32,137"
$sc.Description = "wiseMate 를 켭니다. 이 창을 닫으면 꺼져요."
$sc.Save()

$sc = $shell.CreateShortcut((Join-Path $folder "wiseMate 계정 만들기.lnk"))
$sc.TargetPath = Join-Path $root "wiseMate 계정 만들기.bat"
$sc.WorkingDirectory = $root
$sc.IconLocation = "$shell32,269"
$sc.Save()

Set-Content -Path (Join-Path $folder "wiseMate 열기.url") \`
  -Value "[InternetShortcut]\`r\`nURL=http://localhost:3000" -Encoding ASCII

$sc = $shell.CreateShortcut((Join-Path ([Environment]::GetFolderPath("Startup")) "wiseMate 자동 시작.lnk"))
$sc.TargetPath = Join-Path $root "wiseMate 켜기.bat"
$sc.WorkingDirectory = $root
$sc.WindowStyle = 7
$sc.IconLocation = "$shell32,137"
$sc.Save()

Write-Output "바탕화면에 wiseMate 폴더를 만들었습니다."
Write-Output "PC 를 켜면 자동으로 실행됩니다."
`;
fs.writeFileSync(path.join(stage, "바로가기.ps1"), shortcutPs1, "utf8");

// 8) 안내문
fs.writeFileSync(
  path.join(stage, "읽어보세요.txt"),
  `wiseMate — Marketing Workspace
================================

설치가 필요 없습니다. 이 폴더를 통째로 옮겨도 그대로 돌아가요.


■ 쓰기 시작하기
──────────────────────────────

1. 이 폴더를 원하는 곳에 둡니다.
   추천: 문서 폴더  (바탕화면·다운로드 폴더는 실수로 지우기 쉬워요)

2. "wiseMate 계정 만들기" 를 더블클릭 → 아이디와 비밀번호를 만듭니다.
   쓰는 사람마다 하나씩 만들어 주세요. 한글 이름도 됩니다.

3. "wiseMate 켜기" 를 더블클릭합니다.
   까만 창이 열려요. 이 창은 닫지 마세요. 닫으면 프로그램이 꺼집니다.

4. 크롬 주소창에  localhost:3000  을 칩니다.


■ 편하게 쓰려면
──────────────────────────────

"바탕화면 바로가기 만들기" 를 한 번 눌러두세요.
바탕화면에 wiseMate 폴더가 생기고, PC 를 켤 때 자동으로 실행됩니다.


■ 같은 사무실 동료와 함께 쓰려면
──────────────────────────────

동료는 따로 받을 필요 없이, 크롬 주소창에 이렇게 칩니다.

   http://이PC의IP주소:3000      (예: http://192.168.231.28:3000)

IP 는 명령 프롬프트에 ipconfig 를 치면 나옵니다.

  ※ 이 PC 가 꺼져 있으면 동료도 못 들어갑니다.
  ※ 동료가 따로 받아서 켜면 자료가 따로 놀아요.
     같은 자료를 보려면 한 대만 켜고 나머지는 주소로 접속해야 합니다.


■ 자료는 어디에 쌓이나요
──────────────────────────────

이 폴더 안  data\\workspace.db  파일 하나에 전부 들어갑니다.
켤 때마다  문서\\wiseMate-backups  에 자동 백업됩니다 (최근 30개).

구글 드라이브 등으로 백업 위치를 바꾸려면,
이 폴더에 .env.local 파일을 만들고 아래 한 줄을 적으세요.

   WISEMATE_BACKUP_DIR=G:\\내 드라이브\\wiseMate-백업

  ※ PC 가 고장 나면 자료도 같이 사라집니다. 클라우드 폴더 백업을 권해요.


■ 자료를 되돌리고 싶을 때
──────────────────────────────

켜기 창을 닫고, 백업 파일을  data\\workspace.db  로 덮어쓴 뒤 다시 켜세요.


■ 참고
──────────────────────────────

· Node.js 를 따로 깔 필요가 없습니다 (node.exe 가 들어 있어요).
· 인터넷이 없어도 돌아갑니다.
  다만 "업계 소식" 메뉴만 뉴스를 가져오지 못해요.
· 프로그램을 고치려면 소스 코드 꾸러미가 따로 필요합니다.
`.replace(/\n/g, "\r\n"),
  "utf8",
);

// 9) 빈 데이터 폴더 자리 만들기
fs.mkdirSync(path.join(stage, "data"), { recursive: true });

// 안전 확인
for (const bad of ["data/workspace.db", ".env.local"]) {
  if (fs.existsSync(path.join(stage, bad))) throw new Error(`꾸러미에 "${bad}" 가 들어갔습니다. 중단합니다.`);
}

// 10) 압축
console.log("압축하는 중... (조금 걸려요)");
const outDir = path.join(os.homedir(), "Documents", "wiseMate-배포");
fs.mkdirSync(outDir, { recursive: true });
const zipPath = path.join(outDir, `wiseMate-바로실행-${stamp()}.zip`);

const ps1 = path.join(work, "zip.ps1");
fs.writeFileSync(
  ps1,
  "\uFEFF" +
    [
      "$ErrorActionPreference = 'Stop'",
      `Compress-Archive -LiteralPath '${stage.replace(/'/g, "''")}' -DestinationPath '${zipPath.replace(/'/g, "''")}' -Force`,
    ].join("\r\n") +
    "\r\n",
  "utf8",
);
execFileSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", ps1], { stdio: "inherit" });
fs.rmSync(work, { recursive: true, force: true });

const mb = (fs.statSync(zipPath).size / 1024 / 1024).toFixed(0);
console.log(`\n바로 실행 꾸러미를 만들었습니다 (${mb}MB)`);
console.log(`  ${zipPath}`);
console.log(`\n받는 분은 압축을 풀고 "wiseMate 켜기" 만 누르면 됩니다. 설치 과정이 없어요.`);
