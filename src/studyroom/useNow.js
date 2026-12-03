import { useEffect, useState } from "react";

// 1초마다 현재 시각을 갱신해서 돌려줌
export default function useNow() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}