import { useState } from "react";
import { ref, update } from "firebase/database";
import { db } from "./firebase";

let timer; // 말풍선을 지우는 타이머

export default function Chat({ seatsPath, seatKey }) {
  const [text, setText] = useState("");

  function send(e) {
    e.preventDefault(); // 새로고침 방지
    if (text.trim() === "") return;
    const seatRef = ref(db, seatsPath + "/" + seatKey);
    update(seatRef, { chat: text.trim() });
    setText("");

    // 3초 뒤 삭제 (연속 전송하면 다시 3초)
    clearTimeout(timer);
    timer = setTimeout(() => update(seatRef, { chat: null }), 3000);
  }

  return (
    <form onSubmit={send} style={{ display: "flex", gap: 8, marginTop: 8, maxWidth: 500 }}>
      <input value={text} onChange={(e) => setText(e.target.value)} placeholder="하고 싶은 말" maxLength={20} style={{ flex: 1 }} />
      <button type="submit">전송</button>
    </form>
  );
}