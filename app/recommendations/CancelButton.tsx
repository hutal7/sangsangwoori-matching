"use client";

import { cancelSenior } from "../admin/actions";

export default function CancelButton({ seniorId, seniorName }: { seniorId: string; seniorName: string }) {
  return (
    <form
      action={cancelSenior}
      onSubmit={(e) => {
        if (!confirm(`${seniorName}님의 등록을 취소하시겠습니까?\n취소하면 이름과 점수만 이력에 남고 등록 정보는 삭제됩니다.`)) {
          e.preventDefault();
        }
      }}
    >
      <input type="hidden" name="seniorId" value={seniorId} />
      <button
        type="submit"
        className="bg-red-100 hover:bg-red-200 text-red-700 border-2 border-red-300 text-xl font-bold py-4 px-12 rounded-xl transition-colors min-w-[200px]"
      >
        등록 취소
      </button>
    </form>
  );
}
