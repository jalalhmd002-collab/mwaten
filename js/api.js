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
    const owners = annState.owner === 'main' ? ['main'] : ['main', annState.owner];
    const rows = owners.flatMap(owner => {
      const item = annState.items.get(owner);
      if (!item) return [];
      const line = document.createElement(item.href ? 'a' : 'p');
      line.className = 'citizen-announcement';
      line.textContent = item.text;
      line.title = item.text;
      if (item.href) {
        line.href = item.href;
        line.target = '_blank';
        line.rel = 'noopener noreferrer';
      }
      return [line];
    });
    banner.replaceChildren(...rows);
    banner.hidden = rows.length === 0;
  }

  async function loadCitizenAnnouncements(managerId = ACTIVE_MANAGER_ID) {
    const owner = String(managerId || '').trim() || ACTIVE_MANAGER_ID;
    const request = ++annState.requestSeq;
    annState.owner = owner;
    renderTopAnnouncementBanner();
    if (!sbClient) return;

    const owners = owner === 'main' ? ['main'] : ['main', owner];
    await Promise.all(owners.map(async manager => {
      try {
        const regional = manager !== 'main';
        const { data, error } = await sbClient.from('campaign_links')
          .select(regional ? 'manager_id,topic_title,external_link' : 'manager_id,topic_title')
          .eq('manager_id', manager).eq('is_active', true)
          .order('created_at', { ascending: false }).order('id', { ascending: false }).limit(1).maybeSingle();
        if (error) throw error;
        if (request !== annState.requestSeq) return;

        const text = String(data?.topic_title || '').replace(/\s+/g, ' ').trim();
        if (data?.manager_id === manager && text) {
          let href = '';
          if (regional && data.external_link) {
            try {
              const url = new URL(data.external_link);
              if (['http:', 'https:'].includes(url.protocol)) href = url.href;
            } catch { /* A message can be displayed without a link. */ }
          }
          annState.items.set(manager, { text, href });
        } else {
          annState.items.delete(manager);
        }
        renderTopAnnouncementBanner();
      } catch (error) {
        if (request !== annState.requestSeq) return;
        annState.items.delete(manager);
        renderTopAnnouncementBanner();
        console.warn('Unable to load citizen announcement:', error);
      }
    }));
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
