import { registerSenior } from "./actions";

export default function RegisterPage() {
  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-4xl font-bold mb-2">시니어 프로필 등록</h1>
      <p className="text-xl text-gray-500 mb-10">
        정보를 입력하시면 맞는 일자리를 자동으로 찾아드립니다.
      </p>

      <form action={registerSenior} className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <label className="text-2xl font-semibold" htmlFor="name">이름</label>
          <input
            id="name" name="name" type="text" required
            placeholder="홍길동"
            className="border-2 border-gray-300 rounded-xl px-5 py-4 text-xl w-full focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-2xl font-semibold" htmlFor="region">지역</label>
          <select
            id="region" name="region" required
            className="border-2 border-gray-300 rounded-xl px-5 py-4 text-xl w-full focus:border-blue-600 focus:outline-none bg-white"
          >
            <option value="">지역을 선택하세요</option>
            <option value="서울 강남구">서울 강남구</option>
            <option value="서울 종로구">서울 종로구</option>
            <option value="서울 마포구">서울 마포구</option>
            <option value="부산 해운대구">부산 해운대구</option>
            <option value="대구 수성구">대구 수성구</option>
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-2xl font-semibold" htmlFor="desired_job">희망 직종</label>
          <select
            id="desired_job" name="desired_job" required
            className="border-2 border-gray-300 rounded-xl px-5 py-4 text-xl w-full focus:border-blue-600 focus:outline-none bg-white"
          >
            <option value="">직종을 선택하세요</option>
            <option value="경비">경비</option>
            <option value="청소">청소</option>
            <option value="사무보조">사무보조</option>
            <option value="배달보조">배달보조</option>
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-2xl font-semibold" htmlFor="career_years">경력 (년)</label>
          <input
            id="career_years" name="career_years" type="number"
            min="0" max="50" defaultValue="0" required
            className="border-2 border-gray-300 rounded-xl px-5 py-4 text-xl w-full focus:border-blue-600 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          className="mt-4 bg-blue-700 hover:bg-blue-800 active:bg-blue-900 text-white text-2xl font-bold py-5 px-10 rounded-xl transition-colors"
        >
          등록하기
        </button>
      </form>
    </div>
  );
}
