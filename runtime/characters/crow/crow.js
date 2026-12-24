// Local raster cutouts + procedural transforms. No generated video or runtime library.
(function () {
  'use strict';
  const assetRoot=new URL('assets/',document.currentScript.src).href;
  let loading;
  const files = {body:'rig/body',wing:'rig/wing-folded',tail:'rig/tail',leg:'rig/leg',scarf:'rig/scarf',peck:'poses/peck',sleep:'poses/sleep',flightBody:'rig/flight-body-v2',flightUp:'rig/flight-wing-up-v2',flightDown:'rig/flight-wing-down-v2',flightTail:'rig/flight-tail-v2'};
  const images = {}, nightImages = {};
  const TAU = Math.PI * 2;
  const geometry = {
    ground: [345, 514], hip: [345, 418], eye: [409, 140], mouth: [526, 134],
    shoulder: [359, 259], legRoots: [[305, 384], [382, 382]], feet: [[305, 514], [385, 514]],
    body: [190, 40, 340, 395], tail: [59, 332, 265, 168], wing: [99, 218, 310, 198]
  };
  // From above the beak lies on the centerline, forward of the shoulders.
  const overheadBeak=242;
  const LEG={color:'#302319',highlight:'#493728',upper:54,lower:80};
  const emotionEyes={
    'happy-bright':{shape:'round',pupil:[3,-1,17,20],glints:[[8,-10,5],[-3,7,2.5]]},
    'happy-smile':{shape:'smile',pupil:[3,-3,15,17],glints:[[7,-10,3.5]],offsetY:7},
    'happy-soft':{shape:'soft',pupil:[7,-3,14,16],glints:[[11,-10,3]]},
    'sad-plead':{shape:'plead',pupil:[-2,7,17,21],glints:[[4,-4,5],[-8,12,2.5]],brow:true},
    'sad-droop':{shape:'droop',pupil:[-5,13,15,20],glints:[[-1,5,3.5]],brow:true},
    'sad-teary':{shape:'plead',pupil:[0,9,17,21],glints:[[5,-2,5],[-7,14,3]],brow:true,tears:true}
  };
  let ready = false;
  function texture() {
    const c=document.createElement('canvas');c.width=64;c.height=64;
    const ctx=c.getContext('2d');ctx.fillStyle='#f4e7c6';ctx.fillRect(0,0,64,64);
    let seed=731;
    for(let i=0;i<500;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=seed%64;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const y=seed%64;ctx.fillStyle=i%2?'#eadcbd':'#f9efd8';ctx.fillRect(x,y,1,1);}
    return c;
  }
  const eyeTexture=texture();
  async function loadImages() {
    await Promise.all(Object.entries(files).map(async([key,file])=>{
      const im=new Image();im.src=assetRoot+file+'.webp';await im.decode();
      let source=im;
      if(key==='leg'||key==='peck'){
        source=document.createElement('canvas');source.width=im.width;source.height=im.height;
        const tint=source.getContext('2d');tint.drawImage(im,0,0);tint.globalCompositeOperation='source-atop';tint.fillStyle='rgba(40,25,13,.82)';
        if(key==='leg')tint.fillRect(0,0,im.width,im.height);
        else tint.fillRect(184,254,222,69);
      }
      images[key]=source;
      const c=document.createElement('canvas');c.width=im.width;c.height=im.height;
      const ctx=c.getContext('2d');ctx.drawImage(source,0,0);ctx.globalCompositeOperation='source-atop';ctx.fillStyle='rgba(99,110,157,.20)';ctx.fillRect(0,0,c.width,c.height);nightImages[key]=c;
    }));
    ready=true;
  }
  function load() {
    if(!loading)loading=loadImages().catch(error=>{loading=null;throw error;});
    return loading;
  }
  function worldPoint(options={},kind='mouth') {
    const {x=450,y=570,scale=1,time=0,action='idle',facing='right'}=options;
    const p=poseAt(time,action,options.bow),sign=facing==='left'?-1:1;
    if(action==='fly'&&options.overhead){
      const a=options.tilt||0,d=overheadBeak*scale;
      return [x+d*Math.sin(a),y-d*Math.cos(a)];
    }
    let local;
    if(action==='fly'){
      const dx=579-390,dy=280-365,c=Math.cos(p.angle),s=Math.sin(p.angle);
      local=[390+dx*c-dy*s,365+p.bob+dx*s+dy*c];
    }else local=bodyPoint(geometry[kind]||geometry.mouth,p);
    const dx=sign*p.direction*(local[0]-geometry.ground[0])*scale,dy=(local[1]-geometry.ground[1])*scale;
    const c=Math.cos(options.tilt||0),s=Math.sin(options.tilt||0);
    return [x+sign*p.travel*scale+dx*c-dy*s,y+dx*s+dy*c];
  }
  function image(ctx,key,x,y,w,h,night) {ctx.drawImage((night?nightImages:images)[key],x,y,w,h);}
  function at(ctx,x,y,angle,fn) {ctx.save();ctx.translate(x,y);ctx.rotate(angle);fn();ctx.restore();}
  function blink(time) {
    const p=time%3.2;
    return p>2.94&&p<3.10?Math.sin((p-2.94)/.16*Math.PI):0;
  }
  function emotionEye(ctx,key,night,closed){
    const style=emotionEyes[key];
    ctx.save();ctx.translate(0,style.offsetY||0);ctx.scale(1,Math.max(.06,1-closed));ctx.beginPath();
    if(style.shape==='round')ctx.ellipse(0,0,29,31,0,0,TAU);
    if(style.shape==='smile'){
      ctx.moveTo(-30,-2);ctx.bezierCurveTo(-27,-27,26,-28,30,-2);ctx.quadraticCurveTo(0,12,-30,-2);
    }
    if(style.shape==='soft'){
      ctx.moveTo(-29,-4);ctx.bezierCurveTo(-17,-18,18,-19,30,-7);ctx.bezierCurveTo(25,21,-20,25,-29,-4);
    }
    if(style.shape==='plead'){
      ctx.moveTo(-28,-4);ctx.bezierCurveTo(-19,-13,8,-25,26,-25);ctx.bezierCurveTo(36,-4,27,27,6,31);ctx.bezierCurveTo(-16,34,-31,17,-28,-4);
    }
    if(style.shape==='droop'){
      ctx.moveTo(-28,-1);ctx.quadraticCurveTo(-2,-3,27,-17);ctx.bezierCurveTo(36,6,19,31,0,31);ctx.bezierCurveTo(-20,31,-30,18,-28,-1);
    }
    ctx.clip();ctx.fillStyle=ctx.createPattern(eyeTexture,'repeat');ctx.fillRect(-40,-40,80,90);
    ctx.fillStyle=night?'#222631':'#1d2024';ctx.beginPath();ctx.ellipse(...style.pupil,0,0,TAU);ctx.fill();
    ctx.fillStyle='#fff8e8';style.glints.forEach(([x,y,r])=>{ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();});
    if(style.tears){
      ctx.fillStyle='#abc9d2';ctx.beginPath();ctx.ellipse(0,29,29,7,0,0,TAU);ctx.fill();
      ctx.strokeStyle='#e1f0ed';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-18,25);ctx.quadraticCurveTo(-2,21,17,24);ctx.stroke();
    }
    ctx.restore();
    if(style.brow){
      ctx.fillStyle='#55565a';ctx.beginPath();ctx.moveTo(-30,-14);ctx.quadraticCurveTo(3,-15,25,-34);ctx.lineTo(27,-29);ctx.quadraticCurveTo(4,-10,-28,-10);ctx.fill();
    }
    if(style.tears){
      ctx.fillStyle='#abc9d2';ctx.beginPath();ctx.moveTo(-22,25);ctx.bezierCurveTo(-20,33,-15,36,-17,42);ctx.bezierCurveTo(-20,50,-30,43,-26,36);ctx.closePath();ctx.fill();
    }
  }
  function eye(ctx,mood,time,x=geometry.eye[0],y=geometry.eye[1],night=false) {
    if(mood==='happy')mood='happy-bright';
    if(mood==='sad')mood='sad-plead';
    const closed=blink(time);
    ctx.save();ctx.translate(x,y);
    if(mood==='dozing'){
      ctx.strokeStyle='#171619';ctx.lineCap='round';ctx.lineWidth=10;
      ctx.beginPath();ctx.moveTo(-49,-4);ctx.bezierCurveTo(-40,21,-3,21,7,-4);ctx.stroke();
      ctx.restore();return;
    }
    if(!emotionEyes[mood])ctx.scale(1,Math.max(.06,1-closed));
    ctx.fillStyle=ctx.createPattern(eyeTexture,'repeat');
    if(emotionEyes[mood])emotionEye(ctx,mood,night,closed);
    else if(mood==='angry'){
      // The lid slopes down toward the beak in either facing direction.
      ctx.beginPath();ctx.moveTo(-32,-24);ctx.lineTo(32,5);
      ctx.bezierCurveTo(27,43,-38,40,-32,-24);ctx.fill();ctx.clip();
      ctx.fillStyle=night?'#222631':'#1d2024';
      ctx.beginPath();ctx.ellipse(10,2,13,15,0,0,TAU);ctx.fill();
    }
    else if(mood==='happy-legacy') {
      ctx.beginPath();ctx.moveTo(-29,8);ctx.bezierCurveTo(-36,-39,33,-43,32,6);ctx.bezierCurveTo(16,-14,-8,-20,-29,8);ctx.fill();
    } else {
      const round=mood==='cute'||mood==='confused';
      if(!round){
        ctx.rotate(mood==='mischievous'?.12:mood==='sad-legacy'?-.14:.07);
        const lid=mood==='unimpressed'?4:mood==='sad-legacy'?-1:-10;
        ctx.beginPath();ctx.rect(-40,lid,80,60);ctx.clip();
      }
      ctx.beginPath();ctx.ellipse(0,0,round?30:31,round?33:32,0,0,TAU);ctx.fill();
      ctx.fillStyle=night?'#222631':'#1d2024';
      const pupil=mood==='confused'?7:mood==='cute'?18:17;
      ctx.beginPath();ctx.ellipse(mood==='confused'?4:11+Math.sin(time*.8)*2,mood==='cute'?-1:-10,pupil,pupil*1.13,0,0,TAU);ctx.fill();
      if(mood==='cute'){ctx.fillStyle='#fff8e8';ctx.beginPath();ctx.arc(17,-11,6,0,TAU);ctx.arc(10,7,3,0,TAU);ctx.fill();}
    }
    ctx.restore();
    if(mood==='sad-legacy'){
      const drop=(time*.6)%1;ctx.save();ctx.globalAlpha=1-drop*.45;ctx.fillStyle='#b0cad2';ctx.beginPath();ctx.ellipse(x+23,y+30+drop*15,5,8,0,0,TAU);ctx.fill();ctx.restore();
    }
  }
  const smooth=t=>t*t*(3-2*t);
  function poseAt(time,action,bow=0) {
    const p={bob:Math.sin(time*2)*1.8,angle:Math.sin(time*.9)*.008,squash:1,travel:0,direction:1,air:0,phase:0};
    // Pivot the torso over planted feet. The prop anchor uses this same pose.
    if(action==='idle'&&bow){p.angle+=bow;p.bob+=18*bow;}
    if(action==='sit'){p.bob=46+Math.sin(time*2)*1.8;p.squash=.90;}
    if(action==='walk'){p.bob=-3*Math.cos(time/.92*Math.PI*4);p.angle=Math.sin(time/.92*TAU)*.012;}
    if(action==='fly'){p.bob=-75+Math.sin(time/1.05*TAU-.8)*5;p.angle=-.04+Math.sin(time/1.05*TAU)*.018;}
    if(action==='hop'){
      const beats=time/1.12,beat=Math.floor(beats),phase=beats-beat,route=beat%6;
      p.phase=phase;p.direction=route<3?1:-1;
      const start=route<3?-132+route*88:132-(route-3)*88;
      let advance=0;
      if(phase<.22){const u=phase/.22;p.bob=13*smooth(u);p.squash=1-.035*smooth(u);p.angle=.025*smooth(u);}
      else if(phase<.78){const u=(phase-.22)/.56;p.air=Math.sin(Math.PI*u);p.bob=-82*4*u*(1-u);p.squash=1+.018*p.air;p.angle=-.04*p.air;advance=88*smooth(u);}
      else if(phase<.92){const u=(phase-.78)/.14;p.bob=10*Math.sin(Math.PI*u);p.squash=1-.025*Math.sin(Math.PI*u);advance=88;}
      else advance=88;
      p.travel=start+p.direction*advance;
    }
    return p;
  }
  function bodyPoint(point,p){
    const dx=point[0]-geometry.hip[0],dy=(point[1]-geometry.hip[1])*p.squash;
    return [geometry.hip[0]+dx*Math.cos(p.angle)-dy*Math.sin(p.angle),geometry.hip[1]+p.bob+dx*Math.sin(p.angle)+dy*Math.cos(p.angle)];
  }
  function solveLeg(root,ankle){
    const dx=ankle[0]-root[0],dy=ankle[1]-root[1],distance=Math.hypot(dx,dy);
    const d=Math.max(.01,Math.min(LEG.upper+LEG.lower-.01,distance));
    const a=(LEG.upper**2-LEG.lower**2+d*d)/(2*d),h=Math.sqrt(Math.max(0,LEG.upper**2-a*a));
    return [root[0]+dx/distance*a-dy/distance*h,root[1]+dy/distance*a+dx/distance*h];
  }
  function legsAt(time,action,p=poseAt(time,action),reach=0){
    return geometry.legRoots.map((point,i)=>{
      const root=bodyPoint(point,p);let x=geometry.feet[i][0],y=514,angle=0;
      if(action==='walk'){
        const phase=(time/.92+i*.5)%1;
        if(phase<.58)x+=18-36*phase/.58;
        else{const u=(phase-.58)/.42;x+=-18+36*smooth(u);y-=26*Math.sin(Math.PI*u);angle=-.13*Math.sin(Math.PI*u);}
      }
      if(action==='hop'&&p.air>0){x-=6*p.air;y+=p.bob-32*p.air;angle=-.18*p.air;}
      if(reach&&i===1){x+=56*reach;y-=49*reach;angle=-.25*reach;}
      const ankle=[x,y-18],knee=solveLeg(root,ankle);
      return {root,knee,ankle,foot:[x,y],angle};
    });
  }
  function stroke(ctx,points,width,color){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();}
  function drawLeg(ctx,leg,night){
    const color=night?'#34303a':LEG.color;
    stroke(ctx,[leg.root,leg.knee],11,color);stroke(ctx,[leg.knee,leg.ankle],8,color);
    stroke(ctx,[[leg.knee[0]+1,leg.knee[1]+4],[leg.ankle[0]+1,leg.ankle[1]-5]],1,night?'#48404a':LEG.highlight);
    const source=(night?nightImages:images).leg;
    at(ctx,...leg.foot,leg.angle,()=>ctx.drawImage(source,0,253,278,86,-38,-24,80,25));
  }
  function flightWing(ctx,time,far,night,profile){
    const phase=((time+(far?.035:0))/1.05)%1;
    const lift=phase<.42?Math.cos(Math.PI*phase/.42):-Math.cos(Math.PI*(phase-.42)/.58);
    const up=lift>=0,depth=far?.76:1;
    at(ctx,far?449:428,far?321:343,far?-.12:.025,()=>{
      ctx.scale(depth,depth);
      if(profile){profile.wing(ctx,lift);return;}
      const spread=smooth(Math.max(0,Math.min(1,(Math.abs(lift)-.18)/.22))),opacity=far?.88:1;
      // A compact side silhouette bridges the wing-plane crossing; no paper-thin feather comb.
      if(spread<1){ctx.globalAlpha=opacity*(1-spread);image(ctx,'wing',-244,-26,278,100,night);}
      if(spread>0){ctx.globalAlpha=opacity*spread;ctx.scale(1,.09+.91*Math.abs(lift));image(ctx,up?'flightUp':'flightDown',-300,up?-265:-12,315,up?292:192,night);}
    });
  }
  function flightFoot(ctx,x,y,scale,night,profile){
    at(ctx,x,y,.12,()=>{
      ctx.scale(scale,scale);
      if(profile){ctx.fill(profile.foot);return;}
      ctx.strokeStyle=night?'#34303a':LEG.color;ctx.lineCap='round';ctx.lineJoin='round';
      // Keep the folded tarsus, with the same broad paper-cut toes as ground actions.
      ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(3,12,-4,22,-10,29);ctx.stroke();
      at(ctx,-10,29,.58,()=>{
        ctx.drawImage((night?nightImages:images).leg,0,253,278,86,-28,-4,60,23);
      });
    });
  }
  function drawFlight(ctx,time,mood,scarf,joints,night,p,profile){
    at(ctx,390,365+p.bob,p.angle,()=>{
      ctx.translate(-390,-365);
      flightWing(ctx,time,true,night,profile);
      at(ctx,267,386,Math.sin(time/1.05*TAU+.5)*.035,()=>{
        if(profile)ctx.fill(profile.tail);
        else image(ctx,'flightTail',-207,-27,225,82,night);
      });
      flightFoot(ctx,365,424,.86,night,profile);
      flightFoot(ctx,414,416,1.04,night,profile);
      image(ctx,'flightBody',220,210,360,232,night);
      flightWing(ctx,time,false,night,profile);
      if(scarf)at(ctx,467,309,-.14,()=>image(ctx,'scarf',-108,-5,165,129,night));
      at(ctx,484,269,0,()=>{ctx.scale(.78,.78);eye(ctx,mood,time,0,0,night);});
      if(joints){marker(ctx,428,343,'wing');marker(ctx,484,269,'eye');marker(ctx,579,280,'mouth');marker(ctx,267,386,'tail');}
    });
  }
  function drawOverhead(ctx,time,night,bank,glide){
    const phase=time/1.05*TAU;
    const lift=(1-glide)*Math.cos(phase);
    const paper=(night?nightImages:images).flightBody;
    at(ctx,0,110,-Math.PI/2-.18*bank+.025*Math.sin(phase-.6),()=>{
      image(ctx,'flightTail',-201,-67,217,134,night);
    });
    ctx.save();ctx.beginPath();ctx.moveTo(0,-115);
    ctx.bezierCurveTo(-104,-115,-98,105,-36,145);
    ctx.quadraticCurveTo(0,163,36,145);
    ctx.bezierCurveTo(98,105,104,-115,0,-115);ctx.clip();
    ctx.drawImage(paper,240,215,167,186,-90,-120,180,280);
    ctx.restore();
    // Cut the bill and crown from the original flight paper.
    ctx.save();ctx.beginPath();ctx.moveTo(0,-overheadBeak);
    ctx.quadraticCurveTo(24,-213,31,-161);ctx.lineTo(-31,-161);
    ctx.quadraticCurveTo(-24,-213,0,-overheadBeak);ctx.clip();
    ctx.drawImage(paper,579,123,43,30,-32,-overheadBeak,64,82);
    ctx.fillStyle='#18192b88';ctx.fillRect(0,-overheadBeak,32,82);
    ctx.restore();
    ctx.save();ctx.beginPath();ctx.moveTo(0,-185);
    ctx.bezierCurveTo(-46,-185,-70,-155,-70,-117);
    ctx.quadraticCurveTo(-70,-90,-83,-74);
    ctx.quadraticCurveTo(-66,-78,-58,-89);
    ctx.quadraticCurveTo(-57,-74,-66,-57);
    ctx.quadraticCurveTo(-57,-57,-51,-66);
    ctx.quadraticCurveTo(-44,-47,-27,-39);
    ctx.lineTo(-30,-60);ctx.quadraticCurveTo(-11,-39,8,-37);
    ctx.lineTo(3,-50);ctx.quadraticCurveTo(20,-38,41,-43);
    ctx.lineTo(38,-56);ctx.quadraticCurveTo(51,-48,65,-55);
    ctx.quadraticCurveTo(58,-68,59,-84);
    ctx.quadraticCurveTo(66,-76,79,-73);
    ctx.quadraticCurveTo(69,-95,69,-117);
    ctx.bezierCurveTo(69,-155,46,-185,0,-185);ctx.clip();
    ctx.drawImage(paper,390,55,167,170,-85,-190,170,160);
    const rim=ctx.createLinearGradient(-35,-185,12,-42);
    rim.addColorStop(0,'#d0c4e730');rim.addColorStop(.6,'#9991bd08');rim.addColorStop(1,'#12122455');
    ctx.fillStyle=rim;ctx.fillRect(-85,-190,170,160);
    ctx.restore();
    for(const side of [-1,1]){
      const pitch=.68*lift+side*bank;
      const sweep=.03-.14*(1-glide)*Math.sin(phase-.45);
      at(ctx,side*33,-45,side*sweep,()=>{
        // Project each wing separately as the bird banks into the turn.
        ctx.scale(-side*1.12*Math.cos(pitch),1.07);
        ctx.rotate(-.72);
        image(ctx,'flightUp',-300,-265,315,292,night);
      });
    }
  }
  function marker(ctx,x,y,label) {
    ctx.save();ctx.fillStyle='#f8c360';ctx.strokeStyle='#72402b';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,5,0,TAU);ctx.fill();ctx.stroke();ctx.fillStyle='#72402b';ctx.font='12px monospace';ctx.fillText(label,x+10,y-9);ctx.restore();
  }
  function draw(ctx,options={}) {
    if(!ready)return;
    const {x=450,y=570,scale=1,time=0,action='idle',mood='normal',scarf=false,facing='right',joints=false,night=false,mouthOpen=0,tailLift=0,tilt=0}=options;
    const p=poseAt(time,action,options.bow);
    const sign=facing==='left'?-1:1;
    ctx.save();ctx.translate(x+sign*p.travel*scale,y);ctx.rotate(tilt);ctx.scale(sign*p.direction*scale,scale);
    if(action==='fly'&&options.overhead){
      drawOverhead(ctx,time,night,options.bank||0,options.glide||0);
      ctx.restore();return;
    }
    if(action==='peck'||action==='sleep') {
      const peck=action==='peck';const pulse=Math.pow(Math.max(0,Math.sin(time*4.5)),8);
      ctx.translate(0,peck?0:Math.sin(time*1.8)*1.5);
      ctx.rotate(peck?pulse*.045:0);
      const w=peck?495:320;const im=images[action];const h=w*im.height/im.width;
      ctx.scale(1,peck?1:1+Math.sin(time*1.8)*.007);
      image(ctx,action,-w*.57,-h,w,h,night);
      if(joints){marker(ctx,0,0,'ground');if(peck)marker(ctx,w*.4,-h*.12,'mouth');}
      ctx.restore();return;
    }
    ctx.translate(-geometry.ground[0],-geometry.ground[1]);
    if(action==='fly'){drawFlight(ctx,time,mood,scarf,joints,night,p,options.flightProfile);ctx.restore();return;}
    const legs=legsAt(time,action,p,options.reach);
    legs.forEach(leg=>drawLeg(ctx,leg,night));
    at(ctx,geometry.hip[0],geometry.hip[1]+p.bob,p.angle,()=>{
      ctx.scale(1,p.squash);
      ctx.translate(-geometry.hip[0],-geometry.hip[1]);
      at(ctx,302,350,Math.sin(time*3)*.035+tailLift*.35,()=>image(ctx,'tail',-243,-18,265,168,night));
      if(mouthOpen>0){
        ctx.save();ctx.beginPath();ctx.rect(0,0,600,600);
        ctx.moveTo(448,157);ctx.lineTo(529,134);ctx.lineTo(464,178);ctx.closePath();
        ctx.clip('evenodd');image(ctx,'body',...geometry.body,night);ctx.restore();
        ctx.save();ctx.translate(448,157);ctx.rotate(Math.min(1,mouthOpen)*.28);ctx.translate(-448,-157);
        ctx.beginPath();ctx.moveTo(448,157);ctx.lineTo(529,134);ctx.lineTo(464,178);ctx.closePath();ctx.clip();
        image(ctx,'body',...geometry.body,night);ctx.restore();
      }else image(ctx,'body',...geometry.body,night);
      at(ctx,...geometry.shoulder,Math.sin(time*2+.6)*.025-p.air*.08,()=>image(ctx,'wing',geometry.wing[0]-geometry.shoulder[0],geometry.wing[1]-geometry.shoulder[1],geometry.wing[2],geometry.wing[3],night));
      if(scarf){at(ctx,385,224,Math.sin(time*3)*.035,()=>image(ctx,'scarf',-157,-23,255,199,night));}
      eye(ctx,mood,options.eyeTime??time,geometry.eye[0],geometry.eye[1],night);
      if(joints){marker(ctx,...geometry.shoulder,'wing');marker(ctx,...geometry.eye,'eye');marker(ctx,...geometry.mouth,'mouth');marker(ctx,...geometry.hip,'hip');}
    });
    if(joints){marker(ctx,...geometry.ground,'ground');legs.forEach((leg,i)=>{stroke(ctx,[leg.root,leg.knee,leg.ankle],1,'#efbc53');marker(ctx,...leg.root,'leg'+i);marker(ctx,...leg.knee,'');});}
    ctx.restore();
  }
  function face(ctx,mood,time) {
    ctx.save();ctx.translate(0,8);ctx.scale(.67,.67);
    image(ctx,'body',0,0,340,395,false);
    image(ctx,'wing',-70,190,310,198,false);
    eye(ctx,mood,time,219,100,false);
    ctx.restore();
  }
  window.CrowRig={load,draw,worldPoint,face,geometry,files,images,poseAt,legsAt,bodyPoint,get ready(){return ready;}};
})();
