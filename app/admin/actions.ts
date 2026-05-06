"use server";

import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function assignMatch(formData: FormData) {
  const matchId = formData.get("matchId") as string;
  await supabase.from("matches").update({ status: "assigned" }).eq("id", matchId);
  revalidatePath("/admin");
  revalidatePath("/recommendations");
}

export async function runBulkMatch() {
  // pending 매칭만 삭제하고 재계산 (assigned는 보존)
  await supabase.from("matches").delete().eq("status", "pending");

  const [{ data: seniors }, { data: jobs }] = await Promise.all([
    supabase.from("seniors").select("id, region, desired_job, career_years"),
    supabase.from("jobs").select("id, region, job_type, required_career"),
  ]);

  if (!seniors?.length || !jobs?.length) {
    revalidatePath("/admin");
    revalidatePath("/recommendations");
    return;
  }

  const records: { senior_id: string; job_id: string; score: number; status: string }[] = [];
  for (const senior of seniors) {
    for (const job of jobs) {
      let score = 0;
      if (senior.region && job.region && senior.region === job.region) score += 40;
      if (senior.desired_job && job.job_type && senior.desired_job === job.job_type) score += 40;
      if ((senior.career_years ?? 0) >= (job.required_career ?? 0)) score += 20;
      if (score > 0) records.push({ senior_id: senior.id, job_id: job.id, score, status: "pending" });
    }
  }

  if (records.length > 0) {
    await supabase.from("matches").insert(records);
  }

  revalidatePath("/admin");
  revalidatePath("/recommendations");
}
