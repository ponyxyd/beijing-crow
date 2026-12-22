// Four local CC0 recordings, synthesized effects and an original instrumental score.
(function(){
  'use strict';
  let ctx=null,master=null,noise=null,unlocked=false,muted=false,seed=731,epoch=0;
  let score=null,cue=null,held=false;
  const raw=new Map(),buffers=new Map(),active=new Set();
  const files={'crow-a':'assets/audio/crow-a.mp3','crow-b':'assets/audio/crow-b.mp3',drop:'assets/audio/puff.mp3',stamp:'assets/audio/stamp.mp3'};
  // One missing recording must not block the others. A later cue can retry it.
  function fetchSample(name){
    if(!raw.has(name))raw.set(name,fetch(files[name]).then(response=>{
      if(!response.ok)throw Error('Local audio failed: '+files[name]);
      return response.arrayBuffer();
    }).catch(error=>{raw.delete(name);throw error;}));
    return raw.get(name);
  }
  function load(){return Promise.allSettled(Object.keys(files).map(fetchSample));}
  function decoded(name){
    if(!buffers.has(name))buffers.set(name,fetchSample(name)
      .then(bytes=>ctx.decodeAudioData(bytes.slice(0)))
      .catch(error=>{buffers.delete(name);raw.delete(name);throw error;}));
    return buffers.get(name);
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
      if(!document.hidden&&(ctx.state==='suspended'||ctx.state==='interrupted'))ctx.resume().catch(()=>{});
    }catch{ctx=null;}
    syncMusic();
  }
  // The waking phrase returns more slowly at night.
  // Each bar has a bass note, a two-note voicing and eight melody slots.
  // D major, scale degrees 1–9. A dot lets the preceding note ring.
  const melody=[0,62,64,66,67,69,71,73,74,76];
  const day=[
    [38,54,59,'3.52..1.'], [43,55,59,'..23.5..'],
    [42,54,57,'62.3..2.'], [40,55,59,'1...2...'],
    [38,54,59,'3.52..1.'], [47,54,57,'..35.6..'],
    [43,55,59,'5.3..21.'], [45,55,61,'2.......'],
    [47,54,57,'.568..6.'], [42,57,61,'5...3...'],
    [43,55,59,'..36.53.'], [38,54,57,'2.1.....'],
    [40,55,59,'.235..6.'], [42,54,57,'5.3..2..'],
    [43,55,59,'1..2.35.'], [45,55,61,'2.....12'],
    [38,54,59,'3.52..1.'], [43,55,59,'...3.56.'],
    [42,54,57,'5..3..2.'], [47,54,57,'1.......'],
    [40,55,59,'..23.56.'], [45,55,61,'5..2..3.'],
    [38,54,59,'2.1.....'], [45,55,59,'......25']
  ];
  const night=[
    [43,54,59,'...5..6.'], [45,55,59,'8...9...'],
    [47,54,57,'6..5..3.'], [42,54,57,'........'],
    [43,55,59,'3...5...'], [38,54,57,'2...1...'],
    [40,55,59,'...2..3.'], [45,55,61,'2.......'],
    [47,54,57,'..35..6.'], [42,57,61,'5...2...'],
    [43,55,59,'1.....2.'], [38,54,57,'3.......'],
    [40,55,59,'...5..3.'], [45,55,61,'2.....1.'],
    [38,54,59,'1.......'], [38,54,57,'........']
  ];
  function createScore(){
    // Bake each instrument once. Short-lived upper partials soften the attack
    // into a round fundamental. The double string beats gently as it decays.
    function voice(root,attack,decay,partials){
      const rate=22050,buffer=ctx.createBuffer(1,Math.ceil(rate*decay*7),rate);
      const data=buffer.getChannelData(0),pitch=440*2**((root-69)/12);
      const sin=Math.sin;
      for(const [ratio,level,fall] of partials){
        const step=2*Math.PI*pitch*ratio/rate,loss=Math.exp(-fall/(decay*rate));
        for(let i=0,a=level,bend=3.4;i<data.length&&a>.0001;i++,a*=loss,bend*=.997) data[i]+=sin(step*(i-bend))*a;
      }
      for(let i=0;i<rate*attack;i++)data[i]*=i/(rate*attack);
      // Fold a few quiet early reflections into the samples, off the playback path.
      for(const [ms,level] of [[23,.24],[41,-.21],[67,.19],[89,-.17],[113,.15],[167,.13],[251,-.12],[311,.08]]){
        const lag=Math.round(ms*rate/1000);
        for(let i=lag;i<data.length;i++)data[i]+=level*data[i-lag];
      }
      return {root,buffer};
    }
    const pluck=voice(62,.0025,.38,[[1,.56,1],[1.006,.25,1.45],[2,.54,2.1],[3.003,.31,3.1],[4,.10,4],[5.01,.15,6],[6.02,.11,9],[8.07,.10,15],[12.08,.095,25]]);
    const bass=voice(43,.012,.25,[[1,.69,1],[2,.46,1.6],[3.002,.22,2.3],[4.01,.10,5]]);
    const keys=voice(62,.017,.96,[[1,.6,1],[1.003,.25,1.3],[2.002,.33,2],[3.01,.12,4],[4.02,.1,5],[6.03,.08,15]]);
    const air=voice(57,.37,.96,[[1,.6,.8],[.996,.42,.85],[2.006,.18,1],[3.01,.06,1.4]]);
    const voices=new Set();
    let bus=null,timer=null,theme=null,position=0,next=0;
    function note(instrument,pitch,volume,at){
      const source=ctx.createBufferSource(),gain=ctx.createGain();
      source.buffer=instrument.buffer;
      source.playbackRate.value=2**((pitch-instrument.root)/12);
      gain.gain.value=volume;
      voices.add(source);source.onended=()=>voices.delete(source);
      source.connect(gain);gain.connect(bus);source.start(at);
    }
    function slot(index,t){
      const beat=index%8,evening=theme==='night';
      if(index<8&&!evening){
        if(beat===0)note(keys,50,.042,t);
        if(beat===0||beat===2||beat===4)note(keys,[69,64,62][beat/2],.063,t);
        return;
      }
      const bar=Math.floor(index/8)-(evening?0:1);
      const [root,lo,hi,line]=evening?night[bar%night.length]:day[bar%day.length];
      const pitch=melody[line[beat]];
      if(beat===0)note(bass,root,evening?.048:.069,t);
      if(evening){
        if(beat===2||beat===5)note(keys,beat===2?lo:hi,.035,t);
        if(beat===0){
          note(air,hi,.032,t+.037);
          note(air,lo,.022,t+.060);
        }
        if(beat===4&&bar%2===1)note(pluck,root+12,.027,t);
      }else{
        const measure=bar%day.length+1;
        if(beat===4&&measure%4!==0)note(bass,root+7,.044,t+.017);
        if(beat===0&&measure%2===1)note(air,hi,.018,t);
        if(beat===5&&measure%4===1)note(pluck,hi,.016,t+.025);
        if(beat===7&&[2,8,14,18].includes(measure))note(pluck,measure===8?64:69,.027,t+.17);
        if(beat===2||(beat===6&&measure%3!==0)){
          note(pluck,lo,.027,t+.008);
          note(pluck,hi,.022,t+.033);
        }
      }
      const lead=evening||Math.floor(bar/8)%3===1?keys:pluck;
      if(pitch)note(lead,pitch,(beat%2?.055:.077)*(evening?.75:1),t+.012);
    }
    function schedule(){
      // Schedule on the audio clock. Never replay a backlog after a slow frame.
      const now=ctx.currentTime;
      if(next<now)next=now+.015;
      while(next<now+.24){
        slot(position,next);
        next+=theme==='night'?30/72:60/96*(position%2?.45:.55);
        position++;
      }
    }
    function sync(name,paused){
      if(bus&&(paused||theme!==name)){
        clearInterval(timer);
        const now=ctx.currentTime,fade=(paused||!name) ? .005 : .095;
        bus.gain.cancelScheduledValues(now);
        bus.gain.setTargetAtTime(0,now,fade);
        for(const source of voices)source.stop(now+fade*6);
        voices.clear();
        bus=null;
      }
      if(theme!==name){theme=name;position=0;}
      if(!theme||paused||bus)return;
      bus=ctx.createGain();bus.connect(master);
      const start=ctx.currentTime;
      bus.gain.value=0;bus.gain.setTargetAtTime(1,start,.075);
      if(theme==='sleep'){
        // Resolve to the opening notes once, and let the last one die away.
        if(!position){
          note(keys,50,.032,start+.18);
          [69,64,62].forEach((pitch,i)=>note(keys,pitch,.05,start+.2+i*.56));
          // The shortest return to the window has 2.15 seconds before the card.
          bus.gain.setTargetAtTime(0,start+1.72,.24);
          position=1;
        }
        return;
      }
      next=start+(position===0?.22:.025);
      schedule();timer=setInterval(schedule,90);
    }
    function duck(duration){
      if(!bus||theme==='sleep')return;
      const t=ctx.currentTime,g=bus.gain;
      g.cancelScheduledValues(t);
      g.setTargetAtTime(.32,t,.018);
      g.setTargetAtTime(1,t+duration,.13);
    }
    return {sync,duck};
  }
  function syncMusic(){
    const paused=muted||held||document.hidden;
    if(!score&&cue&&!paused&&ctx)score=createScore();
    score?.sync(cue,paused);
  }
  function music(name){cue=name;held=false;syncMusic();}
  function hold(value){held=value;if(held)silence();syncMusic();}
  function watch(source){active.add(source);source.onended=()=>active.delete(source);}
  function silence(){epoch++;for(const source of active){try{source.stop();}catch{}}active.clear();}
  function setMuted(value){muted=value;if(value)silence();if(master)master.gain.setTargetAtTime(muted?0:.7,ctx.currentTime,.01);syncMusic();}
  function env(g,t,attack,volume,duration){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+attack+duration);}
  function osc(type,start,end,duration,volume,t=ctx.currentTime){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(start,t);o.frequency.exponentialRampToValueAtTime(end,t+duration);env(g,t,.005,volume,duration);o.connect(g);g.connect(master);watch(o);o.start(t);o.stop(t+duration+.06);}
  function burst(duration,volume,type,freq,q=1,t=ctx.currentTime,end){const source=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();source.buffer=noise;f.type=type;f.frequency.setValueAtTime(freq,t);if(end)f.frequency.exponentialRampToValueAtTime(end,t+duration);f.Q.value=q;env(g,t,.004,volume,duration);source.connect(f);f.connect(g);g.connect(master);watch(source);source.start(t);source.stop(t+duration+.05);}
  function play(name,variant=0){
    if(!unlocked||muted||held||document.hidden||!ctx||ctx.state==='closed')return;
    score?.duck(name==='apparition'?3.1+variant:name==='ga'?.6:name==='stamp'?.38:.19);
    const sample=name==='ga'?(variant%2?'crow-b':'crow-a'):name;
    if(files[sample]){
      const generation=epoch,requested=performance.now();
      decoded(sample).then(buffer=>{
        // The action has already passed if loading ran into the next beat.
        if(muted||generation!==epoch||performance.now()-requested>180)return;
        const source=ctx.createBufferSource(),gain=ctx.createGain();
        source.buffer=buffer;
        if(name==='ga')source.playbackRate.value=[1,.94,1.09][variant%3];
        gain.gain.value={'crow-a':.29,'crow-b':.75,stamp:.68,drop:.65}[sample];
        source.connect(gain);gain.connect(master);watch(source);source.start();
      }).catch(()=>{});
      return;
    }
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
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)silence();
    else if(unlocked)unlock();
    syncMusic();
  });
  window.DemoV2Sound={load,unlock,setMuted,play,silence,music,hold,get unlocked(){return unlocked;},get muted(){return muted;},get state(){return ctx?.state||'locked';}};
})();
