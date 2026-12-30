/* PAINT ORBIT の曲。音のファイルは使わず、端末の中で波形を計算して作る（132BPM・32小節でつながる） */
(function(root){
'use strict';
function render(){
  const SR=36000,BPM=132,S=SR*60/BPM/4,BARS=32,N=Math.round(S*16*BARS),X=N+SR*2,L=new Float32Array(X),R=new Float32Array(X),ML=new Float32Array(X),MR=new Float32Array(X),EL=new Float32Array(X),duck=new Float32Array(X).fill(1);
  const hz=m=>440*Math.pow(2,(m-69)/12),at=(b,s)=>Math.round((b*16+s)*S);let sd=5;const rn=()=>{sd=(sd*16807)%2147483647;return sd/1073741823.5-1;};
  const noise=new Float32Array(SR);for(let i=0;i<SR;i++)noise[i]=rn();
  const blep=(p,d)=>p<d?(p/=d,p+p-p*p-1):p>1-d?(p=(p-1)/d,p*p+p+p+1):0;
  // のこぎり波・矩形波＋フィルターの1音
  function tone(b,s,m,len,o){
    const t0=at(b,s),n=Math.min(X-t0,Math.round(len*S+(o.r||.05)*SR)),g0=Math.round(len*S),f=hz(m),u=o.u||1,d=o.det||0;let lo=0,bd=0;const ph=[],df=[];
    for(let k=0;k<u;k++){ph.push((k*.37+.1)%1);df.push(f*(1+d*(k-(u-1)/2))/SR);}
    const pl=o.pan<0?1:1-(o.pan||0),pr=o.pan>0?1:1+(o.pan||0),q=o.q||.7,w=o.e?.35:0;
    for(let i=0;i<n;i++){
      let v=0,v2=0;const vib=o.vib&&i>S*2?1+.006*Math.sin(i/SR*34):1;
      for(let k=0;k<u;k++){const D=df[k]*vib;let p=ph[k]+=D;if(p>=1)p=ph[k]-=1;let y=2*p-1-blep(p,D);if(o.sq){let z=p+.5;if(z>=1)z-=1;y=(y-(2*z-1-blep(z,D)))*.8;}if(k&1)v2+=y;else v+=y;}
      const e=Math.min(1,i/(SR*(o.a||.003)))*(o.d?Math.exp(-i/SR/o.d):1)*(i>g0?Math.max(0,1-(i-g0)/((o.r||.05)*SR)):1),cut=Math.min(.9,2*Math.sin(Math.PI*Math.min(.22,(o.c+(o.ce||0)*Math.exp(-i/SR/(o.cd||.08)))/SR)));
      const z=(v+v2)/Math.sqrt(u);lo+=cut*bd;const hi=z-lo-q*bd;bd+=cut*hi;const y=lo*e*o.v,sd2=u>1?(v-v2)/Math.sqrt(u)*e*o.v*.22:0;
      ML[t0+i]+=y*pl+sd2;MR[t0+i]+=y*pr-sd2;if(w)EL[t0+i]+=y*w;}
  }
  function sub(b,s,m,len,v){const t0=at(b,s),n=Math.round(len*S),w=hz(m)*6.28319/SR;for(let i=0;i<n;i++){const y=Math.sin(i*w)*v*Math.min(1,i/90,(n-i)/250);ML[t0+i]+=y;MR[t0+i]+=y;}}
  function kick(b,s,v){const t0=at(b,s);let p=0;for(let i=0;i<SR*.3&&t0+i<X;i++){const t=i/SR;p+=(46+150*Math.exp(-t*38))/SR;const y=Math.tanh(Math.sin(p*6.28319)*1.7)*Math.exp(-t*9)*v+(i<90?noise[i]*.25*v*(1-i/90):0);L[t0+i]+=y;R[t0+i]+=y;}
    for(let i=0;i<S*3.6&&t0+i<X;i++)duck[t0+i]=Math.min(duck[t0+i],.3+.7*Math.min(1,i/(S*2.6)));}
  function hiss(b,s,o){const t0=at(b,s),n=Math.min(X-t0,Math.round(o.l*SR)),of=(b*7919+Math.round(s*331))%SR;let lp=0,l2=0;const h=1-Math.exp(-6.28*o.hp/SR),l=1-Math.exp(-6.28*(o.lp||16000)/SR);
    for(let i=0;i<n;i++){lp+=h*(noise[(i+of)%SR]-lp);l2+=l*(noise[(i+of)%SR]-lp-l2);const e=o.up?Math.pow(i/n,2.2):Math.exp(-i/SR/o.d),y=l2*e*o.v;L[t0+i]+=y*(1-(o.p||0));R[t0+i]+=y*(1+(o.p||0));}}
  const clap=(b,s,v)=>{[0,.13,.27].forEach(d=>hiss(b,s+d,{l:.03,d:.008,hp:900,lp:7000,v:v*.7}));hiss(b,s+.3,{l:.22,d:.06,hp:1000,lp:8000,v});};
  const snare=(b,s,v)=>{hiss(b,s,{l:.16,d:.045,hp:1300,v});const t0=at(b,s);for(let i=0;i<SR*.09;i++){const y=Math.sin(i*6.283*(190+90*Math.exp(-i/400))/SR)*Math.exp(-i/SR*40)*v*.6;L[t0+i]+=y;R[t0+i]+=y;}};

  // 和音：[ルート(低音), 構成音…]
  const F=[29,65,69,72,76],G=[31,67,71,74,79],Am=[33,64,69,72,76],C=[36,64,67,72,79],E=[28,64,68,71,74],Dm=[38,65,69,74,77];
  const verse=[Am,Am,F,G],hook=[F,G,Am,C,F,G,Am,E];
  const chord=b=>b<8?verse[b%4]:b<12?[Dm,F,G,E][b-8]:b<28?hook[(b-12)%8]:[F,G,Am,Am][b-28];
  const BA=[[0,0,2],[3,0,1],[4,12,1],[6,0,2],[8,0,1],[10,12,1],[11,10,1],[12,7,1],[14,12,1],[15,0,1]],BB=[[0,0,2],[2,12,1],[3,0,1],[6,0,1],[7,12,1],[8,0,2],[10,12,1],[12,0,1],[13,0,1],[14,12,2]];
  const RIFF=[[[0,69,2],[3,72,1],[4,69,1],[6,76,2],[9,74,1],[10,72,2],[13,69,1],[14,67,2]],[[0,69,2],[3,72,1],[4,74,2],[7,76,3],[11,79,1],[12,76,2],[14,74,2]],[[0,72,2],[3,69,1],[4,72,1],[6,76,2],[9,74,1],[10,72,2],[14,69,2]],[[0,74,2],[3,71,1],[4,74,1],[6,79,2],[9,76,1],[10,74,2],[12,71,2],[14,74,2]]];
  const TUNE=[[[0,69,3],[3,72,3],[6,76,4],[10,74,2],[12,72,4]],[[0,74,3],[3,74,3],[6,79,4],[10,76,2],[12,74,4]],[[0,76,6],[6,72,2],[8,69,4],[12,72,2],[14,74,2]],[[0,76,3],[3,79,3],[6,76,7],[14,72,2]],
    [[0,81,3],[3,79,3],[6,76,4],[10,74,2],[12,72,4]],[[0,74,3],[3,76,3],[6,79,4],[10,83,2],[12,79,4]],[[0,81,8],[10,79,2],[12,76,4]],[[0,80,6],[6,76,4],[10,74,2],[12,71,4]]];
  for(let b=0;b<BARS;b++){
    const ch=chord(b),V=b<8,B=b>=8&&b<12,H=b>=12&&b<28,H2=b>=20&&b<28,K=b>=28,last=b===11||b===31;
    // ドラム
    if(!last)for(let q=0;q<16;q+=4)if(!K||q%8===0)kick(b,q,.72);
    if(V&&b%2||H)kick(b,b%4===3?14:11,.42);
    if(!B||b<10){clap(b,4,.85);clap(b,12,.85);}if(H){snare(b,4,.3);snare(b,12,.3);if(b%4===3){snare(b,13.5,.2);snare(b,15,.3);}}
    if(B||last)for(let q=0;q<16;q+=b===11||b===31?1:b===10?2:4)snare(b,q,.12+.022*q*(last?1:.4));
    for(let q=0;q<16;q++){if(K&&q%2)continue;hiss(b,q+(q%2?.16:0),{l:.06,d:q%4===2?.014:.009,hp:7000,v:(q%4===2?.32:q%2?.19:.27),p:q%2?.35:-.2});if(q%4===2&&(H||V&&b>3))hiss(b,q,{l:.2,d:.06,hp:6000,v:.38});}
    if(b===0||b===12||b===20)hiss(b,0,{l:1.8,d:.5,hp:3500,v:.42});
    if(b===10||b===30)hiss(b,0,{l:32*S/SR,hp:1200,v:.4,up:1});
    // ベース
    if(!last)(H?BB:BA).forEach(n=>{if(K&&n[0]>7)return;const m=ch[0]+n[1];tone(b,n[0],m+12,n[2]*.85,{v:.36,sq:1,c:180,ce:H?2300:1700,cd:.07,q:.45,d:.35,r:.02});sub(b,n[0],m+(ch[0]<33?12:0),n[2]*.9,.19);});
    // コード
    if(H){[0,3,6,10,12].forEach((s,i)=>ch.slice(1).forEach((m,k)=>tone(b,s,m,[2.6,2.6,3.4,1.7,3.6][i],{v:.1,u:4,det:.007,c:3200,ce:2600,cd:.1,a:.005,r:.06,pan:(k-1.5)*.25})));}
    else if(V)[2,5,10,13].forEach(s=>ch.slice(1).forEach((m,k)=>tone(b,s,m,1,{v:.14,u:2,det:.006,c:700,ce:3600,cd:.045,d:.12,r:.04,pan:(k-1.5)*.3})));
    else ch.slice(1).forEach((m,k)=>tone(b,0,m,15.6,{v:.07,u:4,det:.008,c:B?700+(b-8)*900:1500,a:.03,r:.1,pan:(k-1.5)*.35}));
    // メロディー
    if(V)RIFF[b%4].forEach(n=>{if(b<4&&n[0]>8)return;tone(b,n[0],n[1],n[2]*.8,{v:.29,sq:1,u:2,det:.004,c:2000,ce:2800,cd:.09,d:.3,e:1});});
    if(H)TUNE[(b-12)%8].forEach(n=>{tone(b,n[0],n[1],n[2]*.92,{v:.34,u:3,det:.005,c:4200,ce:2500,cd:.12,a:.006,r:.07,vib:1,e:1});if(H2)tone(b,n[0],n[1]+12,n[2]*.8,{v:.075,sq:1,c:5000,e:1});});
    if(B||K||H2)for(let q=0;q<16;q++){const m=ch[1+[0,2,1,3,2,1,3,2][q%8]]+12;tone(b,q,m,.8,{v:H2?.045:.1,sq:1,c:B?1200+(b-8)*800+q*40:2200,d:.12,e:1,pan:q%2?.5:-.5});}
  }
  // やまびこ（付点8分）と、キックに合わせて音がうねる効果
  const D=Math.round(S*3);for(let i=D;i<X;i++)EL[i]+=EL[i-D]*.42;
  for(let i=0;i<X;i++){const l=i>=D?EL[i-D]:0,r=i>=2*D?EL[i-2*D]:0;L[i]=L[i]+(ML[i]+l*.8)*duck[i];R[i]=R[i]+(MR[i]+r*1.1)*duck[i];}
  for(let i=N;i<X;i++){L[i-N]+=L[i];R[i-N]+=R[i];} // 余韻を頭に重ねて切れ目なくつなぐ
  const l=L.slice(0,N),r=R.slice(0,N);for(let i=0;i<N;i++){l[i]=Math.tanh(l[i]*.95)*.92;r[i]=Math.tanh(r[i]*.95)*.92;}
  return {l,r,sr:SR};
}
let job=null;
function make(){ // 画面が止まらないよう別の処理として作る。使えない環境ではその場で作る
  return job=job||new Promise(ok=>{let done=false;const fin=d=>{if(!done){done=true;ok(d);}},here=()=>setTimeout(()=>{if(!done)fin(render());},50);
    try{const u=URL.createObjectURL(new Blob(['onmessage=function(){var d=('+render.toString()+')();postMessage(d,[d.l.buffer,d.r.buffer]);}'],{type:'text/javascript'})),w=new Worker(u);w.onmessage=e=>{fin(e.data);w.terminate();};w.onerror=here;w.postMessage(0);}catch(e){here();}});
}
if(typeof module!=='undefined')module.exports={render};else root.MUSIC={make};
})(typeof window!=='undefined'?window:this);
