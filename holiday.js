/*
 * Holiday theme: string lights along the top and on the name's ropes,
 * plus snow that follows gravity, gusts when you shake, and scatters
 * when you poke. Styles live in holiday.css; remove both tags from
 * index.html to switch the theme off.
 */

(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var COLORS = ['#e8453c', '#f5c242', '#3fa95b', '#4b96e6', '#f08a3c'];
  var reducedMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function vw() { return window.innerWidth; }
  function vh() { return window.innerHeight; }
  function rand(a, b) { return a + Math.random() * (b - a); }

  function svgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }

  // one soft radial glow per bulb colour, shared by every bulb in an svg
  function addGlowDefs(svg) {
    var defs = svgEl('defs', {});
    COLORS.forEach(function (c, i) {
      var g = svgEl('radialGradient', { id: svg.id + '-glow' + i });
      g.appendChild(svgEl('stop', { offset: '0%', 'stop-color': c, 'stop-opacity': '0.75' }));
      g.appendChild(svgEl('stop', { offset: '100%', 'stop-color': c, 'stop-opacity': '0' }));
      defs.appendChild(g);
    });
    svg.appendChild(defs);
  }

  // a bulb whose socket sits at the origin and whose glass points down +y
  var bulbCount = 0;
  function makeBulb(svg) {
    var ci = bulbCount++ % COLORS.length;
    var g = svgEl('g', { class: 'bulb' });
    g.style.setProperty('--dur', rand(1.4, 3.2).toFixed(2) + 's');
    g.style.setProperty('--delay', (-rand(0, 3)).toFixed(2) + 's');
    g.appendChild(svgEl('circle', { class: 'glow', cx: 0, cy: 10, r: 15, fill: 'url(#' + svg.id + '-glow' + ci + ')' }));
    g.appendChild(svgEl('path', {
      class: 'bod', fill: COLORS[ci],
      d: 'M0 3.5 C4.6 4.5 5.4 9.5 3.8 13.2 C2.8 15.8 -2.8 15.8 -3.8 13.2 C-5.4 9.5 -4.6 4.5 0 3.5Z'
    }));
    g.appendChild(svgEl('ellipse', { class: 'shine', cx: -1.6, cy: 8, rx: 1, ry: 2.2 }));
    g.appendChild(svgEl('rect', { class: 'cap', x: -2.6, y: 0, width: 5.2, height: 4.6, rx: 1 }));
    svg.appendChild(g);
    return g;
  }

  function place(g, x, y, deg) {
    g.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + deg.toFixed(1) + ')');
  }

  /* ---------- garland across the top of the page ---------- */

  var garland = svgEl('svg', { id: 'garland', 'aria-hidden': 'true' });
  document.body.appendChild(garland);

  function buildGarland() {
    garland.textContent = '';
    addGlowDefs(garland);
    var n = Math.max(3, Math.round(vw() / 160));
    var w = vw() / n, top = 2;
    var wire = '';
    var bulbsPer = w > 130 ? 4 : 3;
    for (var k = 0; k < n; k++) {
      var x0 = k * w, x2 = x0 + w;
      var cx = x0 + w / 2 + rand(-8, 8), cy = top + rand(40, 56); // control point → sag
      wire += 'M' + x0.toFixed(1) + ' ' + top + 'Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + x2.toFixed(1) + ' ' + top;
      for (var b = 1; b <= bulbsPer; b++) {
        var t = b / (bulbsPer + 1);
        var u = 1 - t;
        var x = u * u * x0 + 2 * u * t * cx + t * t * x2;
        var y = u * u * top + 2 * u * t * cy + t * t * top;
        // tangent of the quadratic, so bulbs lean with the wire a little
        var dx = 2 * u * (cx - x0) + 2 * t * (x2 - cx);
        var dy = 2 * u * (cy - top) + 2 * t * (top - cy);
        var lean = Math.atan2(dy, dx) * 180 / Math.PI;
        place(makeBulb(garland), x, y, lean * 0.6 + rand(-8, 8));
      }
    }
    garland.insertBefore(svgEl('path', { class: 'wire', d: wire }), garland.childNodes[1]);
  }

  /* ---------- snow piled on the letter tiles ---------- */

  // a one-off lumpy drift: uneven top, thicker somewhere off-center, and a
  // drip or two over the edge. drawn in a 24px-tall box whose baseline
  // (y = 13.25) sits on the tile's top border.
  function snowShape(w) {
    var base = 13.25, f = function (n) { return n.toFixed(1); };
    var peak = rand(0.3, 0.7);           // where the pile is deepest
    var depth = rand(6, 11);
    var bumps = Math.max(3, Math.round(w / rand(9, 15)));
    var top = [];
    for (var i = 0; i <= bumps; i++) {
      var t = i / bumps;
      var lift = i === 0 || i === bumps ? 0 :
        depth * Math.pow(Math.sin(Math.PI * Math.pow(t, Math.log(0.5) / Math.log(peak))), 0.7) * rand(0.75, 1.1);
      top.push({ x: t * w, y: base - lift });
    }
    // smooth lumps: quadratic through the midpoints of the top points
    var d = 'M0 ' + f(base);
    for (var j = 1; j < top.length - 1; j++) {
      var mx = (top[j].x + top[j + 1].x) / 2, my = (top[j].y + top[j + 1].y) / 2;
      d += 'Q' + f(top[j].x) + ' ' + f(top[j].y) + ' ' + f(mx) + ' ' + f(my);
    }
    d += 'L' + f(w) + ' ' + f(base);
    // back along the baseline, hanging a drip or two
    var drips = [];
    var nd = Math.random() < 0.25 ? 0 : (Math.random() < 0.6 ? 1 : 2);
    for (var k = 0; k < nd; k++) drips.push(rand(0.15, 0.85) * w);
    drips.sort(function (a, b) { return b - a; });
    drips.forEach(function (x) {
      var hw = rand(1.8, 3), dl = rand(2.5, 6.5);
      d += 'L' + f(x + hw) + ' ' + f(base) +
        'C' + f(x + hw) + ' ' + f(base + dl) + ' ' + f(x - hw) + ' ' + f(base + dl) + ' ' + f(x - hw) + ' ' + f(base);
    });
    d += 'Z';
    // white on top shading to icy blue at the base, so it reads on cream paper
    var svg = "<svg xmlns='http://www.w3.org/2000/svg' width='" + f(w + 2) + "' height='24'>" +
      "<defs><linearGradient id='s' x1='0' y1='0' x2='0' y2='1'>" +
      "<stop offset='0.25' stop-color='#ffffff'/><stop offset='0.7' stop-color='#dfeaf5'/></linearGradient></defs>" +
      "<path transform='translate(1 0)' d='" + d + "' fill='url(#s)' stroke='#2b2620' " +
      "stroke-width='2' stroke-linejoin='round' stroke-linecap='round'/></svg>";
    return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
  }

  function snowOn(el, w) {
    var cover = rand(0.5, 0.9);          // how much of the top is covered
    var sw = w * cover;
    var x = rand(0.04, 0.96 - cover) * w;
    el.style.setProperty('--snow', snowShape(sw));
    el.style.setProperty('--snow-x', (x - 1).toFixed(1) + 'px');
    el.style.setProperty('--snow-w', (sw + 2).toFixed(1) + 'px');
    el.classList.add('snowy');
  }

  /* ---------- bulbs threaded on the name's ropes ---------- */

  var ropeLights = svgEl('svg', { id: 'ropeLights', 'aria-hidden': 'true' });
  document.body.appendChild(ropeLights);
  addGlowDefs(ropeLights);
  var strung = []; // { segs, bulbs: [{ g, i, side }] }

  function stringRopes(letters) {
    letters.forEach(function (l, li) {
      if (l._lit) return;
      l._lit = true;
      snowOn(l.el, l.w);
      var segs = l.rope.segs, bulbs = [];
      for (var i = 1; i <= segs.length - 2; i += 2) {
        bulbs.push({ g: makeBulb(ropeLights), i: i, side: (li + i) % 2 ? 1 : -1 });
      }
      strung.push({ segs: segs, bulbs: bulbs });
    });
  }

  function updateRopeLights() {
    for (var r = 0; r < strung.length; r++) {
      var segs = strung[r].segs, bulbs = strung[r].bulbs;
      for (var b = 0; b < bulbs.length; b++) {
        var bb = bulbs[b], p = segs[bb.i].position;
        var a = segs[bb.i - 1].position, c = segs[bb.i + 1].position;
        // stick out sideways from the rope, angled down along it
        var along = Math.atan2(c.y - a.y, c.x - a.x) * 180 / Math.PI;
        place(bb.g, p.x, p.y, along + bb.side * 55 - 90);
      }
    }
  }

  /* ---------- snow ---------- */

  var drift = document.createElement('div');
  drift.id = 'drift';
  drift.setAttribute('aria-hidden', 'true');
  document.body.appendChild(drift);

  var canvas = document.createElement('canvas');
  canvas.id = 'snow';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  var ctx = canvas.getContext('2d');
  var flakes = [], wind = 0, dpr = 1;

  function newFlake(anywhere) {
    var big = Math.random() < 0.22;
    return {
      x: rand(-20, vw() + 20),
      y: anywhere ? rand(0, vh()) : -10,
      r: big ? rand(3.2, 5.2) : rand(1.2, 2.8),
      star: big,
      alpha: rand(0.45, 0.85).toFixed(2),
      vy: big ? rand(28, 46) : rand(18, 40), // px per second
      vx: 0,
      sway: rand(8, 22),
      freq: rand(0.4, 1.1),
      phase: rand(0, Math.PI * 2),
      rot: rand(0, Math.PI),
      spin: rand(-0.6, 0.6)
    };
  }

  function sizeSnow() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(vw() * dpr);
    canvas.height = Math.round(vh() * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var want = Math.round(Math.min(170, vw() * vh() / 9000) * (reducedMotion ? 0.5 : 1));
    while (flakes.length < want) flakes.push(newFlake(true));
    flakes.length = want;
  }

  function drawFlake(f, x) {
    if (f.star) {
      // hand-drawn six-armed flake
      ctx.save();
      ctx.translate(x, f.y);
      ctx.rotate(f.rot);
      ctx.strokeStyle = '#86acd2';
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (var k = 0; k < 3; k++) {
        var a = k * Math.PI / 3;
        ctx.moveTo(Math.cos(a) * f.r, Math.sin(a) * f.r);
        ctx.lineTo(-Math.cos(a) * f.r, -Math.sin(a) * f.r);
      }
      ctx.stroke();
      ctx.restore();
    } else {
      // soft dot, no outline
      ctx.beginPath();
      ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(160, 196, 230,' + f.alpha + ')';
      ctx.fill();
    }
  }

  var last = 0, clock = 0;
  function stepSnow(now) {
    var dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
    last = now;
    clock += dt;
    var tb = window.__toybox;
    var dir = tb && tb.engine.gravity.y < 0 ? -1 : 1; // snow follows the gravity button
    wind *= Math.pow(0.35, dt);

    ctx.clearRect(0, 0, vw(), vh());
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.vx *= Math.pow(0.3, dt);
      f.x += (f.vx + wind) * dt;
      f.y += f.vy * dir * dt;
      f.rot += f.spin * dt;
      var x = f.x + Math.sin(clock * f.freq + f.phase) * f.sway;
      if (dir > 0 ? f.y > vh() + 10 : f.y < -10) {
        var g = newFlake(false);
        if (dir < 0) g.y = vh() + 10;
        flakes[i] = f = g;
        x = f.x;
      }
      if (f.x < -40) f.x += vw() + 80;
      else if (f.x > vw() + 40) f.x -= vw() + 80;
      drawFlake(f, x);
    }
  }

  function gust(e) {
    wind = (Math.random() < 0.5 ? -1 : 1) * rand(160, 260);
    flakes.forEach(function (f) { f.vx += rand(-60, 60); });
  }

  // a poke blows nearby snow outward
  function puff(ev) {
    flakes.forEach(function (f) {
      var dx = f.x - ev.clientX, dy = f.y - ev.clientY;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < 180 && d > 0.1) {
        var k = (1 - d / 180) * 420;
        f.vx += dx / d * k;
        f.y += dy / d * k * 0.08;
      }
    });
  }

  /* ---------- "new!" sign for Buffet Battle, hung through the name's gap ---------- */

  var signBuilt = false;
  function buildSign(tb) {
    signBuilt = true;
    var project = (window.PROJECTS || (typeof PROJECTS !== 'undefined' ? PROJECTS : []))
      .filter(function (p) { return p.name === 'Buffet Battle'; })[0];
    if (!project) return;
    var M = window.Matter;

    // hang it in the space between "ERIC" and "XIE"
    var byIdx = {};
    tb.letters.forEach(function (l) { if (l.idx != null) byIdx[l.idx] = l; });
    var ax = byIdx[3] && byIdx[5]
      ? (byIdx[3].rope.anchor.pointA.x + byIdx[5].rope.anchor.pointA.x) / 2
      : vw() / 2;

    var w = Math.round(Math.max(150, Math.min(200, vw() * 0.14)));
    var h = 60;
    var len = Math.max(220, Math.min(400, vh() * 0.4));

    var el = document.createElement('div');
    el.className = 'dangler sign tint2';
    el.innerHTML = '<span class="sign-new">✨ new! ✨</span><span class="sign-name">Buffet Battle 🍗</span>';
    el.title = 'Buffet Battle';
    el.setAttribute('aria-label', 'new: Buffet Battle');
    el.style.width = w + 'px';
    el.style.height = h + 'px';
    document.getElementById('world').appendChild(el);

    var body = M.Bodies.rectangle(ax, len + h / 2 - 8, w, h, {
      frictionAir: 0.03,
      restitution: 0.3,
      density: 0.0007,
      chamfer: { radius: 8 },
      collisionFilter: tb.LETTER_FILTER
    });
    M.Body.setAngle(body, (Math.random() - 0.5) * 0.15);
    body.plugin.project = project; // a click opens its card, same as the cards do
    M.Composite.add(tb.engine.world, body);
    var attachX = (Math.random() - 0.5) * 0.1 * w;
    var rope = tb.makeRope(ax, len, body, attachX, h / 2);

    var ent = { body: body, el: el, w: w, h: h, rope: rope, fx: ax / vw(), attachX: attachX };
    tb.addStringLines(ent);
    tb.entities.push(ent);
    tb.letters.push(ent);
    tb.entById[body.id] = ent;
    signEnt = ent;
  }

  // the doodle arrow under the tagline points at the sign, following it as
  // it swings: the arrow is mirrored so it comes in from the upper right
  var arrowEl = document.querySelector('.doodle.arrow');
  var signEnt = null, arrowAt = null;
  function aimArrow() {
    if (!arrowEl || !signEnt) return;
    var b = signEnt.body, c = Math.cos(b.angle), s = Math.sin(b.angle);
    // just off the sign's right end, a little above centre
    var lx = signEnt.w / 2 + 10, ly = -signEnt.h * 0.25;
    var t = { x: b.position.x + lx * c - ly * s, y: b.position.y + lx * s + ly * c };
    if (!arrowAt) arrowAt = t;
    arrowAt.x += (t.x - arrowAt.x) * 0.25;
    arrowAt.y += (t.y - arrowAt.y) * 0.25;
    var ox = arrowEl.clientWidth * 0.5667, oy = arrowEl.clientHeight * 0.78;
    arrowEl.classList.add('on-sign');
    arrowEl.style.transform = 'translate(' + (arrowAt.x - ox).toFixed(1) + 'px,' + (arrowAt.y - oy).toFixed(1) + 'px) ' +
      'scaleX(-1) rotate(' + (b.angle * 0.5 - 0.1).toFixed(3) + 'rad)';
  }

  /* ---------- a snowman you can knock apart ---------- */

  var snowman = null; // { balls: [{ body, el, r, part }], joints: [[c, c] | null, ...], x }
  var rebuildBtn = null;

  function snowmanSpot() {
    if (vw() < 640) return vw() * 0.72;
    var seesawRight = vw() * 0.5 + Math.max(150, Math.min(240, vw() * 0.16)) / 2;
    if (vw() < 700) return (seesawRight + vw()) / 2;
    var moundLeft = vw() * 0.78 - 0.87 * Math.max(55, Math.min(115, vw() * 0.06));
    return (seesawRight + moundLeft) / 2;
  }

  function ballSvg(r, kind) {
    var s = '<svg viewBox="' + (-r) + ' ' + (-r) + ' ' + (2 * r) + ' ' + (2 * r) + '" ' +
      'width="' + (2 * r) + '" height="' + (2 * r) + '" style="overflow:visible">';
    var ink = '#2b2620';
    if (kind === 'mid') {
      // stick arms, drawn behind the ball
      s += '<g stroke="#7a5233" stroke-width="3" stroke-linecap="round" fill="none">' +
        '<path d="M' + (-r * 0.8) + ' ' + (-r * 0.1) + ' L' + (-r * 1.85) + ' ' + (-r * 0.75) +
        ' M' + (-r * 1.5) + ' ' + (-r * 0.55) + ' l' + (-r * 0.12) + ' ' + (-r * 0.4) + '"/>' +
        '<path d="M' + (r * 0.8) + ' ' + (-r * 0.1) + ' L' + (r * 1.85) + ' ' + (-r * 0.55) +
        ' M' + (r * 1.45) + ' ' + (-r * 0.38) + ' l' + (r * 0.3) + ' ' + (-r * 0.35) + '"/></g>';
    }
    s += '<circle r="' + (r - 1.5) + '" fill="#ffffff" stroke="' + ink + '" stroke-width="2.5"/>' +
      // a little shading on the lower right
      '<path d="M' + (r * 0.55) + ' ' + (r * 0.55) + ' A' + (r * 0.78) + ' ' + (r * 0.78) + ' 0 0 1 ' +
      (-r * 0.25) + ' ' + (r * 0.74) + '" fill="none" stroke="#c9dcee" stroke-width="3" stroke-linecap="round"/>';
    if (kind === 'mid') {
      for (var i = -1; i <= 1; i++) s += '<circle cx="0" cy="' + (i * r * 0.38 + r * 0.1) + '" r="' + (r * 0.09) + '" fill="' + ink + '"/>';
      // scarf round the neck, tail hanging down one side
      s += '<path d="M' + (-r * 0.75) + ' ' + (-r * 0.72) + ' Q0 ' + (-r * 0.45) + ' ' + (r * 0.75) + ' ' + (-r * 0.72) +
        ' L' + (r * 0.7) + ' ' + (-r * 0.98) + ' Q0 ' + (-r * 0.72) + ' ' + (-r * 0.7) + ' ' + (-r * 0.98) + 'Z" ' +
        'fill="#e8453c" stroke="' + ink + '" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M' + (r * 0.3) + ' ' + (-r * 0.66) + ' l' + (r * 0.12) + ' ' + (r * 0.62) + ' l' + (r * 0.28) + ' ' + (-r * 0.06) +
        ' l' + (-r * 0.06) + ' ' + (-r * 0.6) + 'Z" fill="#e8453c" stroke="' + ink + '" stroke-width="2" stroke-linejoin="round"/>';
    }
    if (kind === 'head') {
      s += '<circle cx="' + (-r * 0.32) + '" cy="' + (-r * 0.12) + '" r="' + (r * 0.11) + '" fill="' + ink + '"/>' +
        '<circle cx="' + (r * 0.28) + '" cy="' + (-r * 0.12) + '" r="' + (r * 0.11) + '" fill="' + ink + '"/>' +
        // carrot nose
        '<path d="M' + (-r * 0.02) + ' ' + (r * 0.06) + ' L' + (r * 0.85) + ' ' + (r * 0.2) + ' L' + (-r * 0.02) + ' ' + (r * 0.3) + 'Z" ' +
        'fill="#f08a3c" stroke="' + ink + '" stroke-width="1.8" stroke-linejoin="round"/>';
      // coal smile
      for (var k = 0; k < 5; k++) {
        var a = Math.PI * (0.28 + k * 0.11);
        s += '<circle cx="' + (Math.cos(a) * r * 0.52) + '" cy="' + (Math.sin(a) * r * 0.52) + '" r="' + (r * 0.06) + '" fill="' + ink + '"/>';
      }
      // red beanie with a pompom
      s += '<path d="M' + (-r * 0.86) + ' ' + (-r * 0.45) + ' Q' + (-r * 0.8) + ' ' + (-r * 1.45) + ' ' + (r * 0.05) + ' ' + (-r * 1.4) +
        ' Q' + (r * 0.85) + ' ' + (-r * 1.3) + ' ' + (r * 0.86) + ' ' + (-r * 0.45) + 'Z" fill="#e8453c" stroke="' + ink + '" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<rect x="' + (-r * 0.98) + '" y="' + (-r * 0.62) + '" width="' + (r * 1.96) + '" height="' + (r * 0.32) + '" rx="' + (r * 0.14) + '" ' +
        'fill="#ffffff" stroke="' + ink + '" stroke-width="2.2"/>' +
        '<circle cx="' + (r * 0.1) + '" cy="' + (-r * 1.48) + '" r="' + (r * 0.22) + '" fill="#ffffff" stroke="' + ink + '" stroke-width="2.2"/>';
    }
    return s + '</svg>';
  }

  function buildSnowman(tb) {
    var M = window.Matter;
    var rb = Math.max(26, Math.min(44, vw() * 0.03));
    var radii = [rb, rb * 0.74, rb * 0.54];
    var kinds = ['base', 'mid', 'head'];
    var world = document.getElementById('world');
    snowman = { balls: [], joints: [null, null], x: snowmanSpot() };

    radii.forEach(function (r, i) {
      var el = document.createElement('div');
      el.className = 'snowball';
      el.style.width = el.style.height = (2 * r) + 'px';
      el.innerHTML = ballSvg(r, kinds[i]);
      world.insertBefore(el, world.firstChild); // behind the cards and toys
      var opts = { friction: 0.9, frictionStatic: 2, restitution: 0.05, density: i === 0 ? 0.003 : 0.0018 };
      var circle = M.Bodies.circle(0, 0, r, opts);
      var body = circle;
      if (i === 0) {
        // packed-flat bottom, so it stands instead of rolling away
        var foot = M.Bodies.rectangle(0, r * 0.84, r * 1.3, r * 0.32, opts);
        body = M.Body.create(Object.assign({ parts: [circle, foot] }, opts));
      }
      snowman.balls.push({ body: body, el: el, r: r, part: circle });
      M.Composite.add(tb.engine.world, body);
    });
    stackSnowman(tb, vh() - 6);

    // grabbing the head or middle pops it off; grabbing the base carries it
    M.Events.on(tb.mouseConstraint, 'startdrag', function (e) {
      if (e.body === snowman.balls[2].body) breakJoint(tb, 1);
      if (e.body === snowman.balls[1].body) { breakJoint(tb, 0); breakJoint(tb, 1); }
    });

    M.Events.on(tb.engine, 'beforeUpdate', function () {
      snowman.balls.forEach(function (b) {
        var v = b.body.velocity, sp = Math.hypot(v.x, v.y);
        if (sp > 32) M.Body.setVelocity(b.body, { x: v.x * 32 / sp, y: v.y * 32 / sp });
      });
      // toppled over: it falls apart
      if (Math.abs(snowman.balls[0].body.angle) > 0.9) { breakJoint(tb, 0); breakJoint(tb, 1); }
    });
  }

  // stack the three balls with the base's bottom at `floor`, then weld them
  function stackSnowman(tb, floor) {
    var M = window.Matter, x = snowman.x, y = floor;
    snowman.balls.forEach(function (b, i) {
      y -= b.r * (i === 0 ? 1 : 0.92);
      M.Body.setAngle(b.body, 0);
      M.Body.setVelocity(b.body, { x: 0, y: 0 });
      M.Body.setAngularVelocity(b.body, 0);
      // the base's body is centred on its mass, a little below the circle's centre
      var off = { x: b.body.position.x - b.part.position.x, y: b.body.position.y - b.part.position.y };
      M.Body.setPosition(b.body, { x: x + off.x, y: y + off.y });
      y -= b.r * 0.92;
    });
    [0, 1].forEach(function (j) {
      breakJoint(tb, j);
      var lo = snowman.balls[j], hi = snowman.balls[j + 1];
      // two pins either side of where the balls meet: a rigid weld
      var meetY = (lo.part.position.y - lo.r * 0.92 + hi.part.position.y + hi.r * 0.92) / 2;
      snowman.joints[j] = [-1, 1].map(function (side) {
        var p = { x: x + side * hi.r * 0.55, y: meetY };
        return M.Constraint.create({
          bodyA: lo.body, pointA: { x: p.x - lo.body.position.x, y: p.y - lo.body.position.y },
          bodyB: hi.body, pointB: { x: p.x - hi.body.position.x, y: p.y - hi.body.position.y },
          length: 0, stiffness: 0.9
        });
      });
      M.Composite.add(tb.engine.world, snowman.joints[j]);
    });
    updateGroups();
    if (rebuildBtn) rebuildBtn.hidden = true;
  }

  function breakJoint(tb, j) {
    if (!snowman || !snowman.joints[j]) return;
    window.Matter.Composite.remove(tb.engine.world, snowman.joints[j]);
    snowman.joints[j] = null;
    updateGroups();
    if (rebuildBtn) rebuildBtn.hidden = false;
  }

  // welded balls overlap a little (it looks better), so they share a
  // no-collide group; a ball that's been knocked loose collides again
  function updateGroups() {
    snowman.balls.forEach(function (b, i) {
      var welded = (i > 0 && snowman.joints[i - 1]) || (i < 2 && snowman.joints[i]);
      b.body.parts.forEach(function (p) { p.collisionFilter.group = welded ? -7 : 0; });
    });
  }

  function renderSnowman() {
    if (!snowman) return;
    snowman.balls.forEach(function (b) {
      var p = b.part.position;
      b.el.style.transform = 'translate(' + (p.x - b.r) + 'px,' + (p.y - b.r) + 'px) rotate(' + b.body.angle + 'rad)';
    });
  }

  function wireSnowmanControls(tb) {
    rebuildBtn = document.createElement('button');
    rebuildBtn.type = 'button';
    rebuildBtn.textContent = 'rebuild ⛄';
    rebuildBtn.hidden = true;
    var controls = document.querySelector('.controls');
    controls.insertBefore(rebuildBtn, controls.firstChild);
    rebuildBtn.addEventListener('click', function () {
      snowman.x = snowmanSpot();
      // dropped back in from mid-air, so it lands on whatever is there now
      stackSnowman(tb, vh() * 0.5);
    });

    // shake knocks it apart (main.js already flung every piece)
    var shake = document.getElementById('shakeBtn');
    if (shake) shake.addEventListener('click', function () { breakJoint(tb, 0); breakJoint(tb, 1); });

    // a poke close by knocks it apart and blasts the pieces outward
    var worldEl = document.getElementById('world');
    if (worldEl) worldEl.addEventListener('dblclick', function (ev) {
      var hit = false;
      snowman.balls.forEach(function (b) {
        var dx = b.part.position.x - ev.clientX, dy = b.part.position.y - ev.clientY;
        var d = Math.hypot(dx, dy) || 1;
        if (d > 170 + b.r) return;
        hit = true;
        var k = Math.max(0, 1 - d / (170 + b.r)) * 11;
        window.Matter.Body.setVelocity(b.body, {
          x: b.body.velocity.x + dx / d * k, y: b.body.velocity.y + dy / d * k - 2
        });
      });
      if (hit) { breakJoint(tb, 0); breakJoint(tb, 1); }
    });
  }

  /* ---------- go ---------- */

  buildGarland();
  sizeSnow();

  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { buildGarland(); sizeSnow(); }, 150);
  });

  var shakeBtn = document.getElementById('shakeBtn');
  if (shakeBtn) shakeBtn.addEventListener('click', gust);
  var worldEl = document.getElementById('world');
  if (worldEl) worldEl.addEventListener('dblclick', puff);

  function frame(now) {
    var tb = window.__toybox;
    if (tb && !snowman && window.Matter) {
      buildSnowman(tb);
      wireSnowmanControls(tb);
    }
    if (tb && !signBuilt && tb.letters.length) buildSign(tb);
    if (tb && tb.letters.length > strung.length) stringRopes(tb.letters);
    updateRopeLights();
    renderSnowman();
    aimArrow();
    if (!reducedMotion) stepSnow(now);
    requestAnimationFrame(frame);
  }
  if (reducedMotion) stepSnow(0); // one still frame of snow
  requestAnimationFrame(frame);
})();
