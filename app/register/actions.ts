"use server";

import { createClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function registerSenior(formData: FormData) {
  const name = (formData.get("name") as string).trim();
  const region = (formData.get("region") as string).trim();
  const desired_job = (formData.get("desired_job") as string).trim();
  const career_years = parseInt(formData.get("career_years") as string) || 0;

  const { data: senior, error } = await supabase
    .from("seniors")
    .insert({ name, region, desired_job, career_years })
    .select("id, region, desired_job, career_years")
    .single();

  if (error || !senior) throw new Error(error?.message ?? "등록 실패");

  const { data: jobs } = await supabase
    .from("jobs")
    .select("id, region, job_type, required_career");

  if (jobs?.length) {
    const records = jobs
      .map((job) => {
        let score = 0;
        if (senior.region && job.region && senior.region === job.region) score += 40;
        if (senior.desired_job && job.job_type && senior.desired_job === job.job_type) score += 40;
        if ((senior.career_years ?? 0) >= (job.required_career ?? 0)) score += 20;
        return score > 0
          ? { senior_id: senior.id, job_id: job.id, score, status: "pending" as const }
          : null;
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);

    if (records.length > 0) {
      await supabase.from("matches").insert(records);
    }
  }

  redirect("/recommendations");
}
