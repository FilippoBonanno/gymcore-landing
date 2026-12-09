// GymCore landing v3: schede per ruolo, video degli esercizi che partono quando sono visibili, animazioni GSAP.
// Senza JS: pannelli tutti visibili uno sotto l'altro. Con "riduci movimento": niente animazioni né video in autoplay.
(function () {
  var root = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var saveData = navigator.connection && navigator.connection.saveData;

  // Video: caricati e avviati solo quando entrano nello schermo, fermati quando escono.
  function loadIn(scope) {
    if (reduce || saveData) return;
    (scope || document).querySelectorAll('video[data-src]').forEach(function (v) {
      if (!v.closest('[hidden]') && !v.getAttribute('src')) v.src = v.getAttribute('data-src');
    });
  }
  var heroVideo = document.querySelector('.intro2 .phone-motion');
  if (heroVideo && (reduce || saveData)) { heroVideo.removeAttribute('autoplay'); heroVideo.pause(); }
  if ('IntersectionObserver' in window && !reduce && !saveData) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) {
          if (!v.getAttribute('src') && v.getAttribute('data-src')) v.src = v.getAttribute('data-src');
          var p = v.play(); if (p && p.catch) p.catch(function () {});
        } else { v.pause(); }
      });
    }, { rootMargin: '120px 0px' });
    document.querySelectorAll('video').forEach(function (v) { io.observe(v); });
  }

  // Ingrandimento delle schermate: click o Invio sull'anteprima, chiude con Esc, X o clic fuori.
  var shots = document.querySelectorAll('.shot img, .laptop-screen img, .phone-screen img');
  if (shots.length && typeof HTMLDialogElement !== 'undefined') {
    var dlg = document.createElement('dialog');
    dlg.className = 'lightbox';
    dlg.setAttribute('aria-label', 'Schermata ingrandita');
    dlg.innerHTML = '<button type="button" class="lightbox-x" aria-label="Chiudi">×</button><img alt="">';
    document.body.appendChild(dlg);
    var big = dlg.querySelector('img');
    var lastFocus = null;
    var openBox = function (img) {
      lastFocus = document.activeElement;
      big.src = img.currentSrc || img.src;
      big.alt = img.alt || 'Schermata di GymCore';
      big.className = img.naturalHeight > img.naturalWidth ? 'is-tall' : '';
      dlg.showModal();
    };
    shots.forEach(function (img) {
      img.classList.add('zoomable');
      img.tabIndex = 0;
      img.setAttribute('role', 'button');
      img.setAttribute('aria-label', 'Ingrandisci: ' + (img.alt || 'schermata'));
      img.addEventListener('click', function () { openBox(img); });
      img.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openBox(img); } });
    });
    dlg.addEventListener('click', function (e) { if (e.target !== big) dlg.close(); });
    dlg.addEventListener('close', function () { if (dlg.open) return; big.removeAttribute('src'); if (lastFocus && lastFocus.focus) lastFocus.focus(); });
  }

  // Schede Titolare / Trainer / Cliente (tablist accessibile con le frecce). Stato sincrono; l'effetto e' solo il fromTo.
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
  var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
  if (tabs.length) {
    root.classList.add('js-tabs');
    var select = function (i, focus, animate) {
      tabs.forEach(function (t, j) {
        var on = i === j;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        panels[j].hidden = !on;
      });
      if (focus) tabs[i].focus();
      loadIn(panels[i]);
      if (animate && window.gsap && !reduce) {
        gsap.fromTo(panels[i].querySelectorAll('.shot, .phone-dev, .feat li, .h3'), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.04, ease: 'power3.out', clearProps: 'transform,opacity' });
      }
      if (animate && window.ScrollTrigger && !reduce) ScrollTrigger.refresh();
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i, false, true); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') select((i + 1) % tabs.length, true, true);
        if (e.key === 'ArrowLeft') select((i - 1 + tabs.length) % tabs.length, true, true);
      });
    });
    select(0, false, false);
  }

  // Da qui in giu' tutto GSAP: con "riduci movimento" o senza GSAP/CDN si esce prima e il contenuto resta visibile.
  if (reduce || !window.gsap || !window.ScrollTrigger) { root.classList.remove('motion'); return; }
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  var mm = gsap.matchMedia();
  var small = innerWidth <= 560;

  // Primo schermo: titolo riga per riga, testo, CTA, nota, poi portatile e telefono.
  gsap.timeline({ defaults: { ease: 'power3.out' } })
    .fromTo('.intro-title .line > span', { yPercent: 110, y: 0 }, { yPercent: 0, y: 0, duration: 0.9, stagger: 0.12 })
    .to('.intro2-text .lead', { opacity: 1, y: 0, duration: 0.7 }, '-=0.5')
    .to('.intro2-cta', { opacity: 1, y: 0, duration: 0.7 }, '>-0.6')
    .to('.intro2-note', { opacity: 1, y: 0, duration: 0.6 }, '>-0.5')
    .to('.devices .laptop', { opacity: 1, y: 0, duration: 1, ease: 'expo.out' }, 0.35)
    .to('.devices .phone-dev', { opacity: 1, x: 0, duration: 1, ease: 'expo.out' }, 0.65);

  // Scrub del primo schermo: i dispositivi salgono a velocita' diverse; su touch/stretto un leggero rialzo 3D.
  mm.add({ desk: '(min-width: 901px)', mob: '(max-width: 900px)', coarse: '(pointer: coarse)' }, function (ctx) {
    var d = ctx.conditions.desk;
    var tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.intro2', start: 'top top', end: 'bottom top', scrub: true } });
    tl.to('.devices .laptop', { yPercent: d ? 6 : 3 }, 0)
      .to('.devices .phone-dev', { yPercent: d ? -18 : -8 }, 0);
    if (ctx.conditions.mob || ctx.conditions.coarse) {
      tl.to('.devices', { rotationX: 5, transformPerspective: 1400, transformOrigin: '50% 70%' }, 0);
    }
  });

  // Tilt al puntatore (solo desktop con mouse): quickTo, mai in conflitto con lo scrub (condizioni esclusive).
  mm.add('(min-width: 901px) and (hover: hover) and (pointer: fine)', function () {
    var hero = document.querySelector('.intro2');
    gsap.set('.devices', { transformPerspective: 1400, transformOrigin: '50% 70%' });
    var ry = gsap.quickTo('.devices', 'rotationY', { duration: 0.8, ease: 'power3.out' });
    var rx = gsap.quickTo('.devices', 'rotationX', { duration: 0.8, ease: 'power3.out' });
    var move = function (e) {
      var r = hero.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 8);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 5);
    };
    var leave = function () { ry(0); rx(0); };
    hero.addEventListener('pointermove', move);
    hero.addEventListener('pointerleave', leave);
    return function () { hero.removeEventListener('pointermove', move); hero.removeEventListener('pointerleave', leave); };
  });

  // Reveal: ogni blocco entra una sola volta. clearProps toglie lo stile inline a fine tween.
  function rv(targets, trigger, vars, start) {
    var v = { y: 32, opacity: 0, duration: 0.8, ease: 'power3.out', clearProps: 'transform,opacity',
      scrollTrigger: { trigger: trigger, start: start || 'top 80%', once: true } };
    for (var k in vars) v[k] = vars[k];
    gsap.from(targets, v);
  }
  var head = { stagger: 0.1 };
  rv('.trust-list li', '.trust', { duration: 0.8, stagger: 0.07 });
  rv('#ruoli .h2, #ruoli .body-lg', '#ruoli', head);
  rv('#ruoli .tabs', '#ruoli .tabs', { y: 24, duration: 0.7 });
  rv('#pan-tit .shot, #pan-tit .h3, #pan-tit .feat li', '#pan-tit', { y: 24, duration: 0.7, stagger: 0.05 }, 'top 85%');
  rv('#esercizi .h2, #esercizi .lead-muted', '#esercizi', head);
  gsap.from('.moves-grid li', { opacity: 0, y: 24, scale: 0.94, duration: 0.7, ease: 'power3.out', stagger: { each: 0.08, from: 'start' }, clearProps: 'transform,opacity', scrollTrigger: { trigger: '.moves-grid', start: 'top 80%', once: true } });
  rv('#automatico .h2, #automatico .body-lg', '#automatico', head);
  gsap.from('.notif', { x: small ? 40 : 60, opacity: 0, duration: 0.7, ease: 'back.out(1.2)', stagger: 0.25, clearProps: 'transform,opacity', scrollTrigger: { trigger: '.notifs', start: 'top 75%', once: true } });
  rv('#corsi .h2, #corsi .lead-muted', '#corsi', head);
  rv('#privacy .h2', '#privacy', {});
  rv('#privacy .checks li', '#privacy .checks', { y: 24, duration: 0.7, stagger: 0.1 });
  // Schermate: tendina all'ingresso (clip-path, come baseline).
  ['#corsi .shot', '#privacy .shot'].forEach(function (s) {
    gsap.fromTo(s, { clipPath: 'inset(12% 0% 12% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power3.inOut', scrollTrigger: { trigger: s, start: 'top 85%', once: true } });
  });
  rv('#prezzo .split-head .h2, #prezzo .split-head .body-lg', '#prezzo', head);
  rv('.founders', '.founders', { duration: 0.9 }, 'top 85%');
  rv('.plans li', '.plans', { duration: 0.7, stagger: 0.08 });
  rv('#domande .h2', '#domande', {});
  rv('.faq details', '.faq', { y: 24, duration: 0.7, stagger: 0.07 });
  rv('#demo .h2, #demo .lead-muted', '#demo', head);
  rv('.contact-cards li', '.contact-cards', { y: 24, duration: 0.7, stagger: 0.08 });
  rv('.closing-move', '.closing-move', { duration: 0.9 });

  // Telefono dei corsi: parallasse a scrub.
  mm.add({ desk: '(min-width: 901px)', mob: '(max-width: 900px)' }, function (ctx) {
    var d = ctx.conditions.desk;
    gsap.fromTo('.courses-media .phone-dev', { yPercent: d ? 14 : 8 }, { yPercent: d ? -8 : -4, ease: 'none', scrollTrigger: { trigger: '.courses', start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  // Nome in fondo: arriva a progress 1 a fine pagina.
  gsap.from('.foot-mark', { yPercent: 40, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'max', scrub: true } });

  // Ricalcolo dopo font, immagini e cambi di altezza.
  var refresh = function () { ScrollTrigger.refresh(); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
  window.addEventListener('load', refresh);
  if ('ResizeObserver' in window) {
    var lastH = document.body.scrollHeight, tid;
    new ResizeObserver(function () {
      var h = document.body.scrollHeight;
      if (Math.abs(h - lastH) < 40) return;
      lastH = h; clearTimeout(tid); tid = setTimeout(refresh, 200);
    }).observe(document.body);
  }

  // Link interni: scroll fluido in JS, sotto l'header sticky (#top torna in cima).
  var bar = document.querySelector('header.bar');
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      var t = id.length > 1 && document.querySelector(id);
      if (!t) return;
      e.preventDefault();
      var top = id === '#top' ? 0 : t.getBoundingClientRect().top + window.scrollY - (bar ? bar.offsetHeight : 0);
      window.scrollTo({ top: top, behavior: 'smooth' });
      history.replaceState(null, '', id);
    });
  });
})();
