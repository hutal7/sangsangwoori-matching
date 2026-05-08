import { test, expect } from "@playwright/test";
import { resetDb, supabase } from "./helpers";

test.beforeEach(async () => {
  await resetDb();
  await supabase.from("jobs").insert({
    title: "아파트 경비원",
    region: "서울",
    job_type: "경비",
    required_career: 3,
  });
});

test("정상 등록 → 6점 매칭 카드 표시", async ({ page }) => {
  await page.goto("/register");

  await page.fill('input[name="name"]', "테스트시니어");
  await page.selectOption('select[name="region"]', "서울");
  await page.selectOption('select[name="desired_job"]', "경비");
  await page.fill('input[name="career_years"]', "5");
  await page.click('button[type="submit"]');

  await expect(
    page.getByText("등록이 완료되었습니다")
  ).toBeVisible({ timeout: 10000 });

  const { data: seniors } = await supabase
    .from("seniors")
    .select("id")
    .eq("name", "테스트시니어")
    .single();

  expect(seniors?.id).toBeTruthy();
  const seniorId = seniors!.id;

  await page.goto(`/recommendations?senior_id=${seniorId}`);

  const firstCard = page.locator(".flex.flex-col.gap-5 > div").first();
  await expect(firstCard).toBeVisible({ timeout: 10000 });
  await expect(firstCard.getByText("6점")).toBeVisible();
  await expect(firstCard.locator(".bg-yellow-100")).toBeVisible();
});
