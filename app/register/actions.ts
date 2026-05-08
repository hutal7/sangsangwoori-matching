"use server";

import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export type RegisterState = {
  success?: boolean;
  errors?: {
    name?: string;
    region?: string;
    desired_job?: string;
    general?: string;
  };
};

function normalizeRegion(r: string) {
  const map: Record<string, string> = { 서울특별시: "서울", 경기도: "경기", 인천광역시: "인천" };
  return map[r] ?? r;
}
function normalizeJob(j: string) {
  const map: Record<string, string> = { 경비직: "경비", 청소직: "청소", 조리직: "조리", 돌봄직: "돌봄" };
  return map[j] ?? j;
}

function calcScore(
  senior: { region: string; desired_job: string; career_years: number },
  job: { region: string; job_type: string; required_career: number }
) {
  let score = 0;
  if (normalizeRegion(senior.region) === normalizeRegion(job.region)) score += 3;
  if (normalizeJob(senior.desired_job) === normalizeJob(job.job_type)) score += 2;
  if ((senior.career_years ?? 0) >= (job.required_career ?? 0)) score += 1;
  return score;
}

export async function registerSenior(
  prevState: RegisterState,
  formData: FormData
): Promise<RegisterState> {
  const name = (formData.get("name") as string)?.trim() ?? "";
  const region = (formData.get("region") as string)?.trim() ?? "";
  const desired_job = (formData.get("desired_job") as string)?.trim() ?? "";
  const career_years = parseInt(formData.get("career_years") as string) || 0;

  const errors: RegisterState["errors"] = {};
  if (!name) errors.name = "이름을 입력해 주세요.";
  if (!region) errors.region = "지역을 선택해 주세요.";
  if (!desired_job) errors.desired_job = "희망 직종을 선택해 주세요.";
  if (Object.keys(errors).length > 0) return { errors };

  const { data: senior, error } = await supabase
    .from("seniors")
    .insert({ name, region, desired_job, career_years })
    .select("id, region, desired_job, career_years")
    .single();

  if (error || !senior) {
    return { errors: { general: "저장 실패: " + (error?.message ?? "알 수 없는 오류") } };
  }

  // RPC 호출 → 실패 시 앱 레이어 폴백
  const { error: rpcError } = await supabase.rpc("rematch_senior", {
    p_senior_id: senior.id,
  });

  if (rpcError) {
    // 폴백: 앱 레이어에서 직접 계산
    const { data: jobs } = await supabase
      .from("jobs")
      .select("id, region, job_type, required_career");

    if (jobs?.length) {
      const records = jobs
        .map((job) => {
          const score = calcScore(
            { region: senior.region ?? "", desired_job: senior.desired_job ?? "", career_years: senior.career_years ?? 0 },
            { region: job.region ?? "", job_type: job.job_type ?? "", required_career: job.required_career ?? 0 }
          );
          return score > 0
            ? { senior_id: senior.id, job_id: job.id, score, status: "pending" as const }
            : null;
        })
        .filter((r): r is NonNullable<typeof r> => r !== null);

      if (records.length > 0) {
        await supabase.from("matches").insert(records);
      }
    }
  }

  return { success: true };
}
