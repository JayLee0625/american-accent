// 고무줄 점수: 늘여야 할 단어가 나머지보다 길고 높고 뚜렷한지
const Skill = (() => {
  const syl = w => Math.max(1, (w.toLowerCase().replace(/[^a-z]/g, '').replace(/e$/, '').match(/[aeiouy]+/g) || []).length);
  // text: "My *sis*ter bought a *car*."  words: [{w, s, e(초)}]  A: Engine.analyze 결과, off: A가 시작되는 시각
  function rubber(text, words, A, off = 0) {
    const toks = text.split(/\s+/).map(t => ({ t: t.replaceAll('*', ''), on: t.includes('*') })), key = s => s.toLowerCase().replace(/[^a-z']/g, '');
    let j = 0; const rows = toks.map(t => { let k = -1; for (let q = j; q < Math.min(words.length, j + 4); q++) if (key(words[q].w) === key(t.t)) { k = q; break } if (k < 0) return { ...t, miss: 1 }; j = k + 1; return { ...t, ...words[k] } });
    const fps = Engine.FPS, val = r => { let p = [], e = -99; for (let i = Math.max(0, Math.floor((r.s - off) * fps)); i < Math.min(A.n, Math.ceil((r.e - off) * fps)); i++) { if (A.st[i] != null) p.push(A.st[i]); e = Math.max(e, A.e[i]) } p.sort((a, b) => a - b); return { d: (r.e - r.s) / Math.pow(syl(r.t), .75), p: p.length ? p[Math.floor((p.length - 1) * .85)] : null, e } };
    const R = rows.filter(r => !r.miss); if (!R.some(r => r.on) || !R.some(r => !r.on)) return null;
    for (const r of R) r.v = val(r);
    // 억양은 문장 뒤로 갈수록 자연히 내려가므로 기울기를 빼고 비교
    const mean = a => a.reduce((x, y) => x + y, 0) / a.length, lo = R.filter(r => !r.on), dur = A.n / fps;
    const base = { d: mean(lo.map(r => Math.log(r.v.d))), p: lo.some(r => r.v.p != null) ? mean(lo.filter(r => r.v.p != null).map(r => r.v.p + 4 * ((r.s - off) / dur - .5))) : null, e: mean(lo.map(r => r.v.e)) };
    const c = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));
    for (const r of R) { const L = c(Math.log(r.v.d) - base.d, -.15, .5), P = r.v.p == null || base.p == null ? null : c(r.v.p + 4 * ((r.s - off) / dur - .5) - base.p, -1.5, 2.2), E = c(r.v.e - base.e, -3, 3); r.len = L; r.hi = P; r.k = Math.round(100 * (P == null ? L * .7 + E * .3 : L * .5 + P * .35 + E * .15)) }
    const on = R.filter(r => r.on), avg = Math.round(mean(on.map(r => r.k))), weak = [...on].sort((a, b) => a.k - b.k)[0], loud = lo.map(r => r).sort((a, b) => b.k - a.k)[0];
    let tip; if (avg >= 85 && weak.k >= 65) tip = '중요한 단어가 고무줄처럼 잘 늘어났어요!'; else if (weak.len < .5 && (weak.hi == null || weak.len <= weak.hi)) tip = `“${clean(weak.t)}” 부분을 더 길게 늘여보세요.`; else if (weak.k < 70) tip = `“${clean(weak.t)}” 부분을 더 높게 올려보세요.`; else tip = `“${clean(loud.t)}” 부분은 짧고 가볍게 지나가세요.`;
    return { total: avg, rows, tip };
  }
  const clean = t => t.replace(/[.,!?]/g, '');
  return { rubber, syl };
})();
