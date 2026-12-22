// Wake on a twig. Cut on the first wing beat to the plaza below.
(function () {
  'use strict';
  const lookDownAt = .71, pawsInView = 1.09;
  const pullBackStart = 1.49, pullBackEnd = 1.97;
  const stepAt = 2.04, dropAt = 2.26, hangAt = 2.62;
  // Hold the camera and the dangling pose before the first wing beat.
  const flapAt = hangAt + .75, duration = flapAt + .18;
  const unit = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const smooth = u => u * u * (3 - 2 * u);
  const beat = (t, a, b) => smooth(unit(t, a, b));
  const mix = (a, b, u) => a + (b - a) * u;
  // Perch in the 941 × 1672 winter illustration, just inside the snow line.
  const branchX = 638, branchY = 927;
  const coverPose = new URLSearchParams(location.search).get('cover');
  let dawn;
  function load() {
    if (!dawn) {
      const image = new Image();
      image.src = 'runtime/scenes/opening/snowy-branch.webp';
      dawn = Promise.all([image.decode(), CrowRig.load()])
        .then(() => image)
        .catch(error => { dawn = null; throw error; });
    }
    return dawn;
  }
  function eyeOpening(t) {
    const wake = beat(t, 0, .32);
    const close = beat(t, .46, .60);
    const reopen = beat(t, .67, .95);
    return .018 + .982 * (wake - close + reopen);
  }

  function frame(t, ratio) {
    const fall = beat(t, dropAt, hangAt);
    const width = mix(376, 433, fall), height = width * ratio;
    return {x: mix(583, 494, fall) - width / 2, y: mix(313, 509, fall) - height, width, height};
  }

  function wakingFrame(t, ratio) {
    const down = beat(t, lookDownAt, pawsInView);
    const away = beat(t, pullBackStart, pullBackEnd);
    const side = frame(stepAt, ratio);
    const nearWidth = mix(238, 255, down);
    const nearBottom = mix(134, 193 + nearWidth * ratio * .16, down);
    const width = mix(nearWidth, side.width, away), height = width * ratio;
    return {
      x: mix(mix(649, 638, down) - nearWidth / 2, side.x, away),
      y: mix(nearBottom, side.y + side.height, away) - height, width, height
    };
  }

  const toes = [
    new Path2D('M -3 1 Q -8 -7 -15 -11 Q -19 -13 -19 -7'),
    new Path2D('M 0 1 Q -1 -8 -4 -16 Q -6 -20 -8 -15'),
    new Path2D('M 3 1 Q 9 -5 10 -13 Q 11 -17 7 -15')
  ];
  const talonTips = new Path2D(
    'M -21 -8 Q -22 -4 -17 -2 Q -19 -5 -17 -9 Z ' +
    'M -10 -17 Q -12 -13 -8 -9 Q -9 -13 -6 -16 Z ' +
    'M 8 -17 Q 4 -17 3 -12 Q 6 -15 9 -14 Z'
  );
  function grip(ctx, x, y, direction, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(direction, 1);
    ctx.fillStyle = '#291e185e';
    ctx.beginPath(); ctx.ellipse(-2, -5, 18, 6, .11, 0, 2 * Math.PI); ctx.fill();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#332823';
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(-15, 47); ctx.quadraticCurveTo(-10, 17, 0, 1); ctx.stroke();
    ctx.lineWidth = 5.5;
    toes.forEach(toe => ctx.stroke(toe));
    ctx.strokeStyle = '#705a49';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-1, 3); ctx.quadraticCurveTo(-3, -8, -5, -13); ctx.stroke();
    ctx.fillStyle = '#221d1e';
    ctx.fill(talonTips);
    ctx.restore();
  }

  function claws(ctx, crop, t) {
    const slipOut = beat(t, pullBackStart + .09, pullBackEnd - .12);
    const lookDown = beat(t, lookDownAt + .23, pawsInView);
    const show = lookDown * (1 - slipOut);
    if (show <= 0) return;
    ctx.save();
    ctx.globalAlpha = show;
    grip(ctx, 604, 204, 1, -.15);
    grip(ctx, 661, 214, -1, .21);
    const {x, y, width, height} = crop;
    ctx.translate(x + width / 2, y + height);
    const wing = CrowRig.images.wing;
    ctx.drawImage(wing, -width * .73, -height * .12, width * .69, height * .25);
    ctx.scale(-1, 1);
    ctx.drawImage(wing, -width * .72, -height * .105, width * .69, height * .23);
    ctx.restore();
  }

  function eyelids(ctx, crop, t) {
    const open = eyeOpening(t);
    if (open >= 1) return;
    const {x, y, width, height} = crop;
    ctx.fillStyle = '#171d25';
    ctx.beginPath(); ctx.rect(x, y, width, height);
    ctx.ellipse(x + width / 2, y + height * .51, width * .78, height * .65 * open, -.026, 0, Math.PI * 2);
    ctx.fill('evenodd');
  }

  function drawBird(ctx, age) {
    const reach = beat(age, stepAt, dropAt);
    const drop = unit(age, dropAt, hangAt);
    const kick = unit(age, flapAt, duration);
    // Let the crest clear the hanging leaf before the pause.
    const x = 600 - 56 * reach - 80 * drop;
    const y = 197 + 6 * reach * (1 - drop) + 262 * drop * drop;
    if (age < flapAt) {
      CrowRig.draw(ctx, {x, y, scale: .47, facing: 'left', action: 'idle', reach,
        tilt: -.10 * reach - .28 * drop, mood: drop ? 'confused' : age < pullBackEnd ? 'dozing' : 'normal', time: 0,
        eyeTime: 2.99 - .07 * beat(age, pullBackEnd, stepAt + .1)});
    } else {
      CrowRig.draw(ctx, {x: x - 97 * kick, y: y + 45 * kick, scale: .47,
        facing: 'left', action: 'fly', mood: 'confused', time: .02 + kick * .32});
    }
  }

  // The two poses use different silhouettes. Snow is drawn in their local coordinates.
  const sleepCrest = 'M -19 -309 Q -14 -316 2 -320 Q 5 -326 18 -326 L 24 -330 Q 39 -334 48 -330 Q 58 -329 60 -324';
  const sleepWing = 'M 92 -193 L 100 -197 Q 103 -201 113 -199 L 120 -200 Q 129 -200 133 -195';
  const sleepFrost = new Path2D(
    sleepCrest + ' L 48 -321 L 44 -319 L 25 -320 L 20 -317 L 6 -319 L 1 -316 Z ' +
    sleepWing + ' L 125 -193 L 118 -194 L 114 -191 Z'
  );
  const sleepLight = new Path2D(
    sleepCrest + ' L 46 -326 L 34 -324 L 21 -325 L 12 -322 L 3 -322 L 1 -319 Z ' +
    sleepWing + ' L 120 -197 L 108 -195 L 103 -196 Z'
  );
  const crest = 'M 306 45 Q 323 32 337 37 L 348 36 Q 354 35 361 41 Q 378 43 390 59';
  const shoulder = 'M 280 226 Q 288 218 304 218 L 312 215 Q 326 211 337 216 L 349 221';
  const frost = new Path2D(
    crest + ' L 364 52 L 356 54 L 345 49 L 341 51 L 327 45 Z ' +
    shoulder + ' L 325 222 L 309 225 L 305 223 Z'
  );
  const frostLight = new Path2D(
    crest + ' L 368 49 L 357 45 L 345 45 L 332 41 Z ' +
    shoulder + ' L 327 218 L 319 220 L 308 219 L 300 222 Z'
  );
  function coverBird(ctx, clock) {
    // Keep the silhouette about three fruit widths across in either pose.
    const curled = coverPose === 'sleep';
    const pose = curled
      ? {x: 578, y: 940, scale: .9, action: 'sleep', facing: 'left', time: clock}
      : {x: branchX, y: branchY, scale: .595, action: 'idle', facing: 'left', time: clock,
         tilt: -.09, mood: coverPose === 'stand' ? 'normal' : 'dozing',
         bow: coverPose === 'stand' ? .34 : .23 + .026 * Math.sin(clock * 1.65)};
    ctx.fillStyle = '#48274155';
    ctx.beginPath();
    ctx.ellipse(pose.x + (curled ? 20 : 0), pose.y + 2, curled ? 80 : 50, curled ? 6 : 4, -.09, 0, Math.PI * 2);
    ctx.fill();
    CrowRig.draw(ctx, pose);
    if (curled) {
      ctx.translate(pose.x, pose.y);
      ctx.scale(pose.scale, pose.scale);
      ctx.translate(0, -.8 * Math.sin(clock * 1.8));
    } else {
      // Follow the rig's hip pivot through the nod, including the mirrored facing.
      ctx.translate(...CrowRig.worldPoint(pose, 'hip'));
      ctx.rotate(pose.tilt - CrowRig.poseAt(clock, pose.action, pose.bow).angle);
      ctx.scale(-pose.scale, pose.scale);
      const [x, y] = CrowRig.geometry.hip;
      ctx.translate(-x, -y);
    }
    ctx.fillStyle = '#b2b0ca'; ctx.fill(curled ? sleepFrost : frost);
    ctx.fillStyle = '#ffebd0'; ctx.fill(curled ? sleepLight : frostLight);
  }

  function cover(ctx, display, ratio, bg, clock) {
    const w = bg.width, h = w * ratio;
    const top = (h - bg.height) * (h > bg.height ? .6 : .68);
    ctx.save();
    ctx.scale(display.width / w, display.height / h);
    ctx.drawImage(bg, 0, top);
    // Extend only the empty sky and lake. Preserve the gap between branch and skyline.
    if (top > 0) {
      ctx.drawImage(bg, 0, 0, w, 320, 0, 0, w, top + 320);
      ctx.drawImage(bg, 0, 1450, w, bg.height - 1450, 0, top + 1450, w, h - top - 1450);
    }
    ctx.translate(0, top);
    coverBird(ctx, clock);
    ctx.restore();
  }
  function draw(ctx, display, ratio, bg, age) {
    const crop = age < pullBackEnd ? wakingFrame(age, ratio) : frame(age, ratio);
    ctx.save();
    ctx.scale(display.width / crop.width, display.height / crop.height);
    ctx.translate(-crop.x, -crop.y);
    // The bird stands at (600, 197) in the wake-up camera.
    const scale = Math.max(.8, (197 - crop.y) / branchY);
    ctx.drawImage(bg, 600 - branchX * scale, 197 - branchY * scale, bg.width * scale, bg.height * scale);
    const light = 1 - beat(age, flapAt, duration);
    if (light > 0) {
      ctx.save();
      ctx.globalAlpha = light;
      const wash = ctx.createLinearGradient(0, crop.y, 0, crop.y + crop.height * .55);
      wash.addColorStop(0, '#ece2d1c9');
      wash.addColorStop(.55, '#fff0dac4');
      wash.addColorStop(1, '#ffdeaf00');
      ctx.fillStyle = wash;
      ctx.fillRect(crop.x, crop.y, crop.width, crop.height);
      ctx.restore();
    }
    const lookFromOutside = beat(age, pullBackStart + .19, pullBackEnd);
    if (lookFromOutside > 0) {
      ctx.save();
      ctx.globalAlpha = lookFromOutside;
      drawBird(ctx, age);
      ctx.restore();
    }
    claws(ctx, crop, age);
    eyelids(ctx, crop, age);
    ctx.restore();
  }
  window.CrowOpening = {
    load, cover, draw, flapAt, duration,
    eyesClosed: age => eyeOpening(age) < .98,
    reveal: age => beat(age, flapAt, duration),
    title: age => beat(age, pawsInView - .14, pawsInView + .10) * (1 - beat(age, pullBackEnd, dropAt + .02))
  };
})();
