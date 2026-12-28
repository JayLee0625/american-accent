/* 말이 끝난 것을 알아채는 부분: 소리 크기만 보고, 주변 소음에 맞춰 기준을 정함 */
const Ender={
 make(hold){let floor=Infinity,peak=0,said=0,quiet=0,last=0,q=[];
  return(r,t)=>{const dt=Math.min(.2,t-last);last=t;if(t<.3||r<1e-5&&!said)return false; // 버튼 소리와 시작 직후의 빈 소리는 무시
   q.push([t,r]);while(q[0][0]<t-.2)q.shift();const a=Math.sqrt(q.reduce((s,x)=>s+x[1]*x[1],0)/q.length);
   if(t>.5)floor=Math.min(floor,Math.max(a,1e-4));peak=Math.max(peak*(1-dt*.08),a);
   if(a>Math.max(.004,floor*3.2)||said&&a>peak*.5)said+=dt;
   if(said<.25){return false}
   quiet=a<Math.max(floor*2.2,peak*.07)?quiet+dt:0;return quiet>=hold}},
 watch(ac,stream,hold,done,ready){if(!ac||!hold)return()=>{};let src,an,z,iv;
  try{src=ac.createMediaStreamSource(stream);an=ac.createAnalyser();an.fftSize=2048;z=ac.createGain();z.gain.value=0;src.connect(an);an.connect(z);z.connect(ac.destination)}catch{return()=>{}}
  const b=new Float32Array(an.fftSize),f=this.make(hold),t0=performance.now();let ok=false,fired=false;
  iv=setInterval(()=>{if(ac.state!=='running')return;an.getFloatTimeDomainData(b);let s=0;for(const v of b)s+=v*v;const r=Math.sqrt(s/b.length);if(!ok&&r>0){ok=true;ready?.()}if(ok&&!fired&&f(r,(performance.now()-t0)/1000)){fired=true;this.at=performance.now();done()}},40);
  return()=>{clearInterval(iv);try{src.disconnect();an.disconnect();z.disconnect()}catch{}}}};
/* 저절로 멈춘 바로 그때 누른 것은 무시: 새 녹음이 시작되지 않게 */
for(const id of['rec','go'])document.getElementById(id)?.addEventListener('click',e=>{if(performance.now()-(Ender.at??-1e9)<900){e.stopImmediatePropagation();e.preventDefault()}},true);
