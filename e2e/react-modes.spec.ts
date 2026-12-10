import { test, expect } from "./fixtures";
import { closeResult, completeAttempt, enterExam, enterMiniTest, modeBtn, openSet, submitGrade } from "./helpers";

// 엣지: 모드 전환(격리·리셋·잠금·빈 오답).
test.describe("엣지-모드", () => {
  test("연습과 시험의 답안은 양방향으로 격리된다", async ({ page }) => {
    await openSet(page, "ISTQB", "ISTQB-FL-V4-A");
    await page.locator("#options .option").first().click(); // 연습 1번
    await enterExam(page);
    await expect(page.locator("#progressText")).toHaveText("0 / 40"); // 연습 → 시험으로 새지 않음
    // 연습에서 안 푼 2번을 푼다 — 시험 답안이 연습으로 새면 돌아갔을 때 2 / 40이 된다.
    await page.locator("#nextBtn").click();
    await page.locator("#options .option").first().click();
    // 응시 중에는 모드 전환이 잠기므로 채점으로 시험을 끝낸 뒤 연습으로 이동한다.
    await submitGrade(page);
    await closeResult(page);
    await modeBtn(page, "연습").click();
    await expect(page.locator("#progressText")).toHaveText("1 / 40");
  });

  test("모드 전환 시 첫 문항으로 이동한다", async ({ page }) => {
    await openSet(page, "ISTQB", "ISTQB-FL-V4-A");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await enterExam(page);
    await expect(page.locator("#questionTitle")).toContainText("문제 1");
  });

  test("연습 모드에는 채점 버튼이 없다", async ({ page }) => {
    await openSet(page, "ISTQB", "ISTQB-FL-V4-A");
    await modeBtn(page, "연습").click();
    await expect(page.getByTestId("grade-button")).toHaveCount(0);
  });

  // 랜덤은 이제 챕터 미니 시험으로만 진입한다(세그먼트의 '랜덤'은 퀵에 흡수돼 빠졌다).
  // 그래서 상한도 세트 전체 40이 아니라 챕터 10이다 — enterMiniTest 주석 참고.
  test("랜덤(미니 시험)은 10문항 이하로 로드된다", async ({ page }) => {
    await openSet(page, "CSTS", "CSTS-FL-2402");
    await completeAttempt(page); // 챕터 통계 생성 — 미니 시험 진입로가 여기서 만들어진다
    await enterMiniTest(page);
    const n = await page.locator("#questionNav button").count();
    expect(n).toBeGreaterThan(0);
    expect(n).toBeLessThanOrEqual(10);
  });

  test("모드 전환 시 타이머가 0으로 초기화된다", async ({ page }) => {
    await openSet(page, "ISTQB", "ISTQB-FL-V4-A");
    // 초기화를 증명하려면 먼저 0이 아니어야 한다 — 연습 타이머가 한 번 틱하기를 기다린다.
    await expect(page.locator("#timerText")).not.toContainText("00:00", { timeout: 5_000 });
    await enterExam(page);
    await expect(page.locator("#timerText")).toContainText("00:0");
  });
});

// 시험 시작 게이트 + 응시 중 세트/모드 잠금(Phase 1).
test.describe("시험 시작 게이트·응시 중 잠금", () => {
  test("시험 모드 진입 시 시작 게이트가 뜨고, 시작 전에는 문항이 보이지 않는다", async ({ page }) => {
    await openSet(page, "ISTQB", "ISTQB-FL-V4-A");
    await modeBtn(page, "시험").click(); // enterExam이 아니라 직접 — 게이트 자체 검증
    await expect(page.getByTestId("exam-start-gate")).toBeVisible();
    await expect(page.locator("#options")).toHaveCount(0);
    // 시작 전에는 세트·모드 변경 가능(아직 미커밋).
    await expect(page.getByTestId("set-select")).toBeEnabled();
    // 시작하면 문항이 노출된다.
    await page.getByTestId("exam-start-btn").click();
    await expect(page.getByTestId("exam-start-gate")).toHaveCount(0);
    await expect(page.locator("#options .option").first()).toBeVisible();
  });

  test("응시 중(시작 후 미채점)에는 세트·다른 모드 버튼이 비활성화된다", async ({ page }) => {
    await openSet(page, "ISTQB", "ISTQB-FL-V4-A");
    await enterExam(page);
    await page.locator("#options .option").first().click();
    // 세트 드롭다운·비-exam 모드 버튼 비활성 + 잠금 힌트.
    await expect(page.getByTestId("set-select")).toBeDisabled();
    await expect(page.locator('.segmented button[data-mode="practice"]')).toBeDisabled();
    // 세그먼트에 '랜덤'은 없다(퀵에 흡수) — 잠금은 남아 있는 다른 모드로 확인한다.
    await expect(page.locator('.segmented button[data-mode="quick"]')).toBeDisabled();
    await expect(page.getByTestId("exam-lock-hint")).toBeVisible();
  });

  test("채점하면 보기는 잠기고, 세트·모드 잠금은 풀린다", async ({ page }) => {
    await openSet(page, "ISTQB", "ISTQB-FL-V4-A");
    await enterExam(page);
    await page.locator("#options .option").first().click();
    await submitGrade(page);
    await closeResult(page);
    await expect(page.locator("#options .option").first()).toBeDisabled();
    await expect(page.getByTestId("set-select")).toBeEnabled();
    await modeBtn(page, "연습").click();
    await expect(page.locator('.segmented button[data-mode="practice"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#options .option").first()).toBeEnabled();
  });

  test("CSTS 시험 모드에서도 시작 게이트·잠금이 동일하게 동작한다", async ({ page }) => {
    await openSet(page, "CSTS", "CSTS-FL-2402");
    await modeBtn(page, "시험").click();
    await expect(page.getByTestId("exam-start-gate")).toBeVisible();
    await page.getByTestId("exam-start-btn").click();
    await page.locator("#options .option").first().click();
    await expect(page.getByTestId("set-select")).toBeDisabled();
  });

  test("응시 중 새로고침 후 이어풀기하면 잠금이 유지된다(리로드 우회 방지)", async ({ page }) => {
    await openSet(page, "ISTQB", "ISTQB-FL-V4-A");
    await enterExam(page);
    await page.locator("#options .option").first().click();
    await page.reload();
    await page.getByRole("button", { name: "ISTQB" }).click();
    await expect(page.locator("#questionStem")).toBeVisible({ timeout: 20_000 });
    await page.getByTestId("resume-keep").click(); // 이어풀기
    // 시험 답안이 남아 있으므로 응시 개시 상태가 복원되어 잠금이 유지된다.
    await expect(page.getByTestId("set-select")).toBeDisabled();
    await expect(page.locator('.segmented button[data-mode="practice"]')).toBeDisabled();
    await expect(page.getByTestId("exam-lock-hint")).toBeVisible();
  });

  test("채점 후 '다시 풀기'(결과 모달)·활성 탭 재클릭으로 원클릭 재응시가 된다", async ({ page }) => {
    await openSet(page, "ISTQB", "ISTQB-FL-V4-A");
    await enterExam(page);
    await page.locator("#options .option").first().click();
    await submitGrade(page);
    // 결과 모달 '다시 풀기'(A3) → 답안 초기화 + 시작 게이트부터 재응시.
    await page.getByTestId("result-retry").click();
    await expect(page.getByTestId("exam-start-gate")).toBeVisible();
    // 재응시·채점 후, 채점 완료 상태의 활성 '시험' 탭 재클릭(A5)도 재응시 진입로다.
    await page.getByTestId("exam-start-btn").click();
    await page.locator("#options .option").first().click();
    await submitGrade(page);
    await closeResult(page);
    await page.locator('.segmented button[data-mode="exam"]').click();
    await expect(page.getByTestId("exam-start-gate")).toBeVisible();
  });

  test("응시 중 활성 '시험' 탭 재클릭은 위치를 초기화하지 않는다(락 우회 방지)", async ({ page }) => {
    await openSet(page, "ISTQB", "ISTQB-FL-V4-A");
    await enterExam(page);
    await page.locator("#options .option").first().click();
    await page.locator("#nextBtn").click(); // 2번으로 이동
    await expect(page.locator("#questionTitle")).toContainText("문제 2");
    // 활성 '시험' 탭을 다시 눌러도 setIndex(0)/resetTimer가 실행되지 않아 위치가 유지된다.
    await page.locator('.segmented button[data-mode="exam"]').click();
    await expect(page.locator("#questionTitle")).toContainText("문제 2");
    // 여전히 응시 중 잠금 상태(세트 비활성) 유지.
    await expect(page.getByTestId("set-select")).toBeDisabled();
  });

  test("오답이 없으면 '오답 다시 풀기'가 모드를 유지하고 안내 토스트를 띄운다", async ({ page }) => {
    await openSet(page, "ISTQB", "ISTQB-FL-V4-B"); // 채점 이력 없는 초기 상태(연습 모드)
    await page.getByRole("button", { name: "오답 다시 풀기" }).click();
    await expect(page.getByTestId("toast")).toContainText("오답이 없습니다");
    // 오답 모드로 이동하지 않고 연습 모드가 유지된다.
    await expect(page.locator('.segmented button[data-mode="practice"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#questionStem")).toBeVisible();
  });
});
