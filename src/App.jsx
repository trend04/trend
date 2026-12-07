
import { useEffect, useRef, useState } from "react";

// 빠른 메모 불러오기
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

// 공부 시간을 HH:MM:SS 형태로 표시
function formatStudyTime(value) {
  const total = Math.max(
    0,
    Math.floor(Number(value) || 0)
  );

  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;

  return [hours, minutes, seconds]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

export default function Dashboard({
  tasks,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  studyTime = {},
  onStudyFinished,
  onPomodoroActiveChange,
  studyCafeSeated = false,
}) {
  // 할 일
  const [taskInput, setTaskInput] = useState("");

  // 빠른 메모
  const [notes, setNotes] = useState(loadNotes);
  const [noteInput, setNoteInput] = useState("");

  // 캐러셀: 0 = 뽀모도로, 1 = 순공 시간
  const [timerSlide, setTimerSlide] = useState(0);

  // 뽀모도로 타이머
  const [time, setTime] = useState(1500);
  const [isRunning, setIsRunning] = useState(false);
  const startedAtRef = useRef(null);

  // 뽀모도로 시간 계산
  useEffect(() => {
    if (!isRunning) return;

    function updateTimer() {
      if (startedAtRef.current === null) return;

      const elapsed = Math.max(
        0,
        Math.floor(
          (Date.now() - startedAtRef.current) / 1000
        )
      );

      const remaining = Math.max(0, 1500 - elapsed);

      setTime(remaining);

      // 완료 후에도 초기화 전까지 기록 대기
      if (remaining === 0) {
        setIsRunning(false);
      }
    }

    updateTimer();

    const timer = setInterval(updateTimer, 250);

    return () => clearInterval(timer);
  }, [isRunning]);

  // 뽀모도로 시작
  function startPomodoro() {
    if (
      startedAtRef.current !== null ||
      studyCafeSeated
    ) {
      return;
    }

    startedAtRef.current = Date.now();

    setTime(1500);
    setIsRunning(true);

    // 다른 탭 이동 잠금
    onPomodoroActiveChange?.(true);
  }

  // 초기화 시 공부 시간 누적
  function resetPomodoro() {
    if (startedAtRef.current !== null) {
      const finishedAt = Date.now();

      const elapsed = Math.max(
        0,
        Math.floor(
          (finishedAt - startedAtRef.current) / 1000
        )
      );

      const studiedSeconds = Math.min(1500, elapsed);

      if (studiedSeconds > 0) {
        onStudyFinished?.(
          studiedSeconds,
          finishedAt
        );
      }
    }

    startedAtRef.current = null;

    setIsRunning(false);
    setTime(1500);

    // 다른 탭 이동 잠금 해제
    onPomodoroActiveChange?.(false);
  }

  // 빠른 메모 저장
  useEffect(() => {
    localStorage.setItem(
      "quickNotes",
      JSON.stringify(notes)
    );
  }, [notes]);

  const now = new Date();
  const todayKey = now.toLocaleDateString("sv-SE");

  // 오늘의 할 일
  const todayTasks = tasks.filter(
    (task) => task.date === todayKey
  );

  const completed = todayTasks.filter(
    (task) => task.done
  ).length;

  const completionRate =
    todayTasks.length > 0
      ? Math.round(
          (completed / todayTasks.length) * 100
        )
      : 0;

  // 오늘의 누적 순공 시간
  const todayStudySeconds = Math.max(
    0,
    Number(studyTime[todayKey]) || 0
  );

  const dateLabel = now.toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  });

  // 뽀모도로 남은 시간 표시
  function formatTime() {
    const minutes = Math.floor(time / 60);
    const seconds = time % 60;

    return `${minutes}:${String(seconds).padStart(2, "0")}`;
  }

  // 원형 타이머 진행률
  const pomodoroProgress = Math.max(
    0,
    Math.min(100, ((1500 - time) / 1500) * 100)
  );

  // 캐러셀 전환
  function changeTimerSlide() {
    setTimerSlide((prev) => (prev === 0 ? 1 : 0));
  }

  // 할 일 추가
  function addTask(e) {
    e.preventDefault();

    if (!taskInput.trim()) return;

    onAddTask(todayKey, taskInput);
    setTaskInput("");
  }

  // 메모 추가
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

  // 메모 삭제
  function deleteNote(id) {
    setNotes((prev) =>
      prev.filter((note) => note.id !== id)
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-blue-100 via-blue-50 to-slate-50 p-4 md:p-6 font-sans">
      <div className="max-w-7xl mx-auto">

        {/* 대시보드 제목 */}
        <header className="mb-6">
          <h1 className="text-3xl font-bold text-slate-800">
            나의 학습 대시보드
          </h1>

          <p className="text-slate-500 mt-2">
            {dateLabel}
          </p>

          <p className="text-slate-500 text-sm mt-1">
            오늘의 학습 목표를 확인하고 차근차근 완료해 보세요.
          </p>
        </header>

        {/* 전체 레이아웃 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">

          {/* 왼쪽: 오늘의 할 일 */}
          <section className="bg-white rounded-2xl shadow-sm border border-blue-100 p-5 lg:row-span-2 flex flex-col lg:min-h-[500px]">

            <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
              <h2 className="text-xl font-bold text-slate-800">
                오늘의 할 일
              </h2>

              <span className="text-sm font-semibold text-slate-500">
                {completed} / {todayTasks.length}개 완료
              </span>
            </div>

            {/* 할 일 완료율 */}
            <div className="flex items-center gap-3 mb-5">
              <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-500 rounded-full transition-all duration-300"
                  style={{
                    width: `${completionRate}%`,
                  }}
                />
              </div>

              <span className="text-sm font-semibold text-slate-500 tabular-nums">
                {completionRate}%
              </span>
            </div>

            {/* 할 일 목록 */}
            <div className="flex-1 space-y-2 mb-5">
              {todayTasks.length === 0 ? (
                <p className="text-slate-400 text-sm py-12 text-center">
                  오늘 등록된 할 일이 없습니다.
                </p>
              ) : (
                todayTasks.map((task) => (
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
                      onChange={() =>
                        onToggleTask(task.id)
                      }
                      aria-label={`${task.text} 완료 여부`}
                      className="w-5 h-5 accent-blue-600 shrink-0"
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
                      onClick={() =>
                        onDeleteTask(task.id)
                      }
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
            <form
              onSubmit={addTask}
              className="flex gap-2 mt-auto"
            >
              <input
                value={taskInput}
                onChange={(e) =>
                  setTaskInput(e.target.value)
                }
                placeholder="새 할 일을 입력하세요"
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

          {/* 오른쪽 위: 뽀모도로 + 순공 시간 캐러셀 */}
          <section className="bg-white rounded-2xl shadow-sm border border-blue-100 p-5 min-w-0">

            {/* 캐러셀 제목 및 좌우 버튼 */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="text-xl font-bold text-slate-800">
                학습 타이머
              </h2>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={changeTimerSlide}
                  aria-label="이전 타이머 화면"
                  className="w-9 h-9 rounded-full bg-slate-100 hover:bg-blue-100 text-slate-600 font-bold"
                >
                  ‹
                </button>

                <span className="text-xs text-slate-500 tabular-nums min-w-9 text-center">
                  {timerSlide + 1} / 2
                </span>

                <button
                  type="button"
                  onClick={changeTimerSlide}
                  aria-label="다음 타이머 화면"
                  className="w-9 h-9 rounded-full bg-slate-100 hover:bg-blue-100 text-slate-600 font-bold"
                >
                  ›
                </button>
              </div>
            </div>

            {/* 캐러셀 선택 탭 */}
            <div className="grid grid-cols-2 gap-2 mb-5 bg-slate-100 rounded-xl p-1">
              <button
                type="button"
                onClick={() => setTimerSlide(0)}
                className={
                  "px-3 py-2 rounded-lg text-sm font-semibold transition-colors " +
                  (timerSlide === 0
                    ? "bg-white text-blue-700 shadow-sm"
                    : "text-slate-500 hover:text-slate-700")
                }
              >
                🍅 뽀모도로
              </button>

              <button
                type="button"
                onClick={() => setTimerSlide(1)}
                className={
                  "px-3 py-2 rounded-lg text-sm font-semibold transition-colors " +
                  (timerSlide === 1
                    ? "bg-white text-blue-700 shadow-sm"
                    : "text-slate-500 hover:text-slate-700")
                }
              >
                📚 순공 시간
              </button>
            </div>

            {/* 슬라이드 영역 */}
            <div className="overflow-hidden min-w-0">
              <div
                className="flex transition-transform duration-300 ease-in-out"
                style={{
                  width: "200%",
                  transform: `translateX(-${timerSlide * 50}%)`,
                }}
              >

                {/* 첫 번째 슬라이드: 뽀모도로 */}
                <div className="w-1/2 shrink-0 min-w-0 px-1">
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-6 py-4">

                    {/* 원형 타이머 */}
                    <div
                      className="w-44 h-44 rounded-full p-2 shrink-0"
                      style={{
                        background: `conic-gradient(#3b82f6 ${pomodoroProgress}%, #e2e8f0 ${pomodoroProgress}% 100%)`,
                      }}
                    >
                      <div className="w-full h-full rounded-full bg-white flex flex-col items-center justify-center">
                        <p className="text-4xl font-bold text-slate-800 tabular-nums">
                          {formatTime()}
                        </p>

                        <p className="text-sm text-slate-500 mt-2">
                          집중 시간
                        </p>
                      </div>
                    </div>

                    {/* 타이머 버튼 */}
                    <div className="flex flex-col gap-3 w-full sm:w-36">
                      <button
                        type="button"
                        onClick={startPomodoro}
                        disabled={
                          isRunning ||
                          time === 0 ||
                          studyCafeSeated
                        }
                        className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-5 py-3 rounded-xl font-semibold"
                      >
                        ▶ 시작
                      </button>

                      <button
                        type="button"
                        onClick={resetPomodoro}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-5 py-3 rounded-xl font-semibold"
                      >
                        ↺ 초기화
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-center text-slate-400 mt-2">
                    {studyCafeSeated
                      ? "스터디카페 착석 중에는 시작할 수 없습니다."
                      : isRunning
                        ? "집중 진행 중 · 초기화 시 기록됩니다."
                        : time === 0
                          ? "집중 완료 · 초기화를 눌러 기록하세요."
                          : "25분 집중 시간을 시작해 보세요."}
                  </p>
                </div>

                {/* 두 번째 슬라이드: 순공 시간 */}
                <div className="w-1/2 shrink-0 min-w-0 px-1">
                  <div className="bg-blue-50 rounded-2xl px-4 py-8 min-h-[205px] flex flex-col items-center justify-center text-center">
                    <p className="text-sm font-semibold text-slate-500 mb-3">
                      오늘의 누적 순공 시간
                    </p>

                    <p className="text-4xl font-bold text-blue-700 tabular-nums">
                      {formatStudyTime(todayStudySeconds)}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* 캐러셀 위치 표시 */}
            <div className="flex justify-center gap-2 mt-5">
              <button
                type="button"
                onClick={() => setTimerSlide(0)}
                aria-label="뽀모도로 슬라이드로 이동"
                className={
                  "h-2 rounded-full transition-all " +
                  (timerSlide === 0
                    ? "w-6 bg-blue-600"
                    : "w-2 bg-slate-300")
                }
              />

              <button
                type="button"
                onClick={() => setTimerSlide(1)}
                aria-label="순공 시간 슬라이드로 이동"
                className={
                  "h-2 rounded-full transition-all " +
                  (timerSlide === 1
                    ? "w-6 bg-blue-600"
                    : "w-2 bg-slate-300")
                }
              />
            </div>
          </section>

          {/* 오른쪽 아래: 빠른 메모 */}
          <section className="bg-white rounded-2xl shadow-sm border border-blue-100 p-5 flex flex-col min-w-0">
            <h2 className="text-xl font-bold text-slate-800 mb-4">
              📝 빠른 메모
            </h2>

            <form
              onSubmit={addNote}
              className="flex gap-2 mb-4"
            >
              <input
                value={noteInput}
                onChange={(e) =>
                  setNoteInput(e.target.value)
                }
                placeholder="새 메모를 작성하세요"
                className="flex-1 min-w-0 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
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
                      onClick={() =>
                        deleteNote(note.id)
                      }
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
