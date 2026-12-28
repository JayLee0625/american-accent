// 소리 분석 엔진: 문장 나누기, 높낮이 추출, 원어민과 비교
const Engine = (() => {
  const AR = 12000, HOP = 120, FPS = AR / HOP;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mean = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0;
  const quant = (a, q) => { if (!a.length) return 0; const s = Float64Array.from(a).sort(); return s[Math.round((s.length - 1) * q)]; };
  const smooth = (a, r) => { const o = new Float64Array(a.length); for (let i = 0; i < a.length; i++) { let s = 0, n = 0; for (let j = Math.max(0, i - r); j <= Math.min(a.length - 1, i + r); j++) { s += a[j]; n++; } o[i] = s / n; } return o; };

  // 24000 → 12000 등 정수배 축소 (FIR 저역 통과)
  function toAR(x, sr) {
    const k = Math.round(sr / AR); if (k <= 1) return x;
    const L = 12 * k, h = []; let sum = 0;
    for (let i = -L; i <= L; i++) { const t = i / k * 0.92, s = i ? Math.sin(Math.PI * t) / (Math.PI * t) : 1, w = 0.5 + 0.5 * Math.cos(Math.PI * i / (L + 1)); h.push(s * w); sum += s * w; }
    const o = new Float32Array(Math.floor(x.length / k));
    for (let i = 0; i < o.length; i++) { let s = 0; const c = i * k; for (let j = -L; j <= L; j++) { const p = c + j; if (p >= 0 && p < x.length) s += x[p] * h[j + L]; } o[i] = s / sum; }
    return o;
  }

  function energy(x, sr, hopSec = 0.01) {
    const h = Math.round(sr * hopSec), n = Math.floor(x.length / h), e = new Float64Array(n);
    for (let i = 0; i < n; i++) { let s = 0; for (let j = i * h; j < i * h + h; j++) s += x[j] * x[j]; e[i] = 10 * Math.log10(s / h + 1e-10); }
    return e;
  }

  // 쉼을 기준으로 문장 나누기. gap: 문장 사이로 볼 최소 쉼(초)
  function segment(x, sr, gap = 0.3) {
    const e = energy(x, sr), thr = Math.max(quant(e, 0.95) - 28, -58);
    const runs = (a, b, g) => { const o = []; let st = -1, last = -1; for (let i = a; i < b; i++) if (e[i] > thr) { if (st < 0) st = i; else if (i - last > g * 100) { o.push([st, last + 1]); st = i; } last = i; } if (st >= 0) o.push([st, last + 1]); return o; };
    let out = [];
    for (const r of runs(0, e.length, gap)) { if (r[1] - r[0] > 700) out.push(...runs(r[0], r[1], Math.min(gap, 0.16))); else out.push(r); }
    return out.filter(r => r[1] - r[0] >= 20).map(([a, b]) => ({ s: Math.max(0, a / 100 - 0.06), e: Math.min(x.length / sr, b / 100 + 0.12) }));
  }

  // 높낮이(Hz). 정규화 상호상관 + 비터비로 옥타브 오류를 줄임
  function pitch(x, e, peak) {
    const W = 480, lo = 28, hi = 190, n = e.length, C = [];
    for (let f = 0; f < n; f++) {
      const st = Math.round(f * HOP + HOP / 2 - (W + 100) / 2), c = [[0, 0.48 + clamp((peak - 22 - e[f]) / 12, 0, 1)]];
      if (st >= 0 && st + W + hi + 1 < x.length && e[f] > peak - 34) {
        const r = new Float64Array(hi + 2); let e0 = 0, m = 0;
        for (let i = 0; i < W; i++) m += x[st + i]; m /= W;
        for (let i = 0; i < W; i++) e0 += (x[st + i] - m) ** 2;
        for (let l = lo - 1; l <= hi + 1; l++) { let s = 0, el = 0; for (let i = 0; i < W; i++) { const b = x[st + i + l] - m; s += (x[st + i] - m) * b; el += b * b; } r[l] = s / Math.sqrt(e0 * el + 1e-9); }
        const k = [];
        for (let l = lo; l <= hi; l++) if (r[l] > 0.3 && r[l] >= r[l - 1] && r[l] > r[l + 1]) { const d = r[l - 1] - 2 * r[l] + r[l + 1], p = d ? 0.5 * (r[l - 1] - r[l + 1]) / d : 0; k.push([AR / (l + p), r[l] - 0.03 * Math.log2(l / lo)]); }
        k.sort((a, b) => b[1] - a[1]); c.push(...k.slice(0, 6));
      }
      C.push(c);
    }
    let prev = C[0] ? C[0].map(c => c[1]) : []; const back = [[]];
    for (let f = 1; f < n; f++) {
      const cur = [], bk = [];
      for (const [hz, st] of C[f]) { let best = -1e9, bi = 0; C[f - 1].forEach(([h0], i) => { const t = !hz && !h0 ? 0 : !hz || !h0 ? 0.14 : 0.5 * Math.abs(Math.log2(hz / h0)); if (prev[i] - t > best) { best = prev[i] - t; bi = i; } }); cur.push(best + st); bk.push(bi); }
      back.push(bk); prev = cur;
    }
    const f0 = new Float64Array(n); let i = prev.indexOf(Math.max(...prev));
    for (let f = n - 1; f >= 0; f--) { f0[f] = C[f][i][0]; i = back[f][i]; }
    for (let a = 0; a < n;) { if (!f0[a]) { a++; continue; } let b = a; while (b < n && f0[b]) b++; if (b - a < 4) f0.fill(0, a, b); a = b; }
    return f0;
  }

  // 소리의 '모양' 특징(MFCC): 원어민과 내 녹음의 같은 소리를 짝짓는 데 사용
  const N = 512, mel = f => 1127 * Math.log(1 + f / 700), inv = m => 700 * (Math.exp(m / 1127) - 1);
  const bank = (() => { const M = 24, a = mel(100), b = mel(5500), p = Array.from({ length: M + 2 }, (_, i) => inv(a + (b - a) * i / (M + 1)) * N / AR); return Array.from({ length: M }, (_, m) => { const o = []; for (let k = Math.ceil(p[m]); k < p[m + 2]; k++) o.push([k, k < p[m + 1] ? (k - p[m]) / (p[m + 1] - p[m]) : (p[m + 2] - k) / (p[m + 2] - p[m + 1])]); return o; }); })();
  function fft(re, im) {
    for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
    for (let L = 2; L <= N; L <<= 1) { const w = -2 * Math.PI / L; for (let k = 0; k < L / 2; k++) { const c = Math.cos(w * k), s = Math.sin(w * k); for (let i = k; i < N; i += L) { const j = i + L / 2, r = re[j] * c - im[j] * s, q = re[j] * s + im[j] * c; re[j] = re[i] - r; im[j] = im[i] - q; re[i] += r; im[i] += q; } } }
  }
  function mfcc(x, n) {
    const out = [];
    for (let f = 0; f < n; f++) {
      const re = new Float64Array(N), im = new Float64Array(N), st = Math.round(f * HOP + HOP / 2 - 150);
      for (let i = 0; i < 300; i++) { const p = st + i, v = p > 0 && p < x.length ? x[p] - 0.95 * x[p - 1] : 0; re[i] = v * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / 299)); }
      fft(re, im);
      const lm = bank.map(b => { let s = 0; for (const [k, w] of b) s += w * (re[k] ** 2 + im[k] ** 2); return Math.log(s + 1e-7); });
      out.push(Array.from({ length: 13 }, (_, c) => { let s = 0; lm.forEach((v, m) => s += v * Math.cos(Math.PI * c * (m + 0.5) / 24)); return s; }));
    }
    for (let c = 0; c < 13; c++) { const col = out.map(v => v[c]), m = mean(col), s = Math.sqrt(mean(col.map(v => (v - m) ** 2))) + 1e-6; out.forEach(v => v[c] = (v[c] - m) / s); }
    return out;
  }

  // 한 문장 분석. 앞뒤 무음을 떼고 반음 단위 억양선을 만든다
  function analyze(raw, sr) {
    let x = toAR(raw, sr); const full = energy(x, AR), pk = quant(full, 0.97), floor = quant(full, 0.05);
    let a = 0, b = full.length; const on = i => full[i] > pk - 26 && full[Math.min(i + 3, full.length - 1)] > pk - 30;
    while (a < b && !on(a)) a++; while (b > a && !(full[b - 1] > pk - 28)) b--;
    a = Math.max(0, a - 4); b = Math.min(full.length, b + 5);
    x = x.slice(a * HOP, b * HOP); const e = energy(x, AR), n = e.length;
    if (n < 12) return { ok: false, why: 'short', n, dur: n / FPS };
    const f0 = pitch(x, e, pk), hz = f0.filter(v => v > 0), med = quant(hz, 0.5) || 1;
    let st = Array.from(f0, v => v ? 12 * Math.log2(v / med) : null);
    // 중앙값 필터로 튀는 점 제거, 갈라진 소리로 크게 벗어난 점 제외
    st = st.map((v, i) => { if (v === null) return null; const w = []; for (let j = i - 2; j <= i + 2; j++) if (st[j] != null) w.push(st[j]); return quant(w, 0.5); }).map(v => v !== null && Math.abs(v) > 17 ? null : v);
    const v = st.filter(q => q !== null); let peakAmp = 0, clip = 0; for (const s of raw) { const q = Math.abs(s); if (q > peakAmp) peakAmp = q; if (q > 0.985) clip++; }
    const ok = v.length >= 12 && v.length / n > 0.15;
    return { ok, why: ok ? '' : 'voice', x, n, dur: n / FPS, lead: a / FPS, e, pk, st, med, range: quant(v, 0.92) - quant(v, 0.08), snr: pk - floor, clip: clip / raw.length, peakAmp };
  }

  function dtw(A, B) {
    const n = A.length, m = B.length, D = new Float64Array(n * m).fill(1e9), P = new Uint8Array(n * m), band = Math.max(12, 0.3 * m);
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      if (Math.abs(j - i * (m - 1) / Math.max(1, n - 1)) > band) continue;
      let d = 0; for (let c = 0; c < 13; c++) d += (A[i][c] - B[j][c]) ** 2; d = Math.sqrt(d);
      if (!i && !j) { D[0] = d; continue; }
      const g = i && j ? D[(i - 1) * m + j - 1] + d : 1e9, u = i ? D[(i - 1) * m + j] + d * 1.15 : 1e9, l = j ? D[i * m + j - 1] + d * 1.15 : 1e9, k = i * m + j;
      if (g <= u && g <= l) { D[k] = g; P[k] = 0; } else if (u <= l) { D[k] = u; P[k] = 1; } else { D[k] = l; P[k] = 2; }
    }
    const map = Array.from({ length: n }, () => []); let i = n - 1, j = m - 1, L = 0;
    for (;;) { map[i].push(j); L++; if (!i && !j) break; const p = P[i * m + j]; if (p === 0) { i--; j--; } else if (p === 1) i--; else j--; }
    return { map: smooth(map.map(mean), 3), cost: D[n * m - 1] / L };
  }

  const fill = st => { const o = st.slice(); let last = null; for (let i = 0; i < o.length; i++) { if (o[i] !== null) { if (last === null) for (let k = 0; k < i; k++) o[k] = o[i]; else for (let k = last + 1; k < i; k++) o[k] = o[last] + (o[i] - o[last]) * (k - last) / (i - last); last = i; } } if (last !== null) for (let k = last + 1; k < o.length; k++) o[k] = o[last]; return o.map(v => v ?? 0); };
  const z = a => { const m = mean(a), s = Math.sqrt(mean(Array.from(a, v => (v - m) ** 2))) + 1e-6; return Array.from(a, v => (v - m) / s); };
  const corr = (a, b) => { const p = z(a), q = z(b); return mean(p.map((v, i) => v * q[i])); };
  // 강세의 세기: 높이와 크기를 합친 곡선
  function prominence(A) { const e = Array.from(A.e, v => Math.max(v, A.pk - 28) - A.pk), s = fill(A.st); return smooth(e.map((v, i) => v / 6 + clamp(s[i], -10, 10) / 4), 7); }
  const at = (a, t) => { const i = clamp(t, 0, a.length - 1), k = Math.floor(i), f = i - k; return a[k] * (1 - f) + a[Math.min(k + 1, a.length - 1)] * f; };
  function ending(A) { const v = A.st.map((s, i) => [i, s]).filter(q => q[1] !== null); const t = v.slice(-Math.min(35, Math.ceil(v.length * 0.4))); const k = Math.max(3, Math.floor(t.length / 4)); return mean(t.slice(-k).map(q => q[1])) - mean(t.slice(0, k).map(q => q[1])); }

  // 원어민(A)과 나(B) 비교. hum=true면 단어 없이 억양만
  function compare(A, B, hum) {
    if (!B.ok) return { ok: false, why: B.why };
    if (B.clip > 0.002) return { ok: false, why: 'clip' };
    if (B.snr < 15) return { ok: false, why: 'noise' };
    if (B.dur < A.dur * 0.4 || B.dur > A.dur * 2.6) return { ok: false, why: 'length' };
    const lin = Float64Array.from({ length: A.n }, (_, i) => i * (B.n - 1) / (A.n - 1));
    const { map, cost } = hum ? { map: lin, cost: 0 } : dtw(mfcc(A.x, A.n), mfcc(B.x, B.n));
    const a = [], b = [], over = [];
    for (let i = 0; i < A.n; i++) { const u = B.st[Math.round(map[i])]; over.push(u ?? null); if (A.st[i] !== null && u != null) { a.push(A.st[i]); b.push(u); } }
    if (a.length < 10) return { ok: false, why: 'voice' };
    const ma = mean(a), mb = mean(b), rms = Math.sqrt(mean(a.map((v, i) => (v - ma - b[i] + mb) ** 2))), sd = Math.sqrt(mean(a.map(v => (v - ma) ** 2)));
    const r = corr(smooth(a, 3), smooth(b, 3)), flat = clamp((sd - 0.6) / 1.2, 0, 1);
    const shape0 = clamp(flat * clamp(100 * (r + 0.05) / 0.95, 0, 100) + (1 - flat) * (105 - 22 * rms), 0, 100);
    const q = (B.range + 0.5) / (A.range + 0.5), range = clamp(100 * Math.min(q, 1 / q) ** 0.9 + 6, 0, 100);
    // 거의 움직이지 않은 억양은 모양이 비슷해도 낮게 본다
    const shape = A.range > 2 ? shape0 * Math.min(1, 0.3 + q * 1.3) : shape0;
    const pa = prominence(A), pb0 = prominence(B), pb = Array.from(map, t => at(pb0, t)), pr = corr(pa, pb);
    const edge = Math.min(6, A.n >> 3), top = p => { let k = edge; for (let i = edge; i < A.n - edge; i++) if (p[i] > p[k]) k = i; return k; };
    const ta = top(pa), tb = top(pb), off = (tb - ta) / FPS, near = pa[ta] - pa[tb] < 0.35 || Math.abs(off) < 0.12;
    const stress = clamp(100 * clamp(pr + 0.05, 0, 1) * 0.6 + 40 * (near ? 1 : clamp(1 - Math.abs(off) / 0.6, 0, 1)), 0, 100);
    const K = Math.max(3, Math.round(A.dur / 0.18)), dev = []; for (let k = 0; k < K; k++) { const d = at(map, (k + 1) * (A.n - 1) / K) - at(map, k * (A.n - 1) / K); dev.push(Math.log(Math.max(d, 1) * K / (B.n - 1))); }
    const rate = B.dur / A.dur, rhythm = hum ? clamp(100 - 90 * Math.abs(Math.log(rate)), 0, 100) : clamp(108 - 110 * mean(dev.map(Math.abs)) - 35 * Math.max(0, Math.abs(Math.log(rate)) - 0.18), 0, 100);
    const s = { shape, range, stress, rhythm }, w = hum ? { shape: .55, range: .3, stress: 0, rhythm: .15 } : { shape: .35, range: .2, stress: .25, rhythm: .2 };
    const total = Object.keys(s).reduce((t, k) => t + s[k] * w[k], 0), ea = ending(A), eb = ending(B);
    // 가장 고칠 가치가 큰 한 가지
    const worst = Object.keys(s).filter(k => w[k]).sort((x, y) => (100 - s[y]) * (w[y] + .15) - (100 - s[x]) * (w[x] + .15))[0]; let tip;
    if (total >= 88 && s[worst] >= 72) tip = '원어민과 아주 비슷해요. 이 느낌 그대로 한 번 더 말해보세요.';
    else if (worst === 'range') tip = q < 1 ? `높낮이 폭이 원어민의 약 ${Math.round(clamp(q, .05, 1) * 100)}%예요. 높은 곳을 더 높게 올려보세요.` : '높낮이 폭이 원어민보다 커요. 조금만 힘을 빼보세요.';
    else if (worst === 'stress') tip = near ? '가장 센 곳은 맞았어요. 나머지는 더 작고 약하게 흘려보세요.' : off > 0 ? '강세가 원어민보다 뒤에 있어요. 빨간 세모를 노란 깃발 자리로 당겨보세요.' : '강세가 원어민보다 앞에 있어요. 노란 깃발 자리까지 기다렸다가 힘을 주세요.';
    else if (worst === 'rhythm') { if (rate > 1.3) tip = `원어민보다 ${rate.toFixed(1)}배 길어요. 약한 소리를 짧게 줄이고 앞 강세의 호흡에 붙여보세요.`; else if (rate < 0.75) tip = '원어민보다 빨라요. 강세 있는 소리를 고무줄처럼 더 늘여보세요.'; else { const k = dev.map(Math.abs).indexOf(Math.max(...dev.map(Math.abs))), p = k / K < .34 ? '앞부분' : k / K < .67 ? '가운데' : '끝부분'; tip = dev[k] > 0 ? `${p}을 너무 길게 끌었어요. 짧게 흘려보세요.` : `${p}이 너무 짧아요. 조금 더 늘여보세요.`; tip = tip.replace('가운데을', '가운데를').replace('가운데이', '가운데가'); } }
    else tip = ea < -1.5 && eb > ea + 2.5 ? '끝이 덜 내려갔어요. 마지막을 더 낮게 떨어뜨려보세요.' : ea > 1.5 && eb < ea - 2.5 ? '끝이 덜 올라갔어요. 마지막을 더 높게 올려보세요.' : '오르내리는 흐름이 달라요. 산길을 보며 허밍을 먼저 해보세요.';
    return { ok: true, total: Math.round(total), s, over, ta, tb, tip, worst, cost, rate, q, r };
  }
  return { AR, FPS, segment, analyze, compare, prominence, energy };
})();
if (typeof module !== 'undefined') module.exports = Engine;
