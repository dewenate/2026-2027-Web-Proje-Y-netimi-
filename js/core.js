/**
 * AKBABA DEPO - ÇEKİRDEK
 * Dosya: js/core.js
 * API istemcisi, oturum durumu, yönlendirici (router), bildirim (toast),
 * modal "sheet" ve ortak yardımcılar.
 */

/* ==========================================================================
   1. Ortak durum
   ========================================================================== */
const State = {
  csrf: '',
  user: null,      // { id, username, email, role, tutorialDone, avatarUrl, createdAt, lastLoginAt }
  company: null    // { id, code, name, logoUrl, criticalLimit }
};

/** Ürün künyesi: üst bant ve alt bilgide kullanılır */
const APP = {
  name: 'Akbaba Depo',
  vendor: 'Akbaba Software',
  credit: 'Akbaba Software katkılarıyla',
  developer: 'Hasan Akbaba',
  version: '2.0.0',
  course: '2026-2027 Web Proje Yönetimi',
  year: 2026
};

/**
 * Akbaba Software amblemi (kalkan + akbaba). Görsel: img/akbaba-mark.jpg (96 px) ve @2x (192 px).
 * size: '' (22 px) | 'md' (32 px) | 'lg' (46 px). Yanında marka adı yazdığı için alt metni boş.
 */
function vendorLogo(size = '') {
  const px = { '': 22, md: 32, lg: 46 }[size] || 22;
  return `<img class="vendor-mark${size ? ' vendor-mark-' + size : ''}" src="img/akbaba-mark.jpg" srcset="img/akbaba-mark@2x.jpg 2x" width="${px}" height="${px}" alt="" decoding="async">`;
}

/** Akbaba Software'in bu üründeki katkıları (alt bilgide listelenir) */
const VENDOR_CONTRIBUTIONS = [
  { icon: 'box', title: 'Raf koordinatlı stok', text: 'Ürün kartı, raf/konum sistemi ve kritik eşik uyarıları' },
  { icon: 'percent', title: 'KDV ve matrah motoru', text: 'Vergisiz ↔ vergili fiyat ve portföy değeri hesabı' },
  { icon: 'truck', title: 'Kargo takip altyapısı', text: '9 ulusal kargo firması için takip kayıtları' },
  { icon: 'swap', title: 'Giriş / çıkış defteri', text: 'Her stok hareketinin tarihli, silinemez kaydı' },
  { icon: 'shield', title: 'Güvenlik ve üyelik', text: 'Argon2id şifreleme, şirket bazlı veri ayrımı, yönetici paneli' },
  { icon: 'panel', title: 'Arayüz ve hareket tasarımı', text: 'Mobil uygulama ekranları ve bu panelin tasarımı' }
];

const CATEGORIES = ['Kablo & Tel', 'Aydınlatma', 'Şalt Malzeme', 'Hırdavat', 'Genel Depo'];
const UNITS = ['Adet', 'Metre', 'Koli', 'Paket', 'Kg', 'Litre'];
const CARRIERS = ['Aras Kargo', 'Yurtiçi Kargo', 'MNG Kargo', 'PTT Kargo', 'Sürat Kargo', 'Trendyol Express', 'Hepsijet', 'Sendeo', 'Kolay Gelsin'];

/* ==========================================================================
   2. Yardımcılar
   ========================================================================== */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/** Kullanıcıdan gelen her metin ekrana basılmadan önce kaçışlanır (XSS koruması) */
function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function normalizeTR(text) {
  return (text || '').toLocaleLowerCase('tr-TR').trim();
}

/**
 * Arama kelimesi bir kaydın ID'sine uyuyor mu?
 * "#12" → yalnızca ID'si tam 12 olan kayıt; "12" → ID'si 12 olan kayıt (diğer alanlarda da aranır).
 */
function matchesId(word, id) {
  const m = /^#?(\d+)$/.exec(word);
  return !!m && Number(m[1]) === Number(id);
}

/** "#12" gibi ID'yi panoya kopyalar (http'de de çalışsın diye yedek yöntemli) */
async function copyId(id) {
  const text = '#' + id;
  try {
    await navigator.clipboard.writeText(text);
  } catch (_) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  showToast(`${text} kopyalandı. Arama kutusuna yapıştırarak bulabilirsiniz.`, { type: 'info' });
}

/** Tablodaki tıklanabilir ID etiketi */
function idTag(id) {
  return `<button type="button" class="id-tag mono" data-copy-id="${id}" title="ID'yi kopyala" aria-label="ID #${id}, kopyala">#${id}</button>`;
}

function formatTL(val) {
  return '₺' + Number(val || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatNum(val) {
  return Number(val || 0).toLocaleString('tr-TR');
}

/** "2026-12-11 14:05:00" → "11 Ara 14:05" */
function formatDate(str, withYear = false) {
  if (!str) return '—';
  const d = new Date(str.replace(' ', 'T'));
  if (isNaN(d)) return str;
  return d.toLocaleString('tr-TR', {
    day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}),
    hour: '2-digit', minute: '2-digit'
  });
}

/** "3 dk önce" gibi göreli zaman */
function timeAgo(str) {
  if (!str) return 'hiç';
  const d = new Date(str.replace(' ', 'T'));
  const sec = Math.round((Date.now() - d.getTime()) / 1000);
  if (sec < 60) return 'az önce';
  if (sec < 3600) return Math.floor(sec / 60) + ' dk önce';
  if (sec < 86400) return Math.floor(sec / 3600) + ' sa önce';
  if (sec < 86400 * 30) return Math.floor(sec / 86400) + ' gün önce';
  return formatDate(str, true);
}

function grossOf(p) {
  return p.unitPrice * (1 + p.taxRate / 100);
}

function initials(name) {
  return (name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toLocaleUpperCase('tr-TR');
}

/** Şirket logosu varsa <img>, yoksa baş harfli rozet */
function companyMark(company, size = 'md') {
  if (company && company.logoUrl) {
    return `<span class="mark mark-${size}"><img src="${esc(company.logoUrl)}" alt=""></span>`;
  }
  return `<span class="mark mark-${size} mark-initials">${esc(initials(company ? company.name : '?'))}</span>`;
}

/** Kullanıcı profil fotoğrafı varsa <img>, yoksa baş harfli yuvarlak rozet */
function userAvatar(user, size = 'md') {
  if (user && user.avatarUrl) {
    return `<span class="avatar avatar-${size}"><img src="${esc(user.avatarUrl)}" alt=""></span>`;
  }
  return `<span class="avatar avatar-${size} avatar-initials">${esc(initials(user ? user.username : '?'))}</span>`;
}

/* ==========================================================================
   3. İkonlar (tek çizgi kalınlığında, aynı ızgarada)
   ========================================================================== */
const Icon = (() => {
  const wrap = (body) => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  return {
    panel: wrap('<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>'),
    box: wrap('<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.3 7 12 12l8.7-5M12 22V12"/>'),
    swap: wrap('<path d="M7 4v14M3 14l4 4 4-4M17 20V6M13 10l4-4 4 4"/>'),
    truck: wrap('<path d="M1 4h14v12H1zM15 9h4l4 4v3h-8"/><circle cx="5.5" cy="18.5" r="2"/><circle cx="18.5" cy="18.5" r="2"/>'),
    percent: wrap('<path d="M19 5 5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>'),
    book: wrap('<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 21.5A2.5 2.5 0 0 1 6.5 19H20v3H6.5"/>'),
    gear: wrap('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    shield: wrap('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>'),
    building: wrap('<path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-5h6v5M9 10h.01M15 10h.01"/>'),
    logout: wrap('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'),
    plus: wrap('<path d="M12 5v14M5 12h14"/>'),
    minus: wrap('<path d="M5 12h14"/>'),
    search: wrap('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
    filter: wrap('<path d="M3 5h18M6 12h12M10 19h4"/>'),
    trash: wrap('<path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>'),
    edit: wrap('<path d="M12 20h9M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z"/>'),
    alert: wrap('<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01"/>'),
    arrowIn: wrap('<path d="M12 5v14M5 12l7 7 7-7"/>'),
    arrowOut: wrap('<path d="M12 19V5M5 12l7-7 7 7"/>'),
    close: wrap('<path d="M18 6 6 18M6 6l12 12"/>'),
    check: wrap('<path d="M20 6 9 17l-5-5"/>'),
    chevron: wrap('<path d="m9 18 6-6-6-6"/>'),
    back: wrap('<path d="m15 18-6-6 6-6"/>'),
    image: wrap('<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>'),
    speaker: wrap('<path d="M11 5 6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>'),
    pause: wrap('<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>'),
    users: wrap('<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>'),
    key: wrap('<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>'),
    user: wrap('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
    camera: wrap('<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>'),
    play: wrap('<path d="M7 5v14l11-7z"/>'),
    spark: wrap('<path d="M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>'),
    lock: wrap('<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>')
  };
})();

/* ==========================================================================
   4. API istemcisi
   ========================================================================== */
class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.field = data && data.field;
    this.data = data;
  }
}

async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  let payload;
  if (method !== 'GET') headers['X-CSRF-Token'] = State.csrf;
  if (form) {
    payload = form;                       // FormData: tarayıcı sınırı (boundary) kendisi ekler
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch('api/' + path, { method, headers, body: payload, credentials: 'same-origin' });
  } catch (e) {
    setLive(false);
    throw new ApiError('Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.', 0);
  }
  setLive(true);

  let data = null;
  try {
    data = await res.json();
  } catch (e) {
    throw new ApiError('Sunucudan beklenmeyen cevap geldi. PHP çalışıyor mu?', res.status);
  }

  if (data.csrf) State.csrf = data.csrf;
  if (!res.ok || !data.ok) {
    if (res.status === 401 && State.user) {
      State.user = null;
      State.company = null;
      Router.go('#/giris');
      showToast('Oturumunuz sona erdi, tekrar giriş yapın.', { type: 'info' });
    }
    throw new ApiError(data.error || 'İşlem başarısız.', res.status, data);
  }
  return data;
}

/** Üst banttaki "Canlı" rozeti: sunucuya ulaşılıp ulaşılamadığını gösterir */
function setLive(online) {
  const chip = document.querySelector('.chip-live');
  if (!chip) return;
  chip.classList.toggle('is-off', !online);
  chip.lastChild.textContent = online ? 'Canlı' : 'Bağlantı yok';
}

/** Oturum bilgisini sunucudan al ve durumu güncelle */
function applySession(data) {
  State.user = data.user;
  State.company = data.company;
  if (data.csrf) State.csrf = data.csrf;
}

/* ==========================================================================
   5. Bildirim (Toast) — durum, tamamlama, uyarı, hata
   showToast('Mesaj', { type: 'success' | 'error' | 'info', actionLabel, onAction, duration })
   ========================================================================== */
function showToast(message, options = {}) {
  const stack = document.getElementById('toast-stack');
  if (!stack) return;
  const { type = 'success', actionLabel, onAction, duration = 4000 } = options;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
  toast.innerHTML = `<span class="toast-dot"></span><span class="toast-msg"></span>`;
  toast.querySelector('.toast-msg').textContent = message;

  let removed = false;
  const s = Motion.spring(0, { response: 0.4, damping: 0.9, restDelta: 0.001 }, p => {
    toast.style.opacity = String(Math.max(0, Math.min(1, p)));
    toast.style.transform = `translateY(${(1 - p) * 16}px) scale(${0.96 + 0.04 * p})`;
  });

  const removeToast = () => {
    if (removed) return;
    removed = true;
    s.set(0, { damping: 1, response: 0.3 }).then(() => toast.remove());
  };

  if (actionLabel && typeof onAction === 'function') {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toast-action';
    btn.textContent = actionLabel;
    btn.addEventListener('click', () => { onAction(); removeToast(); });
    toast.appendChild(btn);
  }

  toast.addEventListener('click', e => { if (e.target === toast) removeToast(); });
  stack.appendChild(toast);
  s.set(1);
  setTimeout(removeToast, duration);
}

/* ==========================================================================
   6. Sheet (modal) — tetikleyen düğmeden büyür, aynı yere geri döner
   openSheet({ title, body (HTML), trigger (element), onMount(el, close), wide })
   ========================================================================== */
function openSheet({ title, body, trigger, onMount, onClose, wide = false }) {
  const root = document.getElementById('sheet-root');
  const layer = document.createElement('div');
  layer.className = 'sheet-layer';
  layer.innerHTML = `
    <div class="sheet-scrim"></div>
    <section class="sheet ${wide ? 'sheet-wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <header class="sheet-head">
        <h2 class="sheet-title">${esc(title)}</h2>
        <button type="button" class="icon-btn" data-sheet-close aria-label="Kapat">${Icon.close}</button>
      </header>
      <div class="sheet-body">${body}</div>
    </section>`;
  root.appendChild(layer);

  const sheet = layer.querySelector('.sheet');
  const scrim = layer.querySelector('.sheet-scrim');
  const previousFocus = document.activeElement;

  // Başlangıç noktası: tetikleyen düğmenin merkezi (mekânsal tutarlılık)
  if (trigger) {
    const t = trigger.getBoundingClientRect();
    const s = sheet.getBoundingClientRect();
    sheet.style.transformOrigin = `${t.left + t.width / 2 - s.left}px ${t.top + t.height / 2 - s.top}px`;
  }

  const spring = Motion.spring(0, { response: 0.38, damping: 1, restDelta: 0.001 }, p => {
    const clamped = Math.max(0, p);
    scrim.style.opacity = String(Math.min(1, clamped));
    sheet.style.opacity = String(Math.min(1, clamped * 1.3));
    sheet.style.transform = `scale(${0.9 + 0.1 * clamped})`;
    // Malzeme gibi "belirme": bulanıklık ve ölçek birlikte
    sheet.style.filter = clamped > 0.98 ? '' : `blur(${(1 - clamped) * 6}px)`;
  });

  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    document.removeEventListener('keydown', onKey);
    layer.classList.add('closing');
    if (onClose) onClose();
    spring.set(0, { response: 0.3 }).then(() => {
      layer.remove();
      if (previousFocus && previousFocus.focus) previousFocus.focus();
    });
  }

  function onKey(e) {
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') {
      // Odak sheet dışına kaçmasın
      const focusables = $$('button, [href], input, select, textarea', sheet).filter(el => !el.disabled && el.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }

  document.addEventListener('keydown', onKey);
  scrim.addEventListener('click', close);
  $$('[data-sheet-close]', layer).forEach(b => b.addEventListener('click', close));

  spring.set(1);
  if (onMount) onMount(sheet, close);
  const firstInput = $('input:not([type=hidden]), select, textarea', sheet);
  setTimeout(() => (firstInput || sheet.querySelector('[data-sheet-close]')).focus({ preventScroll: true }), 30);
  return close;
}

/** Onay penceresi — yalnızca geri alınamayan işlemler için */
function confirmSheet({ title, message, confirmLabel = 'Onayla', danger = false, trigger }) {
  return new Promise(resolve => {
    let answer = false;
    openSheet({
      title,
      trigger,
      body: `
        <p class="sheet-text">${esc(message)}</p>
        <div class="sheet-actions">
          <button type="button" class="btn btn-ghost" data-answer="no">Vazgeç</button>
          <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-answer="yes">${esc(confirmLabel)}</button>
        </div>`,
      onMount(el, closeFn) {
        $$('[data-answer]', el).forEach(b => b.addEventListener('click', () => {
          answer = b.dataset.answer === 'yes';
          closeFn();
        }));
      },
      onClose: () => resolve(answer) // Esc / dışarı tıklama = vazgeç
    });
  });
}

/* ==========================================================================
   7. Form yardımcıları
   ========================================================================== */
function formData(form) {
  const out = {};
  new FormData(form).forEach((v, k) => { out[k] = typeof v === 'string' ? v.trim() : v; });
  return out;
}

/** Sunucunun bildirdiği alanı işaretle ve satır içi hata göster */
function showFieldError(form, field, message) {
  $$('.field-error', form).forEach(el => el.remove());
  $$('.is-invalid', form).forEach(el => el.classList.remove('is-invalid'));
  const input = field && form.querySelector(`[name="${field}"]`);
  const target = input ? input.closest('.field') : form.querySelector('.form-error-slot');
  if (input) input.classList.add('is-invalid');
  if (target) {
    const p = document.createElement('p');
    p.className = 'field-error';
    p.textContent = message;
    target.appendChild(p);
  }
  if (input) input.focus();
}

function clearFieldErrors(form) {
  $$('.field-error', form).forEach(el => el.remove());
  $$('.is-invalid', form).forEach(el => el.classList.remove('is-invalid'));
}

/** Gönderim sırasında düğmeyi meşgul göster */
async function withBusy(button, fn) {
  if (!button) return fn();
  button.disabled = true;
  button.classList.add('is-busy');
  try {
    return await fn();
  } finally {
    button.disabled = false;
    button.classList.remove('is-busy');
  }
}

/* ==========================================================================
   8. Yönlendirici (Router) — hash tabanlı sayfalar
   ========================================================================== */
const Router = (() => {
  const routes = [];
  let current = null;

  /** Router.add('#/stok', view, { layout: 'shell' | 'screen', title, nav }) */
  function add(pattern, view, meta = {}) {
    const keys = [];
    const regex = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '$');
    routes.push({ pattern, regex, keys, view, meta });
  }

  function match(hash) {
    hash = hash.split('?')[0];               // #/admin/kayitlar?ara=X → sorgu kısmı eşleşmeye girmez
    for (const r of routes) {
      const m = hash.match(r.regex);
      if (m) {
        const params = {};
        r.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
        return { route: r, params };
      }
    }
    return null;
  }

  /** Kim nereye girebilir? Uygun değilse yönlendirilecek adresi döndürür */
  function guard(hash) {
    const u = State.user;
    const isAuthPage = hash === '#/giris' || hash === '#/kayit';
    // Tanıtım (ana site) ve yasal metinler herkese açık
    if (['#/vitrin', '#/kvkk', '#/cerez', '#/kosullar'].includes(hash)) return null;
    if (!u) return isAuthPage ? null : '#/giris';
    if (u.role === 'admin') return hash.startsWith('#/admin') ? null : '#/admin';
    if (hash.startsWith('#/admin')) return '#/panel';
    if (!u.tutorialDone && hash !== '#/egitim') return '#/egitim';
    if (u.tutorialDone && !State.company && hash !== '#/sirket-kurulum' && hash !== '#/egitim') return '#/sirket-kurulum';
    if (isAuthPage) return '#/panel';
    return null;
  }

  function go(hash) {
    if (location.hash === hash) resolve();
    else location.hash = hash;
  }

  async function resolve() {
    let hash = location.hash || '#/panel';
    const redirect = guard(hash);
    if (redirect) {
      history.replaceState(null, '', redirect);
      hash = redirect;
    }
    const found = match(hash) || match(State.user && State.user.role === 'admin' ? '#/admin' : '#/panel');
    if (!found) return;
    current = { hash, ...found };
    await Layout.mount(found.route, found.params);
  }

  window.addEventListener('hashchange', resolve);
  return { add, go, resolve, get current() { return current; } };
})();
