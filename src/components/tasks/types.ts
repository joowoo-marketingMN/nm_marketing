// 화면(브라우저)에서 쓰는 업무 데이터 모양
export type TaskItem = {
  id: number;
  title: string;
  memo: string;
  assignee_id: number | null;
  due_date: string | null;
  priority: "high" | "normal" | "low";
  status: "todo" | "doing" | "done";
};

export type Member = { id: number; name: string; color: string };

export const STATUS_LABEL = { todo: "할 일", doing: "진행 중", done: "완료" } as const;
export const PRIORITY_LABEL = { high: "높음 (긴급)", normal: "보통", low: "낮음" } as const;
