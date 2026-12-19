// Art review fixtures only. No game state, facts, scoring or game progression.
(function(){
'use strict';
  const root=new URL('.',document.currentScript.src).href;
  async function createScene(canvas,preview=false){
const g=canvas.getContext('2d',{willReadFrequently:true});
const images={},manifest={},anchors={canvas:[1080,1920],crow:{x:710,y:802,scale:.56,facing:'left'},dropCrow:{x:684,y:802,scale:.56,facing:'right'},bike:{x:530,y:1140,width:490,height:304.56},saddle:[690,1200],dropPath:{start:[608,751],end:[690,1200]},choices:[[64,1590,952,128],[64,1740,952,128]]};
const placements={scan:{x:330,y:865,height:580},freeze:{x:330,y:865,height:580},up:{x:330,y:865,height:580},search:{x:330,y:865,height:580},walk:{x:220,y:927,height:510},leave:{x:120,y:865,height:580},push:{x:581,y:866,height:580}};
let frameTime=0,lastPose=null;
function actorImage(name,p,clip,alpha=1,bounce=0){const im=images['commuter-'+name],w=p.height*im.width/im.height;g.save();g.globalAlpha=alpha;if(clip){g.beginPath();g.rect(...clip);g.clip()}g.drawImage(im,p.x,p.y+bounce,w,p.height);g.restore();return [p.x,p.y,w,p.height]}
function actor(name,p,clip){
 if(preview)return actorImage(name,p,clip);
 if(clip)return actorImage(name,p,clip,lastPose?.alpha??1);
 if(!lastPose||frameTime<lastPose.at||frameTime-lastPose.frame>.25)lastPose={name,p,at:frameTime,previous:null};
 if(lastPose.name!==name)lastPose={name,p,at:frameTime,previous:{name:lastPose.name,p:lastPose.p}};
 const u=Math.max(0,Math.min(1,(frameTime-lastPose.at)/.12));
 if(lastPose.previous&&u<1)actorImage(lastPose.previous.name,lastPose.previous.p,null,1-u);
 lastPose.frame=frameTime;lastPose.p=p;lastPose.alpha=lastPose.previous?u:1;return actorImage(name,p,null,lastPose.alpha,lastPose.previous?-Math.sin(u*Math.PI)*8:Math.sin(frameTime*1.4)*1.5);
}
function shadow(x,y,w){g.fillStyle='#474f4825';g.beginPath();g.ellipse(x,y,w,10,0,0,Math.PI*2);g.fill()}
function bike(dx=0,parked=true){const b=anchors.bike;shadow(b.x+b.width/2+dx,b.y+b.height-2,b.width*.45);if(parked){g.strokeStyle='#5b5e54';g.lineWidth=6;g.beginPath();g.moveTo(786+dx,1342);g.lineTo(764+dx,1441);g.stroke();}g.drawImage(images.bike,b.x+dx,b.y,b.width,b.height)}
function crow(view,time,bird){
 const perch=view==='drop'?anchors.dropCrow:anchors.crow;
 CrowRig.draw(g,{...perch,tailLift:view==='drop'?1:0,tilt:view==='look-up'?-.06:0,
   action:'idle',mood:['hit','look-up','left-behind'].includes(view)?'confused':'normal',time,scarf:false,...bird});
}
function sign(){g.save();g.fillStyle='#526877';g.font='500 31px "PingFang SC",sans-serif';g.textAlign='center';g.fillText('地铁出站口  ↑',253,824);g.restore()}
const captions={approach:'最后一辆。',scan:'手机刚举起来。',drop:'车座先到一步。',hit:'手停在半空。','search-left':'左边，没有。','search-right':'右边，也没有。','look-up':'他抬头，你偏头。',leave:'剩下的路，走着去。','left-behind':'车还在，痕迹也在。',push:'放他一马。',clear:'干净车座，推走了。'};
function ui(view){g.textAlign='left';g.fillStyle='#54645e';g.font='500 28px "PingFang SC",sans-serif';g.fillText('北京 · 地铁出站口',65,105);g.fillStyle='#3d4e46';g.font='500 52px "Songti SC",serif';g.fillText(captions[view]||'空车区',64,180);g.font='27px "PingFang SC",sans-serif';g.fillStyle='#68766c';g.fillText('场景首稿 · 待审阅',67,244);for(let i=0;i<2;i++){const [x,y,w,h]=anchors.choices[i];g.fillStyle=i===0?'#5b6d5b':'#f7f0e1f5';g.beginPath();g.roundRect(x,y,w,h,22);g.fill();g.fillStyle=i===0?'#fff7e5':'#4c5c50';g.font='500 42px "PingFang SC",sans-serif';g.fillText(i===0?'往车座空投':'放他一马',108,y+80)} }
function render(options={}){frameTime=options.time||0;const {view='scan',ui:showUI=true,mark:showMark=['hit','search-left','search-right','look-up','leave','left-behind'].includes(view),dropProgress=.58,move=0,time=0,showCrow=true}=options;if(g.reset)g.reset();else canvas.width=canvas.width;const pan=options.pan||0;g.drawImage(images.background,pan,0);if(pan>0)g.drawImage(images.background,pan-1080,0);if(pan<0)g.drawImage(images.background,pan+1080,0);if(view==='background')return;g.save();g.translate(pan,0);sign();
const hasBike=!['clear'].includes(view);if(hasBike&&view!=='push'&&view!=='approach-bike')bike();
if(view==='approach'){const p={...placements.walk,x:placements.walk.x+move*110,y:placements.walk.y-move*62,height:510+move*70};shadow(p.x+105,p.y+p.height-1,65);actor('walk',p)}
if(['scan','drop','hit','search-left','search-right','look-up'].includes(view)){shadow(438,1445,67);const pose=view==='look-up'?'up':view==='search-left'?'search':['hit','search-right'].includes(view)?'freeze':'scan';actor(pose,placements[pose]);}
if(view==='approach-bike'){
  // Walk behind the bicycle before changing to the two-handed pushing pose.
  const p={...placements.scan,x:placements.scan.x+move*280,y:placements.scan.y-5*Math.sin(move*2*Math.PI)};
  shadow(p.x+108,1445,67);actor('walk',p);bike();
}
if(view==='leave'){const p={...placements.leave,x:placements.leave.x-move*450};shadow(p.x+143,1445,70);actor('leave',p)}
if(view==='push'){g.save();g.beginPath();g.rect(0,0,1080,1920);g.clip();const dx=move*680,p={...placements.push,x:placements.push.x+dx};shadow(p.x+150,p.y+p.height,75);actor('push',p);bike(dx,false);
// A narrow far-side handlebar supplies perspective absent from the side-view sprite.
g.save();g.globalAlpha=lastPose?.alpha??1;
g.strokeStyle='#66747b';g.lineWidth=9;g.lineCap='round';g.beginPath();g.moveTo(814+dx,1111);g.lineTo(863+dx,1166);g.lineTo(908+dx,1088);g.stroke();g.strokeStyle='#3e4d57';g.lineWidth=15;for(const [x,y] of [[814,1111],[908,1088]]){g.beginPath();g.moveTo(x-15+dx,y+3);g.lineTo(x+12+dx,y-3);g.stroke();}
g.restore();
actor('push',p,[p.x+209,p.y+225,49,40]);actor('push',p,[p.x+297,p.y+201,58,39]);g.restore();}

if(showMark&&hasBike)CrowDrop.stain(g,...anchors.saddle,.78);
if(showCrow)crow(view,time,options.bird);
if(view==='drop')CrowDrop.fall(g,anchors.dropPath,dropProgress);
if(showUI)ui(view);g.restore();
}
let animation=0;function play(branch){cancelAnimationFrame(animation);const start=performance.now();function step(now){const t=(now-start)/1000;let view,move=0,u=.5;if(branch==='hit'){if(t<.9){view='drop';u=t/.9}else if(t<2.2)view='hit';else if(t<2.9)view='search-left';else if(t<3.6)view='search-right';else if(t<4.8)view='look-up';else if(t<6.1){view='leave';move=(t-4.8)/1.3}else view='left-behind'}else{if(t<1)view='scan';else if(t<2.7){view='push';move=(t-1)/1.7}else view='clear'}document.querySelector('#view').value=view;render({view,move,dropProgress:u,time:0});if(t<(branch==='hit'?6.2:2.8))animation=requestAnimationFrame(step)}animation=requestAnimationFrame(step)}
async function init(){Object.assign(manifest,await(await fetch(root+'assets/manifest.json')).json());await Promise.all([CrowRig.load(),...Object.entries(manifest.assets).map(async([name,m])=>{const im=new Image();im.src=root+m.file;await im.decode();images[name]=im})]);if(!preview)return {ready:true,render,play,images,manifest,anchors,placements};window.MetroScene={ready:true,render,play,images,manifest,anchors,placements,mark:CrowDrop.preview()};render();document.querySelector('#view').onchange=e=>{cancelAnimationFrame(animation);render({view:e.target.value})};document.querySelector('#hit-play').onclick=()=>play('hit');document.querySelector('#spare-play').onclick=()=>play('spare');document.querySelector('#save').onclick=()=>{const a=document.createElement('a');a.download='metro-'+document.querySelector('#view').value+'.webp';a.href=canvas.toDataURL();a.click()};}return init();
  }
  window.CrowScenes=window.CrowScenes||{};
  window.CrowScenes.N01=createScene;
  if(!document.currentScript.hasAttribute('data-game'))createScene(document.querySelector('#stage'),true);
})();
