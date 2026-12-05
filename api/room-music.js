
const ROOM_KEYWORDS = {
  room1: "cafe jazz study playlist",
  room2: "rain sounds for studying playlist",
  room3: "fireplace crackling sounds study playlist",
  room4: "classical music for studying playlist",
};

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({
      error: "GET 요청만 가능합니다.",
    });
  }

  // 요청한 방이 실제 등록된 방인지 확인
  const roomId = req.query.room;

  if (
    typeof roomId !== "string" ||
    !Object.hasOwn(ROOM_KEYWORDS, roomId)
  ) {
    return res.status(400).json({
      error: "올바르지 않은 스터디룸입니다.",
    });
  }

  const apiKey = process.env.YOUTUBE_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: "YouTube API Key가 설정되지 않았습니다.",
    });
  }

  // 방마다 미리 지정된 키워드로 검색
  const url = new URL(
    "https://www.googleapis.com/youtube/v3/search"
  );

  url.searchParams.set("part", "snippet");
  url.searchParams.set("type", "playlist");
  url.searchParams.set("q", ROOM_KEYWORDS[roomId]);
  url.searchParams.set("maxResults", "5");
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

    // 유효한 검색 결과에서 첫 번째 플레이리스트 선택
    const item = data.items?.find(
      (result) => result.id?.playlistId
    );

    if (!item) {
      return res.status(404).json({
        error: "해당 방의 플레이리스트를 찾을 수 없습니다.",
      });
    }

    const playlist = {
      id: item.id.playlistId,
      title: item.snippet?.title || "집중 음악",
      channel: item.snippet?.channelTitle || "",
      thumbnail:
        item.snippet?.thumbnails?.high?.url ||
        item.snippet?.thumbnails?.medium?.url ||
        "",
    };

    // 성공한 응답을 Vercel CDN에서 24시간 캐싱
    res.setHeader(
      "Cache-Control",
      "public, max-age=0, s-maxage=86400, stale-while-revalidate=3600"
    );

    return res.status(200).json({
      roomId,
      playlist,
    });
  } catch (error) {
    console.error("YouTube 연결 실패:", error);

    return res.status(500).json({
      error: "YouTube 연결 중 오류가 발생했습니다.",
    });
  }
}
