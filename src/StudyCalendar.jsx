
import { useState } from "react";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import "./calendar.css";

// 날짜를 YYYY-MM-DD 형태로 변환
const toKey = (date) =>
  date.toLocaleDateString("sv-SE");

// 공부 시간을 한글로 표시
const toTime = (sec) => {
  const total = Math.max(
    0,
    Math.floor(Number(sec) || 0)
  );

  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(
    (total % 3600) / 60
  );
  const seconds = total % 60;

  if (hours > 0) {
    return `${hours}시간 ${minutes}분`;
  }

  if (minutes > 0) {
    return `${minutes}분 ${seconds}초`;
  }

  if (seconds > 0) {
    return `${seconds}초`;
  }

  return "0시간 0분";
};

export default function StudyCalendar({
  tasks,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  studyTime = {},
}) {
  const [date, setDate] = useState(new Date());
  const [input, setInput] = useState("");

  // 선택한 날짜의 할 일
  const todayTasks = tasks.filter(
    (t) => t.date === toKey(date)
  );

  function addTask(e) {
    e.preventDefault();

    if (!input.trim()) return;

    onAddTask(toKey(date), input);
    setInput("");
  }

  // 날짜 칸에 할 일 점과 공부 시간 표시
  function showMark({ date: tileDate }) {
    const key = toKey(tileDate);
    const sec = Number(studyTime[key]) || 0;

    return (
      <>
        {tasks.some((t) => t.date === key) && (
          <span className="dot" />
        )}

        {sec > 0 && (
          <span className="study">
            {toTime(sec)}
          </span>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-blue-50 p-4 md:p-6">
      <h1 className="text-3xl font-bold mb-5 text-slate-800">
        학습 캘린더
      </h1>

      <div className="flex flex-wrap gap-4 items-start">
        {/* 달력 */}
        <div className="flex-[2] min-w-[320px] bg-white rounded-2xl p-5">
          <Calendar
            value={date}
            onChange={setDate}
            locale="ko-KR"
            calendarType="gregory"
            formatDay={(locale, d) =>
              d.getDate()
            }
            tileContent={showMark}
            minDetail="month"
            next2Label={null}
            prev2Label={null}
          />
        </div>

        {/* 선택한 날짜 정보 */}
        <div className="flex-1 min-w-[280px] bg-white rounded-2xl p-5">
          <h2 className="text-xl font-bold">
            {date.getMonth() + 1}월{" "}
            {date.getDate()}일
          </h2>

          {/* 날짜별 누적 공부 시간 */}
          <p className="font-semibold mt-4">
            누적 순공 시간
          </p>

          <p className="text-2xl font-bold text-blue-700 mt-2">
            {toTime(
              studyTime[toKey(date)] || 0
            )}
          </p>

          {/* 할 일 */}
          <p className="font-semibold mt-5 mb-2">
            할 일
          </p>

          {todayTasks.length === 0 && (
            <p className="text-sm text-slate-400 py-2">
              등록된 할 일이 없습니다.
            </p>
          )}

          <div className="space-y-2">
            {todayTasks.map((t) => (
              <div
                key={t.id}
                className="flex items-center gap-2 p-2 rounded-lg bg-slate-50"
              >
                <input
                  type="checkbox"
                  checked={t.done}
                  onChange={() =>
                    onToggleTask(t.id)
                  }
                  aria-label={`${t.text} 완료 여부`}
                  className="w-4 h-4 accent-blue-600"
                />

                <span
                  className={
                    "flex-1 min-w-0 break-words text-sm " +
                    (t.done
                      ? "line-through text-gray-400"
                      : "")
                  }
                >
                  {t.text}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    onDeleteTask(t.id)
                  }
                  className="text-red-500 hover:bg-red-50 rounded-md px-2 py-1 text-sm"
                  aria-label={`${t.text} 삭제`}
                >
                  삭제
                </button>
              </div>
            ))}
          </div>

          {/* 할 일 추가 */}
          <form
            onSubmit={addTask}
            className="flex gap-2 mt-3"
          >
            <input
              value={input}
              onChange={(e) =>
                setInput(e.target.value)
              }
              placeholder="새 할 일을 입력하세요"
              className="border rounded-lg px-3 py-2 flex-1 min-w-0"
            />

            <button
              type="submit"
              className="bg-blue-600 text-white rounded-lg px-4"
            >
              추가
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
