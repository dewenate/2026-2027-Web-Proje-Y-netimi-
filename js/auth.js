/**
 * AKBABA DEPO - GİRİŞ VE KAYIT EKRANLARI
 * Dosya: js/auth.js
 *
 * Sol tarafta loş bir depo rafı sahnesi: imlecin gittiği yere doğru
 * bir sarı lamba ışığı süzülür (X ve Y için ayrı yaylar).
 */

const AuthScene = (() => {
  // Lamba konumu sayfalar arasında korunur (giriş ↔ kayıt geçişinde zıplamasın)
  const light = { x: 0.62, y: 0.38 };

  const BAYS = [
    ['1A', 'RAF 02'], ['1B', 'RAF 07'], ['1C', 'RAF 09'], ['2A', 'RAF 04'], ['2B', 'RAF 11'], ['2C', 'RAF 03'],
    ['3A', 'RAF 08'], ['3B', 'RAF 15'], ['3C', 'RAF 01'], ['4A', 'RAF 06'], ['4D', 'RAF 02'], ['4C', 'RAF 12'],
    ['5A', 'RAF 01'], ['5B', 'RAF 05'], ['5C', 'RAF 10'], ['6A', 'RAF 14'], ['6B', 'RAF 03'], ['6C', 'RAF 09'],
    ['7A', 'RAF 13'], ['7B', 'RAF 02'], ['7C', 'RAF 06'], ['8A', 'RAF 04'], ['8B', 'RAF 08'], ['8C', 'RAF 16']
  ];

  /** Her raf gözüne sabit ama düzensiz görünen koliler yerleştir */
  function boxesFor(i) {
    const seed = (i * 9301 + 49297) % 233280;
    const count = 1 + (seed % 3);
    let html = '';
    for (let b = 0; b < count; b++) {
      const h = 34 + ((seed >> (b + 2)) % 5) * 9;
      const w = 22 + ((seed >> (b + 4)) % 4) * 8;
      const tone = (seed >> b) % 3;
      html += `<span class="crate crate-${tone}" style="height:${h}%;width:${w}%"></span>`;
    }
    return html;
  }

  function render() {
    return `
      <div class="scene" id="auth-scene" aria-hidden="true">
        <div class="rack">
          ${BAYS.map(([aisle, shelf], i) => `
            <div class="bay">
              <div class="bay-goods">${boxesFor(i)}</div>
              <span class="bay-label mono">${aisle} · ${shelf}</span>
            </div>`).join('')}
        </div>
        <div class="scene-light"></div>
        <div class="scene-grain"></div>
      </div>`;
  }

  function attach(root) {
    const scene = $('#auth-scene', root);
    if (!scene) return;
    const apply = () => {
      scene.style.setProperty('--lx', (light.x * 100).toFixed(2) + '%');
      scene.style.setProperty('--ly', (light.y * 100).toFixed(2) + '%');
    };
    // 2B hareket = iki bağımsız yay (X ve Y farklı hızlarda olabilir)
    const sx = Motion.spring(light.x, { response: 0.9, damping: 1, restDelta: 0.0005 }, v => { light.x = v; apply(); });
    const sy = Motion.spring(light.y, { response: 0.9, damping: 1, restDelta: 0.0005 }, v => { light.y = v; apply(); });
    apply();

    const host = scene.parentElement;
    host.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = scene.getBoundingClientRect();
      sx.set(Math.min(1.1, Math.max(-0.1, (e.clientX - r.left) / r.width)));
      sy.set(Math.min(1.1, Math.max(-0.1, (e.clientY - r.top) / r.height)));
    });
  }

  return { render, attach };
})();

/** Ortak ekran kabuğu: sahne + form kartı */
function authFrame(inner) {
  return `
    <div class="auth">
      ${AuthScene.render()}
      <div class="auth-copy">
        <span class="eyebrow">Akbaba Depo · Perakende Depo Bilgi Sistemi</span>
        <p class="auth-headline">Her ürün kendi rafında.<br>Her hareket kayıt altında.</p>
        <p class="auth-sub">Stok, giriş-çıkış defteri, kargo ve KDV hesabı tek panelde. Şirketinizin kayıtlarını diğer kullanıcılar göremez.</p>
      </div>
      <div class="auth-side">
        <div class="auth-card" id="auth-card">${inner}</div>
        <p class="auth-sign">
          ${vendorLogo()}
          <span><strong>${esc(APP.vendor)}</strong> katkılarıyla · v${esc(APP.version)} · <a href="#/kvkk">KVKK</a> · <a href="#/cerez">Çerezler</a> · <a href="#/kosullar">Koşullar</a></span>
        </p>
      </div>
    </div>`;
}

function passwordField(name, label, autocomplete) {
  return `
    <div class="field">
      <label class="field-label" for="f-${name}">${label}</label>
      <div class="input-wrap">
        <input class="input" id="f-${name}" name="${name}" type="password" autocomplete="${autocomplete}" required>
        <button type="button" class="input-addon" data-reveal="f-${name}" aria-label="Şifreyi göster">Göster</button>
      </div>
    </div>`;
}

function bindReveal(root) {
  $$('[data-reveal]', root).forEach(btn => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.dataset.reveal);
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.textContent = show ? 'Gizle' : 'Göster';
      btn.setAttribute('aria-label', show ? 'Şifreyi gizle' : 'Şifreyi göster');
    });
  });
}

/** Giriş başarılı → kişinin rolüne ve kurulum durumuna göre doğru sayfaya */
function afterAuth(data) {
  applySession(data);
  Layout.reset();
  const u = State.user;
  if (u.role === 'admin') Router.go('#/admin');
  else if (!u.tutorialDone) Router.go('#/egitim');
  else if (!State.company) Router.go('#/sirket-kurulum');
  else Router.go('#/panel');
}

/* ==========================================================================
   #/vitrin — Ana site (tanıtım). Herkese açık; yönetici panelindeki
   "Ana siteye dön" düğmesi buraya gelir.
   ========================================================================== */
function viewShowcase(page) {
  const u = State.user;
  const home = !u ? null : u.role === 'admin' ? '#/admin' : '#/panel';
  const features = [
    ['box', 'Stok', 'Ürün kodu, raf, birim ve fiyatla eksiksiz stok kartları; kritik stok uyarısı.'],
    ['swap', 'Giriş / çıkış defteri', 'Her hareket kim, ne zaman, kaç adet bilgisiyle kayıt altında.'],
    ['truck', 'Kargo takibi', 'Gelen ve giden gönderilerin durumunu tek listede izleyin.'],
    ['percent', 'KDV hesabı', 'Vergili / vergisiz fiyatları anında hesaplayın.']
  ];
  page.innerHTML = authFrame(`
    <span class="eyebrow eyebrow-brand">${vendorLogo('md')}${esc(APP.credit)}</span>
    <h1 class="auth-title">${esc(APP.name)}</h1>
    <p class="auth-lead">Perakende ve depo işletmeleri için stok, hareket, kargo ve KDV yönetimi tek panelde.</p>
    <ul class="showcase-list">
      ${features.map(([icon, title, text]) => `
        <li>
          <span class="contrib-icon">${Icon[icon]}</span>
          <span><strong>${title}</strong><small>${text}</small></span>
        </li>`).join('')}
    </ul>
    <div class="showcase-actions">
      ${home
        ? `<a class="btn btn-primary btn-block" href="${home}">${u.role === 'admin' ? 'Yönetim paneline dön' : 'Panele git'}</a>`
        : `<a class="btn btn-primary btn-block" href="#/giris">Giriş yap</a>
           <a class="btn btn-ghost btn-block" href="#/kayit">Kayıt ol</a>`}
    </div>`);
  AuthScene.attach(page);
}

/* ==========================================================================
   Giriş
   ========================================================================== */
function viewLogin(page) {
  page.innerHTML = authFrame(`
    <h1 class="auth-title">Giriş yap</h1>
    <p class="auth-lead">Kayıt olurken kullandığınız kullanıcı adı ya da e-posta ile.</p>
    <form class="form" id="login-form" novalidate>
      <div class="field">
        <label class="field-label" for="f-identifier">Kullanıcı adı veya e-posta</label>
        <input class="input" id="f-identifier" name="identifier" autocomplete="username" required autofocus>
      </div>
      ${passwordField('password', 'Şifre', 'current-password')}
      <div class="form-error-slot"></div>
      <button class="btn btn-primary btn-block" type="submit">Giriş yap</button>
    </form>
    <p class="auth-switch">Hesabınız yok mu? <a href="#/kayit">Kayıt olun</a></p>`);

  AuthScene.attach(page);
  bindReveal(page);
  Motion.enter($('#auth-card', page), { distance: 14 });

  const form = $('#login-form', page);
  form.addEventListener('submit', e => {
    e.preventDefault();
    clearFieldErrors(form);
    const data = formData(form);
    if (!data.identifier) return showFieldError(form, 'identifier', 'Kullanıcı adınızı veya e-postanızı yazın.');
    if (!data.password) return showFieldError(form, 'password', 'Şifrenizi yazın.');

    withBusy(form.querySelector('[type=submit]'), async () => {
      try {
        const res = await api('auth.php?action=login', { method: 'POST', body: data });
        afterAuth(res);
        showToast(res.user.role === 'admin' ? 'Yönetici paneline hoş geldiniz.' : `Hoş geldiniz, ${res.user.username}.`);
      } catch (err) {
        showFieldError(form, null, err.message);
        $('#f-password', form).select();
      }
    });
  });
}

/* ==========================================================================
   Kayıt
   ========================================================================== */
function viewRegister(page) {
  page.innerHTML = authFrame(`
    <h1 class="auth-title">Hesap oluştur</h1>
    <p class="auth-lead">Birkaç saniye sürer. Ardından kısa bir tanıtım ve şirket bilgileriniz gelecek.</p>
    <form class="form" id="register-form" novalidate>
      <div class="field">
        <label class="field-label" for="f-email">E-posta</label>
        <input class="input" id="f-email" name="email" type="email" autocomplete="email" required autofocus>
      </div>
      <div class="field">
        <label class="field-label" for="f-username">Kullanıcı adı</label>
        <input class="input" id="f-username" name="username" autocomplete="username" minlength="3" maxlength="32" required>
        <p class="field-hint">Harf, rakam, nokta ve alt çizgi. Girişte e-posta yerine de kullanabilirsiniz.</p>
      </div>
      ${passwordField('password', 'Şifre', 'new-password')}
      <ul class="pw-rules" id="pw-rules">
        <li data-rule="len">En az 8 karakter</li>
        <li data-rule="letter">Bir harf</li>
        <li data-rule="digit">Bir rakam</li>
      </ul>
      ${passwordField('password2', 'Şifre (tekrar)', 'new-password')}
      <div class="field">
        <label class="legal-check">
          <input type="checkbox" name="terms" id="f-terms" required>
          <span><a href="#/kosullar" target="_blank" rel="noopener">Kullanım Koşulları</a>'nı okudum ve kabul ediyorum.</span>
        </label>
      </div>
      <p class="field-hint legal-note">Kişisel verileriniz <a href="#/kvkk" target="_blank" rel="noopener">KVKK Aydınlatma Metni</a> kapsamında, hesabınızı yönetmek ve güvenliğini sağlamak için işlenir.</p>
      <div class="form-error-slot"></div>
      <button class="btn btn-primary btn-block" type="submit">Kayıt ol</button>
    </form>
    <p class="auth-switch">Zaten hesabınız var mı? <a href="#/giris">Giriş yapın</a></p>`);

  AuthScene.attach(page);
  bindReveal(page);
  Motion.enter($('#auth-card', page), { distance: 14 });

  const form = $('#register-form', page);
  const pw = $('#f-password', form);
  const rules = {
    len: v => v.length >= 8,
    letter: v => /[A-Za-zÇĞİÖŞÜçğıöşü]/.test(v),
    digit: v => /\d/.test(v)
  };
  // Şifre kuralları yazarken anında işaretlenir (gönderince değil)
  pw.addEventListener('input', () => {
    $$('#pw-rules li', page).forEach(li => li.classList.toggle('ok', rules[li.dataset.rule](pw.value)));
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    clearFieldErrors(form);
    const data = formData(form);
    if (!/^\S+@\S+\.\S+$/.test(data.email)) return showFieldError(form, 'email', 'Geçerli bir e-posta yazın.');
    if (!/^[A-Za-z0-9_.]{3,32}$/.test(data.username)) return showFieldError(form, 'username', '3-32 karakter; harf, rakam, nokta veya alt çizgi.');
    if (!Object.values(rules).every(r => r(data.password))) return showFieldError(form, 'password', 'Şifre kurallarını tamamlayın.');
    if (data.password !== data.password2) return showFieldError(form, 'password2', 'Şifreler aynı değil.');
    if (!$('#f-terms', form).checked) return showFieldError(form, 'terms', 'Devam etmek için Kullanım Koşulları\'nı kabul edin.');

    withBusy(form.querySelector('[type=submit]'), async () => {
      try {
        const res = await api('auth.php?action=register', {
          method: 'POST',
          body: { email: data.email, username: data.username, password: data.password, terms: true }
        });
        afterAuth(res);
        showToast('Hesabınız oluşturuldu.');
      } catch (err) {
        showFieldError(form, err.field, err.message);
      }
    });
  });
}
