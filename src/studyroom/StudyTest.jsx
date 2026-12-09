import { useCallback, useEffect, useState } from "react";
import StudyRoom from "./StudyRoom";
import { rooms } from "./rooms";
import StudyMusic from "./StudyMusic";
import PageBanner from "../components/PageBanner";
import "./studyroom.css";

export default function StudyTest({
  onStudyFinished,
  onSeatedChange,
  onRestChange,
}) {
  const [name, setName] = useState("");
  const [roomIndex, setRoomIndex] = useState(null);

  // 현재 착석 여부
  const [seated, setSeated] = useState(false);
  const [resting, setResting] = useState(false);

  const room = rooms[roomIndex];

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
    <div className="study-room study-bg p-4">
      <div className="mx-auto">
        {/* 제목 */}
        <h1 className="text-3xl font-bold text-slate-800">
          👥 온라인 스터디카페
        </h1>

        <p className="text-slate-500 mt-1 mb-5">
          원하는 스터디카페를 선택하고 함께 공부해 보세요.
        </p>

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
                    <path d="M19 12H5m7-7-7 7 7 7" />
                  </svg>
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
