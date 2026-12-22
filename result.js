// A series of illustrated Beijing postcards made from the player's actual scene.
(function(){
  'use strict';
  const width=1080, height=1440, inset=44;
  const artWidth=width-2*inset, artHeight=1120;
  const ink='#252b3d', paper='#fff2d8', red='#bb3722';
  const sans='"PingFang SC","Microsoft YaHei",sans-serif';
  const script=new URL(document.currentScript.src);
  const loading=Promise.all(['Cut','Brush','Note'].map(async name=>{
    const url=new URL('assets/type/'+name+'.woff2'+script.search,script);
    try {
      const face=new FontFace('Crow'+name,'url("'+url.href+'")');
      document.fonts.add(await face.load());
    }catch{ /* A missing font must never prevent local saving. */ }
  }));
  // Slow font requests should not block the result. Late loads still work on replay.
  const ready=Promise.race([loading,new Promise(resolve=>setTimeout(resolve,4000))]);

  function surface(w,h){
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    return canvas;
  }

  // Keep only the print area. Crops reserve headroom for the title.
  const crops={
    peek:[186,418,715],recoil:[64,126,946],hat:[64,126,946],
    metro:[34,232,1030],owl:[8,284,998],car:[367,558,708],
    roost:[82,243,920],eave:[30,242,1020],window:[72,661,596],
    'hutong-mail':[165,550,692],ring:[155,219,910],basket:[428,612,652],
    sun:[676,381,404],guide:[39,321,1041],nap:[81,183,531]
  };
  function capture(source,key,facts){
    const shot=key==='roost'&&['window','eave'].includes(facts.roost)?facts.roost:key;
    const [x,y,w]=crops[shot],canvas=surface(artWidth,artHeight);
    canvas.getContext('2d').drawImage(source,x,y,w,w*artHeight/artWidth,0,0,artWidth,artHeight);
    return {canvas,shot,facts:{...facts}};
  }

  function copy(result){
    return {title:result.title,note:result.bird.note};
  }

  function sparkle(g,x,y,r,color){
    g.save();g.translate(x,y);g.rotate(.21);g.scale(r,r);
    g.fillStyle=color;
    g.fill(new Path2D('M0 -1.4 Q.08 -.13 1 0 Q.12 .12 0 1.4 Q-.1 .15 -1 0 Q-.12 -.1 0 -1.4'));
    g.restore();
  }
  function marks(g,x,y,angle,color){
    g.save();g.translate(x,y);g.rotate(angle);g.fillStyle=color;
    g.fill(new Path2D('M0 0 L-53 -33 L-46 -46 L7 -9 Z M17 -14 L6 -64 L20 -65 L26 -15 Z M-7 16 L-46 13 L-43 1 L-4 7 Z'));
    g.restore();
  }

  // Day and night share the same brush lettering, with a red pen accent on the daytime pun.
  const emphasis={peek:'你',recoil:'你',hat:'你',metro:'常',owl:'你',car:'盗',ring:'盗',basket:'贵',guide:'爷',sun:'云',nap:'云'};
  function brushTitle(g,title,shot,night){
    const size=Math.min(193,Math.floor(915/title.length));
    g.save();
    g.translate(538,night?197:shot==='owl'?161:182);g.rotate(-.04);
    g.textAlign='center';g.lineJoin='round';
    for(let i=0;i<title.length;i++){
      const big=i===0||i===title.length-1;
      g.save();
      g.translate((i-(title.length-1)*.5)*size*1.04,[0,14,0,-4,-9,5][i%6]);
      g.rotate(.55*[-.11,.03,-.015,.11,-.06,.02][i%6]);
      g.font=size*(big?1.12:.935)+'px CrowBrush,'+sans;
      const c=title[i],metrics=g.measureText(c);
      const y=(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2;
      if(night){
        g.strokeStyle='#201e3085';g.lineWidth=6;g.strokeText(c,0,y);
      }
      g.fillStyle=g.strokeStyle=night?'#ffedbd':ink;
      g.lineWidth=1.8;g.strokeText(c,0,y);g.fillText(c,0,y);
      if(c===emphasis[shot]){
        g.translate(0,y+metrics.actualBoundingBoxDescent+20);
        g.scale(size/190,size/190);
        g.fillStyle='#bd412c';
        g.fill(new Path2D('M-89 10 Q-53 1 43 -5 Q95 -7 93 -3 Q57 0 21 5 T-83 17 Q-96 16 -89 10'));
      }
      g.restore();
    }
    g.restore();
    if(night){
      sparkle(g,88,130,21,'#ffeab4');sparkle(g,969,304,23,'#ffeab4');
      sparkle(g,1004,262,8,'#ffeab4');
    }
    if(shot==='peek')marks(g,398,596,-.25,'#ffe8a5');
    if(shot==='car')marks(g,432,690,-.2,'#fff2be');
  }

  function paperEdge(g){
    g.beginPath();g.moveTo(0,height);
    for(let x=0;x<width+8;x+=8){
      const y=1146-x*.009+Math.sin(x*.18)*2+Math.sin(x*1.24)*2+Math.sin(x*.037)*3+Math.cos(x*.077)*2;
      g.lineTo(x,y);
    }
    g.lineTo(width,height);g.closePath();
    g.fillStyle=paper;g.fill();
  }

  function postmark(g,name,night){
    const date=new Intl.DateTimeFormat('zh-CN',{
      timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'
    }).format(new Date()).replaceAll('/','.');
    g.save();g.translate(899,1160);g.rotate(-.17);
    g.fillStyle=night?'#252839':paper;g.beginPath();g.arc(0,0,124,0,Math.PI*2);g.fill();
    g.strokeStyle=g.fillStyle=night?'#ffe4ae':red;
    for(const r of [114,105]){
      g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.lineWidth=r===114?6:2.5;g.stroke();
    }
    g.fillRect(-103,-22,206,58);
    g.save();g.fillStyle=night?ink:paper;
    g.textAlign='center';g.textBaseline='middle';
    g.font=(name.length>4?37:44)+'px CrowCut,'+sans;g.fillText(name,0,11,186);
    g.restore();
    g.textAlign='center';g.font='bold 23px monospace';g.fillText(date,0,70);
    g.fill(new Path2D('M-5 -36 Q-3 -68 -2 -93 Q3 -100 4 -88 L6 -36 Q1 -31 -5 -36 M0 -42 Q-20 -48 -35 -73 Q-38 -82 -28 -76 L4 -49 M0 -45 Q25 -50 36 -73 Q37 -83 28 -75 L-4 -50'));
    sparkle(g,-57,-51,8,g.fillStyle);sparkle(g,55,-51,8,g.fillStyle);
    g.restore();
  }

  function render(result,highlight,preview){
    const canvas=surface(width,height),g=canvas.getContext('2d');
    const {shot}=highlight,night=result.highlightKey==='roost'||shot==='hutong-mail';
    const {title,note}=copy(result,shot);
    g.fillStyle=paper;g.fillRect(0,0,width,height);
    g.drawImage(highlight.canvas,inset,inset);
    // Title accents use the scene's original 1080-pixel coordinate system.
    g.save();
    g.translate(inset,inset);g.scale(artWidth/width,artWidth/width);
    const wash=g.createLinearGradient(0,0,0,500);
    wash.addColorStop(0,night?'#111728ba':'#fff2dcac');
    if(!night&&['recoil','hat','owl','metro','basket','sun','ring','nap'].includes(shot))wash.addColorStop(.37,'#fff4e0af');
    wash.addColorStop(1,night?'#11172800':'#fff2dc00');
    g.fillStyle=wash;g.fillRect(0,0,width,500);
    brushTitle(g,title,shot,night);
    g.restore();

    paperEdge(g);
    g.strokeStyle='#85693b90';g.lineWidth=2;
    g.strokeRect(19,19,width-38,height-38);
    g.save();g.translate(52,1267);g.rotate(-.023);
    g.fillStyle=ink;
    const cut=note.includes('」「')?note.indexOf('」「')+1:note.search(/[，。]/)+1;
    const lines=note.length>12&&cut?[note.slice(0,cut),note.slice(cut)]:[note];
    g.font=Math.min(lines.length>1?73:89,735/Math.max(...lines.map(line=>line.length)))+'px CrowNote,'+sans;
    lines.forEach((line,i)=>g.fillText(line,0,lines.length===1?0:i*74-46,730));
    g.restore();
    g.fillStyle=ink;
    g.font='49px CrowCut,'+sans;g.fillText('你是北京的一只乌鸦',55,1378);
    g.textAlign='right';g.font='500 37px '+sans;
    g.fillText('小红书 @CRocodile7',1023,1375);

    if(preview){
      const top=1000,h=320,back=surface(width,h),seal=surface(width,h);
      back.getContext('2d').drawImage(canvas,0,-top);
      const sg=seal.getContext('2d');sg.translate(0,-top);postmark(sg,result.bird.stamp,night);
      preview.style.top=100*top/height+'%';preview.replaceChildren(back,seal);
    }
    postmark(g,result.bird.stamp,night);
    return canvas.toDataURL('image/png');
  }
  window.DemoV2Result={capture,copy,ready,render};
})();
