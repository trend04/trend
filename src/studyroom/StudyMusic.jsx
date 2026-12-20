
import { useCallback, useEffect, useRef, useState } from "react";

let youtubeApiPromise = null;

function loadYouTubeIframeAPI() {
  if (window.YT?.Player) return Promise.resolve(window.YT);

  if (!youtubeApiPromise) {
    youtubeApiPromise = new Promise((resolve, reject) => {
      const previousCallback = window.onYouTubeIframeAPIReady;

      window.onYouTubeIframeAPIReady = () => {
        previousCallback?.();
        resolve(window.YT);
      };

      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const script = document.createElement("script");
        script.src = "https://www.youtube.com/iframe_api";
        script.onerror = () => {
          youtubeApiPromise = null;
          reject(new Error("YouTube 플레이어를 불러오지 못했습니다."));
        };
        document.head.appendChild(script);
      }
    });
  }

  return youtubeApiPromise;
}

export default function StudyMusic({ roomId }) {
  const [videos, setVideos] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [playerReady, setPlayerReady] = useState(false);
  const [error, setError] = useState("");
  const [unavailableIds, setUnavailableIds] = useState([]);

  const containerRef = useRef(null);
  const playerRef = useRef(null);
  const videosRef = useRef([]);
  const indexRef = useRef(0);
  const failedIdsRef = useRef(new Set());

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setVideos([]);
    setCurrentIndex(0);
    setPlayerReady(false);
    setUnavailableIds([]);
    videosRef.current = [];
    indexRef.current = 0;
    failedIdsRef.current = new Set();

    async function loadMusic() {
      try {
        const response = await fetch(
          "/api/room-music?room=" + encodeURIComponent(roomId) + "&v=3",
          { signal: controller.signal }
        );
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "음악 조회에 실패했습니다.");
        }
        if (!Array.isArray(data.videos) || data.videos.length === 0) {
          throw new Error("재생 가능한 음악 목록이 없습니다.");
        }

        if (!controller.signal.aborted) {
          videosRef.current = data.videos;
          setVideos(data.videos);
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error("음악 조회 오류:", err);
        setError(err.message || "음악 정보를 불러오지 못했습니다.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    if (roomId) {
      loadMusic();
    } else {
      setLoading(false);
      setError("방 정보가 없습니다.");
    }
    return () => controller.abort();
  }, [roomId]);

  const playAt = useCallback((targetIndex) => {
    const list = videosRef.current;
    const video = list[targetIndex];
    if (!video || failedIdsRef.current.has(video.id)) return;

    indexRef.current = targetIndex;
    setCurrentIndex(targetIndex);
    playerRef.current?.loadVideoById?.(video.id);
  }, []);

  const moveVideo = useCallback((direction) => {
    const list = videosRef.current;
    if (!list.length) return;

    for (let step = 1; step <= list.length; step++) {
      const next = ((indexRef.current + direction * step) % list.length + list.length) % list.length;
      if (!failedIdsRef.current.has(list[next].id)) {
        playAt(next);
        return;
      }
    }
    setError("재생 가능한 영상이 모두 소진되었습니다. 방에 다시 입장해 주세요.");
  }, [playAt]);

  useEffect(() => {
    if (!videos.length || !containerRef.current) return;

    let cancelled = false;
    let createdPlayer = null;
    const host = containerRef.current;
    const mount = document.createElement("div");
    host.replaceChildren(mount);
    setPlayerReady(false);

    loadYouTubeIframeAPI()
      .then((YT) => {
        if (cancelled) return;

        createdPlayer = new YT.Player(mount, {
          width: "100%",
          height: "100%",
          videoId: videos[0].id,
          playerVars: { controls: 1, playsinline: 1, rel: 0 },
          events: {
            onReady(event) {
              if (cancelled) return;
              playerRef.current = event.target;
              setPlayerReady(true);
            },
            onStateChange(event) {
              if (!cancelled && event.data === YT.PlayerState.ENDED) {
                moveVideo(1);
              }
            },
            onError(event) {
              if (cancelled) return;
              const video = videosRef.current[indexRef.current];
              if (video) {
                failedIdsRef.current.add(video.id);
                setUnavailableIds([...failedIdsRef.current]);
              }
              console.warn("YouTube 재생 불가, 다음 영상으로 이동:", event.data);
              moveVideo(1);
            },
          },
        });
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "YouTube 플레이어 오류");
      });

    return () => {
      cancelled = true;
      playerRef.current = null;
      createdPlayer?.destroy?.();
      host.replaceChildren();
    };
  }, [videos, moveVideo]);

  const currentVideo = videos[currentIndex];

  return (
    <section className="mt-3">
      {loading && (
        <p className="text-sm text-slate-500">집중 음악을 불러오는 중...</p>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-500">{error}</p>
      )}

      {videos.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="font-semibold text-slate-800">
            {currentVideo?.title}
          </h3>
          <p className="text-sm text-slate-500">
            {currentVideo?.channel}
          </p>

          <div
            ref={containerRef}
            className="w-full aspect-video overflow-hidden rounded-xl bg-slate-100"
          />

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => moveVideo(-1)}
              disabled={!playerReady}
              className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50"
            >
              이전 영상
            </button>
            <span className="text-xs text-slate-500">
              {currentIndex + 1} / {videos.length}
            </span>
            <button
              type="button"
              onClick={() => moveVideo(1)}
              disabled={!playerReady}
              className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              다음 영상
            </button>
          </div>

          <p className="text-xs text-slate-500">
            영상이 끝나면 다음 영상으로 넘어갑니다. 재생할 수 없는 영상도 자동으로 건너뜁니다.
          </p>

          <details className="rounded-lg border border-slate-200 p-2">
            <summary className="cursor-pointer text-sm font-semibold text-slate-700">
              재생 목록 ({videos.length}개)
            </summary>
            <div className="mt-2 max-h-48 space-y-1 overflow-y-auto">
              {videos.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => playAt(i)}
                  disabled={!playerReady || unavailableIds.includes(item.id)}
                  className={
                    "block w-full rounded-lg px-2 py-2 text-left text-sm disabled:opacity-40 " +
                    (i === currentIndex ? "bg-blue-50 font-semibold text-blue-700" : "hover:bg-slate-50 text-slate-700")
                  }
                >
                  {i + 1}. {item.title}
                  {unavailableIds.includes(item.id) ? " (재생 불가)" : ""}
                </button>
              ))}
            </div>
          </details>

          {currentVideo && (
            <a
              href={"https://www.youtube.com/watch?v=" + encodeURIComponent(currentVideo.id)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-blue-600 underline"
            >
              YouTube에서 현재 영상 열기
            </a>
          )}
        </div>
      )}
    </section>
  );
}
