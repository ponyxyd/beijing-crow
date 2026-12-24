(function(){
  'use strict';
  if(!window.CrowRig||!window.CrowDrop||!window.OwlCompanions||!window.CrowOpening||
      !window.DemoV2Model||!window.DemoV2Result)return;
  // Keep the game playable if optional audio fails to load.
  if(!window.DemoV2Sound||!(window.AudioContext||window.webkitAudioContext)){
    window.DemoV2Sound={async load(){},unlock(){},music(){},play(){},hold(){},silence(){},setMuted(){}};
    document.getElementById('sound').hidden=true;
  }
  const M=DemoV2Model;
  const assetVersion=new URL(document.currentScript.src).search;
  const STYLE={width:1080,height:1920,ink:'#3e4d42',paper:'#e9e1d0'};
  const TIMING={ga:530,turn:360,drop:560,departure:570,arrival:690,settle:260,caption:1670,
    commuteLeave:1230,commuteFlock:1800,commuteTraffic:1850,commuteRecognize:540,commuteLine:2370,commuteHome:1060};
  const COPY={bookSeal:'跟你说过，得用知识武装自己。',peekSeal:'二人世界，实到三位。',
    mailRequest:'我们吸血鬼一直让乌鸦送信，\n多少年的老规矩了',carSeal:'恭喜你，你在北京有车了。',commuter:'快到了，还有一个小时。'};
  const EVENTS=[
    {id:'N03',folder:'n03-sanlitun',place:'北京 · 三里屯',title:'三里屯，捡到宝了。'},
    {id:'N02',folder:'n02-campus-couple',place:'北京 · 冬日校园',title:'长椅上，快亲上了。'},
    {id:'E04',folder:'e04-owl',place:'北京 · 校园大树',title:'猫头鹰在睡觉。'},
    {id:'N01',folder:'n01-metro-bike',place:'北京 · 地铁出站口',title:'地铁口，只剩一辆车。'},
    {id:'E01',folder:'e01-chess',place:'北京 · 公园棋桌',title:'公园里，大爷在下棋。'},
    {id:'E12',folder:'e12-roost',place:'北京 · 夜归',title:'下班了。'}
  ];
  const $=id=>document.getElementById(id),display=$('stage'),screen=display.getContext('2d'),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  canvas.width=STYLE.width;canvas.height=STYLE.height;
  const params=new URLSearchParams(location.hash.slice(1)),testMode=params.has('test');
  const fixedSeed=params.has('seed')?Number(params.get('seed'))>>>0:null;
  function newDay(){return M.fresh(fixedSeed??crypto.getRandomValues(new Uint32Array(1))[0]);}
  let state=newDay(),token=0,current=null,visual={},choices=[],phase='loading';
  let elapsed=0,last=0,timeline=null,freeBird=null,speechUntil=0,speech='',muted=false,queuedGa=false,feedbackUntil=0;
  let gaMotion=null,sceneStart=0,lastResult=null,speechAnchor=null,seal=null,puff=null,cameraPush=0,cameraFocus=null,freezeTime=null;
  let wakeAt=0,perchCalls=0;
  const pulse=(age,start,end)=>Math.sin(Math.PI*clamp((age-start)/(end-start)))**2;
  const moments=new Map();
  const scenes=new Map(),scriptLoads=new Map(),sceneLoads=new Map();
  const clamp=v=>Math.max(0,Math.min(1,v));
  const ease=v=>{v=clamp(v);return v*v*(3-2*v);};
  const mix=(a,b,u)=>a+(b-a)*u;
  const point=(a,b,u,arc=0)=>({x:mix(a.x,b.x,ease(u)),y:mix(a.y,b.y,ease(u))-Math.sin(clamp(u)*Math.PI)*arc,scale:mix(a.scale,b.scale,ease(u)),facing:b.x<a.x?'left':'right',action:u<.04||u>.97?'idle':'fly'});
  function turnPerched(from,to,u){
    return {...to,x:mix(from.x,to.x,ease(u)),y:mix(from.y,to.y,ease(u))-13*Math.sin(Math.PI*u),
      facing:u<.50?from.facing:to.facing,tilt:.11*Math.sin(Math.PI*2*u),tailLift:(to.tailLift||0)*ease((u-.5)*2)};
  }
  function track(name,payload){}
  function setText(title){
    $('title').textContent=title;
    $('title').classList.toggle('long',title.length>11);
  }
  function setChoices(items){
    choices=items;document.querySelector('.decisions').dataset.count=items.length;$('choices').replaceChildren();
    for(const {id,label,line2} of items){
      const button=document.createElement('button');
      button.className='choice';button.dataset.choice=id;button.textContent=label;
      if(line2){
        button.append(document.createElement('br'),line2);
        button.setAttribute('aria-label',label+line2);
      }
      button.addEventListener('click',()=>choose(id));
      $('choices').append(button);
    }
    $('stamp').style.bottom=items.length
      ?`calc(var(--controls-bottom) + ${$('choices').offsetHeight+74}px)`
      :'calc(var(--controls-bottom) + 60px)';
  }
  function soundGa(){DemoV2Sound.play('ga',(state.facts.gaCount+(fixedSeed??0))%3);}
  function updateSound(){$('sound').textContent=muted?'静音':'有声';$('sound').setAttribute('aria-pressed',String(!muted));}
  function caw(){perchCalls++;speechAnchor='crow';state.facts.gaCount++;soundGa();speech='嘎！';speechUntil=elapsed+.65;}
  function say(text,seconds=1.6,anchor=null){speech=text;speechUntil=elapsed+seconds;speechAnchor=anchor;}
  function script(event){
    if(scriptLoads.has(event.id))return scriptLoads.get(event.id);
    const promise=new Promise((resolve,reject)=>{const node=document.createElement('script');node.src='runtime/scenes/'+event.folder+'/scene.js'+assetVersion;node.dataset.game='';node.onload=resolve;node.onerror=()=>reject(Error('Scene script failed: '+event.id));document.head.append(node);});
    scriptLoads.set(event.id,promise);promise.catch(()=>scriptLoads.delete(event.id));return promise;
  }
  function loadScene(event){
    if(sceneLoads.has(event.id))return sceneLoads.get(event.id);
    const promise=(async()=>{await script(event);const api=await CrowScenes[event.id](canvas);scenes.set(event.id,api);return api;})();
    sceneLoads.set(event.id,promise);promise.catch(()=>sceneLoads.delete(event.id));return promise;
  }
  async function enter(id,{arrival=false,commute=false,prologue=false}={}){
    // Deferred calls belong to the scene where they were requested.
    queuedGa=false;
    const mine=++token,event=EVENTS.find(e=>e.id===id);if(!event)throw Error('Unknown event: '+id);timeline=null;gaMotion=null;perchCalls=0;freeBird=null;seal=null;puff=null;cameraPush=0;cameraFocus=null;freezeTime=null;$('stamp').hidden=true;$('title').hidden=false;phase='loading';state.scene=id;setChoices([]);$('loading').hidden=current!==null;$('loading').querySelector('p').textContent='落到枝头上……';$('retry').hidden=true;
    $('caw').hidden=true;
    $('caw').dataset.scene=id;
    $('stamp').style.opacity=$('caw').style.opacity='';
    speechUntil=elapsed;$('retry').onclick=()=>enter(id,{arrival,commute,prologue});
    try{
      const api=await (prologue?CrowOpening.load():loadScene(event));
      if(commute)await loadScene(EVENTS.find(e=>e.id==='N01'));if(mine!==token)return;
      state.scene=id;current=api;sceneStart=elapsed;
      document.body.classList.toggle('chase',id==='N02'&&!!state.facts.tabOwner);
      document.body.classList.toggle('chess',id==='E01');
      $('loading').hidden=true;document.body.classList.toggle('night',id==='E12');document.body.classList.toggle('opening',prologue);$('opening-hook').hidden=true;$('cover-title').hidden=!prologue;
      if(prologue){
        DemoV2Sound.music(null);
        phase='opening';visual={};$('speech').hidden=true;$('title').hidden=true;$('caw').hidden=true;
        setChoices([{id:'wake',label:'睁开眼'}]);render();
        // Only the plaza is needed during wake-up. The bench preloads on arrival.
        loadScene(event).catch(()=>{});
        return;
      }
      // Let the whistle trail off over the turn, before the cut to the evening skyline.
      if(commute)DemoV2Sound.music(null,.18);
      else DemoV2Sound.music(id==='E12'?'night':'day');
      if(!state.seenEvents.includes(id))state.seenEvents.push(id);
      $('location').textContent=event.place;$('progress').textContent=String(EVENTS.indexOf(event)+1).padStart(2,'0')+' / '+String(EVENTS.length).padStart(2,'0');setText(event.title);
      visual=id==='N02'?{view:'opening'}:id==='N01'?{view:'scan'}:id==='E04'?{view:'group'}:id==='E01'?{}:{fixture:'flock-before'};
      const ready=()=>{phase='main';mainChoices();render();track('scene_enter',{id});};
      if(id==='N03'){findTab(ready);render();}
      else if(id==='N02'&&state.facts.tabLocation==='beak'){chaseTab(ready);render();}
      else if(commute){runCommute();}
      else if(arrival){
        const destination=player()?.hidden?{...api.anchors.playerTree,scale:.66}:player();
        const from={x:destination.facing==='left'?1235:-160,y:destination.y-(id==='E01'?68:210),scale:destination.scale};
        run([
          step(TIMING.arrival,u=>{freeBird=point(from,destination,u,id==='E01'?15:35);}),
          step(TIMING.settle,()=>{freeBird=null;})
        ],ready);
      }else ready();
      // Start every remaining scene in parallel only after the opening is interactive.
      if(id==='N03'||id==='N02')setTimeout(()=>{EVENTS.slice(1).forEach(next=>loadScene(next).catch(()=>{}));},0);
    }catch(error){if(mine!==token)return;DemoV2Sound.music(null);console.error(error);$('loading').querySelector('p').textContent='没落稳，素材还没加载好。';$('loading').hidden=false;$('retry').hidden=false;phase='error';}
  }
  function mainChoices(){
    const options={
      N03:[['pull','使劲儿拽'],['slip','突然松嘴'],['call','嘎它一声']],
      N02:[['ga','嘎一声，','打断他俩'],['drop','来个空投'],['quiet','不打扰']],
      N01:[['ride','跳进车筐','搭便车'],['metro-drop','往车座','空投'],['spare','憋住，','放他走']],
      E04:[['join','一起','冲过去'],['far','躲远点','看热闹'],['sun','找个地方','晒肚皮']],
      E01:[['take','叼走','那枚红车'],['guide','指点一下','大爷'],['nap','蹲树上','打个盹']],
      E12:[['window','去胡同','窗台睡觉'],['flock','在市中心','挤一挤'],['eave','再飞一小时','住单间']]
    };
    if(state.facts.tabLocation==='hand'){
      options.N02[0]=['ga','嘎一声，打断他俩'];
      options.N02.unshift(['reclaim','抢回我的亮晶晶']);
    }
    if(state.scene==='E12')setText('今晚睡哪儿？');
    setChoices(options[state.scene].map(([id,label,line2])=>({id,label,line2})));
  }
  function step(ms,draw,onStart,onEnd){return {ms,draw,onStart,onEnd};}
  function run(steps,done,nextPhase='playing'){
    phase=nextPhase;freeBird=null;seal=null;cameraPush=0;cameraFocus=null;freezeTime=null;$('stamp').hidden=true;
    $('title').hidden=nextPhase==='departing'||(state.scene==='N02'&&!!state.facts.tabOwner);
    setChoices([]);timeline={steps,index:0,at:elapsed,duration:0,done,started:false};pump();
  }
  function pump(){
    let safety=0;
    while(timeline&&safety++<80){
      const seq=timeline,s=seq.steps[seq.index];
      if(!s){timeline=null;seq.done?.();if(queuedGa&&!timeline){queuedGa=false;requestGa();}break;}
      if(!seq.started){seq.started=true;s.onStart?.();}
      const age=(elapsed-seq.at)*1000,finished=age+1e-6>=s.ms,progress=finished?1:clamp(age/s.ms);s.draw?.(progress);
      if(!finished)break;
      s.onEnd?.();seq.at+=s.ms/1000;seq.index++;seq.started=false;
    }
  }
  function finish(title=''){
    phase='done';feedbackUntil=elapsed+(seal?0:title?TIMING.caption/1000:.10);setText(title);$('opening-hook').hidden=true;
    $('title').hidden=!!seal||!title;
  }
  function advanceAfterFeedback(){
    if(phase!=='done'||elapsed<feedbackUntil||gaMotion)return;
    if(state.scene==='E12'){showResult();return;}
    const next=EVENTS[EVENTS.findIndex(e=>e.id===state.scene)+1];
    if(next.id==='E12'){enter(next.id,{commute:true});return;}
    loadScene(next).catch(()=>{});
    const bird=player();
    const facing=next.id==='N01'?'left':'right',departing={...bird,facing};
    const steps=bird.hidden?[step(260)]:[
      ...(bird.facing&&bird.facing!==facing?[step(TIMING.turn,u=>{freeBird=turnPerched(bird,departing,u);})]:[]),
      flyStep(departing)
    ];
    run(steps,()=>enter(next.id,{arrival:true}),'departing');
  }
  function commit(key,facts,report){M.commit(state,key,facts,report);}
  function freezeStep(ms=400,draw=()=>{}){return step(ms,draw,()=>{freezeTime=elapsed;DemoV2Sound.hold(true);},()=>{freezeTime=null;DemoV2Sound.hold(false);});}
  function pushStep(focus){return step(350,u=>{cameraFocus=focus;cameraPush=(state.scene==='E01'?.035:.10)*ease(u);});}
  function sealStep(text,ms=1100,large=false){return step(ms,()=>{},()=>{
    seal={text,large,at:elapsed};$('opening-hook').hidden=true;$('title').hidden=true;
    const stamp=$('stamp');
    stamp.textContent=text;
    if(large||text===COPY.bookSeal){
      const split=text.indexOf('，')+1, punchline=document.createElement('span');
      punchline.textContent=text.slice(split);
      stamp.replaceChildren(text.slice(0,split),punchline);
    }
    stamp.classList.toggle('large',large);stamp.classList.toggle('book',text===COPY.bookSeal);stamp.hidden=false;stamp.style.animation='none';void stamp.offsetWidth;stamp.style.animation='';DemoV2Sound.play('stamp');
  });}
  function showPuff(x,y){puff={x,y,at:elapsed};DemoV2Sound.play('drop');}
  function findTab(ready){
    run([
      step(580,u=>{
        visual={view:'land',u};
        cameraFocus={x:mix(282,540,ease(u)),y:mix(684,960,ease(u))};
        cameraPush=.31*(1-ease(u));
      }),
      step(360,u=>{visual={view:'reach',u};}),
      step(350,u=>{visual={view:'lift',u};},()=>DemoV2Sound.play('piece')),
      step(310,u=>{visual={view:'tug',u};})
    ],ready);
  }
  function drawSanlitun(time){
    const box=$('stage-wrap').getBoundingClientRect();
    const frame=Math.min(1080,1920*box.width/box.height);
    visual.hero=current.streetFrame(visual,frame,time);
  }
  function takeTab(route){
    const pose=view=>u=>{visual={view,route,u};};
    run([
      step(240,pose('strain')),
      step(730,pose('recoil'),()=>{
        commit('tab-taken',{tabAction:route,tabOwner:route==='pull'?'hero':'rival',tabLocation:'beak'});
        // Both beaks still touch the tab on the last frame before recoil.
        capture('tug');
        if(route==='call'){caw();setText('一张嘴，没了。');}
        else {$('title').hidden=true;DemoV2Sound.play('flap');}
      }),
      step(280,u=>{
        pose('reveal')(u);cameraFocus={x:540,y:1300};cameraPush=.14*ease(u);
      }),
      step(1000),
      step(260,u=>{cameraPush=.14*(1-ease(u));})
    ],()=>run([step(1100,pose('leave'),()=>DemoV2Sound.play('flap'))],
      ()=>enter('N02'),'departing'));
  }
  function chaseTab(ready){
    const heroWon=state.facts.tabOwner==='hero',branch=current.anchors.branch;
    const perch={...branch,mood:'confused',bow:.18};
    run([
      step(260,u=>{visual={view:'opening',showCrow:false,noCaw:true,closeness:6*ease(u)};},
        ()=>{cameraFocus={x:480,y:900};}),
      step(1140,u=>{
        visual={view:'opening',showCrow:false,noCaw:true,closeness:6+8*ease(u),chase:{heroWon,approach:u}};
      },()=>DemoV2Sound.play('flap'),()=>commit('tab-lost',{tabLocation:'air'})),
      step(680,u=>{
        cameraFocus={x:mix(480,540,ease(u)),y:mix(900,960,ease(u))};
        visual={view:u<.59?'opening':'recoil',closeness:u<.59?14:0,showCrow:false,noCaw:true,
          chase:{heroWon,approach:1,escape:u*.74,fall:u}};
      },null,()=>{
        commit('tab-landed',{tabLocation:'book'});DemoV2Sound.play('piece');
      }),
      step(260,u=>{
        visual={view:'recoil',showCrow:false,noCaw:true,bounce:4*u*(1-u),
          chase:{heroWon,approach:1,escape:.74+.26*u,fall:1}};
      }),
      step(340,()=>{visual={view:'reach',bird:perch,noCaw:true};}),
      step(460,u=>{visual={view:'show',bird:perch,lift:ease(u),noCaw:true};},
        ()=>commit('tab-picked-up',{tabLocation:'hand'})),
      step(1950,null,()=>say('看起来挺像个戒指的。',Infinity,{x:370,y:797})),
      step(220,()=>{visual={view:'speak',bird:{...branch,bow:.12,mood:'mischievous'},noCaw:true};},
        ()=>{speechUntil=elapsed;})
    ],()=>{
      say('那你愿意……',Infinity,{x:613,y:795,right:674});ready();
    });
  }
  function drawBench(options){
    const art=scenes.get('N03');
    if(state.facts.tabLocation==='book'){
      options.onBook=(pose,lower)=>{
        const depth=lower*(1-(options.bookRaise||0));
        if(depth)art.bookTab(pose,depth,options.bounce);
      };
    }
    if(state.facts.tabLocation==='hand')options.onPinch=art.pinchedTab;
    current.render(options);
    if(options.chase)art.chase(current.anchors,options.chase);
    if(options.swoop){
      const bird={...options.bird,time:options.time};
      if(state.facts.tabLocation==='beak')art.carried(bird,82,options.angle,options.glint);
      if(options.stow!==undefined){
        const u=options.stow;
        ctx.save();ctx.beginPath();ctx.rect(0,0,1080,750);ctx.clip();
        art.tab(704+16*u,738+45*u,82,-.15,false,.64);
        ctx.restore();
      }
      CrowRig.draw(ctx,bird);
    }
  }
  function reclaimTab(){
    speechUntil=elapsed;
    const {branch,pinch}=current.anchors;
    const flight={...branch,action:'fly',scale:.49,tilt:-.24};
    // Land the beak on the exact point used to paint the tab between the fingers.
    function dive(u){
      const [x,y]=birdMouth(flight);
      return {...flight,x:branch.x+(pinch[0]-x)*u,y:branch.y+(pinch[1]-y)*u,tilt:flight.tilt*u};
    }
    function frame(bird,angle=-1.22,extra={}){
      visual={view:state.facts.tabReclaimed?'recoil':'speak',swoop:true,noCaw:true,showCrow:false,bird,angle,...extra};
    }
    const tip={...branch,x:714,mood:'mischievous',eyeTime:1};
    const proud={...tip,x:842};
    run([
      step(135,u=>frame({...branch,bow:.12+.32*u}),()=>DemoV2Sound.play('flap')),
      step(345,u=>frame(dive(ease(u))),null,()=>{
        commit('tab-snatched',{tabReclaimed:true,coupleRoute:'reclaim',tabLocation:'beak'});
        DemoV2Sound.play('piece');
      }),
      step(110,()=>frame(dive(1))),
      step(465,u=>{
        const t=ease(u);
        // Lift to the tip directly above the hand. Back up on foot once perched.
        const from=dive(1);
        const bird={...from,x:mix(from.x,tip.x,t),y:mix(from.y,tip.y,t)-36*Math.sin(u*Math.PI),
          tilt:mix(from.tilt,0,t)+.32*Math.sin(u*Math.PI)};
        frame(bird,-1.22+.39*Math.sin(u*Math.PI));
      }),
      step(380,u=>{cameraFocus={x:mix(540,622,ease(u)),y:mix(960,785,ease(u))};cameraPush=.11*ease(u);
        const hop=clamp((u-.14)/.76);
        frame({...proud,x:mix(tip.x,proud.x,ease(hop)),y:tip.y-39*Math.sin(hop*Math.PI),
          bow:.15*pulse(u,0,.37)},-1.17-.33*Math.sin(u*Math.PI),{glint:u>.5});
      },null,()=>capture('ring')),
      step(670),
      step(345,u=>frame({...proud,x:proud.x+54*ease(u),y:proud.y-17*pulse(u,0,.65),bow:1.15*ease(u)},mix(-1.17,-.15,ease(u))),null,()=>{
        commit('tab-cached',{tabLocation:'bark'});DemoV2Sound.play('piece');
      }),
      step(320,u=>{
        frame({...proud,x:proud.x+54*(1-ease(u)),y:proud.y-17*pulse(u,.35,1),bow:1.15*(1-ease(u))},0,{stow:ease(u)});
        cameraPush=.11*(1-ease(u));cameraFocus={x:mix(622,540,ease(u)),y:mix(785,960,ease(u))};
      }),
      step(500,()=>{visual={view:'recoil',bird:proud,noCaw:true};})
    ],()=>finish());
  }
  function interruptKiss(id){
    const branch=current.anchors.branch,call=id==='ga',wait=id==='quiet';
    speechUntil=elapsed;
    const steps=[];
    if(call)steps.push(step(TIMING.ga,u=>{
      const open=Math.sin(Math.PI*u);
      visual={view:'speak',bird:{...branch,mouthOpen:open,bow:-.15*open,mood:'mischievous'},noCaw:true};
    },()=>{caw();commit('couple-ga',{coupleRoute:'ga',coupleInterrupted:true});}));
    if(wait)steps.push(step(1000,null,()=>say('……接着亲吗？',1.3,{x:613,y:795,right:674})));
    steps.push(
      step(460,u=>{visual={view:'speak',lift:1-ease(u),bird:branch,noCaw:true};},
        null,()=>commit('tab-returned',{tabLocation:'book'})),
      step(180,()=>{visual={view:'reach',bird:branch,noCaw:true};})
    );
    if(call)raiseBook([...steps,step(860,()=>{visual={view:'recoil',bird:branch,noCaw:true};})]);
    else if(wait)run([...steps,step(850,u=>{
      visual={view:'opening',bird:branch,noCaw:true,closeness:13*ease(u)};
    })],quietChoices);
    else coupleDrop(steps);
  }
  function quietChoices(){
    phase='sub';setChoices([{id:'quiet-watch',label:'偷偷看一眼'},{id:'quiet-leave',label:'给他俩腾地方'}]);
  }
  function tuckTab(){
    if(state.facts.tabLocation==='book')commit('tab-in-pages',{tabLocation:'pages'});
  }
  function raiseBook(steps){
    run([...steps,
      step(460,u=>{visual={view:'peek',showCrow:false,bookRaise:ease((u-.20)/.30)};freeBird={...current.anchors.branch,facing:'right'};},
        ()=>DemoV2Sound.play('book'),()=>{tuckTab();capture('recoil');})
    ],()=>{phase='sub';setChoices([{id:'peek',label:'从书上探头'},{id:'ga-leave',label:'算了，飞走'}]);});
  }
  function coupledGa(){
    state.facts.coupleRoute='ga';
    raiseBook([
      step(160,()=>{visual={view:'opening',bird:{...current.anchors.branch,mood:'mischievous'}};}),
      step(TIMING.ga,u=>{visual={view:'recoil',bird:{...current.anchors.branch,mouthOpen:Math.sin(u*Math.PI)}};},()=>{caw();commit('couple-ga',{coupleInterrupted:true});})
    ]);
  }
  function couplePeek(){
    const a=current.anchors;
    const perch={x:545,y:a.books.lap[1]+7,scale:.38,facing:'left',mood:'mischievous'};
    run([
      step(130,u=>{visual={view:'peek',showCrow:false};freeBird={...a.branch,bow:.27*u,mood:'mischievous'};}),
      step(570,u=>{
        freeBird=null;
        visual={view:'peek',bird:point(a.branch,{...a.bench,x:515,y:a.bench.y+89,scale:.48},u,55)};
      }),
      // Duck behind the fixed book, then peek higher on the other side.
      step(310),
      step(440,u=>{
        const rise=ease(u);
        visual={view:'peek',peekProgress:rise,bird:{...a.bench,x:515,y:a.bench.y+89-81*rise,scale:mix(.48,.59,rise)}};
      }),
      step(310,u=>{visual.bird.y=a.bench.y+8+48*ease(u);}),
      step(430,u=>{
        const rise=ease(u);
        visual={view:'peek',bird:{...a.bench,x:mix(515,a.bench.x,rise),y:a.bench.y+56*(1-rise)-19*Math.sin(u*Math.PI),scale:mix(.59,a.bench.scale,rise),mood:'mischievous'}};
      },null,()=>{commit('couple-peek',{couplePeek:true});capture('peek');}),
      freezeStep(730),
      step(480,u=>{
        const p=ease(u);
        visual={view:'peek',bookLower:Number(u>=.76),bird:{...perch,x:mix(a.bench.x,perch.x,p),y:mix(a.bench.y,perch.y,p),scale:mix(a.bench.scale,perch.scale,p)}};
      },()=>DemoV2Sound.play('book')),
      step(1310,()=>{visual={view:'peek',bookLower:1,bird:perch};},()=>say(perchCalls>1?'你也要看？':'……你好？',1.39,{x:395,y:785})),
      pushStep({x:550,y:990}),sealStep(COPY.peekSeal,1840)
    ],()=>finish(COPY.peekSeal));
  }
  function coupleDrop(steps=[]){
    state.facts.coupleRoute='drop';const a=current.anchors;
    const dropBird={...a.branch,facing:'right',tailLift:1,mood:'mischievous'};
    run([...steps,
      step(TIMING.turn,u=>{visual={view:'opening',bird:turnPerched(a.branch,dropBird,u)};}),
      step(TIMING.drop,u=>{visual={view:'drop',dropProgress:u,hatMark:false,bird:dropBird};},null,()=>{commit('couple-drop',{coupleDrop:true});showPuff(...a.hat.opening);}),
      step(250,u=>{visual={view:'opening',hatMark:true,bird:{...dropBird,tailLift:1-ease(u)}};}),
      freezeStep(),
      step(760,()=>{visual={view:'point',hatMark:true,bird:{...a.branch,mood:'mischievous'}};},()=>{say('别摸！',1.3,{x:340,y:785});DemoV2Sound.play('hey');}),
      step(850,()=>{visual={view:'touch',hatMark:true,bird:{...a.branch,mood:'confused'}};}),
      step(920,u=>{visual={view:'shield',hatMark:true,bookRaise:ease((u-.10)/.15),bird:{...a.branch,bow:.24*ease(u),mood:'unimpressed'}};},()=>DemoV2Sound.play('book'),()=>{tuckTab();capture('hat');}),
      pushStep({x:570,y:950}),sealStep(COPY.bookSeal,2440)
    ],()=>finish(COPY.bookSeal));
  }
  function quietWatch(){
    const near=visual.closeness||0;
    state.facts.coupleRoute='watch';
    run([
      step(850,u=>{visual={view:'opening',closeness:mix(near,21,ease(u)),bird:{...current.anchors.branch,bow:.38*ease(u),mood:'mischievous'}};}),
      step(500,u=>{visual={view:'opening',closeness:21,bird:{...current.anchors.branch,bow:.38+.06*u,mood:'confused'}};},null,()=>commit('couple-watch',{})),
      step(650,u=>{visual={view:'recoil',bird:{...current.anchors.branch,facing:u<.6?'left':'right',mood:'confused'}};}),
      step(570,u=>{visual.bird={...current.anchors.branch,action:'peck',time:u*.4,facing:'right'};})
    ],()=>finish('这树皮突然挺好吃的。'));
  }
  function coupleLeave(afterGa=false){
    if(!afterGa)state.facts.coupleRoute='leave';
    const near=visual.closeness||0;
    const from=current.anchors.branch,to={x:-190,y:from.y-220,scale:from.scale};
    run([step(800,u=>{
      visual={view:afterGa?'peek':'opening',showCrow:false,noCaw:true,closeness:afterGa?0:mix(near,16,ease(u))};
      freeBird=point(from,to,u,60);
    },()=>DemoV2Sound.play('flap'),()=>{freeBird={hidden:true};})],()=>{
      commit('couple-leave',{});finish(afterGa?'嘎完就跑，书还举着。':'懂了，我走。');
    });
  }
  function flyStep(from){
    const to={x:from.facing==='left'?-190:1250,y:from.y-260,scale:from.scale};
    const duration=Math.max(TIMING.departure,Math.round(Math.abs(to.x-from.x)*.83));
    return step(duration,u=>{freeBird=point(from,to,u,from.y>1000?185:55);},()=>DemoV2Sound.play('flap'),()=>{freeBird={hidden:true};});
  }
  function holdIt(t){
    const strain=.58*pulse(t,0,.51)+.84*pulse(t,.52,1.02)+pulse(t,1.04,1.74);
    const perch=current.anchors.crow;
    return {...perch,bow:.37*strain,tailLift:1.4*strain,reach:.72*strain,
      eyeTime:strain>.37?3.02:1,mood:t<1.74?'confused':'happy-soft'};
  }
  function passenger(move=0){
    return {x:936+680*move,y:1243,scale:.415,facing:'left',action:'sit',mood:'happy-soft'};
  }
  function rideInBasket(){
    const from=current.anchors.crow,seat=passenger();
    const ride=(view,move=0,bird=passenger(view==='push'?move:0))=>{
      visual={view,move,passenger:true,bird,mark:false,noCaw:true};
    };
    run([
      step(185,u=>{
        visual={view:'scan',bird:turnPerched(from,{...from,facing:'right'},u),noCaw:true};
      }),
      step(525,u=>{
        const bird=point({...from,facing:'right'},seat,u,64);
        cameraFocus={x:mix(540,724,ease(u)),y:mix(960,1094,ease(u))};
        cameraPush=.18*ease(u);
        visual={view:'scan',bird,mark:false,noCaw:true,passenger:u>.82};
      },()=>DemoV2Sound.play('flap'),()=>{
        commit('metro-ride',{metroRoute:'ride',rodeInBasket:true});DemoV2Sound.play('bell');
      }),
      step(280,u=>ride('basket',0,{...seat,y:seat.y+11*Math.sin(2*Math.PI*u),facing:u<.45?'right':'left'})),
      step(1420,()=>ride('basket'),()=>say('您哪站下？',1.38,{x:445,y:854})),
      step(515,u=>ride('approach-bike',ease(u))),
      step(235,()=>ride('push'),null,()=>capture('basket')),
      step(1040,u=>{
        const move=u*u;
        ride('push',move,{...passenger(move),tilt:.04*Math.sin(4*Math.PI*u)});
        cameraPush=.18*(1-ease(u));
        cameraFocus={x:mix(724,540,ease(u)),y:mix(1094,960,ease(u))};
      },null,()=>{visual={view:'clear',showCrow:false,noCaw:true};})
    ],()=>finish());
    $('title').hidden=true;
  }
  function metro(drop){
    state.facts.metroRoute=drop?'drop':'spare';
    const from=current.anchors.crow,turned=current.anchors.dropCrow;
    const dropBird={...turned,tailLift:1};
    const reaction=(view,extra)=>{visual={view,mark:true,bird:turned,...extra};};
    const steps=drop?[
      step(TIMING.turn,u=>{visual={view:'scan',mark:false,bird:turnPerched(from,dropBird,u)};}),
      step(TIMING.drop,u=>{visual={view:'drop',mark:false,dropProgress:u,bird:dropBird};},null,()=>{commit('metro-drop',{metroDrop:true});showPuff(...current.anchors.saddle);}),
      step(250,u=>reaction('hit',{bird:{...turned,tailLift:1-ease(u),eyeTime:1}}),null,()=>capture('metro')),
      freezeStep(400),
      step(320,()=>reaction('hit')),
      step(460,()=>reaction('search-left')),step(460,()=>reaction('search-right')),
      step(680,()=>reaction('look-up',{bird:{...from,bow:.15}})),
      step(1720,u=>reaction('leave',{bird:from,move:mix(-.36,1,ease((u-.36)/.64))}),()=>{say(perchCalls?'合着您占座呢？':'得，走着去吧。',1.45,()=>({x:260-(visual.move||0)*450,y:845}));DemoV2Sound.play('hey');})
    ]:[
      step(720,u=>{visual={view:'scan',bird:holdIt(u*.72)};},()=>say(perchCalls?'借过，借过。':'得嘞。',.72,{x:440,y:845})),
      step(470,u=>{visual={view:'approach-bike',move:ease(u),bird:holdIt(.72+u*.47)};}),
      step(1140,u=>{visual={view:'push',move:ease(u),bird:holdIt(1.19+u*1.14)};},()=>DemoV2Sound.play('bell'),()=>commit('metro-spare',{})),
      step(150,()=>{visual={view:'clear',bird:holdIt(2.4)};})
    ];
    run(steps,()=>finish(drop?'车没扫上，座先占了。':'他扫了一次。你忍了三次。'));
  }
  function owlJoin(){
    M.evidence(state,'E04','D',1);const front=current.anchors.front;
    run([
      step(170,()=>{visual={view:'group'};}),
      step(670,u=>{visual={view:'group',player:{...front,x:front.x+Math.sin(u*Math.PI)*102,y:front.y-Math.sin(u*Math.PI)*65,facing:u<.5?'right':'left',action:u>.95?'idle':'fly'}};},()=>commit('owl-join',{owlJoined:true})),
      step(780,u=>{visual={view:'reveal',escape:u};},()=>{
        $('title').hidden=true;DemoV2Sound.play('flap');
      },()=>commit('owl',{owlStareSurvived:true})),
      step(440,u=>{visual={view:'alone',zoom:ease(u),player:{...front,facing:'left'}};}),
      freezeStep(780),
      step(410,u=>{visual={view:'reveal',zoom:1-ease(u)};},null,()=>capture('owl')),
      sealStep('说好一起的呢？',1040)
    ],()=>{phase='sub';setChoices([{id:'retreat',label:'赶紧撤过去'},{id:'hold',label:'先站住别动'}]);});
  }
  function owlEnd(kind){
    const a=current.anchors;
    if(kind==='retreat'){
      run([step(850,u=>{
        const bird=point(a.front,a.retreat,u,38);
        if(u>.95)bird.facing='left';
        visual={view:'retreat',player:bird,hiding:u>.30&&u<.86};
      }),step(430,()=>{visual={view:'retreat'};},null,()=>commit('owl-retreat',{owlOutcome:'retreat'}))],()=>finish('撤的时候，倒是挺齐。'));
    }else if(kind==='hold'){
      run([
        step(730,u=>{visual={view:'reveal',player:{...a.front,bow:.12*Math.sin(u*Math.PI)}};}),
        step(650,()=>{visual={view:'hold'};},null,()=>{
          commit('owl-hold',{owlOutcome:'hold'});capture('owl');
        })
      ],()=>finish('已读。已睡。'));
    }else if(kind==='far'){
      M.evidence(state,'E04','D',-1);
      const perch={...a.far,x:a.far.x+56};
      run([
        step(760,u=>{visual={view:'group',toFar:u,player:point(a.front,perch,u,45)};}),
        step(900,u=>{
          const shuffle=clamp((u-.43)/.28);
          visual={view:'reveal',escape:u,escapeTo:'far',player:{
            ...perch,x:mix(perch.x,a.far.x,ease(shuffle)),y:perch.y-25*Math.sin(shuffle*Math.PI),facing:'right'
          }};
        },()=>DemoV2Sound.play('flap')),
        step(760,u=>{visual={view:'far',player:{...a.far,bow:-.17*pulse(u,0,.86)}};},null,()=>commit('owl-far',{owlOutcome:'far'}))
      ],()=>finish('这下，你成了掩体。'));
    }else{
      const start={...a.sun,x:860,y:720},end=a.sun;
      function light(t){
        cameraFocus={x:mix(620,865,t),y:mix(960,630,t)};cameraPush=.86*t;
      }
      run([
        step(930,u=>{visual={view:'group',player:point(a.front,start,u,-168),toSun:u};},()=>DemoV2Sound.play('flap')),
        step(480,u=>{
          light(ease(u));visual={view:'sun',player:{...start,facing:'left',bow:-.18*ease(u),eyeTime:1},lightX:start.x};
        }),
        step(660,u=>{visual.lightX=mix(start.x,end.x,ease(u));visual.player.bow=-.18*(1-ease(u));}),
        step(550,u=>{
          const hop=Math.sin(Math.PI*u*2)**2;
          visual.player={...start,x:mix(start.x,end.x,ease(u)),y:mix(start.y,end.y,u)-19*hop,
            facing:'left',action:u>.95?'sit':'idle',eyeTime:1};
        },null,()=>{commit('owl-sun',{owlOutcome:'sun'});capture('sun');}),
        step(850),
        step(420,u=>light(1-ease(u)))
      ],()=>finish());
    }
    $('title').hidden=true;
  }
  function birdMouth(bird,time=bird.time??freezeTime??elapsed){return CrowRig.worldPoint({...bird,time});}
  function carGrip(bird,lift=visual.lift??1){
    const [x,y]=birdMouth(bird);
    const direction=bird.facing==='left'?-1:1;
    if(bird.overhead)return {x:x+24*Math.sin(bird.tilt),y:y-24*Math.cos(bird.tilt),width:88};
    return {x:x+direction*mix(10,25,lift),y:y+12,width:mix(68,88,lift)};
  }
  function drawCar(x,y,width=94,height){
    const image=current.images['piece-blank']||current.images.piece||scenes.get('E01')?.images['piece-blank'];if(!image)return;
    const ratio=height===undefined?.78:Math.max(.52,Math.min(.93,height/width));
    CrowRook.draw(ctx,image,{x,y,width,tilt:ratio,rotation:-.10});
  }
  function chess(kind){
    const take=kind==='take';
    M.evidence(state,'E01','G',take?1:-1);const bird=current.crow;
    const redPlayer={x:785,y:770};
    if(take){
      run([
        step(220,u=>{visual={bird:{...bird,bow:.12*ease(u)}};}),
        step(360,u=>{visual={bird:{...bird,bow:mix(.12,.89,ease(u)),mouthOpen:.4*Math.sin(u*Math.PI)}};},null,()=>{
          commit('car',{hasCar:true,carLocation:'mouth'});DemoV2Sound.play('piece');
        }),
        step(350,u=>{visual={bird:{...bird,bow:.89*(1-ease(u)),mood:'mischievous'},lift:ease(u)};}),
        freezeStep(),
        step(420,u=>{visual={bird:{...bird,x:mix(bird.x,799,ease(u)),y:bird.y-Math.sin(u*Math.PI)*26,mood:'mischievous'}};}),
        // Clear the bubble before the camera pushes it up into the call button.
        step(1350,u=>{visual={bird:{...bird,x:799,mood:'mischievous'},reaction:ease(u)};},()=>{
          DemoV2Sound.play('hey');say(perchCalls?'刚才是管我要车呢？':'嘿！我车呢？',Infinity,redPlayer);
        },()=>{speechUntil=elapsed;}),
        pushStep({x:546,y:1020}),sealStep(COPY.carSeal,2140,true)
      ],()=>{capture('car');finish(COPY.carSeal);});
      return;
    }
    if(kind==='guide'){
      const tilt=(u,strength)=>({...bird,bow:.25-.27*Math.sin(u*Math.PI),
        mouthOpen:pulse(u,0,.72),tilt:strength*Math.sin(u*2*Math.PI)*Math.sin(u*Math.PI),mood:'unimpressed'});
      const advise=bird=>{visual={bird,noCaw:true};};
      run([
        step(340,u=>advise({...bird,bow:.25*ease(u)})),
        step(435,u=>advise(tilt(u,.15)),caw),
        step(530),
        step(430,u=>advise(tilt(u,.22)),caw),
        step(300,u=>{visual={reaction:u,bird:{...bird,bow:.25*(1-u)},noCaw:true};}),
        step(370,u=>{
          visual={bird:{...bird,x:bird.x+28*ease(u),y:bird.y-31*Math.sin(u*Math.PI),mood:'confused'},reaction:1,noCaw:true};
        },()=>say('您来。',1.55,redPlayer),()=>{
          commit('chess-guide',{chessAdvised:true});capture('guide');
        }),
        step(1300)
      ],()=>finish());
    }else{
      const perch=current.napPerch,asleep={...perch,action:'sit',mood:'dozing',eyeTime:3.02};
      run([
        step(685,u=>{visual={bird:point(bird,perch,u,118),noCaw:true};},()=>DemoV2Sound.play('flap')),
        step(285,u=>{visual={bird:turnPerched({...perch,facing:'left'},perch,u),noCaw:true};}),
        step(740,()=>{visual={bird:asleep,noCaw:true};},null,()=>{
          commit('chess-nap',{chessNapped:true});say(perchCalls?'刚才谁喊的将？':'将！',.96,redPlayer);
        }),
        step(550,u=>{visual.bird={...perch,y:perch.y-19*pulse(u,0,.54),mood:'confused',eyeTime:1,bow:.26*ease(u)};}),
        step(340,u=>{visual.bird=turnPerched(perch,{...perch,facing:'left'},u);}),
        step(990,()=>{visual.bird={...asleep,facing:'left',action:'sleep'};},null,()=>capture('nap'))
      ],()=>finish());
    }
    $('title').hidden=true;
  }
  function runCommute(){
    const before=state.seenEvents.filter(id=>id!=='E12'),lastScene=before.at(-1)||'E01';
    const skyline=before.includes('N02')?'N02':'N01';
    const metroDuration=TIMING.commuteRecognize+TIMING.commuteLine;
    const lineStart=TIMING.commuteRecognize/metroDuration;
    const metroPass=(start,end)=>u=>{
      const progress=mix(start,end,u);
      const passing=state.seenEvents.includes('N01');
      const view=passing?(state.facts.metroDrop?'leave':'push'):'walk';
      const move=view==='leave'?mix(-.65,-.14,progress):mix(-.53,-.06,progress);
      visual={commute:{part:'metro',from:'N01',view,move}};
      freeBird={x:mix(276,773,progress),y:632-25*Math.sin(Math.PI*progress),scale:.56,action:'fly',facing:'right'};
    };
    run([
      step(TIMING.commuteLeave,u=>{
        const chess=scenes.get(lastScene),f=state.facts;
        const perch=f.chessNapped?{...chess.napPerch,facing:'left'}:
          {...chess.crow,x:f.hasCar?799:f.chessAdvised?846:818};
        visual={commute:{part:'leave',progress:u,from:lastScene}};
        const fly=ease((u-.32)/.68);
        freeBird=u<.32?turnPerched(perch,{...perch,facing:'right'},u/.32)
          :{...perch,x:mix(perch.x,1200,fly),y:mix(perch.y,perch.y-178,fly),action:'fly',facing:'right'};
      }),
      step(TIMING.commuteFlock,u=>{
        visual={commute:{part:'flock',progress:u,from:skyline}};
        const lookDown=ease((u-.72)/.28);
        freeBird={x:mix(335,648,u),y:856-55*Math.sin(u*Math.PI),scale:.63,
          tilt:.24*lookDown,action:'fly',facing:'right'};
      },()=>DemoV2Sound.music('night')),
      step(TIMING.commuteTraffic,u=>{
        visual={commute:{part:'traffic',progress:u}};
        const bank=Math.sin(u*Math.PI);
        freeBird={action:'fly',overhead:true,facing:'right',x:mix(429,649,u),y:mix(1124,780,u),
          scale:.75+.04*bank,tilt:.57,bank:.06*bank,glide:ease((u-.53)/.26),
          time:.18+u*TIMING.commuteTraffic/1000};
      }),
      step(TIMING.commuteRecognize,metroPass(0,lineStart),()=>{
        if(state.facts.metroRoute==='spare')DemoV2Sound.play('bell');
      }),
      step(TIMING.commuteLine,metroPass(lineStart,1),()=>say(COPY.commuter,TIMING.commuteLine/1000,()=>{
        const {view,move}=visual.commute;
        const placements=scenes.get('N01').placements;
        if(view==='walk')return {x:445,y:890};
        const p=placements[view],dx=view==='leave'?-move*450:move*680;
        return {x:p.x+(view==='push'?167:132)+dx,y:p.y-10};
      }),()=>{speechUntil=elapsed;}),
      step(TIMING.commuteHome,u=>{visual={fixture:'flock-before',arrivingHome:u};freeBird=point({x:-160,y:835,scale:.50},{x:540,y:859,scale:.46},u,35);freeBird.action='fly';})
    ],()=>{phase='main';mainChoices();});
  }
  function roostText(place,hasCar){
    if(place==='window')return hasCar?'窗台不大，车位正好。':'今晚就睡这盏灯下。';
    return place==='flock'?(hasCar?'地段很好，还带车位。':'合租，按厘米算。'):(hasCar?'独门独户，还带车位。':'整个楼顶，就我一户。');
  }
  function sleepSteps(base,text){
    const stamp=$('stamp'),call=$('caw');
    // Let the landing (and any parking) finish before the 2.6 s wide hold.
    return [
      step(450,null,()=>{
        visual={...base,resting:true};
        if(queuedGa){queuedGa=false;requestGa();}
      }),
      sealStep(text,1850),
      // Release the entrance animation's final opacity before fading both controls.
      step(300,u=>{stamp.style.opacity=call.style.opacity=1-ease(u);},
        ()=>{stamp.style.animation='none';},()=>{stamp.hidden=true;}),
      step(2300,u=>{
        // Close the eyelids, fold the legs, then settle into the breathing pose.
        const pose=u<.42?{action:u<.34?'idle':'sit',eyeTime:2.94+.08*ease((u-.04)/.26),
          bow:.11*Math.sin(Math.PI*clamp(u/.34))}:{action:'sleep'};
        visual={...base,roostBird:{...base.roostBird,...pose},roostZoom:ease(u)};
      },()=>DemoV2Sound.music('sleep')),
      step(1200)
    ];
  }
  function endRoost(text){
    capture('roost');finish(text);
  }
  function roost(place){
    const {hasCar}=state.facts,a=current.anchors;
    const hutong=place==='window';
    const dest=hutong?a.hutong.home:{...(place==='flock'?a.playerTree:a.playerEave),facing:'right'};
    const landing={...dest,facing:hutong&&hasCar?'left':'right'};
    const from=freeBird&&!freeBird.hidden?{...freeBird}:{x:-140,y:dest.y-270,scale:dest.scale};
    if(place!=='flock')from.x=hutong&&hasCar?1100:-100;
    const base={roostPlace:place,hutong,gap:1,roostBird:dest,carStage:'parked'};
    const text=roostText(place,hasCar);
    freeBird=null;
    run([
      step(1050,u=>{
        const bird=point(from,landing,u,place==='flock'?12:50);
        bird.action=u<.95?'fly':'idle';
        if(u>=.95)bird.facing=landing.facing;
        visual={...base,gap:ease(u),roostBird:bird,carStage:'mouth'};
      }),
      step(360,()=>{visual={...base,roostBird:landing,carStage:'mouth'};},null,()=>commit('roost-land',{roost:place,yanjiao:place==='eave'})),
      ...(hasCar?[step(670,u=>{
        const bend=ease(u/.82);
        visual={...base,roostBird:{...landing,bow:1.05*bend},carStage:'placing',placeProgress:ease(u)};
      },null,()=>{
        commit('car-park',{carLocation:hutong?'sill':place==='flock'?'tree':'eave'});DemoV2Sound.play('piece');
      }),step(650,u=>{
        const bird={...landing,bow:1.05*(1-ease(u/.69))};
        if(hutong&&u>.69)Object.assign(bird,turnPerched(landing,dest,(u-.69)/.31));
        // Let the beak clear the parking spot before flashing the sign.
        visual={...base,roostBird:bird,parkFlash:ease((u-.34)/.12)*(1-ease((u-.62)/.38))};
      })]:[]),
      ...(hutong?windowSteps(base):sleepSteps(base,text))
    ],()=>{
      if(!hutong){endRoost(text);return;}
      phase='sub';
      setChoices([{id:'accept-mail',label:'接单，送到河对岸'},{id:'decline-mail',label:'收工，就睡这儿'}]);
    });
    $('title').hidden=true;
  }

  // The window stays in one shot until the player decides whether to take the letter.
  const homeFocus={x:516,y:990};
  function windowFrame(base,mail,bird=base.roostBird,zoom=.12){
    visual={...base,mail,roostBird:bird};
    cameraFocus=homeFocus;
    cameraPush=zoom;
  }
  function windowSteps(base){
    const home=base.roostBird;
    const frame=(mail,bird,zoom)=>windowFrame(base,mail,bird,zoom);
    const sill={cup:1,envelope:'sill'};
    const mistMs=3400,holdMs=1200;
    return [
      step(1050,u=>frame({cup:0,envelope:'sill',rattle:u*1.4},
        {...home,bow:.22*ease((u-.2)/.6),mood:'confused'},.12*ease(u)),()=>DemoV2Sound.play('cup')),
      step(400,u=>frame({cup:0,envelope:'sill'},{...home,bow:.22+.57*ease(u),tailLift:.55*ease(u)})),
      step(700,u=>frame({...sill,cup:1-(1-u)**3},
        {...home,bow:.79*(1-ease(u/.68))-.12*pulse(u,.48,1),tailLift:.55*(1-ease(u/.48)),mood:'confused'}),
        ()=>DemoV2Sound.play('cup')),
      step(480,u=>frame({...sill,glint:ease(u)},{...home,bow:.32*ease(u),mood:'confused'})),
      step(mistMs+holdMs,u=>{
        // Hold the upstroke at its apex while the smoke, bats and watching crow keep moving.
        const ms=u*(mistMs+holdMs);
        const mist=(ms-Math.min(holdMs,Math.max(0,ms-mistMs/2)))/mistMs;
        frame({...sill,mist,drift:u},{...home,bow:.32*(1-ease(mist/.28))-.19*pulse(u,.15,.96),
          mood:'confused',mouthOpen:.45*pulse(u,.24,.67)});
      },()=>{
        DemoV2Sound.music(null);
        DemoV2Sound.play('apparition',holdMs/1000);
      }),
      step(300,u=>frame(sill,{...home,bow:.06*Math.sin(Math.PI*u)}),()=>DemoV2Sound.music('mail')),
      step(1140,u=>frame({...sill,elder:ease(u)},home),()=>DemoV2Sound.play('latch')),
      step(800,u=>frame({...sill,elder:1,bend:ease((u-.08)/.78)},{...home,bow:.22*ease(u)})),
      step(1000,u=>frame({cup:1,elder:1,envelope:'offer',pickup:ease(u),reach:0},
        {...home,bow:.22-.35*ease(u)})),
      step(300),
      step(760,u=>frame({cup:1,elder:1,envelope:'offer',pickup:1,reach:.52*ease(u)},
        {...home,bow:-.13*(1-ease(u))})),
      step(1000,null,()=>say(COPY.mailRequest,Infinity,{x:790,y:723}))
    ];
  }
  function declineMail(){
    const {home}=current.anchors.hutong;
    const base={...visual,roostBird:home,mail:{cup:1,elder:0}};
    const text=roostText('window',state.facts.hasCar);
    speechUntil=elapsed;
    run([
      step(720,u=>windowFrame(base,{cup:1,elder:1,envelope:'offer',pickup:1,reach:.52*(1-ease(u))},
        {...home,facing:u<.65?'right':'left'})),
      step(1250,u=>windowFrame(base,{cup:1,elder:1-ease(u),envelope:'offer',pickup:1,reach:0},
        {...home,facing:'left'},.12*(1-ease(u))),()=>DemoV2Sound.play('latch')),
      step(state.facts.hasCar?1250:1700,u=>windowFrame({...base,windowLight:u},base.mail,
        {...home,facing:'left',action:u<.5?'idle':'sleep'},0),()=>DemoV2Sound.music('sleep')),
      step(760),sealStep(text,1840)
    ],()=>endRoost(text));
    $('title').hidden=true;
  }
  function deliverMail(){
    const {home,away}=current.anchors.hutong;
    const base={...visual,parkFlash:0};
    speechUntil=elapsed;
    function frame(mail,bird=home,focus=null,zoom=0){
      visual={...base,mail,roostBird:bird};
      cameraFocus=focus;
      cameraPush=zoom;
    }
    function flying(from,to,u,arc){
      return {...point(from,to,u,arc),action:'fly'};
    }
    const doorFocus={x:516,y:868},doorZoom=.79;
    const watch={...away,x:away.x-42},land={shot:'door'};
    const received={...land,envelope:'receive',transfer:1};
    const reading={...received,read:1,flap:1,letter:1};
    const roofExit={x:1090,y:610,scale:.42},riverEntry={x:-75,y:1480,scale:.48};
    const riverExit={x:1110,y:920,scale:.33},doorEntry={x:-95,y:860,scale:.35};
    const readyBird={...home,x:home.x+19},returnPerch={...home,facing:'left'};
    const ankles={x:561,y:1128};
    run([
      step(870,u=>{
        const lean=ease(u);
        windowFrame(base,{cup:1,elder:1,envelope:'offer',pickup:1,reach:.52+.48*lean},
          {...home,x:mix(home.x,readyBird.x,lean),mouthOpen:.28*Math.sin(u*Math.PI)});
      }),
      step(880,u=>windowFrame(base,{cup:1,elder:1,envelope:'mouth',reach:1-ease(u)},readyBird)),
      step(1020,u=>frame({cup:1,elder:1,envelope:'mouth',wind:u},
        flying(readyBird,roofExit,u,95),{
          x:mix(homeFocus.x,650,ease(u)),y:mix(homeFocus.y,750,ease(u))
        },.12*(1-u)),()=>DemoV2Sound.play('flap')),
      step(2590,u=>frame({shot:'river',travel:u,envelope:'mouth',wind:1},flying(riverEntry,riverExit,u,24))),
      step(1380,u=>frame({...land,envelope:'mouth',wind:1-u,reach:0,lookUp:pulse(u,.12,1)},
        u===1?away:flying(doorEntry,away,u,60),doorFocus,mix(.46,doorZoom,ease(u)))),
      step(620,u=>frame({...land,envelope:'mouth',reach:ease(.56*u)},away,doorFocus,doorZoom)),
      step(1580,u=>{
        const lean=ease(u/.44);
        const open=ease((u-.38)/.30);
        frame({...land,envelope:'receive',reach:ease(.56+.44*u/.32),transfer:ease((u-.20)/.80)},
          {...away,x:away.x+25*lean-6*open,tilt:.10*lean*(1-open),mouthOpen:.34*open},doorFocus,doorZoom);
      },null,()=>{
        commit('hutong-mail-deliver',{hutongMailDelivered:true});
        capture('hutong-mail');
      }),
      step(650),
      step(750,u=>frame({...received,read:ease(u)},{
        ...watch,x:mix(away.x+19,watch.x,ease(u)),action:u<1?'walk':'idle'
      },doorFocus,doorZoom)),
      step(1780,u=>frame({...received,read:1,flap:ease(u/.36),
        letter:ease((u-.29)/.71)},watch,doorFocus,doorZoom),()=>DemoV2Sound.play('book')),
      freezeStep(2650,u=>frame({...reading,nod:pulse(u,.24,.68)},watch,doorFocus,doorZoom)),
      step(1680,u=>{
        const down=ease((u-.30)/.70);
        frame({...reading,stow:ease((u-.18)/.56),letterOpacity:1-ease(u/.28)},watch,{
          x:mix(doorFocus.x,ankles.x,down),y:mix(doorFocus.y,ankles.y,down)
        },mix(doorZoom,.46,down));
      }),
      step(840),
      step(850,u=>frame({...land,stow:1,tug:ease(u)},watch,ankles,.46)),
      step(1180,u=>frame({...land,tug:1},{...watch,tilt:.14*Math.sin(Math.PI*u)},ankles,.46)),
      step(860,u=>frame({...land,tug:1},flying(watch,doorEntry,u,70),ankles,.46),()=>DemoV2Sound.play('flap')),
      step(1640,u=>frame({shot:'river',travel:1-u},flying(riverExit,riverEntry,u,95))),
      step(1220,u=>frame({cup:1},u===1?returnPerch:flying({x:1015,y:765,scale:.46},returnPerch,u,45),homeFocus,.10)),
      step(2150,u=>frame({cup:1},{...returnPerch,action:u<.28?'idle':'sleep'},homeFocus,.10+.07*ease(u)),()=>DemoV2Sound.music('sleep'),()=>commit('hutong-mail-return',{hutongMailReturned:true}))
    ],()=>{finish('');feedbackUntil=elapsed;$('title').hidden=true;});
    $('title').hidden=true;
  }

  function choose(id){
    if(!choices.some(x=>x.id===id)||phase==='loading'||phase==='playing'||gaMotion?.park)return;
    if(gaMotion){gaMotion=null;speechUntil=elapsed;}
    if(id==='wake'){
      DemoV2Sound.music('wake');
      wakeAt=elapsed;$('cover-title').hidden=true;
      const {flapAt,duration}=CrowOpening;
      run([step(flapAt*1000),step((duration-flapAt)*1000,null,()=>DemoV2Sound.play('flap'))],()=>enter('N03'),'waking');
      $('title').hidden=true;render();return;
    }
    setChoices([]);track('choice',{event:state.scene,id});
    if(state.scene==='N03'){takeTab(id);return;}
    if(state.scene==='N02'&&state.facts.tabLocation==='hand'){
      if(id==='reclaim')reclaimTab();else interruptKiss(id);
      render();return;
    }
    const handlers={
      ga:coupledGa,drop:coupleDrop,quiet:quietChoices,peek:couplePeek,'ga-leave':()=>coupleLeave(true),'quiet-watch':quietWatch,'quiet-leave':()=>coupleLeave(false),'metro-drop':()=>metro(true),spare:()=>metro(false),join:owlJoin,far:()=>owlEnd('far'),sun:()=>owlEnd('sun'),retreat:()=>owlEnd('retreat'),hold:()=>owlEnd('hold'),
      ride:rideInBasket,take:()=>chess('take'),guide:()=>chess('guide'),nap:()=>chess('nap'),
      flock:()=>roost('flock'),eave:()=>roost('eave'),window:()=>roost('window'),
      'accept-mail':deliverMail,'decline-mail':declineMail
    };
    handlers[id]?.();render();
  }
  function player(){
    if(freeBird)return freeBird;
    if(state.scene==='N03')return visual.hero||{hidden:true};
    if(state.scene==='N02')return visual.showCrow===false?{hidden:true}:visual.bird||current.anchors.branch;
    if(state.scene==='N01')return visual.showCrow===false?{hidden:true}:visual.bird||current.anchors.crow;
    if(state.scene==='E04'){
      if(visual.player)return {...visual.player,scale:visual.player.scale*1.45};
      const a=current.anchors,b=['far'].includes(visual.view)?a.far:visual.view==='sun'?a.sun:visual.view==='retreat'?a.retreat:a.front;
      return {...b,scale:b.scale*1.45,facing:b===a.sun||b===a.retreat?'left':'right'};
    }
    if(state.scene==='E01')return visual.showCrow===false?{hidden:true}:visual.bird||current.crow;
    if(visual.roostBird)return visual.roostBird;
    if(visual.fixture==='flock-before')return {hidden:true};
    return {...(visual.fixture?.startsWith('eave')?current.anchors.playerEave:current.anchors.playerTree),action:'sleep'};
  }
  function cawHidden(){
    return state.scene==='N03'||!!visual.noCaw||!!visual.hutong||visual.roostZoom!==undefined||
      choices.some(item=>item.id==='ga'||item.id==='quiet-watch');
  }
  function requestGa(){
    if(!current||['loading','opening','waking','departing','error','result'].includes(phase)||cawHidden()||player()?.hidden)return;
    if((timeline&&!visual.resting)||player()?.action==='fly'){queuedGa=true;return;}
    if(gaMotion&&(gaMotion.park||elapsed-gaMotion.at<.5))return;
    const park=state.facts.hasCar&&state.facts.carLocation==='mouth';
    gaMotion={at:elapsed,bird:{...player()},park,beforeLocation:state.facts.carLocation};
    if(!park)caw();
    render();
  }
  function callingBird(){
    const {bird,park,at}=gaMotion;
    const age=elapsed-at,t=age-(park?.55:0);
    if(park&&(age<.55||age>1.35)){
      const bend=age<.55?Math.min(age/.33,(.55-age)/.22):Math.min((age-1.35)/.22,(1.9-age)/.33);
      return {...bird,action:'idle',bow:.89*ease(bend)};
    }
    const call=pulse(t,-.02,.34)+.45*pulse(t,.32,.60);
    return {...bird,action:'idle',mouthOpen:Math.min(1,1.45*call),bow:-.16*call,
      tailLift:.42*call,mood:t<.46?'confused':'unimpressed'};
  }
  // A call is a small interruption. It never awards a stamp or commits a route.
  function callResponse(options,age){
    const start=(a,b)=>ease((age-a)/(b-a));
    const look=start(.08,.21)*(1-start(.70,.96));
    const again=perchCalls%2===0;
    if(state.scene==='N01'&&phase==='main'){
      if(age>.06&&age<.84)options.view=age<.20?'hit':again&&age>.51?'search-left':'look-up';
      options.mark=false;
    }else if(state.scene==='E04'){
      options.peek=look;options.bothEyes=again;
    }else if(state.scene==='E01'&&phase==='main'){
      options.glance=[look,start(.31,.45)*(1-start(.80,.98))];
      if(again)options.glance.reverse();
    }
  }
  function drawBird(bird){
    if(!bird||bird.hidden)return;
    // The beak overlaps the near rim. Keep the glyph upright in either direction.
    if(state.facts.hasCar&&state.facts.carLocation==='mouth'&&visual.carStage!=='placing'&&!gaMotion?.park){const grip=carGrip(bird);drawCar(grip.x,grip.y,grip.width);}
    const pose={action:'idle',facing:'right',time:freezeTime??elapsed,mood:'normal',scarf:false,...bird};
    if(pose.overhead)current.trafficBird(pose,visual.commute.progress);
    else if(visual.roostPlace==='eave')current.roofBird(pose);
    else CrowRig.draw(ctx,pose);
  }
  function drawRoost(options=visual){
    const a=current.anchors,isTree=options.roostPlace==='flock';
    const mail=options.hutong?(options.mail??{cup:0,envelope:'sill'}):null,shot=mail?.shot??'home';
    const bird=options.roostBird;
    ctx.clearRect(0,0,1080,1920);
    if(options.hutong){
      current.nightBackground(options.windowLight,mail);
    }else if(isTree)ctx.drawImage(current.images.tree,0,0,1080,1920);
    else {current.roofBackground();addressPlate();}
    if(bird.action!=='fly')current.nightContact(bird);
    if(isTree)current.flock(options.gap);
    if(options.hutong)drawMailProps(mail,bird);
    if(state.facts.hasCar&&options.carStage!=='mouth'&&shot==='home'){
      const dest=options.hutong?a.hutong.car:isTree?a.carTree:a.carEave;
      const u=options.placeProgress??1,restHeight=dest.width*current.images.piece.height/current.images.piece.width;
      const grip=carGrip(bird,1-u),release=ease((u-.68)/.32);
      if(release>.85)current.nightContact({...dest,scale:.51});
      drawCar(mix(grip.x,dest.x,release),mix(grip.y,dest.y-restHeight/2,release),mix(88,dest.width,u),mix(76,dest.height,u));
    }
    drawBird({...bird,night:true});
  }
  function addressPlate(){
    // The plate stays bolted to the lip of the roof during the whole camera move.
    ctx.save();ctx.translate(470,1285);
    ctx.fillStyle='#10152380';ctx.fillRect(-170,-40,340,97);
    ctx.fillStyle='#254361';ctx.fillRect(-170,-46,340,94);
    ctx.strokeStyle=ctx.fillStyle='#f0e3c6';ctx.lineWidth=3;ctx.strokeRect(-162,-38,324,78);
    ctx.font='bold 51px "PingFang SC",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('河北 · 燕郊',0,5);
    for(const x of [-148,148]){ctx.beginPath();ctx.arc(x,2,4,0,2*Math.PI);ctx.fill();}
    ctx.restore();
  }
  function drawMailProps(mail,bird){
    const [x,y]=birdMouth(bird);
    if(mail.shot==='door')current.nightRecipient(mail,x,y);
    if(mail.cup!==undefined)current.nightCup(mail.cup,mail.rattle);
    if(mail.mist!==undefined)current.nightMist(mail.mist,mail.drift);
    if(mail.envelope==='mouth'){
      const wind=(mail.wind??0)*(.17+.10*Math.sin(elapsed*23));
      current.nightEnvelope(x-4,y,current.anchors.hutong.letter.width*bird.scale/current.anchors.hutong.home.scale,wind);
    }
    if(mail.letter>0&&mail.letterOpacity!==0)current.nightLetter(mail.letter,mail.letterOpacity);
  }
  function pumpGa(){
    if(!gaMotion)return;
    const age=elapsed-gaMotion.at;
    if(gaMotion.park){
      state.facts.carLocation=age>=.33&&age<1.57?'table':'mouth';
      if(age>=.55&&!gaMotion.called){gaMotion.called=true;caw();}
    }
    if(age>(gaMotion.park?1.9:1)){
      if(gaMotion.park)state.facts.carLocation=gaMotion.beforeLocation;
      gaMotion=null;
    }
  }
  function render(forCard=false){
    if(!current||phase==='loading'||phase==='error'||phase==='result')return;
    if(phase==='opening'||phase==='waking'){
      const box=$('stage-wrap').getBoundingClientRect(),ratio=box.height/box.width;
      if(display.height!==Math.round(1080*ratio))display.height=Math.round(1080*ratio);
      const age=phase==='opening'?0:elapsed-wakeAt;
      const wrap=display.parentElement, hook=$('opening-hook'), titleOpacity=CrowOpening.title(age);
      wrap.style.setProperty('--wake-reveal',CrowOpening.reveal(age));
      wrap.classList.toggle('closed-eyes',CrowOpening.eyesClosed(age));
      hook.hidden=titleOpacity===0;
      if(titleOpacity>0)hook.style.opacity=titleOpacity;
      if(phase==='opening')CrowOpening.cover(screen,display,ratio,current,elapsed);
      else CrowOpening.draw(screen,display,ratio,current,age);
      return;
    }
    const time=freezeTime??elapsed,options={...visual,ui:false,time};
    // Avoid a chance blink on a keepsake. Explicit expressions and sleep stay intact.
    const portraitPose=bird=>forCard&&bird?{eyeTime:1,...bird}:bird;
    if(forCard){
      options.bird=portraitPose(options.bird);
      options.roostBird=portraitPose(options.roostBird);
      options.player=portraitPose(options.player);
    }
    if(freeBird){options.showCrow=false;options.player={hidden:true};}
    if(state.scene==='N02'&&phase==='main'&&!state.facts.tabOwner){
      const anticipation=pulse((elapsed-sceneStart)%3.5,0,3.2);
      options.closeness=2+10*anticipation;
      options.bird={...current.anchors.branch,bow:.25*anticipation,mood:anticipation>.7?'mischievous':'normal'};
    }
    if(gaMotion&&state.scene!=='E12'){options.showCrow=false;if(state.scene==='E04')options.player={hidden:true};}
    if(gaMotion)callResponse(options,elapsed-gaMotion.at);
    if(state.scene==='N03')drawSanlitun(forCard ? .25 : time);
    else if(state.scene==='N02'&&state.facts.tabOwner)drawBench(options);
    else if(visual.commute)drawCommute(visual.commute);
    else if(state.scene==='E12'&&gaMotion){
      drawRoost({...visual,roostBird:callingBird(),carStage:'parked'});
    }
    else if(state.scene==='E12'&&visual.roostPlace)drawRoost(options);
    else if(state.scene==='E01'){
      current.render({time,showCrow:false,branch:true,glance:options.glance,reaction:visual.reaction,
        fixture:{hasCap:false,hasCar:state.facts.hasCar}});
      const b=options.bird||current.crow;
      if(!freeBird&&b.y>=1276){
        ctx.fillStyle='#4e423139';ctx.beginPath();ctx.ellipse(b.x,b.y,54,7,0,0,Math.PI*2);ctx.fill();
      }
      if(visual.showCrow!==false&&!freeBird&&!gaMotion)drawBird(b);
    }else current.render(options);
    if(freeBird&&!freeBird.hidden&&!gaMotion)drawBird(portraitPose(freeBird));
    if(gaMotion){
      const bird=callingBird();
      if(gaMotion.park){
        // The resting point is the beak's lowest grip. Keep it still during the call.
        const parked=state.facts.carLocation==='table';
        const pose=parked?{...gaMotion.bird,action:'idle',bow:.89,time:0}:bird;
        const grip=carGrip(pose,1-(pose.bow||0)/.89);
        drawCar(grip.x,grip.y,grip.width);
      }
      if(state.scene!=='E12')drawBird(bird);
    }
    drawDetails(forCard);present();
    const bubble=$('speech');
    bubble.hidden=elapsed>=speechUntil;
    bubble.classList.toggle('call',speechAnchor==='crow');
    bubble.classList.toggle('side',state.scene==='E01'&&speechAnchor==='crow');
    if(!bubble.hidden){
      if(bubble.textContent!==speech)bubble.textContent=speech;
      let anchor=typeof speechAnchor==='function'?speechAnchor():speechAnchor;
      if(anchor==='crow'){const b=gaMotion?callingBird():player();if(b&&!b.hidden){const mouth=birdMouth(b);anchor=state.scene==='E01'?{x:mouth[0]-94,y:mouth[1]-16}:{x:mouth[0],y:mouth[1]-45};
        if(state.scene==='E04'){const zoom=visual.zoom??(visual.view==='alone'?1:0);anchor={x:anchor.x*(1+.30*zoom),y:anchor.y*(1+.30*zoom)-282*zoom};}}else bubble.hidden=true;}
      if(anchor&&typeof anchor==='object'){
        const box=$('stage-wrap').getBoundingClientRect(),half=bubble.offsetWidth/2;
        const x=(anchor.x-camera.x)/camera.width*box.width;
        const right=anchor.right?(anchor.right-camera.x)/camera.width*box.width:box.width-12;
        const center=Math.max(half+12,Math.min(right-half,box.width-half-12,x));
        bubble.style.left=center+'px';
        bubble.style.top=Math.max(100,Math.min(box.height-176,(anchor.y-camera.y)/camera.height*box.height))+'px';
        bubble.style.setProperty('--tail-left',Math.max(14,Math.min(2*half-14,x-center+half))+'px');
      }
    }
    const call=$('caw');
    call.hidden=cawHidden();
    // Keep the right edge clear for the sun perch, retreat and passing cyclist.
    const lower=state.scene==='E04'&&(visual.toSun!==undefined||visual.view==='sun'||visual.view==='retreat')||
      state.scene==='N01'&&['approach-bike','push','clear'].includes(visual.view);
    call.classList.toggle('lower',lower);
    const cawLabel=queuedGa?'马上嘎…':perchCalls?'再嘎一声':'嘎一声';
    if(call.getAttribute('aria-label')!==cawLabel)call.setAttribute('aria-label',cawLabel);
    call.classList.toggle('queued',queuedGa);
    call.disabled=!!visual.commute||visual.arrivingHome!==undefined||['loading','departing','done','result'].includes(phase)||!player()||player().hidden;
  }
  function drawClock(alpha){
    ctx.save();ctx.translate(788,416);ctx.globalAlpha=alpha;
    const disk=(x,y,r,color)=>{
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
    };
    disk(0,7,110,'#182236');disk(0,0,109,'#d9b982');disk(0,0,103,'#303c51');disk(0,0,93,'#f9e7c1');
    ctx.lineCap='round';
    for(let i=0;i<12;i++){
      ctx.strokeStyle='#394357';ctx.lineWidth=i%3?4:7;
      ctx.beginPath();ctx.moveTo(0,-83);ctx.lineTo(0,i%3?-77:-70);ctx.stroke();
      ctx.rotate(Math.PI/6);
    }
    // Ten at night. The moon distinguishes it from the morning at a glance.
    disk(0,43,15,'#445169');disk(6,37,13,'#f9e7c1');
    ctx.strokeStyle='#26354a';ctx.lineWidth=8;
    ctx.beginPath();ctx.moveTo(0,8);ctx.lineTo(0,-63);ctx.stroke();
    ctx.lineWidth=13;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-42,-24);ctx.stroke();
    disk(0,0,10,'#b4492e');disk(0,0,4,'#f6ce83');
    ctx.restore();
  }
  // Stagger the wing beats and let the closer birds overtake the distant pair.
  const commuters=[
    [640,960,1015,.34,.30],[117,575,1030,.37,.68],[325,810,1220,.43,.12],
    [-180,390,1240,.40,.51],[-325,588,1460,.48,.87]
  ];
  function drawCommute(part){
    const u=part.progress;
    if(part.part==='traffic'){
      current.trafficView(u);
      return;
    }
    const api=scenes.get(part.from);
    if(part.part==='flock'){
      // Track above the rooftops, keeping the bench and pavement out of view.
      ctx.drawImage(api.images.background,70+236*u,48*(1-u),450,800,0,0,1080,1920);
      const dusk=ctx.createLinearGradient(0,0,0,1920);
      dusk.addColorStop(0,'#16254bee');dusk.addColorStop(.46,'#384c798c');
      dusk.addColorStop(.64,'#ac656046');dusk.addColorStop(1,'#1e2c54c9');
      ctx.fillStyle=dusk;ctx.fillRect(0,0,1080,1920);
      for(const [start,end,y,scale,offset] of commuters){
        CrowRig.draw(ctx,{x:mix(start,end,u),y:y-28*Math.sin(Math.PI*(u+offset)),scale,
          action:'fly',time:elapsed+offset,facing:'right',night:true});
      }
      drawClock(ease(u/.14)*ease((1-u)/.16));
      return;
    }
    if(part.part==='metro'){
      const {view,move}=part;
      if(view==='walk'){
        ctx.drawImage(api.images.background,0,0,1080,1920);
        const im=api.images['commuter-walk'];
        ctx.drawImage(im,330,900,510*im.width/im.height,510);
      }else{
        api.render({view,mark:!!state.facts.metroDrop,move,ui:false,showCrow:false,time:elapsed});
      }
      const night=ctx.createLinearGradient(0,0,0,1920);
      night.addColorStop(0,'#142345f7');night.addColorStop(.45,'#29386489');night.addColorStop(1,'#212b5169');
      ctx.fillStyle=night;
    }else{
      const {hasCar,chessAdvised}=state.facts;
      api.render({showCrow:false,time:elapsed,branch:true,fixture:{hasCar},reaction:hasCar||chessAdvised?1:0});
      ctx.fillStyle=`rgba(38,52,86,${.08+.35*u})`;
    }
    ctx.fillRect(0,0,1080,1920);
  }
  function drawPuff(x,y,age,saddleCard=false){
    if(age>=.6)return;
    // Keep the sound effect clear of both the saddle and the handlebar.
    if(saddleCard){x-=49;y-=44;}
    ctx.save();ctx.translate(x,y-45-age*30);ctx.rotate(-.16);
    const scale=1+Math.sin(Math.min(1,age/.16)*Math.PI)*.18;
    ctx.scale(scale,scale);ctx.globalAlpha=Math.min(1,(.6-age)/.15);
    ctx.font='900 94px "Kaiti SC","STKaiti",serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.strokeStyle='#fae9cb';ctx.lineWidth=5;ctx.strokeText('噗',0,0);ctx.fillStyle='#a63b2b';ctx.fillText('噗',0,0);
    for(const [dx,dy]of [[-65,-20],[62,20],[34,-58]]){
      ctx.beginPath();ctx.moveTo(dx,dy);ctx.lineTo(dx+11,dy-7);ctx.lineTo(dx+6,dy+9);ctx.fill();
    }
    ctx.restore();
  }
  function drawDetails(forCard){
    if(state.scene==='N01'&&state.facts.metroRoute==='spare'&&visual.bird?.reach>.15){
      const strain=visual.bird.reach;
      ctx.save();ctx.globalAlpha=Math.min(1,2*strain);ctx.lineCap='round';
      ctx.beginPath();
      for(const x of [543,557,572]){
        ctx.moveTo(x,571);ctx.lineTo(x-7,565);ctx.lineTo(x-2,553);ctx.lineTo(x-10,545-strain*12);
      }
      ctx.lineWidth=10;ctx.strokeStyle='#fff6de';ctx.stroke();
      ctx.lineWidth=5;ctx.strokeStyle='#90462b';ctx.stroke();ctx.restore();
    }
    if(puff)drawPuff(puff.x,puff.y,(freezeTime??elapsed)-puff.at,forCard&&state.scene==='N01');
    if(state.scene==='E12'&&!visual.commute){
      if(visual.parkFlash>0){
        const car=visual.hutong?current.anchors.hutong.car:state.facts.roost==='eave'?current.anchors.carEave:current.anchors.carTree;
        // Keep the sign clear of the bowed head at the tree fork.
        const x=car.x+(visual.roostPlace==='flock'?58:0);
        ctx.save();ctx.globalAlpha=visual.parkFlash;ctx.fillStyle='#d9e1cd';ctx.fillRect(x-17,car.y-146,43,47);
        ctx.fillStyle='#43554c';ctx.font='bold 33px sans-serif';ctx.fillText('P',x-7,car.y-109);ctx.restore();
      }
    }
  }
  let camera={x:90,y:160,width:900,height:1600};
  function present(){
    const roof=visual.roostPlace==='eave';
    const box=$('stage-wrap').getBoundingClientRect(),ratio=box.height/box.width;
    let width=Math.min(roof||state.scene==='N03'?1080:900,1920/ratio)/(1+cameraPush),height=width*ratio;
    let center=roof?518:state.scene==='E01'?546:540;
    if(state.scene==='E04'){
      const {view,escape,escapeTo,zoom,player:owlBird}=visual;
      if(visual.toFar!==undefined)center=mix(540,440,ease(visual.toFar));
      else if(view==='far'||escapeTo==='far')center=440;
      else if(view==='retreat')center=mix(610,635,ease(((owlBird?.x??current.anchors.retreat.x)-700)/266));
      else if(view==='sun')center=620;
      else if(visual.toSun!==undefined)center=mix(540,620,ease(visual.toSun));
      else if(view==='reveal'&&escapeTo!=='far')center=mix(540,610,ease(escape??1-(zoom||0)));
      else if(view==='alone')center=mix(610,540,zoom??1);
    }
    let cx=cameraFocus?.x??center,cy=cameraFocus?.y??960;
    if(visual.roostZoom!==undefined){
      // Start at the visible center after cropping for the phone's aspect ratio.
      const u=visual.roostZoom,close=roof?{x:631,y:977,width:710}:{x:609,y:950,width:738};
      cx=mix(Math.max(width/2,Math.min(1080-width/2,cx)),close.x,u);
      cy=mix(cy,close.y,u);
      width=mix(width,Math.min(width,close.width),u);height=width*ratio;
    }
    camera={x:Math.max(0,Math.min(1080-width,cx-width/2)),y:Math.max(0,Math.min(1920-height,cy-height/2)),width,height};
    if(display.height!==Math.round(1080*ratio))display.height=Math.round(1080*ratio);
    screen.drawImage(canvas,camera.x,camera.y,width,height,0,0,1080,display.height);
  }

  function capture(key){
    // Retain a candidate per scene until the chess choice resolves the combinations.
    if(key==='peek')moments.delete('recoil');
    if(state.scene==='E01'||key==='roost'){
      const shot=M.portrait(state.facts,state.seed).shot;
      for(const prior of moments.keys())if(prior!==shot)moments.delete(prior);
      if(shot!==key)return;
    }
    render(true);
    moments.set(key,DemoV2Result.capture(canvas,key,state.facts));
  }
  async function resultMoment(result){
    const key=result.highlightKey;if(moments.has(key))return moments.get(key);
    // Debug results reconstruct only scenes justified by the supplied facts.
    const id={'hutong-mail':'E12',tug:'N03',peek:'N02',hat:'N02',recoil:'N02',ring:'N02',car:'E01',guide:'E01',nap:'E01',owl:'E04',sun:'E04',metro:'N01',basket:'N01',roost:'E12'}[key];
    const api=await loadScene(EVENTS.find(e=>e.id===id));
    if(key==='tug')api.streetFrame({view:'strain',route:result.facts.tabAction,u:1},1080,.25);
    if(id==='N02')api.render({view:key==='peek'?'peek':key==='hat'?'shield':'recoil',ui:false,time:0,hatMark:!!result.facts.coupleDrop});
    if(key==='ring'){
      const art=await loadScene(EVENTS[0]);
      api.render({view:'recoil',ui:false,showCrow:false});
      const bird={...api.anchors.branch,x:842,mood:'mischievous',time:0};
      art.carried(bird,82,-1.17,true);CrowRig.draw(ctx,bird);
    }
    if(key==='basket')api.render({view:'push',ui:false,time:0,bird:passenger(),passenger:true,mark:false});
    if(key==='metro'){
      api.render({view:'hit',ui:false,time:0,mark:!!result.facts.metroDrop,bird:api.anchors.dropCrow});
      if(result.facts.metroDrop)drawPuff(...api.anchors.saddle,.25,true);
    }
    if(key==='owl')api.render({view:result.facts.owlOutcome==='hold'?'hold':'reveal',ui:false,time:0});
    if(key==='sun')api.render({view:'sun',ui:false,time:0,player:{...api.anchors.sun,action:'sit'}});
    if(key==='hutong-mail'){
      api.nightBackground(0,{shot:'door'});
      const bird={...api.anchors.hutong.away,x:api.anchors.hutong.away.x+19,night:true,time:0,mouthOpen:.34};
      api.nightRecipient({envelope:'receive',transfer:1},...CrowRig.worldPoint(bird));
      CrowRig.draw(ctx,bird);
    }else if(id==='E12'&&result.facts.roost==='window'){
      api.nightBackground(1,{cup:1});api.nightCup(1);
      api.bird(api.anchors.hutong.home,{facing:'left'});
    }else if(id==='E12')api.render({fixture:(result.facts.roost==='eave'?'eave':'flock')+(result.facts.hasCar?'-with-car':'-no-car'),ui:false,time:0});
    if(key==='roost'&&result.facts.roost==='eave')addressPlate();
    if(key==='guide'||key==='nap'){
      const nap=key==='nap';
      api.render({ui:false,showCrow:false,branch:true,reaction:nap?0:1});
      CrowRig.draw(ctx,nap?{...api.napPerch,facing:'left',action:'sleep'}:{...api.crow,x:846,mood:'confused'});
    }
    if(key==='car'){
      const bird={...api.crow,x:799,mood:'mischievous',time:0};
      api.render({ui:false,time:0,showCrow:false,reaction:1,fixture:{hasCar:true}});
      const {x,y,width}=carGrip(bird);CrowRook.draw(ctx,api.images['piece-blank'],{x,y,width,tilt:.78,rotation:-.10});
      CrowRig.draw(ctx,{...bird,scarf:false});
    }
    return DemoV2Result.capture(canvas,key,result.facts);
  }
  function showJournal(result){
    const {count,facts,slots,secondLine}=result;
    $('journal').open=false;
    $('journal-count').textContent='今日捣蛋 '+count+' 件'+(facts.gaCount>=5?' · 今天嘎了 '+facts.gaCount+' 声':'');
    $('journal-stamps').replaceChildren(...slots.map(slot=>{
      const cell=document.createElement('li'),stamp=document.createElement('b');
      stamp.textContent=slot.title||'？';
      if(slot.title)stamp.className='earned';
      cell.append(slot.label,stamp);
      return cell;
    }));
    $('journal-note').textContent=secondLine||'';
  }
  $('journal').addEventListener('toggle',()=>{
    if($('journal').open)$('journal').scrollIntoView({block:'nearest'});
  });
  // Share the same PNG the player can save. Never include a preview URL.
  function offerShare(png){
    const button=$('share');
    button.hidden=true;button.onclick=null;
    if(!png||!navigator.share||!navigator.canShare)return;
    try{
      const bytes=atob(png.slice(png.indexOf(',')+1));
      const data=new Uint8Array(bytes.length);
      for(let i=0;i<bytes.length;i++)data[i]=bytes.charCodeAt(i);
      const files=[new File([data],$('download').download,{type:'image/png'})];
      if(!navigator.canShare({files}))return;
      button.hidden=false;
      button.onclick=async()=>{
        try{await navigator.share({files});}
        catch(error){if(error.name!=='AbortError')button.hidden=true;}
      };
    }catch{ /* Saving and long press remain available on older embedded browsers. */ }
  }
  async function showResult(){
    DemoV2Sound.music(null);
    token++;timeline=null;gaMotion=null;queuedGa=false;phase='result';lastResult=M.buildResult(state);
    const mine=token,highlight=await resultMoment(lastResult);
    await DemoV2Result.ready;
    if(mine!==token)return;
    lastResult.highlightFacts=highlight.facts;
    moments.clear();
    const image=$('result-image'), preview=$('result-seal-preview');
    const animate=!window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const png=DemoV2Result.render(lastResult,highlight,animate?preview:null);
    const {title,note}=DemoV2Result.copy(lastResult,highlight.shot);
    image.alt=title+'。'+note+lastResult.bird.stamp+'。你是北京的一只乌鸦 · 小红书 @CRocodile7';
    $('download').download='北京乌鸦-'+title+'.png';
    showJournal(lastResult);
    image.src=png;
    await image.decode().catch(()=>{});
    if(mine!==token)return;
    $('download').href=png;
    offerShare(png);
    $('replay-hint').textContent=lastResult.replayHint;
    $('game').hidden=true;
    $('result').hidden=false;
    document.body.classList.remove('night');
    window.scrollTo(0,0);
    track('result',{title:lastResult.titleKey});
  }
  function restart(){token++;timeline=null;queuedGa=false;gaMotion=null;DemoV2Sound.silence();state=newDay();lastResult=null;moments.clear();offerShare(null);$('game').hidden=false;$('result').hidden=true;$('debug-panel').hidden=true;$('replay-hint').textContent='';$('result-seal-preview').replaceChildren();$('result-image').removeAttribute('src');$('download').removeAttribute('href');enter('N03',{prologue:true});}
  function tick(now){
    if(!last)last=now;const dt=Math.min((now-last)/1000,.1);last=now;
    if(!testMode&&!document.hidden)elapsed+=dt;
    update();requestAnimationFrame(tick);
  }
  function update(){pump();pumpGa();advanceAfterFeedback();render();}
  // Capture the first trusted click before its game handler schedules an effect.
  document.addEventListener('click',event=>{if(event.isTrusted)DemoV2Sound.unlock();},true);
  $('caw').onclick=requestGa;$('restart').onclick=restart;$('again').onclick=restart;
  $('result-seal-preview').onanimationend=event=>{
    if(event.animationName==='result-seal-land')event.currentTarget.replaceChildren();
  };
  $('sound').onclick=()=>{muted=!muted;DemoV2Sound.setMuted(muted);updateSound();};$('retry').onclick=()=>enter(state.scene);
  window.DemoV2Game={get ready(){return current!==null&&phase!=='loading';},get state(){return state;},get phase(){return phase;},get visual(){return visual;},get result(){return lastResult;},get current(){return current;},choose,restart,enter,render,get camera(){return camera;},get preloaded(){return [...scenes.keys()];},advance(ms){if(!testMode)throw Error('Manual clock requires #test');elapsed+=ms/1000;update();},get clock(){return elapsed;},get choices(){return choices.map(x=>x.id);}};
  // Only the explicit poster gallery uses these example facts.
  function previewState(index){
    const sample=M.fresh(state.seed),f=sample.facts;
    const examples=[
      {coupleDrop:true,metroDrop:true},
      {tabAction:'pull',tabOwner:'hero',tabReclaimed:true,tabLocation:'bark',hasCar:true,carLocation:'tree'},
      {rodeInBasket:true,owlOutcome:'sun'},
      {chessAdvised:true,owlOutcome:'far'},
      {chessNapped:true,owlOutcome:'sun'},
      {roost:'eave',yanjiao:true},
      {roost:'window',hutongMailDelivered:true,hutongMailReturned:true},
      {couplePeek:true,coupleInterrupted:true,owlJoined:true,owlStareSurvived:true,owlOutcome:'retreat',hasCar:true,carLocation:'tree'},
      {coupleInterrupted:true,owlJoined:true,owlStareSurvived:true,owlOutcome:'hold',chessNapped:true},
      {coupleInterrupted:true,owlOutcome:'far',hasCar:true,carLocation:'tree'},
      {coupleDrop:true,owlOutcome:'far',hasCar:true,carLocation:'tree'},
      {coupleRoute:'watch',owlOutcome:'far',metroDrop:true,hasCar:true,carLocation:'tree'}
    ];
    f.roost='flock';
    if(!params.has('facts'))Object.assign(f,examples[index]);
    else{
      for(const key of params.get('facts').split(','))if(typeof f[key]==='boolean')f[key]=true;
      if(f.couplePeek)f.coupleInterrupted=true;
      if(f.hasCar)f.carLocation='tree';
      if(f.yanjiao)f.roost='eave';
    }
    return sample;
  }
  async function boot(){
    DemoV2Sound.load().catch(()=>{});
    if(params.has('allresults')||params.has('result')){
      await DemoV2Result.ready;
      const total=Object.keys(M.TITLES).length;
      if(params.has('result')){
        const index=Math.max(0,Math.min(total-1,(parseInt(params.get('result').replace('R',''),10)||1)-1));
        state=previewState(index);await showResult();return;
      }
      $('game').hidden=true;phase='result';document.body.classList.add('debug-view');$('debug-panel').hidden=false;const info=document.createElement('p');info.textContent=total+' 个称号 · 调试数据预览，不属于真实游玩记录';$('debug-panel').append(info);
      for(let i=0;i<total;i++){
        const img=new Image(),result=M.buildResult(previewState(i));
        img.src=DemoV2Result.render(result,await resultMoment(result));
        img.alt=result.title;$('debug-panel').append(img);
      }
      return;
    }
    const event=EVENTS.find(e=>e.id===params.get('event'));
    await enter(event?.id||'N03',{prologue:!event});
    if(params.has('debug')){
      $('debug-panel').hidden=false;for(const e of EVENTS){const b=document.createElement('button');b.textContent=e.id;b.onclick=()=>enter(e.id);$('debug-panel').append(b);}
    }
  }
  requestAnimationFrame(tick);boot().catch(error=>{console.error(error);$('loading').querySelector('p').textContent='素材加载失败，请再试一次。';$('retry').hidden=false;});
})();
