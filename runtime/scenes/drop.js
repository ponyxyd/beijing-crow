// Shared paper-cut drop and contact marks for both scene previews and the game.
(function(){
  'use strict';
  const dropBody=new Path2D('M -17 4 Q -19 -2 -11 -5 Q -8 -12 -2 -10 Q 4 -9 5 -5 Q 12 -6 17 1 Q 20 7 10 10 L -7 11 Q -14 9 -17 4 Z');
  const dropFacet=new Path2D('M -14 0 Q -11 -5 -6 -5 Q -4 -9 0 -8 L 4 -3 L -2 2 L -10 3 Z');
  const stainBody=new Path2D('M -34 4 Q -38 1 -26 -3 L -14 -5 Q -8 -11 2 -8 L 12 -5 Q 25 -6 34 0 Q 37 4 26 6 Q 15 12 3 8 L -15 10 Q -26 8 -34 4 Z');
  const stainFacet=new Path2D('M -26 2 Q -23 -1 -13 -2 L -5 -6 L 10 -4 Q 18 -2 13 1 L 2 2 L -13 5 Z');
  function position({start,end},progress){
    const u=Math.max(0,Math.min(1,progress));
    const distance=.24*u+.76*u*u;
    return [start[0]+(end[0]-start[0])*distance,start[1]+(end[1]-start[1])*distance];
  }
  function fall(ctx,path,progress){
    ctx.save();
    ctx.translate(...position(path,progress));
    ctx.rotate(-.12+.3*progress);
    ctx.scale(path.scale??1,path.scale??1);
    ctx.fillStyle='#8c7152';ctx.fill(dropBody);
    ctx.fillStyle='#fff4ce';ctx.fill(dropFacet);
    ctx.restore();
  }
  function stain(ctx,x,y,scale=1){
    ctx.save();
    ctx.translate(x,y);ctx.scale(scale,scale);
    ctx.fillStyle='#796148';ctx.fill(stainBody);
    ctx.fillStyle='#ffedbe';ctx.fill(stainFacet);
    ctx.fillStyle='#ffedbe';
    ctx.beginPath();ctx.ellipse(-31,-7,4,2.3,-.2,0,2*Math.PI);ctx.fill();
    ctx.beginPath();ctx.ellipse(32,7,3,2,0,0,2*Math.PI);ctx.fill();
    ctx.restore();
  }
  function preview(){
    const canvas=document.createElement('canvas');
    canvas.width=80;canvas.height=24;
    stain(canvas.getContext('2d'),40,12);
    return canvas;
  }
  window.CrowDrop={position,fall,stain,preview};
})();
