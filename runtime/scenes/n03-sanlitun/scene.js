// The storyboard and the game use the same street, cast and beak anchors.
(() => {
  'use strict';
  const root = new URL('.', document.currentScript.src);
  const version = new URL(document.currentScript.src).search;
  const game = document.currentScript.hasAttribute('data-game');
  const images = {};
  const other = 2;
  const pedestrians = [
    // Name, horizontal center, baseline, height, facing reflected, opacity.
    ['beanie', 500, 1064, 113, false, .78],
    ['shearling', 387, 1091, 194, true, .94],
    ['camera', 600, 1112, 220, false, .96],
    ['ribbon', 756, 1114, 246, true, .98],
    ['crimson', 211, 1142, 310, false, 1]
  ];
  const width = 1080, height = 1920;
  const views = ['find','tug','pull','slip','call','offer','assist','answer','echo'];
  const street = document.createElement('canvas');
  street.width=width; street.height=height;
  let stage = street.cloneNode(), ctx = stage.getContext('2d');
  const g = street.getContext('2d');
  let campus;
  const isCampus = view => ['offer','assist','answer','echo'].includes(view);
  async function load(id, path){
    const img = new Image();
    img.src = new URL(path, root).href + version;
    await img.decode(); images[id] = img;
  }
  function shadow(c,x,y,rx,ry,alpha=.2){
    c.save(); c.globalAlpha *= alpha;
    c.fillStyle = '#473348'; c.beginPath(); c.ellipse(x,y,rx,ry,0,0,2*Math.PI); c.fill(); c.restore();
  }
  async function init(){
    const files = ['tab',...pedestrians.map(p=>p[0])];
    await Promise.all([CrowRig.load().then(()=>OwlCompanions.init({cast:[OwlCompanions.variants[other]]})),load('plaza','background-v5.webp'),
      ...files.map(name=>load(name,'assets/'+name+'.webp'))]);
    const scale = Math.max(width/images.plaza.width, height/images.plaza.height);
    const w=scale*images.plaza.width;
    g.imageSmoothingQuality='high';
    g.drawImage(images.plaza,(width-w)/2,0,w,height);
    for (const [key,x,y,h,flip,opacity] of pedestrians) {
      const im = images[key], w = h*im.width/im.height;
      g.save(); g.globalAlpha=opacity; g.translate(x,y);
      g.scale(flip?-1:1,1);
      shadow(g,0,-1,w*.47,h*.017,.19);
      g.drawImage(im,-w/2,-h,w,h);
      g.restore();
    }
    if (game) return;
    if (location.protocol==='file:') {
      await Promise.all(views.filter(isCampus).map(v=>load(v,'previews/'+v+'.webp')));
    } else {
      campus=await CrowScenes.N02(stage);
    }
  }
  function mouth(bird){
    const [x,y] = CrowRig.worldPoint(bird);
    if(!bird.rival) return [x,y];
    const v = OwlCompanions.variants[other];
    return [bird.x + v.width*(x-bird.x), bird.y + v.height*(y-bird.y)];
  }
  function drawBird(bird){
    if(bird.rival) OwlCompanions.draw(ctx,other,bird,bird.mood);
    else CrowRig.draw(ctx,bird);
  }
  function sparkle(x,y,r){
    ctx.save(); ctx.translate(x,y); ctx.scale(r,r);
    ctx.fillStyle='#fffcdd'; ctx.strokeStyle='#d79b40'; ctx.lineWidth=.055;
    const s=new Path2D('M0 -1 Q.12 -.13 .75 0 Q.12 .14 0 1 Q-.12 .13 -.75 0 Q-.12 -.13 0 -1');
    ctx.stroke(s);ctx.fill(s);ctx.restore();
  }
  function tab(x,y,w,angle,glint=false,foreshorten=1){
    const h = w*images.tab.height/images.tab.width*foreshorten;
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    ctx.drawImage(images.tab,-w/2,-h/2,w,h);
    if(glint) sparkle(-.18*w,-.49*h,w*.175);
    ctx.restore();
    return {x,y,w,angle,h};
  }
  function carried(bird,w,angle,glint=false){
    const [mx,my] = mouth(bird);
    const sign = bird.facing==='right'?1:-1;
    return tab(mx+sign*w*.42*Math.cos(angle),my+sign*w*.42*Math.sin(angle),w,angle,glint);
  }
  function tabSpot([x,y,w,h]){
    return [x+w*.5,y+h*.51];
  }
  function bookTab(pose,depth=1,bounce=0){
    const [x,y]=tabSpot(pose);
    shadow(ctx,x,y+8,32*depth,5);
    return tab(x,y-23*bounce,65*depth,-.08+.38*bounce,depth>.9,.60+.25*bounce);
  }
  function pinchedTab(x,y,lift){
    const a=mix(-.08,-1.22,lift),w=mix(65,82,lift);
    return tab(x-.44*w*Math.cos(a),y-.44*w*Math.sin(a),w,a,true,mix(.60,1,lift));
  }
  function chase({branch,books},{heroWon,approach,escape=0,fall=0}){
    const t=approach,s=escape;
    const jolt=ease((t-.86)/.14);
    const leader={action:'fly',facing:'right',rival:!heroWon,time:t*1.25,scale:.47,
      x:mix(-175,438,t*(1.85-.85*t)),y:mix(550,676,t)+40*Math.sin(t*Math.PI)-35*jolt,
      tilt:-.14*jolt,mood:'happy-legacy'};
    const pursuer={...leader,rival:heroWon,scale:.435,mood:'angry',time:leader.time+.33,tilt:0,
      x:leader.x-mix(344,243,ease(t*1.16)),y:leader.y+86*ease((t-.3)/.5)-24*jolt};
    // Sample the last grip before the birds separate. The tab falls independently.
    const [mx,my]=mouth(leader),[bx,by]=tabSpot(books.lap);
    const a=1.16,reach=80*.42;
    let ring;
    if(s===0)ring=carried(leader,80,a,true);
    else if(fall<1){
      ring=tab(mix(mx+reach*Math.cos(a),bx,fall)+14*Math.sin(Math.PI*fall),
        mix(my+reach*Math.sin(a),by,fall*fall),mix(80,65,fall),mix(a,2*Math.PI-.08,fall),true,1-.4*fall**4);
    }
    if(s>0){
      const hero=heroWon?leader:pursuer,rival=heroWon?pursuer:leader;
      hero.x=mix(hero.x,branch.x,1-(1-s)**1.7);
      hero.y=mix(hero.y,branch.y,s)-38*Math.sin(s*Math.PI);
      hero.tilt*=1-s;hero.mood='confused';hero.time+=s;
      hero.scale=mix(hero.scale,branch.scale,s);
      if(s>.94)Object.assign(hero,branch,{action:'idle',tilt:0});
      rival.x=mix(rival.x,1320,s);rival.y=mix(rival.y,518,s)-123*Math.sin(s*Math.PI);
      rival.time+=s;rival.mood='confused';
    }
    drawBird(leader);drawBird(pursuer);
    return {leader,pursuer,ring};
  }
  function artist(view,frame){
    const fit = Math.min(1,frame/1035);
    const hero = {x:260,y:1490,scale:.765*fit,time:.25,facing:'right',action:'idle',mood:'mischievous',bow:.35};
    const rival = {x:794,y:1490,scale:.713*fit,time:.6,facing:'left',action:'idle',rival:true,bow:.248};
    if(view==='find'){
      Object.assign(hero,{x:315,bow:.64,mood:'happy-bright',scale:.773*fit});
    } else if(view==='tug'){
      // Place the tips just inside the metal, not in either hole.
      hero.x += 489-mouth(hero)[0];
      rival.x += 591-mouth(rival)[0];
    } else if(['pull','slip','call'].includes(view)){
      const won=view==='pull';
      Object.assign(hero,{x:332,bow:won?-.12:.23,mood:won?'happy-legacy':'angry'});
      Object.assign(rival,{x:744,bow:won?.23:-.12,mood:won?'angry':'happy-legacy'});
    }
    return {hero,rival};
  }
  // Match both beak tips to the ends before lifting, even on a narrow crop.
  const clamp=t=>Math.min(1,Math.max(0,t));
  const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
  const mix=(a,b,t)=>a+(b-a)*t;
  function streetFrame({view,u,route},frame,time){
    ctx.drawImage(street,0,0);
    const {hero,rival}=artist('tug',frame);
    hero.time=time;rival.time=time+.35;
    const pin=(b,x)=>{b.x+=x-mouth(b)[0];};
    function grip(lift,tension=0){
      for(const b of [hero,rival]){
        const end=b===hero?489:591;
        b.bow=mix(1.08,b.bow,lift);
        pin(b,end+tension);
      }
    }
    let showRival=true;
    if(view==='land'||view==='reach'){
      const reach=view==='reach'?ease(u):0;
      const found=artist('find',frame).hero;
      grip(0);
      hero.x=mix(found.x,hero.x,reach);
      hero.bow=mix(found.bow,hero.bow,reach);
      hero.mood='happy-bright';
      if(view==='land'){
        const t=ease(u/.8);
        hero.x=mix(-185,found.x,t);hero.y=mix(788,1490,t);
        hero.action=t<1?'fly':'idle';
        hero.bow*=ease((u-.8)/.2);
        showRival=false;
        sparkle(236,529,33*Math.sin(Math.PI*u));
      }else{
        const rush=ease((u-.23)/.77);
        rival.x=mix(1290,rival.x,rush);
        rival.y-=145*(1-rush);
      }
      shadow(ctx,540,1467,62,9,.27);
      tab(540,1454,122,-.16*(1-reach),true,.57);
    }else if(view==='lift'||view==='tug'||view==='strain'){
      const lift=view==='lift'?ease(u):1;
      const shift=view==='strain'?(route==='pull'?-1:1)*24*ease(u):9*Math.sin(time*5)*lift;
      grip(lift,shift);
      const a=mouth(hero),b=mouth(rival);
      tab((a[0]+b[0])/2,(a[1]+b[1])/2,122,Math.atan2(b[1]-a[1],b[0]-a[0]),true,mix(.57,1,lift));
    }else{
      const heroWon=route==='pull',kick=view==='recoil'?ease(u):1;
      const end=artist(route,frame);
      grip(1,heroWon?-24:24);
      for(const [bird,target] of [[hero,end.hero],[rival,end.rival]]){
        bird.x=mix(bird.x,target.x,kick);
        bird.bow=mix(bird.bow,target.bow,kick);
        if(kick>.84){
          bird.mood=target.mood;
          bird.eyeTime=.4;
        }
      }
      if(heroWon){
        hero.x-=100*Math.sin(Math.PI*kick);
        hero.y-=75*Math.sin(Math.PI*kick);
        hero.tilt=-.28*Math.sin(Math.PI*kick);
        rival.mouthOpen=Math.sin(Math.PI*kick);
      }else if(route==='slip'){
        // Rotate around the body, keeping the beak and the tab on the same arc.
        const angle=2*Math.PI*kick,arm=rival.scale*184;
        rival.tilt=angle;
        rival.x-=arm*Math.sin(angle);
        rival.y-=arm*(1-Math.cos(angle))+145*Math.sin(Math.PI*kick);
        hero.tilt=.12*Math.sin(Math.PI*kick);
      }else{
        hero.mouthOpen=Math.sin(Math.PI*Math.min(1,kick*1.32));
        hero.bow-=.23*hero.mouthOpen;
        rival.tilt=.10*Math.sin(Math.PI*kick);
      }
      if(view==='leave'){
        function exit(bird,delay,altitude){
          const fly=clamp((u-delay)/(1-delay));
          if(fly===0)return;
          bird.action='fly';bird.facing='right';bird.tilt=0;
          bird.x=mix(bird.x,1320,fly*fly);
          bird.y=mix(1490,altitude,1-(1-fly)**2);
          bird.scale*=1-.26*fly;
        }
        exit(heroWon?hero:rival,0,660);
        exit(heroWon?rival:hero,heroWon?.61:.24,920);
      }
      const holder=heroWon?hero:rival;
      let angle=(heroWon?1.06:-1.07)*ease(kick*2.5);
      if(route==='slip')angle+=rival.tilt;
      if(holder.action==='fly')angle=1.16;
      carried(holder,mix(122,111,kick)*holder.scale/(heroWon?end.hero.scale:end.rival.scale),angle,true);
    }
    for(const bird of showRival?[hero,rival]:[hero]){
      const strength=clamp(1-(1490-bird.y)/395);
      shadow(ctx,bird.x,1490,bird.scale*136,12,.2*strength);
    }
    if(showRival)drawBird(rival);
    drawBird(hero);
    return hero;
  }
  function plaza(view,frame){
    ctx.drawImage(street,0,0);
    const {hero,rival} = artist(view,frame);
    if(view==='street') return {};
    const a=mouth(hero), b=mouth(rival);
    let ring;
    if(view==='find'){
      shadow(ctx,587,1467,63,9,.3);
      ring=tab(588,1454,122,-.2,true,.57);
    } else if(view==='tug') {
      ring=tab(540,(a[1]+b[1])/2,122,Math.atan2(b[1]-a[1],b[0]-a[0]),true);
    } else {
      ring=view==='pull'?carried(hero,111,1.06,true):carried(rival,111,-1.07,true);
    }
    shadow(ctx,hero.x-15,1490,hero.scale*135,13);
    if(view!=='find') shadow(ctx,rival.x+12,1490,rival.scale*140,13);
    drawBird(hero);
    if(view!=='find') drawBird(rival);
    return {hero,heroBeak:a,rival:view==='find'?null:rival,rivalBeak:view==='find'?null:b,ring};
  }
  function couple(view){
    if(!campus){ ctx.drawImage(images[view],0,0);return {}; }
    if(view==='offer'||view==='assist'){
      campus.render({view:'opening',closeness:12,showCrow:false,ui:false});
      return chase(campus.anchors,{heroWon:view==='offer',approach:1});
    }
    let ring;
    campus.render({view:view==='answer'?'show':'speak',ui:false,bird:{...campus.anchors.branch,mood:'confused'},
      onPinch:(...args)=>{ring=pinchedTab(...args);}});
    return {ring};
  }
  function draw(view,frame=width){
    ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingQuality='high';
    const layout = isCampus(view)?couple(view):plaza(view,frame);
    return {stage,layout};
  }
  if(game){
    window.CrowScenes=window.CrowScenes||{};
    window.CrowScenes.N03=async canvas=>{
      stage=canvas;ctx=stage.getContext('2d');
      await init();
      return {images,street,streetFrame,chase,bookTab,pinchedTab,carried,tab};
    };
  }else window.Sanlitun={init,draw,images,views,street,pedestrians,isCampus};
})();
