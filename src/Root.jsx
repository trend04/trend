import { useEffect, useState } from "react";
import App from "./App";
import StudyTest from "./studyroom/StudyTest";
import StudyCalendar from "./calendar/StudyCalendar";
import Login from "./auth/Login";
import {
  makeHash,
  getUser,
  createUser,
  saveData,
  mergeStudyTime,
  mergeTasks,
} from "./auth/auth";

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

// 저장된 로그인 정보 (없으면 null = 로그인 안 한 상태)
function loadUserInfo() {
  try {
    const info = JSON.parse(localStorage.getItem("user"));
    return info?.key ? info : null;
  } catch {
    return null;
  }
}

export default function Root() {
  const [page, setPage] = useState("홈");
  const [tasks, setTasks] = useState(loadTasks);
  const [studyTime, setStudyTime] = useState(loadStudyTime);

  // 로그인 정보와 서버 동기화 여부
  const [user, setUser] = useState(loadUserInfo);
  const [synced, setSynced] = useState(false);
  const [showLogin, setShowLogin] = useState(false); // 로그인/가입 화면 표시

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

  // 앱을 다시 열었을 때: 저장된 로그인 정보로 서버 데이터를 불러오기
  useEffect(() => {
    if (!user?.key || synced) return;

    getUser(user.key)
      .then((remote) => {
        if (!remote || remote.pinHash !== user.hash) {
          logout(false); // 정보가 맞지 않으면 로그아웃
          return;
        }
        setStudyTime((prev) => mergeStudyTime(remote.studyTime, prev));
        setTasks((prev) => mergeTasks(remote.tasks, prev));
        setSynced(true);
      })
      .catch(() => {}); // 인터넷이 안 되면 이 기기 데이터만 사용
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // 로그인 상태이고 서버 데이터를 불러온 뒤에는 변경될 때마다 서버에 저장
  useEffect(() => {
    if (!user?.key || !synced) return;
    saveData(user.key, studyTime, tasks).catch(() => {});
  }, [studyTime, tasks, user, synced]);

  // 닉네임 + PIN 입력 (없으면 가입, 있으면 로그인). 실패하면 안내 문구를 돌려줌
  async function enter(nick, pin) {
    try {
      const key = nick.toLowerCase();
      const hash = await makeHash(key, pin);
      const remote = await getUser(key);

      if (remote) {
        if (remote.pinHash !== hash) return "PIN이 맞지 않아요.";
        setStudyTime((prev) => mergeStudyTime(remote.studyTime, prev));
        setTasks((prev) => mergeTasks(remote.tasks, prev));
      } else {
        await createUser(key, nick, hash, studyTime, tasks);
      }

      const info = { key, nick: remote?.nick || nick, hash };
      localStorage.setItem("user", JSON.stringify(info));
      setUser(info);
      setSynced(true);
      setShowLogin(false);
      return "";
    } catch {
      return "서버에 연결하지 못했어요. 인터넷을 확인해 주세요.";
    }
  }

  // 로그아웃 (이 기기의 데이터는 비워서 다른 사람 계정에 섞이지 않게 함)
  function logout(clearData = true) {
    localStorage.removeItem("user");
    if (clearData && user?.key) {
      setStudyTime({});
      setTasks([]);
    }
    setSynced(false);
    setPage("홈");
    setUser(null);
  }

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

  // 로그인/가입 버튼을 누르면 로그인 화면으로 이동
  if (showLogin) {
    return <Login onEnter={enter} onBack={() => setShowLogin(false)} />;
  }

  return (
    <div>
      {/* 탭 메뉴 */}
      <nav className="flex gap-2 p-3 border-b bg-white items-center">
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

        {/* 오른쪽 끝: 로그인 / 가입 또는 사용자 정보 */}
        <div className="ml-auto flex items-center gap-3 text-sm text-slate-600">
          {user && <span className="font-semibold">{user.nick}</span>}
          <button
            type="button"
            onClick={() => (user ? logout() : setShowLogin(true))}
            disabled={pomodoroActive || (studyCafeSeated && !studyCafeResting)}
            className={
              user
                ? "px-3 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 disabled:opacity-40"
                : "px-3 py-1 rounded-lg text-blue-600 font-semibold hover:bg-blue-50 disabled:opacity-40"
            }
          >
            {user ? "로그아웃" : "로그인 / 가입"}
          </button>
        </div>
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
          defaultName={user?.nick}
          studyTime={studyTime}
          onStudyFinished={recordStudySession}
          onSeatedChange={setStudyCafeSeated}
          onRestChange={setStudyCafeResting}
        />
      </div>
    </div>
  );
}