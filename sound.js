// Every sound the band makes. Recorded hits where there is a free recording, math for the rest.
(function(root){
const hz=m=>440*Math.pow(2,(m-69)/12);
const INFO={bar:['Xylophone bar','Recorded from a real xylophone'],bell:['Bell','Recorded from a real agogo bell'],block:['Wood block','Recorded from a real wood block'],pipe:['Pipe','Recorded from a real tubular bell'],
 can:['Coffee can','Made from math'],panel:['Dead kiosk panel','Made from math'],clack:['Solenoid clack','Made from math'],floppy:['Floppy drive hum','Made from math'],feed:['Printer feed','Made from math'],print:['Printer print','Made from math'],cut:['Printer cutter','Made from math'],miss:['Piston hitting nothing','Made from math']};
const BOOST={bar:1.9,bell:3.2,block:2.2,can:3.2,panel:2.2,cut:1.9,pipe:1.15,clack:1.6,print:1.6,feed:1.2,floppy:.5,miss:3};
class Band{
  constructor(ctx){this.ctx=ctx;this.buf={};this.own={};
    this.out=ctx.createGain();this.out.gain.value=.8;const c=ctx.createDynamicsCompressor();c.threshold.value=-14;c.ratio.value=5;c.attack.value=.003;c.release.value=.12;
    const lim=ctx.createGain();lim.gain.value=.85;this.out.connect(c).connect(lim).connect(ctx.destination);
    const n=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),d=n.getChannelData(0);let s=1234567;for(let i=0;i<d.length;i++){s=(s*1664525+1013904223)>>>0;d[i]=s/2147483648-1;}this.noise=n;}
  async load(samples){await Promise.all(Object.entries(samples||{}).map(async([k,q])=>{try{const ab=await q.data;if(!ab)return;this.buf[k]=this.trim(await new Promise((ok,no)=>this.ctx.decodeAudioData(ab.slice(0),ok,no)),q);}catch(e){console.log('sample failed',k);}}));}
  trim(b,q){ // one channel, cut the quiet start, set the loudness, fade the tail
    const n=b.length,x=new Float32Array(n);for(let c=0;c<b.numberOfChannels;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)x[i]+=d[i]/b.numberOfChannels;}
    let pk=0;for(let i=0;i<n;i++)pk=Math.max(pk,Math.abs(x[i]));if(!pk)throw new Error('silent');let s=0;while(Math.abs(x[s])<pk*.02)s++;s=Math.max(0,s-40);
    const L=Math.max(1,Math.min(n-s,Math.round(q.max*b.sampleRate))),o=this.ctx.createBuffer(1,L,b.sampleRate),y=o.getChannelData(0),f=L*.45;for(let i=0;i<L;i++)y[i]=x[s+i]*q.peak/pk*Math.min(1,(L-i)/f);return o;}
  env(t,a,peak,dec){const g=this.ctx.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,peak),t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+dec);g.connect(this.out);return g;}
  tone(t,f,peak,dec,type){const o=this.ctx.createOscillator();o.type=type||'sine';o.frequency.value=f;o.connect(this.env(t,.001,peak,dec));o.start(t);o.stop(t+dec+.05);return o;}
  hiss(t,f,q,peak,dec,type){const s=this.ctx.createBufferSource();s.buffer=this.noise;s.loop=true;const b=this.ctx.createBiquadFilter();b.type=type||'bandpass';b.frequency.value=f;b.Q.value=q;s.connect(b).connect(this.env(t,.001,peak,dec));s.start(t,Math.random());s.stop(t+dec+.05);}
  shot(b,t,v,rate,max){const s=this.ctx.createBufferSource();s.buffer=b;s.playbackRate.value=rate||1;const g=this.ctx.createGain();g.gain.value=v;s.connect(g).connect(this.out);if(max){g.gain.setValueAtTime(v,t+max);g.gain.linearRampToValueAtTime(0,t+max+.03);s.start(t);s.stop(t+max+.05);}else s.start(t);}
  play(kind,o){o=o||{};const t=Math.max(o.when||0,this.ctx.currentTime),v0=o.vel==null?.8:o.vel,v=this.own[kind]?v0:v0*(BOOST[kind]||1),d=o.dur||.25;
    if(this.own[kind]){const m=o.note,base={bar:72,floppy:48}[kind];this.shot(this.own[kind],t,v,base&&m?Math.pow(2,(m-base)/12):1,kind==='floppy'?d:0);return;}
    switch(kind){
      case 'bar':{const m=o.note||72,g=m>=76&&this.buf.barG5;const b=g?this.buf.barG5:this.buf.barC5;if(b)this.shot(b,t,v,Math.pow(2,(m-(g?79:72))/12));else{const f=hz(m+12);this.tone(t,f,.5*v,.7);this.tone(t,f*3,.12*v,.18);this.hiss(t,3000,1,.2*v,.015);}break;}
      case 'bell':if(this.buf.bell)this.shot(this.buf.bell,t,v);else[1,2.27,4.01,5.4].forEach((r,i)=>this.tone(t,1488*r,.3*v/(i+1),1/(i+1)));break;
      case 'block':if(this.buf.block)this.shot(this.buf.block,t,v);else this.tone(t,1361,.5*v,.06);break;
      case 'pipe':if(this.buf.pipe)this.shot(this.buf.pipe,t,v);else[1,1.63,2.45].forEach((r,i)=>this.tone(t,646*r,.3*v/(i+1),1.6/(i+1)));break;
      case 'can':[[412,.34,.16],[688,.26,.13],[1130,.2,.1],[1890,.12,.07],[2740,.08,.05]].forEach(p=>this.tone(t,p[0],p[1]*v,p[2],'triangle'));this.hiss(t,1700,.7,.7*v,.05);break;
      case 'panel':{const x=this.tone(t,118,.75*v,.32);x.frequency.setValueAtTime(165,t);x.frequency.exponentialRampToValueAtTime(96,t+.12);[227,341,523].forEach((f,i)=>this.tone(t,f,.2*v/(i+1),.24));this.hiss(t,900,.6,.5*v,.05);break;}
      case 'clack':this.hiss(t,3300,1.4,.28*v,.014);this.tone(t,190,.12*v,.03,'triangle');break;
      case 'miss':this.hiss(t,2300,1.2,.35*v,.02);this.hiss(t+.09,1500,1.2,.2*v,.02);break;
      case 'floppy':{const c=this.ctx,m=o.note||48,f=hz(m),end=t+Math.max(.06,d*.94);const g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.3*v,t+.008);g.gain.setValueAtTime(.3*v,Math.max(t+.01,end-.02));g.gain.linearRampToValueAtTime(0,end);
        const o1=c.createOscillator(),o2=c.createOscillator();o1.type='sawtooth';o2.type='square';o1.frequency.value=f;o2.frequency.value=f;const g2=c.createGain();g2.gain.value=.55;
        const p1=c.createBiquadFilter();p1.type='peaking';p1.frequency.value=780;p1.Q.value=2.5;p1.gain.value=9;const p2=c.createBiquadFilter();p2.type='peaking';p2.frequency.value=2350;p2.Q.value=3;p2.gain.value=8;const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=4600;
        o1.connect(p1);o2.connect(g2).connect(p1);p1.connect(p2).connect(lp).connect(g).connect(this.out);[o1,o2].forEach(x=>{x.start(t);x.stop(end+.03);});this.hiss(t,2600,1.5,.16*v,.012);break;}
      case 'feed':{const c=this.ctx,L=Math.min(.6,Math.max(.09,d)),g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.24*v,t+.01);g.gain.setValueAtTime(.24*v,t+L-.02);g.gain.linearRampToValueAtTime(0,t+L);const x=c.createOscillator();x.type='sawtooth';x.frequency.setValueAtTime(240,t);x.frequency.linearRampToValueAtTime(530,t+.05);const b=c.createBiquadFilter();b.type='bandpass';b.frequency.value=1500;b.Q.value=.8;x.connect(b).connect(g).connect(this.out);x.start(t);x.stop(t+L+.02);this.hiss(t,5200,.8,.12*v,L);break;}
      case 'print':{const L=Math.min(1,Math.max(.12,d));for(let i=0;i*.031<L;i++){this.hiss(t+i*.031,4200,1.2,.17*v,.014);this.tone(t+i*.031,620,.06*v,.018,'square');}break;}
      case 'cut':this.hiss(t,2600,.5,.75*v,.045);this.hiss(t+.03,5600,.7,.6*v,.075);this.tone(t,205,.45*v,.06,'triangle');[1730,2910].forEach(f=>this.tone(t+.03,f,.09*v,.09));this.hiss(t+.12,1900,1,.22*v,.025);break;
    }}
}
// Recorded hits stream from the Versilian Community Sample Library, released CC0 (public domain). If one can't load, the math version plays.
const LIB='https://raw.githubusercontent.com/sgossner/VCSL/7f9e4b50cf48d03092cbcb8091c77bc67cd81409/Idiophones/Struck%20Idiophones/';
const REC={barC5:['Xylophone/Hard%20Mallets/Xylo_Hard_C5_ff_01_far.wav',.87,1.1],barG5:['Xylophone/Hard%20Mallets/Xylo_Hard_G5_ff_01_far.wav',.85,.9],bell:['Agogo%20Bells/Agogo_High_v3_rr1_Mid.wav',.77,1.1],block:['Woodblock/wood_click_ff.wav',.83,.3],pipe:['Tubular%20Bells%203%20-%20Legacy/chimes_C2.ogg',.8,1.8]};
root.SAMPLES={};for(const k in REC)root.SAMPLES[k]={data:fetch(LIB+REC[k][0]).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null),peak:REC[k][1],max:REC[k][2]};
root.Band=Band;root.SOUND_INFO=INFO;
})(window);
