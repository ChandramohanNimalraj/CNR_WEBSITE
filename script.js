// ---------- Theme toggle ----------
(function () {
  const root = document.documentElement;
  const toggle = document.getElementById('theme-toggle');

  function setTheme(theme) {
    root.setAttribute('data-theme', theme);
    toggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    try { localStorage.setItem('theme', theme); } catch (e) { /* storage unavailable */ }
  }

  toggle.setAttribute('aria-label',
    root.getAttribute('data-theme') === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');

  toggle.addEventListener('click', function () {
    setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  });
})();

// ---------- Mobile menu ----------
(function () {
  const btn = document.getElementById('menu-toggle');
  const links = document.getElementById('nav-links');

  function close() {
    links.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Open menu');
  }

  btn.addEventListener('click', function () {
    const open = links.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });

  links.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', close); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  window.addEventListener('resize', function () { if (window.innerWidth > 1060) close(); });
})();

// ---------- Header border on scroll + active nav link ----------
(function () {
  const header = document.querySelector('.site-header');
  const navLinks = Array.from(document.querySelectorAll('.nav-links a'));
  const sections = navLinks
    .map(function (a) { return document.querySelector(a.getAttribute('href')); })
    .filter(Boolean);

  function onScroll() {
    header.classList.toggle('scrolled', window.scrollY > 8);

    // The active section is the last one whose top has passed below the header
    const offset = header.offsetHeight + 40;
    let current = null;
    sections.forEach(function (s) {
      if (s.getBoundingClientRect().top - offset <= 0) current = s.id;
    });
    // At the very bottom, highlight the last section (Contact)
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
      current = sections[sections.length - 1].id;
    }

    navLinks.forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('href') === '#' + current);
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();

// ---------- Gallery filters ----------
(function () {
  const buttons = document.querySelectorAll('.filter');
  const items = document.querySelectorAll('.gallery .ph');

  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const f = btn.dataset.filter;
      buttons.forEach(function (b) { b.classList.toggle('active', b === btn); });
      items.forEach(function (it) { it.hidden = !(f === 'all' || it.dataset.cat === f); });
    });
  });
})();

// ---------- Lightbox ----------
(function () {
  const box = document.getElementById('lightbox');
  const img = box.querySelector('img');
  const vid = box.querySelector('video');
  const cap = box.querySelector('figcaption');
  let group = [];
  let index = 0;
  let lastFocus = null;

  function show(i) {
    index = (i + group.length) % group.length;
    const a = group[index];
    const isVideo = a.hasAttribute('data-video');
    vid.pause();
    img.hidden = isVideo;
    vid.hidden = !isVideo;
    if (isVideo) {
      img.removeAttribute('src');
      vid.src = a.getAttribute('href');
      vid.play().catch(function () { /* autoplay blocked: user can press play */ });
    } else {
      vid.removeAttribute('src');
      vid.load();
      img.src = a.getAttribute('href');
      img.alt = a.querySelector('img').alt;
    }
    cap.textContent = a.dataset.caption || '';
    const multi = group.length > 1;
    box.querySelector('.lb-prev').hidden = !multi;
    box.querySelector('.lb-next').hidden = !multi;
  }

  function open(links, i) {
    group = links;
    lastFocus = document.activeElement;
    show(i);
    box.hidden = false;
    document.body.classList.add('no-scroll');
    box.querySelector('.lb-close').focus();
  }

  function close() {
    box.hidden = true;
    vid.pause();
    vid.removeAttribute('src');
    vid.load();
    img.removeAttribute('src');
    document.body.classList.remove('no-scroll');
    if (lastFocus) lastFocus.focus();
  }

  // Groups: each [data-gallery] container (only visible items), plus single photos
  document.addEventListener('click', function (e) {
    const a = e.target.closest('[data-gallery] .ph, [data-gallery-single]');
    if (!a) return;
    e.preventDefault();
    const container = a.closest('[data-gallery]');
    const links = container
      ? Array.from(container.querySelectorAll('.ph')).filter(function (x) { return !x.hidden; })
      : [a];
    open(links, links.indexOf(a));
  });

  box.querySelector('.lb-close').addEventListener('click', close);
  box.querySelector('.lb-prev').addEventListener('click', function () { show(index - 1); });
  box.querySelector('.lb-next').addEventListener('click', function () { show(index + 1); });
  box.addEventListener('click', function (e) { if (e.target === box) close(); });

  document.addEventListener('keydown', function (e) {
    if (box.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft' && group.length > 1) show(index - 1);
    else if (e.key === 'ArrowRight' && group.length > 1) show(index + 1);
  });

  // Basic swipe support on touch screens
  let startX = null;
  box.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', function (e) {
    if (startX === null || group.length < 2) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
    startX = null;
  });
})();

// ---------- Motion: typing line, counters, scroll reveal ----------
(function () {
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Typing effect in the hero
  const el = document.getElementById('typed');
  if (el && !reduce) {
    const words = el.dataset.words.split('|').map(function (w) {
      const t = document.createElement('textarea'); t.innerHTML = w; return t.value;
    });
    let wi = 0, ci = words[0].length, deleting = true;
    function tick() {
      const word = words[wi];
      if (deleting) {
        ci--;
        el.textContent = word.slice(0, ci);
        if (ci === 0) { deleting = false; wi = (wi + 1) % words.length; }
        setTimeout(tick, 35);
      } else {
        const next = words[wi];
        ci++;
        el.textContent = next.slice(0, ci);
        if (ci === next.length) { deleting = true; setTimeout(tick, 1900); }
        else setTimeout(tick, 70);
      }
    }
    setTimeout(tick, 2200);
  }

  // Count-up numbers in the highlight boxes
  const counters = document.querySelectorAll('[data-count]');
  function runCount(node) {
    const target = parseFloat(node.dataset.count);
    const dec = parseInt(node.dataset.decimals || '0', 10);
    const start = performance.now(), dur = 1400;
    function frame(now) {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      node.textContent = (target * eased).toFixed(dec);
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // Scroll reveal for content blocks
  const targets = document.querySelectorAll(
    '.section .section-title, .entry, .story-card, .pubs li, .card, .trophies li, .intl-feature, .about-lead, .about-collage, ' +
    '.skills > div, .certs .cert, .gallery .ph, .contact-list li, .subhead'
  );

  if (!('IntersectionObserver' in window) || reduce) return;

  targets.forEach(function (t) { t.classList.add('reveal'); });
  const io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      const t = e.target;
      // small stagger for items in the same row
      const sibs = t.parentElement ? Array.prototype.indexOf.call(t.parentElement.children, t) : 0;
      const delay = Math.min(sibs % 4, 3) * 80;
      t.style.transitionDelay = delay + 'ms';
      t.classList.add('in');
      io.unobserve(t);
      // hand control back to the element's own hover transitions
      setTimeout(function () {
        t.classList.remove('reveal', 'in');
        t.style.transitionDelay = '';
      }, 800 + delay);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  targets.forEach(function (t) { io.observe(t); });

  const cio = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { runCount(e.target); cio.unobserve(e.target); }
    });
  }, { threshold: 0.6 });
  counters.forEach(function (c) { cio.observe(c); });
})();

// Floating back-to-top button + laurel "light up" on scroll
(function () {
  const fab = document.querySelector('.fab-top');
  if (fab) {
    const toggle = function () { fab.classList.toggle('show', window.scrollY > 700); };
    window.addEventListener('scroll', toggle, { passive: true });
    toggle();
  }
  const trophies = document.querySelectorAll('.trophy');
  if (!('IntersectionObserver' in window)) {
    trophies.forEach(function (t) { t.classList.add('lit'); });
    return;
  }
  const lio = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('lit'); lio.unobserve(e.target); }
    });
  }, { threshold: 0.35 });
  trophies.forEach(function (t) { lio.observe(t); });
})();
