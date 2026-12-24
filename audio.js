// Four local CC0 recordings, synthesized effects and an original instrumental score.
(function(){
  'use strict';
  let ctx=null,master=null,noise=null,unlocked=false,muted=false,seed=731,epoch=0;
  let cue=null,held=false,track=null,offset=0;
  const raw=new Map(),buffers=new Map(),active=new Set();
  const files={calls:'assets/audio/calls.mp3',drop:'assets/audio/puff.mp3',stamp:'assets/audio/stamp.mp3',score:'assets/audio/score.mp3'};
  const version=document.currentScript.src ? new URL(document.currentScript.src).search : '';
  // One missing recording must not block the others. A later cue can retry it.
  function fetchSample(name){
    if(!raw.has(name))raw.set(name,fetch(files[name]+version).then(response=>{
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
  // Seconds in score.mp3. The opening borrows three strums from the daytime phrase.
  const cues={
    wake: {start:2.80, length:1.70, level:.91},
    day:  {start:0,    length:18.46,level:.41, loop:true},
    night:{start:18.54,length:8,    level:.65, loop:true},
    mail: {start:26.62,length:12,   level:.52, loop:true},
    sleep:{start:38.70,length:2.22, level:.46}
  };
  function stopTrack(fade,resume=false){
    if(!track)return;
    const {source,gain,started}=track;
    track=null;
    if(!source)return;
    const now=ctx.currentTime;
    if(resume)offset=(offset+now-started)%cues[cue].length;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(0,now,fade);
    source.stop(now+fade*6);
  }
  function syncMusic(){
    if(!ctx||!cue)return;
    if(muted||held||document.hidden){
      stopTrack(.005,true);
      if(!cues[cue].loop)cue=null;
      return;
    }
    if(track)return;
    const part=cues[cue],pending={},requested=ctx.currentTime;
    track=pending;
    decoded('score').then(buffer=>{
      // The player may have muted, changed scenes or restarted during decoding.
      if(track!==pending)return;
      const now=ctx.currentTime;
      if(!part.loop&&now-requested>.25){track=null;cue=null;return;}
      const source=ctx.createBufferSource(),bus=ctx.createGain();
      source.buffer=buffer;
      source.connect(bus);bus.connect(master);
      bus.gain.value=0;
      bus.gain.setTargetAtTime(part.level,now,offset ? .045 : .012);
      track={source,gain:bus.gain,started:now};
      if(part.loop){
        source.loop=true;
        source.loopStart=part.start;
        source.loopEnd=part.start+part.length;
        source.start(now,part.start+offset);
      }else{
        source.onended=()=>{if(track?.source===source){track=null;cue=null;}};
        source.start(now,part.start,part.length);
      }
    }).catch(()=>{if(track===pending)track=null;});
  }
  function music(name,fade=name ? .09 : .02){
    held=false;
    if(name!==cue){
      stopTrack(fade);
      offset=0;
      cue=name;
    }
    syncMusic();
  }
  function duck(name){
    if(!track?.gain||!cues[cue].loop)return;
    const t=ctx.currentTime,g=track.gain,level=cues[cue].level;
    const call=name==='ga',stamp=name==='stamp';
    g.cancelScheduledValues(t);
    g.setTargetAtTime(level*(call ? .20 : stamp ? .42 : .80),t,.018);
    g.setTargetAtTime(level,t+(call ? .70 : stamp ? .38 : .18),.12);
  }
  function hold(value){held=value;if(held)silence();syncMusic();}
  function watch(source){active.add(source);source.onended=()=>active.delete(source);}
  function silence(){epoch++;for(const source of active){try{source.stop();}catch{}}active.clear();}
  function setMuted(value){muted=value;if(value)silence();if(master)master.gain.setTargetAtTime(muted?0:.7,ctx.currentTime,.01);syncMusic();}
  function env(g,t,attack,volume,duration){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+attack+duration);}
  function osc(type,start,end,duration,volume,t=ctx.currentTime){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(start,t);o.frequency.exponentialRampToValueAtTime(end,t+duration);env(g,t,.005,volume,duration);o.connect(g);g.connect(master);watch(o);o.start(t);o.stop(t+duration+.06);}
  function burst(duration,volume,type,freq,q=1,t=ctx.currentTime,end){const source=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();source.buffer=noise;f.type=type;f.frequency.setValueAtTime(freq,t);if(end)f.frequency.exponentialRampToValueAtTime(end,t+duration);f.Q.value=q;env(g,t,.004,volume,duration);source.connect(f);f.connect(g);g.connect(master);watch(source);source.start(t);source.stop(t+duration+.05);}
  function play(name,variant=0){
    if(!unlocked||muted||held||document.hidden||!ctx||ctx.state==='closed')return;
    duck(name);
    const sample=name==='ga'?'calls':name;
    if(files[sample]){
      const generation=epoch,requested=performance.now();
      decoded(sample).then(buffer=>{
        // The action has already passed if loading ran into the next beat.
        if(muted||generation!==epoch||performance.now()-requested>180)return;
        const source=ctx.createBufferSource(),gain=ctx.createGain();
        source.buffer=buffer;
        if(name==='ga')source.playbackRate.value=[1,.94,1.09][variant%3];
        gain.gain.value={calls:variant%2 ? .75 : .29,stamp:.68,drop:.65}[sample];
        source.connect(gain);gain.connect(master);watch(source);
        // Two original calls share one file, separated by a short silent gap.
        if(name==='ga')source.start(0,variant%2 ? .75 : 0,.72);
        else source.start();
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
