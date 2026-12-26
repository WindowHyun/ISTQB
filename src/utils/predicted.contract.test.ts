import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { isQuestionCorrect, type AnswerPart } from './answer';

/**
 * 예상문제(자체 제작) 세트 계약.
 *
 * 기출 세트의 정답은 verify-pdf-data.py가 원본 PDF와 대조하지만 자체 제작 문항에는 원본이 없다.
 * 그 자리를 두 검사가 대신한다: 해설이 정답이라고 말하는 보기와 `answer`가 같은지 전수로 보고,
 * 계산·추적으로 답이 정해지는 문항은 지문의 조건에서 답을 **다시 계산해** 맞춘다.
 */

interface Block { type: string; text?: string; rows?: string[][] }
interface Q {
  id: string; type: string; stem: Block[]; options: { key: string; text: string }[];
  answer: string[]; acceptedAnswers?: string[]; answerParts?: AnswerPart[]; explanation: Block[];
}
const read = (rel: string) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'www/data', rel), 'utf8'));
const files = ['istqb/predicted-1.json', 'csts/csts-fl-predicted-1.json'];
const payloads = files.map(read) as { meta: { title: string; source: string }; questions: Q[] }[];
const all = payloads.flatMap((p) => p.questions);
const byId = new Map(all.map((q) => [q.id, q]));

const I = (n: number) => `ISTQB-FL-V4-P1-${String(n).padStart(3, '0')}`;
const C = (n: number) => `CSTS-FL-P1-${String(n).padStart(3, '0')}`;
const get = (id: string) => {
  const q = byId.get(id);
  if (!q) throw new Error(`${id} 없음`);
  return q;
};
const answerText = (id: string) => {
  const q = get(id);
  return q.options.filter((o) => q.answer.includes(o.key)).map((o) => o.text).join(' | ');
};
/** 지문 표의 본문 행(머리글 제외). */
const tableOf = (id: string) => get(id).stem.find((b) => b.type === 'table')!.rows!.slice(1);

describe('예상문제 — 출처와 해설', () => {
  it.each(payloads.map((p) => [p.meta.title, p.meta.source]))('%s — 실제 출제 문항이 아님을 밝힌다', (title, source) => {
    expect(title).toContain('예상문제');
    expect(source).toContain('자체 제작');
  });

  it('선택형은 보기마다 해설이 있고, 해설의 정답 표시가 answer와 같다', () => {
    const broken: string[] = [];
    for (const q of all.filter((x) => x.type === 'multiple_choice')) {
      const marked = q.explanation.flatMap((b) => /^([a-e])\) 정답입니다\. \S/.exec(b.text ?? '')?.[1] ?? []);
      const wrong = q.explanation.flatMap((b) => /^([a-e])\) 정답이 아닙니다\. \S/.exec(b.text ?? '')?.[1] ?? []);
      const same = JSON.stringify(marked) === JSON.stringify([...q.answer].sort());
      const covered = [...marked, ...wrong].sort().join() === q.options.map((o) => o.key).join();
      if (!same || !covered) broken.push(q.id);
    }
    expect(broken).toEqual([]);
  });

  it('진위형·서답형에도 풀이 해설이 있다', () => {
    const empty = all.filter((q) => q.type !== 'multiple_choice' && (q.explanation[0]?.text ?? '').length < 15);
    expect(empty.map((q) => q.id)).toEqual([]);
  });
});

/** 경계값 분석 커버리지 항목 — 2-value는 경계값과 바깥 이웃, 3-value는 그 각각의 양쪽 이웃까지. */
const bva2 = (lo: number, hi: number) => [lo - 1, lo, hi, hi + 1];
const bva3 = (lo: number, hi: number) => [...new Set(bva2(lo, hi).flatMap((v) => [v - 1, v, v + 1]))];
const pct = (hit: number, total: number) => `${Math.round((hit / total) * 100)}%`;
const pert = (o: number, m: number, p: number) => (o + 4 * m + p) / 6;
const subsets = <T,>(xs: T[], k: number): T[][] =>
  k === 0 ? [[]] : xs.flatMap((x, i) => subsets(xs.slice(i + 1), k - 1).map((r) => [x, ...r]));
/** 조건을 만족하는 가장 작은 부분집합의 크기. */
const minSize = <T,>(xs: T[], ok: (s: T[]) => boolean) => {
  for (let k = 1; k <= xs.length; k += 1) if (subsets(xs, k).some(ok)) return k;
  throw new Error('해가 없다');
};
const bits = (n: number) => Array.from({ length: 2 ** n }, (_, i) => Array.from({ length: n }, (__, j) => (i >> j) & 1));
/** 보기에 적힌 숫자 쌍 — "(A=15, B=3), (A=2, B=5)" · "f(3, 2), f(-1, -2)". */
const pairsIn = (text: string) =>
  [...text.matchAll(/\((?:A=)?(-?\d+), (?:B=)?(-?\d+)\)/g)].map((m) => [Number(m[1]), Number(m[2])]);
/** 조건을 만족하는 보기가 정답 하나뿐인지 — 정답이 맞는 것만이 아니라 복수 정답이 없는 것까지 본다. */
const onlyAnswer = (id: string, ok: (text: string) => boolean) => {
  const q = get(id);
  expect(q.options.filter((o) => ok(o.text)).map((o) => o.key), id).toEqual(q.answer);
};

describe('예상문제 — 계산 문항의 정답을 다시 계산한다', () => {
  it('ISTQB 20 — Each Choice는 가장 많은 분할 수만큼 필요하다', () => {
    expect(answerText(I(20))).toBe(String(Math.max(5, 2)));
  });

  it('ISTQB 21 — 2-value·3-value 경계값 커버리지', () => {
    const tested = [10, 11, 50, 51];
    const cov = (items: number[]) => pct(items.filter((v) => tested.includes(v)).length, items.length);
    expect(answerText(I(21))).toBe(`${cov(bva2(10, 50))}, ${cov(bva3(10, 50))}`);
  });

  it('ISTQB 22 — 결정 테이블 커버리지', () => {
    // [회원, 연체, 예약] — 지문의 TC1~TC4
    const tcs = [[0, 0, 0], [1, 1, 1], [0, 1, 1], [1, 0, 0]];
    const rows = tableOf(I(22)).slice(0, 3);
    const rules = [1, 2, 3, 4].map((c) => rows.map((r) => r[c]));
    const hit = rules.filter((rule) => tcs.some((tc) =>
      rule.every((v, i) => v === '-' || (v === '예') === Boolean(tc[i]))));
    expect(answerText(I(22))).toBe(pct(hit.length, rules.length));
  });

  it('ISTQB 23 — 모든 유효 전이를 덮는 최소 테스트 케이스 수', () => {
    const edges = tableOf(I(23));
    // 시작 상태에서 갈 수 있는 경로가 덮는 전이 집합을 모은다(길이 상한은 모든 순환을 돌기에 충분하다).
    const covers = new Set<number>();
    const walk = (state: string, mask: number, depth: number) => {
      covers.add(mask);
      if (depth === 0) return;
      edges.forEach(([from, , to], i) => { if (from === state) walk(to, mask | (1 << i), depth - 1); });
    };
    walk('작성 중', 0, 10);
    const full = 2 ** edges.length - 1;
    expect(answerText(I(23))).toBe(String(minSize([...covers], (s) => s.reduce((a, b) => a | b, 0) === full)));
  });

  it('ISTQB 24 — 100% 구문 커버리지를 달성하는 보기는 정답뿐이다', () => {
    onlyAnswer(I(24), (text) => {
      const seen = new Set<string>();
      const pairs = pairsIn(text);
      expect(pairs).toHaveLength(2);
      for (const [a, b] of pairs) {
        const c = a > b ? a - b : b;
        seen.add(a > b ? 'then' : 'else');
        if (c > 10) seen.add('large');
      }
      return seen.size === 3;
    });
  });

  it('ISTQB 32 · CSTS 69 — 3점 추정', () => {
    expect(answerText(I(32))).toBe(`E = ${pert(6, 9, 18)}, SD = ${(18 - 6) / 6}`);
    expect(get(C(69)).answer).toEqual([`${pert(5, 8, 17)}일`]);
  });

  it('ISTQB 33 — 의존 관계를 지키면서 우선순위가 높은 것부터', () => {
    const rows = tableOf(I(33)).map(([id, prio, dep]) => ({ id, prio: Number(prio), dep }));
    const order: string[] = [];
    const run = (id: string) => {
      if (order.includes(id)) return;
      const { dep } = rows.find((r) => r.id === id)!;
      if (dep !== '없음') run(dep);
      order.push(id);
    };
    [...rows].sort((a, b) => a.prio - b.prio).forEach((r) => run(r.id));
    expect(answerText(I(33))).toBe(order.join(', '));
  });

  it('ISTQB 35 · CSTS 38 · CSTS 42 — 리스크 수준·위험 노출도·결함 밀도의 순위', () => {
    const rank = (id: string, score: (r: string[]) => number) => {
      const scored = tableOf(id).map((r) => ({ name: r[0], s: score(r) })).sort((a, b) => b.s - a.s);
      expect(new Set(scored.map((x) => x.s)).size, '동점이면 답이 하나로 정해지지 않는다(정답 자리 제외)').toBeGreaterThan(1);
      expect(scored[0].s).toBeGreaterThan(scored[1].s);
      return scored.map((x) => x.name);
    };
    expect(rank(I(35), (r) => Number(r[1]) * Number(r[2]))[0]).toMatch(new RegExp(`^${answerText(I(35))}:`));
    expect(answerText(C(38))).toBe(rank(C(38), (r) => parseInt(r[1], 10) * Number(r[2])).join(' - '));
    expect(answerText(C(42))).toBe(rank(C(42), (r) => Number(r[2]) / Number(r[1]))[0]);
  });

  it('CSTS 22 — 모든 동등 클래스를 덮는 보기는 정답뿐이다', () => {
    const cls = (v: number) => (v < 0 ? 0 : v < 60 ? 1 : v <= 100 ? 2 : 3);
    onlyAnswer(C(22), (text) => new Set((text.match(/-?\d+/g) ?? []).map((v) => cls(Number(v)))).size === 4);
  });

  it('CSTS 23 · 66 — 2-value 경계값', () => {
    expect(answerText(C(23))).toBe(bva2(5, 15).join(', '));
    const values = new Set([[0, 1], [10, 11], [20, 21]].flat());
    expect(get(C(66)).answerParts!.map((p) => p.answer[0])).toEqual(['4', String(values.size)]);
  });

  it('CSTS 24 · 26 · 36 — 결정표 규칙 수, 페어와이즈, Base choice', () => {
    expect(answerText(C(24))).toBe(`${3 * 2 * 2}개`);
    const pairsOf = (r: number[]) => [[0, 1], [0, 2], [1, 2]].map(([i, j]) => `${i}${j}${r[i]}${r[j]}`);
    expect(answerText(C(26))).toBe(`${minSize(bits(3), (s) => new Set(s.flatMap(pairsOf)).size === 12)}개`);
    expect(answerText(C(36))).toBe(`${1 + [3, 2, 4].reduce((n, v) => n + v - 1, 0)}개`);
  });

  it('CSTS 25 — 이벤트 순서가 실행한 유효 전이 비율', () => {
    const edges = tableOf(C(25));
    let state = '대기';
    const seen = new Set<number>();
    for (const ev of ['카드 삽입', '비밀번호 오류', '비밀번호 일치', '출금 완료', '카드 삽입', '취소']) {
      const i = edges.findIndex(([from, e]) => from === state && e === ev);
      expect(i, `${state}에서 ${ev}`).toBeGreaterThanOrEqual(0);
      seen.add(i);
      state = edges[i][2];
    }
    expect(answerText(C(25))).toBe(pct(seen.size, edges.length));
  });

  it('CSTS 27 — 100% 결정 커버리지를 만족하는 보기는 정답뿐이다', () => {
    onlyAnswer(C(27), (text) => {
      const pairs = pairsIn(text);
      expect(pairs).toHaveLength(2);
      return new Set(pairs.flatMap(([a, b]) => [`a${a > 0}`, `b${b > 0}`])).size === 4;
    });
  });

  it('CSTS 28 — MC/DC 최소 테스트 케이스 수', () => {
    const f = ([a, b, c]: number[]) => Boolean(a && (b || c));
    const independent = (s: number[][], i: number) => s.some((x) => s.some((y) =>
      f(x) !== f(y) && x.every((v, j) => (j === i ? v !== y[j] : v === y[j]))));
    expect(answerText(C(28))).toBe(`${minSize(bits(3), (s) => [0, 1, 2].every((i) => independent(s, i)))}개`);
  });

  it('CSTS 29 · 30 — 조건/결정 커버리지, 순환 복잡도', () => {
    const tests = [[1, -1], [-1, 1]];
    const cond = new Set(tests.flatMap(([x, y]) => [`x${x > 0}`, `y${y > 0}`])).size;
    const dec = new Set(tests.map(([x, y]) => x > 0 && y > 0)).size;
    expect(answerText(C(29))).toBe(`조건 커버리지 ${pct(cond, 4)}, 결정 커버리지 ${pct(dec, 2)}`);
    expect(answerText(C(30))).toBe(String(11 - 9 + 2));
  });

  it('CSTS 64 · 65 · 67 · 68 — 스텁 수, 결함 제거 효율, 결정 커버리지, 무효 전이', () => {
    expect(get(C(64)).answer).toEqual([`${['M2', 'M3', 'M4'].length}개`]);
    expect(get(C(65)).answer).toEqual([pct(24, 24 + 6)]);
    const outcomes = (s: number) => [90, 80, 70].slice(0, s >= 90 ? 1 : s >= 80 ? 2 : 3).map((t) => `${t}${s >= t}`);
    expect(get(C(67)).answer).toEqual([
      `${minSize([95, 85, 75, 60], (s) => new Set(s.flatMap(outcomes)).size === 6)}개`]);
    expect(get(C(68)).answer).toEqual([`${3 * 4 - 5}개`]);
  });
});

describe('예상문제 — 서답형 채점', () => {
  it.each([[61, '이식성'], [62, '살충제 역설'], [63, 'smoke testing'], [64, '3'], [65, '80'], [70, 'test basis']])(
    'CSTS %i — "%s"를 정답으로 인정한다', (n, input) => {
      const q = get(C(n));
      expect(isQuestionCorrect(q.answer, [input], q.type, q.answerParts, q.acceptedAnswers)).toBe(true);
    });

  it('비슷하지만 다른 개념은 인정하지 않는다', () => {
    for (const [n, wrong] of [[61, '호환성'], [63, '회귀 테스트'], [64, '6개'], [70, '테스트 케이스']] as const) {
      const q = get(C(n));
      expect(isQuestionCorrect(q.answer, [wrong], q.type, q.answerParts, q.acceptedAnswers), `${n}: ${wrong}`).toBe(false);
    }
  });
});
