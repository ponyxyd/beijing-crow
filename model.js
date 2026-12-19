// Gameplay records are separate from personality evidence and rendering.
(function(root){
  'use strict';
  const TYPES=[
    ['省电观众','sit','什么热闹都看了，什么麻烦都没沾。'],
    ['暗中整活家','sit','动静不大，但现场总会多出点什么。'],
    ['端庄显眼包','stand','规规矩矩，但必须站在画面中间。'],
    ['远程整活王','stand','离得远远的，整得明明白白。'],
    ['沉默实干鸟','lean','话不多，事是真上手了。'],
    ['无声捣蛋家','lean','等大家反应过来，它已经在树上了。'],
    ['正面硬刚鸟','lean','哪儿有事往哪儿凑，还是正脸。'],
    ['胆大显眼包','closeup','敢整，还要你看着它整。']
  ];
  function fresh(seed=123){return {seed,scene:'N03',seenEvents:[],facts:{tabAction:null,tabOwner:null,tabLocation:null,coupleRoute:null,coupleInterrupted:false,couplePeek:false,coupleDrop:false,metroRoute:null,metroDrop:false,owlJoined:false,owlStareSurvived:false,owlOutcome:null,hutongMailDelivered:false,hutongMailReturned:false,hasCar:false,carLocation:null,chessWatched:false,roost:null,gaCount:0},dims:{D:[],E:[],G:[]},evidence:{},report:[],committed:[]};}
  function commit(state,key,facts={},report=null){
    if(state.committed.includes(key))return false;
    state.committed.push(key);Object.assign(state.facts,facts);
    if(report)state.report.push({key,...report});return true;
  }
  function evidence(state,event,dimension,value){
    const key=event+':'+dimension;
    if(state.evidence[key]||![-1,1].includes(value))return;
    state.evidence[key]=true;state.dims[dimension].push(value);
  }
  function judge(dims){
    const directions={},confidence={};
    for(const key of ['D','E','G']){
      const list=(dims[key]||[]).filter(v=>v===1||v===-1),sum=list.reduce((a,b)=>a+b,0);
      directions[key]=sum>0?1:sum<0?-1:list.at(-1)||-1;
      confidence[key]=!list.length?'unknown':list.some(v=>v!==list[0])?'mixed':'high';
    }
    const typeId=(directions.D>0?4:0)+(directions.E>0?2:0)+(directions.G>0?1:0);
    return {...directions,confidence,typeId,name:TYPES[typeId][0],pose:TYPES[typeId][1],explanation:TYPES[typeId][2]};
  }
  const TITLE_POLICY={status:'confirmed',order:['hutong-mail','couple-ga','couple-drop','car','owl','metro']};
  function candidates(f){return [
    f.hutongMailDelivered&&{key:'hutong-mail',text:'胡同夜班邮差'},
    f.coupleInterrupted&&{key:'couple-ga',text:'嘎然而止'},
    f.coupleDrop&&{key:'couple-drop',text:'精准空投'},
    f.hasCar&&{key:'car',text:'北京有车'},
    f.owlStareSurvived&&{key:'owl',text:'大眼瞪小眼'},
    f.metroDrop&&{key:'metro',text:'一座难求'}
  ].filter(Boolean);}
  const MISCHIEF_NAMES=['老实本分鸦','也没干啥鸦','有点东西鸦','惹不起鸦','没谁了鸦'];
  function mischiefCount(f){return Number(!!(f.coupleInterrupted||f.coupleDrop))+Number(!!f.metroDrop)+Number(!!f.owlJoined)+Number(!!f.hasCar);}
  function highlightKey(f){return f.hutongMailDelivered?'hutong-mail':f.couplePeek?'peek':f.coupleDrop?'hat':f.coupleInterrupted?'recoil':f.hasCar?'car':f.owlStareSurvived?'owl':f.metroDrop?'metro':'roost';}
  function replayHint(f){
    // Ask about a path the player can still discover. Keep it off the saved card.
    if(f.roost!=='window')return '胡同那扇窗，怎么还亮着？';
    if(!f.hutongMailDelivered)return '奶奶那封信，写给谁的？';
    if(!f.couplePeek)return f.tabOwner?'下回，从书后探个头？':'下回，坐他俩中间？';
    if(!f.hasCar)return '大爷那辆车，能上天吗？';
    if(f.owlOutcome!=='far')return '躲远点就清静了？';
    return '朝猫头鹰嘎两声？';
  }
  function buildResult(state,policy=TITLE_POLICY){
    const bird=judge(state.dims),eligible=candidates(state.facts);
    const main=policy.status==='confirmed'?policy.order.map(k=>eligible.find(x=>x.key===k)).find(Boolean):eligible.length===1?eligible[0]:null;
    const count=mischiefCount(state.facts),name=MISCHIEF_NAMES[count];
    const f=state.facts;
    const roostReport=f.hutongMailDelivered?null:f.roost==='flock'?'下班飞了一小时，在市中心挤了根树枝。':f.roost==='eave'?'市中心顶层单间，拎包入住。':f.roost==='window'?'没接夜班，留在窗台睡了。':null;
    const moment=highlightKey(f);
    const momentReports={
      'hutong-mail':f.hutongMailReturned?'替吸血鬼送了封信。':'把信送到了河对岸。',
      peek:'他俩看对眼了。我也看了。',
      recoil:'嘎完就跑，书还举着。',
      hat:f.metroDrop?'一趟投中他，一趟投中车座。':'他俩撑开了同一本书。',
      metro:'地铁口占了个座。他没坐，走了。',
      owl:f.owlOutcome==='hold'?'和猫头鹰对视，它先闭的眼。':'说好一起上，回头只剩我。',
      car:'没花一分钱，从大爷那儿提的。',
      roost:f.roost==='flock'?'我一落脚，它们都挪了挪。':roostReport
    };
    const reports=[
      f.hutongMailDelivered&&(f.hutongMailReturned?'飞过河送了封信，又飞回那扇亮窗。':momentReports['hutong-mail']),
      count===0&&roostReport,
      f.coupleDrop&&momentReports.hat,
      f.couplePeek&&momentReports.peek,
      f.metroDrop&&momentReports.metro,
      f.owlOutcome==='hold'&&momentReports.owl,
      f.owlOutcome==='far'&&'只是站远了点，结果被挤成了夹心。',
      f.hasCar&&momentReports.car,
      f.chessWatched&&'点了三次头。没看懂。',
      count>0&&roostReport,
      f.hasCar&&f.carLocation==='tree'&&'车卡进树杈，停稳了。'
    ].filter(Boolean).slice(0,2);
    const cardReport=momentReports[moment]||reports[0]||null;
    // Pair two things the player actually did, instead of repeating the stamp.
    const secondLine=[
      f.hutongMailReturned&&'去的时候叼着信，回来时窗还亮着。',
      f.hasCar&&f.metroDrop&&'地铁口那位走着回家，我叼着车回家。',
      f.hasCar&&f.metroRoute==='spare'&&f.carLocation==='tree'&&'地铁口那位推着车，我叼着车。',
      f.hasCar&&f.carLocation==='eave'&&'顶层单间，车直接停床边。',
      f.hasCar&&f.carLocation==='tree'&&'车位也有了，在市中心的树杈上。',
      moment!=='owl'&&f.owlOutcome==='hold'&&'又跟猫头鹰对视了一会儿。它先闭的眼。',
      moment!=='owl'&&f.owlOutcome==='retreat'&&'说好一起冲，最后一起躲。',
      f.owlOutcome==='far'&&'挑了根清静的树枝，结果全挤来了。',
      f.owlOutcome==='sun'&&f.chessWatched&&'晒了会儿太阳，又去棋桌边装懂。',
      f.chessWatched&&'看棋点了三次头。没看懂。',
    ].find(Boolean)||null;
    const slots=[
      {label:'情侣',title:f.coupleDrop?'精准空投':f.coupleInterrupted?'嘎然而止':null},
      {label:'猫头鹰',title:f.owlStareSurvived?'大眼瞪小眼':null},
      {label:'地铁口',title:f.metroDrop?'一座难求':null},
      {label:'棋桌',title:f.hasCar?'北京有车':null}
    ];
    return {title:main?.text||name,titleKey:main?.key||null,bird,count,name,slots,reports,cardReport,secondLine,replayHint:replayHint(f),facts:{...state.facts},eligible,stamps:eligible.filter(x=>x.key!==main?.key),highlightKey:moment,pendingTitle:policy.status!=='confirmed'&&eligible.length>1};
  }
  const api={TYPES,TITLE_POLICY,fresh,commit,evidence,judge,candidates,MISCHIEF_NAMES,mischiefCount,highlightKey,buildResult};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DemoV2Model=api;
})(typeof window==='undefined'?globalThis:window);
