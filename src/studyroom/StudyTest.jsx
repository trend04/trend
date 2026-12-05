import { useState } from "react";
import StudyRoom from "./StudyRoom";
import { rooms } from "./rooms";
import StudyMusic from "./StudyMusic";
import "./studyroom.css";

export default function StudyTest() {
  const [name, setName] = useState("");
  const [roomIndex, setRoomIndex] = useState(null); // null이면 방 목록 화면
  const [seated, setSeated] = useState(false);
  const room = rooms[roomIndex];

  return (
    <div className="study-room study-bg p-4">
      <div className="mx-auto">
        {/* 제목 */}
        <h1 className="text-3xl font-bold text-slate-800">
          👥 온라인 스터디카페
        </h1>
        <p className="text-slate-500 mt-1 mb-5">
          원하는 스터디카페를 선택하고 함께 공부해 보세요.
        </p>

        {/* 방 목록 (세로 정렬) */}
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
              </button>
            ))}
          </div>
        )}

        {/* 선택한 방 화면 */}
        {room !== undefined && (
          <div>
            <div className="mb-3">
              <button disabled={seated} onClick={() => setRoomIndex(null)}>
                ← 방 목록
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
              onSeated={setSeated}
              onEnter={() => console.log("입실")}
              onExit={() => console.log("퇴실")}
            />
          </div>
        )}
      </div>
    </div>
  );
}
