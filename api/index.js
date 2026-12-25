// Sabse pehle runtime env set karo taaki @sparticuz/chromium AL2023 libs (libnss3.so etc.) extract kare
process.env.AWS_LAMBDA_JS_RUNTIME = process.env.AWS_LAMBDA_JS_RUNTIME || 'nodejs20.x';

const express = require('express');
const cors = require('cors');
const os = require('os');
const path = require('path');
const puppeteer = require('puppeteer-core');
const serverlessChromium = require('@sparticuz/chromium');
const { Readable } = require('stream');

const app = express();
app.use(cors());
app.use(express.json());
app.set('trust proxy', 1);

const PORT = 4000;
const RESOLVE_TIMEOUT = 22000;
const VALIDATE_FETCH_TIMEOUT = 5000;
const MULTI_GRACE_MS = 6000;
const CACHE_TTL = 10 * 60 * 1000;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const PROVIDERS = [
  { id: 'nxsha', name: 'Nxsha', priority: 1, timeout: 26000, urls(t,q){
      if(t==='movie') return [`https://nxsha.space/embed/movie/${q.id}`];
      if(t==='tv') return [`https://nxsha.space/embed/tv/${q.id}/${q.s}/${q.e}`];
      return [];
  } },
  { id: 'vidrift', name: 'VidRift', priority: 2, urls(t,q){
      if(t==='movie') return [`https://embed.vidrift.net/embed/movie/${q.id}`];
      if(t==='tv') return [`https://embed.vidrift.net/embed/tv/${q.id}/${q.s}/${q.e}`];
      return [];
  } },
  { id: 'vidnest', name: 'VidNest', priority: 3, urls(t,q){
      if(t==='movie') return [`https://vidnest.pro/movie/${q.id}`,`https://vidnest.fun/movie/${q.id}`];
      if(t==='tv') return [`https://vidnest.pro/tv/${q.id}/${q.s}/${q.e}`,`https://vidnest.fun/tv/${q.id}/${q.s}/${q.e}`];
      if(t==='anime') return [`https://vidnest.pro/anime/${q.id}/${q.e}/sub`];
      return [];
  } },
  { id: 'vidsrcbuzz', name: 'VidSrc.buzz', priority: 4, urls(t,q){
      if(t==='movie') return [`https://vidsrc.buzz/embed/movie/${q.id}`];
      if(t==='tv') return [`https://vidsrc.buzz/embed/tv/${q.id}/${q.s}/${q.e}`];
      return [];
  } },
  { id: 'moviepire', name: 'MoviePire', priority: 5, urls(t,q){
      if(t==='movie') return [`https://video.moviepire.co/embed/movie/${q.id}`];
      if(t==='tv') return [`https://video.moviepire.co/embed/tv/${q.id}/${q.s}/${q.e}`];
      return [];
  } },
  { id: 'zxcstream', name: 'ZXCStream', priority: 6, timeout: 12000, urls(t,q){
      if(t==='movie') return [`https://zxcstream.cc/player/movie/${q.id}`];
      if(t==='tv') return [`https://zxcstream.cc/player/tv/${q.id}/${q.s}/${q.e}`];
      return [];
  } },
  { id: 'vidbolt', name: 'VidBolt', priority: 7, timeout: 12000, urls(t,q){
      const b='https://vidbolt.pro'; const a=`autoPlay=true&title=false&fullscreenButton=false&audio=${q.audio||'hindi'}`;
      if(t==='movie') return [`${b}/movie/${q.id}?${a}`];
      if(t==='tv') return [`${b}/tv/${q.id}/${q.s}/${q.e}?${a}`];
      if(t==='anime') return [`${b}/anime/${q.id}/${q.e}?${a}`];
      if(t==='anime-mal') return [`${b}/anime/${q.id}/${q.e}?idType=mal&${a}`];
      return [];
  } },
  { id: 'embedmaster', name: 'EmbedMaster', priority: 8, timeout: 12000, urls(t,q){
      if(t==='movie') return [`https://embedmaster.com/embed/movie/${q.id}`];
      if(t==='tv') return [`https://embedmaster.com/embed/tv/${q.id}/${q.s}/${q.e}`];
      return [];
  } },
  { id: 'bingeapi', name: 'BingeAPI', priority: 9, timeout: 12000, urls(t,q){
      if(t==='movie') return [`https://bingeapi.com/embed/movie/${q.id}`];
      if(t==='tv') return [`https://bingeapi.com/embed/tv/${q.id}/${q.s}/${q.e}`];
      return [];
  } },
  { id: 'apiplayer', name: 'APIPlayer', priority: 10, timeout: 12000, urls(t,q){
      if(t==='movie') return [`https://apiplayer.ru/embed/movie/${q.id}?lang=en`];
      if(t==='tv') return [`https://apiplayer.ru/embed/tv/${q.id}/${q.s}/${q.e}?lang=en`];
      return [];
  } },
  { id: 'vidsrcsh', name: 'VidSrc.sh', priority: 11, timeout: 12000, urls(t,q){
      if(t==='movie') return [`https://vidsrc.sh/embed/movie/${q.id}`];
      if(t==='tv') return [`https://vidsrc.sh/embed/tv/${q.id}/${q.s}/${q.e}`];
      return [];
  } },
  { id: 'vidlux', name: 'VidLux', priority: 12, timeout: 12000, urls(t,q){
      if(t==='movie') return [`https://vidlux.xyz/embed/movie/${q.id}?color=16A085`];
      if(t==='tv') return [`https://vidlux.xyz/embed/tv/${q.id}/${q.s}/${q.e}?color=16A085`];
      return [];
  } },
];

const AD_HOST_RE = /(doubleclick|googlesyndication|googleadservices|scrivantath|adsterra|popads|popcash|propellerads|onclickads|exoclick|juicyads|taboola|outbrain|mgid)/i;
const isAdUrl = u => AD_HOST_RE.test(String(u || ''));

const resolveCache = new Map();
const getCached = k => { const x = resolveCache.get(k); if (!x) return null; if (Date.now() > x.expires) { resolveCache.delete(k); return null; } return x.data; };
const setCached = (k, d) => resolveCache.set(k, { expires: Date.now() + CACHE_TTL, data: d });

function encodeSession(data) {
  return Buffer.from(JSON.stringify({
    c: data.cookies || [],
    r: data.referer || '',
    o: data.origin || '',
  })).toString('base64url');
}
function decodeSession(token) {
  try {
    const d = JSON.parse(Buffer.from(token, 'base64url').toString('utf8'));
    return { cookies: d.c || [], referer: d.r || '', origin: d.o || '' };
  } catch {
    return { cookies: [], referer: '', origin: '' };
  }
}

function inferLabelFromUrl(url) {
  try {
    const u = new URL(url);
    const s = decodeURIComponent((u.pathname + ' ' + u.search).toLowerCase());
    if (/bigbang/.test(s)) {
      if (/hindi/.test(s)) return 'Hindi BigBang';
      if (/english/.test(s)) return 'English BigBang';
      return 'BigBang';
    }
    if (/hindi|\bhin\b|\bhi\b/.test(s)) return 'Hindi';
    if (/english|\beng\b|\ben\b/.test(s)) return 'English';
    if (/tamil|\btam\b|\bta\b/.test(s)) return 'Tamil';
    if (/telugu|\btel\b/.test(s)) return 'Telugu';
    if (/dual/.test(s)) return 'Dual Audio';
  } catch {}
  return '';
}

function streamText(s) {
  const parts = [s.label || ''];
  if (Array.isArray(s.hlsAudioTracks)) {
    for (const t of s.hlsAudioTracks) parts.push(t.name || '', t.rawName || '', t.language || '');
  }
  return parts.join(' ').toLowerCase();
}
function streamHasHindi(s) { return /hindi|\bhin\b|\bhi\b/.test(streamText(s)); }
function streamIsTamilOnly(s) {
  if (/tamil/i.test(s.label || '')) return true;
  if (Array.isArray(s.hlsAudioTracks) && s.hlsAudioTracks.length > 0) {
    return s.hlsAudioTracks.every(t => /tamil|\bta\b/i.test(((t.name || '') + ' ' + (t.language || ''))));
  }
  return false;
}

function normalizeUrlKey(u) {
  try { const url = new URL(u); return url.origin + url.pathname; } catch { return u; }
}

function buildCookieHeader(cookies, targetUrl) {
  if (!cookies || !cookies.length) return '';
  let host = '';
  try { host = new URL(targetUrl).hostname.toLowerCase(); } catch {}
  const matched = cookies.filter(c => {
    const dom = String(c.domain || '').replace(/^\./, '').toLowerCase();
    if (!dom) return true;
    return host === dom || host.endsWith('.' + dom);
  });
  return matched.map(c => `${c.name}=${c.value}`).join('; ');
}

// ===== Browser: Puppeteer + @sparticuz/chromium =====
let browserInstance = null;
let browserPromise = null;

async function getBrowser() {
  if (browserInstance && browserInstance.connected) return browserInstance;
  if (browserPromise) return browserPromise;

  browserPromise = (async () => {
    try {
      const execPath = await serverlessChromium.executablePath();
      const tmp = os.tmpdir();

      const ldPath = [
        path.join(tmp, 'al2023', 'lib'),
        path.join(tmp, 'al2023'),
        path.join(tmp, 'al2', 'lib'),
        path.join(tmp, 'al2'),
        path.join(tmp, 'lib'),
        tmp,
        process.env.LD_LIBRARY_PATH || '',
      ].filter(Boolean).join(':');

      process.env.LD_LIBRARY_PATH = ldPath;

      const baseArgs = (serverlessChromium.args || []).filter(
        (a) => !String(a).startsWith('--headless')
      );

      browserInstance = await puppeteer.launch({
        args: [
          ...baseArgs,
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--autoplay-policy=no-user-gesture-required',
          '--disable-blink-features=AutomationControlled',
          '--mute-audio',
          '--disable-popup-blocking',
          '--lang=en-IN',
        ],
        executablePath: execPath,
        headless: true,
        env: {
          ...process.env,
          LD_LIBRARY_PATH: ldPath,
          HOME: tmp,
        },
      });

      console.log('Browser launched: serverless chromium (Puppeteer)');
      return browserInstance;
    } finally {
      browserPromise = null;
    }
  })();
  return browserPromise;
}

function isStreamCandidate(url, ct = '') {
  if (!url || isAdUrl(url)) return null;
  const u = String(url);
  const c = String(ct).toLowerCase();
  if (/\.(m3u8)(\?|$)/i.test(u)) return 'hls';
  if (/\.(mpd)(\?|$)/i.test(u)) return 'dash';
  if (/\.(mp4|mkv|webm)(\?|$)/i.test(u) && !/\.(jpg|jpeg|png|gif|webp|css|js)(\?|$)/i.test(u)) return 'mp4';
  if (c.includes('mpegurl')) return 'hls';
  if (c.includes('dash+xml')) return 'dash';
  if (c.includes('video/mp4') || c.includes('video/webm')) return 'mp4';
  return null;
}

function isSubtitleCandidate(url, ct = '') {
  if (!url || isAdUrl(url)) return false;
  const u = String(url);
  const c = String(ct).toLowerCase();
  if (/\.(vtt|srt)(\?|$)/i.test(u)) return true;
  if (c.includes('text/vtt') || c.includes('x-subrip') || c.includes('application/ttml')) return true;
  return false;
}

function safeAbs(u, base) {
  try { return new URL(u, base).href; } catch { return null; }
}

function extractStreamsFromJsonText(text, baseUrl = '') {
  const results = [];
  if (!text) return results;
  let parsed;
  try { parsed = JSON.parse(text); } catch { return results; }

  const walk = (node, inheritedLabel = '') => {
    if (!node) return;
    if (Array.isArray(node)) { node.forEach(item => walk(item, inheritedLabel)); return; }
    if (typeof node === 'object') {
      const label = node.label || node.name || node.title || node.audio || node.language || node.lang || node.server || inheritedLabel || '';
      for (const [k, v] of Object.entries(node)) {
        const kl = k.toLowerCase();
        if (typeof v === 'string') {
          const looksStream = /\.(m3u8|mpd|mp4|mkv|webm)(\?|$)/i.test(v) ||
            ((kl === 'url' || kl === 'file' || kl === 'src' || kl === 'link' || kl === 'stream' || kl === 'playlist' || kl === 'source' || kl === 'manifest') &&
             (/^https?:\/\//i.test(v) || v.startsWith('/')) &&
             !/\.(jpg|jpeg|png|gif|webp|css|js|woff2?|svg|ico)(\?|$)/i.test(v));
          if (looksStream) {
            const cleaned = v.replace(/\\\//g, '/');
            const abs = baseUrl ? safeAbs(cleaned, baseUrl) : cleaned;
            if (abs) {
              const inferred = inferLabelFromUrl(abs);
              let kind = 'hls';
              if (/\.mpd(\?|$)/i.test(abs)) kind = 'dash';
              else if (/\.(mp4|mkv|webm)(\?|$)/i.test(abs) && !/\.m3u8/i.test(abs)) kind = 'mp4';
              results.push({ url: abs, kind, label: String(label || inferred || '').trim() });
            }
          }
        } else if (v && typeof v === 'object') {
          walk(v, label);
        }
      }
    }
  };
  walk(parsed);
  return results;
}

function extractSubtitlesFromJsonText(text, baseUrl = '') {
  const results = [];
  if (!text) return results;
  let parsed;
  try { parsed = JSON.parse(text); } catch { return results; }

  const walk = (node, inheritedLabel = '') => {
    if (!node) return;
    if (Array.isArray(node)) { node.forEach(item => walk(item, inheritedLabel)); return; }
    if (typeof node === 'object') {
      const label = node.label || node.name || node.language || node.lang || node.srclang || inheritedLabel || '';
      for (const v of Object.values(node)) {
        if (typeof v === 'string' && /\.(vtt|srt)(\?|$)/i.test(v)) {
          const cleaned = v.replace(/\\\//g, '/');
          const abs = baseUrl ? safeAbs(cleaned, baseUrl) : cleaned;
          if (abs) results.push({ url: abs, label: String(label || 'Subtitle').trim() });
        } else if (v && typeof v === 'object') {
          walk(v, label);
        }
      }
    }
  };
  walk(parsed);
  return results;
}

async function fetchWithTimeout(url, options, timeoutMs = VALIDATE_FETCH_TIMEOUT) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: ctrl.signal });
    clearTimeout(timer);
    return res;
  } catch (e) {
    clearTimeout(timer);
    throw e;
  }
}

async function fetchWithModes(url, baseHeaders, cookie, modesCount = 4) {
  let urlObj;
  try { urlObj = new URL(url); } catch { return null; }
  const origin = urlObj.origin;

  for (let mode = 0; mode < modesCount; mode++) {
    const headers = { ...baseHeaders };
    if (mode === 1) { headers['referer'] = origin + '/'; headers['origin'] = origin; }
    else if (mode === 2) { delete headers['origin']; headers['referer'] = origin + '/'; }
    else if (mode === 3) { delete headers['origin']; delete headers['referer']; }
    if (cookie) headers['cookie'] = cookie;
    headers['accept-encoding'] = 'identity';

    try {
      const res = await fetchWithTimeout(url, { method: 'GET', headers, redirect: 'follow' }, VALIDATE_FETCH_TIMEOUT);
      if ([401, 403, 404].includes(res.status)) {
        try { await res.text(); } catch {}
        continue;
      }
      return { res, mode };
    } catch (e) {}
  }
  return null;
}

async function validateMPD(url, baseHeaders, cookie) {
  const r1 = await fetchWithModes(url, baseHeaders, cookie);
  if (!r1) return { ok: false, reason: 'mpd fetch failed' };
  const { res: res1 } = r1;
  if (!res1.ok) return { ok: false, reason: 'mpd http ' + res1.status };
  const text1 = await res1.text();
  if (!/<MPD[\s>]/i.test(text1)) return { ok: false, reason: 'not valid mpd' };
  if (/<ContentProtection/i.test(text1)) return { ok: false, reason: 'DRM protected (MPD)' };
  return { ok: true, finalUrl: res1.url || url };
}

async function validateM3U8(url, baseHeaders, cookie) {
  const r1 = await fetchWithModes(url, baseHeaders, cookie);
  if (!r1) return { ok: false, reason: 'master fetch failed' };
  const { res: res1 } = r1;
  if (!res1.ok) return { ok: false, reason: 'master http ' + res1.status };

  const text1 = await res1.text();
  if (!text1.includes('#EXTM3U')) return { ok: false, reason: 'not m3u8' };
  if (/METHOD=SAMPLE-AES|skd:\/\//i.test(text1)) return { ok: false, reason: 'DRM protected' };

  const finalMasterUrl = res1.url || url;
  let variantText = text1;
  let variantUrl = finalMasterUrl;
  const childVariantUrls = new Set();
  const audioTrackUris = new Set();
  const hlsAudioTracks = [];
  const hlsSubtitleTracks = [];
  const extraSubtitles = [];

  const mediaRe = /#EXT-X-MEDIA:([^\r\n]+)/gi;
  let mm;
  while ((mm = mediaRe.exec(text1)) !== null) {
    const attrs = mm[1];
    const typeM = attrs.match(/TYPE=([^,\s]+)/i);
    const nameM = attrs.match(/NAME="([^"]+)"/i) || attrs.match(/NAME=([^,\s]+)/i);
    const langM = attrs.match(/LANGUAGE="([^"]+)"/i) || attrs.match(/LANGUAGE=([^,\s]+)/i);
    const defM = attrs.match(/DEFAULT=(YES|NO)/i);
    const uriM = attrs.match(/URI="([^"]+)"/i);
    const groupM = attrs.match(/GROUP-ID="([^"]+)"/i);

    if (typeM) {
      const tp = typeM[1].toUpperCase();
      const name = nameM ? nameM[1] : (tp === 'AUDIO' ? 'Audio' : 'Subtitle');
      const language = langM ? langM[1] : '';
      const isDefault = defM ? /YES/i.test(defM[1]) : false;
      const groupId = groupM ? groupM[1] : '';
      const absUri = uriM ? safeAbs(uriM[1].replace(/\\\//g, '/'), finalMasterUrl) : null;

      if (tp === 'AUDIO' && absUri) {
        audioTrackUris.add(normalizeUrlKey(absUri));
        hlsAudioTracks.push({ name: inferLabelFromUrl(absUri) || name, rawName: name, language, default: isDefault, groupId, uri: absUri });
      } else if (tp === 'SUBTITLES') {
        hlsSubtitleTracks.push({ name: inferLabelFromUrl(absUri || '') || name, rawName: name, language, default: isDefault, uri: absUri || '' });
        if (absUri) extraSubtitles.push({ url: absUri, label: name || language || 'Subtitle' });
      }
    }
  }

  if (/#EXT-X-STREAM-INF/i.test(text1)) {
    const lines = text1.split(/\r?\n/);
    let firstVariant = null;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].trim().startsWith('#EXT-X-STREAM-INF')) {
        for (let j = i + 1; j < lines.length; j++) {
          const l = lines[j].trim();
          if (l && !l.startsWith('#')) {
            const abs = safeAbs(l, finalMasterUrl);
            if (abs) {
              childVariantUrls.add(abs);
              childVariantUrls.add(normalizeUrlKey(abs));
              if (!firstVariant) firstVariant = abs;
            }
            break;
          }
        }
      }
    }
    if (!firstVariant) return { ok: false, reason: 'no variant found' };
    variantUrl = firstVariant;

    const r2 = await fetchWithModes(variantUrl, baseHeaders, cookie);
    if (!r2) return { ok: false, reason: 'variant fetch failed' };
    if (!r2.res.ok) return { ok: false, reason: 'variant http ' + r2.res.status };
    variantText = await r2.res.text();
    if (!variantText.includes('#EXTM3U')) return { ok: false, reason: 'variant not m3u8' };
    if (/METHOD=SAMPLE-AES|skd:\/\//i.test(variantText)) return { ok: false, reason: 'DRM protected' };
  }

  const uriMatches = [...variantText.matchAll(/URI="([^"]+)"/g)].map(m => m[1]);
  for (const uri of uriMatches) {
    if (/^(data:|blob:)/i.test(uri)) continue;
    const abs = safeAbs(uri, variantUrl);
    if (!abs) continue;
    const r = await fetchWithModes(abs, baseHeaders, cookie);
    if (!r || !r.res.ok) return { ok: false, reason: 'uri fetch failed' };
    try { await r.res.body?.cancel(); } catch {}
  }

  const segLines = variantText.split(/\r?\n/).map(s => s.trim()).filter(s => s && !s.startsWith('#'));
  if (!segLines.length) return { ok: false, reason: 'no segments' };
  const segAbs = safeAbs(segLines[0], variantUrl);
  if (!segAbs) return { ok: false, reason: 'bad segment url' };

  try {
    const headers = { ...baseHeaders, 'accept-encoding': 'identity', 'range': 'bytes=0-2047' };
    if (cookie) headers['cookie'] = cookie;
    const sr = await fetchWithTimeout(segAbs, { headers }, VALIDATE_FETCH_TIMEOUT);
    if (!sr.ok && sr.status !== 206) return { ok: false, reason: 'segment http ' + sr.status };
    try { await sr.body?.cancel(); } catch {}
  } catch (e) {
    return { ok: false, reason: 'segment fetch failed' };
  }

  return { ok: true, finalUrl: finalMasterUrl, hlsAudioTracks, hlsSubtitleTracks, extraSubtitles, childVariantUrls, audioTrackUris };
}

async function validateCandidate(candidate, cookies) {
  const cookieHdr = buildCookieHeader(cookies, candidate.streamUrl);
  const baseHeaders = {
    'user-agent': UA,
    'accept': '*/*',
    'accept-language': 'en-US,en;q=0.9,hi;q=0.8',
    'referer': candidate.headers?.referer || candidate.pageUrl,
  };
  if (candidate.headers?.origin) baseHeaders['origin'] = candidate.headers.origin;

  if (candidate.kind === 'hls') {
    const v = await validateM3U8(candidate.streamUrl, baseHeaders, cookieHdr);
    if (!v.ok) return { ok: false, reason: v.reason };
    return { ok: true, finalUrl: v.finalUrl, hlsAudioTracks: v.hlsAudioTracks, hlsSubtitleTracks: v.hlsSubtitleTracks, extraSubtitles: v.extraSubtitles, childVariantUrls: v.childVariantUrls, audioTrackUris: v.audioTrackUris };
  }
  if (candidate.kind === 'dash') {
    const v = await validateMPD(candidate.streamUrl, baseHeaders, cookieHdr);
    if (!v.ok) return { ok: false, reason: v.reason };
    return { ok: true, finalUrl: v.finalUrl };
  }
  const r = await fetchWithModes(candidate.streamUrl, baseHeaders, cookieHdr);
  if (!r || !r.res.ok) return { ok: false, reason: 'http fail' };
  return { ok: true, finalUrl: r.res.url || candidate.streamUrl };
}

async function sniffProviderUrl(provider, targetUrl, timeoutMs) {
  const browser = await getBrowser();
  const context = await browser.createBrowserContext();
  const page = await context.newPage();

  await page.setUserAgent(UA);
  await page.setViewport({ width: 1280, height: 720 });
  await page.setExtraHTTPHeaders({
    'Accept-Language': 'en-IN,en;q=0.9,hi-IN;q=0.8,hi;q=0.7',
    'sec-ch-ua': '"Microsoft Edge";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
    'sec-ch-ua-mobile': '?0',
    'sec-ch-ua-platform': '"Windows"',
  });

  await page.evaluateOnNewDocument(() => {
    try { Object.defineProperty(navigator, 'webdriver', { get: () => false }); } catch (e) {}
    try {
      const fakeWin = () => {
        const w = { closed: false, focus(){}, blur(){}, close(){ w.closed = true; }, postMessage(){}, location: { href: '', replace(){}, assign(){} }, document: { write(){}, close(){}, body: {} } };
        return w;
      };
      window.open = function(){ return fakeWin(); };
    } catch (e) {}
    try { window.alert = () => {}; } catch (e) {}
    try { window.confirm = () => false; } catch (e) {}
    try { window.prompt = () => null; } catch (e) {}
  });

  const validStreams = [];
  const validSubtitles = [];
  const seenStreamUrls = new Set();
  const seenSubUrls = new Set();
  const pendingCandidates = new Set();
  const childVariantKeys = new Set();
  const audioOnlyKeys = new Set();
  let firstFoundAt = 0;
  let anyHlsAudioTracks = [];
  let anyHlsSubtitleTracks = [];
  let activeLabelHint = '';

  const onTargetCreated = async (target) => {
    try {
      if (target.type() !== 'page') return;
      const popup = await target.page();
      if (!popup || popup === page) return;
      setTimeout(() => popup.close().catch(() => {}), 2500);
    } catch {}
  };
  browser.on('targetcreated', onTargetCreated);

  const addSubtitleCandidate = async (url, headers, pageUrl, label = '') => {
    if (!url) return;
    const norm = normalizeUrlKey(url);
    if (seenSubUrls.has(url) || seenSubUrls.has(norm)) return;
    seenSubUrls.add(url);
    seenSubUrls.add(norm);
    validSubtitles.push({
      subtitleUrl: url, label: label || 'Subtitle',
      headers: { referer: headers?.referer || pageUrl, origin: headers?.origin || new URL(pageUrl).origin },
    });
  };

  const addStreamCandidate = async (url, kind, headers, pageUrl, label = '') => {
    if (!url) return;
    const normKey = normalizeUrlKey(url);
    if (childVariantKeys.has(url) || childVariantKeys.has(normKey)) return;
    if (audioOnlyKeys.has(url) || audioOnlyKeys.has(normKey)) return;
    if (seenStreamUrls.has(url) || seenStreamUrls.has(normKey) || pendingCandidates.has(url)) return;

    pendingCandidates.add(url);

    let inferred = label || inferLabelFromUrl(url) || '';
    if (activeLabelHint) {
      if (!inferred) inferred = activeLabelHint;
      else if (!inferred.toLowerCase().includes(activeLabelHint.toLowerCase()) && !activeLabelHint.toLowerCase().includes(inferred.toLowerCase())) {
        inferred = `${activeLabelHint} - ${inferred}`;
      } else inferred = activeLabelHint;
    }

    const cand = {
      provider: provider.id, providerName: provider.name,
      streamUrl: url, kind, label: inferred || '',
      headers: { referer: headers?.referer || pageUrl, origin: headers?.origin || new URL(pageUrl).origin },
      pageUrl,
    };

    const cookies = await page.cookies().catch(() => []);
    const valid = await validateCandidate(cand, cookies);
    pendingCandidates.delete(url);

    if (valid.ok) {
      if (valid.childVariantUrls) for (const cv of valid.childVariantUrls) childVariantKeys.add(cv);
      if (valid.audioTrackUris) for (const au of valid.audioTrackUris) audioOnlyKeys.add(au);
      if (valid.hlsAudioTracks && valid.hlsAudioTracks.length) anyHlsAudioTracks = valid.hlsAudioTracks;
      if (valid.hlsSubtitleTracks && valid.hlsSubtitleTracks.length) anyHlsSubtitleTracks = valid.hlsSubtitleTracks;
      if (valid.extraSubtitles && valid.extraSubtitles.length) {
        for (const s of valid.extraSubtitles) await addSubtitleCandidate(s.url, headers, pageUrl, s.label);
      }

      const finalU = valid.finalUrl || url;
      const finalKey = normalizeUrlKey(finalU);
      if (seenStreamUrls.has(finalU) || seenStreamUrls.has(finalKey)) return;
      seenStreamUrls.add(url); seenStreamUrls.add(normKey);
      seenStreamUrls.add(finalU); seenStreamUrls.add(finalKey);

      if (!firstFoundAt) firstFoundAt = Date.now();
      const lbl = inferred || inferLabelFromUrl(finalU) || '';
      validStreams.push({
        ...cand, label: lbl, finalUrl: finalU, cookies,
        hlsAudioTracks: valid.hlsAudioTracks || [],
        hlsSubtitleTracks: valid.hlsSubtitleTracks || [],
      });
      console.log(`[${provider.id}] VALID STREAM (${validStreams.length}) [${kind}]: ${finalU} ${lbl ? '['+lbl+']' : ''}`);
    } else {
      console.log(`[${provider.id}] rejected (${valid.reason}): ${url.slice(0, 100)}`);
    }
  };

  page.on('response', async (res) => {
    try {
      const url = res.url();
      const status = res.status();
      if (status < 200 || status >= 400) return;
      const ct = (res.headers()['content-type'] || '').toLowerCase();
      let hdrs = {};
      try { hdrs = res.request().headers(); } catch { hdrs = {}; }

      if (isSubtitleCandidate(url, ct)) { await addSubtitleCandidate(url, hdrs, targetUrl); return; }
      const kind = isStreamCandidate(url, ct);
      if (kind) { await addStreamCandidate(url, kind, hdrs, targetUrl); return; }

      if (ct.includes('json')) {
        const txt = await res.text().catch(() => '');
        if (txt && txt.length < 800000) {
          const streams = extractStreamsFromJsonText(txt, url);
          for (const s of streams) await addStreamCandidate(s.url, s.kind, hdrs, targetUrl, s.label);
          const subs = extractSubtitlesFromJsonText(txt, url);
          for (const s of subs) await addSubtitleCandidate(s.url, hdrs, targetUrl, s.label);
        }
      }
    } catch (e) {}
  });

  page.on('request', (req) => {
    try {
      const url = req.url();
      const rt = req.resourceType();
      if (rt === 'media' || rt === 'xhr' || rt === 'fetch') {
        const kind = isStreamCandidate(url, '');
        if (kind) addStreamCandidate(url, kind, req.headers(), targetUrl).catch(() => {});
      }
    } catch (e) {}
  });

  const effectiveTimeout = timeoutMs;
  const deadline = Date.now() + effectiveTimeout;

  try {
    console.log(`[${provider.id}] opening ${targetUrl} (timeout ${effectiveTimeout}ms)`);
    await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: Math.min(effectiveTimeout, 10000) }).catch(() => {});

    let lastClick = 0, lastExtraAttempt = 0, extraDoneAt = 0;
    const start = Date.now();

    const nxshaTargets = ['CastVid', 'Multi-bill', 'Multi-Bill', 'Multi-Language', 'Multi-Lang', 'Nitro', 'StreamFX'];
    const nxshaTried = new Set();
    let nxshaPhaseDone = false;

    const tryClickPlayInFrames = async () => {
      for (const fr of page.frames()) {
        try {
          await fr.evaluate(() => {
            const v = document.querySelector('video');
            if (v) { try { v.click(); v.play?.().catch(() => {}); } catch {} }
            const sel = '.vjs-big-play-button, .jw-icon-playback, .plyr__control--overlaid, [class*="play" i], [aria-label*="play" i], button';
            const btns = document.querySelectorAll(sel);
            for (const b of btns) {
              const t = (b.textContent || '').toLowerCase();
              const a = (b.getAttribute('aria-label') || '').toLowerCase();
              if (b.matches('.vjs-big-play-button, .jw-icon-playback, .plyr__control--overlaid') || t.includes('play') || a.includes('play')) {
                try { b.click(); } catch {}
              }
            }
          });
        } catch {}
      }
    };

    const tryClickSidebarText = async (targets) => {
      for (const txt of targets) {
        if (nxshaTried.has(txt)) continue;
        try {
          const clicked = await page.evaluate(({ txt }) => {
            const lower = txt.toLowerCase();
            const elements = Array.from(document.querySelectorAll('*'));
            for (const el of elements) {
              const ownText = (el.textContent || '').trim().toLowerCase();
              if (ownText !== lower) continue;
              const style = window.getComputedStyle(el);
              if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') continue;
              const rect = el.getBoundingClientRect();
              if (rect.width === 0 || rect.height === 0) continue;
              if (rect.x < 340 && rect.width < 380) {
                el.click();
                return true;
              }
            }
            for (const el of elements) {
              const text = (el.textContent || '').trim().toLowerCase();
              if (!text.includes(lower) || text.length > txt.length + 30) continue;
              const style = window.getComputedStyle(el);
              if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') continue;
              const rect = el.getBoundingClientRect();
              if (rect.width === 0 || rect.height === 0) continue;
              if (rect.x < 340 && rect.width < 380) {
                el.click();
                return true;
              }
            }
            return false;
          }, { txt });
          if (clicked) return txt;
        } catch {}
      }
      return null;
    };

    while (Date.now() < deadline) {
      if (provider.id === 'nxsha') {
        if (nxshaPhaseDone && Date.now() - extraDoneAt > 4000 && validStreams.length > 0) break;
        if (Date.now() - start > effectiveTimeout - 3000 && validStreams.length > 0) break;
      } else if (provider.id === 'vidrift') {
        if (extraDoneAt && Date.now() - extraDoneAt > 4000 && validStreams.length > 0) break;
      } else {
        if (validStreams.length > 0 && Date.now() - firstFoundAt > MULTI_GRACE_MS) break;
      }

      if (Date.now() - lastClick > 2000) {
        lastClick = Date.now();
        await page.mouse.click(640, 360).catch(() => {});
        await tryClickPlayInFrames().catch(() => {});
      }

      if (provider.id === 'vidrift' && !extraDoneAt && Date.now() - lastExtraAttempt > 2500) {
        lastExtraAttempt = Date.now();
        let clickedAny = false;
        try {
          const panelVisible = async () => await page.evaluate(() => {
            const els = Array.from(document.querySelectorAll('*'));
            for (const el of els) {
              const t = (el.textContent || '').trim().toLowerCase();
              if (t === 'audio' || t.startsWith('audio ')) {
                const r = el.getBoundingClientRect();
                if (r.width > 0 && r.height > 0) return true;
              }
            }
            return false;
          }).catch(() => false);

          const openMenu = async () => {
            if (await panelVisible()) return true;
            const clickedBtn = await page.evaluate(() => {
              const els = Array.from(document.querySelectorAll('button, [role="button"], svg'));
              for (let i = els.length - 1; i >= 0; i--) {
                const r = els[i].getBoundingClientRect();
                if (r.width > 0 && r.height > 0 && r.x > 700 && r.y > 400) {
                  els[i].click();
                  return true;
                }
              }
              return false;
            }).catch(() => false);
            if (clickedBtn) {
              await sleep(350);
              if (await panelVisible()) return true;
            }
            await page.evaluate(() => {
              const sels = ['[aria-label*="setting" i]', '[title*="setting" i]', '[aria-label*="audio" i]', '[title*="audio" i]'];
              for (const s of sels) {
                const el = document.querySelector(s);
                if (el) { el.click(); return; }
              }
            }).catch(() => {});
            await sleep(450);
            return await panelVisible();
          };

          const targets = [
            { text: 'Hindi BigBang', wait: 3000 },
            { text: 'Hindi', wait: 3000 },
            { text: 'English BigBang', wait: 1800 },
          ];

          for (const t of targets) {
            await openMenu();
            activeLabelHint = t.text;
            const clicked = await page.evaluate(({ text }) => {
              const lower = text.toLowerCase();
              const els = Array.from(document.querySelectorAll('*'));
              for (const el of els) {
                const txt = (el.textContent || '').trim().toLowerCase();
                if (txt === lower) {
                  const r = el.getBoundingClientRect();
                  if (r.width > 0 && r.height > 0) { el.click(); return true; }
                }
              }
              return false;
            }, { text: t.text }).catch(() => false);
            if (clicked) {
              clickedAny = true;
              await sleep(t.wait);
              await tryClickPlayInFrames().catch(() => {});
            }
            activeLabelHint = '';
          }
        } catch (e) {}
        if (clickedAny) extraDoneAt = Date.now();
      }

      if (provider.id === 'nxsha' && !nxshaPhaseDone && Date.now() - lastExtraAttempt > 2600) {
        lastExtraAttempt = Date.now();
        if (Date.now() - start > 4500) {
          const clicked = await tryClickSidebarText(nxshaTargets);
          if (clicked) {
            nxshaTried.add(clicked);
            activeLabelHint = clicked;
            await sleep(2600);
            await tryClickPlayInFrames().catch(() => {});
            activeLabelHint = '';
            if (nxshaTried.size >= 3 || Date.now() - start > 19000) {
              nxshaPhaseDone = true;
              extraDoneAt = Date.now();
            }
          } else if (Date.now() - start > 15000) {
            nxshaPhaseDone = true;
            extraDoneAt = Date.now();
          }
        }
      }

      await sleep(450);
    }

    if (!validStreams.length) {
      console.log(`[${provider.id}] FAILED: no valid stream`);
      return null;
    }

    let primary = validStreams.find(s => streamHasHindi(s) && !streamIsTamilOnly(s))
      || validStreams.find(s => /castvid/i.test(s.label || '') && !streamIsTamilOnly(s))
      || validStreams.find(s => (s.hlsAudioTracks && s.hlsAudioTracks.length > 1) && !streamIsTamilOnly(s))
      || validStreams.find(s => /hindi/i.test(s.label) && !/tamil/i.test(s.label))
      || validStreams.find(s => /multi/i.test(s.label))
      || validStreams.find(s => /english/i.test(s.label))
      || validStreams[0];

    const ordered = [];
    const seenKey = new Set();
    const pushUnique = (s) => {
      if (!s) return;
      const key = (s.finalUrl || s.streamUrl) + '|' + (s.label || '');
      if (seenKey.has(key)) return;
      seenKey.add(key);
      ordered.push(s);
    };

    pushUnique(primary);
    for (const s of validStreams) {
      if (s !== primary && (/castvid/i.test(s.label || '') || streamHasHindi(s)) && !streamIsTamilOnly(s)) pushUnique(s);
    }
    for (const s of validStreams) {
      if (!ordered.includes(s) && !streamIsTamilOnly(s)) pushUnique(s);
    }
    for (const s of validStreams) {
      if (!ordered.includes(s)) pushUnique(s);
    }

    return {
      provider: provider.id,
      providerName: provider.name,
      streamUrl: primary.streamUrl,
      finalUrl: primary.finalUrl || primary.streamUrl,
      kind: primary.kind,
      headers: primary.headers,
      cookies: primary.cookies || [],
      streams: ordered,
      subtitles: validSubtitles.slice(0, 80),
      hlsAudioTracks: (primary.hlsAudioTracks && primary.hlsAudioTracks.length ? primary.hlsAudioTracks : anyHlsAudioTracks) || [],
      hlsSubtitleTracks: (primary.hlsSubtitleTracks && primary.hlsSubtitleTracks.length ? primary.hlsSubtitleTracks : anyHlsSubtitleTracks) || [],
    };
  } catch (e) {
    console.log(`[${provider.id}] ERROR: ${e.message}`);
    return null;
  } finally {
    browser.off('targetcreated', onTargetCreated);
    await page.close().catch(() => {});
    await context.close().catch(() => {});
  }
}

// ================== /api/resolve ==================
app.get('/api/resolve', async (req, res) => {
  try {
    const type = String(req.query.type || 'movie');
    const id = String(req.query.id || '').trim();
    const season = Math.max(1, parseInt(req.query.season || '1', 10));
    const episode = Math.max(1, parseInt(req.query.episode || '1', 10));
    const audio = String(req.query.audio || 'hindi');
    const forceProvider = req.query.provider ? String(req.query.provider) : null;
    const nocache = req.query.nocache === '1';
    const timeout = Math.min(26000, Math.max(6000, parseInt(req.query.timeout || String(RESOLVE_TIMEOUT), 10)));

    if (!/^\d+$/.test(id)) return res.status(400).json({ ok: false, error: 'valid numeric id required' });

    const cacheKey = `${type}:${id}:${season}:${episode}:${audio}:${forceProvider || 'auto'}`;
    const cached = getCached(cacheKey);
    if (cached && !nocache) return res.json({ ...cached, cached: true });

    const q = { id, s: season, e: episode, audio };
    let providers = PROVIDERS.slice().sort((a, b) => a.priority - b.priority);
    if (forceProvider) providers = providers.filter(p => p.id === forceProvider);
    if (!providers.length) return res.status(404).json({ ok: false, error: 'unknown provider' });

    let winner = null;
    const tried = [];

    for (const p of providers) {
      const urls = p.urls(type, q) || [];
      if (!urls.length) { tried.push({ provider: p.id, ok: false, error: 'not supported' }); continue; }
      for (const url of urls) {
        const providerTimeout = p.timeout || timeout;
        const result = await sniffProviderUrl(p, url, providerTimeout);
        tried.push({ provider: p.id, url, ok: !!result, error: result ? null : 'no valid stream found' });
        if (result) { winner = result; break; }
      }
      if (winner) break;
    }

    if (!winner) {
      return res.status(404).json({
        ok: false,
        error: forceProvider ? `Provider ${forceProvider} failed: stream nahi mila` : 'koi stream nahi mila kisi bhi provider se',
        tried
      });
    }

    const sessionToken = encodeSession({
      cookies: winner.cookies || [],
      referer: winner.headers?.referer || '',
      origin: winner.headers?.origin || '',
    });

    const host = req.headers['x-forwarded-host'] || req.headers.host;
    const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
    const baseUrl = `${proto}://${host}`;

    const makeProxy = (streamUrl) => `${baseUrl}/api/proxy?url=${encodeURIComponent(streamUrl)}&s=${sessionToken}`;
    const makeDashProxy = (streamUrl) => `${baseUrl}/api/dash/${sessionToken}/${streamUrl}`;

    const streamsOut = winner.streams.map((s, idx) => {
      const finalU = s.finalUrl || s.streamUrl;
      const lbl = s.label || inferLabelFromUrl(finalU) || (s.hlsAudioTracks && s.hlsAudioTracks.length > 1 ? 'Multi-audio' : `Source ${idx + 1}`);
      const audioText = (s.hlsAudioTracks || []).map(t => `${t.name || ''} ${t.language || ''}`).join(' ');
      const combined = `${lbl} ${audioText}`.toLowerCase();
      return {
        id: `${winner.provider}-${idx}`,
        label: lbl,
        language: /hindi|\bhin\b|\bhi\b/.test(combined) ? 'hi' : /english|\ben\b/.test(combined) ? 'en' : /tamil|\bta\b/.test(combined) ? 'ta' : '',
        kind: s.kind,
        streamUrl: finalU,
        proxyUrl: s.kind === 'dash' ? makeDashProxy(finalU) : makeProxy(finalU),
        hlsAudioTracks: s.hlsAudioTracks || [],
      };
    });

    const subsOut = winner.subtitles.map((s, idx) => ({
      id: `${winner.provider}-sub-${idx}`,
      label: s.label || `Subtitle ${idx + 1}`,
      lang: s.label ? s.label.slice(0, 2).toLowerCase() : 'en',
      subtitleUrl: s.subtitleUrl,
      proxyUrl: makeProxy(s.subtitleUrl),
    }));

    const finalPrimaryUrl = winner.finalUrl || winner.streamUrl;
    const primaryProxy = winner.kind === 'dash' ? makeDashProxy(finalPrimaryUrl) : makeProxy(finalPrimaryUrl);

    const responseData = {
      ok: true,
      sid: sessionToken,
      provider: winner.provider,
      providerName: winner.providerName,
      kind: winner.kind,
      streamUrl: finalPrimaryUrl,
      proxyUrl: primaryProxy,
      streams: streamsOut,
      subtitles: subsOut,
      hlsAudioTracks: winner.hlsAudioTracks || [],
      hlsSubtitleTracks: winner.hlsSubtitleTracks || [],
    };

    setCached(cacheKey, responseData);
    if (!forceProvider) {
      setCached(`${type}:${id}:${season}:${episode}:${audio}:${winner.provider}`, responseData);
    }

    res.json(responseData);
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// ================== Rewriters ==================
function rewriteM3U8(text, baseUrl, proxyBase, sessionToken) {
  const base = new URL(baseUrl);
  const lines = text.split(/\r?\n/);
  const out = [];
  const proxify = (abs) => `${proxyBase}?url=${encodeURIComponent(abs)}&s=${sessionToken}`;

  for (let line of lines) {
    const trimmed = line.trim();
    if (!trimmed) { out.push(line); continue; }
    if (trimmed.startsWith('#')) {
      const rewritten = trimmed.replace(/URI="([^"]+)"/g, (match, uri) => {
        if (/^(data:|blob:|skd:)/i.test(uri)) return match;
        try { return `URI="${proxify(new URL(uri, base).href)}"`; } catch { return match; }
      });
      out.push(rewritten);
      continue;
    }
    try { out.push(proxify(new URL(trimmed, base).href)); } catch { out.push(trimmed); }
  }
  return out.join('\n');
}

function rewriteMPD(text, baseUrl, dashBase) {
  const base = new URL(baseUrl);
  let out = text;

  const resolveToDashProxy = (u) => {
    try {
      const decoded = String(u).replace(/&amp;/g, '&');
      const abs = new URL(decoded, base).href;
      return `${dashBase}${abs}`;
    } catch { return u; }
  };
  const escapeXmlText = (s) => String(s).replace(/&/g, '&amp;');
  const escapeXmlAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');

  out = out.replace(/<BaseURL>([^<]+)<\/BaseURL>/gi, (match, u) => `<BaseURL>${escapeXmlText(resolveToDashProxy(u.trim()))}</BaseURL>`);
  out = out.replace(/<Location>([^<]+)<\/Location>/gi, (match, u) => `<Location>${escapeXmlText(resolveToDashProxy(u.trim()))}</Location>`);

  const attrRe = /\b(media|initialization|index|sourceURL|bitstreamSwitching)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
  out = out.replace(attrRe, (match, attr, dqVal, sqVal) => {
    const val = dqVal !== undefined ? dqVal : sqVal;
    if (!val) return match;
    const trimmed = val.trim();
    if (!/^(https?:)?\/\//i.test(trimmed) && !trimmed.startsWith('/')) return match;
    return `${attr}="${escapeXmlAttr(resolveToDashProxy(trimmed))}"`;
  });

  return out;
}

function srtToVtt(text) {
  let vtt = String(text).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  vtt = vtt.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2');
  if (!vtt.startsWith('WEBVTT')) vtt = 'WEBVTT\n\n' + vtt;
  return vtt;
}

// ================== /api/dash/:sessionToken/:url ==================
app.use('/api/dash', (req, res, next) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': '*',
      'Access-Control-Allow-Methods': 'GET,HEAD,OPTIONS',
    });
    return res.end();
  }
  next();
});

app.get(/^\/api\/dash\/([^/]+)\/(.+)$/, async (req, res) => {
  const raw = req.originalUrl || req.url || '';
  const dashIdx = raw.indexOf('/api/dash/');
  if (dashIdx === -1) return res.status(400).send('bad dash proxy url');

  const afterDash = raw.slice(dashIdx + 10);
  const slashIdx = afterDash.indexOf('/');
  if (slashIdx === -1) return res.status(400).send('bad dash proxy url');

  const sessionToken = afterDash.slice(0, slashIdx);
  let upstreamStr = afterDash.slice(slashIdx + 1).replace(/&amp;/g, '&');

  let targetUrl;
  try {
    targetUrl = new URL(upstreamStr);
  } catch {
    try {
      upstreamStr = decodeURIComponent(upstreamStr).replace(/&amp;/g, '&');
      targetUrl = new URL(upstreamStr);
    } catch {
      return res.status(400).send('bad upstream url');
    }
  }
  if (!/^https?:$/i.test(targetUrl.protocol)) return res.status(400).send('invalid protocol');

  const session = decodeSession(sessionToken);
  const cookieHdr = buildCookieHeader(session.cookies, targetUrl.href);

  const baseHeaders = {
    'user-agent': UA,
    'accept': '*/*',
    'accept-language': 'en-US,en;q=0.9,hi;q=0.8',
    'referer': session.referer || targetUrl.origin + '/',
  };
  if (session.origin) baseHeaders['origin'] = session.origin;

  try {
    let upstream = null;
    let lastStatus = 502;

    for (let mode = 0; mode < 4; mode++) {
      const headers = { ...baseHeaders, 'accept-encoding': 'identity' };
      if (mode === 1) { headers['referer'] = targetUrl.origin + '/'; headers['origin'] = targetUrl.origin; }
      else if (mode === 2) { delete headers['origin']; headers['referer'] = targetUrl.origin + '/'; }
      else if (mode === 3) { delete headers['origin']; delete headers['referer']; }
      if (cookieHdr) headers['cookie'] = cookieHdr;
      if (req.headers.range) headers['range'] = req.headers.range;

      const resFetch = await fetch(targetUrl.href, { method: 'GET', headers, redirect: 'follow' });
      lastStatus = resFetch.status;
      if (![401, 403, 404].includes(resFetch.status)) { upstream = resFetch; break; }
      try { await resFetch.arrayBuffer(); } catch {}
    }

    if (!upstream) {
      res.writeHead(lastStatus || 403, { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'text/plain' });
      return res.end('upstream failed ' + (lastStatus || 403));
    }

    const finalUrl = upstream.url || targetUrl.href;
    const ct = (upstream.headers.get('content-type') || '').toLowerCase();
    const isMPD = /\.mpd(\?|$)/i.test(finalUrl) || ct.includes('dash+xml');

    if (isMPD) {
      const text = await upstream.text();
      const host = req.headers['x-forwarded-host'] || req.headers.host;
      const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
      const dashBase = `${proto}://${host}/api/dash/${sessionToken}/`;
      const rewritten = rewriteMPD(text, finalUrl, dashBase);
      res.writeHead(200, {
        'Content-Type': 'application/dash+xml; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'no-store',
      });
      return res.end(rewritten);
    }

    const outHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Accept-Ranges',
      'Cache-Control': 'no-store',
    };
    ['content-type', 'content-range', 'accept-ranges'].forEach(h => { const v = upstream.headers.get(h); if (v) outHeaders[h] = v; });
    const cl = upstream.headers.get('content-length');
    if (cl) outHeaders['content-length'] = cl;

    res.writeHead(upstream.status, outHeaders);

    if (upstream.body) {
      const nodeStream = Readable.fromWeb(upstream.body);
      nodeStream.on('error', () => { try { res.end(); } catch {} });
      nodeStream.pipe(res);
    } else res.end();
  } catch (e) {
    res.status(502).send('dash proxy error: ' + e.message);
  }
});

// ================== /api/proxy ==================
app.options('/api/proxy', (req, res) => {
  res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'GET,HEAD,OPTIONS' });
  res.end();
});

app.get('/api/proxy', async (req, res) => {
  const target = req.query.url;
  const sessionToken = req.query.s || '';
  if (!target) return res.status(400).send('url required');

  let targetUrl;
  try { targetUrl = new URL(target); } catch { return res.status(400).send('bad url'); }

  const session = decodeSession(sessionToken);
  const cookieHdr = buildCookieHeader(session.cookies, targetUrl.href);

  const baseHeaders = {
    'user-agent': UA,
    'accept': '*/*',
    'accept-language': 'en-US,en;q=0.9,hi;q=0.8',
    'referer': session.referer || targetUrl.origin + '/',
  };
  if (session.origin) baseHeaders['origin'] = session.origin;

  try {
    let upstream = null;
    let lastStatus = 502;

    for (let mode = 0; mode < 4; mode++) {
      const headers = { ...baseHeaders, 'accept-encoding': 'identity' };
      if (mode === 1) { headers['referer'] = targetUrl.origin + '/'; headers['origin'] = targetUrl.origin; }
      else if (mode === 2) { delete headers['origin']; headers['referer'] = targetUrl.origin + '/'; }
      else if (mode === 3) { delete headers['origin']; delete headers['referer']; }
      if (cookieHdr) headers['cookie'] = cookieHdr;
      if (req.headers.range) headers['range'] = req.headers.range;

      const resFetch = await fetch(targetUrl.href, { method: 'GET', headers, redirect: 'follow' });
      lastStatus = resFetch.status;
      if (![401, 403, 404].includes(resFetch.status)) { upstream = resFetch; break; }
      try { await resFetch.arrayBuffer(); } catch {}
    }

    if (!upstream) {
      res.writeHead(lastStatus || 403, { 'Access-Control-Allow-Origin': '*' });
      return res.end();
    }

    const finalUrl = upstream.url || targetUrl.href;
    const ct = (upstream.headers.get('content-type') || '').toLowerCase();
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
    const baseUrl = `${proto}://${host}`;

    const looksM3U8 = /\.m3u8(\?|$)/i.test(finalUrl) || ct.includes('mpegurl') || ct.includes('x-mpegurl');
    if (looksM3U8) {
      const text = await upstream.text();
      const proxyBase = `${baseUrl}/api/proxy`;
      const rewritten = rewriteM3U8(text, finalUrl, proxyBase, sessionToken);
      res.writeHead(200, { 'Content-Type': 'application/vnd.apple.mpegurl; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' });
      return res.end(rewritten);
    }

    const looksMPD = /\.mpd(\?|$)/i.test(finalUrl) || ct.includes('dash+xml');
    if (looksMPD) {
      const text = await upstream.text();
      const dashBase = `${baseUrl}/api/dash/${sessionToken}/`;
      const rewritten = rewriteMPD(text, finalUrl, dashBase);
      res.writeHead(200, { 'Content-Type': 'application/dash+xml; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' });
      return res.end(rewritten);
    }

    if (/\.(vtt|srt)(\?|$)/i.test(finalUrl) || ct.includes('text/vtt') || ct.includes('x-subrip')) {
      const text = await upstream.text();
      const isSrt = /\.srt(\?|$)/i.test(finalUrl) || ct.includes('x-subrip') || !text.trim().startsWith('WEBVTT');
      const vtt = isSrt ? srtToVtt(text) : text;
      res.writeHead(200, { 'Content-Type': 'text/vtt; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' });
      return res.end(vtt);
    }

    const outHeaders = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Accept-Ranges', 'Cache-Control': 'no-store' };
    ['content-type', 'content-range', 'accept-ranges'].forEach(h => { const v = upstream.headers.get(h); if (v) outHeaders[h] = v; });
    const cl = upstream.headers.get('content-length');
    if (cl) outHeaders['content-length'] = cl;

    res.writeHead(upstream.status, outHeaders);
    if (upstream.body) {
      const nodeStream = Readable.fromWeb(upstream.body);
      nodeStream.on('error', () => { try { res.end(); } catch {} });
      nodeStream.pipe(res);
    } else res.end();
  } catch (e) {
    res.status(502).send('proxy error: ' + e.message);
  }
});

app.get('/health', (req, res) => res.json({ ok: true }));

if (require.main === module) {
  app.listen(PORT, () => console.log(`Backend running: http://localhost:${PORT}`));
}

module.exports = app;
