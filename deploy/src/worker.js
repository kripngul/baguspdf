import { DurableObject } from 'cloudflare:workers';

// BagusPDF di Cloudflare: halaman web (folder public/) + server AI di /api/ai.
// Kunci Gemini disimpan sebagai secret GEMINI_API_KEY (tidak pernah dikirim ke browser).

const MAX_BODY = 15 * 1024 * 1024;      // batas ukuran permintaan (gambar halaman ikut di sini)
const MAX_TEXT = 400000;               // batas panjang teks untuk AI

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

function toContents(input, images) {
  const msgs = typeof input === 'string' ? [{ role: 'user', content: input }] : Array.isArray(input) ? input : [];
  const contents = msgs
    .filter((m) => m && typeof m.content === 'string' && m.content.trim())
    .map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }));
  if (!contents.length) return null;
  // gabungkan pesan berurutan dengan peran sama, dan pastikan pesan terakhir dari pengguna
  const merged = [];
  for (const c of contents) {
    const last = merged[merged.length - 1];
    if (last && last.role === c.role) last.parts.push(...c.parts);
    else merged.push(c);
  }
  if (merged[merged.length - 1].role !== 'user') return null;
  const imgs = (Array.isArray(images) ? images : []).slice(0, 5);
  for (const im of imgs) {
    if (im && typeof im.data === 'string' && /^image\/(png|jpeg|webp)$/.test(im.type || ''))
      merged[merged.length - 1].parts.push({ inline_data: { mime_type: im.type, data: im.data } });
  }
  return merged;
}

async function handleAI(request, env) {
  if (request.method !== 'POST') return json({ error: 'Gunakan POST.' }, 405);
  if (!env.GEMINI_API_KEY) return json({ error: 'Server AI belum diberi kunci Gemini.' }, 503);

  // hanya halaman web ini (permintaan tanpa Origin, mis. dari skrip sederhana, ditolak)
  const origin = request.headers.get('origin') || '';
  const own = new URL(request.url).origin;
  if (origin !== own && !(env.ALLOWED_ORIGINS || '').split(',').filter(Boolean).includes(origin))
    return json({ error: 'Asal permintaan tidak diizinkan.' }, 403);

  if (Number(request.headers.get('content-length') || 0) > MAX_BODY) return json({ error: 'Dokumen terlalu besar untuk AI.' }, 413);
  let body;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY) return json({ error: 'Dokumen terlalu besar untuk AI.' }, 413);
    body = JSON.parse(raw);
  } catch { return json({ error: 'Permintaan tidak valid.' }, 400); }
  const contents = toContents(body && body.input, body && body.images);
  if (!contents) return json({ error: 'Pertanyaan kosong.' }, 400);
  const chars = contents.reduce((n, c) => n + c.parts.reduce((k, p) => k + (p.text ? p.text.length : 0), 0), 0);
  if (chars > MAX_TEXT) return json({ error: 'Dokumen terlalu panjang untuk AI. Coba pisahkan PDF dulu.' }, 413);

  // kuota bersama seluruh dunia, dihitung di satu tempat
  let why;
  try {
    why = await env.QUOTA.get(env.QUOTA.idFromName('semua')).take(request.headers.get('cf-connecting-ip') || 'x', {
      minute: Number(env.LIMIT_MINUTE) || 8, day: Number(env.LIMIT_DAY) || 60, total: Number(env.LIMIT_TOTAL) || 1000,
    });
  } catch (e) { console.log('quota error', String(e)); return json({ error: 'Layanan AI sedang bermasalah. Coba lagi.' }, 503); }
  if (why) return json({ error: why }, 429);
  // urutan model: utama dulu, lalu cadangan bila Google sedang sibuk (503/500/429)
  const main = env.GEMINI_MODEL, fast = env.GEMINI_MODEL_FAST || env.GEMINI_MODEL;
  const extra = (env.GEMINI_FALLBACK || '').split(',').map((s) => s.trim()).filter(Boolean);
  const models = [...new Set(body.tier === 'fast' ? [fast, main, ...extra] : [main, fast, ...extra])];
  const gen = { maxOutputTokens: 8192, temperature: 0.4 };
  if (body.json) gen.responseMimeType = 'application/json';

  let r, d;
  for (const model of models) {
    try {
      r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
        body: JSON.stringify({ contents, generationConfig: gen }),
      });
      d = await r.json().catch(() => ({}));
    } catch {
      r = null; d = {};
      continue;
    }
    if (r.ok || ![429, 500, 503, 504].includes(r.status)) break;
    console.log('gemini busy', model, r.status);
  }
  if (!r) return json({ error: 'Server AI tidak bisa dihubungi. Coba lagi.' }, 502);

  if (!r.ok) {
    const msg = (d && d.error && d.error.message) || '';
    console.log('gemini error', r.status, msg);
    if (r.status === 429) return json({ error: 'Batas penggunaan AI sedang tercapai. Coba lagi beberapa saat lagi.' }, 429);
    if (r.status === 503) return json({ error: 'Layanan AI sedang ramai. Coba lagi beberapa saat lagi.' }, 429);
    if (/token|too large|exceeds/i.test(msg)) return json({ error: 'Dokumen terlalu panjang untuk AI. Coba pisahkan PDF dulu.' }, 413);
    return json({ error: 'AI sedang bermasalah. Coba lagi.' }, 502);
  }

  const cand = d.candidates && d.candidates[0];
  const text = cand && cand.content && Array.isArray(cand.content.parts)
    ? cand.content.parts.map((p) => p.text || '').join('')
    : '';
  if (!text) {
    const blocked = (d.promptFeedback && d.promptFeedback.blockReason) || (cand && cand.finishReason === 'SAFETY');
    return json({ error: blocked ? 'AI tidak bisa menjawab permintaan ini. Coba ubah pertanyaannya.' : 'AI tidak memberi jawaban. Coba lagi.' }, 502);
  }
  return json({ text });
}

// Penghitung kuota AI. Alamat IP disimpan sebagai kode acak dan dihapus setelah ganti hari (UTC).
export class Quota extends DurableObject {
  async take(ip, max) {
    const now = Date.now(), day = new Date(now).toISOString().slice(0, 10);
    const s = this.ctx.storage;
    let meta = await s.get('meta');
    if (!meta || meta.day !== day) {
      await s.deleteAll();
      meta = { day, total: 0, salt: crypto.randomUUID() };
      await s.setAlarm(Date.parse(day + 'T00:00:00Z') + 86400000 + 60000);
    }
    if (meta.total >= max.total) return 'Kuota AI hari ini sudah habis. Coba lagi besok.';
    const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(meta.salt + ip));
    const key = 'ip:' + [...new Uint8Array(h).slice(0, 12)].map((b) => b.toString(16).padStart(2, '0')).join('');
    const u = (await s.get(key)) || { n: 0, t: [] };
    u.t = u.t.filter((x) => now - x < 60000);
    if (u.t.length >= max.minute) return 'Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.';
    if (u.n >= max.day) return 'Batas pemakaian AI Anda hari ini sudah tercapai. Coba lagi besok.';
    u.n++; u.t.push(now); meta.total++;
    await s.put({ meta, [key]: u });
    return '';
  }
  async alarm() {
    const meta = await this.ctx.storage.get('meta');
    if (meta && meta.day !== new Date().toISOString().slice(0, 10)) await this.ctx.storage.deleteAll();
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/ai') return handleAI(request, env);
    if (url.pathname === '/api/health') return json({ ok: true, ai: !!env.GEMINI_API_KEY, model: env.GEMINI_MODEL });
    // verifikasi Google Search Console, jangan dihapus
    if (url.pathname === '/google346addea795f4da7.html') return new Response('google-site-verification: google346addea795f4da7.html', { headers: { 'content-type': 'text/html; charset=utf-8' } });
    return env.ASSETS.fetch(request);
  },
};
