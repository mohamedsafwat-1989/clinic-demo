/* =========================================================
   نظام الحجز: تقويم + مواعيد متاحة + رسالة واتساب
   كل حاجة client-side، مفيش سيرفر ومفيش تخزين.
   ========================================================= */
(function () {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const state = {
    today: startOfDay(new Date()),
    viewMonth: null,     // أول يوم في الشهر المعروض
    selectedDate: null,  // Date
    selectedTime: null   // 'HH:MM'
  };

  const el = {
    monthLabel: $('#monthLabel'),
    grid: $('#calendarGrid'),
    prev: $('#prevMonth'),
    next: $('#nextMonth'),
    slotsWrap: $('#slotsWrap'),
    slotsGrid: $('#slotsGrid'),
    slotsDate: $('#slotsDate'),
    slotsEmpty: $('#slotsEmpty'),
    form: $('#bookingForm'),
    name: $('#name'),
    phone: $('#phone'),
    service: $('#service'),
    notes: $('#notes'),
    nameError: $('#nameError'),
    phoneError: $('#phoneError'),
    serviceError: $('#serviceError'),
    preview: $('#preview'),
    previewText: $('#previewText'),
    steps: $$('#steps li'),
    sumService: $('#sumService'),
    sumDate: $('#sumDate'),
    sumTime: $('#sumTime'),
    sumName: $('#sumName'),
    editBtn: $('#editBtn')
  };

  /* ---------- أدوات مساعدة ---------- */

  function startOfDay(d) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }

  function addDays(d, n) {
    const c = new Date(d);
    c.setDate(c.getDate() + n);
    return c;
  }

  function sameDay(a, b) {
    return !!a && !!b &&
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate();
  }

  function toMinutes(hhmm) {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + m;
  }

  function fromMinutes(min) {
    const h = Math.floor(min / 60);
    const m = min % 60;
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  }

  const dateFmt = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });
  const monthFmt = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { month: 'long', year: 'numeric' });
  const timeFmt = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit' });

  function formatDate(d) { return dateFmt.format(d); }
  function formatTime(hhmm) {
    const [h, m] = hhmm.split(':').map(Number);
    const d = new Date(2026, 0, 1, h, m);
    return timeFmt.format(d);
  }

  function dayKey(d) {
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  /* محجوز تجريبي ثابت: نفس اليوم بيدي نفس النتيجة كل مرة */
  function isDemoBusy(d, time) {
    if (!CLINIC.demoBusySlots) return false;
    const s = dayKey(d) + '|' + time;
    let hash = 0;
    for (let i = 0; i < s.length; i++) {
      hash = (hash * 31 + s.charCodeAt(i)) % 100000;
    }
    return hash % 100 < 24;
  }

  function getHoursFor(date) {
    return CLINIC.hours[date.getDay()] || null;
  }

  /* ---------- توليد المواعيد ---------- */

  function buildSlots(date) {
    const hours = getHoursFor(date);
    if (!hours) return [];

    const step = CLINIC.slotMinutes;
    const open = toMinutes(hours.open);
    const close = toMinutes(hours.close);
    const bStart = toMinutes(CLINIC.breakStart);
    const bEnd = toMinutes(CLINIC.breakEnd);

    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const isToday = sameDay(date, state.today);

    const slots = [];
    for (let t = open; t + step <= close; t += step) {
      const inBreak = t >= bStart && t < bEnd;
      const time = fromMinutes(t);
      const isPast = isToday && t <= nowMin + 30;
      const busy = !inBreak && !isPast && isDemoBusy(date, time);
      slots.push({
        time: time,
        label: formatTime(time),
        disabled: inBreak || isPast || busy,
        reason: inBreak ? 'break' : isPast ? 'past' : busy ? 'busy' : ''
      });
    }
    return slots;
  }

  function hasFreeSlot(date) {
    return buildSlots(date).some(s => !s.disabled);
  }

  /* ---------- التقويم ---------- */

  function renderCalendar() {
    const cursor = state.viewMonth;
    el.monthLabel.textContent = monthFmt.format(cursor);
    el.grid.innerHTML = '';

    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const first = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // التقويم بيبدأ بالسبت: السبت=0 ... الجمعة=6
    const offset = (first.getDay() + 1) % 7;

    for (let i = 0; i < offset; i++) {
      const empty = document.createElement('span');
      empty.className = 'day day--empty';
      el.grid.appendChild(empty);
    }

    const maxDate = addDays(state.today, CLINIC.maxDaysAhead);

    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(year, month, d);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'day';
      btn.textContent = new Intl.NumberFormat('ar-EG-u-nu-latn').format(d);
      btn.dataset.date = dayKey(date);

      const hours = getHoursFor(date);
      const isPast = date < state.today;
      const tooFar = date > maxDate;
      const closed = !hours;
      const full = !closed && !isPast && !tooFar && !hasFreeSlot(date);

      if (isPast || tooFar || closed || full) {
        btn.disabled = true;
        if (closed) btn.classList.add('is-closed');
        if (full) btn.classList.add('is-full');
      }

      if (sameDay(date, state.today)) btn.classList.add('is-today');
      if (sameDay(date, state.selectedDate)) btn.classList.add('is-selected');

      btn.setAttribute('aria-label', formatDate(date) + (closed ? ' — يوم إجازة' : ''));
      if (sameDay(date, state.selectedDate)) btn.setAttribute('aria-pressed', 'true');

      btn.addEventListener('click', () => selectDate(date));
      el.grid.appendChild(btn);
    }

    // أزرار التنقل
    const currentMonthStart = new Date(state.today.getFullYear(), state.today.getMonth(), 1);
    el.prev.disabled = cursor <= currentMonthStart;
    const maxMonthStart = new Date(maxDate.getFullYear(), maxDate.getMonth(), 1);
    el.next.disabled = cursor >= maxMonthStart;
  }

  function selectDate(date) {
    state.selectedDate = date;
    state.selectedTime = null;
    renderCalendar();
    renderSlots();
    setStep(2);
    el.form.hidden = true;
    el.preview.open = false;
    updateSummary();
    el.slotsWrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function renderSlots() {
    const date = state.selectedDate;
    el.slotsGrid.innerHTML = '';
    if (!date) { el.slotsWrap.hidden = true; return; }

    el.slotsWrap.hidden = false;
    el.slotsDate.textContent = '— ' + formatDate(date);

    const slots = buildSlots(date).filter(s => s.reason !== 'break');
    const free = slots.filter(s => !s.disabled);
    el.slotsEmpty.hidden = free.length > 0;

    slots.forEach(slot => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'slot';
      b.textContent = slot.label;
      b.disabled = slot.disabled;
      b.setAttribute('aria-pressed', 'false');
      if (slot.disabled && slot.reason === 'busy') b.title = 'محجوز';
      b.addEventListener('click', () => selectSlot(slot.time));
      el.slotsGrid.appendChild(b);
    });
  }

  function selectSlot(time) {
    state.selectedTime = time;
    $$('.slot', el.slotsGrid).forEach(b => {
      const isSel = b.textContent === formatTime(time);
      b.classList.toggle('is-selected', isSel);
      b.setAttribute('aria-pressed', isSel ? 'true' : 'false');
    });
    el.form.hidden = false;
    setStep(3);
    updateSummary();
    updatePreview();
    el.name.focus({ preventScroll: true });
  }

  /* ---------- الخطوات ---------- */

  function setStep(n) {
    el.steps.forEach(li => {
      const step = Number(li.dataset.step);
      li.classList.toggle('is-active', step === n);
      li.classList.toggle('is-done', step < n);
    });
  }

  /* ---------- الفورم ---------- */

  function normalizePhone(raw) {
    let digits = String(raw).replace(/[^\d+]/g, '');
    digits = digits.replace(/^\+/, '');
    if (digits.startsWith('0020')) digits = digits.slice(4);
    else if (digits.startsWith('20')) digits = digits.slice(2);
    if (digits.length === 10 && digits.startsWith('1')) digits = '0' + digits;
    return digits;
  }

  function validate() {
    let ok = true;
    const name = el.name.value.trim();
    const phone = normalizePhone(el.phone.value);
    const service = el.service.value;

    clearError(el.name, el.nameError);
    clearError(el.phone, el.phoneError);
    clearError(el.service, el.serviceError);

    if (name.length < 3) {
      setError(el.name, el.nameError, 'اكتب اسمك بالكامل (٣ حروف على الأقل).');
      ok = false;
    }

    if (!/^01[0125]\d{8}$/.test(phone)) {
      setError(el.phone, el.phoneError, 'رقم الموبايل لازم يكون ١١ رقم ويبدأ بـ 010 أو 011 أو 012 أو 015.');
      ok = false;
    }

    if (!service) {
      setError(el.service, el.serviceError, 'اختار الخدمة المطلوبة.');
      ok = false;
    }

    return ok;
  }

  function setError(input, holder, msg) {
    holder.textContent = msg;
    input.closest('.field').classList.add('is-invalid');
    input.setAttribute('aria-invalid', 'true');
  }

  function clearError(input, holder) {
    holder.textContent = '';
    input.closest('.field').classList.remove('is-invalid');
    input.removeAttribute('aria-invalid');
  }

  function selectedServiceName() {
    const s = CLINIC.services.find(x => x.id === el.service.value);
    return s ? s.name : '';
  }

  function buildMessage() {
    const name = el.name.value.trim() || '[الاسم]';
    const phone = normalizePhone(el.phone.value) || '[الموبايل]';
    const service = selectedServiceName() || '[الخدمة]';
    const date = state.selectedDate ? formatDate(state.selectedDate) : '[اليوم]';
    const time = state.selectedTime ? formatTime(state.selectedTime) : '[الميعاد]';
    const notes = el.notes.value.trim();

    const lines = [
      'مرحبًا ' + CLINIC.name + '،',
      'عايز أحجز ميعاد.',
      '',
      'الاسم: ' + name,
      'الموبايل: ' + phone,
      'الخدمة: ' + service,
      'اليوم: ' + date,
      'الميعاد: ' + time
    ];

    if (notes) lines.push('ملاحظات: ' + notes);

    lines.push('', 'برجاء تأكيد الميعاد لو متاح.');
    return lines.join('\n');
  }

  function updatePreview() {
    el.previewText.textContent = buildMessage();
  }

  function updateSummary() {
    el.sumService.textContent = selectedServiceName() || '—';
    el.sumDate.textContent = state.selectedDate ? formatDate(state.selectedDate) : '—';
    el.sumTime.textContent = state.selectedTime ? formatTime(state.selectedTime) : '—';
    el.sumName.textContent = el.name.value.trim() || '—';
  }

  function sendToWhatsApp() {
    if (!state.selectedDate || !state.selectedTime) {
      el.slotsWrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (!validate()) {
      const invalid = $('.field.is-invalid input, .field.is-invalid select');
      if (invalid) invalid.focus();
      return;
    }

    updatePreview();
    const text = buildMessage();
    const url = 'https://wa.me/' + CLINIC.phone.whatsapp + '?text=' + encodeURIComponent(text);

    const win = window.open(url, '_blank', 'noopener');
    if (!win) window.location.href = url;

    el.preview.open = true;
    el.preview.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  /* ---------- التشغيل ---------- */

  function init() {
    // الصفحة دي مش فيها فورم حجز — بنرجع بهدوء
    if (!el.grid || !el.form || !el.service) return;

    // خدمات
    CLINIC.services.forEach(s => {
      const opt = document.createElement('option');
      opt.value = s.id;
      opt.textContent = s.name;
      el.service.appendChild(opt);
    });

    state.viewMonth = new Date(state.today.getFullYear(), state.today.getMonth(), 1);
    renderCalendar();
    updatePreview();

    el.prev.addEventListener('click', () => {
      state.viewMonth = new Date(state.viewMonth.getFullYear(), state.viewMonth.getMonth() - 1, 1);
      renderCalendar();
    });

    el.next.addEventListener('click', () => {
      state.viewMonth = new Date(state.viewMonth.getFullYear(), state.viewMonth.getMonth() + 1, 1);
      renderCalendar();
    });

    el.form.addEventListener('submit', e => {
      e.preventDefault();
      sendToWhatsApp();
    });

    el.form.addEventListener('input', () => {
      updateSummary();
      updatePreview();
    });

    el.service.addEventListener('change', () => {
      updateSummary();
      updatePreview();
    });

    el.editBtn.addEventListener('click', () => {
      el.form.hidden = true;
      setStep(1);
      renderCalendar();
    });
  }

  document.addEventListener('DOMContentLoaded', init);

  // أدوات الحجز بتتشارك مع main.js عشان شريط أقرب ميعاد
  window.clinicBooking = { state, buildMessage, buildSlots };
})();
