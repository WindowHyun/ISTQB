import { test, expect } from "./fixtures";
import { gotoQuestion, modeBtn, openProduct, openSet } from "./helpers";

// 화면 계약 — 눌러지고 동작해서 기능 검사는 통과하지만, 보이는 모양이 틀리는 결함들.
test.describe("UI 계약: 모바일", () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });

  test("서답형: '정답 확인'은 44px 이상이고, 키보드 엔터로도 확인된다", async ({ page }) => {
    // 문항 팔레트는 데스크톱 폭에만 있다 — 이동한 뒤에 폰 폭으로 줄인다.
    await page.setViewportSize({ width: 1280, height: 800 });
    await openSet(page, "CSTS", "CSTS-EL-2018");
    await gotoQuestion(page, 18);
    await page.setViewportSize({ width: 360, height: 740 });
    const check = page.getByRole("button", { name: "정답 확인" });
    expect((await check.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await page.locator(".short-answer-input").fill("테스트 실행");
    await page.locator(".short-answer-input").press("Enter");
    await expect(page.locator("#feedback")).toBeVisible();
  });

  test("게이트는 안전영역만큼 위를 비운다", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => document.documentElement.style.setProperty("--safe-top", "60px"));
    const box = await page.locator(".product-gate-inner").boundingBox();
    expect(box!.y).toBeGreaterThanOrEqual(60);
  });

  test("게이트와 풀이 화면에 main과 h1이 하나씩 있다", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("main")).toHaveCount(1);
    await openProduct(page, "ISTQB");
    await expect(page.getByRole("main")).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  });
});

test.describe("UI 계약: 색", () => {
  test("틀린 보기에 마우스를 올려도 오답 색이 유지된다", async ({ page }) => {
    await openProduct(page, "ISTQB");
    await modeBtn(page, "연습").click();
    // 샘플문제 A 1번의 정답은 C — A는 오답이다.
    const wrong = page.locator("#options .option").first();
    await wrong.click();
    await expect(wrong).toHaveClass(/wrong/);
    await wrong.hover();
    // 색 전환(transition)이 끝난 뒤의 값을 읽는다.
    const border = await wrong.evaluate(async (e) => {
      await Promise.all(e.getAnimations().map((a) => a.finished));
      return getComputedStyle(e).borderTopColor;
    });
    expect(border, "hover가 오답 테두리(--danger)를 덮었다").toBe("rgb(200, 30, 30)");
  });

  test("다크 모드의 위험 버튼은 흰 글자 대비 4.5:1을 넘는다", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await openProduct(page, "ISTQB");
    await modeBtn(page, "시험").click();
    await page.getByRole("button", { name: "시험 시작" }).click();
    await page.getByRole("button", { name: /응시 포기/ }).click();
    const ratio = await page.locator(".confirm-actions button.danger").evaluate((e) => {
      const lum = (css: string) => {
        const [r, g, b] = css.match(/\d+/g)!.slice(0, 3).map((v) => {
          const c = Number(v) / 255;
          return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const s = getComputedStyle(e);
      const [hi, lo] = [lum(s.color), lum(s.backgroundColor)].sort((a, b) => b - a);
      return (hi + 0.05) / (lo + 0.05);
    });
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });
});
