import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/**
 * 네이티브 전용 패키지는 동적 import로만 부른다. 정적 import 하나면 Capacitor 런타임이
 * 메인 청크에 실려 웹 사용자 전원이 내려받는다(GA4의 `Capacitor.getPlatform()` 한 줄이
 * 그랬다). 번들 크기 예산(`npm run size`)은 총합만 재서 이것을 못 잡는다.
 * 플랫폼 판정은 네이티브가 주입하는 `window.Capacitor`를 읽는다(backGuard.ts).
 */
const src = path.resolve(process.cwd(), 'src');
const files = fs
  .readdirSync(src, { recursive: true, encoding: 'utf8' })
  .filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f));

describe('번들 계약', () => {
  it('@capacitor/* 는 정적으로 import하지 않는다', () => {
    expect(files.length).toBeGreaterThan(20);
    const hits = files.filter((f) =>
      /^import\s+(?!type\s)[^;]*?['"]@capacitor\//m.test(fs.readFileSync(path.join(src, f), 'utf8')),
    );
    expect(hits).toEqual([]);
  });
});
