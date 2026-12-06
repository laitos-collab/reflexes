import { device } from "@shared/device";
import manifest from "./appmeta/manifest.json";

// Duel de reflexes: a high-noon duel on the 72x16 display.
// Wait for "FEU !", then press as fast as you can. Too early and you lose the round.
// Solo: you (left, any button) against a gunslinger who gets faster as your streak grows.
// 2 joueurs: Start is the left gunslinger, OK the right one.

const APP = manifest.id;
const W = 72;
const H = 16;

const report = (err: unknown) =>
  console.error(`${APP}: ${err instanceof Error ? err.message : String(err)}`);

// ---------- Art (original, drawn for this app) ----------

// '.' lets the background through. The left gunslinger faces right; the right one is its mirror.
const IDLE = [
  "...hhh.....",
  "..hhhhh....",
  ".hhhhhhh...",
  "...sss.....",
  "...sss.....",
  "..rrrrr....",
  ".rrrrrrr...",
  ".r.rrr.r...",
  ".s.rrr.g...",
  "...ppp.....",
  "...p.p.....",
  "...p.p.....",
  "..pp.pp....",
];
const DRAW = [
  "...hhh.....",
  "..hhhhh....",
  ".hhhhhhh...",
  "...sss.....",
  "...sss.....",
  "..rrrrr....",
  ".rrrrrrrsgg",
  ".r.rrr.....",
  ".s.rrr.....",
  "...ppp.....",
  "...p.p.....",
  "...p.p.....",
  "..pp.pp....",
];
const FALLEN = [
  "...........",
  "...........",
  "...........",
  "...........",
  "...........",
  "...........",
  "...........",
  "...........",
  "...........",
  ".......h...",
  "......hh...",
  "pp.rrrrsshh",
  "pprrrrrrss.",
];
const FLASH = ["yy", "yy"]; // the muzzle flash, drawn after the barrel

type Pose = "idle" | "draw" | "fallen";
const POSES: Record<Pose, string[]> = { idle: IDLE, draw: DRAW, fallen: FALLEN };

const SKY = ["A", "A", "A", "A", "B", "B", "B", "B", "C", "C", "C", "D", "D", "E", "F", "F"];

const NIGHT: Record<string, string> = {
  A: "#1B0F3A", B: "#3A1550", C: "#7A2A50", D: "#C0504A", E: "#6A4420", F: "#3E2810",
};
const NOON: Record<string, string> = {
  A: "#FFF6D0", B: "#FFE9A0", C: "#FFD070", D: "#FFB050", E: "#C08040", F: "#8A5A28",
};
const INK: Record<string, string> = {
  h: "#8B5A2B", s: "#F0C090", r: "#D03030", b: "#3070E0", p: "#303048", g: "#B8B8C8", y: "#FFF060", t: "#B08850", T: "#6E5030",
};

const TUMBLEWEED = [".t.", "tTt", ".t."];

interface Scene {
  left: Pose;
  right: Pose;
  leftShot?: boolean;
  rightShot?: boolean;
  bright?: boolean;
  weedX?: number; // tumbleweed position, or undefined
}

function sceneXpm(s: Scene): string {
  const grid: string[][] = [];
  for (let y = 0; y < H; y++) {
    const row: string[] = [];
    for (let x = 0; x < W; x++) row.push(SKY[y]);
    grid.push(row);
  }
  const put = (sprite: string[], ox: number, oy: number, mirror: boolean, shirt: string) => {
    for (let y = 0; y < sprite.length; y++) {
      const line = sprite[y];
      for (let x = 0; x < line.length; x++) {
        let c = line.charAt(mirror ? line.length - 1 - x : x);
        if (c === ".") continue;
        if (c === "r") c = shirt;
        const gx = ox + x;
        const gy = oy + y;
        if (gx >= 0 && gx < W && gy >= 0 && gy < H) grid[gy][gx] = c;
      }
    }
  };
  put(POSES[s.left], 2, 1, false, "r");
  put(POSES[s.right], W - 2 - 11, 1, true, "b");
  if (s.leftShot) put(FLASH, 2 + 11, 6, false, "r");
  if (s.rightShot) put(FLASH, W - 2 - 11 - 2, 6, false, "r");
  if (s.weedX !== undefined) put(TUMBLEWEED, Math.round(s.weedX), 11, false, "r");

  const sky = s.bright ? NOON : NIGHT;
  const lines = ["! XPM2"];
  const keys = Object.keys(sky).concat(Object.keys(INK));
  lines.push(`${W} ${H} ${keys.length} 1`);
  for (const k of Object.keys(sky)) lines.push(`${k} c ${sky[k]}`);
  for (const k of Object.keys(INK)) lines.push(`${k} c ${INK[k]}`);
  for (const row of grid) lines.push(row.join(""));
  return lines.join("\n");
}

// ---------- Scores (kept small, written only when they change) ----------

interface Scores {
  best: number; // best reaction in ms, 0 = none yet
  bestStreak: number; // most duels won in a row against the bot
  duels: number; // duels played
  wins: number; // won against the bot
}

const STORE_KEY = "scores";

function loadScores(): Scores {
  const empty: Scores = { best: 0, bestStreak: 0, duels: 0, wins: 0 };
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return empty;
    const v = JSON.parse(raw) as Partial<Scores>;
    return {
      best: typeof v.best === "number" ? v.best : 0,
      bestStreak: typeof v.bestStreak === "number" ? v.bestStreak : 0,
      duels: typeof v.duels === "number" ? v.duels : 0,
      wins: typeof v.wins === "number" ? v.wins : 0,
    };
  } catch {
    return empty;
  }
}

function saveScores(s: Scores): void {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(s));
  } catch (err) {
    report(err);
  }
}

/**
 * One line that says it all, ready to be sent to a friend (the planned "Player 2" app will post it to Telegram).
 * Example: "Duel de reflexes : 213 ms, serie de 5. A toi !"
 */
function shareText(s: Scores): string {
  if (!s.best) return "Duel de reflexes : pas encore de record. A toi !";
  return `Duel de reflexes : ${s.best} ms, serie de ${s.bestStreak}. A toi !`;
}

// ---------- Game ----------

type Mode = "solo" | "duo";
type State = "title" | "wait" | "firing" | "fire" | "result";

let mode: Mode = "solo";
let state: State = "title";
let scores = loadScores();
let streak = 0;
let duoLeft = 0;
let duoRight = 0;
let fireAt = 0; // when "FEU !" was on screen
let lastBot = 0;
let stopped = false;
let resultAt = 0;

let waitTimer: ReturnType<typeof setTimeout> | null = null;
let weedTimer: ReturnType<typeof setTimeout> | null = null;
let botTimer: ReturnType<typeof setTimeout> | null = null;
let decoyTimer: ReturnType<typeof setTimeout> | null = null;
let waitBig = "PRETS";
let waitColor = "#FFFFFFFF";
const recent: string[] = []; // the last 5 duels of this session, newest first
const DECOYS = ["FEUX ?", "FOIN !", "FEVE !", "FIN ?", "FEE !", "FER !"];

function clearTimers(): void {
  if (waitTimer !== null) clearTimeout(waitTimer);
  if (weedTimer !== null) clearTimeout(weedTimer);
  if (botTimer !== null) clearTimeout(botTimer);
  if (decoyTimer !== null) clearTimeout(decoyTimer);
  waitTimer = weedTimer = botTimer = decoyTimer = null;
}

// One display request at a time: a new frame waits for the previous one.
let drawing: Promise<void> = Promise.resolve();

function show(scene: Scene, big: string, small: string, bigColor = "#FFFFFFFF"): Promise<void> {
  const elements = [
    { id: "scene", type: "xpmbitmap", x: 0, y: 0, align: "top_left", z_index: 0, data: sceneXpm(scene) },
    { id: "big", type: "text", text: big || " ", font: big.length > 6 ? "small" : "bold", color: bigColor, x: 36, y: 0, align: "top_mid", z_index: 1 },
    { id: "small", type: "text", text: small || " ", font: "tiny", color: "#FFFFFFC0", x: 36, y: 10, align: "top_mid", z_index: 1 },
  ];
  drawing = drawing
    .then(() => device.DisplayDraw({ application_name: APP, priority: 50, elements } as never))
    .then(() => undefined)
    .catch(report);
  return drawing;
}

function drawBack(): Promise<void> {
  const line = (id: string, text: string, y: number, font: string) => ({
    id, type: "text", text, font, color: "#FFFFFFFF", x: 2, y, align: "top_left", display: "back",
  });
  const modeText = mode === "solo" ? "Mode : solo contre le bot" : "Mode : 2 joueurs";
  const now =
    mode === "solo" ? `Serie en cours : ${streak}` : `Score : Start ${duoLeft} - ${duoRight} OK`;
  const elements = [
    line("b-head", "DUEL DE REFLEXES", 1, "tiny"),
    line("b-best", scores.best ? `Record : ${scores.best} ms` : "Record : -", 11, "bold"),
    line("b-streak", `Meilleure serie : ${scores.bestStreak}`, 25, "small"),
    line("b-now", now, 36, "small"),
    line("b-mode", modeText, 49, "tiny"),
    line("b-duels", `${scores.duels} duels, ${scores.wins} gagnes`, 57, "tiny"),
    line("b-last", recent.length ? `Derniers : ${recent.join("  ")}` : "Derniers : -", 64, "tiny"),
    line("b-keys", mode === "solo" ? "OK: tirer  Molette: mode" : "Start: gauche  OK: droite", 73, "tiny"),
  ];
  return device.DisplayDraw({ application_name: APP, priority: 50, elements } as never)
    .then(() => undefined)
    .catch(report);
}

function title(): void {
  state = "title";
  clearTimers();
  void show({ left: "idle", right: "idle" }, "DUEL", mode === "solo" ? "OK: jouer" : "2 joueurs");
  void drawBack();
}

/** The bot's reaction time: it gets quicker with every duel you win in a row. */
function botTime(): number {
  const mean = Math.max(185, 420 - streak * 28);
  return Math.round(mean + (Math.random() - 0.5) * 120);
}

function startRound(): void {
  state = "wait";
  clearTimers();
  waitBig = "PRETS";
  waitColor = "#FFFFFFFF";
  void show({ left: "idle", right: "idle", weedX: -3 }, "PRETS", "attendez...");
  // A tumbleweed rolls by while the tension builds.
  let weed = -3;
  const roll = () => {
    weedTimer = null;
    if (state !== "wait") return;
    weed += 2;
    if (weed > W) weed = -3;
    void show({ left: "idle", right: "idle", weedX: weed }, waitBig, "attendez...", waitColor);
    weedTimer = setTimeout(roll, 220);
  };
  weedTimer = setTimeout(roll, 220);
  const delay = 1800 + Math.random() * 3700;
  waitTimer = setTimeout(fire, delay);
  // A bluff: a word that looks like "FEU !" flashes in orange. Whoever shoots at it loses.
  if (delay > 2600 && Math.random() < 0.55) {
    decoyTimer = setTimeout(() => {
      waitBig = DECOYS[Math.floor(Math.random() * DECOYS.length)];
      waitColor = "#FF9030FF";
      decoyTimer = setTimeout(() => {
        decoyTimer = null;
        waitBig = "PRETS";
        waitColor = "#FFFFFFFF";
      }, 650);
    }, 900 + Math.random() * (delay - 2400));
  }
}

function fire(): void {
  waitTimer = null;
  if (weedTimer !== null) clearTimeout(weedTimer);
  weedTimer = null;
  state = "firing";
  void show({ left: "idle", right: "idle", bright: true }, "FEU !", " ", "#C00000FF").then(() => {
    if (state !== "firing") return; // someone pressed while it was being drawn: too early
    state = "fire";
    fireAt = Date.now();
    if (mode === "solo") {
      lastBot = botTime();
      botTimer = setTimeout(() => {
        botTimer = null;
        if (state === "fire") finish("right", lastBot);
      }, lastBot);
    }
  });
}

/** Someone pressed before "FEU !": the other one wins. */
function foul(who: "left" | "right"): void {
  clearTimers();
  state = "result";
  resultAt = Date.now();
  const winner = who === "left" ? "right" : "left";
  const bluffed = waitBig !== "PRETS";
  remember(bluffed ? "piege" : "tot");
  recordDuel(winner, 0);
  void show(
    { left: who === "left" ? "fallen" : "draw", right: who === "right" ? "fallen" : "draw", leftShot: winner === "left", rightShot: winner === "right" },
    bluffed ? "PIEGE !" : "TROP TOT",
    mode === "solo" ? "OK: rejouer" : who === "left" ? "Start perd" : "OK perd",
    "#FF6040FF",
  );
}

function finish(winner: "left" | "right", ms: number): void {
  clearTimers();
  state = "result";
  resultAt = Date.now();
  remember(mode === "solo" && winner === "right" ? "bot" : `${ms}`);
  const record = recordDuel(winner, ms);
  let small: string;
  if (mode === "solo") small = winner === "left" ? (record ? "RECORD !" : `bot ${lastBot} ms`) : "le bot gagne";
  else small = winner === "left" ? "Start gagne" : "OK gagne";
  void show(
    { left: winner === "left" ? "draw" : "fallen", right: winner === "right" ? "draw" : "fallen", leftShot: winner === "left", rightShot: winner === "right" },
    `${ms} ms`,
    small,
    record ? "#FFE040FF" : "#FFFFFFFF",
  );
}

function remember(s: string): void {
  recent.unshift(s);
  if (recent.length > 5) recent.length = 5;
}

/** Updates the scores; true when this was a new best reaction time. */
function recordDuel(winner: "left" | "right", ms: number): boolean {
  let record = false;
  if (mode === "solo") {
    scores.duels++;
    if (winner === "left") {
      scores.wins++;
      streak++;
      if (streak > scores.bestStreak) scores.bestStreak = streak;
      if (ms > 0 && (!scores.best || ms < scores.best)) {
        scores.best = ms;
        record = true;
      }
    } else {
      streak = 0;
    }
    saveScores(scores);
    if (record) console.log(`${APP}: ${shareText(scores)}`);
  } else {
    if (winner === "left") duoLeft++;
    else duoRight++;
    if (ms > 0 && (!scores.best || ms < scores.best)) {
      scores.best = ms;
      record = true;
      saveScores(scores);
    }
  }
  void drawBack();
  return record;
}

function shoot(who: "left" | "right"): void {
  if (state === "wait" || state === "firing") {
    foul(who);
  } else if (state === "fire") {
    finish(who, Date.now() - fireAt);
  }
}

function main(): void {
  title();

  const unbind = listen("input", (event) => {
    if (stopped) return;
    if (event.key === "encoder") {
      if (state === "title" || state === "result") {
        mode = mode === "solo" ? "duo" : "solo";
        streak = 0;
        duoLeft = duoRight = 0;
        title();
      }
      return;
    }
    const key = event.key;
    if (key === "back") {
      if (event.action !== "short") return;
      stopped = true;
      clearTimers();
      setTimeout(unbind, 0);
      return;
    }
    // Reaction time is the point: shots count on key down ("press"), not on release.
    if (state === "wait" || state === "firing" || state === "fire") {
      if (event.action !== "press") return;
      if (mode === "solo") shoot("left");
      else shoot(key === "start" ? "left" : "right");
      return;
    }
    // On the title and result screens, a normal tap starts the next round.
    // (the release of the winning shot must not start one: wait a moment after the result)
    if (event.action === "short" && Date.now() - resultAt > 900) startRound();
  });
}

main();

