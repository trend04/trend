import { ref, get, set } from "firebase/database";
import { db } from "../studyroom/firebase";

// 닉네임 규칙: 한글, 영어, 숫자, _ 만 사용 (2~12자)
// Firebase 경로에는 . # $ [ ] / 를 쓸 수 없어서 미리 막아둠
export function checkNick(nick) {
  return /^[가-힣a-zA-Z0-9_]{2,12}$/.test(nick);
}

// 비밀번호(PIN)는 그대로 저장하지 않고 SHA-256으로 바꿔서 저장
export async function makeHash(key, pin) {
  const data = new TextEncoder().encode(key + ":" + pin);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// 사용자 정보 가져오기 (없으면 null)
export async function getUser(key) {
  const snap = await get(ref(db, "users/" + key));
  return snap.exists() ? snap.val() : null;
}

// 처음 입력한 닉네임이면 가입 (현재 기기 데이터를 같이 올림)
export async function createUser(key, nick, pinHash, studyTime, tasks) {
  await set(ref(db, "users/" + key), { nick, pinHash, studyTime, tasks });
}

// 순공 시간과 할 일 저장
export async function saveData(key, studyTime, tasks) {
  await set(ref(db, "users/" + key + "/studyTime"), studyTime);
  await set(ref(db, "users/" + key + "/tasks"), tasks);
}

// 서버 데이터와 이 기기 데이터 합치기 (날짜별로 더 큰 공부 시간을 사용)
export function mergeStudyTime(remote = {}, local = {}) {
  const result = { ...remote };
  Object.keys(local).forEach((day) => {
    result[day] = Math.max(Number(result[day]) || 0, Number(local[day]) || 0);
  });
  return result;
}

// 할 일은 id가 같으면 서버 것을 사용하고, 이 기기에만 있는 건 추가
export function mergeTasks(remote = [], local = []) {
  const list = Array.isArray(remote) ? [...remote] : Object.values(remote);
  local.forEach((t) => {
    if (!list.some((r) => r.id === t.id)) list.push(t);
  });
  return list;
}