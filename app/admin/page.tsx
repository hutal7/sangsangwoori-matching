import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import { AlertTriangle, Clock, CheckCircle } from "lucide-react";
import { runBulkMatch } from "./actions";
import JobManager from "./JobManager";

export const dynamic = "force-dynamic";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type Senior = {
  id: string;
  name: string;
  region: string;
  desired_job: string;
  career_years: number;
};

type MatchSummary = {
  senior_id: string;
  score: number;
  status: string;
};

function seniorStatus(matches: MatchSummary[]) {
  if (!matches.length) return "unmatched";
  if (matches.some((m) => m.status === "assigned" || m.status === "done")) return "assigned";
  return "pending";
}

function statusBadge(status: string) {
  if (status === "assigned")
    return <span className="bg-green-100 text-green-700 border border-green-300 text-lg px-3 py-1 rounded-full font-semibold">배정완료</span>;
  if (status === "pending")
    return <span className="bg-yellow-100 text-yellow-700 border border-yellow-300 text-lg px-3 py-1 rounded-full font-semibold">매칭대기</span>;
  return <span className="bg-gray-100 text-gray-500 border border-gray-300 text-lg px-3 py-1 rounded-full font-semibold">미매칭</span>;
}

export default async function AdminPage() {
  const [
    { data: seniors },
    { data: allMatches },
    { data: jobs },
    { data: cancelled },
  ] = await Promise.all([
    supabase.from("seniors").select("id, name, region, desired_job, career_years").order("created_at"),
    supabase.from("matches").select("senior_id, score, status"),
    supabase.from("jobs").select("id, title, region, job_type, required_career").order("created_at", { ascending: false }),
    supabase.from("cancelled_seniors").select("id, name, region, desired_job, best_score, cancelled_at").order("cancelled_at", { ascending: false }),
  ]);

  // 시니어별 매칭 요약
  const matchMap = new Map<string, MatchSummary[]>();
  for (const m of allMatches ?? []) {
    const list = matchMap.get(m.senior_id) ?? [];
    list.push(m);
    matchMap.set(m.senior_id, list);
  }

  const enriched = (seniors ?? []).map((s) => {
    const sMatches = matchMap.get(s.id) ?? [];
    const bestScore = sMatches.reduce((max, m) => Math.max(max, m.score), 0);
    const status = seniorStatus(sMatches);
    return { ...s, bestScore, status };
  });

  const counts = {
    unmatched: enriched.filter((s) => s.status === "unmatched").length,
    pending:   enriched.filter((s) => s.status === "pending").length,
    assigned:  enriched.filter((s) => s.status === "assigned").length,
  };

  const cards = [
    { label: "미매칭",   value: counts.unmatched, color: "text-orange-600", icon: <AlertTriangle className="mx-auto mb-1 text-orange-400" size={36} /> },
    { label: "매칭 대기", value: counts.pending,   color: "text-yellow-600", icon: <Clock className="mx-auto mb-1 text-yellow-400" size={36} /> },
    { label: "배정 완료", value: counts.assigned,  color: "text-green-600",  icon: <CheckCircle className="mx-auto mb-1 text-green-400" size={36} /> },
  ];

  return (
    <div>
      {/* 헤더 */}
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
      <p className="text-xl text-gray-500 mb-8">시니어 현황과 매칭 상태를 관리합니다.</p>

      {/* 집계 카드 */}
      <div className="grid grid-cols-3 gap-6 mb-10">
        {cards.map((c) => (
          <div key={c.label} className="border-2 border-gray-200 rounded-2xl p-6 text-center bg-white shadow-sm">
            {c.icon}
            <p className="text-2xl font-semibold text-gray-600">{c.label}</p>
            <p className={`text-5xl font-black mt-2 ${c.color}`}>{c.value}</p>
            <p className="text-lg text-gray-400 mt-1">명</p>
          </div>
        ))}
      </div>

      {/* 시니어 목록 테이블 */}
      <h2 className="text-3xl font-bold mb-4">시니어 목록</h2>

      {enriched.length === 0 ? (
        <div className="border-2 border-dashed border-gray-200 rounded-2xl p-12 text-center text-gray-400">
          <p className="text-2xl">등록된 시니어가 없습니다.</p>
          <Link href="/register" className="inline-block mt-4 text-blue-600 text-xl hover:underline">
            프로필 등록하러 가기 →
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border-2 border-gray-200 mb-10">
          <table className="w-full text-xl">
            <thead className="bg-gray-100">
              <tr>
                <th className="text-left px-6 py-4 font-semibold text-gray-700">이름</th>
                <th className="text-left px-6 py-4 font-semibold text-gray-700">지역</th>
                <th className="text-left px-6 py-4 font-semibold text-gray-700">희망 직종</th>
                <th className="text-center px-6 py-4 font-semibold text-gray-700">최고 점수</th>
                <th className="text-center px-6 py-4 font-semibold text-gray-700">상태</th>
                <th className="px-6 py-4"></th>
              </tr>
            </thead>
            <tbody>
              {enriched.map((s, i) => (
                <tr key={s.id} className={i % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                  <td className="px-6 py-4 font-bold text-gray-900">{s.name}</td>
                  <td className="px-6 py-4 text-gray-600">{s.region}</td>
                  <td className="px-6 py-4 text-gray-600">{s.desired_job}</td>
                  <td className="px-6 py-4 text-center">
                    {s.bestScore > 0 ? (
                      <span className="font-extrabold text-blue-700">{s.bestScore}점</span>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-center">{statusBadge(s.status)}</td>
                  <td className="px-6 py-4 text-right">
                    <Link
                      href={`/recommendations?senior_id=${s.id}`}
                      className="bg-blue-700 hover:bg-blue-800 text-white text-lg font-bold py-2 px-5 rounded-xl transition-colors inline-block"
                    >
                      상세 보기
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 일자리 관리 */}
      <JobManager jobs={jobs ?? []} />

      {/* 등록 취소 이력 */}
      <section className="mt-16 border-t-2 border-gray-200 pt-10">
        <h2 className="text-3xl font-bold mb-4">등록 취소 이력</h2>
        {(cancelled ?? []).length === 0 ? (
          <div className="border-2 border-dashed border-gray-200 rounded-2xl p-10 text-center text-gray-400">
            <p className="text-xl">취소된 등록이 없습니다.</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border-2 border-gray-200">
            <table className="w-full text-xl">
              <thead className="bg-gray-100">
                <tr>
                  <th className="text-left px-6 py-4 font-semibold text-gray-700">이름</th>
                  <th className="text-left px-6 py-4 font-semibold text-gray-700">지역</th>
                  <th className="text-left px-6 py-4 font-semibold text-gray-700">희망 직종</th>
                  <th className="text-center px-6 py-4 font-semibold text-gray-700">최고 매칭 점수</th>
                  <th className="text-left px-6 py-4 font-semibold text-gray-700">취소 일시</th>
                </tr>
              </thead>
              <tbody>
                {(cancelled ?? []).map((c, i) => (
                  <tr key={c.id} className={i % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                    <td className="px-6 py-4 font-bold text-gray-700">{c.name}</td>
                    <td className="px-6 py-4 text-gray-500">{c.region}</td>
                    <td className="px-6 py-4 text-gray-500">{c.desired_job}</td>
                    <td className="px-6 py-4 text-center">
                      {c.best_score > 0 ? (
                        <span className="font-extrabold text-blue-600">{c.best_score}점</span>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-gray-500 text-lg">
                      {new Date(c.cancelled_at).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
