
import { useEffect, useState } from "react";

function loadNotes() {
  try {
    const saved = JSON.parse(
      localStorage.getItem("quickNotes") || "[]"
    );
    if (!Array.isArray(saved)) return [];

    return saved.map((note, i) =>
      typeof note === "string"
        ? { id: `old-${i}`, text: note }
        : note
    );
  } catch {
    return [];
  }
}

export default function Dashboard({
  tasks,
  onAddTask,
  onToggleTask,
  onDeleteTask,
}) {
  const [taskInput, setTaskInput] = useState("");
  const [notes, setNotes] = useState(loadNotes);
  const [noteInput, setNoteInput] = useState("");

  // 기존 뽀모도로 타이머 유지
  const [time, setTime] = useState(1500);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    let timer;
    if (isRunning && time > 0) {
      timer = setInterval(() => setTime((t) => t - 1), 1000);
    }
    return () => clearInterval(timer);
  }, [isRunning, time]);

  useEffect(() => {
    localStorage.setItem("quickNotes", JSON.stringify(notes));
  }, [notes]);

  const now = new Date();
  const todayKey = now.toLocaleDateString("sv-SE");

  const todayTasks = tasks.filter((t) => t.date === todayKey);
  const completed = todayTasks.filter((t) => t.done).length;

  const dateLabel = now.toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  });

  function formatTime() {
    const min = Math.floor(time / 60);
    const sec = time % 60;
    return `${min}:${String(sec).padStart(2, "0")}`;
  }

  function addTask(e) {
    e.preventDefault();
    if (!taskInput.trim()) return;
    onAddTask(todayKey, taskInput);
    setTaskInput("");
  }

  function addNote(e) {
    e.preventDefault();
    if (!noteInput.trim()) return;

    setNotes((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random()}`,
        text: noteInput.trim(),
      },
    ]);
    setNoteInput("");
  }

  function deleteNote(id) {
    setNotes((prev) => prev.filter((note) => note.id !== id));
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-blue-100 via-blue-50 to-slate-50 p-4 md:p-6 font-sans">
      <div className="max-w-7xl mx-auto">
        {/* 헤더 */}
        <header className="mb-6">
          <h1 className="text-3xl font-bold text-slate-800">
            🏠 나의 학습 대시보드
          </h1>
          <p className="text-slate-500 mt-2">
            {dateLabel}
          </p>
          <p className="text-slate-500 text-sm mt-1">
            오늘의 학습 목표를 확인하고 차근차근 완료해 보세요.
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* 오늘의 할 일 */}
          <section className="bg-white rounded-2xl shadow-sm border border-blue-100 p-5 lg:col-span-2">
            <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
              <h2 className="text-xl font-bold text-slate-800">
                ✅ 오늘의 할 일
              </h2>
              <span className="text-sm font-semibold text-blue-600 bg-blue-50 rounded-full px-3 py-1">
                {completed} / {todayTasks.length} 완료
              </span>
            </div>

            <div className="space-y-2 mb-4">
              {todayTasks.length === 0 ? (
                <p className="text-slate-400 text-sm py-5 text-center">
                  오늘 등록된 할 일이 없습니다.
                </p>
              ) : (
                todayTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center gap-3 rounded-xl bg-slate-50 p-3"
                  >
                    <input
                      type="checkbox"
                      checked={task.done}
                      onChange={() => onToggleTask(task.id)}
                      aria-label={`${task.text} 완료 여부`}
                      className="w-4 h-4 accent-blue-600 shrink-0"
                    />

                    <span
                      className={
                        "flex-1 min-w-0 break-words text-sm " +
                        (task.done
                          ? "line-through text-slate-400"
                          : "text-slate-700")
                      }
                    >
                      {task.text}
                    </span>

                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      className="text-red-500 text-sm hover:bg-red-50 px-2 py-1 rounded-lg shrink-0"
                      aria-label={`${task.text} 삭제`}
                    >
                      삭제
                    </button>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={addTask} className="flex gap-2">
              <input
                value={taskInput}
                onChange={(e) => setTaskInput(e.target.value)}
                placeholder="오늘 할 일을 입력하세요"
                className="flex-1 min-w-0 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-300"
              />
              <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-4 py-2 font-semibold"
              >
                추가
              </button>
            </form>

            <p className="text-xs text-slate-400 mt-3">
              📅 캘린더의 오늘 날짜와 연동됩니다.
            </p>
          </section>

          {/* 뽀모도로 타이머 */}
          <section className="bg-white rounded-2xl shadow-sm border border-blue-100 p-5">
            <h2 className="text-xl font-bold text-slate-800 mb-4">
              ⏱️ Pomodoro Timer
            </h2>

            <div className="bg-blue-50 rounded-2xl py-7 text-center">
              <p className="text-sm text-slate-500 mb-2">
                집중 시간 · 25분
              </p>
              <p className="text-5xl font-bold text-slate-800 tracking-wide tabular-nums">
                {formatTime()}
              </p>
              <p className="text-sm text-blue-600 mt-3">
                {isRunning && time > 0
                  ? "집중 진행 중"
                  : time === 0
                    ? "집중 시간 완료"
                    : "집중할 준비가 되었나요?"}
              </p>
            </div>

            <div className="flex justify-center gap-3 mt-5">
              <button
                onClick={() => setIsRunning(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-xl font-semibold"
              >
                시작
              </button>

              <button
                onClick={() => {
                  setIsRunning(false);
                  setTime(1500);
                }}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-6 py-2 rounded-xl font-semibold"
              >
                초기화
              </button>
            </div>
          </section>

          {/* 빠른 메모 */}
          <section className="bg-white rounded-2xl shadow-sm border border-blue-100 p-5">
            <h2 className="text-xl font-bold text-slate-800 mb-4">
              📝 빠른 메모
            </h2>

            <form onSubmit={addNote} className="flex gap-2 mb-4">
              <input
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="새 메모를 작성하세요"
                className="flex-1 min-w-0 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-300"
              />
              <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl font-semibold"
              >
                추가
              </button>
            </form>

            {notes.length === 0 ? (
              <p className="text-slate-400 text-sm py-5 text-center">
                아직 작성한 메모가 없습니다.
              </p>
            ) : (
              <div className="space-y-2">
                {notes.map((note) => (
                  <div
                    key={note.id}
                    className="flex items-start gap-3 bg-slate-50 rounded-xl p-3"
                  >
                    <span className="flex-1 min-w-0 text-sm text-slate-700 whitespace-pre-wrap break-words">
                      {note.text}
                    </span>

                    <button
                      type="button"
                      onClick={() => deleteNote(note.id)}
                      className="text-red-500 hover:bg-red-50 rounded-lg px-2 py-1 text-sm shrink-0"
                      aria-label="메모 삭제"
                    >
                      삭제
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

        </div>
      </div>
    </main>
  );
}
