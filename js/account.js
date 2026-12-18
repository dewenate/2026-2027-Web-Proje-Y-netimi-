/**
 * AKBABA DEPO - HESABIM SEKMESİ
 * Dosya: js/account.js
 *
 * Kullanıcıya ait her şey tek sayfada: profil fotoğrafı, kimlik bilgileri,
 * şifre değiştirme ve çıkış. Kullanıcı (#/hesap) ve yönetici (#/admin/hesap)
 * aynı görünümü kullanır.
 *
 * Profil fotoğrafı tarayıcıda ortadan kare kırpılıp 512 piksele küçültülür;
 * böylece telefondan çekilen büyük bir fotoğraf da birkaç on KB'a iner.
 */

const AVATAR_SIZE = 512;

function viewAccount(page) {
  const u = State.user;
  const c = State.company;
  const isAdmin = u.role === 'admin';

  page.innerHTML = `
    <div class="account">
      <section class="profile">
        <div class="profile-cover" aria-hidden="true">
          <span class="profile-crate c1"></span><span class="profile-crate c2"></span>
          <span class="profile-crate c3"></span><span class="profile-crate c4"></span>
        </div>
        <div class="profile-body">
          <label class="profile-photo" id="ac-drop" tabindex="0" title="Profil fotoğrafını değiştir">
            <input type="file" id="ac-file" accept="image/png,image/jpeg,image/webp" hidden>
            <span class="profile-avatar" id="ac-avatar">${userAvatar(u, 'xl')}</span>
            <span class="profile-cam" aria-hidden="true">${Icon.camera}</span>
            <span class="sr-only">Profil fotoğrafını değiştir</span>
          </label>
          <div class="profile-id">
            <h2 class="profile-name">${esc(u.username)}</h2>
            <p class="profile-mail">${esc(u.email)}</p>
            <div class="profile-tags">
              <span class="pill ${isAdmin ? 'pill-off' : 'pill-teslim'}">${isAdmin ? 'Yönetici' : 'Şirket sahibi'}</span>
              ${c ? `<span class="profile-company">${companyMark(c, 'xs')}<span>${esc(c.name)}</span></span>` : ''}
            </div>
          </div>
          <div class="profile-actions">
            <button type="button" class="btn btn-primary btn-sm" id="ac-upload">${Icon.camera}<span>${u.avatarUrl ? 'Fotoğrafı değiştir' : 'Fotoğraf yükle'}</span></button>
            <button type="button" class="btn btn-ghost btn-sm" id="ac-remove" ${u.avatarUrl ? '' : 'hidden'}>Kaldır</button>
          </div>
        </div>
        <dl class="profile-stats">
          <div><dt>Üyelik</dt><dd>${u.createdAt ? formatDate(u.createdAt, true) : '—'}</dd></div>
          <div><dt>Son giriş</dt><dd>${u.lastLoginAt ? esc(timeAgo(u.lastLoginAt)) : '—'}</dd></div>
          ${c
            ? `<div><dt>Şirket kodu</dt><dd class="mono">${esc(c.code)}</dd></div>`
            : `<div><dt>Yetki</dt><dd>Tüm şirketler</dd></div>`}
          <div><dt>Oturum</dt><dd><span class="live-dot"></span> Açık</dd></div>
        </dl>
      </section>

      <div class="account-grid">
        <section class="card">
          <header class="card-head"><h3 class="card-title">Şifre değiştir</h3><span class="card-icon">${Icon.lock}</span></header>
          <form class="form" id="ac-pw" novalidate>
            ${passwordField('current', 'Mevcut şifre', 'current-password')}
            ${passwordField('next', 'Yeni şifre', 'new-password')}
            <p class="field-hint">En az 8 karakter, bir harf ve bir rakam.</p>
            <div class="form-error-slot"></div>
            <div class="form-actions"><button class="btn btn-primary" type="submit">Şifreyi güncelle</button></div>
          </form>
        </section>

        <section class="card">
          <header class="card-head"><h3 class="card-title">Kısayollar</h3><span class="card-icon">${Icon.user}</span></header>
          <ul class="account-links">
            ${isAdmin ? `
              <li><a href="#/admin">${Icon.building}<span><strong>Şirketler</strong><small>Hesapları görüntüle, şifre sıfırla, durdur</small></span>${Icon.chevron}</a></li>
            ` : `
              <li><a href="#/ayarlar">${Icon.gear}<span><strong>Şirket ayarları</strong><small>Şirket adı, logo, kritik stok eşiği</small></span>${Icon.chevron}</a></li>
              <li><a href="#/egitim">${Icon.play}<span><strong>Tanıtımı tekrar izle</strong><small>Panelin kısa turu</small></span>${Icon.chevron}</a></li>
              <li><a href="#/rehber">${Icon.book}<span><strong>Kullanım rehberi</strong><small>Adım adım anlatım</small></span>${Icon.chevron}</a></li>
            `}
          </ul>
          <button type="button" class="btn btn-danger-soft account-logout" id="ac-logout">${Icon.logout}<span>Çıkış yap</span></button>
        </section>
      </div>

      <section class="card account-privacy">
        <header class="card-head"><h3 class="card-title">Kişisel verilerim</h3><span class="card-icon">${Icon.shield}</span></header>
        <p class="settings-note">Verilerinizin nasıl işlendiğini <a class="link" href="#/kvkk">KVKK Aydınlatma Metni</a>'nde,
          kullanılan çerezleri <a class="link" href="#/cerez">Çerez Bilgilendirmesi</a>'nde görebilirsiniz.</p>
        ${isAdmin ? '' : `
          <form class="form" id="ac-delete" novalidate>
            <p class="field-hint">Hesabı silmek; kullanıcı bilgilerinizi, profil fotoğrafınızı, şirketinizi, tüm stok kartlarını,
              hareket defterini ve kargo kayıtlarını <strong>kalıcı olarak</strong> siler. Bu işlem geri alınamaz.
              Önce Stok sayfasından "CSV indir" ile kopya almanızı öneririz.</p>
            ${passwordField('password', 'Onay için şifreniz', 'current-password')}
            <div class="form-error-slot"></div>
            <div class="form-actions"><button class="btn btn-danger" type="submit">Hesabımı ve verilerimi sil</button></div>
          </form>`}
      </section>
    </div>`;

  bindReveal(page);
  Motion.stagger([$('.profile', page), ...$$('.card', page)], { step: 60 });

  /* --- Profil fotoğrafı --------------------------------------------------- */
  const drop = $('#ac-drop', page);
  const fileInput = $('#ac-file', page);
  const removeBtn = $('#ac-remove', page);
  const uploadBtn = $('#ac-upload', page);

  function setAvatar(url) {
    State.user.avatarUrl = url;
    $('#ac-avatar', page).innerHTML = userAvatar(State.user, 'xl');
    removeBtn.hidden = !url;
    uploadBtn.lastElementChild.textContent = url ? 'Fotoğrafı değiştir' : 'Fotoğraf yükle';
    Layout.refreshAvatar();
  }

  async function upload(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) {
      showToast('Lütfen bir fotoğraf seçin (PNG, JPG veya WEBP).', { type: 'error' });
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      showToast('Fotoğraf en fazla 15 MB olabilir.', { type: 'error' });
      return;
    }
    drop.classList.add('is-busy');
    try {
      const blob = await squareImage(file, AVATAR_SIZE);
      const fd = new FormData();
      fd.append('avatar', blob, 'avatar.' + blob.type.split('/')[1]);
      const res = await api('avatar.php?action=upload', { method: 'POST', form: fd });
      setAvatar(res.avatarUrl);
      showToast('Profil fotoğrafı güncellendi.');
    } catch (err) {
      showToast(err.message, { type: 'error' });
    } finally {
      drop.classList.remove('is-busy');
      fileInput.value = '';
    }
  }

  fileInput.addEventListener('change', () => upload(fileInput.files[0]));
  uploadBtn.addEventListener('click', () => fileInput.click());
  drop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); } });
  drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('is-over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('is-over'));
  drop.addEventListener('drop', e => {
    e.preventDefault();
    drop.classList.remove('is-over');
    upload(e.dataTransfer.files[0]);
  });

  removeBtn.addEventListener('click', async e => {
    const ok = await confirmSheet({
      title: 'Profil fotoğrafı kaldırılsın mı?',
      message: 'Fotoğraf yerine kullanıcı adınızın baş harfleri görünecek.',
      confirmLabel: 'Kaldır', danger: true, trigger: e.currentTarget
    });
    if (!ok) return;
    try {
      await api('avatar.php?action=remove', { method: 'POST' });
      setAvatar(null);
      showToast('Profil fotoğrafı kaldırıldı.', { type: 'info' });
    } catch (err) {
      showToast(err.message, { type: 'error' });
    }
  });

  /* --- Şifre --------------------------------------------------------------- */
  const pwForm = $('#ac-pw', page);
  pwForm.addEventListener('submit', e => {
    e.preventDefault();
    clearFieldErrors(pwForm);
    withBusy(pwForm.querySelector('[type=submit]'), async () => {
      try {
        const res = await api('auth.php?action=password', { method: 'POST', body: formData(pwForm) });
        pwForm.reset();
        showToast(res.message);
      } catch (err) {
        showFieldError(pwForm, err.field, err.message);
      }
    });
  });

  /* --- Çıkış --------------------------------------------------------------- */
  $('#ac-logout', page).addEventListener('click', () => Layout.logout());

  /* --- Hesabı sil (KVKK silme hakkı) --------------------------------------- */
  const delForm = $('#ac-delete', page);
  if (delForm) {
    delForm.addEventListener('submit', async e => {
      e.preventDefault();
      clearFieldErrors(delForm);
      const { password } = formData(delForm);
      if (!password) return showFieldError(delForm, 'password', 'Onay için şifrenizi yazın.');
      const btn = delForm.querySelector('[type=submit]');
      const ok = await confirmSheet({
        title: 'Hesabınız kalıcı olarak silinsin mi?',
        message: `${c ? `“${c.name}” şirketi ve ` : ''}tüm stok, hareket ve kargo kayıtlarınız silinecek. Bu işlem geri alınamaz.`,
        confirmLabel: 'Kalıcı olarak sil',
        danger: true,
        trigger: btn
      });
      if (!ok) return;
      withBusy(btn, async () => {
        try {
          const res = await api('auth.php?action=delete_account', { method: 'POST', body: { password } });
          applySession(res);
          State.user = null;
          State.company = null;
          Layout.reset();
          Router.go('#/vitrin');
          showToast('Hesabınız ve tüm verileriniz silindi.', { type: 'info' });
        } catch (err) {
          showFieldError(delForm, err.field, err.message);
        }
      });
    });
  }
}

/**
 * Fotoğrafı ortadan kare kırp, size×size'a küçült, WEBP (desteklenmezse JPEG)
 * olarak döndür. Telefon fotoğraflarının yön bilgisi (EXIF) tarayıcıca uygulanır.
 */
async function squareImage(file, size) {
  let source;
  try {
    source = 'createImageBitmap' in window
      ? await createImageBitmap(file, { imageOrientation: 'from-image' })
      : await loadImage(file);
  } catch (e) {
    throw new Error('Bu fotoğraf açılamadı. PNG, JPG veya WEBP deneyin.');
  }
  const sw = source.width;
  const sh = source.height;
  const side = Math.min(sw, sh);
  const out = Math.min(size, side);
  const canvas = document.createElement('canvas');
  canvas.width = out;
  canvas.height = out;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, (sw - side) / 2, (sh - side) / 2, side, side, 0, 0, out, out);
  if (source.close) source.close();

  const toBlob = type => new Promise(resolve => canvas.toBlob(resolve, type, 0.88));
  let blob = await toBlob('image/webp');
  if (!blob || blob.type !== 'image/webp') blob = await toBlob('image/jpeg');
  if (!blob) throw new Error('Fotoğraf hazırlanamadı.');
  return blob;
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('decode')); };
    img.src = url;
  });
}
