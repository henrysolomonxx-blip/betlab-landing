// Cinematic layer for the landing page: opening sequence, reveal-on-scroll,
// the living rank badges, and "the climb", a pinned scene where scrolling
// takes the rank badge from Bronze to GOAT.
//
// The rank badges are the app's own living badge engine
// (/badges/living-badge-4.js, the same file app.betlab.us draws its badges
// with). Each sits over a still picture of itself (/badges/*.webp, rendered
// from the same engine), so if the script cannot load or the canvas cannot
// draw, the still stays. With reduced motion the badges are drawn once, still.
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TIERS = ['bronze', 'silver', 'gold', 'platinum', 'diamond', 'sharp', 'legend', 'goat'];

  function makeBadge(host, opts) {
    var Engine = window.LivingBadge;
    if (!Engine) return null;
    try {
      var c = document.createElement('canvas');
      c.setAttribute('aria-hidden', 'true');
      if (!c.getContext || !c.getContext('2d')) return null;
      host.appendChild(c);
      var b = new Engine(c, { tier: opts.tier, live: !reduce, pad: 0.15, progress: opts.progress || 0 });
      var frame = b.frame;
      if (frame) {
        b.frame = function (ts) {
          try { frame.call(this, ts); } catch (e) { this.destroy(); c.remove(); host.classList.remove('on', 'living-on'); }
        };
      }
      return b;
    } catch (e) {
      return null;
    }
  }

  // Hero badge: alive, its rim most of the way to the next rank.
  document.querySelectorAll('.hero .living').forEach(function (host) {
    var b = makeBadge(host, { tier: host.getAttribute('data-tier') || 'gold', progress: Number(host.getAttribute('data-progress')) || 0 });
    if (b) requestAnimationFrame(function () { host.classList.add('on'); });
  });

  if (reduce || !('IntersectionObserver' in window)) return;
  var root = document.documentElement;
  root.classList.add('cine');

  // ---- reveal on scroll -------------------------------------------------
  function tag(selector, group) {
    document.querySelectorAll(selector).forEach(function (el, i) {
      el.classList.add('rv');
      el.style.setProperty('--d', group ? i % group : 0);
    });
  }
  tag('.section .head', 0);
  tag('.steps li', 3);
  tag('.how .phone', 0);
  tag('.card', 3);
  tag('.tiles > div', 3);
  tag('.soon', 0);
  tag('.claims > div', 3);
  tag('.faq details', 0);
  tag('.join-frame', 0);
  document.querySelectorAll('.card').forEach(function (card) {
    card.querySelectorAll('.duelist, .ach-row img, .tokens li, .reward').forEach(function (el, i) { el.style.setProperty('--n', i); });
  });
  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
    });
  }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('.rv').forEach(function (el) { seen.observe(el); });

  // ---- the climb --------------------------------------------------------
  var climb = document.querySelector('.climb');
  var bar = document.querySelector('.top-bar');
  if (!climb) return;
  var pin = climb.querySelector('.climb-pin');
  var stage = climb.querySelector('.climb-stage');
  var badges = climb.querySelectorAll('.climb-stage img');
  var lines = climb.querySelectorAll('.climb-line');
  var ticks = climb.querySelectorAll('.climb-rail li');
  var edge = climb.querySelector('.climb-edge');
  var hint = climb.querySelector('.climb-hint');
  var COLORS = ['217,154,99', '207,212,220', '245,181,58', '169,224,238', '142,197,255', '157,255,77', '255,122,138', '255,213,74'];
  var LAST = badges.length - 1;
  var HOLD = 0.3;        // share of each tier spent holding still before the next one grows through
  var TAIL = 0.5;        // extra hold on the final tier
  var G = 'radial-gradient(circle farthest-side at 50% 50%, ';

  // The living badge for the climb is made when the scene comes near the
  // screen and let go when it leaves, so nothing draws off screen.
  var live = null;
  var liveTier = -1;
  var near = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting && !live) {
        live = makeBadge(stage, { tier: TIERS[Math.max(0, liveTier)], progress: 0 });
        if (live) { stage.classList.add('living-on'); lastKey = ''; draw(); }
      } else if (!e.isIntersecting && live) {
        live.destroy();
        var c = stage.querySelector('canvas');
        if (c) { c.width = 0; c.height = 0; c.remove(); }
        live = null;
        stage.classList.remove('living-on');
      }
    });
  }, { rootMargin: '200px 0px' });
  near.observe(climb);

  function mask(el, value) { el.style.webkitMaskImage = value; el.style.maskImage = value; }
  function smooth(u) { return u * u * (3 - 2 * u); }

  var lastKey = '';
  function draw() {
    ticking = false;
    var rect = climb.getBoundingClientRect();
    var span = rect.height - window.innerHeight;
    var t = span > 0 ? Math.min(1, Math.max(0, -rect.top / span)) : 0;
    var p = Math.min(LAST, t * (LAST + TAIL));
    var cur = Math.min(LAST, Math.floor(p));
    var f = p - cur;
    var u = cur >= LAST ? 0 : Math.max(0, (f - HOLD) / (1 - HOLD));
    var key = cur + ':' + u.toFixed(3);
    if (key === lastKey) return;
    lastKey = key;
    var shown = u > 0.5 ? cur + 1 : cur;   // the copy changes as the new badge takes over

    if (live) {
      // The rim fills while the tier holds; past halfway the badge changes
      // into the next rank, the way it does on a rank-up in the app.
      if (shown !== liveTier) {
        // A fast scroll should not queue up every rank in between: the
        // badge finishes the change it is in, then goes to where you are.
        if (live.morph && live.queue) live.queue.length = 0;
        live.setTier(TIERS[shown], 0.9);
        liveTier = shown;
      }
      live.setProgress(shown === cur ? Math.min(1, f / 0.65) : 0);
    } else {
      liveTier = shown;
      var r = 150 * smooth(u);
      for (var i = 0; i < badges.length; i++) {
        var b = badges[i];
        if (i === cur) {
          b.style.opacity = '1';
          mask(b, u > 0 ? G + 'transparent ' + (r - 3) + '%, #000 ' + r + '%)' : '');
          b.style.transform = '';
        } else if (i === cur + 1 && u > 0) {
          b.style.opacity = '1';
          mask(b, G + '#000 ' + (r - 3) + '%, transparent ' + r + '%)');
          b.style.transform = 'scale(' + (1 + 0.05 * Math.sin(Math.PI * u)) + ')';
        } else {
          b.style.opacity = '0';
        }
      }
      if (u > 0 && r < 135) {
        edge.style.opacity = '1';
        edge.style.background = G + 'transparent ' + (r - 9) + '%, rgba(255,255,255,0.3) ' + (r - 3) + '%, #fff ' + (r - 0.5) + '%, transparent ' + (r + 1.5) + '%)';
      } else {
        edge.style.opacity = '0';
      }
    }

    var x = cur + (u > 0 ? smooth(u) : 0);
    for (var j = 0; j < lines.length; j++) {
      var d = x - j;
      var o = Math.max(0, 1 - Math.abs(d) * 1.9);
      lines[j].style.opacity = o.toFixed(3);
      lines[j].style.transform = 'translateY(' + (-d * 46).toFixed(1) + 'px)';
      lines[j].setAttribute('aria-hidden', j === shown ? 'false' : 'true');
    }
    for (var k = 0; k < ticks.length; k++) {
      ticks[k].style.background = k <= shown ? 'rgb(' + COLORS[k] + ')' : '';
    }
    pin.style.setProperty('--glow', COLORS[shown]);
    if (hint) hint.style.opacity = t > 0.02 ? '0' : '1';
  }

  var ticking = false;
  function onScroll() {
    if (bar) bar.classList.toggle('scrolled', window.scrollY > 8);
    if (!ticking) { ticking = true; requestAnimationFrame(draw); }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
})();
