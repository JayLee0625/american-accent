/* 말이 끝난 것을 알아채는 부분: 소리 크기만 보고, 주변 소음에 맞춰 기준을 정함 */
const Ender={
 make(hold){let floor=Infinity,peak=0,any=false,hi=0,mn=1,last=0,q=[],H=[];
  const f=(r,t)=>{const dt=Math.min(.2,t-last);last=t;if(t<.3||r<1e-5&&!any)return false;any=true; // 버튼 소리와 시작 직후의 빈 소리는 무시
   q.push([t,r]);while(q[0][0]<t-.2)q.shift();const a=Math.sqrt(q.reduce((s,x)=>s+x[1]*x[1],0)/q.length);
   if(t>.5)floor=Math.min(floor,Math.max(a,1e-4));peak=Math.max(peak*(1-dt*.08),a);
   H.push([a,dt,Math.min(a,r)]);const th=Math.max(.0015,floor*3.2); // 바로 말하기 시작해도 되도록, 조용해진 뒤의 기준으로 앞 소리를 다시 셈
   if(t>.45){hi=Math.max(hi,r);mn=Math.min(mn,Math.max(r,1e-5))}f.loud=a>Math.max(.0015,floor*2.2)||hi>.0015&&hi>mn*2.6&&t<6; // 크기가 출렁이면 작은 목소리로 봄
   const lo=Math.max(floor*2.2,peak*.07);let quiet=0;for(let i=H.length-1;i>=0&&H[i][0]<lo&&quiet<hold;i--)quiet+=H[i][1];
   f.said=H.reduce((n,x)=>n+(x[2]>th?x[1]:0),0)>=.25||peak>.01;return quiet>=hold-.001&&H.reduce((n,x)=>n+(x[2]>th?x[1]:0),0)>=.25};return f},
 watch(ac,stream,hold,done,ready,none,wait=1.9){if(!ac||!hold)return()=>{};let src,an,z,iv;
  try{src=ac.createMediaStreamSource(stream);an=ac.createAnalyser();an.fftSize=2048;z=ac.createGain();z.gain.value=0;src.connect(an);an.connect(z);z.connect(ac.destination)}catch{return()=>{}}
  const b=new Float32Array(an.fftSize),f=this.make(hold),t0=performance.now();let ok=false,t1=0,fired=false;
  iv=setInterval(()=>{if(ac.state!=='running')return;an.getFloatTimeDomainData(b);let s=0;for(const v of b)s+=v*v;const r=Math.sqrt(s/b.length);if(!ok&&r>0){ok=true;t1=performance.now();ready?.()}if(ok&&!fired&&f(r,(performance.now()-t0)/1000)){fired=true;this.at=performance.now();done()}else if(ok&&!fired&&!f.said&&!f.loud&&performance.now()-t1>wait*1000){fired=true;this.at=performance.now()-500;none?.()}},40);
  return()=>{clearInterval(iv);try{src.disconnect();an.disconnect();z.disconnect()}catch{}}}};
/* 저절로 멈춘 바로 그때 누른 것은 무시: 새 녹음이 시작되지 않게 */
for(const id of['rec','go'])document.getElementById(id)?.addEventListener('click',e=>{if(performance.now()-(Ender.at??-1e9)<900){e.stopImmediatePropagation();e.preventDefault()}},true);
