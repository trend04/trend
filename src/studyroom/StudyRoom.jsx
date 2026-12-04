import { useEffect, useState } from "react";
import { ref, onValue, runTransaction, onDisconnect, remove, update } from "firebase/database";
import { db } from "./firebase";
import Room3D, { statusColor, seatKeys } from "./Room3D";
import Chat from "./Chat";
import Ranking from "./Ranking";
import useNow from "./useNow";

const myId = crypto.randomUUID();
const colors = ["#f2708a", "#f8d054", "#34c3a8", "#5a9cf5", "#a98ae8"];

// 밀리초를 00:00:00 형태로 변환
function formatTime(ms) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const list = [Math.floor(sec / 3600), Math.floor((sec % 3600) / 60), sec % 60];
  return list.map((n) => String(n).padStart(2, "0")).join(":");
}

// 왼쪽: 입장 설정 / 가운데: 3D 방 / 오른쪽: 랭킹, 음악
export default function StudyRoom({ name, setName, roomId, roomName, icon, theme, music, onEnter, onExit, onSeated }) {
  // 방마다 좌석 데이터 경로가 다름
  const seatsPath = "seats/" + roomId;
  const [seats, setSeats] = useState({});
  const [color, setColor] = useState(colors[0]);
  const now = useNow();

  // 좌석 정보가 바뀔 때마다 화면 갱신
  useEffect(() => {
    return onValue(ref(db, seatsPath), (snap) => setSeats(snap.val() || {}));
  }, [seatsPath]);

  const mySeat = Object.keys(seats).find((key) => seats[key].id === myId);

  // 앉아 있는지 부모에게 알려줌 (앉은 동안 방 이동 막기)
  useEffect(() => {
    if (onSeated) onSeated(!!mySeat);
  }, [mySeat]);

  async function sit(key) {
    if (mySeat) return;
    const seatRef = ref(db, seatsPath + "/" + key);
    // 빈자리일 때만 앉기
    const result = await runTransaction(seatRef, (cur) => {
      const time = Date.now();
      if (cur === null) return { id: myId, name: name || "익명", color: color, start: time, since: time, studied: 0 };
    });
    if (result.committed) {
      onDisconnect(seatRef).remove(); // 창 닫으면 자동 퇴실
      onEnter();
    }
  }

  // 착석 버튼: 첫 번째 빈자리에 앉기
  function sitFirst() {
    const empty = seatKeys.find((key) => !seats[key]);
    if (empty) sit(empty);
  }

  // 공부 중 <-> 휴식 중 전환
  async function toggleRest() {
    const me = seats[mySeat];
    const rest = !me.rest;
    const time = Date.now();
    // 휴식 시작: 공부한 시간 누적 / 다시 공부: 시작점 갱신
    const data = rest ? { rest: rest, studied: me.studied + (time - me.since) } : { rest: rest, since: time };
    await update(ref(db, seatsPath + "/" + mySeat), data);
    if (rest) onExit();
    else onEnter();
  }

  async function leave() {
    const seatRef = ref(db, seatsPath + "/" + mySeat);
    await onDisconnect(seatRef).cancel();
    await remove(seatRef);
    onExit();
  }

  // 방 전체 인원과 공부 시간 합계
  const people = Object.keys(seats).length;
  const total = Object.keys(seats).reduce((sum, key) => sum + seats[key].studied + (seats[key].rest ? 0 : now - seats[key].since), 0);

  // 내 상태 표시
  const me = seats[mySeat];
  const badge = !me ? ["미입장", "#e5e9f0", "#5b6b8a"] : me.rest ? ["휴식 중", "#fff3c4", "#a07800"] : ["공부 중", "#d9f5e5", "#1d8a55"];

  return (
    <div className="study-grid">
      {/* 입장 설정 */}
      <div className="study-card" style={{ gridArea: "settings" }}>
        <div className="flex justify-between items-center mb-3">
          <b className="text-lg">⚙️ 입장 설정</b>
          <span style={{ background: badge[1], color: badge[2], borderRadius: 12, padding: "2px 10px", fontSize: 13 }}>● {badge[0]}</span>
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
          <button key={c} onClick={() => setColor(c)} disabled={!!mySeat}
            style={{ background: c, width: 30, height: 30, margin: 4, borderRadius: 15, border: color === c ? "3px solid #1e2b4a" : "none" }} />
        ))}

        <div className="flex flex-col gap-2 mt-4">
          {!mySeat && <button onClick={sitFirst} style={{ background: "#2f6bff", color: "white", padding: 10, margin: 0 }}>착석</button>}
          {mySeat && <button onClick={toggleRest} style={{ padding: 10, margin: 0 }}>{me.rest ? "다시 공부" : "휴식"}</button>}
          {mySeat && <button onClick={leave} style={{ padding: 10, margin: 0 }}>퇴실</button>}
        </div>

        {/* 방석 색 안내 */}
        <p className="text-sm mt-4">
          <span style={{ color: statusColor.empty }}>●</span> 빈 자리 &nbsp;
          <span style={{ color: statusColor.study }}>●</span> 공부 중 &nbsp;
          <span style={{ color: statusColor.rest }}>●</span> 휴식 중
        </p>
        <p className="text-sm mt-2 p-2 rounded-lg bg-blue-50 text-slate-600">착석 버튼을 누르거나 빈 방석을 직접 클릭해서 앉을 수 있어요.</p>
      </div>

      {/* 3D 방 */}
      <div className="study-card" style={{ gridArea: "main" }}>
        <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
          <b className="text-lg">{icon} {roomName}</b>
          <span className="text-sm" style={{ background: "#eef3fb", borderRadius: 12, padding: "4px 12px" }}>
            👥 현재 참가자 {people}명 &nbsp;|&nbsp; ⏱ 전체 순공 {formatTime(total)}
          </span>
        </div>
        <Room3D seats={seats} onSit={sit} theme={theme} />
        {/* 휴식 중일 때만 채팅 가능 */}
        {mySeat && me.rest && <Chat seatsPath={seatsPath} seatKey={mySeat} />}
      </div>

      {/* 랭킹, 음악 */}
      <div className="flex flex-col gap-4" style={{ gridArea: "side" }}>
        <Ranking seats={seats} title={roomName} />
        <div className="study-card">
          <b className="text-lg">🎧 집중 음악</b>
          {music || <p className="text-sm text-slate-400 mt-2">YouTube 음악이 여기에 들어가요.</p>}
        </div>
      </div>
    </div>
  );
}