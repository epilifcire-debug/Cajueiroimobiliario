// Cena 3D: vitrine dos bonecos e mesa. Só desenha; quem decide é regras.js.
import * as T from 'three';
import {COR,CASAS,BONECOS,FOTOS,PULO} from './dados.js';
import {maquetes,lerMalha,forma} from './maquetes.js';
import {agua,correnteza,aguaNoite,aguaSimples} from './agua.js';
import {vida,RUAS} from './vida.js';
import {temArte,alturaArte,desenha} from './desenhos.js';
let qual=2,calmo=document.documentElement.classList.contains('calmo');export const setCalmo=v=>{calmo=v};const $=i=>document.getElementById(i);
const espera=ms=>new Promise(r=>setTimeout(r,ms));
let R;try{R=new T.WebGLRenderer({canvas:$('c'),antialias:true})}catch{document.getElementById('erro3d').hidden=false;throw new Error('sem WebGL')}
R.setPixelRatio(Math.min(devicePixelRatio,2));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const UP=new T.Vector3(0,1,0),cam=new T.PerspectiveCamera(42,1,.1,120),alvo=new T.Vector3();
const luz=(s,x,y,z,a)=>{s.add(new T.HemisphereLight('#fffaf0','#b98f5a',1.7));const d=new T.DirectionalLight('#fff1d6',1.9);d.position.set(x,y,z);d.castShadow=true;d.shadow.mapSize.set(1024,1024);const c=d.shadow.camera;c.left=c.bottom=-a;c.right=c.top=a;c.far=50;d.shadow.bias=-.0008;d.shadow.normalBias=.03;s.add(d);return[s.children.at(-2),d]};
const mat=(c,o)=>new T.MeshLambertMaterial({color:c,...o});
const malha=(p,g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};

/* ---------- animação ---------- */
const anims=new Set();let ritmo=1;export const setRitmo=v=>ritmo=v;
const anima=(ms,f)=>new Promise(ok=>{anims.add({t:0,ms:Math.max(1,ms*ritmo),f,ok})});
const suave=k=>k<.5?2*k*k:1-(2-2*k)**2/2;

/* ---------- bonecos ---------- */
const cache={};
const carrega=k=>cache[k]??=(async()=>{const [r,tx]=await Promise.all([fetch(`/m/${k}.json`).then(r=>{if(!r.ok)throw r.status;return r.json()}),new T.TextureLoader().loadAsync(`/m/${k}.webp`)]);const d=r[0];
tx.colorSpace=T.SRGBColorSpace;tx.flipY=false;tx.anisotropy=4;const g=lerMalha(d);
return{g,m:new T.MeshLambertMaterial({map:tx}),h:d.h}})().catch(e=>{delete cache[k];throw e});
const ouro=new T.MeshPhongMaterial({color:'#F2B21D',specular:'#FFF3C0',shininess:70,emissive:'#5A3600'});
async function boneco(b,enf=[]){const a=await carrega(b.k),fora=new T.Group(),dentro=new T.Group(),m=new T.Mesh(a.g,b.k==='caju'&&enf.includes('dourado')?ouro:a.m);m.scale.setScalar(2);m.castShadow=true;m.frustumCulled=false;dentro.add(m);fora.add(dentro);return{b,fora,dentro,h:a.h}}

/* ---------- tela de escolha ---------- */
const vitrine=new T.Scene();vitrine.background=new T.Color('#1F8A8C');luz(vitrine,3,6,5,3);
malha(vitrine,new T.CylinderGeometry(.62,.7,.16,48),mat('#F8E6BF'),0,-.08);malha(vitrine,new T.CircleGeometry(14,48),mat('#186F72'),0,-.16).rotation.x=-Math.PI/2;
let mostra=null,giroV=0,pedido=0;
export async function vitrineMostra(k,enf){const eu=++pedido,p=await boneco(BONECOS.find(b=>b.k===k),enf);if(eu!==pedido)return;if(mostra)vitrine.remove(mostra.fora);mostra=p;giroV=0;vitrine.add(p.fora);if(!calmo)anima(420,k=>{p.dentro.position.y=.5*Math.abs(Math.cos(k*4.71))*(1-k);p.dentro.scale.setScalar(.7+.3*suave(k))})}

/* ---------- tabuleiro ---------- */
const mundo=new T.Scene();mundo.background=new T.Color('#2A9A9B');mundo.fog=new T.Fog('#2A9A9B',55,95);const [ceu,sol]=luz(mundo,7,15,8,10);
export function noite(v){const c=v?'#0E2E4A':'#2A9A9B';mundo.background.set(c);mundo.fog.color.set(c);aguaNoite(v,c);ceu.intensity=v?1.15:1.7;ceu.color.set(v?'#BFD4FF':'#fffaf0');sol.color.set(v?'#FFCF8A':'#fff1d6');sol.intensity=v?1.5:1.9}
const Q=1.7,W=1.1,H=6.65,LADO=[[0,1],[-1,0],[0,-1],[1,0]],eixo=H-Q/2;
const pos=i=>{const s=(i%40)/10|0,k=i%10,d=k?Q/2+W*(k-.5):0,[ox,oz]=LADO[s],v=new T.Vector3(ox*eixo,0,oz*eixo),q=LADO[(s+3)%4];v.x+=q[0]*(eixo-d);v.z+=q[1]*(eixo-d);return v};
const fora=i=>{const s=(i%40)/10|0,o=LADO[s];if(i%10)return new T.Vector3(o[0],0,o[1]);const a=LADO[(s+3)%4];return new T.Vector3(o[0]+a[0],0,o[1]+a[1]).normalize()};
// tela menor e aparelho com pouca memória ganham um tabuleiro mais leve
let N=0,fotosT={},maquete=null;const ladoT=()=>qual===0?2048:Math.min(R.capabilities.maxTextureSize,navigator.deviceMemory<4?2048:Math.min(screen.width,screen.height)<700?3072:4096),tela2=document.createElement('canvas'),topoT=new T.CanvasTexture(tela2);topoT.colorSpace=T.SRGBColorSpace;topoT.anisotropy=8;
function pintaTabuleiro(fotos=fotosT){fotosT=fotos;if(N!==ladoT()){N=ladoT();topoT.dispose()}const E=N/(2*H),e=N/2048,x=tela2.getContext('2d');tela2.width=tela2.height=N;x.imageSmoothingQuality='high';
x.fillStyle='#EFD9A4';x.fillRect(0,0,N,N);const m0=Q*E,mi=N-2*m0;x.save();x.beginPath();x.rect(m0,m0,mi,mi);x.clip();
// centro: gramado, ruas do quadriculado, calçadão, areia e rio
let s=11;const rnd=()=>(s=s*16807%2147483647)/2147483647,pinga=(n,cs,t,f)=>{for(let i=0;i<n;i++){x.fillStyle=cs[i%cs.length];const a=m0+rnd()*mi,b=m0+rnd()*mi,r=t*(.5+rnd())*e;x.beginPath();x.ellipse(a,b,r,r*f,rnd()*3,0,7);x.fill()}};
x.fillStyle='#86BB62';x.fillRect(m0,m0,mi,mi);pinga(2600,['#7DB35A','#90C46C','#99CB74','#79AE57'],9,.6);pinga(260,['#F7E9A8','#F3C6D2','#fff'],2.2,1);
const W2=v=>(v+H)*E,ruas=(l,c,d=[],f=0)=>{x.strokeStyle=c;x.lineWidth=l*E;x.setLineDash(d.map(v=>v*E));x.lineCap=d.length?'butt':'square';for(const [a,b,p,q] of RUAS){const dx=Math.sign(p-a),dz=Math.sign(q-b);x.beginPath();x.moveTo(W2(a+dx*f),W2(b+dz*f));x.lineTo(W2(p),W2(q));x.stroke()}x.setLineDash([]);x.lineCap='butt'};
ruas(.6,'#B9AE98');ruas(.57,'#DDD3BE');ruas(.57,'rgba(150,138,118,.35)',[.012,.07]);ruas(.36,'#A79F90');ruas(.335,'#55585C');ruas(.018,'#F5C542',[.09,.07],.3);
// cruzamentos limpos e faixas de pedestre
for(const [cx,,,] of RUAS.filter(r=>r[0]===r[2]))for(const cz of [-4.5,-1.2,1.3,4.5]){if(cx===1.9&&cz>-1)continue;x.fillStyle='#55585C';x.fillRect(W2(cx-.167),W2(cz-.167),.334*E,.334*E);x.fillStyle='#F1EEE4';for(const [ax,az] of [[1,0],[-1,0],[0,1],[0,-1]]){const fx=cx+ax*.25,fz=cz+az*.25;if(Math.abs(fx)>4.6||Math.abs(fz)>4.6||(cx===1.9&&cz>-2&&az>0))continue;for(let k=-2;k<3;k++)ax?x.fillRect(W2(fx-.045),W2(fz+k*.062-.016),.09*E,.032*E):x.fillRect(W2(fx+k*.062-.016),W2(fz-.045),.032*E,.09*E)}}
const margem=(d,c,l,cs)=>{x.beginPath();x.moveTo(N*(.87-d),0);x.bezierCurveTo(N*(.65-d),N*.3,N*(.83-d),N*.52,N*(.67-d),N);if(cs){x.strokeStyle=c;x.lineWidth=l*e;x.stroke();return}x.lineTo(N,N);x.lineTo(N,0);x.fillStyle=c;x.fill()};
margem(.064,'#F7F1E2');margem(.06,'#3E3A36',5,1);x.setLineDash([14*e,14*e]);margem(.055,'#3E3A36',7,1);x.setLineDash([]);margem(.05,'#F3DDA4');x.save();margem(.048,'#F3DDA4');x.clip();pinga(5200,['#E6CB8C','#FBEBC0','#DDBF80'],1.7,1);x.restore();
margem(.006,'#E2C68B');const ag=x.createLinearGradient(N*.7,0,N*.88,0);ag.addColorStop(0,'#5FC4BE');ag.addColorStop(.5,'#36A3AE');ag.addColorStop(1,'#1F8298');margem(0,ag);x.save();margem(0,ag);x.clip();
x.lineCap='round';for(let i=0;i<420;i++){const a=N*.66+rnd()*N*.24,b=m0+rnd()*mi,w=(8+rnd()*20)*e;x.strokeStyle=`rgba(255,255,255,${.08+rnd()*.2})`;x.lineWidth=(1.4+rnd()*1.4)*e;x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(a+w/2,b-5*e,a+w,b);x.stroke()}x.restore();
margem(-.004,'rgba(255,255,255,.9)',5,1);margem(-.015,'rgba(255,255,255,.5)',3,1);x.lineCap='butt';x.restore();
const quebra=(t,w)=>{const o=[''];for(const p of t.split(' ')){const a=(o.at(-1)+' '+p).trim();x.measureText(a).width>w&&o.at(-1)?o.push(p):o[o.length-1]=a}return o};
CASAS.forEach((k,i)=>{const p=pos(i),canto=i%10===0,w=(canto?Q:W)*E,h=Q*E,lado=k.p?1:0,arte=temArte(k,i),ya=arte?-h/2+alturaArte(i)*w/100:0;x.save();x.translate((p.x+H)*E,(p.z+H)*E);x.rotate((i/10|0)*Math.PI/2);
x.fillStyle=canto?'#F6C667':k.s?'#CFE8B4':k.c?'#D6E9EE':'#FFF7E3';x.fillRect(-w/2,-h/2,w,h);
if(k.g!==undefined){x.fillStyle=COR[k.g];x.fillRect(-w/2,-h/2,w,h*.17)}
if(lado){const y=-h/2+(k.c?0:h*.17),a=h*(k.c?.6:.45),f=fotos[i];if(f){const z=Math.max(w/f.width,a/f.height),l=w/z,b=a/z;x.drawImage(f,(f.width-l)/2,(f.height-b)/2,l,b,-w/2,y,w,a)}else{x.fillStyle='#BFD9DE';x.fillRect(-w/2,y,w,a)}x.fillStyle='#5A3A1C';x.fillRect(-w/2,y+a-1.5*e,w,3*e)}
if(arte){desenha(x,arte,-w/2,-h/2,w,alturaArte(i));x.fillStyle='#5A3A1C';x.fillRect(-w/2,ya-1.5*e,w,3*e)}
x.strokeStyle='#5A3A1C';x.lineWidth=5*e;x.strokeRect(-w/2,-h/2,w,h);x.fillStyle='#33200F';x.textAlign='center';
let z=(canto?34:25)*e;const fonte=()=>x.font=`${z}px "Lilita One",sans-serif`,mw=w-14*e;fonte();let l=quebra(k.n,mw);while((l.some(t=>x.measureText(t).width>mw)||(lado||arte)&&l.length*z>h*(canto?.13:arte?.2:.235))&&z>12*e){z-=e*.5;fonte();l=quebra(k.n,mw)}
const y0=arte?(ya+h*(canto?.4:.385))/2-(l.length-1)*z*.5:h*.255-(l.length-1)*z*.5;l.forEach((t,j)=>x.fillText(t,0,y0+j*z*1.02+z*.35));
if(arte){x.font=`800 ${(canto?23:19)*e}px "Nunito Sans",sans-serif`;x.fillText(k.s?'Tire uma carta':{0:'Receba $ 200 mil',4:'Pague $ 200 mil',10:'Só de visita',20:'Descanse',30:'Siga direto',38:'Receba $ 100 mil'}[i],0,h*.46)}
if(k.p){x.font=`800 ${23*e}px "Nunito Sans",sans-serif`;x.fillText('$ '+k.p+' mil',0,h*.465)}x.restore()});
x.strokeStyle='#5A3A1C';x.lineWidth=10*e;x.strokeRect(m0,m0,mi,mi);topoT.needsUpdate=true}
// pinta na hora sem as fotos e repinta quando elas chegam: internet lenta ou foto que falhe não seguram o jogo
const buscaFotos=()=>Promise.all(Object.keys(FOTOS).map(i=>new Promise(ok=>{const m=new Image;m.onload=()=>ok([i,m]);m.onerror=()=>ok([i,null]);m.src=`/lugares/${i}.webp`}))).then(l=>pintaTabuleiro(Object.fromEntries(l)));
function montaMundo(){
mundo.add(agua());malha(mundo,new T.CylinderGeometry(12.5,14,.6,56),mat('#E3C48C'),0,-.85);
const B=new T.BoxGeometry(2*H+.5,.55,2*H+.5);malha(mundo,B,mat('#7A4A22'),0,-.285);pintaTabuleiro();buscaFotos();const topo=malha(mundo,new T.PlaneGeometry(2*H,2*H),new T.MeshLambertMaterial({map:topoT}));topo.rotation.x=-Math.PI/2;topo.castShadow=false;
maquete=maquetes(qual);mundo.add(maquete);cidade=vida();mundo.add(cidade.tudo);maquete.userData.nivel(qual);cidade.nivel(qual);move(0)}
// ondas, carros e gente. Quem estiver onde um dado parou some até ele sair
let cidade=null;const perto=(x,z)=>dados.some(d=>d.visible&&d.position.y<.6&&Math.abs(d.position.x-x)<.45&&Math.abs(d.position.z-z)<.45),move=dt=>{if(!cidade||calmo&&dt)return;if(qual)correnteza(dt);cidade.anda(dt,perto)};
/* casas, hotéis e marca do dono: tudo em malhas repetidas, para não pesar */
const lote=(g,n,m=mat('#fff'))=>{const o=new T.InstancedMesh(g,m,n);o.count=0;o.castShadow=true;o.frustumCulled=false;mundo.add(o);return o};
const pecaCor=(...l)=>{const f=forma(true);l.forEach(p=>f.poe(...p));return f.fecha()},cx=(w,h,d)=>new T.BoxGeometry(w,h,d),telhado=(w,h,d)=>new T.ExtrudeGeometry(new T.Shape([new T.Vector2(-w/2,0),new T.Vector2(w/2,0),new T.Vector2(0,h)]),{depth:d,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:1}).translate(0,0,-d/2),corM=()=>mat('#fff',{vertexColors:true});
const J='#34525F',casaI=lote(pecaCor([cx(.17,.15,.18),'#fff',0,-.005,0],[cx(.185,.025,.195),'#d8d2c6',0,-.07,0],...[-1,1].flatMap(s=>[[cx(.045,.085,.01),'#6B4226',0,-.035,s*.092],[cx(.038,.042,.01),J,-.053,.012,s*.092],[cx(.038,.042,.01),J,.053,.012,s*.092],[cx(.01,.045,.08),J,s*.087,.01,0]])),88,corM()),telhaI=lote(pecaCor([telhado(.2,.1,.2),'#fff',0,-.055,0],[cx(.03,.07,.03),'#cfc6b8',.045,.03,-.04]),88,corM()),
hotelI=lote(pecaCor([cx(.42,.46,.24),'#fff'],[cx(.45,.03,.27),'#d8d2c6',0,-.215,0],[cx(.44,.018,.26),'#e9e2d2',0,.0,0],[cx(.46,.03,.28),'#e9e2d2',0,.225,0],...[-1,1].flatMap(s=>[[cx(.075,.12,.012),'#6B4226',0,-.15,s*.12],[cx(.14,.014,.05),'#C2272D',0,-.075,s*.135],...[-.15,-.05,.05,.15].flatMap(x=>[.07,.16].map(y=>[cx(.052,.062,.012),J,x,y,s*.12])),...[-.15,.15].map(x=>[cx(.07,.075,.012),J,x,-.11,s*.12]),...[-.06,.04,.14].map(y=>[cx(.012,.06,.12),J,s*.21,y,0])])),22,corM()),topoI=lote(pecaCor([telhado(.5,.12,.26),'#fff',0,-.06,0]),22,corM()),donoI=lote(new T.BoxGeometry(W*.86,.07,.17),40);
export function titulos(tit,cor,especial=[]){const M=new T.Matrix4(),q=new T.Quaternion(),um=new T.Vector3(1,1,1),c=new T.Color(),poe=(I,v,y,k)=>{M.compose(new T.Vector3(v.x,y,v.z),k,um);I.setMatrixAt(I.count,M);I.setColorAt(I.count++,c)};
for(const I of[casaI,telhaI,hotelI,topoI,donoI])I.count=0;
for(const [i,t] of Object.entries(tit)){const v=pos(+i),o=fora(+i),lado=new T.Vector3(-o.z,0,o.x);q.setFromAxisAngle(UP,Math.atan2(o.x,o.z));c.set(t.h?'#8C8478':cor[t.d]);poe(donoI,v.clone().addScaledVector(o,.79),.035,q);
if(t.c===5){const z=v.clone().addScaledVector(o,-.68);c.set(especial[t.d]?'#F2B21D':'#F4EBD5');poe(hotelI,z,.23,q);c.set('#B5482B');poe(topoI,z,.525,q)}else for(let j=0;j<t.c;j++){const z=v.clone().addScaledVector(o,-.68).addScaledVector(lado,(j-(t.c-1)/2)*.25);c.set(['#E8734A','#F2B632','#4FA3C7','#7DB35A'][j]);poe(casaI,z,.08,q);c.set('#B5482B');poe(telhaI,z,.22,q)}}
for(const I of[casaI,telhaI,hotelI,topoI,donoI]){I.instanceMatrix.needsUpdate=true;if(I.instanceColor)I.instanceColor.needsUpdate=true}}

/* ---------- partículas ---------- */
const figura=(cor,f)=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle=x.strokeStyle=cor;x.lineWidth=6;x.translate(32,32);f(x);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return new T.SpriteMaterial({map:t,transparent:true,depthWrite:false})};
const oval=(a,b)=>x=>{x.beginPath();x.ellipse(0,0,a,b,.6,0,7);x.fill()},quad=x=>x.fillRect(-18,-12,36,24),estrela=x=>{x.beginPath();for(let i=0;i<16;i++){const r=i%2?10:28,a=i*Math.PI/8;x.lineTo(Math.cos(a)*r,Math.sin(a)*r)}x.fill()};
const cores=(l,f)=>l.map(c=>figura(c,f)),bandeira=x=>{x.beginPath();x.moveTo(-18,-20);x.lineTo(18,-20);x.lineTo(18,22);x.lineTo(0,8);x.lineTo(-18,22);x.fill()};
const PART={folha:cores(['#4E9B3F','#8BC34A'],oval(24,11)),lama:cores(['#6B4F34'],oval(14,14)),nota:cores(['#33200F','#C2272D'],x=>{x.beginPath();x.ellipse(-8,16,11,8,-.4,0,7);x.fill();x.fillRect(1,-24,5,40);x.fillRect(1,-24,18,9)}),bandeira:cores(['#C2272D','#F2B632','#2F78B7','#2C8F4A'],bandeira),pena:cores(['#3C9A41','#2F78B7','#F2CE3B'],oval(26,8)),areia:cores(['#D9BE86','#C7A667'],oval(18,18)),gota:cores(['#BFF0F4','#FFFFFF'],oval(11,15)),amendoim:cores(['#C79452'],x=>{x.beginPath();x.arc(-9,0,12,0,7);x.arc(10,0,13,0,7);x.fill()}),brilho:cores(['#FFFFFF','#FFE08A'],estrela),confete:cores(['#E63946','#F2B632','#2FA9D6','#59B04A','#B15BD0'],quad),estrela:cores(['#FFD54A'],estrela)};
const soltas=[];function espirra(tipo,v,n=8){if(calmo)return;for(let i=0;i<n&&soltas.length<90;i++){const s=new T.Sprite(PART[tipo][i%PART[tipo].length]);s.position.copy(v);s.position.y+=.12;const a=Math.random()*6.3,f=.5+Math.random()*1.1;s.scale.setScalar(.13+Math.random()*.12);mundo.add(s);soltas.push({s,v:new T.Vector3(Math.cos(a)*f,1.4+Math.random()*1.7,Math.sin(a)*f),t:0,d:.8+Math.random()*.4})}}
const discoG=new T.RingGeometry(.42,.5,40);function anel(cor,v){const m=new T.MeshBasicMaterial({color:cor,transparent:true,depthWrite:false}),o=new T.Mesh(discoG,m);o.rotation.x=-Math.PI/2;o.position.copy(v).setY(.02);mundo.add(o);anima(700,k=>{o.scale.setScalar(.5+k*1.1);m.opacity=1-k;if(k===1){mundo.remove(o);m.dispose()}})}
const rendaT=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.translate(128,128);x.strokeStyle='#fff';x.lineWidth=5;for(let i=0;i<12;i++){x.rotate(Math.PI/6);x.beginPath();x.ellipse(62,0,42,17,0,0,7);x.stroke();x.beginPath();x.arc(108,0,14,0,7);x.stroke()}x.beginPath();x.arc(0,0,22,0,7);x.stroke();return new T.CanvasTexture(c)})();
function renda(v){const m=new T.MeshBasicMaterial({map:rendaT,color:'#B0408A',transparent:true,depthWrite:false}),o=new T.Mesh(new T.PlaneGeometry(1.05,1.05),m);o.rotation.x=-Math.PI/2;o.position.copy(v).setY(.015);mundo.add(o);anima(2600,k=>{o.scale.setScalar(Math.min(1,k*6));o.rotation.z=k;m.opacity=Math.min(1,(1-k)*3);if(k===1){mundo.remove(o);o.geometry.dispose();m.dispose()}})}
const predG=new T.BoxGeometry(.13,1,.13).translate(0,.5,0),predM=['#F4EBD5','#E8A35A','#4FA3C7','#C95B3B'].map(c=>mat(c));
function predios(v){const g=new T.Group();g.position.copy(v);for(let i=0;i<8;i++){const a=i*Math.PI/4;malha(g,predG,predM[i%4],Math.cos(a)*.47,0,Math.sin(a)*.47)}mundo.add(g);anima(1500,k=>{g.children.forEach((o,i)=>o.scale.y=Math.max(.001,Math.sin(Math.PI*Math.min(1,k*1.15))*(.22+(i*37%5)*.07)));if(k===1)mundo.remove(g)})}

/* ---------- som ---------- */
// tudo passa por um volume geral com limitador: alto o bastante para alto-falante de celular, sem estourar quando os sons se juntam
let ac=null,geral=null,som=true;const VOLUME=8;
function liga(){if(ac)return;ac=new(window.AudioContext||window.webkitAudioContext)();geral=ac.createGain();geral.gain.value=VOLUME;const l=ac.createDynamicsCompressor();l.threshold.value=-8;l.knee.value=6;l.ratio.value=12;l.attack.value=.002;l.release.value=.15;geral.connect(l).connect(ac.destination)}
// ondas ao fundo: chiado filtrado que cresce e some devagar. Só começa depois de um toque, como os navegadores pedem
let ondaG=null;function ondas(){try{liga();if(ac.state==='suspended'&&!document.hidden)ac.resume();if(!ondaG){const n=ac.sampleRate*6,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);let u=0;for(let i=0;i<n;i++){u=u*.97+(Math.random()*2-1)*.03;d[i]=u*5}for(let i=0;i<4e3;i++)d[i]=d[i]*i/4e3+d[n-4e3+i]*(1-i/4e3);ondaG=ac.createGain();ondaG.gain.value=0;ondaG.connect(geral);
for(const [hz,per,vol] of [[900,.11,.5],[420,.073,.7]]){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain();s.buffer=b;s.loop=true;s.loopEnd=(n-4e3)/ac.sampleRate;f.type='lowpass';f.frequency.value=hz;g.gain.value=vol*.55;l.frequency.value=per;lg.gain.value=vol*.45;l.connect(lg).connect(g.gain);s.connect(f).connect(g).connect(ondaG);s.start(0,Math.random()*5);l.start()}}volOnda()}catch{}}
const volOnda=()=>ondaG?.gain.setTargetAtTime(som?.02:0,ac.currentTime,.6);addEventListener('pointerdown',()=>ondas(),{once:true});document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume()});

// sorte: fanfarra com palmas; revés: trombone triste. Tudo sintetizado, sem arquivo de áudio
export function musica(bom){if(!som)return;try{liga();if(ac.state==='suspended')ac.resume();const t0=ac.currentTime+.03,sai=ac.createDynamicsCompressor(),nv=ac.createGain(),lp=ac.createBiquadFilter();nv.gain.value=.15;lp.type='lowpass';lp.frequency.value=bom?3200:1100;lp.connect(sai).connect(nv).connect(geral);
const n=(f,t,d,v,cai=1,treme=0)=>{const o=ac.createOscillator(),g=ac.createGain();o.type='sawtooth';o.frequency.setValueAtTime(f*(bom?1:1.03),t);o.frequency.exponentialRampToValueAtTime(f*cai,t+d);if(treme){const l=ac.createOscillator(),q=ac.createGain();l.frequency.value=6;q.gain.value=f*treme;l.connect(q).connect(o.frequency);l.start(t);l.stop(t+d)}g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.03);g.gain.setValueAtTime(v,t+d*.65);g.gain.linearRampToValueAtTime(.0001,t+d);o.connect(g).connect(lp);o.start(t);o.stop(t+d+.02)};
if(!bom){[[311,0,.36],[294,.42,.36],[277,.84,.36],[262,1.26,1.25]].forEach(([f,t,d],i)=>{n(f,t0+t,d,.2,i===3?.84:.97,i===3?.035:0);n(f/2,t0+t,d,.12,i===3?.84:.97,i===3?.035:0)});return}
[[523,0,.13],[523,.15,.13],[523,.3,.13],[698,.45,.38],[587,.86,.16],[698,1.05,.16],[880,1.24,.95]].forEach(([f,t,d])=>{n(f,t0+t,d,.12);n(f*.75,t0+t,d,.07)});n(440,t0+1.24,.95,.08);n(349,t0+1.24,.95,.08);
const N=ac.sampleRate*2.4|0,b=ac.createBuffer(1,N,ac.sampleRate),c=b.getChannelData(0),s=ac.createBufferSource(),bp=ac.createBiquadFilter(),g=ac.createGain();for(let i=0;i<150;i++){const a=Math.random()**.8*(N-1600)|0,f=.4+Math.random()*.6,e=Math.min(1,a/N*4)*Math.min(1,(N-a)/N*2.5);for(let k=0;k<1500;k++)c[a+k]+=(Math.random()*2-1)*f*e*Math.exp(-k/260)}s.buffer=b;bp.type='bandpass';bp.frequency.value=1500;bp.Q.value=.7;g.gain.value=.2;s.connect(bp).connect(g).connect(sai);s.start(t0+1.1)}catch{}}
export const setSom=v=>{som=v;volOnda()};export function toca(fs,o={}){if(!som)return;try{liga();if(ac.state==='suspended')ac.resume();const t=ac.currentTime,d=o.d||.16;for(const f of fs){const s=ac.createOscillator(),g=ac.createGain();s.type=o.tipo||'triangle';s.frequency.setValueAtTime(f,t);if(!o.reto)s.frequency.exponentialRampToValueAtTime(f*1.35,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime((o.v||.12)/fs.length,t+.015);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(g).connect(geral);s.start(t);s.stop(t+d+.02)}}catch{}}

/* ---------- dados ---------- */
// dado com cantos redondos: cada ponto do cubo é puxado para uma esfera em volta do miolo
const dadoG=(()=>{const L=.56,r=.095,g=new T.BoxGeometry(L,L,L,12,12,12),p=g.attributes.position,n=g.attributes.normal,v=new T.Vector3(),m=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);m.copy(v).clampScalar(-L/2+r,L/2-r);v.sub(m).normalize();n.setXYZ(i,v.x,v.y,v.z);v.multiplyScalar(r).add(m);p.setXYZ(i,v.x,v.y,v.z)}return g})(),PIP={1:[[0,0]],2:[[-1,-1],[1,1]],3:[[-1,-1],[0,0],[1,1]],4:[[-1,-1],[1,1],[-1,1],[1,-1]],5:[[-1,-1],[1,1],[-1,1],[1,-1],[0,0]],6:[[-1,-1],[1,1],[-1,1],[1,-1],[-1,0],[1,0]]};
const face=(n,fundo,ponto,veio)=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle=fundo;x.fillRect(0,0,256,256);
if(veio){x.strokeStyle=veio;for(let i=0;i<22;i++){x.globalAlpha=.12+i%4*.07;x.lineWidth=1.5+i%3*2;x.beginPath();x.moveTo(0,i*12);x.bezierCurveTo(80,i*12+14*Math.sin(i*n),170,i*12-12*Math.cos(i+n),256,i*12+6);x.stroke()}x.globalAlpha=1}
for(const [a,b] of PIP[n]){const X=128+a*60,Y=128+b*60,r=n===1?36:25;x.fillStyle='rgba(255,255,255,.8)';x.beginPath();x.arc(X+2,Y+3,r+2,0,7);x.fill();const g=x.createRadialGradient(X+r*.3,Y+r*.4,r*.1,X,Y,r);g.addColorStop(0,ponto);g.addColorStop(.75,ponto);g.addColorStop(1,'#2a0a05');x.fillStyle=g;x.beginPath();x.arc(X,Y,r,0,7);x.fill()} // pinta funda: sombra na borda e luz embaixo
const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return new T.MeshPhongMaterial({map:t,shininess:veio?35:110,specular:veio?'#3a2a18':'#8a8a8a'})};
const dadoM=[['#FFFDF5','#C7391B'],['#B9793F','#FFF3D6','#7A4A20']].map(c=>[1,6,2,5,3,4].map(n=>face(n,...c))),dados=[0,1].map(()=>{const o=malha(mundo,dadoG,dadoM[0]);o.visible=false;return o}),VIRA={2:[0,0],5:[Math.PI,0],1:[0,Math.PI/2],6:[0,-Math.PI/2],3:[-Math.PI/2,0],4:[Math.PI/2,0]};
export async function rola(j,n){const p=pecas[j],v=pos(p.casa),o=fora(p.casa),t=new T.Vector3(-o.z,0,o.x),fim=dados.map((d,i)=>{const q=new T.Quaternion().setFromEuler(new T.Euler(VIRA[n[i]][0],0,VIRA[n[i]][1]));return new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),.4+i*.5).multiply(q)});
dados.forEach(d=>{d.visible=true;d.material=dadoM[p.enf.includes('madeira')?1:0]});let bate=0;await anima(calmo?250:950,k=>{dados.forEach((d,i)=>{const p=v.clone().addScaledVector(o,-1.55-(1-k)*1.2).addScaledVector(t,(i?1:-1)*(.78+(1-k)*.4));d.position.copy(p).setY(.285+Math.abs(Math.cos(k*7.85))*(1-k)*1.9);d.quaternion.copy(fim[i]).multiply(new T.Quaternion().setFromEuler(new T.Euler((1-k)*(13+i*3),(1-k)*9,(1-k)*7)))});const b=Math.floor(k*2.5+.5);if(b!==bate){bate=b;toca([150,210],{d:.05,tipo:'square',v:.06})}});await espera(350*ritmo)}
export const guardaDados=()=>dados.forEach(d=>d.visible=false);

/* ---------- movimento ---------- */
let pecas=[],foco=0,tudo=false,olho=0,montado=false;
function lugar(p){const j=pecas.filter(q=>q.casa===p.casa&&q.fora.visible),n=j.length,v=pos(p.casa),o=fora(p.casa),t=new T.Vector3(-o.z,0,o.x),i=j.indexOf(p);if(n===1)return{v:v.addScaledVector(o,.1),s:1};const canto=p.casa%10===0,e=canto?.4:.26;return{v:v.addScaledVector(o,(i<2?.38:-.38)).addScaledVector(t,(i%2?1:-1)*e),s:canto?.98:.66}}
const olhaFora=p=>{const o=fora(p.casa);return Math.atan2(o.x,o.z)},menor=(a,b)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a));
export function arruma(ms=260){return Promise.all(pecas.map(p=>{const{v,s}=lugar(p),a=p.fora.position.clone(),s0=p.fora.scale.x,r0=p.fora.rotation.y,r1=menor(r0,olhaFora(p));return anima(ms,k=>{k=suave(k);p.fora.position.lerpVectors(a,v,k);p.fora.scale.setScalar(s0+(s-s0)*k);p.fora.rotation.y=r0+(r1-r0)*k})}))}
const zera=p=>{p.dentro.position.set(0,0,0);p.dentro.rotation.set(0,0,0);p.dentro.scale.set(1,1,1)};
function chega(p,v,ult){const e=p.b.e;zera(p);espirra(e.p,v,ult?14:e.ms<300?4:7);if(e.anel)anel(e.anel,v);if(e.renda)renda(v);if(e.predios)predios(v);if(e.acorde){const g=[1,1.125,1.333,1.5][p.casa%4];toca(e.som.map(f=>f*g),{tipo:'sawtooth',d:.42,v:.1,reto:1})}else toca(e.som)}
async function passo(p,ult){const e=p.b.e,ms=e.ms*PULO,a=p.fora.position.clone(),s0=p.fora.scale.x;p.casa=(p.casa+1)%40;const b=pos(p.casa).addScaledVector(fora(p.casa),.1),d=b.clone().sub(a),r0=p.fora.rotation.y,r1=menor(r0,e.lado?olhaFora(p):Math.atan2(d.x,d.z)),D=p.dentro;
const gira=k=>{p.fora.rotation.y=r0+(r1-r0)*Math.min(1,k*3);p.fora.scale.setScalar(s0+(1-s0)*k)};
if(calmo){await anima(120,k=>{gira(k);p.fora.position.lerpVectors(a,b,k)});return chega(p,b,ult)}
if(e.mergulha){const f=p.h+.25;await anima(ms*.18,k=>{gira(k*.5);D.position.y=.4*Math.sin(k*1.57);D.rotation.x=.35*k});await anima(ms*.24,k=>{D.position.y=.4-(f+.4)*k*k;D.rotation.x=.35+.5*k});espirra('gota',a,9);anel(e.anel,a);toca([147],{d:.2});await anima(ms*.18,k=>{gira(.5+k*.5);p.fora.position.lerpVectors(a,b,suave(k))});anel(e.anel,b);await anima(ms*.4,k=>{D.rotation.x=0;D.position.y=k<.7?-f+(f+.35)*suave(k/.7):.35*(1-((k-.7)/.3)**2)});return chega(p,b,ult)}
if(e.mola)await anima(90*PULO,k=>{D.scale.set(1+e.mola*.5*k,1-e.mola*k,1+e.mola*.5*k)});
await anima(ms,k=>{gira(k);p.fora.position.lerpVectors(a,b,k);D.position.y=e.h*4*k*(1-k);const s=Math.sin(k*Math.PI);if(e.mola){const m=e.mola;D.scale.set(1-m*.4*s,1+m*.6*s,1-m*.4*s)}if(e.gingado)D.rotation.z=e.gingado*Math.sin(k*2*Math.PI);if(e.galope)D.rotation.x=e.galope*Math.cos(k*Math.PI);if(e.giro)D.rotation.y=e.giro*2*Math.PI*suave(k);
if(e.salto){D.rotation.x=2*Math.PI*suave(k);const q=D.rotation.x,c=p.h/2;D.position.y=e.h*4*k*(1-k)+c-c*Math.cos(q);D.position.z=-c*Math.sin(q)}});
chega(p,b,ult);if(e.mola)await anima(130*PULO,k=>{const s=Math.sin(k*Math.PI)*e.mola;D.scale.set(1+s*.5,1-s,1+s*.5)})}
async function voa(p,n){const e=p.b.e,a=p.fora.position.clone(),s0=p.fora.scale.x;p.casa=(p.casa+n)%40;const b=pos(p.casa).addScaledVector(fora(p.casa),.1),d=b.clone().sub(a),r0=p.fora.rotation.y,r1=menor(r0,Math.atan2(d.x,d.z));toca(e.som);let u=0;
await anima(calmo?300:600+n*e.ms*.5,k=>{p.fora.rotation.y=r0+(r1-r0)*Math.min(1,k*4);p.fora.scale.setScalar(s0+(1-s0)*k);p.fora.position.lerpVectors(a,b,suave(k));p.dentro.position.y=calmo?0:2.1*Math.sin(k*Math.PI)**.75+.07*Math.sin(k*n*7);p.dentro.rotation.set(.25*Math.sin(k*Math.PI),0,.12*Math.sin(k*n*4));if(k-u>.12){u=k;espirra('pena',p.fora.position.clone().setY(p.dentro.position.y),1)}});chega(p,b,true)}

/* ---------- o que a tela usa ---------- */
const baseG=new T.CylinderGeometry(.4,.43,.07,32);
const fontes=()=>Promise.all([document.fonts.load('30px "Lilita One"'),document.fonts.load('800 24px "Nunito Sans"')]).catch(()=>{});
// o tabuleiro vazio girando devagar, atrás das telas de entrada
export async function mapa(){tela='mapa';await fontes();if(!montado){montaMundo();montado=true}if(tela!=='mapa')return;pecas.forEach(p=>p.fora.visible=false);titulos({},[]);guardaDados();if(!giroV)giroV=.5}
export async function monta(jogs){ // jogs: [{k, casa, cor, enf, falido}]
await fontes();const novas=await Promise.all(jogs.map(j=>boneco(BONECOS.find(b=>b.k===j.k),j.enf)));if(!montado){montaMundo();montado=true}
pecas.forEach(p=>mundo.remove(p.fora));pecas=novas;pecas.forEach((p,i)=>{const j=jogs[i];p.casa=j.casa;p.enf=j.enf||[];p.fora.visible=!j.falido;malha(p.fora,baseG,mat(j.cor),0,.035);p.dentro.children[0].position.y=.05;
if(p.enf.includes('renda')){const r=new T.Mesh(new T.PlaneGeometry(1.15,1.15),new T.MeshBasicMaterial({map:rendaT,transparent:true,depthWrite:false}));r.rotation.x=-Math.PI/2;r.position.y=.015;p.fora.add(r)}});
pecas.forEach(p=>{const{v,s}=lugar(p);p.fora.position.copy(v);p.fora.scale.setScalar(s);p.fora.rotation.y=olhaFora(p);mundo.add(p.fora)});guardaDados();foco=0;olho=0;cam.position.set(9,17,20);alvo.set(0,0,0)}
export async function anda(j,n){const p=pecas[j];foco=j;olho=0;if(p.b.e.voa)await voa(p,n);else for(let i=1;i<=n;i++)await passo(p,i===n);await arruma()}
export async function leva(j,casa){const p=pecas[j];foco=j;const a=p.fora.position.clone(),b=pos(casa).addScaledVector(fora(casa),.1);p.casa=casa;await anima(calmo?200:800,k=>{p.fora.position.lerpVectors(a,b,suave(k));p.dentro.position.y=calmo?0:2.4*Math.sin(k*Math.PI)});zera(p);toca([147,110],{d:.3,tipo:'square',v:.08});await arruma()}
export async function some(j){const p=pecas[j];foco=j;await anima(700,k=>p.dentro.scale.setScalar(Math.max(.001,1-k)));p.fora.visible=false;zera(p);await arruma()}
export const festa=(j,t='confete',n=16)=>espirra(t,pecas[j].fora.position,n);
export const setFoco=j=>{if(foco!==j){foco=j;olho=0}},setTudo=v=>{tudo=v;olho=0},setTela=t=>tela=t,casasNaCena=()=>pecas.map(p=>p.casa),medidas=()=>({fps:fpsAgora,qual,N,tri:R.info.render.triangles,calls:R.info.render.calls,n:anims.size});
let aoTocar=()=>{};export const quandoTocar=f=>aoTocar=f;
const raio=new T.Raycaster(),chao=new T.Plane(new T.Vector3(0,1,0),0);
function casaEm(x,y){raio.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),cam);const p=raio.ray.intersectPlane(chao,new T.Vector3());if(!p||Math.max(Math.abs(p.x),Math.abs(p.z))>H)return-1;let m=-1,d=1.1;for(let i=0;i<40;i++){const v=pos(i),z=Math.hypot(v.x-p.x,v.z-p.z);if(z<d){d=z;m=i}}return m}
let ax=null,toque=null;$('c').addEventListener('pointerdown',e=>{ax=e.clientX;toque=[e.clientX,e.clientY];$('c').setPointerCapture(e.pointerId)});$('c').addEventListener('pointermove',e=>{if(ax===null)return;const d=(e.clientX-ax)*.008;ax=e.clientX;if(toque&&Math.hypot(e.clientX-toque[0],e.clientY-toque[1])>9)toque=null;tela==='mesa'?olho-=d:giroV+=d});$('c').addEventListener('pointerup',e=>{ax=null;if(toque&&tela==='mesa'){const i=casaEm(e.clientX,e.clientY);if(i>=0)aoTocar(i)}toque=null});$('c').addEventListener('pointercancel',()=>ax=toque=null);

/* ---------- laço ---------- */
// qualidade: 2 alta (tudo), 1 média (sem sombras, menos gente e nitidez), 0 baixa (sem casario, carros, gente e ondas detalhadas, a 30 quadros)
let autoQ=true;export function setQualidade(q,escolhida){autoQ=!escolhida;qual=q;R.setPixelRatio(Math.min(devicePixelRatio,[1,1.5,2][q]));R.shadowMap.enabled=q===2;aguaSimples(q===0);maquete?.userData.nivel(q);cidade?.nivel(q);for(const c of[mundo,vitrine])c.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>m.needsUpdate=true)});if(montado&&N!==ladoT())pintaTabuleiro()}
export const qualidade=()=>qual;
let medeT=0,livreY=0,sobe=0;const ondeV=new T.Vector3();let tela='vitrine',ant=performance.now(),qt=0,qn=0,lentos=0,fpsAgora=0,antMapa=0;const ideal=new T.Vector3(),mira=new T.Vector3();
function quadro(t){requestAnimationFrame(quadro);if(qual===0&&t-ant<30)return;const real=t-ant,dt=Math.min(.05,real/1000);ant=t;const w=innerWidth,h=innerHeight,z=R.getSize(new T.Vector2());if(z.x!==w||z.y!==h){R.setSize(w,h,false);cam.aspect=w/h}
for(const a of[...anims]){a.t+=Math.min(50,real);const k=Math.min(1,a.t/a.ms);a.f(k);if(k===1){anims.delete(a);a.ok()}}
if(tela==='mapa'){if(!montado||(antMapa&&t-antMapa<30))return;const d=antMapa?Math.min(.1,(t-antMapa)/1000):0;antMapa=t;if(ax===null&&!calmo)giroV+=d*.07;move(d);const q=w/h,r=q<1?19:20;cam.fov=q<1?46:40;cam.position.set(Math.sin(giroV)*r*.62,r*.72,Math.cos(giroV)*r*.62);cam.lookAt(0,0,0);cam.setViewOffset(w,h,0,q<1?-h*.03:h*.04,w,h);cam.updateProjectionMatrix();R.render(mundo,cam);cam.clearViewOffset();return} // 30 quadros bastam aqui e poupam bateria
if(tela==='vitrine'){if(mostra){if(ax===null&&!calmo)giroV+=dt*.5;mostra.fora.rotation.y=giroV}const larg=w>h;cam.fov=30;cam.position.set(0,1.35,larg?5.6:5.5);cam.lookAt(0,larg?.1:.3,0);cam.clearViewOffset();cam.updateProjectionMatrix();R.render(vitrine,cam);return}
for(let i=soltas.length;i--;){const p=soltas[i];p.t+=dt;p.v.y-=5.5*dt;p.s.position.addScaledVector(p.v,dt);if(p.s.position.y<.05)p.s.position.y=.05;p.s.scale.multiplyScalar(1-dt*.9);if(p.t>p.d){mundo.remove(p.s);soltas.splice(i,1)}}
move(dt);const p=pecas[foco];if(!p)return;const v=p.fora.position,o=fora(p.casa),q=w/h;cam.fov=42;if(tudo){mira.set(0,0,q<1?1.6:1.2);const d=Math.max(21,7.4/(.384*q)+5);ideal.set(0,d*.86,d*.5).applyAxisAngle(UP,olho).add(mira)}else{mira.copy(v).addScaledVector(o,-.7);mira.y=q<1?-.25:.2;ideal.copy(o).multiplyScalar(q<1?6.2:5.2).applyAxisAngle(UP,olho).add(v);ideal.y=q<1?5.6:4.2}
const s=1-Math.exp(-dt*4);cam.position.lerp(ideal,s);const c=Math.hypot(cam.position.x+.5,cam.position.z-.05);if(c<4)cam.position.y=Math.max(cam.position.y,4.2+(4-c)*.7);alvo.lerp(mira,s);cam.lookAt(alvo);cam.clearViewOffset();cam.updateProjectionMatrix();cam.updateMatrixWorld();
// em pé, a cena sobe para o boneco da vez não ficar atrás da carta nem do painel
if(t-medeT>250){medeT=t;const c=$('carta'),a=(c.hidden?$('comando'):c).getBoundingClientRect().top,b=$('jogs').getBoundingClientRect().bottom;livreY=q<1&&!tudo?b+(a-b)*.72:0}
const py=livreY?Math.max(0,(1-ondeV.copy(v).setY(.1).project(cam).y)/2*h-livreY):0;sobe+=(py-sobe)*s;cam.setViewOffset(w,h,0,sobe,w,h);R.render(mundo,cam);
if(real<250){qt+=real;if(++qn&&qt>1000){fpsAgora=Math.round(qn*1000/qt);qt=qn=0;lentos=fpsAgora<30?lentos+1:0;if(lentos>3&&qual&&autoQ){lentos=0;setQualidade(qual-1)}}}}
requestAnimationFrame(quadro);
