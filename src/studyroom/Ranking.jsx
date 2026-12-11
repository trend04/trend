import useNow from "./useNow";
import Icon from "../components/Icon";

// 밀리초를 00:00:00 형태로 변환
function formatTime(ms) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const list = [Math.floor(sec / 3600), Math.floor((sec % 3600) / 60), sec % 60];
  return list.map((n) => String(n).padStart(2, "0")).join(":");
}

// 이 방에 앉아 있는 사람만 공부 시간 순으로 보여줌
export default function Ranking({ seats, title }) {
  const now = useNow();

  // 휴식 중이면 쌓인 시간만, 공부 중이면 지금까지 시간도 더함
  const list = Object.keys(seats)
    .map((key) => {
      const s = seats[key];
      return { key: key, name: s.name, time: s.studied + (s.rest ? 0 : now - s.since) };
    })
    .sort((a, b) => b.time - a.time);

  // 1~3위는 금, 은, 동색 왕관 아이콘
  const medalColor = ["#e8a800", "#8d9bb0", "#c47a3a"];

  return (
    <div className="study-card">
      <b className="text-lg study-title">
        <Icon name="trophy" size={20} /> {title} 랭킹
      </b>
      <p className="text-sm text-slate-500">현재 방 참가자만 집계</p>
      {list.length === 0 && <p className="text-slate-400 mt-2">아직 앉은 사람이 없어요.</p>}
      {list.map((p, i) => (
        <div key={p.key} className="py-2 border-b border-slate-100" style={{ display: "grid", gridTemplateColumns: "2.5rem 5.5rem auto", alignItems: "center", background: i === 0 ? "#fff8e6" : "none" }}>
          <span style={{ display: "flex", alignItems: "center", color: medalColor[i] }}>
            {i < 3 ? <Icon name="crown" size={20} /> : <span style={{ color: "#64748b" }}>{i + 1}위</span>}
          </span>
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</span>
          <span style={{ fontVariantNumeric: "tabular-nums" }}>{formatTime(p.time)}</span>
        </div>
      ))}
    </div>
  );
}