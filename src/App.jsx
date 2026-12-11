import PageBanner from "./components/PageBanner";
import StudyHome from "./home/StudyHome";
import "./home/home.css";

const dateKey = (date) => date.toLocaleDateString("sv-SE");

function formatStudyTime(value) {
  const total = Math.max(0, Math.floor(Number(value) || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;

  return [hours, minutes, seconds]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

export default function App({
  tasks = [],
  onAddTask,
  onToggleTask,
  onDeleteTask,
  studyTime = {},
  onStudyFinished,
  onPomodoroActiveChange,
  studyCafeSeated = false,
}) {
  const now = new Date();
  const todayKey = dateKey(now);
  const todayTasks = tasks.filter((task) => task.date === todayKey);
  const completed = todayTasks.filter((task) => task.done).length;
  const todayStudySeconds = Math.max(0, Number(studyTime[todayKey]) || 0);

  const dateLabel = now.toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  });

  return (
    <main className="home-page">
      <div className="home-inner">
        <PageBanner
          icon="target"
          title="나의 학습 대시보드"
          sub={dateLabel}
          subIcon="calendar"
          right={
            <div className="home-header-stats">
              <div className="home-header-stat">
                <p className="text-xs text-slate-500 mb-1">
                  오늘 완료한 할 일
                </p>
                <p className="text-lg font-bold text-slate-800 tabular-nums">
                  {completed} / {todayTasks.length}개
                </p>
              </div>

              <div className="home-header-stat">
                <p className="text-xs text-slate-500 mb-1">
                  오늘의 순공 시간
                </p>
                <p className="text-lg font-bold text-blue-600 tabular-nums">
                  {formatStudyTime(todayStudySeconds)}
                </p>
              </div>
            </div>
          }
        />

        <StudyHome
          tasks={todayTasks}
          todayKey={todayKey}
          onAddTask={onAddTask}
          onToggleTask={onToggleTask}
          onDeleteTask={onDeleteTask}
          onStudyFinished={onStudyFinished}
          onPomodoroActiveChange={onPomodoroActiveChange}
          studyCafeSeated={studyCafeSeated}
        />
      </div>
    </main>
  );
}