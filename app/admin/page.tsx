import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import { assignMatch, runBulkMatch } from "./actions";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type MatchRow = {
  id: string;
  score: number;
  seniors: { name: string; region: string; desired_job: string } | null;
  jobs: { title: string; region: string } | null;
};

type Props = { searchParams: Promise<{ tab?: string }> };

export default async function AdminPage({ searchParams }: Props) {
  const { tab = "unmatched" } = await searchParams;

  const [
    { data: allSeniors },
    { data: pendingMatches },
    { data: assignedMatches },
    { data: matchedIds },
  ] = await Promise.all([
    supabase.from("seniors").select("id, name, region, desired_job, career_years"),
    supabase
      .from("matches")
      .select("id, score, seniors(name, region, desired_job), jobs(title, region)")
      .eq("status", "pending")
      .order("score", { ascending: false }) as unknown as Promise<{ data: MatchRow[] | null }>,
    supabase
      .from("matches")
      .select("id, score, seniors(name, region, desired_job), jobs(title, region)")
      .eq("status", "assigned")
      .order("score", { ascending: false }) as unknown as Promise<{ data: MatchRow[] | null }>,
    supabase.from("matches").select("senior_id"),
  ]);

  const matchedSet = new Set(matchedIds?.map((m) => m.senior_id) ?? []);
  const unmatchedSeniors = allSeniors?.filter((s) => !matchedSet.has(s.id)) ?? [];

  const counts = {
    unmatched: unmatchedSeniors.length,
    pending: pendingMatches?.length ?? 0,
    assigned: assignedMatches?.length ?? 0,
  };

  const tabs = [
    { id: "unmatched", label: "미매칭" },
    { id: "pending", label: "매칭 대기" },
    { id: "assigned", label: "배정 완료" },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-4xl font-bold">담당자 대시보드</h1>
        <form action={runBulkMatch}>
          <button
            type="submit"
            className="bg-blue-700 hover:bg-blue-800 text-white text-xl font-bold py-3 px-6 rounded-xl transition-colors"
          >
            전체 매칭 실행
          </button>
        </form>
      </div>
      <p className="text-xl text-gray-500 mb-8">매칭 현황을 상태별로 관리합니다.</p>

      {/* 요약 카드 */}
      <div className="grid grid-cols-3 gap-6 mb-8">
        {tabs.map((t) => (
          <div key={t.id} className="border-2 border-gray-200 rounded-2xl p-6 text-center bg-white shadow-sm">
            <p className="text-2xl font-semibold text-gray-600">{t.label}</p>
            <p className="text-5xl font-black text-blue-700 mt-2">
              {counts[t.id as keyof typeof counts]}
            </p>
            <p className="text-lg text-gray-400 mt-1">건</p>
          </div>
        ))}
      </div>

      {/* 탭 (URL 기반) */}
      <div className="flex gap-2 mb-6 border-b-2 border-gray-200">
        {tabs.map((t) => (
          <Link
            key={t.id}
            href={`/admin?tab=${t.id}`}
            className={`pb-4 px-4 text-2xl font-semibold border-b-4 transition-colors ${
              tab === t.id
                ? "border-blue-700 text-blue-700"
                : "border-transparent text-gray-400 hover:text-gray-600"
            }`}
          >
            {t.label}
            <span className="ml-2 bg-gray-100 text-gray-500 text-lg px-3 py-1 rounded-full">
              {counts[t.id as keyof typeof counts]}
            </span>
          </Link>
        ))}
      </div>

      {/* 미매칭 */}
      {tab === "unmatched" && (
        <div className="flex flex-col gap-4">
          {unmatchedSeniors.length === 0 ? (
            <Empty message="미매칭 시니어가 없습니다." />
          ) : (
            unmatchedSeniors.map((s) => (
              <div key={s.id} className="border-2 border-orange-200 rounded-2xl p-6 bg-orange-50">
                <p className="text-2xl font-bold">{s.name}</p>
                <p className="text-xl text-gray-600">
                  {s.desired_job} · {s.region} · 경력 {s.career_years}년
                </p>
              </div>
            ))
          )}
        </div>
      )}

      {/* 매칭 대기 */}
      {tab === "pending" && (
        <div className="flex flex-col gap-4">
          {!pendingMatches?.length ? (
            <Empty message="매칭 대기 중인 항목이 없습니다." />
          ) : (
            pendingMatches.map((m) => (
              <div
                key={m.id}
                className="border-2 border-yellow-200 rounded-2xl p-6 bg-yellow-50 flex items-center justify-between"
              >
                <div>
                  <p className="text-2xl font-bold">{m.seniors?.name}</p>
                  <p className="text-xl text-gray-600">
                    {m.seniors?.desired_job} · {m.seniors?.region}
                  </p>
                  <p className="text-lg text-gray-400 mt-1">
                    추천 일자리:{" "}
                    <span className="font-semibold text-gray-700">{m.jobs?.title}</span>{" "}
                    ({m.jobs?.region})
                  </p>
                </div>
                <div className="text-right flex flex-col items-end gap-3">
                  <p className="text-3xl font-extrabold text-yellow-600">{m.score}점</p>
                  <form action={assignMatch}>
                    <input type="hidden" name="matchId" value={m.id} />
                    <button
                      type="submit"
                      className="bg-blue-700 hover:bg-blue-800 text-white text-xl font-bold py-3 px-6 rounded-xl transition-colors"
                    >
                      배정 확정
                    </button>
                  </form>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* 배정 완료 */}
      {tab === "assigned" && (
        <div className="flex flex-col gap-4">
          {!assignedMatches?.length ? (
            <Empty message="배정 완료된 항목이 없습니다." />
          ) : (
            assignedMatches.map((m) => (
              <div
                key={m.id}
                className="border-2 border-green-200 rounded-2xl p-6 bg-green-50 flex items-center justify-between"
              >
                <div>
                  <p className="text-2xl font-bold">{m.seniors?.name}</p>
                  <p className="text-xl text-gray-600">
                    {m.seniors?.desired_job} · {m.seniors?.region}
                  </p>
                  <p className="text-lg text-gray-400 mt-1">
                    배정 일자리:{" "}
                    <span className="font-semibold text-gray-700">{m.jobs?.title}</span>{" "}
                    ({m.jobs?.region})
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-3xl font-extrabold text-green-600">{m.score}점</p>
                  <span className="text-lg bg-green-100 text-green-700 px-3 py-1 rounded-full font-medium">
                    배정완료
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function Empty({ message }: { message: string }) {
  return (
    <div className="border-2 border-dashed border-gray-200 rounded-2xl p-16 text-center text-gray-400">
      <p className="text-2xl">{message}</p>
    </div>
  );
}
