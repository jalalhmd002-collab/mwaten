(function (app) {
  'use strict';

  const { ACTIVE_MANAGER_ID, FLOW_CARD_IDS } = app.config;
  const regState = app.state;
  const annState = app.announcements;
  const { showToast, setCardVisible } = app.utils;
  const { loadCitizenAnnouncements } = app.api;

  function hideAllFlowCards() {
    FLOW_CARD_IDS.forEach(id => setCardVisible(id, false));
  }

  function resetToStep1() {
    if (annState.owner !== ACTIVE_MANAGER_ID) void loadCitizenAnnouncements();
    regState.verifiedNid = '';
    regState.requestType = 'new';
    regState.verificationVersion += 1;
    regState.verifiedPhone = '';
    regState.verifiedDobParts = { day: '', month: '', year: '' };
    regState.spouseIdValid = true;
    regState.dependentCounter = 0;

    document.getElementById('citizenRegistrationForm').reset();
    document.getElementById('regNationalId').value = '';
    document.getElementById('formRequestType').value = 'new';
    document.getElementById('spouseSection').classList.add('hidden');
    document.getElementById('spouseIdStatusBadge').classList.add('hidden');
    document.getElementById('healthDetailsWrap').classList.add('hidden');
    document.getElementById('regHealthDetails').required = false;
    document.getElementById('dependentsContainer').innerHTML = '';
    document.getElementById('dependentsWrapper').classList.add('hidden');
    document.getElementById('formValidationAlert').classList.add('hidden');

    document.getElementById('verifyPhoneInput').value = '';
    document.getElementById('verifyDobDay').value = '';
    document.getElementById('verifyDobMonth').value = '';
    document.getElementById('verifyDobYear').value = '';
    document.getElementById('verifyErrorMsg').classList.add('hidden');

    const gateInput = document.getElementById('gateNationalId');
    gateInput.readOnly = false;
    gateInput.value = '';
    document.getElementById('checkIdBtn').classList.remove('hidden');
    document.getElementById('gateErrorBox').classList.add('hidden');

    setCardVisible('statusRegisteredCard', false);
    setCardVisible('statusFamilyMemberCard', false);
    hideAllFlowCards();

    setCardVisible('step1Card', true);
    document.getElementById('step1Card').scrollIntoView({ behavior: 'smooth', block: 'start' });
    gateInput.focus();
  }

  function unlockRegistrationForm(nationalId, requestType) {
    regState.verifiedNid = nationalId;
    regState.requestType = requestType;

    const isUpdate = requestType === 'update';
    const gateInput = document.getElementById('gateNationalId');
    gateInput.value = nationalId;
    gateInput.readOnly = true;

    document.getElementById('checkIdBtn').classList.add('hidden');
    document.getElementById('regNationalId').value = nationalId;
    document.getElementById('formRequestType').value = requestType;

    if (isUpdate) {
      document.getElementById('formSectionTitle').textContent = 'نموذج تحديث البيانات';
      document.getElementById('formSectionSubtitle').textContent = 'عدّل الحقول المطلوبة واضغط حفظ التحديث';
      document.getElementById('submitBtnText').textContent = 'حفظ وتحديث البيانات';
    } else {
      document.getElementById('formSectionTitle').textContent = 'استمارة التسجيل الذاتي';
      document.getElementById('formSectionSubtitle').textContent = 'يرجى تعبئة كافة الحقول المطلوبة بدقة';
      document.getElementById('submitBtnText').textContent = 'إرسال طلب التسجيل';
    }

    hideAllFlowCards();
    const step2El = document.getElementById('step2Card');
    setCardVisible(step2El, true);
    step2El.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function openExistingCitizenVerificationCard(nationalId) {
    regState.verifiedNid = nationalId;
    regState.requestType = 'update';
    regState.verificationVersion += 1;
    regState.verifiedPhone = '';
    regState.verifiedDobParts = { day: '', month: '', year: '' };

    hideAllFlowCards();
    setCardVisible('step1Card', true);

    const gateInput = document.getElementById('gateNationalId');
    gateInput.value = nationalId;
    gateInput.readOnly = true;
    document.getElementById('checkIdBtn').classList.add('hidden');

    document.getElementById('verifyErrorMsg').classList.add('hidden');
    const regCard = document.getElementById('statusRegisteredCard');
    setCardVisible(regCard, true);
    regCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function openPrefilledEditFormFromVerifiedState(verifiedData) {
    unlockRegistrationForm(regState.verifiedNid, 'update');
    if (regState.verifiedPhone) {
      document.getElementById('regPhone').value = regState.verifiedPhone;
    }
    if (regState.verifiedDobParts) {
      document.getElementById('regDobDay').value = regState.verifiedDobParts.day || '';
      document.getElementById('regDobMonth').value = regState.verifiedDobParts.month || '';
      document.getElementById('regDobYear').value = regState.verifiedDobParts.year || '';
    }
    if (verifiedData) app.family.prefillRegistrationForm(verifiedData);
    showToast('يمكنك تعديل بياناتك الأسرية وحفظ التحديثات');
  }

  function showFinalSuccessScreen(nationalId, titleText) {
    hideAllFlowCards();
    document.getElementById('successTitle').textContent = titleText;
    document.getElementById('successNidText').textContent = nationalId;
    setCardVisible('step3SuccessCard', true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(titleText);
  }

  app.nav = {
    hideAllFlowCards,
    resetToStep1,
    unlockRegistrationForm,
    openExistingCitizenVerificationCard,
    openPrefilledEditFormFromVerifiedState,
    showFinalSuccessScreen
  };
})(window.CitizenApp = window.CitizenApp || {});
