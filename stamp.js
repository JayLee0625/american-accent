// 도장과 얼굴, 지도 그림
const STC = ['#e27a3c', '#8aa65a', '#efb93f', '#5e9c96', '#d5563c'], SRED = '#a3130f', SINK = '#3a2a1c';
const FACE = (skin = '#ffdf57') => `<circle r="38" fill="${skin}"/><path d="M-24-28c5-19 14-3 21-10s10-12 16-1 12-6 16 13" fill="none" stroke="${SRED}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M-20-6q7-10 14 0M8-6q7-10 14 0" fill="none" stroke="${SINK}" stroke-width="5" stroke-linecap="round"/><path d="M-16 5h34c0 26-34 26-34 0z" fill="${SINK}"/><path d="M-7 19q8-7 16 0-8 8-16 0z" fill="#ff7d72"/>`;
const faceAt = (x, y, r, skin) => `<g pointer-events="none" transform="translate(${x} ${y}) scale(${(r / 38).toFixed(3)})">${FACE(skin)}</g>`;
let stampN = 0;
// 큰 도장: 주 이름, 날짜, 몇째 날
function stampSVG(n, date, half) {
  const u = 'st' + (++stampN), en = STATES[n - 1][1].toUpperCase(), fs = en.length > 13 ? 20 : 23;
  return `<svg viewBox="0 0 240 240" width="100%" height="100%" role="img" aria-label="${STATES[n - 1][2]} ${half ? '절반' : '탐험'} 완료 도장 ${date}"><defs><path id="${u}a" d="M27 120a93 93 0 0 1 186 0"/><path id="${u}b" d="M16.500 120a103.500 103.500 0 0 0 207 0"/></defs><circle cx="120" cy="120" r="119" fill="#fff"/><g fill="none" stroke="${SRED}" stroke-linecap="round" stroke-linejoin="round"><circle cx="120" cy="120" r="110" stroke-width="8" ${half ? 'stroke-dasharray="16 15"' : ''}/><circle cx="120" cy="120" r="81" stroke-width="3"/><circle cx="120" cy="98" r="34" stroke-width="6"/><path d="M100 94q7-10 14 0M126 94q7-10 14 0" stroke-width="5"/><path d="M95 68c6-16 12 2 19-8s10-13 16-2 12-6 18 9" stroke-width="6"/></g><path d="M102 105h36c0 26-36 26-36 0z" fill="${SRED}"/><g fill="${SRED}" text-anchor="middle"><text x="120" y="172" font-size="30">${half ? '절반 완료' : '탐험 완료'}</text><text font-size="${fs}" letter-spacing="1.500"><textPath href="#${u}a" startOffset="50%">${en}</textPath></text><text font-size="22" letter-spacing=".5"><textPath href="#${u}b" startOffset="50%">${date} ★ DAY ${n}</textPath></text></g></svg>`;
}
const miniStamp = r => `<svg viewBox="-26 -26 52 52" aria-hidden="true" style="transform:rotate(${r}deg)"><circle r="24" fill="#fff"/><circle r="20" fill="none" stroke="${SRED}" stroke-width="4"/><path d="M-9-4q3-5 6 0M3-4q3-5 6 0" fill="none" stroke="${SRED}" stroke-width="3" stroke-linecap="round"/><path d="M-9 3H9C9 16-9 16-9 3z" fill="${SRED}"/></svg>`;
function stateSVG(n, fill) {
  const s = STATES[n - 1], [x, y, w, h] = s[6], p = Math.max(w, h) * .1;
  return `<svg viewBox="${x - p} ${y - p} ${w + 2 * p} ${h + 2 * p}" aria-hidden="true"><g stroke-linejoin="round"><path d="${s[7]}" fill="#fff0cc" stroke="#fff0cc" stroke-width="16" vector-effect="non-scaling-stroke"/><path d="${s[7]}" fill="${fill || STC[s[4]]}" stroke="#5a4326" stroke-width="2.500" vector-effect="non-scaling-stroke"/></g></svg>`;
}
// 지도 창: v=[x,y,w,h], info(n)={st,date}, o={cur,r:도장 크기 px,codes,dots,fresh}
function mapSVG(v, info, o) {
  const [vx, vy, vw, vh] = v, k = vw / 362, R = (o.r || 23) * k, D = [], vis = p => p[0] > vx && p[0] < vx + vw && p[1] > vy && p[1] < vy + vh;
  let a = '', b = '', t = '';
  STATES.forEach((s, i) => {
    const n = i + 1, f = info(n), on = f.st, cur = n === o.cur;
    const p = `<path data-n="${n}" d="${s[7]}" fill="${on ? STC[s[4]] : cur ? '#ffcf3d' : '#fff7e0'}" ${on === 2 ? 'fill-opacity=".5"' : ''} stroke="${on || cur ? '#5a4326' : '#b59a63'}" stroke-width="${cur ? 2.6 : o.dots ? 1 : 1.5}" ${on || cur || o.dots ? '' : 'stroke-dasharray="4 4"'} ${o.fresh === n ? 'class="new"' : ''}><title>${s[2]}</title></path>`;
    on || cur ? b += (on === 2 ? `<path d="${s[7]}" fill="#fff7e0"/>` : '') + p : a += p;
    if (!vis(s[5]) || o.only && !o.only.includes(n)) return;
    if (o.dots) { if (on) t += `<circle pointer-events="none" cx="${s[5][0]}" cy="${s[5][1]}" r="${5.2 * k}" fill="#fff" stroke="${SRED}" stroke-width="${2 * k}"/>`; else if (!cur && Math.min(s[6][2], s[6][3]) > 34 && !['MD', 'WV'].includes(s[0])) t += `<text pointer-events="none" x="${s[5][0]}" y="${s[5][1] + 4 * k}" text-anchor="middle" font-size="${12 * k}" fill="#6b5232">${s[0]}</text>`; }
    else if (on) D.push({ n, s, f, x: s[5][0], y: s[5][1], r: R });
    else if (cur) D.push({ n, s, x: s[5][0], y: s[5][1], r: 21 * k, face: 1 });
    else if (o.codes && Math.min(s[6][2], s[6][3]) > 30 * k) t += `<text pointer-events="none" x="${s[5][0]}" y="${s[5][1] + 5 * k}" text-anchor="middle" font-size="${15 * k}" fill="#6b5232">${s[0]}</text>`;
  });
  // 겹치는 도장은 서로 밀어내고 점선으로 이어줌
  for (let it = 0; it < 400; it++) for (let i = 0; i < D.length; i++) {
    const A = D[i]; if (!A.face) { A.x += (A.s[5][0] - A.x) * .02; A.y += (A.s[5][1] - A.y) * .02; }
    for (let j = i + 1; j < D.length; j++) { const B = D[j]; let dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || .01, m = (A.r + B.r) * 1.04 - d; if (m > 0) { dx = dx / d * m / 2; dy = dy / d * m / 2; if (!A.face) { A.x -= dx; A.y -= dy } if (!B.face) { B.x += dx; B.y += dy } } }
    for (const q of D) if (!q.face) { q.x = Math.max(vx + q.r * 1.05, Math.min(vx + vw - q.r * 1.05, q.x)); q.y = Math.max(vy + q.r * 1.05, Math.min(vy + vh - q.r * 1.05, q.y)); }
  }
  const lines = D.filter(q => !q.face && Math.hypot(q.x - q.s[5][0], q.y - q.s[5][1]) > q.r * .75).map(q => `<path d="M${q.s[5][0]} ${q.s[5][1]}L${q.x.toFixed(1)} ${q.y.toFixed(1)}" stroke="${SRED}" stroke-width="2" stroke-dasharray="3 4" fill="none" pointer-events="none"/>`).join('');
  const st = D.map(q => q.face ? faceAt(q.x, q.y, q.r, '#fff3b0') : `<g pointer-events="none" transform="translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) rotate(${(q.n * 7) % 17 - 8}) scale(${(q.r / 26).toFixed(3)})"><circle r="26" fill="#fff"/><circle r="22" fill="none" stroke="${SRED}" stroke-width="3" ${q.f.st === 2 ? 'stroke-dasharray="6 5"' : ''}/><text y="0" text-anchor="middle" font-size="16" fill="${SRED}">${q.s[0]}</text><text y="13" text-anchor="middle" font-size="13" fill="${SRED}">${+q.f.date.slice(5, 7)}.${+q.f.date.slice(8)}</text></g>`).join('');
  const c = o.dots && o.cur ? faceAt(STATES[o.cur - 1][5][0], STATES[o.cur - 1][5][1], 13 * k) : '';
  return `<svg viewBox="${v.map(x => +x.toFixed(1)).join(' ')}" role="group" aria-label="미국 지도">${a}${b}${lines}${t}${st}${c}</svg>`;
}
