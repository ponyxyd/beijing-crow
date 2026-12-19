// Scene-local cast derived from the approved paper rig; protagonist assets stay untouched.
(function () {
  'use strict';
  const assetRoot=new URL('assets/companions/',document.currentScript.src).href;
  const assetVersion=new URL(document.currentScript.src).search;
  const variants = [
    { id: 'round', label: '圆胖 · 短毛', width: 1.28, height: .86,
      body: [38, 33, 30], feather: [55, 48, 39], mood: 'cute',
      crown: 'M94 110 Q105 77 153 59 Q186 45 218 49 Q277 50 303 88 L305 120 L110 128 Z' },
    { id: 'slim', label: '瘦长 · 竖毛', width: .74, height: 1.18,
      body: [25, 35, 45], feather: [37, 53, 67], mood: 'normal',
      crown: 'M98 110 Q119 78 172 66 L161 0 Q194 13 211 57 Q275 52 304 89 L305 120 L110 128 Z' },
    { id: 'ruffled', label: '蓬毛 · 三撮', width: 1.01, height: 1.01,
      body: [26, 25, 27], feather: [42, 40, 45], mood: 'unimpressed',
      crown: 'M80 111 L123 76 L80 37 L151 59 L153 1 L199 45 L250 11 L241 62 Q281 62 304 89 L305 120 L110 128 Z' }
  ];
  const skins = new Map(), contexts = new WeakMap();
  const keys = ['body', 'flightBody', 'wing', 'tail', 'flightTail', 'flightUp', 'flightDown'];

  function recolor(source, color) {
    const c = document.createElement('canvas'); c.width = source.width; c.height = source.height;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(source, 0, 0);
    const p = g.getImageData(0, 0, c.width, c.height), d = p.data;
    // Keep the original paper grain and alpha; change the pigment, never eyes or talons.
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]) {
      const grain = (.2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2] - 57) * .8;
      for (let j = 0; j < 3; j++) d[i + j] = Math.max(0, Math.min(255, color[j] + grain));
    }
    g.putImageData(p, 0, 0); return c;
  }

  function crown(c, path, flight) {
    const g = c.getContext('2d'), paper = document.createElement('canvas');
    paper.width = paper.height = 64;
    paper.getContext('2d').drawImage(c, flight ? 350 : 140, 170, 64, 64, 0, 0, 64, 64);
    g.save(); g.globalCompositeOperation = 'destination-out';
    g.fillRect(0, 0, flight ? 584 : 320, flight ? 86 : 78); g.restore();
    g.save(); if (flight) { g.translate(245, 0); g.scale(1.10, 1.10); }
    g.fillStyle = g.createPattern(paper, 'repeat'); g.fill(new Path2D(path)); g.restore();
  }

  async function init({ rebuild = false, cast = variants } = {}) {
    await Promise.all(cast.map(async v => {
      if (!rebuild && skins.has(v.id)) return;
      const entries = await Promise.all(keys.map(async key => {
        let part;
        if (rebuild) {
          part = recolor(CrowRig.images[key], key === 'body' || key === 'flightBody' ? v.body : v.feather);
          if (key === 'body' || key === 'flightBody') crown(part, v.crown, key === 'flightBody');
        } else {
          part = new Image(); part.src = assetRoot + v.id + '/' + key + '.webp' + assetVersion;
          await part.decode();
        }
        return [CrowRig.images[key], part];
      }));
      skins.set(v.id, new Map(entries));
    }));
  }

  function draw(ctx, index, options, mood = variants[index].mood) {
    const v = variants[index], skin = skins.get(v.id);
    let proxies = contexts.get(ctx);
    if (!proxies) { proxies = new Map(); contexts.set(ctx, proxies); }
    if (!proxies.has(v.id)) proxies.set(v.id, new Proxy(ctx, {
      get(target, key) {
        if (key === 'drawImage') return (im, ...args) => target.drawImage(skin.get(im) || im, ...args);
        const value = Reflect.get(target, key, target);
        return typeof value === 'function' ? value.bind(target) : value;
      },
      set(target, key, value) { target[key] = value; return true; }
    }));
    ctx.save(); ctx.translate(options.x, options.y); ctx.scale(v.width, v.height);
    CrowRig.draw(proxies.get(v.id), { ...options, x: 0, y: 0, mood }); ctx.restore();
  }

  function board() {
    const c = document.createElement('canvas'); c.width = 1600; c.height = 1080;
    const g = c.getContext('2d'); g.fillStyle = '#eae5d9'; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#3c5148'; g.font = '32px "PingFang SC", sans-serif';
    g.fillText('主角 + 三只同伴 · 角色差异首稿', 32, 52);
    g.font = '21px "PingFang SC", sans-serif';
    g.fillText('同一纸片骨架 / 体型、顶毛、羽色不同 / 站立与飞行身份一致 / 待审阅', 32, 90);
    for (let i = 0; i < 4; i++) {
      const x = 200 + i * 400, v = variants[i - 1];
      g.fillStyle = '#f4f0e5'; g.beginPath(); g.roundRect(x - 184, 120, 368, 890, 20); g.fill();
      g.strokeStyle = '#b8bfae'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 150, 570); g.lineTo(x + 150, 570); g.stroke();
      const idle = { x, y: 568, scale: .66, facing: 'right', action: 'idle', time: .4, scarf: false };
      const fly = { x: x - 12, y: 867, scale: .62, facing: 'right', action: 'fly', time: .12, scarf: false };
      if (i === 0) { CrowRig.draw(g, idle); CrowRig.draw(g, fly); }
      else { draw(g, i - 1, idle); draw(g, i - 1, fly); }
      g.fillStyle = '#3c5148'; g.textAlign = 'center'; g.font = '27px "PingFang SC", sans-serif';
      g.fillText(i ? v.label : '主角 · 原样保留', x, 164);
      g.font = '20px "PingFang SC", sans-serif';
      g.fillText(['蓝灰翅尾 · 原顶毛', '宽身短颈 · 暖灰黑', '窄身高个 · 青灰黑', '三撮乱毛 · 墨黑'][i], x, 952);
    }
    g.textAlign = 'left'; g.font = '21px "PingFang SC", sans-serif';
    g.fillText('仅场景美术预览；主角 CrowRig 与共享角色素材未修改。', 32, 1050); return c;
  }
  window.OwlCompanions = { init, draw, board, variants, skins, keys };
})();
