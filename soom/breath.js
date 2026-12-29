/* 숨: 소리가 이어진 덩어리를 찾고, 문장의 숨 자리(|)와 맞춰 봄 */
const Breath=(()=>{const SR=24000,key=s=>(s||'').toLowerCase().replace(/[^a-z']/g,''),SMALL=new Set('a an the to of and or for at in on is are was were my your his her our with from by'.split(' '));
 const cap=w=>/^i('|$)/.test(w)?'I'+w.slice(1):w;
 function find(x){const F=240,e=[];for(let i=0;i+F<=x.length;i+=F){let s=0;for(let j=0;j<F;j++)s+=x[i+j]*x[i+j];e.push(Math.sqrt(s/F))}
  const sm=e.map((_,i)=>{let s=0,n=0;for(let j=Math.max(0,i-1);j<=Math.min(e.length-1,i+1);j++){s+=e[j];n++}return s/n}),so=[...sm].sort((a,b)=>a-b),pk=so[Math.floor(so.length*.97)]||0,fl=so[Math.floor(so.length*.08)]||0;if(pk<.003)return null;
  const m=Math.max(pk*.045,Math.min(fl*2.4,pk*.25));let S=[],a=-1,q=0;for(let i=0;i<sm.length;i++){if(sm[i]>m){if(a<0)a=i;q=0}else if(a>=0&&++q>=16){S.push([a,i-q+1]);a=-1;q=0}}if(a>=0)S.push([a,sm.length-q]);S=S.filter(([p,r])=>r-p>=8);if(!S.length)return null;
  const o=S[0][0]-8,d=S.at(-1)[1]-o+10;return{S:S.map(([p,r])=>[(p-o)/100,(r-o)/100]),d:d/100,abs:S.map(([p,r])=>[p/100,r/100])}}
 const cut=(x,B)=>x.slice(Math.max(0,Math.floor((B.abs[0][0]-.1)*SR)),Math.ceil((B.abs.at(-1)[1]+.2)*SR));
 const mids=B=>B.abs.slice(1).map((s,i)=>(B.abs[i][1]+s[0])/2);
 function near(W,g){let j=0,b=9;W.forEach((w,k)=>{if(k<W.length-1){const d=Math.abs((w.e+W[k+1].s)/2-g);if(d<b){b=d;j=k}}});return j}
 function score(text,W,x){const B=find(x);if(!B||!W?.length)return null;const C=text.replaceAll('*','').split('|').map(c=>c.trim().split(/\s+/)),ok=C.slice(1).map((c,i)=>key(C[i].at(-1))+'>'+key(c[0])),cuts=mids(B).map(g=>{const j=near(W,g);return[cap(W[j].w),W[j+1]&&cap(W[j+1].w)]}),isOk=c=>ok.includes(key(c[0])+'>'+key(c[1])),bad=cuts.filter(c=>!isOk(c)),miss=ok.filter(k=>!cuts.some(c=>key(c[0])+'>'+key(c[1])===k)).length,total=Math.max(0,100-bad.length*35-miss*15);
  return{total,B,bad:bad.length,tip:bad.length?`“${bad[0][0]}”와 “${bad[0][1]}” 사이에서 숨이 끊겼어요. 붙여서 말해보세요.`:miss?`“${C[0].at(-1).replace(/[,.]/g,'')}” 다음에서 한 번 쉬어보세요.`:'숨 한 번에 잘 이어졌어요!'}}
 function free(W,x){const B=find(x);if(!B||!W?.length)return null;const at=new Set(mids(B).map(g=>near(W,g))),L=[[]];W.forEach((w,i)=>{L.at(-1).push(w.w);if(at.has(i)&&i<W.length-1)L.push([])});const avg=W.length/L.length,c=L.slice(0,-1).map((l,i)=>[l.at(-1),L[i+1][0]]).find(([a])=>SMALL.has(key(a)));
  return{B,L,avg,tip:c?`“${c[0]}”와 “${c[1]}”는 붙여서 말해보세요. 작은 단어 뒤에서는 쉬지 않아요.`:avg<2.6?'조금 짧게 끊겼어요. 두세 단어를 더 이어서 숨 한 번에 말해보세요.':L.some(l=>l.length>9)?'길게 잘 이었어요. 뜻이 바뀌는 곳에서는 한 번 쉬어도 돼요.':'뜻 덩어리대로 잘 나눠 말했어요!'}}
 function ribbon(S,d,c){const r=document.createElement('div');r.className='rib '+c;for(const[a,b]of S){const i=document.createElement('i');i.style.left=a/d*100+'%';i.style.width=Math.max(1.5,(b-a)/d*100)+'%';r.append(i)}r.setAttribute('role','img');r.setAttribute('aria-label',`숨이 ${S.length}덩어리로 이어진 띠`);return r}
 return{find,cut,score,free,ribbon}})();
