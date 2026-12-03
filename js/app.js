(function () {
  'use strict';

  function qs(sel, root) {
    return (root || document).querySelector(sel);
  }
  function qsa(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  // Mobile nav
  var menuOpen = qs('[data-menu-open]');
  var menuClose = qs('[data-menu-close]');
  var menuAside = qs('[data-mobile-menu]');
  var menuOverlay = qs('[data-menu-overlay]');

  function setMenu(open) {
    if (!menuAside) return;
    menuAside.classList.toggle('-translate-x-full', !open);
    menuAside.classList.toggle('translate-x-0', open);
    if (menuOverlay) menuOverlay.classList.toggle('hidden', !open);
    document.body.classList.toggle('overflow-hidden', open);
  }

  if (menuOpen) menuOpen.addEventListener('click', function () { setMenu(true); });
  if (menuClose) menuClose.addEventListener('click', function () { setMenu(false); });
  if (menuOverlay) menuOverlay.addEventListener('click', function () { setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') setMenu(false);
  });

  // Language dropdown
  var langBtn = qs('[data-lang-toggle]');
  var langMenu = qs('[data-lang-menu]');
  if (langBtn && langMenu) {
    langBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      langMenu.classList.toggle('hidden');
      langBtn.setAttribute('aria-expanded', langMenu.classList.contains('hidden') ? 'false' : 'true');
    });
    document.addEventListener('click', function () {
      langMenu.classList.add('hidden');
      langBtn.setAttribute('aria-expanded', 'false');
    });
  }

  // Legacy mock success for forms still marked data-mock-form (e.g. partners).
  // Do not use on real endpoints — contact posts to POST /contact and must not fake OK.
  qsa('[data-mock-form]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var panel = qs(form.getAttribute('data-success-target') || '#form-success');
      var hideSel = form.getAttribute('data-hide-on-success');
      var hideEl = hideSel ? qs(hideSel) : null;
      var btn = form.querySelector('[type="submit"]');
      if (btn) {
        btn.disabled = true;
        btn.dataset.originalText = btn.textContent;
        btn.textContent = btn.getAttribute('data-loading-text') || 'Sending...';
      }
      setTimeout(function () {
        if (hideEl) hideEl.classList.add('hidden');
        else form.classList.add('hidden');
        if (panel) panel.classList.remove('hidden');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        if (btn) {
          btn.disabled = false;
          btn.textContent = btn.dataset.originalText || 'Submit';
        }
      }, 1500);
    });
  });

  // Submit forms: disable when content < 10
  qsa('form[data-submit-form]').forEach(function (form) {
    var content = form.querySelector('[name="content"]');
    var btn = form.querySelector('[type="submit"]');
    function sync() {
      if (!content || !btn) return;
      btn.disabled = content.value.trim().length < 10;
    }
    if (content) {
      content.addEventListener('input', sync);
      sync();
    }
  });

  // Stats refresh button
  var refreshBtn = qs('[data-stats-refresh]');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', function () {
      window.location.reload();
    });
  }

  // Course progress localStorage
  window.TellglassProgress = {
    key: function (courseId) {
      return 'tellglass_progress_' + courseId;
    },
    get: function (courseId) {
      try {
        return JSON.parse(localStorage.getItem(this.key(courseId)) || '[]');
      } catch (e) {
        return [];
      }
    },
    mark: function (courseId, slug) {
      var list = this.get(courseId);
      if (list.indexOf(slug) === -1) {
        list.push(slug);
        localStorage.setItem(this.key(courseId), JSON.stringify(list));
      }
    },
    has: function (courseId, slug) {
      return this.get(courseId).indexOf(slug) !== -1;
    }
  };

  var chapterPage = qs('[data-course-id][data-chapter-slug]');
  if (chapterPage) {
    window.TellglassProgress.mark(
      chapterPage.getAttribute('data-course-id'),
      chapterPage.getAttribute('data-chapter-slug')
    );
  }

  qsa('[data-progress-slug]').forEach(function (el) {
    var courseId = el.getAttribute('data-progress-course');
    var slug = el.getAttribute('data-progress-slug');
    if (courseId && slug && window.TellglassProgress.has(courseId, slug)) {
      el.classList.add('text-emerald-500');
      el.classList.remove('text-gray-300');
    }
  });
})();
