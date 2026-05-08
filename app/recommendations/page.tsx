import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import { runBulkMatch } from "../admin/actions";
import CancelButton from "./CancelButton";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

function scoreBadge(score: number) {
  if (score >= 6)
    return "bg-yellow-100 text-yellow-700 border border-yellow-400 font-extrabold";
  if (score >= 4)
    return "bg-green-100 text-green-700 border border-green-400 font-bold";
  return "bg-gray-100 text-gray-600 border border-gray-300 font-semibold";
}

function scoreLabel(score: number) {
  if (score >= 6) return "매우 적합";
  if (score >= 4) return "적합";
  return "보통";
}

type MatchRow = {
  id: string;
  score: number;
  status: string;
  jobs: { title: string; region: string; job_type: string } | null;
};

type Props = { searchParams: Promise<{ senior_id?: string }> };

export default async function RecommendationsPage({ searchParams }: Props) {
  const { senior_id } = await searchParams;

  // senior_id 없으면 안내
  if (!senior_id) {
    return (
      <div className="max-w-2xl mx-auto text-center py-20">
        <h1 className="text-4xl font-bold mb-4">자동 매칭 추천 목록</h1>
        <div className="border-2 border-dashed border-gray-200 rounded-2xl p-12 text-gray-400">
          <p className="text-2xl mb-4">시니어를 선택해 주세요.</p>
          <Link
            href="/admin"
            className="inline-block bg-blue-700 hover:bg-blue-800 text-white text-xl font-bold py-3 px-8 rounded-xl transition-colors"
          >
            담당자 대시보드로 이동
          </Link>
        </div>
      </div>
    );
  }

  const [{ data: senior }, { data: rawMatches }] = await Promise.all([
    supabase
      .from("seniors")
      .select("name, region, desired_job, career_years")
      .eq("id", senior_id)
      .single(),
    supabase
      .from("matches")
      .select("id, score, status, jobs(title, region, job_type)")
      .eq("senior_id", senior_id)
      .order("score", { ascending: false }) as unknown as Promise<{ data: MatchRow[] | null }>,
  ]);

  const matches = rawMatches ?? [];

  if (!senior) {
    return (
      <div className="max-w-2xl mx-auto py-20 text-center text-gray-400">
        <p className="text-2xl">존재하지 않는 시니어입니다.</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      {/* 헤더 */}
      <div className="flex items-start justify-between mb-2">
        <div>
          <h1 className="text-4xl font-bold">{senior.name} 님께 맞는 일자리</h1>
          <p className="text-xl text-gray-500 mt-1">
            <span className="font-semibold text-gray-800">{senior.name}</span>님 ·{" "}
            {senior.region} · {senior.desired_job} · 경력 {senior.career_years ?? 0}년
          </p>
        </div>
        <div className="flex flex-col gap-2 items-end">
          <form action={runBulkMatch}>
            <button
              type="submit"
              className="bg-green-600 hover:bg-green-700 text-white text-lg font-bold py-2 px-5 rounded-xl transition-colors"
            >
              전체 재매칭
            </button>
          </form>
          <Link href="/admin" className="text-lg text-blue-600 hover:underline">
            ← 대시보드
          </Link>
        </div>
      </div>

      <p className="text-xl text-gray-500 mb-8">
        점수 높은 순 · 총{" "}
        <span className="font-bold text-gray-800">{matches.length}</span>건
      </p>

      {/* 매칭 없음 */}
      {matches.length === 0 && (
        <div className="border-2 border-dashed border-gray-200 rounded-2xl p-16 text-center text-gray-400">
          <p className="text-3xl mb-2">😔</p>
          <p className="text-2xl font-semibold">현재 매칭되는 일자리가 없습니다.</p>
          <p className="text-xl mt-2">일자리가 추가되면 자동으로 매칭됩니다.</p>
          <p className="text-xl mt-2 text-gray-500">담당자가 직접 연락드리니 잠시만 기다려 주세요.</p>
        </div>
      )}

      {/* 매칭 카드 목록 */}
      <div className="flex flex-col gap-5">
        {matches.map((m, i) => (
          <div
            key={m.id}
            className="border-2 border-gray-200 rounded-2xl p-6 bg-white shadow-sm flex items-center justify-between"
          >
            <div className="flex items-center gap-5">
              <span className="text-3xl font-black text-blue-700 w-8 text-center">
                {i + 1}
              </span>
              <div>
                <p className="text-2xl font-bold">{m.jobs?.title}</p>
                <p className="text-xl text-gray-600 mt-1">
                  {m.jobs?.region} · {m.jobs?.job_type}
                </p>
              </div>
            </div>
            <div className="text-right flex flex-col items-end gap-2">
              <span
                className={`text-2xl px-4 py-1 rounded-full ${scoreBadge(m.score)}`}
              >
                {m.score}점 · {scoreLabel(m.score)}
              </span>
              {m.status === "assigned" && (
                <span className="text-lg bg-blue-100 text-blue-700 px-3 py-1 rounded-full font-medium">
                  배정완료
                </span>
              )}
              {m.status === "done" && (
                <span className="text-lg bg-purple-100 text-purple-700 px-3 py-1 rounded-full font-medium">
                  완료
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* 하단 취소 버튼 */}
      <div className="mt-10 flex justify-center">
        <CancelButton seniorId={senior_id} seniorName={senior.name} />
      </div>
    </div>
  );
}
