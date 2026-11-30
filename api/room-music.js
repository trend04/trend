
const PLAYLIST_ID = "PLw5EsfxwnWipCmIwa88RI3SCm9yGHhSlf";

export default async function handler(req, res) {
  // GET 요청만 허용
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");

    return res.status(405).json({
      error: "GET 요청만 가능합니다.",
    });
  }

  // Vercel 환경변수에서 API Key 가져오기
  const apiKey = process.env.YOUTUBE_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: "YouTube API Key가 설정되지 않았습니다.",
    });
  }

  // 고정된 플레이리스트 하나의 정보만 조회
  const url = new URL(
    "https://www.googleapis.com/youtube/v3/playlists"
  );

  url.searchParams.set("part", "snippet");
  url.searchParams.set("id", PLAYLIST_ID);
  url.searchParams.set("key", apiKey);

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok) {
      console.error(
        "YouTube API 오류:",
        response.status,
        data.error?.message
      );

      return res.status(502).json({
        error:
          response.status === 403
            ? "YouTube API 권한 또는 할당량을 확인하세요."
            : "YouTube API 요청에 실패했습니다.",
      });
    }

    // 플레이리스트가 없거나 삭제된 경우
    const item = data.items?.[0];

    if (!item) {
      return res.status(404).json({
        error: "플레이리스트를 찾을 수 없습니다.",
      });
    }

    // 필요한 정보만 React에 전달
    const playlist = {
      id: item.id,
      title: item.snippet?.title || "집중 음악",
      channel: item.snippet?.channelTitle || "",
      thumbnail:
        item.snippet?.thumbnails?.high?.url ||
        item.snippet?.thumbnails?.medium?.url ||
        "",
    };

    // Vercel CDN에서 1시간 캐싱
    res.setHeader(
      "Cache-Control",
      "public, s-maxage=3600, stale-while-revalidate=60"
    );

    return res.status(200).json({
      playlist,
    });
  } catch (error) {
    console.error("YouTube 연결 실패:", error);

    return res.status(500).json({
      error: "YouTube 연결 중 오류가 발생했습니다.",
    });
  }
}
