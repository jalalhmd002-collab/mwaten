(function (app) {
  'use strict';

  const {
    ACTIVE_MANAGER_ID,
    sbClient,
    EXISTING_CITIZEN_STATUSES,
    HOUSEHOLD_MEMBER_STATUSES,
    AVAILABLE_ID_STATUSES
  } = app.config;
  const regState = app.state;
  const annState = app.announcements;
  const { cleanDigits } = app.utils;

  function getIdCacheKey(cleanId) {
    return `${regState.managerId}:${cleanId}`;
  }

  function isExistingCitizenStatus(status) {
    return EXISTING_CITIZEN_STATUSES.includes(status);
  }

  function isHouseholdMemberStatus(status) {
    return HOUSEHOLD_MEMBER_STATUSES.includes(status);
  }

  function isAvailableIdStatus(status) {
    return AVAILABLE_ID_STATUSES.includes(status);
  }

  async function checkCitizenId(nationalId, { primary = false } = {}) {
    const clean = cleanDigits(nationalId);
    if (!app.utils.isValidNationalID(clean)) return { status: 'invalid' };
    const cacheKey = getIdCacheKey(clean);
    if (!primary && regState.idCheckCache.has(cacheKey)) return regState.idCheckCache.get(cacheKey);
    if (!sbClient) throw new Error('تعذر الاتصال بخادم قاعدة البيانات');

    const { data, error } = await sbClient.rpc('check_registration_duplicates', {
      p_records: [{ manager_id: regState.managerId, national_id: clean }],
      p_check_household: true
    });
    if (error) throw error;
    const [status] = data || [];
    if (!status) throw new Error('تعذر التحقق من رقم الهوية');
    const result = {
      status: ['beneficiary_here', 'registration_here'].includes(status) ? 'exists_in_system' : status
    };
    if (result.status !== 'new') regState.idCheckCache.set(cacheKey, result);
    return result;
  }

  async function rpcCitizenBeneficiary(nationalId, phone, dob, changes) {
    if (!sbClient) throw new Error('تعذر الاتصال بخادم قاعدة البيانات');
    const { data, error } = await sbClient.rpc('citizen_workspace_self_service', {
      p_manager_id: regState.managerId,
      p_national_id: cleanDigits(nationalId),
      p_phone: cleanDigits(phone),
      p_dob: dob,
      p_changes: changes
    });
    if (error) throw error;
    return data || { found: false, verified: false };
  }

  function rpcVerifyCitizenUpdate(nationalId, phone, dob) {
    return rpcCitizenBeneficiary(nationalId, phone, dob, null);
  }

  async function writeWithFamilyCountFallback(payload, write) {
    const result = await write(payload);
    const error = result.error;
    if (!payload || !Object.hasOwn(payload, 'family_count') || !['42703', 'PGRST204'].includes(error?.code) ||
        (error.message && !/\bfamily_count\b/i.test(error.message))) {
      return result;
    }

    const { family_count: omitted, ...compatible } = payload;
    return write(compatible);
  }

  function renderTopAnnouncementBanner() {
    const banner = document.getElementById('topAnnouncementBanner');
    if (!banner) return;
    const item = ACTIVE_MANAGER_ID !== 'main' && annState.items.get(ACTIVE_MANAGER_ID);
    banner.replaceChildren();
    banner.hidden = !item;
    if (!item) return;
    const line = document.createElement(item.href ? 'a' : 'p');
    line.className = 'citizen-announcement';
    line.style.whiteSpace = 'normal';
    line.style.overflowWrap = 'anywhere';
    line.textContent = item.text;
    if (item.href) {
      line.href = item.href;
      line.target = '_blank';
      line.rel = 'noopener noreferrer';
    }
    banner.append(line);
  }

  async function loadCitizenAnnouncements() {
    // The original registration link determines the region, even after verification.
    const owner = ACTIVE_MANAGER_ID;
    const request = ++annState.requestSeq;
    annState.owner = owner;
    annState.items.clear();
    renderTopAnnouncementBanner();
    if (owner === 'main' || !sbClient) return;
    const subtitle = document.getElementById('headerCampaignSubtitle');
    if (subtitle) {
      subtitle.style.whiteSpace = 'normal';
      subtitle.style.overflowWrap = 'anywhere';
      subtitle.textContent = 'جارٍ التحقق من اسم المنطقة…';
    }
    try {
      const region = await sbClient.rpc('tamkeen_portal_region', { p_manager_id: owner });
      if (request !== annState.requestSeq) return;
      const name = !region.error && typeof region.data === 'string' && region.data.trim();
      if (subtitle) subtitle.textContent = name || 'تعذّر التحقق من اسم المنطقة';
      if (!name) return;
      const { data, error } = await sbClient.from('campaign_links')
        .select('manager_id,topic_title,external_link')
        .eq('manager_id', owner).eq('is_active', true)
        .order('created_at', { ascending: false }).order('id', { ascending: false }).limit(1).maybeSingle();
      if (request !== annState.requestSeq || error || data?.manager_id !== owner) return;
      const text = String(data.topic_title || '').trim();
      if (!text) return;
      let href = '';
      if (data.external_link) {
        try {
          const url = new URL(data.external_link);
          if (['http:', 'https:'].includes(url.protocol)) href = url.href;
        } catch { /* Show plain text for invalid links. */ }
      }
      annState.items.set(owner, { text, href });
      renderTopAnnouncementBanner();
    } catch {
      if (request === annState.requestSeq && subtitle?.textContent === 'جارٍ التحقق من اسم المنطقة…')
        subtitle.textContent = 'تعذّر التحقق من اسم المنطقة';
    }
  }

  app.api = {
    getIdCacheKey,
    isExistingCitizenStatus,
    isHouseholdMemberStatus,
    isAvailableIdStatus,
    checkCitizenId,
    rpcCitizenBeneficiary,
    rpcVerifyCitizenUpdate,
    writeWithFamilyCountFallback,
    loadCitizenAnnouncements,
    renderTopAnnouncementBanner
  };
})(window.CitizenApp = window.CitizenApp || {});
