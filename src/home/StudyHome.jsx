import { useEffect, useRef, useState } from "react";

// ============================================
// 1. 오늘의 할 일
// ============================================

function TodayTasks({
  tasks,
  todayKey,
  onAddTask,
  onToggleTask,
  onDeleteTask,
}) {
  const [taskInput, setTaskInput] = useState("");

  const completed = tasks.filter((task) => task.done).length;
  const completionRate = tasks.length
    ? Math.round((completed / tasks.length) * 100)
    : 0;

  function addTask(e) {
    e.preventDefault();
    if (!taskInput.trim()) return;

    onAddTask(todayKey, taskInput);
    setTaskInput("");
  }

  return (
    <section className="bg-white rounded-2xl shadow-sm border border-blue-100 p-5 lg:row-span-2 flex flex-col lg:min-h-[500px]">
      <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
        <h2 className="text-xl font-bold text-slate-800">오늘의 할 일</h2>

        <span className="text-sm font-semibold text-slate-500">
          {completed} / {tasks.length}개 완료
        </span>
      </div>

      {/* 할 일 완료율 */}
      <div className="flex items-center gap-3 mb-5">
        <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-500 rounded-full transition-all duration-300"
            style={{ width: `${completionRate}%` }}
          />
        </div>

        <span className="text-sm font-semibold text-slate-500 tabular-nums">
          {completionRate}%
        </span>
      </div>

      {/* 할 일 목록 */}
      <div className="flex-1 space-y-2 mb-5">
        {tasks.length === 0 ? (
          <p className="text-slate-400 text-sm py-12 text-center">
            오늘의 목표는?
          </p>
        ) : (
          tasks.map((task) => (
            <div
              key={task.id}
              className={
                "flex items-center gap-3 rounded-xl p-3 border transition-colors " +
                (task.done
                  ? "bg-blue-50 border-blue-100"
                  : "bg-slate-50 border-transparent")
              }
            >
              <input
                type="checkbox"
                checked={task.done}
                onChange={() => onToggleTask(task.id)}
                aria-label={`${task.text} 완료 여부`}
                className="w-5 h-5 accent-blue-600 shrink-0"
              />

              <span
                className={
                  "flex-1 min-w-0 break-words text-sm " +
                  (task.done ? "line-through text-slate-400" : "text-slate-700")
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

      {/* 할 일 추가 */}
      <form onSubmit={addTask} className="flex gap-2 mt-auto">
        <input
          value={taskInput}
          onChange={(e) => setTaskInput(e.target.value)}
          placeholder="오늘의 할 일을 적어보세요"
          className="flex-1 min-w-0 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-300"
        />

        <button
          type="submit"
          className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-4 py-2 font-semibold"
        >
          추가
        </button>
      </form>
    </section>
  );
}

// ============================================
// 2. 뽀모도로 타이머
// ============================================

function PomodoroTimer({
  onStudyFinished,
  onPomodoroActiveChange,
  studyCafeSeated = false,
}) {
  const [time, setTime] = useState(1500);
  const [isRunning, setIsRunning] = useState(false);
  const startedAtRef = useRef(null);

  // 남은 시간 화면 갱신

  useEffect(() => {
    if (!isRunning) return;

    function updateTimer() {
      if (startedAtRef.current === null) return;

      const elapsed = Math.max(
        0,
        Math.floor((Date.now() - startedAtRef.current) / 1000)
      );

      const remaining = Math.max(0, 1500 - elapsed);
      setTime(remaining);

      // 25분이 완료되면 자동으로 공부 시간 기록
      if (remaining === 0) {
        // 먼저 비워서 중복 저장 방지
        startedAtRef.current = null;

        // 25분 누적
        onStudyFinished?.(1500, Date.now());

        // 타이머 종료 및 페이지 이동 잠금 해제
        setIsRunning(false);
        onPomodoroActiveChange?.(false);
      }
    }

    updateTimer();

    const timer = setInterval(updateTimer, 250);

    return () => clearInterval(timer);
  }, [isRunning, onStudyFinished, onPomodoroActiveChange]);

  // 뽀모도로 시작
  function startPomodoro() {
    if (startedAtRef.current !== null || studyCafeSeated) {
      return;
    }

    startedAtRef.current = Date.now();
    setTime(1500);
    setIsRunning(true);

    // 다른 페이지 이동 잠금
    onPomodoroActiveChange?.(true);
  }

  // 초기화할 때 공부 시간을 누적 타이머에 저장
  function resetPomodoro() {
    if (startedAtRef.current !== null) {
      const finishedAt = Date.now();

      const elapsed = Math.max(
        0,
        Math.floor((finishedAt - startedAtRef.current) / 1000)
      );

      const studiedSeconds = Math.min(1500, elapsed);

      if (studiedSeconds > 0) {
        onStudyFinished?.(studiedSeconds, finishedAt);
      }
    }

    startedAtRef.current = null;
    setIsRunning(false);
    setTime(1500);
    onPomodoroActiveChange?.(false);
  }

  const minutes = Math.floor(time / 60);
  const seconds = time % 60;

  const label = `${minutes}:${String(seconds).padStart(2, "0")}`;

  const progress = Math.max(0, Math.min(100, ((1500 - time) / 1500) * 100));

  return (
    <section className="bg-white rounded-2xl shadow-sm border border-blue-100 p-5 min-w-0">
      <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
        <h2 className="text-xl font-bold text-slate-800">🍅 뽀모도로 타이머</h2>
      </div>

      {/* 원형 타이머와 버튼 */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-6 py-4">
        <div
          className="w-44 h-44 rounded-full p-2 shrink-0"
          style={{
            background: `conic-gradient(#3b82f6 ${progress}%, #e2e8f0 ${progress}% 100%)`,
          }}
        >
          <div className="w-full h-full rounded-full bg-white flex flex-col items-center justify-center">
            <p className="text-4xl font-bold text-slate-800 tabular-nums">
              {label}
            </p>

            <p className="text-sm text-slate-500 mt-2">집중 시간</p>
          </div>
        </div>

        <div className="flex flex-col gap-3 w-full sm:w-36">
          <button
            type="button"
            onClick={startPomodoro}
            disabled={isRunning || time === 0 || studyCafeSeated}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-5 py-3 rounded-xl font-semibold"
          >
            시작
          </button>

          <button
            type="button"
            onClick={resetPomodoro}
            className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-5 py-3 rounded-xl font-semibold"
          >
            초기화
          </button>
        </div>
      </div>

      <p className="text-xs text-center text-slate-400 mt-2">
        {studyCafeSeated
          ? "스터디카페 착석 중에는 시작할 수 없습니다"
          : isRunning
          ? "집중 진행 중!!"
          : time === 0
          ? "집중 완료"
          : "딱 25분만 집중해 볼까요?"}
      </p>
    </section>
  );
}

// ============================================
// 3. 빠른 메모
// ============================================

function loadNotes() {
  try {
    const saved = JSON.parse(localStorage.getItem("quickNotes") || "[]");

    if (!Array.isArray(saved)) return [];

    return saved.map((note, i) =>
      typeof note === "string" ? { id: `old-${i}`, text: note } : note
    );
  } catch {
    return [];
  }
}

function QuickNotes() {
  const [notes, setNotes] = useState(loadNotes);
  const [noteInput, setNoteInput] = useState("");

  // 메모 저장
  useEffect(() => {
    localStorage.setItem("quickNotes", JSON.stringify(notes));
  }, [notes]);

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
    <section className="bg-white rounded-2xl shadow-sm border border-blue-100 p-5 flex flex-col min-w-0">
      <h2 className="text-xl font-bold text-slate-800 mb-4">빠른 메모</h2>

      {/* 메모 입력 */}
      <form onSubmit={addNote} className="flex gap-2 mb-4">
        <input
          value={noteInput}
          onChange={(e) => setNoteInput(e.target.value)}
          placeholder="간단한 메모를 작성해보세요"
          className="flex-1 min-w-0 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
        />

        <button
          type="submit"
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl font-semibold"
        >
          추가
        </button>
      </form>

      {/* 메모 목록 */}
      {notes.length === 0 ? (
        <p className="text-slate-400 text-sm py-5 text-center">
          반짝 떠오르는 생각 잡아두기!
        </p>
      ) : (
        <div className="space-y-2 max-h-60 overflow-y-auto">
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
  );
}

// ============================================
// 4. 홈 화면 통합 컴포넌트
// ============================================

export default function StudyHome({
  tasks,
  todayKey,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onStudyFinished,
  onPomodoroActiveChange,
  studyCafeSeated = false,
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
      {/* 왼쪽: 오늘의 할 일 */}
      <TodayTasks
        tasks={tasks}
        todayKey={todayKey}
        onAddTask={onAddTask}
        onToggleTask={onToggleTask}
        onDeleteTask={onDeleteTask}
      />

      {/* 오른쪽 위: 뽀모도로만 표시 */}
      <PomodoroTimer
        onStudyFinished={onStudyFinished}
        onPomodoroActiveChange={onPomodoroActiveChange}
        studyCafeSeated={studyCafeSeated}
      />

      {/* 오른쪽 아래: 빠른 메모 */}
      <QuickNotes />
    </div>
  );
}
