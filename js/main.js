(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Hero entrance */
  var hero = document.querySelector('.hero');
  setTimeout(function () { hero.classList.add('is-loaded'); }, 60);

  /* Header: compact after scroll, hides on scroll down, returns on scroll up */
  var header = document.getElementById('header');
  var lastY = window.scrollY;
  var drawerOpen = false;

  /* Scroll-linked effects */
  var heroMedia = document.querySelector('.hero__media');
  var aboutImg = document.querySelector('.about__media img');

  var ticking = false;
  function onScroll() {
    var y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 24);
    if (!drawerOpen) {
      if (y > lastY + 4 && y > 480) header.classList.add('is-hidden');
      else if (y < lastY - 4 || y < 480) header.classList.remove('is-hidden');
    }
    lastY = y;

    var vh = window.innerHeight;
    if (!reduce) {
      if (heroMedia && y < vh * 1.2) {
        heroMedia.style.transform = 'translate3d(0,' + Math.min(y * 0.05, 14).toFixed(1) + 'px,0)';
      }
      if (aboutImg) {
        var r = aboutImg.parentNode.getBoundingClientRect();
        if (r.bottom > 0 && r.top < vh) {
          var p = (r.top + r.height / 2 - vh / 2) / vh;
          aboutImg.style.transform = 'translate3d(0,' + (p * -48).toFixed(1) + 'px,0)';
        }
      }
    }
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* Mobile drawer: buttons, Esc, swipe to the right to close */
  var drawer = document.getElementById('drawer');
  var panel = drawer.querySelector('.drawer__panel');
  var openBtn = document.querySelector('[data-drawer-open]');
  var lastFocus = null;

  function openDrawer() {
    lastFocus = document.activeElement;
    drawerOpen = true;
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    openBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    setTimeout(function () { panel.querySelector('button').focus(); }, 50);
  }
  function closeDrawer() {
    drawerOpen = false;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    openBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    panel.style.transform = '';
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }
  openBtn.addEventListener('click', openDrawer);
  drawer.querySelectorAll('[data-drawer-close]').forEach(function (el) {
    el.addEventListener('click', closeDrawer);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && drawerOpen) closeDrawer();
  });

  var startX = 0, startY = 0, dx = 0, dragging = false;
  panel.addEventListener('touchstart', function (e) {
    startX = e.touches[0].clientX; startY = e.touches[0].clientY; dx = 0; dragging = true;
  }, { passive: true });
  panel.addEventListener('touchmove', function (e) {
    if (!dragging) return;
    dx = e.touches[0].clientX - startX;
    var dy = e.touches[0].clientY - startY;
    if (Math.abs(dy) > Math.abs(dx) && dx < 12) return;
    if (dx > 0) { panel.style.transition = 'none'; panel.style.transform = 'translateX(' + dx + 'px)'; }
  }, { passive: true });
  panel.addEventListener('touchend', function () {
    dragging = false;
    panel.style.transition = '';
    if (dx > panel.offsetWidth * 0.25) closeDrawer();
    else panel.style.transform = '';
  });

  /* Map: tilts slightly towards the cursor */
  var mapBox = document.querySelector('.steps-map');
  if (mapBox && !reduce && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    mapBox.addEventListener('mousemove', function (e) {
      var r = mapBox.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      mapBox.style.transition = 'transform .45s cubic-bezier(.22,1,.36,1), opacity 1.1s';
      mapBox.style.transform = 'perspective(1100px) rotateX(' + (-y * 7).toFixed(2) + 'deg) rotateY(' + (x * 7).toFixed(2) + 'deg)';
    });
    mapBox.addEventListener('mouseleave', function () {
      mapBox.style.transition = 'transform .9s cubic-bezier(.22,1,.36,1), opacity 1.1s';
      mapBox.style.transform = 'perspective(1100px) rotateX(0deg) rotateY(0deg)';
    });
  }

  /* FAQ accordion */
  document.querySelectorAll('.qa__q').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var item = btn.closest('.qa');
      var open = !item.classList.contains('is-open');
      item.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
  });

  /* Video capsule: load and play only while visible */
  var videos = document.querySelectorAll('video[data-src]');
  if ('IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var v = entry.target;
        if (entry.isIntersecting) {
          if (!v.src) { v.src = v.getAttribute('data-src'); }
          if (!reduce) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }
        } else if (!v.paused) {
          v.pause();
        }
      });
    }, { rootMargin: '200px 0px' });
    videos.forEach(function (v) { vio.observe(v); });
  }

  /* Reveal on scroll */
  var items = document.querySelectorAll('.reveal, .footer__mark');
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('is-in'); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.06 });
  items.forEach(function (el) { io.observe(el); });
})();
