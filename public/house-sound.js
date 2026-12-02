/* =========================================================================
   house-sound.js — v2 · the small sounds of a small house
   ---------------------------------------------------------------------
   Everything is synthesised in the browser, so nothing downloads, nothing
   waits, and it works offline. The sounds are built from modal resonances
   (bells, wood, glass), shaped noise (paper, wax, cloth) and tuned to the
   same key as the music (F major pentatonic), so a dozen taps in a row
   sound like someone idly playing a piano lid, not like a machine.
   Every action has several variants and picks one at random.

     HouseSound.tap()   soft()   toggle()  pop()    page()
     HouseSound.seal()  tear()   unfold()  stamp()  print()
     HouseSound.chime() sparkle() heart()  door()   swoosh()
     HouseSound.write() shutter() success() error() lift()
     HouseSound.play('name')            — any of the above
     HouseSound.music.start() / stop() / toggle() / playing() / state()
     HouseSound.sfx.on() / off() / toggle() / state()
     HouseSound.render('name')          — offline render, for tests
   ========================================================================= */
(function () {
  if (window.HouseSound && window.HouseSound.version === 2) return;

  var AC = window.AudioContext || window.webkitAudioContext;
  var OFFLINE = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  var SR = 44100;

  var keep = { sfx: 'on', music: 'off' };
  try {
    var saved = JSON.parse(localStorage.getItem('mimi.sound') || '{}') || {};
    if (saved.sfx === 'off') keep.sfx = 'off';
    if (saved.music === 'on') keep.music = 'on';
  } catch (e) {}

  var stats = { sfx: 0, music: 0, last: '' };

  /* ---------------------------------------------------------------- key
     F major pentatonic: F G A C D. Everything rings in this scale.      */
  var F0 = 87.307;
  var PENTA = [0, 2, 4, 7, 9];
  function penta(step) {
    var oct = Math.floor(step / 5);
    var s = PENTA[((step % 5) + 5) % 5];
    return F0 * Math.pow(2, (s + 12 * oct) / 12);
  }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

  /* ------------------------------------------------------------- buffers */
  var noiseCache = new WeakMap();
  function noiseBuf(ctx, seconds) {
    var map = noiseCache.get(ctx);
    if (!map) { map = {}; noiseCache.set(ctx, map); }
    var key = seconds.toFixed(2);
    if (map[key]) return map[key];
    var len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    map[key] = buf;
    return buf;
  }

  var irCache = new WeakMap();
  function impulse(ctx, seconds, decay) {
    var map = irCache.get(ctx);
    if (!map) { map = {}; irCache.set(ctx, map); }
    var key = seconds + ':' + decay;
    if (map[key]) return map[key];
    var len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    var buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var data = buf.getChannelData(ch);
      var lp = 0;
      for (var i = 0; i < len; i++) {
        var t = i / len;
        var white = Math.random() * 2 - 1;
        lp = lp * 0.62 + white * 0.38;              /* a darker tail */
        data[i] = lp * Math.pow(1 - t, decay);
      }
    }
    map[key] = buf;
    return buf;
  }

  /* -------------------------------------------------------------- graph */
  function makeGraph(ctx, opts) {
    opts = opts || {};
    var g = {};
    g.ctx = ctx;
    g.out = ctx.createGain();
    g.out.gain.value = opts.level == null ? 1 : opts.level;

    /* a soft ceiling so a burst of taps never bites */
    var soft = ctx.createWaveShaper();
    var curve = new Float32Array(1024);
    for (var i = 0; i < 1024; i++) {
      var x = (i / 1023) * 2 - 1;
      curve[i] = Math.tanh(x * 1.7) * 0.82;
    }
    soft.curve = curve;
    soft.oversample = '2x';

    var tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = opts.tone || 9000;
    tone.Q.value = 0.4;

    var air = ctx.createBiquadFilter();
    air.type = 'highpass';
    air.frequency.value = 55;

    g.out.connect(tone); tone.connect(soft); soft.connect(air); air.connect(ctx.destination);

    g.room = ctx.createGain();
    g.room.gain.value = opts.reverb == null ? 0.5 : opts.reverb;
    g.hall = ctx.createConvolver();
    g.hall.buffer = impulse(ctx, opts.roomLen || 2.2, opts.roomDecay || 2.6);
    g.room.connect(g.hall); g.hall.connect(g.out);

    g.bus = ctx.createGain();
    g.bus.gain.value = opts.bus == null ? 0.55 : opts.bus;
    g.bus.connect(g.out);
    return g;
  }

  /* --------------------------------------------------------- primitives
     every generator takes (g, t, opts) and writes into g.bus            */

  function pan(g, node, p) {
    if (!g.ctx.createStereoPanner) return node;
    var sp = g.ctx.createStereoPanner();
    sp.pan.value = Math.max(-1, Math.min(1, p || 0));
    node.connect(sp); sp.connect(g.bus);
    return sp;
  }

  function send(g, node, amount) {
    if (!amount) return;
    var s = g.ctx.createGain();
    s.gain.value = amount;
    node.connect(s); s.connect(g.room);
  }

  /* a struck resonator: bell, bar, wood block, glass */
  function modal(g, t, o) {
    var ctx = g.ctx;
    var partials = o.partials || [[1, 1, 1], [2.01, 0.5, 0.8], [3.03, 0.24, 0.6]];
    var maxDur = 0;
    partials.forEach(function (p) {
      var f = o.freq * p[0];
      if (f > 15000) return;
      var dur = (o.dur || 1) * (p[2] == null ? 1 : p[2]);
      if (dur > maxDur) maxDur = dur;
      var osc = ctx.createOscillator();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(f, t);
      if (o.bend) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f * o.bend), t + dur);
      if (o.detune) osc.detune.value = rand(-o.detune, o.detune);
      var gn = ctx.createGain();
      var peak = (o.gain || 0.1) * p[1];
      gn.gain.setValueAtTime(0.0001, t);
      gn.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + (o.attack || 0.006));
      gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gn);
      osc.start(t); osc.stop(t + dur + 0.05);
      pan(g, gn, o.pan || 0);
      send(g, gn, o.verb == null ? 0.35 : o.verb);
    });
    return maxDur;
  }

  /* shaped noise: paper, cloth, wax, breath */
  function noiseHit(g, t, o) {
    var ctx = g.ctx;
    var dur = o.dur || 0.2;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf(ctx, Math.max(0.05, dur + 0.05));
    src.playbackRate.value = o.rate || 1;

    var f1 = ctx.createBiquadFilter();
    f1.type = o.type || 'bandpass';
    f1.frequency.setValueAtTime(o.from || 1200, t);
    f1.frequency.exponentialRampToValueAtTime(Math.max(40, o.to || 600), t + dur * (o.sweep || 1));
    f1.Q.value = o.q || 1;

    var f2 = ctx.createBiquadFilter();
    f2.type = 'highpass';
    f2.frequency.value = o.hp || 120;

    var gn = ctx.createGain();
    var peak = o.gain == null ? 0.1 : o.gain;
    var atk = o.attack == null ? 0.006 : o.attack;
    gn.gain.setValueAtTime(0.0001, t);
    gn.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + atk);
    if (o.hold) gn.gain.setValueAtTime(Math.max(0.0002, peak * 0.7), t + atk + o.hold);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    src.connect(f1); f1.connect(f2); f2.connect(gn);
    src.start(t); src.stop(t + dur + 0.05);
    pan(g, gn, o.pan || 0);
    send(g, gn, o.verb == null ? 0.22 : o.verb);
    return gn;
  }

  /* a hand moving through air */
  function swoosh(g, t, o) {
    return noiseHit(g, t, {
      dur: o.dur || 0.5,
      type: 'bandpass',
      from: o.from || 380,
      to: o.to || 2600,
      q: o.q || 0.8,
      gain: o.gain || 0.075,
      attack: o.attack || 0.16,
      sweep: o.sweep || 0.8,
      hp: 200,
      pan: o.pan || 0,
      verb: 0.3
    });
  }

  /* a low, felt-weighted body */
  function body(g, t, o) {
    var ctx = g.ctx;
    var osc = ctx.createOscillator();
    osc.type = 'sine';
    var f = o.freq || 120;
    osc.frequency.setValueAtTime(f * 1.7, t);
    osc.frequency.exponentialRampToValueAtTime(f, t + (o.dur || 0.18));
    var gn = ctx.createGain();
    gn.gain.setValueAtTime(0.0001, t);
    gn.gain.exponentialRampToValueAtTime(o.gain || 0.09, t + 0.008);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + (o.dur || 0.18));
    osc.connect(gn);
    osc.start(t); osc.stop(t + (o.dur || 0.18) + 0.05);
    pan(g, gn, o.pan || 0);
    send(g, gn, 0.12);
  }

  function grains(g, t, o) {
    var n = o.count || 5;
    for (var i = 0; i < n; i++) {
      var at = t + (o.spread ? rand(0, o.spread) : i * (o.step || 0.02));
      noiseHit(g, at, {
        dur: rand(0.02, 0.06),
        from: rand(o.low || 900, o.high || 4200),
        to: rand(o.low || 700, o.high || 3000),
        q: rand(1.2, 4),
        gain: (o.gain || 0.05) * rand(0.5, 1.1),
        attack: 0.003,
        pan: rand(-0.4, 0.4),
        verb: 0.18
      });
    }
  }

  /* ---------------------------------------------------------- the sounds
     each entry is a list of variants; one is chosen every time           */
  var SOUNDS = {
    /* --- interface ---------------------------------------------------- */
    tap: [
      function (g, t) {                         /* felt on a wooden desk */
        var f = penta(pick([10, 11, 12, 13]));
        noiseHit(g, t, { dur: 0.055, from: 2400, to: 900, q: 1.1, gain: 0.11, attack: 0.003, verb: 0.18 });
        modal(g, t + 0.002, { freq: f, dur: 0.32, gain: 0.05, partials: [[1, 1, 1], [2.2, 0.28, 0.55], [3.9, 0.11, 0.32]], pan: rand(-0.2, 0.2), verb: 0.3 });
        body(g, t, { freq: rand(105, 135), dur: 0.12, gain: 0.05 });
      },
      function (g, t) {                         /* glass tick, very small */
        modal(g, t, { freq: penta(pick([15, 16, 17, 18])) * 2, dur: 0.5, gain: 0.05, partials: [[1, 1, 1], [2.7, 0.35, 0.5], [5.1, 0.14, 0.3]], pan: rand(-0.3, 0.3), verb: 0.45 });
        noiseHit(g, t, { dur: 0.02, from: 5200, to: 3000, q: 2, gain: 0.035, attack: 0.002, verb: 0.2 });
      },
      function (g, t) {                         /* muted marimba bar */
        modal(g, t, { freq: penta(pick([9, 10, 11])), dur: 0.45, gain: 0.065, partials: [[1, 1, 1], [3.98, 0.22, 0.45], [9.1, 0.08, 0.25]], attack: 0.004, pan: rand(-0.25, 0.25), verb: 0.35 });
        noiseHit(g, t, { dur: 0.03, from: 1400, to: 800, q: 1.4, gain: 0.05, attack: 0.002 });
      }
    ],

    toggle: [
      function (g, t) {                         /* two soft bars, a fourth apart */
        modal(g, t, { freq: penta(12), dur: 0.34, gain: 0.05, partials: [[1, 1, 1], [3.9, 0.2, 0.4]], verb: 0.4 });
        modal(g, t + 0.075, { freq: penta(15), dur: 0.42, gain: 0.05, partials: [[1, 1, 1], [3.9, 0.2, 0.4]], verb: 0.4 });
      },
      function (g, t) {
        modal(g, t, { freq: penta(13), dur: 0.3, gain: 0.045, partials: [[1, 1, 1], [2.4, 0.25, 0.5]], verb: 0.35 });
        noiseHit(g, t, { dur: 0.05, from: 2600, to: 1300, q: 1.6, gain: 0.05, attack: 0.003 });
      }
    ],

    pop: [
      function (g, t) {
        var ctx = g.ctx;
        var osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(penta(6), t);
        osc.frequency.exponentialRampToValueAtTime(penta(12), t + 0.06);
        var gn = ctx.createGain();
        gn.gain.setValueAtTime(0.0001, t);
        gn.gain.exponentialRampToValueAtTime(0.075, t + 0.006);
        gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        osc.connect(gn); osc.start(t); osc.stop(t + 0.2);
        pan(g, gn, rand(-0.25, 0.25)); send(g, gn, 0.3);
        noiseHit(g, t, { dur: 0.015, from: 4200, to: 2000, q: 2, gain: 0.03, attack: 0.001 });
      }
    ],

    lift: [
      function (g, t) {                         /* a card coming off a table */
        noiseHit(g, t, { dur: 0.26, from: 500, to: 2400, q: 0.7, gain: 0.11, attack: 0.05, verb: 0.25 });
        body(g, t, { freq: 150, dur: 0.1, gain: 0.06 });
      }
    ],

    /* --- paper and wax -------------------------------------------------- */
    seal: [
      function (g, t) {                         /* wax snapping under a thumb */
        grains(g, t, { count: 6, spread: 0.05, low: 1200, high: 5200, gain: 0.075 });
        body(g, t, { freq: 128, dur: 0.16, gain: 0.07 });
        noiseHit(g, t + 0.01, { dur: 0.1, from: 2400, to: 800, q: 1.2, gain: 0.09, attack: 0.002 });
      },
      function (g, t) {
        noiseHit(g, t, { dur: 0.07, from: 3000, to: 1100, q: 1.5, gain: 0.11, attack: 0.002 });
        grains(g, t + 0.015, { count: 4, spread: 0.05, low: 900, high: 3600, gain: 0.05 });
        body(g, t, { freq: 112, dur: 0.2, gain: 0.055 });
      }
    ],

    tear: [
      function (g, t) {
        for (var i = 0; i < 5; i++) {
          noiseHit(g, t + i * 0.035, { dur: 0.09, from: rand(2200, 4200), to: rand(900, 1800), q: rand(1.4, 3), gain: 0.085, attack: 0.004, pan: rand(-0.3, 0.3) });
        }
        body(g, t + 0.02, { freq: 160, dur: 0.12, gain: 0.03 });
      }
    ],

    unfold: [
      function (g, t) {                         /* a sheet opening in the hand */
        swoosh(g, t, { dur: 0.62, from: 420, to: 3000, gain: 0.075, attack: 0.12, sweep: 0.7 });
        noiseHit(g, t + 0.06, { dur: 0.22, from: 1400, to: 700, q: 0.9, gain: 0.05, attack: 0.03, verb: 0.3 });
        grains(g, t + 0.24, { count: 3, spread: 0.28, low: 1400, high: 3600, gain: 0.035 });
        modal(g, t + 0.12, { freq: penta(7), dur: 1.2, gain: 0.028, partials: [[1, 1, 1], [2, 0.3, 0.7], [3, 0.12, 0.5]], verb: 0.6 });
      },
      function (g, t) {
        swoosh(g, t, { dur: 0.5, from: 600, to: 2400, gain: 0.06, attack: 0.08, sweep: 0.85 });
        grains(g, t + 0.1, { count: 4, spread: 0.34, low: 1100, high: 3400, gain: 0.04 });
        modal(g, t + 0.18, { freq: penta(9), dur: 1.4, gain: 0.03, partials: [[1, 1, 1], [2.01, 0.28, 0.7]], verb: 0.65 });
      }
    ],

    stamp: [
      function (g, t) {                         /* a wooden stamp on paper */
        body(g, t, { freq: 96, dur: 0.2, gain: 0.1 });
        noiseHit(g, t, { dur: 0.12, from: 900, to: 320, q: 0.8, gain: 0.075, attack: 0.003 });
        grains(g, t + 0.02, { count: 3, spread: 0.06, low: 1600, high: 4200, gain: 0.035 });
        modal(g, t + 0.03, { freq: penta(4), dur: 0.6, gain: 0.03, partials: [[1, 1, 1], [2.4, 0.2, 0.5]], verb: 0.45 });
      }
    ],

    page: [
      function (g, t) {                         /* a page going over */
        swoosh(g, t, { dur: 0.42, from: 320, to: 2000, gain: 0.13, attack: 0.07, sweep: 0.9 });
        noiseHit(g, t + 0.3, { dur: 0.14, from: 900, to: 300, q: 0.7, gain: 0.085, attack: 0.01, verb: 0.2 });
        modal(g, t + 0.34, { freq: penta(5), dur: 0.7, gain: 0.022, partials: [[1, 1, 1], [2.02, 0.25, 0.6]], verb: 0.5 });
      },
      function (g, t) {
        swoosh(g, t, { dur: 0.34, from: 500, to: 1600, gain: 0.1, attack: 0.05, sweep: 1 });
        grains(g, t + 0.08, { count: 3, spread: 0.2, low: 1200, high: 3000, gain: 0.055 });
      }
    ],

    write: [
      function (g, t) {                         /* a pen on paper */
        grains(g, t, { count: 9, spread: 0.22, low: 1800, high: 5200, gain: 0.075 });
      }
    ],

    /* --- the little machine -------------------------------------------- */
    print: [
      function (g, t) {
        var ctx = g.ctx;
        var motor = ctx.createOscillator();
        motor.type = 'sawtooth';
        motor.frequency.setValueAtTime(rand(64, 72), t);
        motor.frequency.linearRampToValueAtTime(rand(78, 86), t + 0.52);
        var lp = ctx.createBiquadFilter();
        lp.type = 'lowpass'; lp.frequency.value = 420; lp.Q.value = 4;
        var lfo = ctx.createOscillator();
        lfo.type = 'sine'; lfo.frequency.value = rand(11, 15);
        var lfoGain = ctx.createGain(); lfoGain.gain.value = 26;
        lfo.connect(lfoGain); lfoGain.connect(lp.frequency);
        var mg = ctx.createGain();
        mg.gain.setValueAtTime(0.0001, t);
        mg.gain.exponentialRampToValueAtTime(0.055, t + 0.08);
        mg.gain.setValueAtTime(0.055, t + 0.5);
        mg.gain.exponentialRampToValueAtTime(0.0001, t + 0.74);
        motor.connect(lp); lp.connect(mg); pan(g, mg, rand(-0.1, 0.1)); send(g, mg, 0.15);
        motor.start(t); motor.stop(t + 0.8); lfo.start(t); lfo.stop(t + 0.8);

        for (var i = 0; i < 8; i++) {
          noiseHit(g, t + 0.09 + i * 0.062, { dur: 0.03, from: 2800, to: 1800, q: 2.2, gain: 0.03, attack: 0.002, pan: rand(-0.2, 0.2) });
        }
        /* a small major chord, the machine saying "here you go" */
        [0, 2, 4, 7].forEach(function (s, i) {
          modal(g, t + 0.78 + i * 0.03, { freq: penta(10 + s), dur: 1.6 - i * 0.15, gain: 0.05, partials: [[1, 1, 1], [2.01, 0.3, 0.7], [3.02, 0.12, 0.45]], verb: 0.55 });
        });
      }
    ],

    /* --- bells and shimmer --------------------------------------------- */
    chime: [
      function (g, t) {
        [0, 2, 4].forEach(function (s, i) {
          modal(g, t + i * 0.055, { freq: penta(12 + s), dur: 1.9 - i * 0.2, gain: 0.05 - i * 0.006, partials: [[1, 1, 1], [2.01, 0.34, 0.8], [2.98, 0.16, 0.6], [4.16, 0.08, 0.4]], pan: (i - 1) * 0.22, verb: 0.7 });
        });
      },
      function (g, t) {
        [4, 2, 0].forEach(function (s, i) {
          modal(g, t + i * 0.07, { freq: penta(15 + s), dur: 1.6, gain: 0.042, partials: [[1, 1, 1], [2.03, 0.3, 0.75], [3.9, 0.12, 0.5]], pan: rand(-0.3, 0.3), verb: 0.75 });
        });
      }
    ],

    sparkle: [
      function (g, t) {
        var n = 5 + Math.floor(Math.random() * 4);
        for (var i = 0; i < n; i++) {
          modal(g, t + i * rand(0.03, 0.075), {
            freq: penta(pick([17, 18, 19, 20, 21])),
            dur: rand(0.5, 1.1),
            gain: rand(0.018, 0.035),
            partials: [[1, 1, 1], [2.4, 0.25, 0.5]],
            pan: rand(-0.6, 0.6),
            verb: 0.8
          });
        }
        noiseHit(g, t, { dur: 0.3, from: 5200, to: 3000, q: 0.9, gain: 0.02, attack: 0.08, verb: 0.6 });
      }
    ],

    heart: [
      function (g, t) {
        body(g, t, { freq: 62, dur: 0.3, gain: 0.11 });
        body(g, t + 0.26, { freq: 54, dur: 0.36, gain: 0.075 });
        modal(g, t + 0.05, { freq: penta(9), dur: 1.1, gain: 0.02, partials: [[1, 1, 1], [2, 0.25, 0.6]], verb: 0.6 });
      }
    ],

    success: [
      function (g, t) {
        [0, 2, 4, 7].forEach(function (s, i) {
          modal(g, t + i * 0.07, { freq: penta(9 + s), dur: 1.7 - i * 0.12, gain: 0.045, partials: [[1, 1, 1], [2.01, 0.3, 0.7], [3.01, 0.12, 0.5]], pan: (i - 1.5) * 0.14, verb: 0.6 });
        });
        noiseHit(g, t, { dur: 0.3, from: 3400, to: 1600, q: 0.8, gain: 0.022, attack: 0.05, verb: 0.55 });
      }
    ],

    error: [
      function (g, t) {                         /* soft, never ugly */
        modal(g, t, { freq: penta(3), dur: 0.5, gain: 0.05, partials: [[1, 1, 1], [2.02, 0.2, 0.5]], type: 'triangle', verb: 0.3 });
        modal(g, t + 0.1, { freq: penta(1), dur: 0.6, gain: 0.04, partials: [[1, 1, 1], [2.02, 0.2, 0.5]], type: 'triangle', verb: 0.3 });
        body(g, t, { freq: 98, dur: 0.16, gain: 0.04 });
      }
    ],

    /* --- movement ------------------------------------------------------- */
    door: [
      function (g, t) {
        var ctx = g.ctx;
        var src = ctx.createBufferSource();
        src.buffer = noiseBuf(ctx, 0.8);
        var bp = ctx.createBiquadFilter();
        bp.type = 'bandpass'; bp.Q.value = 8;
        bp.frequency.setValueAtTime(320, t);
        bp.frequency.linearRampToValueAtTime(640, t + 0.34);
        bp.frequency.linearRampToValueAtTime(360, t + 0.66);
        var gn = ctx.createGain();
        gn.gain.setValueAtTime(0.0001, t);
        gn.gain.exponentialRampToValueAtTime(0.075, t + 0.08);
        gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.68);
        src.connect(bp); bp.connect(gn);
        src.start(t); src.stop(t + 0.8);
        pan(g, gn, -0.15); send(g, gn, 0.3);
        body(g, t + 0.02, { freq: 108, dur: 0.4, gain: 0.05 });
        noiseHit(g, t + 0.62, { dur: 0.06, from: 2600, to: 1200, q: 2, gain: 0.05, attack: 0.002 });
      }
    ],

    swoosh: [
      function (g, t) {
        swoosh(g, t, { dur: 0.55, from: 300, to: 2200, gain: 0.13, attack: 0.14, sweep: 0.75, pan: rand(-0.3, 0.3) });
      }
    ],

    shutter: [
      function (g, t) {
        noiseHit(g, t, { dur: 0.03, from: 4200, to: 2400, q: 2.4, gain: 0.08, attack: 0.001 });
        noiseHit(g, t + 0.055, { dur: 0.04, from: 2800, to: 1500, q: 1.8, gain: 0.06, attack: 0.001 });
        body(g, t, { freq: 180, dur: 0.09, gain: 0.04 });
      }
    ]
  };

  /* --------------------------------------------------------------- play */
  var ctx = null, graph = null, sfxGain = null;
  var musicPlaying = false, schedTimer = null, step = 0, nextTime = 0, musicBus = null;

  function currentGain() { return keep.sfx === 'off' ? 0 : 0.6; }

  function ensure() {
    if (ctx || !AC) return ctx;
    try {
      ctx = new AC();
      graph = makeGraph(ctx, { tone: 11000, bus: 0.7, reverb: 0.55, roomLen: 2.4, roomDecay: 2.4 });
      sfxGain = ctx.createGain();
      sfxGain.gain.value = currentGain();
      sfxGain.connect(graph.bus);

      /* music gets its own seat in the same room */
      musicBus = ctx.createGain();
      musicBus.gain.value = 0.0001;
      musicBus.connect(graph.out);
      var mv = ctx.createGain();
      mv.gain.value = 0.4; musicBus.connect(mv); mv.connect(graph.room);
    } catch (e) { ctx = null; }
    return ctx;
  }

  function play(name) {
    if (keep.sfx === 'off') return;
    if (!ensure()) return;
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
    var set = SOUNDS[name];
    if (!set) return;
    try {
      var t = ctx.currentTime + 0.012;
      var holder = { ctx: ctx, bus: sfxGain, room: graph.room };
      pick(set)(holder, t);
      stats.sfx += 1; stats.last = name;
    } catch (e) {}
  }

  /* -------------------------------------------------------------- music
     64 bpm, four chords, a soft pad, an arpeggio, and a bell now and then */
  var BPM = 64, EIGHTH = 60 / BPM / 2;
  var CHORDS = [
    { root: 87.31, notes: [174.61, 220.0, 261.63, 329.63] },   /* Fmaj7 */
    { root: 65.41, notes: [196.0, 261.63, 329.63, 392.0] },    /* Cmaj  */
    { root: 73.42, notes: [146.83, 220.0, 261.63, 349.23] },   /* Dm7   */
    { root: 98.0, notes: [196.0, 246.94, 293.66, 392.0] }      /* G     */
  ];
  var ARP = [0, 2, 3, 2, 1, 2, 3, 1];

  function padChord(when, chord, dur) {
    chord.notes.forEach(function (f, i) {
      [-4, 4].forEach(function (cents) {
        var o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = f;
        o.detune.value = cents;
        var lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(680, when);
        lp.frequency.linearRampToValueAtTime(1250, when + dur * 0.45);
        lp.frequency.linearRampToValueAtTime(760, when + dur);
        lp.Q.value = 0.6;
        var gn = ctx.createGain();
        var peak = 0.03 - i * 0.004;
        gn.gain.setValueAtTime(0.0001, when);
        gn.gain.exponentialRampToValueAtTime(peak, when + 1.15);
        gn.gain.setValueAtTime(peak, when + dur - 0.95);
        gn.gain.exponentialRampToValueAtTime(0.0001, when + dur);
        o.connect(lp); lp.connect(gn); gn.connect(musicBus);
        o.start(when); o.stop(when + dur + 0.1);
      });
    });
  }

  function pluck(when, freq, gain, decay) {
    var o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = freq;
    var gn = ctx.createGain();
    gn.gain.setValueAtTime(0.0001, when);
    gn.gain.exponentialRampToValueAtTime(gain || 0.04, when + 0.012);
    gn.gain.exponentialRampToValueAtTime(0.0001, when + (decay || 0.9));
    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 2500; lp.Q.value = 0.4;
    o.connect(lp); lp.connect(gn); gn.connect(musicBus);
    o.start(when); o.stop(when + (decay || 0.9) + 0.1);
  }

  function bassNote(when, freq, dur) {
    var o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = freq;
    var gn = ctx.createGain();
    gn.gain.setValueAtTime(0.0001, when);
    gn.gain.exponentialRampToValueAtTime(0.07, when + 0.16);
    gn.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o.connect(gn); gn.connect(musicBus);
    o.start(when); o.stop(when + dur + 0.05);
  }

  function musicBell(when, freq) {
    [1, 2.02, 3.01].forEach(function (m, i) {
      var o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = freq * m;
      var gn = ctx.createGain();
      gn.gain.setValueAtTime(0.0001, when);
      gn.gain.exponentialRampToValueAtTime(0.045 / (i + 1), when + 0.02);
      gn.gain.exponentialRampToValueAtTime(0.0001, when + 2.4 - i * 0.5);
      o.connect(gn); gn.connect(musicBus);
      o.start(when); o.stop(when + 2.5);
    });
  }

  function schedule() {
    if (!musicPlaying || !ctx) return;
    var horizon = ctx.currentTime + 0.55;
    while (nextTime < horizon) {
      var bar = Math.floor(step / 8) % 8;
      var chord = CHORDS[Math.floor(bar / 2) % 4];
      var inBar = step % 8;
      if (inBar === 0) { padChord(nextTime, chord, EIGHTH * 8); bassNote(nextTime, chord.root, EIGHTH * 4.2); }
      if (inBar === 4) bassNote(nextTime, chord.root * 1.5, EIGHTH * 2.4);
      var note = chord.notes[ARP[inBar] % chord.notes.length] * (inBar === 7 ? 2 : 1);
      if (bar !== 3 && bar !== 7) pluck(nextTime, note, 0.03, 1.1);
      else if (inBar % 2 === 0) pluck(nextTime, note, 0.022, 1.6);
      if (bar === 6 && inBar === 0) musicBell(nextTime, chord.notes[2] * 2);
      if (bar === 2 && inBar === 6) musicBell(nextTime + EIGHTH, chord.notes[1] * 2);
      stats.music += 1;
      nextTime += EIGHTH;
      step += 1;
    }
  }

  function fadeMusic(to, seconds) {
    if (!musicBus) return;
    var now = ctx.currentTime;
    musicBus.gain.cancelScheduledValues(now);
    musicBus.gain.setValueAtTime(Math.max(0.0001, musicBus.gain.value), now);
    musicBus.gain.exponentialRampToValueAtTime(Math.max(0.0001, to), now + seconds);
  }

  function beginMusic() {
    if (schedTimer || !ctx) return;
    nextTime = ctx.currentTime + 0.14;
    step = 0;
    musicBus.gain.cancelScheduledValues(ctx.currentTime);
    musicBus.gain.setValueAtTime(0.0001, ctx.currentTime);
    musicBus.gain.exponentialRampToValueAtTime(0.5, ctx.currentTime + 2.4);
    schedule();
    schedTimer = setInterval(schedule, 70);
  }

  var music = {
    start: function () {
      if (!ensure()) return false;
      keep.music = 'on'; persist();
      musicPlaying = true;
      document.documentElement.classList.add('hs-music-on');
      if (ctx.state === 'running') {
        if (!schedTimer) beginMusic(); else fadeMusic(0.5, 0.8);
      } else {
        try { ctx.resume(); } catch (e) {}
        ctx.onstatechange = function () { if (ctx.state === 'running' && musicPlaying) beginMusic(); };
      }
      return true;
    },
    stop: function () {
      keep.music = 'off'; persist();
      musicPlaying = false;
      document.documentElement.classList.remove('hs-music-on');
      clearInterval(schedTimer); schedTimer = null;
      if (ctx) fadeMusic(0.0001, 0.7);
    },
    toggle: function () { if (musicPlaying) { music.stop(); return false; } music.start(); return true; },
    playing: function () { return musicPlaying; },
    state: function () { return ctx ? ctx.state : 'none'; },
    volume: function (v) {
      if (!ctx || v == null) return musicBus ? musicBus.gain.value : 0;
      musicBus.gain.value = Math.max(0.0001, Math.min(1, v));
      return musicBus.gain.value;
    }
  };

  function persist() {
    try { localStorage.setItem('mimi.sound', JSON.stringify(keep)); } catch (e) {}
  }

  /* --------------------------------------------------------- which sound */
  var MAP = [
    ['seal', '#letterboxLid, .letter-card.ch, .lb-lid, #letterbox'],
    ['print', '#kissButton, .machine, [data-sfx="print"]'],
    ['sparkle', '.ch-keep, [data-sfx="sparkle"]'],
    ['chime', '#hugButton, [data-sfx="chime"]'],
    ['door', '.hs-door, #hsDoor, [data-sfx="door"]'],
    ['stamp', '.write-publish, [data-sfx="stamp"]'],
    ['success', '.korechi, [data-sfx="success"]'],
    ['heart', 'button.reaction, [data-sfx="heart"]'],
    ['pop', '.comment-send, [data-sfx="pop"]'],
    ['shutter', '[data-sfx="shutter"]'],
    ['error', 'button[aria-label^="Delete"], .btn-danger, [data-sfx="error"]'],
    ['swoosh', '#musicToggle, #ambientControl, [data-sfx="swoosh"]'],
    ['toggle', '.round, .theme-toggle, .switch, [data-sfx="toggle"]'],
    ['page', '[data-next], .text-next, .progress button, .at-nav a, .at-nav span, .bn-item, .deck-chip'],
    ['lift', '.letter-card, .post-card, .dare-card, .bn-item.is-on'],
    ['tap', 'button, a, [role="button"], summary, .chip, .pop-item, .pop-trigger, .sheet-actions .btn']
  ];

  function classify(el) {
    if (!el || !el.closest) return null;
    if (el.closest('.chithi-old')) return null;
    var forced = el.closest('[data-sfx]');
    if (forced) return forced.getAttribute('data-sfx');
    for (var i = 0; i < MAP.length; i++) {
      if (el.closest(MAP[i][1])) return MAP[i][0];
    }
    return null;
  }

  document.addEventListener('click', function (e) {
    var el = e.composedPath ? e.composedPath()[0] : e.target;
    var name = classify(el);
    if (name) play(name);
  }, true);

  function unlock() {
    ensure();
    if (keep.music === 'on' && !musicPlaying) music.start();
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
    window.addEventListener(ev, unlock, { once: true, passive: true });
  });

  /* ------------------------------------------------------------- for tests
     renders a sound offline and reports peak / rms, so a machine can check
     that every sound is actually audible and none of them clip           */
  function render(name, dur) {
    if (!OFFLINE) return null;
    var set = SOUNDS[name];
    if (!set) return null;
    var length = Math.floor(SR * (dur || 3));
    var oc = new OFFLINE(2, length, SR);
    var g = makeGraph(oc, { tone: 12000, bus: 0.7, reverb: 0.55, roomLen: 2.4, roomDecay: 2.4 });
    var holder = { ctx: oc, bus: g.bus, room: g.room };
    set[0](holder, 0.02);
    return oc.startRendering().then(function (buf) {
      var peak = 0, sum = 0, n = 0;
      for (var ch = 0; ch < buf.numberOfChannels; ch++) {
        var d = buf.getChannelData(ch);
        for (var i = 0; i < d.length; i++) {
          var v = Math.abs(d[i]);
          if (v > peak) peak = v;
          sum += d[i] * d[i]; n++;
        }
      }
      return { name: name, peak: +peak.toFixed(3), rms: +Math.sqrt(sum / n).toFixed(4), variants: set.length };
    });
  }

  window.HouseSound = {
    version: 2,
    unlock: unlock,
    play: play,
    render: render,
    tap: function () { play('tap'); },
    soft: function () { play('lift'); },
    lift: function () { play('lift'); },
    toggle: function () { play('toggle'); },
    pop: function () { play('pop'); },
    page: function () { play('page'); },
    seal: function () { play('seal'); },
    tear: function () { play('tear'); },
    unfold: function () { play('unfold'); },
    stamp: function () { play('stamp'); },
    print: function () { play('print'); },
    chime: function () { play('chime'); },
    sparkle: function () { play('sparkle'); },
    heart: function () { play('heart'); },
    door: function () { play('door'); },
    swoosh: function () { play('swoosh'); },
    write: function () { play('write'); },
    shutter: function () { play('shutter'); },
    success: function () { play('success'); },
    error: function () { play('error'); },
    names: Object.keys(SOUNDS),
    music: music,
    sfx: {
      off: function () { keep.sfx = 'off'; persist(); if (sfxGain) sfxGain.gain.value = 0; },
      on: function () { keep.sfx = 'on'; persist(); if (sfxGain) sfxGain.gain.value = 0.6; },
      toggle: function () { if (keep.sfx === 'off') { this.on(); return true; } this.off(); return false; },
      state: function () { return keep.sfx; }
    },
    debug: function () { return { sfx: stats.sfx, notes: stats.music, last: stats.last, music: musicPlaying, ctx: ctx ? ctx.state : 'none' }; }
  };
})();
