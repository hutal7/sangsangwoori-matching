import { createClient } from "@supabase/supabase-js";
import { runBulkMatch } from "../admin/actions";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type MatchRow = {
  id: string;
  score: number;
  status: string;
  seniors: { name: string; region: string; desired_job: string } | null;
  jobs: { title: string; job_type: string; region: string } | null;
};

export default async function RecommendationsPage() {
  const { data: matches } = await supabase
    .from("matches")
    .select("id, score, status, seniors(name, region, desired_job), jobs(title, job_type, region)")
    .order("score", { ascending: false }) as { data: MatchRow[] | null };

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-4xl font-bold">자동 매칭 추천 목록</h1>
        <form action={runBulkMatch}>
          <button
            type="submit"
            className="bg-green-600 hover:bg-green-700 text-white text-xl font-bold py-3 px-6 rounded-xl transition-colors"
          >
            전체 재매칭
          </button>
        </form>
      </div>
      <p className="text-xl text-gray-500 mb-10">
        점수 높은 순 · 총 {matches?.length ?? 0}건
      </p>

      {!matches?.length && (
        <div className="border-2 border-dashed border-gray-200 rounded-2xl p-16 text-center text-gray-400">
          <p className="text-2xl">매칭 결과가 없습니다.</p>
          <p className="text-xl mt-2">시니어를 등록하거나 전체 재매칭을 실행해 주세요.</p>
        </div>
      )}

      <div className="flex flex-col gap-5">
        {matches?.map((m, i) => (
          <div
            key={m.id}
            className="border-2 border-gray-200 rounded-2xl p-6 flex items-center justify-between bg-white shadow-sm"
          >
            <div className="flex items-center gap-6">
              <span className="text-4xl font-black text-blue-700 w-10 text-center">
                {i + 1}
              </span>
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
            </div>
            <div className="text-right flex flex-col items-end gap-2">
              <div>
                <p className="text-lg text-gray-400">매칭 점수</p>
                <p className="text-3xl font-extrabold text-green-600">{m.score}점</p>
              </div>
              <span
                className={`text-lg px-3 py-1 rounded-full font-medium ${
                  m.status === "assigned"
                    ? "bg-green-100 text-green-700"
                    : "bg-yellow-100 text-yellow-700"
                }`}
              >
                {m.status === "assigned" ? "배정완료" : "매칭대기"}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
