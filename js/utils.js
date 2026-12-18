(function (app) {
  'use strict';

  const { NUMERIC_MONTHS } = app.config;
  const regState = app.state;

  // Build date <option> markup once instead of regenerating it for every row
  const DAY_OPTIONS_HTML = '<option value="">اليوم</option>' +
    Array.from({ length: 31 }, (_, i) => {
      const v = String(i + 1).padStart(2, '0');
      return `<option value="${v}">${v}</option>`;
    }).join('');

  const MONTH_OPTIONS_HTML = '<option value="">الشهر</option>' +
    NUMERIC_MONTHS.map(m => `<option value="${m}">${m}</option>`).join('');

  const YEAR_OPTIONS_HTML = (() => {
    const years = [];
    for (let y = 2026; y >= 1930; y--) {
      years.push(`<option value="${y}">${y}</option>`);
    }
    return '<option value="">السنة</option>' + years.join('');
  })();

  function toEnDigits(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/[٠-٩]/g, d => '0123456789'['٠١٢٣٤٥٦٧٨٩'.indexOf(d)])
      .replace(/[۰-۹]/g, d => '0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(d)]);
  }

  function cleanDigits(str) {
    return toEnDigits(str).replace(/\D/g, '');
  }

  /**
   * Pure arithmetic 9-digit Palestinian National ID check-digit validation.
   */
  function isValidNationalID(id) {
    const clean = cleanDigits(id);
    if (clean.length !== 9) return false;
    if (new Set(clean.split('')).size <= 1) return false;
    let sum = 0;
    for (let i = 0; i < 9; i++) {
      let product = Number(clean[i]) * (i % 2 === 0 ? 1 : 2);
      if (product > 9) product -= 9;
      sum += product;
    }
    return sum % 10 === 0;
  }

  function populateDateDropdowns(dayEl, monthEl, yearEl) {
    if (!dayEl || !monthEl || !yearEl) return;
    dayEl.innerHTML = DAY_OPTIONS_HTML;
    monthEl.innerHTML = MONTH_OPTIONS_HTML;
    yearEl.innerHTML = YEAR_OPTIONS_HTML;
  }

  function setDateDropdowns(dayEl, monthEl, yearEl, isoDate) {
    if (!dayEl || !monthEl || !yearEl) return;
    const clean = toEnDigits(isoDate || '').trim();
    const parts = clean.split('-');
    if (parts.length === 3) {
      yearEl.value = parts[0] || '';
      monthEl.value = parts[1].padStart(2, '0') || '';
      dayEl.value = parts[2].slice(0, 2).padStart(2, '0') || '';
    } else {
      yearEl.value = '';
      monthEl.value = '';
      dayEl.value = '';
    }
  }

  function formatNumericDate(year, month, day) {
    const parts = /^([0-9]{4})-([0-9]{1,2})-([0-9]{1,2})$/.exec(
      toEnDigits(`${year ?? ''}-${month ?? ''}-${day ?? ''}`)
    );
    if (!parts) return '';
    return `${parts[1]}-${parts[2].padStart(2, '0')}-${parts[3].padStart(2, '0')}`;
  }

  function getComposedDate(dayEl, monthEl, yearEl) {
    return formatNumericDate(yearEl?.value, monthEl?.value, dayEl?.value);
  }

  function normalizeMembersArray(raw) {
    let arr = raw || [];
    if (typeof arr === 'string') {
      try { arr = JSON.parse(arr); } catch (e) { arr = []; }
    }
    if (!Array.isArray(arr)) return [];
    return arr.map(m => ({
      full_name: (m.full_name || m.fullName || m.name || '').trim(),
      national_id: cleanDigits(m.national_id || m.nationalId || m.id || ''),
      dob: toEnDigits(m.dob || m.birth_date || '').trim()
    })).filter(m => m.full_name || m.national_id);
  }

  function showToast(msg, isSuccess = true) {
    const toast = document.getElementById('toast');
    const msgEl = document.getElementById('toastMsg');
    const iconEl = document.getElementById('toastIcon');
    if (!toast || !msgEl || !iconEl) return;
    msgEl.textContent = toEnDigits(msg);
    iconEl.textContent = isSuccess ? '✓' : '✕';
    iconEl.className = isSuccess ? 'text-emerald-600 font-bold' : 'text-rose-600 font-bold';
    toast.classList.remove('hidden');
    if (regState.toastTimer) clearTimeout(regState.toastTimer);
    regState.toastTimer = setTimeout(() => toast.classList.add('hidden'), 3600);
  }

  function setCardVisible(elOrId, visible) {
    const el = typeof elOrId === 'string' ? document.getElementById(elOrId) : elOrId;
    if (!el) return;
    el.classList.toggle('hidden', !visible);
    el.style.display = visible ? 'block' : 'none';
  }

  function setIdBadgeState(inputEl, badgeEl, baseClass, { text = '', tone = 'hidden' } = {}) {
    if (!badgeEl) return;
    if (inputEl) inputEl.classList.toggle('!border-rose-500', tone === 'error');
    if (tone === 'hidden') {
      badgeEl.classList.add('hidden');
      return;
    }
    const toneClass = tone === 'error'
      ? 'text-rose-700'
      : tone === 'success'
        ? 'text-emerald-700'
        : 'text-slate-500';
    badgeEl.textContent = text;
    badgeEl.className = `${baseClass} ${toneClass}`.trim();
  }

  app.utils = {
    toEnDigits,
    cleanDigits,
    isValidNationalID,
    populateDateDropdowns,
    setDateDropdowns,
    formatNumericDate,
    getComposedDate,
    normalizeMembersArray,
    showToast,
    setCardVisible,
    setIdBadgeState
  };
})(window.CitizenApp = window.CitizenApp || {});
