import { test, expect } from "@playwright/test";
import { resetDb, supabase } from "./helpers";

test.beforeEach(async () => {
  await resetDb();
});

test("이름 미입력 시 에러 표시 + DB 미삽입", async ({ page }) => {
  await page.goto("/register");

  await page.selectOption('select[name="region"]', "서울");
  await page.selectOption('select[name="desired_job"]', "경비");
  await page.click('button[type="submit"]');

  await expect(
    page.getByText("이름을 입력해 주세요.")
  ).toBeVisible({ timeout: 10000 });

  const { data: seniors } = await supabase.from("seniors").select("id");
  expect(seniors?.length ?? 0).toBe(0);
});
