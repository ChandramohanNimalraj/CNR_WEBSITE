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
