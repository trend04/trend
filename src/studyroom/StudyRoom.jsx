import { useEffect, useRef, useState } from "react";
import {
  ref,
  onValue,
  runTransaction,
  onDisconnect,
  remove,
  update,
} from "firebase/database";
import { db } from "./firebase";
import Room3D, { statusColor, seatKeys } from "./Room3D";
import Chat from "./Chat";
import Ranking from "./Ranking";
import useNow from "./useNow";
import Icon from "../components/Icon";

const myId = crypto.randomUUID();

const colors = ["#f2708a", "#f8d054", "#34c3a8", "#5a9cf5", "#a98ae8"];

// 밀리초를 00:00:00 형태로 변환
function formatTime(ms) {
  const sec = Math.max(0, Math.floor(ms / 1000));

  const list = [
    Math.floor(sec / 3600),
    Math.floor((sec % 3600) / 60),
    sec % 60,
  ];

  return list.map((n) => String(n).padStart(2, "0")).join(":");
}

// 왼쪽: 입장 설정
// 가운데: 3D 방
// 오른쪽: 랭킹, 음악
export default function StudyRoom({
  name,
  setName,
  roomId,
  roomName,
  icon,
  theme,
  music,
  onEnter,
  onExit,
  onSeated,
  onStudyFinished,
}) {
  const seatsPath = "seats/" + roomId;

  const [seats, setSeats] = useState({});
  const [color, setColor] = useState(colors[0]);
  const [isLeaving, setIsLeaving] = useState(false);
  const [leaveError, setLeaveError] = useState("");

  const leavingRef = useRef(false);
  const finishedSeatRef = useRef(null);

  const now = useNow();

  // Firebase에서 좌석 정보 실시간 구독
  useEffect(() => {
    return onValue(ref(db, seatsPath), (snap) => setSeats(snap.val() || {}));
  }, [seatsPath]);

  const mySeat = Object.keys(seats).find((key) => seats[key].id === myId);

  // 착석 중이면서 휴식 상태인지 확인
  const isResting = Boolean(mySeat && seats[mySeat]?.rest);

  // 착석 여부와 휴식 여부를 함께 전달
  useEffect(() => {
    onSeated?.(Boolean(mySeat), isResting);
  }, [mySeat, isResting, onSeated]);

  // 좌석 착석
  async function sit(key) {
    if (mySeat || leavingRef.current) return;

    const seatRef = ref(db, seatsPath + "/" + key);

    try {
      const result = await runTransaction(seatRef, (cur) => {
        const time = Date.now();

        if (cur === null) {
          return {
            id: myId,
            name: name || "익명",
            color,
            start: time,
            since: time,
            studied: 0,
            rest: false,
          };
        }
      });

      if (result.committed) {
        finishedSeatRef.current = null;
        setLeaveError("");

        // 창이 닫히면 Firebase 좌석 자동 삭제
        await onDisconnect(seatRef).remove();

        onEnter?.();
      }
    } catch (error) {
      console.error("착석 오류:", error);
    }
  }

  // 첫 번째 빈자리에 착석
  function sitFirst() {
    const empty = seatKeys.find((key) => !seats[key]);

    if (empty) {
      sit(empty);
    }
  }

  // 공부와 휴식 전환
  async function toggleRest() {
    if (!mySeat || leavingRef.current) return;

    const me = seats[mySeat];
    if (!me) return;

    const rest = !me.rest;
    const time = Date.now();

    // 휴식 시작: 기존 공부 시간 누적
    // 다시 공부: 새로운 시작점 저장
    const data = rest
      ? {
          rest: true,
          studied:
            (Number(me.studied) || 0) +
            Math.max(0, time - Number(me.since || time)),
        }
      : {
          rest: false,
          since: time,
        };

    try {
      await update(ref(db, seatsPath + "/" + mySeat), data);

      if (rest) {
        onExit?.();
      } else {
        onEnter?.();
      }
    } catch (error) {
      console.error("휴식 전환 오류:", error);
    }
  }

  // 퇴실 및 공부 시간 누적 저장
  async function leave() {
    if (!mySeat || leavingRef.current || finishedSeatRef.current === mySeat) {
      return;
    }

    const me = seats[mySeat];
    if (!me) return;

    leavingRef.current = true;
    setIsLeaving(true);
    setLeaveError("");

    const finishedAt = Date.now();

    // 이미 누적된 공부 시간 (밀리초)
    const previousMs = Math.max(0, Number(me.studied) || 0);

    // 현재 공부 중이면 마지막 공부 시간 추가
    // 휴식 중이면 추가하지 않음
    const currentMs = me.rest
      ? 0
      : Math.max(0, finishedAt - Number(me.since || finishedAt));

    const totalSeconds = Math.floor((previousMs + currentMs) / 1000);

    const seatRef = ref(db, seatsPath + "/" + mySeat);

    try {
      // 자동 퇴실 예약 해제 후 좌석 삭제
      await onDisconnect(seatRef).cancel();
      await remove(seatRef);

      // 같은 퇴실 기록 중복 저장 방지
      finishedSeatRef.current = mySeat;

      // Root.jsx로 실제 공부 시간 전달
      onStudyFinished?.(totalSeconds, finishedAt);

      onExit?.();
    } catch (error) {
      console.error("퇴실 오류:", error);
      setLeaveError("퇴실 처리 중 오류가 발생했습니다. 다시 시도해 주세요.");

      // 삭제 실패 시 자동 퇴실 기능 복구 시도
      try {
        await onDisconnect(seatRef).remove();
      } catch (disconnectError) {
        console.error("자동 퇴실 재설정 실패:", disconnectError);
      }
    } finally {
      leavingRef.current = false;
      setIsLeaving(false);
    }
  }

  // 방 전체 인원과 공부 시간 합계
  const people = Object.keys(seats).length;

  const total = Object.values(seats).reduce((sum, seat) => {
    const studied = Number(seat.studied) || 0;

    const current = seat.rest
      ? 0
      : Math.max(0, now - Number(seat.since || now));

    return sum + studied + current;
  }, 0);

  // 내 상태 표시
  const me = seats[mySeat];

  const badge = !me
    ? ["미입장", "#e5e9f0", "#5b6b8a"]
    : me.rest
    ? ["휴식 중", "#fff3c4", "#a07800"]
    : ["공부 중", "#d9f5e5", "#1d8a55"];

  return (
    <div className="study-grid">
      {/* 입장 설정 */}
      <div className="study-card" style={{ gridArea: "settings" }}>
        <div className="flex justify-between items-center mb-3">
          <b className="text-lg study-title">
            <Icon name="settings" size={20} /> 입장 설정
          </b>

          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              background: badge[1],
              color: badge[2],
              borderRadius: 12,
              padding: "4px 10px",
              fontSize: 13,
              whiteSpace: "nowrap",
            }}
          >
            <span
              style={{
                width: 9,
                height: 9,
                borderRadius: "50%",
                backgroundColor: badge[2],
                flexShrink: 0,
              }}
            />
            {badge[0]}
          </span>
        </div>

        <p className="font-semibold mb-1">닉네임</p>

        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="닉네임 입력"
          maxLength={8}
          disabled={!!mySeat}
          style={{ width: "100%" }}
        />

        <p className="font-semibold mt-4 mb-1">캐릭터 색상</p>

        {colors.map((c) => (
          <button
            key={c}
            onClick={() => setColor(c)}
            disabled={!!mySeat}
            style={{
              background: c,
              width: 30,
              height: 30,
              margin: 4,
              borderRadius: 15,
              border: color === c ? "3px solid #1e2b4a" : "none",
            }}
          />
        ))}

        <div className="flex flex-col gap-2 mt-4">
          {!mySeat && (
            <button
              onClick={sitFirst}
              className="study-btn"
              style={{
                background: "#2f6bff",
                color: "white",
              }}
            >
              <Icon name="armchair" size={18} /> 착석
            </button>
          )}

          {mySeat && (
            <button
              onClick={toggleRest}
              disabled={isLeaving}
              className="study-btn"
            >
              {me.rest ? (
                <><Icon name="play" size={16} /> 다시 공부</>
              ) : (
                <><Icon name="coffee" size={18} /> 휴식</>
              )}
            </button>
          )}

          {mySeat && (
            <button
              onClick={leave}
              disabled={isLeaving}
              className="study-btn"
            >
              <Icon name="logout" size={18} /> {isLeaving ? "퇴실 처리 중..." : "퇴실"}
            </button>
          )}
        </div>

        {leaveError && (
          <p role="alert" className="text-sm text-red-500 mt-3">
            {leaveError}
          </p>
        )}

        {/* 방석 색 안내 */}
        <div className="study-seat-legend">
          <span className="study-seat-legend-item">
            <span
              className="study-seat-dot"
              style={{ backgroundColor: statusColor.empty }}
            />
            빈 자리
          </span>

          <span className="study-seat-legend-item">
            <span
              className="study-seat-dot"
              style={{ backgroundColor: statusColor.study }}
            />
            공부 중
          </span>

          <span className="study-seat-legend-item">
            <span
              className="study-seat-dot"
              style={{ backgroundColor: statusColor.rest }}
            />
            휴식 중
          </span>
        </div>

        <p className="text-sm mt-2 p-2 rounded-lg bg-blue-50 text-slate-600">
          착석 버튼을 누르거나 빈 방석을 직접 클릭해서 앉을 수 있어요.
        </p>
      </div>

      {/* 3D 방 */}
      <div className="study-card" style={{ gridArea: "main" }}>
        <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
          <b className="text-lg study-title">
            <span className="study-emoji">{icon}</span> {roomName}
          </b>

          <span
            className="text-sm"
            style={{
              background: "#eef3fb",
              borderRadius: 12,
              padding: "4px 12px",
            }}
          >
            <span className="study-chip-item">
              <Icon name="users" size={15} /> 현재 참가자 {people}명
            </span>
            <span className="study-chip-sep">|</span>
            <span className="study-chip-item">
              <Icon name="timer" size={15} /> 전체 순공 {formatTime(total)}
            </span>
          </span>
        </div>

        <Room3D seats={seats} onSit={sit} theme={theme} />

        {/* 휴식 중일 때만 채팅 */}
        {mySeat && me.rest && <Chat seatsPath={seatsPath} seatKey={mySeat} />}
      </div>

      {/* 랭킹 및 음악 */}
      <div className="flex flex-col gap-4" style={{ gridArea: "side" }}>
        <Ranking seats={seats} title={roomName} />

        <div className="study-card">
          <b className="text-lg study-title">
            <Icon name="headphones" size={20} /> 집중 음악
          </b>

          {music || (
            <p className="text-sm text-slate-400 mt-2">
              YouTube 음악이 여기에 들어가요.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}