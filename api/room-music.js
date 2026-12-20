
const ROOM_KEYWORDS = {
  room1: "cafe jazz instrumental study music 1 hour",
  room2: "rain sounds for studying 1 hour",
  room3: "fireplace crackling sounds study 1 hour",
  room4: "classical music for studying instrumental 1 hour",
};

function availableInKorea(contentDetails) {
  const region = contentDetails?.regionRestriction;
  if (region?.blocked?.includes("KR")) return false;
  if (Array.isArray(region?.allowed) && !region.allowed.includes("KR")) return false;
  return true;
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "GET 요청만 가능합니다." });
  }

  const roomId = req.query.room;
  if (typeof roomId !== "string" || !Object.hasOwn(ROOM_KEYWORDS, roomId)) {
    return res.status(400).json({ error: "올바르지 않은 스터디룸입니다." });
  }

  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "YouTube API Key가 설정되지 않았습니다." });
  }

  try {
    const searchUrl = new URL("https://www.googleapis.com/youtube/v3/search");
    searchUrl.searchParams.set("part", "snippet");
    searchUrl.searchParams.set("type", "video");
    searchUrl.searchParams.set("q", ROOM_KEYWORDS[roomId]);
    searchUrl.searchParams.set("videoDuration", "long");
    searchUrl.searchParams.set("videoEmbeddable", "true");
    searchUrl.searchParams.set("videoSyndicated", "true");
    searchUrl.searchParams.set("regionCode", "KR");
    searchUrl.searchParams.set("maxResults", "20");
    searchUrl.searchParams.set("key", apiKey);

    const searchResponse = await fetch(searchUrl);
    const searchData = await searchResponse.json();
    if (!searchResponse.ok) {
      console.error("YouTube 검색 오류:", searchResponse.status, searchData.error?.message);
      return res.status(502).json({
        error: searchResponse.status === 403
          ? "YouTube API 권한 또는 할당량을 확인하세요."
          : "YouTube API 검색에 실패했습니다.",
      });
    }

    const candidates = (searchData.items || []).filter((item) => item.id?.videoId);
    if (!candidates.length) {
      return res.status(404).json({ error: "해당 방의 음악을 찾지 못했습니다." });
    }

    const detailUrl = new URL("https://www.googleapis.com/youtube/v3/videos");
    detailUrl.searchParams.set("part", "status,contentDetails");
    detailUrl.searchParams.set("id", candidates.map((item) => item.id.videoId).join(","));
    detailUrl.searchParams.set("key", apiKey);

    const detailResponse = await fetch(detailUrl);
    const detailData = await detailResponse.json();
    if (!detailResponse.ok) {
      console.error("YouTube 영상 확인 오류:", detailResponse.status, detailData.error?.message);
      return res.status(502).json({ error: "음악 재생 가능 여부 확인에 실패했습니다." });
    }

    const playableIds = new Set(
      (detailData.items || [])
        .filter((item) =>
          item.status?.privacyStatus === "public" &&
          item.status?.embeddable === true &&
          availableInKorea(item.contentDetails)
        )
        .map((item) => item.id)
    );

    const videos = candidates
      .filter((item) => playableIds.has(item.id.videoId))
      .map((item) => ({
        id: item.id.videoId,
        title: item.snippet?.title || "집중 음악",
        channel: item.snippet?.channelTitle || "",
        thumbnail: item.snippet?.thumbnails?.high?.url || item.snippet?.thumbnails?.medium?.url || "",
      }));

    if (!videos.length) {
      return res.status(404).json({ error: "재생 가능한 공개 음악을 찾지 못했습니다." });
    }

    res.setHeader(
      "Cache-Control",
      "public, max-age=0, s-maxage=3600, stale-while-revalidate=300"
    );

    return res.status(200).json({ roomId, video: videos[0], videos });
  } catch (error) {
    console.error("YouTube 연결 실패:", error);
    return res.status(500).json({ error: "YouTube 연결 중 오류가 발생했습니다." });
  }
}
