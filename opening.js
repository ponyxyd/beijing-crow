// Wake on a twig. Cut on the first wing beat to the plaza below.
(function () {
  'use strict';
  const lookDownAt = .71, pawsInView = 1.09;
  const pullBackStart = 1.49, pullBackEnd = 1.97;
  const stepAt = 2.04, dropAt = 2.26, flapAt = 2.62, duration = 2.80;
  const unit = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const smooth = u => u * u * (3 - 2 * u);
  const beat = (t, a, b) => smooth(unit(t, a, b));
  const mix = (a, b, u) => a + (b - a) * u;
  function eyeOpening(t) {
    const wake = beat(t, 0, .32);
    const close = beat(t, .46, .60);
    const reopen = beat(t, .67, .95);
    return .018 + .982 * (wake - close + reopen);
  }

  function frame(t, ratio) {
    const fall = beat(t, dropAt, flapAt);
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
    const drop = unit(age, dropAt, flapAt);
    const kick = unit(age, flapAt, duration);
    const x = 600 - 56 * reach - 107 * drop;
    const y = 197 + 231 * drop * drop;
    if (age < flapAt) {
      CrowRig.draw(ctx, {x, y, scale: .47, facing: 'left', action: 'idle', reach,
        tilt: -.10 * reach - .28 * drop, mood: drop ? 'confused' : 'normal', time: 0,
        eyeTime: 3.02 - .1 * beat(age, pullBackEnd, stepAt + .1)});
    } else {
      CrowRig.draw(ctx, {x: x - 97 * kick, y: y + 45 * kick, scale: .47,
        facing: 'left', action: 'fly', mood: 'confused', time: .02 + kick * .32});
    }
  }

  function cover(ctx, display, ratio, campus, clock) {
    const w = 644, h = w * ratio, left = 436, top = 751 - h * .65;
    ctx.save();
    ctx.scale(display.width / w, display.height / h);
    if (top < 0) ctx.drawImage(campus.images.background, left, 0, w, 90, 0, 0, w, 1 - top);
    ctx.drawImage(campus.images.background, -left, -top);
    const dusk = ctx.createLinearGradient(0, 0, 0, h);
    dusk.addColorStop(0, '#172437');
    dusk.addColorStop(.37, '#354668ed');
    dusk.addColorStop(.61, '#9b738055');
    dusk.addColorStop(.83, '#302b4266');
    dusk.addColorStop(1, '#151d31d9');
    ctx.fillStyle = dusk;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffe3a2';
    ctx.beginPath(); ctx.arc(127, h * .465, 46, 0, Math.PI * 2); ctx.fill();
    CrowRig.draw(ctx, {x: 420, y: h * .65 + 3, scale: .89, action: 'sleep', facing: 'left', time: clock});
    ctx.restore();
  }
  function draw(ctx, display, ratio, campus, age) {
    const crop = age < pullBackEnd ? wakingFrame(age, ratio) : frame(age, ratio);
    const bg = campus.images.background;
    ctx.save();
    ctx.scale(display.width / crop.width, display.height / crop.height);
    ctx.translate(-crop.x, -crop.y);
    // Mirror only the blue paper above the original painting's sky edge.
    if (crop.y < 0) {
      ctx.save();
      ctx.scale(1, -1);
      ctx.drawImage(bg, 0, 0, 1080, 130, 0, 0, 1080, -crop.y + 1);
      ctx.restore();
    }
    ctx.drawImage(bg, 0, 0);
    const light = 1 - beat(age, flapAt, duration);
    if (light > 0) {
      ctx.save();
      ctx.globalAlpha = light;
      const wash = ctx.createLinearGradient(0, -300, 0, 690);
      wash.addColorStop(0, '#abb9ce20');
      wash.addColorStop(.55, '#ffdfae63');
      wash.addColorStop(1, '#eddbbf05');
      ctx.fillStyle = wash;
      ctx.fillRect(crop.x, crop.y, crop.width, crop.height);
      ctx.fillStyle = '#ffe5b4b8';
      ctx.beginPath(); ctx.arc(729, -51, 23, 0, 2 * Math.PI); ctx.fill();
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
    cover, draw, flapAt, duration,
    eyesClosed: age => eyeOpening(age) < .98,
    reveal: age => beat(age, flapAt, duration),
    title: age => beat(age, pawsInView - .14, pawsInView + .10) * (1 - beat(age, pullBackEnd, dropAt + .02))
  };
})();
