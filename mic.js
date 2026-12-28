/* 마이크: 훈련 중 녹음 화면에서 미리 켜 두고, 소리를 들을 때·나갈 때·45초 쉬면 끔. 녹음은 버튼을 눌러야만 시작됨 */
const Mic={s:null,p:null,gen:0,tm:0,ok:false,opening:false,ui(){},can:()=>false,rec:()=>false,
 live(){const t=this.s?.getAudioTracks()[0];return!!t&&t.readyState==='live'&&!t.muted},
 open(){if(this.live())return Promise.resolve(this.s);if(this.p)return this.p;this.drop();const n=this.gen;
  const p=navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}}).then(s=>{this.ok=true;if(n!==this.gen)s.getTracks().forEach(t=>t.stop());else{this.s=s;this.p=null}return s},e=>{if(n===this.gen)this.p=null;this.ok=false;throw e});
  return this.p=p},
 async get(){clearTimeout(this.tm);if(this.live())return this.s;this.opening=true;this.ui();try{return await this.open()}finally{this.opening=false}},
 idle(){clearTimeout(this.tm);this.tm=setTimeout(()=>{if(!this.rec())this.drop()},45000)},
 async warm(){if(document.hidden||this.p||this.live())return;
  if(!this.ok){if(this.asked)return;this.asked=true;try{if((await navigator.permissions.query({name:'microphone'})).state!=='granted')return}catch{return}this.ok=true;if(!this.can())return}
  try{await this.open();if(!this.rec()&&!this.opening)this.idle()}catch{}},
 drop(){const was=!!(this.s||this.p);clearTimeout(this.tm);this.gen++;this.s?.getTracks().forEach(t=>t.stop());this.s=this.p=null;return was}};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!Mic.rec())Mic.drop()});
