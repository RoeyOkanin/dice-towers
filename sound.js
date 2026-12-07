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
