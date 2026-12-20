import { useCallback, useEffect, useState } from "react";
import { ref, onValue } from "firebase/database";
import { db } from "./firebase";
import { seatKeys } from "./Room3D";
import StudyRoom from "./StudyRoom";
import { rooms } from "./rooms";
import StudyMusic from "./StudyMusic";
import PageBanner from "../components/PageBanner";
import Icon from "../components/Icon";
import "./studyroom.css";

// 초를 00:00:00 형태로 변환
function formatSeconds(value) {
  const total = Math.max(0, Math.floor(Number(value) || 0));
  return [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

export default function StudyTest({
  studyTime = {},
  defaultName = "",
  onStudyFinished,
  onSeatedChange,
  onRestChange,
}) {
  const [name, setName] = useState(defaultName);
  const [roomIndex, setRoomIndex] = useState(null);

  // 방별 현재 인원 (방 목록에서 현원/총원 표시용)
  const [counts, setCounts] = useState({});
  useEffect(() => {
    return onValue(ref(db, "seats"), (snap) => {
      const all = snap.val() || {};
      const next = {};
      Object.keys(all).forEach((id) => {
        next[id] = Object.keys(all[id] || {}).length;
      });
      setCounts(next);
    });
  }, []);

  // 현재 착석 여부
  const [seated, setSeated] = useState(false);
  const [resting, setResting] = useState(false);

  const room = rooms[roomIndex];

  // 오늘 누적 순공 시간 (퇴실, 뽀모도로 기록이 합쳐진 값)
  const todayKey = new Date().toLocaleDateString("sv-SE");
  const todaySeconds = Number(studyTime[todayKey]) || 0;

  // 착석 상태를 Root.jsx로 전달
  useEffect(() => {
    onSeatedChange?.(seated);
  }, [seated, onSeatedChange]);

  // 휴식 상태를 Root.jsx로 전달
  useEffect(() => {
    onRestChange?.(resting);
  }, [resting, onRestChange]);

  // StudyRoom에서 착석 여부와 휴식 여부를 함께 받음
  const handleSeated = useCallback((isSeated, isResting) => {
    setSeated(isSeated);
    setResting(Boolean(isSeated && isResting));
  }, []);

  return (
    <div className="study-room study-bg study-page">
      <div className="study-inner">
        {/* 제목 (공통 배너) */}
        <PageBanner
          icon="users"
          title="온라인 스터디카페"
          sub="원하는 스터디카페를 선택하고 함께 공부해 보세요."
          right={
            <div className="study-header-stat">
              <p className="text-xs text-slate-500 mb-1">오늘의 순공 시간</p>
              <p className="text-lg font-bold text-blue-600 tabular-nums">
                {formatSeconds(todaySeconds)}
              </p>
            </div>
          }
        />

        {/* 방 목록 */}
        {room === undefined && (
          <div className="flex flex-col gap-3 max-w-5xl">
            {rooms.map((r, i) => (
              <button
                key={r.id}
                onClick={() => setRoomIndex(i)}
                className="study-card room-btn"
              >
                <span className="text-3xl">{r.icon}</span>

                <span>
                  <b className="text-lg">{r.name}</b>

                  <br />

                  <span className="text-slate-500 text-sm">{r.desc}</span>
                </span>

                <span className="room-count">
                  {counts[r.id] || 0} / {seatKeys.length}명
                </span>
              </button>
            ))}
          </div>
        )}

        {/* 선택한 방 화면 */}
        {room !== undefined && (
          <div>
            <div className="mb-3">
              <button disabled={seated} onClick={() => setRoomIndex(null)}>
                <span className="inline-flex items-center gap-2">
                  <Icon name="arrowLeft" size={18} />
                  방 목록
                </span>
              </button>

              {seated && (
                <span className="text-sm text-slate-500">
                  {" "}
                  퇴실해야 목록으로 갈 수 있어요.
                </span>
              )}
            </div>

            <StudyRoom
              key={room.id}
              name={name}
              setName={setName}
              roomId={room.id}
              roomName={room.name}
              icon={room.icon}
              theme={room.theme}
              music={<StudyMusic roomId={room.id} />}
              onSeated={handleSeated}
              onStudyFinished={onStudyFinished}
              onEnter={() => console.log("입실")}
              onExit={() => console.log("퇴실")}
            />
          </div>
        )}
      </div>
    </div>
  );
}