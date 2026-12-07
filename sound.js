// Dice Towers web page: a soft limiter in front of the speakers (Tools/web-page/sound.js, added by Editor/WebBuild.cs).
// A browser plays Unity's sounds with no limit: when many hits, coins and the music meet, the sum went past full
// scale and crackled. Everything Unity sends to the speakers now goes through one compressor that holds the peaks
// down. It runs before the game starts (it wraps AudioNode.connect), so nothing in the game changes.
(function () {
  if (!window.AudioNode || !window.DynamicsCompressorNode) return;
  var limiters = new WeakMap();
  function limiterFor(ctx) {
    var l = limiters.get(ctx);
    if (l) return l;
    l = ctx.createDynamicsCompressor();
    l.threshold.value = -9;  // dB: below this nothing changes
    l.knee.value = 6;
    l.ratio.value = 12;
    l.attack.value = 0.003;
    l.release.value = 0.2;
    connect.call(l, ctx.destination);
    limiters.set(ctx, l);
    (window.__dtContexts = window.__dtContexts || []).push(ctx);
    return l;
  }
  var connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (target) {
    if (target instanceof AudioDestinationNode && !(this instanceof DynamicsCompressorNode)) {
      try { arguments[0] = limiterFor(target.context); } catch (e) { }
    }
    return connect.apply(this, arguments);
  };
})();

// Full screen on desktop: the browser can refuse it ("not granted"), for example when the click is not a real
// user tap. Unity shows that as a scary "An error occurred" box. It is harmless: swallow it before Unity sees it.
(function () {
  window.addEventListener('unhandledrejection', function (e) {
    var r = e && e.reason; var s = String((r && r.message) || r || '');
    if (/not granted|permissions check failed|fullscreen/i.test(s)) { e.preventDefault(); e.stopImmediatePropagation(); console.warn('full screen refused: ' + s); }
  }, true);
})();

// Sound must work like in the Unity Editor, also on an iPhone (Roey 2026-12-07: logo and title were silent).
// A phone gives a page no sound at all until the first touch. So:
//  1. the game asks DT_soundReady() at launch (Plugins/DiceTowersWeb.jslib): before the first touch it shows
//     TAP TO START, and only then starts the logo film and the music - all of it heard;
//  2. every touch, and coming back to the page (after a call, the lock screen, another app), wakes the sound
//     again if the phone stopped it ("suspended" / "interrupted").
(function () {
  var tapped = false;
  function ctxs() { return window.__dtContexts || []; }
  window.DT_soundReady = function () {
    if (tapped) return true;
    var c = ctxs();
    for (var i = 0; i < c.length; i++) if (c[i].state === 'running') return true;
    return false;
  };
  function wake() {
    var c = ctxs();
    for (var i = 0; i < c.length; i++) {
      if (c[i].state !== 'running' && c[i].state !== 'closed') { try { var p = c[i].resume(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
    }
  }
  function touched() { tapped = true; wake(); }
  ['touchend', 'pointerup', 'mousedown', 'keydown', 'click'].forEach(function (t) { window.addEventListener(t, touched, true); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { wake(); setTimeout(wake, 300); } });
  window.addEventListener('pageshow', wake);
  window.addEventListener('focus', wake);
})();
