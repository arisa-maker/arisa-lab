// Kehadiran di kelas & kenalan antar pengguna, tanpa server sendiri.
//
// Mode "p2p" (bawaan): Trystero — browser saling terhubung langsung (WebRTC),
// relay publik Nostr hanya dipakai untuk saling menemukan. Hanya nama dan
// perkenalan singkat yang dibagikan; email TIDAK pernah dikirim.
// Mode "local" (?mode=local di URL): antar-tab di browser yang sama, untuk uji coba.

const MAX_NAME = 40;
const MAX_TEXT = 200;
const clean = (s, n) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const cleanProfile = (p) => ({ name: clean(p?.name, MAX_NAME) || "Tamu", intro: clean(p?.intro, 120), look: clean(p?.look, 16) });

function emitter() {
  const ls = new Set();
  return { on: (f) => (ls.add(f), () => ls.delete(f)), emit: (...a) => ls.forEach((f) => f(...a)) };
}

// Antarmuka bersama: { selfId, people(), setProfile(p), sendChat(text), wave(toId),
//   onPeople(cb), onMessage(cb), leave() }
export async function joinClass(courseId, profile, { appId, mode } = {}) {
  const useLocal = mode === "local";
  return useLocal ? joinLocal(courseId, profile) : joinP2P(courseId, profile, appId);
}

async function joinP2P(courseId, profile, appId) {
  const { joinRoom } = await import("../vendor/trystero.min.js");
  const room = joinRoom({ appId }, `kelas-${courseId}`);
  const peopleEv = emitter();
  const msgEv = emitter();
  const self = await room.getSelf().catch(() => ({ userId: "me" }));
  const selfId = self.userId;

  const state = room.makeUserState("profile", cleanProfile(profile), {
    maxBytes: 512,
    validate: (v) => v && typeof v.name === "string" && v.name.length <= MAX_NAME && (!v.intro || v.intro.length <= 120),
  });
  const chat = room.makeAction("chat");

  const people = () => {
    const all = state.getAll();
    return Object.entries(all)
      .filter(([id, v]) => id !== selfId && v)
      .map(([id, v]) => ({ id, ...cleanProfile(v) }));
  };
  const offState = state.onChange(() => peopleEv.emit(people()));
  chat.onMessage((data, { userId }) => {
    if (!data || typeof data !== "object") return;
    const from = people().find((p) => p.id === userId);
    const name = from?.name || "Seseorang";
    if (data.kind === "wave") msgEv.emit({ kind: "wave", from: userId, name, toMe: data.to === selfId });
    else if (data.kind === "chat") {
      const text = clean(data.text, MAX_TEXT);
      if (text) msgEv.emit({ kind: "chat", from: userId, name, text });
    }
  });
  room.onError?.((e) => console.warn("[kelas]", e?.message || e));

  return {
    selfId,
    mode: "p2p",
    people,
    setProfile: (p) => state.set(cleanProfile(p)),
    sendChat: (text) => chat.send({ kind: "chat", text: clean(text, MAX_TEXT) }),
    wave: (to) => chat.send({ kind: "wave", to }),
    onPeople: peopleEv.on,
    onMessage: msgEv.on,
    leave: () => { offState?.(); room.leave(); },
  };
}

function joinLocal(courseId, profile) {
  const bc = new BroadcastChannel(`vl-kelas-${courseId}`);
  const selfId = "L" + Math.random().toString(36).slice(2, 10);
  let me = cleanProfile(profile);
  const peers = new Map(); // id -> {name, intro, seen}
  const peopleEv = emitter();
  const msgEv = emitter();
  const list = () => [...peers].map(([id, v]) => ({ id, name: v.name, intro: v.intro, look: v.look }));
  const post = (m) => bc.postMessage({ ...m, from: selfId });
  const hello = () => post({ kind: "hello", profile: me });

  bc.onmessage = ({ data }) => {
    if (!data || data.from === selfId) return;
    if (data.kind === "hello") {
      const isNew = !peers.has(data.from);
      peers.set(data.from, { ...cleanProfile(data.profile), seen: Date.now() });
      if (isNew) hello();
      peopleEv.emit(list());
    } else if (data.kind === "bye") {
      peers.delete(data.from);
      peopleEv.emit(list());
    } else if (data.kind === "chat" || data.kind === "wave") {
      const name = peers.get(data.from)?.name || "Seseorang";
      if (data.kind === "wave") msgEv.emit({ kind: "wave", from: data.from, name, toMe: data.to === selfId });
      else msgEv.emit({ kind: "chat", from: data.from, name, text: clean(data.text, MAX_TEXT) });
    }
  };
  const beat = setInterval(() => {
    hello();
    const now = Date.now();
    let changed = false;
    for (const [id, v] of peers) if (now - v.seen > 8000) { peers.delete(id); changed = true; }
    if (changed) peopleEv.emit(list());
  }, 3000);
  const bye = () => post({ kind: "bye" });
  window.addEventListener("pagehide", bye);
  hello();

  return {
    selfId,
    mode: "local",
    people: list,
    setProfile: (p) => { me = cleanProfile(p); hello(); },
    sendChat: (text) => post({ kind: "chat", text: clean(text, MAX_TEXT) }),
    wave: (to) => post({ kind: "wave", to }),
    onPeople: peopleEv.on,
    onMessage: msgEv.on,
    leave: () => { bye(); clearInterval(beat); window.removeEventListener("pagehide", bye); bc.close(); },
  };
}
