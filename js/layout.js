/**
 * AKBABA DEPO - SAYFA DÜZENİ VE SAĞ PANEL (DOCK)
 * Dosya: js/layout.js
 *
 * İki düzen var:
 *   screen → tam ekran (giriş, kayıt, eğitim, şirket kurulumu)
 *   shell  → uygulama: üst çubuk + sayfa + sağda menü paneli
 *
 * Sağ panel: fare üzerine gelince yay ile açılır, ayrılınca aynı yoldan
 * sağa kapanır. Dokunmatik ekranda parmakla sürüklenir; bırakınca hızına
 * göre (momentum) açık ya da kapalı konuma oturur.
 */

const NAV = {
  user: [
    { href: '#/panel', label: 'Genel Bakış', icon: 'panel' },
    { href: '#/stok', label: 'Stok', icon: 'box' },
    { href: '#/hareketler', label: 'Giriş / Çıkış', icon: 'swap' },
    { href: '#/kargo', label: 'Kargo Takibi', icon: 'truck' },
    { href: '#/kdv', label: 'KDV Hesabı', icon: 'percent' },
    { href: '#/rehber', label: 'Kullanım Rehberi', icon: 'book' },
    { href: '#/ayarlar', label: 'Şirket Ayarları', icon: 'gear' }
  ],
  admin: [
    { href: '#/admin', label: 'Şirketler', icon: 'building' },
    { href: '#/admin/hesap', label: 'Yönetici Hesabı', icon: 'key' }
  ]
};

const Layout = (() => {
  let shellBuilt = false;
  let shellRole = null;
  let dock = null;

  /* ------------------------------------------------------------------------
     Uygulama iskeleti
     ---------------------------------------------------------------------- */
  function buildShell() {
    const role = State.user.role;
    const shell = $('#shell');
    const items = NAV[role === 'admin' ? 'admin' : 'user'];

    const brand = role === 'admin'
      ? `<span class="mark mark-md mark-admin">${Icon.shield}</span>
         <span class="dock-label"><strong>Yönetim</strong><small>Akbaba Depo</small></span>`
      : `${companyMark(State.company)}
         <span class="dock-label"><strong>${esc(State.company ? State.company.name : '')}</strong><small class="mono">${esc(State.company ? State.company.code : '')}</small></span>`;

    const company = State.company;
    shell.innerHTML = `
      <header class="topbar">
        <div class="topbar-brand">
          ${role === 'admin' ? `<span class="mark mark-md mark-admin">${Icon.shield}</span>` : companyMark(company)}
          <div class="topbar-where">
            <span class="topbar-crumb">
              <span>${role === 'admin' ? 'Yönetim paneli' : esc(company ? company.name : '')}</span>
              ${role === 'admin' ? '' : `<span class="topbar-code mono">${esc(company ? company.code : '')}</span>`}
            </span>
            <h1 class="topbar-title" id="page-title"></h1>
          </div>
        </div>
        <div class="topbar-meta">
          <span class="chip chip-live" title="Sunucu bağlantısı"><span class="live-dot"></span>Canlı</span>
          <span class="chip mono num" id="topbar-clock"></span>
          <span class="chip chip-vendor" title="${esc(APP.vendor)} tarafından geliştirildi">
            <span class="vendor-mark">AS</span>${esc(APP.vendor)}
          </span>
        </div>
        <button type="button" class="icon-btn dock-toggle" id="dock-toggle" aria-label="Menüyü aç" aria-controls="dock">${Icon.panel}</button>
      </header>

      <main class="view" id="view" tabindex="-1"></main>

      ${siteFooter(role)}

      <div class="dock-scrim" id="dock-scrim"></div>
      <div class="dock-edge" id="dock-edge" aria-hidden="true"></div>
      <nav class="dock" id="dock" aria-label="Ana menü">
        <div class="dock-panel" id="dock-panel">
          <div class="dock-brand">${brand}</div>
          <ul class="dock-list">
            ${items.map(i => `
              <li>
                <a class="dock-link" href="${i.href}" data-nav="${i.href}">
                  <span class="dock-icon">${Icon[i.icon]}</span>
                  <span class="dock-label">${esc(i.label)}</span>
                </a>
              </li>`).join('')}
          </ul>
          <div class="dock-foot">
            <div class="dock-user">
              <span class="dock-avatar">${esc(initials(State.user.username))}</span>
              <span class="dock-label"><strong>${esc(State.user.username)}</strong><small>${esc(State.user.email)}</small></span>
            </div>
            <button type="button" class="dock-link dock-logout" id="btn-logout">
              <span class="dock-icon">${Icon.logout}</span>
              <span class="dock-label">Çıkış yap</span>
            </button>
          </div>
        </div>
      </nav>`;

    $('#btn-logout').addEventListener('click', logout);
    $('#to-top').addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: Motion.prefersReducedMotion() ? 'auto' : 'smooth' });
    });
    startClock();
    dock = createDock();
    shellBuilt = true;
    shellRole = role;
  }

  /** Üst banttaki saat: dakikada bir güncellenir (sayılar sabit genişlikte, yazı kaymaz) */
  let clockTimer = null;
  function startClock() {
    clearInterval(clockTimer);
    const tick = () => {
      const el = document.getElementById('topbar-clock');
      if (!el) return clearInterval(clockTimer);
      el.textContent = new Date().toLocaleString('tr-TR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    };
    tick();
    clockTimer = setInterval(tick, 15000);
  }

  /** Alt bilgi: Akbaba Software katkıları, künye, yasal not */
  function siteFooter(role) {
    const links = role === 'admin'
      ? [['#/admin', 'Şirketler'], ['#/admin/hesap', 'Yönetici hesabı']]
      : [['#/rehber', 'Kullanım rehberi'], ['#/egitim', 'Tanıtımı tekrar izle'], ['#/ayarlar', 'Şirket ayarları']];
    const company = State.company;
    return `
      <footer class="site-footer">
        <div class="footer-beam" aria-hidden="true"></div>
        <div class="footer-inner">
          <section class="footer-brand">
            <div class="footer-logo">
              <span class="vendor-mark vendor-mark-lg">AS</span>
              <div>
                <strong>${esc(APP.vendor)}</strong>
                <small>${esc(APP.name)} · perakende ve depo bilgi sistemi</small>
              </div>
            </div>
            <p>Bu panel, Akbaba Software'in depo uygulaması temel alınarak tasarlandı ve geliştirildi. Stoktan kargoya, vergiden güvenliğe kadar her modül ekibimizin elinden çıktı.</p>
            <nav class="footer-links" aria-label="Alt menü">
              ${links.map(([href, label]) => `<a href="${href}">${esc(label)}</a>`).join('')}
            </nav>
          </section>

          <section class="footer-contrib">
            <h2 class="footer-title">Akbaba Software katkıları</h2>
            <ul>
              ${VENDOR_CONTRIBUTIONS.map(c => `
                <li>
                  <span class="contrib-icon">${Icon[c.icon]}</span>
                  <span><strong>${esc(c.title)}</strong><small>${esc(c.text)}</small></span>
                </li>`).join('')}
            </ul>
          </section>

          <section class="footer-facts">
            <h2 class="footer-title">Künye</h2>
            <dl>
              <div><dt>Geliştirici</dt><dd>${esc(APP.vendor)}</dd></div>
              <div><dt>Sürüm</dt><dd class="mono">v${esc(APP.version)}</dd></div>
              <div><dt>Ders</dt><dd>${esc(APP.course)}</dd></div>
              ${role === 'admin'
                ? `<div><dt>Oturum</dt><dd>Yönetici</dd></div>`
                : `<div><dt>Şirket kodu</dt><dd class="mono">${esc(company ? company.code : '—')}</dd></div>`}
            </dl>
          </section>
        </div>

        <div class="footer-bottom">
          <span>© ${APP.year} ${esc(APP.vendor)}. Tüm hakları saklıdır.</span>
          <span>6698 sayılı KVKK ve 5846 sayılı FSEK kapsamında verileriniz yalnızca size görünür.</span>
          <button type="button" class="footer-top" id="to-top">Başa dön ↑</button>
        </div>
      </footer>`;
  }

  async function logout() {
    try {
      const data = await api('auth.php?action=logout', { method: 'POST' });
      applySession(data);
    } catch (e) { /* oturum zaten kapalı olabilir */ }
    State.user = null;
    State.company = null;
    reset();
    Router.go('#/giris');
    showToast('Güvenli şekilde çıkış yapıldı.', { type: 'info' });
  }

  /** Şirket adı / logosu değişince iskeleti yeniden çiz */
  function reset() {
    shellBuilt = false;
    shellRole = null;
    if (dock) dock.destroy();
    dock = null;
    $('#shell').innerHTML = '';
  }

  /* ------------------------------------------------------------------------
     Sağ panel (dock) davranışı
     ---------------------------------------------------------------------- */
  function createDock() {
    const nav = $('#dock');
    const panel = $('#dock-panel');
    const scrim = $('#dock-scrim');
    const edge = $('#dock-edge');
    const toggle = $('#dock-toggle');
    const mobileQuery = window.matchMedia('(max-width: 760px), (pointer: coarse)');

    const PANEL_W = 272;
    const RAIL_W = 68;
    let closedX = 0;
    let closeTimer = null;
    let dragging = null;

    function measure() {
      // Masaüstünde ikon şeridi görünür kalır; mobilde panel tamamen gizlenir
      closedX = mobileQuery.matches ? PANEL_W + 16 : PANEL_W - RAIL_W;
    }
    measure();

    const spring = Motion.spring(closedX, { response: 0.32, damping: 1 }, x => {
      panel.style.transform = `translate3d(${x}px,0,0)`;
      const open = 1 - Math.min(1, Math.max(0, x / closedX));
      nav.style.setProperty('--open', open.toFixed(3));
      scrim.style.opacity = mobileQuery.matches ? String(open) : '0';
      scrim.style.pointerEvents = mobileQuery.matches && open > 0.5 ? 'auto' : 'none';
    });
    spring.jump(closedX);

    const isOpen = () => spring.target === 0;
    function open(opts = {}) {
      clearTimeout(closeTimer);
      nav.classList.add('is-open');
      toggle.setAttribute('aria-expanded', 'true');
      spring.set(0, opts);
    }
    function close(opts = {}) {
      clearTimeout(closeTimer);
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      spring.set(closedX, opts);
    }

    // Fare: üzerine gelince anında aç, çıkınca kısa bir tolerans sonra kapat
    nav.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !mobileQuery.matches) open(); });
    nav.addEventListener('pointerleave', e => {
      if (e.pointerType === 'mouse' && !mobileQuery.matches) closeTimer = setTimeout(close, 120);
    });
    // Klavye: Tab ile panele gelince açılır
    nav.addEventListener('focusin', () => open());
    nav.addEventListener('focusout', e => { if (!nav.contains(e.relatedTarget)) close(); });

    toggle.addEventListener('click', () => (isOpen() ? close() : open()));
    scrim.addEventListener('click', () => close());
    nav.addEventListener('click', e => {
      if (e.target.closest('a.dock-link') && mobileQuery.matches) close();
    });

    // Dokunmatik sürükleme (panelden veya sağ kenardan)
    function onDown(e) {
      if (e.pointerType === 'mouse') return;
      dragging = {
        id: e.pointerId,
        startX: e.clientX,
        startOffset: spring.value,
        decided: false,
        tracker: Motion.velocityTracker()
      };
      dragging.tracker.add(e.clientX);
    }
    function onMove(e) {
      if (!dragging || e.pointerId !== dragging.id) return;
      const dx = e.clientX - dragging.startX;
      if (!dragging.decided) {
        if (Math.abs(dx) < 10) return;          // küçük titremeleri yok say (histerezis)
        dragging.decided = true;
        e.target.setPointerCapture && e.target.setPointerCapture(e.pointerId);
      }
      dragging.tracker.add(e.clientX);
      let x = dragging.startOffset + dx;
      if (x < 0) x = -Motion.rubberband(-x, PANEL_W);                 // açık uçta direnç
      if (x > closedX) x = closedX + Motion.rubberband(x - closedX, PANEL_W);
      spring.jump(x);                                                   // parmakla 1:1
    }
    function onUp(e) {
      if (!dragging || e.pointerId !== dragging.id) return;
      const wasDrag = dragging.decided;
      const v = dragging.tracker.velocity();
      dragging = null;
      if (!wasDrag) return;
      const projected = spring.value + Motion.project(v);
      const target = projected < closedX / 2 ? 0 : closedX;
      // Momentumlu hareket → hafif sekme, bırakma hızı devralınır
      if (target === 0) open({ velocity: v, damping: 0.85 });
      else close({ velocity: v, damping: 0.85 });
    }
    [panel, edge].forEach(el => {
      el.addEventListener('pointerdown', onDown);
      el.addEventListener('pointermove', onMove);
      el.addEventListener('pointerup', onUp);
      el.addEventListener('pointercancel', onUp);
    });

    function onResize() {
      const wasOpen = isOpen();
      measure();
      spring.jump(wasOpen ? 0 : closedX);
    }
    mobileQuery.addEventListener('change', onResize);

    return {
      setActive(hash) {
        $$('.dock-link[data-nav]', nav).forEach(a => {
          const active = hash === a.dataset.nav || (a.dataset.nav !== '#/admin' && hash.startsWith(a.dataset.nav + '/')) ||
            (a.dataset.nav === '#/admin' && hash.startsWith('#/admin/sirket'));
          a.classList.toggle('active', active);
          if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
        });
      },
      close,
      destroy() { mobileQuery.removeEventListener('change', onResize); }
    };
  }

  /* ------------------------------------------------------------------------
     Sayfa yerleştirme
     ---------------------------------------------------------------------- */
  async function mount(route, params) {
    const meta = route.meta;
    const screen = $('#screen');
    const shell = $('#shell');
    const page = document.createElement('div');
    page.className = 'page';

    if (meta.layout === 'screen') {
      shell.hidden = true;
      screen.hidden = false;
      screen.replaceChildren(page);
      document.title = (meta.title ? meta.title + ' · ' : '') + 'Akbaba Depo';
      await route.view(page, params);
      return;
    }

    screen.hidden = true;
    screen.replaceChildren();
    if (!shellBuilt || shellRole !== State.user.role) {
      reset();
      buildShell();
    }
    shell.hidden = false;

    const view = $('#view');
    view.replaceChildren(page);
    view.scrollTop = 0;
    window.scrollTo(0, 0);
    $('#page-title').textContent = meta.title || '';
    document.title = (meta.title ? meta.title + ' · ' : '') + 'Akbaba Depo';
    dock.setActive(location.hash);

    Motion.enter(page, { distance: 10, response: 0.4 });
    await route.view(page, params);
  }

  return { mount, reset, setTitle: t => { const el = $('#page-title'); if (el) el.textContent = t; } };
})();
