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

  /* Service window: opens from a card, closes by the cross, the dark area, Esc,
     the phone's Back button, or a swipe down on phones */
  var modal = document.getElementById('svc-modal');
  if (modal && typeof modal.showModal === 'function') {
    var mPanel = modal.querySelector('.svc-modal__panel');
    var overlay = modal.querySelector('.svc-modal__overlay');
    var arts = modal.querySelectorAll('.svc');
    var root = document.documentElement;
    var current = null, closeTimer = null, pushed = false, backPending = false;
    var onOpen = {};  /* per-window hooks, e.g. reset the picker */
    /* a page reloaded while the window was open keeps our mark in history: clear it */
    if (history.state && history.state.svcModal) { try { history.replaceState(null, ''); } catch (err) {} }

    var lock = function (on) {
      var sbw = window.innerWidth - root.clientWidth;
      if (on) {
        if (sbw > 0) { root.style.paddingRight = sbw + 'px'; header.style.right = sbw + 'px'; }
        root.classList.add('is-locked');
      } else {
        root.classList.remove('is-locked');
        root.style.paddingRight = ''; header.style.right = '';
      }
    };
    var openSvc = function (id) {
      var art = modal.querySelector('[data-svc-panel="' + id + '"]');
      if (!art) return;
      clearTimeout(closeTimer);
      var swap = modal.open && current && current !== art;
      arts.forEach(function (a) { a.hidden = a !== art; });
      if (swap) { art.classList.remove('is-swap'); void art.offsetWidth; art.classList.add('is-swap'); }
      if (onOpen[id]) onOpen[id]();
      modal.setAttribute('aria-labelledby', art.querySelector('.svc__title').id);
      current = art;
      mPanel.style.transition = ''; mPanel.style.transform = '';
      overlay.style.transition = ''; overlay.style.opacity = '';
      if (!modal.open) { lock(true); modal.showModal(); }
      var sc = art.querySelector('.svc__scroll');
      sc.scrollTop = 0;
      /* keep the button in line with the text and the cross clear of the scrollbar */
      mPanel.style.setProperty('--sbw', (sc.offsetWidth - sc.clientWidth) + 'px');
      void mPanel.offsetWidth;
      modal.classList.add('is-open');
      fade();
      if (!pushed) { try { history.pushState({ svcModal: 1 }, ''); pushed = true; } catch (err) {} }
    };
    /* soft fade above the button only while there is more text below */
    var fade = function () {
      if (!current) return;
      var sc = current.querySelector('.svc__scroll');
      current.classList.toggle('has-more', sc.scrollTop + sc.clientHeight < sc.scrollHeight - 2);
      mPanel.style.setProperty('--sbw', (sc.offsetWidth - sc.clientWidth) + 'px');
    };
    arts.forEach(function (a) { a.querySelector('.svc__scroll').addEventListener('scroll', fade, { passive: true }); });
    window.addEventListener('resize', fade);
    var closeSvc = function () {
      if (!modal.open) return;
      modal.classList.remove('is-open');
      mPanel.style.transition = ''; mPanel.style.transform = '';
      overlay.style.transition = ''; overlay.style.opacity = '';
      clearTimeout(closeTimer);
      closeTimer = setTimeout(function () { if (modal.open) modal.close(); }, reduce ? 0 : 500);
    };
    /* close right away; drop our history entry once, so a second tap never leaves the page */
    var requestClose = function () {
      if (pushed && history.state && history.state.svcModal) { pushed = false; backPending = true; history.back(); }
      closeSvc();
    };

    modal.addEventListener('close', function () {
      /* the close event comes a moment later; if the window was opened again meanwhile, ignore it */
      if (modal.open) return;
      modal.classList.remove('is-open');
      lock(false);
      current = null;
      if (pushed) { pushed = false; if (history.state && history.state.svcModal) { backPending = true; history.back(); } }
    });
    window.addEventListener('popstate', function () {
      if (backPending) { backPending = false; return; }
      if (pushed) { pushed = false; closeSvc(); }
    });
    modal.addEventListener('cancel', function (e) { e.preventDefault(); requestClose(); });
    modal.querySelectorAll('[data-svc-close]').forEach(function (el) {
      el.addEventListener('click', requestClose);
    });
    document.querySelectorAll('[data-svc]').forEach(function (btn) {
      btn.addEventListener('click', function () { openSvc(btn.getAttribute('data-svc')); });
    });
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-svc-open]');
      if (!t || !t.getAttribute('data-svc-open')) return;
      e.preventDefault();
      openSvc(t.getAttribute('data-svc-open'));
    });

    /* phones: pull the sheet down to close it (by the handle, the photo, or the text when it is scrolled to the top).
       The sheet follows the finger 1:1 and the dark background fades with it; a short pull springs back,
       a long pull or a quick flick closes it */
    var phone = window.matchMedia('(max-width: 640px)');
    var sy = 0, sx = 0, sdy = 0, ph = 0, lastDy = 0, lastT = 0, vel = 0, drag = false, decided = false, allow = false;
    mPanel.addEventListener('touchstart', function (e) {
      allow = false;
      if (!phone.matches || !current || e.touches.length > 1) return;
      var sc = current.querySelector('.svc__scroll');
      allow = !(sc.contains(e.target) && sc.scrollTop > 0);
      sy = e.touches[0].clientY; sx = e.touches[0].clientX;
      sdy = 0; lastDy = 0; vel = 0; lastT = Date.now(); ph = mPanel.offsetHeight;
      drag = false; decided = false;
    }, { passive: true });
    mPanel.addEventListener('touchmove', function (e) {
      if (!allow) return;
      var dy = e.touches[0].clientY - sy, dx = e.touches[0].clientX - sx;
      if (!decided) {
        if (Math.abs(dy) < 6 && Math.abs(dx) < 6) return;
        decided = true;
        drag = dy > 0 && Math.abs(dy) > Math.abs(dx);
        if (drag) {
          mPanel.style.transition = 'none'; overlay.style.transition = 'none';
          mPanel.style.willChange = 'transform';
        }
      }
      if (!drag) return;
      if (e.cancelable) e.preventDefault();
      var now = Date.now();
      vel = vel * 0.5 + ((dy - lastDy) / Math.max(1, now - lastT)) * 0.5;
      lastDy = dy; lastT = now;
      sdy = Math.max(0, dy);
      mPanel.style.transform = 'translate3d(0,' + sdy + 'px,0)';
      overlay.style.opacity = String(1 - Math.min(1, sdy / ph) * 0.85);
    }, { passive: false });
    var endDrag = function () {
      if (!drag) return;
      drag = false;
      mPanel.style.willChange = '';
      if (Date.now() - lastT > 120) vel = 0;
      if (sdy > Math.min(140, ph * 0.25) || (vel > 0.5 && sdy > 24)) requestClose();
      else {
        mPanel.style.transition = ''; mPanel.style.transform = '';
        overlay.style.transition = ''; overlay.style.opacity = '';
      }
    };
    mPanel.addEventListener('touchend', endDrag);
    mPanel.addEventListener('touchcancel', endDrag);

    /* «Подбор процедуры»: the visitor taps a goal and sees one procedure that may suit it,
       with its time; tapping the suggestion opens that procedure's window */
    var pickArt = modal.querySelector('[data-svc-panel="podbor"]');
    if (pickArt) {
      var pOpts = pickArt.querySelectorAll('.pick__opt');
      var pRes = pickArt.querySelector('.pick__res');
      var pScroll = pickArt.querySelector('.svc__scroll');
      onOpen.podbor = function () {
        pOpts.forEach(function (o) { o.setAttribute('aria-pressed', 'false'); });
        pRes.hidden = true; pRes.classList.remove('is-in');
      };
      pOpts.forEach(function (o) {
        o.addEventListener('click', function () {
          var id = o.getAttribute('data-pick');
          var art = modal.querySelector('[data-svc-panel="' + id + '"]');
          if (!art) return;
          pOpts.forEach(function (x) { x.setAttribute('aria-pressed', String(x === o)); });
          var time = art.querySelectorAll('.svc__chip')[1].textContent.replace(/^Время:\s*/, '');
          pRes.classList.remove('is-in');
          pRes.querySelector('b').textContent = art.querySelector('.svc__title').textContent;
          pRes.querySelector('.pick__res-meta').textContent = time + ' · цена по запросу';
          pRes.querySelector('.pick__res-ic use').setAttribute('href', o.querySelector('use').getAttribute('href'));
          pRes.setAttribute('data-svc-open', id);
          pRes.hidden = false;
          void pRes.offsetWidth;
          pRes.classList.add('is-in');
          /* bring the suggestion into view inside the window, never scroll the page */
          var over = pRes.getBoundingClientRect().bottom + 12 - pScroll.getBoundingClientRect().bottom;
          if (over > 0) pScroll.scrollBy({ top: over, behavior: reduce ? 'auto' : 'smooth' });
          fade();
        });
      });

      /* When to offer it (first visit only, at most once):
         - the visitor has read for 35 s (tab in view) and has seen the services, or
         - reached the end of the page after 15 s, or
         - on a computer, heads for the tab bar to leave after 12 s.
         Never after a tap on Telegram / Instagram / phone / Viber, never over another window
         or the menu, not while the page is scrolling, and not sooner than 8 s after a window closed. */
      var KEY = 'alovely_pick';
      var getMark = function () { try { return localStorage.getItem(KEY); } catch (err) { return 'na'; } };
      var setMark = function (v) { try { localStorage.setItem(KEY, v); } catch (err) {} };
      var nudgeOff = !!getMark();
      var markShown = function () { if (!nudgeOff) { nudgeOff = true; setMark('shown'); } };
      var openPick = onOpen.podbor;
      onOpen.podbor = function () { markShown(); openPick(); };

      document.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('a[href*="t.me/"], a[href*="instagram.com"], a[href^="tel:"], a[href^="viber:"]');
        if (a && !a.hasAttribute('data-svc-open')) { nudgeOff = true; setMark('contacted'); }
      }, true);

      if (!nudgeOff) {
        var svcSec = document.getElementById('uslugi');
        var readSec = 0, seenSvc = false, atEnd = false, lastScroll = 0, lastClose = 0;
        var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
        var calm = function () {
          return !nudgeOff && !modal.open && !drawerOpen && document.visibilityState === 'visible' &&
            Date.now() - lastScroll > 1200 && Date.now() - lastClose > 8000;
        };
        var nudge = function () { if (calm()) openSvc('podbor'); };
        modal.addEventListener('close', function () { if (!modal.open) lastClose = Date.now(); });
        window.addEventListener('scroll', function () {
          lastScroll = Date.now();
          if (!seenSvc && svcSec && svcSec.getBoundingClientRect().top < window.innerHeight * 0.5) seenSvc = true;
          if (!atEnd && window.scrollY + window.innerHeight > root.scrollHeight - 400) atEnd = true;
        }, { passive: true });
        var tick = setInterval(function () {
          if (nudgeOff) { clearInterval(tick); return; }
          if (document.visibilityState === 'visible') readSec += 1;
          if ((seenSvc && readSec >= 35) || (atEnd && readSec >= 15)) nudge();
        }, 1000);
        if (fine) {
          document.addEventListener('mouseout', function (e) {
            if (!e.relatedTarget && e.clientY <= 0 && readSec >= 12) nudge();
          });
        }
      }

      /* a direct link to the picker: alovely.pro/#podbor (for Instagram bio or ads) */
      if (location.hash === '#podbor') openSvc('podbor');
    }
  }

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
