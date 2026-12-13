(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Contents: highlight the section being read */
  var heads = Array.prototype.slice.call(document.querySelectorAll('.prose h2[id]'));
  var tocLinks = document.querySelectorAll('.toc a[href^="#"]');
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

  /* the folding contents closes after a tap on a section */
  var inlineToc = document.querySelector('.toc--inline');
  if (inlineToc) {
    inlineToc.addEventListener('click', function (e) {
      if (e.target.closest('a')) inlineToc.removeAttribute('open');
    });
  }

  /* Blog list: topic filter with a short fade */
  var chips = document.querySelectorAll('[data-filter]');
  var items = document.querySelectorAll('[data-tag]');
  if (chips.length && items.length) {
    var timer = null;
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        var f = chip.getAttribute('data-filter');
        chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
        clearTimeout(timer);
        var show = function (li) { return f === 'all' || li.getAttribute('data-tag') === f; };
        if (reduce) {
          items.forEach(function (li) { li.hidden = !show(li); li.classList.remove('is-out'); });
          return;
        }
        items.forEach(function (li) { if (!li.hidden && !show(li)) li.classList.add('is-out'); });
        timer = setTimeout(function () {
          items.forEach(function (li) {
            if (show(li)) {
              if (li.hidden) { li.classList.add('is-out'); li.hidden = false; }
            } else {
              li.hidden = true;
            }
          });
          void document.body.offsetHeight;
          requestAnimationFrame(function () {
            items.forEach(function (li) { if (show(li)) li.classList.remove('is-out'); });
          });
        }, 260);
      });
    });
  }
})();
