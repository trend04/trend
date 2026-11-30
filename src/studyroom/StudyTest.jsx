import { useEffect, useState } from "react";
import StudyRoom from "./StudyRoom";
import StudyMusic from "./StudyMusic";
import "./studyroom.css";

export default function StudyTest({ isActive = true }) {
  const [name, setName] = useState("");
  const [musicActivated, setMusicActivated] = useState(false);

  // 독서실 탭에 처음 들어왔을 때만 음악 기능 활성화
  useEffect(() => {
    if (isActive) {
      setMusicActivated(true);
    }
  }, [isActive]);

  return (
    <div className="study-room p-4">
      <h2 className="text-xl font-bold mb-3">
        온라인 스터디카페
      </h2>

      {/* 기존 닉네임 입력 기능 */}
      <div className="mb-4">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="닉네임 입력"
          maxLength={8}
        />
      </div>

      {/* 기존 3D 독서실 + YouTube 음악 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">

        {/* 기존 3D 스터디룸 */}
        <div className="lg:col-span-2 min-w-0">
          <StudyRoom
            name={name || "익명"}
            onEnter={() => console.log("입실")}
            onExit={() => console.log("퇴실")}
          />
        </div>

        {/* 새로 추가한 YouTube API 음악 */}
        <div className="lg:col-span-1 min-w-0">
          {musicActivated && <StudyMusic />}
        </div>

      </div>
    </div>
  );
}
