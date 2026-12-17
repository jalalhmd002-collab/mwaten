(function (app) {
  'use strict';

  const { DUPLICATE_GROUP_MESSAGE, sbClient } = app.config;
  const regState = app.state;
  const annState = app.announcements;
  const {
    toEnDigits,
    cleanDigits,
    isValidNationalID,
    populateDateDropdowns,
    formatNumericDate,
    getComposedDate,
    showToast,
    setCardVisible
  } = app.utils;
  const {
    getIdCacheKey,
    isExistingCitizenStatus,
    isHouseholdMemberStatus,
    isAvailableIdStatus,
    checkCitizenId,
    rpcCitizenBeneficiary,
    rpcVerifyCitizenUpdate,
    writeWithFamilyCountFallback,
    loadCitizenAnnouncements
  } = app.api;
  const {
    resetToStep1,
    unlockRegistrationForm,
    openExistingCitizenVerificationCard,
    openPrefilledEditFormFromVerifiedState,
    showFinalSuccessScreen
  } = app.nav;
  const {
    handleRelatedIdLiveInput,
    validateSpouseIdField,
    updateFamilySizeFromRows,
    createDependentRow,
    syncDependentRowsWithFamilySize
  } = app.family;

  async function handleGateSubmit(e) {
    e.preventDefault();
    const gateErr = document.getElementById('gateErrorBox');
    const famCard = document.getElementById('statusFamilyMemberCard');

    gateErr.classList.add('hidden');
    setCardVisible('statusRegisteredCard', false);
    setCardVisible(famCard, false);

    const nid = cleanDigits(document.getElementById('gateNationalId').value);
    document.getElementById('gateNationalId').value = nid;

    if (!isValidNationalID(nid)) {
      gateErr.textContent = 'رقم الهوية غير صحيح، يرجى التأكد من كتابة الرقم المكون من 9 أرقام بشكل سليم.';
      gateErr.classList.remove('hidden');
      document.getElementById('gateNationalId').focus();
      return;
    }

    const btn = document.getElementById('checkIdBtn');
    const btnTxt = document.getElementById('checkIdBtnText');
    btn.disabled = true;
    btnTxt.textContent = 'جارٍ الفحص...';

    try {
      const res = await checkCitizenId(nid, { primary: true });
      const status = String(res?.status || '').trim();

      if (status === 'duplicate_group') {
        gateErr.textContent = DUPLICATE_GROUP_MESSAGE;
        gateErr.classList.remove('hidden');
      } else if (isExistingCitizenStatus(status)) {
        openExistingCitizenVerificationCard(nid);
      } else if (isHouseholdMemberStatus(status)) {
        setCardVisible(famCard, true);
        famCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      } else if (status === 'new') {
        unlockRegistrationForm(nid, 'new');
        showToast('رقم الهوية متاح للتسجيل، يرجى إكمال البيانات');
      } else {
        gateErr.textContent = 'رقم الهوية المدخل غير صالح.';
        gateErr.classList.remove('hidden');
      }
    } catch (err) {
      console.error('Gate check error:', err);
      gateErr.textContent = 'حدث خطأ أثناء الاتصال بالخادم. يرجى المحاولة مرة أخرى.';
      gateErr.classList.remove('hidden');
    } finally {
      btn.disabled = false;
      btnTxt.textContent = 'فحص الهوية والمتابعة';
    }
  }

  async function handleVerifyUpdateClick() {
    const errEl = document.getElementById('verifyErrorMsg');
    errEl.classList.add('hidden');

    const phone = cleanDigits(document.getElementById('verifyPhoneInput').value);
    const dobParts = {
      day: document.getElementById('verifyDobDay').value,
      month: document.getElementById('verifyDobMonth').value,
      year: document.getElementById('verifyDobYear').value
    };
    const dob = formatNumericDate(dobParts.year, dobParts.month, dobParts.day);

    if (phone.length < 9 || !dob) {
      errEl.textContent = 'يرجى إدخال رقم الهاتف الكامل وتاريخ الميلاد بالكامل.';
      errEl.classList.remove('hidden');
      return;
    }

    const btn = document.getElementById('confirmVerifyUpdateBtn');
    const verificationVersion = regState.verificationVersion;
    btn.disabled = true;
    btn.textContent = 'جارٍ التحقق...';

    try {
      const res = await rpcVerifyCitizenUpdate(regState.verifiedNid, phone, dob);
      if (verificationVersion !== regState.verificationVersion) return;
      if (res?.verified === true) {
        regState.verifiedPhone = phone;
        regState.verifiedDobParts = dobParts;
        const workspace = res.data?.manager_id || res.data?.managerId || res.manager_id || res.managerId;
        if (workspace && workspace !== annState.owner) void loadCitizenAnnouncements(workspace);
        openPrefilledEditFormFromVerifiedState(res.data);
      } else {
        errEl.textContent = 'رقم الهاتف أو تاريخ الميلاد غير مطابق للسجل المسجل.';
        errEl.classList.remove('hidden');
      }
    } catch (e) {
      if (verificationVersion !== regState.verificationVersion) return;
      errEl.textContent = 'تعذر إتمام التحقق حالياً. يرجى المحاولة لاحقاً.';
      errEl.classList.remove('hidden');
    } finally {
      btn.disabled = false;
      btn.textContent = 'تحقق والمتابعة';
    }
  }

  async function handleRegistrationSubmit(e) {
    e.preventDefault();
    const alertBox = document.getElementById('formValidationAlert');
    alertBox.classList.add('hidden');

    const showFormErr = (msg) => {
      alertBox.textContent = toEnDigits(msg);
      alertBox.classList.remove('hidden');
      alertBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    const nationalId = cleanDigits(document.getElementById('regNationalId').value);
    const fullName = document.getElementById('regFullName').value.trim();
    const dob = getComposedDate(
      document.getElementById('regDobDay'),
      document.getElementById('regDobMonth'),
      document.getElementById('regDobYear')
    );
    const phone = cleanDigits(document.getElementById('regPhone').value);
    const whatsapp = cleanDigits(document.getElementById('regWhatsapp').value);
    const maritalStatus = document.getElementById('regMaritalStatus').value;
    const familySize = parseInt(toEnDigits(document.getElementById('regFamilySize').value), 10);
    const healthRadio = document.querySelector('input[name="healthStatusRadio"]:checked');
    const healthStatus = healthRadio ? healthRadio.value : 'سليم';
    const healthDetails = document.getElementById('regHealthDetails').value.trim();
    const notes = document.getElementById('regNotes').value.trim();
    const address = document.getElementById('regAddress').value.trim();

    if (!isValidNationalID(nationalId)) return showFormErr('رقم الهوية الأساسي غير صحيح.');
    if (nationalId !== regState.verifiedNid) return showFormErr('يرجى إعادة فحص رقم الهوية.');
    if (fullName.split(/\s+/).length < 3) return showFormErr('يرجى إدخال الاسم الرباعي الكامل.');
    if (!dob) return showFormErr('يرجى اختيار تاريخ الميلاد (اليوم والشهر والسنة).');
    if (!/^05\d{8}$/.test(phone) && phone.length < 9) {
      return showFormErr('يرجى إدخال رقم هاتف أساسي صحيح مبدوء بصفر (مثال: 0599123456).');
    }
    if (whatsapp && whatsapp.length < 9) {
      return showFormErr('رقم الواتساب المدخل غير مكتمل (مثال: 0599123456).');
    }
    if (!maritalStatus) return showFormErr('يرجى اختيار الحالة الاجتماعية.');
    const adults = maritalStatus === 'متزوج/متزوجة' ? 2 : 1;
    if (familySize !== adults + document.querySelectorAll('#dependentsContainer .dependent-row').length)
      return showFormErr('تحقق من عدد أفراد الأسرة، بما فيهم الزوج أو الزوجة والمعالون.');
    if (isNaN(familySize) || familySize < 1) return showFormErr('يرجى إدخال عدد أفراد الأسرة بشكل صحيح.');

    let spouseName = '';
    let spouseId = '';
    let spouseDob = '';
    const usedIds = new Set([nationalId]);

    if (maritalStatus === 'متزوج/متزوجة') {
      spouseName = document.getElementById('spouseName').value.trim();
      spouseId = cleanDigits(document.getElementById('spouseId').value);
      spouseDob = getComposedDate(
        document.getElementById('spouseDobDay'),
        document.getElementById('spouseDobMonth'),
        document.getElementById('spouseDobYear')
      );
      if (!spouseName) return showFormErr('يرجى إدخال اسم الزوج/الزوجة.');
      if (!isValidNationalID(spouseId)) {
        const spEl = document.getElementById('spouseId');
        const spBadge = document.getElementById('spouseIdStatusBadge');
        spEl.classList.add('!border-rose-500');
        spBadge.textContent = '✕ رقم هوية غير صحيح';
        spBadge.className = 'text-xs font-bold mt-1 block text-rose-700';
        spEl.focus();
        return showFormErr('رقم هوية الزوج/الزوجة غير صحيح، يرجى التأكد من كتابة 9 أرقام صحيحة.');
      }
      if (usedIds.has(spouseId)) return showFormErr('رقم هوية الزوج/الزوجة لا يمكن أن يطابق رقم هويتك.');
      if (!spouseDob) return showFormErr('يرجى اختيار تاريخ ميلاد الزوج/الزوجة.');
      usedIds.add(spouseId);
    }

    const familyMembers = [];
    const depRows = Array.from(document.querySelectorAll('#dependentsContainer .dependent-row'));
    for (let i = 0; i < depRows.length; i++) {
      const row = depRows[i];
      const mName = row.querySelector('.dep-name').value.trim();
      const depNidEl = row.querySelector('.dep-nid');
      const depStatusEl = row.querySelector('.dep-nid-status');
      const mNid = cleanDigits(depNidEl.value);
      const mDob = getComposedDate(
        row.querySelector('.dep-dob-day'),
        row.querySelector('.dep-dob-month'),
        row.querySelector('.dep-dob-year')
      );
      if (!mName) return showFormErr(`يرجى إدخال الاسم الكامل للفرد رقم #${i + 1}.`);
      if (!isValidNationalID(mNid)) {
        depNidEl.classList.add('!border-rose-500');
        depStatusEl.textContent = '✕ رقم هوية غير صحيح';
        depStatusEl.className = 'dep-nid-status text-xs font-bold mt-1 block text-rose-700';
        depNidEl.focus();
        return showFormErr(`رقم هوية الفرد رقم #${i + 1} (${mName}) غير صحيح.`);
      }
      if (usedIds.has(mNid)) return showFormErr(`رقم الهوية (${mNid}) مكرر داخل نفس الطلب!`);
      if (!mDob) return showFormErr(`يرجى تحديد تاريخ الميلاد للفرد رقم #${i + 1}.`);
      usedIds.add(mNid);
      familyMembers.push({
        full_name: mName,
        national_id: mNid,
        dob: mDob
      });
    }

    if (healthStatus !== 'سليم' && !healthDetails) {
      return showFormErr('يرجى كتابة المشكلة الصحية أو المرض في الحقل المخصص.');
    }
    if (!address) return showFormErr('يرجى إدخال العنوان بالتفصيل.');

    const submitBtn = document.getElementById('submitRegistrationBtn');
    const submitTxt = document.getElementById('submitBtnText');
    submitBtn.disabled = true;
    submitTxt.textContent = 'جارٍ التحقق والحفظ...';

    try {
      // Check spouse & all dependents concurrently to cut round-trip latency
      const [spCheck, memberChecks] = await Promise.all([
        spouseId ? checkCitizenId(spouseId) : Promise.resolve(null),
        Promise.all(familyMembers.map(member => checkCitizenId(member.national_id)))
      ]);

      if (spCheck) {
        if (spCheck.status === 'duplicate_group') throw new Error(DUPLICATE_GROUP_MESSAGE);
        if (!isAvailableIdStatus(spCheck.status)) {
          return showFormErr(`رقم هوية الزوج/الزوجة (${spouseId}): هذا الرقم مسجل مسبقاً في النظام.`);
        }
      }

      for (let i = 0; i < familyMembers.length; i++) {
        const member = familyMembers[i];
        const mCheck = memberChecks[i];
        if (mCheck.status === 'duplicate_group') throw new Error(DUPLICATE_GROUP_MESSAGE);
        if (!isAvailableIdStatus(mCheck.status)) {
          return showFormErr(`رقم هوية الفرد (${member.full_name} - ${member.national_id}): هذا الرقم مسجل مسبقاً في النظام.`);
        }
      }

      const details = {
        full_name: fullName,
        phone,
        dob,
        marital_status: maritalStatus,
        family_size: familySize,
        family_count: familySize,
        whatsapp,
        spouse_name: spouseName,
        spouse_id: spouseId,
        spouse_dob: spouseDob || null,
        family_members: familyMembers,
        address,
        health_status: healthStatus,
        health_details: healthStatus === 'سليم' ? '' : healthDetails,
        notes
      };

      const submittedAt = new Date().toISOString();
      if (regState.requestType === 'update') {
        const { day, month, year } = regState.verifiedDobParts;
        const verifiedDob = formatNumericDate(year, month, day);
        if (!regState.verifiedPhone || !verifiedDob) {
          throw new Error('يرجى إعادة التحقق من الهوية قبل حفظ التعديل.');
        }
        const result = await rpcCitizenBeneficiary(nationalId, regState.verifiedPhone, verifiedDob, details).catch(error => {
          if (error.code === 'PGRST202') throw new Error('خدمة التعديل غير متاحة حالياً. يرجى المحاولة لاحقاً.');
          throw error;
        });
        if (!result.found) throw new Error('لم يتم العثور على سجل لهذه الهوية.');
        if (!result.verified) throw new Error('تغيرت بيانات التحقق. يرجى إعادة التحقق من الهوية.');
        regState.idCheckCache.delete(getIdCacheKey(nationalId));
      } else {
        if (!sbClient) throw new Error('تعذر الاتصال بقاعدة البيانات');
        const current = await checkCitizenId(nationalId, { primary: true });
        const currentStatus = String(current?.status || '').trim();
        if (currentStatus === 'duplicate_group') throw new Error(DUPLICATE_GROUP_MESSAGE);
        if (isExistingCitizenStatus(currentStatus)) {
          openExistingCitizenVerificationCard(nationalId);
          return;
        }
        if (currentStatus !== 'new') throw new Error('رقم الهوية غير متاح للتسجيل الجديد.');
        const newInsertPayload = {
          ...details,
          manager_id: regState.managerId,
          national_id: nationalId,
          request_type: 'new',
          status: 'pending',
          created_at: submittedAt,
          updated_at: submittedAt
        };
        const { error } = await writeWithFamilyCountFallback(newInsertPayload, payload =>
          sbClient.from('self_registrations').insert([payload])
        );
        if (error) {
          if (error.code === '23505') {
            if (error.message === DUPLICATE_GROUP_MESSAGE) throw new Error(DUPLICATE_GROUP_MESSAGE);
            openExistingCitizenVerificationCard(nationalId);
            return;
          }
          throw new Error(`فشل إرسال الطلب (${error.code || 'خطأ'}): ${error.message}`);
        }
        regState.idCheckCache.set(getIdCacheKey(nationalId), { status: 'pending' });
      }

      showFinalSuccessScreen(nationalId, 'تم حفظ بياناتك بنجاح');
    } catch (err) {
      console.error('Submit error:', err);
      const errMessage = (err && err.message)
        ? err.message
        : 'حدث خطأ أثناء إرسال الطلب. يرجى التأكد من الاتصال بالإنترنت والمحاولة مرة أخرى.';
      showFormErr(errMessage);
      showToast(errMessage, false);
    } finally {
      submitBtn.disabled = false;
      submitTxt.textContent = regState.requestType === 'update'
        ? 'حفظ وتحديث البيانات'
        : 'إرسال طلب التسجيل';
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    populateDateDropdowns(
      document.getElementById('regDobDay'),
      document.getElementById('regDobMonth'),
      document.getElementById('regDobYear')
    );
    populateDateDropdowns(
      document.getElementById('spouseDobDay'),
      document.getElementById('spouseDobMonth'),
      document.getElementById('spouseDobYear')
    );
    populateDateDropdowns(
      document.getElementById('verifyDobDay'),
      document.getElementById('verifyDobMonth'),
      document.getElementById('verifyDobYear')
    );

    void loadCitizenAnnouncements();

    // Enforce English numeric digits on ID & phone inputs
    ['gateNationalId', 'regPhone', 'regWhatsapp', 'spouseId', 'verifyPhoneInput'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', () => {
          el.value = cleanDigits(el.value);
        });
      }
    });

    document.getElementById('idGateForm').addEventListener('submit', handleGateSubmit);
    document.querySelectorAll('[data-action="back-to-step1"]').forEach(btn => {
      btn.addEventListener('click', resetToStep1);
    });

    document.getElementById('confirmVerifyUpdateBtn').addEventListener('click', handleVerifyUpdateClick);

    document.getElementById('regMaritalStatus').addEventListener('change', (e) => {
      const isMarried = e.target.value === 'متزوج/متزوجة';
      document.getElementById('spouseSection').classList.toggle('hidden', !isMarried);
      if (!isMarried) {
        document.getElementById('spouseName').value = '';
        document.getElementById('spouseId').value = '';
        document.getElementById('spouseIdStatusBadge').classList.add('hidden');
        document.getElementById('spouseDobDay').value = '';
        document.getElementById('spouseDobMonth').value = '';
        document.getElementById('spouseDobYear').value = '';
        regState.spouseIdValid = true;
      }
      updateFamilySizeFromRows();
    });

    const spouseIdEl = document.getElementById('spouseId');
    const spouseBadgeEl = document.getElementById('spouseIdStatusBadge');
    spouseIdEl.addEventListener('input', () => {
      handleRelatedIdLiveInput(spouseIdEl, spouseBadgeEl, 'text-xs font-bold mt-1 block');
    });
    spouseIdEl.addEventListener('blur', validateSpouseIdField);

    document.getElementById('regFamilySize').addEventListener('input', syncDependentRowsWithFamilySize);
    document.getElementById('addDependentBtn').addEventListener('click', () => {
      createDependentRow();
      updateFamilySizeFromRows();
    });

    document.querySelectorAll('input[name="healthStatusRadio"]').forEach(radio => {
      radio.addEventListener('change', (e) => {
        const isSick = e.target.value !== 'سليم';
        const wrap = document.getElementById('healthDetailsWrap');
        const input = document.getElementById('regHealthDetails');
        wrap.classList.toggle('hidden', !isSick);
        input.required = isSick;
        if (isSick) input.focus();
      });
    });

    document.getElementById('citizenRegistrationForm').addEventListener('submit', handleRegistrationSubmit);

    document.getElementById('registerAnotherBtn').addEventListener('click', () => {
      setCardVisible('step1Card', true);
      resetToStep1();
    });

    if (app.pwa && typeof app.pwa.initInstallUI === 'function') {
      app.pwa.initInstallUI();
    }
  });
})(window.CitizenApp = window.CitizenApp || {});
