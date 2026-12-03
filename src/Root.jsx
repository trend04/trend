import { useState } from "react";
import App from "./App";
import StudyTest from "./studyroom/StudyTest";
import StudyCalendar from "./StudyCalendar";

const pages = ["홈", "캘린더", "스터디카페"];

export default function Root() {
  const [page, setPage] = useState("홈");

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
      <div hidden={page !== "홈"}>
        <App />
      </div>
      {/* 캘린더 탭을 눌렀을 때만 보여주기 */}
      {page === "캘린더" && <StudyCalendar />}
      <div hidden={page !== "스터디카페"}>
        <StudyTest isActive={page === "스터디카페"} />
      </div>
    </div>
  );
}
