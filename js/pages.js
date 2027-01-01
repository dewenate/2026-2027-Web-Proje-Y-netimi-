/**
 * AKBABA DEPO - KULLANICI PANELİ SAYFALARI
 * Dosya: js/pages.js
 *   viewDashboard   → #/panel        Genel bakış
 *   viewStock       → #/stok         Stok konsolu (arama, filtre, sıralama, +/−)
 *   viewMovements   → #/hareketler   Giriş / çıkış defteri
 *   viewShipments   → #/kargo        Kargo takibi
 *   viewTax         → #/kdv          KDV hesabı
 *   viewGuide       → #/rehber       Kullanım rehberi
 *   viewSettings    → #/ayarlar      Şirket ve hesap ayarları
 */

/* ==========================================================================
   Ortak parçalar
   ========================================================================== */

/** Kayan göstergeli bölümlü seçici (segmented control) */
function segmented(container, onChange) {
  const buttons = $$('[data-seg]', container);
  const pill = document.createElement('span');
  pill.className = 'seg-pill';
  container.prepend(pill);

  const sx = Motion.spring(0, { response: 0.3, damping: 1 }, v => { pill.style.transform = `translateX(${v}px)`; });
  const sw = Motion.spring(0, { response: 0.3, damping: 1 }, v => { pill.style.width = v + 'px'; });

  function select(btn, animate = true) {
    buttons.forEach(b => {
      b.classList.toggle('active', b === btn);
      b.setAttribute('aria-pressed', String(b === btn));
    });
    const x = btn.offsetLeft;
    const w = btn.offsetWidth;
    if (animate) { sx.set(x); sw.set(w); } else { sx.jump(x); sw.jump(w); }
  }

  buttons.forEach(b => b.addEventListener('click', () => {
    select(b);
    onChange(b.dataset.seg);
  }));
  const initial = buttons.find(b => b.classList.contains('active')) || buttons[0];
  requestAnimationFrame(() => select(initial, false));
  return { select: value => { const b = buttons.find(x => x.dataset.seg === value); if (b) select(b); } };
}

function statTile(label, value, { tone = '', id = '', sub = '' } = {}) {
  return `
    <div class="tile ${tone}">
      <span class="tile-label">${esc(label)}</span>
      <strong class="tile-value num" ${id ? `id="${id}"` : ''}>${value}</strong>
      ${sub ? `<span class="tile-sub">${sub}</span>` : ''}
    </div>`;
}

const MOVE_LABEL = { giris: 'Giriş', cikis: 'Çıkış', yeni: 'Yeni ürün', silme: 'Silindi' };
const SHIP_STATUS = { hazirlaniyor: 'Hazırlanıyor', yolda: 'Yolda', teslim: 'Teslim edildi' };

function movementRow(m) {
  const sign = m.type === 'cikis' || m.type === 'silme' ? '−' : '+';
  return `
    <li class="feed-item">
      <span class="move-badge move-${m.type}">${m.type === 'cikis' ? Icon.arrowOut : m.type === 'silme' ? Icon.trash : Icon.arrowIn}</span>
      <span class="feed-main">
        <strong>${esc(m.name)}</strong>
        <small><span class="mono">${esc(m.code)}</span> · ${MOVE_LABEL[m.type]}${m.note ? ' · ' + esc(m.note) : ''}</small>
      </span>
      <span class="feed-side">
        <strong class="num move-qty-${m.type}">${sign}${formatNum(m.quantity)}</strong>
        <small>${timeAgo(m.createdAt)}</small>
      </span>
    </li>`;
}

function emptyState(icon, title, text, action = '') {
  return `
    <div class="empty">
      <span class="empty-icon">${Icon[icon]}</span>
      <strong>${esc(title)}</strong>
      <p>${esc(text)}</p>
      ${action}
    </div>`;
}

function loadingState() {
  return `<div class="loading" role="status"><span class="spinner"></span>Yükleniyor…</div>`;
}

function errorState(err, retry) {
  const id = 'retry-' + Math.random().toString(36).slice(2, 8);
  setTimeout(() => { const b = document.getElementById(id); if (b) b.addEventListener('click', retry); });
  return `
    <div class="empty">
      <span class="empty-icon">${Icon.alert}</span>
      <strong>Veriler yüklenemedi</strong>
      <p>${esc(err.message)}</p>
      <button type="button" class="btn btn-ghost" id="${id}">Tekrar dene</button>
    </div>`;
}

/* ==========================================================================
   Ürün ekleme / düzenleme sheet'i
   ========================================================================== */
/**
 * admin: { companies: [{id,name,code}], companyId? } verilirse yönetici modu:
 * şirket seçimi eklenir, miktar düzenlemede de açılır, istek admin.php'ye gider.
 */
function openProductSheet({ product = null, trigger, onSaved, admin = null }) {
  const p = product || { code: '', name: '', category: CATEGORIES[0], location: '', quantity: 10, unit: 'Adet', unitPrice: 100, taxRate: 20 };
  const editing = !!product;
  const showQty = !editing || !!admin;

  openSheet({
    title: editing ? 'Ürünü düzenle' : 'Yeni ürün',
    trigger,
    body: `
      <form class="form" id="product-form" novalidate>
        <div class="form-grid">
          ${admin ? `
          <div class="field span-2">
            <label class="field-label" for="p-company">Şirket <span class="req" aria-hidden="true">*</span></label>
            ${editing
              ? `<input class="input" id="p-company" value="${esc(product.companyName)}" disabled>`
              : `<select class="input" id="p-company" name="companyId" required>
                  <option value="">Şirket seçin</option>
                  ${admin.companies.map(c => `<option value="${c.id}" ${c.id === admin.companyId ? 'selected' : ''}>${esc(c.name)} · ${esc(c.code)}</option>`).join('')}
                </select>`}
          </div>` : ''}
          <div class="field">
            <label class="field-label" for="p-code">Ürün kodu</label>
            <input class="input mono" id="p-code" name="code" value="${esc(p.code)}" placeholder="KBL-102" maxlength="32" required>
          </div>
          <div class="field">
            <label class="field-label" for="p-loc">Raf / konum</label>
            <input class="input mono" id="p-loc" name="location" value="${esc(p.location)}" placeholder="3B RAF 18" maxlength="40" required>
          </div>
          <div class="field span-2">
            <label class="field-label" for="p-name">Ürün adı</label>
            <input class="input" id="p-name" name="name" value="${esc(p.name)}" placeholder="B KABLO 3x1.5mm" maxlength="160" required>
          </div>
          <div class="field">
            <label class="field-label" for="p-cat">Kategori</label>
            <select class="input" id="p-cat" name="category">
              ${CATEGORIES.map(c => `<option ${c === p.category ? 'selected' : ''}>${esc(c)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label class="field-label" for="p-unit">Birim</label>
            <select class="input" id="p-unit" name="unit">
              ${UNITS.map(u => `<option ${u === p.unit ? 'selected' : ''}>${u}</option>`).join('')}
            </select>
          </div>
          ${showQty ? `
          <div class="field">
            <label class="field-label" for="p-qty">${editing ? 'Stok miktarı' : 'Başlangıç stoğu'}</label>
            <input class="input mono" id="p-qty" name="quantity" type="number" min="0" step="1" value="${p.quantity}" inputmode="numeric" required>
          </div>` : ''}
          <div class="field">
            <label class="field-label" for="p-price">Vergisiz fiyat (₺)</label>
            <input class="input mono" id="p-price" name="unitPrice" type="number" min="0" step="0.01" value="${p.unitPrice}" inputmode="decimal">
          </div>
          <div class="field ${showQty ? 'span-2' : ''}">
            <span class="field-label">KDV oranı</span>
            <div class="seg" id="p-tax">
              ${[20, 10, 1, 0].map(r => `<button type="button" class="seg-btn ${r === Number(p.taxRate) ? 'active' : ''}" data-seg="${r}">%${r}</button>`).join('')}
            </div>
          </div>
        </div>
        <div class="price-preview">
          <span>KDV <strong class="num" id="p-tax-sum">—</strong></span>
          <span>Vergili fiyat <strong class="num accent" id="p-gross">—</strong></span>
        </div>
        <div class="form-error-slot"></div>
        <div class="sheet-actions">
          <button type="button" class="btn btn-ghost" data-sheet-close>Vazgeç</button>
          <button type="submit" class="btn btn-primary">${editing ? 'Kaydet' : 'Ürünü ekle'}</button>
        </div>
      </form>`,
    onMount(sheet, close) {
      const form = $('#product-form', sheet);
      let taxRate = Number(p.taxRate);
      const price = $('#p-price', form);
      const refresh = () => {
        const net = parseFloat(price.value) || 0;
        $('#p-tax-sum', form).textContent = formatTL(net * taxRate / 100);
        $('#p-gross', form).textContent = formatTL(net * (1 + taxRate / 100));
      };
      segmented($('#p-tax', form), v => { taxRate = Number(v); refresh(); });
      price.addEventListener('input', refresh);
      refresh();

      form.addEventListener('submit', e => {
        e.preventDefault();
        clearFieldErrors(form);
        const d = formData(form);
        if (admin && !editing && !d.companyId) return showFieldError(form, 'companyId', 'Şirket seçin.');
        if (!d.code) return showFieldError(form, 'code', 'Ürün kodu gerekli.');
        if (!d.location) return showFieldError(form, 'location', 'Raf / konum gerekli.');
        if (!d.name) return showFieldError(form, 'name', 'Ürün adı gerekli.');
        const body = {
          code: d.code, name: d.name, category: d.category, location: d.location, unit: d.unit,
          unitPrice: parseFloat(d.unitPrice) || 0, taxRate
        };
        if (editing) body.id = product.id;
        if (showQty) {
          const q = Number(d.quantity);
          if (d.quantity === '' || !Number.isInteger(q) || q < 0) return showFieldError(form, 'quantity', 'Stok miktarı 0 veya pozitif tam sayı olmalı.');
          body.quantity = q;
        }
        if (admin && !editing) body.companyId = Number(d.companyId);
        const endpoint = admin
          ? 'admin.php?action=product_' + (editing ? 'update' : 'create')
          : 'products.php?action=' + (editing ? 'update' : 'create');

        withBusy(form.querySelector('[type=submit]'), async () => {
          try {
            const res = await api(endpoint, { method: 'POST', body });
            close();
            showToast(editing ? `${res.product.code} güncellendi.` : `${res.product.code} stoğa eklendi.`);
            onSaved && onSaved(res.product);
          } catch (err) {
            showFieldError(form, err.field, err.message);
          }
        });
      });
    }
  });
}

/** Toplu giriş / çıkış: miktar + not */
function openAdjustSheet({ product, direction = 'giris', trigger, onSaved }) {
  openSheet({
    title: `${product.code} · stok hareketi`,
    trigger,
    body: `
      <form class="form" id="adjust-form" novalidate>
        <p class="sheet-text"><strong>${esc(product.name)}</strong><br>Şu an stokta <strong class="num">${formatNum(product.quantity)} ${esc(product.unit)}</strong> var.</p>
        <div class="seg seg-wide" id="adj-dir">
          <button type="button" class="seg-btn ${direction === 'giris' ? 'active' : ''}" data-seg="giris">${Icon.arrowIn}Giriş</button>
          <button type="button" class="seg-btn ${direction === 'cikis' ? 'active' : ''}" data-seg="cikis">${Icon.arrowOut}Çıkış</button>
        </div>
        <div class="form-grid">
          <div class="field">
            <label class="field-label" for="adj-qty">Miktar (${esc(product.unit)})</label>
            <input class="input input-lg mono" id="adj-qty" name="qty" type="number" min="1" step="1" value="1" inputmode="numeric" required>
          </div>
          <div class="field">
            <span class="field-label">Hareket sonrası</span>
            <strong class="after-qty num" id="adj-after">—</strong>
          </div>
          <div class="field span-2">
            <label class="field-label" for="adj-note">Not (isteğe bağlı)</label>
            <input class="input" id="adj-note" name="note" maxlength="255" placeholder="örn. Tedarikçi faturası 2026/118">
          </div>
        </div>
        <div class="form-error-slot"></div>
        <div class="sheet-actions">
          <button type="button" class="btn btn-ghost" data-sheet-close>Vazgeç</button>
          <button type="submit" class="btn btn-primary">Kaydet</button>
        </div>
      </form>`,
    onMount(sheet, close) {
      const form = $('#adjust-form', sheet);
      const qty = $('#adj-qty', form);
      let dir = direction;
      const refresh = () => {
        const n = Math.max(0, parseInt(qty.value, 10) || 0);
        const after = dir === 'giris' ? product.quantity + n : Math.max(0, product.quantity - n);
        $('#adj-after', form).textContent = `${formatNum(after)} ${product.unit}`;
      };
      segmented($('#adj-dir', form), v => { dir = v; refresh(); });
      qty.addEventListener('input', refresh);
      refresh();
      setTimeout(() => qty.select(), 40);

      form.addEventListener('submit', e => {
        e.preventDefault();
        clearFieldErrors(form);
        const n = parseInt(qty.value, 10);
        if (!n || n < 1) return showFieldError(form, 'qty', 'En az 1 girin.');
        if (dir === 'cikis' && n > product.quantity) return showFieldError(form, 'qty', `Stokta yalnızca ${product.quantity} ${product.unit} var.`);
        withBusy(form.querySelector('[type=submit]'), async () => {
          try {
            const res = await api('products.php?action=adjust', {
              method: 'POST',
              body: { id: product.id, delta: dir === 'giris' ? n : -n, note: $('#adj-note', form).value }
            });
            close();
            showToast(`${product.code}: ${dir === 'giris' ? '+' : '−'}${n} ${product.unit} kaydedildi.`);
            onSaved && onSaved(res.product);
          } catch (err) {
            showFieldError(form, 'qty', err.message);
          }
        });
      });
    }
  });
}

/* ==========================================================================
   #/panel — Genel bakış
   ========================================================================== */
async function viewDashboard(page) {
  const hour = new Date().getHours();
  const greet = hour < 6 ? 'İyi geceler' : hour < 12 ? 'Günaydın' : hour < 18 ? 'İyi günler' : 'İyi akşamlar';
  const today = new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });

  page.innerHTML = `
    <section class="welcome">
      ${companyMark(State.company, 'xl')}
      <div>
        <span class="eyebrow">${esc(today)}</span>
        <h2 class="display">${greet}, ${esc(State.company.name)}.</h2>
      </div>
      <div class="welcome-actions">
        <button type="button" class="btn btn-primary" id="dash-new">${Icon.plus}Yeni ürün</button>
        <a class="btn btn-ghost" href="#/kargo">${Icon.truck}Kargo ekle</a>
      </div>
    </section>
    <div id="dash-body">${loadingState()}</div>`;

  $('#dash-new', page).addEventListener('click', e => openProductSheet({ trigger: e.currentTarget, onSaved: () => load() }));

  async function load() {
    const body = $('#dash-body', page);
    try {
      const [inv, mov, shp] = await Promise.all([
        api('products.php'),
        api('movements.php?limit=8'),
        api('shipments.php')
      ]);
      const products = inv.products;
      const limit = inv.criticalLimit;
      const critical = products.filter(p => p.quantity < limit).sort((a, b) => a.quantity - b.quantity);
      const value = products.reduce((s, p) => s + grossOf(p) * p.quantity, 0);
      const qty = products.reduce((s, p) => s + p.quantity, 0);
      const onWay = shp.shipments.filter(s => s.status !== 'teslim');

      body.innerHTML = `
        <section class="tiles">
          ${statTile('Ürün çeşidi', formatNum(products.length))}
          ${statTile('Toplam miktar', formatNum(qty))}
          ${statTile('Depo değeri', formatTL(value), { sub: 'KDV dahil' })}
          ${statTile('Kritik stok', formatNum(critical.length), { tone: critical.length ? 'tile-alert' : '', sub: `${limit} altı` })}
        </section>

        <div class="split">
          <section class="card">
            <header class="card-head">
              <h3 class="card-title">Son hareketler</h3>
              <a class="link" href="#/hareketler">Tümü ${Icon.chevron}</a>
            </header>
            ${mov.movements.length
              ? `<ul class="feed">${mov.movements.map(movementRow).join('')}</ul>`
              : emptyState('swap', 'Henüz hareket yok', 'İlk ürününüzü eklediğinizde giriş kaydı burada görünecek.')}
          </section>

          <div class="stack">
            <section class="card">
              <header class="card-head">
                <h3 class="card-title">Kritik stok</h3>
                <a class="link" href="#/stok">Stoğa git ${Icon.chevron}</a>
              </header>
              ${critical.length
                ? `<ul class="feed">${critical.slice(0, 6).map(p => `
                    <li class="feed-item">
                      <span class="move-badge move-cikis">${Icon.alert}</span>
                      <span class="feed-main"><strong>${esc(p.name)}</strong><small class="mono">${esc(p.code)} · ${esc(p.location)}</small></span>
                      <span class="feed-side"><strong class="num danger">${formatNum(p.quantity)}</strong><small>${esc(p.unit)}</small></span>
                    </li>`).join('')}</ul>`
                : emptyState('check', 'Her şey yolunda', `Hiçbir ürün ${limit} adetin altında değil.`)}
            </section>

            <section class="card">
              <header class="card-head">
                <h3 class="card-title">Yoldaki kargolar</h3>
                <a class="link" href="#/kargo">Kargo ${Icon.chevron}</a>
              </header>
              ${onWay.length
                ? `<ul class="feed">${onWay.slice(0, 4).map(s => `
                    <li class="feed-item">
                      <span class="move-badge move-${s.direction === 'gelen' ? 'giris' : 'yeni'}">${Icon.truck}</span>
                      <span class="feed-main"><strong>${esc(s.carrier)}</strong><small class="mono">${esc(s.trackingNo)}</small></span>
                      <span class="feed-side"><span class="pill pill-${s.status}">${SHIP_STATUS[s.status]}</span></span>
                    </li>`).join('')}</ul>`
                : emptyState('truck', 'Bekleyen kargo yok', 'Takip numaralarınızı Kargo Takibi sayfasından ekleyebilirsiniz.')}
            </section>
          </div>
        </div>`;
      Motion.stagger($$('.tile, .card', body), { step: 45 });
    } catch (err) {
      body.innerHTML = errorState(err, load);
    }
  }
  load();
}

/* ==========================================================================
   #/stok — Stok konsolu
   ========================================================================== */
async function viewStock(page) {
  let inventory = [];
  let criticalLimit = 10;
  const pendingDelta = {};   // hızlı +/− tıklamaları tek istekte birleştirilir
  const pendingTimers = {};

  page.innerHTML = `
    <section class="toolbar">
      <div class="search">
        ${Icon.search}
        <input type="search" class="search-input" id="stock-search" placeholder="ID, ürün adı, kod veya raf ara" aria-label="Stokta ara">
        <kbd class="kbd">/</kbd>
      </div>
      <select class="input input-sm" id="stock-cat" aria-label="Kategori">
        <option value="all">Tüm kategoriler</option>
        ${CATEGORIES.map(c => `<option>${esc(c)}</option>`).join('')}
      </select>
      <select class="input input-sm" id="stock-sort" aria-label="Sıralama">
        <option value="default">Eklenme sırası</option>
        <option value="name-asc">Ad (A → Z)</option>
        <option value="name-desc">Ad (Z → A)</option>
        <option value="price-asc">Fiyat (artan)</option>
        <option value="price-desc">Fiyat (azalan)</option>
        <option value="qty-asc">Miktar (az → çok)</option>
        <option value="qty-desc">Miktar (çok → az)</option>
        <option value="total-desc">Toplam tutar (yüksek)</option>
      </select>
      <label class="switch">
        <input type="checkbox" id="stock-critical">
        <span class="switch-track"><span class="switch-thumb"></span></span>
        <span>Yalnızca kritik</span>
      </label>
      <button type="button" class="btn btn-ghost btn-sm" id="stock-adv-btn" aria-expanded="false" aria-controls="stock-adv">${Icon.filter}Filtreler<span class="filter-count" id="stock-adv-count" hidden></span></button>
      <span class="toolbar-spacer"></span>
      <button type="button" class="btn btn-ghost btn-sm" id="stock-csv">CSV indir</button>
      <button type="button" class="btn btn-primary btn-sm" id="stock-new">${Icon.plus}Yeni ürün</button>
    </section>

    <section class="card filter-panel" id="stock-adv" hidden>
      <div class="filter-grid">
        <div class="field">
          <label class="field-label" for="f-loc">Raf / konum</label>
          <select class="input input-sm" id="f-loc"><option value="all">Tüm raflar</option></select>
        </div>
        <div class="field">
          <label class="field-label" for="f-unit">Birim</label>
          <select class="input input-sm" id="f-unit"><option value="all">Tüm birimler</option></select>
        </div>
        <div class="field">
          <label class="field-label" for="f-status">Stok durumu</label>
          <select class="input input-sm" id="f-status">
            <option value="all">Hepsi</option>
            <option value="out">Tükenen (0)</option>
            <option value="crit">Kritik</option>
            <option value="ok">Yeterli</option>
          </select>
        </div>
        <div class="field">
          <span class="field-label">Miktar aralığı</span>
          <div class="range-pair">
            <input class="input input-sm mono" id="f-qmin" type="number" min="0" step="1" placeholder="En az" inputmode="numeric" aria-label="En az miktar">
            <span class="cell-muted">–</span>
            <input class="input input-sm mono" id="f-qmax" type="number" min="0" step="1" placeholder="En çok" inputmode="numeric" aria-label="En çok miktar">
          </div>
        </div>
        <div class="field">
          <span class="field-label">Birim fiyat (₺)</span>
          <div class="range-pair">
            <input class="input input-sm mono" id="f-pmin" type="number" min="0" step="0.01" placeholder="En az" inputmode="decimal" aria-label="En az fiyat">
            <span class="cell-muted">–</span>
            <input class="input input-sm mono" id="f-pmax" type="number" min="0" step="0.01" placeholder="En çok" inputmode="decimal" aria-label="En çok fiyat">
          </div>
        </div>
        <div class="field">
          <label class="field-label" for="f-vat">KDV oranı</label>
          <select class="input input-sm" id="f-vat"><option value="all">Tüm oranlar</option></select>
        </div>
      </div>
    </section>

    <div class="filter-chips" id="stock-chips" hidden></div>

    <section class="tiles tiles-compact">
      ${statTile('Kalem', '0', { id: 'st-count' })}
      ${statTile('Toplam miktar', '0', { id: 'st-qty' })}
      ${statTile('Portföy değeri', '₺0,00', { id: 'st-val', sub: 'KDV dahil' })}
      ${statTile('Kritik', '0', { id: 'st-crit' })}
    </section>

    <section class="card card-flush">
      <div class="table-wrap">
        <table class="table" id="stock-table">
          <thead>
            <tr>
              <th class="sortable" data-sort="id">ID</th>
              <th class="sortable" data-sort="code">Kod</th>
              <th class="sortable" data-sort="name">Ürün</th>
              <th>Kategori · Raf</th>
              <th class="sortable" data-sort="qty">Miktar</th>
              <th class="sortable num-col" data-sort="price">Birim fiyat</th>
              <th class="num-col">KDV</th>
              <th class="sortable num-col" data-sort="total">Toplam</th>
              <th class="actions-col"><span class="sr-only">İşlemler</span></th>
            </tr>
          </thead>
          <tbody id="stock-body"><tr><td colspan="9">${loadingState()}</td></tr></tbody>
        </table>
      </div>
      <p class="table-foot" id="stock-info"></p>
    </section>`;

  const search = $('#stock-search', page);
  const cat = $('#stock-cat', page);
  const sort = $('#stock-sort', page);
  const critOnly = $('#stock-critical', page);
  const tbody = $('#stock-body', page);
  const adv = {
    loc: $('#f-loc', page), unit: $('#f-unit', page), status: $('#f-status', page), vat: $('#f-vat', page),
    qmin: $('#f-qmin', page), qmax: $('#f-qmax', page), pmin: $('#f-pmin', page), pmax: $('#f-pmax', page)
  };
  const FILTER_KEY = 'akbaba-stock-filters';

  const sortGetters = {
    id: p => p.id,
    code: p => p.code,
    name: p => p.name,
    price: p => p.unitPrice,
    qty: p => p.quantity,
    total: p => grossOf(p) * p.quantity
  };

  function sortItems(list, key, dir) {
    const get = sortGetters[key];
    if (!get) return list;
    const f = dir === 'desc' ? -1 : 1;
    return [...list].sort((a, b) => {
      const va = get(a), vb = get(b);
      return (typeof va === 'string' ? va.localeCompare(vb, 'tr-TR') : va - vb) * f;
    });
  }

  /** Seçenek listelerini mevcut ürünlerden doldurur (seçili değer korunur) */
  function fillOptions(sel, values, label) {
    const cur = sel.value;
    const uniq = [...new Set(values.filter(v => v !== '' && v != null).map(String))]
      .sort((a, b) => a.localeCompare(b, 'tr-TR', { numeric: true }));
    sel.innerHTML = `<option value="all">${label}</option>` + uniq.map(v => `<option value="${esc(v)}">${esc(sel === adv.vat ? '%' + v : v)}</option>`).join('');
    sel.value = uniq.includes(cur) ? cur : 'all';
  }

  const num = el => el.value === '' ? null : Number(el.value);

  /** Aktif filtreleri tek listede toplar: çip + sayaç + kaydetme için */
  function activeFilters() {
    const list = [];
    if (search.value.trim()) list.push(['search', `“${search.value.trim()}”`]);
    if (cat.value !== 'all') list.push(['cat', cat.value]);
    if (critOnly.checked) list.push(['crit', 'Yalnızca kritik']);
    if (adv.loc.value !== 'all') list.push(['loc', 'Raf: ' + adv.loc.value]);
    if (adv.unit.value !== 'all') list.push(['unit', 'Birim: ' + adv.unit.value]);
    if (adv.status.value !== 'all') list.push(['status', adv.status.options[adv.status.selectedIndex].text]);
    if (adv.vat.value !== 'all') list.push(['vat', 'KDV %' + adv.vat.value]);
    if (num(adv.qmin) !== null || num(adv.qmax) !== null) list.push(['qty', `Miktar ${adv.qmin.value || '0'}–${adv.qmax.value || '∞'}`]);
    if (num(adv.pmin) !== null || num(adv.pmax) !== null) list.push(['price', `Fiyat ₺${adv.pmin.value || '0'}–${adv.pmax.value || '∞'}`]);
    return list;
  }

  function clearFilter(key) {
    const map = {
      search: () => { search.value = ''; }, cat: () => { cat.value = 'all'; }, crit: () => { critOnly.checked = false; },
      loc: () => { adv.loc.value = 'all'; }, unit: () => { adv.unit.value = 'all'; }, status: () => { adv.status.value = 'all'; },
      vat: () => { adv.vat.value = 'all'; },
      qty: () => { adv.qmin.value = ''; adv.qmax.value = ''; }, price: () => { adv.pmin.value = ''; adv.pmax.value = ''; }
    };
    if (key === 'all') Object.values(map).forEach(f => f()); else if (map[key]) map[key]();
    applyFilters();
  }

  function saveFilters() {
    try {
      const data = { search: search.value, cat: cat.value, sort: sort.value, crit: critOnly.checked };
      Object.entries(adv).forEach(([k, el]) => { data[k] = el.value; });
      sessionStorage.setItem(FILTER_KEY, JSON.stringify(data));
    } catch (_) { /* gizli sekme vb. */ }
  }

  function restoreFilters() {
    try {
      const d = JSON.parse(sessionStorage.getItem(FILTER_KEY) || 'null');
      if (!d) return;
      search.value = d.search || '';
      if ([...cat.options].some(o => o.value === d.cat)) cat.value = d.cat;
      if ([...sort.options].some(o => o.value === d.sort)) sort.value = d.sort;
      critOnly.checked = !!d.crit;
      ['qmin', 'qmax', 'pmin', 'pmax', 'status'].forEach(k => { if (d[k] != null) adv[k].value = d[k]; });
      ['loc', 'unit', 'vat'].forEach(k => { if (d[k]) adv[k].dataset.restore = d[k]; });
    } catch (_) { /* bozuk kayıt yok sayılır */ }
  }

  /** Tek giriş noktası: arama + kategori + kritik + gelişmiş filtreler + sıralama → tablo */
  function applyFilters() {
    const term = normalizeTR(search.value);
    // Birden çok kelime: her kelime ad/kod/raf/kategori/birimden birinde geçmeli ("kablo 3x" gibi).
    // "#12" yalnızca ID'si 12 olan ürünü bulur; "12" hem ID'ye hem diğer alanlara bakar.
    const words = term.split(/\s+/).filter(Boolean);
    let rows = inventory.filter(p => {
      if (!words.length) return true;
      const hay = [p.name, p.code, p.location, p.category, p.unit].map(normalizeTR).join(' ');
      return words.every(w => matchesId(w, p.id) || (!w.startsWith('#') && hay.includes(w)));
    });
    if (cat.value !== 'all') rows = rows.filter(p => p.category === cat.value);
    if (critOnly.checked) rows = rows.filter(p => p.quantity < criticalLimit);
    if (adv.loc.value !== 'all') rows = rows.filter(p => String(p.location) === adv.loc.value);
    if (adv.unit.value !== 'all') rows = rows.filter(p => String(p.unit) === adv.unit.value);
    if (adv.vat.value !== 'all') rows = rows.filter(p => String(p.taxRate) === adv.vat.value);
    if (adv.status.value === 'out') rows = rows.filter(p => p.quantity <= 0);
    if (adv.status.value === 'crit') rows = rows.filter(p => p.quantity > 0 && p.quantity < criticalLimit);
    if (adv.status.value === 'ok') rows = rows.filter(p => p.quantity >= criticalLimit);
    const qmin = num(adv.qmin), qmax = num(adv.qmax), pmin = num(adv.pmin), pmax = num(adv.pmax);
    if (qmin !== null) rows = rows.filter(p => p.quantity >= qmin);
    if (qmax !== null) rows = rows.filter(p => p.quantity <= qmax);
    if (pmin !== null) rows = rows.filter(p => p.unitPrice >= pmin);
    if (pmax !== null) rows = rows.filter(p => p.unitPrice <= pmax);

    const active = activeFilters();
    const advCount = active.filter(([k]) => !['search', 'cat', 'crit'].includes(k)).length;
    const cnt = $('#stock-adv-count', page);
    cnt.hidden = !advCount;
    cnt.textContent = advCount;
    const chips = $('#stock-chips', page);
    chips.hidden = !active.length;
    chips.innerHTML = active.map(([k, label]) =>
      `<button type="button" class="chip" data-clear="${k}" aria-label="${esc(label)} filtresini kaldır">${esc(label)}${Icon.close}</button>`).join('') +
      (active.length > 1 ? '<button type="button" class="chip chip-clear" data-clear="all">Tümünü temizle</button>' : '');
    saveFilters();
    if (sort.value !== 'default') {
      const [k, d] = sort.value.split('-');
      rows = sortItems(rows, k, d);
    }
    $$('th.sortable', page).forEach(th => {
      th.classList.remove('sort-asc', 'sort-desc');
      if (sort.value.startsWith(th.dataset.sort + '-')) th.classList.add(sort.value.endsWith('desc') ? 'sort-desc' : 'sort-asc');
    });
    const filtered = active.length > 0;
    $('#stock-info', page).textContent = filtered ? `${rows.length} / ${inventory.length} ürün gösteriliyor` : '';
    render(rows);
  }

  function renderStats() {
    $('#st-count', page).textContent = formatNum(inventory.length);
    $('#st-qty', page).textContent = formatNum(inventory.reduce((s, p) => s + p.quantity, 0));
    $('#st-val', page).textContent = formatTL(inventory.reduce((s, p) => s + grossOf(p) * p.quantity, 0));
    const crit = inventory.filter(p => p.quantity < criticalLimit).length;
    $('#st-crit', page).textContent = formatNum(crit);
    $('#st-crit', page).closest('.tile').classList.toggle('tile-alert', crit > 0);
  }

  function render(rows) {
    renderStats();
    if (!inventory.length) {
      tbody.innerHTML = `<tr><td colspan="9">${emptyState('box', 'Stokta ürün yok', 'İlk ürününüzü ekleyerek başlayın. Kod, raf ve fiyat bilgisi yeterli.',
        '<button type="button" class="btn btn-primary" data-empty-new>' + Icon.plus + 'Yeni ürün</button>')}</td></tr>`;
      const b = $('[data-empty-new]', tbody);
      if (b) b.addEventListener('click', e => openNew(e.currentTarget));
      return;
    }
    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="9">${emptyState('search', 'Sonuç yok', 'Aramanıza ya da filtrenize uyan ürün bulunamadı.')}</td></tr>`;
      return;
    }
    tbody.innerHTML = rows.map(p => {
      const critical = p.quantity < criticalLimit;
      return `
        <tr class="${critical ? 'row-critical' : ''}" data-id="${p.id}">
          <td>${idTag(p.id)}</td>
          <td><span class="code-tag mono">${esc(p.code)}</span></td>
          <td class="cell-name"><span class="crit-dot" title="${critical ? 'Kritik stok' : ''}"></span><strong>${esc(p.name)}</strong></td>
          <td class="cell-muted">${esc(p.category)}<br><span class="mono">${esc(p.location)}</span></td>
          <td>
            <div class="stepper">
              <button type="button" class="step-btn" data-step="-1" aria-label="${esc(p.code)} azalt" ${p.quantity <= 0 ? 'disabled' : ''}>${Icon.minus}</button>
              <strong class="num step-val" data-qty="${p.id}">${formatNum(p.quantity)}</strong>
              <button type="button" class="step-btn" data-step="1" aria-label="${esc(p.code)} artır">${Icon.plus}</button>
              <span class="cell-muted">${esc(p.unit)}</span>
            </div>
          </td>
          <td class="num num-col">${formatTL(p.unitPrice)}</td>
          <td class="num num-col cell-muted">%${p.taxRate}</td>
          <td class="num num-col strong">${formatTL(grossOf(p) * p.quantity)}</td>
          <td class="actions-col">
            <div class="row-actions">
              <button type="button" class="icon-btn" data-act="move" title="Giriş / çıkış" aria-label="Giriş / çıkış">${Icon.swap}</button>
              <button type="button" class="icon-btn" data-act="edit" title="Düzenle" aria-label="Düzenle">${Icon.edit}</button>
              <button type="button" class="icon-btn icon-btn-danger" data-act="delete" title="Sil" aria-label="Sil">${Icon.trash}</button>
            </div>
          </td>
        </tr>`;
    }).join('');
  }

  // Tablo olaylarını tek yerde dinle (her render'da yeniden bağlamaya gerek yok)
  tbody.addEventListener('click', e => {
    const tr = e.target.closest('tr[data-id]');
    if (!tr) return;
    const product = inventory.find(p => p.id === +tr.dataset.id);
    if (!product) return;
    const stepBtn = e.target.closest('[data-step]');
    const actBtn = e.target.closest('[data-act]');
    if (e.target.closest('[data-copy-id]')) copyId(product.id);
    else if (stepBtn) step(product, +stepBtn.dataset.step);
    else if (actBtn && actBtn.dataset.act === 'edit') {
      openProductSheet({ product, trigger: actBtn, onSaved: updated => { Object.assign(product, updated); applyFilters(); } });
    } else if (actBtn && actBtn.dataset.act === 'move') {
      openAdjustSheet({ product, trigger: actBtn, onSaved: updated => { Object.assign(product, updated); applyFilters(); } });
    } else if (actBtn && actBtn.dataset.act === 'delete') remove(product);
  });

  /** +/−: ekran anında güncellenir, sunucuya 600 ms sonra tek istek gider */
  function step(product, delta) {
    if (product.quantity + delta < 0) return;
    const wasCritical = product.quantity < criticalLimit;
    product.quantity += delta;
    pendingDelta[product.id] = (pendingDelta[product.id] || 0) + delta;
    applyFilters();
    const el = $(`[data-qty="${product.id}"]`, tbody);
    if (el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }

    if (!wasCritical && product.quantity < criticalLimit) {
      showToast(`${product.code} kritik seviyeye düştü (${product.quantity} ${product.unit}).`, { type: 'error' });
    } else if (product.quantity === 0) {
      showToast(`${product.code} stoğu tükendi.`, { type: 'error' });
    }

    clearTimeout(pendingTimers[product.id]);
    pendingTimers[product.id] = setTimeout(() => flush(product), 600);
  }

  async function flush(product) {
    const delta = pendingDelta[product.id];
    delete pendingDelta[product.id];
    if (!delta) return;
    try {
      const res = await api('products.php?action=adjust', { method: 'POST', body: { id: product.id, delta, note: 'Hızlı düzeltme' } });
      // Arada yeni tıklama yoksa sunucudaki gerçek değeri al
      if (!pendingDelta[product.id]) { Object.assign(product, res.product); applyFilters(); }
    } catch (err) {
      product.quantity -= delta;
      applyFilters();
      showToast(`${product.code} kaydedilemedi: ${err.message}`, { type: 'error' });
    }
  }

  /** Silme geri alınabilir olduğu için onay sormaz; 6 sn "Geri al" şansı verir */
  async function remove(product) {
    const index = inventory.indexOf(product);
    inventory.splice(index, 1);
    applyFilters();
    try {
      await api('products.php?action=delete', { method: 'POST', body: { id: product.id } });
    } catch (err) {
      inventory.splice(index, 0, product);
      applyFilters();
      showToast(err.message, { type: 'error' });
      return;
    }
    showToast(`${product.code} silindi.`, {
      type: 'info',
      actionLabel: 'Geri al',
      duration: 6000,
      onAction: async () => {
        try {
          const res = await api('products.php?action=create', {
            method: 'POST',
            body: { ...product, note: 'Silme geri alındı' }
          });
          inventory.splice(Math.min(index, inventory.length), 0, res.product);
          applyFilters();
          showToast(`${product.code} geri yüklendi.`);
        } catch (err) {
          showToast(err.message, { type: 'error' });
        }
      }
    });
  }

  function openNew(trigger) {
    openProductSheet({ trigger, onSaved: p => { inventory.push(p); applyFilters(); } });
  }

  /** Excel'de Türkçe karakterler düzgün açılsın diye BOM + noktalı virgül */
  function exportCSV() {
    const head = ['ID', 'Kod', 'Ürün', 'Kategori', 'Raf', 'Miktar', 'Birim', 'Vergisiz Fiyat', 'KDV %', 'Vergili Toplam'];
    const cell = v => `"${String(v).replace(/"/g, '""')}"`;
    const lines = inventory.map(p => [
      '#' + p.id, p.code, p.name, p.category, p.location, p.quantity, p.unit,
      p.unitPrice.toFixed(2).replace('.', ','), p.taxRate, (grossOf(p) * p.quantity).toFixed(2).replace('.', ',')
    ].map(cell).join(';'));
    const blob = new Blob(['﻿' + [head.map(cell).join(';'), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `stok-${State.company.code}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  search.addEventListener('input', applyFilters);
  search.addEventListener('keydown', e => { if (e.key === 'Escape') { search.value = ''; applyFilters(); } });
  [cat, sort, critOnly, adv.loc, adv.unit, adv.status, adv.vat].forEach(el => el.addEventListener('change', applyFilters));
  [adv.qmin, adv.qmax, adv.pmin, adv.pmax].forEach(el => el.addEventListener('input', applyFilters));
  $('#stock-chips', page).addEventListener('click', e => {
    const b = e.target.closest('[data-clear]');
    if (b) clearFilter(b.dataset.clear);
  });
  $('#stock-adv-btn', page).addEventListener('click', e => {
    const panel = $('#stock-adv', page);
    panel.hidden = !panel.hidden;
    e.currentTarget.setAttribute('aria-expanded', String(!panel.hidden));
    e.currentTarget.classList.toggle('active', !panel.hidden);
    if (!panel.hidden) adv.loc.focus();
  });
  restoreFilters();
  if (Object.values(adv).some(el => el.dataset.restore || (el.value && el.value !== 'all'))) {
    $('#stock-adv', page).hidden = false;
    $('#stock-adv-btn', page).setAttribute('aria-expanded', 'true');
    $('#stock-adv-btn', page).classList.add('active');
  }
  $('#stock-new', page).addEventListener('click', e => openNew(e.currentTarget));
  $('#stock-csv', page).addEventListener('click', () => {
    if (!inventory.length) return showToast('Dışa aktarılacak ürün yok.', { type: 'info' });
    exportCSV();
  });

  // Başlığa tıkla: artan ↔ azalan
  $$('th.sortable', page).forEach(th => th.addEventListener('click', () => {
    const key = th.dataset.sort;
    const next = sort.value === key + '-asc' ? key + '-desc' : key + '-asc';
    if (!sort.querySelector(`option[value="${next}"]`)) {
      const opt = document.createElement('option');
      opt.value = next;
      opt.textContent = th.textContent.trim() + (next.endsWith('asc') ? ' (artan)' : ' (azalan)');
      sort.appendChild(opt);
    }
    sort.value = next;
    applyFilters();
  }));

  // "/" kısayolu aramaya odaklar
  function onKey(e) {
    if (!page.isConnected) return document.removeEventListener('keydown', onKey);
    if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName) && !document.querySelector('.sheet-layer')) {
      e.preventDefault();
      search.focus();
    }
  }
  document.addEventListener('keydown', onKey);

  // Sayfadan çıkarken bekleyen +/− değişikliklerini hemen gönder
  window.addEventListener('hashchange', () => {
    Object.keys(pendingTimers).forEach(id => {
      clearTimeout(pendingTimers[id]);
      const p = inventory.find(x => x.id === +id);
      if (p) flush(p);
    });
  }, { once: true });

  async function load() {
    try {
      const res = await api('products.php');
      inventory = res.products;
      criticalLimit = res.criticalLimit;
      $('#stock-critical', page).nextElementSibling.nextElementSibling.textContent = `Yalnızca kritik (< ${criticalLimit})`;
      fillOptions(adv.loc, inventory.map(p => p.location), 'Tüm raflar');
      fillOptions(adv.unit, inventory.map(p => p.unit), 'Tüm birimler');
      fillOptions(adv.vat, inventory.map(p => p.taxRate), 'Tüm oranlar');
      ['loc', 'unit', 'vat'].forEach(k => {
        const r = adv[k].dataset.restore;
        if (r && [...adv[k].options].some(o => o.value === r)) adv[k].value = r;
        delete adv[k].dataset.restore;
      });
      applyFilters();
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="9">${errorState(err, load)}</td></tr>`;
    }
  }
  load();
}

/* ==========================================================================
   #/hareketler — Giriş / çıkış defteri
   ========================================================================== */
async function viewMovements(page) {
  let all = [];
  let type = 'all';

  page.innerHTML = `
    <section class="toolbar">
      <div class="seg" id="mv-type">
        <button type="button" class="seg-btn active" data-seg="all">Tümü</button>
        <button type="button" class="seg-btn" data-seg="giris">Giriş</button>
        <button type="button" class="seg-btn" data-seg="cikis">Çıkış</button>
        <button type="button" class="seg-btn" data-seg="yeni">Yeni ürün</button>
        <button type="button" class="seg-btn" data-seg="silme">Silinen</button>
      </div>
      <div class="search">
        ${Icon.search}
        <input type="search" class="search-input" id="mv-search" placeholder="Ürün, kod veya not ara" aria-label="Hareketlerde ara">
      </div>
      <select class="input input-sm" id="mv-range" aria-label="Tarih aralığı">
        <option value="all">Tüm zamanlar</option>
        <option value="today">Bugün</option>
        <option value="7">Son 7 gün</option>
        <option value="30">Son 30 gün</option>
        <option value="custom">Tarih seç…</option>
      </select>
      <span class="range-pair" id="mv-custom" hidden>
        <input class="input input-sm" type="date" id="mv-from" aria-label="Başlangıç tarihi">
        <span class="cell-muted">–</span>
        <input class="input input-sm" type="date" id="mv-to" aria-label="Bitiş tarihi">
      </span>
    </section>

    <section class="tiles tiles-compact" id="mv-tiles"></section>

    <section class="card card-flush">
      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr><th>Tarih</th><th>Ürün</th><th>Hareket</th><th class="num-col">Miktar</th><th class="num-col">Sonraki stok</th><th>Not</th></tr>
          </thead>
          <tbody id="mv-body"><tr><td colspan="6">${loadingState()}</td></tr></tbody>
        </table>
      </div>
    </section>`;

  const tbody = $('#mv-body', page);
  const search = $('#mv-search', page);

  const range = $('#mv-range', page);
  const from = $('#mv-from', page);
  const to = $('#mv-to', page);

  /** Seçilen aralığı [başlangıç, bitiş) zaman damgasına çevirir */
  function dateBounds() {
    const startOfDay = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime(); };
    const now = Date.now();
    if (range.value === 'today') return [startOfDay(now), Infinity];
    if (range.value === '7' || range.value === '30') return [startOfDay(now - (Number(range.value) - 1) * 864e5), Infinity];
    if (range.value === 'custom') {
      const a = from.value ? new Date(from.value + 'T00:00:00').getTime() : -Infinity;
      const b = to.value ? new Date(to.value + 'T00:00:00').getTime() + 864e5 : Infinity;
      return [a, b];
    }
    return [-Infinity, Infinity];
  }
  const timeOf = v => new Date(String(v).replace(' ', 'T')).getTime();

  function render() {
    const term = normalizeTR(search.value);
    const words = term.split(/\s+/).filter(Boolean);
    const [lo, hi] = dateBounds();
    const rows = all.filter(m => {
      if (type !== 'all' && m.type !== type) return false;
      const t = timeOf(m.createdAt);
      if (t < lo || t >= hi) return false;
      const hay = [m.name, m.code, m.note].map(normalizeTR).join(' ');
      return words.every(w => hay.includes(w));
    });

    const sum = t => rows.filter(m => t.includes(m.type)).reduce((s, m) => s + m.quantity, 0);
    $('#mv-tiles', page).innerHTML =
      statTile('Kayıt', formatNum(rows.length)) +
      statTile('Toplam giriş', '+' + formatNum(sum(['giris', 'yeni'])), { tone: 'tile-in' }) +
      statTile('Toplam çıkış', '−' + formatNum(sum(['cikis'])), { tone: 'tile-out' });

    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="6">${emptyState('swap', all.length ? 'Sonuç yok' : 'Defter boş', all.length ? 'Filtreye uyan hareket bulunamadı.' : 'Stokta yaptığınız her değişiklik burada tarihiyle listelenir.')}</td></tr>`;
      return;
    }
    tbody.innerHTML = rows.map(m => {
      const out = m.type === 'cikis' || m.type === 'silme';
      return `
        <tr>
          <td class="cell-muted nowrap">${formatDate(m.createdAt, true)}</td>
          <td class="cell-name"><strong>${esc(m.name)}</strong><br><span class="mono cell-muted">${esc(m.code)}</span></td>
          <td><span class="pill pill-move-${m.type}">${MOVE_LABEL[m.type]}</span></td>
          <td class="num num-col strong ${out ? 'danger' : 'ok'}">${out ? '−' : '+'}${formatNum(m.quantity)}</td>
          <td class="num num-col">${formatNum(m.balance)}</td>
          <td class="cell-muted">${esc(m.note || '')}</td>
        </tr>`;
    }).join('');
  }

  segmented($('#mv-type', page), v => { type = v; render(); });
  search.addEventListener('input', render);
  search.addEventListener('keydown', e => { if (e.key === 'Escape') { search.value = ''; render(); } });
  range.addEventListener('change', () => { $('#mv-custom', page).hidden = range.value !== 'custom'; render(); });
  [from, to].forEach(el => el.addEventListener('change', render));

  async function load() {
    try {
      all = (await api('movements.php?limit=1000')).movements;
      render();
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="6">${errorState(err, load)}</td></tr>`;
    }
  }
  load();
}

/* ==========================================================================
   #/kargo — Kargo takibi
   ========================================================================== */
async function viewShipments(page) {
  let list = [];

  page.innerHTML = `
    <section class="card">
      <header class="card-head"><h3 class="card-title">Takip numarası ekle</h3></header>
      <form class="form ship-form" id="ship-form" novalidate>
        <div class="field">
          <label class="field-label" for="s-carrier">Kargo firması</label>
          <select class="input" id="s-carrier" name="carrier">
            ${CARRIERS.map(c => `<option>${esc(c)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label class="field-label" for="s-no">Takip numarası</label>
          <input class="input mono" id="s-no" name="trackingNo" maxlength="60" placeholder="örn. 1234567890" required>
        </div>
        <div class="field">
          <span class="field-label">Yön</span>
          <div class="seg" id="s-dir">
            <button type="button" class="seg-btn active" data-seg="giden">Giden</button>
            <button type="button" class="seg-btn" data-seg="gelen">Gelen</button>
          </div>
        </div>
        <div class="field field-grow">
          <label class="field-label" for="s-note">Not</label>
          <input class="input" id="s-note" name="note" maxlength="255" placeholder="örn. Yıldız Elektrik siparişi">
        </div>
        <button type="submit" class="btn btn-primary">${Icon.plus}Ekle</button>
        <div class="form-error-slot span-all"></div>
      </form>
    </section>

    <section class="card card-flush">
      <header class="card-head card-head-pad">
        <h3 class="card-title">Kayıtlı kargolar</h3>
        <div class="seg seg-sm" id="s-filter">
          <button type="button" class="seg-btn active" data-seg="acik">Açık</button>
          <button type="button" class="seg-btn" data-seg="teslim">Teslim</button>
          <button type="button" class="seg-btn" data-seg="all">Tümü</button>
        </div>
      </header>
      <div class="toolbar toolbar-pad">
        <div class="search">
          ${Icon.search}
          <input type="search" class="search-input" id="s-search" placeholder="Takip no, firma veya not ara" aria-label="Kargolarda ara">
        </div>
        <select class="input input-sm" id="s-fcarrier" aria-label="Kargo firması">
          <option value="all">Tüm firmalar</option>
          ${CARRIERS.map(c => `<option>${esc(c)}</option>`).join('')}
        </select>
        <select class="input input-sm" id="s-fdir" aria-label="Yön">
          <option value="all">Gelen + giden</option>
          <option value="giden">Giden</option>
          <option value="gelen">Gelen</option>
        </select>
        <select class="input input-sm" id="s-fstatus" aria-label="Durum">
          <option value="all">Tüm durumlar</option>
          ${Object.entries(SHIP_STATUS).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}
        </select>
        <span class="table-foot" id="s-info"></span>
      </div>
      <ul class="ship-list" id="ship-list">${loadingState()}</ul>
    </section>`;

  const form = $('#ship-form', page);
  const ul = $('#ship-list', page);
  let direction = 'giden';
  let filter = 'acik';
  segmented($('#s-dir', page), v => { direction = v; });
  segmented($('#s-filter', page), v => { filter = v; render(); });

  const sSearch = $('#s-search', page);
  const fCarrier = $('#s-fcarrier', page);
  const fDir = $('#s-fdir', page);
  const fStatus = $('#s-fstatus', page);

  function render() {
    const words = normalizeTR(sSearch.value).split(/\s+/).filter(Boolean);
    const rows = list.filter(s =>
      (filter === 'all' || (filter === 'teslim' ? s.status === 'teslim' : s.status !== 'teslim')) &&
      (fCarrier.value === 'all' || s.carrier === fCarrier.value) &&
      (fDir.value === 'all' || s.direction === fDir.value) &&
      (fStatus.value === 'all' || s.status === fStatus.value) &&
      words.every(w => [s.trackingNo, s.carrier, s.note].map(normalizeTR).join(' ').includes(w)));
    const narrowed = words.length || fCarrier.value !== 'all' || fDir.value !== 'all' || fStatus.value !== 'all';
    $('#s-info', page).textContent = narrowed ? `${rows.length} kayıt bulundu` : '';
    if (!rows.length) {
      ul.innerHTML = `<li>${emptyState('truck', 'Burada kargo yok', filter === 'acik' ? 'Yolda ya da hazırlanmakta olan kargo bulunmuyor.' : 'Bu filtrede kayıt bulunmuyor.')}</li>`;
      return;
    }
    ul.innerHTML = rows.map(s => `
      <li class="ship" data-id="${s.id}">
        <span class="move-badge move-${s.direction === 'gelen' ? 'giris' : 'yeni'}">${s.direction === 'gelen' ? Icon.arrowIn : Icon.arrowOut}</span>
        <span class="ship-main">
          <strong>${esc(s.carrier)} <span class="cell-muted">· ${s.direction === 'gelen' ? 'Gelen' : 'Giden'}</span></strong>
          <span class="mono ship-no">${esc(s.trackingNo)}</span>
          ${s.note ? `<small class="cell-muted">${esc(s.note)}</small>` : ''}
        </span>
        <span class="ship-date cell-muted">${formatDate(s.createdAt)}</span>
        <select class="input input-sm ship-status status-${s.status}" aria-label="Durum">
          ${Object.entries(SHIP_STATUS).map(([k, v]) => `<option value="${k}" ${k === s.status ? 'selected' : ''}>${v}</option>`).join('')}
        </select>
        <button type="button" class="icon-btn icon-btn-danger" data-del aria-label="Sil">${Icon.trash}</button>
      </li>`).join('');
  }

  sSearch.addEventListener('input', () => render());
  sSearch.addEventListener('keydown', e => { if (e.key === 'Escape') { sSearch.value = ''; render(); } });
  [fCarrier, fDir, fStatus].forEach(el => el.addEventListener('change', () => render()));

  ul.addEventListener('change', async e => {
    const sel = e.target.closest('.ship-status');
    if (!sel) return;
    const item = list.find(s => s.id === +sel.closest('.ship').dataset.id);
    const prev = item.status;
    item.status = sel.value;
    sel.className = `input input-sm ship-status status-${item.status}`;
    try {
      await api('shipments.php?action=status', { method: 'POST', body: { id: item.id, status: item.status } });
      showToast(`${item.trackingNo}: ${SHIP_STATUS[item.status]}`);
      if (filter !== 'all') setTimeout(render, 500);
    } catch (err) {
      item.status = prev;
      render();
      showToast(err.message, { type: 'error' });
    }
  });

  ul.addEventListener('click', async e => {
    if (!e.target.closest('[data-del]')) return;
    const li = e.target.closest('.ship');
    const item = list.find(s => s.id === +li.dataset.id);
    try {
      await api('shipments.php?action=delete', { method: 'POST', body: { id: item.id } });
      list = list.filter(s => s !== item);
      render();
      showToast(`${item.trackingNo} silindi.`, {
        type: 'info', actionLabel: 'Geri al', duration: 6000,
        onAction: async () => {
          const res = await api('shipments.php?action=create', { method: 'POST', body: item });
          if (item.status !== 'hazirlaniyor') {
            await api('shipments.php?action=status', { method: 'POST', body: { id: res.shipment.id, status: item.status } });
            res.shipment.status = item.status;
          }
          list.unshift(res.shipment);
          render();
        }
      });
    } catch (err) {
      showToast(err.message, { type: 'error' });
    }
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    clearFieldErrors(form);
    const d = formData(form);
    if (d.trackingNo.replace(/\s/g, '').length < 5) return showFieldError(form, 'trackingNo', 'Takip numarası en az 5 karakter.');
    withBusy(form.querySelector('[type=submit]'), async () => {
      try {
        const res = await api('shipments.php?action=create', { method: 'POST', body: { ...d, direction } });
        list.unshift(res.shipment);
        form.reset();
        render();
        showToast(`${res.shipment.carrier} · ${res.shipment.trackingNo} eklendi.`);
        $('#s-no', form).focus();
      } catch (err) {
        showFieldError(form, err.field, err.message);
      }
    });
  });

  async function load() {
    try {
      list = (await api('shipments.php')).shipments;
      render();
    } catch (err) {
      ul.innerHTML = `<li>${errorState(err, load)}</li>`;
    }
  }
  load();
}

/* ==========================================================================
   #/kdv — KDV hesabı
   ========================================================================== */
function viewTax(page) {
  page.innerHTML = `
    <section class="calc">
      <div class="card calc-inputs">
        <div class="field">
          <span class="field-label">Hesap yönü</span>
          <div class="seg seg-wide" id="tx-mode">
            <button type="button" class="seg-btn active" data-seg="net">Vergisiz → vergili</button>
            <button type="button" class="seg-btn" data-seg="gross">Vergili → vergisiz</button>
          </div>
        </div>
        <div class="field">
          <label class="field-label" for="tx-price" id="tx-price-label">Vergisiz birim fiyat (₺)</label>
          <input class="input input-lg mono" id="tx-price" type="number" min="0" step="0.01" value="100" inputmode="decimal">
        </div>
        <div class="field">
          <span class="field-label">KDV oranı</span>
          <div class="seg seg-wide" id="tx-rate">
            <button type="button" class="seg-btn active" data-seg="20">%20</button>
            <button type="button" class="seg-btn" data-seg="10">%10</button>
            <button type="button" class="seg-btn" data-seg="1">%1</button>
            <button type="button" class="seg-btn" data-seg="0">%0</button>
          </div>
        </div>
        <div class="field">
          <label class="field-label" for="tx-qty">Miktar</label>
          <input class="input mono" id="tx-qty" type="number" min="1" step="1" value="1" inputmode="numeric">
        </div>
      </div>

      <div class="card calc-result" aria-live="polite">
        <div class="calc-line"><span>Matrah (vergisiz toplam)</span><strong class="num" id="tx-base">—</strong></div>
        <div class="calc-line"><span>KDV tutarı</span><strong class="num accent" id="tx-tax">—</strong></div>
        <div class="calc-total">
          <span>Vergili toplam</span>
          <strong class="num" id="tx-total">—</strong>
        </div>
        <p class="calc-note">%20 standart, %10 indirimli, %1 temel gıda, %0 istisna oranıdır.</p>
      </div>
    </section>`;

  let mode = 'net';
  let rate = 20;
  const price = $('#tx-price', page);
  const qty = $('#tx-qty', page);

  function calc() {
    const p = parseFloat(price.value) || 0;
    const q = Math.max(1, parseFloat(qty.value) || 1);
    const net = mode === 'net' ? p * q : (p * q) / (1 + rate / 100);
    const tax = net * rate / 100;
    $('#tx-base', page).textContent = formatTL(net);
    $('#tx-tax', page).textContent = formatTL(tax);
    $('#tx-total', page).textContent = formatTL(net + tax);
  }

  segmented($('#tx-mode', page), v => {
    mode = v;
    $('#tx-price-label', page).textContent = v === 'net' ? 'Vergisiz birim fiyat (₺)' : 'KDV dahil birim fiyat (₺)';
    calc();
  });
  segmented($('#tx-rate', page), v => { rate = Number(v); calc(); });
  price.addEventListener('input', calc);
  qty.addEventListener('input', calc);
  calc();
}

/* ==========================================================================
   #/rehber — Kullanım rehberi (modüller + ekran görüntüleri)
   ========================================================================== */
const GUIDE_MODULES = [
  { icon: 'box', title: 'Raf ve konum takibi', text: 'Her ürüne 3B RAF 15 gibi net bir konum verilir; toplama ve yerleştirme hızlanır.', points: ['Raf ve koridor koordinatı', 'Adet, metre, koli, paket birimleri'] },
  { icon: 'percent', title: 'Fiyat ve KDV matrahı', text: 'Vergisiz fiyat girildiği anda seçilen KDV oranı uygulanır, vergili satış fiyatı oluşur.', points: ['%20, %10, %1 ve %0 oranları', 'Toplam net ve brüt stok değeri'] },
  { icon: 'truck', title: 'Kargo takip merkezi', text: 'Dokuz ulusal kargo firmasının takip numaraları tek listede tutulur.', points: ['Yurtiçi, Aras, MNG, PTT, Sürat ve diğerleri', 'Hazırlanıyor, yolda, teslim durumları'] },
  { icon: 'swap', title: 'Giriş / çıkış defteri', text: 'Stoktaki her değişiklik tarih, miktar ve notuyla birlikte deftere yazılır.', points: ['Giriş ve çıkış toplamları', 'Silinen ürünlerin kaydı da korunur'] },
  { icon: 'alert', title: 'Kritik stok uyarısı', text: 'Belirlediğiniz eşiğin altına inen ürünler panelde ve tabloda kırmızıyla işaretlenir.', points: ['Eşik Şirket Ayarları’ndan değişir', 'Tükenme anında bildirim'] },
  { icon: 'spark', title: 'Depo Asistanı (yapay zekâ)', text: 'Stok, hareket ve kargo kayıtlarınıza bakarak sorularınızı Türkçe cevaplar.', points: ['Sipariş ve kritik stok önerisi', 'Yalnızca okur, kayıt değiştirmez'] },
  { icon: 'lock', title: 'Güvenli, kişiye özel erişim', text: 'Her hesap yalnızca kendi şirketinin verisini görür; şifreler geri çözülemez biçimde saklanır.', points: ['Argon2id / bcrypt şifre özeti', 'Hatalı denemelere karşı geçici kilit'] }
];

const GUIDE_SCREENS = [
  { id: 'dashboard', label: 'Genel depo özeti', img: 'img/screen-dashboard.png', text: 'Mobil uygulamanın ana komuta ekranı: hızlı işlemler, ürün çeşidi, toplam stok değeri ve kritik uyarılar.' },
  { id: 'product', label: 'Yeni ürün ve KDV', img: 'img/screen-product-modal.png', text: 'Ürün kodu, adı, raf koordinatı ve vergisiz fiyat girilir; KDV ve satış fiyatı anında hesaplanır.' },
  { id: 'shipping', label: 'Kargo takip', img: 'img/screen-shipping.png', text: 'Gelen ve giden kargoların takip numaraları tek ekranda saklanır.' },
  { id: 'accounting', label: 'Cari hesap', img: 'img/screen-accounting.png', text: 'Müşteri ve tedarikçi bazlı borç-alacak durumu ve hareket dökümü.' },
  { id: 'login', label: 'Kurumsal giriş', img: 'img/screen-login.png', text: 'Şirket kodu veya e-posta ile doğrulanan güvenli oturum açma ekranı.' }
];

function viewGuide(page) {
  page.innerHTML = `
    <section class="guide-head">
      <div class="search search-lg">
        ${Icon.search}
        <input type="search" class="search-input" id="guide-search" placeholder="Rehberde ara: stok, KDV, kargo, raf…" aria-label="Rehberde ara">
      </div>
      <span class="cell-muted" id="guide-count" aria-live="polite">${GUIDE_MODULES.length} modül</span>
      <a class="btn btn-ghost btn-sm" href="#/egitim">${Icon.speaker}Tanıtımı tekrar izle</a>
    </section>

    <section class="modules" id="guide-modules">
      ${GUIDE_MODULES.map(m => `
        <article class="module">
          <span class="module-icon">${Icon[m.icon]}</span>
          <h3 class="module-title" data-hl>${esc(m.title)}</h3>
          <p class="module-text" data-hl>${esc(m.text)}</p>
          <ul class="module-points">${m.points.map(p => `<li data-hl>${esc(p)}</li>`).join('')}</ul>
        </article>`).join('')}
    </section>
    <p class="cell-muted" id="guide-empty" hidden>Aramanıza uygun modül yok. Başka bir kelime deneyin.</p>

    <section class="card screens">
      <header class="card-head">
        <h3 class="card-title">Uygulama ekranları</h3>
        <div class="seg seg-sm seg-scroll" id="guide-tabs">
          ${GUIDE_SCREENS.map((s, i) => `<button type="button" class="seg-btn ${i === 0 ? 'active' : ''}" data-seg="${s.id}">${esc(s.label)}</button>`).join('')}
        </div>
      </header>
      <div class="screen-pane" id="guide-pane"></div>
    </section>`;

  const input = $('#guide-search', page);
  const cards = $$('.module', page);
  const originals = $$('[data-hl]', page).map(el => ({ el, text: el.textContent }));

  input.addEventListener('input', () => {
    const term = normalizeTR(input.value);
    let visible = 0;
    cards.forEach(c => {
      const match = !term || normalizeTR(c.textContent).includes(term);
      c.hidden = !match;
      if (match) visible++;
    });
    const re = term ? new RegExp('(' + term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'giu') : null;
    originals.forEach(({ el, text }) => {
      el.innerHTML = re ? esc(text).replace(re, '<mark>$1</mark>') : esc(text);
    });
    $('#guide-count', page).textContent = term ? `${visible} / ${cards.length} modül` : `${cards.length} modül`;
    $('#guide-empty', page).hidden = visible !== 0;
  });

  const pane = $('#guide-pane', page);
  function show(id) {
    const s = GUIDE_SCREENS.find(x => x.id === id);
    pane.innerHTML = `
      <div class="screen-text"><h4>${esc(s.label)}</h4><p>${esc(s.text)}</p></div>
      <figure class="screen-shot"><img src="${s.img}" alt="${esc(s.label)} ekran görüntüsü" loading="lazy"></figure>`;
    Motion.enter(pane, { distance: 8, response: 0.35 });
  }
  segmented($('#guide-tabs', page), show);
  show(GUIDE_SCREENS[0].id);
  Motion.stagger(cards, { step: 40 });
}

/* ==========================================================================
   #/ayarlar — Şirket ve hesap ayarları
   ========================================================================== */
function viewSettings(page) {
  const c = State.company;
  page.innerHTML = `
    <div class="settings">
      <section class="card">
        <header class="card-head"><h3 class="card-title">Şirket</h3><span class="code-tag mono">${esc(c.code)}</span></header>
        <form class="form" id="co-form" novalidate>
          <div class="field">
            <label class="field-label" for="co-name">Şirket adı</label>
            <input class="input" id="co-name" name="name" value="${esc(c.name)}" maxlength="120" required>
          </div>
          <div class="field">
            <label class="field-label" for="co-limit">Kritik stok eşiği</label>
            <input class="input mono" id="co-limit" name="criticalLimit" type="number" min="0" step="1" value="${c.criticalLimit}">
            <p class="field-hint">Bu sayının altındaki ürünler kritik sayılır.</p>
          </div>
          <div class="form-error-slot"></div>
          <div class="form-actions"><button class="btn btn-primary" type="submit">Kaydet</button></div>
        </form>
      </section>

      <section class="card">
        <header class="card-head"><h3 class="card-title">Logo</h3></header>
        <label class="dropzone dropzone-row" id="set-drop" tabindex="0">
          <input type="file" id="set-logo" accept="image/png,image/jpeg,image/webp,image/gif" hidden>
          <span class="dropzone-preview" id="set-preview">${companyMark(c, 'lg')}</span>
          <span class="dropzone-text"><strong>Yeni logo seçin</strong> ya da sürükleyin<br><small>PNG, JPG, WEBP, GIF · en fazla 1 MB</small></span>
        </label>
        <div class="form-actions">
          <button type="button" class="btn btn-ghost btn-sm" id="set-remove" ${c.logoUrl ? '' : 'hidden'}>Logoyu kaldır</button>
        </div>
      </section>

      <section class="card">
        <header class="card-head"><h3 class="card-title">Hesap</h3></header>
        <p class="cell-muted settings-note">Profil fotoğrafı, şifre değiştirme ve çıkış artık <strong>Hesabım</strong> sekmesinde.</p>
        <div class="form-actions"><a class="btn btn-ghost btn-sm" href="#/hesap">Hesabım'a git</a></div>
      </section>
    </div>`;

  Motion.stagger($$('.card', page), { step: 50 });

  const coForm = $('#co-form', page);
  coForm.addEventListener('submit', e => {
    e.preventDefault();
    clearFieldErrors(coForm);
    const d = formData(coForm);
    withBusy(coForm.querySelector('[type=submit]'), async () => {
      try {
        const res = await api('company.php?action=save', { method: 'POST', body: { name: d.name, criticalLimit: parseInt(d.criticalLimit, 10) || 0 } });
        State.company = res.company;
        showToast('Şirket bilgileri kaydedildi.');
        Layout.reset();
        Router.resolve();
      } catch (err) {
        showFieldError(coForm, err.field, err.message);
      }
    });
  });

  bindLogoUpload($('#set-drop', page), $('#set-logo', page), company => {
    $('#set-preview', page).innerHTML = companyMark(company, 'lg');
    $('#set-remove', page).hidden = false;
    Layout.reset();
    Router.resolve();
  });

  $('#set-remove', page).addEventListener('click', async e => {
    const ok = await confirmSheet({ title: 'Logo kaldırılsın mı?', message: 'Logo yerine şirket adınızın baş harfleri görünecek.', confirmLabel: 'Kaldır', danger: true, trigger: e.currentTarget });
    if (!ok) return;
    try {
      const res = await api('company.php?action=remove_logo', { method: 'POST' });
      State.company = res.company;
      showToast('Logo kaldırıldı.', { type: 'info' });
      Layout.reset();
      Router.resolve();
    } catch (err) {
      showToast(err.message, { type: 'error' });
    }
  });
}
