/**
 * AKBABA DEPO - İLK GİRİŞ: EĞİTİM VE ŞİRKET KURULUMU
 * Dosya: js/onboarding.js
 *
 * Eğitim: kaydırılabilir kartlar. İsteyen "Sesli dinle" ile Türkçe seslendirme
 * açar (tarayıcının kendi konuşma motoru), isteyen "Atla" ile geçer.
 */

const TUTORIAL = [
  {
    icon: 'panel',
    title: 'Hoş geldiniz',
    text: 'Akbaba Depo; stoklarınızı, giriş çıkış hareketlerinizi ve kargolarınızı tek panelde tutar. Kısa bir turla nerede ne olduğunu gösterelim. İsterseniz sağ üstten atlayabilirsiniz.'
  },
  {
    icon: 'chevron',
    title: 'Menü sağda',
    text: 'Bütün sayfalar ekranın sağındaki panelde. Fareyi sağ kenardaki ikonların üzerine getirin, panel açılır; gitmek istediğiniz bölümü seçin. Telefonda sağ üstteki düğmeye dokunun ya da paneli parmağınızla çekin.',
    demo: 'dock'
  },
  {
    icon: 'box',
    title: 'Stok',
    text: 'Ürünlerinizi kodu, rafı, birimi ve vergisiz fiyatıyla ekleyin. Satırdaki artı ve eksi düğmeleriyle stok giriş çıkışı yapın. Belirlediğiniz eşiğin altına düşen ürünler kırmızı uyarı alır.'
  },
  {
    icon: 'swap',
    title: 'Giriş ve çıkış defteri',
    text: 'Stokta yapılan her değişiklik tarihiyle birlikte deftere yazılır. Ne zaman ne kadar girdi, ne kadar çıktı; hepsini buradan süzüp görebilirsiniz.'
  },
  {
    icon: 'truck',
    title: 'Kargo takibi',
    text: 'Gönderdiğiniz ve beklediğiniz kargoların takip numaralarını dokuz ulusal kargo firması için tek listede saklayın; hazırlanıyor, yolda ve teslim durumlarını işaretleyin.'
  },
  {
    icon: 'percent',
    title: 'KDV hesabı ve rehber',
    text: 'KDV hesabı sayfası vergisiz fiyattan vergili fiyatı anında hesaplar. Kullanım rehberinde tüm modüllerin açıklaması ve ekran görüntüleri var; bu turu oradan tekrar açabilirsiniz.'
  },
  {
    icon: 'lock',
    title: 'Verileriniz size özel',
    text: 'Girdiğiniz her kayıt yalnızca sizin hesabınızda görünür. Şifreniz geri çözülemeyen bir yöntemle saklanır. Şimdi şirket adınızı ve logonuzu ekleyerek panelinizi kişiselleştirelim.'
  }
];

function viewTutorial(page) {
  const total = TUTORIAL.length;
  page.innerHTML = `
    <div class="onboard">
      <header class="onboard-head">
        <span class="eyebrow">Tanıtım · <span id="tut-count">1 / ${total}</span></span>
        <div class="onboard-head-actions">
          ${'speechSynthesis' in window ? `<button type="button" class="btn btn-ghost btn-sm" id="tut-listen">${Icon.speaker}<span>Sesli dinle</span></button>` : ''}
          <button type="button" class="btn btn-ghost btn-sm" id="tut-skip">Atla</button>
        </div>
      </header>

      <div class="carousel" id="tut-carousel">
        <div class="carousel-track" id="tut-track">
          ${TUTORIAL.map((s, i) => `
            <article class="slide" aria-roledescription="slayt" aria-label="${i + 1} / ${total}">
              <div class="slide-art ${s.demo === 'dock' ? 'slide-art-dock' : ''}">
                ${s.demo === 'dock' ? `
                  <div class="mini-screen">
                    <div class="mini-page"><i></i><i></i><i></i></div>
                    <div class="mini-dock"><b></b><b></b><b></b><b></b><b></b></div>
                    <span class="mini-cursor"></span>
                  </div>` : `<span class="slide-icon">${Icon[s.icon]}</span>`}
              </div>
              <h2 class="slide-title">${esc(s.title)}</h2>
              <p class="slide-text">${esc(s.text)}</p>
            </article>`).join('')}
        </div>
      </div>

      <footer class="onboard-foot">
        <button type="button" class="btn btn-ghost" id="tut-prev">Geri</button>
        <div class="dots" id="tut-dots">${TUTORIAL.map((_, i) => `<button type="button" class="dot" data-dot="${i}" aria-label="${i + 1}. adım"></button>`).join('')}</div>
        <button type="button" class="btn btn-primary" id="tut-next">İleri</button>
      </footer>
    </div>`;

  const carousel = $('#tut-carousel', page);
  const track = $('#tut-track', page);
  const slides = $$('.slide', page);
  const btnPrev = $('#tut-prev', page);
  const btnNext = $('#tut-next', page);
  const btnListen = $('#tut-listen', page);
  const count = $('#tut-count', page);
  let index = 0;
  let width = carousel.clientWidth;
  let listening = false;

  const spring = Motion.spring(0, { response: 0.42, damping: 1 }, x => {
    track.style.transform = `translate3d(${x}px,0,0)`;
    // Ortadaki kart net, kenara kayanlar hafifçe soluklaşır
    slides.forEach((s, i) => {
      const d = Math.min(1, Math.abs(x + i * width) / width);
      s.style.opacity = String(1 - d * 0.6);
    });
  });

  function update() {
    count.textContent = `${index + 1} / ${total}`;
    btnPrev.disabled = index === 0;
    btnNext.textContent = index === total - 1 ? 'Şirketimi tanımla' : 'İleri';
    $$('.dot', page).forEach((d, i) => d.classList.toggle('active', i === index));
    slides.forEach((s, i) => s.setAttribute('aria-hidden', String(i !== index)));
  }

  function goTo(i, opts = {}) {
    index = Math.max(0, Math.min(total - 1, i));
    spring.set(-index * width, opts);
    update();
    if (listening) speak(index);
  }

  async function finish() {
    stopSpeaking();
    try {
      const data = await api('auth.php?action=tutorial', { method: 'POST', body: { done: 1 } });
      applySession(data);
    } catch (e) {
      showToast(e.message, { type: 'error' });
      return;
    }
    Router.go(State.company ? '#/panel' : '#/sirket-kurulum');
  }

  btnPrev.addEventListener('click', () => goTo(index - 1));
  btnNext.addEventListener('click', () => (index === total - 1 ? finish() : goTo(index + 1)));
  $('#tut-skip', page).addEventListener('click', finish);
  $$('.dot', page).forEach(d => d.addEventListener('click', () => goTo(+d.dataset.dot)));

  function onKey(e) {
    if (!page.isConnected) { document.removeEventListener('keydown', onKey); stopSpeaking(); return; }
    if (e.key === 'ArrowRight') goTo(index + 1);
    if (e.key === 'ArrowLeft') goTo(index - 1);
  }
  document.addEventListener('keydown', onKey);

  // Parmak / fare ile sürükleme: 1:1 takip, uçlarda lastik direnç, bırakınca momentum
  let drag = null;
  carousel.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    drag = { id: e.pointerId, startX: e.clientX, startY: e.clientY, origin: spring.value, decided: false, tracker: Motion.velocityTracker() };
    drag.tracker.add(e.clientX);
  });
  carousel.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.startX;
    if (!drag.decided) {
      if (Math.abs(dx) < 10) return;
      if (Math.abs(e.clientY - drag.startY) > Math.abs(dx)) { drag = null; return; } // dikey kaydırma kazandı
      drag.decided = true;
      carousel.setPointerCapture(e.pointerId);
      carousel.classList.add('dragging');
    }
    drag.tracker.add(e.clientX);
    const min = -(total - 1) * width;
    let x = drag.origin + dx;
    if (x > 0) x = Motion.rubberband(x, width);
    if (x < min) x = min - Motion.rubberband(min - x, width);
    spring.jump(x);
  });
  const endDrag = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const decided = drag.decided;
    const v = drag.tracker.velocity();
    drag = null;
    carousel.classList.remove('dragging');
    if (!decided) return;
    const projected = spring.value + Motion.project(v, 0.99);
    const target = Math.round(-projected / width);
    // Tek fiske en fazla bir kart ilerletir
    goTo(Math.max(index - 1, Math.min(index + 1, target)), { velocity: v });
  };
  carousel.addEventListener('pointerup', endDrag);
  carousel.addEventListener('pointercancel', endDrag);

  const ro = new ResizeObserver(() => {
    if (!page.isConnected) { ro.disconnect(); return; }
    width = carousel.clientWidth;
    spring.jump(-index * width);
  });
  ro.observe(carousel);

  /* Sesli anlatım (Web Speech API, Türkçe ses) */
  function speak(i) {
    if (!('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(TUTORIAL[i].title + '. ' + TUTORIAL[i].text);
    u.lang = 'tr-TR';
    const trVoice = speechSynthesis.getVoices().find(v => v.lang && v.lang.toLowerCase().startsWith('tr'));
    if (trVoice) u.voice = trVoice;
    u.rate = 1.02;
    u.onend = () => {
      // Dinleme modunda bir sonraki karta kendiliğinden geç
      if (listening && index === i && i < total - 1 && page.isConnected) goTo(i + 1);
      else if (i === total - 1) setListening(false);
    };
    speechSynthesis.speak(u);
  }
  function stopSpeaking() {
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  }
  function setListening(on) {
    listening = on;
    if (!btnListen) return;
    btnListen.classList.toggle('active', on);
    btnListen.innerHTML = on ? `${Icon.pause}<span>Durdur</span>` : `${Icon.speaker}<span>Sesli dinle</span>`;
  }
  if (btnListen) {
    btnListen.addEventListener('click', () => {
      setListening(!listening);
      if (listening) speak(index); else stopSpeaking();
    });
  }
  window.addEventListener('hashchange', stopSpeaking, { once: true });

  update();
  Motion.enter($('.onboard', page), { distance: 16 });
}

/* ==========================================================================
   Şirket kurulumu: 1) ad  2) logo
   ========================================================================== */
function viewCompanySetup(page) {
  let step = State.company ? 2 : 1;

  page.innerHTML = `
    <div class="onboard setup">
      <header class="onboard-head">
        <span class="eyebrow">Şirket profili</span>
        <ol class="steps" id="setup-steps">
          <li data-step="1">Şirket adı</li>
          <li data-step="2">Logo</li>
        </ol>
      </header>
      <div class="setup-body" id="setup-body"></div>
    </div>`;

  const body = $('#setup-body', page);

  function markSteps() {
    $$('#setup-steps li', page).forEach(li => {
      const n = +li.dataset.step;
      li.classList.toggle('active', n === step);
      li.classList.toggle('done', n < step);
    });
  }

  function renderName() {
    body.innerHTML = `
      <div class="setup-preview">${companyMark({ name: 'Şirket' }, 'xl')}</div>
      <h1 class="setup-title">Şirketinizin adı ne?</h1>
      <p class="setup-lead">Panelin üstünde ve menüde bu ad görünecek. Daha sonra Şirket Ayarları'ndan değiştirebilirsiniz.</p>
      <form class="form setup-form" id="name-form" novalidate>
        <div class="field">
          <label class="field-label" for="f-cname">Şirket adı</label>
          <input class="input input-lg" id="f-cname" name="name" maxlength="120" placeholder="örn. Yıldız Elektrik Ltd. Şti." autocomplete="organization" required>
        </div>
        <div class="form-error-slot"></div>
        <button class="btn btn-primary btn-block" type="submit">Devam et</button>
      </form>`;
    markSteps();
    Motion.enter(body, { distance: 12 });

    const form = $('#name-form', body);
    const input = $('#f-cname', body);
    const preview = $('.setup-preview', body);
    input.addEventListener('input', () => {
      preview.innerHTML = companyMark({ name: input.value || 'Şirket' }, 'xl');
    });
    input.focus();

    form.addEventListener('submit', e => {
      e.preventDefault();
      clearFieldErrors(form);
      const name = input.value.trim();
      if (name.length < 2) return showFieldError(form, 'name', 'Şirket adı en az 2 karakter olmalı.');
      withBusy(form.querySelector('[type=submit]'), async () => {
        try {
          const res = await api('company.php?action=save', { method: 'POST', body: { name } });
          State.company = res.company;
          step = 2;
          renderLogo();
        } catch (err) {
          showFieldError(form, err.field, err.message);
        }
      });
    });
  }

  function renderLogo() {
    body.innerHTML = `
      <h1 class="setup-title">Logonuzu ekleyin</h1>
      <p class="setup-lead">PNG, JPG, WEBP ya da GIF; en fazla 1 MB. Kare ya da yatay logolar en iyi görünür. İsterseniz bu adımı atlayın.</p>
      <label class="dropzone" id="dropzone" tabindex="0">
        <input type="file" id="logo-input" accept="image/png,image/jpeg,image/webp,image/gif" hidden>
        <span class="dropzone-preview" id="logo-preview">${companyMark(State.company, 'xl')}</span>
        <span class="dropzone-text"><strong>Dosya seçin</strong> ya da buraya sürükleyin</span>
      </label>
      <div class="setup-actions">
        <button type="button" class="btn btn-ghost" id="logo-skip">Şimdilik atla</button>
        <button type="button" class="btn btn-primary" id="logo-done">Panele geç</button>
      </div>`;
    markSteps();
    Motion.enter(body, { distance: 12 });

    const zone = $('#dropzone', body);
    const input = $('#logo-input', body);
    const finish = () => { Layout.reset(); Router.go('#/panel'); };

    bindLogoUpload(zone, input, company => {
      $('#logo-preview', body).innerHTML = companyMark(company, 'xl');
    });
    $('#logo-skip', body).addEventListener('click', finish);
    $('#logo-done', body).addEventListener('click', () => {
      finish();
      showToast(`${State.company.name} paneli hazır.`);
    });
  }

  step === 1 ? renderName() : renderLogo();
}

/** Logo seçme / sürükle-bırak / yükleme — ayarlar sayfası da kullanır */
function bindLogoUpload(zone, input, onDone) {
  async function upload(file) {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) {
      showToast('Yalnızca PNG, JPG, WEBP veya GIF yükleyebilirsiniz.', { type: 'error' });
      return;
    }
    if (file.size > 1024 * 1024) {
      showToast('Logo en fazla 1 MB olabilir.', { type: 'error' });
      return;
    }
    const fd = new FormData();
    fd.append('logo', file);
    zone.classList.add('is-busy');
    try {
      const res = await api('company.php?action=logo', { method: 'POST', form: fd });
      State.company = res.company;
      onDone(res.company);
      showToast('Logo kaydedildi.');
    } catch (err) {
      showToast(err.message, { type: 'error' });
    } finally {
      zone.classList.remove('is-busy');
    }
  }

  input.addEventListener('change', () => upload(input.files[0]));
  zone.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
  zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('is-over'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('is-over'));
  zone.addEventListener('drop', e => {
    e.preventDefault();
    zone.classList.remove('is-over');
    upload(e.dataTransfer.files[0]);
  });
}
