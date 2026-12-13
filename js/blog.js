(function () {
  /* Contents: highlight the section being read */
  var heads = Array.prototype.slice.call(document.querySelectorAll('.prose h2[id]'));
  var tocLinks = document.querySelectorAll('.toc a[href^="#"]');
  var sideList = document.querySelector('.toc--side ol');
  var bar = document.querySelector('.cta-bar');
  var hero = document.querySelector('.phero');
  var stops = Array.prototype.slice.call(document.querySelectorAll('.post-end, .footer'));
  var active = '';
  var ticking = false;

  function update() {
    ticking = false;
    if (heads.length && tocLinks.length) {
      var id = '';
      for (var i = 0; i < heads.length; i++) {
        if (heads[i].getBoundingClientRect().top < 140) id = heads[i].id; else break;
      }
      if (id !== active) {
        active = id;
        tocLinks.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + id); });
        /* a contents list that scrolls inside its frame keeps the current section in view */
        var cur = sideList && id ? sideList.querySelector('a[href="#' + id + '"]') : null;
        if (cur && sideList.scrollHeight > sideList.clientHeight) {
          var lt = cur.getBoundingClientRect().top - sideList.getBoundingClientRect().top + sideList.scrollTop, lb = lt + cur.offsetHeight;
          if (lt < sideList.scrollTop || lb > sideList.scrollTop + sideList.clientHeight) sideList.scrollTo({ top: Math.max(0, lt - sideList.clientHeight / 3), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        }
      }
    }
    /* booking bar on phones: after the hero, hidden again near the closing block and the footer */
    if (bar && hero) {
      var vh = window.innerHeight;
      var past = hero.getBoundingClientRect().bottom < 0;
      var near = stops.some(function (el) { return el.getBoundingClientRect().top < vh - 40; });
      bar.classList.toggle('is-on', past && !near);
    }
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  window.addEventListener('resize', update);
  update();

  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* the folding contents opens and closes smoothly, and closes after a tap on a section */
  var inlineToc = document.querySelector('.toc--inline');
  if (inlineToc) {
    var tocBody = inlineToc.querySelector('nav');
    var tocAnim = null, tocOpen = inlineToc.open;
    var foldToc = function (open) {
      tocOpen = open;
      /* start from where the panel is right now, also in the middle of a fold */
      var from = inlineToc.open ? tocBody.getBoundingClientRect().height : 0;
      var fromO = inlineToc.open ? +getComputedStyle(tocBody).opacity : 0;
      if (tocAnim) { tocAnim.cancel(); tocAnim = null; }
      if (reduce || !tocBody.animate) { tocBody.style.overflow = ''; if (open) inlineToc.setAttribute('open', ''); else inlineToc.removeAttribute('open'); return; }
      inlineToc.setAttribute('open', '');
      var to = open ? tocBody.scrollHeight : 0;
      tocBody.style.overflow = 'hidden';
      tocAnim = tocBody.animate(
        [{ height: from + 'px', opacity: fromO }, { height: to + 'px', opacity: open ? 1 : 0 }],
        { duration: open ? 480 : 360, easing: 'cubic-bezier(.16,1,.3,1)' });
      tocAnim.onfinish = function () {
        tocAnim = null; tocBody.style.overflow = '';
        if (!open) inlineToc.removeAttribute('open');
      };
    };
    inlineToc.querySelector('summary').addEventListener('click', function (e) {
      e.preventDefault();
      foldToc(!tocOpen);
    });
    inlineToc.addEventListener('click', function (e) {
      if (e.target.closest('a') && tocOpen) foldToc(false);
    });
  }

  function swap(el, on) {
    if (on && el.hidden) {
      el.hidden = false;
      if (!reduce) { el.classList.remove('is-shown'); void el.offsetWidth; el.classList.add('is-shown'); }
    } else if (!on) {
      el.hidden = true;
    }
  }

  /* Comparison bars fill in when they come into view */
  var bars = document.querySelectorAll('.post-bars');
  if (bars.length && !reduce && 'IntersectionObserver' in window) {
    var bio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.remove('is-wait'); bio.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -15% 0px' });
    bars.forEach(function (b) { b.classList.add('is-wait'); bio.observe(b); });
  }

  /* Checklist: the answer changes as items are ticked */
  document.querySelectorAll('.post-check').forEach(function (box) {
    var min = +box.getAttribute('data-min') || 2;
    var inputs = box.querySelectorAll('input[type="checkbox"]');
    var states = box.querySelectorAll('[data-state]');
    box.addEventListener('change', function () {
      var n = 0;
      inputs.forEach(function (i) { if (i.checked) n++; });
      var s = n === 0 ? 'none' : n < min ? 'low' : 'high';
      states.forEach(function (el) { swap(el, el.getAttribute('data-state') === s); });
    });
  });

  /* Skin type quiz: one question at a time, a click moves on, the keyboard uses «Дальше» */
  document.querySelectorAll('.post-quiz').forEach(function (q) {
    var sets = Array.prototype.slice.call(q.querySelectorAll('fieldset'));
    var dots = q.querySelectorAll('.post-quiz__progress i');
    var bar = q.querySelector('.post-quiz__bar');
    var num = q.querySelector('.post-quiz__count b');
    var nav = q.querySelector('.post-quiz__nav');
    var back = q.querySelector('.post-quiz__back');
    var next = q.querySelector('.post-quiz__next');
    var res = q.querySelector('.post-quiz__res');
    var hint = q.querySelector('.post-quiz__hint');
    var results = q.querySelectorAll('[data-type]');
    var cta = q.querySelector('.post-quiz__cta');
    var reset = q.querySelector('.post-quiz__reset');
    var cur = 0, timer = 0, pointer = false;
    if (!sets.length || !res) return;
    q.classList.add('is-step');
    if (hint) hint.hidden = true;

    function type() {
      var counts = {}, best = '', max = 0, tie = false;
      sets.forEach(function (fs) {
        var c = fs.querySelector('input:checked');
        if (c) counts[c.value] = (counts[c.value] || 0) + 1;
      });
      Object.keys(counts).forEach(function (k) {
        if (counts[k] > max) { max = counts[k]; best = k; tie = false; } else if (counts[k] === max) { tie = true; }
      });
      return tie || max < 2 ? 'mixed' : best;
    }

    function go(i, moveFocus) {
      cur = i;
      var done = i >= sets.length;
      sets.forEach(function (fs, k) { swap(fs, k === i); });
      dots.forEach(function (d, k) { d.classList.toggle('on', done || k < i || !!sets[k].querySelector('input:checked') && k === i); });
      if (num) num.textContent = Math.min(i + 1, sets.length);
      if (bar) bar.hidden = done;
      if (nav) {
        swap(nav, !done && (i > 0 || !!sets[i].querySelector('input:checked')));
        back.style.visibility = i > 0 ? '' : 'hidden';
        next.hidden = done || !sets[i].querySelector('input:checked');
      }
      var t = done ? type() : '';
      swap(res, done);
      results.forEach(function (el) { swap(el, el.getAttribute('data-type') === t); });
      if (cta) swap(cta, done);
      if (moveFocus) {
        if (done) res.focus({ preventScroll: true });
        else (sets[i].querySelector('input:checked') || sets[i].querySelector('input')).focus({ preventScroll: true });
      }
    }

    q.addEventListener('pointerdown', function () { pointer = true; });
    q.addEventListener('keydown', function () { pointer = false; });
    q.addEventListener('change', function (e) {
      var i = sets.indexOf(e.target.closest('fieldset'));
      if (i < 0) return;
      clearTimeout(timer);
      if (pointer) {
        timer = setTimeout(function () { go(i + 1, false); }, reduce ? 0 : 260);
      } else {
        go(i, false);
      }
    });
    back.addEventListener('click', function () { clearTimeout(timer); go(Math.max(cur - 1, 0), true); });
    next.addEventListener('click', function () { clearTimeout(timer); go(cur + 1, true); });
    if (reset) reset.addEventListener('click', function () {
      q.querySelectorAll('input:checked').forEach(function (inp) { inp.checked = false; });
      go(0, true);
      var top = q.getBoundingClientRect().top;
      if (top < 0) q.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    });
    go(0, false);
  });
})();
