/**
 * AKBABA DEPO - YÖNETİCİ PANELİ
 * Dosya: js/admin.js
 *   viewAdmin         → #/admin              Genel durum + tüm şirketler
 *   viewAdminCompany  → #/admin/sirket/:id   Bir şirketin stoğu, hareketleri, kargoları
 *   viewAdminAccount  → #/admin/hesap        Yönetici şifresi
 */

/** Geçici şifre üret ve yalnızca bir kez göster */
async function adminResetPassword(account, trigger) {
  const ok = await confirmSheet({
    title: `${account.username} için yeni şifre`,
    message: 'Kullanıcının mevcut şifresi geçersiz olur ve tek seferlik gösterilecek geçici bir şifre üretilir. Bu şifreyi kullanıcıya iletin; giriş yaptıktan sonra Şirket Ayarları’ndan değiştirebilir.',
    confirmLabel: 'Geçici şifre üret',
    trigger
  });
  if (!ok) return;
  try {
    const res = await api('admin.php?action=reset_password', { method: 'POST', body: { userId: account.userId } });
    openSheet({
      title: 'Geçici şifre',
      trigger,
      body: `
        <p class="sheet-text"><strong>${esc(res.username)}</strong> kullanıcısının yeni şifresi. Bu pencere kapandıktan sonra tekrar görüntülenemez.</p>
        <div class="secret">
          <code class="mono" id="temp-pw">${esc(res.tempPassword)}</code>
          <button type="button" class="btn btn-ghost btn-sm" id="copy-pw">Kopyala</button>
        </div>
        <div class="sheet-actions"><button type="button" class="btn btn-primary" data-sheet-close>Tamam</button></div>`,
      onMount(sheet) {
        $('#copy-pw', sheet).addEventListener('click', async e => {
          try {
            await navigator.clipboard.writeText(res.tempPassword);
            e.currentTarget.textContent = 'Kopyalandı';
          } catch (err) {
            const r = document.createRange();
            r.selectNodeContents($('#temp-pw', sheet));
            getSelection().removeAllRanges();
            getSelection().addRange(r);
          }
        });
      }
    });
  } catch (err) {
    showToast(err.message, { type: 'error' });
  }
}

async function adminToggleActive(account, trigger) {
  if (account.isActive) {
    const ok = await confirmSheet({
      title: `${account.username} durdurulsun mu?`,
      message: 'Kullanıcı giriş yapamaz ama verileri silinmez. İstediğiniz zaman tekrar açabilirsiniz.',
      confirmLabel: 'Hesabı durdur',
      danger: true,
      trigger
    });
    if (!ok) return null;
  }
  try {
    const res = await api('admin.php?action=toggle_active', { method: 'POST', body: { userId: account.userId } });
    showToast(res.isActive ? `${account.username} tekrar aktif.` : `${account.username} durduruldu.`, { type: res.isActive ? 'success' : 'info' });
    return res.isActive;
  } catch (err) {
    showToast(err.message, { type: 'error' });
    return null;
  }
}

/* ==========================================================================
   #/admin
   ========================================================================== */
async function viewAdmin(page) {
  let accounts = [];

  page.innerHTML = `
    <section class="tiles" id="ad-tiles">${loadingState()}</section>
    <section class="toolbar">
      <div class="search">
        ${Icon.search}
        <input type="search" class="search-input" id="ad-search" placeholder="Şirket, kullanıcı veya e-posta ara" aria-label="Şirketlerde ara">
      </div>
      <span class="toolbar-spacer"></span>
      <span class="cell-muted" id="ad-count"></span>
    </section>
    <section class="companies" id="ad-list"></section>`;

  const list = $('#ad-list', page);
  const search = $('#ad-search', page);

  function render() {
    const term = normalizeTR(search.value);
    const rows = accounts.filter(a => !term ||
      [a.username, a.email, a.company && a.company.name, a.company && a.company.code].some(v => normalizeTR(v).includes(term)));
    $('#ad-count', page).textContent = `${rows.length} hesap`;

    if (!rows.length) {
      list.innerHTML = emptyState('building', accounts.length ? 'Sonuç yok' : 'Henüz kayıtlı şirket yok',
        accounts.length ? 'Aramanıza uyan hesap bulunamadı.' : 'Kullanıcılar kayıt olup şirket bilgilerini girdiğinde burada listelenir.');
      return;
    }

    list.innerHTML = rows.map(a => {
      const c = a.company;
      return `
        <article class="company ${a.isActive ? '' : 'is-suspended'}" data-user="${a.userId}">
          <a class="company-main" ${c ? `href="#/admin/sirket/${c.id}"` : ''}>
            ${companyMark(c || { name: a.username }, 'lg')}
            <span class="company-id">
              <strong>${c ? esc(c.name) : '<em class="cell-muted">Şirket kurulmadı</em>'}</strong>
              <small>${esc(a.username)} · ${esc(a.email)}</small>
              <small class="mono">${c ? esc(c.code) : ''}</small>
            </span>
            <span class="pill ${a.isActive ? 'pill-teslim' : 'pill-off'}">${a.isActive ? 'Aktif' : 'Durduruldu'}</span>
          </a>
          ${c ? `
          <dl class="company-stats">
            <div><dt>Ürün</dt><dd class="num">${formatNum(c.productCount)}</dd></div>
            <div><dt>Depo değeri</dt><dd class="num">${formatTL(c.stockValue)}</dd></div>
            <div><dt>Giriş</dt><dd class="num ok">+${formatNum(c.totalIn)}</dd></div>
            <div><dt>Çıkış</dt><dd class="num danger">−${formatNum(c.totalOut)}</dd></div>
            <div><dt>Kritik</dt><dd class="num ${c.criticalCount ? 'danger' : ''}">${formatNum(c.criticalCount)}</dd></div>
          </dl>` : '<p class="company-empty cell-muted">Kullanıcı eğitimi veya şirket adı adımını henüz tamamlamadı.</p>'}
          <footer class="company-foot">
            <span class="cell-muted">Son giriş: ${timeAgo(a.lastLoginAt)}${c && c.lastActivity ? ' · Son işlem: ' + timeAgo(c.lastActivity) : ''}</span>
            <span class="row-actions">
              <button type="button" class="btn btn-ghost btn-sm" data-act="reset">${Icon.key}Şifre sıfırla</button>
              <button type="button" class="btn btn-ghost btn-sm" data-act="toggle">${a.isActive ? 'Durdur' : 'Aktifleştir'}</button>
            </span>
          </footer>
        </article>`;
    }).join('');
    Motion.stagger($$('.company', list), { step: 35 });
  }

  list.addEventListener('click', async e => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const account = accounts.find(a => a.userId === +btn.closest('.company').dataset.user);
    if (btn.dataset.act === 'reset') adminResetPassword(account, btn);
    if (btn.dataset.act === 'toggle') {
      const next = await adminToggleActive(account, btn);
      if (next !== null) { account.isActive = next; render(); }
    }
  });
  search.addEventListener('input', render);

  async function load() {
    try {
      const res = await api('admin.php?action=overview');
      accounts = res.accounts;
      const t = res.totals;
      $('#ad-tiles', page).innerHTML =
        statTile('Kullanıcı', formatNum(t.users)) +
        statTile('Şirket', formatNum(t.companies)) +
        statTile('Toplam ürün', formatNum(t.products)) +
        statTile('Toplam depo değeri', formatTL(t.stockValue), { sub: 'KDV dahil, tüm şirketler' }) +
        statTile('Son 7 gün hareket', formatNum(t.movements7d)) +
        statTile('Açık kargo', formatNum(t.openShipments));
      Motion.stagger($$('.tile', page), { step: 35 });
      render();
    } catch (err) {
      $('#ad-tiles', page).innerHTML = '';
      list.innerHTML = errorState(err, load);
    }
  }
  load();
}

/* ==========================================================================
   #/admin/sirket/:id
   ========================================================================== */
async function viewAdminCompany(page, params) {
  page.innerHTML = loadingState();
  let data;
  try {
    data = await api('admin.php?action=company&id=' + encodeURIComponent(params.id));
  } catch (err) {
    page.innerHTML = errorState(err, () => viewAdminCompany(page, params));
    return;
  }

  const { company: c, products, movements, shipments } = data;
  const owner = c.owner;
  const limit = c.criticalLimit;
  Layout.setTitle(c.name);

  const value = products.reduce((s, p) => s + grossOf(p) * p.quantity, 0);
  const totalIn = movements.filter(m => m.type === 'giris' || m.type === 'yeni').reduce((s, m) => s + m.quantity, 0);
  const totalOut = movements.filter(m => m.type === 'cikis').reduce((s, m) => s + m.quantity, 0);
  const account = { userId: owner.id, username: owner.username, isActive: owner.isActive };

  page.innerHTML = `
    <a class="link back-link" href="#/admin">${Icon.back}Tüm şirketler</a>
    <section class="welcome">
      ${companyMark(c, 'xl')}
      <div>
        <span class="eyebrow mono">${esc(c.code)}</span>
        <h2 class="display">${esc(c.name)}</h2>
        <p class="cell-muted">${esc(owner.username)} · ${esc(owner.email)} · Kayıt ${formatDate(owner.registeredAt, true)} · Son giriş ${timeAgo(owner.lastLoginAt)}</p>
      </div>
      <div class="welcome-actions">
        <button type="button" class="btn btn-ghost" id="ac-reset">${Icon.key}Şifre sıfırla</button>
        <button type="button" class="btn ${owner.isActive ? 'btn-ghost' : 'btn-primary'}" id="ac-toggle">${owner.isActive ? 'Hesabı durdur' : 'Aktifleştir'}</button>
      </div>
    </section>

    <section class="tiles">
      ${statTile('Ürün çeşidi', formatNum(products.length))}
      ${statTile('Depo değeri', formatTL(value), { sub: 'KDV dahil' })}
      ${statTile('Toplam giriş', '+' + formatNum(totalIn), { tone: 'tile-in' })}
      ${statTile('Toplam çıkış', '−' + formatNum(totalOut), { tone: 'tile-out' })}
    </section>

    <section class="card card-flush">
      <header class="card-head card-head-pad">
        <div class="seg" id="ac-tabs">
          <button type="button" class="seg-btn active" data-seg="stok">Stok (${products.length})</button>
          <button type="button" class="seg-btn" data-seg="hareket">Giriş / çıkış (${movements.length})</button>
          <button type="button" class="seg-btn" data-seg="kargo">Kargo (${shipments.length})</button>
        </div>
      </header>
      <div id="ac-pane"></div>
    </section>`;

  const pane = $('#ac-pane', page);
  const tables = {
    stok: () => products.length ? `
      <div class="table-wrap"><table class="table">
        <thead><tr><th>Kod</th><th>Ürün</th><th>Kategori · Raf</th><th class="num-col">Miktar</th><th class="num-col">Birim fiyat</th><th class="num-col">KDV</th><th class="num-col">Toplam</th><th>Güncelleme</th></tr></thead>
        <tbody>${products.map(p => `
          <tr class="${p.quantity < limit ? 'row-critical' : ''}">
            <td><span class="code-tag mono">${esc(p.code)}</span></td>
            <td class="cell-name"><span class="crit-dot" title="${p.quantity < limit ? 'Kritik stok' : ''}"></span><strong>${esc(p.name)}</strong></td>
            <td class="cell-muted">${esc(p.category)}<br><span class="mono">${esc(p.location)}</span></td>
            <td class="num num-col strong">${formatNum(p.quantity)} <span class="cell-muted">${esc(p.unit)}</span></td>
            <td class="num num-col">${formatTL(p.unitPrice)}</td>
            <td class="num num-col cell-muted">%${p.taxRate}</td>
            <td class="num num-col strong">${formatTL(grossOf(p) * p.quantity)}</td>
            <td class="cell-muted nowrap">${formatDate(p.updatedAt)}</td>
          </tr>`).join('')}</tbody>
      </table></div>` : emptyState('box', 'Ürün yok', 'Bu şirket henüz ürün eklememiş.'),

    hareket: () => movements.length ? `
      <div class="table-wrap"><table class="table">
        <thead><tr><th>Tarih</th><th>Ürün</th><th>Hareket</th><th class="num-col">Miktar</th><th class="num-col">Sonraki stok</th><th>Not</th></tr></thead>
        <tbody>${movements.map(m => {
          const out = m.type === 'cikis' || m.type === 'silme';
          return `<tr>
            <td class="cell-muted nowrap">${formatDate(m.createdAt, true)}</td>
            <td class="cell-name"><strong>${esc(m.name)}</strong><br><span class="mono cell-muted">${esc(m.code)}</span></td>
            <td><span class="pill pill-move-${m.type}">${MOVE_LABEL[m.type]}</span></td>
            <td class="num num-col strong ${out ? 'danger' : 'ok'}">${out ? '−' : '+'}${formatNum(m.quantity)}</td>
            <td class="num num-col">${formatNum(m.balance)}</td>
            <td class="cell-muted">${esc(m.note || '')}</td>
          </tr>`;
        }).join('')}</tbody>
      </table></div>` : emptyState('swap', 'Hareket yok', 'Bu şirketin stok hareketi bulunmuyor.'),

    kargo: () => shipments.length ? `
      <div class="table-wrap"><table class="table">
        <thead><tr><th>Tarih</th><th>Firma</th><th>Takip no</th><th>Yön</th><th>Durum</th><th>Not</th></tr></thead>
        <tbody>${shipments.map(s => `
          <tr>
            <td class="cell-muted nowrap">${formatDate(s.createdAt, true)}</td>
            <td><strong>${esc(s.carrier)}</strong></td>
            <td class="mono">${esc(s.trackingNo)}</td>
            <td>${s.direction === 'gelen' ? 'Gelen' : 'Giden'}</td>
            <td><span class="pill pill-${s.status}">${SHIP_STATUS[s.status]}</span></td>
            <td class="cell-muted">${esc(s.note || '')}</td>
          </tr>`).join('')}</tbody>
      </table></div>` : emptyState('truck', 'Kargo yok', 'Bu şirket kargo kaydı eklememiş.')
  };

  function show(tab) {
    pane.innerHTML = tables[tab]();
    Motion.enter(pane, { distance: 6, response: 0.3 });
  }
  segmented($('#ac-tabs', page), show);
  show('stok');

  $('#ac-reset', page).addEventListener('click', e => adminResetPassword(account, e.currentTarget));
  $('#ac-toggle', page).addEventListener('click', async e => {
    const next = await adminToggleActive(account, e.currentTarget);
    if (next !== null) viewAdminCompany(page, params);
  });
  Motion.stagger($$('.tile', page), { step: 40 });
}

/* ==========================================================================
   #/admin/hesap
   ========================================================================== */
function viewAdminAccount(page) {
  page.innerHTML = `
    <div class="settings">
      <section class="card">
        <header class="card-head"><h3 class="card-title">Yönetici hesabı</h3></header>
        <dl class="facts">
          <div><dt>Kullanıcı adı</dt><dd>${esc(State.user.username)}</dd></div>
          <div><dt>E-posta</dt><dd>${esc(State.user.email)}</dd></div>
          <div><dt>Yetki</dt><dd>Tüm şirketleri görüntüleme, şifre sıfırlama, hesap durdurma</dd></div>
        </dl>
      </section>
      <section class="card">
        <header class="card-head"><h3 class="card-title">Şifre değiştir</h3></header>
        <form class="form" id="apw-form" novalidate>
          ${passwordField('current', 'Mevcut şifre', 'current-password')}
          ${passwordField('next', 'Yeni şifre', 'new-password')}
          <div class="form-error-slot"></div>
          <div class="form-actions"><button class="btn btn-primary" type="submit">Şifreyi güncelle</button></div>
        </form>
      </section>
    </div>`;
  bindReveal(page);

  const form = $('#apw-form', page);
  form.addEventListener('submit', e => {
    e.preventDefault();
    clearFieldErrors(form);
    withBusy(form.querySelector('[type=submit]'), async () => {
      try {
        const res = await api('auth.php?action=password', { method: 'POST', body: formData(form) });
        form.reset();
        showToast(res.message);
      } catch (err) {
        showFieldError(form, err.field, err.message);
      }
    });
  });
}
