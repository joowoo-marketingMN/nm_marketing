import Image from "next/image";

// wiseMate 캐릭터. 상황별로 다른 표정을 써요.
//   hello    : 카드 들고 인사   → 로그인 화면
//   laptop   : 노트북 하는 중   → 대시보드 인사말 옆
//   trophy   : 트로피           → 오늘 할 일을 모두 끝냈을 때
//   calendar : 달력 들고 놀람   → 비어 있는 화면 안내
const CHARACTERS = {
  hello: "인사하는 wiseMate",
  laptop: "노트북으로 일하는 wiseMate",
  trophy: "트로피를 든 wiseMate",
  calendar: "달력을 든 wiseMate",
} as const;

export type CharacterName = keyof typeof CHARACTERS;

export default function Character({
  name,
  size = 64,
  className = "",
}: {
  name: CharacterName;
  size?: number;
  className?: string;
}) {
  return (
    // 원본 이미지는 가로로 넓고 흰 배경이라, 가운데 정사각형만 보여주고
    // mix-blend-multiply 로 흰 배경이 화면 배경색에 자연스럽게 섞이게 해요.
    <span className={`relative inline-block shrink-0 ${className}`} style={{ width: size, height: size }}>
      <Image
        src={`/characters/${name}.webp`}
        alt={CHARACTERS[name]}
        fill
        sizes={`${size * 2}px`}
        className="object-cover mix-blend-multiply"
      />
    </span>
  );
}
