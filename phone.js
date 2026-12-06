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

  var Spare = 6, spares = [], make = document.createElement.bind(document);
  function bless() {
    while (spares.length < Spare) {
      var v = make('video');
      v.setAttribute('playsinline', '');
      v.preload = 'none';
      v.src = 'StreamingAssets/oms_intro.mp4';
      try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
      v.pause();
      v.removeAttribute('src');
      try { v.load(); } catch (e) {}
      spares.push(v);
    }
  }
  window.addEventListener('touchend', bless, true);
  window.addEventListener('click', bless, true);
  document.createElement = function (tag, options) {
    if (spares.length && String(tag).toLowerCase() === 'video') return spares.shift();
    return make(tag, options);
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
