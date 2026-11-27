// 사용자 추가 / 비밀번호 변경 (운영 데이터에 저장)
//
// 방법 1) add-user.bat 더블클릭 → 질문에 차례로 답하기 (추천, 한글 이름 가능)
// 방법 2) npm run add-user -- 아이디 이름 비밀번호 [색상]
//
// 이미 있는 아이디면 이름·비밀번호·색상을 새 값으로 바꿉니다.
// (개발용 데이터에 넣으려면 끝에 --dev 를 붙이세요)
import readline from "node:readline";
import { args, dataDir, openDb, hashPassword } from "./db-helper.mjs";

const COLORS = { 1: "#3b82f6", 2: "#a855f7", 3: "#22c55e", 4: "#f59e0b", 5: "#ef4444" };

// 질문하고 답 받기 (hidden 이면 입력한 글자를 * 로 가려요)
function ask(question, hidden = false) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      rl._writeToOutput = (text) => {
        if (text.includes(question)) rl.output.write(text);
        else rl.output.write("*".repeat(text.length));
      };
    }
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write("\n");
      resolve(answer.trim());
    });
  });
}

let [username, name, password, color] = args;

// add-user.bat(PowerShell 입력창)에서 오면 비밀번호는 환경변수로 받아요.
if (process.env.WISEMATE_NEW_PASSWORD) {
  [username, name, color] = args;
  password = process.env.WISEMATE_NEW_PASSWORD;
}

if (!username) {
  console.log("\n=== wiseMate 계정 만들기 ===\n");
  username = await ask("아이디 (영어·숫자): ");
  name = await ask("화면에 보일 이름: ");
  password = await ask("비밀번호 (8자 이상): ", true);
  const again = await ask("비밀번호 한 번 더: ", true);
  if (password !== again) {
    console.log("\n비밀번호가 서로 달라요. 다시 실행해 주세요.");
    process.exit(1);
  }
  const pick = await ask("구분 색 (1 파랑, 2 보라, 3 초록, 4 주황, 5 빨강) [1]: ");
  color = COLORS[pick] ?? COLORS[1];
}

// 앞뒤 띄어쓰기는 지워요.
username = (username ?? "").trim();
name = (name ?? "").trim();

if (!/^[A-Za-z0-9._-]{2,30}$/.test(username)) {
  console.log("\n아이디는 영어·숫자로 2~30자로 정해 주세요.");
  process.exit(1);
}
if (!name) {
  console.log("\n이름을 입력해 주세요.");
  process.exit(1);
}
if (!password || password.length < 8) {
  console.log("\n비밀번호는 8자 이상으로 정해 주세요.");
  process.exit(1);
}

const db = openDb();
db.prepare(
  `INSERT INTO users (username, name, password_hash, color) VALUES (?, ?, ?, ?)
   ON CONFLICT(username) DO UPDATE SET name = excluded.name,
     password_hash = excluded.password_hash, color = excluded.color`,
).run(username, name, hashPassword(password), color ?? COLORS[1]);
console.log(`\n완료: ${name} (${username}) 계정을 만들었어요. → ${dataDir}`);
