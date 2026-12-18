(function (app) {
  'use strict';

  const { DUPLICATE_GROUP_MESSAGE, MARITAL_MAP } = app.config;
  const regState = app.state;
  const {
    toEnDigits,
    cleanDigits,
    isValidNationalID,
    populateDateDropdowns,
    setDateDropdowns,
    normalizeMembersArray,
    setIdBadgeState
  } = app.utils;
  const { getIdCacheKey, isAvailableIdStatus, checkCitizenId } = app.api;

  function handleRelatedIdLiveInput(inputEl, badgeEl, baseClass) {
    inputEl.value = cleanDigits(inputEl.value);
    if (inputEl.value.length === 9 && !isValidNationalID(inputEl.value)) {
      setIdBadgeState(inputEl, badgeEl, baseClass, { text: '✕ رقم هوية غير صحيح', tone: 'error' });
    } else {
      setIdBadgeState(inputEl, badgeEl, baseClass, { tone: 'hidden' });
    }
  }

  async function validateRelatedIdField({
    inputEl,
    badgeEl,
    baseClass,
    isDuplicateFn,
    duplicateMessage,
    checkingMessage,
    availableMessage
  }) {
    const nid = cleanDigits(inputEl.value);
    inputEl.value = nid;

    if (!nid) {
      setIdBadgeState(inputEl, badgeEl, baseClass, { tone: 'hidden' });
      return true;
    }
    if (!isValidNationalID(nid)) {
      setIdBadgeState(inputEl, badgeEl, baseClass, { text: '✕ رقم هوية غير صحيح', tone: 'error' });
      return false;
    }
    if (isDuplicateFn(nid)) {
      setIdBadgeState(inputEl, badgeEl, baseClass, { text: duplicateMessage, tone: 'error' });
      return false;
    }

    setIdBadgeState(inputEl, badgeEl, baseClass, { text: checkingMessage, tone: 'muted' });
    try {
      const res = await checkCitizenId(nid);
      if (isAvailableIdStatus(res.status)) {
        setIdBadgeState(inputEl, badgeEl, baseClass, { text: availableMessage, tone: 'success' });
        return true;
      }
      const msg = res.status === 'duplicate_group'
        ? DUPLICATE_GROUP_MESSAGE
        : '✕ هذا الرقم مسجل مسبقاً في النظام';
      setIdBadgeState(inputEl, badgeEl, baseClass, { text: msg, tone: 'error' });
      return false;
    } catch (e) {
      setIdBadgeState(inputEl, badgeEl, baseClass, { tone: 'hidden' });
      return true;
    }
  }

  async function validateSpouseIdField() {
    const valid = await validateRelatedIdField({
      inputEl: document.getElementById('spouseId'),
      badgeEl: document.getElementById('spouseIdStatusBadge'),
      baseClass: 'text-xs font-bold mt-1 block',
      isDuplicateFn: nid => nid === regState.verifiedNid,
      duplicateMessage: '✕ لا يمكن أن يطابق رقم هوية الزوج/الزوجة رقم هوية مقدم الطلب',
      checkingMessage: 'جارٍ فحص رقم الهوية...',
      availableMessage: '✓ رقم الهوية صحيح ومتاح'
    });
    regState.spouseIdValid = valid;
    return valid;
  }

  function updateDependentsBadge() {
    const container = document.getElementById('dependentsContainer');
    const wrapper = document.getElementById('dependentsWrapper');
    const count = container.children.length;
    document.getElementById('dependentsCountBadge').textContent = String(count);
    wrapper.classList.toggle('hidden', count === 0);
  }

  function renumberDependentRows() {
    document.querySelectorAll('#dependentsContainer .dependent-row').forEach((row, i) => {
      const seq = row.querySelector('.dep-seq');
      if (seq) seq.textContent = String(i + 1);
    });
  }

  function updateFamilySizeFromRows() {
    const isMarried = document.getElementById('regMaritalStatus').value === 'متزوج/متزوجة';
    const baseCount = isMarried ? 2 : 1;
    const totalRows = document.getElementById('dependentsContainer').children.length;
    document.getElementById('regFamilySize').value = String(baseCount + totalRows);
  }

  function createDependentRow(memberData = null) {
    regState.dependentCounter += 1;
    const idx = regState.dependentCounter;
    const container = document.getElementById('dependentsContainer');

    const row = document.createElement('div');
    row.className = 'dependent-row py-3.5 first:pt-1 space-y-2.5 animate-fadeIn';
    row.dataset.rowIdx = String(idx);

    row.innerHTML = `
      <div class="flex items-center justify-between">
        <span class="text-xs font-extrabold text-[#881337]">فرد / معال #<span class="dep-seq num-en">${container.children.length + 1}</span></span>
        <button type="button" class="remove-dep-btn inline-flex items-center justify-center w-8 h-8 text-sm font-bold text-rose-700 hover:text-rose-900 rounded-lg border border-rose-200" title="حذف الفرد">
          <span>-</span>
        </button>
      </div>
      <div class="space-y-2.5">
        <div>
          <label class="app-label">الاسم الكامل *</label>
          <input type="text" class="dep-name app-input" required placeholder="الاسم الرباعي">
        </div>
        <div>
          <label class="app-label">رقم الهوية (9 أرقام) *</label>
          <input type="text" inputmode="numeric" maxlength="9" class="dep-nid app-input num-en text-center tracking-widest" required placeholder="9 أرقام">
          <span class="dep-nid-status hidden text-xs font-bold mt-1 block"></span>
        </div>
      </div>
      <div>
        <label class="app-label">تاريخ الميلاد (يوم / شهر / سنة) *</label>
        <div class="grid grid-cols-3 gap-2" dir="rtl">
          <select class="dep-dob-day app-input !px-2 text-center num-en" required></select>
          <select class="dep-dob-month app-input !px-2 text-center num-en" required></select>
          <select class="dep-dob-year app-input !px-2 text-center num-en" required></select>
        </div>
      </div>
    `;

    populateDateDropdowns(
      row.querySelector('.dep-dob-day'),
      row.querySelector('.dep-dob-month'),
      row.querySelector('.dep-dob-year')
    );

    const nidInput = row.querySelector('.dep-nid');
    const statusSpan = row.querySelector('.dep-nid-status');
    if (memberData && typeof memberData === 'object') {
      row.querySelector('.dep-name').value = memberData.full_name || memberData.fullName || memberData.name || '';
      const preNid = cleanDigits(memberData.national_id || memberData.nationalId || memberData.id || '');
      nidInput.value = preNid;
      setDateDropdowns(
        row.querySelector('.dep-dob-day'),
        row.querySelector('.dep-dob-month'),
        row.querySelector('.dep-dob-year'),
        memberData.dob || memberData.birth_date || ''
      );
      if (preNid.length === 9) {
        regState.idCheckCache.set(getIdCacheKey(preNid), { status: 'new' });
      }
    }

    nidInput.addEventListener('input', () => {
      handleRelatedIdLiveInput(nidInput, statusSpan, 'dep-nid-status text-xs font-bold mt-1 block');
    });

    nidInput.addEventListener('blur', () => validateRelatedIdField({
      inputEl: nidInput,
      badgeEl: statusSpan,
      baseClass: 'dep-nid-status text-xs font-bold mt-1 block',
      isDuplicateFn: val => val === regState.verifiedNid || val === cleanDigits(document.getElementById('spouseId').value),
      duplicateMessage: '✕ مكرر مع رب الأسرة أو الزوج/ة',
      checkingMessage: 'جارٍ التحقق...',
      availableMessage: '✓ صحيح ومتاح'
    }));

    row.querySelector('.remove-dep-btn').addEventListener('click', () => {
      row.remove();
      renumberDependentRows();
      updateDependentsBadge();
      updateFamilySizeFromRows();
    });

    container.appendChild(row);
    renumberDependentRows();
    updateDependentsBadge();
  }

  function syncDependentRowsWithFamilySize() {
    const familySize = parseInt(toEnDigits(document.getElementById('regFamilySize').value), 10);
    if (isNaN(familySize) || familySize < 1) return;

    const isMarried = document.getElementById('regMaritalStatus').value === 'متزوج/متزوجة';
    const baseAdults = isMarried ? 2 : 1;
    const targetDependents = Math.max(0, Math.min(28, familySize - baseAdults));

    const container = document.getElementById('dependentsContainer');
    while (container.children.length < targetDependents) {
      createDependentRow();
    }
    while (container.children.length > targetDependents) {
      container.lastElementChild.remove();
    }
    renumberDependentRows();
    updateDependentsBadge();
  }

  function prefillRegistrationForm(data) {
    if (!data || typeof data !== 'object') return;

    const primaryNid = cleanDigits(data.national_id || regState.verifiedNid);
    if (primaryNid) {
      regState.idCheckCache.set(getIdCacheKey(primaryNid), { status: 'new' });
    }

    const fullNameVal = data.full_name || data.fullName || '';
    if (fullNameVal) document.getElementById('regFullName').value = fullNameVal;

    if (data.dob) {
      setDateDropdowns(
        document.getElementById('regDobDay'),
        document.getElementById('regDobMonth'),
        document.getElementById('regDobYear'),
        data.dob
      );
    }

    const phoneVal = cleanDigits(data.phone || '');
    if (phoneVal) document.getElementById('regPhone').value = phoneVal;
    const whatsappVal = cleanDigits(data.whatsapp || '');
    if (whatsappVal) document.getElementById('regWhatsapp').value = whatsappVal;

    const rawMarital = (data.marital_status || data.maritalStatus || '').trim();
    const resolvedMarital = MARITAL_MAP[rawMarital] || rawMarital;
    const maritalSel = document.getElementById('regMaritalStatus');
    if (resolvedMarital && Array.from(maritalSel.options).some(o => o.value === resolvedMarital)) {
      maritalSel.value = resolvedMarital;
    }
    const isMarried = maritalSel.value === 'متزوج/متزوجة';
    document.getElementById('spouseSection').classList.toggle('hidden', !isMarried);

    if (isMarried) {
      document.getElementById('spouseName').value = data.spouse_name || data.spouseName || '';
      const spNid = cleanDigits(data.spouse_id || data.spouse_national_id || data.spouseId || '');
      document.getElementById('spouseId').value = spNid;
      if (spNid.length === 9) {
        regState.idCheckCache.set(getIdCacheKey(spNid), { status: 'new' });
      }
      if (data.spouse_dob || data.spouseDob) {
        setDateDropdowns(
          document.getElementById('spouseDobDay'),
          document.getElementById('spouseDobMonth'),
          document.getElementById('spouseDobYear'),
          data.spouse_dob || data.spouseDob
        );
      }
    }

    const membersList = normalizeMembersArray(data.family_members || data.familyMembers);
    const depContainer = document.getElementById('dependentsContainer');
    depContainer.innerHTML = '';
    regState.dependentCounter = 0;

    if (membersList.length > 0) {
      membersList.forEach(member => createDependentRow(member));
    }

    const famSizeVal = data.family_size ?? data.family_count ?? data.familyCount;
    if (famSizeVal !== undefined && famSizeVal !== null && famSizeVal !== '') {
      document.getElementById('regFamilySize').value = String(parseInt(toEnDigits(famSizeVal), 10) || '');
      if (membersList.length === 0) {
        syncDependentRowsWithFamilySize();
      }
    } else if (membersList.length > 0) {
      document.getElementById('regFamilySize').value = String((isMarried ? 2 : 1) + membersList.length);
    }
    updateDependentsBadge();

    const rawHealth = (data.health_status || data.healthStatus || '').trim();
    const rawHealthDetails = (data.health_details || data.healthDetails || '').trim();
    const isHealthy = !rawHealth || rawHealth === 'سليم' || rawHealth === 'سليم والحمد لله';
    const targetRadioVal = isHealthy ? 'سليم' : 'مريض / ذو إعاقة';
    const radioEl = document.querySelector(`input[name="healthStatusRadio"][value="${targetRadioVal}"]`);
    if (radioEl) radioEl.checked = true;

    const healthWrap = document.getElementById('healthDetailsWrap');
    const healthInput = document.getElementById('regHealthDetails');
    if (!isHealthy) {
      healthWrap.classList.remove('hidden');
      healthInput.required = true;
      healthInput.value = rawHealthDetails || (rawHealth !== 'مريض / ذو إعاقة' ? rawHealth : '');
    } else {
      healthWrap.classList.add('hidden');
      healthInput.required = false;
      healthInput.value = '';
    }

    if (data.notes) document.getElementById('regNotes').value = data.notes;
    if (data.address) document.getElementById('regAddress').value = data.address;
  }

  app.family = {
    handleRelatedIdLiveInput,
    validateSpouseIdField,
    updateDependentsBadge,
    renumberDependentRows,
    updateFamilySizeFromRows,
    createDependentRow,
    syncDependentRowsWithFamilySize,
    prefillRegistrationForm
  };
})(window.CitizenApp = window.CitizenApp || {});
