
import { useState } from "react";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import "./calendar.css";

const toKey = (date) => date.toLocaleDateString("sv-SE");

const toTime = (sec) =>
  `${Math.floor(sec / 3600)}시간 ${Math.floor((sec % 3600) / 60)}분`;

export default function StudyCalendar({
  tasks,
  onAddTask,
  onToggleTask,
  onDeleteTask,
}) {
  const [date, setDate] = useState(new Date());
  const [input, setInput] = useState("");

  let studyTime = {};
  try {
    studyTime = JSON.parse(localStorage.getItem("studyTime")) || {};
  } catch {
    studyTime = {};
  }

  const todayTasks = tasks.filter((t) => t.date === toKey(date));

  function addTask(e) {
    e.preventDefault();
    if (!input.trim()) return;
    onAddTask(toKey(date), input);
    setInput("");
  }

  function showMark({ date }) {
    const key = toKey(date);
    const sec = studyTime[key] || 0;

    return (
      <>
        {tasks.some((t) => t.date === key) && (
          <span className="dot" />
        )}
        {sec > 0 && <span className="study">{toTime(sec)}</span>}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-blue-50 p-4 md:p-6">
      <h1 className="text-3xl font-bold mb-5 text-slate-800">
        학습 캘린더
      </h1>

      <div className="flex flex-wrap gap-4 items-start">
        <div className="flex-[2] min-w-[320px] bg-white rounded-2xl p-5">
          <Calendar
            value={date}
            onChange={setDate}
            locale="ko-KR"
            calendarType="gregory"
            formatDay={(locale, d) => d.getDate()}
            tileContent={showMark}
            minDetail="month"
            next2Label={null}
            prev2Label={null}
          />
        </div>

        <div className="flex-1 min-w-[280px] bg-white rounded-2xl p-5">
          <h2 className="text-xl font-bold">
            {date.getMonth() + 1}월 {date.getDate()}일
          </h2>

          <p className="font-semibold mt-4">순공 시간</p>
          <p className="text-2xl font-bold">
            {toTime(studyTime[toKey(date)] || 0)}
          </p>

          <p className="font-semibold mt-5 mb-2">할 일</p>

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
                  onChange={() => onToggleTask(t.id)}
                  aria-label={`${t.text} 완료 여부`}
                  className="w-4 h-4 accent-blue-600"
                />

                <span
                  className={
                    "flex-1 min-w-0 break-words text-sm " +
                    (t.done ? "line-through text-gray-400" : "")
                  }
                >
                  {t.text}
                </span>

                <button
                  type="button"
                  onClick={() => onDeleteTask(t.id)}
                  className="text-red-500 hover:bg-red-50 rounded-md px-2 py-1 text-sm"
                  aria-label={`${t.text} 삭제`}
                >
                  삭제
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={addTask} className="flex gap-2 mt-3">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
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
