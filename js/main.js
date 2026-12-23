(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Hero entrance */
  var hero = document.querySelector('.hero');
  if (hero) setTimeout(function () { hero.classList.add('is-loaded'); }, 60);

  /* Header: compact after scroll, hides on scroll down, returns on scroll up */
  var header = document.getElementById('header');
  var lastY = window.scrollY;
  var drawerOpen = false;
  var navOpen = false;

  /* Scroll-linked effects */
  var heroMedia = document.querySelector('.hero__media');
  var aboutImg = document.querySelector('.about__media img');

  var ticking = false;
  function onScroll() {
    var y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 24);
    if (!drawerOpen && !navOpen) {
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
  var dOverlay = drawer.querySelector('.drawer__overlay');
  var openBtn = document.querySelector('[data-drawer-open]');
  var lastFocus = null;

  function openDrawer() {
    lastFocus = document.activeElement;
    drawerOpen = true;
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    openBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    document.documentElement.classList.add('is-drawer');
    setTimeout(function () { panel.focus({ preventScroll: true }); }, 50);
  }
  function closeDrawer() {
    drawerOpen = false;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    openBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    document.documentElement.classList.remove('is-drawer');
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

  /* phone menu photos: fetched as soon as the menu opens, shown with a fade once loaded */
  var dmPics = drawer.querySelectorAll('.drawer__svc img');
  dmPics.forEach(function (im) {
    function on() { im.classList.add('is-ld'); }
    if (im.complete && im.naturalWidth) on(); else im.addEventListener('load', on, { once: true });
  });
  openBtn.addEventListener('click', function () {
    dmPics.forEach(function (im) { im.loading = 'eager'; });
  }, { once: true });

  /* phone menu: «Услуги» unfolds the list of procedures */
  var dmBtn = drawer.querySelector('.drawer__dd-btn');
  if (dmBtn) {
    var dmBody = document.getElementById(dmBtn.getAttribute('aria-controls'));
    dmBtn.addEventListener('click', function () {
      var on = dmBtn.getAttribute('aria-expanded') !== 'true';
      dmBtn.setAttribute('aria-expanded', on ? 'true' : 'false');
      dmBtn.parentNode.classList.toggle('is-open', on);
      dmBody.inert = !on;
    });
  }

  /* «Услуги» in the header: the panel opens on hover (a short pause before closing forgives a crooked mouse path),
     on keyboard focus and on the first tap on a touch screen (the second tap goes to the services).
     Esc, a click outside, or a choice closes it */
  var dd = document.querySelector('[data-nav-dd]');
  if (dd) {
    var ddBtn = dd.querySelector('.nav-dd__btn');
    var ddT = null, ddHold = false, ddWas = false, ddPt = 'mouse';
    /* one photo on the right follows the procedure under the pointer or the keyboard focus.
       The photos load only once the menu is about to be used (the pointer enters the header) */
    var pics = [].slice.call(dd.querySelectorAll('.nav-dd__media img'));
    var picLinks = [].slice.call(dd.querySelectorAll('.nav-dd__list .nsvc'));
    var picsAsked = false;
    /* a procedure with its own page is a plain link (data-pic names its photo); the others open the window (data-svc-open) */
    var picId = function (a) { return a.getAttribute('data-pic') || a.getAttribute('data-svc-open'); };
    var loadPics = function () {
      if (picsAsked) return;
      picsAsked = true;
      pics.forEach(function (im) {
        im.addEventListener('load', function () { if (im.src.indexOf('data:') !== 0) im.classList.add('is-ld'); });
        im.src = im.getAttribute('data-src');
      });
    };
    var showPic = function (id) {
      pics.forEach(function (im) { im.classList.toggle('is-on', im.getAttribute('data-for') === id); });
      picLinks.forEach(function (a) { a.classList.toggle('is-active', picId(a) === id); });
    };
    picLinks.forEach(function (a) {
      var id = picId(a);
      a.addEventListener('pointerenter', function () { showPic(id); });
      a.addEventListener('focus', function () { showPic(id); });
    });
    header.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') loadPics(); });
    var setDd = function (on) {
      clearTimeout(ddT);
      if (on) loadPics();
      if (navOpen === on) return;
      navOpen = on;
      dd.classList.toggle('is-open', on);
      ddBtn.setAttribute('aria-expanded', on ? 'true' : 'false');
      if (on) header.classList.remove('is-hidden');
    };
    dd.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(ddT); ddT = setTimeout(function () { setDd(true); }, 60);
    });
    dd.addEventListener('pointerleave', function (e) {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(ddT); ddT = setTimeout(function () { setDd(false); }, 240);
    });
    dd.addEventListener('pointerdown', function (e) { ddPt = e.pointerType; ddWas = navOpen; });
    dd.addEventListener('focusin', function () { if (ddHold) { ddHold = false; return; } setDd(true); });
    dd.addEventListener('focusout', function (e) { if (!dd.contains(e.relatedTarget)) setDd(false); });
    ddBtn.addEventListener('click', function (e) {
      if (e.detail && ddPt !== 'mouse' && !ddWas) { e.preventDefault(); setDd(true); ddWas = true; return; }
      setDd(false);
    });
    dd.addEventListener('click', function (e) { if (e.target.closest('.nsvc')) setDd(false); });
    document.addEventListener('pointerdown', function (e) { if (navOpen && !dd.contains(e.target)) setDd(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !navOpen) return;
      setDd(false);
      if (dd.contains(document.activeElement) && document.activeElement !== ddBtn) { ddHold = true; ddBtn.focus(); }
    });
  }

  var startX = 0, startY = 0, dx = 0, dragging = false;
  panel.addEventListener('touchstart', function (e) {
    startX = e.touches[0].clientX; startY = e.touches[0].clientY; dx = 0; dragging = true;
  }, { passive: true });
  panel.addEventListener('touchmove', function (e) {
    if (!dragging) return;
    dx = e.touches[0].clientX - startX;
    var dy = e.touches[0].clientY - startY;
    if (Math.abs(dy) > Math.abs(dx) && dx < 12) return;
    if (dx > 0) {
      panel.style.transition = 'none'; panel.style.transform = 'translateX(' + dx + 'px)';
      dOverlay.style.transition = 'none'; dOverlay.style.opacity = String(1 - Math.min(1, dx / panel.offsetWidth));
    }
  }, { passive: true });
  panel.addEventListener('touchend', function () {
    if (!dragging) return;
    dragging = false;
    panel.style.transition = ''; dOverlay.style.transition = ''; dOverlay.style.opacity = '';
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
    var onOpen = {};      /* per-window hooks on opening */
    var onClosed = [];    /* hooks once the window has fully closed */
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
    var enterTimer = null;
    var openSvc = function (id) {
      var art = modal.querySelector('[data-svc-panel="' + id + '"]');
      if (!art) return;
      /* one window at a time: the picker never replaces a procedure window that is already open */
      if (id === 'podbor' && modal.open && current && current !== art) return;
      /* the sheet slides in only with its photo ready: a photo that pops in mid-slide makes the opening jerk.
         Wait for it for a moment at most; if it is still on its way, it fades in softly once it arrives */
      var im = art.querySelector('.svc__media img');
      if (!modal.open && im && !art.hasAttribute('data-ready')) {
        var went = false;
        var go = function (late) {
          if (went) return;
          went = true;
          art.setAttribute('data-ready', '');
          if (late && !(im.complete && im.naturalWidth)) {
            im.classList.add('is-wait');
            var show = function () { im.classList.remove('is-wait'); };
            im.addEventListener('load', show, { once: true });
            im.addEventListener('error', show, { once: true });
          }
          if (!modal.open) openSvc(id);
        };
        if (im.loading === 'lazy') im.loading = 'eager';
        if (im.decode) im.decode().then(function () { go(false); }, function () { go(true); });
        else if (im.complete) go(false);
        setTimeout(function () { go(true); }, 220);
        return;
      }
      clearTimeout(closeTimer);
      var swap = modal.open && current && current !== art;
      arts.forEach(function (a) { a.hidden = a !== art; });
      if (swap) { art.classList.remove('is-swap'); void art.offsetWidth; art.classList.add('is-swap'); }
      if (onOpen[id]) onOpen[id]();
      modal.classList.toggle('is-pick', id === 'podbor');
      modal.setAttribute('aria-labelledby', art.querySelector('.svc__title').id);
      current = art;
      mPanel.style.transition = ''; mPanel.style.transform = '';
      overlay.style.transition = ''; overlay.style.opacity = '';
      /* the picker opens in the middle of the screen; procedures open as a sheet on phones */
      if (!modal.open) { modal.classList.toggle('is-center', id === 'podbor'); lock(true); mPanel.inert = true; modal.showModal(); mPanel.inert = false; modal.scrollTop = 0; modal.scrollLeft = 0; mPanel.focus({ preventScroll: true }); }
      var sc = art.querySelector('.svc__scroll');
      sc.scrollTop = 0;
      /* keep the button in line with the text and the cross clear of the scrollbar */
      mPanel.style.setProperty('--sbw', (sc.offsetWidth - sc.clientWidth) + 'px');
      void mPanel.offsetWidth;
      if (!swap) { modal.classList.add('is-entering'); clearTimeout(enterTimer); enterTimer = setTimeout(function () { modal.classList.remove('is-entering'); }, reduce ? 0 : 560); }
      modal.classList.add('is-open');
      fade();
      playIn(art, swap);
      if (!pushed) { try { history.pushState({ svcModal: 1 }, ''); pushed = true; } catch (err) {} }
    };
    /* a video in the window loads and plays after the slide-in, so it never competes with the animation */
    var playTimer = null;
    var stopVideos = function () {
      clearTimeout(playTimer);
      modal.querySelectorAll('video').forEach(function (v) { if (!v.paused) v.pause(); });
    };
    var playIn = function (art, now) {
      stopVideos();
      var v = art.querySelector('video[data-src]');
      var cn = navigator.connection || {};
      if (!v || reduce || cn.saveData || /(^|-)2g|3g/.test(cn.effectiveType || '')) return;
      playTimer = setTimeout(function () {
        if (current !== art || !modal.open) return;
        if (!v.src) v.src = v.getAttribute('data-src');
        var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
      }, now ? 80 : 560);
    };
    /* the window photos load quietly once the services come close, so a window rarely has to wait */
    var warmSvc = function () {
      /* after the page itself has loaded, so the first screen is never slowed down */
      if (document.readyState !== 'complete') { window.addEventListener('load', warmSvc, { once: true }); return; }
      modal.querySelectorAll('.svc__media img[loading="lazy"]').forEach(function (img) { img.loading = 'eager'; });
    };
    var svcNear = document.getElementById('uslugi');
    if (svcNear && 'IntersectionObserver' in window) {
      var wio = new IntersectionObserver(function (en) {
        if (en.some(function (x) { return x.isIntersecting; })) { wio.disconnect(); warmSvc(); }
      }, { rootMargin: '250px 0px' });
      wio.observe(svcNear);
    } else { warmSvc(); }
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
      stopVideos();
      modal.classList.remove('is-open');
      mPanel.style.transition = ''; mPanel.style.transform = '';
      overlay.style.transition = ''; overlay.style.opacity = '';
      clearTimeout(closeTimer);
      closeTimer = setTimeout(function () { if (modal.open) modal.close(); finish(); }, reduce ? 0 : 500);
    };
    /* close right away; drop our history entry once, so a second tap never leaves the page */
    var requestClose = function () {
      if (pushed && history.state && history.state.svcModal) { pushed = false; backPending = true; history.back(); }
      closeSvc();
    };

    /* after closing: unlock the page and tidy up; runs from the timer and from the close event, whichever is first */
    var finish = function () {
      /* if the window was opened again meanwhile, or this already ran, leave it be */
      if (modal.open || !current) return;
      modal.classList.remove('is-open', 'is-center', 'is-pick');
      lock(false);
      current = null;
      if (pushed) { pushed = false; if (history.state && history.state.svcModal) { backPending = true; history.back(); } }
      onClosed.forEach(function (f) { f(); });
    };
    modal.addEventListener('close', finish);
    /* iPhone Safari focuses a link inside the sheet as it opens, while the sheet is still below the screen,
       and scrolls the whole window box to it: the sheet then flies up and pops in. Keep the box at the top */
    modal.addEventListener('scroll', function () {
      if (modal.scrollTop || modal.scrollLeft) { modal.scrollTop = 0; modal.scrollLeft = 0; }
    }, { passive: true });
    window.addEventListener('popstate', function () {
      if (backPending) { backPending = false; return; }
      if (pushed) { pushed = false; closeSvc(); }
    });
    modal.addEventListener('cancel', function (e) { e.preventDefault(); requestClose(); });
    modal.querySelectorAll('[data-svc-close]').forEach(function (el) {
      el.addEventListener('click', requestClose);
    });
    document.querySelectorAll('[data-svc]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        /* the home cards are real links to the service pages: a plain click opens the window, a new-tab click opens the page */
        if (btn.tagName === 'A') {
          if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
          if (!modal.querySelector('[data-svc-panel="' + btn.getAttribute('data-svc') + '"]')) return;
          e.preventDefault();
        }
        openSvc(btn.getAttribute('data-svc'));
      });
    });
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-svc-open]');
      if (!t || !t.getAttribute('data-svc-open')) return;
      /* a procedure from the menu on a page without its window goes to the home page instead */
      if (!modal.querySelector('[data-svc-panel="' + t.getAttribute('data-svc-open') + '"]')) return;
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
      if (!phone.matches || !current || e.touches.length > 1 || modal.classList.contains('is-center')) return;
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

    /* «Подбор процедуры»: a short window from Alla with one action, Telegram.
       It opens by itself only for visitors who look undecided, never for those already writing:
       1) compared procedures: opened two different procedure windows and closed them without booking;
       2) scrolled past the whole list of services and spent at least 25 s on the page;
       3) about to leave: on a computer the cursor goes up to the tab bar (after 15 s);
          on a phone a fast scroll back up after reading half of the page (after 20 s);
       4) read to the end of the page (after 20 s);
       5) or simply spent a minute on the site with the tab in view.
       Never in the first 15 s, over another window or the menu, while the page scrolls or in a hidden tab.
       It opens by itself only once: after it has been shown (or opened by the visitor), or after a tap on
       Telegram, Instagram, phone or Viber anywhere on the site, it never opens by itself again. */
    if (modal.querySelector('[data-svc-panel="podbor"]')) {
      var KEY = 'alovely_pick';
      var pick = (function () {
        try {
          var raw = localStorage.getItem(KEY);
          if (!raw) return {};
          if (raw === 'contacted') return { done: 1 };
          if (raw === 'shown') return { n: 1 };
          var v = JSON.parse(raw);
          return v && typeof v === 'object' ? v : {};
        } catch (err) { return null; }  /* no storage: never open by itself */
      })();
      var savePick = function () { try { localStorage.setItem(KEY, JSON.stringify(pick)); } catch (err) {} };
      var due = function () {
        return !!pick && !pick.done && !pick.n;
      };
      var shownNow = false;
      onOpen.podbor = function () {
        shownNow = true;
        if (pick && !pick.done) { pick.n = (pick.n || 0) + 1; pick.t = Date.now(); savePick(); }
      };
      var lastNav = 0;
      document.addEventListener('click', function (e) {
        if (!e.target.closest) return;
        if (e.target.closest('a[href^="#"]')) lastNav = Date.now();
        if (pick && e.target.closest('a[href*="t.me/"], a[href*="instagram.com"], a[href^="tel:"], a[href^="viber:"]')) {
          pick.done = 1; savePick();
        }
      }, true);

      if (due()) {
        var svcSec = document.getElementById('uslugi');
        var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
        var readSec = 0, lastScroll = 0, lastClose = 0, lastY = window.scrollY, depth = 0, ups = [];
        var seenAll = false, atEnd = false, leaving = false, compared = false, opened = {}, openedN = 0;
        var calm = function (afterClose) {
          return due() && !shownNow && !modal.open && !drawerOpen && document.visibilityState === 'visible' &&
            readSec >= 15 && Date.now() - lastScroll > 1200 && Date.now() - lastClose > afterClose;
        };
        document.addEventListener('click', function (e) {
          var btn = e.target.closest && e.target.closest('[data-svc]');
          if (btn && !opened[btn.getAttribute('data-svc')]) { opened[btn.getAttribute('data-svc')] = 1; openedN += 1; }
        });
        onClosed.push(function () {
          lastClose = Date.now();
          if (openedN >= 2) compared = true;
        });
        window.addEventListener('scroll', function () {
          var y = window.scrollY, now = Date.now(), max = root.scrollHeight - window.innerHeight;
          lastScroll = now;
          if (max > 0) depth = Math.max(depth, y / max);
          if (!seenAll && svcSec && svcSec.getBoundingClientRect().bottom < window.innerHeight) seenAll = true;
          if (!atEnd && y > max - 400) atEnd = true;
          if (!fine) {
            /* a fast flick back towards the top, not caused by a menu link */
            ups = y < lastY ? ups.concat([[now, lastY - y]]) : [];
            ups = ups.filter(function (u) { return now - u[0] < 700; });
            var up = ups.reduce(function (sum, u) { return sum + u[1]; }, 0);
            if (up > window.innerHeight * 1.2 && depth > 0.5 && readSec >= 20 && now - lastNav > 1500) leaving = true;
          }
          lastY = y;
        }, { passive: true });
        var tick = setInterval(function () {
          if (!due() || shownNow) { clearInterval(tick); return; }
          if (document.visibilityState === 'visible') readSec += 1;
          if ((compared && calm(2500)) ||
              ((leaving || (seenAll && readSec >= 25) || (atEnd && readSec >= 20) || readSec >= 60) && calm(8000))) {
            openSvc('podbor');
          }
        }, 1000);
        if (fine) {
          document.addEventListener('mouseout', function (e) {
            if (!e.relatedTarget && e.clientY <= 0 && calm(8000)) openSvc('podbor');
          });
        }
      }

      /* a direct link to the window: alovely.pro/#podbor (for the Instagram bio or ads) */
      if (location.hash === '#podbor') openSvc('podbor');
    }

    /* a direct link to a procedure window, e.g. alovely.pro/#chistka from an article */
    var hashSvc = location.hash.slice(1);
    if (/^[a-z-]+$/.test(hashSvc) && hashSvc !== 'podbor' && modal.querySelector('[data-svc-panel="' + hashSvc + '"]')) openSvc(hashSvc);
  }

  /* Photos that are still loading show a soft shimmer in their place, then fade in.
     Only photos close to the screen are armed, so nothing animates out of sight.
     A photo that fails (a dropped connection, an empty answer from the server) is asked for again
     twice under a fresh address; if it still fails, its place stays a calm plain block
     instead of the browser's broken-picture icon */
  (function () {
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var bust = function (u, n) { u = u.replace(/[?&]r=\d+$/, ''); return u + (u.indexOf('?') < 0 ? '?' : '&') + 'r=' + n; };
    var bustSet = function (set, n) {
      return set.split(',').map(function (p) { p = p.trim(); var i = p.indexOf(' '); return i < 0 ? bust(p, n) : bust(p.slice(0, i), n) + p.slice(i); }).join(', ');
    };
    var retry = function (im) {
      if (!im.getAttribute('src') || im.classList.contains('is-off')) return;
      var n = (+im.getAttribute('data-try') || 0) + 1;
      var pic = im.parentNode && im.parentNode.tagName === 'PICTURE' ? im.parentNode : null;
      if (n > 2) {
        im.classList.remove('is-sk');
        im.classList.add('is-off');
        (pic ? pic.parentNode : im.parentNode).classList.add('has-off');
        return;
      }
      im.setAttribute('data-try', n);
      setTimeout(function () {
        if (pic) pic.querySelectorAll('source[srcset]').forEach(function (s) { s.srcset = bustSet(s.getAttribute('srcset'), n); });
        if (im.getAttribute('srcset')) im.srcset = bustSet(im.getAttribute('srcset'), n);
        im.src = bust(im.getAttribute('src'), n);
      }, 700 * n);
    };
    document.addEventListener('error', function (e) { if (e.target && e.target.tagName === 'IMG') retry(e.target); }, true);
    document.querySelectorAll('img').forEach(function (im) { if (im.complete && !im.naturalWidth) retry(im); });

    var imgs = document.querySelectorAll('.card__media img, .svc__media img, .ab__photo img, .post-card__media img, .post-fig img, .post-end__img img, .cta-band__media img');
    var arm = function (im) {
      if ((im.complete && im.naturalWidth) || im.classList.contains('is-off')) return;
      im.classList.add('is-sk');
      im.addEventListener('load', function () {
        im.classList.remove('is-sk');
        if (!still) { im.classList.add('sk-in'); setTimeout(function () { im.classList.remove('sk-in'); }, 600); }
      }, { once: true });
    };
    if (!('IntersectionObserver' in window)) { imgs.forEach(arm); return; }
    var sio = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { sio.unobserve(x.target); arm(x.target); } });
    }, { rootMargin: '200px 0px' });
    imgs.forEach(function (im) { if (!(im.complete && im.naturalWidth)) sio.observe(im); });
  })();

  /* Video capsule: load and play only while visible, and only once the page itself has loaded.
     With data saving on or a slow connection the still frame stays instead (the same picture, no 2 MB download) */
  var videos = document.querySelectorAll('video[data-src]');
  var conn = navigator.connection || {};
  var lowData = !!conn.saveData || /(^|-)2g|3g/.test(conn.effectiveType || '');
  if (lowData) { videos = []; }
  var startVideos = function () {
    if (document.readyState !== 'complete') { window.addEventListener('load', startVideos, { once: true }); return; }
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
    videos.forEach(function (v) { if (!v.closest('.svc-modal')) vio.observe(v); });
    }
  };
  if (videos.length) startVideos();

  /* Cosmetics cards on phones: an endless swipe row (copies of the cards on both sides, swapped
     for the real ones once the row stops) that also moves on by itself; a touch pauses it */
  var kosRow = document.querySelector('.kos-grid');
  if (kosRow && kosRow.children.length > 1) {
    var kosMq = window.matchMedia('(max-width: 640px)');
    var kosReal = Array.prototype.slice.call(kosRow.children);
    var kosCopy = function (li) {
      var c = li.cloneNode(true);
      c.classList.add('kos-clone');
      c.setAttribute('aria-hidden', 'true');
      c.querySelectorAll('a').forEach(function (a) { a.tabIndex = -1; });
      c.querySelectorAll('h3').forEach(function (h) { var t = document.createElement('span'); t.className = h.className; t.textContent = h.textContent; h.parentNode.replaceChild(t, h); });
      return c;
    };
    var kosFirst = kosReal[0];
    kosReal.forEach(function (li) { kosRow.insertBefore(kosCopy(li), kosFirst); });
    kosReal.forEach(function (li) { kosRow.appendChild(kosCopy(li)); });
    var kosTail = kosReal[kosReal.length - 1].nextElementSibling;
    var kosOn = function () { return kosMq.matches && kosRow.scrollWidth - kosRow.clientWidth > 4; };
    var kosAt = function (el) {
      var pad = parseFloat(getComputedStyle(kosRow).scrollPaddingLeft) || 0;
      return el.getBoundingClientRect().left - kosRow.getBoundingClientRect().left + kosRow.scrollLeft - pad;
    };
    var kosHome = function () { if (kosOn()) kosRow.scrollLeft = kosAt(kosFirst); };
    var kosTouch = false, kosSettle = 0;
    var kosFix = function () {
      if (kosTouch || !kosOn()) return;
      var x = kosRow.scrollLeft, a = kosAt(kosFirst), w = kosAt(kosTail) - a;
      if (x >= a + w - 2) kosRow.scrollLeft = x - w;
      else if (x <= a - 2) kosRow.scrollLeft = x + w;
    };
    kosRow.addEventListener('scroll', function () { clearTimeout(kosSettle); kosSettle = setTimeout(kosFix, 160); }, { passive: true });
    kosRow.addEventListener('touchstart', function () { kosTouch = true; }, { passive: true });
    ['touchend', 'touchcancel'].forEach(function (t) {
      kosRow.addEventListener(t, function () { kosTouch = false; clearTimeout(kosSettle); kosSettle = setTimeout(kosFix, 160); }, { passive: true });
    });
    var kosW = window.innerWidth;
    window.addEventListener('resize', function () { if (window.innerWidth !== kosW) { kosW = window.innerWidth; kosHome(); } });
    if (kosMq.addEventListener) kosMq.addEventListener('change', kosHome);
    kosHome();

    if (!reduce && 'IntersectionObserver' in window) {
      var kosTimer = 0, kosHold = 0;
      var kosNext = function () {
        if (document.hidden || kosTouch || Date.now() < kosHold || !kosOn()) return;
        var x = kosRow.scrollLeft, cards = kosRow.children;
        for (var i = 0; i < cards.length; i++) {
          var d = kosAt(cards[i]) - x;
          if (d > 4) { kosRow.scrollBy({ left: d, behavior: 'smooth' }); return; }
        }
      };
      var kosPause = function () { kosHold = Date.now() + 8000; };
      ['pointerdown', 'touchstart', 'wheel', 'focusin'].forEach(function (t) { kosRow.addEventListener(t, kosPause, { passive: true }); });
      new IntersectionObserver(function (en) {
        clearInterval(kosTimer);
        if (en[0].isIntersecting) kosTimer = setInterval(kosNext, 3800);
      }, { threshold: 0.6 }).observe(kosRow);
    }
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

  /* Work windows: a work with several photos switches them by the arrows on the photo,
     by a swipe on the photo (phones) or by the arrow keys. The new pair is loaded first,
     the old one fades out, the new one fades in: no jump, no half-loaded picture */
  document.querySelectorAll('.svc--work .svc__media[data-pairs]').forEach(function (m) {
    var pairs = JSON.parse(m.getAttribute('data-pairs')), at = 0, token = 0;
    var imgs = m.querySelectorAll('img'), num = m.querySelector('.svc__pnum');
    var art = m.closest('.svc');
    var fetchPair = function (p) {
      return [p.d, p.p].map(function (src, k) {
        var im = new Image();
        im.sizes = imgs[k].getAttribute('sizes');
        im.srcset = src[1];
        im.src = src[0];
        return im.decode ? im.decode().catch(function () {}) : Promise.resolve();
      });
    };
    var go = function (dir) {
      var my = ++token;
      at = (at + dir + pairs.length) % pairs.length;
      var p = pairs[at];
      num.textContent = (at + 1) + ' / ' + pairs.length;
      m.classList.add('is-switching');
      var wait = [new Promise(function (r) { setTimeout(r, reduce ? 0 : 200); })].concat(fetchPair(p));
      var slow = new Promise(function (r) { setTimeout(r, 5000); });
      Promise.race([Promise.all(wait), slow]).then(function () {
        if (my !== token) return;
        [p.d, p.p].forEach(function (src, k) { imgs[k].srcset = src[1]; imgs[k].src = src[0]; });
        requestAnimationFrame(function () {
          requestAnimationFrame(function () { if (my === token) m.classList.remove('is-switching'); });
        });
        fetchPair(pairs[(at + 1) % pairs.length]);
      });
    };
    m.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pair]');
      if (b) go(+b.getAttribute('data-pair'));
    });
    var tx = 0, ty = 0, tOn = false;
    m.addEventListener('touchstart', function (e) {
      tOn = e.touches.length === 1 && !e.target.closest('[data-pair]');
      if (tOn) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }
    }, { passive: true });
    m.addEventListener('touchend', function (e) {
      if (!tOn) return;
      tOn = false;
      var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
    });
    document.addEventListener('keydown', function (e) {
      if (art.hidden || !art.closest('dialog[open]')) return;
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
    });
    /* the second pair is fetched as soon as the window shows this work */
    new MutationObserver(function () {
      if (!art.hidden) fetchPair(pairs[(at + 1) % pairs.length]);
    }).observe(art, { attributes: true, attributeFilter: ['hidden'] });
  });
})();
