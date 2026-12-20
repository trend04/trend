import { useEffect, useMemo, useRef, useState } from "react";
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";

// 좌석 20개의 위치 [x, z] (5명씩 4줄)
const rowZ = [-2.1, 0.2, 2.5, 4.8];
const seatList = [];
for (let i = 0; i < 20; i++) {
  seatList.push({ key: "s" + (i + 1), x: (i % 5) * 2 - 4, z: rowZ[Math.floor(i / 5)] });
}
export const seatKeys = seatList.map((s) => s.key);

// 책상과 상태 색 (모든 방 공통, 파스텔 톤)
// 말풍선(이름표) 테두리 색과 맞춤: 빈 자리 파랑, 공부 중 초록, 휴식 노랑
export const statusColor = { empty: "#6aa6ff", study: "#4cc38a", rest: "#f5c542" };
const deskColor = "#efc48c";
const deskColor2 = "#d9a86c";

// 방 테마별 색 (재즈 테마: 어둡고 따뜻한 조명)
const themes = {
  jazz: {
    bg: "#24160f",
    floor: "#7a4b2e",
    wall: "#4a2c22",
    desk: "#5c3a26",
    desk2: "#3f2618",
    empty: "#a8483f",
    sit: "#e08a4c",
    rest: "#e8c06a",
    ambient: ["#ffd9b0", 0.9],
    sun: ["#ffd9b0", 0.5],
  },
  rain: {
    bg: "#46586e",
    floor: "#f3e8d8",
    wall: "#3b4a5a",
    desk: "#a9835a",
    desk2: "#7d5c3c",
    seatDesk: "#d9a977",
    seatDesk2: "#bf8d5c",
    empty: "#7fa6c9",
    sit: "#e07a5f",
    rest: "#f2cc8f",
    ambient: ["#e3eefb", 1.9],
    sun: ["#dbe8fa", 0.9],
  },
  fire: {
    bg: "#3a2a22",
    floor: "#d9b78f",
    wall: "#d6c0a8",
    desk: "#9a6a40",
    desk2: "#7e5430",
    seatDesk: "#a97b52",
    seatDesk2: "#8a6040",
    empty: "#8dd9a3",
    sit: "#6aa6ff",
    rest: "#ffd966",
    ambient: ["#ffe6cc", 1.8],
    sun: ["#ffd7a8", 0.7],
  },
  library: {
    bg: "#e8f2f8",
    floor: "#ecdcbd",
    wall: "#f6f3ec",
    desk: "#c4925e",
    desk2: "#a87848",
    seatDesk: "#c4925e",
    seatDesk2: "#a87848",
    empty: "#8dd9a3",
    sit: "#6aa6ff",
    rest: "#ffd966",
    ambient: ["#ffffff", 2.0],
    sun: ["#fff6e6", 0.9],
  },
  temple: {
    bg: "#cfe9d8",
    floor: "#c99a62",
    wall: "#7a4a2a",
    desk: "#b98a55",
    desk2: "#8a6238",
    empty: "#f0c060",
    sit: "#e07a5f",
    rest: "#8fc58a",
    ambient: ["#fff2d6", 1.5],
    sun: ["#fff0c8", 1.0],
  },
};

// 밀리초를 00:00:00 형태로 변환
function formatTime(ms) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const list = [Math.floor(sec / 3600), Math.floor((sec % 3600) / 60), sec % 60];
  return list.map((n) => String(n).padStart(2, "0")).join(":");
}

// 이름표: 캔버스에 글자를 그려서 항상 정면을 보는 sprite로 표시
function NameTag({ text, time, rest }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 100;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "white";
    ctx.strokeStyle = rest ? "#f5c542" : "#4cc38a"; // 휴식은 노랑, 공부 중은 초록 테두리
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(4, 4, 248, 92, 26);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#1e2b4a";
    ctx.font = "bold 34px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 128, 32, 224);
    ctx.fillStyle = "#5b6b8a";
    ctx.font = "26px sans-serif";
    ctx.fillText(time, 128, 68, 224);
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace;
    return t;
  }, [text, time, rest]);

  // 이전 이미지는 메모리에서 삭제
  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <sprite position={[0, 2, 0]} scale={[1.6, 0.625, 1]}>
      <spriteMaterial map={texture} toneMapped={false} />
    </sprite>
  );
}

// 말풍선
function ChatBubble({ text }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 80;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#e3efff";
    ctx.beginPath();
    ctx.roundRect(0, 0, 320, 80, 30);
    ctx.fill();
    ctx.fillStyle = "#222";
    ctx.font = "bold 36px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 160, 40, 290);
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace;
    return t;
  }, [text]);

  useEffect(() => () => texture.dispose(), [texture]);

  // 다른 물체에 가려지지 않게 depthTest 끔
  return (
    <sprite position={[0, 2.65, 0]} scale={[2, 0.5, 1]} renderOrder={1}>
      <spriteMaterial map={texture} toneMapped={false} depthTest={false} />
    </sprite>
  );
}

// 도형으로 만든 캐릭터
function Character({ name, color, rest, start, since, studied, chat }) {
  const body = useRef();
  const [now, setNow] = useState(Date.now());

  // 1초마다 현재 시각 갱신
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  // 휴식 시간을 뺀 공부 시간
  const total = studied + (rest ? 0 : now - since);

  // 시작 시각을 시:분 형태로 변환
  const time = new Date(start).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false });

  // 숨쉬는 것처럼 위아래로 움직임
  useFrame((state) => {
    // 휴식 중에는 천천히 움직임
    const speed = rest ? 0.7 : 2;
    body.current.position.y = Math.sin(state.clock.elapsedTime * speed) * 0.03;
  });

  return (
    <group ref={body}>
      <mesh position={[0, 0.6, 0]} castShadow>
        <capsuleGeometry args={[0.28, 0.3, 8, 16]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0, 1.25, 0]} castShadow>
        <sphereGeometry args={[0.3, 32, 32]} />
        <meshStandardMaterial color="#ffe3c9" />
      </mesh>
      {/* 눈, 볼, 입 (앞쪽을 바라봄) */}
      {[-0.1, 0.1].map((x) => (
        <mesh key={x} position={[x, 1.29, 0.28]}>
          <sphereGeometry args={[0.04, 16, 16]} />
          <meshStandardMaterial color="#222" />
        </mesh>
      ))}
      {[-0.19, 0.19].map((x) => (
        <mesh key={x} position={[x, 1.2, 0.24]}>
          <sphereGeometry args={[0.045, 12, 12]} />
          <meshStandardMaterial color="#ffb3b3" />
        </mesh>
      ))}
      <mesh position={[0, 1.2, 0.29]} rotation={[0, 0, Math.PI]}>
        <torusGeometry args={[0.05, 0.012, 8, 16, Math.PI]} />
        <meshStandardMaterial color="#c0504d" />
      </mesh>
      <NameTag text={name + (rest ? " 휴식 중" : " 공부 중")} time={time + " 시작 · " + formatTime(total)} rest={rest} />
      {chat && <ChatBubble text={chat} />}
    </group>
  );
}

// 책상 + 방석 + (앉은 사람)
function Seat({ x, z, user, onClick, theme }) {
  return (
    <group position={[x, 0, z]}>
      {/* 방석 */}
      <mesh position={[0, 0.1, 0]} onClick={onClick} receiveShadow>
        <cylinderGeometry args={[0.55, 0.55, 0.2, 32]} />
        <meshStandardMaterial color={!user ? statusColor.empty : user.rest ? statusColor.rest : statusColor.study} />
      </mesh>
      {/* 책상 */}
      <mesh position={[0, 0.42, 1.1]} castShadow>
        <boxGeometry args={[1.3, 0.08, 0.45]} />
        <meshStandardMaterial color={theme.seatDesk || deskColor} />
      </mesh>
      <mesh position={[0, 0.2, 1.1]}>
        <boxGeometry args={[1.1, 0.4, 0.1]} />
        <meshStandardMaterial color={theme.seatDesk2 || deskColor2} />
      </mesh>
      {user && <Character name={user.name} color={user.color} rest={user.rest} start={user.start} since={user.since} studied={user.studied} chat={user.chat} />}
    </group>
  );
}

// 캔버스에 그림을 그려서 반복되는 무늬(texture)로 만드는 함수
function makeTexture(draw, w, h, rx, ry) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d"), w, h);
  const t = new CanvasTexture(canvas);
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.repeat.set(rx, ry);
  t.colorSpace = SRGBColorSpace;
  return t;
}

// 나무 마루 무늬
function drawFloor(ctx, w, h) {
  ctx.fillStyle = "#7a4b2e";
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = ["#845233", "#704327", "#7d4d30", "#6a3f25"][i % 4];
    ctx.fillRect(i * (w / 8), 0, w / 8 - 3, h);
  }
  ctx.fillStyle = "#3a2013";
  for (let i = 0; i < 8; i++) ctx.fillRect(i * (w / 8) - 2, 0, 3, h);
}

// 벽돌 무늬
function drawBrick(ctx, w, h) {
  ctx.fillStyle = "#26130f";
  ctx.fillRect(0, 0, w, h);
  const colors = ["#6b3326", "#5e2c21", "#74392b", "#55281e"];
  for (let row = 0; row < 8; row++) {
    for (let col = -1; col < 5; col++) {
      const x = col * 64 + (row % 2) * 32;
      ctx.fillStyle = colors[(row * 3 + col + 8) % 4];
      ctx.fillRect(x + 2, row * 32 + 2, 60, 28);
    }
  }
}

// 네온사인 글자
function drawNeon(ctx, w, h) {
  ctx.clearRect(0, 0, w, h);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 150px sans-serif";
  ctx.shadowColor = "#ff4fa3";
  ctx.shadowBlur = 40;
  ctx.fillStyle = "#ffd6ec";
  ctx.fillText("JAZZ", w / 2, h / 2);
  ctx.shadowBlur = 20;
  ctx.fillText("JAZZ", w / 2, h / 2);
}

// 액자
function Poster({ position, rotation, color }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <boxGeometry args={[1.1, 1.5, 0.08]} />
        <meshStandardMaterial color="#d9a441" />
      </mesh>
      <mesh position={[0, 0, 0.05]}>
        <boxGeometry args={[0.9, 1.3, 0.03]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0, 0.2, 0.08]}>
        <circleGeometry args={[0.25, 24]} />
        <meshBasicMaterial color="#ffd166" />
      </mesh>
    </group>
  );
}

// 재즈 클럽 소품: 무대, 악기, 네온사인, 벽돌벽, 조명
function JazzDecor() {
  const floorMap = useMemo(() => makeTexture(drawFloor, 256, 256, 3, 5), []);
  const brickMap = useMemo(() => makeTexture(drawBrick, 256, 256, 6, 2.5), []);
  const sideMap = useMemo(() => makeTexture(drawBrick, 256, 256, 8, 2.5), []);
  const neonMap = useMemo(() => makeTexture(drawNeon, 512, 220, 1, 1), []);
  useEffect(() => () => [floorMap, brickMap, sideMap, neonMap].forEach((t) => t.dispose()), [floorMap, brickMap, sideMap, neonMap]);

  const sy = 0.5; // 무대 높이
  return (
    <group>
      {/* 바닥 (무대까지 길게) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -1]} receiveShadow>
        <planeGeometry args={[13, 15]} />
        <meshStandardMaterial map={floorMap} />
      </mesh>
      {/* 벽돌 벽 3면 (안쪽에서만 보임) */}
      <mesh position={[0, 2.5, -8.5]}>
        <planeGeometry args={[13, 5]} />
        <meshStandardMaterial map={brickMap} />
      </mesh>
      <mesh position={[-6.5, 2.5, -1]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[15, 5]} />
        <meshStandardMaterial map={sideMap} />
      </mesh>
      <mesh position={[6.5, 2.5, -1]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[15, 5]} />
        <meshStandardMaterial map={sideMap} />
      </mesh>

      {/* 러그 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <planeGeometry args={[9.5, 2.4]} />
        <meshStandardMaterial color="#6b2d2d" />
      </mesh>

      {/* 무대 */}
      <mesh position={[0, sy / 2, -6.7]} receiveShadow>
        <boxGeometry args={[9, sy, 2.8]} />
        <meshStandardMaterial color="#3a2418" />
      </mesh>
      <mesh position={[0, sy - 0.02, -5.28]}>
        <boxGeometry args={[9, 0.05, 0.05]} />
        <meshBasicMaterial color="#ffb347" />
      </mesh>
      {/* 무대 뒤 빨간 커튼 */}
      <mesh position={[0, 2.4, -8.3]}>
        <boxGeometry args={[9, 4.4, 0.15]} />
        <meshStandardMaterial color="#7a1c2a" />
      </mesh>
      {[-4.9, 4.9].map((x) => (
        <mesh key={x} position={[x, 2.4, -7.6]}>
          <boxGeometry args={[1.4, 4.4, 0.5]} />
          <meshStandardMaterial color="#8c1f2b" />
        </mesh>
      ))}
      {/* 네온사인 */}
      <mesh position={[0, 3.6, -8.2]}>
        <planeGeometry args={[3.6, 1.55]} />
        <meshBasicMaterial map={neonMap} transparent toneMapped={false} />
      </mesh>

      {/* 그랜드 피아노 */}
      <group position={[-2.8, sy, -7.0]}>
        <mesh position={[0, 0.75, 0]} castShadow>
          <boxGeometry args={[1.8, 0.14, 1.3]} />
          <meshStandardMaterial color="#141414" />
        </mesh>
        <mesh position={[0, 1.2, -0.45]} rotation={[0.9, 0, 0]}>
          <boxGeometry args={[1.8, 0.05, 0.9]} />
          <meshStandardMaterial color="#1c1c1c" />
        </mesh>
        <mesh position={[0, 0.82, 0.62]}>
          <boxGeometry args={[1.5, 0.06, 0.25]} />
          <meshStandardMaterial color="#f5f0e6" />
        </mesh>
        {[[-0.8, -0.5], [0.8, -0.5], [0, 0.5]].map(([x, z]) => (
          <mesh key={x + "_" + z} position={[x, 0.37, z]}>
            <boxGeometry args={[0.1, 0.75, 0.1]} />
            <meshStandardMaterial color="#141414" />
          </mesh>
        ))}
        <mesh position={[0, 0.3, 1.15]}>
          <cylinderGeometry args={[0.22, 0.22, 0.3, 16]} />
          <meshStandardMaterial color="#6b2d2d" />
        </mesh>
      </group>

      {/* 더블베이스 */}
      <group position={[-0.7, sy, -7.1]} rotation={[0, 0.3, 0]}>
        <mesh position={[0, 0.7, 0]} scale={[0.45, 0.75, 0.2]}>
          <sphereGeometry args={[1, 20, 20]} />
          <meshStandardMaterial color="#a8602c" />
        </mesh>
        <mesh position={[0, 1.8, 0]}>
          <boxGeometry args={[0.1, 1.2, 0.08]} />
          <meshStandardMaterial color="#2a1a10" />
        </mesh>
        <mesh position={[0, 2.5, 0]}>
          <boxGeometry args={[0.18, 0.25, 0.1]} />
          <meshStandardMaterial color="#a8602c" />
        </mesh>
      </group>

      {/* 마이크 스탠드 + 색소폰 */}
      <mesh position={[1.0, sy + 0.7, -6.2]}>
        <cylinderGeometry args={[0.015, 0.015, 1.4, 8]} />
        <meshStandardMaterial color="#aaa" />
      </mesh>
      <mesh position={[1.0, sy + 1.45, -6.2]}>
        <sphereGeometry args={[0.07, 12, 12]} />
        <meshStandardMaterial color="#333" />
      </mesh>
      <group position={[1.7, sy, -6.6]}>
        <mesh position={[0, 0.55, 0]}>
          <cylinderGeometry args={[0.06, 0.09, 0.9, 12]} />
          <meshStandardMaterial color="#e0a830" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0.1, 0.12, 0]}>
          <cylinderGeometry args={[0.14, 0.07, 0.2, 12]} />
          <meshStandardMaterial color="#e0a830" metalness={0.6} roughness={0.3} />
        </mesh>
      </group>

      {/* 드럼 세트 */}
      <group position={[3.2, sy, -7.0]}>
        <mesh position={[0, 0.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.4, 0.4, 0.45, 24]} />
          <meshStandardMaterial color="#b3202e" />
        </mesh>
        {[[-0.45, 0.85], [0.1, 0.9]].map(([x, y]) => (
          <mesh key={x} position={[x, y, -0.2]}>
            <cylinderGeometry args={[0.24, 0.24, 0.2, 20]} />
            <meshStandardMaterial color="#b3202e" />
          </mesh>
        ))}
        <mesh position={[0.65, 0.6, 0.35]}>
          <cylinderGeometry args={[0.25, 0.25, 0.14, 20]} />
          <meshStandardMaterial color="#f2f2f2" />
        </mesh>
        {[[-0.85, 1.35], [0.8, 1.25]].map(([x, y]) => (
          <mesh key={x} position={[x, y, -0.1]}>
            <cylinderGeometry args={[0.32, 0.32, 0.02, 24]} />
            <meshStandardMaterial color="#e8c04a" metalness={0.7} roughness={0.3} />
          </mesh>
        ))}
      </group>

      {/* 무대 조명 빛 기둥 */}
      {[[-2.8, "#ffcf8a"], [0, "#ffb0d0"], [3, "#ffcf8a"]].map(([x, c]) => (
        <group key={x} position={[x, 0, -6.5]}>
          <mesh position={[0, 4.3, 0]}>
            <sphereGeometry args={[0.14, 12, 12]} />
            <meshBasicMaterial color={c} />
          </mesh>
          <mesh position={[0, 2.4, 0]}>
            <coneGeometry args={[1.1, 3.9, 24, 1, true]} />
            <meshBasicMaterial color={c} transparent opacity={0.1} depthWrite={false} side={2} />
          </mesh>
          <pointLight position={[0, 3.5, 0.8]} color={c} intensity={30} distance={10} />
        </group>
      ))}

      {/* 벽 장식: 레코드판, 액자 */}
      {[-5, 5].map((x) => (
        <group key={x} position={[x, 2.6, -8.4]}>
          <mesh>
            <circleGeometry args={[0.7, 32]} />
            <meshStandardMaterial color="#111" />
          </mesh>
          <mesh position={[0, 0, 0.01]}>
            <circleGeometry args={[0.24, 24]} />
            <meshStandardMaterial color="#c0392b" />
          </mesh>
        </group>
      ))}
      <Poster position={[-6.4, 2.4, -1]} rotation={[0, Math.PI / 2, 0]} color="#2c3e5c" />
      <Poster position={[-6.4, 2.4, -4]} rotation={[0, Math.PI / 2, 0]} color="#5c2c3e" />
      <Poster position={[6.4, 2.4, -1]} rotation={[0, -Math.PI / 2, 0]} color="#2c5c4a" />
      <Poster position={[6.4, 2.4, -4]} rotation={[0, -Math.PI / 2, 0]} color="#3e2c5c" />

      {/* 전구 줄 (벽 따라 한 줄) */}
      {Array.from({ length: 13 }).map((_, i) => (
        <mesh key={i} position={[-6 + i, 4.5 - Math.sin((i / 12) * Math.PI) * 0.25, -8.3]}>
          <sphereGeometry args={[0.07, 8, 8]} />
          <meshBasicMaterial color="#ffe2a8" />
        </mesh>
      ))}

      {/* 구석 화분과 촛불 탁자 */}
      {[-5.7, 5.7].map((x) => (
        <group key={x} position={[x, 0, -3.5]}>
          <mesh position={[0, 0.3, 0]}>
            <cylinderGeometry args={[0.3, 0.24, 0.6, 16]} />
            <meshStandardMaterial color="#a0522d" />
          </mesh>
          <mesh position={[0, 1.0, 0]}>
            <sphereGeometry args={[0.55, 16, 16]} />
            <meshStandardMaterial color="#3f7d4e" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// 창밖 빗속 밤 풍경 그림
function drawNight(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#1b2740");
  g.addColorStop(1, "#4a5f7e");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // 번진 도시 불빛
  const colors = ["#ffd89a", "#ffb870", "#9ad0ff", "#ff9ac0"];
  for (let i = 0; i < 45; i++) {
    ctx.fillStyle = colors[i % 4];
    ctx.globalAlpha = 0.25 + (i % 3) * 0.1;
    ctx.beginPath();
    ctx.arc((i * 97) % w, h * 0.55 + ((i * 53) % (h * 0.4)), 6 + (i % 4) * 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// 창밖으로 떨어지는 빗줄기
function Rain() {
  const drops = useRef([]);
  const list = useMemo(
    () => Array.from({ length: 90 }, (_, i) => ({ x: ((i * 37) % 100) / 100 * 5.6 - 2.8, y: 1.3 + ((i * 53) % 100) / 100 * 2.4, speed: 3 + (i % 5) * 0.6 })),
    []
  );
  // 매 프레임 아래로 이동, 바닥에 닿으면 위로
  useFrame((state, delta) => {
    drops.current.forEach((m, i) => {
      if (!m) return;
      m.position.y -= list[i].speed * delta;
      if (m.position.y < 1.3) m.position.y = 3.7;
    });
  });
  return (
    <group>
      {list.map((d, i) => (
        <mesh key={i} ref={(el) => (drops.current[i] = el)} position={[d.x, d.y, -4.4]}>
          <boxGeometry args={[0.012, 0.3, 0.01]} />
          <meshBasicMaterial color="#d6e8ff" transparent opacity={0.6} />
        </mesh>
      ))}
    </group>
  );
}

// 빗소리 방 소품: 큰 창, 빗줄기, 따뜻한 조명, 책장, 우산꽂이
function RainDecor() {
  const nightMap = useMemo(() => makeTexture(drawNight, 512, 256, 1, 1), []);
  useEffect(() => () => nightMap.dispose(), [nightMap]);

  return (
    <group>
      {/* 벽 3면 (안쪽에서만 보임) */}
      <mesh position={[0, 2.5, -4.5]}>
        <planeGeometry args={[13, 5]} />
        <meshStandardMaterial color="#7f96b0" />
      </mesh>
      <mesh position={[-6.5, 2.5, 1]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[11, 5]} />
        <meshStandardMaterial color="#738aa5" />
      </mesh>
      <mesh position={[6.5, 2.5, 1]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[11, 5]} />
        <meshStandardMaterial color="#738aa5" />
      </mesh>
      {/* 나무 벽널 (아래쪽) */}
      <mesh position={[0, 0.6, -4.45]}>
        <boxGeometry args={[13, 1.2, 0.1]} />
        <meshStandardMaterial color="#e0c096" />
      </mesh>

      {/* 창: 밤 풍경, 유리, 창틀 */}
      <mesh position={[0, 2.5, -4.46]}>
        <planeGeometry args={[6, 2.6]} />
        <meshBasicMaterial map={nightMap} toneMapped={false} />
      </mesh>
      <Rain />
      <mesh position={[0, 2.5, -4.38]}>
        <planeGeometry args={[6, 2.6]} />
        <meshBasicMaterial color="#9fc0e8" transparent opacity={0.12} depthWrite={false} />
      </mesh>
      {[[0, 3.85, 6.3, 0.15], [0, 1.15, 6.3, 0.15]].map(([x, y, w, h]) => (
        <mesh key={y} position={[x, y, -4.35]}>
          <boxGeometry args={[w, h, 0.15]} />
          <meshStandardMaterial color="#2a1f18" />
        </mesh>
      ))}
      {[-3.1, -1, 1, 3.1].map((x) => (
        <mesh key={x} position={[x, 2.5, -4.35]}>
          <boxGeometry args={[0.12, 2.7, 0.15]} />
          <meshStandardMaterial color="#2a1f18" />
        </mesh>
      ))}
      <mesh position={[0, 2.5, -4.35]}>
        <boxGeometry args={[6.2, 0.1, 0.15]} />
        <meshStandardMaterial color="#2a1f18" />
      </mesh>
      {/* 창틀 위 작은 화분 */}
      <mesh position={[-2, 1.4, -4.1]}>
        <cylinderGeometry args={[0.14, 0.11, 0.25, 12]} />
        <meshStandardMaterial color="#c9774a" />
      </mesh>
      <mesh position={[-2, 1.65, -4.1]}>
        <sphereGeometry args={[0.2, 12, 12]} />
        <meshStandardMaterial color="#4f9a62" />
      </mesh>

      {/* 책장 */}
      <mesh position={[5.7, 1.4, -4.0]} castShadow>
        <boxGeometry args={[1.6, 2.8, 0.6]} />
        <meshStandardMaterial color="#c9a478" />
      </mesh>
      {[0.6, 1.4, 2.2].map((y, i) => (
        <mesh key={y} position={[5.7, y, -3.68]}>
          <boxGeometry args={[1.35, 0.4, 0.05]} />
          <meshStandardMaterial color={["#b5523b", "#6b8caf", "#d9a441"][i]} />
        </mesh>
      ))}

      {/* 우산꽂이와 우산 */}
      <group position={[-5.4, 0, -3.8]}>
        <mesh position={[0, 0.35, 0]}>
          <cylinderGeometry args={[0.3, 0.26, 0.7, 16]} />
          <meshStandardMaterial color="#a7b4c2" />
        </mesh>
        {[["#e63946", -0.1], ["#f4d35e", 0.05], ["#4d908e", 0.18]].map(([c, x], i) => (
          <group key={c} position={[x, 0.7, 0]} rotation={[0, 0, (i - 1) * 0.15]}>
            <mesh position={[0, 0.35, 0]}>
              <cylinderGeometry args={[0.015, 0.015, 0.7, 6]} />
              <meshStandardMaterial color="#222" />
            </mesh>
            <mesh position={[0, 0.85, 0]}>
              <coneGeometry args={[0.12, 0.5, 12]} />
              <meshStandardMaterial color={c} />
            </mesh>
          </group>
        ))}
      </group>

      {/* 매달린 따뜻한 조명 (뒤쪽) */}
      {[-4.2, 4.2].map((x) => (
        <group key={x} position={[x, 0.7, -3.2]}>
          <mesh position={[0, 3.4, 0]}>
            <cylinderGeometry args={[0.01, 0.01, 1.4, 6]} />
            <meshStandardMaterial color="#222" />
          </mesh>
          <mesh position={[0, 2.6, 0]}>
            <coneGeometry args={[0.5, 0.4, 24, 1, true]} />
            <meshStandardMaterial color="#f2b36b" side={2} emissive="#f2b36b" emissiveIntensity={0.6} />
          </mesh>
          <mesh position={[0, 2.55, 0]}>
            <sphereGeometry args={[0.12, 16, 16]} />
            <meshBasicMaterial color="#ffe2a8" />
          </mesh>
          <pointLight position={[0, 2.4, 0.5]} color="#ffb870" intensity={22} distance={9} />
        </group>
      ))}
    </group>
  );
}

// 사찰 소품: 기둥, 단청 들보, 지붕, 불상 단, 연등, 소나무, 먼 산
function TempleDecor() {
  const red = "#a3301f";
  const lanterns = [
    [-4.5, "#f58fb0"], [-2.7, "#ffd166"], [-0.9, "#f58fb0"], [0.9, "#ffd166"], [2.7, "#f58fb0"], [4.5, "#ffd166"],
  ];
  return (
    <group>
      {/* 건물 밖 땅과 먼 산 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -10]}>
        <planeGeometry args={[60, 30]} />
        <meshStandardMaterial color="#7fb77e" />
      </mesh>
      {[[-9, "#8fc79a", 6], [-2, "#a5d6ae", 7.5], [7, "#8fc79a", 6.5]].map(([x, c, r]) => (
        <mesh key={x} position={[x, -r * 0.35, -13]}>
          <sphereGeometry args={[r, 24, 16]} />
          <meshStandardMaterial color={c} />
        </mesh>
      ))}
      {/* 소나무 */}
      {[-6.8, 6.8, -8.5].map((x, i) => (
        <group key={x} position={[x, 0, i === 2 ? -7.5 : -5.5]}>
          <mesh position={[0, 1.2, 0]}>
            <cylinderGeometry args={[0.18, 0.26, 2.4, 8]} />
            <meshStandardMaterial color="#6b4a30" />
          </mesh>
          {[2.4, 3.2, 4.0].map((y, k) => (
            <mesh key={y} position={[0, y, 0]}>
              <coneGeometry args={[1.5 - k * 0.35, 1.3, 12]} />
              <meshStandardMaterial color="#3f8a52" />
            </mesh>
          ))}
        </group>
      ))}

      {/* 난간 */}
      <mesh position={[0, 0.5, -4.45]}>
        <boxGeometry args={[13, 0.12, 0.12]} />
        <meshStandardMaterial color="#6b4a30" />
      </mesh>
      {[-6, -4, -2, 0, 2, 4, 6].map((x) => (
        <mesh key={x} position={[x, 0.25, -4.45]}>
          <boxGeometry args={[0.1, 0.5, 0.1]} />
          <meshStandardMaterial color="#6b4a30" />
        </mesh>
      ))}

      {/* 붉은 기둥 4개 */}
      {[-6.2, -3.2, 3.2, 6.2].map((x) => (
        <mesh key={x} position={[x, 2, -4.3]} castShadow>
          <cylinderGeometry args={[0.25, 0.28, 4, 16]} />
          <meshStandardMaterial color={red} />
        </mesh>
      ))}

      {/* 단청 들보: 초록, 파랑, 노랑 줄무늬 */}
      <mesh position={[0, 4.05, -4.3]}>
        <boxGeometry args={[13.5, 0.35, 0.6]} />
        <meshStandardMaterial color={red} />
      </mesh>
      {Array.from({ length: 14 }).map((_, i) => (
        <mesh key={i} position={[-6.3 + i * 0.97, 4.05, -3.98]}>
          <boxGeometry args={[0.45, 0.28, 0.05]} />
          <meshStandardMaterial color={["#2f8f7a", "#3a6fb5", "#f2c14e"][i % 3]} />
        </mesh>
      ))}
      {/* 기와지붕 */}
      <mesh position={[0, 4.7, -4.3]} rotation={[0.25, 0, 0]}>
        <boxGeometry args={[14.5, 0.3, 2.4]} />
        <meshStandardMaterial color="#3d4a52" />
      </mesh>

      {/* 불단 (가운데) */}
      <mesh position={[0, 0.35, -3.9]}>
        <boxGeometry args={[2.8, 0.7, 1.2]} />
        <meshStandardMaterial color="#7a4a2a" />
      </mesh>
      <mesh position={[0, 0.8, -3.9]}>
        <cylinderGeometry args={[0.8, 0.9, 0.2, 24]} />
        <meshStandardMaterial color="#f08ab0" />
      </mesh>
      {/* 금빛 불상 */}
      <mesh position={[0, 1.4, -3.9]}>
        <coneGeometry args={[0.55, 1.0, 20]} />
        <meshStandardMaterial color="#e8b93c" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, 2.1, -3.9]}>
        <sphereGeometry args={[0.28, 20, 20]} />
        <meshStandardMaterial color="#f0c64e" metalness={0.5} roughness={0.4} />
      </mesh>
      {/* 촛불 */}
      {[-1.1, 1.1].map((x) => (
        <group key={x} position={[x, 0.7, -3.9]}>
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.06, 0.06, 0.4, 8]} />
            <meshStandardMaterial color="#f5ecd8" />
          </mesh>
          <mesh position={[0, 0.5, 0]}>
            <sphereGeometry args={[0.07, 8, 8]} />
            <meshBasicMaterial color="#ffb347" />
          </mesh>
        </group>
      ))}

      {/* 연등: 줄에 매달린 분홍, 노랑 등 */}
      {lanterns.map(([x, c], i) => (
        <group key={x} position={[x, 0, -3.2 + (i % 2) * 0.4]}>
          <mesh position={[0, 3.6, 0]}>
            <cylinderGeometry args={[0.01, 0.01, 0.8, 6]} />
            <meshStandardMaterial color="#333" />
          </mesh>
          <mesh position={[0, 3.05, 0]} scale={[1, 1.15, 1]}>
            <sphereGeometry args={[0.3, 16, 16]} />
            <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.5} />
          </mesh>
          <mesh position={[0, 2.72, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 0.2, 6]} />
            <meshStandardMaterial color={c} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// ---------- 큰 방 공통 (벽난로 산장, 도서관) ----------
const ZB = -6.2; // 뒤쪽 벽 z
const WX = 8; // 옆벽 x (±)
const CZ = 0.5; // 방 가운데 z
const LEN = 13.4; // 방 깊이

// ---------- 벽난로 산장 ----------

// 돌 벽 무늬
function drawStone(ctx, w, h) {
  ctx.fillStyle = "#8f8478";
  ctx.fillRect(0, 0, w, h);
  const colors = ["#e0d6c8", "#d3c7b6", "#e8dfd2", "#c9bdab"];
  for (let row = 0; row < 8; row++) {
    for (let col = -1; col < 4; col++) {
      ctx.fillStyle = colors[(row * 2 + col + 8) % 4];
      ctx.fillRect(col * 80 + (row % 2) * 40 + 2, row * 32 + 2, 76, 28);
    }
  }
}

// 따뜻한 나무 판자 벽 무늬
function drawPlanks(ctx, w, h) {
  const colors = ["#c99a68", "#bf8d5c", "#d0a272", "#b98656", "#c4935f"];
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = colors[i % 5];
    ctx.fillRect(0, i * 43, w, 43);
    ctx.fillStyle = "rgba(110,70,35,0.28)";
    for (let k = 0; k < 5; k++) ctx.fillRect((k * 61 + i * 37) % w, i * 43 + 10 + (k % 3) * 9, 70, 2);
    ctx.fillStyle = "#7a5030";
    ctx.fillRect(0, i * 43 + 41, w, 2);
  }
}

// 눈 오는 창밖 풍경
function drawSnowNight(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#c8d6ea");
  g.addColorStop(1, "#f2f6fb");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // 눈 덮인 나무들
  [[0.15, 0.85, 0.5], [0.45, 0.9, 0.62], [0.78, 0.82, 0.48], [0.95, 0.9, 0.55]].forEach(([x, y, s]) => {
    ctx.fillStyle = "#6d8f86";
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.moveTo(w * x, h * (y - s + k * 0.14));
      ctx.lineTo(w * (x - 0.12 + k * 0.01), h * (y - s * 0.4 + k * 0.14));
      ctx.lineTo(w * (x + 0.12 - k * 0.01), h * (y - s * 0.4 + k * 0.14));
      ctx.fill();
    }
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(w * x - 3, h * (y - s) + 4, 6, 4);
  });
}

// 창밖으로 내리는 눈
function Snow({ cx, z, y0, y1 }) {
  const flakes = useRef([]);
  const list = useMemo(
    () => Array.from({ length: 40 }, (_, i) => ({ x: ((i * 37) % 100) / 100 * 1.6 - 0.8, y: y0 + ((i * 53) % 100) / 100 * (y1 - y0), speed: 0.4 + (i % 4) * 0.2, shift: i })),
    [y0, y1]
  );
  useFrame((state, delta) => {
    flakes.current.forEach((m, i) => {
      if (!m) return;
      m.position.y -= list[i].speed * delta;
      m.position.x = cx + list[i].x + Math.sin(state.clock.elapsedTime + list[i].shift) * 0.06;
      if (m.position.y < y0) m.position.y = y1;
    });
  });
  return (
    <group>
      {list.map((d, i) => (
        <mesh key={i} ref={(el) => (flakes.current[i] = el)} position={[cx + d.x, d.y, z]}>
          <sphereGeometry args={[0.03, 6, 6]} />
          <meshBasicMaterial color="#9fb4d0" />
        </mesh>
      ))}
    </group>
  );
}

// 일렁이는 불꽃 + 조명
function Fire({ position, scale }) {
  const flames = useRef([]);
  const light = useRef();
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    flames.current.forEach((m, i) => {
      if (!m) return;
      m.scale.y = 1 + Math.sin(t * (6 + i * 2) + i) * 0.18;
      m.scale.x = 1 + Math.sin(t * (5 + i) + i * 2) * 0.1;
    });
    if (light.current) light.current.intensity = 22 + Math.sin(t * 9) * 3 + Math.sin(t * 5.3) * 2;
  });
  const flameList = [[0, 0.55, 0.42, "#ff7a2a", 0], [-0.35, 0.42, 0.3, "#ff9a3a", 0.2], [0.35, 0.42, 0.3, "#ff9a3a", 0.1], [0, 0.45, 0.26, "#ffd24a", 0.3]];
  return (
    <group position={position} scale={scale}>
      {/* 붉게 달아오른 숯 */}
      <mesh position={[0, 0.03, 0]}>
        <boxGeometry args={[1.5, 0.06, 0.7]} />
        <meshBasicMaterial color="#e8541f" />
      </mesh>
      {/* 장작 */}
      {[[-0.3, 0.08, 0.3], [0.3, 0.08, -0.3], [0, 0.22, 0]].map(([x, y, rot], i) => (
        <mesh key={i} position={[x, y, 0]} rotation={[0, rot, Math.PI / 2]}>
          <cylinderGeometry args={[0.09, 0.09, 0.9, 10]} />
          <meshStandardMaterial color="#5a3a22" />
        </mesh>
      ))}
      {flameList.map(([x, y, r, c, z], i) => (
        <mesh key={i} ref={(el) => (flames.current[i] = el)} position={[x, y, z]}>
          <coneGeometry args={[r, y * 2 + 0.2, 12]} />
          <meshBasicMaterial color={c} />
        </mesh>
      ))}
      <pointLight ref={light} position={[0, 0.6, 1.2]} color="#ff9a4a" intensity={22} distance={16} />
    </group>
  );
}

// 소파 (뒤쪽이 -z, 앉는 면이 +z를 향함)
function Sofa({ position, rotation = [0, 0, 0], body = "#efe6d6", cushion = "#f8f2e8" }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0.3, 0]} castShadow>
        <boxGeometry args={[2.8, 0.5, 1.1]} />
        <meshStandardMaterial color={body} roughness={1} />
      </mesh>
      <mesh position={[0, 0.8, -0.45]} castShadow>
        <boxGeometry args={[2.8, 0.8, 0.25]} />
        <meshStandardMaterial color={body} roughness={1} />
      </mesh>
      {[-1.3, 1.3].map((x) => (
        <mesh key={x} position={[x, 0.55, 0]} castShadow>
          <boxGeometry args={[0.28, 0.7, 1.1]} />
          <meshStandardMaterial color={body} roughness={1} />
        </mesh>
      ))}
      {[-0.6, 0.6].map((x) => (
        <mesh key={x} position={[x, 0.62, 0.1]}>
          <boxGeometry args={[1.1, 0.2, 0.85]} />
          <meshStandardMaterial color={cushion} roughness={1} />
        </mesh>
      ))}
      {/* 쿠션 */}
      <mesh position={[-0.75, 0.95, -0.2]} rotation={[0.2, 0.25, 0]}>
        <boxGeometry args={[0.5, 0.5, 0.14]} />
        <meshStandardMaterial color="#b9b2a6" roughness={1} />
      </mesh>
      <mesh position={[0.15, 0.92, -0.25]} rotation={[0.2, -0.2, 0]}>
        <boxGeometry args={[0.5, 0.5, 0.14]} />
        <meshStandardMaterial color="#d7cdbd" roughness={1} />
      </mesh>
      {/* 팔걸이에 걸친 회색 담요 */}
      <mesh position={[1.3, 0.93, 0.1]} rotation={[0, 0, -0.1]}>
        <boxGeometry args={[0.34, 0.08, 0.95]} />
        <meshStandardMaterial color="#8d8780" roughness={1} />
      </mesh>
    </group>
  );
}

// 빈백 (폭신하게 퍼진 몸통 + 기대는 뒤쪽 불룩한 부분, 앞이 +z)
function BeanBag({ position, rotation = [0, 0, 0], color }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0.3, 0]} scale={[0.75, 0.5, 0.75]} castShadow>
        <sphereGeometry args={[0.7, 28, 20]} />
        <meshStandardMaterial color={color} roughness={1} />
      </mesh>
      <mesh position={[0, 0.55, -0.3]} scale={[0.7, 0.8, 0.5]} castShadow>
        <sphereGeometry args={[0.6, 28, 20]} />
        <meshStandardMaterial color={color} roughness={1} />
      </mesh>
    </group>
  );
}

// 벽난로 방 소품: 돌 벽난로, 가랜드와 양초, 눈 오는 창, 소파, 러그, 장작더미
function FireDecor() {
  const stoneMap = useMemo(() => makeTexture(drawStone, 256, 256, 2, 2), []);
  const snowMap = useMemo(() => makeTexture(drawSnowNight, 256, 256, 1, 1), []);
  const plankMap = useMemo(() => makeTexture(drawPlanks, 256, 256, 3, 3.5), []);
  const sidePlankMap = useMemo(() => makeTexture(drawPlanks, 256, 256, 6, 3.5), []);
  useEffect(() => () => [stoneMap, snowMap, plankMap, sidePlankMap].forEach((t) => t.dispose()), [stoneMap, snowMap, plankMap, sidePlankMap]);
  const wood = "#7a4f2e";
  const bulbs = Array.from({ length: 15 }, (_, i) => -2.3 + i * 0.33);

  return (
    <group>
      {/* 벽 3면 + 아래 나무 벽널 */}
      <mesh position={[0, 2.75, ZB]}>
        <planeGeometry args={[WX * 2, 5.5]} />
        <meshStandardMaterial map={plankMap} />
      </mesh>
      {[-1, 1].map((d) => (
        <mesh key={d} position={[d * WX, 2.75, CZ]} rotation={[0, -d * (Math.PI / 2), 0]}>
          <planeGeometry args={[LEN, 5.5]} />
          <meshStandardMaterial map={sidePlankMap} />
        </mesh>
      ))}
      <mesh position={[0, 0.5, ZB + 0.05]}>
        <boxGeometry args={[WX * 2, 1, 0.1]} />
        <meshStandardMaterial color="#7a4f2e" />
      </mesh>
      {[-1, 1].map((d) => (
        <mesh key={d} position={[d * (WX - 0.05), 0.5, CZ]}>
          <boxGeometry args={[0.1, 1, LEN]} />
          <meshStandardMaterial color="#7a4f2e" />
        </mesh>
      ))}

      {/* 돌 벽난로: 기둥 두 개, 윗돌, 굴뚝 */}
      {[-1.65, 1.65].map((x) => (
        <mesh key={x} position={[x, 1, ZB + 0.55]} castShadow>
          <boxGeometry args={[0.9, 2, 1]} />
          <meshStandardMaterial map={stoneMap} />
        </mesh>
      ))}
      <mesh position={[0, 2.45, ZB + 0.55]} castShadow>
        <boxGeometry args={[4.2, 0.9, 1]} />
        <meshStandardMaterial map={stoneMap} />
      </mesh>
      <mesh position={[0, 4.3, ZB + 0.45]} castShadow>
        <boxGeometry args={[3.6, 2.5, 0.8]} />
        <meshStandardMaterial map={stoneMap} />
      </mesh>
      {/* 안쪽 (그을린 뒷면) */}
      <mesh position={[0, 1, ZB + 0.08]}>
        <boxGeometry args={[2.4, 2, 0.05]} />
        <meshStandardMaterial color="#2a1a12" />
      </mesh>
      {/* 앞쪽 돌 계단판 */}
      <mesh position={[0, 0.07, ZB + 1.5]}>
        <boxGeometry args={[5, 0.14, 1.1]} />
        <meshStandardMaterial map={stoneMap} />
      </mesh>
      <Fire position={[0, 0.14, ZB + 0.5]} scale={1.4} />

      {/* 벽난로 선반 + 가랜드 + 양초 + 랜턴 */}
      <mesh position={[0, 3.0, ZB + 0.65]}>
        <boxGeometry args={[4.9, 0.2, 1.3]} />
        <meshStandardMaterial color={wood} />
      </mesh>
      {bulbs.map((x, i) => (
        <group key={x}>
          <mesh position={[x, 3.14 + Math.sin(i) * 0.03, ZB + 1.25]}>
            <sphereGeometry args={[0.13, 8, 8]} />
            <meshStandardMaterial color="#2f6b3a" />
          </mesh>
          <mesh position={[x + 0.12, 3.18, ZB + 1.35]}>
            <sphereGeometry args={[0.04, 6, 6]} />
            <meshBasicMaterial color="#ffd27a" />
          </mesh>
        </group>
      ))}
      {[[-1.2, 0.3], [-0.8, 0.22], [-0.45, 0.35], [0.5, 0.3], [0.9, 0.22], [1.3, 0.35]].map(([x, h]) => (
        <group key={x} position={[x, 3.1 + h / 2, ZB + 0.8]}>
          <mesh>
            <cylinderGeometry args={[0.07, 0.07, h, 12]} />
            <meshStandardMaterial color="#fff3dc" />
          </mesh>
          <mesh position={[0, h / 2 + 0.06, 0]}>
            <sphereGeometry args={[0.045, 8, 8]} />
            <meshBasicMaterial color="#ffd24a" />
          </mesh>
        </group>
      ))}
      {[-2.1, 2.1].map((x) => (
        <group key={x} position={[x, 3.1, ZB + 0.7]}>
          {[[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].map(([px, pz]) => (
            <mesh key={px + "" + pz} position={[px, 0.4, pz]}>
              <boxGeometry args={[0.04, 0.8, 0.04]} />
              <meshStandardMaterial color="#2a2a2a" />
            </mesh>
          ))}
          <mesh position={[0, 0.82, 0]}>
            <boxGeometry args={[0.5, 0.04, 0.5]} />
            <meshStandardMaterial color="#2a2a2a" />
          </mesh>
          <mesh position={[0, 0.3, 0]}>
            <cylinderGeometry args={[0.1, 0.1, 0.5, 12]} />
            <meshBasicMaterial color="#fff0cc" />
          </mesh>
        </group>
      ))}
      {/* 굴뚝 위 액자 */}
      <Poster position={[0, 4.4, ZB + 0.9]} rotation={[0, 0, 0]} color="#6b8f71" />

      {/* 눈 오는 큰 창 두 개 */}
      {[-5.6, 5.6].map((x) => (
        <group key={x}>
          <mesh position={[x, 3, ZB + 0.03]}>
            <planeGeometry args={[1.9, 3.2]} />
            <meshBasicMaterial map={snowMap} toneMapped={false} />
          </mesh>
          <Snow cx={x} z={ZB + 0.06} y0={1.4} y1={4.5} />
          {[[0, 1.65, 2.2, 0.14], [0, -1.65, 2.2, 0.14]].map(([ox, oy, w, h]) => (
            <mesh key={oy} position={[x + ox, 3 + oy, ZB + 0.1]}>
              <boxGeometry args={[w, h, 0.15]} />
              <meshStandardMaterial color={wood} />
            </mesh>
          ))}
          {[-0.95, 0, 0.95].map((ox) => (
            <mesh key={ox} position={[x + ox, 3, ZB + 0.1]}>
              <boxGeometry args={[0.08, 3.3, 0.14]} />
              <meshStandardMaterial color="#3a2a20" />
            </mesh>
          ))}
          {[-0.8, 0, 0.8].map((oy) => (
            <mesh key={oy} position={[x, 3 + oy, ZB + 0.1]}>
              <boxGeometry args={[1.9, 0.06, 0.12]} />
              <meshStandardMaterial color="#3a2a20" />
            </mesh>
          ))}
        </group>
      ))}

      {/* 오른쪽 벽 선반 + 책 */}
      {[2.3, 3.3].map((y, i) => (
        <group key={y} position={[7.3, y, ZB + 0.25]}>
          <mesh>
            <boxGeometry args={[1.4, 0.07, 0.4]} />
            <meshStandardMaterial color={wood} />
          </mesh>
          {[-0.5, -0.35, -0.2, 0, 0.15, 0.4].map((x, k) => (
            <mesh key={x} position={[x, 0.2, 0]}>
              <boxGeometry args={[0.1, 0.3 + (k % 3) * 0.04, 0.22]} />
              <meshStandardMaterial color={["#f2eadb", "#b5523b", "#6b8caf", "#d9a441", "#e8dcc0", "#7a8f6a"][(k + i * 2) % 6]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* 장작더미 (왼쪽) */}
      {[[3, 0.17], [2, 0.45], [1, 0.73]].map(([n, y]) =>
        Array.from({ length: n }).map((_, i) => (
          <mesh key={y + "-" + i} position={[-3.6, y, ZB + 0.6 + (i - (n - 1) / 2) * 0.36]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.17, 0.17, 1.3, 12]} />
            <meshStandardMaterial color={["#7a4f2e", "#8a5a35", "#6b4426"][i % 3]} />
          </mesh>
        ))
      )}

      {/* 통나무 옆 탁자 + 큰 양초 (오른쪽) */}
      <group position={[3.2, 0, ZB + 0.7]}>
        <mesh position={[0, 0.4, 0]} castShadow>
          <cylinderGeometry args={[0.5, 0.45, 0.8, 20]} />
          <meshStandardMaterial color="#a8805a" />
        </mesh>
        {[0.2, 0.4, 0.6].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.48, 0.03, 6, 24]} />
            <meshStandardMaterial color="#8a6340" />
          </mesh>
        ))}
        {[-0.12, 0.14].map((x) => (
          <group key={x} position={[x, 1.1, 0]}>
            <mesh>
              <cylinderGeometry args={[0.1, 0.1, 0.6, 12]} />
              <meshStandardMaterial color="#fff3dc" />
            </mesh>
            <mesh position={[0, 0.36, 0]}>
              <sphereGeometry args={[0.055, 8, 8]} />
              <meshBasicMaterial color="#ffd24a" />
            </mesh>
          </group>
        ))}
      </group>

      {/* 폭신한 하얀 러그 (벽난로 앞) */}
      <mesh position={[0, 0.03, ZB + 2.6]} scale={[3.4, 1, 1.95]} receiveShadow>
        <cylinderGeometry args={[1, 1, 0.06, 40]} />
        <meshStandardMaterial color="#ece4d8" roughness={1} />
      </mesh>
      <mesh position={[0, 0.07, ZB + 2.6]} scale={[3.2, 1, 1.8]} receiveShadow>
        <cylinderGeometry args={[1, 1, 0.06, 40]} />
        <meshStandardMaterial color="#faf6f0" roughness={1} />
      </mesh>

      {/* 소파와 푸프 */}
      {/* 윗쪽(창 아래) 소파: 오른쪽만 */}
      <Sofa position={[5.4, 0, ZB + 1.3]} rotation={[0, -0.15, 0]} />
      {/* 양쪽 벽면 소파: 왼쪽 1개, 오른쪽 끝 1개 */}
      <Sofa position={[-7.3, 0, 1.2]} rotation={[0, Math.PI / 2, 0]} />
      <Sofa position={[7.3, 0, 4.2]} rotation={[0, -Math.PI / 2, 0]} />
      {/* 빈백: 왼쪽 2개, 오른쪽 1개 */}
      <BeanBag position={[-6.5, 0, -3.6]} rotation={[0, Math.PI / 2 - 0.3, 0]} color="#efe6d6" />
      <BeanBag position={[-6.5, 0, -1.9]} rotation={[0, Math.PI / 2 + 0.3, 0]} color="#cfcdc8" />
      <BeanBag position={[6.5, 0, -2.4]} rotation={[0, -Math.PI / 2, 0]} color="#e0a830" />

      {/* 작은 트리 */}
      <group position={[-7.1, 0, ZB + 1]}>
        <mesh position={[0, 0.3, 0]}>
          <cylinderGeometry args={[0.1, 0.12, 0.6, 8]} />
          <meshStandardMaterial color="#6b4426" />
        </mesh>
        {[[0.7, 0.8, 1.0], [1.3, 0.62, 0.9], [1.85, 0.42, 0.8]].map(([y, rr, h], i) => (
          <mesh key={i} position={[0, y, 0]}>
            <coneGeometry args={[rr, h, 16]} />
            <meshStandardMaterial color="#3f8a52" />
          </mesh>
        ))}
        {[[0.3, 0.9, 0.5, "#ff6b6b"], [-0.3, 1.2, 0.4, "#ffd24a"], [0.15, 1.6, 0.3, "#6ab7ff"], [-0.2, 0.7, 0.55, "#ffd24a"]].map(([x, y, z, c], i) => (
          <mesh key={i} position={[x, y, z]}>
            <sphereGeometry args={[0.06, 8, 8]} />
            <meshBasicMaterial color={c} />
          </mesh>
        ))}
        <mesh position={[0, 2.4, 0]}>
          <sphereGeometry args={[0.09, 8, 8]} />
          <meshBasicMaterial color="#ffd24a" />
        </mesh>
      </group>

      {/* 벽을 따라 늘어뜨린 따뜻한 전구 줄 */}
      {Array.from({ length: 31 }).map((_, i) => {
        const x = -7.5 + i * 0.5;
        if (Math.abs(x) < 1.9) return null;
        return (
          <mesh key={"bb" + i} position={[x, 5.0 - 0.25 * Math.sin(((i % 6) / 6) * Math.PI), ZB + 0.1]}>
            <sphereGeometry args={[0.06, 6, 6]} />
            <meshBasicMaterial color="#ffd27a" />
          </mesh>
        );
      })}
      {[-1, 1].map((d) =>
        Array.from({ length: 26 }).map((_, i) => (
          <mesh key={"sb" + d + i} position={[d * (WX - 0.1), 5.0 - 0.25 * Math.sin(((i % 6) / 6) * Math.PI), ZB + 0.8 + i * 0.5]}>
            <sphereGeometry args={[0.06, 6, 6]} />
            <meshBasicMaterial color="#ffd27a" />
          </mesh>
        ))
      )}

      {/* 양쪽 벽 벽등 */}
      {[-1, 1].map((d) => (
        <group key={d} position={[d * (WX - 0.12), 3.2, -3.2]}>
          <mesh>
            <boxGeometry args={[0.1, 0.4, 0.2]} />
            <meshStandardMaterial color="#2a2a2a" />
          </mesh>
          <mesh position={[-d * 0.15, 0.1, 0]}>
            <sphereGeometry args={[0.13, 12, 12]} />
            <meshBasicMaterial color="#ffe2a8" />
          </mesh>
          <pointLight position={[-d * 0.5, 0.1, 0]} color="#ffbf80" intensity={9} distance={8} />
        </group>
      ))}

      {/* 양쪽 벽 액자 */}
      <Poster position={[-WX + 0.1, 2.9, 1.2]} rotation={[0, Math.PI / 2, 0]} color="#c9805e" />
      <Poster position={[-WX + 0.1, 2.9, -1.8]} rotation={[0, Math.PI / 2, 0]} color="#6b8f71" />
      <Poster position={[WX - 0.1, 2.9, 4.2]} rotation={[0, -Math.PI / 2, 0]} color="#6b8f71" />
      <Poster position={[WX - 0.1, 2.9, 1.2]} rotation={[0, -Math.PI / 2, 0]} color="#c9805e" />

      <pointLight position={[0, 2.8, -2.5]} color="#ffcf9a" intensity={14} distance={14} />
    </group>
  );
}

// ---------- 모던 도서관 ----------

// 밝은 나무 칸막이 책장 (책이 꽂힌 모습)
function drawCubby(ctx, w, h) {
  ctx.fillStyle = "#f3e2c3";
  ctx.fillRect(0, 0, w, h);
  const colors = ["#e8523f", "#3f8ac9", "#f2c14a", "#4aa86a", "#a96ac9", "#f08a4b", "#f6f1e6", "#2f8f8f"];
  let seed = 11;
  const rand = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  for (let row = 0; row < 4; row++) {
    const base = row * 64 + 58;
    for (let cell = 0; cell < 2; cell++) {
      let x = cell * 256 + 8;
      while (x < cell * 256 + 244) {
        const bw = 9 + Math.floor(rand() * 11);
        const bh = 34 + Math.floor(rand() * 18);
        ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
        ctx.fillRect(x, base - bh, bw, bh);
        x += bw + 1;
      }
    }
    ctx.fillStyle = "#d9b27c";
    ctx.fillRect(0, base, w, 6);
  }
  ctx.fillStyle = "#d9b27c";
  ctx.fillRect(0, 0, 6, h);
  ctx.fillRect(250, 0, 6, h);
}

// 세로 나무 살 무늬
function drawSlats(ctx, w, h) {
  ctx.fillStyle = "#b98a5a";
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 ? "#e0b883" : "#d6ac76";
    ctx.fillRect(i * (w / 16) + 1, 0, w / 16 - 2, h);
  }
}

// 창밖 풍경 (맑은 하늘 아래 도시 건물과 단풍나무)
function drawOutside(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#8ec5ee");
  g.addColorStop(1, "#f7e9d6");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // 건물
  const colors = ["#9fb4c9", "#b5c4d4", "#8aa0b8", "#c4cfdb"];
  for (let i = 0; i < 9; i++) {
    const bw = 40 + (i % 3) * 14;
    const bh = 70 + ((i * 37) % 90);
    ctx.fillStyle = colors[i % 4];
    ctx.fillRect(i * 58, h * 0.85 - bh, bw, bh);
    ctx.fillStyle = "#e8f2fa";
    for (let y = h * 0.85 - bh + 8; y < h * 0.85 - 10; y += 16) {
      for (let x = i * 58 + 6; x < i * 58 + bw - 8; x += 12) ctx.fillRect(x, y, 6, 8);
    }
  }
  // 단풍나무
  const leaf = ["#f08a3c", "#e8603a", "#f2b64a"];
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = leaf[i % 3];
    ctx.beginPath();
    ctx.arc((i * 71 + 20) % w, h * 0.9, 38 + (i % 3) * 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#8a6a4a";
  ctx.fillRect(0, h * 0.95, w, h * 0.05);
}

// 뒷벽 그림 (노을 지는 산과 큰 해)
function drawLandscape(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#f7c6a0");
  g.addColorStop(0.55, "#fbe3b8");
  g.addColorStop(1, "#fdf3dc");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#f2765a";
  ctx.beginPath();
  ctx.arc(w * 0.68, h * 0.45, 52, 0, Math.PI * 2);
  ctx.fill();
  [["#c98aa0", 0.55, 0.3], ["#a06c8c", 0.68, 0.45], ["#7a5a7c", 0.8, 0.55]].forEach(([c, y, s], i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * y);
    for (let x = 0; x <= w; x += 64) ctx.lineTo(x + 32, h * (y - s * 0.2 * (1 + ((x / 64 + i) % 3) * 0.5)));
    ctx.lineTo(w, h);
    ctx.fill();
  });
}

// 흰색 낮은 책장 (앞면에 책)
function LowShelf({ position, w = 3, color = "#fbfaf6", bookMap }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.65, 0]} castShadow>
        <boxGeometry args={[w, 1.3, 0.9]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0, 0.65, 0.46]}>
        <planeGeometry args={[w - 0.2, 1.1]} />
        <meshStandardMaterial map={bookMap} />
      </mesh>
      <mesh position={[0, 1.33, 0]}>
        <boxGeometry args={[w + 0.1, 0.06, 1.0]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
    </group>
  );
}

// 화분 속 큰 나무
function Plant({ position, scale = 1 }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.35, 0]}>
        <cylinderGeometry args={[0.4, 0.32, 0.7, 20]} />
        <meshStandardMaterial color="#f1ede4" />
      </mesh>
      <mesh position={[0, 1.2, 0]}>
        <cylinderGeometry args={[0.06, 0.09, 1.2, 8]} />
        <meshStandardMaterial color="#7a5a3a" />
      </mesh>
      {[[0, 2.0, 0, 0.7], [-0.45, 1.7, 0.1, 0.5], [0.45, 1.75, -0.1, 0.5], [0.1, 2.5, 0.1, 0.45], [-0.25, 2.3, -0.3, 0.4]].map(([x, y, z, rr], i) => (
        <mesh key={i} position={[x, y, z]}>
          <sphereGeometry args={[rr, 14, 14]} />
          <meshStandardMaterial color={["#3f8a52", "#4a9a5c", "#357a48"][i % 3]} />
        </mesh>
      ))}
    </group>
  );
}

// 도서관 소품: 나무 책장 벽, 큰 창, 기둥, 흰 책장, 식물
function LibraryDecor() {
  const cubbyMap = useMemo(() => makeTexture(drawCubby, 512, 256, 6.4, 1), []);
  const lowMap = useMemo(() => makeTexture(drawCubby, 512, 256, 2.5, 0.3), []);
  const slatMap = useMemo(() => makeTexture(drawSlats, 256, 64, 12, 1), []);
  const outMap = useMemo(() => makeTexture(drawOutside, 512, 256, 1, 1), []);
  const landMap = useMemo(() => makeTexture(drawLandscape, 512, 256, 1, 1), []);
  useEffect(() => () => [cubbyMap, lowMap, slatMap, outMap, landMap].forEach((t) => t.dispose()), [cubbyMap, lowMap, slatMap, outMap, landMap]);
  const white = "#f6f3ec";

  return (
    <group>
      {/* 뒷벽 (흰색) + 나무 살 띠 + 풍경 그림 */}
      <mesh position={[0, 2.75, ZB]}>
        <planeGeometry args={[WX * 2, 5.5]} />
        <meshStandardMaterial color={white} />
      </mesh>
      <mesh position={[0, 5.0, ZB + 0.02]}>
        <planeGeometry args={[WX * 2, 1]} />
        <meshStandardMaterial map={slatMap} />
      </mesh>
      <mesh position={[0, 2.9, ZB + 0.03]}>
        <planeGeometry args={[6.4, 2.6]} />
        <meshBasicMaterial map={landMap} toneMapped={false} />
      </mesh>
      <mesh position={[0, 2.9, ZB + 0.05]}>
        <boxGeometry args={[6.6, 2.8, 0.04]} />
        <meshStandardMaterial color="#d9b27c" />
      </mesh>
      <mesh position={[0, 2.9, ZB + 0.08]}>
        <planeGeometry args={[6.4, 2.6]} />
        <meshBasicMaterial map={landMap} toneMapped={false} />
      </mesh>

      {/* 왼쪽 벽: 긴 나무 책장 */}
      <mesh position={[-WX, 2.75, CZ]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[LEN, 5.5]} />
        <meshStandardMaterial color={white} />
      </mesh>
      <mesh position={[-WX + 0.3, 2.05, CZ]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[LEN, 4.1]} />
        <meshStandardMaterial map={cubbyMap} />
      </mesh>
      <mesh position={[-WX + 0.28, 2.1, CZ]}>
        <boxGeometry args={[0.5, 4.3, LEN]} />
        <meshStandardMaterial color="#d9b27c" />
      </mesh>
      <mesh position={[-WX + 0.56, 2.05, CZ]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[LEN, 4.0]} />
        <meshStandardMaterial map={cubbyMap} />
      </mesh>
      {/* 초록 띠 */}
      <mesh position={[-WX + 0.58, 2.1, CZ]}>
        <boxGeometry args={[0.06, 0.18, LEN]} />
        <meshStandardMaterial color="#4f9a5a" />
      </mesh>
      <mesh position={[-WX + 0.3, 5.0, CZ]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[LEN, 1]} />
        <meshStandardMaterial map={slatMap} />
      </mesh>

      {/* 오른쪽 벽: 바닥부터 천장까지 큰 창 */}
      <mesh position={[WX, 2.6, CZ]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[LEN, 4.8]} />
        <meshBasicMaterial map={outMap} toneMapped={false} />
      </mesh>
      {Array.from({ length: 9 }).map((_, i) => (
        <mesh key={i} position={[WX - 0.05, 2.6, ZB + 0.4 + i * 1.65]}>
          <boxGeometry args={[0.12, 4.8, 0.12]} />
          <meshStandardMaterial color={white} />
        </mesh>
      ))}
      {[0.2, 1.6, 3.0, 4.9].map((y) => (
        <mesh key={y} position={[WX - 0.05, y, CZ]}>
          <boxGeometry args={[0.12, 0.12, LEN]} />
          <meshStandardMaterial color={white} />
        </mesh>
      ))}

      {/* 둥근 나무 기둥 */}
      {[[-6.3, -1.7], [-6.3, 2.8], [6.3, -1.7], [6.3, 2.8]].map(([x, z]) => (
        <mesh key={x + "" + z} position={[x, 2.75, z]} castShadow>
          <cylinderGeometry args={[0.32, 0.32, 5.5, 24]} />
          <meshStandardMaterial color="#e6c898" />
        </mesh>
      ))}

      {/* 뒤쪽: 흰 낮은 책장, 초록 책장, 식물 */}
      <LowShelf position={[-3.4, 0, ZB + 1.2]} bookMap={lowMap} />
      <LowShelf position={[3.4, 0, ZB + 1.2]} w={3.4} color="#6fae6a" bookMap={lowMap} />
      <Plant position={[-6, 0, ZB + 1]} />
      <Plant position={[6, 0, ZB + 1]} scale={0.8} />

      {/* 천장 조명 느낌의 흰 불빛 */}
      <pointLight position={[0, 4.5, -2]} color="#ffffff" intensity={16} distance={16} />
      <pointLight position={[0, 4.5, 3]} color="#ffffff" intensity={14} distance={16} />
    </group>
  );
}

export default function Room3D({ seats, onSit, theme = "jazz" }) {
  const t = themes[theme];
  // 재즈 방은 무대가 뒤쪽에 있어서 카메라를 조금 뒤로
  const big = theme === "fire" || theme === "library"; // 큰 방
  const camPos = theme === "jazz" ? [0, 8, 12.5] : big ? [0, 9.5, 14] : [0, 7.5, 11];
  const camTarget = theme === "jazz" ? [0, 0.5, -1.5] : big ? [0, 0, -0.3] : [0, 0, 0.8];
  return (
    <div style={{ width: "100%", height: 640, borderRadius: 12, overflow: "hidden" }}>
      <Canvas flat shadows="percentage" camera={{ position: camPos, fov: 50 }}>
        <color attach="background" args={[t.bg]} />
        {/* 테마별 조명 */}
        <ambientLight color={t.ambient[0]} intensity={t.ambient[1]} />
        <hemisphereLight args={["#ffcf9a", "#5a3520", 0.5]} />
        <directionalLight position={[3, 8, 5]} color={t.sun[0]} intensity={t.sun[1]} castShadow />

        {/* 바닥 (재즈는 JazzDecor 안에 있음) */}
        {theme !== "jazz" && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, big ? CZ : 1]} receiveShadow>
            <planeGeometry args={big ? [WX * 2, LEN] : [13, 11]} />
            <meshStandardMaterial color={t.floor} />
          </mesh>
        )}

        {theme === "temple" ? <TempleDecor /> : theme === "rain" ? <RainDecor /> : theme === "fire" ? <FireDecor /> : theme === "library" ? <LibraryDecor /> : <JazzDecor />}

        {seatList.map((s) => (
          <Seat key={s.key} x={s.x} z={s.z} user={seats[s.key]} onClick={() => onSit(s.key)} theme={t} />
        ))}

        {/* 드래그로 회전, 휠로 확대 */}
        <OrbitControls target={camTarget} minDistance={4} maxDistance={16} maxPolarAngle={Math.PI / 2.2} />
      </Canvas>
    </div>
  );
}