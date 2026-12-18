(function (app) {
  'use strict';

  // Inherited Supabase Credentials
  const SUPABASE_URL = 'https://gpkxanlxqzeczqfsjuee.supabase.co';
  const SUPABASE_ANON_KEY = 'sb_publishable_XBPTuhX4qA_o2GcC16S06g_jKZqF0EJ';

  const urlParams = new URLSearchParams(window.location.search);
  const RAW_MANAGER_PARAM = (urlParams.get('m') || '').trim();
  const ACTIVE_MANAGER_ID = RAW_MANAGER_PARAM || 'main';

  const sbClient = (window.supabase && typeof window.supabase.createClient === 'function')
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: { persistSession: false, autoRefreshToken: false }
      })
    : null;

  const NUMERIC_MONTHS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));

  const DUPLICATE_GROUP_MESSAGE = 'رقم الهوية مسجل مسبقاً ضمن نفس مجموعة منع التكرار';

  const EXISTING_CITIZEN_STATUSES = [
    'registered_in_campaign', 'registered_here', 'pending_here', 'registered', 'pending',
    'approved', 'transferred', 'exists_in_system', 'exists_other_manager'
  ];

  const HOUSEHOLD_MEMBER_STATUSES = [
    'family_member_in_campaign', 'family_member_here', 'family_member'
  ];

  const AVAILABLE_ID_STATUSES = ['new', 'exists_in_system', 'exists_other_manager'];

  const MARITAL_MAP = {
    'أعزب': 'أعزب/عزباء',
    'عزباء': 'أعزب/عزباء',
    'متزوج': 'متزوج/متزوجة',
    'متزوجة': 'متزوج/متزوجة',
    'أرمل': 'أرمل/أرملة',
    'أرملة': 'أرمل/أرملة',
    'مطلق': 'مطلق/مطلقة',
    'مطلقة': 'مطلق/مطلقة',
    'مهجور': 'مهجور/ة',
    'مهجورة': 'مهجور/ة'
  };

  const FLOW_CARD_IDS = [
    'step1Card',
    'step2Card',
    'step3SuccessCard',
    'verifiedChoiceCard',
    'gatedExternalLinkCard'
  ];

  const regState = {
    managerId: ACTIVE_MANAGER_ID,
    verifiedNid: '',
    requestType: 'new', // 'new' | 'update'
    verificationVersion: 0,
    verifiedPhone: '',
    verifiedDobParts: { day: '', month: '', year: '' },
    spouseIdValid: true,
    dependentCounter: 0,
    idCheckCache: new Map(),
    toastTimer: null
  };

  const announcementState = {
    items: new Map(),
    owner: ACTIVE_MANAGER_ID,
    requestSeq: 0
  };

  app.config = {
    ACTIVE_MANAGER_ID,
    sbClient,
    NUMERIC_MONTHS,
    DUPLICATE_GROUP_MESSAGE,
    EXISTING_CITIZEN_STATUSES,
    HOUSEHOLD_MEMBER_STATUSES,
    AVAILABLE_ID_STATUSES,
    MARITAL_MAP,
    FLOW_CARD_IDS
  };

  app.state = regState;
  app.announcements = announcementState;
})(window.CitizenApp = window.CitizenApp || {});
