import { test, expect, type Page } from "./fixtures";
import {
  completeAttempt,
  enterExam,
  enterMiniTestMobile,
  gotoQuestionMobile,
  isReddish,
  openProduct,
  openQuestionList,
  openSet,
  settle,
  submitGrade,
  waitForList,
} from "./helpers";

// 채점 1회를 마친 상태 — 오답 노트 배지와 챕터 통계가 생긴다.
async function gradeOnceMobile(page: Page) {
  await openSet(page, "ISTQB", "ISTQB-FL-V4-A");
  await completeAttempt(page, { mobile: true });
}

// 위 상태에서 학습 통계를 연다(통계 버튼도 드로어 안에 있다).
async function openStatsAfterGrading(page: Page) {
  await gradeOnceMobile(page);
  await page.getByTestId("drawer-open").click();
  await page.getByTestId("stats-open").click();
  await expect(page.getByTestId("chapter-minitest-btn").first()).toBeVisible();
}

/**
 * 상태 줄(모드 칩·위치·시간·오답 노트)의 칸 상자. `content`를 주면 그 내용으로 덮어 **같은 틱에서** 재고 곧바로 되돌린다 —
 * 시계는 매초 다시 그려지므로 덮어쓰기와 측정을 나누면 되돌아가고, 되돌리지 않으면 값이 같아 다시 그려지지 않는
 * 칸(배지)에 덮어쓴 값이 남아 다음 '실제 내용' 측정을 오염시킨다.
 */
type StatusContent = { chip?: string; time?: string; badge?: string };
async function measureStatusRow(page: Page, content: StatusContent = {}) {
  return page.evaluate((c) => {
    const el = (sel: string) => document.querySelector<HTMLElement>(sel)!;
    const restore: Array<() => void> = [];
    const put = (node: Node, text: string | undefined) => {
      if (!text) return;
      const prev = node.textContent;
      node.textContent = text;
      restore.push(() => { node.textContent = prev; });
    };
    put(el(".mtb-chip"), c.chip);
    put(el(".mtb-time").lastChild!, c.time); // 시계 글자는 마지막 자식(앞의 sr-only는 스크린리더용 라벨)
    put(el(".mtb-wrong b"), c.badge);
    const box = (sel: string) => {
      const r = el(sel).getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    };
    // 글자가 몇 줄에 걸쳐 그려졌나 — 상자 높이로는 못 센다(오답 노트 칩은 min-height 44px라 글자가 두 줄이 돼도 44px 그대로다).
    // 스크린리더 전용 글자(.sr-only)와 배지(b)는 뺀다.
    const lines = (sel: string) => {
      const tops = new Set<number>();
      const walker = document.createTreeWalker(el(sel), NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!n.textContent!.trim() || n.parentElement!.closest(".sr-only, b")) continue;
        const range = document.createRange();
        range.selectNodeContents(n);
        for (const r of range.getClientRects()) if (r.width > 0) tops.add(Math.round(r.top));
      }
      return tops.size;
    };
    const measured = {
      cells: { 모드: box(".mtb-chip"), 위치: box(".mtb-pos"), 시간: box(".mtb-time"), 오답노트: box(".mtb-wrong") },
      lines: { 모드: lines(".mtb-chip"), 위치: lines(".mtb-pos"), 시간: lines(".mtb-time"), 오답노트: lines(".mtb-wrong") },
      overflow: document.documentElement.scrollWidth - window.innerWidth,
    };
    restore.forEach((undo) => undo());
    return measured;
  }, content);
}
type StatusRow = Awaited<ReturnType<typeof measureStatusRow>>;

/** 계약은 '한 줄'이 아니라 '잘리지 않음'이다 — 칸이 모자라면 오답 노트가 다음 줄로 내려가도 된다. */
function expectStatusRowIntact(m: StatusRow, width: number, label: string) {
  // 글자가 꺾이지 않는다('시/험'·'1 / 40'·'오답 노/트') — 상자 높이가 아니라 글자가 그려진 줄 수로 센다.
  // 오답 노트 칩은 min-height 44px라 글자가 두 줄이 돼도 높이가 그대로여서 높이로는 못 잡는다.
  for (const [name, n] of Object.entries(m.lines)) expect(n, `${label}: ${name}의 글자가 ${n}줄로 꺾였다`).toBe(1);
  // 좌우 16px 여백 안에 든다 — 파고들면 ☰와 오른쪽 끝이 어긋나고, 더 나가면 화면 끝에 붙어 잘린다.
  for (const [name, b] of Object.entries(m.cells)) {
    expect(b.x, `${label}: ${name}이 왼쪽 여백을 넘었다 ${JSON.stringify(b)}`).toBeGreaterThanOrEqual(16 - 1);
    expect(b.x + b.w, `${label}: ${name}이 오른쪽 여백을 넘었다 ${JSON.stringify(b)}`).toBeLessThanOrEqual(width - 16 + 1);
  }
  expect(m.overflow, `${label}: 페이지가 가로로 넘친다`).toBeLessThanOrEqual(0);
  // 칸끼리 겹치지 않는다.
  const cells = Object.entries(m.cells);
  for (let i = 0; i < cells.length; i += 1) {
    for (let j = i + 1; j < cells.length; j += 1) {
      const [an, a] = cells[i];
      const [bn, b] = cells[j];
      const overlap = a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1;
      expect(overlap, `${label}: ${an}과 ${bn}이 겹친다`).toBe(false);
    }
  }
}

/** 네 칸이 같은 줄에 선다(세로 중심이 같다). */
function expectStatusRowOnOneLine(m: StatusRow, label: string) {
  const centers = Object.values(m.cells).map((b) => b.y + b.h / 2);
  expect(Math.max(...centers) - Math.min(...centers), `${label}: 네 칸이 한 줄에 서지 않는다 ${centers.map(Math.round)}`).toBeLessThanOrEqual(4);
}

// 엣지: 반응형(모바일 드로어·하단바·문항 목록·소형 뷰포트).
test.describe("엣지-반응형", () => {
  test.describe("모바일(375x812)", () => {
    test.use({ viewport: { width: 375, height: 812 } });

    test("모바일 상단바가 보인다", async ({ page }) => {
      await openProduct(page, "ISTQB");
      await expect(page.locator(".mobile-topbar")).toBeVisible();
    });

    test("인라인 팔레트는 모바일에서 숨겨진다", async ({ page }) => {
      await openSet(page, "ISTQB", "ISTQB-FL-V4-A");
      await expect(page.locator(".palette-block")).toBeHidden();
    });

    test("☰로 드로어가 열리고 백드롭으로 닫힌다", async ({ page }) => {
      await openSet(page, "ISTQB", "ISTQB-FL-V4-A");
      const shell = page.locator(".app-shell");
      await page.getByTestId("drawer-open").click();
      await expect(shell).toHaveAttribute("data-drawer", "open");
      await page.locator(".drawer-backdrop").click({ position: { x: 360, y: 400 } });
      await expect(shell).toHaveAttribute("data-drawer", "closed");
    });

    test("드로어는 Esc로 닫힌다", async ({ page }) => {
      await openSet(page, "ISTQB", "ISTQB-FL-V4-A");
      await page.getByTestId("drawer-open").click();
      await expect(page.locator(".app-shell")).toHaveAttribute("data-drawer", "open");
      await page.keyboard.press("Escape");
      await expect(page.locator(".app-shell")).toHaveAttribute("data-drawer", "closed");
    });
    test("하단 바의 '문항 목록'으로 문항을 옮긴다", async ({ page }) => {
      await openSet(page, "ISTQB", "ISTQB-FL-V4-A");
      const sheet = await openQuestionList(page);
      await sheet.locator("button", { hasText: /^4$/ }).click();
      await expect(sheet).toHaveCount(0); // 고르면 시트가 닫힌다
      await expect(page.getByTestId("question-list-open")).toContainText("4 /");
    });
    test("드로어에서 학습 통계가 열린다", async ({ page }) => {
      await openSet(page, "ISTQB", "ISTQB-FL-V4-A");
      await page.getByTestId("drawer-open").click();
      await page.getByTestId("stats-open").click();
      await expect(page.getByTestId("stats-dashboard")).toBeVisible({ timeout: 5_000 });
    });

    test("제품 선택 게이트가 모바일에서 표시된다", async ({ page }) => {
      await page.goto("/");
      await expect(page.getByRole("button", { name: "ISTQB" })).toBeVisible({ timeout: 15_000 });
      await expect(page.getByRole("button", { name: "CSTS" })).toBeVisible();
    });

    test("드로어의 채점하기는 드로어를 닫고 확인 팝업을 맨 위로 띄운다", async ({ page }) => {
      await openSet(page, "ISTQB", "ISTQB-FL-V4-A");
      await page.getByTestId("drawer-open").click();
      await enterExam(page); // 모드 변경으로 드로어가 닫힘
      await page.getByTestId("drawer-open").click();
      await page.getByTestId("grade-button").click();
      // 드로어가 닫혀 뒤의 모드/세트 컨트롤을 더 조작할 수 없다.
      await expect(page.locator(".app-shell")).toHaveAttribute("data-drawer", "closed");
      const modal = page.getByTestId("confirm-grade-modal");
      await expect(modal).toBeVisible();
      // 팝업이 최상단이라 버튼 조작이 가능하다(z-index 회귀 방지).
      await page.getByRole("button", { name: "계속 풀기" }).click();
      await expect(modal).toHaveCount(0);
    });

    test("라이트박스 이미지가 화면 폭 안에 온전히 들어온다(오른쪽 잘림 방지)", async ({ page }) => {
      await openSet(page, "CSTS", "CSTS-FL-2402");
      // 그림 문항(9번)으로 이동 — 모바일은 문항 목록 시트 사용.
      await gotoQuestionMobile(page, 9);
      await page.locator("#questionFigure img, #questionStem img").first().click();
      const img = page.locator(".figure-lightbox-img");
      await expect(img).toBeVisible();
      const box = await img.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(375 + 1); // 뷰포트 폭(375) 안(±1px 반올림 여유)
    });

    test("통계 챕터 행의 연습·미니 시험 버튼이 한 줄로 렌더된다(세로 꺾임 회귀)", async ({ page }) => {
      await openStatsAfterGrading(page); // 채점 1회로 챕터 통계를 만든다
      const mini = page.getByTestId("chapter-minitest-btn").first();
      // 세로로 꺾이면('미/니/시/험') 높이가 4줄(≥60px)이 된다 — 한 줄이면 터치 타깃 높이(44px).
      const box = await mini.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.height).toBeLessThan(45);
      const prac = await page.getByTestId("chapter-practice-btn").first().boundingBox();
      expect(prac!.height).toBeLessThan(45);
    });

    // 위 검사는 높이만 본다 — 버튼이 한 줄에 서지 않아도, 브라우저 기본 모양이어도 통과한다. 실제로 '미니 시험'은
    // 모바일 그리드(3칸)에 자식이 4개라 혼자 아랫줄로 떨어졌고 CSS 규칙이 없어 기본 회색 버튼으로 나갔다.
    // 위치가 아니라 **규칙**을 잰다: 한 쌍은 같은 줄에 같은 크기로 서고, 터치 타깃을 지키며, 행 밖으로 넘치지 않는다.
    test("통계 챕터 행의 연습·미니 시험은 같은 줄에 같은 크기로 서고 터치 타깃을 지킨다", async ({ page }) => {
      await openStatsAfterGrading(page);

      // 순위 행(4칸)과 표본 부족 행(막대 없는 3칸 변형) 둘 다 본다 — 3칸 변형은 그리드 칸 수와 자식 수가 어긋나
      // 버튼이 아랫줄로 떨어졌던 바로 그 자리다. ISTQB-FL-V4-A는 1회 응시로 두 그룹이 모두 생긴다(react-stats가 개수까지 못 박는다).
      // 없으면 건너뛰지 않고 실패한다 — 데이터가 바뀌어 조용히 검사가 사라지는 것을 막는다.
      for (const rowId of ["stats-chapter-row", "stats-lowsample-row"]) {
        const rows = page.getByTestId(rowId);
        await expect(rows.first(), `${rowId}가 없다 — 이 시나리오에서는 두 그룹이 모두 있어야 한다`).toBeVisible();

        const row = rows.first();
        const [r, p, m] = await Promise.all([
          row.boundingBox(),
          row.getByTestId("chapter-practice-btn").boundingBox(),
          row.getByTestId("chapter-minitest-btn").boundingBox(),
        ]);
        const where = `${rowId}: 행 ${JSON.stringify(r)} · 연습 ${JSON.stringify(p)} · 미니 시험 ${JSON.stringify(m)}`;
        expect(Math.abs(p!.y - m!.y), `서로 다른 줄에 있다 — ${where}`).toBeLessThanOrEqual(1);
        expect(Math.abs(p!.width - m!.width), `폭이 다르다 — ${where}`).toBeLessThanOrEqual(2);
        expect(Math.min(p!.height, m!.height), `터치 타깃 44px 미만 — ${where}`).toBeGreaterThanOrEqual(44);
        expect(Math.abs(p!.height - m!.height), `높이가 다르다 — ${where}`).toBeLessThanOrEqual(1);
        expect(m!.x + m!.width, `행 오른쪽으로 넘친다 — ${where}`).toBeLessThanOrEqual(r!.x + r!.width + 1);
        expect(p!.x, `행 왼쪽으로 넘친다 — ${where}`).toBeGreaterThanOrEqual(r!.x - 1);

        // 라벨이 한 줄이다 — 상자 높이는 min-height가 가려 두 줄 꺾임을 못 잡는다('미니 / 시험').
        for (const id of ["chapter-practice-btn", "chapter-minitest-btn"]) {
          const lines = await row.getByTestId(id).evaluate((e) => {
            const range = document.createRange();
            range.selectNodeContents(e);
            return new Set([...range.getClientRects()].map((x) => Math.round(x.top))).size;
          });
          expect(lines, `${rowId}: ${id}의 라벨이 ${lines}줄로 꺾였다`).toBe(1);
        }
      }

      // 브라우저 기본 버튼(모서리 각짐·회색 면)이 아니라 이 앱의 버튼이다 — 규칙이 아예 없던 결함의 직접 증거.
      // 값(8px)이 아니라 관계를 잰다: 같은 쌍인 '연습'과 같은 모양이어야 하고, 각진(0) 기본 모양이 아니어야 한다.
      const shape = (id: string) => page.getByTestId(id).first().evaluate((e) => {
        const s = getComputedStyle(e);
        return { radius: parseFloat(s.borderTopLeftRadius), font: s.fontSize, border: s.borderTopWidth };
      });
      const [practice, mini] = [await shape("chapter-practice-btn"), await shape("chapter-minitest-btn")];
      expect(mini.radius, "미니 시험이 기본 버튼 모양이다(CSS 규칙 없음)").toBeGreaterThan(0);
      expect(mini, "미니 시험이 연습과 다른 모양이다(한 쌍이 어긋났다)").toEqual(practice);

      // 약한 챕터는 정답률 숫자와 막대만 붉다 — 행 테두리·이름이 붉으면 목록 전체가 오류 화면처럼 읽힌다. 이 시나리오의 첫 행은 가장 약한 챕터다.
      const weakRow = page.getByTestId("stats-chapter-row").first();
      await expect(weakRow).toHaveClass(/weak/);
      const colors = await weakRow.evaluate((row) => {
        const css = (el: Element | null, prop: "color" | "borderTopColor" | "backgroundColor") => getComputedStyle(el!)[prop];
        return {
          border: css(row, "borderTopColor"),
          name: css(row.querySelector(".sc-name"), "color"),
          rate: css(row.querySelector(".sc-rate"), "color"),
          bar: css(row.querySelector(".sc-bar i"), "backgroundColor"),
        };
      });
      expect(isReddish(colors.border), `약한 챕터 행의 테두리가 붉다(${colors.border})`).toBe(false);
      expect(isReddish(colors.name), `약한 챕터 이름이 붉다(${colors.name})`).toBe(false);
      expect(isReddish(colors.rate), `약한 챕터의 정답률 숫자가 붉지 않다(${colors.rate})`).toBe(true);
      expect(isReddish(colors.bar), `약한 챕터의 막대가 붉지 않다(${colors.bar})`).toBe(true);
    });
    // react-layout에서 옮김
    test("모드 변경 시 드로어가 자동으로 닫힌다", async ({ page }) => {
      await openSet(page, "ISTQB", "ISTQB-FL-V4-A");
      await page.getByTestId("drawer-open").click();
      await enterExam(page);
      await expect(page.locator(".app-shell")).toHaveAttribute("data-drawer", "closed");
    });
    // react-responsive(구)에서 옮김 — 나머지는 이 파일과 중복
    test("하단 액션바 채점 흐름이 동작한다", async ({ page }) => {
      await openSet(page, "ISTQB", "ISTQB-FL-V4-A");
      // 모드 변경은 드로어에서
      await page.getByTestId("drawer-open").click();
      await enterExam(page);
      await page.locator("#options .option").first().click();
      await submitGrade(page, "grade-button-m");
      await expect(page.getByTestId("score")).toContainText("점수", { timeout: 8_000 });
    });

    test("드로어에서 설정 모달이 열리고 닫힌다", async ({ page }) => {
      await openProduct(page, "ISTQB");
      await page.getByTestId("drawer-open").click();
      await page.getByRole("button", { name: /설정/ }).click();
      const dialog = page.getByRole("dialog", { name: "설정" });
      await expect(dialog).toBeVisible();
      await dialog.getByRole("button", { name: "닫기" }).click();
      await expect(dialog).toHaveCount(0);
    });
  });

  test.describe("초소형(320x640)", () => {
    test.use({ viewport: { width: 320, height: 640 } });

    test("320px에서도 문항과 보기가 렌더된다", async ({ page }) => {
      await openSet(page, "ISTQB", "ISTQB-FL-V4-A");
      await expect(page.locator("#questionStem")).toBeVisible();
      await expect(page.locator("#options .option").first()).toBeVisible();
    });
  });

  // 상태 줄은 내용에 따라 폭이 크게 달라진다 — 모드 라벨('시험'→'미니 시험'), 시계('59:59'→'1:05:12': 연습은 경과 시간이
  // 한 시간을 넘길 수 있다), 오답 노트 배지(전 세트 오답의 총수라 세 자리가 된다). 한 조합만 재면 다른 조합에서 넘친다 —
  // 실제로 '시험'+두 자리 배지만 재서, 미니 시험에서 칩이 오른쪽 여백을 넘어 화면 끝에 붙는 결함이 이 검사를 통과했다.
  // 그래서 실제 흐름(시험 → 채점 → 미니 시험)으로 상태를 만든 뒤 가장 긴 내용을 같은 틱에 덮어 재고, 폭은 좁은 쪽
  // (320 · 344=접이식 폰 겉화면 · 360=가장 흔한 안드로이드)과 좁은 화면용 여백 축소(≤380px) 경계 바깥(390·412)까지 훑는다.
  // 계약은 '한 줄'이 아니라 '잘리지 않음'이다(칸이 모자라면 오답 노트가 다음 줄로 내려간다). 보통 내용만 한 줄을 약속한다.
  const WORST_CONTENT: StatusContent = { chip: "미니 시험", time: "1:05:12", badge: "126" };
  for (const width of [320, 344, 360, 375, 390, 412]) {
    test.describe(`상태 줄 ${width}px`, () => {
      test.use({ viewport: { width, height: 760 } });

      test("가장 긴 내용에서도 잘리거나 글자가 꺾이지 않고, 보통 내용은 한 줄에 선다", async ({ page }) => {
        await gradeOnceMobile(page); // 시험 → 채점: 실제 배지가 뜬다
        const exam = await measureStatusRow(page);
        expectStatusRowIntact(exam, width, "시험(실제 내용)");
        expectStatusRowOnOneLine(exam, "시험(실제 내용)");
        expectStatusRowIntact(await measureStatusRow(page, WORST_CONTENT), width, "최장 내용(미니 시험·1:05:12·배지 126)");

        // 미니 시험은 모드 라벨이 가장 길다 — 실제로 들어가 같은 규칙을 잰다.
        await enterMiniTestMobile(page);
        await expect(page.locator(".mtb-chip")).toHaveText("미니 시험");
        const mini = await measureStatusRow(page);
        expectStatusRowIntact(mini, width, "미니 시험(실제 내용)");
        // 미니 시험의 실제 내용은 360px부터 한 줄에 선다(좁은 쪽은 여유가 얇아 글꼴에 따라 접힐 수 있다 — 접혀도 위의 '잘리지 않음'은 지킨다).
        // 오답 노트 칩에 폭을 더하는 변경(아이콘 같은)을 보통 내용의 한 줄 검사만으로는 못 잡는 폭이 있어서 둔다.
        if (width >= 360) expectStatusRowOnOneLine(mini, "미니 시험(실제 내용)");
        expectStatusRowIntact(await measureStatusRow(page, WORST_CONTENT), width, "미니 시험 + 최장 시계·배지");
      });
    });
  }

  test.describe("태블릿(768x1024)", () => {
    test.use({ viewport: { width: 768, height: 1024 } });

    test("태블릿에서 CSTS 문항이 렌더된다", async ({ page }) => {
      await openSet(page, "CSTS", "CSTS-FL-2402");
      await expect(page.locator("#questionStem")).toBeVisible();
      await expect(page.locator("#options .option").first()).toBeVisible();
    });

    test("태블릿에서도 채점 결과 모달이 표시된다", async ({ page }) => {
      // 768px은 ≤880(모바일 레이아웃) → 모드는 드로어에서, 채점은 하단바로.
      await openSet(page, "ISTQB", "ISTQB-FL-V4-A");
      await page.getByTestId("drawer-open").click();
      await enterExam(page);
      await page.locator("#options .option").first().click();
      await submitGrade(page, "grade-button-m");
      await expect(page.getByTestId("result-summary")).toBeVisible({ timeout: 8_000 });
    });

    // 터치 기기다 — 터치 타깃 44px은 폰 폭(≤640px)만이 아니라 모바일 레이아웃 전체(≤880px)의 약속이다.
    // 통계 행의 버튼 크기 규칙이 640px 블록에만 있으면 세로 태블릿(641~880px)은 데스크톱용 32px 버튼을 받는다.
    test("통계 챕터 행의 연습·미니 시험도 터치 타깃 44px을 지킨다", async ({ page }) => {
      await openStatsAfterGrading(page);
      for (const id of ["chapter-practice-btn", "chapter-minitest-btn"]) {
        const box = await page.getByTestId(id).first().boundingBox();
        expect(box!.height, `${id}: 터치 타깃 44px 미만 ${JSON.stringify(box)}`).toBeGreaterThanOrEqual(44);
      }
    });
  });
});

// ── 오답 보기 화면(모바일 레이아웃) ─────────────────────────────────────────
// 하단 바가 없는 화면이라 이동·출구가 문제 헤더의 버튼 줄뿐이다. 모바일에서 `.topbar-actions`를 통째로 숨기는
// 규칙이 여기에도 걸려 뒤로가기 버튼이 없는 iPhone 설치형 앱에서 나갈 길이 사라진 적이 있다.
async function openWrongView(page: Page) {
  await page.getByTestId("wrong-note-chip").click();
  // 노트는 마지막에 보던 세트의 오답 목록으로 다시 열린다 — 세트 목록이 뜰 때만 세트를 고른다.
  const setBtn = page.getByTestId("wrong-note-set-btn").first();
  const item = page.getByTestId("wrong-note-item-btn").first();
  await expect(setBtn.or(item)).toBeVisible();
  if (await setBtn.isVisible()) await setBtn.click();
  await item.click();
  await expect(page.getByTestId("wrong-view-screen")).toBeVisible();
}

for (const width of [320, 375, 768]) {
  test.describe(`오답 보기 ${width}px`, () => {
    test.use({ viewport: { width, height: 760 } });

    test("이동·출구 버튼이 보이고 44px 이상이며 실제로 돌아간다", async ({ page }) => {
      await gradeOnceMobile(page);
      await openWrongView(page);
      for (const id of ["wrong-note-prev", "wrong-note-next", "wrong-view-back", "wrong-view-close"]) {
        const btn = page.getByTestId(id);
        await expect(btn, `${id}가 보이지 않는다`).toBeVisible();
        const box = (await btn.boundingBox())!;
        expect(Math.min(box.width, box.height), `${id}: 터치 타깃 44px 미만`).toBeGreaterThanOrEqual(44);
        expect(box.x + box.width, `${id}: 화면 밖으로 넘친다`).toBeLessThanOrEqual(width);
      }
      await page.getByTestId("wrong-note-next").click();
      await expect(page.getByTestId("wrong-note-pos")).toContainText("2 /");
      await page.getByTestId("wrong-view-close").click();
      await expect(page.getByTestId("wrong-view-screen")).toHaveCount(0);
      await expect(page.locator(".mobile-actionbar")).toBeVisible();
    });
  });
}

test.describe("모바일 터치 타깃·채점 뒤 가독성(375x812)", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("오답 보기 중 모드를 누르면 풀이로 넘어간다 — 다른 모드든 지금 모드든", async ({ page }) => {
    await gradeOnceMobile(page);
    for (const step of ["시험→연습", "연습→연습"]) {
      await openWrongView(page);
      await page.getByTestId("drawer-open").click();
      await page.locator('.segmented button[data-mode="practice"]').click();
      await expect(page.getByTestId("wrong-view-screen"), step).toHaveCount(0);
      await waitForList(page, { mode: "practice" });
    }
  });

  test("채점 확인·결과 모달의 버튼이 44px 이상이다", async ({ page }) => {
    await openSet(page, "ISTQB", "ISTQB-FL-V4-A");
    await page.getByTestId("drawer-open").click();
    await enterExam(page);
    const expectTouchable = async (scope: string) => {
      const heights = await page.locator(`${scope} button`).evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
      expect(heights.length, `${scope}에 버튼이 없다`).toBeGreaterThan(0);
      expect(Math.min(...heights), `${scope}: 44px 미만`).toBeGreaterThanOrEqual(44);
    };
    await page.getByTestId("grade-button-m").click();
    await expect(page.getByTestId("confirm-grade")).toBeVisible();
    await expectTouchable(".confirm-actions");
    await page.getByTestId("confirm-grade").click();
    await expect(page.getByTestId("result-summary")).toBeVisible();
    await expectTouchable(".result-actions");
  });

  test("기록이 없는 통계·오답 노트는 시험 시작 화면으로 이어진다", async ({ page }) => {
    await openSet(page, "ISTQB", "ISTQB-FL-V4-A");
    for (const open of ["stats", "wrong-note"]) {
      if (open === "stats") {
        await page.getByTestId("drawer-open").click();
        await page.getByTestId("stats-open").click();
      } else {
        await page.getByTestId("wrong-note-chip").click();
      }
      const dialog = page.locator(".modal-panel");
      await expect(dialog, "없어진 '랜덤 모드'를 안내한다").not.toContainText("랜덤");
      const go = page.getByTestId("empty-exam-btn");
      expect((await go.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await go.click();
      await expect(dialog).toHaveCount(0);
      await expect(page.locator(".app-shell")).toHaveAttribute("data-drawer", "closed");
      await expect(page.getByTestId("exam-start-gate"), open).toBeVisible();
      // 다음 입구를 재기 전에 연습으로 돌아간다.
      await page.getByTestId("drawer-open").click();
      await page.locator('.segmented button[data-mode="practice"]').click();
      await waitForList(page, { mode: "practice" });
    }
  });

  test("통계 모달의 버튼이 44px 이상이다", async ({ page }) => {
    await openStatsAfterGrading(page);
    const dialog = page.getByRole("dialog").last();
    for (const target of [
      dialog.locator(".modal-close"),
      dialog.locator(".modal-header-actions > button:not(.modal-close)"),
    ]) {
      const box = (await target.boundingBox())!;
      expect(Math.min(box.width, box.height), `${await target.getAttribute("class")}: 44px 미만`).toBeGreaterThanOrEqual(44);
    }
    // 회차 삭제 ✕는 글자만 작고 누르는 자리가 넓다 — 상자가 아니라 중심에서 21px 떨어진 네 점이 그 버튼에 닿는지 본다.
    const del = page.getByTestId("round-delete-btn").first();
    await del.scrollIntoViewIfNeeded();
    const hits = await del.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const [x, y] = [r.x + r.width / 2, r.y + r.height / 2];
      return [[-21, 0], [21, 0], [0, -21], [0, 21]].map(([dx, dy]) => document.elementFromPoint(x + dx, y + dy) === el);
    });
    expect(hits, "회차 삭제 ✕의 누르는 자리가 44px보다 좁다").toEqual([true, true, true, true]);
  });

  // axe는 disabled 요소의 대비를 재지 않아, 잠긴 보기가 반투명해져도 자동 스캔은 통과한다.
  test("채점 뒤 잠긴 보기는 흐려지지 않는다", async ({ page }) => {
    await gradeOnceMobile(page);
    const options = page.locator("#options .option");
    await expect(options.first()).toBeDisabled();
    expect(await options.evaluateAll((els) => els.map((e) => getComputedStyle(e).opacity))).toEqual(["1", "1", "1", "1"]);
  });
});

// 결과 창의 버튼이 세 개일 때 '닫기'가 혼자 아랫줄로 접혀 화면 밖으로 잘렸다.
for (const width of [320, 360]) test.describe(`작은 폰(${width}x640)`, () => {
  test.use({ viewport: { width, height: 640 } });

  test("채점 결과의 버튼이 한 줄에 서고 스크롤 없이 온전히 보인다", async ({ page }) => {
    await openSet(page, "ISTQB", "ISTQB-FL-V4-A");
    await page.getByTestId("drawer-open").click();
    await enterExam(page);
    await page.locator("#options .option").first().click();
    await submitGrade(page, "grade-button-m");
    await expect(page.getByTestId("result-summary")).toBeVisible();
    await settle(page);
    const panel = (await page.locator(".modal-panel").boundingBox())!;
    const boxes = await page.locator(".result-actions button").evaluateAll((els) => els.map((e) => {
      const r = e.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom };
    }));
    expect(boxes.length).toBe(2);
    expect(boxes[0].top, "버튼이 두 줄로 접혔다").toBe(boxes[1].top);
    expect(boxes[0].bottom, "버튼이 창 아래로 잘렸다").toBeLessThanOrEqual(panel.y + panel.height);
  });
});

// 한국어는 기본값이 글자 사이 줄바꿈이라 '제한시/간'처럼 꺾인다. 어절 단위로 묶되(keep-all) 가장 긴 세트 제목에서도 넘치지 않는다.
test.describe("한글 줄바꿈(320x640)", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("안내문·제목은 어절 단위로 줄바꿈하고 가로로 넘치지 않는다", async ({ page }) => {
    await openSet(page, "CSTS", "CSTS-EL-SW-EXAMPLE"); // 제목이 가장 긴 세트
    // 한 단어(공백 없는 덩어리)가 두 줄에 걸쳤는지 글자 상자로 잰다. 덩어리가 칸보다 길면 꺾이는 것이 맞으므로 뺀다.
    const broken = (scope: string) => page.locator(scope).evaluate((root) => {
      const out: string[] = [];
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode as Text;
        const parent = node.parentElement!;
        if (!parent.getClientRects().length || parent.closest(".sr-only, select, table")) continue;
        for (const m of node.data.matchAll(/[가-힣]{2,8}/g)) {
          const range = document.createRange();
          range.setStart(node, m.index);
          range.setEnd(node, m.index + m[0].length);
          const tops = new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top)));
          if (tops.size > 1) out.push(m[0]);
        }
      }
      return out;
    });
    const overflow = (scope: string) => page.locator(scope).evaluate((e) => e.scrollWidth - e.clientWidth);

    await page.getByTestId("drawer-open").click();
    expect(await broken(".sidebar"), "드로어").toEqual([]);
    expect(await overflow(".sidebar")).toBeLessThanOrEqual(0);
    await page.locator('.segmented button[data-mode="exam"]').click();
    await expect(page.getByTestId("exam-start-gate")).toBeVisible();
    expect(await broken(".exam-gate"), "시험 시작 화면").toEqual([]);
    expect(await overflow(".exam-gate")).toBeLessThanOrEqual(0);
    await page.getByTestId("exam-start-btn").click();
    await page.getByTestId("grade-button-m").click();
    await expect(page.getByTestId("confirm-grade")).toBeVisible();
    expect(await broken(".modal-panel"), "채점 확인").toEqual([]);
    await page.getByTestId("confirm-grade").click();
    await expect(page.getByTestId("result-summary")).toBeVisible();
    expect(await broken(".modal-panel"), "채점 결과").toEqual([]);
    expect(await overflow(".modal-body")).toBeLessThanOrEqual(0);
  });
});
