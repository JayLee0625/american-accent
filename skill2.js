/* 기술별 채점. 공통: 별표(*) 안이 연습할 곳, ‿는 잇는 자리. words: [{w,s,e,a,ph:[[소리,점수,시작,끝]]}] */
Object.assign(Skill, (() => {
  const c = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a))), mean = a => a.reduce((x, y) => x + y, 0) / a.length, P = v => Math.round(100 * v), cl = t => t.replace(/[*.,!?]/g, '');
  const key = s => s.toLowerCase().replace(/[^a-z0-9']/g, '');
  // 글자와 들린 단어를 짝지음. link는 다음 단어와 이을 자리
  function pair(text, words) {
    const T = []; for (const g of text.split(/\s+/)) { const p = g.split('‿'); p.forEach((t, i) => T.push({ raw: t.replace(/^\*(?=[^*]*$)|(?<=^[^*]*)\*$/, ''), link: i < p.length - 1 })) }
    let j = 0; return T.map(t => { const w = key(t.raw.replaceAll('*', '')); for (let q = j; q < Math.min(words.length, j + 4); q++)if (key(words[q].w) === w) { j = q + 1; return { ...t, w: words[q] } } return t });
  }
  const at = (A, off, s, e) => { const o = [], F = Engine.FPS; for (let i = Math.max(0, Math.floor((s - off) * F)); i < Math.min(A.n, Math.ceil((e - off) * F)); i++)o.push(i); return o };
  const hi = v => { v = v.filter(x => x != null).sort((a, b) => a - b); return v.length ? v[Math.floor((v.length - 1) * .85)] : null };
  // 계단: 첫 힘 단어에서 끝까지 얼마나 내려오고, 중간에 다시 솟지 않는지
  function stair(text, words, A, off) {
    const R = pair(text, words).filter(t => t.w && t.raw.includes('*')), pk = R.map(t => hi(at(A, off, t.w.s, t.w.e).map(i => A.st[i]))).filter(v => v != null); if (!pk.length) return null;
    const v = []; for (let i = A.n - 1; i >= 0 && v.length < 14; i--)if (A.st[i] != null) v.push(A.st[i]); if (v.length < 4) return null; v.sort((a, b) => a - b); const lo = v[Math.floor(v.length * .25)], top = Math.max(...pk.slice(0, 2)), drop = c(top - lo, 1.5, 7);
    let up = 0; for (let i = 1; i < pk.length; i++)up += c(pk[i] - pk[i - 1], 1.5, 6); const step = 1 - up / Math.max(1, pk.length - 1) * .8, total = P(drop * .7 + step * .3);
    return { total, tip: total >= 80 ? '한 칸씩 잘 내려왔어요!' : drop < .6 ? '마지막 단어를 바닥까지 더 떨어뜨려 보세요.' : '뒤 단어가 다시 솟았어요. 앞 단어를 가장 높게 시작해 보세요.' };
  }
  const SMALL = new Set("a an the to of and or for at in on is are was were am be been can could would should will have has had some that than from with as if it you your my our his her him them they their he she we us me do does did i there's it's i'm i'd i'll we're she's he's they're don't".split(' '));
  function weak(text, words, A, off) {
    const R = pair(text, words).filter(t => t.w), syl = t => Skill.syl(t.raw.replaceAll('*', '')), rate = t => (t.w.e - t.w.s) / Math.pow(syl(t), .75), on = R.filter(t => t.raw.includes('*')), lo = R.filter(t => !t.raw.includes('*') && SMALL.has(key(t.raw))); if (!on.length || !lo.length) return null;
    const m = mean(on.map(rate)), E = t => Math.max(...at(A, off, t.w.s, t.w.e).map(i => A.e[i]), -60), em = mean(on.map(E)); for (const t of lo) t.k = .75 * (1 - c(rate(t) / m, .5, 1.05)) + .25 * (1 - c(E(t) - em, -4, 3));
    const total = P(c(mean(lo.map(t => t.k)), 0, .8)), w = [...lo].sort((a, b) => a.k - b.k)[0]; return { total, tip: total >= 80 ? '작은 단어가 잘 줄었어요!' : `“${cl(w.raw)}”를 더 짧고 흐리게 지나가 보세요.` };
  }
  // 잇기: 단어 사이의 빈틈과 소리가 꺼지는 시간
  function link(text, words, A, off) {
    const R = pair(text, words), J = []; for (let i = 0; i < R.length - 1; i++)if (R[i].link) { const a = R[i], b = R[i + 1]; if (!a.w || !b.w) { J.push({ a, b, k: .2 }); continue } const pe = Math.max(...A.e), q = at(A, off, a.w.e - .05, b.w.s + .06).filter(j => A.e[j] < pe - 30).length * 1000 / Engine.FPS, gap = Math.max(0, b.w.s - a.w.e) * 1000; J.push({ a, b, k: 1 - c(Math.max(gap, q - 20), 40, 170) }) }
    if (!J.length) return null; const total = P(mean(J.map(j => j.k))), w = [...J].sort((x, y) => x.k - y.k)[0]; return { total, tip: total >= 80 ? '끊지 않고 잘 이었어요!' : `“${cl(w.a.raw)} ${cl(w.b.raw)}” 사이를 끊지 말고 붙여보세요.` };
  }
  const marked = (text, words) => pair(text, words).filter(t => t.raw.includes('*')), WANT = { 8: /^(r|er|axr|ar|ir|ur|or)$/, 9: /^(l|el)$/, 10: /^(ae|aa|ao|ah|ax)$/, 11: /^(ih|iy|uh|uw|ix)$/ };
  // T: 스치는 T는 목소리가 이어지고, 막는 T는 바람이 새지 않아야 함
  function tee(k, text, words, A, off) {
    const M = marked(text, words), pe = Math.max(...A.e), J = []; for (const t of M) {
      if (!t.w) { J.push({ t, k: .3 }); continue } const L = t.w.ph || [], c0 = L.map((p, i) => [p, i]).filter(([p, i]) => /^(t|d|dx)$/.test(p[0]) && i > 0 && p[2] != null); if (!c0.length) { J.push({ t, k: (t.w.a ?? 80) / 100 }); continue }
      let [p] = c0.at(-1); const q = at(A, off, p[2] - .02, p[3] + (k === 6 ? .03 : .06)); const ms = 1000 / Engine.FPS, un = q.filter(i => A.st[i] == null).length * ms, puff = q.filter(i => A.st[i] == null && A.e[i] > pe - 26).length * ms; J.push({ t, k: k === 6 ? 1 - c(un, 45, 130) : 1 - c(puff, 25, 90), un, puff })
    }
    if (!J.length) return null; const total = P(mean(J.map(j => j.k))), w = [...J].sort((a, b) => a.k - b.k)[0]; return { total, J, tip: total >= 80 ? (k === 6 ? 'T를 가볍게 잘 스쳤어요!' : 'T를 잘 막았어요!') : `“${cl(w.t.raw)}”의 T를 ${k === 6 ? '목소리를 끊지 말고 톡 스쳐보세요.' : '바람 없이 혀로만 막아보세요.'}` };
  }
  function snd(k, text, words) {
    const J = marked(text, words).map(t => { if (!t.w) return { t, v: 30 }; const p = (t.w.ph || []).filter(x => WANT[k].test(x[0])).map(x => x[1]); return { t, v: p.length ? mean(p) * .75 + (t.w.a ?? 80) * .25 : t.w.a ?? 80 } }); if (!J.length) return null;
    const total = P(c(mean(J.map(j => j.v)), 35, 95)), w = [...J].sort((a, b) => a.v - b.v)[0], tip = { 8: '혀끝을 띄우고 뒤로 더 당겨보세요.', 9: '혀끝을 윗니 뒤에 붙인 채 끝내보세요.', 10: '턱을 더 움직여 모음을 또렷하게 만들어 보세요.', 11: '짧은 모음은 힘을 빼고, 긴 모음은 끌어보세요.' }[k];
    return { total, tip: total >= 80 ? '소리가 또렷해요!' : `“${cl(w.t.raw)}”에서 ${tip}` };
  }
  const score = (k, text, words, A, off = 0) => { if (!words?.length) return null; if (k >= 8 && k <= 11) return snd(k, text, words); if (!A?.st) return null; return k === 1 ? stair(text, words, A, off) : k === 4 ? weak(text, words, A, off) : k === 5 ? link(text, words, A, off) : k === 6 || k === 7 ? tee(k, text, words, A, off) : Skill.rubber(text.replaceAll('*‿*', ' ').replaceAll('‿', ' '), words, A, off) };
  return { score };
})());
