"use client";

import { useActionState } from "react";
import { registerSenior, type RegisterState } from "./actions";

const REGIONS = ["서울", "경기", "인천", "기타"];
const JOBS = ["경비", "청소", "조리", "돌봄", "기타"];

const initialState: RegisterState = {};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <div className="bg-red-50 border border-red-400 rounded-lg px-4 py-2 text-red-700 text-lg font-medium">
      ⚠ {message}
    </div>
  );
}

export default function RegisterPage() {
  const [state, formAction, isPending] = useActionState(registerSenior, initialState);

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-4xl font-bold mb-2">시니어 일자리 신청하기</h1>
      <p className="text-xl text-gray-500 mb-10">
        아래 정보를 입력하시면 맞는 일자리를 자동으로 찾아드립니다.
      </p>

      {/* 성공 메시지 */}
      {state.success && (
        <div className="mb-8 bg-green-50 border-2 border-green-500 rounded-xl px-6 py-5 text-green-800 text-2xl font-bold">
          ✅ 등록이 완료되었습니다. 담당자가 곧 연락드립니다.
</div>
      )}

      {/* 일반 오류 */}
      {state.errors?.general && (
        <div className="mb-6 bg-red-50 border-2 border-red-500 rounded-xl px-6 py-4 text-red-800 text-xl font-semibold">
          ⚠ {state.errors.general}
        </div>
      )}

      <form action={formAction} className="flex flex-col gap-6">
        {/* 이름 */}
        <div className="flex flex-col gap-2">
          <label className="text-2xl font-semibold" htmlFor="name">
            이름 <span className="text-red-500">*</span>
          </label>
          <p className="text-lg text-gray-500">성함을 입력해 주세요.</p>
          <FieldError message={state.errors?.name} />
          <input
            id="name" name="name" type="text"
            placeholder="홍길동"
            className={`border-2 rounded-xl px-5 py-4 text-xl w-full focus:outline-none transition-colors ${
              state.errors?.name
                ? "border-red-400 focus:border-red-600"
                : "border-gray-300 focus:border-blue-600"
            }`}
          />
        </div>

        {/* 지역 */}
        <div className="flex flex-col gap-2">
          <label className="text-2xl font-semibold" htmlFor="region">
            지역 <span className="text-red-500">*</span>
          </label>
          <p className="text-lg text-gray-500">어디에서 일하고 싶으세요?</p>
          <FieldError message={state.errors?.region} />
          <select
            id="region" name="region"
            defaultValue=""
            className={`border-2 rounded-xl px-5 py-4 text-xl w-full focus:outline-none bg-white transition-colors ${
              state.errors?.region
                ? "border-red-400 focus:border-red-600"
                : "border-gray-300 focus:border-blue-600"
            }`}
          >
            <option value="">지역을 선택하세요</option>
            {REGIONS.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>

        {/* 희망 직종 */}
        <div className="flex flex-col gap-2">
          <label className="text-2xl font-semibold" htmlFor="desired_job">
            희망 직종 <span className="text-red-500">*</span>
          </label>
          <p className="text-lg text-gray-500">어떤 일을 하시겠어요?</p>
          <FieldError message={state.errors?.desired_job} />
          <select
            id="desired_job" name="desired_job"
            defaultValue=""
            className={`border-2 rounded-xl px-5 py-4 text-xl w-full focus:outline-none bg-white transition-colors ${
              state.errors?.desired_job
                ? "border-red-400 focus:border-red-600"
                : "border-gray-300 focus:border-blue-600"
            }`}
          >
            <option value="">직종을 선택하세요</option>
            {JOBS.map((j) => (
              <option key={j} value={j}>{j}</option>
            ))}
          </select>
        </div>

        {/* 경력 */}
        <div className="flex flex-col gap-2">
          <label className="text-2xl font-semibold" htmlFor="career_years">
            경력 <span className="text-gray-400 font-normal text-xl">(년, 선택)</span>
          </label>
          <p className="text-lg text-gray-500">일한 햇수를 숫자로 입력해 주세요. (없으면 0)</p>
          <input
            id="career_years" name="career_years" type="number"
            min="0" max="50" defaultValue="0"
            className="border-2 border-gray-300 rounded-xl px-5 py-4 text-xl w-full focus:border-blue-600 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="mt-4 bg-blue-700 hover:bg-blue-800 active:bg-blue-900 disabled:opacity-60 disabled:cursor-not-allowed text-white text-2xl font-bold py-5 px-10 rounded-xl transition-colors"
        >
          {isPending ? "등록 중…" : "등록하기"}
        </button>
      </form>
    </div>
  );
}
