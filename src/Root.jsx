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

function loadStudyTime() {
  try {
    const saved = JSON.parse(localStorage.getItem("studyTime") || "{}");

    return saved && typeof saved === "object" && !Array.isArray(saved)
      ? saved
      : {};
  } catch {
    return {};
  }
}

export default function Root() {
  const [page, setPage] = useState("홈");
  const [tasks, setTasks] = useState(loadTasks);
  const [studyTime, setStudyTime] = useState(loadStudyTime);

  // 타이머 사용 상태
  const [pomodoroActive, setPomodoroActive] = useState(false);
  const [studyCafeSeated, setStudyCafeSeated] = useState(false);
  const [studyCafeResting, setStudyCafeResting] = useState(false);

  // 할 일 저장
  useEffect(() => {
    localStorage.setItem("tasks", JSON.stringify(tasks));
  }, [tasks]);

  // 날짜별 순공 시간 저장
  useEffect(() => {
    localStorage.setItem("studyTime", JSON.stringify(studyTime));
  }, [studyTime]);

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
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
  }

  function deleteTask(id) {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }

  // 뽀모도로 초기화 또는 스터디카페 퇴실 시 호출
  function recordStudySession(seconds, finishedAt = Date.now()) {
    const addedSeconds = Math.max(0, Math.floor(Number(seconds) || 0));

    if (addedSeconds === 0) return;

    const dateKey = new Date(finishedAt).toLocaleDateString("sv-SE");

    setStudyTime((prev) => ({
      ...prev,
      [dateKey]: (Number(prev[dateKey]) || 0) + addedSeconds,
    }));
  }

  const taskProps = {
    tasks,
    onAddTask: addTask,
    onToggleTask: toggleTask,
    onDeleteTask: deleteTask,
  };

  return (
    <div>
      {/* 탭 메뉴 */}
      <nav className="flex gap-2 p-3 border-b bg-white">
        {pages.map((p) => {
          // 뽀모도로 사용 중 다른 탭 잠금
          const lockedByPomodoro = pomodoroActive && p !== "홈";

          // 스터디카페 착석 중 다른 탭 잠금
          const lockedByStudyCafe =
            studyCafeSeated && !studyCafeResting && p !== "스터디카페";

          const locked = lockedByPomodoro || lockedByStudyCafe;

          return (
            <button
              key={p}
              type="button"
              disabled={locked}
              onClick={() => {
                if (!locked) setPage(p);
              }}
              className={
                "px-4 py-2 rounded-lg text-sm font-semibold transition-colors " +
                (page === p
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-blue-50") +
                (locked ? " opacity-40 cursor-not-allowed" : "")
              }
            >
              {p}
            </button>
          );
        })}
      </nav>

      {/* 홈 - 뽀모도로 상태 유지 */}
      <div hidden={page !== "홈"}>
        <App
          {...taskProps}
          studyTime={studyTime}
          onStudyFinished={recordStudySession}
          onPomodoroActiveChange={setPomodoroActive}
          studyCafeSeated={studyCafeSeated}
        />
      </div>

      {/* 캘린더 */}
      {page === "캘린더" && (
        <StudyCalendar {...taskProps} studyTime={studyTime} />
      )}

      {/* 스터디카페 */}
      <div hidden={page !== "스터디카페"}>
        <StudyTest
          isActive={page === "스터디카페"}
          studyTime={studyTime}
          onStudyFinished={recordStudySession}
          onSeatedChange={setStudyCafeSeated}
          onRestChange={setStudyCafeResting}
        />
      </div>
    </div>
  );
}