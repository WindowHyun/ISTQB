import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/**
 * 본문 한글의 줄바꿈 규칙.
 *
 * `word-break`의 기본값(normal)이면 한글은 글자 사이 어디서든 꺾인다. 폰 폭(320~390px)에서 지문·보기가
 * "요|구사항은"·"점|수대로"처럼 낱말 중간에서 끊겨 읽기 어려웠다(표 셀 `.data-table`만 keep-all이었다).
 * 어절 단위(`keep-all`)로 꺾되, 긴 영문·식별자·URL이 칸을 넘지 않게 `overflow-wrap: break-word`를 함께 둔다.
 * `anywhere`는 안 된다 — 최소 폭 계산까지 줄여서 지문 안의 표가 좁은 화면에서 스크롤 대신 글자 단위로 구겨진다
 * (e2e/react-figures '좁은 화면에서 넘치는 표에만 스크롤 안내…'가 잡았다).
 * 코드 블록은 줄을 그대로 지키므로 본문 규칙을 물려받지 않아야 한다.
 */
function declarationsOf(css: string, selector: string): string {
  // 주석을 걷어 낸 뒤, 선택자 목록에 `selector`가 든 첫 규칙의 본문을 돌려준다.
  const bare = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of bare.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selectors = m[1].split(',').map((s) => s.trim());
    if (selectors.includes(selector)) return m[2];
  }
  return '';
}

describe('본문 줄바꿈 (globals.css)', () => {
  const css = fs.readFileSync(path.resolve(process.cwd(), 'src/styles/globals.css'), 'utf8');

  it.each(['.question-stem', '.option-text', '.feedback-body'])(
    '%s는 어절 단위로 줄바꿈하고 긴 토큰은 칸 안에서 꺾는다',
    (selector) => {
      const body = declarationsOf(css, selector);
      expect(body, `${selector} 규칙을 찾지 못했다`).not.toBe('');
      expect(body).toMatch(/word-break:\s*keep-all/);
      expect(body).toMatch(/overflow-wrap:\s*break-word/);
      expect(body, 'anywhere는 지문 속 표의 최소 폭을 줄여 가로 스크롤을 없앤다').not.toMatch(/overflow-wrap:\s*anywhere/);
    },
  );

  it('코드 블록은 본문의 줄바꿈 규칙을 물려받지 않는다', () => {
    const body = declarationsOf(css, '.code-block');
    expect(body).toMatch(/white-space:\s*pre/);
    expect(body).toMatch(/word-break:\s*normal/);
    expect(body).toMatch(/overflow-wrap:\s*normal/);
  });

  it('규칙 탐색기가 선택자 목록에서 정확한 선택자만 고른다', () => {
    const sample = '.a, .b { color: red; }\n.ab { word-break: keep-all; }';
    expect(declarationsOf(sample, '.b')).toContain('color: red');
    expect(declarationsOf(sample, '.a')).toContain('color: red');
    expect(declarationsOf(sample, '.c')).toBe('');
  });
});
