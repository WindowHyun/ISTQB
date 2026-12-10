// 문항 데이터 정본(www/data)을 읽는 유닛 공용 헬퍼. public/data는 sync-assets가 만드는
// 사본(비커밋)이라 동기화 여부와 무관하게 정본을 검사한다.
import fs from 'node:fs';
import path from 'node:path';

const dataRoot = path.resolve(process.cwd(), 'www/data');

export const readData = (rel: string) =>
  JSON.parse(fs.readFileSync(path.join(dataRoot, rel.replace(/^\.\//, '')), 'utf8'));

export interface SetEntry { id: string; certification: string; title: string; path: string }

export const dataIndex = readData('index.json') as { sets: SetEntry[]; duplicateGroups: string[][] };

/** 전 세트를 문항과 함께 읽는다. */
export function loadSets<Q>(): { set: SetEntry; questions: Q[] }[] {
  return dataIndex.sets.map((set) => ({ set, questions: readData(set.path).questions as Q[] }));
}

/** 전 문항에서 사용자에게 보이는 문자열(지문·해설의 중첩 블록과 보기)을 모은다. */
export function visibleTexts(): { setId: string; number: number; text: string }[] {
  type Q = { number: number; stem?: unknown; explanation?: unknown; options?: { text?: string }[] };
  const out: { setId: string; number: number; text: string }[] = [];
  for (const { set, questions } of loadSets<Q>()) {
    for (const q of questions) {
      const push = (text: string) => out.push({ setId: set.id, number: q.number, text });
      const walk = (v: unknown): void => {
        if (v == null) return;
        if (typeof v === 'string') { push(v); return; }
        if (Array.isArray(v)) { v.forEach(walk); return; }
        if (typeof v === 'object') Object.values(v as Record<string, unknown>).forEach(walk);
      };
      walk(q.stem);
      walk(q.explanation);
      for (const o of q.options ?? []) if (typeof o.text === 'string') push(o.text);
    }
  }
  return out;
}
