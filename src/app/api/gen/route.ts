import { NextRequest, NextResponse } from "next/server";
import { createHash, createHmac, timingSafeEqual } from "crypto";

// 스튜디오 단건 생성: 그림(첫 장면) + 대사 한 줄 → BytePlus ModelArk(Seedance)로 말하는 영상.
// 두 가지로 쓴다. (1) 쓰는 사람이 자기 BytePlus API 키를 x-ark-key로 보내면 그 키로 만들고 요금도 그 사람 계정에서 나간다.
//     그 키는 저장하지도 기록하지도 않고 BytePlus로 넘기기만 한다.
// (2) 운영자는 전용 비밀번호(x-studio-key)로 서버의 키를 쓴다. 서버 키와 비밀번호는 Vercel 환경 변수에만 둔다.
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

type Who = { key: string; own: boolean; ip: string };
const ipOf = (req: NextRequest) => (req.headers.get("x-forwarded-for") || "?").split(",")[0].trim();
function strike(ip: string) {
  const f = fails.get(ip);
  const n = (f?.n || 0) + 1;
  fails.set(ip, { n, until: n >= 5 ? Date.now() + 600_000 : 0 });
  if (fails.size > 5000) fails.clear();
  globalFails.push(Date.now());
}

async function guard(req: NextRequest): Promise<NextResponse | Who> {
  const ip = ipOf(req);
  const now = Date.now();
  globalFails = globalFails.filter((t) => now - t < 3600_000);
  const f = fails.get(ip);
  if ((f && f.until > now) || globalFails.length >= 40)
    return bad("여러 번 틀려 잠시 잠겼습니다. 10분쯤 뒤에 다시 해 주세요", 429);
  // (1) 본인 API 키
  const own = (req.headers.get("x-ark-key") || "").trim();
  if (own) {
    if (!/^[A-Za-z0-9._-]{16,200}$/.test(own)) return bad("API 키가 맞지 않습니다. 키 모양이 올바르지 않습니다", 401);
    return { key: own, own: true, ip };
  }
  // (2) 운영자 비밀번호
  const pw = process.env.STUDIO_PASSWORD;
  const server = process.env.BYTEPLUS_API_KEY;
  if (!pw || !server) return bad("서버 설정이 아직 끝나지 않았습니다", 503);
  const given = req.headers.get("x-studio-key") || "";
  if (given && timingSafeEqual(sha(given), sha(pw))) {
    fails.delete(ip);
    return { key: server, own: false, ip };
  }
  strike(ip);
  await sleep(1200);
  return bad("비밀번호가 맞지 않습니다", 401);
}

// 본인 키로 BytePlus가 거절했을 때: 키가 틀렸는지, 모델을 아직 켜지 않았는지 알려 준다.
function denied(w: Who, status: number, j: any): NextResponse | null {
  if (!w.own) return null;
  if (status === 401) {
    strike(w.ip);
    return bad("API 키가 맞지 않습니다. BytePlus ModelArk에서 만든 키인지 확인해 주세요", 401);
  }
  if (status === 403 || status === 404)
    return bad("이 키로는 영상 모델을 쓸 수 없습니다. BytePlus ModelArk에서 Seedance 모델을 켰는지 확인해 주세요. " + reason(j), 502);
  return null;
}

async function ark(key: string, method: string, path: string, body?: unknown) {
  const r = await fetch(BASE + path, {
    method,
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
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
// 실제 잔액: BytePlus 청구 API(QueryBalanceAcct). 영상용 API 키로는 안 되고 Access Key와 Secret Key로 서명해야 한다.
// 조회 권한(BillingCenterReadOnlyAccess)만 가진 보조 계정 키를 쓴다. 받은 키는 저장하지도 기록하지도 않는다.
async function realBalance(ak: string, sk: string): Promise<number> {
  const host = "open.byteplusapi.com", region = "ap-southeast-1", service = "billing";
  const q = "Action=QueryBalanceAcct&Version=2022-01-01";
  const xdate = new Date().toISOString().replace(/[-:]|\.\d{3}/g, "");
  const d = xdate.slice(0, 8);
  const body = "{}";
  const ph = createHash("sha256").update(body).digest("hex");
  const hdr: Record<string, string> = { "content-type": "application/json", host, "x-content-sha256": ph, "x-date": xdate };
  const names = Object.keys(hdr).sort();
  const canon = ["POST", "/", q, names.map((k) => `${k}:${hdr[k]}\n`).join(""), names.join(";"), ph].join("\n");
  const scope = `${d}/${region}/${service}/request`;
  const sts = ["HMAC-SHA256", xdate, scope, createHash("sha256").update(canon).digest("hex")].join("\n");
  const hm = (k: Buffer | string, m: string) => createHmac("sha256", k).update(m).digest();
  const sig = createHmac("sha256", hm(hm(hm(hm(sk, d), region), service), "request")).update(sts).digest("hex");
  const r = await fetch(`https://${host}/?${q}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Content-Sha256": ph, "X-Date": xdate,
               Authorization: `HMAC-SHA256 Credential=${ak}/${scope}, SignedHeaders=${names.join(";")}, Signature=${sig}` },
    body, cache: "no-store",
  });
  let j: any = {};
  try { j = await r.json(); } catch {}
  const v = Number(j?.Result?.AvailableBalance);
  if (!r.ok || !Number.isFinite(v)) throw new Error(String(j?.ResponseMetadata?.Error?.Code || r.status));
  return Math.round(v * 100) / 100;
}

// own: 본인 키. 기준 잔액과 기준 시각은 그 사람 브라우저가 들고 있고(base, since), 저장해 두지 않는다.
async function balance(key: string, own?: { base: number; since: number }) {
  if (!own && balCache && Date.now() - balCache.at < 15_000) return balCache.v;
  const base = own ? own.base : Number(process.env.STUDIO_BASE_USD || 0);
  const since = own ? own.since : Number(process.env.STUDIO_BASE_AT || 0);
  const rate = Number(process.env.STUDIO_USD_PER_KTOKEN || 0.01179);
  let tokens = 0, clips = 0, sec = 0, done = false;
  for (let page = 1; page <= 20 && !done; page++) {
    const { ok, status, j } = await ark(key, "GET", `/contents/generations/tasks?page_num=${page}&page_size=100&filter.status=succeeded`);
    if (!ok) throw Object.assign(new Error("사용 기록을 읽지 못했습니다"), { status, j });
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
  if (own) return { ...v, own: true };
  // 운영자: 서버에 조회용 키가 있으면 계산값 대신 BytePlus의 실제 잔액을 쓴다.
  const ak = process.env.BYTEPLUS_AK, sk = process.env.BYTEPLUS_SK;
  if (ak && sk) {
    try { v.usd = await realBalance(ak, sk); (v as any).real = true; } catch {}
  }
  balCache = { at: Date.now(), v };
  return v;
}

// 제작 현황: 이 계정에서 돌아가는 작업과 방금 끝난 작업(어디서 시작했든). 화면이 살아 있게 보이도록 5초마다 새로 읽는다.
let taskCache: { at: number; v: any } | null = null;
async function tasks(w: Who) {
  // 본인 키로 온 요청은 남의 목록과 섞이지 않게 저장해 두지 않는다.
  if (!w.own && taskCache && Date.now() - taskCache.at < 5_000) return taskCache.v;
  const { ok, status, j } = await ark(w.key, "GET", "/contents/generations/tasks?page_num=1&page_size=24");
  if (!ok) throw Object.assign(new Error("제작 현황을 읽지 못했습니다"), { status, j });
  const items = ((j.items || []) as any[]).map((t) => ({
    id: t.id, status: t.status, at: t.created_at || 0, end: t.updated_at || 0, sec: t.duration || 0,
    url: t.status === "succeeded" ? t.content?.video_url || null : null,
  }));
  const v = { now: Math.floor(Date.now() / 1000), total: j.total || items.length, items };
  if (!w.own) taskCache = { at: Date.now(), v };
  return v;
}

export async function GET(req: NextRequest) {
  const w = await guard(req);
  if (w instanceof NextResponse) return w;
  if (req.nextUrl.searchParams.get("balance")) {
    // 본인 키: BytePlus에 잔액을 읽는 공개 API가 없다. 그 사람이 적어 둔 기준 잔액에서 그 뒤에 만든 영상 값을 뺀다.
    if (w.own) {
      const q = req.nextUrl.searchParams;
      const base = Math.max(0, Math.min(1e6, Number(q.get("base")) || 0));
      const since = Math.max(0, Math.floor(Number(q.get("since")) || 0));
      const ak = (req.headers.get("x-bp-ak") || "").trim(), sk = (req.headers.get("x-bp-sk") || "").trim();
      if (ak || sk) {
        if (!/^[A-Za-z0-9]{16,80}$/.test(ak) || !/^[A-Za-z0-9+/=]{16,120}$/.test(sk))
          return bad("잔액 조회 키 모양이 올바르지 않습니다", 400);
        try { return NextResponse.json({ own: true, real: true, usd: await realBalance(ak, sk) }); } catch (e: any) {
          return bad("잔액 조회 키로 잔액을 읽지 못했습니다. 키와 권한(BillingCenterReadOnlyAccess)을 확인해 주세요 (" + String(e.message).slice(0, 60) + ")", 400);
        }
      }
      try { return NextResponse.json(await balance(w.key, { base, since })); } catch (e: any) {
        return denied(w, e.status || 0, e.j) || bad(e.message || "잔액을 계산하지 못했습니다", 502);
      }
    }
    try { return NextResponse.json(await balance(w.key)); } catch (e: any) { return bad(e.message || "잔액을 계산하지 못했습니다", 502); }
  }
  if (req.nextUrl.searchParams.get("tasks")) {
    try { return NextResponse.json(await tasks(w)); } catch (e: any) {
      return denied(w, e.status || 0, e.j) || bad(e.message || "제작 현황을 읽지 못했습니다", 502);
    }
  }
  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    // 키 확인: 본인 키는 BytePlus에 한 번 물어 맞는 키인지 본다(요금 없음).
    if (w.own) {
      const { ok, status, j } = await ark(w.key, "GET", "/contents/generations/tasks?page_num=1&page_size=1");
      if (!ok) return denied(w, status, j) || bad("키를 확인하지 못했습니다: " + (reason(j) || status), 502);
    }
    return NextResponse.json({ ok: true, own: w.own });
  }
  if (!/^cgt-[\w-]{6,80}$/.test(id)) return bad("작업 번호가 올바르지 않습니다", 400);
  const { ok, status, j } = await ark(w.key, "GET", "/contents/generations/tasks/" + id);
  if (!ok) return denied(w, status, j) || bad("상태를 읽지 못했습니다: " + reason(j), 502);
  return NextResponse.json({
    status: j.status,
    url: j.status === "succeeded" ? j.content?.video_url || null : null,
    error: j.status === "failed" ? reason(j) || "생성 실패" : undefined,
    tokens: j.usage?.total_tokens,
  });
}

export async function POST(req: NextRequest) {
  const w = await guard(req);
  if (w instanceof NextResponse) return w;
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
  const { ok, status, j } = await ark(w.key, "POST", "/contents/generations/tasks", {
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
  if (!ok || !j.id) return denied(w, status, j) || bad("생성 요청이 거절됐습니다: " + (reason(j) || "알 수 없는 이유"), 502);
  if (!w.own) balCache = null;
  return NextResponse.json({ id: j.id, sec });
}
