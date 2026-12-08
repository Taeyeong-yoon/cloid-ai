import { NextRequest, NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "crypto";

// 스튜디오 단건 생성: 그림(첫 장면) + 대사 한 줄 → BytePlus ModelArk(Seedance)로 말하는 영상.
// 전용 비밀번호(x-studio-key)가 맞아야만 움직인다. 키와 비밀번호는 Vercel 환경 변수에만 둔다.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const BASE = process.env.BYTEPLUS_BASE_URL || "https://ark.ap-southeast.bytepluses.com/api/v3";
const MODEL = process.env.BYTEPLUS_VIDEO_MODEL || "dreamina-seedance-2-5-260628";

const TAIL =
  " No narration, no voice-over, no background music, no subtitles, no text. Fixed camera; after speaking the person smiles and waits.";
const TEMPLATES: Record<string, string> = {
  ja: "The person in the image looks at the viewer and says in natural Japanese, in a bright, friendly and clear voice, exactly this one line once: 「{line}」 The person speaks only Japanese. No Korean." + TAIL,
  zh: "The person in the image turns to the viewer and says in standard Mandarin Chinese (Putonghua), in a calm, warm and clear voice with studio-quality sound, at an unhurried pace: 「{line}」 The person speaks only Mandarin Chinese and says the line exactly once. No Korean, no Japanese." + TAIL,
  en: 'The person in the image turns to the viewer and says in natural American English, in a clear, warm and pleasant voice with studio-quality sound, at an unhurried pace: "{line}" The person speaks only English and says the line exactly once. No Korean, no Japanese.' + TAIL,
  ko: 'The person in the image turns to the viewer and says in natural standard Korean, in a clear, warm and pleasant voice with studio-quality sound, at an unhurried pace: "{line}" The person says the line exactly once.' + TAIL,
};

// 틀린 비밀번호 시도 제한(서버 인스턴스 안에서만 기억한다)
const fails = new Map<string, { n: number; until: number }>();
let globalFails: number[] = [];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const sha = (s: string) => createHash("sha256").update(s).digest();
const bad = (error: string, status: number) => NextResponse.json({ error }, { status });

async function guard(req: NextRequest): Promise<NextResponse | null> {
  const pw = process.env.STUDIO_PASSWORD;
  if (!pw || !process.env.BYTEPLUS_API_KEY) return bad("서버 설정이 아직 끝나지 않았습니다", 503);
  const ip = (req.headers.get("x-forwarded-for") || "?").split(",")[0].trim();
  const now = Date.now();
  globalFails = globalFails.filter((t) => now - t < 3600_000);
  const f = fails.get(ip);
  if ((f && f.until > now) || globalFails.length >= 40)
    return bad("비밀번호를 여러 번 틀려 잠시 잠겼습니다. 10분쯤 뒤에 다시 해 주세요", 429);
  const given = req.headers.get("x-studio-key") || "";
  if (given && timingSafeEqual(sha(given), sha(pw))) {
    fails.delete(ip);
    return null;
  }
  const n = (f?.n || 0) + 1;
  fails.set(ip, { n, until: n >= 5 ? now + 600_000 : 0 });
  if (fails.size > 5000) fails.clear();
  globalFails.push(now);
  await sleep(1200);
  return bad("비밀번호가 맞지 않습니다", 401);
}

async function ark(method: string, path: string, body?: unknown) {
  const r = await fetch(BASE + path, {
    method,
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + process.env.BYTEPLUS_API_KEY },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  let j: any = {};
  try {
    j = await r.json();
  } catch {}
  return { ok: r.ok, status: r.status, j };
}

const reason = (j: any) => String(j?.error?.message || j?.error?.code || "").replace(/Request id:.*$/i, "").trim().slice(0, 200);

// 잔액(계산값): 기준 잔액 − 기준 시각 뒤에 완성된 영상의 토큰 × 단가. BytePlus에 잔액을 읽는 공개 API가 없어 작업 기록으로 센다.
let balCache: { at: number; v: any } | null = null;
async function balance() {
  if (balCache && Date.now() - balCache.at < 15_000) return balCache.v;
  const base = Number(process.env.STUDIO_BASE_USD || 0);
  const since = Number(process.env.STUDIO_BASE_AT || 0);
  const rate = Number(process.env.STUDIO_USD_PER_KTOKEN || 0.01179);
  let tokens = 0, clips = 0, sec = 0, done = false;
  for (let page = 1; page <= 20 && !done; page++) {
    const { ok, j } = await ark("GET", `/contents/generations/tasks?page_num=${page}&page_size=100&filter.status=succeeded`);
    if (!ok) throw new Error("사용 기록을 읽지 못했습니다");
    const items: any[] = j.items || [];
    for (const t of items) {
      if (t.status !== "succeeded") continue;
      if ((t.created_at || 0) <= since) { done = true; continue; }
      tokens += t.usage?.total_tokens || 0; clips++; sec += t.duration || 0;
    }
    if (items.length < 100) done = true;
  }
  const used = (tokens / 1000) * rate;
  const v = { usd: Math.round((base - used) * 100) / 100, used: Math.round(used * 100) / 100, clips, sec,
              perSec: sec ? Math.round((used / sec) * 1000) / 1000 : 0.256, since };
  balCache = { at: Date.now(), v };
  return v;
}

// 제작 현황: 이 계정에서 돌아가는 작업과 방금 끝난 작업(어디서 시작했든). 화면이 살아 있게 보이도록 5초마다 새로 읽는다.
let taskCache: { at: number; v: any } | null = null;
async function tasks() {
  if (taskCache && Date.now() - taskCache.at < 5_000) return taskCache.v;
  const { ok, j } = await ark("GET", "/contents/generations/tasks?page_num=1&page_size=24");
  if (!ok) throw new Error("제작 현황을 읽지 못했습니다");
  const items = ((j.items || []) as any[]).map((t) => ({
    id: t.id, status: t.status, at: t.created_at || 0, end: t.updated_at || 0, sec: t.duration || 0,
    url: t.status === "succeeded" ? t.content?.video_url || null : null,
  }));
  const v = { now: Math.floor(Date.now() / 1000), total: j.total || items.length, items };
  taskCache = { at: Date.now(), v };
  return v;
}

export async function GET(req: NextRequest) {
  const g = await guard(req);
  if (g) return g;
  if (req.nextUrl.searchParams.get("balance")) {
    try { return NextResponse.json(await balance()); } catch (e: any) { return bad(e.message || "잔액을 계산하지 못했습니다", 502); }
  }
  if (req.nextUrl.searchParams.get("tasks")) {
    try { return NextResponse.json(await tasks()); } catch (e: any) { return bad(e.message || "제작 현황을 읽지 못했습니다", 502); }
  }
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ ok: true });
  if (!/^cgt-[\w-]{6,80}$/.test(id)) return bad("작업 번호가 올바르지 않습니다", 400);
  const { ok, j } = await ark("GET", "/contents/generations/tasks/" + id);
  if (!ok) return bad("상태를 읽지 못했습니다: " + reason(j), 502);
  return NextResponse.json({
    status: j.status,
    url: j.status === "succeeded" ? j.content?.video_url || null : null,
    error: j.status === "failed" ? reason(j) || "생성 실패" : undefined,
    tokens: j.usage?.total_tokens,
  });
}

export async function POST(req: NextRequest) {
  const g = await guard(req);
  if (g) return g;
  let b: any;
  try {
    b = await req.json();
  } catch {
    return bad("요청을 읽지 못했습니다", 400);
  }
  const line = String(b?.line || "").replace(/[\r\n]+/g, " ").replace(/[「」"]/g, "").trim();
  const lang = String(b?.lang || "ja");
  const sec = Math.max(4, Math.min(15, Math.round(Number(b?.sec) || 5)));
  const image = String(b?.image || "");
  if (!line) return bad("대사가 비어 있습니다", 400);
  if (line.length > 200) return bad("대사는 200자까지 넣을 수 있습니다", 400);
  if (!TEMPLATES[lang]) return bad("지원하지 않는 언어입니다", 400);
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image)) return bad("첫 장면 그림이 올바르지 않습니다", 400);
  if (image.length > 4_000_000) return bad("그림이 너무 큽니다", 413);
  const { ok, j } = await ark("POST", "/contents/generations/tasks", {
    model: MODEL,
    content: [
      { type: "text", text: TEMPLATES[lang].replace("{line}", line) },
      { type: "image_url", image_url: { url: image }, role: "first_frame" },
    ],
    resolution: "720p",
    duration: sec,
    generate_audio: true,
    watermark: false,
  });
  if (!ok || !j.id) return bad("생성 요청이 거절됐습니다: " + (reason(j) || "알 수 없는 이유"), 502);
  balCache = null;
  return NextResponse.json({ id: j.id, sec });
}
