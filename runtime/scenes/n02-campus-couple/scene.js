// Art fixtures only. No game state, facts, progression or result-card logic.
(function(){
  'use strict';
  const root=new URL('.',document.currentScript.src).href;
  // Cache the campus background separately from people and books.
  let opening;
  function loadOpening(){
    if(!opening){
      const background=new Image();
      background.src=root+'background-v1.webp';
      opening=Promise.all([background.decode(),CrowRig.load()])
        .then(()=>({images:{background}}))
        .catch(error=>{opening=null;throw error;});
    }
    return opening;
  }
  async function createScene(stage,preview=false){
  const ctx=stage.getContext('2d',{willReadFrequently:true});
  const images={},manifest={};
  const placements={
    'woman-lean':{x:265,y:810,scale:.40,angle:.035,pivot:[220,1110]},'man-lean':{x:440,y:810,scale:.40,angle:-.035,pivot:[780,1100]},
    'woman-recoil':{x:215,y:810,scale:.40},'man-recoil':{x:475,y:810,scale:.40},
    'woman-face':{x:260,y:810,scale:.40},'man-face':{x:500,y:810,scale:.40},
    'woman-reach':{x:270,y:831,scale:.34},'woman-show':{x:250,y:823,scale:.358},
    'man-speak':{x:530,y:825,scale:.366},
    'woman-shield':{x:260,y:800,scale:.40},'man-shield':{x:440,y:800,scale:.40},
    'woman-point':{x:235,y:810,scale:.40},'man-touch':{x:470,y:810,scale:.40}
  };
  const anchors={branch:{x:805,y:751,scale:.56,facing:'left'},bench:{x:562,y:1072,scale:.62,facing:'left'},hat:{opening:[628,827],recoil:[631,829],touch:[626,830],shield:[598,865]},dropPath:{start:[661,721],end:[628,827],scale:.68},books:{lap:[438,1174,198,54],face:[365,887,350,160.3],shield:[345,746,445,100.6]}};
  const pinch=placements['woman-show'];
  anchors.pinch=[pinch.x+758*pinch.scale,pinch.y+318*pinch.scale];
  // Follow the fingertips in source coordinates. The knees stay behind the cover.
  const hands={
    'woman-lean':[[408,842],[615,842],[612,949],[603,968],[592,968],[558,949],[534,941],[477,935],[447,923],[408,922]],
    'man-lean':[[311,836],[540,836],[534,906],[485,921],[432,933],[404,945],[377,960],[363,970],[351,969],[341,943],[324,918]],
    'woman-reach':[[480,872],[812,878],[808,1048],[749,1048],[728,1019],[682,1007],[581,1015],[494,1007]],
    'woman-show':[[353,908],[541,919],[530,1031],[498,1027],[424,999],[355,995]]
  };
  // Split the forearm at the elbow, keeping an overlap inside the sleeve.
  const torso=[[0,0],[650,0],[650,576],[736,719],[886,790],[886,1790],[0,1790]];
  const sleeve=[[650,220],[885,220],[885,789],[594,789],[572,695],[650,568]];
  const fingertip=[[748,298],[788,297],[781,324],[752,329]];
  function liftTab(lift,drawTab){
    const p=placements['woman-show'],angle=(1-lift)*2.34;
    const x=p.x+665*p.scale,y=p.y+710*p.scale;
    function arm(clip){
      ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.translate(-x,-y);
      actorImage('woman-show',clip);ctx.restore();
    }
    arm(sleeve);
    const dx=93*p.scale,dy=-392*p.scale;
    drawTab?.(x+dx*Math.cos(angle)-dy*Math.sin(angle),y+dx*Math.sin(angle)+dy*Math.cos(angle),lift);
    arm(fingertip);
  }
  let gameBird=null,onBook=null,bookLower=0,closeness=0;
  let frameTime=0;const poses=new Map();
  // Draw in the cropped portrait's coordinates, underneath the existing brows.
  // The man sits closer to the branch, so his line of sight is steeper.
  function branchGaze(name,m){
    const woman=name==='woman-recoil';
    ctx.translate(m.crop.x,m.crop.y);
    ctx.scale(m.crop.width/m.output.width,m.crop.height/m.output.height);
    function eye(x,y,w,h,angle,dx,dy){
      ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(w,h);
      ctx.beginPath();ctx.moveTo(-1,.45);ctx.bezierCurveTo(-.60,-.94,.65,-1.5,1,-.23);
      ctx.bezierCurveTo(1.29,1.16,-.19,1.05,-1,.45);
      ctx.fillStyle='#f9e4cb';ctx.fill();ctx.clip();
      ctx.fillStyle='#36241f';ctx.beginPath();ctx.ellipse(dx,dy,.48,.90,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#fff3de';ctx.beginPath();ctx.ellipse(dx-.13,dy+.14,.10,.12,0,0,Math.PI*2);ctx.fill();
      ctx.restore();
    }
    if(woman){
      eye(149,78,10,8,-.36,.44,-.36);
      eye(176,68,4,7,-.25,.41,-.38);
    }else{
      eye(177,79,10,8,-.28,.28,-.59);
      eye(206,69,6,7,-.24,.25,-.57);
    }
  }
  function actorImage(name,clip,alpha=1,bounce=0){
    const p=placements[name],m=manifest.assets[name];if(!m)return;
    if(name==='woman-show'&&!clip)clip=torso;
    ctx.save();ctx.globalAlpha*=alpha;ctx.translate(p.x,p.y+bounce);ctx.scale(p.scale,p.scale);
    if(p.angle){
      ctx.translate(...p.pivot);ctx.rotate(p.angle);ctx.translate(-p.pivot[0],-p.pivot[1]);
      // Lean around the resting hands so the book stays planted.
      const x=name==='woman-lean'?550:405;
      ctx.translate(x,925);ctx.rotate(Math.sign(p.angle)*closeness/280);ctx.translate(-x,-925);
    }
    if(clip){ctx.beginPath();clip.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.clip()}
    ctx.drawImage(images[name],m.crop.x,m.crop.y,m.crop.width,m.crop.height);
    if(name.endsWith('-recoil'))branchGaze(name,m);
    ctx.restore();
  }
  function actor(name,clip){
    if(preview){actorImage(name,clip);return;}
    const slot=name.split('-')[0]+(clip?'-hands':'-body');let pose=poses.get(slot);
    if(!pose||frameTime<pose.at||pose.lastFrame<frameTime-.25){pose={name,previous:null,at:frameTime};poses.set(slot,pose);}
    pose.lastFrame=frameTime;
    if(pose.name!==name){
      // A hand changes layers at contact. Cut on the contact frame to avoid a second arm.
      const cut=pose.name==='woman-show'||name==='woman-show'||pose.name.endsWith('-lean');
      pose.previous=cut?null:pose.name;pose.name=name;pose.at=frameTime;
    }
    const u=Math.max(0,Math.min(1,(frameTime-pose.at)/.12));
    if(pose.previous&&u<1)actorImage(pose.previous,clip&&hands[pose.previous]||clip,1-u);
    actorImage(name,clip,pose.previous?u:1,pose.previous?-Math.sin(u*Math.PI)*8:0);
  }
  function book(kind){
    const pose=anchors.books[kind];
    ctx.drawImage(images['book-'+kind],...pose);
    onBook?.(pose,kind==='lap'?1:0);
  }
  function stain(view){
    const a=anchors.hat[view]||anchors.hat.touch;
    CrowDrop.stain(ctx,...a,.72);
  }
  function crow(peek=false,crouch=0,turn=false,time=0,mood='normal'){const a=gameBird|| (peek?anchors.bench:anchors.branch);ctx.save();if(peek&&!bookLower){
      ctx.beginPath();ctx.rect(0,0,1080,anchors.books.face[1]+9);ctx.clip();
    }if(crouch){ctx.translate(a.x,a.y);ctx.scale(1,1-.09*crouch);ctx.translate(-a.x,-a.y)}CrowRig.draw(ctx,{...a,facing:turn?'right':a.facing,action:'idle',time,mood:peek?'mischievous':mood,scarf:false,...gameBird});ctx.restore()}
  function render(options={}){
    // Reset drawing state between fixtures so masks, transforms and styles cannot carry over.
    onBook=options.onBook;
    frameTime=options.time||0;gameBird=options.bird||null;bookLower=options.bookLower||0;closeness=options.closeness||0;
    if(!frameTime)poses.clear();
    const {view='opening',ui=true,hatMark=['point','touch','shield'].includes(view),eyesOnly=false,peekProgress=eyesOnly?0:1,dropProgress=.5,showCrow=true,time=0}=options;if(ctx.reset)ctx.reset();else stage.width=stage.width;ctx.drawImage(images.background,0,0);if(view==='background')return;
    ctx.fillStyle='#594b3423';for(const [x,y,w] of [[496,1460,80],[596,1460,80]]){ctx.beginPath();ctx.ellipse(x,y,w,10,0,0,Math.PI*2);ctx.fill()}
    const pose=['opening','drop'].includes(view)?'lean':view==='recoil'?'recoil':view==='shield'?'shield':view==='point'?'point':view==='touch'?'touch':'face';
    const holding=view==='show'||view==='speak';
    const man=view==='speak'?'man-speak':pose==='point'?'man-lean':'man-'+pose;
    const woman=holding?'woman-show':view==='reach'?'woman-reach':pose==='touch'?'woman-point':'woman-'+pose;
    // Keep each book in the same pose and opacity as the hands that support it.
    const raise=options.bookRaise??1;
    if(raise<1){
      poses.clear();
      ctx.globalAlpha=1-raise;
      actorImage(view==='shield'?'man-touch':'man-recoil');
      actorImage(view==='shield'?'woman-point':'woman-recoil');
      if(hatMark)stain('touch');
      book('lap');
      ctx.globalAlpha=raise;
    }
    actor(man);
    if(view==='peek'&&bookLower){
      // Change the grip and the book together. The landing bird goes in front.
      actorImage('woman-reach');
      book('lap');actorImage('woman-reach',hands['woman-reach']);
    }else actor(woman);
    if(hatMark)stain(view==='point'?'opening':view);
    ctx.globalAlpha=1;
    if(showCrow)crow(view==='peek',1-peekProgress,view==='drop',time,['touch','shield'].includes(view)?'confused':'normal');
    if(view==='drop')CrowDrop.fall(ctx,anchors.dropPath,dropProgress);
    if(view!=='peek'&&view!=='shield'){
      book('lap');
      if(hands[man])actor(man,hands[man]);
      if(hands[woman])actor(woman,hands[woman]);
      if(holding)liftTab(options.lift??1,options.onPinch);
    }
    ctx.globalAlpha=raise;
    if(view==='peek'&&!bookLower){
      book('face');actorImage('woman-face',[[249,338],[284,323],[342,329],[349,350],[316,366],[328,395],[303,442],[291,476],[258,479],[246,420]]);
    }
    if(view==='shield')book('shield');
    ctx.globalAlpha=1;
    if(ui)drawUI(view);
  }
  function roundRect(x,y,w,h,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
  const labels={opening:['就差一点。',['嘎一声','来个空投','不打扰']],recoil:['两人缩回，抬头看你。',['从书上探头','算了，飞走']],peek:['二人世界，实到三位。',['飞去别处']],shield:['跟你说过，得用知识武装自己。',['飞去别处']],point:['空投后 · 指帽',['空投反应 · 指帽']],touch:['空投后 · 摸帽',['空投反应 · 摸帽']],drop:['空投 · 低枝到帽顶',['轨迹检查']]};
  function drawUI(view){
    ctx.textAlign='left';ctx.fillStyle='#58635c';ctx.font='500 27px "PingFang SC",sans-serif';ctx.fillText('北京 · 冬日校园',68,100);
    ctx.fillStyle='#414b42';ctx.font='500 54px "Songti SC",serif';ctx.fillText(labels[view][0],66,170);
    ctx.fillStyle='#6e776c';ctx.font='26px "PingFang SC",sans-serif';ctx.fillText('场景首稿 · 待审阅',68,245);
    const choices=labels[view][1],top=choices.length===3?1490:choices.length===2?1630:1770;
    choices.forEach((text,i)=>{const y=top+i*140;roundRect(64,y,952,128,22,i===0?'#566957':'#faf4e5ed');ctx.fillStyle=i===0?'#fff8e5':'#4c5b4d';ctx.font='500 42px "PingFang SC",sans-serif';ctx.fillText(text,105,y+80);ctx.font='36px sans-serif';ctx.fillText('›',948,y+79)});
  }
  let animation=0;
  function play(kind){cancelAnimationFrame(animation);const start=performance.now();const frame=now=>{const t=(now-start)/1000;if(kind==='peek'){document.querySelector('#view').value='peek';render({view:'peek',peekProgress:Math.max(0,Math.min(1,(t-.7)/1.1)),time:0});if(t<2.4)animation=requestAnimationFrame(frame)}else{const view=t<.75?'drop':t<1.8?'point':t<3?'touch':'shield';document.querySelector('#view').value=view;render({view,dropProgress:Math.min(1,t/.75),time:0});if(t<3.6)animation=requestAnimationFrame(frame)}};animation=requestAnimationFrame(frame)}
  async function init(){
    const [cover,data]=await Promise.all([loadOpening(),fetch(root+'assets/manifest.json').then(r=>r.json())]);
    images.background=cover.images.background;
    Object.assign(manifest,data);
    await Promise.all(Object.entries(manifest.assets).map(async([name,{file}])=>{
      const im=new Image();im.src=root+file;await im.decode();images[name]=im;
    }));
    if(!preview)return {ready:true,render,images,placements,anchors,manifest,play};
    window.CampusScene={ready:true,render,images,placements,anchors,manifest,mark:CrowDrop.preview(),play};render();document.querySelector('#view').onchange=e=>{cancelAnimationFrame(animation);render({view:e.target.value})};document.querySelector('#peek-play').onclick=()=>play('peek');document.querySelector('#drop-play').onclick=()=>play('drop');document.querySelector('#save').onclick=()=>{const a=document.createElement('a');a.download='campus-'+document.querySelector('#view').value+'.webp';a.href=stage.toDataURL();a.click()};}
  return init();
  }
  window.CrowScenes=window.CrowScenes||{};
  createScene.loadOpening=loadOpening;
  window.CrowScenes.N02=createScene;
  if(!document.currentScript.hasAttribute('data-game'))createScene(document.querySelector('#stage'),true);
})();
