// Explicit art fixtures only. Does not read or write game facts.
(function(){
'use strict';
  const root=new URL('.',document.currentScript.src).href;
  async function createScene(stage,preview=false){
const ctx=stage.getContext('2d',{willReadFrequently:true}),images={};
const fixtures={
 'flock-with-car':{place:'tree',car:true,title:'车停好了。'},
 'flock-no-car':{place:'tree',car:false,title:'挤一挤，暖和。'},
 'eave-with-car':{place:'eave',car:true,title:'市中心单间，带车位。'},
 'eave-no-car':{place:'eave',car:false,title:'整个楼顶，就我一户。'},
 'flock-before':{place:'tree',car:false,title:'入夜，鸟群往回飞。',phase:'before'},
 'flock-gap':{place:'tree',car:false,title:'给你留了个位置。',phase:'gap'},
 'flock-landed':{place:'tree',car:false,title:'落稳了。',phase:'landed'},
 'eave-look':{place:'eave',car:false,title:'看最后一群鸟飞过。',phase:'look'},
 'tree-clean':{place:'tree',clean:true},'eave-clean':{place:'eave',clean:true}
};
const anchors={
  canvas:[1080,1920],moon:{x:527,y:865,radius:136},
  playerTree:{x:540,y:1065,scale:.61},playerEave:{x:628,y:1174,scale:.88},
  neighbors:[{x:176,y:1069,scale:.41},{x:344,y:1066,scale:.43},{x:840,y:1069,scale:.72}],
  rear:[{x:188,y:634,scale:.29},{x:337,y:634,scale:.33},{x:491,y:634,scale:.30}],
  carTree:{x:707,y:1066,width:66,height:55},carEave:{x:854,y:1174,width:68,height:38},
  textSafe:[64,54,952,240],choiceSafe:[64,1550,952,300]
};
function layer(width,height){
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  return canvas.getContext('2d');
}
function pool(g,x,y,r,stops){
  const gradient=g.createRadialGradient(x,y,0,x,y,r);
  for(const [at,color] of stops)gradient.addColorStop(at,color);
  g.fillStyle=gradient;g.fillRect(x-r,y-r,2*r,2*r);
}
function dusk(g,x,y,inner,outer,stops){
  const gradient=g.createRadialGradient(x,y,inner,x,y,outer);
  for(const [at,color] of stops)gradient.addColorStop(at,color);
  g.fillStyle=gradient;g.fillRect(0,0,1080,1920);
}
// Match the three companions at the owl tree. The player keeps the original sleep pose.
const plumage={
  round:{width:1.07,height:.97,ink:'#523e3456',crown:'M0 95 L84 85 Q145 11 248 36 Q289 45 314 98'},
  slim:{width:.91,height:1.05,ink:'#1b3e4b50',crown:'M0 102 L92 87 Q114 61 170 43 L144 9 Q230 4 314 86'},
  ruffled:{width:1,height:1,ink:'#14152780',crown:'M0 80 L106 46 L171 54 L140 4 L197 33 L224 9 L239 36 L293 35 L325 93'}
};
function sleeper(kind){
  const style=plumage[kind];
  if(style.sprite)return style.sprite;
  const g=layer(381,392);
  g.clip(new Path2D(style.crown+' L381 100 V392 H0 Z'));
  CrowRig.draw(g,{x:381*.57,y:392,scale:381/320,action:'sleep',night:true,time:0});
  g.globalCompositeOperation='source-atop';
  g.fillStyle=style.ink;g.fillRect(0,0,381,392);
  const silver=g.createLinearGradient(190,0,190,145);
  silver.addColorStop(0,'#b4c9ef50');silver.addColorStop(1,'#aec4ff00');
  g.fillStyle=silver;g.fillRect(0,0,381,145);
  return style.sprite=g.canvas;
}
function companion(p,kind,left=false,offset=0){
  const style=plumage[kind],w=p.scale*320*style.width,h=p.scale*329*style.height;
  shadow(p.x+offset,p.y,w*.26);
  ctx.save();ctx.translate(p.x+offset,p.y);if(left)ctx.scale(-1,1);
  ctx.drawImage(sleeper(kind),-w*.57,-h,w,h);ctx.restore();
}
function flock(gap=1){
  // Make room only during the approach. Camera movement never changes these perches.
  const {rear,neighbors}=anchors,approach=1-gap;
  companion(rear[0],'round');
  companion(rear[1],'slim',true);
  companion(rear[2],'ruffled');
  companion(neighbors[0],'ruffled',false,15*approach);
  companion(neighbors[1],'round',false,38*approach);
  companion(neighbors[2],'slim',true,-30*approach);
}
let roofPlate,subject,rim;
const lightSize=740;
function roofBackground(){
  // Cache the reflected light on the wall and duct separately from the moving bird.
  if(!roofPlate){
    const g=roofPlate=layer(1080,1920);
    g.drawImage(images.eave,0,0,1080,1920);
    dusk(g,624,1010,90,825,[[0,'#0a122500'],[.29,'#10163038'],[.61,'#0a11236a'],[1,'#0b132363']]);
    pool(g,829,660,197,[[0,'#351b2719'],[.46,'#4a202532'],[.73,'#19193225'],[1,'#16172a00']]);
    g.save();g.beginPath();g.rect(421,0,660,1202);g.clip();
    pool(g,654,994,315,[[0,'#ffbb5d90'],[.55,'#ffb05342'],[1,'#ffb25700']]);
    g.restore();g.save();g.beginPath();g.rect(222,1147,858,51);g.clip();
    g.translate(629,1171);g.scale(1,.33);
    pool(g,0,0,259,[[0,'#ffda8e80'],[.4,'#ffcd784a'],[1,'#ffcb7e00']]);g.restore();
  }
  ctx.drawImage(roofPlate.canvas,0,0);
}
function roofBird(pose){
  const {x,y,scale,action}=pose,sleeping=action==='sleep';
  if(sleeping){
    ctx.save();ctx.translate(x-scale*38,y-4);ctx.scale(scale,scale*.09);
    pool(ctx,0,4,179,[[0,'#1b1221dc'],[.42,'#28192999'],[1,'#561d1000']]);ctx.restore();
  }
  const u=Math.max(0,Math.min(1,(x-250)/320));
  if(!u){CrowRig.draw(ctx,pose);return;}
  const ox=402,oy=516;
  beginBirdLight(pose,ox,oy,u*u*(3-2*u));
  pool(subject,ox+122,oy-(sleeping?250:344),222,[[0,'#ffc07668'],[.54,'#ffb0550b'],[1,'#ffbb6300']]);
  const light=rim.createLinearGradient(ox+90,oy-240,ox-93,oy);
  light.addColorStop(0,'#ffd59899');light.addColorStop(.45,'#ffb9664a');
  light.addColorStop(.75,'#ffb2620b');light.addColorStop(1,'#ffc27400');
  endBirdLight(x-ox,y-oy,light,-2.1,2.8);
}
function trafficBird(pose,u){
  // The lamp moves from the left wing to the right as the bird crosses the avenue.
  const across=2*u-1,center=lightSize/2;
  beginBirdLight(pose,center,center,1-.26*across*across);
  subject.fillStyle='#050d2e58';subject.fillRect(0,0,lightSize,lightSize);
  pool(subject,430+190*across,227+115*across,180,[[0,'#ffbd7828'],[.6,'#ffa8680b'],[1,'#ffa86800']]);
  const light=rim.createLinearGradient(464,223,246,565);
  light.addColorStop(0,'#ffe2aaca');light.addColorStop(.45,'#ffc18375');light.addColorStop(1,'#abc5ff20');
  endBirdLight(pose.x-center,pose.y-center,light,-1.9-3*across,3.8-1.8*across);
}
function beginBirdLight(pose,ox,oy,strength){
  subject??=layer(lightSize,lightSize);rim??=layer(lightSize,lightSize);
  subject.clearRect(0,0,lightSize,lightSize);
  CrowRig.draw(subject,{...pose,x:ox,y:oy});
  subject.save();subject.globalAlpha=strength;subject.globalCompositeOperation='source-atop';
}
function endBirdLight(x,y,light,dx,dy){
  // Subtract an offset silhouette to catch only the edge facing the lamp.
  rim.clearRect(0,0,lightSize,lightSize);rim.save();rim.drawImage(subject.canvas,0,0);
  rim.globalCompositeOperation='destination-out';rim.drawImage(subject.canvas,dx,dy);
  rim.globalCompositeOperation='source-in';
  rim.fillStyle=light;rim.fillRect(0,0,lightSize,lightSize);rim.restore();
  subject.globalCompositeOperation='source-over';subject.drawImage(rim.canvas,0,0);subject.restore();
  ctx.drawImage(subject.canvas,x,y);
}
function rough(place){const sky=ctx.createLinearGradient(0,0,0,1920);sky.addColorStop(0,'#65788c');sky.addColorStop(.62,'#a2b0b7');sky.addColorStop(1,'#777b8c');ctx.fillStyle=sky;ctx.fillRect(0,0,1080,1920);ctx.fillStyle='#687587';for(let i=0;i<7;i++){ctx.fillRect(i*180-30,1370-i%3*70,150,650);ctx.fillStyle='#b7ab86';ctx.fillRect(i*180+20,1450-i%3*70,20,32);ctx.fillStyle='#687587'}ctx.strokeStyle='#51515a';ctx.lineCap='round';if(place==='tree'){ctx.lineWidth=120;ctx.beginPath();ctx.moveTo(1060,1950);ctx.lineTo(1000,300);ctx.lineTo(940,-80);ctx.stroke();ctx.lineWidth=55;ctx.beginPath();ctx.moveTo(50,1130);ctx.quadraticCurveTo(500,1095,1000,1130);ctx.stroke();ctx.lineWidth=27;ctx.beginPath();ctx.moveTo(150,678);ctx.lineTo(790,678);ctx.lineTo(1015,820);ctx.stroke();ctx.lineWidth=18;ctx.beginPath();ctx.moveTo(710,1114);ctx.lineTo(768,1067);ctx.stroke()}else{ctx.fillStyle='#737786';ctx.fillRect(930,560,150,1360);ctx.fillStyle='#858b95';ctx.beginPath();ctx.moveTo(214,1146);ctx.lineTo(1080,1146);ctx.lineTo(1080,1202);ctx.lineTo(214,1202);ctx.closePath();ctx.fill();ctx.fillStyle='#565d70';ctx.fillRect(214,1202,866,190);ctx.fillStyle='#4b5263';ctx.beginPath();ctx.moveTo(700,480);ctx.lineTo(1080,480);ctx.lineTo(1080,610);ctx.lineTo(620,610);ctx.fill()}}
function shadow(x,y,w){ctx.fillStyle='#25304038';ctx.beginPath();ctx.ellipse(x,y+3,w,8,0,0,Math.PI*2);ctx.fill()}
function bird(p,{action='sleep',facing='right',time=0,oneFoot=false}={}){if(action!=='fly')shadow(p.x,p.y,p.scale*65);if(action==='sleep'){
 // Reuse the existing sleep pose. One exposed foot is the same rig foot texture.
 if(oneFoot){ctx.strokeStyle='#34303a';ctx.lineWidth=6;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(p.x+27,p.y-24);ctx.lineTo(p.x+30,p.y-7);ctx.stroke();ctx.drawImage(CrowRig.images.leg,0,253,278,86,p.x+15,p.y-13,48,15)}
 CrowRig.draw(ctx,{...p,y:p.y-(oneFoot?10:2),night:true,action,facing,time,scarf:false});
}else CrowRig.draw(ctx,{...p,night:true,action,facing,time,scarf:false,mood:'happy-soft'});}
function car(p){const h=p.width*images.piece.height/images.piece.width;shadow(p.x,p.y,p.width*.4);ctx.save();ctx.translate(p.x,p.y-h/2);ctx.rotate(-.13);ctx.drawImage(images.piece,-p.width/2,-h/2,p.width,h);ctx.translate(0,-h*.075);ctx.transform(1,.035,-.10,p.height<45?.65:.82,0,0);ctx.fillStyle='#a53632';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+p.width*.62+'px "Songti SC",serif';ctx.fillText('车',0,0);ctx.restore()}
function ui(f,ending){const wash=ctx.createLinearGradient(0,0,0,330);wash.addColorStop(0,'#29364ac2');wash.addColorStop(1,'#29364a00');ctx.fillStyle=wash;ctx.fillRect(0,0,1080,330);ctx.fillStyle='#e1e6e7';ctx.font='27px "PingFang SC",sans-serif';ctx.fillText('北京 · 入夜',66,105);ctx.fillStyle='#f5ebda';ctx.font='52px "Songti SC",serif';ctx.fillText(f.title,64,186);ctx.font='24px "PingFang SC",sans-serif';ctx.fillStyle='#d4dce0';ctx.fillText('夜宿美术预览',66,241);if(!ending){['挤进那根树枝','去楼顶住单间'].forEach((s,i)=>{ctx.fillStyle='#e7e6dfed';ctx.beginPath();ctx.roundRect(64,1550+i*150,952,130,18);ctx.fill();ctx.fillStyle='#35465a';ctx.font='40px "PingFang SC",sans-serif';ctx.fillText(s,104,1631+i*150)})}}
function render({fixture='flock-with-car',ui:showUI=true,placeholder=false,time=0}={}){const f=fixtures[fixture];if(!f)throw Error('Unknown art fixture: '+fixture);if(ctx.reset)ctx.reset();else stage.width=stage.width;if(placeholder||!images[f.place])rough(f.place);else if(f.place==='eave'&&!f.clean)roofBackground();else ctx.drawImage(images[f.place],0,0,1080,1920);if(f.clean)return;
 if(f.place==='tree'){flock(f.phase==='before'?0:1);if(!['gap','before'].includes(f.phase))bird({...anchors.playerTree,scale:f.phase==='landed'?.50:anchors.playerTree.scale},{action:f.phase==='landed'?'idle':'sleep',oneFoot:true,time,facing:'right'});if(f.car)car(anchors.carTree);
 }else{if(f.phase==='look'){[[170,578],[305,650],[425,540]].forEach(([x,y],i)=>bird({x,y,scale:.19},{action:'fly',time:.22+i*.2,facing:'left'}));bird({...anchors.playerEave,scale:.54},{action:'idle',time:.4,facing:'left'});}else{
    nightContact(anchors.playerEave);
    roofBird({...anchors.playerEave,time,action:'sleep',night:true,facing:'right'});
  }if(f.car)car(anchors.carEave)}
 if(showUI)ui(f,!['before','gap'].includes(f.phase));}
let animation;function play(){cancelAnimationFrame(animation);const start=performance.now();function tick(now){const t=(now-start)/1000;render({fixture:t<1?'flock-before':t<2?'flock-gap':t<3?'flock-landed':'flock-no-car',time:0});if(t<4)animation=requestAnimationFrame(tick)}animation=requestAnimationFrame(tick)}
const hutong=anchors.hutong={
  home:{x:323,y:1152,scale:.46,facing:'right'},
  away:{x:427,y:1127,scale:.48,facing:'right'},
  car:{x:171,y:1158,width:55,height:38},
  cup:{x:511,y:1159,restX:764},
  letter:{x:556,y:1138,width:124},
  recipientGrip:{x:558,y:944},recipientSupport:{x:665,y:987}
};
const recipientPose=[542,826,201,488];
const tuckPose=[546,830,211,476];
function polygon(points){
  ctx.beginPath();
  for(const [x,y] of points)ctx.lineTo(x,y);
  ctx.closePath();
}
// Lane center at y=800, perspective slope, signed crawl and stagger on the plate.
const lanes=[
  [322,.716,27,-32],[433,.67,13,4],[563,.611,-9,24],[680,.559,-18,-21]
];
const carColors=['#575970','#385564','#aca2a4','#484d6e','#905362','#837782','#3b4560','#93999e','#56526c','#494962','#b3a7a6','#77778b','#414858'];
const carLengths=[1.03,1.17,1,.93,1.12,1,1.05];
const gaps=[19,13,25,12,16,22,33,14,17,21,13,16,26];
const carScale=y=>.865+y/2280;
// Space bumpers in road coordinates, so nearby vehicles grow without touching.
const queues=lanes.map(([center,slope,travel,start],lane)=>{
  const cars=[],angle=Math.atan(slope);
  for(let i=0,y=start;y<1780;i++){
    const model=(i+3*lane)%carLengths.length,length=carLengths[model];
    const color=carColors[(i*(lane+1)+lane*5)%carColors.length];
    const offset=5*Math.sin(13*lane+2.3*i);
    const headlights=travel>0&&(i+2*lane)%4===0;
    cars.push({y,length,color,offset,headlights});
    const gap=gaps[(5*i+2*lane)%gaps.length];
    const spacing=35*(length+carLengths[(model+1)%carLengths.length])+gap;
    y+=spacing*carScale(y+42)*Math.cos(angle);
  }
  return {center,slope,angle,travel,cars};
});
// The right-side lamps overhang the curb and pass in front of the outer queue.
const streetLamps=new Path2D('M790 630 L797 623 L821 624 L835 635 V688 H829 V640 L822 634 Q797 641 790 630 Z '+
  'M557 1061 L564 1054 H591 L604 1066 V1120 H598 V1070 L590 1065 Q562 1075 557 1061 Z');
function trafficView(u){
  ctx.save();
  ctx.translate(540,960);ctx.scale(1.3,1.3);
  ctx.translate(-421-99*u,-910+155*u);
  ctx.drawImage(images.traffic,0,0);
  for(const [lane,{center,slope,angle,travel,cars}] of queues.entries()){
    const approaching=travel>0;
    const t=Math.max(0,Math.min(1,(u-.11*((lane+1)%4))/.61));
    const crawl=travel*t*t*(3-2*t);
    for(const car of cars){
      const y=car.y+crawl,x=center+(800-y)*slope+car.offset;
      if(x<-65||x>1005||y<-60||y>1740)continue;
      ctx.save();ctx.translate(x,y);ctx.rotate(angle);
      const size=carScale(y);
      ctx.scale(size,size*car.length);
      ctx.fillStyle='#1c1d4155';
      ctx.beginPath();ctx.roundRect(-19,-31,42,72,9);ctx.fill();
      ctx.fillStyle=car.color;
      ctx.beginPath();ctx.roundRect(-20,-35,40,70,9);ctx.fill();
      ctx.fillStyle='#30294755';
      polygon([[15,-27],[20,-27],[20,27],[15,33]]);ctx.fill();
      ctx.fillStyle='#ffe0ce38';ctx.fillRect(-19,-27,2,53);
      // From above, the brake lights are visible in both directions.
      if(!approaching)ctx.scale(1,-1);
      ctx.fillStyle='#373958';
      polygon([[-13,5],[13,5],[17,20],[-17,20]]);ctx.fill();
      polygon([[-16,-23],[16,-23],[13,-14],[-13,-14]]);ctx.fill();
      ctx.fillStyle='#ffe1c41c';ctx.fillRect(-13,-14,26,19);
      pool(ctx,0,-35,27,[[0,'#ff503b9e'],[1,'#ff503b00']]);
      ctx.fillStyle='#ff705b';
      ctx.fillRect(-17,-34,11,6);ctx.fillRect(6,-34,11,6);
      if(car.headlights){
        ctx.fillStyle='#ffe8abd9';
        ctx.fillRect(-16,29,9,5);ctx.fillRect(7,29,9,5);
      }
      ctx.restore();
    }
  }
  ctx.save();ctx.clip(streetLamps);ctx.drawImage(images.traffic,0,0);ctx.restore();
  // The same light crosses the moving roofs and the painted road.
  ctx.translate(475,806);ctx.rotate(-.32);ctx.scale(1,.6);
  pool(ctx,0,0,393,[[0,'#ffd4a929'],[.6,'#ffb78317'],[1,'#ffb78300']]);
  ctx.restore();
  // Soften the contrast of distant traffic under the near, unfiltered wings.
  pool(ctx,540,960,645,[[0,'#ffe4cd30'],[.54,'#ead8eb20'],[1,'#cad3ff00']]);
  // Keep the title readable when the lit windows pass underneath.
  const shade=ctx.createLinearGradient(0,0,0,550);
  shade.addColorStop(0,'#1c2748ac');shade.addColorStop(.65,'#1c27488c');shade.addColorStop(1,'#1c274800');
  ctx.fillStyle=shade;ctx.fillRect(0,0,1080,550);
}
function nightBackground(windowLight,mail){
  if(mail?.shot==='river'){
    const u=mail.travel;
    ctx.drawImage(images.river,-92*u,-26-36*u,1172,1982);
    return;
  }
  if(mail?.shot==='door'){
    ctx.drawImage(images.gallery,0,0,1080,1920);
    return;
  }
  ctx.drawImage(images.night,0,0,1080,1920);
  nightWindow(mail??{});
  if(mail?.glint)sealGlow(mail.glint);
  if(windowLight){
    const glow=ctx.createRadialGradient(550,1000,14,550,1000,430);
    glow.addColorStop(0,'#ffcb6a35');glow.addColorStop(1,'#ffcb6a00');
    ctx.save();ctx.globalAlpha=windowLight;ctx.fillStyle=glow;ctx.fillRect(120,570,860,860);ctx.restore();
  }
}
// Cut along the quilted shoulder seam. Only the sleeve projects past the masonry.
const coat=new Path2D('M312 0H702V720H210L281 477Q294 414 271 312L312 255Z');
const sleeve=new Path2D('M0 253H285Q350 270 358 335Q369 427 318 459L275 481L230 522H0Z');
const thumb=new Path2D('M15 404Q18 395 33 396Q67 394 92 377L85 403Q54 417 23 414Z');
function drawSender(mail){
  const sill=mail.envelope==='sill',reach=mail.reach??0;
  const down=sill?mail.bend??0:1-(mail.pickup??1);
  const resting=sill?1-down:mail.envelope==='mouth'?1-reach:0;
  const {letter}=hutong;
  const drawBack=1-mail.elder;
  const x=577-32*reach+(letter.x-577)*down+37*resting+62*drawBack;
  const y=986-9*reach+(letter.y-986)*down+76*resting;
  const angle=-.04-.77*down-.52*resting;
  // The pinching point (27,398) drives the wrist. The shoulder (320,350) stays joined.
  const shoulderX=x+.59*(293*Math.cos(angle)+48*Math.sin(angle));
  const shoulderY=y+.59*(293*Math.sin(angle)-48*Math.cos(angle));
  ctx.save();ctx.beginPath();ctx.rect(140,716,798,401);ctx.clip();
  ctx.translate(shoulderX,shoulderY);ctx.rotate(-.17*down-.04*reach);
  ctx.scale(.59,.59);ctx.translate(-320,-350);ctx.clip(coat);
  // Continue the lower quilting behind the sill, including at full extension.
  ctx.drawImage(images.elder,0,0,702,528,0,0,702,528);
  ctx.drawImage(images.elder,0,527,702,78,0,527,702,190);ctx.restore();
  const arm=part=>{
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(.59,.59);
    ctx.translate(-27,-398);ctx.clip(part);ctx.drawImage(images.elder,0,0);ctx.restore();
  };
  if(sill)windowLetter(letter.x,letter.y,0,0);
  arm(sleeve);
  if(mail.envelope==='offer'){
    windowLetter(x,y,mail.pickup,reach);
    arm(thumb);
  }
}
let windowPane;
function nightWindow(mail){
  const reveal=mail.elder??0;
  const x=140,y=716,w=798,h=401;
  if(reveal>0)drawSender(mail);
  else if(mail.envelope==='sill')windowLetter(hutong.letter.x,hutong.letter.y,0,0);
  if(!windowPane){
    windowPane=document.createElement('canvas');
    windowPane.width=w/2;windowPane.height=h;
    const g=windowPane.getContext('2d');
    const im=images.night;
    g.drawImage(im,im.width*.32,im.height*.39,im.width*.32,im.height*.17,0,0,w/2,h);
    g.fillStyle='#e3b57e7a';g.fillRect(0,0,w/2,h);
    g.strokeStyle='#533221';g.lineWidth=14;g.strokeRect(2,2,w/2-4,h-4);
    g.fillStyle='#63402c';
    g.fillRect(w/4-4,0,8,h);g.fillRect(0,h*.3,w/2,8);g.fillRect(0,h*.68,w/2,8);
  }
  // Paired casements fold inward. Project each vertical strip toward the hinge.
  const angle=reveal*1.48;
  for(const side of [-1,1]){
    ctx.save();
    ctx.translate(side===1?x:x+w,y+h/2);ctx.scale(side,1);
    const strips=24;
    for(let i=0;i<strips;i++){
      const a=i/strips,b=(i+1)/strips;
      const depth=t=>1/(1+.27*t*Math.sin(angle));
      const edge=t=>w/2*t*Math.cos(angle)*depth(t);
      const height=h*depth((a+b)/2);
      ctx.drawImage(windowPane,a*windowPane.width,0,windowPane.width/strips,h,
        edge(a),-height/2,edge(b)-edge(a)+.35,height);
    }
    ctx.restore();
  }
}
const sealX=hutong.letter.x-hutong.letter.width/2-5,sealY=hutong.letter.y+13;
function sealGlow(strength){
  ctx.save();ctx.globalAlpha=strength;ctx.translate(sealX,sealY);ctx.scale(1,.37);
  pool(ctx,0,0,92,[[0,'#fffed7'],[.20,'#ff936ddf'],[.44,'#ff384683'],[1,'#dd124800']]);
  ctx.restore();
}
// The blood moon is printed on the same paper as the warm window.
let moon,spirit;
function bloodMoon(){
  if(!moon){
    const g=moon=layer(420,420);
    g.translate(210,210);
    g.beginPath();g.arc(0,0,206,0,Math.PI*2);g.clip();
    const red=g.createLinearGradient(0,-206,0,206);
    red.addColorStop(0,'#9d193f');red.addColorStop(.54,'#f3524e');red.addColorStop(1,'#ffb076');
    g.fillStyle=red;g.fillRect(-210,-210,420,420);
    g.globalAlpha=.27;g.globalCompositeOperation='overlay';
    g.drawImage(images.night,270,630,330,330,-210,-210,420,420);
    g.globalCompositeOperation='source-over';g.globalAlpha=1;
    g.strokeStyle='#ffb383';g.lineWidth=6;g.stroke();
    g.fillStyle='#74224944';
    for(const [x,y,w] of [[-210,-124,245],[58,-68,210],[-238,112,388],[36,147,206]]){
      g.beginPath();g.moveTo(x,y);g.lineTo(x+w,y-12);g.lineTo(x+w*.4,y+5);g.fill();
    }
  }
  ctx.drawImage(moon.canvas,-210,-210);
  ctx.strokeStyle='#ffba87cc';ctx.lineWidth=1.6;
  ctx.beginPath();ctx.arc(0,0,221,0,Math.PI*2);ctx.stroke();
  ctx.fillStyle='#ffde9e';
  for(let i=0;i<4;i++){
    ctx.rotate(Math.PI/2);
    polygon([[0,195],[6,220],[0,251],[-6,220]]);ctx.fill();
  }
}
// Two nested wisps roll out in opposite directions from the wax.
const plume=new Path2D('M0 0C-39 -68 128 -58 58 -150C-38 -276 136 -321 140 -228C142 -196 101 -192 101 -219C95 -204 127 -207 118 -234C101 -279 21 -240 94 -160C192 -52 -1 -72 0 0Z');
const wisp=new Path2D('M0 0C3 -79 168 -40 109 -144C193 -45 16 -57 0 0Z');
function smoke(t,rise){
  ctx.save();ctx.translate(sealX,sealY);
  const violet=ctx.createLinearGradient(0,0,0,-300);
  violet.addColorStop(0,'#ffccb9');violet.addColorStop(.23,'#df89ff');
  violet.addColorStop(.6,'#9346c9eb');violet.addColorStop(1,'#48245a10');
  for(const [side,size,phase] of [[1,1.84,0],[-1,.79,2],[1,1.08,4]]){
    const curl=Math.sin(t*11+phase);
    ctx.save();ctx.transform(side*(.91+.10*curl)*size*rise,0,-.24-.18*curl,rise*size,0,0);
    ctx.fillStyle=violet;ctx.fill(plume);
    ctx.fillStyle='#ffb2f6bf';ctx.fill(wisp);ctx.restore();
  }
  ctx.restore();
}
// Cut five swept primaries around each shoulder. Fold them back over the tail on the return stroke.
const wingUp=new Path2D(`M12 18C-31 -140 -121 -181 -246 -311
  Q-232 -242 -165 -157Q-247 -190 -323 -263Q-296 -169 -190 -104
  Q-288 -125 -363 -184Q-302 -77 -194 -57Q-277 -56 -348 -90
  Q-276 -12 -177 -15Q-235 4 -285 -1Q-189 62 12 18Z`);
const wingDown=new Path2D(`M10 -12C-9 80 -99 189 -196 224
  Q-180 195 -142 147Q-220 210 -274 211Q-227 161 -197 117
  Q-268 160 -326 159Q-261 121 -213 75Q-280 97 -348 89
  Q-267 68 -187 34Q-273 45 -321 25Q-152 -23 10 -12Z`);
const spiritProfile={
  wing(g,lift){
    const fold=1-Math.abs(lift);
    g.transform(1-.43*fold,-.13*fold,0,Math.abs(lift),0,24*fold);
    g.fill(lift>0?wingUp:wingDown);
  },
  tail:new Path2D('M18 -12Q-123 -39 -204 -31L-137 -7Q-184 -7 -220 9L-140 19L-181 46Q-82 47 18 16Z'),
  foot:new Path2D(`M-6 -7L6 -7Q9 10 -2 27
    C17 22 27 38 19 54Q17 37 5 39Q16 57 -3 67Q4 49 -8 42
    Q-21 42 -20 56Q-32 39 -15 30Q-6 9 -6 -7Z`)
};
// Keep the sloping upper lid of CrowRig's angry eye.
const spiritEye=new Path2D('M-26 -19Q-8 -13 23 2C12 21 -16 18 -26 -19Z');
function messengerEye(open){
  if(!open)return;
  ctx.globalAlpha*=open;
  ctx.scale(1,open);
  pool(ctx,0,0,50,[[0,'#ff251e'],[.34,'#e70b289f'],[1,'#ea174400']]);
  ctx.clip(spiritEye);
  pool(ctx,4,2,34,[[0,'#fffbcb'],[.24,'#ffbc83'],[.49,'#ff4028'],[1,'#db042a']]);
  ctx.fillStyle='#210d21';ctx.beginPath();ctx.moveTo(5,-10);
  ctx.quadraticCurveTo(12,1,5,13);ctx.quadraticCurveTo(-2,1,5,-10);ctx.fill();
}
function messenger(t,open){
  const g=spirit??=layer(580,500);
  g.clearRect(0,0,580,500);
  const pose={x:275,y:483,scale:.81,time:1.05+1.84*(t-.5),action:'fly',flightProfile:spiritProfile};
  CrowRig.draw(g,pose);
  g.save();g.globalCompositeOperation='source-in';g.fillStyle='#150d23';g.fillRect(0,0,580,500);g.restore();
  const [x,y]=CrowRig.worldPoint(pose);
  const a=CrowRig.poseAt(pose.time,'fly').angle;
  ctx.save();ctx.translate(-pose.x,242-pose.y);
  nightEnvelope(x-6,y-2,102,.22+.09*Math.sin(t*16));
  ctx.drawImage(g.canvas,0,0);
  ctx.translate(x,y);ctx.rotate(a);ctx.scale(pose.scale,pose.scale);ctx.translate(-95,-11);
  messengerEye(open);
  ctx.restore();
}
function bats(t,drift){
  // A few scouts circle the moon, then the flock breaks out as the gate closes.
  for(let i=0;i<16;i++){
    const u=i<6?(drift-.12-i*.053)/.48:(t-.66-i%5*.029)/.29;
    if(u<=0||u>=1)continue;
    const angle=3.05+i*2.24%3.62,range=i<6?228+u*184:98+u*504;
    ctx.save();ctx.globalAlpha*=Math.min(1,u*8,(1-u)*5);
    ctx.translate(594+Math.cos(angle)*range,856+Math.sin(angle)*range-80*u);
    ctx.rotate(.45*Math.sin(i+u*6));
    const size=(i<6?.8:1.5)+u*(i%3+.7);
    ctx.scale(size,size);
    ctx.fillStyle='#160e24';
    const tip=9*Math.cos(19*u+i)-3;
    for(const side of [1,-1]){
      ctx.scale(side,1);
      ctx.beginPath();ctx.moveTo(0,-3);ctx.lineTo(3,-6);ctx.lineTo(4,-2);
      ctx.quadraticCurveTo(10,tip-5,17,tip);
      ctx.quadraticCurveTo(12,tip+2,12,tip+7);
      ctx.quadraticCurveTo(8,tip+4,6,5);ctx.quadraticCurveTo(3,3,0,10);
      ctx.fill();
    }
    ctx.restore();
  }
}
function nightMist(t,drift=t){
  const fade=(start,end)=>{
    const u=Math.max(0,Math.min(1,(t-start)/(end-start)));return u*u*(3-2*u);
  };
  const veil=fade(0,.21)*fade(1,.79),rise=fade(0,.31),open=fade(.12,.37)*fade(.91,.71);
  ctx.save();
  ctx.globalAlpha=veil*.83;ctx.fillStyle='#180d2d';ctx.fillRect(0,0,1080,1920);
  ctx.globalAlpha=veil;
  pool(ctx,581,858,465,[[0,'#f2658d'],[.45,'#b33675b0'],[.65,'#853eac77'],[1,'#32136900']]);
  ctx.globalAlpha=veil*.83;smoke(drift,rise);
  ctx.save();ctx.translate(587,818+94*(1-open));
  ctx.globalAlpha=veil*.96;
  ctx.scale(open,open);
  if(open)bloodMoon();
  ctx.restore();
  ctx.globalAlpha=veil;bats(t,drift);
  const bird=fade(.21,.39)*fade(.87,.71);
  if(bird){
    ctx.save();ctx.globalAlpha=bird;ctx.translate(532+103*t,811+105*(1-bird)+12*Math.cos(12*drift));
    ctx.scale(.58+.42*bird,.58+.42*bird);messenger(t,fade(.32,.44)*fade(.84,.73));ctx.restore();
  }
  ctx.restore();sealGlow(fade(1,.72));
}
function nightContact(bird){
  const width=bird.scale*63;
  const shade=ctx.createRadialGradient(bird.x,bird.y,3,bird.x,bird.y,width);
  shade.addColorStop(0,'#16151a88');
  shade.addColorStop(1,'#21182400');
  ctx.save();ctx.translate(bird.x,bird.y);ctx.scale(1,.22);ctx.translate(-bird.x,-bird.y);
  ctx.fillStyle=shade;
  ctx.fillRect(bird.x-width,bird.y-width,width*2,width*2);
  ctx.restore();
}
function lightCast(source){
  const layer=document.createElement('canvas');
  layer.width=source.width;layer.height=source.height;
  const paint=layer.getContext('2d');
  paint.drawImage(source,0,0);
  // Grade the sprite once, including browsers without a Canvas filter implementation.
  const pixels=paint.getImageData(0,0,layer.width,layer.height);
  for(let at=0;at<pixels.data.length;at+=4){
    pixels.data[at]=pixels.data[at]*1.26-5;
    pixels.data[at+1]=pixels.data[at+1]*1.23-5;
    pixels.data[at+2]=pixels.data[at+2]*1.20-5;
  }
  paint.putImageData(pixels,0,0);
  paint.globalCompositeOperation='source-atop';
  const rim=paint.createLinearGradient(layer.width,0,0,layer.height*.68);
  rim.addColorStop(0,'#f3bf775d');rim.addColorStop(.48,'#e6ab6f24');rim.addColorStop(1,'#59435610');
  paint.fillStyle=rim;paint.fillRect(0,0,layer.width,layer.height);
  return layer;
}
// Paper cutouts in the 422 x 1040 recipient drawing. The slippers stay on the threshold.
const jaw='M258 139L242 147L232 144Q230 168 209 189Q178 211 164 177';
const head=new Path2D(jaw+'H76V0H308V138Z');
const collar=new Path2D('M145 221Q173 161 226 128L272 154L203 236Z');
const cloak=new Path2D(jaw+'H0V210H99L105 271Q84 355 46 382H0V1040H422V137Z');
const leftCuff=new Path2D('M0 212H83L106 272Q157 300 150 354Q117 374 47 343H0Z');
const rightCuff=new Path2D('M235 318Q323 317 342 397Q330 430 272 417L268 390L230 382Z');
const lining=new Path2D('M236 331L260 313L293 325L310 427L270 423L264 392L234 382Z');
const pinch=new Path2D('M15 244Q31 241 46 219L60 237L48 255L28 253L19 265Z');
const knuckles=new Path2D('M232 349L241 326L266 324L279 342L261 364L239 363Z');
function nightRecipient(mail,x,y){
  nightContact({x:648,y:1299,scale:1.14});
  const {tug=0,reach=1,lookUp=0,read=0,nod=0,stow=0}=mail;
  if(tug>=.52){
    // Settle the shoulders after the pull, keeping the feet fixed.
    const [x,y,w,h]=tuckPose,lift=9*Math.sin((tug-.52)/.48*Math.PI);
    ctx.drawImage(images.tugLit,x,y-lift,w,h+lift);
    return;
  }
  const [left,top,w,h]=recipientPose,source=images.neighborLit;
  const sx=w/source.width,sy=h/source.height;
  const rest=1-reach,study=read*(1-stow),pull=tug/.52;
  const grip={x:hutong.recipientGrip.x+56*rest+14*study+93*stow-5*pull,
              y:hutong.recipientGrip.y+68*rest-35*Math.sin(Math.PI*rest)+19*study+93*stow+19*pull};
  const support={x:hutong.recipientSupport.x+14*study+6*stow,
                 y:hutong.recipientSupport.y-24*study+64*stow+23*pull};
  function part(mask,at,px,py,angle){
    ctx.save();ctx.translate(at.x,at.y);ctx.rotate(angle);
    ctx.scale(sx,sy);ctx.translate(-px,-py);ctx.clip(mask);ctx.drawImage(source,0,0);ctx.restore();
  }
  ctx.save();ctx.translate(left,top);ctx.scale(sx,sy);
  ctx.fillStyle='#493b35';ctx.fill(collar);
  ctx.clip(cloak);ctx.drawImage(source,0,0);
  // Continue the folds beneath the moving fist.
  ctx.clip(lining);ctx.drawImage(source,306,387,78,115,233,312,78,115);
  ctx.restore();
  const neck={x:left+235*sx+7*rest-6*stow-7*pull,y:top+150*sy+7*stow+4*nod};
  part(head,neck,235,150,.23*lookUp+.10*rest-.31*study-.46*stow-.11*nod+.33*pull);
  const near=(mask)=>part(mask,grip,34,251,-1.93*rest*rest-.23*study-2.76*stow);
  const far=(mask)=>part(mask,support,258,343,.26*study-.94*stow);
  near(leftCuff);far(rightCuff);
  if(mail.envelope!=='receive'||stow===1)return;
  nightHandoff(x,y,mail.transfer,grip,support,mail.flap,stow);
  if(mail.transfer>=.37)near(pinch);
  if(mail.transfer>=.87)far(knuckles);
}
function nightCup(slide,rattle=0){
  const {x,y,restX}=hutong.cup;
  const center=x+(restX-x)*slide;
  const t=Math.max(0,rattle-.20);
  const rock=.065*Math.sin(t*33)*Math.max(0,1-t*1.8)+.09*Math.sin(slide*Math.PI*2)*(1-slide);
  ctx.save();ctx.translate(center,y);
  ctx.scale(1,.25);
  pool(ctx,4,0,58,[[0,'#281422bf'],[.62,'#29142766'],[1,'#2c132100']]);
  ctx.restore();
  // The blue lip stays above the foot. The handle is to the right of the cup axis.
  ctx.save();ctx.translate(center,y+3-33*Math.abs(rock));ctx.rotate(rock);
  ctx.drawImage(images.cup,-43,-91,108,91);
  ctx.restore();
}
const batMark=new Path2D('M0 -3L-3 -7L-4 -2Q-10 -9 -17 -6Q-13 -4 -13 3Q-8 0 -6 5Q-3 3 0 10Q3 3 6 5Q8 0 13 3Q13 -4 17 -6Q10 -9 4 -2L3 -7Z');
const waxEdge=new Path2D('M-18 -7Q-16 -16 -8 -17Q-3 -22 4 -19Q14 -19 16 -11Q23 -6 19 3Q19 14 10 16Q4 22 -4 19Q-14 19 -16 12Q-23 8 -19 0Z');
function wax(){
  ctx.save();ctx.translate(0,2);
  ctx.fillStyle='#68302c';ctx.fill(waxEdge);ctx.translate(0,-2);
  const red=ctx.createLinearGradient(-7,-19,7,18);
  red.addColorStop(0,'#ed5140');red.addColorStop(.52,'#b12230');red.addColorStop(1,'#760f26');
  ctx.fillStyle=red;ctx.fill(waxEdge);
  ctx.beginPath();ctx.arc(0,0,16.5,0,Math.PI*2);
  ctx.fillStyle='#830e26';ctx.fill();ctx.strokeStyle='#e95a41';ctx.lineWidth=1.3;ctx.stroke();
  ctx.fillStyle='#ffda90';ctx.fill(batMark);
  ctx.restore();
}
function nightEnvelope(x,y,width,tilt=0,flap=0){
  ctx.save();ctx.translate(x,y);ctx.rotate(tilt);ctx.scale(width/124,width/124);
  if(!flap){
    // Rectify the paper's original perspective once, before projecting it onto the sill.
    const det=349*176+74*72;
    ctx.save();ctx.transform(176*124/det,72*67/det,-74*124/det,349*67/det,0,0);
    ctx.drawImage(images.envelope,0,-72);ctx.restore();
  }else{
    ctx.drawImage(images.envelope,80,66,74,32,0,0,124,67);
    ctx.lineWidth=1;ctx.strokeStyle='#b29678';
    polygon([[0,67],[62,20],[124,67]]);ctx.stroke();
    const edge=39*Math.cos(Math.PI*flap);
    polygon([[0,0],[124,0],[62,edge]]);
    ctx.fillStyle=edge>0?'#f7e0c1':'#cba781';ctx.fill();ctx.stroke();
  }
  if(flap<.5){
    const turn=Math.cos(Math.PI*flap);
    ctx.translate(62,34*turn);ctx.scale(1,turn);wax();
  }
  ctx.restore();
}
function windowLetter(x,y,lift,reach){
  const w=hutong.letter.width;
  const angle=-.032*(1-lift)+.14*lift*(1-reach);
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  ctx.transform(1,0,-.15*(1-lift),.33+.67*lift,0,0);
  ctx.fillStyle='#3b1c2366';ctx.fillRect(-w+2,4,w,67);
  nightEnvelope(-w,0,w);
  ctx.restore();
}
function nightHandoff(x,y,transfer,grip,support,flap=0,stow=0){
  if(stow>0){
    // Slide the envelope behind the lapel held by the other hand.
    const seam=support.x-20*stow;
    ctx.save();ctx.translate(seam,support.y);
    polygon([[-150,-80],[21*stow,-80],[0,0],[-29*stow,75],[-150,75]]);ctx.clip();
    nightEnvelope(grip.x-seam,grip.y-support.y,107,-.13*stow,flap);
    ctx.restore();
    return;
  }
  const reach=Math.min(1,transfer*2.5);
  const left=x-4+(grip.x-x+4)*reach,top=y+(grip.y-y)*reach;
  const settle=Math.max(0,(transfer-.4)/.6);
  const tilt=Math.atan2(support.y-grip.y,support.x-grip.x)*settle;
  const held=hutong.letter.width*hutong.away.scale/hutong.home.scale;
  const width=held+(Math.hypot(support.x-grip.x,support.y-grip.y)-held)*settle;
  nightEnvelope(left,top,width,tilt,flap);
}
// Hand-lettered “穿好秋裤”. Keep the pen lifts lighter than the downstrokes.
const noteInk=[
  [3.4,`M-111 -34q6 3 6 7 M-133 -21q0 6 -4 12
    M-128 -20C-86 -29 -76 -28 -80 -24l-8 8
    M-116 -17q-4 8 -13 12 M-102 -18q8 9 19 9
    M-122 1q12 0 32 -6 M-120 6l-8 8q24 -6 48 -8
    M-100 -2q2 38 -5 35l-8 -6 M-104 10q-11 13 -34 19`],
  [3.6,`M-51 -29C-51 -18 -59 1 -64 6q13 3 24 13
    M-43 -15Q-44 11 -68 27 M-70 -3l33 -9
    M-35 -19q12 -1 25 -7q2 1 -13 17
    C-12 0 -15 41 -25 26l-5 -6 M-40 7q17 -6 36 -8`],
  [3.4,`M29 -27q-9 7 -22 10 M4 -4q9 1 29 -7
    M21 -19q1 18 -2 48 M18 -6q-6 13 -19 23 M23 -2l9 8
    M36 -10q1 5 -2 12 M62 -22q-3 8 -11 13
    M47 -29q3 42 -21 57 M47 -3q8 19 23 26`],
  [3.5,`M86 -30l6 7 M74 -10q8 -1 21 -8q-4 11 -21 26
    M85 0q0 19 -2 30 M97 -5l-6 7 6 6
    M118 -35l6 6 M104 -18q14 -1 36 -7 M104 -18q1 27 -12 43
    M109 -6q15 -1 27 -5 M124 -19Q118 -4 109 6l25 -5
    M103 17q22 -5 38 -7 M124 -2q1 21 -1 32`],
  [2.1,'M-129 -20l11 1 M-23 -10l-4 3 M14 -16l7 -4 M27 27l7 -8 M109 6l6 -2'],
  [4.7,'M-112 -34l4 4 M-101 8l-1 16 M-54 -16l-5 13 M-18 7v10 M21 -9l-1 21 M47 -22l-1 15 M85 7l-1 13 M123 14v13']
].map(([width,path])=>[width,new Path2D(path)]);
function nightLetter(reveal,opacity=1){
  // The unfolded note is a close insert. The envelope stays in the recipient's hand in the wide shot.
  ctx.save();
  ctx.globalAlpha=opacity*reveal;
  ctx.fillStyle='#1c172650';ctx.fillRect(0,0,1080,1920);
  // The folded sheet lifts out of the held envelope and opens into the reading close-up.
  const unfold=Math.max(0,Math.min(1,(reveal-.20)/.80));
  ctx.translate(625-85*reveal,963-234*reveal);ctx.rotate(-.045*reveal);
  ctx.scale(.23+.77*reveal,.11+.89*unfold);
  const width=365,height=139;
  ctx.fillStyle='#21192394';ctx.fillRect(-width/2+6,-height/2+9,width,height);
  const paper=ctx.createLinearGradient(0,-height/2,0,height/2);
  paper.addColorStop(0,'#f2dfb6');paper.addColorStop(1,'#d7b98a');
  ctx.fillStyle=paper;ctx.fillRect(-width/2,-height/2,width,height);
  ctx.strokeStyle='#967c5755';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(-width/2,31);ctx.lineTo(width/2,31);ctx.stroke();
  ctx.globalAlpha*=Math.max(0,Math.min(1,(unfold-.64)/.36));
  ctx.translate(-1,-8);ctx.transform(1,-.012,-.08,1,0,0);
  ctx.lineCap=ctx.lineJoin='round';ctx.strokeStyle='#482d24';
  for(const [width,ink] of noteInk){ctx.lineWidth=width;ctx.stroke(ink);}
  ctx.restore();
}

async function init(){await CrowRig.load();for(const [name,file]of Object.entries({tree:'background-tree-v3.webp',eave:'background-roof-v2.webp',piece:'assets/piece-blank.webp'})){if(name!=='piece'&&location.search.includes('layout'))continue;const im=new Image();im.src=root+file;try{await im.decode();images[name]=im}catch(e){if(!new URLSearchParams(location.search).has('layout'))throw e}}if(!preview){
  const nightFiles={traffic:'background-traffic-v5.webp',night:'../hutong/source/sender-window-v1.webp',cup:'../hutong/assets/enamel-cup.webp',
    elder:'assets/hutong/sender-v2.webp',neighbor:'assets/hutong/recipient-v2.webp',tug:'assets/hutong/recipient-tuck-v2.webp',
    river:'assets/hutong/river-v2.webp',gallery:'assets/hutong/gallery-v1.webp',envelope:'assets/hutong/envelope.webp'};
  await Promise.all(Object.entries(nightFiles).map(async ([name,file])=>{
    const im=new Image();im.src=root+file;await im.decode();images[name]=im;
  }));
  images.neighborLit=lightCast(images.neighbor);images.tugLit=lightCast(images.tug);
  return {ready:true,fixtures,anchors,images,render,bird,car,roofBackground,roofBird,flock,trafficView,trafficBird,nightBackground,nightRecipient,nightContact,nightCup,
    nightEnvelope,nightLetter,nightMist};
}window.RoostScene={ready:true,fixtures,anchors,images,render};render({placeholder:location.search.includes('layout')});document.querySelector('#fixture').onchange=e=>{cancelAnimationFrame(animation);render({fixture:e.target.value})};document.querySelector('#play').onclick=play;document.querySelector('#save').onclick=()=>{const a=document.createElement('a');a.href=stage.toDataURL();a.download='e12-'+document.querySelector('#fixture').value+'.webp';a.click()};}
return init();
  }
  window.CrowScenes=window.CrowScenes||{};
  window.CrowScenes.E12=createScene;
  if(!document.currentScript.hasAttribute('data-game'))createScene(document.querySelector('#stage'),true);
})();
