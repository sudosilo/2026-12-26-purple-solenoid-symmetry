import * as T from 'three';
import {OrbitControls} from 'three/orbit';
const $=s=>document.querySelector(s),L=window.Lang,KEY='solenoid-symmetry-1';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- what each part is ---------- */
const board=(label,w,d,h,color,spec,face)=>({label,w,d,h,color,spec,face,board:1});
const TYPES={
 psu:board('12V power supply',3.4,2.2,1,'#8d93a1','Feeds the solenoids. 12 volts, 5 amps.',['12V SUPPLY','5 amps']),
 buck:board('5V step down board',2.1,1.6,.4,'#3569b8','Turns 12 volts into 5 volts for the ESPs and floppy drives.',['5V STEP DOWN','12V in, 5V out']),
 esp:board('ESP32-C6 with screen',1.7,2.5,.35,'#2f3d57','The brain. 3.3 volt signals, Wi-Fi, 1.47 inch screen.',['ESP32-C6','3.3V signals']),
 can:board('CAN bus controller',1.8,1.5,.35,'#1f7f83','Keeps two ESPs on the same beat over two wires, CAN high and CAN low. Needs 120 ohms at each end.',['CAN BUS','high and low']),
 mos:board('4 channel MOSFET board',2.7,2.1,.4,'#23804f','Switches the solenoids. Signal in 3 to 20 volts, output 3.7 to 27 volts, up to 10 amps a channel on the listing.',['MOSFET x4','3-20V signal in','3.7-27V out']),
 shift:board('Level shifter',1.9,1.4,.3,'#a33b52','Lifts the ESP signal from 3.3 volts to the 5 volts a floppy drive expects.',['LEVEL SHIFT','3.3V to 5V']),
 serial:board('Serial adapter',1.9,1.4,.35,'#5a4aa8','Lets the ESP send plain text commands to a printer with a serial port.',['SERIAL','ESP to printer']),
 floppy:{label:'Floppy drive',w:2.9,d:3.2,h:.8,spec:'One stepper motor, one note at a time. Runs on 5 volts.'},
 printer:{label:'Receipt printer',w:3,d:3.2,h:2,spec:'Feeds, prints and cuts. Uses its own power brick.'},
 piston:{label:'Piston solenoid',w:1.2,d:1.2,h:1.75,spec:'A locker lock solenoid in a crushed can. The piston is the hammer and gravity brings it home. About 12 volts and 2 amps a hit, which is a guess until you measure one.'},
 bar:{label:'Xylophone bar',w:1.1,d:3,h:.22,hit:1,word:p=>p.note,spec:'Rings its note when a piston taps it.'},
 bell:{label:'Bell',w:1.3,d:1.3,h:1.15,hit:1,word:()=>'bell',spec:'Bright and loud.'},
 cancan:{label:'Coffee can',w:1.4,d:1.4,h:1.5,hit:1,word:()=>'can',snd:'can',spec:'Tinny and short.'},
 block:{label:'Wood block',w:1.5,d:1,h:.6,hit:1,word:()=>'block',spec:'A dry knock.'},
 pipe:{label:'Pipe',w:.5,d:3.6,h:.5,hit:1,word:()=>'pipe',spec:'Rings for a long time.'},
 panel:{label:'Dead kiosk panel',w:2.6,d:2,h:.14,hit:1,word:()=>'panel',spec:'The kick drum it was always meant to be.'}};
const CAB={power:['#c22b2b','red is power and ground'],signal:['#2f62d0','blue is signal'],can:['#1c9a72','green is CAN bus'],coil:['#d9771e','orange goes to a solenoid coil']};
const RISE=.62; // gap between piston tip and the thing it hits

/* ---------- starting bench and song ---------- */
function starter(){
 const P=[],a=(type,n,x,z,o)=>P.push({id:type+n,type,x,z,y:0,ry:0,tip:0,...o});
 a('psu',1,-5.6,-9.3);a('buck',1,-1.9,-9.4);a('serial',1,2,-9.5);a('shift',1,5.6,-9.5);
 a('esp',1,-6.2,-6);a('can',1,-2.4,-6);a('can',2,1.7,-6);a('esp',2,5.6,-6);
 a('mos',1,-5.4,-2.9);a('mos',2,-1.8,-2.9);a('printer',1,2.2,-2.6);a('printer',2,5.8,-2.6);
 [-5.7,-1.9,1.9,5.7].forEach((x,i)=>a('floppy',i+1,x,1.6));
 const over=[['bar',1,'C5'],['bar',2,'D5'],['bar',3,'E5'],['bar',4,'G5'],['bar',5,'A5'],['cancan',1],['block',1],['bell',1]];
 over.forEach((o,i)=>{const x=-6.4+i*1.72+(i>4?.5:0);a('piston',i+1,x,6.6,{y:1.1});a(o[0],o[1],x,6.6,{on:'piston'+(i+1),...(o[2]?{note:o[2]}:{})});});
 a('bar',6,-6.4,11.2,{note:'F5'});a('bar',7,-4.9,11.2,{note:'B5'});a('bar',8,-3.4,11.2,{note:'C6'});a('pipe',1,-1.2,11.2);a('panel',1,2.6,11.2);
 const C=[],c=(x,y)=>C.push([x,y]);
 c('psu1','buck1');c('psu1','mos1');c('psu1','mos2');c('buck1','esp1');c('buck1','esp2');c('buck1','shift1');
 c('esp1','can1');c('can1','can2');c('can2','esp2');c('esp1','mos1');c('esp1','mos2');c('esp2','shift1');c('esp2','serial1');c('serial1','printer1');c('serial1','printer2');
 for(let i=1;i<9;i++)c(i<5?'mos1':'mos2','piston'+i);for(let i=1;i<5;i++){c('shift1','floppy'+i);c('buck1','floppy'+i);}
 return {parts:P,cables:C};
}
const SONG=`tempo 116
riff bass = A2 . A2 . A2 . E2 . / F2 . F2 . F2 . C2 . / C2 . C2 . C2 . G2 . / G2 . G2 . G2 . D2 .

section verse 4
piston6 hits can on 1 and 3
printer1 cuts on 2 and 4
piston7 hits block on 1.5 2.5 3.5 and 4.5
floppy1 plays bass
xylo plays A5 . E5 G5 . A5 . . / A5 . G5 E5 . D5 . . / C5 . E5 G5 . E5 . . / D5 . E5 D5 . . C5 D5

section chorus 4
piston6 hits can on 1 2.5 and 3
printer1 cuts on 2 and 4
printer2 feeds on 4.5
piston8 hits bell on 4
floppy1 plays bass
floppy2 plays C4 - - . / A3 - - . / E4 - - . / D4 - - .
floppy3 plays E4 - - . / F3 - - . / G3 - - . / B3 - - .
xylo plays A5 E5 G5 A5 [A5 G5] E5 D5 C5 | every 4 reverse

song verse chorus
`;
let S=starter(),code=SONG,undo=[],sel=null,cableFrom=null,locked=false,showWires=true;
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.parts&&s.parts.every(p=>TYPES[p.type]&&isFinite(p.x+p.y+p.z+p.ry+p.tip))){S={parts:s.parts,cables:s.cables};code=s.code;}}catch(e){}
let saveT;function save(){clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify({...S,code}));}catch(e){}},250);}
const get=id=>S.parts.find(p=>p.id===id),ty=p=>TYPES[p.type],onTop=id=>S.parts.find(p=>p.on===id);
const word=p=>ty(p).word?ty(p).word(p):null;
const nick=p=>p.type==='bar'?p.note+' bar':ty(p).hit?ty(p).label.toLowerCase()+(S.parts.filter(q=>q.type===p.type).length>1?' '+p.id.replace(/\D/g,''):''):p.id;
const title=p=>p.type==='bar'?'Xylophone bar '+p.note:ty(p).label+' '+p.id.replace(/\D/g,'');
function snap(){undo.push(JSON.stringify(S));if(undo.length>60)undo.shift();}
let toastT;function toast(m,ms){const t=$('#toast');t.textContent=m;t.className='on';clearTimeout(toastT);toastT=setTimeout(()=>t.className='',ms||2600);}

/* ---------- 3D ---------- */
const view=$('#view'),R=new T.WebGLRenderer({antialias:true});R.setPixelRatio(Math.min(2,devicePixelRatio||1));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;view.prepend(R.domElement);const cv=R.domElement;cv.setAttribute('aria-label','3D workbench');
const scene=new T.Scene();scene.background=new T.Color('#e4dff0');const cam=new T.PerspectiveCamera(38,1,.5,200),ctl=new OrbitControls(cam,cv);ctl.maxPolarAngle=1.52;ctl.minDistance=7;ctl.maxDistance=95;ctl.addEventListener('change',()=>dirty=true);
scene.add(new T.HemisphereLight('#ffffff','#a99fbd',1.9));const sun=new T.DirectionalLight('#fff4e4',2.3);sun.position.set(-9,24,12);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-16,right:16,top:18,bottom:-18,near:1,far:60});sun.shadow.bias=-.0006;sun.shadow.normalBias=.04;scene.add(sun);
{const c=document.createElement('canvas');c.width=512;c.height=768;const g=c.getContext('2d');g.fillStyle='#cfc4e2';g.fillRect(0,0,512,768);for(let i=0;i<=16;i++){g.fillStyle=i%4?'#c4b7da':'#b3a3ce';g.fillRect(i*32-1,0,2,768);}for(let i=0;i<=24;i++){g.fillStyle=i%4?'#c4b7da':'#b3a3ce';g.fillRect(0,i*32-1,512,2);}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const m=new T.Mesh(new T.BoxGeometry(18,.4,27),[1,1,0,1,1,1].map(x=>new T.MeshStandardMaterial(x?{color:'#8d79b3'}:{map:t,roughness:.95})));m.position.set(0,-.2,.8);m.receiveShadow=true;scene.add(m);}
const mat=(c,o)=>new T.MeshStandardMaterial({color:c,roughness:.6,...o}),steel=mat('#c9ced8',{metalness:.55,roughness:.32}),dark=mat('#33313d'),gold=mat('#d9a637',{metalness:.5,roughness:.35});
const ghost=new T.MeshBasicMaterial();ghost.visible=false;
function face(lines,bg,w,h,fg){const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);g.fillStyle=fg||'#fff';g.textAlign='center';g.textBaseline='middle';
 const step=c.height/(lines.length+.5);lines.forEach((l,i)=>{let z=Math.min(step*.86,i?66:104);g.font=(i?'':'bold ')+z+'px "Trebuchet MS","DejaVu Sans",sans-serif';const k=g.measureText(l).width;if(k>470){z*=470/k;g.font=(i?'':'bold ')+z+'px "Trebuchet MS","DejaVu Sans",sans-serif';}g.fillText(l,256,step*(i+.75));});
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;}
const plate=(lines,bg,w,h,fg)=>new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:face(lines,bg,w,h,fg),roughness:.7}));
const box=(w,h,d,m,x,y,z)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),m);b.position.set(x||0,y||0,z||0);return b;};
const cyl=(a,b,h,m,x,y,z,s)=>{const c=new T.Mesh(new T.CylinderGeometry(a,b,h,s||24),m);c.position.set(x||0,y||0,z||0);return c;};
const NOTECOL=['#d1495b','#c9622f','#d98e2b','#c5a52b','#6f9f3c','#3f9a63','#2f9a95','#3683b8','#4a62c4','#6d4cc0','#9345b5','#bb4390'];
const nodes={};
function build(p){
 const t=ty(p),g=new T.Group(),b=new T.Group(),u=g.userData={id:p.id,body:b};g.add(b); // y=0 is the underside
 if(t.board){const n=p.id.replace(/\D/g,'');b.add(box(t.w,t.h,t.d,mat(t.color),0,t.h/2,0));
  if(p.type==='esp'){const s=plate([p.id.toUpperCase(),...t.face],'#e9e2ff',t.w*.86,t.d*.72,'#4f2489');s.rotation.x=-Math.PI/2;s.position.set(0,t.h+.012,-.12);b.add(s);b.add(box(.6,.2,.3,steel,0,t.h/2,t.d/2));}
  else{const s=plate([t.face[0]+(S.parts.filter(q=>q.type===p.type).length>1?' '+n:''),...t.face.slice(1)],t.color,t.w*.9,t.d*.6);s.rotation.x=-Math.PI/2;s.position.set(0,t.h+.012,0);b.add(s);
   if(p.type!=='psu')[-1,1].forEach(q=>{for(let i=0;i<5;i++)b.add(box(t.w*.13,.2,t.d*.1,mat('#3aa37a'),(i-2)*t.w*.17,t.h+.1,q*t.d*.4));});
   else{const m=dark;for(let i=0;i<6;i++)b.add(box(.12,.5,.04,m,(i-2.5)*.35,.5,t.d/2+.02));}}}
 else if(p.type==='floppy'){b.add(box(2.9,.8,3,mat('#b9bbc6',{metalness:.3}),0,.4,-.1));b.add(box(2.9,.8,.2,mat('#ddd7c8'),0,.4,1.5));b.add(box(2.1,.09,.06,dark,0,.52,1.6));b.add(box(.36,.14,.1,mat('#8b8778'),.95,.26,1.62));u.led=box(.16,.09,.06,mat('#3d5a3d',{emissive:'#2bff55',emissiveIntensity:0}),-1.05,.26,1.61);b.add(u.led);
  b.add(box(2.1,.03,1.9,dark,0,.8,-.3));[-.5,.5].forEach(x=>b.add(box(.06,.06,1.8,steel,x,.86,-.3)));u.head=box(1.25,.16,.36,gold,0,.93,-.9);b.add(u.head);const s=plate(['FLOPPY '+p.id.slice(6)],'#ddd7c8',1.3,.24,'#271f38');s.position.set(-.1,.26,1.605);s.scale.setScalar(.8);b.add(s);}
 else if(p.type==='printer'){b.add(box(3,1.5,3.2,mat('#e4e0ea'),0,.75,0));b.add(box(3,.5,1.9,mat('#6d6880'),0,1.75,-.65));b.add(box(2.4,.08,.14,dark,0,1.53,.62));u.led=box(.18,.1,.05,mat('#3d5a3d',{emissive:'#7d4dff',emissiveIntensity:0}),1.15,1.2,1.62);b.add(u.led);const s=plate(['PRINTER '+p.id.slice(7)],'#e4e0ea',1.7,.42,'#4f2489');s.position.set(-.35,.8,1.605);b.add(s);
  const rec=plate(['SOLENOID','SYMMETRY','1 snare  0.25','2 clacks 0.10','1 bell   1.00','TAX      yes','THANK YOU'],'#ffffff',2,2.4,'#271f38');rec.material.side=T.DoubleSide;rec.geometry.translate(0,1.2,0);rec.position.set(0,1.55,.66);rec.rotation.x=-.32;u.paper=rec;u.len=.25;rec.scale.y=.25;b.add(rec);const f=rec.clone();f.visible=false;u.scrap=f;b.add(f);}
 else if(p.type==='piston'){const G=new T.CylinderGeometry(.56,.52,1.5,18,9,true),a=G.attributes.position;for(let i=0;i<a.count;i++){const y=a.getY(i),an=Math.round(Math.atan2(a.getZ(i),a.getX(i))*18/6.2832),k=1+.09*Math.sin(an*2.3+y*7)+.06*Math.sin(an*5+y*13);if(Math.abs(y)<.74){a.setX(i,a.getX(i)*k*.95);a.setZ(i,a.getZ(i)*k*.95);}}G.computeVertexNormals();
  const can=new T.Mesh(G,mat('#d3d6df',{metalness:.6,roughness:.38,side:T.DoubleSide,flatShading:true}));can.position.y=.75;b.add(can);b.add(cyl(.52,.52,.05,steel,0,.03,0));b.add(cyl(.4,.4,.9,mat('#b4561c'),0,.8,0));b.add(cyl(.5,.5,.06,steel,0,1.45,0));
  u.rod=cyl(.15,.15,1.3,steel,0,1.1,0);u.rod.add(cyl(.2,.2,.1,dark,0,.62,0));b.add(u.rod);const s=plate([p.id.slice(6)],'#6a35b0',.46,.46);s.position.set(0,.72,.6);b.add(s);}
 else if(p.type==='bar'){const m=L.midi(p.note),len=Math.max(1.7,3.4-(m-72)*.075),col=NOTECOL[m%12];b.add(box(1.1,.22,len,mat(col,{roughness:.4}),0,.11,0));[-1,1].forEach(q=>b.add(cyl(.09,.09,.05,steel,0,.24,q*len*.36)));const s=plate([p.note],col,.9,.6);s.rotation.x=-Math.PI/2;s.position.set(0,.232,len*.12);b.add(s);u.len=len;}
 else if(p.type==='bell'){const pts=[[.62,0],[.6,.08],[.46,.24],[.39,.55],[.33,.78],[.16,.9],[0,.93]].map(q=>new T.Vector2(...q));const m=new T.Mesh(new T.LatheGeometry(pts,30),mat('#d9a637',{metalness:.5,roughness:.3,side:T.DoubleSide}));b.add(m);b.add(new T.Mesh(new T.TorusGeometry(.13,.045,8,18),gold));b.children[1].position.y=1.03;}
 else if(p.type==='cancan'){b.add(cyl(.68,.68,1.4,mat('#b03a34'),0,.72,0));[.05,1.42].forEach(y=>b.add(cyl(.71,.71,.08,steel,0,y,0)));const s=plate(['COFFEE'],'#f3e7cf',1,.5,'#7a2a22');s.position.set(0,.75,.69);b.add(s);}
 else if(p.type==='block'){b.add(box(1.5,.6,1,mat('#c08a4e'),0,.3,0));b.add(box(1.2,.09,.06,dark,0,.36,.49));}
 else if(p.type==='pipe'){const m=cyl(.25,.25,3.6,steel,0,.25,0);m.rotation.x=Math.PI/2;b.add(m);[-1,1].forEach(q=>{const r=cyl(.17,.17,.02,dark,0,.25,q*1.801);r.rotation.x=Math.PI/2;b.add(r);});}
 else if(p.type==='panel'){b.add(box(2.6,.14,2,mat('#4b475c'),0,.07,0));const s=plate(['OUT OF ORDER'],'#26334d',2.2,1.5,'#9fd0ff');s.rotation.x=-Math.PI/2;s.position.y=.147;b.add(s);}
 b.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;}});
 const hh=t.h+.3;g.add(box(Math.max(1.3,t.w),hh,Math.max(1.3,u.len&&p.type==='bar'?u.len:t.d),ghost,0,hh/2,0));
 u.sig=sig(p);nodes[p.id]=g;scene.add(g);return g;
}
const sig=p=>p.type+'|'+(p.note||'')+'|'+(ty(p).board?S.parts.filter(q=>q.type===p.type).length>1:'');
function drop(g){g.traverse(m=>{if(m.geometry)m.geometry.dispose();if(m.material&&m.material.map){m.material.map.dispose();m.material.dispose();}});scene.remove(g);}
function place(p){ // tipping turns the part on its side and rests it on whatever it stands on
 const g=nodes[p.id],t=ty(p);let y=p.y;if(p.on){const q=get(p.on);p.x=q.x;p.z=q.z;y=q.y+1.75+RISE;}
 g.position.set(p.x,y,p.z);g.rotation.y=p.ry*Math.PI/180;const b=g.userData.body,k=p.tip%4;b.rotation.x=k*Math.PI/2;b.position.set(0,k===2?t.h:k?t.d/2:0,k===1?-t.h/2:k===3?t.h/2:0);
}
function sync(){for(const id in nodes){const p=get(id);if(!p||nodes[id].userData.sig!==sig(p)){drop(nodes[id]);delete nodes[id];}}
 S.parts.forEach(p=>{if(!nodes[p.id])build(p);});S.parts.forEach(place);cables();mark();dirty=true;}
const cabG=new T.Group();scene.add(cabG);const cabM={};for(const k in CAB)cabM[k]=mat(CAB[k][0],{roughness:.5});
function kind(a,b){const s=[a,b].map(i=>get(i).type);if(s.includes('psu')||s.includes('buck'))return'power';if(s.includes('piston'))return'coil';if(s.includes('can'))return'can';return'signal';}
function cables(){
 cabG.children.forEach(m=>m.geometry.dispose());cabG.clear();cabG.visible=showWires;if(!showWires)return;
 const ends=[];S.cables.forEach(([a,b],i)=>{ends.push({i,p:a,o:b},{i,p:b,o:a});});const side={};
 ends.forEach(e=>{const p=get(e.p),o=get(e.o),r=p.ry*Math.PI/180,dx=o.x-p.x,dz=o.z-p.z;e.lx=dx*Math.cos(r)-dz*Math.sin(r);e.lz=dx*Math.sin(r)+dz*Math.cos(r);e.s=p.type==='piston'||p.type==='floppy'||p.type==='printer'?-1:e.lz<0?-1:1;(side[e.p+e.s]=side[e.p+e.s]||[]).push(e);});
 for(const k in side){const A=side[k].sort((a,b)=>a.lx-b.lx),p=get(A[0].p),t=ty(p),n=A.length,gap=Math.min(.34,t.w*.84/n),r=p.ry*Math.PI/180;A.forEach((e,j)=>{const w=(q,y)=>{const x=(j-(n-1)/2)*gap,z=e.s*(t.d/2*(p.type==='piston'?.7:1)+q);return new T.Vector3(p.x+x*Math.cos(r)+z*Math.sin(r),y,p.z-x*Math.sin(r)+z*Math.cos(r));};const h=p.y+(p.type==='piston'?.15:Math.min(.35,t.h*.5));e.a=w(-.04,h);e.b=w(.22,Math.max(.1,h*.9));e.c=w(.5+j*.05,.07+(e.i%5)*.035);});}
 S.cables.forEach(([a,b],i)=>{const x=ends[i*2],y=ends[i*2+1],m=x.c.clone().lerp(y.c,.5);const c=new T.CatmullRomCurve3([x.a,x.b,x.c,m,y.c,y.b,y.a],false,'centripetal');const k=kind(a,b);const o=new T.Mesh(new T.TubeGeometry(c,34,k==='power'?.062:.05,5),cabM[k]);o.castShadow=true;cabG.add(o);});
}
const ring=new T.Mesh(new T.RingGeometry(1,1.13,44),new T.MeshBasicMaterial({color:'#6a35b0',side:T.DoubleSide,transparent:true,opacity:.9,depthTest:false}));ring.rotation.x=-Math.PI/2;ring.renderOrder=5;scene.add(ring);
function mark(){const p=sel&&get(sel);ring.visible=!!p;if(p){const t=ty(p);ring.scale.setScalar(Math.max(t.w,t.d)*.62+.2);ring.position.copy(nodes[p.id].position);ring.position.y+=.05;}}
function resize(){const w=view.clientWidth,h=view.clientHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();dirty=true;}
function look(v){const a=cam.aspect,f=Math.tan(19*Math.PI/180);ctl.target.set(0,0,v==='front'?5:v==='top'?.9:1.9);
 if(v==='top'){cam.position.set(0,Math.max(13.4/f,9.2/(f*a))+1,.95);}
 else if(v==='front'){const d=Math.max(8.4/(f*a),4.5/f);ctl.target.y=2.2;cam.position.set(0,2.2+d*.3,5+d);}
 else{const d=Math.max(9.8/(f*a),10.7/f);cam.position.set(0,d*.86,1.9+d*.68);}ctl.update();dirty=true;}
new ResizeObserver(resize).observe(view);

/* ---------- touching things ---------- */
const ray=new T.Raycaster(),pt=new T.Vector2(),plane=new T.Plane(new T.Vector3(0,1,0),0),hitP=new T.Vector3();let drag=null;
function aim(e){const r=cv.getBoundingClientRect();pt.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pt,cam);}
function pick(e){aim(e);const h=ray.intersectObjects(Object.values(nodes),true).filter(x=>x.object.visible);if(!h.length)return null;const real=h.find(x=>x.object.material!==ghost)||h[0];let o=real.object;while(o&&!o.userData.id)o=o.parent;return o&&{id:o.userData.id,y:real.point.y,pt:real.point};}
cv.addEventListener('pointerdown',e=>{if(drag)return;const h=pick(e);if(!h)return;if(!e.isPrimary)return;
 drag={id:h.id,pid:e.pointerId,sx:e.clientX,sy:e.clientY,moved:false,was:JSON.stringify(S)};plane.constant=-h.y;const p=get(h.id);drag.ox=p.x-h.pt.x;drag.oz=p.z-h.pt.z;
 if(!locked){ctl.enabled=false;try{cv.setPointerCapture(e.pointerId);}catch(_){}}},true);
cv.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.pid)return;if(!drag.moved&&Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<8)return;drag.moved=true;if(locked)return;
 const p=get(drag.id);if(!p)return;if(sel!==p.id){sel=p.id;}aim(e);if(!ray.ray.intersectPlane(plane,hitP))return;let x=Math.max(-8.6,Math.min(8.6,hitP.x+drag.ox)),z=Math.max(-12.2,Math.min(13.8,hitP.z+drag.oz));
 if(ty(p).hit){const t=nearPiston(x,z,p.id);if(t){p.on=t.id;}else{if(p.on){p.y=get(p.on).y+1.75+RISE;drag.lift=true;}delete p.on;p.x=x;p.z=z;}}else{p.x=x;p.z=z;}
 place(p);const o=onTop(p.id);if(o)place(o);cables();mark();dirty=true;});
function nearPiston(x,z,me){let best=null,bd=.85;S.parts.forEach(q=>{if(q.type!=='piston')return;const o=onTop(q.id);if(o&&o.id!==me)return;const d=Math.hypot(q.x-x,q.z-z);if(d<bd){bd=d;best=q;}});return best;}
function up(e){if(!drag||e.pointerId!==drag.pid)return;const d=drag;drag=null;ctl.enabled=true;const p=get(d.id);if(!p)return;
 if(d.moved){if(!locked){undo.push(d.was);if(d.lift&&!p.on){p.y=0;}changed();if(p.on)toast(`${title(p)} is parked above ${p.on}.`);else if(d.lift)toast(`${title(p)} is on the table. Raise it with the Height slider if you want it in the air.`,4200);}return;}
 if(cableFrom&&cableFrom!==p.id){wire(cableFrom,p.id);return;}
 sel=p.id;mark();dirty=true;panel();poke(p);}
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
function wire(a,b){cableFrom=null;const i=S.cables.findIndex(c=>(c[0]===a&&c[1]===b)||(c[0]===b&&c[1]===a));if(ty(get(a)).hit||ty(get(b)).hit){toast('That one just gets hit. It doesn\'t take a cable.');panel();return;}snap();if(i>=0){S.cables.splice(i,1);toast(`Cable from ${a} to ${b} removed.`);}else{S.cables.push([a,b]);toast(`Cable added from ${a} to ${b}.`);}changed();}
function changed(){sync();follow();recompile();panel();save();}

/* ---------- does it have the cables it needs ---------- */
const links=id=>S.cables.filter(c=>c.includes(id)).map(c=>c[0]===id?c[1]:c[0]);
function powered(id,seen){const t=get(id).type;if(t==='psu')return true;seen=seen||new Set([id]);return links(id).some(o=>{if(seen.has(o))return false;seen.add(o);const k=get(o).type;return k==='psu'||(k==='buck'&&powered(o,seen));});}
function trouble(p){
 if(p.type==='piston'){const m=links(p.id).filter(i=>get(i).type==='mos');if(!m.length)return'has no cable to a MOSFET board';if(!m.some(i=>links(i).some(j=>get(j).type==='psu')))return'is on a MOSFET board with no 12 volt cable';if(!m.some(i=>links(i).some(j=>get(j).type==='esp'&&powered(j))))return'is on a MOSFET board with no powered ESP telling it what to do';}
 if(p.type==='floppy'){if(!links(p.id).some(i=>get(i).type==='buck'&&powered(i)))return'has no 5 volt cable';const s=links(p.id).filter(i=>get(i).type==='shift');if(!s.length)return'has no cable to a level shifter';if(!s.some(i=>links(i).some(j=>get(j).type==='esp'&&powered(j))))return'is on a level shifter with no powered ESP';}
 if(p.type==='printer'){const s=links(p.id).filter(i=>get(i).type==='serial');if(!s.length)return'has no cable to a serial adapter';if(!s.some(i=>links(i).some(j=>get(j).type==='esp'&&powered(j))))return'is on a serial adapter with no powered ESP';}
 return null;}
let mute={};
function check(){mute={};const out=[];S.parts.forEach(p=>{const t=trouble(p);if(t){mute[p.id]=t;out.push(['bad',`${p.id} ${t}, so it is silent.`]);}});
 S.parts.filter(p=>p.type==='piston'&&!onTop(p.id)).forEach(p=>out.push(['',`${p.id} has nothing above it. Fire it and the piston goes sightseeing.`]));
 S.parts.filter(p=>p.type==='mos').forEach(p=>{const n=links(p.id).filter(i=>get(i).type==='piston').length;if(n>4)out.push(['bad',`${p.id} has ${n} solenoids and only 4 channels.`]);});
 const esps=S.parts.filter(p=>p.type==='esp');if(esps.length>1){const seen=new Set([esps[0].id]),q=[esps[0].id];while(q.length)links(q.pop()).forEach(i=>{if(!seen.has(i)&&/^(can|esp)$/.test(get(i).type)){seen.add(i);q.push(i);}});if(esps.some(p=>!seen.has(p.id)))out.push(['',`The ESPs aren't joined by CAN bus, so on real hardware they would drift apart.`]);}
 let mx=0;const m={};C.events.forEach(e=>{if(e.act==='hit'&&!mute[e.part]){const k=e.t.toFixed(2);(m[k]=m[k]||new Set()).add(e.part);mx=Math.max(mx,m[k].size);}});
 if(mx)out.push([mx*2>5?'bad':'ok',`The most solenoids firing at once is ${mx}. At a guess of 2 amps each that is ${mx*2} amps${mx*2>5?', more than the 5 amp supply. Spread the hits out or use a bigger supply.':', which fits the 5 amp supply with '+(5-mx*2)+' to spare for everything else.'}`]);
 $('#check').innerHTML=(out.length?out:[['ok','Everything that makes sound has the cables it needs.']]).map(o=>`<div class="note ${o[0]}">${esc(o[1])}</div>`).join('')+'<p class="dim">This checks which cables exist. It can\'t prove real wiring is safe, and each solenoid still needs its own diode.</p>';}

/* ---------- code follows the bench ---------- */
let lastOver={};const overs=()=>{const o={};S.parts.forEach(p=>{if(p.type==='piston'){const t=onTop(p.id);o[p.id]=t?word(t):null;}});return o;};
function follow(){const n=overs();let ch=false;const lines=code.split('\n').map(l=>{const m=/^(\s*)(piston\d+)(\s+hits\s+)(?!on\b|every\b)(\S+)(\s+(?:on|every)\b.*)$/i.exec(l);if(!m)return l;const id=m[2].toLowerCase(),a=lastOver[id],b=n[id];if(a&&b&&a!==b&&m[4].toLowerCase()===a.toLowerCase()){ch=true;return m[1]+m[2]+m[3]+b+m[5];}return l;});
 for(const k in n)if(n[k]||!(k in lastOver))lastOver[k]=n[k];if(ch){code=lines.join('\n');$('#code').value=code;}}
const roster=()=>S.parts.filter(p=>/^(piston|floppy|printer)$/.test(p.type)).sort((a,b)=>a.type===b.type?a.id.replace(/\D/g,'')-b.id.replace(/\D/g,''):'piston printer floppy'.indexOf(a.type)-'piston printer floppy'.indexOf(b.type)).map(p=>{const o=onTop(p.id);return{id:p.id,type:p.type,over:o?word(o):null};});
let C=L.compile('',[]);
function recompile(){const bt=ac?ac.currentTime:0,b=beatNow();C=L.compile(code,roster().sort((a,b)=>a.id.localeCompare(b.id,undefined,{numeric:true})));setLoopMenu();if(playing)rebase(b,bt);check();drawProblems();if(!$('#grid').hidden)drawGrid();if($('#hitbox').open)hitList();save();}

/* ---------- sound and time ---------- */
const AC=window.AudioContext||window.webkitAudioContext;let ac=null,band=null,playing=false,b0=0,t0=0,sched=0,win=[0,4],timer=null;const fx=[];let own={};
async function wake(){if(!ac){ac=new AC({latencyHint:'interactive'});band=new Band(ac);band.out.gain.value=$('#vol').value/100;await Promise.race([Promise.all([band.load(window.SAMPLES),...Object.keys(own).map(k=>useOwn(k,own[k]).catch(()=>{}))]),new Promise(r=>setTimeout(r,2500))]);}if(ac.state!=='running')await Promise.race([ac.resume(),new Promise(r=>setTimeout(r,800))]);}
['touchend','click'].forEach(k=>document.addEventListener(k,()=>{if(ac&&ac.state!=='running')ac.resume().catch(()=>{});},true));
const useOwn=async(k,ab)=>{band.own[k]=await new Promise((ok,no)=>ac.decodeAudioData(ab.slice(0),ok,no));};
const bps=()=>C.tempo/60,raw=()=>playing?b0+(ac.currentTime-t0)*rate:b0;let rate=2;
function beatNow(){const n=win[1]-win[0];if(!playing)return win[0];return win[0]+((Math.max(0,raw()))%n);}
function setWin(){const v=$('#loop').value;const s=v===''?null:C.order[+v];win=s?[s.start*4,(s.start+s.bars)*4]:[0,Math.max(4,C.beats)];}
function rebase(at,now){now=now||ac.currentTime;setWin();rate=bps();if(now<=t0&&b0===0)return;const n=win[1]-win[0];let r=at-win[0];if(!(r>=0&&r<n))r=0;const ahead=Math.max(0,horizon-now);b0=r;t0=now;sched=r+ahead*rate;}
let horizon=0;
function tick(){if(!playing)return;const look=document.hidden?1.3:.14,now=ac.currentTime,to=b0+(now+look-t0)*rate,n=win[1]-win[0];if(to<=sched)return;
 const k0=Math.floor(sched/n),k1=Math.floor(to/n);for(let k=k0;k<=k1;k++)for(const e of C.events){if(e.t<win[0]||e.t>=win[1])continue;const b=k*n+e.t-win[0];if(b>=sched-1e-9&&b<to-1e-9)fire(e,t0+(b-b0)/rate,e.d/rate);}sched=to;horizon=now+look;}
function fire(e,when,dur){const p=get(e.part);if(!p||mute[p.id])return;const at=when||ac.currentTime;let len=dur;
 if(e.act==='hit'){const o=onTop(p.id);band.play('clack',{when:at,vel:e.vel});if(o)band.play(ty(o).snd||o.type,{when:at,vel:e.vel,note:o.note?L.midi(o.note):0});else band.play('miss',{when:at,vel:e.vel});}
 else if(e.act==='note')band.play('floppy',{when:at,vel:e.vel,note:e.note,dur});
 else{len=e.act==='cut'?.2:Math.max(.18,dur);band.play(e.act,{when:at,vel:e.vel,dur:len});}
 fx.push({id:p.id,act:e.act,at,len,note:e.note});}
async function poke(p){await wake();const top=p.on&&get(p.on);if(p.type==='piston'||top){const q=top||p;if(mute[q.id])return toast(`${q.id} ${mute[q.id]}.`);fire({part:q.id,act:'hit',vel:.85});}
 else if(ty(p).hit)band.play(ty(p).snd||p.type,{vel:.8,note:p.note?L.midi(p.note):0});else if(mute[p.id])toast(`${p.id} ${mute[p.id]}.`);
 else if(p.type==='floppy')fire({part:p.id,act:'note',note:L.midi($('#gnote').value||'C3'),vel:.8},0,.4);else if(p.type==='printer')fire({part:p.id,act:Math.random()<.5?'cut':'feed',vel:.8},0,.25);}
async function play(){if(playing){playing=false;clearInterval(timer);$('#play').textContent='Play';fx.length=0;horizon=0;band.out.gain.setTargetAtTime(0,ac.currentTime,.015);setTimeout(()=>{if(!playing)band.out.gain.value=$('#vol').value/100;},260);dirty=true;return;}
 await wake();band.out.gain.cancelScheduledValues(0);band.out.gain.value=$('#vol').value/100;setWin();rate=bps();b0=0;t0=ac.currentTime+.08;sched=0;horizon=0;playing=true;$('#play').textContent='Stop';timer=setInterval(tick,25);tick();if(ac.state!=='running')toast('The phone is blocking sound. Tap Play again.');}
$('#play').onclick=play;$('#loop').onchange=()=>{if(playing)rebase(win[0]);const v=$('#loop').value;if(v!==''&&C.order[+v]){gsec=C.order[+v].name;if(!$('#grid').hidden)drawGrid();}};
function setLoopMenu(){const s=$('#loop'),v=s.value;const h='<option value="">Whole song</option>'+(C.order.length>1||(C.order[0]&&C.order[0].name)?C.order.map((o,i)=>`<option value="${i}">Just ${esc(o.name)}, bar ${o.start+1}</option>`).join(''):'');if(s.dataset.h!==h){s.dataset.h=h;s.innerHTML=h;if([...s.options].some(o=>o.value===v))s.value=v;}}

/* ---------- moving parts ---------- */
let dirty=true,lastAt=-1;const run={};
function frame(){requestAnimationFrame(frame);const now=ac?ac.currentTime:0;
 for(let i=fx.length-1;i>=0;i--)if(fx[i].at<=now){const f=fx.splice(i,1)[0];if(nodes[f.id])run[f.id+(f.act==='cut'?'c':'')]=f;}
 for(const k in run){const f=run[k],g=nodes[f.id],u=g&&g.userData;if(!u){delete run[k];continue;}const a=now-f.at;dirty=true;
  if(f.act==='hit'){const o=onTop(f.id),q=o&&nodes[o.id];if(q){const D=.22,h=a<.035?a/.035:Math.max(0,1-(a-.035)/.1);u.rod.position.y=1.1+h*(RISE-.0);q.userData.body.position.y+=0;q.position.y=get(f.id).y+1.75+RISE+(a>.03?Math.sin(a*70)*.09*Math.exp(-a*16):0);if(a>D){u.rod.position.y=1.1;place(o);delete run[k];}}
   else{const D=.9,s=a/D;u.rod.position.y=1.1+Math.max(0,4*s*(1-s))*4.2;u.rod.rotation.z=s*12.566;if(a>D){u.rod.position.y=1.1;u.rod.rotation.z=0;delete run[k];}}}
  else if(f.act==='note'){const s=Math.min(1,a/f.len);u.led.material.emissiveIntensity=1.6;u.head.position.z=-.3+.72*Math.sin(now*(2+(f.note-30)*.18)*3);if(s>=1){u.led.material.emissiveIntensity=0;delete run[k];}}
  else if(f.act==='cut'){if(!f.go){f.go=1;u.scrap.scale.y=Math.max(.3,u.len);u.scrap.visible=true;u.len=.12;u.paper.scale.y=.12;}const s=a/.55;u.scrap.position.set(s*.5,1.75+s*1.4-s*s*2.6,.8+s*2.2);u.scrap.rotation.x=-.32+s*2.4;u.led.material.emissiveIntensity=2;if(s>=1){u.scrap.visible=false;u.led.material.emissiveIntensity=0;delete run[k];}}
  else{u.len=Math.min(1,(u.len||.1)+.012);u.paper.scale.y=u.len;u.led.material.emissiveIntensity=2;if(a>f.len){u.led.material.emissiveIntensity=0;delete run[k];}}}
 if(playing){const b=beatNow(),s=Math.floor(b*4);if(s!==lastAt){lastAt=s;$('#now').textContent=`bar ${Math.floor(b/4)+1}.${Math.floor(b%4)+1}`;head(b);}}
 if(dirty){dirty=false;R.render(scene,cam);}}

/* ---------- bench panel ---------- */
function panel(){const p=sel&&get(sel),e=$('#part');if(!p){sel=null;e.innerHTML='<h2>Your bench</h2><p>Drag a part to move it. Drag the empty table to turn the view and pinch to zoom. Tap a part to hear it and set its angle and height.</p><p class="dim">Drag a bell, can or bar over a piston and it parks there. Whatever sits above a piston is what it plays.</p>';return;}
 const t=ty(p),w=S.cables.map((c,i)=>[c,i]).filter(c=>c[0].includes(p.id)),o=p.type==='piston'&&onTop(p.id);
 e.innerHTML=`<h2>${esc(title(p))}</h2><p>${esc(t.spec)}</p>${p.type==='piston'?`<p>${o?'It hits the '+esc(nick(o))+'.':'Nothing is above it yet.'}</p>`:''}${p.on?`<p>Parked above ${p.on}. Drag it off to free it.</p>`:''}${mute[p.id]?`<div class="note bad">${p.id} ${mute[p.id]}, so it is silent.</div>`:''}
 <label class="f"><span>Turn</span><input type="range" id="pry" min="0" max="345" step="15" value="${p.ry}"></label>${p.on?'':`<label class="f"><span>Height</span><input type="range" id="phy" min="0" max="8" step=".1" value="${p.y}"></label>`}
 ${p.type==='bar'?`<label class="f"><span>Note</span><select id="pnote">${notes(60,96).map(n=>`<option${n===p.note?' selected':''}>${n}</option>`).join('')}</select></label>`:''}
 <div class="row"><button id="ptip">Tip on its side</button>${t.hit?'':`<button id="pwire" aria-pressed="${cableFrom===p.id}">${cableFrom===p.id?'Now tap the other part':'Add cable'}</button>`}<button id="pdel">Remove part</button></div>
 ${w.map(([c,i])=>`<div class="wire"><i style="background:${CAB[kind(...c)][0]}"></i><span>Cable to ${c[0]===p.id?c[1]:c[0]}</span><button data-w="${i}">Remove</button></div>`).join('')}`;
 let held=false;const slide=(id,f)=>{const s=$(id);if(!s)return;s.oninput=()=>{if(!held){held=true;snap();}f(+s.value);place(p);const q=onTop(p.id);if(q)place(q);cables();mark();dirty=true;};s.onchange=()=>{held=false;save();};};
 slide('#pry',v=>p.ry=v);slide('#phy',v=>p.y=v);
 if($('#pnote'))$('#pnote').onchange=v=>{snap();p.note=v.target.value;changed();poke(p);};
 $('#ptip').onclick=()=>{snap();p.tip=(p.tip+1)%4;changed();};if($('#pwire'))$('#pwire').onclick=()=>{cableFrom=cableFrom===p.id?null:p.id;if(cableFrom)toast('Tap the part on the other end. Tap one that is already joined to unplug it.',4200);panel();};
 $('#pdel').onclick=()=>{snap();const q=onTop(p.id);if(q){delete q.on;q.y=0;}S.parts=S.parts.filter(x=>x!==p);S.cables=S.cables.filter(c=>!c.includes(p.id));sel=null;cableFrom=null;changed();toast(`${title(p)} removed. Undo brings it back.`);};
 e.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{snap();S.cables.splice(+b.dataset.w,1);changed();});}
const notes=(a,b)=>Array.from({length:b-a+1},(_,i)=>L.noteName(a+i));
$('#addsel').innerHTML=['piston','bar','bell','cancan','block','pipe','panel','floppy','printer','mos','esp','can','shift','serial','buck','psu'].map(k=>`<option value="${k}">${TYPES[k].label}</option>`).join('');
$('#add').onclick=()=>{const type=$('#addsel').value;if(S.parts.length>=90)return toast('The table is full at 90 parts.');snap();let n=1;while(get(type+n))n++;
 let x=(Math.random()-.5)*12,z=8.5+Math.random()*4;search:for(let r=0;r<9;r++)for(const s of[0,1,-1,2,-2,3,-3,4,-4]){const X=s*1.9,Z=9+(r%2?-1:1)*Math.ceil(r/2)*2.1;if(Z<13.4&&Z>-12&&!S.parts.some(q=>Math.abs(q.x-X)<(ty(q).w+TYPES[type].w)/2&&Math.abs(q.z-Z)<(ty(q).d+TYPES[type].d)/2)){x=X;z=Z;break search;}}
 const p={id:type+n,type,x,z,y:type==='piston'?1.1:0,ry:0,tip:0};if(type==='bar'){const have=new Set(S.parts.map(q=>q.note));p.note=['C5','D5','E5','F5','G5','A5','B5','C6','D6','E6',...notes(60,96)].find(q=>!have.has(q))||'C5';}S.parts.push(p);let msg=`${title(p)} added.`;
 const first=k=>S.parts.find(q=>q.type===k);if(type==='piston'){const m=S.parts.find(q=>q.type==='mos'&&links(q.id).filter(i=>get(i).type==='piston').length<4);if(m){S.cables.push([m.id,p.id]);msg+=` Cabled to ${m.id}.`;}else msg+=' Every MOSFET channel is taken, so add another board and cable it up.';}
 if(type==='floppy'){if(first('shift'))S.cables.push([first('shift').id,p.id]);if(first('buck'))S.cables.push([first('buck').id,p.id]);}if(type==='printer'&&first('serial'))S.cables.push([first('serial').id,p.id]);
 sel=p.id;changed();toast(msg,3600);};
const press=(b,v)=>b.setAttribute('aria-pressed',v);
$('#lock').onclick=e=>{locked=!locked;press(e.target,locked);toast(locked?'Locked. Tapping still plays parts.':'Unlocked. Drag away.');};
$('#wires').onclick=e=>{showWires=!showWires;press(e.target,showWires);cables();dirty=true;};
$('#undo').onclick=()=>{if(!undo.length)return toast('Nothing to undo on the bench.');S=JSON.parse(undo.pop());cableFrom=null;changed();};
let sure=0;$('#reset').onclick=e=>{if(Date.now()-sure>4000){sure=Date.now();e.target.textContent='Tap again to reset the bench';setTimeout(()=>e.target.textContent='Put the bench back how it started',4000);return;}sure=0;snap();S=starter();sel=null;changed();e.target.textContent='Put the bench back how it started';toast('Bench reset. Your song is untouched.');};
$('#legend').textContent='Colors: '+Object.values(CAB).map(c=>c[1]).join(', ')+'.';
$('#views').onclick=e=>{if(e.target.dataset.v)look(e.target.dataset.v);};
$('#tabs').onclick=e=>{const t=e.target.dataset.t;if(!t)return;document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===t));document.querySelectorAll('main>section').forEach(s=>s.hidden=s.id!==t);if(t==='grid')drawGrid();scrollTo(0,0);};

/* ---------- grid ---------- */
let gsec=null;$('#gnote').innerHTML=notes(36,72).map(n=>`<option${n==='A2'?' selected':''}>${n}</option>`).join('');$('#gsec').onchange=e=>{gsec=e.target.value;drawGrid();};
function rowsFor(){const r=[];roster().forEach(p=>{if(p.type==='piston')r.push([p.id,'hits',p.over||'nothing above',p.over]);if(p.type==='printer')r.push([p.id,'cuts','cut'],[p.id,'feeds','feed']);if(p.type==='floppy')r.push([p.id,'plays','hum']);});return r;}
function drawGrid(){const O=L.outline(code),named=O.secs.filter(s=>s.name);if(gsec===null||(gsec&&!named.some(s=>s.name===gsec)))gsec=named.length?named[0].name:'';
 $('#gsec').innerHTML=named.map(s=>`<option value="${s.name}"${s.name===gsec?' selected':''}>${s.name}, every bar</option>`).join('')+`<option value=""${gsec===''?' selected':''}>${named.length?'All the way through':'The whole loop'}</option>`;
 const sec=O.secs.find(s=>s.name===gsec),start=(C.order.find(o=>o.name===gsec)||{start:0}).start*4,x=$('#gridbox').scrollLeft;let h='<div class="gr"><b>Beat</b>'+Array.from({length:16},(_,i)=>`<span class="hd" data-c="${i}">${i%4?'':i/4+1}</span>`).join('')+'</div>';
 rowsFor().forEach(([id,verb,label,w],ri)=>{const mine=sec.lines.filter(i=>new RegExp('^\\s*'+id+'\\s+'+verb+'\\b','i').test(O.lines[i])),cells=mine.length===1?L.gridRead(O.lines[mine[0]],verb):mine.length?null:Array(16).fill('.');
  const heard=Array(16).fill('');const act={hits:'hit',cuts:'cut',feeds:'feed',plays:'note'}[verb];C.events.forEach(e=>{if(e.part===id&&e.act===act&&e.t>=start&&e.t<start+4)heard[Math.floor((e.t-start)*4+1e-6)]=e.note?L.noteName(e.note):'•';});
  h+=`<div class="gr" data-r="${ri}" data-line="${mine.length===1?mine[0]:-1}" data-ok="${cells?1:0}"><b>${id}<small>${esc(label)}</small></b>`+heard.map((q,i)=>{const c=cells?cells[i]:'.',on=c!=='.'&&c!=='-';return`<button data-c="${i}" class="${i%8<4?'q ':''}${on?'on':c==='-'?'hold':q?'typed':''}" aria-label="${id} ${label} beat ${i/4+1}${on?' on':''}">${on&&verb==='plays'?c:!on&&q&&c==='.'?q:''}</button>`;}).join('')+'</div>';});
 $('#gridbox').innerHTML=h;$('#gridbox').scrollLeft=x;}
$('#gridbox').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const r=b.parentNode,[id,verb,,w]=rowsFor()[r.dataset.r],i=+b.dataset.c;if(r.dataset.ok==='0')return toast('This row is typed in Code and is too clever for boxes. Change it there.',3600);
 const lines=code.split('\n'),li=+r.dataset.line;let c=li>=0?L.gridRead(lines[li],verb):Array(16).fill('.');
 if(verb==='plays'){const n=$('#gnote').value;if(c[i]===n){c[i]='.';for(let k=i+1;k<16&&c[k]==='-';k++)c[k]='.';}else{c[i]=n;}}else c[i]=c[i]==='.'?'x':'.';
 const added=c[i]!=='.',txt=L.gridWrite(id,verb,w,c);if(li>=0){if(txt)lines[li]=txt;else lines.splice(li,1);}else if(txt){const s=L.outline(code).secs.find(q=>q.name===gsec);let at=s.lines.filter(k=>lines[k].trim()&&!/^\s*song\b/i.test(lines[k])).pop();at=at==null?(s.name?s.from:-1):at;lines.splice(at+1,0,txt);}
 setCode(lines.join('\n'));if(added&&!playing){await wake();if(!mute[id])fire({part:id,act:{hits:'hit',cuts:'cut',feeds:'feed',plays:'note'}[verb],vel:.8,note:verb==='plays'?L.midi(c[i]):null},0,.2);}};
let lit=[];function head(b){lit.forEach(e=>e.classList.remove('at'));lit=[];if($('#grid').hidden)return;const o=C.order.find(o=>b>=o.start*4&&b<(o.start+o.bars)*4);if(gsec&&(!o||o.name!==gsec))return;lit=[...document.querySelectorAll(`#gridbox [data-c="${Math.floor((b%4)*4)}"]`)];lit.forEach(e=>e.classList.add('at'));}

/* ---------- code ---------- */
function setCode(t){code=t;if($('#code').value!==t)$('#code').value=t;recompile();}
let typeT;$('#code').oninput=()=>{clearTimeout(typeT);typeT=setTimeout(()=>setCode($('#code').value),300);};
function drawProblems(){const n=C.problems;$('#probs').innerHTML=n.length?n.slice(0,8).map(p=>`<div class="note">Line ${p.line+1}: ${esc(p.msg)}</div>`).join('')+(n.length>8?`<p class="dim">And ${n.length-8} more.</p>`:''):`<div class="note ok">Compiled. ${C.events.length} hits over ${C.beats/4} bars.</div>`;}
const IDEAS=[['Backbeat','printer1 cuts on 2 and 4'],['Ticking','block hits every 0.5 | soft'],['Walking bass','floppy1 plays A2 C3 D3 E3 / G2 A2 C3 D3'],['Big chord','floppies plays A2+E3+A3+C4 - - .'],['Fast run','xylo plays C5 D5 E5 G5 A5 G5 E5 D5 | fast 2'],['Lucky bell','bell hits every 1 | chance 35'],['Printer roll','printer2 plays . . . [cut cut cut cut]']];
$('#ideas').innerHTML=IDEAS.map((q,i)=>`<button data-i="${i}">${q[0]}</button>`).join('');$('#ideas').onclick=e=>{const q=IDEAS[e.target.dataset.i];if(!q)return;const lines=code.split('\n'),named=L.outline(code).secs.filter(s=>s.name),v=$('#loop').value,s=named.length?(v!==''&&named.find(k=>k.name===C.order[+v].name))||named[named.length-1]:L.outline(code).secs[0];let at=s.lines.filter(k=>lines[k].trim()&&!/^\s*song\b/i.test(lines[k])).pop();at=at==null?(s.name?s.from:-1):at;lines.splice(at+1,0,q[1]);setCode(lines.join('\n'));toast(`Added to ${s.name||'the song'} on line ${at+2}: ${q[1]}`,3800);};
function hitList(){const ms=60000/C.tempo;$('#hits').value=`// Solenoid Symmetry hit list, tempo ${C.tempo}, song length ${Math.round(C.beats*ms)} ms\nstruct Hit { unsigned long ms; const char* part; const char* act; int note; int len; };\nconst Hit SONG[] = {\n`+C.events.map(e=>`  { ${Math.round(e.t*ms)}, "${e.part}", "${e.act}", ${e.note||0}, ${e.act==='hit'?100:Math.round(e.d*ms)} },`).join('\n')+`\n};\nconst int SONG_HITS = ${C.events.length};\n`;}
$('#hitbox').ontoggle=()=>{if($('#hitbox').open)hitList();};$('#copy').onclick=async()=>{const t=$('#hits');try{await navigator.clipboard.writeText(t.value);}catch(e){t.select();document.execCommand('copy');}toast('Hit list copied.');};

/* ---------- sounds ---------- */
const DB=()=>new Promise((ok,no)=>{const r=indexedDB.open(KEY,1);r.onupgradeneeded=()=>r.result.createObjectStore('own');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
async function store(k,v){try{const d=await DB(),s=d.transaction('own','readwrite').objectStore('own');v?s.put(v,k):s.delete(k);return true;}catch(e){return false;}}
function drawSounds(){$('#sndlist').innerHTML=Object.entries(SOUND_INFO).map(([k,v])=>`<div class="snd"><div><b>${v[0]}</b><small>${own[k]?'Your recording':v[1]}</small></div><button data-p="${k}">Hear it</button>${own[k]?`<button data-x="${k}">Use built in</button>`:`<label class="file">Use mine<input type="file" accept="audio/*" data-f="${k}" aria-label="Recording for ${v[0]}"></label>`}</div>`).join('');}
$('#sndlist').onclick=async e=>{const p=e.target.dataset.p,x=e.target.dataset.x;if(p){await wake();band.play(p,{vel:.85,note:p==='floppy'?48:72,dur:.5});}if(x){delete own[x];if(band)delete band.own[x];store(x);drawSounds();}};
$('#sndlist').onchange=async e=>{const k=e.target.dataset.f,f=e.target.files&&e.target.files[0];if(!f)return;if(f.size>8e6)return toast('That recording is over 8 megabytes. Trim it to the one hit.');const ab=await f.arrayBuffer();await wake();try{await useOwn(k,ab);}catch(_){return toast('This phone could not read that audio file.');}own[k]=ab;const kept=await store(k,ab);drawSounds();band.play(k,{vel:.85,note:k==='floppy'?48:72,dur:.5});toast(kept?'Swapped in and saved.':'Swapped in, but this browser would not save it.');};
$('#vol').oninput=()=>{if(band)band.out.gain.value=$('#vol').value/100;};
DB().then(d=>{const s=d.transaction('own').objectStore('own'),k=s.getAllKeys(),v=s.getAll();v.onsuccess=()=>{k.result.forEach((q,i)=>own[q]=v.result[i]);drawSounds();if(band)for(const q in own)useOwn(q,own[q]).catch(()=>{});};}).catch(()=>{});

/* ---------- go ---------- */
lastOver=overs();$('#code').value=code;resize();sync();recompile();panel();drawSounds();look('angle');frame();window.READY=true;
window.APP={get S(){return S},get C(){return C},get code(){return code},get playing(){return playing},nodes,run,cam,scene,get ac(){return ac},get mute(){return mute},setCode,screen(id){const v=nodes[id].position.clone();v.y+=.6;v.project(cam);const r=cv.getBoundingClientRect();return[r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height];},ground(x,z,y){const v=new T.Vector3(x,y||0,z).project(cam);const r=cv.getBoundingClientRect();return[r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height];}};
