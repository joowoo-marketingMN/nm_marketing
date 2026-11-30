// 날짜 관련 도우미. 모든 날짜는 한국 시간 기준 "YYYY-MM-DD" 글자로 다룹니다.

export function todayStr(): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(new Date());
}

function daysBetween(from: string, to: string) {
  const a = Date.parse(from + "T00:00:00Z");
  const b = Date.parse(to + "T00:00:00Z");
  return Math.round((b - a) / 86_400_000);
}

// 마감일을 "오늘", "내일", "3일 남음", "2일 지남"처럼 보여줍니다.
export function dueLabel(due: string | null, today: string) {
  if (!due) return { text: "", overdue: false };
  const diff = daysBetween(today, due);
  if (diff === 0) return { text: "오늘", overdue: false };
  if (diff === 1) return { text: "내일", overdue: false };
  if (diff > 1) return { text: `${diff}일 남음`, overdue: false };
  return { text: `${-diff}일 지남`, overdue: true };
}

export function addDays(date: string, n: number) {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// "2026-12" → 앞뒤로 한 칸씩 이동한 달
export function shiftMonth(month: string, n: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

// 달력 칸에 들어갈 날짜들 (일요일 시작, 7의 배수)
export function monthGrid(month: string): string[] {
  const first = month + "-01";
  const weekday = new Date(first + "T00:00:00Z").getUTCDay(); // 일=0 … 토=6
  const start = addDays(first, -weekday);
  const last = addDays(shiftMonth(month, 1) + "-01", -1);
  const days: string[] = [];
  for (let d = start; d <= last || days.length % 7 !== 0; d = addDays(d, 1)) days.push(d);
  return days;
}

// "2026-12-01" → "12/01(화)"
export function shortDate(date: string) {
  const d = new Date(date + "T00:00:00Z");
  const w = "일월화수목금토"[d.getUTCDay()];
  return `${date.slice(5, 7)}/${date.slice(8, 10)}(${w})`;
}

// 그 날짜가 속한 주의 첫날(일요일).
// 달력처럼 일·월·화·수·목·금·토 순서로 보여주려고 일요일을 한 주의 시작으로 봅니다.
export function weekStartOf(date: string) {
  const weekday = new Date(date + "T00:00:00Z").getUTCDay(); // 일=0 … 토=6
  return addDays(date, -weekday);
}

// "2026년 11월 27일 금요일"
export function longKoreanDate(date: string) {
  const d = new Date(date + "T00:00:00Z");
  const w = "일월화수목금토"[d.getUTCDay()];
  return `${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${w}요일`;
}

// "11월 27일 (금)"
export function koreanDate(date: string) {
  const d = new Date(date + "T00:00:00Z");
  const w = "일월화수목금토"[d.getUTCDay()];
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 (${w})`;
}
