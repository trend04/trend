
import { useEffect, useState } from "react";

export default function StudyMusic({ roomId }) {
  const [playlist, setPlaylist] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadPlaylist() {
      setLoading(true);
      setError("");
      setPlaylist(null);

      try {
        // 선택한 방 ID를 서버에 전달
        const response = await fetch(
          "/api/room-music?room=" + encodeURIComponent(roomId),
          { signal: controller.signal }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.error || "플레이리스트 조회 실패"
          );
        }

        if (!data.playlist?.id) {
          throw new Error(
            "플레이리스트 정보가 올바르지 않습니다."
          );
        }

        if (!controller.signal.aborted) {
          setPlaylist(data.playlist);
        }
      } catch (err) {
        if (controller.signal.aborted) return;

        console.error("음악 조회 오류:", err);
        setError(
          err.message || "음악 정보를 불러오지 못했습니다."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    if (roomId) {
      loadPlaylist();
    } else {
      setLoading(false);
      setError("방 정보가 없습니다.");
    }

    return () => controller.abort();
  }, [roomId]);

  return (
    <section className="mt-3">
      {loading && (
        <p className="text-sm text-slate-500">
          플레이리스트를 불러오는 중...
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-500">
          {error}
        </p>
      )}

      {playlist && (
        <div className="flex flex-col gap-2">
          <h3 className="font-semibold text-slate-800">
            {playlist.title}
          </h3>

          <p className="text-sm text-slate-500">
            {playlist.channel}
          </p>

          <iframe
            key={playlist.id}
            width="100%"
            style={{
              aspectRatio: "16 / 9",
              border: 0,
              borderRadius: 10,
            }}
            src={
              "https://www.youtube.com/embed/videoseries" +
              "?list=" +
              encodeURIComponent(playlist.id) +
              "&controls=1"
            }
            title={playlist.title}
            allow="autoplay; encrypted-media; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />

          <p className="text-xs text-slate-500">
            재생 버튼을 눌러 음악을 시작하세요.
          </p>

          <a
            href={
              "https://www.youtube.com/playlist?list=" +
              encodeURIComponent(playlist.id)
            }
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-blue-600 underline"
          >
            YouTube에서 플레이리스트 열기
          </a>
        </div>
      )}
    </section>
  );
}
