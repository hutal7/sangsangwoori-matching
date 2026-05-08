"use server";

import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const REGION_SCORE  = 3;
const JOB_SCORE     = 2;
const CAREER_SCORE  = 1;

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
  job:    { region: string; job_type: string; required_career: number }
) {
  let s = 0;
  if (normalizeRegion(senior.region) === normalizeRegion(job.region)) s += REGION_SCORE;
  if (normalizeJob(senior.desired_job) === normalizeJob(job.job_type)) s += JOB_SCORE;
  if ((senior.career_years ?? 0) >= (job.required_career ?? 0)) s += CAREER_SCORE;
  return s;
}

// ── 매칭 관련 ──────────────────────────────────────────

export async function assignMatch(formData: FormData) {
  const matchId = formData.get("matchId") as string;
  await supabase.from("matches").update({ status: "assigned" }).eq("id", matchId);
  revalidatePath("/admin");
  revalidatePath("/recommendations");
}

export async function runBulkMatch() {
  // RPC 호출 → 실패 시 앱 레이어 폴백
  const { error: rpcError } = await supabase.rpc("rematch_all");

  if (rpcError) {
    // 폴백: 직접 계산
    await supabase.from("matches").delete().eq("status", "pending");

    const [{ data: seniors }, { data: jobs }] = await Promise.all([
      supabase.from("seniors").select("id, region, desired_job, career_years"),
      supabase.from("jobs").select("id, region, job_type, required_career"),
    ]);

    if (seniors?.length && jobs?.length) {
      const records: { senior_id: string; job_id: string; score: number; status: string }[] = [];
      for (const s of seniors) {
        for (const j of jobs) {
          const score = calcScore(
            { region: s.region ?? "", desired_job: s.desired_job ?? "", career_years: s.career_years ?? 0 },
            { region: j.region ?? "", job_type: j.job_type ?? "", required_career: j.required_career ?? 0 }
          );
          if (score > 0) records.push({ senior_id: s.id, job_id: j.id, score, status: "pending" });
        }
      }
      if (records.length > 0) await supabase.from("matches").insert(records);
    }
  }

  revalidatePath("/admin");
  revalidatePath("/recommendations");
}

// ── 일자리 CRUD ─────────────────────────────────────────

export type JobState = {
  success?: boolean;
  errors?: { title?: string; region?: string; job_type?: string; general?: string };
};

export async function addJob(
  prevState: JobState,
  formData: FormData
): Promise<JobState> {
  const title    = (formData.get("title")    as string)?.trim() ?? "";
  const region   = (formData.get("region")   as string)?.trim() ?? "";
  const job_type = (formData.get("job_type") as string)?.trim() ?? "";
  const required_career = parseInt(formData.get("required_career") as string) || 0;

  const errors: JobState["errors"] = {};
  if (!title)    errors.title    = "공고명을 입력해 주세요.";
  if (!region)   errors.region   = "지역을 선택해 주세요.";
  if (!job_type) errors.job_type = "직종을 선택해 주세요.";
  if (Object.keys(errors).length > 0) return { errors };

  const { data: job, error } = await supabase
    .from("jobs")
    .insert({ title, region, job_type, required_career })
    .select("id, region, job_type, required_career")
    .single();

  if (error || !job) return { errors: { general: "저장 실패: " + (error?.message ?? "오류") } };

  // RPC 호출 → 실패 시 앱 레이어 폴백
  const { error: rpcError } = await supabase.rpc("rematch_job", { p_job_id: job.id });

  if (rpcError) {
    const { data: seniors } = await supabase
      .from("seniors")
      .select("id, region, desired_job, career_years");

    if (seniors?.length) {
      const records = seniors
        .map((s) => {
          const score = calcScore(
            { region: s.region ?? "", desired_job: s.desired_job ?? "", career_years: s.career_years ?? 0 },
            { region: job.region ?? "", job_type: job.job_type ?? "", required_career: job.required_career ?? 0 }
          );
          return score > 0
            ? { senior_id: s.id, job_id: job.id, score, status: "pending" as const }
            : null;
        })
        .filter((r): r is NonNullable<typeof r> => r !== null);

      if (records.length > 0) await supabase.from("matches").insert(records);
    }
  }

  revalidatePath("/admin");
  return { success: true };
}

export async function deleteJob(formData: FormData) {
  const jobId = formData.get("jobId") as string;
  await supabase.from("jobs").delete().eq("id", jobId);
  revalidatePath("/admin");
}

// ── 시니어 등록 취소 ────────────────────────────────────────

export async function cancelSenior(formData: FormData) {
  const seniorId = formData.get("seniorId") as string;

  const [{ data: senior }, { data: topMatch }] = await Promise.all([
    supabase.from("seniors").select("name, region, desired_job, career_years").eq("id", seniorId).single(),
    supabase.from("matches").select("score").eq("senior_id", seniorId).order("score", { ascending: false }).limit(1),
  ]);

  if (!senior) redirect("/admin");

  const bestScore = topMatch?.[0]?.score ?? 0;

  await supabase.from("cancelled_seniors").insert({
    name: senior.name,
    region: senior.region,
    desired_job: senior.desired_job,
    career_years: senior.career_years,
    best_score: bestScore,
  });

  await supabase.from("matches").delete().eq("senior_id", seniorId);
  await supabase.from("seniors").delete().eq("id", seniorId);

  revalidatePath("/admin");
  redirect("/admin");
}
