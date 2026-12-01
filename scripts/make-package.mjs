// 다른 PC에 설치할 수 있는 압축 꾸러미를 만듭니다.
// 사용법: npm run package   (또는 "wiseMate 꾸러미 만들기.bat" 더블클릭)
//
// 담는 것   : 프로그램 코드, 설치 파일, 안내문
// 빼는 것   : 실제 업무 데이터, 내려받은 부품(node_modules), 만들어진 결과물(.next)
//             → 받는 PC에서 "wiseMate 설치.bat" 이 알아서 준비합니다.

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const root = process.cwd();
const NAME = "marketing-workspace";

// 꾸러미에 담을 것들 (폴더 또는 파일)
const INCLUDE = [
  "src",
  "public",
  "scripts",
  "docs",
  "package.json",
  "package-lock.json",
  "next.config.ts",
  "tsconfig.json",
  "eslint.config.mjs",
  "next-env.d.ts",
  ".gitignore",
  "CLAUDE.md",
  "README.md",
  "AGENTS.md",
  "wiseMate 설치.bat",
  "wiseMate 꾸러미 만들기.bat",
  "wiseMate 바로실행 꾸러미 만들기.bat",
  "start-wisemate.bat",
  "wiseMate 켜기 (앱으로).vbs",
  "wiseMate 끄기.bat",
  "update-wisemate.bat",
  "add-user.bat",
  "설치 안내.txt",
];

// 실수로라도 들어가면 안 되는 것 (업무 자료·개인 설정)
const NEVER = ["data", "data-dev", "node_modules", ".next", ".git", ".env.local", ".claude",
  "desktop.ini", "Thumbs.db", "install.log", "build.log"];

function stamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
}

// ── 1) 임시 폴더에 담을 것만 복사 ──────────────────────────
const work = fs.mkdtempSync(path.join(os.tmpdir(), "wisemate-pkg-"));
const stage = path.join(work, NAME);
fs.mkdirSync(stage);

let copied = 0;
for (const item of INCLUDE) {
  const from = path.join(root, item);
  if (!fs.existsSync(from)) {
    console.log(`  (없음, 건너뜀) ${item}`);
    continue;
  }
  fs.cpSync(from, path.join(stage, item), {
    recursive: true,
    filter: (src) => !NEVER.some((bad) => path.basename(src) === bad),
  });
  copied += 1;
}

// 안전 확인: 업무 데이터가 섞여 들어가지 않았는지
for (const bad of NEVER) {
  if (fs.existsSync(path.join(stage, bad))) {
    throw new Error(`꾸러미에 "${bad}" 가 들어갔습니다. 중단합니다.`);
  }
}

// ── 2) 압축하기 ────────────────────────────────────────────
const outDir = path.join(os.homedir(), "Documents", "wiseMate-배포");
fs.mkdirSync(outDir, { recursive: true });
const zipPath = path.join(outDir, `wiseMate-설치-${stamp()}.zip`);

// PowerShell 로 압축 (한글 경로 때문에 명령을 파일로 적어서 실행합니다)
const ps1 = path.join(work, "zip.ps1");
fs.writeFileSync(
  ps1,
  "﻿" +
    [
      "$ErrorActionPreference = 'Stop'",
      `Compress-Archive -LiteralPath '${stage.replace(/'/g, "''")}' -DestinationPath '${zipPath.replace(/'/g, "''")}' -Force`,
    ].join("\r\n") +
    "\r\n",
  "utf8",
);
execFileSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", ps1], {
  stdio: "inherit",
});

fs.rmSync(work, { recursive: true, force: true });

const mb = (fs.statSync(zipPath).size / 1024 / 1024).toFixed(1);
console.log(`\n꾸러미를 만들었습니다 (${copied}개 항목, ${mb}MB)`);
console.log(`  ${zipPath}`);
console.log(`\n이 파일을 받는 분께 전달하고, 압축을 푼 뒤 "wiseMate 설치.bat" 을 실행하라고 안내하세요.`);
console.log(`업무 데이터(data 폴더)는 들어 있지 않습니다. 받는 PC는 빈 상태로 시작해요.`);
