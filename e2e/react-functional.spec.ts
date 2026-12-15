import { test, expect } from "./fixtures";
import { enterExam, modeBtn, openProduct, submitGrade } from "./helpers";

// 핵심 흐름 스모크 — 게이트 → 연습 → 시험 채점 → 오답 노트. 기능별 상세는 각 도메인 스펙이 본다.

test("게이트 → ISTQB 워크스페이스 렌더", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "ISTQB" })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole("button", { name: "CSTS" })).toBeVisible();
  await page.getByRole("button", { name: "ISTQB" }).click();
  await expect(page.locator("#questionStem")).toBeVisible({ timeout: 20_000 });
  await expect(page.locator("#options .option").first()).toBeVisible();
  // 새 버전이 없으면 PWA 업데이트 배너가 뜨지 않는다(react-pwa에서 흡수).
  await expect(page.getByTestId("update-prompt")).toHaveCount(0);
});

test("연습: 선택 시 즉시 피드백 + 다음 문항 누수 없음", async ({ page }) => {
  await openProduct(page, "ISTQB");
  await modeBtn(page, "연습").click();
  await page.locator("#options .option").first().click();
  await expect(page.locator("#feedback")).toBeVisible({ timeout: 5_000 });
  await page.getByRole("button", { name: "다음 문제" }).click();
  await expect(page.locator("#questionStem")).toBeVisible();
  await expect(page.locator("#feedback")).toHaveCount(0);
});

test("시험: 채점 전 피드백 없음 → 채점 → 점수/공개 + 오답노트", async ({ page }) => {
  await openProduct(page, "ISTQB");
  await enterExam(page);
  await page.locator("#options .option").first().click();
  await expect(page.locator("#feedback")).toHaveCount(0);
  await submitGrade(page);
  await expect(page.getByTestId("score")).toContainText("점수", { timeout: 8_000 });
  await expect(page.locator("#feedback").first()).toBeVisible();
  // 채점 시 자동으로 뜨는 결과 요약 모달을 닫는다.
  await page.getByTestId("result-summary").getByRole("button", { name: "닫기" }).click();
  await page.getByRole("button", { name: "오답 노트" }).click();
  await expect(page.getByTestId("wrong-note")).toBeVisible({ timeout: 5_000 });
});
