// Dice Towers web page: full screen on an iPhone (copied next to index.html by Editor/WebBuild.cs).
// An iPhone browser cannot put a web game in full screen (only videos). What works there:
//  1. the game opened on its own page (not inside the itch.io page), in landscape: the bars almost vanish;
//  2. that page added to the Home Screen: it opens like an app, with no bars at all (the meta tags in index.html).
// This shows a small button that leads there. Other phones and computers use the real full screen.

// iPhone / iPad sound (Roey 2026-12-06: "some films have sound and some don't"):
//  1. the ring/silent switch mutes the game's own sound (music, clicks) but not the films: "playback" makes
//     the page sound like a video app, so everything is heard (Safari 16.4+; older ones skip it);
//  2. Unity makes a new <video> for every film, and an iPhone only lets a video play with sound when it was
//     started by a touch: films that start on their own (the next story film, under the black) came out silent.
//     So every touch "blesses" a few spare videos (play inside the touch), and Unity gets those when it asks
//     for a new one (the blessing stays with the video when its film changes).
(function () {
  var apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  if (!apple) return;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}

  // Unity makes its film players early (the story films right at launch, before any touch) and starts them later
  // from its own frame, never inside a touch: an iPhone then plays them silent or not at all (Roey 2026-12-07:
  // "no sound in the trailer", three times). So:
  //  - every video Unity makes is kept in a list;
  //  - every touch "blesses" each one that is not playing (play + pause inside the touch, with sound on):
  //    from then on the iPhone lets it play with sound whenever Unity starts it;
  //  - a video Unity wanted to play but the phone held back is started for real inside the next touch;
  //  - a video made after the last touch gets a spare that was blessed by it.
  var Spare = 12, spares = [], made = [], make = document.createElement.bind(document), quiet = false;
  var P = HTMLMediaElement.prototype, play = P.play, pause = P.pause;
  P.play = function () {
    if (!quiet) this.__want = true;
    var me = this, p = play.apply(this, arguments);
    if (!quiet && p && p.catch) p.catch(function (e) { if (e && e.name === 'NotAllowedError') me.__held = true; });
    return p;
  };
  P.pause = function () { if (!quiet) this.__want = false; return pause.apply(this, arguments); };
  function bless1(v) {
    var m = v.muted; quiet = true;
    try { v.muted = false; var p = play.call(v); if (p && p.catch) p.catch(function () {}); pause.call(v); } catch (e) {}
    try { v.muted = m; } catch (e) {}
    quiet = false;
  }
  function bless() {
    for (var i = 0; i < made.length; i++) {
      var v = made[i];
      if (v.__held && v.__want && v.paused) { v.__held = false; try { var p = play.call(v); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
      else if (v.paused && !v.__want) bless1(v);
    }
    while (spares.length < Spare) {
      var s = make('video');
      s.setAttribute('playsinline', '');
      s.preload = 'none';
      s.src = 'StreamingAssets/oms_intro.mp4';
      bless1(s);
      s.removeAttribute('src');
      s.preload = 'auto'; // (Unity waits for the film to load: a spare left on 'none' never got ready - the logo and story films 2-6 were skipped)
      try { s.load(); } catch (e) {}
      spares.push(s);
    }
  }
  // An iPhone ignores a video's volume (always full): Unity's soft fades between the story films did nothing,
  // so every cut jumped (Roey 2026-12-07: "the passes from scene to scene are bad"). So a film's sound is sent
  // through the page's sound engine (WebAudio), where a volume works: setting video.volume moves that gain.
  var desc = Object.getOwnPropertyDescriptor(P, 'volume');
  function gainOf(v) {
    if (v.__gain) return v.__gain;
    var c = (window.__dtContexts || [])[0];
    if (!c || !c.createMediaElementSource) return null;
    try {
      var src = c.createMediaElementSource(v), g = c.createGain();
      src.connect(g); g.connect(c.destination);
      v.__gain = g;
      desc.set.call(v, 1);
      return g;
    } catch (e) { return null; }
  }
  if (desc && desc.set) Object.defineProperty(P, 'volume', {
    configurable: true,
    get: function () { return this.__vol === undefined ? desc.get.call(this) : this.__vol; },
    set: function (x) {
      this.__vol = x;
      var g = made.indexOf(this) >= 0 ? gainOf(this) : null;
      if (g) { try { g.gain.setTargetAtTime(x, g.context.currentTime, 0.015); } catch (e) { g.gain.value = x; } }
      else desc.set.call(this, x);
    }
  });

  window.__dtVideos = made; // (test tools look at these)
  window.addEventListener('touchend', bless, true);
  window.addEventListener('click', bless, true);
  document.createElement = function (tag, options) {
    if (String(tag).toLowerCase() !== 'video') return make(tag, options);
    var v = spares.length ? spares.shift() : make(tag, options);
    made.push(v);
    if (made.length > 40) made.shift();
    return v;
  };
})();

(function () {
  var ios = /iPhone|iPod/.test(navigator.userAgent);
  var app = window.navigator.standalone === true || window.matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
  var framed = window.top !== window.self;
  if (!ios || app) return;
  try { if (localStorage.getItem('dt.fullHint') === 'no') return; } catch (e) {}

  var css = '#dt-full{position:fixed;top:max(8px,env(safe-area-inset-top));right:max(8px,env(safe-area-inset-right));z-index:999;' +
    'font:bold 15px Arial,sans-serif;color:#fff;background:rgba(30,18,60,.88);border:2px solid #f5c542;border-radius:14px;' +
    'padding:8px 12px;display:flex;gap:10px;align-items:center;-webkit-user-select:none;user-select:none}' +
    '#dt-full b{color:#f5c542}#dt-full .x{opacity:.7;padding:0 4px}' +
    '#dt-steps{position:fixed;inset:0;z-index:1000;background:rgba(0,0,0,.82);color:#fff;display:none;align-items:center;' +
    'justify-content:center;text-align:center;font:bold 20px Arial,sans-serif;line-height:1.6;padding:20px}' +
    '#dt-steps b{color:#f5c542}';
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  var bar = document.createElement('div');
  bar.id = 'dt-full';
  bar.innerHTML = '<span>&#x26F6; <b>FULL SCREEN</b></span><span class="x">&#x2715;</span>';
  document.body.appendChild(bar);

  var steps = document.createElement('div');
  steps.id = 'dt-steps';
  steps.innerHTML = '<div>For full screen on iPhone:<br>1. Tap the <b>Share</b> button &#x2B06;&#xFE0E; of Safari<br>' +
    '2. Tap <b>Add to Home Screen</b><br>3. Play from the new <b>Dice Towers</b> icon!<br><br><small>(tap to close)</small></div>';
  document.body.appendChild(steps);

  function hide() { bar.style.display = 'none'; }
  bar.querySelector('.x').addEventListener('click', function (e) {
    e.stopPropagation();
    hide();
    try { localStorage.setItem('dt.fullHint', 'no'); } catch (err) {}
  });
  bar.addEventListener('click', function () {
    // inside the itch.io page: open the game's own fixed page (Tools/deploy-web.sh): there it fills the screen and can go on the Home Screen
    if (framed) { window.open('https://roeyokanin.github.io/dice-towers/', '_blank'); return; }
    steps.style.display = 'flex';
  });
  steps.addEventListener('click', function () { steps.style.display = 'none'; });
  // (out of the way once the player is playing)
  setTimeout(hide, 45000);
})();
