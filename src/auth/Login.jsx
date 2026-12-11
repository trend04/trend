import { useState } from "react";
import PageBanner from "../components/PageBanner";
import Icon from "../components/Icon";
import { checkNick } from "./auth";
import "../home/home.css";

// 닉네임 + 4자리 PIN 입력 화면 (없는 닉네임이면 자동 가입)
export default function Login({ onEnter, onBack }) {
  const [nick, setNick] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (loading) return;
    if (!checkNick(nick.trim())) {
      setError("닉네임은 한글, 영어, 숫자, _ 로 2~12자까지 가능해요.");
      return;
    }
    if (!/^\d{4}$/.test(pin)) {
      setError("PIN은 숫자 4자리로 입력해 주세요.");
      return;
    }
    setError("");
    setLoading(true);
    const msg = await onEnter(nick.trim(), pin);
    if (msg) setError(msg);
    setLoading(false);
  }

  return (
    <main className="home-page">
      <div className="home-inner" style={{ maxWidth: 520 }}>
        <PageBanner
          icon="users"
          title="시작하기"
          sub="닉네임과 PIN만 입력하면 가입돼요."
        />

        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <p className="font-semibold mb-1">닉네임</p>
          <input
            value={nick}
            onChange={(e) => setNick(e.target.value)}
            placeholder="2~12자"
            className="border rounded-xl px-3 py-2 w-full mb-4"
          />

          <p className="font-semibold mb-1">PIN (숫자 4자리)</p>
          <input
            value={"*".repeat(pin.length)}
            onChange={(e) => {
              const v = e.target.value;
              if (v.length < pin.length) {
                setPin(pin.slice(0, v.length)); // 지우기
              } else {
                // 새로 입력한 숫자만 PIN에 추가 (* 는 무시)
                const added = v.replace(/[^0-9]/g, "");
                setPin((pin + added).slice(0, 4));
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) submit();
            }}
            inputMode="numeric"
            autoComplete="off"
            placeholder="****"
            className="border rounded-xl px-3 py-2 w-full mb-2"
          />

          <p className="text-sm text-slate-500 mb-4 flex items-center gap-1">
            <Icon name="info" size={14} />
            처음 쓰는 닉네임이면 자동으로 가입돼요. 다른 기기에서도 같은 닉네임과 PIN으로 들어오면 돼요.
          </p>

          {error && <p className="text-sm text-red-500 mb-3">{error}</p>}

          <button
            onClick={submit}
            disabled={loading}
            className="bg-blue-500 text-white rounded-xl px-4 py-2 w-full font-semibold"
          >
            {loading ? "확인 중..." : "시작하기"}
          </button>

          <button
            onClick={onBack}
            className="text-sm text-slate-500 underline mt-4 block mx-auto"
          >
            돌아가기
          </button>
        </div>
      </div>
    </main>
  );
}