// PWA setup
    (function initFullPwaSetup() {
      // High-resolution vector reproduction of the attached "التمكين المجتمعي" icon rendered cleanly onto 192x192 & 512x512 PNG Data URIs
      const APP_ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
        <defs>
          <linearGradient id="tealArrowGrad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#062856"/>
            <stop offset="48%" stop-color="#0a5f78"/>
            <stop offset="100%" stop-color="#0bb2b8"/>
          </linearGradient>
          <linearGradient id="leafGrad" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stop-color="#08486b"/>
            <stop offset="100%" stop-color="#0da6ad"/>
          </linearGradient>
        </defs>
        <rect width="512" height="512" fill="#8a1538"/>
        <rect x="28" y="28" width="456" height="456" rx="96" fill="#ffffff"/>
        <text x="256" y="185" text-anchor="middle" font-family="Cairo, 'Segoe UI', Tahoma, Arial, sans-serif" font-weight="800" font-size="78" fill="#062856">التمكين</text>
        <text x="256" y="255" text-anchor="middle" font-family="Cairo, 'Segoe UI', Tahoma, Arial, sans-serif" font-weight="700" font-size="54" fill="#062856">المجتمعي</text>
        <path d="M236 352 C234 326, 232 308, 228 294" fill="none" stroke="url(#leafGrad)" stroke-width="6" stroke-linecap="round"/>
        <path d="M232 328 C206 326, 184 312, 178 292 C202 288, 224 302, 232 328 Z" fill="url(#leafGrad)"/>
        <path d="M235 322 C258 318, 278 302, 282 282 C258 280, 240 296, 235 322 Z" fill="url(#leafGrad)"/>
        <path d="M229 306 C214 288, 214 268, 228 254 C242 268, 242 288, 229 306 Z" fill="url(#leafGrad)"/>
        <path d="M148 418 L204 362 C216 350, 234 350, 246 362 L254 370 C266 382, 284 382, 296 370 L342 324" fill="none" stroke="url(#tealArrowGrad)" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>
        <polygon points="312,298 386,294 374,368" fill="#0bb2b8"/>
      </svg>`;

      function renderPngIcon(size) {
        return new Promise((resolve) => {
          try {
            const img = new Image();
            const svgBlob = new Blob([APP_ICON_SVG], { type: 'image/svg+xml;charset=utf-8' });
            const url = URL.createObjectURL(svgBlob);
            img.onload = function () {
              try {
                const canvas = document.createElement('canvas');
                canvas.width = size;
                canvas.height = size;
                const ctx = canvas.getContext('2d');
                ctx.fillStyle = '#8a1538';
                ctx.fillRect(0, 0, size, size);
                ctx.drawImage(img, 0, 0, size, size);
                const pngDataUri = canvas.toDataURL('image/png');
                URL.revokeObjectURL(url);
                resolve(pngDataUri);
              } catch (e) {
                URL.revokeObjectURL(url);
                resolve('');
              }
            };
            img.onerror = function () {
              URL.revokeObjectURL(url);
              resolve('');
            };
            img.src = url;
          } catch (e) {
            resolve('');
          }
        });
      }

      function attachManifestAndIcons(png192, png512) {
        const favEl = document.getElementById('pwaFavicon');
        const appleEl = document.getElementById('pwaAppleTouchIcon');
        const manifestEl = document.getElementById('pwaManifestLink');

        const fallbackSvgUri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(APP_ICON_SVG);
        const icon192Url = png192 || fallbackSvgUri;
        const icon512Url = png512 || fallbackSvgUri;

        if (favEl) favEl.href = icon192Url;
        if (appleEl) appleEl.href = icon512Url;

        const manifestObj = {
          name: 'منصة التمكين المجتمعي',
          short_name: 'التمكين',
          description: 'بوابة التسجيل الذاتي وتحديث بيانات الأسر - منصة التمكين المجتمعي',
          dir: 'rtl',
          lang: 'ar',
          display: 'standalone',
          orientation: 'portrait',
          start_url: './',
          scope: './',
          background_color: '#8a1538',
          theme_color: '#8a1538',
          icons: [
            {
              src: icon192Url,
              sizes: '192x192',
              type: png192 ? 'image/png' : 'image/svg+xml',
              purpose: 'any maskable'
            },
            {
              src: icon512Url,
              sizes: '512x512',
              type: png512 ? 'image/png' : 'image/svg+xml',
              purpose: 'any maskable'
            }
          ]
        };

        try {
          const manifestJson = JSON.stringify(manifestObj);
          const manifestDataUri = 'data:application/manifest+json;charset=utf-8,' + encodeURIComponent(manifestJson);
          if (manifestEl) manifestEl.href = manifestDataUri;
        } catch (e) {}
      }

      // Generate PNG Data URIs for 192x192 & 512x512 immediately
      Promise.all([renderPngIcon(192), renderPngIcon(512)]).then(([png192, png512]) => {
        attachManifestAndIcons(png192, png512);
      });

      // Register Service Worker (supports external ./sw.js with automatic inline Blob fallback)
      if ('serviceWorker' in navigator) {
        window.addEventListener('load', async () => {
          const inlineSwCode = `
            const CACHE_NAME = 'tamkeen-mwaten-pwa-v1';
            const CORE_ASSETS = ['./'];
            self.addEventListener('install', (event) => {
              self.skipWaiting();
              event.waitUntil(
                caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS).catch(() => {}))
              );
            });
            self.addEventListener('activate', (event) => {
              event.waitUntil(self.clients.claim());
            });
            self.addEventListener('fetch', (event) => {
              if (event.request.method !== 'GET') return;
              event.respondWith(
                fetch(event.request)
                  .then((response) => {
                    if (response && response.status === 200 && response.type === 'basic') {
                      const copy = response.clone();
                      caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
                    }
                    return response;
                  })
                  .catch(() => caches.match(event.request))
              );
            });
          `;

          try {
            await navigator.serviceWorker.register('./sw.js', { scope: './' });
          } catch (externalSwErr) {
            try {
              const swBlob = new Blob([inlineSwCode], { type: 'application/javascript' });
              const swBlobUrl = URL.createObjectURL(swBlob);
              await navigator.serviceWorker.register(swBlobUrl);
            } catch (blobSwErr) {
              // Ignore in restricted sandboxed iframes
            }
          }
        });
      }
    })();
  

// Citizen application
    (function () {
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

      const regState = {
        managerId: ACTIVE_MANAGER_ID,
        topicTitle: '',
        topicDescription: '',
        externalLink: '',
        verifiedNid: '',
        requestType: 'new', // 'new' | 'update'
        existingCitizenData: null,
        verifiedPhone: '',
        verifiedDobParts: { day: '', month: '', year: '' },
        spouseIdValid: true,
        dependentCounter: 0,
        idCheckCache: new Map(),
        toastTimer: null
      };

      // Numeric-only months (01 to 12)
      const NUMERIC_MONTHS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));

      // ---------- Pure Arithmetic Helpers ----------
      function toEnDigits(str) {
        if (str === null || str === undefined) return '';
        return String(str)
          .replace(/[٠-٩]/g, d => '0123456789'['٠١٢٣٤٥٦٧٨٩'.indexOf(d)])
          .replace(/[۰-۹]/g, d => '0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(d)]);
      }

      function cleanDigits(str) {
        return toEnDigits(str).replace(/\D/g, '');
      }

      // Pure Arithmetic 9-Digit Palestinian National ID Check-Digit Validation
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
        dayEl.innerHTML = '<option value="">اليوم</option>' +
          Array.from({ length: 31 }, (_, i) => {
            const v = String(i + 1).padStart(2, '0');
            return `<option value="${v}">${v}</option>`;
          }).join('');

        monthEl.innerHTML = '<option value="">الشهر</option>' +
          NUMERIC_MONTHS.map(m => `<option value="${m}">${m}</option>`).join('');

        const years = [];
        for (let y = 2026; y >= 1930; y--) {
          years.push(`<option value="${y}">${y}</option>`);
        }
        yearEl.innerHTML = '<option value="">السنة</option>' + years.join('');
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
        const parts = /^([0-9]{4})-([0-9]{1,2})-([0-9]{1,2})$/.exec(toEnDigits(`${year ?? ''}-${month ?? ''}-${day ?? ''}`));
        if (!parts) return '';
        return `${parts[1]}-${parts[2].padStart(2, '0')}-${parts[3].padStart(2, '0')}`;
      }

      function getComposedDate(dayEl, monthEl, yearEl) {
        return formatNumericDate(yearEl?.value, monthEl?.value, dayEl?.value);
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

      // ---------- Silent Fetch Active Campaign Link ----------
      async function loadActiveCampaignLink() {
        if (!sbClient) return;
        try {
          const { data, error } = await sbClient
            .from('campaign_links')
            .select('*')
            .eq('is_active', true)
            .eq('manager_id', regState.managerId)
            .order('created_at', { ascending: false })
            .limit(1);

          if (!error && Array.isArray(data) && data.length > 0) {
            const row = data[0];
            regState.topicTitle = (row.topic_title || '').trim();
            regState.topicDescription = (row.description || row.topic_description || '').trim();
            const externalLink = (row.external_link || '').trim();
            regState.externalLink = /^https?:\/\//i.test(externalLink) ? externalLink : '';
          } else {
            regState.topicTitle = '';
            regState.topicDescription = '';
            regState.externalLink = '';
          }
        } catch (err) {
          console.warn('Unable to fetch active campaign link:', err);
          regState.topicTitle = '';
          regState.topicDescription = '';
          regState.externalLink = '';
        }
        renderTopAnnouncementBanner();
      }

      function renderTopAnnouncementBanner() {
        const banner = document.getElementById('topAnnouncementBanner');
        const title = document.getElementById('topBannerTitle');
        const description = document.getElementById('topBannerDesc');
        const link = document.getElementById('topBannerLinkBtn');
        title.textContent = toEnDigits(regState.topicTitle);
        description.textContent = toEnDigits(regState.topicDescription);
        title.classList.toggle('hidden', !regState.topicTitle);
        description.classList.toggle('hidden', !regState.topicDescription);
        link.parentElement.classList.toggle('hidden', !regState.externalLink);
        link.classList.toggle('hidden', !regState.externalLink);
        if (regState.externalLink) link.href = regState.externalLink;
        else link.removeAttribute('href');
        banner.classList.toggle('hidden', !regState.topicTitle && !regState.topicDescription);
      }

      function hideAllFlowCards() {
        ['step1Card', 'step2Card', 'step3SuccessCard', 'verifiedChoiceCard', 'gatedExternalLinkCard'].forEach(id => {
          const el = document.getElementById(id);
          if (el) {
            el.classList.add('hidden');
            el.style.display = 'none';
          }
        });
      }

      function openPrefilledEditFormFromVerifiedState() {
        unlockRegistrationForm(regState.verifiedNid, 'update');
        if (regState.verifiedPhone) {
          document.getElementById('regPhone').value = regState.verifiedPhone;
        }
        if (regState.verifiedDobParts) {
          document.getElementById('regDobDay').value = regState.verifiedDobParts.day || '';
          document.getElementById('regDobMonth').value = regState.verifiedDobParts.month || '';
          document.getElementById('regDobYear').value = regState.verifiedDobParts.year || '';
        }
        if (regState.existingCitizenData) {
          prefillRegistrationForm(regState.existingCitizenData);
        }
        showToast('يمكنك تعديل بياناتك الأسرية وحفظ التحديثات');
      }

      // ---------- Supabase RPC Wrappers ----------
      function getIdCacheKey(cleanId) {
        return `${regState.managerId}:${cleanId}`;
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

      async function fallbackDirectIdCheck(clean) {
        const activeMatches = columns => sbClient.from('self_registrations').select(columns)
          .in('status', ['pending', 'approved', 'transferred'])
          .order('created_at', { ascending: false }).limit(1);

        const [primary, spouse, legacySpouse, beneficiary] = await Promise.all([
          activeMatches('*').eq('national_id', clean),
          activeMatches('created_at').eq('spouse_id', clean),
          activeMatches('created_at').eq('spouse_national_id', clean),
          sbClient.from('beneficiaries').select('*').eq('national_id', clean).limit(1)
        ]);

        const missingColumn = (response, column) => ['42703', 'PGRST204'].includes(response.error?.code) &&
          new RegExp('\\b' + column + '\\b', 'i').test(response.error.message || '');
        const spouseHit = spouse.data?.[0] || legacySpouse.data?.[0];
        if (spouseHit) return { status: 'family_member_in_campaign', created_at: spouseHit.created_at };
        if (spouse.error && !missingColumn(spouse, 'spouse_id')) throw spouse.error;
        if (legacySpouse.error && !missingColumn(legacySpouse, 'spouse_national_id')) throw legacySpouse.error;

        const memberKeys = ['national_id', 'nationalId', 'id'];
        const memberIds = String(Number(clean)) === clean ? [clean, Number(clean)] : [clean];
        const memberMatches = await Promise.all(memberKeys.flatMap(key => memberIds.map(id =>
          activeMatches('created_at').contains('family_members', JSON.stringify([{ [key]: id }]))
        )));
        let memberHit = memberMatches.find(result => result.data?.length)?.data[0];
        if (!memberHit) {
          const memberError = memberMatches.find(result => result.error)?.error;
          if (memberError?.code === '42883') {
            // Some legacy deployments store the JSON array in a text column.
            const pattern = '"(national_id|nationalId|id)"[[:space:]]*:[[:space:]]*("' + clean + '"|' +
              clean + ')[[:space:]]*[,}]';
            const textCheck = await activeMatches('created_at').filter('family_members', 'match', pattern);
            if (textCheck.error) throw textCheck.error;
            memberHit = textCheck.data?.[0];
          } else if (memberError) throw memberError;
        }
        if (memberHit) return { status: 'family_member_in_campaign', created_at: memberHit.created_at };

        if (primary.error) throw primary.error;
        const primaryRow = primary.data?.[0];
        if (primaryRow) {
          return { status: 'exists_in_system', created_at: primaryRow.created_at, data: primaryRow };
        }

        if (beneficiary.error) throw beneficiary.error;
        const b = beneficiary.data?.[0];
        if (b) {
          return {
            status: 'exists_in_system',
            created_at: b.created_at || null,
            data: {
              national_id: clean,
              full_name: b.full_name || '',
              dob: b.dob || '',
              phone: b.phone || '',
              whatsapp: b.whatsapp || '',
              marital_status: b.marital_status || '',
              family_size: b.family_size ?? b.family_count ?? b.familyCount ?? '',
              health_status: b.health_status || 'سليم',
              notes: b.notes || '',
              address: b.address || ''
            }
          };
        }

        return { status: 'new', created_at: null };
      }

      function isExistingCitizenStatus(status) {
        return ['registered_in_campaign', 'registered_here', 'pending_here', 'registered', 'pending',
          'approved', 'transferred', 'exists_in_system', 'exists_other_manager'].includes(status);
      }

      async function hasActiveCitizenRegistration(nationalId) {
        const { data, error } = await sbClient.rpc('citizen_has_active_registration', { p_national_id: nationalId });
        if (!error && typeof data === 'boolean') return data;
        if (error?.code !== 'PGRST202') throw error || new Error('تعذر التحقق من رقم الهوية');

        // Compatibility with the schema before the duplicate-prevention migration.
        const [registrations, beneficiaries] = await Promise.all([
          sbClient.from('self_registrations').select('national_id').eq('national_id', nationalId)
            .in('status', ['pending', 'approved', 'transferred']).limit(1),
          sbClient.from('beneficiaries').select('national_id').eq('national_id', nationalId).limit(1)
        ]);
        if (registrations.data?.length || beneficiaries.data?.length) return true;
        if (registrations.error || beneficiaries.error) throw registrations.error || beneficiaries.error;
        return false;
      }

      async function rpcCheckCitizenIdV4(nationalId, { primary = false } = {}) {
        const clean = cleanDigits(nationalId);
        if (!isValidNationalID(clean)) return { status: 'invalid', created_at: null };
        const cacheKey = getIdCacheKey(clean);
        if (!primary && regState.idCheckCache.has(cacheKey)) {
          return regState.idCheckCache.get(cacheKey);
        }
        if (!sbClient) throw new Error('تعذر الاتصال بخادم قاعدة البيانات');
        if (primary) {
          const registration = await rpcCitizenRegistration(clean, null, null, null);
          if (registration?.found || await hasActiveCitizenRegistration(clean)) return { status: 'exists_in_system' };
        }

        let result = null;
        const { data, error } = await sbClient.rpc('check_citizen_id_v4', {
          p_national_id: clean,
          p_manager_id: regState.managerId,
          p_campaign_title: '',
          p_campaign_id: null
        });

        if (!error && data) {
          result = data;
        } else {
          const { data: v3Data, error: v3Err } = await sbClient.rpc('check_citizen_id_v3', {
            p_national_id: clean,
            p_manager_id: regState.managerId
          });
          if (!v3Err && v3Data) {
            result = v3Data;
          } else {
            result = await fallbackDirectIdCheck(clean);
          }
        }

        if (result && result.status !== 'new') {
          regState.idCheckCache.set(cacheKey, result);
        }
        return result || { status: 'new', created_at: null };
      }

      async function rpcVerifyCitizenUpdate(nationalId, phone, dob) {
        if (!sbClient) throw new Error('تعذر الاتصال بخادم قاعدة البيانات');
        try {
          const beneficiary = await rpcCitizenBeneficiary(nationalId, phone, dob, null);
          if (beneficiary.found) return beneficiary;
        } catch (error) {
          if (error.code !== 'PGRST202') throw error;
        }

        const { data, error } = await sbClient.rpc('verify_citizen_update', {
          p_national_id: cleanDigits(nationalId),
          p_phone: cleanDigits(phone),
          p_dob: dob
        });
        if (error) throw error;
        return data || { verified: false, message: 'فشل التحقق' };
      }

      async function writeWithFamilyCountFallback(payload, write) {
        const result = await write(payload);
        const error = result.error;
        if (!payload || !Object.hasOwn(payload, 'family_count') || !['42703', 'PGRST204'].includes(error?.code) ||
            (error.message && !/\bfamily_count\b/i.test(error.message))) return result;

        const { family_count: omitted, ...compatible } = payload;
        return write(compatible);
      }

      async function rpcCitizenRegistration(nationalId, phone, dob, changes) {
        if (!sbClient) throw new Error('تعذر الاتصال بخادم قاعدة البيانات');
        const { data, error } = await writeWithFamilyCountFallback(changes, payload =>
          sbClient.rpc('citizen_registration_self_service', {
            p_national_id: cleanDigits(nationalId),
            p_manager_id: regState.managerId,
            p_phone: phone == null ? null : cleanDigits(phone),
            p_dob: dob,
            p_changes: payload
          })
        );
        if (error?.code === 'PGRST202') return null;
        if (error) throw error;
        return data;
      }

      async function rpcCitizenBeneficiary(nationalId, phone, dob, changes) {
        const registration = await rpcCitizenRegistration(nationalId, phone, dob, changes);
        if (registration?.verified) return registration;
        const { data, error } = await writeWithFamilyCountFallback(changes, payload =>
          sbClient.rpc('citizen_beneficiary_self_service', {
            p_national_id: cleanDigits(nationalId),
            p_phone: cleanDigits(phone),
            p_dob: dob,
            p_changes: payload
          })
        );
        if (error?.code === 'PGRST202' && registration?.found) return registration;
        if (error) throw error;
        if (data?.found) return data;
        return registration || data || { found: false, verified: false };
      }

      // ---------- Reset & Navigation Between Views ----------
      function resetToStep1() {
        regState.verifiedNid = '';
        regState.requestType = 'new';
        regState.existingCitizenData = null;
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

        const regCard = document.getElementById('statusRegisteredCard');
        const famCard = document.getElementById('statusFamilyMemberCard');
        regCard.classList.add('hidden');
        regCard.style.display = 'none';
        famCard.classList.add('hidden');
        famCard.style.display = 'none';

        hideAllFlowCards();

        document.getElementById('step1Card').classList.remove('hidden');
        document.getElementById('step1Card').style.display = 'block';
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
        step2El.classList.remove('hidden');
        step2El.style.display = 'block';
        step2El.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }

      function openExistingCitizenVerificationCard(nationalId, data = null) {
        regState.verifiedNid = nationalId;
        regState.requestType = 'update';
        regState.existingCitizenData = data;
        regState.verifiedPhone = '';
        regState.verifiedDobParts = { day: '', month: '', year: '' };

        hideAllFlowCards();
        const step1 = document.getElementById('step1Card');
        step1.classList.remove('hidden');
        step1.style.display = 'block';

        const gateInput = document.getElementById('gateNationalId');
        gateInput.value = nationalId;
        gateInput.readOnly = true;
        document.getElementById('checkIdBtn').classList.add('hidden');

        document.getElementById('verifyErrorMsg').classList.add('hidden');
        const regCard = document.getElementById('statusRegisteredCard');
        regCard.classList.remove('hidden');
        regCard.style.display = 'block';
        regCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }

      // ---------- Step A: National ID Gate Submit ----------
      async function handleGateSubmit(e) {
        e.preventDefault();
        const gateErr = document.getElementById('gateErrorBox');
        const regCard = document.getElementById('statusRegisteredCard');
        const famCard = document.getElementById('statusFamilyMemberCard');

        gateErr.classList.add('hidden');
        regCard.classList.add('hidden');
        regCard.style.display = 'none';
        famCard.classList.add('hidden');
        famCard.style.display = 'none';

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
          const res = await rpcCheckCitizenIdV4(nid, { primary: true });
          const status = String(res?.status || '').trim();

          if (isExistingCitizenStatus(status)) {
            openExistingCitizenVerificationCard(nid, res.data);

          } else if (status === 'family_member_in_campaign' || status === 'family_member_here' || status === 'family_member') {
            famCard.classList.remove('hidden');
            famCard.style.display = 'block';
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

      // ---------- Spouse ID Live Validation ----------
      async function validateSpouseIdField() {
        const spouseInput = document.getElementById('spouseId');
        const badge = document.getElementById('spouseIdStatusBadge');
        const nid = cleanDigits(spouseInput.value);
        spouseInput.value = nid;

        spouseInput.classList.remove('!border-rose-500');

        if (!nid) {
          badge.classList.add('hidden');
          regState.spouseIdValid = true;
          return true;
        }
        if (!isValidNationalID(nid)) {
          badge.textContent = '✕ رقم هوية غير صحيح';
          badge.className = 'text-xs font-bold mt-1 block text-rose-700';
          spouseInput.classList.add('!border-rose-500');
          regState.spouseIdValid = false;
          return false;
        }
        if (nid === regState.verifiedNid) {
          badge.textContent = '✕ لا يمكن أن يطابق رقم هوية الزوج/الزوجة رقم هوية مقدم الطلب';
          badge.className = 'text-xs font-bold mt-1 block text-rose-700';
          spouseInput.classList.add('!border-rose-500');
          regState.spouseIdValid = false;
          return false;
        }

        badge.textContent = 'جارٍ فحص رقم الهوية...';
        badge.className = 'text-xs font-bold mt-1 block text-slate-500';
        try {
          const res = await rpcCheckCitizenIdV4(nid);
          if (res.status === 'new' || res.status === 'exists_in_system' || res.status === 'exists_other_manager') {
            badge.textContent = '✓ رقم الهوية صحيح ومتاح';
            badge.className = 'text-xs font-bold mt-1 block text-emerald-700';
            regState.spouseIdValid = true;
            return true;
          } else {
            badge.textContent = '✕ هذا الرقم مسجل مسبقاً في النظام';
            badge.className = 'text-xs font-bold mt-1 block text-rose-700';
            spouseInput.classList.add('!border-rose-500');
            regState.spouseIdValid = false;
            return false;
          }
        } catch (e) {
          badge.classList.add('hidden');
          regState.spouseIdValid = true;
          return true;
        }
      }

      // ---------- Dynamic Dependents Rows ----------
      function updateDependentsBadge() {
        const container = document.getElementById('dependentsContainer');
        const wrapper = document.getElementById('dependentsWrapper');
        const count = container.children.length;
        document.getElementById('dependentsCountBadge').textContent = String(count);
        wrapper.classList.toggle('hidden', count === 0);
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
            regState.idCheckCache.set(getIdCacheKey(preNid), { status: 'new', created_at: null });
          }
        }

        nidInput.addEventListener('input', () => {
          nidInput.value = cleanDigits(nidInput.value);
          nidInput.classList.remove('!border-rose-500');
          if (nidInput.value.length === 9 && !isValidNationalID(nidInput.value)) {
            statusSpan.textContent = '✕ رقم هوية غير صحيح';
            statusSpan.className = 'dep-nid-status text-xs font-bold mt-1 block text-rose-700';
            nidInput.classList.add('!border-rose-500');
          } else {
            statusSpan.classList.add('hidden');
          }
        });

        nidInput.addEventListener('blur', async () => {
          const val = cleanDigits(nidInput.value);
          nidInput.value = val;
          nidInput.classList.remove('!border-rose-500');
          if (!val) {
            statusSpan.classList.add('hidden');
            return;
          }
          if (!isValidNationalID(val)) {
            statusSpan.textContent = '✕ رقم هوية غير صحيح';
            statusSpan.className = 'dep-nid-status text-xs font-bold mt-1 block text-rose-700';
            nidInput.classList.add('!border-rose-500');
            return;
          }
          if (val === regState.verifiedNid || val === cleanDigits(document.getElementById('spouseId').value)) {
            statusSpan.textContent = '✕ مكرر مع رب الأسرة أو الزوج/ة';
            statusSpan.className = 'dep-nid-status text-xs font-bold mt-1 block text-rose-700';
            nidInput.classList.add('!border-rose-500');
            return;
          }
          statusSpan.textContent = 'جارٍ التحقق...';
          statusSpan.className = 'dep-nid-status text-xs font-bold mt-1 block text-slate-500';
          try {
            const res = await rpcCheckCitizenIdV4(val);
            if (res.status === 'new' || res.status === 'exists_in_system' || res.status === 'exists_other_manager') {
              statusSpan.textContent = '✓ صحيح ومتاح';
              statusSpan.className = 'dep-nid-status text-xs font-bold mt-1 block text-emerald-700';
            } else {
              statusSpan.textContent = '✕ هذا الرقم مسجل مسبقاً في النظام';
              statusSpan.className = 'dep-nid-status text-xs font-bold mt-1 block text-rose-700';
              nidInput.classList.add('!border-rose-500');
            }
          } catch (e) {
            statusSpan.classList.add('hidden');
          }
        });

        row.querySelector('.remove-dep-btn').addEventListener('click', () => {
          row.remove();
          renumberDependentRows();
          updateDependentsBadge();
          const isMarried = document.getElementById('regMaritalStatus').value === 'متزوج/متزوجة';
          const baseCount = isMarried ? 2 : 1;
          document.getElementById('regFamilySize').value = String(baseCount + container.children.length);
        });

        container.appendChild(row);
        renumberDependentRows();
        updateDependentsBadge();
      }

      function renumberDependentRows() {
        document.querySelectorAll('#dependentsContainer .dependent-row').forEach((row, i) => {
          const seq = row.querySelector('.dep-seq');
          if (seq) seq.textContent = String(i + 1);
        });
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

      // ---------- Pre-fill Form From Existing Record ----------
      function prefillRegistrationForm(data) {
        if (!data || typeof data !== 'object') return;

        const primaryNid = cleanDigits(data.national_id || regState.verifiedNid);
        if (primaryNid) {
          regState.idCheckCache.set(getIdCacheKey(primaryNid), { status: 'new', created_at: null });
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
        const maritalMap = {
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
        const resolvedMarital = maritalMap[rawMarital] || rawMarital;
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
            regState.idCheckCache.set(getIdCacheKey(spNid), { status: 'new', created_at: null });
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

      // ---------- Submit Full Registration / Update Form ----------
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
          if (spouseId) {
            const spCheck = await rpcCheckCitizenIdV4(spouseId);
            if (spCheck.status !== 'new' && spCheck.status !== 'exists_in_system' && spCheck.status !== 'exists_other_manager') {
              submitBtn.disabled = false;
              submitTxt.textContent = regState.requestType === 'update' ? 'حفظ وتحديث البيانات' : 'إرسال طلب التسجيل';
              return showFormErr(`رقم هوية الزوج/الزوجة (${spouseId}): هذا الرقم مسجل مسبقاً في النظام.`);
            }
          }

          for (const member of familyMembers) {
            const mCheck = await rpcCheckCitizenIdV4(member.national_id);
            if (mCheck.status !== 'new' && mCheck.status !== 'exists_in_system' && mCheck.status !== 'exists_other_manager') {
              submitBtn.disabled = false;
              submitTxt.textContent = regState.requestType === 'update' ? 'حفظ وتحديث البيانات' : 'إرسال طلب التسجيل';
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
            const current = await rpcCheckCitizenIdV4(nationalId, { primary: true });
            const currentStatus = String(current?.status || '').trim();
            if (isExistingCitizenStatus(currentStatus)) {
              openExistingCitizenVerificationCard(nationalId, current.data);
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
                openExistingCitizenVerificationCard(nationalId);
                return;
              }
              throw new Error(`فشل إرسال الطلب (${error.code || 'خطأ'}): ${error.message}`);
            }
            regState.idCheckCache.set(getIdCacheKey(nationalId), { status: 'pending', created_at: submittedAt });
          }

          showFinalSuccessScreen(nationalId, 'تم حفظ بياناتك بنجاح');
        } catch (err) {
          console.error('Submit error:', err);
          const errMessage = (err && err.message) ? err.message : 'حدث خطأ أثناء إرسال الطلب. يرجى التأكد من الاتصال بالإنترنت والمحاولة مرة أخرى.';
          showFormErr(errMessage);
          showToast(errMessage, false);
        } finally {
          submitBtn.disabled = false;
          submitTxt.textContent = regState.requestType === 'update'
            ? 'حفظ وتحديث البيانات'
            : 'إرسال طلب التسجيل';
        }
      }

      function showFinalSuccessScreen(nationalId, titleText) {
        hideAllFlowCards();
        const successCard = document.getElementById('step3SuccessCard');

        document.getElementById('successTitle').textContent = titleText;
        document.getElementById('successNidText').textContent = nationalId;
        if (successCard) {
          successCard.classList.remove('hidden');
          successCard.style.display = 'block';
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
        showToast(titleText);
      }

      // ---------- DOMContentLoaded Initialization ----------
      window.addEventListener('DOMContentLoaded', async () => {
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

        await loadActiveCampaignLink();

        // Enforce English numeric digits on ID & phone inputs
        ['gateNationalId', 'regPhone', 'regWhatsapp', 'spouseId', 'verifyPhoneInput'].forEach(id => {
          const el = document.getElementById(id);
          if (el) {
            el.addEventListener('input', () => {
              el.value = cleanDigits(el.value);
            });
          }
        });

        // Step A Gate & Back Actions
        document.getElementById('idGateForm').addEventListener('submit', handleGateSubmit);
        document.querySelectorAll('[data-action="back-to-step1"]').forEach(btn => {
          btn.addEventListener('click', resetToStep1);
        });

        // Step B2: Existing Citizen Verification (Phone + Date of Birth)
        document.getElementById('confirmVerifyUpdateBtn').addEventListener('click', async () => {
          const errEl = document.getElementById('verifyErrorMsg');
          errEl.classList.add('hidden');

          const phone = cleanDigits(document.getElementById('verifyPhoneInput').value);
          const dob = getComposedDate(
            document.getElementById('verifyDobDay'),
            document.getElementById('verifyDobMonth'),
            document.getElementById('verifyDobYear')
          );

          if (phone.length < 9 || !dob) {
            errEl.textContent = 'يرجى إدخال رقم الهاتف الكامل وتاريخ الميلاد بالكامل.';
            errEl.classList.remove('hidden');
            return;
          }

          const btn = document.getElementById('confirmVerifyUpdateBtn');
          btn.disabled = true;
          btn.textContent = 'جارٍ التحقق...';

          try {
            const res = await rpcVerifyCitizenUpdate(regState.verifiedNid, phone, dob);
            if (res && res.verified) {
              regState.verifiedPhone = phone;
              regState.verifiedDobParts = {
                day: document.getElementById('verifyDobDay').value,
                month: document.getElementById('verifyDobMonth').value,
                year: document.getElementById('verifyDobYear').value
              };
              if (res.data) {
                regState.existingCitizenData = res.data;
              }

              openPrefilledEditFormFromVerifiedState();
            } else {
              errEl.textContent = (res && res.message) || 'رقم الهاتف أو تاريخ الميلاد غير مطابق للسجل المسجل.';
              errEl.classList.remove('hidden');
            }
          } catch (e) {
            errEl.textContent = 'تعذر إتمام التحقق حالياً. يرجى المحاولة لاحقاً.';
            errEl.classList.remove('hidden');
          } finally {
            btn.disabled = false;
            btn.textContent = 'تحقق والمتابعة';
          }
        });

        // Marital status -> toggle spouse section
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
          syncDependentRowsWithFamilySize();
        });

        document.getElementById('spouseId').addEventListener('input', () => {
          const spEl = document.getElementById('spouseId');
          const spBadge = document.getElementById('spouseIdStatusBadge');
          spEl.classList.remove('!border-rose-500');
          if (spEl.value.length === 9 && !isValidNationalID(spEl.value)) {
            spBadge.textContent = '✕ رقم هوية غير صحيح';
            spBadge.className = 'text-xs font-bold mt-1 block text-rose-700';
            spEl.classList.add('!border-rose-500');
          } else {
            spBadge.classList.add('hidden');
          }
        });
        document.getElementById('spouseId').addEventListener('blur', validateSpouseIdField);

        // Family size -> auto-expand dependents rows
        document.getElementById('regFamilySize').addEventListener('input', syncDependentRowsWithFamilySize);
        document.getElementById('addDependentBtn').addEventListener('click', () => {
          createDependentRow();
          const isMarried = document.getElementById('regMaritalStatus').value === 'متزوج/متزوجة';
          const baseCount = isMarried ? 2 : 1;
          const totalRows = document.getElementById('dependentsContainer').children.length;
          document.getElementById('regFamilySize').value = String(baseCount + totalRows);
        });

        // Health radio -> reveal required health details input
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

        // Main registration form submit
        document.getElementById('citizenRegistrationForm').addEventListener('submit', handleRegistrationSubmit);

        // Register another citizen button
        document.getElementById('registerAnotherBtn').addEventListener('click', () => {
          document.getElementById('step1Card').classList.remove('hidden');
          resetToStep1();
        });

        // ---------- Smart PWA Install Button Logic (Android/Chrome + iOS Safari) ----------
        (function initSmartPwaInstallUI() {
          const installContainer = document.getElementById('pwaInstallContainer');
          const installBtn = document.getElementById('pwaInstallBtn');
          const iosTipBox = document.getElementById('iosInstallTipBox');
          if (!installContainer || !installBtn) return;

          let deferredInstallPrompt = null;

          const isStandalone = () =>
            window.matchMedia('(display-mode: standalone)').matches ||
            window.navigator.standalone === true;

          const isIosDevice = () =>
            /iphone|ipad|ipod/i.test(window.navigator.userAgent || '') ||
            (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

          // Automatically hide install button if already running as installed standalone app
          if (isStandalone()) {
            installContainer.classList.add('hidden');
            return;
          }

          window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            deferredInstallPrompt = e;
            installContainer.classList.remove('hidden');
          });

          window.addEventListener('appinstalled', () => {
            deferredInstallPrompt = null;
            installContainer.classList.add('hidden');
            if (iosTipBox) iosTipBox.classList.add('hidden');
            showToast('تم تثبيت التطبيق على هاتفك بنجاح');
          });

          installBtn.addEventListener('click', async () => {
            if (deferredInstallPrompt) {
              try {
                deferredInstallPrompt.prompt();
                const choiceResult = await deferredInstallPrompt.userChoice;
                if (choiceResult && choiceResult.outcome === 'accepted') {
                  installContainer.classList.add('hidden');
                }
                deferredInstallPrompt = null;
              } catch (err) {
                console.warn('Install prompt error:', err);
              }
              return;
            }

            if (isIosDevice()) {
              if (iosTipBox) {
                iosTipBox.classList.toggle('hidden');
              }
              return;
            }

            // Fallback guidance if browser doesn't expose beforeinstallprompt yet
            showToast('للتثبيت: افتح قائمة المتصفح (⋮) واختر "تثبيت التطبيق" أو "الإضافة إلى الشاشة الرئيسية"', true);
          });
        })();
      });
    })();
  
