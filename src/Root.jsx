
import { useEffect, useState } from "react";
import App from "./App";
import StudyTest from "./studyroom/StudyTest";
import StudyCalendar from "./calendar/StudyCalendar";

const pages = ["홈", "캘린더", "스터디카페"];

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem("tasks") || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export default function Root() {
  const [page, setPage] = useState("홈");
  const [tasks, setTasks] = useState(loadTasks);

  // 홈과 캘린더의 할 일을 동일하게 저장
  useEffect(() => {
    localStorage.setItem("tasks", JSON.stringify(tasks));
  }, [tasks]);

  function addTask(date, text) {
    if (!text.trim()) return;

    setTasks((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random()}`,
        date,
        text: text.trim(),
        done: false,
      },
    ]);
  }

  function toggleTask(id) {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, done: !t.done } : t
      )
    );
  }

  function deleteTask(id) {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }

  const taskProps = {
    tasks,
    onAddTask: addTask,
    onToggleTask: toggleTask,
    onDeleteTask: deleteTask,
  };

  return (
    <div>
      <nav className="flex gap-2 p-3 border-b bg-white">
        {pages.map((p) => (
          <button
            key={p}
            onClick={() => setPage(p)}
            className={
              "px-4 py-2 rounded-lg text-sm font-semibold transition-colors " +
              (page === p
                ? "bg-blue-600 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-blue-50")
            }
          >
            {p}
          </button>
        ))}
      </nav>

      {/* 홈은 숨겨도 타이머가 유지되도록 함 */}
      <div hidden={page !== "홈"}>
        <App {...taskProps} />
      </div>

      {page === "캘린더" && (
        <StudyCalendar {...taskProps} />
      )}

      <div hidden={page !== "스터디카페"}>
        <StudyTest isActive={page === "스터디카페"} />
      </div>
    </div>
  );
}
