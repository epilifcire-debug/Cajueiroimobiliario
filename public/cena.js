// Cena 3D: vitrine dos bonecos e mesa. Só desenha; quem decide é regras.js.
import * as T from 'three';
import {COR,CASAS,BONECOS} from './dados.js';
const $=i=>document.getElementById(i),calmo=matchMedia('(prefers-reduced-motion:reduce)').matches;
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
const cache={},bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
const carrega=k=>cache[k]??=(async()=>{const [r,tx]=await Promise.all([fetch(`/m/${k}.json`).then(r=>{if(!r.ok)throw r.status;return r.json()}),new T.TextureLoader().loadAsync(`/m/${k}.webp`)]);const d=r[0];
tx.colorSpace=T.SRGBColorSpace;tx.flipY=false;tx.anisotropy=4;const g=new T.BufferGeometry();
g.setAttribute('position',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new Int16Array(bytes(d.p)),4),3,0,true));
g.setAttribute('normal',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new Int8Array(bytes(d.n)),4),3,0,true));
g.setAttribute('uv',new T.BufferAttribute(new Uint16Array(bytes(d.u)),2,true));g.setIndex(new T.BufferAttribute(new Uint16Array(bytes(d.i)),1));
return{g,m:new T.MeshLambertMaterial({map:tx}),h:d.h}})().catch(e=>{delete cache[k];throw e});
const ouro=new T.MeshPhongMaterial({color:'#F2B21D',specular:'#FFF3C0',shininess:70,emissive:'#5A3600'});
async function boneco(b,enf=[]){const a=await carrega(b.k),fora=new T.Group(),dentro=new T.Group(),m=new T.Mesh(a.g,b.k==='caju'&&enf.includes('dourado')?ouro:a.m);m.scale.setScalar(2);m.castShadow=true;m.frustumCulled=false;dentro.add(m);fora.add(dentro);return{b,fora,dentro,h:a.h}}

/* ---------- tela de escolha ---------- */
const vitrine=new T.Scene();vitrine.background=new T.Color('#1F8A8C');luz(vitrine,3,6,5,3);
malha(vitrine,new T.CylinderGeometry(.62,.7,.16,48),mat('#F8E6BF'),0,-.08);malha(vitrine,new T.CircleGeometry(14,48),mat('#186F72'),0,-.16).rotation.x=-Math.PI/2;
let mostra=null,giroV=0,pedido=0;
export async function vitrineMostra(k,enf){const eu=++pedido,p=await boneco(BONECOS.find(b=>b.k===k),enf);if(eu!==pedido)return;if(mostra)vitrine.remove(mostra.fora);mostra=p;giroV=0;vitrine.add(p.fora);if(!calmo)anima(420,k=>{p.dentro.position.y=.5*Math.abs(Math.cos(k*4.71))*(1-k);p.dentro.scale.setScalar(.7+.3*suave(k))})}

/* ---------- tabuleiro ---------- */
const mundo=new T.Scene();mundo.background=new T.Color('#2A9A9B');mundo.fog=new T.Fog('#2A9A9B',55,95);const [ceu,sol]=luz(mundo,7,15,8,10),mar=mat('#2A9A9B');
export function noite(v){const c=v?'#0E2E4A':'#2A9A9B';mundo.background.set(c);mundo.fog.color.set(c);mar.color.set(c);ceu.intensity=v?1.15:1.7;ceu.color.set(v?'#BFD4FF':'#fffaf0');sol.color.set(v?'#FFCF8A':'#fff1d6');sol.intensity=v?1.5:1.9}
const Q=1.7,W=1.1,H=6.65,LADO=[[0,1],[-1,0],[0,-1],[1,0]],eixo=H-Q/2;
const pos=i=>{const s=(i%40)/10|0,k=i%10,d=k?Q/2+W*(k-.5):0,[ox,oz]=LADO[s],v=new T.Vector3(ox*eixo,0,oz*eixo),q=LADO[(s+3)%4];v.x+=q[0]*(eixo-d);v.z+=q[1]*(eixo-d);return v};
const fora=i=>{const s=(i%40)/10|0,o=LADO[s];if(i%10)return new T.Vector3(o[0],0,o[1]);const a=LADO[(s+3)%4];return new T.Vector3(o[0]+a[0],0,o[1]+a[1]).normalize()};
function pintaTabuleiro(){const N=2048,E=N/(2*H),c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');
x.fillStyle='#EFD9A4';x.fillRect(0,0,N,N);const m0=Q*E,mi=N-2*m0;x.save();x.beginPath();x.rect(m0,m0,mi,mi);x.clip();
// centro: rio, areia e o quadriculado de ruas do Centro
x.fillStyle='#8DBF6B';x.fillRect(m0,m0,mi,mi);x.strokeStyle='#DCC48D';x.lineWidth=9;for(let i=0;i<13;i++){x.beginPath();x.moveTo(m0+i*mi/12,m0);x.lineTo(m0+i*mi/12,N);x.moveTo(m0,m0+i*mi/12);x.lineTo(N,m0+i*mi/12);x.stroke()}
x.beginPath();x.moveTo(N*.82,0);x.bezierCurveTo(N*.6,N*.3,N*.78,N*.52,N*.62,N);x.lineTo(N,N);x.lineTo(N,0);x.fillStyle='#F2DDA6';x.fill();x.beginPath();x.moveTo(N*.87,0);x.bezierCurveTo(N*.65,N*.3,N*.83,N*.52,N*.67,N);x.lineTo(N,N);x.lineTo(N,0);x.fillStyle='#3BA3AB';x.fill();x.restore();
const quebra=(t,w)=>{const o=[''];for(const p of t.split(' ')){const a=(o.at(-1)+' '+p).trim();x.measureText(a).width>w&&o.at(-1)?o.push(p):o[o.length-1]=a}return o};
CASAS.forEach((k,i)=>{const p=pos(i),canto=i%10===0,w=(canto?Q:W)*E,h=Q*E;x.save();x.translate((p.x+H)*E,(p.z+H)*E);x.rotate((i/10|0)*Math.PI/2);
x.fillStyle=canto?'#F6C667':k.s?'#CFE8B4':k.c?'#D6E9EE':'#FFF7E3';x.fillRect(-w/2,-h/2,w,h);x.strokeStyle='#5A3A1C';x.lineWidth=5;x.strokeRect(-w/2,-h/2,w,h);
if(k.g!==undefined){x.fillStyle=COR[k.g];x.fillRect(-w/2+2,-h/2+2,w-4,h*.2)}x.fillStyle='#33200F';x.textAlign='center';
let z=canto?34:25;x.font=`${z}px "Lilita One",sans-serif`;let l=quebra(k.n,w-14);while(l.some(t=>x.measureText(t).width>w-10)&&z>15){x.font=`${--z}px "Lilita One",sans-serif`;l=quebra(k.n,w-14)}
const y0=canto?-(l.length-1)*z/2:-h*.12;l.forEach((t,j)=>x.fillText(t,0,y0+j*z*1.05+z*.35));
if(k.s){x.font='74px "Lilita One",sans-serif';x.fillStyle='#2C8F4A';x.fillText('?',0,h*.4)}
if(k.p){x.font='800 24px "Nunito Sans",sans-serif';x.fillText('$ '+k.p+' mil',0,h*.43)}x.restore()});
x.strokeStyle='#5A3A1C';x.lineWidth=10;x.strokeRect(m0,m0,mi,mi);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
function montaMundo(){
malha(mundo,new T.CircleGeometry(90,40),mar,0,-1.1).rotation.x=-Math.PI/2;malha(mundo,new T.CylinderGeometry(12.5,14,.6,56),mat('#E3C48C'),0,-.85);
const B=new T.BoxGeometry(2*H+.5,.55,2*H+.5);malha(mundo,B,mat('#7A4A22'),0,-.285);const topo=malha(mundo,new T.PlaneGeometry(2*H,2*H),new T.MeshLambertMaterial({map:pintaTabuleiro()}));topo.rotation.x=-Math.PI/2;topo.castShadow=false;
// cajueiro no centro
const a=new T.Group();a.position.set(-.9,0,-.3);mundo.add(a);const tr=mat('#7B5230'),gal=(x,z,rx,rz,l)=>{const o=malha(a,new T.CylinderGeometry(.13,.24,l,8),tr,x,l/2,z);o.rotation.set(rx,0,rz)};gal(0,0,0,0,1.3);gal(.35,.1,.15,-.55,1.7);gal(-.35,-.1,-.2,.6,1.7);gal(0,.35,.55,.1,1.6);
const fo=[mat('#3F8F3C',{flatShading:true}),mat('#56A548',{flatShading:true})];[[0,2.2,0,1.15],[1.05,1.9,.2,.85],[-1.05,1.95,-.2,.9],[.1,1.85,1.05,.85],[-.2,1.9,-1,.85],[.7,2.45,-.6,.7],[-.6,2.5,.55,.72]].forEach(([x,y,z,r],i)=>{malha(a,new T.IcosahedronGeometry(r,1),fo[i%2],x,y,z).scale.y=.72});
const fr=[mat('#E4472A'),mat('#F29A2E')],ca=mat('#6B5536');for(let i=0;i<14;i++){const t=i*2.4,r=1.5+(i%3)*.22,x=Math.cos(t)*r,z=Math.sin(t)*r,y=1.5+(i%4)*.14;malha(a,new T.CylinderGeometry(.08,.14,.28,8),fr[i%2],x,y,z);malha(a,new T.SphereGeometry(.055,8,6),ca,x,y-.18,z).scale.set(1.3,.8,.8)}
marcos()}
function marcos(){const cr=mat('#F4EBD5'),az=mat('#3E7FB5'),te=mat('#B5482B'),g=(x,z,r,s=1)=>{const o=new T.Group();o.position.set(x,0,z);o.rotation.y=r;o.scale.setScalar(s);mundo.add(o);return o};
// Arcos da Orla
const ar=g(2.1,2.75,.35);for(let i=-1;i<2;i++){const o=malha(ar,new T.TorusGeometry(.42,.09,8,20,Math.PI),cr,i*.86,.42);malha(ar,new T.CylinderGeometry(.09,.1,.44,8),cr,i*.86-.42,.2);malha(ar,new T.CylinderGeometry(.09,.1,.44,8),cr,i*.86+.42,.2)}
// Catedral
const c=g(-3.3,-3.1,.5);malha(c,new T.BoxGeometry(.8,.8,1.3),cr,0,.4,-.2);const tl=malha(c,new T.CylinderGeometry(.01,.62,.4,4),te,0,1,-.2);tl.rotation.y=Math.PI/4;tl.scale.z=1.5;for(const s of[-1,1]){malha(c,new T.BoxGeometry(.3,1.35,.3),cr,s*.42,.67,.5);malha(c,new T.ConeGeometry(.22,.7,4),az,s*.42,1.68,.5).rotation.y=Math.PI/4}malha(c,new T.BoxGeometry(.22,.4,.04),mat('#6B4022'),0,.2,.47);
// Ponte do Imperador
const p=g(2.2,-2.6,-.35);malha(p,new T.BoxGeometry(.7,.1,2),mat('#C9B48A'),0,.12,.4);for(const s of[-1,1]){malha(p,new T.BoxGeometry(.18,.85,.22),cr,s*.32,.45,-.5);malha(p,new T.SphereGeometry(.1,10,8),cr,s*.32,.95,-.5);malha(p,new T.BoxGeometry(.05,.14,2),cr,s*.34,.24,.4)}malha(p,new T.BoxGeometry(.86,.13,.24),cr,0,.82,-.5);
// Museu da Gente
const m=g(-3.2,2.8,.35);malha(m,new T.BoxGeometry(1.7,.75,.9),mat('#F0C987'),0,.375);malha(m,new T.BoxGeometry(1.85,.09,1.05),cr,0,.79);malha(m,new T.BoxGeometry(.55,.95,.98),cr,0,.47,.02);malha(m,new T.ConeGeometry(.42,.28,4),te,0,1.08,.02).rotation.y=Math.PI/4;for(const x of[-.65,-.4,.4,.65])malha(m,new T.BoxGeometry(.13,.34,.03),az,x,.38,.46);
// caranguejo da Passarela
const k=g(2.45,.3,.4,.9),ve=mat('#D2412A');malha(k,new T.SphereGeometry(.4,16,10),ve,0,.4).scale.set(1.2,.6,.9);for(const s of[-1,1]){malha(k,new T.SphereGeometry(.17,10,8),ve,s*.6,.72,.2);malha(k,new T.CylinderGeometry(.05,.06,.4,6),ve,s*.52,.5,.12).rotation.z=-s*.5;malha(k,new T.SphereGeometry(.07,8,6),cr,s*.15,.75,.22);for(let i=0;i<3;i++)malha(k,new T.CylinderGeometry(.035,.03,.45,6),ve,s*.52,.2,-.2+i*.18).rotation.z=s*.5}
}
/* casas, hotéis e marca do dono: tudo em malhas repetidas, para não pesar */
const lote=(g,n,m=mat('#fff'))=>{const o=new T.InstancedMesh(g,m,n);o.count=0;o.castShadow=true;o.frustumCulled=false;mundo.add(o);return o};
const casaI=lote(new T.BoxGeometry(.17,.16,.2),88),telhaI=lote(new T.ConeGeometry(.15,.12,4),88),hotelI=lote(new T.BoxGeometry(.42,.46,.26),22),topoI=lote(new T.ConeGeometry(.3,.14,4),22),donoI=lote(new T.BoxGeometry(W*.86,.07,.17),40);
export function titulos(tit,cor,especial=[]){const M=new T.Matrix4(),q=new T.Quaternion(),q4=new T.Quaternion(),um=new T.Vector3(1,1,1),c=new T.Color(),poe=(I,v,y,k)=>{M.compose(new T.Vector3(v.x,y,v.z),k,um);I.setMatrixAt(I.count,M);I.setColorAt(I.count++,c)};
for(const I of[casaI,telhaI,hotelI,topoI,donoI])I.count=0;
for(const [i,t] of Object.entries(tit)){const v=pos(+i),o=fora(+i),lado=new T.Vector3(-o.z,0,o.x);q.setFromAxisAngle(UP,Math.atan2(o.x,o.z));q4.setFromAxisAngle(UP,Math.PI/4);c.set(t.h?'#8C8478':cor[t.d]);poe(donoI,v.clone().addScaledVector(o,.79),.035,q);
if(t.c===5){const z=v.clone().addScaledVector(o,-.68);c.set(especial[t.d]?'#F2B21D':'#F4EBD5');poe(hotelI,z,.23,q);c.set('#B5482B');poe(topoI,z,.53,q4)}else for(let j=0;j<t.c;j++){const z=v.clone().addScaledVector(o,-.68).addScaledVector(lado,(j-(t.c-1)/2)*.25);c.set(['#E8734A','#F2B632','#4FA3C7','#7DB35A'][j]);poe(casaI,z,.08,q);c.set('#B5482B');poe(telhaI,z,.22,q4)}}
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
let ac=null,som=true;export const setSom=v=>som=v;export function toca(fs,o={}){if(!som)return;try{ac??=new(window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();const t=ac.currentTime,d=o.d||.16;for(const f of fs){const s=ac.createOscillator(),g=ac.createGain();s.type=o.tipo||'triangle';s.frequency.setValueAtTime(f,t);if(!o.reto)s.frequency.exponentialRampToValueAtTime(f*1.35,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime((o.v||.12)/fs.length,t+.015);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(g).connect(ac.destination);s.start(t);s.stop(t+d+.02)}}catch{}}

/* ---------- dados ---------- */
const dadoG=new T.BoxGeometry(.62,.62,.62),PIP={1:[[0,0]],2:[[-1,-1],[1,1]],3:[[-1,-1],[0,0],[1,1]],4:[[-1,-1],[1,1],[-1,1],[1,-1]],5:[[-1,-1],[1,1],[-1,1],[1,-1],[0,0]],6:[[-1,-1],[1,1],[-1,1],[1,-1],[-1,0],[1,0]]};
const face=(n,fundo,ponto)=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle=fundo;x.fillRect(0,0,128,128);x.strokeStyle='#D8C49A';x.lineWidth=8;x.strokeRect(0,0,128,128);x.fillStyle=ponto;for(const [a,b] of PIP[n]){x.beginPath();x.arc(64+a*34,64+b*34,13,0,7);x.fill()}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return mat('#fff',{map:t})};
const dadoM=[['#FFFDF5','#C7391B'],['#B9793F','#FFF3D6']].map(c=>[1,6,2,5,3,4].map(n=>face(n,...c))),dados=[0,1].map(()=>{const o=malha(mundo,dadoG,dadoM[0]);o.visible=false;return o}),VIRA={2:[0,0],5:[Math.PI,0],1:[0,Math.PI/2],6:[0,-Math.PI/2],3:[-Math.PI/2,0],4:[Math.PI/2,0]};
export async function rola(j,n){const p=pecas[j],v=pos(p.casa),o=fora(p.casa),t=new T.Vector3(-o.z,0,o.x),fim=dados.map((d,i)=>{const q=new T.Quaternion().setFromEuler(new T.Euler(VIRA[n[i]][0],0,VIRA[n[i]][1]));return new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),.4+i*.5).multiply(q)});
dados.forEach(d=>{d.visible=true;d.material=dadoM[p.enf.includes('madeira')?1:0]});let bate=0;await anima(calmo?250:950,k=>{dados.forEach((d,i)=>{const p=v.clone().addScaledVector(o,-1.75-(1-k)*1.2).addScaledVector(t,(i?1:-1)*(.5+(1-k)*.5));d.position.copy(p).setY(.31+Math.abs(Math.cos(k*7.85))*(1-k)*1.9);d.quaternion.copy(fim[i]).multiply(new T.Quaternion().setFromEuler(new T.Euler((1-k)*(13+i*3),(1-k)*9,(1-k)*7)))});const b=Math.floor(k*2.5+.5);if(b!==bate){bate=b;toca([150,210],{d:.05,tipo:'square',v:.06})}});await espera(350*ritmo)}
export const guardaDados=()=>dados.forEach(d=>d.visible=false);

/* ---------- movimento ---------- */
let pecas=[],foco=0,tudo=false,olho=0,montado=false;
function lugar(p){const j=pecas.filter(q=>q.casa===p.casa&&q.fora.visible),n=j.length,v=pos(p.casa),o=fora(p.casa),t=new T.Vector3(-o.z,0,o.x),i=j.indexOf(p);if(n===1)return{v:v.addScaledVector(o,.1),s:1};const canto=p.casa%10===0,e=canto?.4:.26;return{v:v.addScaledVector(o,(i<2?.38:-.38)).addScaledVector(t,(i%2?1:-1)*e),s:canto?.98:.66}}
const olhaFora=p=>{const o=fora(p.casa);return Math.atan2(o.x,o.z)},menor=(a,b)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a));
export function arruma(ms=260){return Promise.all(pecas.map(p=>{const{v,s}=lugar(p),a=p.fora.position.clone(),s0=p.fora.scale.x,r0=p.fora.rotation.y,r1=menor(r0,olhaFora(p));return anima(ms,k=>{k=suave(k);p.fora.position.lerpVectors(a,v,k);p.fora.scale.setScalar(s0+(s-s0)*k);p.fora.rotation.y=r0+(r1-r0)*k})}))}
const zera=p=>{p.dentro.position.set(0,0,0);p.dentro.rotation.set(0,0,0);p.dentro.scale.set(1,1,1)};
function chega(p,v,ult){const e=p.b.e;zera(p);espirra(e.p,v,ult?14:e.ms<300?4:7);if(e.anel)anel(e.anel,v);if(e.renda)renda(v);if(e.predios)predios(v);if(e.acorde){const g=[1,1.125,1.333,1.5][p.casa%4];toca(e.som.map(f=>f*g),{tipo:'sawtooth',d:.42,v:.1,reto:1})}else toca(e.som)}
async function passo(p,ult){const e=p.b.e,a=p.fora.position.clone(),s0=p.fora.scale.x;p.casa=(p.casa+1)%40;const b=pos(p.casa).addScaledVector(fora(p.casa),.1),d=b.clone().sub(a),r0=p.fora.rotation.y,r1=menor(r0,e.lado?olhaFora(p):Math.atan2(d.x,d.z)),D=p.dentro;
const gira=k=>{p.fora.rotation.y=r0+(r1-r0)*Math.min(1,k*3);p.fora.scale.setScalar(s0+(1-s0)*k)};
if(calmo){await anima(200,k=>{gira(k);p.fora.position.lerpVectors(a,b,k)});return chega(p,b,ult)}
if(e.mergulha){const f=p.h+.25;await anima(e.ms*.18,k=>{gira(k*.5);D.position.y=.4*Math.sin(k*1.57);D.rotation.x=.35*k});await anima(e.ms*.24,k=>{D.position.y=.4-(f+.4)*k*k;D.rotation.x=.35+.5*k});espirra('gota',a,9);anel(e.anel,a);toca([147],{d:.2});await anima(e.ms*.18,k=>{gira(.5+k*.5);p.fora.position.lerpVectors(a,b,suave(k))});anel(e.anel,b);await anima(e.ms*.4,k=>{D.rotation.x=0;D.position.y=k<.7?-f+(f+.35)*suave(k/.7):.35*(1-((k-.7)/.3)**2)});return chega(p,b,ult)}
if(e.mola)await anima(90,k=>{D.scale.set(1+e.mola*.5*k,1-e.mola*k,1+e.mola*.5*k)});
await anima(e.ms,k=>{gira(k);p.fora.position.lerpVectors(a,b,k);D.position.y=e.h*4*k*(1-k);const s=Math.sin(k*Math.PI);if(e.mola){const m=e.mola;D.scale.set(1-m*.4*s,1+m*.6*s,1-m*.4*s)}if(e.gingado)D.rotation.z=e.gingado*Math.sin(k*2*Math.PI);if(e.galope)D.rotation.x=e.galope*Math.cos(k*Math.PI);if(e.giro)D.rotation.y=e.giro*2*Math.PI*suave(k);
if(e.salto){D.rotation.x=2*Math.PI*suave(k);const q=D.rotation.x,c=p.h/2;D.position.y=e.h*4*k*(1-k)+c-c*Math.cos(q);D.position.z=-c*Math.sin(q)}});
chega(p,b,ult);if(e.mola)await anima(130,k=>{const s=Math.sin(k*Math.PI)*e.mola;D.scale.set(1+s*.5,1-s,1+s*.5)})}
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
export const setFoco=j=>{if(foco!==j){foco=j;olho=0}},setTudo=v=>{tudo=v;olho=0},setTela=t=>tela=t,casasNaCena=()=>pecas.map(p=>p.casa),medidas=()=>({fps:fpsAgora,leve,tri:R.info.render.triangles,calls:R.info.render.calls,n:anims.size});
let aoTocar=()=>{};export const quandoTocar=f=>aoTocar=f;
const raio=new T.Raycaster(),chao=new T.Plane(new T.Vector3(0,1,0),0);
function casaEm(x,y){raio.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),cam);const p=raio.ray.intersectPlane(chao,new T.Vector3());if(!p||Math.max(Math.abs(p.x),Math.abs(p.z))>H)return-1;let m=-1,d=1.1;for(let i=0;i<40;i++){const v=pos(i),z=Math.hypot(v.x-p.x,v.z-p.z);if(z<d){d=z;m=i}}return m}
let ax=null,toque=null;$('c').addEventListener('pointerdown',e=>{ax=e.clientX;toque=[e.clientX,e.clientY];$('c').setPointerCapture(e.pointerId)});$('c').addEventListener('pointermove',e=>{if(ax===null)return;const d=(e.clientX-ax)*.008;ax=e.clientX;if(toque&&Math.hypot(e.clientX-toque[0],e.clientY-toque[1])>9)toque=null;tela==='mesa'?olho-=d:giroV+=d});$('c').addEventListener('pointerup',e=>{ax=null;if(toque&&tela==='mesa'){const i=casaEm(e.clientX,e.clientY);if(i>=0)aoTocar(i)}toque=null});$('c').addEventListener('pointercancel',()=>ax=toque=null);

/* ---------- laço ---------- */
let tela='vitrine',ant=performance.now(),qt=0,qn=0,lentos=0,leve=false,fpsAgora=0,antMapa=0;const ideal=new T.Vector3(),mira=new T.Vector3();
function quadro(t){requestAnimationFrame(quadro);const real=t-ant,dt=Math.min(.05,real/1000);ant=t;const w=innerWidth,h=innerHeight,z=R.getSize(new T.Vector2());if(z.x!==w||z.y!==h){R.setSize(w,h,false);cam.aspect=w/h}
for(const a of[...anims]){a.t+=Math.min(50,real);const k=Math.min(1,a.t/a.ms);a.f(k);if(k===1){anims.delete(a);a.ok()}}
if(tela==='mapa'){if(!montado||(antMapa&&t-antMapa<30))return;const d=antMapa?Math.min(.1,(t-antMapa)/1000):0;antMapa=t;if(ax===null&&!calmo)giroV+=d*.07;const q=w/h,r=q<1?19:20;cam.fov=q<1?46:40;cam.position.set(Math.sin(giroV)*r*.62,r*.72,Math.cos(giroV)*r*.62);cam.lookAt(0,0,0);cam.setViewOffset(w,h,0,q<1?-h*.03:h*.04,w,h);cam.updateProjectionMatrix();R.render(mundo,cam);cam.clearViewOffset();return} // 30 quadros bastam aqui e poupam bateria
if(tela==='vitrine'){if(mostra){if(ax===null&&!calmo)giroV+=dt*.5;mostra.fora.rotation.y=giroV}const larg=w>h;cam.fov=30;cam.position.set(0,1.35,larg?5.6:5.5);cam.lookAt(0,larg?.1:.3,0);cam.updateProjectionMatrix();R.render(vitrine,cam);return}
for(let i=soltas.length;i--;){const p=soltas[i];p.t+=dt;p.v.y-=5.5*dt;p.s.position.addScaledVector(p.v,dt);if(p.s.position.y<.05)p.s.position.y=.05;p.s.scale.multiplyScalar(1-dt*.9);if(p.t>p.d){mundo.remove(p.s);soltas.splice(i,1)}}
const p=pecas[foco];if(!p)return;const v=p.fora.position,o=fora(p.casa),q=w/h;cam.fov=42;if(tudo){mira.set(0,0,q<1?1.6:1.2);const d=Math.max(21,7.4/(.384*q)+5);ideal.set(0,d*.86,d*.5).applyAxisAngle(UP,olho).add(mira)}else{mira.copy(v).addScaledVector(o,-.7);mira.y=q<1?-.25:.2;ideal.copy(o).multiplyScalar(q<1?6.2:5.2).applyAxisAngle(UP,olho).add(v);ideal.y=q<1?5.6:4.2}
const s=1-Math.exp(-dt*4);cam.position.lerp(ideal,s);const c=Math.hypot(cam.position.x+.9,cam.position.z+.3);if(c<4)cam.position.y=Math.max(cam.position.y,4.2+(4-c)*.7);alvo.lerp(mira,s);cam.lookAt(alvo);cam.updateProjectionMatrix();R.render(mundo,cam);
if(real<250){qt+=real;if(++qn&&qt>1000){fpsAgora=Math.round(qn*1000/qt);qt=qn=0;lentos=fpsAgora<30?lentos+1:0;if(lentos>3&&!leve){leve=true;R.setPixelRatio(1);R.shadowMap.enabled=false;mundo.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>m.needsUpdate=true)})}}}}
requestAnimationFrame(quadro);
