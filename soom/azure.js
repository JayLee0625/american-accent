// Azure 연결: 키는 여기에 없고, 내 Native Lab 서버(Apps Script)에서 10분짜리 토큰만 받아 씀
const AZ = (() => {
  const API = 'https://script.google.com/macros/s/AKfycbzFEinvkDZlBtKEb2USA2WmbiiPO1ygJCVBlYGQY9GOdHVZC5kLdDoPufCjjiwg-aoK3Q/exec', FREE = 5 * 3600;
  const get = () => { try { return JSON.parse(localStorage.getItem('soom.az')) || {} } catch { return {} } }, set = v => { try { localStorage.setItem('soom.az', JSON.stringify(v)) } catch { } };
  async function call(action, data) { const c = new AbortController(), t = setTimeout(() => c.abort(), 20000); try { const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, ...data }), signal: c.signal }), j = await r.json(); if (!j.ok) throw 0; return j } catch { throw { code: 'server' } } finally { clearTimeout(t) } }
  let tok = null, tokAt = 0, tokP = null, usage = null, off = false;
  async function token(fresh) {
    if (!fresh && tok && Date.now() - tokAt < 9 * 60e3) return tok;
    tokP ??= call('token').catch(() => call('token')).finally(() => tokP = null); const t = await tokP; if (t.usage) usage = t.usage;
    off = !t.enabled; if (off) throw { code: t.reason === 'free-tier-used' ? 'quota' : 'server', detail: t.reason }; tok = t; tokAt = Date.now(); return t;
  }
  let sdkP = null, noPros = false;
  const sdk = () => sdkP ??= new Promise((ok, no) => { if (window.SpeechSDK) return ok(window.SpeechSDK); const s = document.createElement('script'); s.src = '../speech.js'; s.onload = () => ok(window.SpeechSDK); s.onerror = () => { sdkP = null; no({ code: 'net' }) }; document.head.append(s) });
  const why = d => /401|403|authenti|forbidden|key|1006|unable to contact/i.test(d || '') ? 'key' : /429|quota|too many|limit/i.test(d || '') ? 'quota' : 'net';
  const MSG = { key: 'Azure가 연결을 받아주지 않았어요. 잠시 뒤 다시 해보세요.', server: '내 Azure 서버에 연결하지 못했어요. 인터넷을 확인하고 다시 해보세요.', quota: '이번 달 무료 사용량을 다 썼거나, 너무 빨리 이어서 요청했어요.', net: 'Azure에 연결하지 못했어요. 인터넷을 확인하고 다시 해보세요.', none: '말소리를 알아듣지 못했어요. 조금 더 크게 다시 녹음해 주세요.' };
  const PAD = .3;
  async function wav16(x, sr) {
    const n = Math.ceil((x.length / sr + 2 * PAD) * 16000), C = window.OfflineAudioContext || window.webkitOfflineAudioContext, c = new C(1, n, 16000), b = c.createBuffer(1, x.length, sr); b.getChannelData(0).set(x);
    const s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(PAD); const y = (await c.startRendering()).getChannelData(0); let m = 0; for (const v of y) m = Math.max(m, Math.abs(v)); const g = m > .01 ? Math.min(8, .8 / m) : 1;
    const o = new Int16Array(n); for (let i = 0; i < n; i++) o[i] = Math.max(-1, Math.min(1, y[i] * g)) * 32767; return o.buffer;
  }
  // text가 있으면 읽기 채점, 없으면 자유 말하기 채점
  async function assess(x, sr, text = '') {
    const S = await sdk(); let c = await token(); const pcm = await wav16(x, sr), go = pros => new Promise((ok, no) => {
      const cfg = S.SpeechConfig.fromAuthorizationToken(c.token, c.region); cfg.speechRecognitionLanguage = 'en-US';
      const st = S.AudioInputStream.createPushStream(S.AudioStreamFormat.getWaveFormatPCM(16000, 16, 1)); st.write(pcm); st.close();
      const r = new S.SpeechRecognizer(cfg, S.AudioConfig.fromStreamInput(st)), p = new S.PronunciationAssessmentConfig(text, S.PronunciationAssessmentGradingSystem.HundredMark, S.PronunciationAssessmentGranularity.Phoneme, false);
      if (pros) p.enableProsodyAssessment = true; p.applyTo(r); const out = []; let end = false;
      const fin = (f, v) => { if (end) return; end = true; clearTimeout(tm); try { r.stopContinuousRecognitionAsync(() => r.close(), () => { }) } catch { } f(v) }, tm = setTimeout(() => out.length ? fin(ok, out) : fin(no, { code: 'net' }), 45000);
      r.recognized = (_, e) => { if (e.result.reason === S.ResultReason.RecognizedSpeech) { const j = e.result.properties.getProperty(S.PropertyId.SpeechServiceResponse_JsonResult); if (j) out.push(JSON.parse(j)) } };
      r.canceled = (_, e) => e.reason === S.CancellationReason.Error ? fin(no, { code: why(e.errorDetails), detail: e.errorDetails }) : fin(ok, out); r.sessionStopped = () => fin(ok, out);
      r.startContinuousRecognitionAsync(() => { }, e => fin(no, { code: why(String(e)), detail: String(e) }));
    });
    let L; try { try { L = await go(!noPros) } catch (e) { if (e.code !== 'key') throw e; c = await token(true); L = await go(!noPros) } } catch (e) { if (noPros || e.code !== 'net' || !/prosody|400|1007|bad request/i.test(e.detail || '')) throw e; L = await go(false); noPros = true }
    spend(pcm.byteLength / 32000);
    const B = L.map(q => q.NBest?.[0]).filter(q => q?.Words?.length); if (!B.length) throw { code: 'none' };
    const W = B.flatMap(b => b.Words).filter(w => w.Duration), wt = B.map(b => b.Words.length), sum = wt.reduce((a, v) => a + v, 0), avg = k => { let t = 0, n = 0; B.forEach((b, i) => { const v = b.PronunciationAssessment?.[k]; if (v != null) { t += v * wt[i]; n += wt[i] } }); return n ? Math.round(t / n) : null };
    return { heard: L.map(q => q.DisplayText || q.NBest?.[0]?.Display || '').join(' ').trim(), acc: avg('AccuracyScore'), flu: avg('FluencyScore'), pros: avg('ProsodyScore'), n: sum,
      words: W.map(w => ({ w: w.Word, s: w.Offset / 1e7 - PAD, e: (w.Offset + w.Duration) / 1e7 - PAD, a: Math.round(w.PronunciationAssessment?.AccuracyScore ?? 100), err: w.PronunciationAssessment?.ErrorType, ph: (w.Phonemes || []).map(p => [p.Phoneme, Math.round(p.PronunciationAssessment?.AccuracyScore ?? 100), p.Offset == null ? null : p.Offset / 1e7 - PAD, p.Offset == null ? null : (p.Offset + p.Duration) / 1e7 - PAD]) })) };
  }
  async function say(text) {
    const S = await sdk(), c = await token(), cfg = S.SpeechConfig.fromAuthorizationToken(c.token, c.region); cfg.speechSynthesisOutputFormat = S.SpeechSynthesisOutputFormat.Audio24Khz48KBitRateMonoMp3; cfg.speechSynthesisVoiceName = get().voice || 'en-US-AvaMultilingualNeural';
    const y = new S.SpeechSynthesizer(cfg, null); return new Promise((ok, no) => { const tm = setTimeout(() => no({ code: 'net' }), 20000); y.speakTextAsync(text, r => { clearTimeout(tm); y.close(); if (r.reason === S.ResultReason.SynthesizingAudioCompleted) { spend(0, text.length); ok(new Blob([r.audioData], { type: 'audio/mpeg' })) } else no({ code: why(r.errorDetails), detail: r.errorDetails }) }, e => { clearTimeout(tm); y.close(); no({ code: why(String(e)) }) }) });
  }
  // 사용량은 Native Lab과 같은 표에 더해서, 두 사이트를 합친 무료 한도를 지킴
  function spend(sec, chars = 0) { if (usage) usage.sttSeconds += sec; call('addUsage', { sec: Math.round(sec), chars }).then(r => { if (r.usage) usage = r.usage }).catch(() => { }) }
  return { get, set, ready: () => !off, token, assess, say, msg: e => MSG[e?.code] || MSG.net, minutes: () => usage ? usage.sttSeconds / 60 : null };
})();
