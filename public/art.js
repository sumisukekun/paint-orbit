/* キャラクター・乗り物・風景の造形。index.html から window.ART として使う */
(function(){
'use strict';
if(!window.THREE)return;
const T=THREE, INK=0x05060d;

/* ---------- トゥーン材質と輪郭線 ---------- */
const grad=new T.DataTexture(new Uint8Array([95,190,255,255]),4,1,T.LuminanceFormat);
grad.minFilter=grad.magFilter=T.NearestFilter;grad.needsUpdate=true;
function toon(color){
  const m=new T.MeshToonMaterial({color:color===undefined?0xffffff:color,vertexColors:true,gradientMap:grad});
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <dithering_fragment>',
    '#include <dithering_fragment>\nfloat rimv=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.);gl_FragColor.rgb+=vec3(.55,.68,1.)*rimv*.6;');};
  m.customProgramCacheKey=()=>'toonrim';
  return m;
}
const olCache={};
function outline(w){
  if(olCache[w])return olCache[w];
  const m=new T.MeshBasicMaterial({color:INK,side:T.BackSide});
  m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position+normal*'+w.toFixed(4)+';');};
  m.customProgramCacheKey=()=>'ol'+w;
  return olCache[w]=m;
}
const TOON=toon(), FLAT=new T.MeshBasicMaterial({vertexColors:true});

/* ---------- 形をまとめる道具 ---------- */
const sph=(x,y,z,a,b)=>new T.SphereGeometry(1,a||14,b||10).scale(x,y===undefined?x:y,z===undefined?x:z);
const cyl=(a,b,h,n)=>new T.CylinderGeometry(a,b,h,n||20);
const cone=(r,h,n)=>new T.ConeGeometry(r,h,n||16);
const tor=(r,w,a)=>new T.TorusGeometry(r,w,8,28,a||6.2832);
const box=(x,y,z)=>new T.BoxGeometry(x,y,z);
const lathe=(p,n)=>new T.LatheGeometry(p.map(q=>new T.Vector2(q[0],q[1])),n||32);
function rbox(w,h,d,r,b){
  b=b||0.1;const x=w/2-b,z=d/2-b,s=new T.Shape();r=Math.min(r,x,z);
  s.moveTo(-x+r,-z);s.lineTo(x-r,-z);s.quadraticCurveTo(x,-z,x,-z+r);s.lineTo(x,z-r);s.quadraticCurveTo(x,z,x-r,z);
  s.lineTo(-x+r,z);s.quadraticCurveTo(-x,z,-x,z-r);s.lineTo(-x,-z+r);s.quadraticCurveTo(-x,-z,-x+r,-z);
  return new T.ExtrudeGeometry(s,{depth:h-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:8}).translate(0,0,-(h-2*b)/2).rotateX(-Math.PI/2);
}
function B(){
  const L=[];
  const o={
    m(g,c,mat){g=g.index?g.toNonIndexed():g;if(mat)g.applyMatrix4(mat);L.push([g,new T.Color(c)]);return o;},
    keep(c){L[L.length-1][2]=c;return o;},
    a(g,c,p,r){p=p||[0,0,0];r=r||[0,0,0];
      return o.m(g,c,new T.Matrix4().compose(new T.Vector3(p[0],p[1],p[2]),new T.Quaternion().setFromEuler(new T.Euler(r[0],r[1],r[2])),new T.Vector3(1,1,1)));},
    blob(c,pts,r0,r1,n,fz){const cv=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(p[0],p[1],p[2])));
      for(let i=0;i<=n;i++){const u=i/n,r=r0+(r1-r0)*u,p=cv.getPoint(u);o.a(sph(r,r,r*(fz||1),11,8),c,[p.x,p.y,p.z]);}return o;},
    geo(){let n=0;L.forEach(l=>n+=l[0].attributes.position.count);
      const P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3);let k=0;
      L.forEach(l=>{P.set(l[0].attributes.position.array,k*3);N.set(l[0].attributes.normal.array,k*3);
        for(let i=0;i<l[0].attributes.position.count;i++){if(l[2]){C[(k+i)*3]=l[2].getX(i);C[(k+i)*3+1]=l[2].getY(i);C[(k+i)*3+2]=l[2].getZ(i);}else{C[(k+i)*3]=l[1].r;C[(k+i)*3+1]=l[1].g;C[(k+i)*3+2]=l[1].b;}}k+=l[0].attributes.position.count;});
      const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('color',new T.BufferAttribute(C,3));return g;},
    mesh(w,mat){const g=o.geo(),r=new T.Group();r.add(new T.Mesh(g,mat||TOON));if(w!==0)r.add(new T.Mesh(g,outline(w||0.035)));return r;}
  };
  return o;
}

/* ---------- キャラクター設定 ---------- */
const CHARS=[null,
 {name:'DRIP',ride:'ナイトファング',kind:'ドリップ／元グラフィティライター',catch:'「壁じゃ足りない。星ごと塗る。」',like:'21歳。一番でかいキャンバスを探して宇宙へ。',skill:'塗る幅が 常に広い',c:0xff2e88,bg:['#5a1838','#0b0a14'],pitch:150,
  say:{start:'全部、俺の色にする。',item:'いいもん拾った。',hit:'チッ…やるじゃん。',jump:'次の壁へ。',take:'ここは もう俺の作品だ。',lost:'上書き？ いい度胸だ。',atk:'塗りつぶされてろ。',win:'これが俺のサインだ。'}},
 {name:'ORCA',ride:'リヴァイアサン',kind:'オルカ／元・軍のエースパイロット',catch:'「追いつけると思うな。」',like:'27歳。命令違反で除隊。理由は誰にも話さない。',skill:'ターボが 1.5倍 長い',c:0x12b8ff,bg:['#0e3a5c','#070b16'],pitch:95,
  say:{start:'作戦開始。',item:'補給を確認。',hit:'被弾。問題ない。',jump:'降下する。',take:'制圧完了。',lost:'取り返す。',atk:'撃墜。',win:'任務完了。'}},
 {name:'LUNA',ride:'ムーンショット',kind:'ルナ／月面育ちの最速の運び屋',catch:'「見えた？ 今のが私。」',like:'23歳。左のアンテナは事故で折れたまま。直す気はない。',skill:'ジャンプが速く、着地点を広く動かせる',c:0xffb400,bg:['#5a3a08','#100b08'],pitch:260,
  say:{start:'置いてくよ。',item:'もらってく。',hit:'っ…傷ついたんだけど。',jump:'ここからが本番。',take:'配達完了。',lost:'へえ、やるね。',atk:'遅い。',win:'また最速、更新。'}},
 {name:'MOSS',ride:'レッカー09',kind:'モス／廃鉄砂漠の解体屋',catch:'「邪魔だ。どけ。」',like:'34歳。素顔を見た者はいない。廃車から何でも作る。',skill:'敵の色の上でも 減速しない',c:0x4cf03c,bg:['#174a1c','#070d0a'],pitch:62,
  say:{start:'…片づける。',item:'使える。',hit:'かすり傷だ。',jump:'落ちるぞ。',take:'ここは俺の現場だ。',lost:'…後悔するぞ。',atk:'解体。',win:'更地にした。'}}];
const grp=(p,c)=>{const g=new T.Group();g.position.set(p[0],p[1],p[2]);if(c)g.add(c);return g;};
const D=0x1e2130,D2=0x343a52,ST=0x8d97b3,W=0xf1f4ff;

/* ---------- ライダー（座席が原点・前が+z） ---------- */
const HEAD={
1(b,g,C){ // フルフェイス＋モヒカンのように流れ落ちるペンキ
  b.a(sph(.56,.6,.62,22,16),D,[0,.5,0]).a(sph(.4,.26,.36),D2,[0,.17,.28]).a(box(.34,.05,.05),ST,[0,.16,.62]).a(box(.26,.05,.05),ST,[0,.07,.58]);
  [-1,1].forEach(s=>{b.a(cyl(.24,.24,.16,18),D2,[s*.56,.46,-.02],[0,0,1.57]);g.a(new T.TorusGeometry(.16,.035,6,18),C,[s*.65,.46,-.02],[0,1.57,0]);});
  for(let i=0;i<6;i++){const a=.95-i*.5,r=.6;b.a(cone(.17,.62-.04*Math.abs(i-2)*2,7),C,[0,.52+Math.cos(a)*(r+.18),Math.sin(a)*(r+.18)],[a+(-.35),0,0]);}
  [[-.2,-.62,.4],[.05,-.66,.55],[.25,-.6,.32]].forEach(d=>b.a(sph(.09,d[2]*.55,.06),C,[d[0],.42,d[1]]));},
2(b,g,C){ // シャチ：背びれ・白いアイパッチ・尖ったあご
  b.a(sph(.55,.56,.7,22,16),0x12141f,[0,.52,0]).a(sph(.4,.24,.5),W,[0,.18,.2]).a(cone(.24,.42,10),W,[0,.16,.66],[1.45,0,0]);
  [-1,1].forEach(s=>b.a(sph(.05,.13,.25),W,[s*.49,.68,-.02],[-.5,0,s*-.25]));
  b.a(sph(.07,.62,.27),0x12141f,[0,1.15,-.28],[-.6,0,0]);g.a(box(.03,.62,.05),C,[0,1.16,-.47],[-.6,0,0]).a(box(.5,.04,.04),C,[0,.3,-.67]);},
3(b,g,C){ // うさぎ：後ろへ流れる2枚のブレードアンテナ（片方は折れている）
  b.a(sph(.52,.57,.6,22,16),C,[0,.5,0]).a(sph(.53,.36,.52),D,[0,.27,.1]).a(box(.16,.7,.08),D,[0,.92,-.3],[-1.1,0,0]);
  b.a(sph(.11,.88,.2),D,[-.3,1.4,-.5],[-.62,0,.16]).a(sph(.11,.45,.2),D,[.3,1.15,-.35],[-.62,0,-.16]).a(sph(.1,.34,.17),D,[.62,1.5,-.62],[-.5,0,-1.25]);
  g.a(box(.05,1.2,.06),C,[-.3,1.42,-.31],[-.62,0,.16]).a(box(.05,.55,.06),C,[.3,1.17,-.16],[-.62,0,-.16]);},
4(b,g,C){ // ガスマスク＋ケーブルのドレッド
  b.a(sph(.6,.6,.6,22,16),0x2b3a30,[0,.5,0]).a(sph(.42,.34,.36),D,[0,.2,.38]).a(cyl(.2,.23,.3,14),ST,[0,.12,.74],[1.57,0,0]);
  [-1,1].forEach(s=>b.a(cyl(.17,.17,.34,14),D2,[s*.42,.08,.52],[1.2,0,s*-.7]).a(cyl(.23,.23,.14,18),ST,[s*.25,.56,.54],[1.45,0,s*-.3]));
  b.a(rbox(.9,.14,.3,.1,.04),C,[0,.98,.28],[.3,0,0]);for(let i=0;i<4;i++)b.a(cone(.08,.28,6),ST,[0,1.1-.1*i*i*.4,.1-i*.2],[-.35*i,0,0]);}
};
const SUIT={1:{j:0x272a3c,a:0xff2e88,s:1},2:{j:0xdfe6f5,a:0x12141f,s:1.05},3:{j:0x2a2632,a:0xffb400,s:.93},4:{j:0x3a4a36,a:0x8a5a34,s:1.25}};
function rider(id){
  const o=SUIT[id],C=CHARS[id].c,ch=new T.Group(),b=B(),g=B(),J=o.j,A=o.a;
  b.a(sph(.6,.62,.42,20,14),J,[0,1.18,.05],[.25,0,0]).a(sph(.42,.5,.34),J,[0,.55,-.12]).a(rbox(1.0,.16,.72,.2,.05),D,[0,.3,-.08]).a(new T.TorusGeometry(.3,.1,8,18).rotateX(1.4),D,[0,1.72,.06]);
  b.a(sph(.33,.24,.33),A,[-.66,1.55,.04],[0,0,.3]).a(rbox(.5,.4,.16,.08,.04),A,[0,1.22,.47],[.2,0,0]);
  const arm=(s,q)=>q.blob(J,[[0,0,0],[s*.2,-.42,.32],[s*-.1,-.5,.92]],.2,.15,20).a(sph(.2,.19,.22),D,[s*-.12,-.5,1.02]).a(new T.TorusGeometry(.18,.045,6,14),A,[s*-.05,-.5,.8]);
  const L=B();arm(-1,L);const lm=L.geo();b.m(lm,0xffffff,new T.Matrix4().makeTranslation(-.68,1.5,.05));
  { // 頂点色を保ったまま左腕を合成する
    const c=lm.attributes.color;b.keep(c);}
  [-1,1].forEach(s=>b.blob(id===2?0x2a3044:D2,[[s*.24,.32,0],[s*.52,.5,.72],[s*.56,-.2,1.05]],.26,.19,22).a(sph(.2,.2,.16),A,[s*.54,.42,.92]).a(rbox(.34,.3,.62,.1,.05),D,[s*.56,-.38,1.22]));
  // 背中のペンキタンク（後ろから一番見える部分）
  b.a(rbox(.9,.95,.24,.1,.04),D,[0,1.15,-.42]);[-1,1].forEach(s=>{b.a(cyl(.23,.23,.16,16),ST,[s*.26,1.68,-.6]).a(cyl(.23,.23,.16,16),ST,[s*.26,.68,-.6]).a(cyl(.07,.07,.2,8),ST,[s*.26,1.82,-.6]);g.a(cyl(.2,.2,.86,16),C,[s*.26,1.18,-.6]).a(cyl(.05,.05,.6,6),0xffffff,[s*.26-.06,1.2,-.79]);});
  ch.add(b.mesh(),g.mesh(0,FLAT));
  const R=B();arm(1,R);R.a(sph(.33,.24,.33),A,[0,.05,0],[0,0,-.3]);const ar=grp([.68,1.5,.05],R.mesh());ch.add(ar);
  const hb=B(),hg=B();HEAD[id](hb,hg,C);const hd=grp([0,1.72,.1]);
  if(id!==4)hb.a(sph(.46,.23,.3,18,12),0x04050a,[0,.52,id===2?.44:.38]);
  hd.add(hb.mesh(),hg.mesh(0,FLAT));hd.scale.setScalar(id===4?.86:.8);ch.add(hd);
  // バイザーの表情（LED）
  const z=id===2?.76:id===4?.64:.69,y=id===4?.57:.53,eye=f=>{const q=B();[-1,1].forEach(s=>f(q,s));const m=q.mesh(0,FLAT);hd.add(m);return m;};
  const f={n:eye((q,s)=>id===4?q.a(cyl(.17,.17,.04,18),C,[s*.255,y,z],[1.45,0,s*-.3]):q.a(box(.27,.075,.04),C,[s*.2,y,z-.03],[0,s*.35,s*.3])),
    h:eye((q,s)=>id===4?q.a(cyl(.19,.19,.05,18),0xffffff,[s*.255,y,z],[1.45,0,s*-.3]):q.a(box(.32,.12,.04),0xffffff,[s*.21,y,z-.02],[0,s*.35,s*.3])),
    d:eye((q,s)=>[.8,-.8].forEach(r=>q.a(box(.28,.06,.05),0xff3a3a,[s*.22,y,z+.01],[0,s*.3,r])))};
  const wob=[];
  if(id===1){const h=grp([0,1.75,-.25],B().blob(A,[[0,0,0],[.12,-.1,-.35],[.05,-.2,-.8],[.2,-.15,-1.15]],.14,.1,8,.8).mesh());ch.add(h);wob.push([h,1.6]);}
  if(id===2){const h=grp([0,.75,-.5],B().a(sph(.5,.9,.05),0x12141f,[0,-.35,-.2],[.35,0,0]).mesh());ch.add(h);wob.push([h,.8]);}
  if(id===3){const h=grp([0,.42,-.45],B().blob(W,[[0,0,0],[0,-.05,-.4],[0,-.55,-.75],[0,-1.15,-.8]],.2,.07,12).a(new T.TorusGeometry(.17,.05,6,14),A,[0,0,-.12]).mesh());hd.add(h);wob.push([h,1.3]);}
  if(id===4)for(let i=0;i<7;i++){const a=(i-3)*.42,h=grp([Math.sin(a)*.5,.62,-Math.cos(a)*.42],B().blob(i%2?C:0x2f9e3a,[[0,0,0],[Math.sin(a)*.2,-.3,-.22],[Math.sin(a)*.22,-.95,-.25]],.1,.085,7).a(cyl(.11,.11,.12,8),ST,[Math.sin(a)*.22,-.95,-.25]).mesh());hd.add(h);wob.push([h,1+.1*i]);}
  return {ch,f,hd,ar,wob,s:o.s};
}

/* ---------- マシン ---------- */
function wheel(r,w,C,n){
  const b=B().a(cyl(r,r,w,26),0x161823,[0,0,0],[0,0,1.57]),g=B();
  for(let i=0;i<n;i++){const a=i/n*6.2832;b.a(box(w*1.04,r*.12,r*.2),0x2a2e40,[0,Math.cos(a)*r,Math.sin(a)*r],[a,0,0]);}
  [-1,1].forEach(s=>{b.a(cyl(r*.62,r*.62,.04,20),0x4a5270,[s*w*.5,0,0],[0,0,1.57]);for(let i=0;i<5;i++){const a=i*1.2566;b.a(box(.06,r*.56,r*.13),ST,[s*(w*.5+.03),Math.cos(a)*r*.3,Math.sin(a)*r*.3],[a,0,0]);}g.a(new T.TorusGeometry(r*.68,.045,6,26),C,[s*(w*.5+.03),0,0],[0,1.57,0]);});
  const m=new T.Group();m.add(b.mesh(),g.mesh(0,FLAT));return m;
}
const RIDE={
1(C){ // ドラッグレーサー：巨大な後輪とむき出しのエンジン
  const b=B(),g=B();
  b.a(rbox(1.15,.42,4.6,.35),D,[0,.72,.35]).a(rbox(.8,.3,2,.3),C,[0,.98,2.0],[.08,0,0]).a(cone(.5,1.3,4),D2,[0,.72,3.1],[1.57,.785,0]);
  [-1,1].forEach(s=>{b.a(rbox(.55,.5,1.9,.25),C,[s*.88,.82,.1],[0,s*.06,0]).a(rbox(.3,.52,.5,.1),0x0a0b12,[s*.9,.84,1.0]).a(box(1.0,.1,.12),ST,[s*.7,.62,2.35]).a(box(1.1,.16,.2),ST,[s*.8,.95,-1.45]);
    for(let i=0;i<3;i++)b.blob(ST,[[s*.4,1.05,-1.1-i*.42],[s*.75,1.35,-1.3-i*.42],[s*.95,1.85,-1.75-i*.42]],.1,.12,6);g.a(box(.05,.07,1.5),C,[s*1.17,.95,.1],[0,s*.06,0]);});
  b.a(rbox(.85,.6,1.3,.1),D2,[0,1.02,-1.7]).a(rbox(1.8,.09,.6,.1,.03),D,[0,.42,3.3]);
  g.a(box(1.3,.1,.06),0xff2020,[0,.8,-2.42]).a(sph(.13,.09,.08),W,[-.3,.92,3.05]).a(sph(.13,.09,.08),W,[.3,.92,3.05]);
  return {b,g,seat:[0,.95,-.35],lean:-.08,w:[[1.6,-1.45,1.0,.95,0],[-1.6,-1.45,1.0,.95,0],[1.25,2.35,.58,.42,1],[-1.25,2.35,.58,.42,1]]};
},
2(C){ // ホバー艇：シャチの胸びれと尾びれ、車輪なし
  const b=B(),g=B(),K=0x12141f;
  b.a(sph(1.05,.52,2.9,28,16),K,[0,1.05,.2]).a(sph(.95,.42,2.6,26,14),W,[0,.84,.35]).a(sph(.6,.2,1.0),0x232a40,[0,1.5,1.4],[.2,0,0]);
  [-1,1].forEach(s=>{b.a(sph(1.15,.1,.5),K,[s*1.55,.88,.35],[0,s*.55,s*-.16]).a(sph(.95,.09,.42),K,[s*.8,1.12,-2.75],[0,s*.6,s*.12]).a(sph(.1,.13,.42),W,[s*.86,1.28,1.35],[.1,s*.28,0]).a(cyl(.36,.42,.9,18),D2,[s*.72,.85,-2.05],[1.57,0,0]);
    g.a(cyl(.3,.3,.06,18),0xffffff,[s*.72,.85,-2.53],[1.57,0,0]).a(new T.TorusGeometry(.34,.06,6,20),C,[s*.72,.85,-2.52]).a(new T.TorusGeometry(.42,.07,6,22).rotateX(1.57),C,[s*1.1,.5,1.3]).a(new T.TorusGeometry(.42,.07,6,22).rotateX(1.57),C,[s*1.1,.5,-1.0]).a(box(.05,.05,2.2),C,[s*1.03,1.05,.2]);b.a(cyl(.44,.34,.25,18),D2,[s*1.1,.63,1.3]).a(cyl(.44,.34,.25,18),D2,[s*1.1,.63,-1.0]);});
  g.a(box(.5,.06,.05),C,[0,1.02,3.07]);
  return {b,g,seat:[0,1.25,-.45],lean:.02,w:[],hover:1};
},
3(C){ // 大径2輪のスーパーバイク
  const b=B(),g=B();
  b.blob(D,[[0,1.1,-1.0],[0,1.0,0],[0,1.15,1.1]],.42,.4,9).a(sph(.46,.42,.95),C,[0,1.45,.75],[.18,0,0]).a(sph(.42,.5,.6),C,[0,1.55,1.6],[-.35,0,0]).a(sph(.3,.3,.25),0x05060c,[0,1.85,1.75],[-.6,0,0]).a(sph(.3,.16,.9),D,[0,1.5,-.9],[-.22,0,0]).a(cone(.24,1.1,4),C,[0,1.85,-1.85],[-1.25,.785,0]);
  [-1,1].forEach(s=>{b.a(box(.12,.16,1.7),ST,[s*.36,.95,-1.35],[.05,0,0]).a(box(.1,1.2,.16),ST,[s*.36,1.25,1.85],[-.3,0,0]).a(box(.5,.09,.09),ST,[s*.45,1.9,1.3],[0,s*.3,0]).a(cyl(.13,.17,1.3,12),ST,[s*.52,.72,-1.6],[1.45,0,0]).a(sph(.1,.45,.7),D2,[s*.42,1.0,.35],[.2,0,0]);
    g.a(cyl(.11,.11,.04,12),0xffffff,[s*.52,.64,-2.27],[1.45,0,0]).a(box(.04,.06,1.1),C,[s*.54,1.02,.35],[.2,0,0]).a(box(.2,.06,.06),W,[s*.2,1.52,2.17],[0,0,s*.35]);});
  g.a(box(.32,.09,.05),0xff2020,[0,1.72,-1.85]);
  return {b,g,seat:[0,1.42,-.45],lean:.36,w:[[0,-1.95,.95,.62,0],[0,1.95,.95,.5,1]]};
},
4(C){ // 6輪の装甲解体車：ラムとスパイク
  const b=B(),g=B(),P=0x3f5a3a;
  b.a(rbox(2.0,.75,4.3,.3),P,[0,1.0,0]).a(rbox(2.25,.2,4.5,.3,.05),D,[0,.66,0]).a(rbox(1.7,.4,1.1,.2),P,[0,1.5,1.5],[.15,0,0]);
  b.a(rbox(2.9,.75,.35,.08,.05),0x23262f,[0,.75,2.5],[-.25,0,0]);for(let i=0;i<5;i++)b.a(box(.24,.8,.05),i%2?0x15161d:0xffb400,[(i-2)*.56,.77,2.72],[-.25,0,.5]);
  for(let i=0;i<4;i++)b.a(cone(.13,.5,6),ST,[(i-1.5)*.75,.42,2.95],[1.4,0,0]);
  [-1,1].forEach(s=>{b.a(cyl(.17,.17,1.7,12),ST,[s*.98,1.95,-1.55],[-.12,0,0]).a(cyl(.23,.23,.5,12),0x8a5a34,[s*.98,1.75,-1.52],[-.12,0,0]).blob(ST,[[s*.9,1.4,1.0],[s*.95,2.0,.75],[s*.95,1.9,-.7],[s*.9,1.35,-1.1]],.09,.09,14).a(rbox(.3,.45,1,.08),0x8a5a34,[s*1.08,1.25,-.1]);
    g.a(cyl(.13,.13,.04,10),0xffa040,[s*.98,2.81,-1.65],[-.12,0,0]).a(sph(.17,.17,.09),W,[s*.58,1.55,2.05]).a(box(.36,.13,.05),0xff2020,[s*.7,1.15,-2.17]);});
  b.a(rbox(1,.6,.5,.08),0x2b3a30,[0,1.15,-2.1]);g.a(box(.7,.1,.05),C,[0,1.4,-2.37]).a(box(.05,.08,3),C,[1.02,1.05,0]).a(box(.05,.08,3),C,[-1.02,1.05,0]);
  return {b,g,seat:[0,1.4,-.25],lean:0,w:[[1.4,1.5,.72,.62,1],[-1.4,1.5,.72,.62,1],[1.4,0,.72,.62,0],[-1.4,0,.72,.62,0],[1.4,-1.5,.72,.62,0],[-1.4,-1.5,.72,.62,0]]};
}};
const shadowMat=new T.MeshBasicMaterial({color:0x000004,transparent:true,opacity:.4,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
const glowTex=(function(){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.4,'rgba(255,255,255,.45)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c);})();
const glowMat=(c,o)=>new T.MeshBasicMaterial({map:glowTex,color:c,transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3});
/* 車体のペイント（見た目だけ。強さは変わらない） */
const PT={value:0},PAINTS=[null,
 'float k=mod(floor(q.x*7.)+floor(q.y*7.)+floor(q.z*7.),2.);c=mix(vec3(.05,.055,.07),vec3(.2,.22,.27),k);',
 'float k=step(.62,fract((q.z+q.y*.9+abs(q.x)*.5)*.55));c=mix(vec3(.95,.96,1.),team,k);',
 'float k=sin(q.x*2.3+sin(q.z*1.9)*1.6)+sin(q.z*2.7+q.y*3.1+sin(q.x*2.)*1.3);c=k>.75?vec3(.93,.95,1.):k>-.1?vec3(.48,.52,.6):k>-.95?vec3(.22,.25,.32):vec3(.07,.08,.11);',
 'float k=q.z*.42+.35+sin(q.x*6.+q.y*3.)*.16+sin(q.y*9.-q.z*2.)*.14;c=k>.95?vec3(1.,.95,.35):k>.55?vec3(1.,.6,.08):k>.2?vec3(.95,.18,.06):vec3(.08,.05,.07);e=step(.55,k)*.35;',
 'vec3 g=abs(fract(q*1.15+vec3(.13,.37,.21))-.5);float h=step(.3,fract(sin(dot(floor(q*1.15),vec3(12.9,78.2,37.7)))*437.5)),l=max(step(g.y,.045)*h,step(g.z,.045));l*=.45+.55*step(.4,fract(q.z*.35-t*.9));c=mix(vec3(.02,.06,.1),vec3(.1,1.,.85),l);e=l;',
 'float k=vn.y*.5+.5+sin(q.z*1.6)*.07;c=k>.8?vec3(1.):k>.52?vec3(.62,.74,.92):k>.44?vec3(.13,.16,.24):k>.28?vec3(.5,.54,.66):vec3(.82,.86,.95);e=.45;',
 'float k=sin(q.x*1.7+t*.3)+sin(q.z*1.3+q.y*2.-t*.2);c=mix(vec3(.1,.03,.28),vec3(.62,.1,.75),smoothstep(-.9,1.3,k));c=mix(c,vec3(.1,.5,.95),smoothstep(.6,1.9,-k));vec3 i=floor(q*6.5);float h=fract(sin(dot(i,vec3(12.9,78.2,37.7)))*437.5),d=length(fract(q*6.5)-.5);float s=step(.9,h)*step(d,.33)*(.55+.45*sin(t*4.+h*90.));c+=s;e=.4+s*.6;',
 'float k=vn.y*.5+.5+sin(q.z*1.6)*.07;c=k>.82?vec3(1.,.97,.7):k>.52?vec3(1.,.77,.2):k>.44?vec3(.42,.22,.04):k>.28?vec3(.85,.55,.1):vec3(1.,.85,.4);e=.45;',
 'float k=q.z*.13+q.y*.22+vn.x*.28+vn.y*.3+t*.16;c=.58+.42*cos(6.2832*(k+vec3(0.,.33,.67)));c+=step(.93,fract((q.z+q.y+q.x)*.6-t*.5))*.45;e=.5;'];
const pMats={};
function paintMat(i,team){
  const key=i+'_'+team;if(pMats[key])return pMats[key];
  const m=toon(),base=m.onBeforeCompile,C=new T.Color(team);
  m.onBeforeCompile=s=>{base(s);s.uniforms.uPT=PT;s.uniforms.uTeam={value:C};
    s.vertexShader='varying vec3 vQ;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvQ=position;');
    s.fragmentShader='varying vec3 vQ;uniform float uPT;uniform vec3 uTeam;vec3 pC;float pE;\n'+s.fragmentShader
      .replace('#include <color_fragment>','{vec3 q=vQ,c=vec3(1.),vn=normalize(vNormal),team=uTeam;float t=uPT,e=0.;'+PAINTS[i]+'float lm=dot(vColor,vec3(.3,.6,.1));pC=c*mix(.62,1.,smoothstep(.0,.25,lm));pE=e;diffuseColor.rgb=pC;}')
      .replace('#include <dithering_fragment>','gl_FragColor.rgb=mix(gl_FragColor.rgb,pC,pE);\n#include <dithering_fragment>');};
  m.customProgramCacheKey=()=>'paint'+i;return pMats[key]=m;
}
function makeRacer(id){
  const C=CHARS[id].c,g=new T.Group(),car=new T.Group(),c=rider(id),r=RIDE[id](C),wheels=[],bodyG=new T.Group();
  const bm=r.b.mesh();bodyG.add(bm,r.g.mesh(0,FLAT));c.ch.position.set(r.seat[0],r.seat[1],r.seat[2]);c.ch.scale.setScalar(c.s*1.1);car.add(bodyG,c.ch);g.add(car);
  r.w.forEach(p=>{const h=new T.Group(),w=wheel(p[2],p[3],C,p[2]>.9?16:12);h.add(w);h.position.set(p[0],p[2],p[1]);g.add(h);wheels.push([h,w,p[4],p[2]]);});
  const fl=B();(id===2?[-.72,.72]:id===3?[-.52,.52]:[-.4,.4]).forEach(x=>fl.a(cone(.32,2.6,10),C,[x,0,-1.3],[-1.57,0,0]).a(cone(.18,1.7,8),0xffffff,[x,0,-.85],[-1.57,0,0]));
  const flm=fl.mesh(0,FLAT);flm.position.set(0,id===3?.68:.9,-2.4);car.add(flm);
  const sh=new T.Mesh(new T.CircleGeometry(2,24).rotateX(-1.57),shadowMat);sh.scale.z=1.45;sh.position.y=.1;
  const ug=new T.Mesh(new T.PlaneGeometry(8,10).rotateX(-1.57),glowMat(C,.5));ug.position.y=.14;g.add(sh,ug);
  let w=0,wv=0,x=0,xv=0,up=0,rot=0;
  return {id,g,paint(i){bm.children[0].material=PAINTS[i]?paintMat(i,C):TOON;},portrait(v){bodyG.visible=!v;wheels.forEach(q=>q[0].visible=!v);sh.visible=ug.visible=!v;},update(s,dt,t){PT.value=t%1000;
    const sp=Math.min(1,s.speed/24),tw=-s.steer*.35,tx=-sp*.35+Math.sin(t*11+id)*.06*sp,n=Math.min(3,Math.ceil(dt/.017)),h=dt/n;
    for(let i=0;i<n;i++){wv+=((tw-w)*120-wv*8)*h;w+=wv*h;xv+=((tx-x)*120-xv*8)*h;x+=xv*h;}
    c.wob.forEach(o=>{o[0].rotation.z=w*o[1];o[0].rotation.x=-x*o[1]*1.2;});
    up+=((s.look||s.dance?1:0)-up)*Math.min(1,dt*9);
    c.ar.rotation.x=-up*(2.0+(s.dance?Math.sin(t*5)*.12:0));c.ar.rotation.z=-up*.6;
    c.ch.rotation.x=r.lean*(1-up*.5)+sp*.05;c.ch.rotation.z=s.steer*-.16;c.hd.rotation.y=-s.steer*.4;c.hd.rotation.x=-r.lean*.8+(s.dance?Math.sin(t*5)*.08:Math.sin(t*2+id)*.02);
    const bk=id===3?.42:id===2?.24:.07;car.rotation.z=s.steer*bk*(s.air?1.6:1);wheels.forEach(q=>{if(id===3)q[0].rotation.z=s.steer*bk;});
    car.position.y=r.hover?.12+Math.sin(t*3)*.09:s.air?0:Math.sin(t*38+id)*.018*(.4+sp);
    car.rotation.y=s.spin||0;rot+=s.speed*dt;wheels.forEach(q=>{q[1].rotation.x=rot/q[3];q[0].rotation.y=q[2]?-s.steer*.4:0;});
    flm.visible=!!s.boost;flm.scale.z=1+.35*Math.sin(t*55);sh.visible=ug.visible=!s.air&&bodyG.visible;ug.material.opacity=.42+.1*Math.sin(t*4);
    c.f.n.visible=s.mood==='n'&&((t*1.1+id)%4)>.09;c.f.h.visible=s.mood==='h';c.f.d.visible=s.mood==='d'&&(t*12%2)>.5;
  }};
}

/* ---------- 小物：塗ると占領色の灯りがつく（白い面ほど光る） ---------- */
const N0=0x4a5068,N1=0x767e9a;
const FLORA={
  pylon(){return B().a(cyl(.16,.24,.2,8),N0,[0,.1,0]).a(cyl(.07,.09,1.3,6),N0,[0,.75,0]).a(cyl(.13,.13,.42,8),0xffffff,[0,1.25,0]).a(cyl(.17,.17,.08,8),N0,[0,1.5,0]).geo();},
  block(){return B().a(box(.95,.7,.7),N0,[0,.35,0]).a(box(.99,.09,.74),0xffffff,[0,.5,0]).a(box(.99,.05,.74),0xffffff,[0,.3,0]).a(box(.5,.35,.4),N1,[.12,.85,0]).a(cyl(.03,.03,.7,5),N1,[-.32,1,.15]).a(box(.1,.1,.1),0xffffff,[-.32,1.38,.15]).geo();},
  scrap(){const b=B().a(cyl(.55,.55,.16,10),N1,[0,.4,0],[1.2,0,.3]).a(cyl(.2,.2,.2,10),0xffffff,[0,.4,0],[1.2,0,.3]).a(box(.9,.08,.4),N0,[.3,.2,.3],[.3,.5,.4]);for(let i=0;i<8;i++){const a=i*.785;b.a(box(.16,.16,.16),N1,[Math.cos(a)*.58,.4+Math.sin(a)*.2,Math.sin(a)*.55]);}return b.geo();},
  rebar(){const b=B().a(box(.7,.3,.6),N0,[0,.12,0],[.1,.3,.1]);[[-.2,1.3,.15],[.1,1.7,-.2],[.25,1.0,.3]].forEach(p=>b.a(cyl(.05,.05,p[1],5),N1,[p[0],p[1]/2,0],[p[2],0,-p[2]]).a(cyl(.075,.075,.22,6),0xffffff,[p[0]+p[2]*p[1]*.5,p[1]*.94,p[2]*p[1]*.5],[p[2],0,-p[2]]));return b.geo();},
  gem(){return B().a(new T.OctahedronGeometry(.32).scale(1,2.6,1),0xffffff,[0,.7,0]).a(new T.OctahedronGeometry(.22).scale(1,2.2,1),0xbcc6e0,[.36,.38,.1],[0,0,-.45]).a(new T.OctahedronGeometry(.2).scale(1,2,1),0xbcc6e0,[-.32,.32,.05],[.2,0,.5]).geo();},
  lamp(){return B().a(cyl(.3,.4,.3,8),N0,[0,.15,0]).a(box(.12,1,.12),N1,[0,.7,0]).a(box(.7,.3,.14),N0,[0,1.3,0]).a(box(.6,.2,.18),0xffffff,[0,1.3,0]).geo();},
  barrel(){return B().a(cyl(.4,.4,1.1,10),N0,[0,.55,0]).a(cyl(.43,.43,.14,10),0xffffff,[0,.36,0]).a(cyl(.43,.43,.14,10),0xffffff,[0,.8,0]).a(cyl(.36,.36,.9,10),N1,[.75,.36,.3],[1.57,0,.6]).a(cyl(.39,.39,.12,10),0xffffff,[.75,.36,.3],[1.57,0,.6]).geo();},
  rock(){return B().a(new T.DodecahedronGeometry(.62).scale(1.3,.8,1),N1,[0,.3,0],[.2,.4,.1]).a(new T.DodecahedronGeometry(.36),N0,[.75,.18,.3]).a(box(.7,.07,.08),0xffffff,[-.05,.62,.42],[.5,.1,.3]).geo();},
  shard(){const b=B();[[0,0,1.9,.28,0],[.4,.1,1.2,.2,-.45],[-.38,.15,1.4,.2,.4],[.05,-.35,1,.18,.1]].forEach((p,i)=>b.a(cone(p[3],p[2],5),i?0xdbe6fb:0xffffff,[p[0],p[2]*.45,p[1]],[p[1],0,p[4]]));return b.geo();},
  drift(){return B().a(sph(1,.34,.75,10,6),0xc9d4ec,[0,.05,0]).a(sph(.55,.3,.5,9,6),0xe6eefc,[.75,.05,.3]).geo();},
  drone(){const b=B().a(sph(.34,.24,.34,10,7),N1,[0,2,0]).a(sph(.15,.13,.1,8,6),0xffffff,[0,2,.3]);[-1,1].forEach(s=>[-1,1].forEach(q=>b.a(cyl(.24,.24,.05,8),N0,[s*.48,2.08,q*.4]).a(box(.4,.05,.07),N1,[s*.25,2.04,q*.2],[0,-s*q*.7,0])));return b.geo();}
};
/* ---------- 建造物：fix は固定色、tint は占領色のネオン ---------- */
const BIG={
  tower(){const h=7,f=B().a(box(2.1,h,2.1),0x3a4060,[0,h/2-.4,0]).a(box(1.4,2.2,1.4),0x4a527a,[0,h+.6,0]).a(box(2.5,.6,2.5),0x262b42,[0,.1,0]).a(cyl(.05,.08,2,6),ST,[.3,h+2.6,.2]).a(box(.5,.9,.6),0x262b42,[-.3,h+2,-.3]),t=B();
    for(let i=0;i<6;i++)t.a(box(2.14,.13,1.5-(i%3)*.4),0xffffff,[0,.9+i*1.0,(i%2)*.2]).a(box(1.1+(i%3)*.3,.13,2.14),0xffffff,[(i%2)*-.2,1.3+i*1.0,0]);t.a(sph(.13),0xffffff,[.3,h+3.7,.2]).a(box(1.45,.12,1.45),0xffffff,[0,h+1.3,0]);return{f,t,r:1.6};},
  spire(){const f=B().a(cyl(1.5,2.6,2.2,8),0x2d3350,[0,.7,0]).a(cyl(.75,1.4,8,8),0x3d4468,[0,5.4,0]).a(cyl(1.9,1.5,.8,8),0x2d3350,[0,8.8,0]).a(cone(.5,3.4,8),ST,[0,10.8,0]).a(rbox(3.6,2.1,.25,.1,.05),0x12141f,[0,4.4,2.0]).a(box(.2,.2,1.4),ST,[1,4.4,1.4]).a(box(.2,.2,1.4),ST,[-1,4.4,1.4]),t=B();
    t.a(new T.TorusGeometry(2.6,.16,6,40).rotateX(1.57),0xffffff,[0,7,0]).a(new T.TorusGeometry(2.0,.12,6,40).rotateX(1.57),0xffffff,[0,8.8,0]).a(new T.TorusGeometry(2.25,.12,6,8).rotateX(1.57),0xffffff,[0,1.8,0]);
    [[-1.1,.9],[-.35,1.3],[.4,.7],[1.1,1.15]].forEach(p=>t.a(box(.42,p[1],.06),0xffffff,[p[0],4.4,2.16],[0,0,-.25]));for(let i=0;i<4;i++)t.a(box(.1,5,.1),0xffffff,[Math.sin(i*1.57+.39)*1.12,5,Math.cos(i*1.57+.39)*1.12]);return{f,t,r:2.9};},
  wreck(){const f=B(),t=B();f.a(cyl(1.1,1.3,3.6,10),0x7a5240,[0,1.1,0],[.9,.3,0]).a(cone(1.1,1.8,10),0x5e4038,[.55,2.6,1.9],[.9,.3,0]).a(box(3.4,.16,1.5),0x8d6a52,[0,1,-.4],[.5,.3,.35]).a(box(.2,2.4,1.3),0x5e4038,[-.4,2.2,-1.4],[-.3,.3,0]);[0,1,2].forEach(i=>f.a(new T.TorusGeometry(1.3-i*.12,.1,6,20),ST,[.12+i*.18,1.3+i*.42,.2+i*.55],[-.65,.3,0]));t.a(cyl(.8,.8,.1,14),0xffffff,[-.45,-.0+.05,-1.35],[.9,.3,0]).a(box(.1,.12,2.4),0xffffff,[1.1,1.75,.6],[.65,.3,0]).a(box(.1,.12,2.4),0xffffff,[-1.0,1.75,.9],[.65,.3,0]);return{f,t,r:1.8};},
  rig(){const f=B(),t=B();f.a(rbox(4.4,.8,3.4,.4),0x5a4438,[0,.3,0]);[[-1.3,-1.1],[1.3,-1.1],[-1.3,1.1],[1.3,1.1]].forEach(p=>f.a(box(.24,8,.24),0x9a6a48,[p[0]*.6,4.4,p[1]*.6],[p[1]*-.09,0,p[0]*.09]));for(let i=0;i<4;i++)f.a(box(2.1-i*.3,.16,2-.3*i),0x7a5240,[0,2+i*1.7,0]);
    f.a(box(6,.5,.6),0xffb400,[1.6,8.4,0]).a(box(.8,1,.8),0x2a2e40,[-1.2,8.3,0]).a(cyl(.05,.05,3.4,5),ST,[4.2,6.6,0]).a(box(.9,.7,.9),0x5e4038,[4.2,4.7,0],[0,.5,0]);t.a(cyl(.45,.45,6.6,10),0xffffff,[0,4,0]).a(sph(.24),0xffffff,[4.5,8.9,0]).a(sph(.24),0xffffff,[-1.4,9,0]).a(box(4.5,.12,3.5),0xffffff,[0,.62,0]);return{f,t,r:3};},
  hull(){ // 砂に半分うまった宇宙船
    const f=B(),t=B();f.a(cyl(1.5,1.9,6.4,12),0x6e4c3c,[0,.7,0],[1.35,0,.12]).a(cone(1.5,2.6,12),0x573a30,[-.35,1.7,4.3],[1.35,0,.12]).a(box(5.6,.22,2.0),0x8d6a52,[0,.7,-1.3],[.1,0,.3]).a(box(.24,3.4,1.9),0x573a30,[.25,2.7,-2.4],[-.35,0,.1]);
    for(let i=0;i<5;i++)f.a(new T.TorusGeometry(1.95-i*.09,.11,6,18),ST,[-.02-i*.05,.65+i*.2,-1.8+i*1.05],[-.22,0,.12]);
    t.a(cyl(1.3,1.3,.1,16),0xffffff,[.3,.05,-3.35],[1.35,0,.12]).a(box(.14,.14,4.6),0xffffff,[1.55,1.5,.3],[-.22,0,0]).a(box(.14,.14,4.6),0xffffff,[-1.75,1.2,.3],[-.22,0,0]).a(box(.3,2.4,.1),0xffffff,[.25,2.9,-3.3],[-.35,0,.1]).a(sph(.55,.35,.7),0xffffff,[-.3,2.5,2.6]);return{f,t,r:2.7};},
  mesa(){ // 赤い岩の塔
    const f=B(),t=B();[[1.9,1.5,0],[1.5,1.3,1.4],[1.65,1.1,2.6],[1.25,1.7,3.9],[1.7,.8,5.2]].forEach((p,i)=>f.a(cyl(p[0]*.88,p[0],p[1],7),[0x8f5a40,0xa86a48,0x7d4c38,0xb0744e,0x8f5a40][i],[Math.sin(i*2)*.14,p[2]+p[1]/2,Math.cos(i*3)*.14],[0,i*.7,0]));
    f.a(new T.DodecahedronGeometry(.9),0x7d4c38,[1.9,.4,.8]).a(new T.DodecahedronGeometry(.6),0xa86a48,[-1.7,.3,-1]);[1.35,2.55,5.1].forEach((y,i)=>t.a(cyl([1.52,1.5,1.45][i],[1.52,1.5,1.45][i],.13,7),0xffffff,[0,y,0],[0,i*.7,0]));return{f,t,r:2};},
  tires(){ // 巨大タイヤの山
    const f=B(),t=B();for(let i=0;i<4;i++){const x=Math.sin(i*2.2)*.22,z=Math.cos(i*1.7)*.2;f.a(new T.TorusGeometry(1.25,.52,8,20).rotateX(1.57),i%2?0x23252f:0x2c2f3b,[x,.5+i*.98,z]);t.a(new T.TorusGeometry(.86,.09,6,20).rotateX(1.57),0xffffff,[x,.95+i*.98,z]);}
    f.a(new T.TorusGeometry(1.2,.5,8,20),0x23252f,[2.2,1.2,.4],[-.35,.9,0]);t.a(new T.TorusGeometry(.8,.08,6,20),0xffffff,[2.2,1.2,.4],[-.35,.9,0]);return{f,t,r:2.1};},
  board(){ // 街の大型看板
    const f=B(),t=B();f.a(box(.3,6.4,.3),0x3a4060,[-1.1,3,0]).a(box(.3,6.4,.3),0x3a4060,[1.1,3,0]).a(box(4.2,2.5,.35),0x12141f,[0,6.3,0]).a(box(3.2,.5,1.2),0x262b42,[0,.1,0]);
    t.a(box(4.3,.13,.42),0xffffff,[0,7.6,0]).a(box(4.3,.13,.42),0xffffff,[0,5.02,0]).a(box(.13,2.6,.42),0xffffff,[-2.15,6.3,0]).a(box(.13,2.6,.42),0xffffff,[2.15,6.3,0]);[-1,1].forEach(q=>[0,1,2].forEach(i=>t.a(box(.3,1.5,.06),0xffffff,[-.9+i*.75,6.3,q*.2],[0,0,-.55]).a(box(.3,.8,.06),0xffffff,[-.55+i*.75,6.1,q*.2],[0,0,.7])));return{f,t,r:1.6};},
  berg(){ // 氷山
    const f=B(),t=B();f.a(new T.IcosahedronGeometry(2.1).scale(1.15,1.5,1),0x86a4cf,[0,1.6,0],[.2,.4,.1]).a(new T.IcosahedronGeometry(1.4).scale(1,1.25,1),0xa9c2e6,[1.8,1,.6],[.5,1,0]).a(new T.IcosahedronGeometry(1.1),0x6d8bb8,[-1.8,.7,-.5]).a(sph(3.1,.35,2.4,12,6),0xdce7fa,[0,0,0]);
    t.a(new T.IcosahedronGeometry(.95).scale(.9,1.7,.9),0xffffff,[-.2,4.3,.1],[.2,.2,-.15]).a(new T.IcosahedronGeometry(.6).scale(.8,1.6,.8),0xe4edfc,[1.9,2.8,.6],[0,0,-.3]).a(box(.12,2.4,.12),0xffffff,[1.2,2,1.6],[.5,0,.3]);return{f,t,r:2.9,lit:1};},
  mine(){ // 坑道の入口とトロッコの櫓
    const f=B(),t=B();f.a(new T.DodecahedronGeometry(2.4).scale(1.2,1,.9),0x4c6188,[0,1.1,-1.2]).a(box(.5,3.2,.5),0x2d3a55,[-1.3,1.5,1]).a(box(.5,3.2,.5),0x2d3a55,[1.3,1.5,1]).a(box(3.7,.55,.7),0x3b4a6b,[0,3.2,1]).a(box(2.2,2.6,.2),0x070a14,[0,1.3,.85]).a(sph(2.6,.5,1.8,12,6),0xdce7fa,[0,3,-1.4]);[0,1,2,3].forEach(i=>f.a(box(2,.12,.3),0x2d3a55,[0,.1,1.5+i*.7]));
    t.a(box(3.8,.14,.74),0xffffff,[0,2.88,1]).a(box(.12,.12,3),0xffffff,[-.6,.22,2.5]).a(box(.12,.12,3),0xffffff,[.6,.22,2.5]).a(sph(.26),0xffffff,[-1.3,3.75,1]).a(sph(.26),0xffffff,[1.3,3.75,1]).a(new T.OctahedronGeometry(.34).scale(1,1.9,1),0xffffff,[2.1,.6,1.5]).a(new T.OctahedronGeometry(.28).scale(1,1.9,1),0xffffff,[-2.15,.5,1.4]);
    [[1.8,2.3],[1.25,1.65],[.75,1.0]].forEach((p,i)=>t.a(box(p[0],.07,.03),0xffffff,[0,.12+i*.14+p[1],.97]).a(box(.07,p[1],.03),0xffffff,[-p[0]/2,.12+i*.14+p[1]/2,.97]).a(box(.07,p[1],.03),0xffffff,[p[0]/2,.12+i*.14+p[1]/2,.97])); // 奥へ続く灯り
    return{f,t,r:2.7,lit:1,big:1.5};},
  ice(){const f=B().a(new T.DodecahedronGeometry(1.5).scale(1.2,.45,1.2),0x6d87ad,[0,.1,0]),t=B(),O=(s,h,p,r)=>t.a(new T.CylinderGeometry(s*.75,s,h,6),0xcfdcf5,p,r).a(cone(s*.75,s*1.5,6),0xffffff,[p[0]+Math.sin(-r[2])*(h/2+s*.72),p[1]+Math.cos(r[2])*(h/2+s*.72),0],r);
    O(.7,3.8,[0,1.9,0],[0,0,0]);O(.45,2.5,[1.1,1.3,0],[0,0,-.4]);O(.42,2.1,[-1.05,1.1,0],[0,0,.45]);return{f,t,r:1.7,lit:1};},
  drill(){const f=B(),t=B();[0,1,2].forEach(i=>{const a=i*2.094;f.a(box(.45,6.4,.45),0x51607f,[Math.sin(a)*1.75,2.7,Math.cos(a)*1.75],[-Math.cos(a)*.42,0,Math.sin(a)*.42]).a(rbox(1.2,.4,1.2,.2),0x2d3a55,[Math.sin(a)*3,.15,Math.cos(a)*3]);});
    f.a(cyl(1.5,1.1,1.4,12),0x3b4a6b,[0,5.9,0]).a(cyl(.9,1.5,.9,12),ST,[0,7,0]).a(cyl(.2,.3,2.4,8),0x51607f,[0,8.4,0]).a(cone(.8,1.6,10),ST,[0,4.5,0],[Math.PI,0,0]);t.a(cyl(.22,.34,4,10),0xffffff,[0,1.9,0]).a(new T.TorusGeometry(1.6,.14,6,30).rotateX(1.57),0xffffff,[0,5.9,0]).a(new T.TorusGeometry(1.0,.1,6,30).rotateX(1.57),0xffffff,[0,.5,0]).a(sph(.22),0xffffff,[0,9.7,0]);return{f,t,r:3.2};}
};
function makeBig(kind){
  const d=BIG[kind](),g=new T.Group(),mat=d.lit?toon(0x59607a):new T.MeshBasicMaterial({color:0x59607a,vertexColors:true});
  g.add(d.f.mesh(.08),d.t.mesh(d.lit?.08:0,mat));return {g,mat,r:d.r};
}

/* ---------- 空 ---------- */
function hash(x,y,z){const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s);}
function vn(x,y,z){const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);let a=x-i,b=y-j,c=z-k;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);const l=(p,q,t)=>p+(q-p)*t;
  return l(l(l(hash(i,j,k),hash(i+1,j,k),a),l(hash(i,j+1,k),hash(i+1,j+1,k),a),b),l(l(hash(i,j,k+1),hash(i+1,j,k+1),a),l(hash(i,j+1,k+1),hash(i+1,j+1,k+1),a),b),c);}
function fbm(x,y,z){return vn(x,y,z)*.5+vn(x*2.1,y*2.1,z*2.1)*.27+vn(x*4.3,y*4.3,z*4.3)*.15+vn(x*8.7,y*8.7,z*8.7)*.08;}
function sky(){
  const W=512,H=256,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),im=g.createImageData(W,H),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x);};
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const la=(.5-j/H)*Math.PI,lo=i/W*6.2832,x=Math.cos(la)*Math.cos(lo),y=Math.sin(la),z=Math.cos(la)*Math.sin(lo);
    const n=fbm(x*2+5,y*2+5,z*2+5),m=fbm(x*3+20,y*3+20,z*3+20);
    let col=mix([5,6,18],[14,14,40],ss(-1,1,y));col=mix(col,[120,24,96],ss(.52,.8,n)*.7);col=mix(col,[12,84,120],ss(.54,.78,m)*.6);col=mix(col,[255,120,120],ss(.7,.88,n)*.4);
    const k=(j*W+i)*4;im.data[k]=col[0];im.data[k+1]=col[1];im.data[k+2]=col[2];im.data[k+3]=255;}
  g.putImageData(im,0,0);
  return new T.Mesh(new T.SphereGeometry(650,40,24),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),side:T.BackSide,depthWrite:false}));
}
const FAR={
  donut(){const b=B(),g=B();b.a(new T.TorusGeometry(46,5,8,60),0x39405e).a(sph(11,11,16),0x4a527a);for(let i=0;i<6;i++){const a=i*1.0472;b.a(box(3,38,3),0x2b3048,[Math.sin(a)*27,Math.cos(a)*27,0],[0,0,-a]);}for(let i=0;i<48;i++){const a=i*.1309;if(i%7)g.a(box(3.4,.9,1),i%3?0x7fd8ff:0xff5fa8,[Math.sin(a)*46,Math.cos(a)*46,5.2],[0,0,-a]);}
    const q=new T.Group();q.add(b.mesh(.5),g.mesh(0,FLAT));return q;},
  moon(){const b=B().a(new T.IcosahedronGeometry(30,2),0x6a6f8c),h=[[36,14,8,9],[42,-2,-6,6],[36,-16,10,7],[48,10,0,4],[50,-14,-4,3.5],[30,28,-4,5]];h.forEach((p,i)=>b.a(new T.IcosahedronGeometry(p[3],0),0x575c78,[p[0],p[1],p[2]],[i,i*2,0]));const g=B();[[0,.3],[.5,-.2],[-.5,.1]].forEach(a=>g.a(box(.9,24,.9),0xff7a3a,[24*Math.sin(1.1+a[0]*.3),a[0]*20,24*Math.cos(1.1)+3],[0,0,a[1]*2]));const q=new T.Group();q.add(b.mesh(.4),g.mesh(0,FLAT));return q;},
  ringed(){return B().a(sph(34,34,34,34,24),0x5a2f7a).a(new T.TorusGeometry(33,3,8,48).rotateX(1.57),0x8a3f8f,[0,7,0]).a(new T.TorusGeometry(30,2.6,8,48).rotateX(1.57),0x3d2560,[0,-15,0]).a(new T.TorusGeometry(54,6,6,72).rotateX(1.57).scale(1,.06,1),0xff8f6a).a(new T.TorusGeometry(68,3.5,6,72).rotateX(1.57).scale(1,.06,1),0xb06adf).mesh(.4);}
};
function train(){ // 星間ハイウェイを流れる船団
  const g=new T.Group(),cars=[0,1,2,3,4,5].map(i=>{const b=B().a(cone(1.2,6,5),0x2c3350,[0,0,1],[1.57,0,0]).a(box(5,.25,1.8),0x3d4468,[0,0,-1]).a(box(.25,1.8,1.4),0x3d4468,[0,.8,-1.6]),q=B(),c=i%2?0x4fd8ff:0xff4f9a;[-1,1].forEach(s=>q.a(cone(.4,9+i%3*3,8),c,[s*1.1,0,-6.5-i%3*1.5],[-1.57,0,0]));const m=new T.Group();m.add(b.mesh(.08),q.mesh(0,FLAT));g.add(m);return m;});
  return {g,update(t){cars.forEach((m,i)=>{const P=a=>[88+Math.cos(a)*292,30+Math.sin(a*2)*45+(i%2)*9,-91+Math.sin(a)*(292+(i%3)*9)],a=t*.2-i*.08;m.scale.setScalar(2.2);m.position.set(...P(a));m.lookAt(...P(a+.01));});}};
}
/* ---------- VOID：色を喰うブラックホール ---------- */
function gokkun(){
  const g=new T.Group();g.add(new T.Mesh(new T.SphereGeometry(6.6,36,24),new T.MeshBasicMaterial({color:0x000000})));
  const halo=new T.Mesh(new T.PlaneGeometry(38,38),glowMat(0xff5a1f,.85));halo.position.z=-1;g.add(halo);
  const eye=new T.Mesh(new T.SphereGeometry(1,20,14).scale(4.2,.42,.4),new T.MeshBasicMaterial({color:0xff3b1f}));eye.position.z=6.4;const pup=new T.Mesh(new T.SphereGeometry(1,16,12).scale(.55,.75,.3),new T.MeshBasicMaterial({color:0xffffff}));pup.position.z=6.8;g.add(eye,pup);
  const rings=[[7.1,.16,0xffe2b0],[9.2,.55,0xff8a2a],[11.2,.35,0xff3b4a],[13.4,.2,0xb23bff]].map((r,i)=>{const q=new T.Mesh(new T.TorusGeometry(r[0],r[1],8,72).scale(1,1,.25),new T.MeshBasicMaterial({color:r[2]}));q.rotation.x=i?1.28+i*.03:0;g.add(q);return q;});
  return {g,update(t){eye.scale.y=.6+.9*Math.abs(Math.sin(t*1.7));pup.position.x=Math.sin(t*1.3)*2;rings.forEach((r,i)=>{r.rotation.y=i?.22*Math.sin(t*1.5+i*.7):0;r.scale.setScalar(1+.04*Math.sin(t*7-i));});}};
}
function capsule(){const g=new T.Group(),b=B(),q=B();q.a(new T.OctahedronGeometry(.85),0x7ff4ff).a(new T.OctahedronGeometry(.5).scale(1,1.1,1),0xffffff,[0,0,.42]);const e=1.05;[-1,1].forEach(x=>[-1,1].forEach(y=>[0,1,2].forEach(a=>{const p=a===0?[0,x*e,y*e]:a===1?[x*e,0,y*e]:[x*e,y*e,0];b.a(box(a===0?2.25:.16,a===1?2.25:.16,a===2?2.25:.16),0xaeb8d8,p);})));g.add(b.mesh(.04),q.mesh(0,FLAT));return g;}
// 英語版の文
Object.entries({"1": {"ride": "Night Fang", "kind": "Ex-graffiti writer", "catch": "“Walls are too small. I'll paint the whole planet.”", "like": "Age 21. Went to space looking for the biggest canvas.", "skill": "Always paints a wider line", "say": {"start": "Everything turns my color.", "item": "Nice find.", "hit": "Tch... not bad.", "jump": "On to the next wall.", "take": "This one's my work now.", "lost": "Painting over me? Bold.", "atk": "Stay covered.", "win": "That's my signature."}}, "2": {"ride": "Leviathan", "kind": "Ex-military ace pilot", "catch": "“Don't think you can keep up.”", "like": "Age 27. Discharged for disobeying orders. Won't say why.", "skill": "Turbo lasts 1.5x longer", "say": {"start": "Operation start.", "item": "Supplies confirmed.", "hit": "I'm hit. No problem.", "jump": "Descending.", "take": "Area secured.", "lost": "I'll take it back.", "atk": "Target down.", "win": "Mission complete."}}, "3": {"ride": "Moonshot", "kind": "Moon-raised, fastest courier alive", "catch": "“Did you see that? That was me.”", "like": "Age 23. Broke her left antenna in a crash. Not fixing it.", "skill": "Faster jumps, wider landing control", "say": {"start": "Try to keep up.", "item": "I'll take that.", "hit": "Ow. That actually hurt.", "jump": "Now it gets fun.", "take": "Delivered.", "lost": "Huh. Not bad.", "atk": "Too slow.", "win": "New record. Again."}}, "4": {"ride": "Wrecker 09", "kind": "Demolition man of Scrap Desert", "catch": "“You're in my way. Move.”", "like": "Age 34. No one has seen his face. Builds anything from wrecks.", "skill": "No slowdown on enemy paint", "say": {"start": "...Let's clean up.", "item": "Useful.", "hit": "Just a scratch.", "jump": "Dropping in.", "take": "This is my site now.", "lost": "...You'll regret that.", "atk": "Demolished.", "win": "Leveled it."}}}).forEach(([k,v])=>{CHARS[k].en=v;});
window.ART={toon,outline,B,sph,CHARS,makeRacer,FLORA,makeBig,sky,FAR,train,gokkun,capsule,fbm,TOON};
})();
