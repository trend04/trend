
import { useEffect, useState } from "react";

export default function StudyMusic() {
  const [playlist, setPlaylist] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadPlaylist() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch("/api/room-music", {
          signal: controller.signal,
        });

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
        setError(err.message);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadPlaylist();

    return () => controller.abort();
  }, []);

  return (
    <section
      style={{
        padding: 20,
        marginTop: 20,
        backgroundColor: "#ffffff",
        border: "1px solid #e5e7eb",
        borderRadius: 12,
        maxWidth: 600,
      }}
    >
      <h2>🎧 독서실 집중 음악</h2>

      {loading && (
        <p>플레이리스트를 불러오는 중...</p>
      )}

      {error && (
        <p role="alert" style={{ color: "red" }}>
          {error}
        </p>
      )}

      {playlist && (
        <>
          <h3>{playlist.title}</h3>

          <p style={{ color: "#666" }}>
            {playlist.channel}
          </p>

          {/* YouTube 플레이리스트 재생 */}
          <iframe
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

          <p style={{ fontSize: 13, color: "#666" }}>
            플레이어의 재생 버튼을 눌러 음악을 시작하세요.
          </p>

          <a
            href={
              "https://www.youtube.com/playlist?list=" +
              encodeURIComponent(playlist.id)
            }
            target="_blank"
            rel="noopener noreferrer"
          >
            YouTube에서 플레이리스트 열기
          </a>
        </>
      )}
    </section>
  );
}
