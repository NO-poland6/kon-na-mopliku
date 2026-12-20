import { Page, Section, Text, Table, Callout, Button, Image, Input, useGrokTheme, useEffect, useRef, useState, useCallback } from "grok/canvas";
import type { PointerEvent as RPE } from "grok/canvas";

const W = 480;
const H = 600;
const CAM = 9;
const LANES = [-0.62, 0, 0.62];
const SPRITE_ASSET = "asset:kon-moplik.png";
const INTRO_ASSET = "asset:kon-moplik-intro-v2.png";
const MOPED_ASSET = "asset:moped-pusty.png";
const FIELD_ASSET = "asset:kosiarz-pole.png";
type SlotName = "hero" | "tr1" | "tr2" | "tr3" | "moped" | "ghost" | "field";
const SLOT_NAMES: SlotName[] = ["field", "moped", "ghost", "tr3", "tr2", "tr1", "hero"];
const SLOT_ASSET: Record<SlotName, string> = { hero: SPRITE_ASSET, tr1: SPRITE_ASSET, tr2: SPRITE_ASSET, tr3: SPRITE_ASSET, moped: MOPED_ASSET, ghost: MOPED_ASSET, field: FIELD_ASSET };
const SLOT_RATIO: Record<SlotName, string> = { hero: "443/1054", tr1: "443/1054", tr2: "443/1054", tr3: "443/1054", moped: "283/560", ghost: "283/560", field: "398/560" };
const SLOT_ALT: Record<SlotName, string> = { hero: "Koń w ogrodniczkach na mopliku (grafika w grze)", tr1: "Koń w ogrodniczkach (ślad skoku)", tr2: "Koń w ogrodniczkach (ślad skoku)", tr3: "Koń w ogrodniczkach (ślad skoku)", moped: "Pusty moplik (grafika w grze)", ghost: "Porzucony moplik (grafika w grze)", field: "Koń w ogrodniczkach z podkaszarką (grafika w grze)" };
const SLOT_TINT: Record<SlotName, boolean> = { hero: true, tr1: false, tr2: false, tr3: false, moped: true, ghost: true, field: false };
const HERO_R = 443 / 1054;
const MOPED_R = 283 / 560;
const FIELD_R = 398 / 560;
const SWAP_AT = 30;
const KM_CSS = ".km-spr-wrap, .km-spr-wrap figure, .km-spr-wrap div, .km-spr-wrap span, .km-spr-wrap picture, .km-spr-wrap img { background: transparent !important; background-color: transparent !important; background-image: none !important; border: none !important; box-shadow: none !important; border-radius: 0 !important; padding: 0 !important; margin: 0 !important; outline: none !important; } .km-spr-wrap figcaption { display: none !important; }";
const OWN_SRC: SlotName[] = ["hero", "moped", "field"];
const TIER_FILTER = ["none", "sepia(1) hue-rotate(-75deg) saturate(5) brightness(0.9)", "sepia(1) hue-rotate(35deg) saturate(3.5) brightness(1.1)", "sepia(1) hue-rotate(-8deg) saturate(4) brightness(1.2)"];
interface Place { on: boolean; x: number; y: number; w: number; h: number; rot: number; alpha: number; flip: boolean; tier: number; mask: boolean; }
const mkPlace = (): Place => ({ on: false, x: 0, y: 0, w: 100, h: 100, rot: 0, alpha: 1, flip: false, tier: 0, mask: false });
const STORE_KEY = "kon-na-mopliku-ranking-v1";
const NAME_KEY = "kon-na-mopliku-imie-v1";

type RGB = [number, number, number];
interface Pal { skyTop: RGB; skyBot: RGB; hillFar: RGB; hillNear: RGB; grassA: RGB; grassB: RGB; fieldA: RGB; fieldB: RGB; shoulder: RGB; roadA: RGB; roadB: RGB; rut: RGB; ridge: RGB; }
const PALS: Pal[] = [
  { skyTop: [86, 170, 235], skyBot: [205, 232, 250], hillFar: [140, 182, 152], hillNear: [96, 150, 90], grassA: [96, 170, 60], grassB: [88, 158, 54], fieldA: [226, 190, 70], fieldB: [212, 174, 58], shoulder: [176, 150, 100], roadA: [198, 154, 98], roadB: [190, 146, 92], rut: [150, 108, 64], ridge: [112, 152, 62] },
  { skyTop: [120, 170, 214], skyBot: [225, 228, 222], hillFar: [160, 172, 162], hillNear: [130, 142, 112], grassA: [150, 160, 82], grassB: [140, 150, 74], fieldA: [192, 172, 112], fieldB: [180, 160, 100], shoulder: [192, 186, 170], roadA: [178, 172, 162], roadB: [168, 162, 152], rut: [128, 122, 114], ridge: [130, 142, 78] },
  { skyTop: [86, 128, 150], skyBot: [172, 202, 190], hillFar: [60, 100, 80], hillNear: [30, 70, 50], grassA: [48, 112, 50], grassB: [42, 100, 44], fieldA: [30, 82, 44], fieldB: [26, 72, 38], shoulder: [112, 92, 62], roadA: [132, 102, 72], roadB: [124, 94, 66], rut: [88, 64, 42], ridge: [60, 112, 50] },
  { skyTop: [96, 74, 156], skyBot: [255, 190, 112], hillFar: [150, 100, 112], hillNear: [112, 72, 84], grassA: [132, 150, 60], grassB: [120, 140, 54], fieldA: [204, 142, 62], fieldB: [192, 130, 52], shoulder: [182, 132, 92], roadA: [192, 132, 92], roadB: [182, 124, 86], rut: [140, 90, 58], ridge: [122, 132, 58] },
];
const LEVELS = [
  { name: "Droga przez łąkę", at: 0, max: 70 },
  { name: "Żwirowisko", at: 325, max: 85 },
  { name: "Leśny skrót", at: 750, max: 100 },
  { name: "Wiejski rajd", at: 1225, max: 115 },
];
interface Tier { name: string; vmul: number; jump: number; mud: number; mult: number; tint: string | null; fuel: number; }
const TIERS: Tier[] = [
  { name: "Komar Klasyk", vmul: 1, jump: 1, mud: 0.6, mult: 1, tint: null, fuel: 1 },
  { name: "Romet Ogar Turbo", vmul: 1.12, jump: 1, mud: 0.6, mult: 1.25, tint: "rgba(214,36,32,0.55)", fuel: 0.92 },
  { name: "Moplik Cross Agro", vmul: 1.12, jump: 1.3, mud: 0.85, mult: 1.5, tint: "rgba(150,224,30,0.55)", fuel: 0.88 },
  { name: "Złoty Moplik Agro-GT", vmul: 1.3, jump: 1.3, mud: 0.9, mult: 2, tint: "rgba(255,196,30,0.6)", fuel: 0.8 },
];
const RIDE_SECONDS = 60;
const FIELD_SECONDS = 30;
const FCOLS = 20;
const FROWS = 19;
const FCELL = 22;
const FX0 = 20;
const FY0 = 94;
const SPR_EX = { x: -0.33, y: -0.1 };
const MOP_EX = { x: -0.4, y: -0.21 };

const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
const mixc = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c: RGB, k?: number, a?: number): string => {
  const m = k === undefined ? 1 : k;
  const r = Math.round(clamp(c[0] * m, 0, 255));
  const g = Math.round(clamp(c[1] * m, 0, 255));
  const b = Math.round(clamp(c[2] * m, 0, 255));
  return a === undefined ? "rgb(" + r + "," + g + "," + b + ")" : "rgba(" + r + "," + g + "," + b + "," + a + ")";
};
const mixPal = (a: Pal, b: Pal, t: number): Pal => ({
  skyTop: mixc(a.skyTop, b.skyTop, t), skyBot: mixc(a.skyBot, b.skyBot, t), hillFar: mixc(a.hillFar, b.hillFar, t), hillNear: mixc(a.hillNear, b.hillNear, t),
  grassA: mixc(a.grassA, b.grassA, t), grassB: mixc(a.grassB, b.grassB, t), fieldA: mixc(a.fieldA, b.fieldA, t), fieldB: mixc(a.fieldB, b.fieldB, t),
  shoulder: mixc(a.shoulder, b.shoulder, t), roadA: mixc(a.roadA, b.roadA, t), roadB: mixc(a.roadB, b.roadB, t), rut: mixc(a.rut, b.rut, t), ridge: mixc(a.ridge, b.ridge, t),
});
const hash = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const levelFor = (z: number): number => {
  let l = 0;
  for (let i = 0; i < LEVELS.length; i++) if (z >= LEVELS[i].at) l = i;
  return l;
};
const curveAt = (z: number): number => {
  const l = levelFor(z);
  const amp = Math.min(1, z / 300) * (0.55 + 0.12 * l);
  return clamp((Math.sin(z / 260) * 0.7 + Math.sin(z / 97 + 1.3) * 0.35) * amp, -1, 1);
};

interface Def { hw: number; low: boolean; kind: "haz" | "pick" | "weed"; }
const DEF: Record<string, Def> = {
  puddle: { hw: 0.3, low: true, kind: "haz" },
  pothole: { hw: 0.2, low: true, kind: "haz" },
  mole: { hw: 0.13, low: true, kind: "haz" },
  boulder: { hw: 0.19, low: false, kind: "haz" },
  log: { hw: 0.3, low: true, kind: "haz" },
  tractor: { hw: 0.33, low: false, kind: "haz" },
  hen: { hw: 0.09, low: true, kind: "haz" },
  goose: { hw: 0.12, low: true, kind: "haz" },
  can: { hw: 0.14, low: false, kind: "pick" },
  carrot: { hw: 0.14, low: false, kind: "pick" },
  shoe: { hw: 0.14, low: false, kind: "pick" },
  weed: { hw: 0.12, low: false, kind: "weed" },
};

interface Obj { k: string; z: number; lx: number; vx: number; vz: number; hit: boolean; done: boolean; gone: boolean; t: number; s: number; }
interface Part { x: number; y: number; vx: number; vy: number; g: number; life: number; max: number; col: string; r: number; }
interface Flt { text: string; x: number; y: number; life: number; col: string; }
interface ScoreEntry { name: string; score: number; dist: number; mowed: number; dodged: number; date: string; pct?: number; }
interface Summary { score: number; dist: number; mowed: number; dodged: number; reason: string; rank: number; best: boolean; tier: string; pct: number; field: boolean; }
interface Swap { t: number; jt: number; side: number; lx0: number; lx1: number; to: number; }
interface Ghost { t: number; lx: number; tier: number; }
interface Field { t: number; cut: Uint8Array; kind: Uint8Array; count: number; px: number; py: number; dir: number; tx: number | null; ty: number | null; ms60: boolean; ms80: boolean; ms100: boolean; intro: number; lastBeep: number; moving: boolean; bonus: number; }

interface State {
  phase: "start" | "playing" | "over";
  t: number; dist: number; v: number; lx: number; lvx: number; fuel: number; lives: number; score: number;
  lvl: number; curve: number; jumpT: number; inv: number; turbo: number; mud: number; shake: number; banner: number; mowing: boolean;
  dodged: number; mowed: number; drag: number | null; overT: number; paused: boolean;
  objs: Obj[]; parts: Part[]; flts: Flt[]; pal: Pal;
  nextRowZ: number; nextCanZ: number; nextWeedZ: number; dustT: number; smokeT: number; bgx: number; hornT: number;
  summary: Summary | null; bestScore: number;
  stage: "ride" | "stop" | "field"; rt: number; tier: number; swap: Swap | null; ghost: Ghost | null; flash: number; stopT: number; dm: number; wipe: number; field: Field | null;
  swapBanner: number; swapName: string; gasOn: boolean;
}
const newState = (phase: "start" | "playing" | "over", best: number): State => ({
  phase, t: 0, dist: 0, v: 25, lx: 0, lvx: 0, fuel: 100, lives: 3, score: 0, lvl: 0, curve: 0, jumpT: 0, inv: 0, turbo: 0, mud: 0, shake: 0, banner: 3, mowing: false,
  dodged: 0, mowed: 0, drag: null, overT: 0, paused: false, objs: [], parts: [], flts: [], pal: PALS[0],
  nextRowZ: 95, nextCanZ: 150, nextWeedZ: 40, dustT: 0, smokeT: 0, bgx: 0, hornT: 0, summary: null, bestScore: best,
  stage: "ride", rt: 0, tier: 0, swap: null, ghost: null, flash: 0, stopT: 0, dm: -1, wipe: -1, field: null, swapBanner: 0, swapName: "", gasOn: false,
});

interface Keys { left: boolean; right: boolean; gas: boolean; brake: boolean; mow: boolean; jump: boolean; }
const noKeys = (): Keys => ({ left: false, right: false, gas: false, brake: false, mow: false, jump: false });

const gain = (S: State, p: number): void => { S.score += p * TIERS[S.tier].mult; };
const jumpDur = (S: State): number => 0.75 * Math.sqrt(TIERS[S.tier].jump);
const jumpOf = (S: State): number => (S.jumpT > 0 ? Math.sin((Math.PI * S.jumpT) / jumpDur(S)) : 0);
const stepFx = (S: State, dt: number): void => {
  for (const q of S.parts) { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += q.g * dt; }
  S.parts = S.parts.filter((q: Part) => q.life > 0);
  for (const f of S.flts) { f.life -= dt; f.y -= 40 * dt; }
  S.flts = S.flts.filter((f: Flt) => f.life > 0);
};
const makeField = (): Field => {
  const n = FCOLS * FROWS;
  const kind = new Uint8Array(n);
  for (let i = 0; i < n; i++) { const r = hash(i * 3.7 + 11); kind[i] = r < 0.5 ? 0 : r < 0.7 ? 1 : r < 0.85 ? 2 : 3; }
  return { t: FIELD_SECONDS, cut: new Uint8Array(n), kind, count: 0, px: W / 2, py: FY0 + FROWS * FCELL + 24, dir: 1, tx: null, ty: null, ms60: false, ms80: false, ms100: false, intro: 1.6, lastBeep: 99, moving: false, bonus: 0 };
};
const tintCache = new Map<string, HTMLCanvasElement>();
const tinted = (img: HTMLImageElement, key: string, tier: number, fromY: number): CanvasImageSource => {
  const tint = TIERS[tier].tint;
  if (tier <= 0 || !tint) return img;
  const k = key + tier;
  const hit = tintCache.get(k);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = img.naturalWidth;
  cv.height = img.naturalHeight;
  const x = cv.getContext("2d");
  if (!x) return img;
  x.drawImage(img, 0, 0);
  x.globalCompositeOperation = "source-atop";
  x.fillStyle = tint;
  x.fillRect(0, cv.height * fromY, cv.width, cv.height * (1 - fromY));
  tintCache.set(k, cv);
  return cv;
};
const upperCache = new Map<string, HTMLCanvasElement>();
const upperBody = (img: HTMLImageElement): CanvasImageSource => {
  const hit = upperCache.get("u");
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = img.naturalWidth;
  cv.height = img.naturalHeight;
  const x = cv.getContext("2d");
  if (!x) return img;
  x.drawImage(img, 0, 0);
  x.globalCompositeOperation = "destination-out";
  const g = x.createLinearGradient(0, cv.height * 0.5, 0, cv.height * 0.64);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(0,0,0,1)");
  x.fillStyle = g;
  x.fillRect(0, cv.height * 0.5, cv.width, cv.height * 0.5);
  upperCache.set("u", cv);
  return cv;
};
const tierBack = (c: CanvasRenderingContext2D, tier: number, S: State, sw: number, sh: number): void => {
  if (tier < 3) return;
  const pulse = 0.5 + 0.2 * Math.sin(S.t * 6);
  const g = c.createRadialGradient(0, -sh * 0.45, 4, 0, -sh * 0.45, sh * 0.75);
  g.addColorStop(0, "rgba(255,214,70," + pulse.toFixed(2) + ")");
  g.addColorStop(1, "rgba(255,214,70,0)");
  c.fillStyle = g;
  c.fillRect(-sh * 0.8, -sh * 1.3, sh * 1.6, sh * 1.6);
  void sw;
};
const tierFront = (c: CanvasRenderingContext2D, tier: number, S: State, ex: { x: number; y: number }, sw: number, sh: number, hot: boolean): void => {
  if (tier <= 0) return;
  const t = S.t;
  const ax = ex.x * sw;
  const ay = ex.y * sh;
  if (tier >= 1) {
    ell(c, ax - 2, ay, 8, 5.5, "#d9dde2");
    ell(c, ax - 3, ay, 5, 3.6, "#2a2d33");
  }
  if (tier >= 2) {
    const bx = -ax * 0.52;
    rect(c, bx - 6, ay - 5, 14, 11, "#c7ccd2");
    ell(c, bx + 8, ay, 3, 5.5, "#2a2d33");
    ell(c, bx - 5, ay, 3, 5.5, "#eef1f4");
  }
  if (tier === 1) {
    rect(c, -0.13 * sw - 4, -0.28 * sh, 3, 0.16 * sh, "#ffffff");
    rect(c, -0.13 * sw + 2, -0.28 * sh, 3, 0.16 * sh, "#ffffff");
  }
  if (tier === 3) {
    const f = hot ? 0.8 + 0.3 * Math.sin(t * 55) : 0.35 + 0.1 * Math.sin(t * 40);
    const pipes = [ax - 2, -ax * 0.52 + 2];
    for (const px of pipes) {
      c.fillStyle = "rgba(255,140,30,0.9)";
      c.beginPath();
      c.moveTo(px - 6, ay + 2);
      c.quadraticCurveTo(px - 10, ay + 18 * f, px, ay + 34 * f);
      c.quadraticCurveTo(px + 10, ay + 18 * f, px + 6, ay + 2);
      c.fill();
      c.fillStyle = "rgba(70,170,255,0.95)";
      c.beginPath();
      c.moveTo(px - 3, ay + 2);
      c.quadraticCurveTo(px - 5, ay + 10 * f, px, ay + 20 * f);
      c.quadraticCurveTo(px + 5, ay + 10 * f, px + 3, ay + 2);
      c.fill();
    }
    for (let i = 0; i < 4; i++) {
      const a = t * 3 + i * 1.7;
      ell(c, Math.cos(a) * sw * 0.5, -sh * (0.2 + 0.6 * ((a * 0.3) % 1)), 2.2, 2.2, "rgba(255,246,170," + (0.5 + 0.5 * Math.sin(a * 5)).toFixed(2) + ")");
    }
  } else if (hot) {
    const f = 0.6 + 0.4 * Math.sin(t * 50);
    c.fillStyle = "rgba(255,190,60,0.85)";
    c.beginPath();
    c.moveTo(ax - 4, ay + 2);
    c.quadraticCurveTo(ax - 7, ay + 10 * f, ax - 2, ay + 18 * f);
    c.quadraticCurveTo(ax + 5, ay + 10 * f, ax + 2, ay + 2);
    c.fill();
  }
};
const drawTuft = (c: CanvasRenderingContext2D, cx: number, by: number, kind: number, seed: number, t: number): void => {
  const sway = Math.sin(t * 2 + seed * 6.3) * 2.6;
  const h = 28 + hash(seed * 7.1) * 14;
  ell(c, cx, by, 11, 4, "rgba(0,0,0,0.25)");
  if (kind === 1) {
    for (let k = 0; k < 5; k++) {
      const a = -0.9 + k * 0.45;
      const ly = by - 4 - k * (h / 7);
      c.fillStyle = k % 2 === 0 ? "#2e7a2c" : "#3f9a35";
      c.beginPath();
      c.ellipse(cx + Math.sin(a) * 9 + sway * 0.4, ly, 8, 4, a, 0, Math.PI * 2);
      c.fill();
    }
    c.strokeStyle = "#255f24";
    c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(cx, by); c.lineTo(cx + sway, by - h * 0.8); c.stroke();
    return;
  }
  c.strokeStyle = kind === 0 ? "#4d9a2e" : kind === 2 ? "#5a8f3a" : "#67a83a";
  c.lineWidth = 3;
  c.lineCap = "round";
  c.beginPath();
  for (let k = 0; k < 6; k++) {
    const bx = cx + (k - 2.5) * 3.2;
    const hh = h * (0.7 + 0.3 * hash(seed * 3 + k));
    c.moveTo(bx, by);
    c.quadraticCurveTo(bx + sway * 0.4 + (k - 2.5) * 1.5, by - hh * 0.55, bx + sway + (k - 2.5) * 2.6, by - hh);
  }
  c.stroke();
  if (kind === 2) {
    ell(c, cx + sway, by - h - 2, 5, 5, "#a34bc9");
    ell(c, cx + sway, by - h - 5, 3, 3, "#d79af0");
  } else if (kind === 3) {
    ell(c, cx + sway * 0.8, by - h * 0.85, 5.5, 5.5, "#ffd21a");
    ell(c, cx + sway * 0.8, by - h * 0.85, 2.2, 2.2, "#f08c00");
    ell(c, cx - 6 + sway * 0.3, by - h * 0.5, 3.5, 3.5, "#ffe45a");
  }
};

interface Audio {
  setEngine: (v: number, on: boolean, tier?: number) => void; fanfare: () => void; swapIn: () => void; beep: (hi: boolean) => void; setBuzz: (on: boolean) => void; setMute: (m: boolean) => void; resume: () => void;
  neigh: () => void; crash: () => void; cut: () => void; pickup: (big: boolean) => void; splash: () => void; level: () => void; bump: () => void; over: () => void;
}
const makeAudio = (): Audio | null => {
  const w = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
  const Ctor = w.AudioContext || w.webkitAudioContext;
  if (!Ctor) return null;
  const ctx = new Ctor();
  const master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const nd = nb.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const eng = ctx.createOscillator();
  eng.type = "sawtooth";
  const engF = ctx.createBiquadFilter();
  engF.type = "lowpass";
  engF.frequency.value = 520;
  const engG = ctx.createGain();
  engG.gain.value = 0;
  const lfo = ctx.createOscillator();
  lfo.type = "square";
  const lfoG = ctx.createGain();
  lfoG.gain.value = 0.045;
  lfo.connect(lfoG);
  lfoG.connect(engG.gain);
  const eng2 = ctx.createOscillator();
  eng2.type = "square";
  const eng2G = ctx.createGain();
  eng2G.gain.value = 0;
  eng2.connect(eng2G);
  eng2G.connect(engF);
  eng.connect(engF);
  engF.connect(engG);
  engG.connect(master);
  eng.start();
  eng2.start();
  lfo.start();
  const bz = ctx.createOscillator();
  bz.type = "sawtooth";
  bz.frequency.value = 175;
  const bz2 = ctx.createOscillator();
  bz2.type = "square";
  bz2.frequency.value = 352;
  const bzF = ctx.createBiquadFilter();
  bzF.type = "lowpass";
  bzF.frequency.value = 1700;
  const bzG = ctx.createGain();
  bzG.gain.value = 0;
  bz.connect(bzF);
  bz2.connect(bzF);
  bzF.connect(bzG);
  bzG.connect(master);
  bz.start();
  bz2.start();
  const tone = (f: number, dur: number, type: OscillatorType, vol: number, slideTo?: number, delay?: number): void => {
    const t0 = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t0);
    if (slideTo !== undefined) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(master);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  };
  const noise = (dur: number, freq: number, vol: number, kind: BiquadFilterType): void => {
    const t0 = ctx.currentTime;
    const s = ctx.createBufferSource();
    s.buffer = nb;
    const f = ctx.createBiquadFilter();
    f.type = kind;
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f);
    f.connect(g);
    g.connect(master);
    s.start(t0);
    s.stop(t0 + dur + 0.02);
  };
  return {
    setEngine: (v: number, on: boolean, tier?: number): void => {
      const n = ctx.currentTime;
      const tr = tier || 0;
      const base = (46 + v * 0.95) * (1 + 0.08 * tr);
      eng.frequency.setTargetAtTime(base, n, 0.05);
      eng2.frequency.setTargetAtTime(base * 0.5, n, 0.05);
      eng2G.gain.setTargetAtTime(on && tr >= 1 ? 0.025 + 0.012 * tr : 0, n, 0.08);
      lfo.frequency.setTargetAtTime((8 + v * 0.24) * (1 + 0.1 * tr), n, 0.05);
      engF.frequency.setTargetAtTime(380 + v * 5 + tr * 140, n, 0.08);
      engG.gain.setTargetAtTime(on ? 0.07 + 0.012 * tr : 0, n, 0.08);
    },
    fanfare: (): void => {
      const notes = [523, 659, 784, 1047, 1319];
      for (let i = 0; i < notes.length; i++) tone(notes[i], i === 4 ? 0.6 : 0.14, "square", 0.11, undefined, i * 0.11);
      tone(262, 0.8, "triangle", 0.16, undefined, 0.4);
      tone(392, 0.8, "triangle", 0.12, undefined, 0.4);
    },
    swapIn: (): void => { tone(180, 0.7, "sawtooth", 0.1, 560); noise(0.5, 1800, 0.14, "bandpass"); },
    beep: (hi: boolean): void => { tone(hi ? 1320 : 880, 0.09, "square", 0.1); },
    setBuzz: (on: boolean): void => { bzG.gain.setTargetAtTime(on ? 0.05 : 0, ctx.currentTime, 0.03); },
    setMute: (m: boolean): void => { master.gain.value = m ? 0 : 0.5; },
    resume: (): void => { if (ctx.state === "suspended") void ctx.resume(); },
    neigh: (): void => {
      const t0 = ctx.currentTime;
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(520, t0);
      o.frequency.linearRampToValueAtTime(1050, t0 + 0.12);
      o.frequency.linearRampToValueAtTime(760, t0 + 0.3);
      o.frequency.linearRampToValueAtTime(1120, t0 + 0.46);
      o.frequency.linearRampToValueAtTime(480, t0 + 0.78);
      const vib = ctx.createOscillator();
      vib.frequency.value = 26;
      const vg = ctx.createGain();
      vg.gain.value = 38;
      vib.connect(vg);
      vg.connect(o.frequency);
      const f = ctx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = 1300;
      f.Q.value = 1.1;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.16, t0 + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.8);
      o.connect(f);
      f.connect(g);
      g.connect(master);
      o.start(t0);
      vib.start(t0);
      o.stop(t0 + 0.85);
      vib.stop(t0 + 0.85);
    },
    crash: (): void => { noise(0.5, 900, 0.5, "lowpass"); tone(130, 0.35, "square", 0.25, 38); },
    bump: (): void => { noise(0.18, 500, 0.3, "lowpass"); tone(150, 0.16, "triangle", 0.2, 60); },
    cut: (): void => { noise(0.12, 3200, 0.16, "highpass"); tone(900, 0.07, "sawtooth", 0.05, 500); },
    pickup: (big: boolean): void => {
      tone(660, 0.1, "square", 0.1);
      tone(880, 0.1, "square", 0.1, undefined, 0.08);
      tone(1320, big ? 0.28 : 0.16, "square", 0.1, undefined, 0.16);
    },
    splash: (): void => { noise(0.35, 1400, 0.32, "bandpass"); },
    level: (): void => {
      tone(523, 0.14, "square", 0.1);
      tone(659, 0.14, "square", 0.1, undefined, 0.12);
      tone(784, 0.14, "square", 0.1, undefined, 0.24);
      tone(1047, 0.3, "square", 0.1, undefined, 0.36);
    },
    over: (): void => { tone(392, 0.25, "triangle", 0.18, 330); tone(330, 0.25, "triangle", 0.18, 262, 0.24); tone(262, 0.5, "triangle", 0.18, 130, 0.5); },
  };
};

const loadScores = (): ScoreEntry[] => {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as ScoreEntry[];
    return Array.isArray(arr) ? arr.slice(0, 10) : [];
  } catch (e) {
    return [];
  }
};
const saveScores = (list: ScoreEntry[]): void => {
  try { window.localStorage.setItem(STORE_KEY, JSON.stringify(list)); } catch (e) { /* tryb bez localStorage: ranking żyje do odświeżenia strony */ }
};
const loadName = (): string => {
  try { return window.localStorage.getItem(NAME_KEY) || "Koń"; } catch (e) { return "Koń"; }
};

const ell = (c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string): void => {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
};
const poly = (c: CanvasRenderingContext2D, pts: number[], fill: string): void => {
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath();
  c.fill();
};
const rect = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string): void => {
  c.fillStyle = fill;
  c.fillRect(x, y, w, h);
};
const text = (c: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, col: string, align: CanvasTextAlign, font: string): void => {
  c.font = "bold " + size + "px " + font;
  c.textAlign = align;
  c.textBaseline = "alphabetic";
  c.lineWidth = Math.max(2, size / 6);
  c.strokeStyle = "rgba(20,12,4,0.85)";
  c.lineJoin = "round";
  c.strokeText(s, x, y);
  c.fillStyle = col;
  c.fillText(s, x, y);
};
const heart = (c: CanvasRenderingContext2D, x: number, y: number, s: number, fill: string): void => {
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(x, y + s * 0.35);
  c.bezierCurveTo(x - s * 0.9, y - s * 0.3, x - s * 0.5, y - s * 0.95, x, y - s * 0.45);
  c.bezierCurveTo(x + s * 0.5, y - s * 0.95, x + s * 0.9, y - s * 0.3, x, y + s * 0.35);
  c.fill();
};

const drawObj = (c: CanvasRenderingContext2D, o: Obj, p: number, x: number, y: number, S: State): void => {
  const k = o.k;
  const t = S.t + o.s * 10;
  c.save();
  c.translate(x, y);
  c.scale(p, p);
  const flat = k === "puddle" || k === "pothole";
  if (!flat && k !== "can" && k !== "carrot" && k !== "shoe") ell(c, 0, 1, k === "tractor" ? 80 : k === "log" ? 70 : 36, 7, "rgba(0,0,0,0.25)");
  if (k === "puddle") {
    ell(c, 0, -2, 66, 18, "#5a3b1f");
    ell(c, 0, -3, 60, 15, "#7d5a34");
    ell(c, -10, -5, 36, 7, "rgba(170,205,230,0.6)");
    const rr = (t % 1.4) / 1.4;
    c.strokeStyle = "rgba(255,255,255," + (0.5 * (1 - rr)).toFixed(2) + ")";
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(14, -5, 6 + rr * 24, 2 + rr * 6, 0, 0, Math.PI * 2);
    c.stroke();
  } else if (k === "pothole") {
    ell(c, 0, -2, 44, 13, "#c49a62");
    ell(c, 0, -3, 38, 10, "#2a1a0e");
    ell(c, 3, -2, 26, 5, "#120a05");
  } else if (k === "mole") {
    ell(c, 0, -6, 36, 12, "#5b3a20");
    ell(c, 0, -16, 23, 14, "#6e4726");
    const up = 0.5 + 0.5 * Math.sin(t * 3);
    ell(c, 0, -28 - up * 4, 9, 8, "#2e2a2a");
    ell(c, 0, -23 - up * 4, 3.4, 2.6, "#e88aa0");
    ell(c, -3.5, -31 - up * 4, 1.8, 1.8, "#fff");
    ell(c, 3.5, -31 - up * 4, 1.8, 1.8, "#fff");
  } else if (k === "boulder") {
    poly(c, [-42, 0, -46, -22, -32, -50, -6, -64, 24, -58, 44, -34, 46, 0], "#80838a");
    poly(c, [8, -62, 24, -58, 44, -34, 46, 0, 12, 0], "#5b5e66");
    poly(c, [-32, -48, -6, -62, 6, -46, -26, -34], "#aeb1b8");
    ell(c, -22, -10, 14, 5, "#5f8a3c");
    c.strokeStyle = "#45484e";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-8, -30); c.lineTo(2, -18); c.lineTo(-2, -6);
    c.stroke();
  } else if (k === "log") {
    rect(c, -68, -32, 136, 30, "#6b4423");
    rect(c, -68, -32, 136, 8, "#8a5c33");
    c.strokeStyle = "#4a2f17";
    c.lineWidth = 2;
    for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-60 + i * 22, -30); c.lineTo(-54 + i * 22, -4); c.stroke(); }
    rect(c, 22, -46, 9, 16, "#6b4423");
    rect(c, -40, -42, 8, 12, "#6b4423");
    ell(c, -68, -17, 9, 15, "#c9a066");
    ell(c, -68, -17, 5, 9, "#a87b44");
    ell(c, 68, -17, 9, 15, "#c9a066");
    ell(c, 68, -17, 5, 9, "#a87b44");
  } else if (k === "tractor") {
    const sh = Math.sin(t * 30) * 0.8;
    for (let s = -1; s <= 1; s += 2) {
      rect(c, s * 54 - 15, -78 + sh, 30, 78, "#171717");
      c.strokeStyle = "#3c3c3c";
      c.lineWidth = 3;
      for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(s * 54 - 15, -70 + i * 11 + sh); c.lineTo(s * 54 + 15, -64 + i * 11 + sh); c.stroke(); }
      rect(c, s * 54 - 19, -88 + sh, 38, 11, "#8a1d17");
    }
    rect(c, -38, -72 + sh, 76, 46, "#b3261e");
    rect(c, -38, -72 + sh, 76, 8, "#d6443a");
    rect(c, -24, -116 + sh, 48, 44, "#262626");
    rect(c, -20, -112 + sh, 40, 28, "#a5cbe6");
    rect(c, -30, -122 + sh, 60, 7, "#b3261e");
    ell(c, 0, -96 + sh, 7, 8, "#c58a5a");
    rect(c, -4, -90 + sh, 8, 10, "#2f5d8a");
    rect(c, 22, -150 + sh, 6, 36, "#6b6b6b");
    const sm = (t * 1.5) % 1;
    ell(c, 25 + sm * 8, -154 - sm * 40 + sh, 6 + sm * 12, 6 + sm * 12, "rgba(70,70,70," + (0.55 * (1 - sm)).toFixed(2) + ")");
    ell(c, -30, -52 + sh, 5, 4, "#ff7a1a");
    ell(c, 30, -52 + sh, 5, 4, "#ff7a1a");
    if (Math.floor(t * 3) % 2 === 0) ell(c, 0, -128 + sh, 5, 5, "#ffb300");
    rect(c, -9, -26, 18, 12, "#2a2a2a");
  } else if (k === "hen" || k === "goose") {
    const fl = o.vx < 0 ? -1 : 1;
    const g = k === "goose";
    const z = g ? 1.35 : 1;
    c.scale(fl * z, z);
    const leg = Math.sin(t * 18) * 7;
    c.strokeStyle = g ? "#f08a00" : "#e8a000";
    c.lineWidth = 3;
    c.beginPath(); c.moveTo(-4, -12); c.lineTo(-4 + leg, 0); c.moveTo(6, -12); c.lineTo(6 - leg, 0); c.stroke();
    if (g) {
      c.strokeStyle = "#fbfbf6";
      c.lineWidth = 8;
      c.beginPath(); c.moveTo(14, -30); c.quadraticCurveTo(26, -42, 22, -60); c.stroke();
      ell(c, 0, -26, 24, 14, "#fbfbf6");
      ell(c, -4, -26, 13, 8, "#e6e6dc");
      ell(c, 23, -62, 7, 6, "#fbfbf6");
      poly(c, [28, -64, 38, -61, 28, -58], "#f08a00");
      ell(c, 24, -64, 1.6, 1.6, "#111");
    } else {
      poly(c, [-16, -28, -30, -46, -10, -34], "#cdbf9f");
      ell(c, 0, -24, 19, 14, "#f4efe6");
      ell(c, -2, -24, 10, 7, "#dfd2b8");
      ell(c, 16, -38, 7, 8, "#f4efe6");
      ell(c, 16, -46, 3.5, 4, "#d62e2e");
      poly(c, [22, -39, 30, -37, 22, -35], "#f2a100");
      ell(c, 18, -40, 1.5, 1.5, "#111");
    }
  } else if (k === "can") {
    const bob = Math.sin(t * 4) * 4;
    ell(c, 0, -34 + bob, 36 + Math.sin(t * 5) * 3, 36 + Math.sin(t * 5) * 3, "rgba(255,230,90,0.28)");
    c.translate(0, -8 + bob);
    rect(c, -18, -46, 36, 44, "#c4261f");
    rect(c, -18, -46, 36, 8, "#e04a3f");
    c.strokeStyle = "#7d130f";
    c.lineWidth = 3;
    c.strokeRect(-18, -46, 36, 44);
    c.strokeRect(-8, -56, 16, 10);
    rect(c, 10, -56, 8, 10, "#ffcc00");
    rect(c, -12, -34, 24, 18, "#fff");
    c.font = "bold 11px sans-serif";
    c.textAlign = "center";
    c.fillStyle = "#111";
    c.fillText("MIX", 0, -21);
  } else if (k === "carrot") {
    const bob = Math.sin(t * 4) * 5;
    ell(c, 0, -40 + bob, 34, 34, "rgba(255,215,0," + (0.25 + 0.12 * Math.sin(t * 6)).toFixed(2) + ")");
    c.translate(0, -40 + bob);
    c.rotate(0.5 + Math.sin(t * 3) * 0.12);
    poly(c, [-11, -22, 11, -22, 0, 28], "#ffc21a");
    poly(c, [-11, -22, -2, -22, -3, 20], "#ffe27a");
    c.strokeStyle = "#b8860b";
    c.lineWidth = 2;
    c.beginPath(); c.moveTo(-8, -10); c.lineTo(2, -10); c.moveTo(-5, 2); c.lineTo(4, 2); c.stroke();
    poly(c, [0, -22, -9, -42, -2, -30], "#3f9a2b");
    poly(c, [0, -22, 0, -46, 4, -30], "#56b43a");
    poly(c, [0, -22, 9, -40, 2, -30], "#3f9a2b");
  } else if (k === "shoe") {
    const bob = Math.sin(t * 4) * 5;
    ell(c, 0, -34 + bob, 34, 34, "rgba(255,215,0," + (0.25 + 0.12 * Math.sin(t * 6)).toFixed(2) + ")");
    c.strokeStyle = "#ffcf2e";
    c.lineWidth = 10;
    c.lineCap = "round";
    c.beginPath();
    c.arc(0, -32 + bob, 18, -Math.PI / 2 + 0.7, (3 * Math.PI) / 2 - 0.7);
    c.stroke();
    c.strokeStyle = "#b8860b";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, -32 + bob, 23, -Math.PI / 2 + 0.7, (3 * Math.PI) / 2 - 0.7);
    c.stroke();
    ell(c, -18, -32 + bob, 2, 2, "#5a3d00");
    ell(c, 18, -32 + bob, 2, 2, "#5a3d00");
    ell(c, 0, -14 + bob, 2, 2, "#5a3d00");
  } else if (k === "weed") {
    for (let i = 0; i < 9; i++) {
      const hh = 52 + hash(o.s * 100 + i) * 34;
      const bx = (i - 4) * 6;
      const lean = Math.sin(t * 2 + i) * 5 + (i - 4) * 1.6;
      c.strokeStyle = i % 2 === 0 ? "#3f8f2a" : "#6bb83a";
      c.lineWidth = 4;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(bx, 0);
      c.quadraticCurveTo(bx + lean * 0.4, -hh * 0.55, bx + lean, -hh);
      c.stroke();
      if (i % 3 === 0) ell(c, bx + lean, -hh - 3, 3.5, 6, "#b89a3a");
    }
  } else if (k === "tree") {
    const cc = o.s;
    rect(c, -8, -96, 16, 96, "#5b3b22");
    const col = css(S.pal.grassA, 0.55 + cc * 0.2);
    const hi = css(S.pal.grassA, 0.78 + cc * 0.2);
    ell(c, 0, -135, 50, 44, col);
    ell(c, -30, -108, 36, 30, col);
    ell(c, 32, -110, 38, 32, col);
    ell(c, 0, -170, 36, 30, col);
    ell(c, -10, -150, 28, 22, hi);
  } else if (k === "pine") {
    rect(c, -6, -34, 12, 34, "#4a2f1a");
    const col = css([26, 84, 48], 0.75 + o.s * 0.3);
    poly(c, [0, -240, -52, -110, 52, -110], col);
    poly(c, [0, -200, -62, -70, 62, -70], css([22, 74, 42], 0.8 + o.s * 0.3));
    poly(c, [0, -150, -72, -32, 72, -32], css([28, 90, 52], 0.75 + o.s * 0.3));
  } else if (k === "bush") {
    const col = css(S.pal.grassA, 0.62 + o.s * 0.25);
    ell(c, -22, -20, 26, 22, col);
    ell(c, 18, -22, 28, 24, col);
    ell(c, 0, -32, 24, 22, css(S.pal.grassA, 0.8 + o.s * 0.2));
  } else if (k === "bale") {
    ell(c, 0, -28, 28, 28, "#d9b44a");
    c.strokeStyle = "#b8923a";
    c.lineWidth = 3;
    for (let i = 1; i < 4; i++) { c.beginPath(); c.arc(0, -28, i * 7, 0, Math.PI * 2); c.stroke(); }
  } else if (k === "pole") {
    rect(c, -5, -250, 10, 250, "#4d3b2b");
    rect(c, -34, -240, 68, 6, "#3b2d20");
    ell(c, -28, -246, 3, 4, "#9bd");
    ell(c, 28, -246, 3, 4, "#9bd");
    rect(c, -24, -218, 48, 4, "#3b2d20");
  } else if (k === "sunflower") {
    c.strokeStyle = "#3f8f2a";
    c.lineWidth = 5;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -84); c.stroke();
    ell(c, -9, -40, 11, 5, "#4aa032");
    ell(c, 0, -88, 21, 21, "#f2b705");
    ell(c, 0, -88, 10, 10, "#4b2e12");
  } else if (k === "rock") {
    poly(c, [-26, 0, -28, -14, -16, -30, 6, -36, 24, -22, 28, 0], "#8a8d94");
    poly(c, [6, -36, 24, -22, 28, 0, 8, 0], "#63666e");
  }
  c.restore();
};

interface Props {
  nameRef: { current: string };
  muted: boolean;
  onOver: (e: { score: number; dist: number; mowed: number; dodged: number; pct: number }) => { rank: number; best: boolean };
  bestScore: number;
  onPhase: (p: string) => void;
  startRef: { current: (() => void) | null };
  phase: string;
}

function Game(props: Props) {
  const theme = useGrokTheme();
  const fontRef = useRef<string>(theme.font.mono);
  fontRef.current = theme.font.mono;
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const propsRef = useRef<Props>(props);
  propsRef.current = props;
  const keysRef = useRef<Keys>(noKeys());
  const touchRef = useRef<Keys>(noKeys());
  const jumpQ = useRef<boolean>(false);
  const mutedRef = useRef<boolean>(props.muted);
  const audioRef = useRef<Audio | null>(null);
  const stateRef = useRef<State>(newState("start", props.bestScore));
  const fxRef = useRef<HTMLCanvasElement | null>(null);
  const layerRef = useRef<HTMLDivElement | null>(null);

  const ensureAudio = useCallback((): void => {
    if (!audioRef.current) {
      try { audioRef.current = makeAudio(); } catch (e) { audioRef.current = null; }
      if (audioRef.current) audioRef.current.setMute(mutedRef.current);
    }
    if (audioRef.current) audioRef.current.resume();
  }, []);

  const startGame = useCallback((): void => {
    ensureAudio();
    const old = stateRef.current;
    const best = Math.max(old.bestScore, propsRef.current.bestScore);
    const S = newState("playing", best);
    S.pal = old.pal;
    S.bgx = old.bgx;
    stateRef.current = S;
    jumpQ.current = false;
    propsRef.current.onPhase("playing");
  }, [ensureAudio]);

  useEffect(() => {
    props.startRef.current = startGame;
    return () => { props.startRef.current = null; };
  }, [startGame, props.startRef]);

  useEffect(() => {
    mutedRef.current = props.muted;
    if (audioRef.current) audioRef.current.setMute(props.muted);
  }, [props.muted]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let c: CanvasRenderingContext2D = ctx;
    const fxEl = fxRef.current;
    const fxCtx = fxEl ? fxEl.getContext("2d") : null;
    const cf: CanvasRenderingContext2D = fxCtx ? fxCtx : ctx;
    const layer = layerRef.current;
    let raf = 0;
    let last = performance.now();
    let lastCssW = 0;
    let rootDpr = 0;
    let shx = 0;
    let shy = 0;

    const asEl = (e: Element | null): HTMLElement | null => (e instanceof HTMLElement ? e : null);
    const places: Record<SlotName, Place> = { hero: mkPlace(), tr1: mkPlace(), tr2: mkPlace(), tr3: mkPlace(), moped: mkPlace(), ghost: mkPlace(), field: mkPlace() };
    const slotEls = SLOT_NAMES.map((n) => ({
      name: n,
      root: layer ? asEl(layer.querySelector('[data-slot="' + n + '"]')) : null,
      tint: layer ? asEl(layer.querySelector('[data-tint="' + n + '"]')) : null,
      shown: false, sig: "", mask: "", tf: -1,
    }));
    for (const s of slotEls) {
      if (s.name === "hero" && s.tint) {
        const tm = "linear-gradient(to bottom, rgba(0,0,0,0) 55%, #000 57%)";
        s.tint.style.setProperty("mask-image", tm);
        s.tint.style.setProperty("-webkit-mask-image", tm);
      }
    }
    const ownDone: Record<string, boolean> = {};
    const ownBad: Record<string, boolean> = {};
    const probeOwn = (): void => {
      if (!layer) return;
      for (const src0 of OWN_SRC) {
        if (ownDone[src0] || ownBad[src0]) continue;
        const kit = layer.querySelector('[data-kit="' + src0 + '"]');
        if (!kit) continue;
        const imgs = kit.querySelectorAll("img");
        let url = "";
        for (let q = 0; q < imgs.length; q++) {
          const im = imgs[q];
          if (im instanceof HTMLImageElement && im.complete && im.naturalWidth >= 120) { url = im.currentSrc || im.src; break; }
        }
        if (!url) continue;
        ownDone[src0] = true;
        for (const n of SLOT_NAMES) {
          if (SLOT_ASSET[n] !== SLOT_ASSET[src0]) continue;
          for (const key of [n, n + "t"]) {
            const own = layer.querySelector('[data-own="' + key + '"]');
            const kitEl = asEl(layer.querySelector('[data-kit="' + key + '"]'));
            if (!(own instanceof HTMLImageElement)) continue;
            own.onerror = (): void => {
              ownBad[src0] = true;
              ownDone[src0] = false;
              own.style.display = "none";
              if (kitEl) kitEl.style.visibility = "visible";
            };
            own.src = url;
            own.style.display = "block";
            if (kitEl) kitEl.style.visibility = "hidden";
          }
        }
      }
    };
    const probeTimer = window.setInterval(probeOwn, 250);
    const put = (n: SlotName, x: number, y: number, w: number, h: number, rot: number, alpha: number, tier: number, mask: boolean, flip?: boolean): void => {
      const p = places[n];
      p.on = true; p.x = x + shx; p.y = y + shy; p.w = w; p.h = h; p.rot = rot; p.alpha = alpha; p.tier = tier; p.mask = mask; p.flip = !!flip;
    };
    let frontOn = true;
    const front = (fn: () => void, alpha: number, always?: boolean): void => {
      if (!frontOn && !always) return;
      const m = c;
      c = cf;
      c.save();
      c.globalAlpha = alpha;
      fn();
      c.restore();
      c = m;
    };
    const applyPlaces = (vis: boolean): void => {
      for (const s of slotEls) {
        const root = s.root;
        if (!root) continue;
        const p = places[s.name];
        if (!vis || !p.on) {
          if (s.shown) { root.style.opacity = "0"; s.shown = false; }
          continue;
        }
        s.shown = true;
        root.style.opacity = String(p.alpha);
        const sig = Math.round(p.w) + "x" + Math.round(p.h);
        if (sig !== s.sig) { root.style.width = Math.round(p.w) + "px"; root.style.height = Math.round(p.h) + "px"; s.sig = sig; }
        root.style.transform = "translate3d(" + (p.x - p.w / 2).toFixed(1) + "px," + (p.y - p.h).toFixed(1) + "px,0) rotate(" + p.rot.toFixed(3) + "rad)" + (p.flip ? " scaleX(-1)" : "");
        const mk = p.mask ? "linear-gradient(to bottom, #000 50%, rgba(0,0,0,0) 64%)" : "none";
        if (mk !== s.mask) { root.style.setProperty("mask-image", mk); root.style.setProperty("-webkit-mask-image", mk); s.mask = mk; }
        const t = s.tint;
        if (t) {
          const want = p.tier > 0 && !p.mask ? p.tier : 0;
          if (want !== s.tf) { s.tf = want; t.style.opacity = want > 0 ? "1" : "0"; t.style.filter = want > 0 ? TIER_FILTER[want] : "none"; }
        }
        const gl = p.tier >= 3 && !p.mask ? "drop-shadow(0 0 9px rgba(255,205,60,0.85))" : "none";
        if (root.style.filter !== gl && !(gl === "none" && root.style.filter === "")) root.style.filter = gl;
      }
    };

    const resize = (): void => {
      const avail = Math.max(240, Math.min(wrap.clientWidth || 480, 480));
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      if (avail === lastCssW && dpr === rootDpr) return;
      lastCssW = avail;
      rootDpr = dpr;
      canvas.style.width = avail + "px";
      canvas.style.height = Math.round((avail * H) / W) + "px";
      canvas.width = Math.round(avail * dpr);
      canvas.height = Math.round(((avail * H) / W) * dpr);
      if (fxEl) {
        fxEl.style.width = canvas.style.width;
        fxEl.style.height = canvas.style.height;
        fxEl.width = canvas.width;
        fxEl.height = canvas.height;
      }
      if (layer) layer.style.transform = "scale(" + (avail / W).toFixed(4) + ")";
    };

    const onKey = (e: KeyboardEvent, down: boolean): void => {
      const S = stateRef.current;
      const focused = document.activeElement === wrap || wrap.contains(document.activeElement);
      const k = e.key;
      const kk = keysRef.current;
      let used = true;
      if (k === "ArrowLeft" || k === "a" || k === "A") kk.left = down;
      else if (k === "ArrowRight" || k === "d" || k === "D") kk.right = down;
      else if (k === "ArrowUp" || k === "w" || k === "W") kk.gas = down;
      else if (k === "ArrowDown" || k === "s" || k === "S") kk.brake = down;
      else if (k === "Shift" || k === "k" || k === "K" || k === "x" || k === "X") kk.mow = down;
      else if (k === " " || k === "Spacebar" || k === "Enter") {
        if (down && !e.repeat) {
          if (S.phase === "playing") jumpQ.current = true;
          else if (S.phase === "start" || (S.phase === "over" && S.overT > 0.7)) startGame();
        }
      } else if ((k === "p" || k === "P") && down && !e.repeat) {
        if (S.phase === "playing") S.paused = !S.paused;
      } else used = false;
      const rc = canvas.getBoundingClientRect();
      const inView = rc.bottom > 0 && rc.top < window.innerHeight;
      if (used && (S.phase === "playing" || focused || inView)) e.preventDefault();
    };
    const kd = (e: KeyboardEvent): void => onKey(e, true);
    const ku = (e: KeyboardEvent): void => onKey(e, false);
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);

    let pid = -1;
    let sx = 0;
    let slx = 0;
    let st = 0;
    let moved = false;
    const cssToLog = (): number => W / Math.max(1, canvas.getBoundingClientRect().width);
    const pd = (e: globalThis.PointerEvent): void => {
      pid = e.pointerId;
      try { canvas.setPointerCapture(e.pointerId); } catch (er) { /* brak przechwycenia */ }
      sx = e.clientX;
      slx = stateRef.current.lx;
      st = performance.now();
      moved = false;
      wrap.focus();
      const Sf = stateRef.current;
      if (Sf.stage === "field" && Sf.field) {
        const rc = canvas.getBoundingClientRect();
        Sf.field.tx = (e.clientX - rc.left) * (W / rc.width);
        Sf.field.ty = (e.clientY - rc.top) * (H / rc.height);
      }
    };
    const pm = (e: globalThis.PointerEvent): void => {
      if (e.pointerId !== pid) return;
      const S = stateRef.current;
      if (S.stage === "field" && S.field) {
        const rc = canvas.getBoundingClientRect();
        S.field.tx = (e.clientX - rc.left) * (W / rc.width);
        S.field.ty = (e.clientY - rc.top) * (H / rc.height);
        return;
      }
      const dx = (e.clientX - sx) * cssToLog();
      if (Math.abs(dx) > 8) moved = true;
      if (moved && S.phase === "playing") S.drag = clamp(slx + dx / 212, -1.4, 1.4);
    };
    const pu = (e: globalThis.PointerEvent): void => {
      if (e.pointerId !== pid) return;
      pid = -1;
      const S = stateRef.current;
      S.drag = null;
      if (S.field) { S.field.tx = null; S.field.ty = null; }
      if (!moved && performance.now() - st < 450) {
        if (S.phase === "playing") jumpQ.current = true;
        else if (S.phase === "start" || (S.phase === "over" && S.overT > 0.7)) startGame();
      }
    };
    canvas.addEventListener("pointerdown", pd);
    canvas.addEventListener("pointermove", pm);
    canvas.addEventListener("pointerup", pu);
    canvas.addEventListener("pointercancel", pu);

    const addPart = (S: State, x: number, y: number, vx: number, vy: number, g: number, life: number, col: string, r: number): void => {
      if (S.parts.length > 260) return;
      S.parts.push({ x, y, vx, vy, g, life, max: life, col, r });
    };
    const burst = (S: State, x: number, y: number, n: number, col: string, spd: number): void => {
      for (let i = 0; i < n; i++) addPart(S, x, y, (Math.random() - 0.5) * spd, -Math.random() * spd * 0.8, 260, 0.5 + Math.random() * 0.5, col, 2 + Math.random() * 3);
    };

    const pickHaz = (lvl: number): string => {
      const pool: Array<[string, number]> = [["puddle", 3], ["pothole", 2], ["mole", 2], ["hen", 2], ["goose", lvl >= 1 ? 1.6 : 0.2], ["log", 1.4 + lvl * 0.3], ["boulder", 1 + lvl * 0.7], ["tractor", 0.9 + lvl * 0.4]];
      let tot = 0;
      for (const e of pool) tot += e[1];
      let r = Math.random() * tot;
      for (const e of pool) { r -= e[1]; if (r <= 0) return e[0]; }
      return "puddle";
    };
    const addObj = (S: State, k: string, z: number, lx: number): void => {
      const o: Obj = { k, z, lx, vx: 0, vz: 0, hit: false, done: false, gone: false, t: 0, s: Math.random() };
      if (k === "tractor") o.vz = 6 + Math.random() * 3;
      if (k === "hen" || k === "goose") o.vx = (Math.random() < 0.5 ? -1 : 1) * (0.45 + Math.random() * 0.45);
      S.objs.push(o);
    };
    const spawnRow = (S: State): void => {
      const lvl = S.lvl;
      const z = S.nextRowZ;
      const order = [0, 1, 2].sort(() => Math.random() - 0.5);
      const nHaz = 1 + (Math.random() < 0.28 + 0.1 * lvl ? 1 : 0);
      for (let i = 0; i < nHaz; i++) addObj(S, pickHaz(lvl), z + i * 3, LANES[order[i]] + (Math.random() - 0.5) * 0.16);
      const free = LANES[order[nHaz]];
      if (Math.random() < 0.5) addObj(S, "weed", z + 5, free + (Math.random() - 0.5) * 0.2);
      if (Math.random() < 0.12) addObj(S, Math.random() < 0.5 ? "carrot" : "shoe", z + 7, free);
      S.nextRowZ = z + Math.max(15, 27 - lvl * 3.5 + Math.random() * 12);
    };

    const crash = (S: State, o: Obj, px: number): void => {
      const au = audioRef.current;
      if (S.inv > 0) return;
      S.lives -= 1;
      S.inv = 1.9;
      S.v *= 0.3;
      S.shake = 0.6;
      burst(S, px, H - 70, 18, "#d8c9a8", 300);
      S.flts.push({ text: "BUM!", x: px, y: H - 190, life: 1.1, col: "#ff6b4a" });
      if (au) au.crash();
      if (S.lives <= 0) endGame(S, "Rozbity!");
      void o;
    };
    const endGame = (S: State, reason: string): void => {
      if (S.phase !== "playing") return;
      S.phase = "over";
      S.overT = 0;
      S.mowing = false;
      S.drag = null;
      const score = Math.round(S.score);
      const pct = S.field ? Math.round((S.field.count * 100) / (FCOLS * FROWS)) : 0;
      const res = propsRef.current.onOver({ score, dist: Math.round(S.dist), mowed: S.mowed, dodged: S.dodged, pct });
      S.summary = { score, dist: Math.round(S.dist), mowed: S.mowed, dodged: S.dodged, reason, rank: res.rank, best: res.best, tier: TIERS[S.tier].name, pct, field: !!S.field };
      S.bestScore = Math.max(S.bestScore, score);
      if (audioRef.current) { audioRef.current.setBuzz(false); audioRef.current.over(); }
      propsRef.current.onPhase("over");
    };

    const geo = (S: State, p: number): { rh: number; cx: number } => ({ rh: W * (0.02 + 0.44 * p), cx: W / 2 + S.curve * 0.45 * W * (1 - p) * (1 - p) });
    const horizon = (S: State): number => 205 + 9 * Math.sin(S.dist / 90);

    const startField = (S: State): void => {
      S.stage = "field";
      S.field = makeField();
      S.v = 0;
      S.objs = [];
      S.parts = [];
      S.flts = [];
      S.mowing = false;
      S.wipe = 1;
      S.banner = 0;
      S.swapBanner = 0;
      if (audioRef.current) audioRef.current.setEngine(0, false);
      propsRef.current.onPhase("field");
    };
    const updateField = (S: State, dt: number): void => {
      const f = S.field;
      if (!f) return;
      const au = audioRef.current;
      if (S.wipe > 0) S.wipe = Math.max(0, S.wipe - dt / 0.7);
      if (S.paused) { if (au) au.setBuzz(false); return; }
      const kk = keysRef.current;
      const tt = touchRef.current;
      const mx = (kk.right || tt.right ? 1 : 0) - (kk.left || tt.left ? 1 : 0);
      const my = (kk.brake || tt.brake ? 1 : 0) - (kk.gas || tt.gas ? 1 : 0);
      const HD = 36;
      let moving = false;
      if (f.tx !== null && f.ty !== null) {
        const gx = f.tx - f.dir * HD;
        const gy = f.ty + 11;
        const dx = gx - f.px;
        const dy = gy - f.py;
        const dd = Math.hypot(dx, dy);
        if (Math.abs(f.tx - (f.px + f.dir * HD)) > 16) f.dir = f.tx > f.px ? 1 : -1;
        if (dd > 2) { const stp = Math.min(dd, 280 * dt); f.px += (dx / dd) * stp; f.py += (dy / dd) * stp; moving = true; }
      } else if (mx !== 0 || my !== 0) {
        const nn = Math.hypot(mx, my);
        f.px += (mx / nn) * 190 * dt;
        f.py += (my / nn) * 190 * dt;
        if (mx !== 0) f.dir = mx;
        moving = true;
      }
      f.moving = moving;
      f.px = clamp(f.px, 30, W - 30);
      f.py = clamp(f.py, FY0 + 10, FY0 + FROWS * FCELL + 40);
      f.t = Math.max(0, f.t - dt);
      f.intro = Math.max(0, f.intro - dt);
      const hx = f.px + f.dir * HD;
      const hy = f.py - 10;
      const R = 32;
      const i0 = Math.max(0, Math.floor((hx - R - FX0) / FCELL));
      const i1 = Math.min(FCOLS - 1, Math.floor((hx + R - FX0) / FCELL));
      const j0 = Math.max(0, Math.floor((hy - R - FY0) / FCELL));
      const j1 = Math.min(FROWS - 1, Math.floor((hy + R - FY0) / FCELL));
      let got = 0;
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          const idx = j * FCOLS + i;
          if (f.cut[idx] === 1) continue;
          const ccx = FX0 + (i + 0.5) * FCELL;
          const ccy = FY0 + (j + 0.75) * FCELL;
          if (Math.hypot(ccx - hx, ccy - hy) < R) {
            f.cut[idx] = 1;
            f.count += 1;
            got += 1;
            S.score += 10;
            if (S.parts.length < 200) {
              addPart(S, ccx, ccy - 8, (Math.random() - 0.5) * 140, -40 - Math.random() * 90, 260, 0.6, Math.random() < 0.5 ? "#7dd34a" : "#d8f08a", 2 + Math.random() * 2.5);
              addPart(S, ccx, ccy - 8, (Math.random() - 0.5) * 140, -30 - Math.random() * 80, 260, 0.5, "#4d9a2e", 2 + Math.random() * 2);
            }
          }
        }
      }
      if (got > 0 && au && Math.random() < 0.35) au.cut();
      const total = FCOLS * FROWS;
      const pct = f.count / total;
      if (pct >= 0.6 && !f.ms60) { f.ms60 = true; S.score += 300; S.flts.push({ text: "+300 premia 60%!", x: W / 2, y: 150, life: 1.6, col: "#ffe27a" }); if (au) au.pickup(false); }
      if (pct >= 0.8 && !f.ms80) { f.ms80 = true; S.score += 500; S.flts.push({ text: "+500 premia 80%!", x: W / 2, y: 150, life: 1.6, col: "#ffe27a" }); if (au) au.pickup(false); }
      if (pct >= 1 && !f.ms100) { f.ms100 = true; S.score += 1000; S.flts.push({ text: "+1000 premia 100%!", x: W / 2, y: 150, life: 1.8, col: "#b8ff7a" }); if (au) au.pickup(true); }
      if (Math.random() < 0.7) addPart(S, hx + (Math.random() - 0.5) * 20, hy + 2, (Math.random() - 0.5) * 120, -20 - Math.random() * 60, 240, 0.35, Math.random() < 0.5 ? "#9be25c" : "#e6f2b0", 1.5 + Math.random() * 2);
      if (au) { au.setBuzz(true); au.setEngine(0, false); }
      if (f.t <= 5 && Math.ceil(f.t) !== f.lastBeep && f.t > 0) { f.lastBeep = Math.ceil(f.t); if (au) au.beep(f.t <= 1); }
      if (f.count >= total || f.t <= 0) {
        if (f.count >= total) S.score += Math.round(f.t * 50);
        endGame(S, f.count >= total ? "Haszczowisko skoszone!" : "Koniec czasu!");
      }
    };
    const update = (S: State, dt: number): void => {
      S.t += dt;
      const target = PALS[Math.min(3, S.lvl)];
      S.pal = mixPal(S.pal, target, Math.min(1, dt * 0.9));
      S.shake = Math.max(0, S.shake - dt);
      const au = audioRef.current;
      S.flash = Math.max(0, S.flash - dt);
      S.swapBanner = Math.max(0, S.swapBanner - dt);
      if (S.ghost) { S.ghost.t += dt; if (S.ghost.t > 1.5) S.ghost = null; }
      if (S.phase === "playing" && S.stage === "field") { updateField(S, dt); stepFx(S, dt); return; }
      if (S.phase === "start") {
        S.dist += 7 * dt;
        S.curve += (curveAt(S.dist + 25) - S.curve) * Math.min(1, dt * 2);
        S.bgx -= S.curve * 18 * dt;
        S.lx = Math.sin(S.t * 0.7) * 0.4;
        if (au) { au.setEngine(20, false); au.setBuzz(false); }
        return;
      }
      if (S.phase === "over") {
        S.overT += dt;
        S.v = Math.max(0, S.v - 60 * dt);
        S.dist += (S.v / 3.6) * dt;
        if (au) au.setEngine(S.v, false);
      } else {
        if (S.paused) { if (au) { au.setEngine(0, false); au.setBuzz(false); } return; }
        const kk = keysRef.current;
        const tt = touchRef.current;
        const left = kk.left || tt.left;
        const right = kk.right || tt.right;
        const gas = kk.gas || tt.gas;
        const brake = kk.brake || tt.brake;
        const mow = kk.mow || tt.mow;
        if (tt.jump) { tt.jump = false; jumpQ.current = true; }
        S.gasOn = gas;
        S.rt += dt;
        if (S.stage === "ride") {
          if (!S.swap && S.tier === 0 && S.rt >= SWAP_AT - 1.5) {
            S.swap = { t: 0, jt: -1, side: S.lx > 0.15 ? -1 : 1, lx0: S.lx, lx1: S.lx, to: 3 };
            S.swapBanner = 3.2;
            S.swapName = TIERS[3].name;
            S.flash = 0.3;
            if (au) au.swapIn();
          }
          if (S.rt >= RIDE_SECONDS && !S.swap) {
            S.stage = "stop";
            S.stopT = 0;
            S.dm = -1;
            S.wipe = -1;
            S.inv = 999;
            S.objs = S.objs.filter((o: Obj) => o.z - S.dist < 3);
          }
        }
        const stopping = S.stage === "stop";
        const sw = S.swap;
        if (sw) {
          sw.t += dt;
          if (sw.jt < 0) {
            sw.lx1 = clamp(S.lx + sw.side * 0.4, -1.35, 1.35);
            if (sw.t >= 1.5) {
              sw.jt = 0;
              sw.lx0 = S.lx;
              S.inv = Math.max(S.inv, 3);
              S.flash = 0.4;
              S.ghost = { t: 0, lx: S.lx, tier: S.tier };
              S.jumpT = 0;
              if (au) au.fanfare();
            }
          } else {
            sw.jt += dt;
            const uu = clamp(sw.jt / 0.75, 0, 1);
            const ee = uu * uu * (3 - 2 * uu);
            S.lx = sw.lx0 + (sw.lx1 - sw.lx0) * ee;
            S.lvx = 0;
            if (sw.jt >= 0.75) {
              S.tier = sw.to;
              S.swap = null;
              S.inv = Math.max(S.inv, 2.2);
              S.flash = 0.45;
              S.swapBanner = 2.8;
              S.swapName = TIERS[S.tier].name;
              S.fuel = Math.min(100, S.fuel + 15);
              S.flts.push({ text: "x" + TIERS[S.tier].mult + " punkty", x: W / 2, y: 260, life: 1.6, col: "#ffe27a" });
              if (au) au.swapIn();
            }
          }
        }
        const locked = !!S.swap && S.swap.jt >= 0;
        const nl = levelFor(S.dist);
        if (nl !== S.lvl) {
          S.lvl = nl;
          S.banner = 3.2;
          S.score += 200;
          S.fuel = Math.min(100, S.fuel + 20);
          S.flts.push({ text: "+200 poziom!", x: W / 2, y: 250, life: 1.6, col: "#ffe27a" });
          if (au) au.level();
        }
        const tr = TIERS[S.tier];
        const lvMax = LEVELS[S.lvl].max * tr.vmul;
        const turbo = S.turbo > 0;
        const cruise = lvMax * 0.55;
        let tv = brake ? 22 : gas || turbo ? lvMax * (turbo ? (S.tier >= 3 ? 1.45 : 1.3) : 1) : cruise;
        const off = Math.abs(S.lx) > 1.12;
        if (off) tv = Math.min(tv, lvMax * 0.45);
        if (S.fuel <= 0 || stopping) tv = 0;
        const rate = stopping ? 16 : brake ? 70 : tv > S.v ? (turbo ? 60 : 26) : 10;
        S.v += clamp(tv - S.v, -rate * dt, rate * dt);
        S.mowing = mow && S.fuel > 0;
        S.fuel = Math.max(0, S.fuel - dt * (1.7 + (gas ? 0.7 : 0) + (S.mowing ? 1.8 : 0)) * tr.fuel * (stopping ? 0 : 1));
        if (S.fuel <= 0 && S.v < 4 && !stopping) endGame(S, "Koniec mieszanki!");
        const dir = locked || stopping ? 0 : (right ? 1 : 0) - (left ? 1 : 0);
        const steer = 2.3 * (0.55 + 0.45 * Math.min(1, S.v / 60));
        if (locked) {
          S.lvx = 0;
        } else if (stopping) {
          S.lx += (0.72 - S.lx) * Math.min(1, dt * 1.6);
          S.lvx = 0;
        } else if (S.drag !== null) {
          const nx = S.lx + (S.drag - S.lx) * Math.min(1, dt * 12);
          S.lvx = (nx - S.lx) / Math.max(dt, 0.001);
          S.lx = nx;
        } else {
          S.lvx += (dir * steer - S.lvx) * Math.min(1, dt * 9);
          S.lx += S.lvx * dt;
        }
        if (!locked && !stopping) S.lx -= S.curve * (S.v / 110) * 0.9 * dt;
        S.lx = clamp(S.lx, -1.45, 1.45);
        S.curve += (curveAt(S.dist + 25) - S.curve) * Math.min(1, dt * 2.5);
        if (stopping) {
          S.stopT += dt;
          if (S.dm < 0 && ((S.v < 1.5 && S.stopT > 2) || S.stopT > 8)) { S.dm = 0; S.flash = 0.25; if (au) au.neigh(); }
          if (S.dm >= 0) { S.dm += dt; if (S.dm > 1.1 && S.wipe < 0) S.wipe = 0; }
          if (S.wipe >= 0) { S.wipe += dt / 0.7; if (S.wipe >= 1) startField(S); }
        }
        const ms = S.v / 3.6;
        S.dist += ms * dt;
        S.bgx -= S.curve * S.v * dt * 0.12;
        gain(S, S.v * dt * 0.15);
        S.inv = Math.max(0, S.inv - dt);
        S.turbo = Math.max(0, S.turbo - dt);
        S.mud = Math.max(0, S.mud - dt);
        S.banner = Math.max(0, S.banner - dt);
        S.hornT = Math.max(0, S.hornT - dt);
        if (jumpQ.current) {
          jumpQ.current = false;
          if (S.jumpT <= 0 && !locked && !stopping) {
            S.jumpT = 0.0001;
            S.hornT = 0.8;
            if (au) au.neigh();
          }
        }
        if (S.jumpT > 0) { S.jumpT += dt; if (S.jumpT > jumpDur(S)) S.jumpT = 0; }
        const jumpH = jumpOf(S);
        while (S.stage === "ride" && S.nextRowZ < S.dist + 125) spawnRow(S);
        while (S.stage === "ride" && S.nextCanZ < S.dist + 125) {
          addObj(S, "can", S.nextCanZ, LANES[Math.floor(Math.random() * 3)] + (Math.random() - 0.5) * 0.2);
          S.nextCanZ += 170 + Math.random() * 80;
        }
        while (S.stage === "ride" && S.nextWeedZ < S.dist + 125) {
          const side = Math.random() < 0.4;
          const base = side ? (Math.random() < 0.5 ? -1 : 1) * (1.15 + Math.random() * 0.25) : (Math.random() - 0.5) * 2.1;
          const n = 1 + Math.floor(Math.random() * 3);
          for (let i = 0; i < n; i++) addObj(S, "weed", S.nextWeedZ + i * 2.2, base + (Math.random() - 0.5) * 0.25);
          S.nextWeedZ += 11 + Math.random() * 14;
        }
        const pp = 0.955;
        const pg = geo(S, pp);
        const px = pg.cx + S.lx * pg.rh;
        for (const o of S.objs) {
          if (o.gone) continue;
          o.z += o.vz * dt;
          o.t += dt;
          const d = o.z - S.dist;
          if (o.k === "hen" || o.k === "goose") {
            const near = S.hornT > 0 ? 70 : 46;
            if (d < near && !o.hit) { o.lx += o.vx * (S.hornT > 0 ? 2 : 1) * dt; if (Math.abs(o.lx) > 1.7) o.vx = -o.vx; }
          }
          const df = DEF[o.k];
          if (!df) continue;
          if (d < -0.4 && !o.done) {
            o.done = true;
            if (df.kind === "haz" && !o.hit) {
              S.dodged += 1;
              gain(S, 20);
            }
          }
          if (d < -6) o.gone = true;
          if (o.hit || o.done || d > 1.1) continue;
          const dx = Math.abs(o.lx - S.lx);
          if (df.kind === "haz") {
            if (dx < df.hw + 0.14) {
              if (df.low && jumpH > 0.3) continue;
              o.hit = true;
              if (o.k === "puddle") { S.v *= TIERS[S.tier].mud; S.mud = 1.3; if (au) au.splash(); burst(S, px, H - 50, 14, "#7d5a34", 260); S.flts.push({ text: "BŁOTO!", x: px, y: H - 180, life: 0.9, col: "#e0b27a" }); }
              else if (o.k === "mole") { S.v *= 0.55; S.shake = 0.3; if (au) au.bump(); S.flts.push({ text: "kret!", x: px, y: H - 180, life: 0.9, col: "#e0b27a" }); }
              else if (o.k === "hen" || o.k === "goose") { S.v *= 0.65; S.score = Math.max(0, S.score - 50); S.shake = 0.25; o.gone = true; burst(S, px, H - 90, 16, "#ffffff", 320); if (au) au.bump(); S.flts.push({ text: o.k === "hen" ? "KO-KO-KO!" : "GĘ-GĘ!", x: px, y: H - 190, life: 1, col: "#fff" }); }
              else crash(S, o, px);
            }
          } else if (df.kind === "pick") {
            if (dx < df.hw + 0.14) {
              o.hit = true;
              o.gone = true;
              if (o.k === "can") {
                S.fuel = Math.min(100, S.fuel + 40);
                S.turbo = 2.6;
                gain(S, 50);
                S.flts.push({ text: "+50 mieszanka, TURBO!", x: px, y: H - 200, life: 1.3, col: "#ffd35a" });
                if (au) au.pickup(false);
              } else {
                gain(S, 150);
                S.flts.push({ text: "+150", x: px, y: H - 200, life: 1.2, col: "#ffe27a" });
                if (au) au.pickup(true);
              }
              burst(S, px, H - 100, 14, "#ffd23a", 280);
            }
          } else if (df.kind === "weed") {
            if (dx < (S.mowing ? 0.5 : 0.2)) {
              o.hit = true;
              o.gone = true;
              S.mowed += 1;
              gain(S, S.mowing ? 35 : 25);
              S.flts.push({ text: S.mowing ? "+35" : "+25", x: px + (o.lx - S.lx) * 90, y: H - 150, life: 0.8, col: "#b8ff7a" });
              burst(S, px - 24, H - 90, 10, "#6bb83a", 220);
              if (au) au.cut();
            }
          }
        }
        S.objs = S.objs.filter((o: Obj) => !o.gone);
        if (S.phase === "playing") {
          S.dustT -= dt;
          while (S.dustT <= 0) {
            S.dustT += 0.04;
            if (S.v > 8) addPart(S, px + (Math.random() - 0.5) * 20, H - 16, (Math.random() - 0.5) * 60 - S.lvx * 18, -10 - Math.random() * 30, -20, 0.55, off ? "rgba(90,150,60,0.7)" : css(S.pal.roadA, 1.05, 0.55), 5 + Math.random() * 6 + S.v / 40);
          }
          S.smokeT -= dt;
          while (S.smokeT <= 0) {
            S.smokeT += gas ? 0.05 : 0.11;
            addPart(S, px - 18 + (Math.random() - 0.5) * 4, H - 34 - jumpH * 55, -20 - Math.random() * 20, -20 - Math.random() * 20, -30, 0.7, "rgba(190,190,200,0.5)", 3 + Math.random() * 4);
          }
          if (S.tier >= 1 && (gas || S.turbo > 0) && Math.random() < 0.6) {
            const sww = 182 * HERO_R;
            const exx = px + SPR_EX.x * sww;
            const eyy = H - 14 - jumpH * 58 * TIERS[S.tier].jump + SPR_EX.y * 182;
            const cols = S.tier >= 3 ? ["#4fb6ff", "#ff9a2a"] : ["#ffb02a", "#ffe27a"];
            addPart(S, exx, eyy, -40 - Math.random() * 60, 20 + Math.random() * 60, 300, 0.45, cols[Math.random() < 0.5 ? 0 : 1], 2 + Math.random() * 2);
            if (S.tier >= 2) addPart(S, px - SPR_EX.x * sww * 0.52, eyy, 40 + Math.random() * 60, 20 + Math.random() * 60, 300, 0.45, cols[Math.random() < 0.5 ? 0 : 1], 2 + Math.random() * 2);
          }
          if (S.mowing) addPart(S, px - 28 + Math.random() * 6, H - 78 - jumpH * 55, -50 - Math.random() * 60, -30 - Math.random() * 40, 200, 0.4, Math.random() < 0.5 ? "#7dd34a" : "#e6e6a0", 2 + Math.random() * 2);
          if (au) { au.setEngine(S.v, true, S.tier); au.setBuzz(S.mowing); }
        }
      }
      stepFx(S, dt);
    };

    const drawSprite = (S: State, px: number, jumpH: number, steerLean: number): void => {
      const sh = 182;
      const sw = sh * HERO_R;
      const by = H - 14 - jumpH * 58 * TIERS[S.tier].jump;
      ell(c, px, H - 14, 34 - jumpH * 8, 7, "rgba(0,0,0," + (0.32 - jumpH * 0.15).toFixed(2) + ")");
      const blink = S.inv > 0 && Math.floor(S.t * 14) % 2 === 0;
      const al = blink ? 0.35 : 1;
      const bump = S.phase === "playing" && S.jumpT <= 0 ? Math.sin(S.t * 38) * (0.4 + S.v / 110) : 0;
      c.save();
      c.translate(px, by + bump);
      c.rotate(steerLean);
      tierBack(c, S.tier, S, sw, sh);
      c.restore();
      put("hero", px, by + bump, sw, sh, steerLean, al, S.tier, false);
      front(() => {
        c.translate(px, by + bump);
        c.rotate(steerLean);
        tierFront(c, S.tier, S, SPR_EX, sw, sh, S.gasOn || S.turbo > 0);
      }, al);
    };

    const drawMoped = (x: number, yb: number, h: number, tier: number, S: State, alpha: number, hot: boolean, rot: number, slot: SlotName): void => {
      const w = h * MOPED_R;
      c.save();
      c.globalAlpha = alpha;
      c.translate(x, yb);
      c.rotate(rot);
      ell(c, 0, 0, w * 0.55, 6, "rgba(0,0,0,0.28)");
      tierBack(c, tier, S, w, h);
      c.restore();
      put(slot, x, yb, w, h, rot, alpha, tier, false);
      front(() => {
        c.translate(x, yb);
        c.rotate(rot);
        tierFront(c, tier, S, MOP_EX, w, h, hot);
      }, alpha);
    };
    const lxScreen = (S: State, lx: number): number => {
      const pg = geo(S, 0.955);
      return pg.cx + lx * pg.rh;
    };
    const drawSwapMoped = (S: State): void => {
      const sw = S.swap;
      if (!sw) return;
      let lxm = sw.lx1;
      if (sw.jt < 0) {
        const e = clamp(sw.t / 1.0, 0, 1);
        const ease = 1 - (1 - e) * (1 - e);
        lxm = sw.lx1 + sw.side * 1.4 * (1 - ease);
      }
      drawMoped(lxScreen(S, lxm), H - 14, 108, sw.to, S, 1, true, 0, "moped");
    };
    const drawGhost = (S: State): void => {
      const g = S.ghost;
      if (!g) return;
      const u = g.t / 1.5;
      const x = lxScreen(S, g.lx) * (1 + 0.0 * u);
      const y = H - 14 + Math.pow(u, 1.7) * 300;
      const alpha = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3;
      drawMoped(x, y, 108 * (1 + u * 0.9), g.tier, S, clamp(alpha, 0, 1), false, 0.45 * u * (g.lx > 0 ? 1 : -1), "ghost");
    };
    const TRAIL: SlotName[] = ["tr1", "tr2", "tr3"];
    const drawPlayer = (S: State, px: number, jumpH: number, lean: number): void => {
      const sh = 182;
      const sw = sh * HERO_R;
      const jmp = TIERS[S.tier].jump;
      const by = H - 14 - jumpH * 58 * jmp;
      const sws = S.swap;
      if (sws && sws.jt >= 0) {
        const u = clamp(sws.jt / 0.75, 0, 1);
        const arc = Math.sin(Math.PI * u) * 150;
        ell(c, px, H - 14, 24, 6, "rgba(0,0,0,0.22)");
        for (let k = 1; k <= 3; k++) {
          put(TRAIL[k - 1], px + (lxScreen(S, sws.lx0) - px) * 0.18 * k, by - Math.max(0, arc - 14 * k), sw, sh, 0, 0.16 / k, 0, true);
        }
        put("hero", px, by - arc, sw, sh, lean + Math.sin(Math.PI * u) * 0.28 * sws.side, 1, 0, true);
        return;
      }
      if (S.stage === "stop" && S.dm >= 0) {
        const u = clamp(S.dm / 1.0, 0, 1);
        drawMoped(px, H - 14, 108, S.tier, S, 1, false, 0, "moped");
        put("hero", px - 78 * u, H - 14 - Math.sin(Math.PI * u) * 70, sw, sh, -0.25 * Math.sin(Math.PI * u), 1 - 0.5 * u, 0, true);
        return;
      }
      drawSprite(S, px, jumpH, lean);
    };
    const drawFieldHero = (S: State, f: Field): void => {
      const Hf = 138;
      const wf = Hf * FIELD_R;
      ell(c, f.px, f.py, 30, 7, "rgba(0,0,0,0.3)");
      const bob = Math.sin(S.t * 14) * (f.moving ? 1.8 : 0.6);
      put("field", f.px, f.py + 2 + bob, wf, Hf, 0, 1, 0, false, f.dir < 0);
      const hx = f.px + f.dir * 36;
      const hy = f.py - 10;
      front(() => {
        ell(c, hx, hy, 27, 11, "rgba(236,246,214,0.3)");
        c.strokeStyle = "rgba(255,255,255,0.6)";
        c.lineWidth = 2;
        for (let k = 0; k < 6; k++) {
          const a = S.t * 55 + (k * Math.PI) / 3;
          c.beginPath();
          c.moveTo(hx, hy);
          c.lineTo(hx + Math.cos(a) * 26, hy + Math.sin(a) * 10.5);
          c.stroke();
        }
      }, 1);
    };
    const drawFieldScene = (S: State): void => {
      const f = S.field;
      const sky = c.createLinearGradient(0, 0, 0, 96);
      sky.addColorStop(0, "#6db3ec");
      sky.addColorStop(1, "#d6ecf8");
      c.fillStyle = sky;
      c.fillRect(-20, -20, W + 40, 122);
      for (let i = 0; i < 14; i++) ell(c, i * 38 + hash(i) * 14, 88, 26, 20 + hash(i + 4) * 12, css([60 + hash(i) * 30, 130 + hash(i + 2) * 30, 60]));
      rect(c, -20, 92, W + 40, H, "#5c9b38");
      for (let i = 0; i < 25; i++) rect(c, i * 20 - 4, 84, 4, 14, "#7a5a36");
      rect(c, -20, 88, W + 40, 3, "#8a6a42");
      rect(c, FX0 - 6, FY0 - 6, FCOLS * FCELL + 12, FROWS * FCELL + 12, "#2e4a1c");
      rect(c, FX0, FY0, FCOLS * FCELL, FROWS * FCELL, "#3c6624");
      if (!f) return;
      for (let j = 0; j < FROWS; j++) {
        for (let i = 0; i < FCOLS; i++) {
          if (f.cut[j * FCOLS + i] === 1) rect(c, FX0 + i * FCELL, FY0 + j * FCELL, FCELL + 0.6, FCELL + 0.6, (i + j) % 2 === 0 ? "#a2dc62" : "#94d055");
        }
      }
      const prow = clamp(Math.floor((f.py - FY0) / FCELL), -1, FROWS - 1);
      if (prow < 0) drawFieldHero(S, f);
      for (let j = 0; j < FROWS; j++) {
        for (let i = 0; i < FCOLS; i++) {
          const idx = j * FCOLS + i;
          if (f.cut[idx] === 1) continue;
          drawTuft(c, FX0 + (i + 0.5) * FCELL + (hash(idx * 1.3) - 0.5) * 6, FY0 + (j + 0.95) * FCELL, f.kind[idx], idx * 0.173 + 0.5, S.t);
        }
        if (j === prow) drawFieldHero(S, f);
      }
      drawMoped(66, H - 4, 86, 3, S, 1, false, 0, "moped");
      for (const q of S.parts) {
        c.globalAlpha = clamp(q.life / q.max, 0, 1);
        c.fillStyle = q.col;
        c.beginPath();
        c.arc(q.x, q.y, q.r, 0, Math.PI * 2);
        c.fill();
      }
      c.globalAlpha = 1;
      for (const fl of S.flts) text(c, fl.text, fl.x, fl.y, 20, fl.col, "center", fontRef.current);
    };
    const drawFieldHud = (S: State): void => {
      const f = S.field;
      if (!f) return;
      const font = fontRef.current;
      const total = FCOLS * FROWS;
      const pct = Math.round((f.count * 100) / total);
      rect(c, 0, 0, W, 58, "rgba(20,12,4,0.62)");
      text(c, "POLE", 14, 20, 12, "#ffd9a0", "left", font);
      text(c, pct + "%", 14, 48, 30, pct >= 80 ? "#b8ff7a" : "#fff", "left", font);
      text(c, f.t.toFixed(1) + " s", W / 2, 44, 34, f.t < 5 ? "#ff7a5a" : "#ffffff", "center", font);
      text(c, "PUNKTY", W - 14, 20, 12, "#ffd9a0", "right", font);
      text(c, String(Math.round(S.score)).padStart(6, "0"), W - 14, 48, 24, "#ffe27a", "right", font);
      rect(c, 0, 58, W, 8, "rgba(0,0,0,0.5)");
      rect(c, 0, 58, W * clamp(f.count / total, 0, 1), 8, "#8fdc4a");
      rect(c, W * 0.6 - 1, 58, 2, 8, "#ffe27a");
      rect(c, W * 0.8 - 1, 58, 2, 8, "#ffe27a");
      if (f.intro > 0) {
        c.globalAlpha = clamp(f.intro, 0, 1);
        text(c, "KOSZ!", W / 2, 150, 44, "#ffe27a", "center", font);
        text(c, "Przeciągnij palcem / myszą lub użyj WASD", W / 2, 184, 14, "#ffffff", "center", font);
        c.globalAlpha = 1;
      }
    };
    const renderScene = (S: State): void => {
      const sc = canvas.width / W;
      c.setTransform(sc, 0, 0, sc, 0, 0);
      let ox = 0;
      let oy = 0;
      if (S.shake > 0) { ox = (Math.random() - 0.5) * 12 * Math.min(1, S.shake * 2); oy = (Math.random() - 0.5) * 8 * Math.min(1, S.shake * 2); }
      shx = ox;
      shy = oy;
      if (cf !== c) cf.setTransform(sc, 0, 0, sc, ox * sc, oy * sc);
      c.save();
      c.translate(ox, oy);
      if (S.stage === "field") drawFieldScene(S);
      else {
      const pal = S.pal;
      const hz = horizon(S);
      const g = c.createLinearGradient(0, 0, 0, hz);
      g.addColorStop(0, css(pal.skyTop));
      g.addColorStop(1, css(pal.skyBot));
      c.fillStyle = g;
      c.fillRect(-20, -20, W + 40, hz + 22);
      ell(c, ((W * 0.72 + S.bgx * 0.25) % (W + 160)) , hz - 105, 34, 34, S.lvl === 3 ? "#ffe0a0" : "#fff6c8");
      ell(c, ((W * 0.72 + S.bgx * 0.25) % (W + 160)), hz - 105, 52, 52, "rgba(255,240,180,0.25)");
      for (let i = 0; i < 5; i++) {
        const cxx = ((hash(i + 3) * (W + 300) + S.t * (6 + i * 2) + S.bgx * 0.5) % (W + 300) + (W + 300)) % (W + 300) - 150;
        const cy = 40 + hash(i + 9) * 90;
        const cr = 22 + hash(i + 1) * 20;
        const ca = S.lvl === 3 ? "rgba(255,210,170,0.8)" : "rgba(255,255,255,0.85)";
        ell(c, cxx, cy, cr * 1.8, cr * 0.7, ca);
        ell(c, cxx - cr, cy + 4, cr * 1.1, cr * 0.5, ca);
        ell(c, cxx + cr, cy + 4, cr * 1.2, cr * 0.55, ca);
      }
      for (let layer = 0; layer < 2; layer++) {
        c.fillStyle = css(layer === 0 ? pal.hillFar : pal.hillNear);
        c.beginPath();
        c.moveTo(-10, hz + 2);
        const par = layer === 0 ? 0.5 : 1;
        for (let x = -10; x <= W + 10; x += 10) {
          const xx = x + S.bgx * par;
          const yy = hz - (layer === 0 ? 46 : 22) - Math.sin(xx / (layer === 0 ? 70 : 44) + layer) * (layer === 0 ? 20 : 11) - Math.sin(xx / 23 + layer * 2) * 5;
          c.lineTo(x, yy);
        }
        c.lineTo(W + 10, hz + 2);
        c.closePath();
        c.fill();
      }
      const gA = css(pal.grassA);
      const gB = css(pal.grassB);
      const fA = css(pal.fieldA);
      const fB = css(pal.fieldB);
      const fDark = css(pal.fieldB, 0.82);
      const shc = css(pal.shoulder);
      const rA = css(pal.roadA);
      const rB = css(pal.roadB);
      const rut = css(pal.rut);
      const ridge = css(pal.ridge);
      const step = 2;
      for (let y = Math.floor(hz); y < H; y += step) {
        const p = (y + 1 - hz) / (H - hz);
        if (p < 0.012) continue;
        const dd = CAM / p - CAM;
        const wd = S.dist + dd;
        const s1 = Math.floor(wd / 5) % 2 === 0;
        const s2 = Math.floor(wd / 3) % 2 === 0;
        const rh = W * (0.02 + 0.44 * p);
        const cxp = W / 2 + S.curve * 0.45 * W * (1 - p) * (1 - p);
        c.fillStyle = s1 ? gA : gB;
        c.fillRect(-20, y, W + 40, step + 1);
        const fl = cxp - rh * 1.9;
        const fr = cxp + rh * 1.9;
        c.fillStyle = s2 ? fA : fB;
        if (fl > -20) c.fillRect(-20, y, fl + 20, step + 1);
        if (fr < W + 20) c.fillRect(fr, y, W + 20 - fr, step + 1);
        if (p > 0.1) {
          c.fillStyle = fDark;
          const bw = Math.max(1, rh * 0.1);
          for (let j = 0; j < 5; j++) {
            const lxj = 2.25 + j * 0.85;
            c.fillRect(cxp - lxj * rh - bw / 2, y, bw, step + 1);
            c.fillRect(cxp + lxj * rh - bw / 2, y, bw, step + 1);
          }
        }
        c.fillStyle = shc;
        c.fillRect(cxp - rh * 1.28, y, rh * 2.56, step + 1);
        c.fillStyle = s2 ? rA : rB;
        c.fillRect(cxp - rh, y, rh * 2, step + 1);
        c.fillStyle = rut;
        c.fillRect(cxp - rh * 0.78, y, rh * 0.44, step + 1);
        c.fillRect(cxp + rh * 0.34, y, rh * 0.44, step + 1);
        c.fillStyle = ridge;
        c.fillRect(cxp - rh * 0.09, y, rh * 0.18, step + 1);
      }
      const fog = c.createLinearGradient(0, hz - 6, 0, hz + 70);
      fog.addColorStop(0, css(pal.skyBot, 1, 0.9));
      fog.addColorStop(1, css(pal.skyBot, 1, 0));
      c.fillStyle = fog;
      c.fillRect(-20, hz - 6, W + 40, 76);

      const toScr = (z: number, lx: number): { x: number; y: number; p: number } => {
        const d = z - S.dist;
        const p = CAM / (d + CAM);
        const gg = geo(S, p);
        return { x: gg.cx + lx * gg.rh, y: hz + (H - hz) * p, p };
      };
      if (S.lvl !== 2) {
        c.lineCap = "butt";
        const k0 = Math.floor(S.dist / 6);
        for (let side = -1; side <= 1; side += 2) {
          for (let k = k0 + 20; k >= k0; k--) {
            const a = toScr(k * 6, side * 1.4);
            const b = toScr(k * 6 + 6, side * 1.4);
            if (a.p > 1.4) continue;
            c.strokeStyle = "rgba(92,66,40,0.95)";
            c.lineWidth = Math.max(1, 3.2 * a.p);
            c.beginPath();
            c.moveTo(a.x, a.y - 22 * a.p); c.lineTo(b.x, b.y - 22 * b.p);
            c.moveTo(a.x, a.y - 44 * a.p); c.lineTo(b.x, b.y - 44 * b.p);
            c.stroke();
            c.fillStyle = "#5c4228";
            c.fillRect(a.x - 3 * a.p, a.y - 52 * a.p, Math.max(1.5, 6 * a.p), 52 * a.p);
          }
        }
      }
      interface Item { z: number; fn: () => void; }
      const items: Item[] = [];
      const kd0 = Math.floor(S.dist / 8);
      for (let kk = kd0 + 17; kk >= kd0 - 1; kk--) {
        for (let side = -1; side <= 1; side += 2) {
          const seed = kk * 2 + (side > 0 ? 1 : 0);
          const r = hash(seed);
          const z = kk * 8 + hash(seed + 50) * 4;
          const lv = levelFor(z);
          let kind = "";
          if (lv === 0) kind = r < 0.3 ? "tree" : r < 0.45 ? "bush" : r < 0.55 ? "sunflower" : r < 0.65 ? "bale" : r < 0.7 ? "pole" : "";
          else if (lv === 1) kind = r < 0.2 ? "tree" : r < 0.4 ? "rock" : r < 0.5 ? "bush" : r < 0.6 ? "pole" : r < 0.7 ? "bale" : "";
          else if (lv === 2) kind = r < 0.72 ? "pine" : r < 0.82 ? "bush" : "";
          else kind = r < 0.2 ? "tree" : r < 0.35 ? "pole" : r < 0.5 ? "bale" : r < 0.6 ? "bush" : "";
          if (!kind) continue;
          const lx = side * (1.62 + hash(seed + 7) * 2.1);
          const o: Obj = { k: kind, z, lx, vx: 0, vz: 0, hit: false, done: false, gone: false, t: 0, s: hash(seed + 19) };
          items.push({ z, fn: (): void => {
            const q = toScr(z, lx);
            if (q.p > 1.6 || q.y > H + 260) return;
            drawObj(c, o, q.p, q.x, q.y, S);
          } });
        }
      }
      for (const o of S.objs) {
        items.push({ z: o.z, fn: (): void => {
          const q = toScr(o.z, o.lx);
          if (q.p > 1.7) return;
          drawObj(c, o, q.p, q.x, q.y, S);
        } });
      }
      const pp = 0.955;
      const pg = geo(S, pp);
      const px = pg.cx + S.lx * pg.rh;
      const jumpH = jumpOf(S);
      const zp = S.dist + (CAM / pp - CAM);
      items.push({ z: zp, fn: (): void => drawPlayer(S, px, jumpH, clamp(S.lvx * 0.06 - S.curve * 0.03, -0.2, 0.2)) });
      if (S.swap) items.push({ z: zp + 0.01, fn: (): void => drawSwapMoped(S) });
      if (S.ghost) items.push({ z: zp + 0.02, fn: (): void => drawGhost(S) });
      items.sort((a: Item, b: Item) => b.z - a.z);
      for (const it of items) it.fn();

      for (const q of S.parts) {
        c.globalAlpha = clamp(q.life / q.max, 0, 1);
        c.fillStyle = q.col;
        c.beginPath();
        c.arc(q.x, q.y, q.r * (q.col.indexOf("rgba(190") === 0 ? 1.6 - q.life / q.max : 1), 0, Math.PI * 2);
        c.fill();
      }
      c.globalAlpha = 1;
      if (S.mud > 0) {
        c.fillStyle = "rgba(98,64,30," + clamp(S.mud, 0, 0.7).toFixed(2) + ")";
        for (let i = 0; i < 14; i++) c.beginPath(), c.ellipse(hash(i) * W, H - 40 - hash(i + 5) * 190, 10 + hash(i + 2) * 22, 8 + hash(i + 3) * 14, 0, 0, Math.PI * 2), c.fill();
      }
      if (S.turbo > 0) {
        c.strokeStyle = "rgba(255,230,120," + (0.25 + 0.2 * Math.sin(S.t * 30)).toFixed(2) + ")";
        c.lineWidth = 2;
        for (let i = 0; i < 14; i++) { const lx2 = hash(i + Math.floor(S.t * 20)) * W; c.beginPath(); c.moveTo(lx2, hz + 20); c.lineTo(lx2 + (lx2 - W / 2) * 0.6, H); c.stroke(); }
      }
      if (S.lvl === 2) { c.fillStyle = "rgba(10,30,20,0.18)"; c.fillRect(-20, -20, W + 40, H + 40); }
      if (S.lvl === 3) { c.fillStyle = "rgba(255,120,40,0.10)"; c.fillRect(-20, -20, W + 40, H + 40); }
      for (const f of S.flts) text(c, f.text, f.x, f.y, 20, f.col, "center", fontRef.current);
      }
      c.restore();
      if (S.flash > 0) rect(c, 0, 0, W, H, "rgba(255,255,255," + clamp(S.flash * 1.6, 0, 0.8).toFixed(2) + ")");
      if (S.wipe > 0) rect(c, 0, 0, W, H, "rgba(22,50,12," + clamp(S.wipe, 0, 1).toFixed(2) + ")");

      const font = fontRef.current;
      if (S.phase !== "start" && S.stage === "field") front(() => drawFieldHud(S), 1, true);
      if (S.phase !== "start" && S.stage !== "field") {
        rect(c, 0, 0, W, 54, "rgba(20,12,4,0.55)");
        text(c, "KM/H", 12, 20, 12, "#ffd9a0", "left", font);
        text(c, String(Math.round(S.v)).padStart(3, "0"), 12, 46, 28, "#fff", "left", font);
        text(c, "DYSTANS", 92, 20, 12, "#ffd9a0", "left", font);
        text(c, Math.round(S.dist) + " m", 92, 46, 22, "#fff", "left", font);
        text(c, "PUNKTY", 205, 20, 12, "#ffd9a0", "left", font);
        text(c, String(Math.round(S.score)).padStart(6, "0"), 205, 46, 22, "#ffe27a", "left", font);
        for (let i = 0; i < 3; i++) heart(c, W - 22 - i * 26, 24, 11, i < S.lives ? "#ff4d5e" : "rgba(255,255,255,0.22)");
        rect(c, W - 100, 38, 80, 9, "rgba(0,0,0,0.5)");
        rect(c, W - 100, 38, 80 * clamp(S.fuel / 100, 0, 1), 9, S.fuel < 25 ? "#ff5a3c" : "#ffcc33");
        text(c, "MIESZANKA", W - 100, 34, 9, "#ffd9a0", "left", font);
        rect(c, 0, 54, W, 22, "rgba(20,12,4,0.45)");
        const toField = Math.max(0, Math.ceil(RIDE_SECONDS - S.rt));
        const mm = Math.floor(toField / 60);
        const ss = toField % 60;
        const fieldIn = mm + ":" + (ss < 10 ? "0" : "") + ss;
        const nextSw = Math.max(0, Math.ceil(SWAP_AT - S.rt));
        text(c, "Moplik: " + TIERS[S.tier].name + (S.stage !== "ride" ? "" : S.tier < 3 ? " · przesiadka za " + nextSw + " s" : " · Haszczowisko za " + fieldIn), 8, 70, 12, S.tier >= 3 ? "#ffe27a" : "#ffffff", "left", font);
        if (S.stage === "ride" && S.tier < 3) text(c, "Pole " + fieldIn, W - 8, 70, 12, "#b8ff7a", "right", font);
        if (S.mowing) text(c, "KOSA BZZZ", W / 2, 98, 14, "#b8ff7a", "center", font);
        if (S.turbo > 0) text(c, "TURBO!", W / 2, S.mowing ? 118 : 98, 16, "#ffe27a", "center", font);
        if (S.swapBanner > 0 && S.phase === "playing") {
          c.globalAlpha = clamp(S.swapBanner, 0, 1);
          text(c, "PRZESIADKA!", W / 2, 150, 34, "#ffe27a", "center", font);
          text(c, S.swapName, W / 2, 182, 24, "#ffffff", "center", font);
          c.globalAlpha = 1;
        }
        if (S.stage === "stop" && S.phase === "playing") {
          text(c, "PRZYSTANEK HASZCZOWISKO!", W / 2, 150, 26, "#ffe27a", "center", font);
          text(c, "KOŃ ZSIADA — 30 s KOSZENIA!", W / 2, 180, 19, "#ffffff", "center", font);
        }
        if (S.banner > 0 && S.phase === "playing") {
          c.globalAlpha = clamp(S.banner, 0, 1);
          text(c, "Poziom " + (S.lvl + 1), W / 2, 232, 18, "#ffe27a", "center", font);
          text(c, LEVELS[S.lvl].name, W / 2, 264, 28, "#ffffff", "center", font);
          c.globalAlpha = 1;
        }
        if (S.paused) {
          rect(c, 0, 0, W, H, "rgba(0,0,0,0.5)");
          text(c, "PAUZA", W / 2, H / 2, 40, "#fff", "center", font);
          text(c, "naciśnij P", W / 2, H / 2 + 34, 16, "#ffd9a0", "center", font);
        }
      }
      if (S.phase === "start") {
        rect(c, 24, 70, W - 48, 330, "rgba(20,12,4,0.72)");
        text(c, "KOŃ NA MOPLIKU", W / 2, 124, 36, "#ffe27a", "center", font);
        text(c, "Rajd polną drogą", W / 2, 152, 18, "#ffffff", "center", font);
        const lines = ["Omijaj kałuże, dziury, kamienie, konary,", "traktory i uciekające kury.", "Zbieraj kanistry, złote marchewki i podkowy.", "Wjedź w chwasty — podkaszarka sama je skosi!", "", "← → / A D  skręt     ↑ / W  gaz     ↓ / S  hamulec", "SPACJA  skok i rżenie     SHIFT / K  kosa (zasięg x2)", "Telefon: przesuń palcem po drodze, dotknij = skok"];
        for (let i = 0; i < lines.length; i++) text(c, lines[i], W / 2, 190 + i * 24, 14, i === 3 ? "#b8ff7a" : "#fff3dc", "center", font);
        const blink = Math.floor(S.t * 2) % 2 === 0;
        text(c, blink ? "NACIŚNIJ SPACJĘ LUB DOTKNIJ" : "  ", W / 2, 382, 18, "#ffe27a", "center", font);
      }
      if (S.phase === "over" && S.summary) {
        const sm = S.summary;
        rect(c, 30, 76, W - 60, 430, "rgba(20,12,4,0.86)");
        text(c, sm.reason, W / 2, 128, sm.reason.length > 16 ? 28 : 34, sm.field ? "#b8ff7a" : "#ff7a5a", "center", font);
        const rows: Array<[string, string]> = [["Dystans", sm.dist + " m"], ["Moplik", sm.tier], ["Przeszkody ominięte", String(sm.dodged)], ["Skoszone chwasty", String(sm.mowed)], ["Haszczowisko", sm.field ? sm.pct + "%" : "—"], ["Punkty razem", String(sm.score)]];
        for (let i = 0; i < rows.length; i++) {
          text(c, rows[i][0], 56, 182 + i * 38, 17, "#fff3dc", "left", font);
          text(c, rows[i][1], W - 56, 182 + i * 38, i === 5 ? 28 : 18, i === 5 ? "#ffe27a" : "#fff", "right", font);
        }
        if (sm.best) text(c, "NOWY REKORD!", W / 2, 424, 24, "#b8ff7a", "center", font);
        if (sm.rank > 0) text(c, "Miejsce " + sm.rank + " w rankingu", W / 2, 450, 16, "#ffd9a0", "center", font);
        if (S.overT > 0.7) text(c, Math.floor(S.t * 2) % 2 === 0 ? "SPACJA / DOTKNIJ — JESZCZE RAZ" : "  ", W / 2, 484, 15, "#ffe27a", "center", font);
      }
    };

    const render = (S: State): void => {
      for (const n of SLOT_NAMES) places[n].on = false;
      if (cf !== c) {
        cf.setTransform(1, 0, 0, 1, 0, 0);
        cf.clearRect(0, 0, cf.canvas.width, cf.canvas.height);
      }
      frontOn = S.phase === "playing";
      renderScene(S);
      applyPlaces(S.phase === "playing");
    };

    const loop = (now: number): void => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      resize();
      const S = stateRef.current;
      update(S, dt);
      render(stateRef.current);
      raf = window.requestAnimationFrame(loop);
    };
    resize();
    raf = window.requestAnimationFrame(loop);
    return () => {
      window.clearInterval(probeTimer);
      window.cancelAnimationFrame(raf);
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
      canvas.removeEventListener("pointerdown", pd);
      canvas.removeEventListener("pointermove", pm);
      canvas.removeEventListener("pointerup", pu);
      canvas.removeEventListener("pointercancel", pu);
      if (audioRef.current) { audioRef.current.setEngine(0, false); audioRef.current.setBuzz(false); }
    };
  }, [startGame]);

  const pad = (key: keyof Keys) => ({
    onPointerDown: (e: RPE): void => { e.preventDefault(); ensureAudio(); touchRef.current[key] = true; },
    onPointerUp: (): void => { touchRef.current[key] = false; },
    onPointerLeave: (): void => { touchRef.current[key] = false; },
    onPointerCancel: (): void => { touchRef.current[key] = false; },
    onContextMenu: (e: { preventDefault: () => void }): void => e.preventDefault(),
  });
  const padStyle = (area: string, big?: boolean) => ({
    gridArea: area, display: "flex", alignItems: "center", justifyContent: "center", userSelect: "none" as const, touchAction: "none" as const,
    background: theme.fill.secondary, color: theme.text.primary, border: "1px solid " + theme.border.default, borderRadius: theme.radius.lg,
    fontFamily: theme.font.family, fontWeight: 600, fontSize: big ? 30 : 15, cursor: "pointer", minHeight: 52,
  });
  return (
    <div>
      <style>{KM_CSS}</style>
      <div ref={wrapRef} tabIndex={0} style={{ outline: "none", display: "flex", justifyContent: "center", width: "100%" }}>
        <div style={{ position: "relative" }}>
          <canvas ref={canvasRef} style={{ display: "block", touchAction: "none", borderRadius: theme.radius.lg, border: "1px solid " + theme.border.default, background: "#87c4e8" }} />
          <div ref={layerRef} className="km-spr-wrap" style={{ position: "absolute", left: 1, top: 1, width: W, height: H, transformOrigin: "0 0", pointerEvents: "none", overflow: "hidden", background: "transparent" }}>
            {SLOT_NAMES.map((n) => (
              <div key={n} data-slot={n} className="km-spr-wrap" style={{ position: "absolute", left: 0, top: 0, width: 100, opacity: 0, transformOrigin: "50% 100%", willChange: "transform", pointerEvents: "none", background: "transparent" }}>
                <div data-kit={n} style={{ position: "absolute", left: 0, top: 0, width: "100%" }}>
                  <Image src={SLOT_ASSET[n]} alt={SLOT_ALT[n]} ratio={SLOT_RATIO[n]} width="100%" />
                </div>
                <img data-own={n} alt="" draggable={false} style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", display: "none", pointerEvents: "none" }} />
                {SLOT_TINT[n] ? (
                  <div data-tint={n} className="km-spr-wrap" style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", opacity: 0, pointerEvents: "none", background: "transparent" }}>
                    <div data-kit={n + "t"} style={{ position: "absolute", left: 0, top: 0, width: "100%" }}>
                      <Image src={SLOT_ASSET[n]} alt={SLOT_ALT[n]} ratio={SLOT_RATIO[n]} width="100%" />
                    </div>
                    <img data-own={n + "t"} alt="" draggable={false} style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", display: "none", pointerEvents: "none" }} />
                  </div>
                ) : null}
              </div>
            ))}
          </div>
          <canvas ref={fxRef} style={{ position: "absolute", left: 1, top: 1, display: "block", pointerEvents: "none", borderRadius: theme.radius.lg }} />
          <div
            onClick={() => { if (wrapRef.current) wrapRef.current.focus(); startGame(); }}
            style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, overflow: "hidden", borderRadius: theme.radius.lg, background: "#4a9fe0", cursor: "pointer", userSelect: "none", opacity: props.phase === "start" ? 1 : 0, pointerEvents: props.phase === "start" ? "auto" : "none", transition: "opacity 0.6s ease" }}
          >
            <div style={{ position: "absolute", left: 0, top: 0, width: "100%" }}>
              <Image src={INTRO_ASSET} alt="Koń na mopliku: człowiek z końską głową w ogrodniczkach jedzie na retro mopliku z podkaszarką na plecach" ratio="864/1080" width="100%" fit="cover" />
            </div>
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "27%", background: "linear-gradient(to top, rgba(12,26,10,0.82), rgba(12,26,10,0.55) 55%, rgba(12,26,10,0))" }} />
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "0 12px 12px", textAlign: "center", fontFamily: theme.font.family }}>
              <div style={{ fontWeight: 800, fontSize: 26, letterSpacing: 1, color: "#ffe27a", textShadow: "0 2px 0 rgba(20,12,4,0.9), 0 0 10px rgba(0,0,0,0.6)" }}>KOŃ NA MOPLIKU</div>
              <div style={{ fontSize: 13, color: "#fff3dc", margin: "2px 0 8px", textShadow: "0 1px 2px rgba(0,0,0,0.9)" }}>1 minuta rajdu, przesiadka po 30 s, 30 s koszenia</div>
              <div style={{ display: "inline-block", padding: "10px 20px", borderRadius: 999, background: "#ffe27a", color: "#2a1a05", fontWeight: 700, fontSize: 15, boxShadow: "0 3px 0 rgba(20,12,4,0.8)" }}>Start — ruszaj na polną drogę</div>
            </div>
          </div>
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gridTemplateRows: "56px 56px", gridTemplateAreas: '"l r k j" "l r b g"', gap: 8, marginTop: 10, maxWidth: 480, marginLeft: "auto", marginRight: "auto" }}>
        <div style={padStyle("l", true)} {...pad("left")}>{"◀"}</div>
        <div style={padStyle("r", true)} {...pad("right")}>{"▶"}</div>
        <div style={padStyle("k")} {...pad("mow")}>KOSA</div>
        <div style={padStyle("j")} {...pad("jump")}>SKOK</div>
        <div style={padStyle("b")} {...pad("brake")}>{props.phase === "field" ? "▼ DÓŁ" : "HAM."}</div>
        <div style={padStyle("g")} {...pad("gas")}>{props.phase === "field" ? "▲ GÓRA" : "GAZ"}</div>
      </div>
    </div>
  );
}

export default function App() {
  const theme = useGrokTheme();
  const [scores, setScores] = useState<ScoreEntry[]>(() => loadScores());
  const scoresRef = useRef<ScoreEntry[]>(scores);
  scoresRef.current = scores;
  const [name, setName] = useState<string>(() => loadName());
  const nameRef = useRef<string>(name);
  nameRef.current = name;
  const [muted, setMuted] = useState<boolean>(false);
  const [phase, setPhase] = useState<string>("start");
  const startRef = useRef<(() => void) | null>(null);
  const bestScore = scores.length > 0 ? scores[0].score : 0;

  const onOver = useCallback((e: { score: number; dist: number; mowed: number; dodged: number; pct: number }): { rank: number; best: boolean } => {
    const prev = scoresRef.current;
    const entry: ScoreEntry = { name: (nameRef.current || "Koń").slice(0, 16), score: e.score, dist: e.dist, mowed: e.mowed, dodged: e.dodged, pct: e.pct, date: new Date().toLocaleDateString("pl-PL") };
    const best = prev.length === 0 || e.score > prev[0].score;
    const next = prev.concat([entry]).sort((a: ScoreEntry, b: ScoreEntry) => b.score - a.score).slice(0, 10);
    const rank = next.indexOf(entry) + 1;
    saveScores(next);
    scoresRef.current = next;
    setScores(next);
    try { window.localStorage.setItem(NAME_KEY, entry.name); } catch (er) { /* bez zapisu imienia */ }
    return { rank, best };
  }, []);

  const rows = scores.map((s: ScoreEntry, i: number) => [String(i + 1), s.name, String(s.score), s.dist + " m", String(s.mowed), String(s.dodged), s.pct === undefined ? "—" : s.pct + "%", s.date]);

  return (
    <Page title="Koń na mopliku — rajd polną drogą" summary="Retro gra arcade w stylu dawnych „samochodów”: 1 minuta rajdu polną drogą z przesiadką na złoty moplik po 30 s, a potem 30 sekund koszenia haszczowiska podkaszarką." width="column">
      <Section heading="Graj" id="gra">
        <Game nameRef={nameRef} muted={muted} onOver={onOver} bestScore={bestScore} onPhase={setPhase} startRef={startRef} phase={phase} />
        <div style={{ display: "flex", gap: 12, alignItems: "flex-end", marginTop: 14, flexWrap: "wrap" }}>
          <div style={{ flex: "1 1 180px", minWidth: 160 }}>
            <Input label="Imię w rankingu" value={name} onChange={(v: string) => setName(v.slice(0, 16))} placeholder="Koń" />
          </div>
          <Button label={phase === "playing" || phase === "field" ? "Od nowa" : phase === "over" ? "Jeszcze raz" : "Start"} icon="play" onClick={() => { if (startRef.current) startRef.current(); }} />
          <Button label={muted ? "Dźwięk wyłączony" : "Dźwięk włączony"} variant="quiet" onClick={() => setMuted(!muted)} />
        </div>
        <div style={{ marginTop: 8, color: theme.text.secondary, fontFamily: theme.font.family, fontSize: 13 }}>Kliknij planszę, żeby klawiatura działała od razu. P — pauza.</div>
      </Section>
      <Section heading="Ranking Top 10" id="ranking" caption="Zapisywany lokalnie w przeglądarce (localStorage); format wpisów jest gotowy pod późniejsze podpięcie do api/wyniki.php.">
        {rows.length > 0 ? <Table columns={["#", "Gracz", "Punkty", "Dystans", "Skoszone", "Ominięte", "Pole", "Data"]} rows={rows} emphasis={2} align={["start", "start", "end", "end", "end", "end", "end", "end"]} /> : <Text>Ranking jest pusty — zrób pierwszą rundę.</Text>}
      </Section>
      <Section heading="Sterowanie" id="sterowanie">
        <Table columns={["Akcja", "Klawiatura", "Telefon"]} rows={[
          ["Skręt", "← → lub A D", "Przesuń palcem po planszy lub ◀ ▶"],
          ["Gaz / turbo", "↑ lub W", "GAZ"],
          ["Hamulec", "↓ lub S", "HAM."],
          ["Skok i rżenie", "Spacja", "Dotknij planszy lub SKOK"],
          ["Kosa (zasięg x2, +35 pkt)", "Shift lub K — przytrzymaj", "KOSA — przytrzymaj"],
          ["Pauza", "P", "—"],
        ]} />
      </Section>
      <Section heading="Zasady" id="zasady">
        <Table columns={["Element", "Co robi"]} rows={[
          ["Kałuża błota", "Spowalnia i chlapie błotem; można przeskoczyć."],
          ["Dziura, konar", "Tracisz serce; można przeskoczyć."],
          ["Kretowisko, kura, gęś", "Spowalniają (kury i gęsi: −50 pkt); można przeskoczyć."],
          ["Głaz, wolny traktor", "Tracisz serce; trzeba ominąć."],
          ["Kanister mieszanki", "+40% paliwa, +50 pkt i krótkie turbo."],
          ["Złota marchewka, podkowa", "+150 pkt."],
          ["Kępy chwastów", "Podkaszarka je kosi: +25 pkt, z włączoną kosą +35 pkt."],
          ["Ominięta przeszkoda", "+20 pkt."],
        ]} />
        <Text>Cztery poziomy drogi zmieniają się z dystansem: Droga przez łąkę (0 m), Żwirowisko (325 m), Leśny skrót (750 m) i Wiejski rajd (1225 m). Z każdym rośnie prędkość maksymalna i liczba przeszkód. Rajd kończy się, gdy stracisz 3 serca albo skończy się mieszanka.</Text>
      </Section>
      <Section heading="Przesiadki i Haszczowisko" id="przesiadki">
        <Table columns={["Czas jazdy", "Moplik", "Co się zmienia"]} rows={[
          ["0–30 s", "Komar Klasyk", "Bazowy moplik: punkty x1."],
          ["30–60 s", "Złoty Moplik Agro-GT", "Złoty blask, podwójny niebiesko-pomarańczowy płomień, wyższy skok, lepsza jazda w błocie, maksymalne turbo, punkty x2."],
          ["60–90 s", "Haszczowisko", "Koń zsiada, odpala podkaszarkę i kosi pole przez 30 s."],
        ]} />
        <Text>Po 30 s złoty moplik podjeżdża z boku, koń przeskakuje na niego, a przez ok. 2 s jesteś nietykalny. Po 60 s jazdy koń zsiada i przez 30 s kosi zarośnięte pole. Przeciągnij palcem lub myszą po planszy (postać goni za kursorem) albo użyj WASD. Za każdy skoszony kawałek są punkty, a premie czekają za 60%, 80% i 100% pola. Jeśli rozbijesz się albo skończy się mieszanka przed upływem minuty, rajd kończy się normalnie i wynik też trafia do rankingu.</Text>
      </Section>
      <Section heading="Bohater" id="bohater">
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-end" }}>
          <Image src={SPRITE_ASSET} alt="Bohater gry: człowiek z końską głową w ogrodniczkach na mopliku z podkaszarką na plecach" ratio="443/1054" width={200} />
          <Image src={MOPED_ASSET} alt="Moplik gry: pusty moplik retro z tyłu, na który koń się przesiada" ratio="283/560" width={140} />
          <Image src={FIELD_ASSET} alt="Kosiarz gry: koń w ogrodniczkach z pracującą podkaszarką" ratio="398/560" width={200} />
        </div>
      </Section>
    </Page>
  );
}
