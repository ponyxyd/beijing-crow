// Scene art composition only. Preview fixtures do not create gameplay facts.
(function () {
  'use strict';
  const root=new URL('.',document.currentScript.src).href;
  // The top face is an ellipse above the cylinder side. Lettering shares its plane.
  function drawRook(ctx,image,{x,y,width=88,tilt=.70,rotation=-.10,label='车',color='#a13227',textRotation=0}={}){
    const height=width*image.height/image.width;
    ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.drawImage(image,-width/2,-height/2,width,height);
    ctx.translate(0,-height*.075);ctx.transform(1,.035,-.10,tilt,0,0);
    ctx.rotate(textRotation);ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+width*.62+'px "Kaiti SC","STKaiti","Songti SC",serif';ctx.fillText(label,0,0);ctx.restore();
  }
  window.CrowRook={draw:drawRook};
  async function createScene(stage,preview=false){
  const ctx=stage.getContext('2d');
  const images={},manifest={};
  const placement={
    'elder-a':{x:-18,y:760,scale:.54,arm:[[180,320],[620,320],[620,515],[675,523],[765,522],[850,527],[927,585],[930,689],[715,713],[512,700],[310,654],[210,600]]},
    'elder-b':{x:485.5,y:790,scale:.51,arm:[[35,493],[155,470],[280,452],[400,470],[529,433],[650,320],[1137,320],[1137,840],[950,840],[900,780],[650,700],[492,655],[315,685],[185,665],[40,650]]}
  };
  const crow={x:818,y:1278,scale:.51,facing:'left'};
  // Players sit left/right: ranks cross the table, files recede in depth.
  const boardCorners={topLeft:[283,1063],topRight:[729,1063],bottomLeft:[241,1266],bottomRight:[769,1266]};
  const rook={file:7,rank:7};
  const pieces=[
    [4,0,'将','black'],[3,0,'士','black'],[5,0,'士','black'],[2,0,'象','black'],[6,0,'象','black'],
    [1,2,'马','black'],[7,2,'炮','black'],[0,4,'卒','black'],[4,3,'卒','black'],[8,3,'卒','black'],
    [4,9,'帅','red'],[3,9,'仕','red'],[5,9,'仕','red'],[2,9,'相','red'],[6,9,'相','red'],
    [1,7,'马','red'],[2,5,'炮','red'],[0,6,'兵','red'],[4,6,'兵','red']
  ];
  const fixtures={plain:{hasCap:false,hasCar:false},cap:{hasCap:true,hasCar:false}};
  let boardCache;
  function polygon(c,points){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();}
  function boardPoint(file,rank){
    const t=file/8,u=rank/9;
    const left=[302-35*t,1081+167*t],right=[710+35*t,1081+167*t];
    return [left[0]+(right[0]-left[0])*u,left[1]];
  }
  function boardLayer(){
    const c=document.createElement('canvas');c.width=1080;c.height=1920;const g=c.getContext('2d');
    const {topLeft,topRight,bottomLeft,bottomRight}=boardCorners;
    g.fillStyle='#76533835';polygon(g,[topLeft,topRight,[bottomRight[0]+4,bottomRight[1]+6],[bottomLeft[0]+4,bottomLeft[1]+6]]);g.fill();
    g.fillStyle='#e3c992';polygon(g,[topLeft,topRight,bottomRight,bottomLeft]);g.fill();
    g.save();g.clip();let seed=8731;
    for(let i=0;i<7000;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=240+seed%535;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;const y=1063+seed%207;
      g.fillStyle=i%2?'#fff4d31a':'#7c552a0b';g.fillRect(x,y,1.5,1);
    }g.restore();
    g.strokeStyle='#805e3c';g.lineWidth=1.7;
    for(let r=0;r<10;r++){const a=boardPoint(0,r),b=boardPoint(8,r);g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();}
    for(let f=0;f<9;f++)for(const [a,b] of (f===0||f===8?[[0,9]]:[[0,4],[5,9]])){
      g.beginPath();g.moveTo(...boardPoint(f,a));g.lineTo(...boardPoint(f,b));g.stroke();
    }
    for(const start of [0,7])for(const [a,b] of [[[3,start],[5,start+2]],[[5,start],[3,start+2]]]){
      g.beginPath();g.moveTo(...boardPoint(...a));g.lineTo(...boardPoint(...b));g.stroke();
    }
    g.fillStyle='#886340';g.textAlign='center';g.textBaseline='middle';g.font='25px "Songti SC",serif';
    for(const [file,label,angle] of [[2,'楚河',Math.PI/2],[6,'汉界',-Math.PI/2]]){
      g.save();g.translate(...boardPoint(file,4.5));g.scale(1,.62);g.rotate(angle);g.fillText(label,0,0);g.restore();
    }
    return c;
  }
  let reaction=0,handReach=0,reactionAlpha=0,reactionState=null;
  function drawActor(key,arm=false,glance=0){
    const p=placement[key];ctx.save();ctx.translate(p.x,p.y);ctx.scale(p.scale,p.scale);
    if(arm){polygon(ctx,p.arm);ctx.clip();}
    // Both poses share the registered center/seat. The arm pass never shifts the body image.
    const look=Math.max(reactionAlpha,glance);
    for(const [suffix,alpha] of [['',1-look],['-react',look]]){
      if(alpha<=0)continue;const m=manifest[key+suffix],b=m.registration||m.crop;
      ctx.globalAlpha=alpha;ctx.drawImage(images[key+suffix],b.x,b.y-Math.sin(look*Math.PI)*5,b.width,b.height);
    }
    ctx.restore();
  }
  function tabletop(){
    ctx.save();polygon(ctx,[[226,1032],[847,1032],[947,1301],[947,1336],[129,1336],[129,1301]]);ctx.clip();ctx.drawImage(images.background,0,0,1080,1920);ctx.restore();
  }
  function pieceAt(x,y,label,color,width=46,angle=0){
    const height=width*.59;
    ctx.fillStyle='#57391f24';ctx.beginPath();ctx.ellipse(x+2,y+height*.38,width*.48,height*.36,0,0,Math.PI*2);ctx.fill();
    drawRook(ctx,images['piece-blank'],{x,y,width,tilt:.64,rotation:0,label,textRotation:angle,color:color==='red'?'#a13227':'#37322b'});
  }

  function mouthPoint(time=0){
    const p=CrowRig.poseAt(time,'idle'),local=CrowRig.bodyPoint(CrowRig.geometry.mouth,p);
    return [crow.x-(local[0]-CrowRig.geometry.ground[0])*crow.scale,crow.y+(local[1]-CrowRig.geometry.ground[1])*crow.scale];
  }
  function render(options={}){
    const {time=0,backgroundOnly=false,showCrow=true,fixture=fixtures.plain}=options;reaction=options.reaction||0;handReach=options.handReach||0;const target=reaction>0;
    if(!reactionState||time<reactionState.at){reactionAlpha=target?1:0;reactionState={target,at:time,from:reactionAlpha};}
    if(target!==reactionState.target)reactionState={target,at:time,from:reactionAlpha};
    const blend=Math.max(0,Math.min(1,(time-reactionState.at)/.12));reactionAlpha=reactionState.from+((target?1:0)-reactionState.from)*blend;

    if(fixture.hasCap&&fixture.hasCar)throw new Error('One mouth cannot carry both cap and rook');
    ctx.clearRect(0,0,1080,1920);ctx.drawImage(images.background,0,0,1080,1920);
    if(backgroundOnly)return;
    ctx.fillStyle='#5b504024';
    for(const [x,y,w] of [[224,1498,61],[370,1470,58],[687.6,1448.3,56.7],[865.2,1459.6,59.5]]){ctx.beginPath();ctx.ellipse(x,y,w,8,0,0,Math.PI*2);ctx.fill();}
    const [left,right]=options.glance||[0,0];
    drawActor('elder-a',false,left);drawActor('elder-b',false,right);tabletop();ctx.drawImage(boardCache,0,0);
    for(let [f,r,label,color] of [...pieces].sort((a,b)=>a[0]-b[0])){
      // Move to (4,5) to check the general at (4,0) over the pawn at (4,3).
      if(options.movePiece&&label==='炮'&&color==='red')f+=2*options.movePiece;
      const [x,y]=boardPoint(f,r);
      pieceAt(x,y,label,color,42+f*.9,color==='red'?-Math.PI/2:Math.PI/2);
    }
    if(!fixture.hasCar&&!options.carRemoved){const [x,y]=boardPoint(rook.file,rook.rank);pieceAt(x,y,'车','red',68);}
    drawActor('elder-a',true,left);drawActor('elder-b',true,right);
    if(showCrow){
      ctx.fillStyle='#4e423139';ctx.beginPath();ctx.ellipse(crow.x+7,crow.y+5,77,10,0,0,Math.PI*2);ctx.fill();
      const [x,y]=mouthPoint(time);
      if(fixture.hasCap)ctx.drawImage(images['bottle-cap'],x-31,y-1,35,18);
      if(fixture.hasCar)pieceAt(x-16,y+10,'车','red',56);
      CrowRig.draw(ctx,{...crow,time,action:'idle',mood:'normal',scarf:false});
    }
  }
  async function init(){
    const data=await(await fetch(root+'assets/manifest.json')).json();Object.assign(manifest,data.assets);
    await Promise.all([CrowRig.load(),...Object.entries({background:'background-v2.webp',...Object.fromEntries(Object.entries(manifest).map(([k,v])=>[k,v.file]))}).map(async([key,file])=>{const im=new Image();im.src=root+file;await im.decode();images[key]=im;})]);
    boardCache=boardLayer();
    if(!preview)return {ready:true,render,fixtures,placement,crow,rook,boardPoint,mouthPoint,images,manifest,boardCache,pieceAt};
    const refresh=()=>render({backgroundOnly:document.querySelector('#view').value==='background',fixture:document.querySelector('#cap').checked?fixtures.cap:fixtures.plain});
    document.querySelector('#view').addEventListener('change',refresh);document.querySelector('#cap').addEventListener('change',refresh);
    window.ChessScene={ready:true,render,fixtures,placement,crow,rook,boardPoint,mouthPoint,images,manifest,boardCache};refresh();
  }
  return init();
  }
  window.CrowScenes=window.CrowScenes||{};
  window.CrowScenes.E01=createScene;
  if(!document.currentScript.hasAttribute('data-game'))createScene(document.querySelector('#stage'),true).catch(error=>{document.querySelector('#status').textContent='素材加载失败：'+error.message;console.error(error);});
})();
