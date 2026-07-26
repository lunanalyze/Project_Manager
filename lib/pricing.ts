import { TokenTotals } from "./types";

// ⚠️ 추정용 단가 (USD / 100만 토큰). 실제 청구액과 다를 수 있으니
// 본인 요금제에 맞게 수정하세요. cacheRead 는 대개 input 의 10%,
// cacheCreation(5m write) 은 input 의 1.25% 가산 수준으로 잡습니다.
export interface Rate {
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
}

const DEFAULT: Rate = {
  input: 3,
  output: 15,
  cacheRead: 0.3,
  cacheWrite: 3.75,
};

// 모델 id 접두사 매칭
const RATES: Array<[RegExp, Rate]> = [
  [/opus/i, { input: 15, output: 75, cacheRead: 1.5, cacheWrite: 18.75 }],
  [/sonnet/i, { input: 3, output: 15, cacheRead: 0.3, cacheWrite: 3.75 }],
  [/haiku/i, { input: 0.8, output: 4, cacheRead: 0.08, cacheWrite: 1 }],
  [/fable/i, { input: 3, output: 15, cacheRead: 0.3, cacheWrite: 3.75 }],
];

export function rateForModel(model: string | null | undefined): Rate {
  if (!model) return DEFAULT;
  for (const [re, r] of RATES) if (re.test(model)) return r;
  return DEFAULT;
}

/** 단일 모델 토큰 묶음의 추정 비용(USD) */
export function estimateCost(t: TokenTotals, model: string | null): number {
  const r = rateForModel(model);
  return (
    (t.input * r.input +
      t.output * r.output +
      t.cacheRead * r.cacheRead +
      t.cacheCreation * r.cacheWrite) /
    1_000_000
  );
}
