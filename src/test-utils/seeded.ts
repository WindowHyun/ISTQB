// mulberry32 — 짧고 분포가 좋은 시드 PRNG. 시드가 같으면 항상 같은 수열이 나온다.
// 추첨 유닛은 `vi.spyOn(Math, 'random').mockImplementation(seeded(n))`으로 결정적으로 만든다.
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
