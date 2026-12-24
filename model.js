// A day is replayable: only completed actions can earn a portrait or a stamp.
(function(root){
  'use strict';
  const TYPES={
    clinic:'肛肠科常客', jewels:'三里屯珠宝大盗', noble:'正黑旗落魄贵族', uncle:'公园编外大爷',
    wild:'闲云野鸦', hebei:'河北乌鸦', 'hutong-mail':'在京务工鸟', everywhere:'怎么哪儿都有你鸦'
  };
  // One personality can earn different headlines from the actual moment on its card.
  const TITLES={
    ...TYPES,stare:'把夜猫子熬睡了',
    guest:'恋综飞行嘉宾',study:'海淀劝学大使',bike:'让我独享单车'
  };
  const owlNote='熬的满脸都是黑眼圈鸦。';
  function fresh(seed=123){
    return {seed,scene:'N03',seenEvents:[],facts:{
      tabAction:null,tabOwner:null,tabLocation:null,tabReclaimed:false,
      coupleRoute:null,coupleInterrupted:false,couplePeek:false,coupleDrop:false,
      metroRoute:null,metroDrop:false,rodeInBasket:false,
      owlJoined:false,owlStareSurvived:false,owlOutcome:null,
      hutongMailDelivered:false,hutongMailReturned:false,hasCar:false,carLocation:null,
      chessAdvised:false,chessNapped:false,roost:null,yanjiao:false,gaCount:0
    },dims:{D:[],E:[],G:[]},evidence:{},report:[],committed:[]};
  }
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
  // Keep the original three axes available to the debugger. Missing evidence stays unknown.
  function judge(dims){
    const directions={},confidence={};
    for(const key of ['D','E','G']){
      const list=(dims[key]||[]).filter(v=>v===1||v===-1),sum=list.reduce((a,b)=>a+b,0);
      directions[key]=sum>0?1:sum<0?-1:list.at(-1)||-1;
      confidence[key]=!list.length?'unknown':list.some(v=>v!==list[0])?'mixed':'high';
    }
    const typeId=(directions.D>0?4:0)+(directions.E>0?2:0)+(directions.G>0?1:0);
    return {...directions,confidence,typeId};
  }
  function mischiefCount(f){
    return Number(!!(f.coupleInterrupted||f.coupleDrop||f.tabReclaimed))+Number(!!f.metroDrop)
      +Number(!!f.owlJoined)+Number(!!(f.hasCar||f.chessAdvised));
  }
  function headlineKey(f){
    const count=mischiefCount(f),sun=f.owlOutcome==='sun';
    const held=f.owlStareSurvived&&f.owlOutcome==='hold';
    // Paired choices can tell a stronger story than any single scene.
    if(f.coupleDrop&&f.metroDrop)return 'clinic';
    if(sun&&f.rodeInBasket&&f.chessNapped)return 'noble';
    if(f.tabReclaimed&&f.tabOwner==='hero')return 'jewels';
    if(sun&&f.rodeInBasket)return 'noble';
    const rested=sun||(f.owlOutcome==='far'&&count===0)||(f.owlOutcome==='retreat'&&count===1);
    if(f.chessNapped&&rested)return 'wild';
    if(f.metroDrop&&f.hasCar&&!f.couplePeek)return 'bike';
    if(f.chessAdvised&&f.couplePeek)return 'uncle';
    if(held&&f.chessNapped&&count>=2)return 'stare';

    // A busy day can keep the bench moment even after a special trip home.
    const bench=f.coupleDrop?'study':f.couplePeek?'everywhere':f.coupleInterrupted?'guest':null;
    if(bench&&count>=(bench==='guest'?3:2))return bench;
    if(f.hutongMailDelivered&&f.hutongMailReturned)return 'hutong-mail';
    if(f.roost==='eave'&&f.yanjiao)return 'hebei';

    // Otherwise use the strongest completed moment, including a quiet day.
    if(bench)return bench;
    if(f.chessAdvised&&f.coupleRoute==='watch')return 'uncle';
    if(held)return 'stare';
    if(f.tabReclaimed)return 'jewels';
    if(f.metroDrop)return 'bike';
    if(f.chessAdvised)return 'uncle';
    if(f.rodeInBasket)return 'noble';
    if(f.chessNapped)return 'wild';
    if(f.hasCar)return 'everywhere';
    return null;
  }
  function portrait(f,seed=123){
    const headline=headlineKey(f);
    // Keep the eight journal categories separate from the printed titles.
    const key=!headline||TYPES[headline]?headline:'everywhere';
    function card(shot,stamp,note){
      return {key,name:TITLES[headline]||'明儿再嘎',shot,stamp,note};
    }
    switch(headline){
      case 'clinic':return card('metro','精准空投','那你瞄准干嘛鸦？');
      case 'jewels':return card(f.tabAction?'tug':'ring','物归原主','抢回我的亮晶晶。');
      case 'noble':return card('basket','专车接送','师傅慢点开鸦。');
      case 'uncle':return card('guide','场外指导','好想退休鸦。');
      case 'wild':{
        // Both scenes use the same coin flip, stable for the whole day.
        const note=seed&1?'那么拼，给鸦谁干呢？':'不如睡会鸦。';
        return f.owlOutcome==='sun'?card('sun','宜晒太阳',note):card('nap','宜午睡',note);
      }
      case 'hebei':return card('roost','跨省通勤','通勤才两个小时，真不远鸦。');
      case 'hutong-mail':return card('hutong-mail','夜班邮差','信是给他的。灯是给我留的。');
      case 'everywhere':return f.couplePeek
        ?card('peek','嘎然而止','他俩约会，我坐主位。')
        :card('car','北京有车','没摇号，叼走的。');
      case 'stare':return card('owl','大眼瞪小眼',owlNote);
      case 'study':return card('hat','精准空投','用知识武装自己鸦。');
      case 'guest':return card('recoil','嘎然而止','不打扰了，您二位继续。');
      case 'bike':return card('metro','一座难求','我只是路过，顺便占了个座。');
    }
    // A direct scene preview can omit all earlier choices.
    return card('roost','收工',f.roost==='window'?'灯还亮着。我先睡了。':'挤一挤，暖和。');
  }
  function replayHint(f){
    if(f.coupleDrop&&!f.metroDrop)return '再瞄准一个试试？';
    if(f.tabOwner&&!f.tabReclaimed&&f.hasCar)return '不抢回亮晶晶吗？';
    if(!f.rodeInBasket&&f.tabReclaimed)return '试试坐车筐？';
    if(f.chessNapped&&f.owlOutcome==='sun')return '下回，指点一下大爷？';
    if(f.roost!=='window')return '胡同的灯还亮着？';
    if(!f.hutongMailDelivered)return '奶奶的信写给谁？';
    if(!f.couplePeek)return '下回，从书后探个头？';
    return '朝猫头鹰嘎两声？';
  }
  function buildResult(state){
    const f=state.facts,bird=portrait(f,state.seed);
    const slots=[
      {label:'情侣',title:f.tabReclaimed?'物归原主':f.coupleDrop?'精准空投':f.coupleInterrupted?'嘎然而止':null},
      {label:'猫头鹰',title:f.owlStareSurvived?'大眼瞪小眼':null},
      {label:'地铁口',title:f.metroDrop?'一座难求':null},
      {label:'棋桌',title:f.hasCar?'北京有车':f.chessAdvised?'场外指导':null}
    ];
    const reports=[
      f.hutongMailReturned&&'飞过河送了封信，回来时窗还亮着。',
      f.yanjiao&&'又飞了一个小时，整个楼顶就我一户。',
      f.rodeInBasket&&'在地铁口搭了趟便车。',
      f.tabReclaimed&&'把亮晶晶藏进了树皮缝。',
      f.coupleDrop&&f.metroDrop&&'一趟投中他，一趟投中车座。',
      f.couplePeek&&'他俩看对眼了。我也看了。',
      f.owlOutcome==='hold'&&'跟猫头鹰对视，'+owlNote,
      f.owlOutcome==='retreat'&&'撤的时候，倒是挺齐。',
      f.owlOutcome==='far'&&'站远了看热闹，结果成了掩体。',
      f.owlOutcome==='sun'&&'晒了会儿肚皮。',
      f.chessNapped&&'在棋桌旁的树上睡了一觉。',
      f.chessAdvised&&'大爷让我来。我没下。',
      f.hasCar&&'从大爷那儿提了辆车。',
      f.roost==='flock'&&'我一落脚，它们都挪了挪。',
      f.roost==='window'&&!f.hutongMailDelivered&&'没接夜班，在窗台睡了。'
    ].filter(Boolean).slice(0,2);
    return {bird,title:bird.name,titleKey:bird.key,count:mischiefCount(f),slots,reports,
      secondLine:reports[0]||null,replayHint:replayHint(f),facts:{...f},highlightKey:bird.shot};
  }
  const api={TYPES,TITLES,fresh,commit,evidence,judge,mischiefCount,portrait,buildResult};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DemoV2Model=api;
})(typeof window==='undefined'?globalThis:window);
