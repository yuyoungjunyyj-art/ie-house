/* The Ie — prelaunch interactions */
(function () {
  'use strict';

  document.documentElement.classList.add('js');

  var clamp = function (v, a, b) { return Math.min(b === undefined ? 1 : b, Math.max(a === undefined ? 0 : a, v)); };
  var smooth = function (from, to, v) { var t = clamp((v - from) / (to - from)); return t * t * (3 - 2 * t); };
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* Cover: the film seen through the mark, opening as the page scrolls.
     The opening follows the scroll with a soft lag, so a quick flick still unfolds slowly. */
  var cover = document.querySelector('[data-cover]');
  var header = document.querySelector('[data-header]');
  var target = 0, eased = 0, frame = 0;
  var progress = function () {
    if (!cover) { return 0; }
    var rect = cover.getBoundingClientRect();
    return clamp(-rect.top / Math.max(rect.height - window.innerHeight, 1));
  };
  var paint = function (p) {
    if (still.matches) {
      ['--open', '--reveal', '--grow', '--fade'].forEach(function (v) { cover.style.setProperty(v, '1'); });
      return;
    }
    var opening = smooth(0.04, 0.82, p);
    cover.style.setProperty('--grow', String(1 + 9 * opening * opening * opening));
    cover.style.setProperty('--fade', String(smooth(0, 0.3, p)));
    cover.style.setProperty('--open', String(smooth(0.52, 0.8, p)));
    cover.style.setProperty('--reveal', String(smooth(0.82, 0.98, p)));
  };
  var draw = function () {
    frame = 0;
    if (cover) {
      target = progress();
      eased = still.matches ? target : eased + (target - eased) * 0.06;
      if (Math.abs(target - eased) < 0.0005) { eased = target; }
      paint(eased);
      if (eased !== target) { frame = requestAnimationFrame(draw); }
    }
    var coverEnd = cover ? cover.offsetTop + cover.offsetHeight - 72 : 8;
    var grounded = window.scrollY > coverEnd;
    header.classList.toggle('is-scrolled', grounded);
    var filmOpen = cover && (still.matches || parseFloat(cover.style.getPropertyValue('--open')) > 0.5);
    header.classList.toggle('is-on-film', !grounded && !!filmOpen);
  };
  var request = function () { if (!frame) { frame = requestAnimationFrame(draw); } };
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  still.addEventListener('change', request);
  if (cover) { eased = progress(); }
  draw();

  /* Motion signature (GSAP). Falls back to the CSS/IO reveal when GSAP
     is unavailable or the visitor prefers reduced motion. */
  var reducedMotion = still.matches;

  if (window.gsap && window.ScrollTrigger && !reducedMotion) {
    document.documentElement.classList.add('has-gsap');
    gsap.registerPlugin(ScrollTrigger);

    /* The large 家 drifts a touch slower than the page — ink on moving paper. */
    gsap.from('.belong__jp', {
      y: 70,
      ease: 'none',
      scrollTrigger: { trigger: '.belong', start: 'top bottom', end: 'bottom top', scrub: true }
    });

    /* Photographs settle into place: a slow exhale, not an entrance. */
    gsap.utils.toArray('[data-reveal]').forEach(function (img, i) {
      gsap.fromTo(img,
        { opacity: 0, y: 26, scale: 1.045 },
        {
          opacity: 1, y: 0, scale: 1,
          duration: 1.1,
          ease: 'power3.out',
          delay: (i % 3) * 0.08,
          scrollTrigger: { trigger: img, start: 'top 88%', once: true }
        });
    });
  } else if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
    document.querySelectorAll('[data-reveal]').forEach(function (el) { io.observe(el); });
  } else {
    document.querySelectorAll('[data-reveal]').forEach(function (el) { el.classList.add('is-in'); });
  }

  /* Respect reduced motion for the hero video */
  var video = document.querySelector('[data-hero-video]');
  if (video && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    video.removeAttribute('autoplay');
    video.pause();
  }

  /* Early-access form */
  var form = document.querySelector('[data-access-form]');
  if (form) {
    var done = form.querySelector('[data-access-done]');
    var error = form.querySelector('[data-access-error]');
    var finish = function (email, button) {
      done.hidden = false;
      button.disabled = true;
      email.disabled = true;
    };
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var email = form.querySelector('#ea-email');
      var button = form.querySelector('button[type="submit"]');
      var ok = email.value && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value);
      error.hidden = ok;
      if (!ok) { email.focus(); return; }
      /* Not connected yet: thank the visitor without sending or storing anything. */
      finish(email, button);
    });
  }
})();
