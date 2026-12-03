import { useState } from "react";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import "./calendar.css";

// 날짜를 2026-12-01 형식으로 바꾸기
const toKey = (date) => date.toLocaleDateString("sv-SE");

// 초를 몇시간 몇분으로 바꾸기
const toTime = (sec) => `${Math.floor(sec / 3600)}시간 ${Math.floor((sec % 3600) / 60)}분`;

export default function StudyCalendar() {
  const [date, setDate] = useState(new Date());
  const [tasks, setTasks] = useState(JSON.parse(localStorage.getItem("tasks")) || []);
  const [input, setInput] = useState("");
  const studyTime = JSON.parse(localStorage.getItem("studyTime")) || {};

  // 선택한 날짜의 할 일
  const todayTasks = tasks.filter((t) => t.date === toKey(date));

  // 화면과 저장소에 같이 저장
  function saveTasks(list) {
    setTasks(list);
    localStorage.setItem("tasks", JSON.stringify(list));
  }

  function addTask() {
    if (input.trim() === "") return;
    saveTasks([...tasks, { id: Date.now(), date: toKey(date), text: input, done: false }]);
    setInput("");
  }

  function checkTask(id) {
    saveTasks(tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  }

  // 날짜 칸에 할 일 점과 공부 시간 표시
  function showMark({ date }) {
    const sec = studyTime[toKey(date)];
    return (
      <>
        {tasks.some((t) => t.date === toKey(date)) && <span className="dot" />}
        {sec > 0 && <span className="study">{toTime(sec)}</span>}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-blue-50 p-6">
      <h1 className="text-3xl font-bold mb-5">학습 캘린더</h1>

      <div className="flex flex-wrap gap-4 items-start">
        {/* 달력 */}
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

        {/* 선택한 날짜 정보 */}
        <div className="flex-1 min-w-[280px] bg-white rounded-2xl p-5">
          <h2 className="text-xl font-bold">{date.getMonth() + 1}월 {date.getDate()}일</h2>

          <p className="font-semibold mt-4">순공 시간</p>
          <p className="text-2xl font-bold">{toTime(studyTime[toKey(date)] || 0)}</p>

          <p className="font-semibold mt-5 mb-2">할 일</p>
          {todayTasks.map((t) => (
            <label key={t.id} className="flex gap-2 py-1">
              <input type="checkbox" checked={t.done} onChange={() => checkTask(t.id)} />
              <span className={t.done ? "line-through text-gray-400" : ""}>{t.text}</span>
            </label>
          ))}

          <div className="flex gap-2 mt-3">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="새 할 일을 입력하세요"
              className="border rounded-lg px-3 py-2 flex-1 min-w-0"
            />
            <button onClick={addTask} className="bg-blue-600 text-white rounded-lg px-4">추가</button>
          </div>
        </div>
      </div>
    </div>
  );
}