import { useState } from "react";
import App from "./App";
import StudyTest from "./studyroom/StudyTest";

const pages = ["대시보드", "독서실 테스트"];

export default function Root() {
  const [page, setPage] = useState("대시보드");

  return (
    <div>
      {/* 화면 전환 버튼 */}
      <div className="flex gap-2 p-3 border-b">
        {pages.map((p) => (
          <button
            key={p}
            onClick={() => setPage(p)}
            className={
              "px-3 py-1 rounded " +
              (page === p ? "bg-black text-white" : "bg-gray-200")
            }
          >
            {p}
          </button>
        ))}
      </div>

      {/* 입력한 내용이 사라지지 않게 숨기기만 함 */}
      <div hidden={page !== "대시보드"}>
        <App />
      </div>
      <div hidden={page !== "독서실 테스트"}>
        <StudyTest isActive={page === "독서실 테스트"} />
      </div>
    </div>
  );
}
