// Isolated art fixtures. No game progression, state.facts or branch implementation.
(function(){
  'use strict';
  const root=new URL('.',document.currentScript.src).href;
  async function createScene(stage,preview=false){
  const ctx=stage.getContext('2d',{willReadFrequently:true}),images={};
  const treePath='M 714 -50 L 944 -50 L 900 420 L 870 730 L 858 1020 L 900 1420 L 962 1930 L 680 1930 L 690 1420 L 654 1120 L 658 840 L 700 420 Z';
  const branches=[['M750 908 Q550 870 180 918',64],['M720 1215 Q470 1160 155 1226',46],['M710 1465 Q410 1395 80 1454',34],['M837 1170 Q940 1175 1060 1090',48],['M865 730 Q970 690 1080 682',38],['M740 570 L430 390 L185 374',38],['M849 340 L1070 210',40]];
  const groupPositions=[{x:215,y:644,scale:.30},{x:585,y:610,scale:.31},{x:594,y:1056,scale:.255}];
  const anchors={canvas:[1080,1920],owl:{x:436,y:872},front:{x:303,y:1185,scale:.35},far:{x:162,y:1424,scale:.31},farCompanions:[{x:318,y:1423,scale:.26},{x:460,y:1419,scale:.26},{x:575,y:1418,scale:.26}],sun:{x:931,y:700,scale:.30},hide:[{x:929,y:297,scale:.30},{x:932,y:700,scale:.30},{x:865,y:1149,scale:.29}],retreat:{x:954,y:1103,scale:.27},choiceRects:[[64,1490,952,128],[64,1630,952,128],[64,1770,952,128]]};
  function layout(){ctx.fillStyle='#cddbe0';ctx.fillRect(0,0,1080,1920);ctx.fillStyle='#b7c3bc';ctx.fillRect(0,1520,1080,400);ctx.fillStyle='#d5c8ae';ctx.fillRect(0,1430,630,300);ctx.fillStyle='#78634f';ctx.fill(new Path2D(treePath));ctx.strokeStyle='#78634f';ctx.lineCap='round';for(const [p,w]of branches){ctx.lineWidth=w;ctx.stroke(new Path2D(p))}ctx.fillStyle='#ecd5a2';ctx.beginPath();ctx.ellipse(996,586,160,240,-.25,0,Math.PI*2);ctx.fill();ctx.fillStyle='#78634f';ctx.lineWidth=38;ctx.stroke(new Path2D(branches[4][0]));}
  let playerOverride=null,frameTime=0;
  function crow(p,{player=false,action='idle',facing='left',time=.4,mood='normal',oneFoot=false,companion=null}={}){if(player&&playerOverride?.hidden)return;if(player&&playerOverride){p={...p,...playerOverride};action=playerOverride.action||action;facing=playerOverride.facing||facing;}
    if(player){
      p={...p,scale:p.scale*1.45};
      if(action==='fly')time=frameTime;
    }
    ctx.save();if(oneFoot){ctx.beginPath();ctx.rect(0,0,1080,p.y-16);ctx.clip()}if(companion===null)CrowRig.draw(ctx,{...p,action,facing,time,mood,scarf:false});else OwlCompanions.draw(ctx,companion,{...p,action,facing,time,mood,scarf:false});ctx.restore();if(oneFoot){ctx.save();ctx.strokeStyle='#302319';ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(p.x+6,p.y-20);ctx.lineTo(p.x+7,p.y);ctx.lineTo(p.x-4,p.y+2);ctx.moveTo(p.x+7,p.y);ctx.lineTo(p.x+17,p.y+1);ctx.stroke();ctx.restore()}if(player&&preview){ctx.fillStyle='#d29a4e';ctx.beginPath();ctx.moveTo(p.x-7,p.y+26);ctx.lineTo(p.x+7,p.y+26);ctx.lineTo(p.x,p.y+16);ctx.fill();}}
  function listen(amount,bothEyes){
    // Borrow the eyes from the spread-wing pose, leaving the sleeping silhouette intact.
    const [x,y,w,h]=placements.closed,breath=Math.sin(frameTime*1.7)*2.5;
    ctx.save();ctx.translate(x,y-breath);ctx.scale(w/821,(h+breath)/1185);
    for(const [cx,cy,sx] of [[300,282,820],[525,267,982]]){
      if(cx>400&&!bothEyes)continue;
      ctx.save();ctx.translate(cx,cy);
      ctx.globalAlpha=Math.min(1,amount*2);
      ctx.beginPath();ctx.ellipse(0,0,cx<400?97:83,34+amount*50,0,0,Math.PI*2);ctx.clip();
      ctx.drawImage(images.open,sx-62,146,123,122,-96,-85,192,181);
      ctx.restore();
    }
    ctx.restore();
  }
  function owl(open=false,placeholder=false){if(placeholder||!images[open?'open':'closed']){ctx.fillStyle='#a68b61';ctx.beginPath();ctx.ellipse(436,760,95,132,0,0,Math.PI*2);ctx.fill();if(open){ctx.fillStyle='#a68b61';ctx.beginPath();ctx.ellipse(436,720,310,85,0,0,Math.PI*2);ctx.fill()}return}const p=open?placements.open:placements.closed;const breath=open?0:Math.sin(frameTime*1.7)*2.5;ctx.drawImage(images[open?'open':'closed'],p[0],p[1]-breath,p[2],p[3]+breath);}
  const placements={closed:[340,590,225.775,325.875],open:[99,604,671.84,323.38]};
  function mask(placeholder){if(placeholder||!images.trunk){ctx.fillStyle='#78634f';ctx.fill(new Path2D(treePath))}else ctx.drawImage(images.trunk,0,0);}
  function group(t=.3,pass=0){groupPositions.forEach((p,i)=>crow(i===2?{...p,x:p.x-290*pass,y:p.y-52*pass}:p,{action:'fly',facing:i?'left':'right',time:t+i*.23,companion:i}));}
  const captions={group:['一群，都在。',['一起冲过去','站远一点看','去别处晒太阳']],alone:['……',['赶紧撤过去','先站住别动']],reveal:['说好一起的呢。',['赶紧撤过去','先站住别动']],retreat:['再挤一点。',['离开这根枝']],far:['这儿，也满了。',['去别处']],sun:['它们扑腾，你晒肚皮。',['再晒一会儿']],hold:['它又闭上眼了。',['飞去别处']],layout:['树上舞台 · 构图检查',['一起冲过去','站远一点看','去别处晒太阳']]};
  function ui(view){const wash=ctx.createLinearGradient(0,0,0,290);wash.addColorStop(0,'#e6eae3e8');wash.addColorStop(.75,'#e6eae3b8');wash.addColorStop(1,'#e6eae300');ctx.fillStyle=wash;ctx.fillRect(0,0,1080,290);const [title,choices]=captions[view]||captions.group;ctx.fillStyle='#53685e';ctx.font='500 27px "PingFang SC",sans-serif';ctx.fillText('北京 · 初冬校园',64,96);ctx.fillStyle='#394b43';ctx.font='500 54px "Songti SC",serif';ctx.fillText(title,64,177);ctx.fillStyle='#66746a';ctx.font='25px "PingFang SC",sans-serif';ctx.fillText('场景美术首稿 · 待审阅',64,238);const top=choices.length===3?1490:choices.length===2?1630:1770;choices.forEach((text,i)=>{const y=top+i*140;ctx.fillStyle=i===0?'#526956':'#f7f1e6ee';ctx.beginPath();ctx.roundRect(64,y,952,128,22);ctx.fill();ctx.fillStyle=i===0?'#fff7e4':'#4b5e50';ctx.font='500 41px "PingFang SC",sans-serif';ctx.fillText(text,103,y+80);ctx.fillText('›',950,y+80)});}
  function render({view='group',ui:showUI=true,placeholder=false,time=.3,escape=null,player=null,escapeTo='hide',zoom=null,hiding=false,toSun=0,lightX=anchors.sun.x,peek=0,bothEyes=false}={}){frameTime=time;playerOverride=player;if(ctx.reset)ctx.reset();else stage.width=stage.width;if(view==='cast'){ctx.fillStyle='#eae5d9';ctx.fillRect(0,0,1080,1920);ctx.drawImage(OwlCompanions.board(),0,440,1080,729);return}const rough=placeholder||view==='layout'||!images.background;const background=()=>{if(rough)layout();else ctx.drawImage(images.background,0,0,1080,1920)};if(view==='background'){background();return;}
    // Close crop excludes the actual rear birds; reveal pulls back on the same complete space.
    ctx.save();if(zoom!==null){ctx.translate(0,-282*zoom);ctx.scale(1+.30*zoom,1+.30*zoom)}else if(view==='alone'){ctx.translate(0,-282);ctx.scale(1.30,1.30)}background();
    if(escape!==null){
      const destinations=escapeTo==='far'?anchors.farCompanions:anchors.hide;
      groupPositions.forEach((from,i)=>{
        const to=destinations[i],p=Math.max(0,Math.min(1,(escape-i*.16)/.68));
        const facing=p<=0?(i?'left':'right'):p>=1?(escapeTo==='far'&&i%2?'right':'left'):to.x<from.x?'left':'right';
        crow({...to,x:from.x+(to.x-from.x)*p,y:from.y+(to.y-from.y)*p-Math.sin(p*Math.PI)*95},
          {action:p>=1?'idle':'fly',time:p>=1?.4+i*.13:time+i*.23,facing,companion:i});
      });
      mask(rough);
      owl(true,rough);crow(anchors.front,{player:true,facing:'right',mood:'confused'});
    }else{
      if(['alone','reveal','retreat','hold'].includes(view)){
        anchors.hide.forEach((p,i)=>{
          const room=view==='retreat'&&i===2?Math.min(1,Math.max(0,((player?.x??954)-542)/250)):0;
          crow({...p,x:p.x-77*room-(view==='reveal'?120*peek:0)},{facing:'left',time:.4+i*.13,companion:i});
        });
        if(view==='retreat'&&hiding)crow(anchors.retreat,{player:true,facing:'left',mood:'confused'});
        mask(rough);
        if(view==='retreat'&&!hiding)crow(anchors.retreat,{player:true,facing:'left',mood:'confused'});
      }
    owl(['alone','reveal','retreat','far'].includes(view),rough);
    if(view==='group'&&peek>0&&!rough)listen(peek,bothEyes);
    if(['group','layout'].includes(view)){group(time,Math.min(1,toSun*2.7));crow(anchors.front,{player:true,facing:'right',mood:'mischievous'});}
    if(['alone','reveal','hold'].includes(view))crow(anchors.front,{player:true,facing:'right',mood:'confused'});
    if(view==='far'){crow(anchors.far,{player:true,facing:'right',mood:'confused'});anchors.farCompanions.forEach((p,i)=>crow(p,{facing:i%2?'right':'left',time:i*.3,companion:i}));}
    if(view==='sun'){
      group(time,1);
      const x=lightX;
      ctx.save();ctx.translate(x,599);ctx.rotate(.34);ctx.scale(1,1.68);
      const light=ctx.createRadialGradient(0,0,33,0,0,117);
      light.addColorStop(0,'#ffe397d6');light.addColorStop(.7,'#ffdf9875');light.addColorStop(1,'#ffe0a100');
      ctx.fillStyle=light;ctx.fillRect(-120,-120,240,240);ctx.restore();
      // Open the eyes to follow the moving patch, then relax into a closed smile.
      const inLight=Math.abs(x-(player?.x??anchors.sun.x))<16;
      crow(anchors.sun,{player:true,facing:'left',mood:inLight?'happy-legacy':'happy-soft',time});
    }
    }
    ctx.restore();if(showUI)ui(view);
  }
  let animation;function play(){cancelAnimationFrame(animation);const start=performance.now();function tick(now){const t=(now-start)/1000;if(t<1)render({view:'group',time:t});else if(t<1.7)render({view:'alone',time:t,escape:(t-1)/.5});else if(t<2.5)render({view:'alone'});else if(t<3.8)render({view:'reveal'});else render({view:'retreat'});if(t<4.5)animation=requestAnimationFrame(tick)}animation=requestAnimationFrame(tick);}
  async function init(){await Promise.all([CrowRig.load().then(()=>OwlCompanions.init({rebuild:new URLSearchParams(location.search).has('prepare-cast')})),...Object.entries({background:'background-v1.webp',closed:'assets/owl-closed.webp',open:'assets/owl-open.webp',trunk:'assets/trunk-occluder.webp'}).map(async([name,file])=>{const im=new Image();im.src=root+file;try{await im.decode();images[name]=im}catch{if(!new URLSearchParams(location.search).has('layout'))throw Error('Missing local art asset: '+file)}})]);if(!preview)return {ready:true,render,images,anchors,placements,treePath,branches,play};window.OwlScene={ready:true,render,images,anchors,placements,treePath,branches,play};render({view:new URLSearchParams(location.search).has('layout')?'layout':'group'});document.querySelector('#view').onchange=e=>{cancelAnimationFrame(animation);render({view:e.target.value})};document.querySelector('#play').onclick=play;document.querySelector('#save').onclick=()=>{const a=document.createElement('a');a.href=stage.toDataURL();a.download='e04-'+document.querySelector('#view').value+'.webp';a.click()};}return init();
  }
  window.CrowScenes=window.CrowScenes||{};
  window.CrowScenes.E04=createScene;
  if(!document.currentScript.hasAttribute('data-game'))createScene(document.querySelector('#stage'),true);
})();
