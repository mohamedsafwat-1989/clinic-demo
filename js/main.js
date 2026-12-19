/* =========================================================
   السلوك العام للصفحة: القائمة، حالة الفتح، ساعات العمل، الظهور
   ========================================================= */
(function () {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);

  const DAYS_ORDER = [6, 0, 1, 2, 3, 4, 5]; // السبت أول يوم
  const DAY_LABELS = { 6: 'السبت', 0: 'الأحد', 1: 'الاثنين', 2: 'الثلاثاء', 3: 'الأربعاء', 4: 'الخميس', 5: 'الجمعة' };

  const timeFmt = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit' });

  function toMinutes(hhmm) {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + m;
  }

  function pretty(hhmm) {
    const [h, m] = hhmm.split(':').map(Number);
    return timeFmt.format(new Date(2026, 0, 1, h, m));
  }

  function hoursFor(dayIndex) {
    return CLINIC.hours[dayIndex] || null;
  }

  /* ---------- القائمة على الموبايل ---------- */
  function initNav() {
    const toggle = $('#navToggle');
    const nav = $('#nav');
    if (!toggle || !nav) return;

    const close = () => {
      nav.classList.remove('is-open');
      document.body.classList.remove('nav-open');
      toggle.setAttribute('aria-expanded', 'false');
    };

    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      document.body.classList.toggle('nav-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    nav.addEventListener('click', e => {
      if (e.target.closest('a')) close();
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') close();
    });

    document.addEventListener('click', e => {
      if (!nav.contains(e.target) && !toggle.contains(e.target)) close();
    });
  }

  /* ---------- ظل الهيدر عند التمرير ---------- */
  function initHeaderShadow() {
    const header = $('#header');
    if (!header) return;
    const onScroll = () => header.classList.toggle('header--scrolled', window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------- حالة العيادة الآن ---------- */
  function initOpenState() {
    const pill = $('#openLabel');
    const dot = $('#openDot');
    if (!pill) return;

    const now = new Date();
    const mins = now.getHours() * 60 + now.getMinutes();
    const today = hoursFor(now.getDay());
    const badge = pill.closest('.pill');

    if (today && mins >= toMinutes(today.open) && mins < toMinutes(today.close)) {
      pill.textContent = 'مفتوح دلوقتي · لحد ' + pretty(today.close);
      return;
    }

    badge.classList.add('is-closed');
    if (dot) dot.style.background = '#c08a6a';

    if (today && mins < toMinutes(today.open)) {
      pill.textContent = 'بيفتح ' + pretty(today.open);
      return;
    }

    for (let i = 1; i <= 7; i++) {
      const d = new Date(now);
      d.setDate(d.getDate() + i);
      const h = hoursFor(d.getDay());
      if (h) {
        pill.textContent = 'مقفول دلوقتي · يفتح ' + DAY_LABELS[d.getDay()] + ' ' + pretty(h.open);
        return;
      }
    }
    pill.textContent = 'مقفول دلوقتي';
  }

  /* ---------- جدول المواعيد ---------- */
  function initHoursTable() {
    const table = $('#hoursTable');
    const body = table ? table.querySelector('tbody') : null;
    const todayIndex = new Date().getDay();

    if (body) DAYS_ORDER.forEach(day => {
      const h = hoursFor(day);
      const tr = document.createElement('tr');
      if (day === todayIndex) tr.className = 'is-today';

      const tdDay = document.createElement('td');
      tdDay.textContent = DAY_LABELS[day];

      const tdHours = document.createElement('td');
      if (h) {
        tdHours.textContent = pretty(h.open) + ' — ' + pretty(h.close);
      } else {
        tdHours.textContent = 'مقفول';
        tdHours.classList.add('is-closed');
      }

      tr.append(tdDay, tdHours);
      body.appendChild(tr);
    });

    const todayCell = $('#todayHours');
    if (todayCell) {
      const h = hoursFor(todayIndex);
      todayCell.textContent = h
        ? 'النهاردة: ' + pretty(h.open) + ' — ' + pretty(h.close)
        : 'النهاردة إجازة';
    }
  }

  /* ---------- أقرب ميعاد متاح ---------- */
  function initNextSlot() {
    const target = $('#nextSlot');
    if (!target || !window.clinicBooking) return;

    const { buildSlots } = window.clinicBooking;
    const today = new Date();
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    for (let i = 0; i < 30; i++) {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      const slots = buildSlots(d).filter(s => !s.disabled);
      if (!slots.length) continue;

      const dayLabel = i === 0 ? 'النهاردة' : i === 1 ? 'بكرة' : DAY_LABELS[d.getDay()];
      target.textContent = dayLabel + ' ' + slots[0].label;
      return;
    }
    target.textContent = 'قريب';
  }

  /* ---------- ظهور تدريجي ---------- */
  function initReveal() {
    if (!('IntersectionObserver' in window)) return;

    const selectors = [
      '.section__head', '.card', '.feature', '.review', '.gallery__item',
      '.doctor__content', '.doctor__media', '.price-table', '.accordion details',
      '.contact__info', '.contact__map', '.stats'
    ];

    const items = selectors.flatMap(s => Array.from(document.querySelectorAll(s)));
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    items.forEach((item, i) => {
      item.classList.add('reveal');
      item.style.transitionDelay = Math.min(i % 4, 3) * 60 + 'ms';
      io.observe(item);
    });
  }

  /* ---------- جدول الأسعار من data.js ---------- */
  function initPrices() {
    if (typeof CLINIC === 'undefined' || !CLINIC.services) return;
    const table = $('#priceTable');
    const digits = new Intl.NumberFormat('ar-EG', { useGrouping: false });

    // بنمسح الصفوف القديمة ونبنيها من بيانات العيادة عشان السعر يتغير من مكان واحد
    if (table) Array.from(table.querySelectorAll('.price-row:not(.price-row--head)')).forEach(r => r.remove());

    if (table) CLINIC.services.forEach(svc => {
      const row = document.createElement('div');
      row.className = 'price-row';
      row.setAttribute('role', 'row');

      const name = document.createElement('span');
      name.setAttribute('role', 'cell');
      name.textContent = svc.name;

      const price = document.createElement('span');
      price.setAttribute('role', 'cell');
      price.textContent = digits.format(svc.price) + ' جنيه';

      row.append(name, price);
      table.appendChild(row);
    });

    // كروت الخدمات كمان بتاخد سعرها من نفس المكان
    document.querySelectorAll('[data-price]').forEach(span => {
      const svc = CLINIC.services.find(x => x.id === span.dataset.price);
      if (!svc) return;
      span.textContent = 'يبدأ من ' + digits.format(svc.price) + ' جنيه' + (span.dataset.priceSuffix || '');
    });
  }

  /* ---------- إخفاء الزر العائم جوه قسم الحجز ---------- */
  function initFab() {
    const fab = document.querySelector('.fab');
    const booking = document.querySelector('#booking');
    if (!fab || !booking || !('IntersectionObserver' in window)) return;

    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        fab.classList.toggle('is-hidden', entry.isIntersecting);
      });
    }, { threshold: 0.12 });

    io.observe(booking);
  }

  function initYear() {
    const y = $('#year');
    if (y) y.textContent = new Date().getFullYear();
  }

  document.addEventListener('DOMContentLoaded', () => {
    initNav();
    initHeaderShadow();
    initOpenState();
    initHoursTable();
    initPrices();
    initNextSlot();
    initFab();
    initReveal();
    initYear();
  });
})();
