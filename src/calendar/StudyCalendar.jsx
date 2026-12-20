import { useState, useEffect } from "react";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import Icon from "../components/Icon";
import PageBanner from "../components/PageBanner";
import "./calendar.css";

// 날짜를 2026-12-01 형식으로 바꾸기
const toKey = (date) => date.toLocaleDateString("sv-SE");

// 공휴일 API 주소 (공공데이터포털 - 한국천문연구원 특일 정보)
// 인증키는 .env 파일의 VITE_HOLIDAY_KEY에 넣어서 사용 (GitHub에는 올리지 않기)
const HOLIDAY_URL =
  "https://apis.data.go.kr/B090041/openapi/service/SpcdeInfoService/getRestDeInfo";

// 헤더 오른쪽 달력 그림
function CalendarArt() {
  return (
    <svg className="cal-illust" viewBox="0 0 280 170">
      <ellipse cx="140" cy="148" rx="125" ry="16" fill="#fbeccb" />
      {/* 달력 */}
      <g transform="rotate(-6 120 80)">
        <rect
          x="70"
          y="22"
          width="120"
          height="105"
          rx="12"
          fill="#fff"
          stroke="#c9d9fb"
          strokeWidth="2"
        />
        <rect x="70" y="22" width="120" height="26" rx="12" fill="#7ea6ff" />
        <rect x="70" y="36" width="120" height="12" fill="#7ea6ff" />
        {[0, 1, 2, 3, 4].map((i) => (
          <circle
            key={i}
            cx={88 + i * 21}
            cy="20"
            r="5"
            fill="#fff"
            stroke="#7ea6ff"
            strokeWidth="3"
          />
        ))}
        {[0, 1, 2, 3].map((r) =>
          [0, 1, 2, 3, 4].map((c) => (
            <rect
              key={r + "-" + c}
              x={78 + c * 21}
              y={56 + r * 17}
              width="14"
              height="11"
              rx="3"
              fill={r === 2 && c === 3 ? "#ffd36b" : "#dbe7ff"}
            />
          ))
        )}
      </g>
      {/* 연필통 */}
      <rect
        x="40"
        y="82"
        width="26"
        height="40"
        rx="6"
        fill="#fff"
        stroke="#c9d9fb"
        strokeWidth="2"
      />
      <rect
        x="46"
        y="60"
        width="5"
        height="26"
        rx="2"
        fill="#ffd36b"
        transform="rotate(-12 48 73)"
      />
      <rect
        x="55"
        y="56"
        width="5"
        height="30"
        rx="2"
        fill="#ff9db5"
        transform="rotate(8 57 71)"
      />
      {/* 책 */}
      <rect x="165" y="104" width="85" height="17" rx="5" fill="#8fd3b0" />
      <rect x="172" y="88" width="78" height="17" rx="5" fill="#ffd36b" />
      <rect x="178" y="73" width="70" height="16" rx="5" fill="#ff9db5" />
    </svg>
  );
}

const DAYS = ["일", "월", "화", "수", "목", "금", "토"];

// 달력 칸용 짧은 시간 (1시간 24분 / 24분 / 2시간)
function toShort(sec) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (h === 0) return `${m}분`;
  return m === 0 ? `${h}시간` : `${h}시간 ${m}분`;
}

// 모바일 달력 칸용 더 짧은 시간 (1h30m / 24m / 2h)
function toCompact(sec) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h${m}m`;
}

// 초를 몇시간 몇분으로 바꾸기
const toTime = (sec) =>
  `${Math.floor(sec / 3600)}시간 ${Math.floor((sec % 3600) / 60)}분`;

// 할 일은 Root에서 내려주는 props를 사용 (홈과 같은 데이터)
export default function StudyCalendar({
  tasks = [],
  onAddTask,
  onToggleTask,
  onDeleteTask,
  studyTime: studyTimeProp,
}) {
  const [date, setDate] = useState(new Date()); // 선택한 날짜
  const [view, setView] = useState(new Date()); // 달력에 보이는 달
  const [input, setInput] = useState("");
  const [holidays, setHolidays] = useState({}); // { "2026-12-25": "기독탄신일" }
  // Root에서 내려준 공부 시간이 있으면 그걸 쓰고, 없으면 localStorage에서 읽기
  const studyTime =
    studyTimeProp || JSON.parse(localStorage.getItem("studyTime")) || {};
  const year = view.getFullYear();

  // 보고 있는 연도가 바뀔 때마다 그 해의 공휴일을 불러오기
  useEffect(() => {
    const key = import.meta.env.VITE_HOLIDAY_KEY;
    if (!key) return;
    const url = `${HOLIDAY_URL}?serviceKey=${encodeURIComponent(
      key
    )}&solYear=${year}&numOfRows=100&_type=json`;
    fetch(url)
      .then((res) => res.json())
      .then((data) => {
        let items = data.response.body.items.item || [];
        if (!Array.isArray(items)) items = [items]; // 하나뿐이면 배열이 아니라 객체로 옴
        const list = {};
        items.forEach((h) => {
          const d = String(h.locdate); // 20261225
          list[`${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`] =
            h.dateName;
        });
        setHolidays((old) => ({ ...old, ...list }));
      })
      .catch(() => {}); // 실패해도 달력은 그대로 사용
  }, [year]);

  // 선택한 날짜의 할 일
  const dayTasks = tasks.filter((t) => t.date === toKey(date));

  // ---------- 통계 ----------
  // 이번 달 (달력에 보이는 달) 순공 시간 합계
  const monthKey = toKey(view).slice(0, 7); // 2026-12
  let monthSec = 0;
  Object.keys(studyTime).forEach((k) => {
    if (k.startsWith(monthKey)) monthSec += studyTime[k];
  });

  // 오늘 남은 할 일
  const todayLeft = tasks.filter(
    (t) => t.date === toKey(new Date()) && !t.done
  ).length;

  // 이번 달 할 일 완료율
  const monthTasks = tasks.filter((t) => t.date.startsWith(monthKey));
  const monthDone = monthTasks.filter((t) => t.done).length;
  const rate =
    monthTasks.length === 0
      ? 0
      : Math.round((monthDone / monthTasks.length) * 100);

  // 선택한 날짜가 있는 주 (일요일부터 토요일까지)
  const week = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(date);
    d.setDate(date.getDate() - date.getDay() + i);
    week.push(d);
  }
  const weekSec = week.map((d) => studyTime[toKey(d)] || 0);
  const weekTotal = weekSec.reduce((a, b) => a + b, 0);
  const maxSec = Math.max(...weekSec, 3600); // 그래프 높이 기준 (최소 1시간)

  // 그래프 좌표 (가로 7칸, 세로 0~80)
  const points = weekSec.map((s, i) => ({
    x: 40 + i * 57,
    y: 90 - (s / maxSec) * 60,
  }));
  const line = points.map((p) => `${p.x},${p.y}`).join(" ");
  const area = `40,90 ${line} 382,90`;

  function addTask() {
    if (input.trim() === "") return;
    onAddTask(toKey(date), input);
    setInput("");
  }

  // 오늘 버튼
  function goToday() {
    setDate(new Date());
    setView(new Date());
  }

  // 날짜 칸에 공휴일, 공부 시간, 할 일 표시
  function showMark({ date }) {
    const key = toKey(date);
    const sec = studyTime[key];
    const list = tasks.filter((t) => t.date === key);
    const left = list.filter((t) => !t.done).length;
    return (
      <div className="marks">
        {holidays[key] && <span className="holiday-name">{holidays[key]}</span>}
        {sec > 0 && (
          <span className="study">
            <Icon name="clock" size={11} />
            <span className="t-full">{toShort(sec)}</span>
            <span className="t-short">{toCompact(sec)}</span>
          </span>
        )}
        {list.length > 0 && (
          <span className={left === 0 ? "todo done" : "todo"}>
            {left === 0 ? (
              <>
                <Icon name="check" size={11} />
                완료
              </>
            ) : (
              <>
                <Icon name="edit" size={11} />
                {left}개
              </>
            )}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="cal-page">
      <div className="cal-inner">
        {/* 헤더: 공통 배너 + 통계 카드 + 그림 */}
        <PageBanner
          icon="calendar"
          title="학습 캘린더"
          sub={`${view.getFullYear()}년 ${view.getMonth() + 1}월`}
          subIcon="calendar"
          right={<CalendarArt />}
        >
          <div className="stat-row">
            <div className="stat-card">
              <div className="stat-icon bg-blue-100 text-blue-600">
                <Icon name="timer" size={20} />
              </div>
              <div>
                <p className="stat-label">이번 달 순공 시간</p>
                <p className="stat-value">{toTime(monthSec)}</p>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon bg-green-100 text-green-600">
                <Icon name="checkCircle" size={20} />
              </div>
              <div>
                <p className="stat-label">오늘 남은 할 일</p>
                <p className="stat-value">{todayLeft}개</p>
              </div>
            </div>

            <div className="stat-card wide">
              <div className="stat-icon bg-pink-100 text-pink-500">
                <Icon name="target" size={20} />
              </div>
              <div className="flex-1">
                <p className="stat-label">이번 달 완료율</p>
                <div className="flex items-center gap-2">
                  <p className="stat-value">{rate}%</p>
                  <div className="bar">
                    <div
                      className="bar-fill"
                      style={{ width: `${rate}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </PageBanner>

        <div className="cal-grid">
          {/* 왼쪽: 달력 + 주간 추이 */}
          <div className="cal-left">
            <div className="box relative">
              <button onClick={goToday} className="today-btn">
                오늘
              </button>

              <Calendar
                value={date}
                onChange={setDate}
                activeStartDate={
                  new Date(view.getFullYear(), view.getMonth(), 1)
                }
                onActiveStartDateChange={({ activeStartDate }) =>
                  setView(activeStartDate)
                }
                locale="ko-KR"
                calendarType="gregory"
                formatDay={(locale, d) => d.getDate()}
                tileContent={showMark}
                tileClassName={({ date }) =>
                  holidays[toKey(date)] ? "holiday" : null
                }
                minDetail="month"
                next2Label={null}
                prev2Label={null}
                /* 이전 달 화살표 */
                prevLabel={
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m15 18-6-6 6-6" />
                  </svg>
                }
                /* 다음 달 화살표 */
                nextLabel={
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m9 18 6-6-6-6" />
                  </svg>
                }
              />
            </div>
          </div>

          {/* 오른쪽: 선택한 날짜 정보 */}
          <div className="cal-right">
            <div className="box day-box">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <span className="text-blue-500">
                  <Icon name="pin" size={22} />
                </span>
                {date.getMonth() + 1}월 {date.getDate()}일 (
                {DAYS[date.getDay()]})
              </h2>
              {holidays[toKey(date)] && (
                <p className="text-red-500 font-semibold mt-1 flex items-center gap-1">
                  <Icon name="flag" size={16} />
                  {holidays[toKey(date)]}
                </p>
              )}

              <div className="day-study mt-4">
                <p className="text-sm text-gray-500 flex items-center gap-1">
                  <Icon name="clock" size={14} />
                  순공 시간
                </p>
                <p className="text-2xl font-bold text-blue-600">
                  {toTime(studyTime[toKey(date)] || 0)}
                </p>
              </div>

              <p className="font-semibold mt-5 mb-2 flex items-center gap-2">
                <span className="text-blue-500">
                  <Icon name="list" size={18} />
                </span>
                할 일 ({dayTasks.filter((t) => t.done).length} /{" "}
                {dayTasks.length})
              </p>
              {dayTasks.length === 0 && (
                <p className="text-sm text-gray-400">아직 할 일이 없어요</p>
              )}
              {dayTasks.map((t) => (
                <label key={t.id} className="task-row">
                  <input
                    type="checkbox"
                    checked={t.done}
                    onChange={() => onToggleTask(t.id)}
                  />
                  <span
                    className={
                      "flex-1 " + (t.done ? "line-through text-gray-400" : "")
                    }
                  >
                    {t.text}
                  </span>
                  <button
                    onClick={() => onDeleteTask(t.id)}
                    className="del-btn"
                  >
                    <Icon name="x" size={14} />
                  </button>
                </label>
              ))}

              <div className="flex gap-2 mt-3">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.nativeEvent.isComposing)
                      addTask(); // 글자 조합 중 Enter는 무시
                  }}
                  placeholder="새 할 일을 입력하세요"
                  className="border rounded-xl px-3 py-2 flex-1 min-w-0"
                />
                <button
                  onClick={addTask}
                  className="bg-blue-500 text-white rounded-xl px-4"
                >
                  추가
                </button>
              </div>
            </div>

            {/* 표시 안내 */}
            <div className="box guide mt-4">
              <p className="font-semibold mb-1 flex items-center gap-2">
                <Icon name="info" size={16} />
                캘린더 표시 안내
              </p>
              <p>
                <span className="study">
                  <Icon name="clock" size={11} />
                  1시간
                </span>{" "}
                그날의 순공 시간
              </p>
              <p>
                <span className="todo">
                  <Icon name="edit" size={11} />
                  2개
                </span>{" "}
                남은 할 일
              </p>
              <p>
                <span className="todo done">
                  <Icon name="check" size={11} />
                  완료
                </span>{" "}
                할 일 모두 완료
              </p>
            </div>
          </div>
        </div>

          {/* 주간 학습 추이 */}
          <div className="box mt-4 cal-week">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <span className="text-blue-500">
                <Icon name="chart" size={20} />
              </span>
              주간 학습 추이
            </h2>
            <p className="text-sm text-gray-500 mb-2">
              {week[0].getMonth() + 1}월 {week[0].getDate()}일 ~{" "}
              {week[6].getMonth() + 1}월 {week[6].getDate()}일
            </p>

            <div className="week-wrap">
              <svg viewBox="0 0 420 130" className="week-svg">
                {/* 가로 기준선 */}
                <line x1="30" y1="90" x2="390" y2="90" stroke="#e8edf5" />
                <line
                  x1="30"
                  y1="55"
                  x2="390"
                  y2="55"
                  stroke="#f0f3f9"
                  strokeDasharray="4"
                />
                <line
                  x1="30"
                  y1="20"
                  x2="390"
                  y2="20"
                  stroke="#f0f3f9"
                  strokeDasharray="4"
                />

                {/* 선 아래 색칠 + 선 */}
                <polygon points={area} fill="#dfeaff" opacity="0.7" />
                <polyline
                  points={line}
                  fill="none"
                  stroke="#5b8cff"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />

                {/* 점, 시간, 요일 */}
                {points.map((p, i) => {
                  const picked = toKey(week[i]) === toKey(date);
                  return (
                    <g
                      key={i}
                      onClick={() => setDate(week[i])}
                      style={{ cursor: "pointer" }}
                    >
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={picked ? 6 : 4}
                        fill={picked ? "#2f6bff" : "white"}
                        stroke="#5b8cff"
                        strokeWidth="2.5"
                      />
                      {weekSec[i] > 0 && (
                        <text
                          x={p.x}
                          y={p.y - 10}
                          textAnchor="middle"
                          fontSize="10"
                          fill="#5b6b8c"
                        >
                          {toShort(weekSec[i])}
                        </text>
                      )}
                      <text
                        x={p.x}
                        y="108"
                        textAnchor="middle"
                        fontSize="11"
                        fill={
                          i === 0
                            ? "#e5484d"
                            : i === 6
                            ? "#2f6bff"
                            : "#5b6b8c"
                        }
                      >
                        {DAYS[i]}
                      </text>
                      <text
                        x={p.x}
                        y="122"
                        textAnchor="middle"
                        fontSize="10"
                        fill={picked ? "#2f6bff" : "#9aa5bd"}
                        fontWeight={picked ? "bold" : "normal"}
                      >
                        {week[i].getDate()}일
                      </text>
                    </g>
                  );
                })}
              </svg>

              <div className="week-total">
                <p className="text-xs text-gray-500">주간 순공 시간</p>
                <p className="text-lg font-bold text-blue-600">
                  {toTime(weekTotal)}
                </p>
              </div>
            </div>
          </div>
      </div>
    </div>
  );
}