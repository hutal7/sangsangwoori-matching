"use client";

import { useActionState } from "react";
import { addJob, deleteJob, type JobState } from "./actions";

const REGIONS = ["서울", "경기", "인천", "기타"];
const JOBS = ["경비", "청소", "조리", "돌봄", "기타"];

type Job = {
  id: string;
  title: string;
  region: string;
  job_type: string;
  required_career: number;
};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="text-red-600 text-lg font-medium mt-1">⚠ {message}</p>
  );
}

export default function JobManager({ jobs }: { jobs: Job[] }) {
  const [state, formAction, isPending] = useActionState<JobState, FormData>(
    addJob,
    {}
  );

  return (
    <section className="mt-16 border-t-2 border-gray-200 pt-10">
      <h2 className="text-3xl font-bold mb-8">일자리 관리</h2>

      {/* 일자리 추가 폼 */}
      <div className="bg-gray-50 border-2 border-gray-200 rounded-2xl p-6 mb-10">
        <h3 className="text-2xl font-semibold mb-6">일자리 추가</h3>

        {state.success && (
          <div className="mb-4 bg-green-50 border-2 border-green-500 rounded-xl px-5 py-4 text-green-800 text-xl font-bold">
            ✅ 일자리가 등록되었습니다.
          </div>
        )}
        {state.errors?.general && (
          <div className="mb-4 bg-red-50 border-2 border-red-500 rounded-xl px-5 py-4 text-red-800 text-xl font-semibold">
            ⚠ {state.errors.general}
          </div>
        )}

        <form action={formAction} className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {/* 공고명 */}
          <div className="flex flex-col gap-1 sm:col-span-2">
            <label className="text-xl font-semibold" htmlFor="job-title">
              공고명 <span className="text-red-500">*</span>
            </label>
            <FieldError message={state.errors?.title} />
            <input
              id="job-title" name="title" type="text"
              placeholder="예: 아파트 경비원"
              className={`border-2 rounded-xl px-5 py-4 text-xl w-full focus:outline-none bg-white transition-colors ${
                state.errors?.title
                  ? "border-red-400 focus:border-red-600"
                  : "border-gray-300 focus:border-blue-600"
              }`}
            />
          </div>

          {/* 지역 */}
          <div className="flex flex-col gap-1">
            <label className="text-xl font-semibold" htmlFor="job-region">
              지역 <span className="text-red-500">*</span>
            </label>
            <FieldError message={state.errors?.region} />
            <select
              id="job-region" name="region"
              defaultValue=""
              className={`border-2 rounded-xl px-5 py-4 text-xl w-full focus:outline-none bg-white transition-colors ${
                state.errors?.region
                  ? "border-red-400 focus:border-red-600"
                  : "border-gray-300 focus:border-blue-600"
              }`}
            >
              <option value="">지역 선택</option>
              {REGIONS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          {/* 직종 */}
          <div className="flex flex-col gap-1">
            <label className="text-xl font-semibold" htmlFor="job-type">
              직종 <span className="text-red-500">*</span>
            </label>
            <FieldError message={state.errors?.job_type} />
            <select
              id="job-type" name="job_type"
              defaultValue=""
              className={`border-2 rounded-xl px-5 py-4 text-xl w-full focus:outline-none bg-white transition-colors ${
                state.errors?.job_type
                  ? "border-red-400 focus:border-red-600"
                  : "border-gray-300 focus:border-blue-600"
              }`}
            >
              <option value="">직종 선택</option>
              {JOBS.map((j) => (
                <option key={j} value={j}>{j}</option>
              ))}
            </select>
          </div>

          {/* 요구 경력 */}
          <div className="flex flex-col gap-1">
            <label className="text-xl font-semibold" htmlFor="job-career">
              요구 경력 <span className="text-gray-400 font-normal text-lg">(년)</span>
            </label>
            <input
              id="job-career" name="required_career" type="number"
              min="0" max="50" defaultValue="0"
              className="border-2 border-gray-300 rounded-xl px-5 py-4 text-xl w-full focus:border-blue-600 focus:outline-none bg-white"
            />
          </div>

          {/* 제출 */}
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={isPending}
              className="bg-blue-700 hover:bg-blue-800 disabled:opacity-60 disabled:cursor-not-allowed text-white text-xl font-bold py-4 px-10 rounded-xl transition-colors"
            >
              {isPending ? "등록 중…" : "일자리 추가"}
            </button>
          </div>
        </form>
      </div>

      {/* 일자리 목록 */}
      <h3 className="text-2xl font-semibold mb-4">
        등록된 일자리{" "}
        <span className="text-blue-700">{jobs.length}</span>건
      </h3>

      {jobs.length === 0 ? (
        <div className="border-2 border-dashed border-gray-200 rounded-2xl p-12 text-center text-gray-400">
          <p className="text-2xl">등록된 일자리가 없습니다.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border-2 border-gray-200">
          <table className="w-full text-xl">
            <thead className="bg-gray-100">
              <tr>
                <th className="text-left px-6 py-4 font-semibold text-gray-700">공고명</th>
                <th className="text-left px-6 py-4 font-semibold text-gray-700">지역</th>
                <th className="text-left px-6 py-4 font-semibold text-gray-700">직종</th>
                <th className="text-left px-6 py-4 font-semibold text-gray-700">요구 경력</th>
                <th className="px-6 py-4"></th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job, i) => (
                <tr
                  key={job.id}
                  className={i % 2 === 0 ? "bg-white" : "bg-gray-50"}
                >
                  <td className="px-6 py-4 font-medium">{job.title}</td>
                  <td className="px-6 py-4 text-gray-600">{job.region}</td>
                  <td className="px-6 py-4 text-gray-600">{job.job_type}</td>
                  <td className="px-6 py-4 text-gray-600">{job.required_career}년 이상</td>
                  <td className="px-6 py-4 text-right">
                    <form action={deleteJob}>
                      <input type="hidden" name="jobId" value={job.id} />
                      <button
                        type="submit"
                        className="bg-red-600 hover:bg-red-700 text-white text-lg font-bold py-2 px-5 rounded-xl transition-colors"
                      >
                        삭제
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
