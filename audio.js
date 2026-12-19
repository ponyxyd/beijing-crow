// Four local CC0 recordings, plus the existing short synthesized effects. No music or storage.
(function(){
  'use strict';
  let ctx=null,master=null,noise=null,unlocked=false,muted=false,seed=731,epoch=0,loading=null;
  const raw=new Map(),buffers=new Map(),pending=new Map(),active=new Set();
  const files={'crow-a':'assets/audio/crow-a.mp3','crow-b':'assets/audio/crow-b.mp3',drop:'assets/audio/puff.mp3',stamp:'assets/audio/stamp.mp3'};
  function load(){if(!loading)loading=Promise.all(Object.entries(files).map(async([name,file])=>{const response=await fetch(file);if(!response.ok)throw Error('Local audio failed: '+file);raw.set(name,await response.arrayBuffer());}));return loading;}
  function decoded(name){
    if(buffers.has(name))return Promise.resolve(buffers.get(name));
    if(!pending.has(name))pending.set(name,load().then(()=>ctx.decodeAudioData(raw.get(name).slice(0))).then(buffer=>{buffers.set(name,buffer);return buffer;}));
    return pending.get(name);
  }
  function unlock(){
    unlocked=true;
    try{
      if(!ctx){
        const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
        ctx=new Audio();master=ctx.createGain();master.gain.value=muted?0:.7;
        const comp=ctx.createDynamicsCompressor();master.connect(comp);comp.connect(ctx.destination);
        noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const data=noise.getChannelData(0);
        for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data[i]=seed/2147483648-1;}
        Object.keys(files).forEach(name=>decoded(name).catch(()=>{}));
      }
      if(ctx.state==='suspended')ctx.resume().catch(()=>{});
    }catch{ctx=null;}
  }
  function watch(source){active.add(source);source.onended=()=>active.delete(source);}
  function silence(){epoch++;for(const source of active){try{source.stop();}catch{}}active.clear();}
  function setMuted(value){muted=value;if(value)silence();if(master)master.gain.setTargetAtTime(muted?0:.7,ctx.currentTime,.01);}
  function env(g,t,attack,volume,duration){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+attack+duration);}
  function osc(type,start,end,duration,volume,t=ctx.currentTime){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(start,t);o.frequency.exponentialRampToValueAtTime(end,t+duration);env(g,t,.005,volume,duration);o.connect(g);g.connect(master);watch(o);o.start(t);o.stop(t+duration+.06);}
  function burst(duration,volume,type,freq,q=1,t=ctx.currentTime,end){const source=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();source.buffer=noise;f.type=type;f.frequency.setValueAtTime(freq,t);if(end)f.frequency.exponentialRampToValueAtTime(end,t+duration);f.Q.value=q;env(g,t,.004,volume,duration);source.connect(f);f.connect(g);g.connect(master);watch(source);source.start(t);source.stop(t+duration+.05);}
  function play(name,variant=0){
    if(!unlocked||muted||!ctx||ctx.state==='closed')return;
    const sample=name==='ga'?(variant%2?'crow-b':'crow-a'):name;
    if(files[sample]){const generation=epoch;decoded(sample).then(buffer=>{if(muted||generation!==epoch)return;const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;if(name==='ga')source.playbackRate.value=[1,.94,1.09][variant%3];gain.gain.value=sample==='stamp'?.9:sample==='drop'?.65:.65;source.connect(gain);gain.connect(master);watch(source);source.start();}).catch(()=>{});return;}
    const t=ctx.currentTime;
    if(name==='book')burst(.18,.1,'highpass',3000,.6);
    if(name==='flap')for(let i=0;i<3;i++)burst(.07,.22,'bandpass',500,.9,t+i*.11,260);
    if(name==='cup'){osc('sine',1510,1480,.16,.13);osc('sine',2270,2190,.08,.045);}
    if(name==='apparition'){
      const holdSeconds=variant;
      burst(.88,.20,'bandpass',340,1.1,t,1650);
      osc('sine',196,74,1.28,.30,t+.64);
      osc('triangle',587,581,1.36,.044,t+.68);
      for(let i=0;i<5;i++)burst(.14,.14,'bandpass',850,1,t+2.42+holdSeconds+i*.106,230);
    }
    if(name==='latch')burst(.07,.16,'bandpass',1550,1.5);
    if(name==='bell'){osc('sine',1120,1100,.32,.12);osc('sine',1630,1610,.42,.09,t+.09);}
    if(name==='piece'){osc('triangle',1900,1300,.05,.22);burst(.03,.15,'bandpass',3000,2);}
    if(name==='hey'){osc('sawtooth',180,260,.18,.075);osc('sine',540,520,.22,.1);}
  }
  window.DemoV2Sound={load,unlock,setMuted,play,silence,get unlocked(){return unlocked;},get muted(){return muted;},get state(){return ctx?.state||'locked';}};
})();
