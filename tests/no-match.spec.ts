import { test, expect } from "@playwright/test";
import { resetDb, supabase } from "./helpers";

test.beforeEach(async () => {
  await resetDb();
  await supabase.from("jobs").insert({
    title: "매칭불가공고",
    region: "기타",
    job_type: "기타",
    required_career: 99,
  });
});

test("점수 0 → 매칭 없음 메시지 표시", async ({ page }) => {
  await page.goto("/register");

  await page.fill('input[name="name"]', "노매치시니어");
  await page.selectOption('select[name="region"]', "서울");
  await page.selectOption('select[name="desired_job"]', "경비");
  await page.fill('input[name="career_years"]', "3");
  await page.click('button[type="submit"]');

  await expect(
    page.getByText("등록이 완료되었습니다")
  ).toBeVisible({ timeout: 10000 });

  const { data: seniors } = await supabase
    .from("seniors")
    .select("id")
    .eq("name", "노매치시니어")
    .single();

  expect(seniors?.id).toBeTruthy();
  const seniorId = seniors!.id;

  await page.goto(`/recommendations?senior_id=${seniorId}`);

  await expect(
    page.getByText("현재 매칭되는 일자리가 없습니다")
  ).toBeVisible({ timeout: 10000 });
});
