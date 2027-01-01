/**
 * AKBABA DEPO - DEPO ASİSTANI (YAPAY ZEKÂ SOHBETİ)
 * Dosya: js/assistant.js
 *   viewAssistant → #/asistan
 *
 * Soru api/assistant.php'ye gider; API anahtarı yalnızca sunucudadır.
 * Sohbet kaydedilmez: sayfa yenilenince ya da oturum kapanınca silinir.
 */

const Assistant = (() => {
  const SUGGESTIONS = [
    'Hangi ürünleri sipariş etmeliyim?',
    'Deponun toplam değeri ne kadar?',
    'Son 30 günde en çok hangi ürün çıktı?',
    'Yolda olan kargolarım hangileri?'
  ];
  const MAX = 500;
  let owner = null;        // sohbetin ait olduğu oturum
  let messages = [];       // { role: 'user' | 'model', text }
  let pending = false;
  let accepted = false;    // veri bilgilendirmesi okundu mu

  /** Başka hesap ya da yeni oturum açıldıysa eski sohbeti at */
  function syncOwner() {
    const key = State.user.id + ':' + State.csrf;
    if (owner !== key) { owner = key; messages = []; pending = false; accepted = false; }
    return key;
  }

  /** Önce kaçışla, sonra yalnızca **kalın** ve madde listesine izin ver */
  function format(text) {
    const inline = s => s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    let html = '';
    let inList = false;
    esc(text).split(/\n/).forEach(line => {
      const item = line.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)$/);
      if (item) {
        if (!inList) { html += '<ul>'; inList = true; }
        html += `<li>${inline(item[1])}</li>`;
      } else {
        if (inList) { html += '</ul>'; inList = false; }
        if (line.trim()) html += `<p>${inline(line)}</p>`;
      }
    });
    return html + (inList ? '</ul>' : '');
  }

  function bubble(m) {
    return m.role === 'user'
      ? `<div class="ai-msg ai-msg-user"><p>${esc(m.text)}</p></div>`
      : `<div class="ai-msg ai-msg-bot"><span class="ai-mark">${Icon.spark}</span><div class="ai-text">${format(m.text)}</div></div>`;
  }

  async function view(page) {
    const session = syncOwner();
    page.innerHTML = loadingState();
    let info;
    try {
      info = await api('assistant.php');
    } catch (err) {
      page.innerHTML = errorState(err, () => view(page));
      return;
    }
    if (!info.ready) {
      page.innerHTML = `<section class="card">${emptyState('spark', 'Asistan henüz etkin değil', 'Site yöneticisinin sunucuya Gemini API anahtarını eklemesi gerekiyor.')}</section>`;
      return;
    }
    if (!accepted) return intro(page, info);
    chat(page, info, session);
  }

  function intro(page, info) {
    page.innerHTML = `
      <section class="card ai-intro">
        <span class="ai-mark ai-mark-lg">${Icon.spark}</span>
        <h2>Deponuza soru sorun</h2>
        <p>Depo Asistanı stok, hareket ve kargo kayıtlarınıza bakarak Türkçe cevap verir. Kayıtlarınızı değiştiremez.</p>
        <div class="ai-notice">
          <strong>Başlamadan önce</strong>
          <ul>
            <li>Sorunuz ile ürün, fiyat, stok hareketi ve kargo özetiniz cevap üretmek için yurt dışındaki <strong>Google Gemini</strong> hizmetine gönderilir. Google bu verileri ürünlerini geliştirmek için kullanabilir.</li>
            <li>Adınız, e-postanız, şirket adınız, notlarınız ve tam takip numaraları gönderilmez. Soruya kişisel bilgi yazmayın.</li>
            <li>Yapay zekâ hata yapabilir; önemli kararlardan önce Stok sayfasından kontrol edin.</li>
          </ul>
          <a class="link" href="#/kvkk">KVKK Aydınlatma Metni</a>
        </div>
        <button type="button" class="btn btn-primary" id="ai-accept">Kabul ediyorum, başla</button>
      </section>`;
    $('#ai-accept', page).addEventListener('click', () => { accepted = true; chat(page, info, owner); });
  }

  function chat(page, info, session) {
    page.innerHTML = `
      <section class="card card-flush ai-chat">
        <div class="ai-log" id="ai-log" role="log" aria-live="polite" aria-label="Sohbet" tabindex="0"></div>
        <form class="ai-form" id="ai-form">
          <textarea class="input ai-input" id="ai-input" rows="1" maxlength="${MAX}" placeholder="Sorunuzu yazın…" aria-label="Asistana soru"></textarea>
          <button type="submit" class="btn btn-primary">Gönder</button>
        </form>
        <footer class="ai-foot">
          <span>Yapay zekâ hata yapabilir. Bugün <strong class="num" id="ai-left">${info.remaining}</strong> soru hakkınız var.</span>
          <button type="button" class="link" id="ai-clear">Sohbeti temizle</button>
        </footer>
      </section>`;

    const log = $('#ai-log', page);
    const form = $('#ai-form', page);
    const input = $('#ai-input', page);
    const send = $('[type=submit]', form);

    function draw() {
      log.innerHTML = messages.length
        ? messages.map(bubble).join('')
        : `<div class="ai-welcome">
             <span class="ai-mark ai-mark-lg">${Icon.spark}</span>
             <strong>Ne öğrenmek istersiniz?</strong>
             <div class="ai-suggest">${SUGGESTIONS.map(s => `<button type="button" class="chip" data-ask="${esc(s)}">${esc(s)}</button>`).join('')}</div>
           </div>`;
      if (pending) {
        log.insertAdjacentHTML('beforeend', `<div class="ai-msg ai-msg-bot" role="status"><span class="ai-mark">${Icon.spark}</span><div class="ai-text cell-muted"><span class="ai-dots"><i></i><i></i><i></i></span> Kayıtlarınıza bakıyor…</div></div>`);
      }
      send.disabled = pending;
      log.scrollTop = log.scrollHeight;
    }
    redraw = draw;

    async function ask(text) {
      text = text.trim().slice(0, MAX);
      if (!text || pending) return;
      messages.push({ role: 'user', text });
      const thread = messages;
      pending = true;
      input.value = '';
      resize();
      draw();
      let error = null;
      try {
        const res = await api('assistant.php?action=chat', { method: 'POST', body: { messages: thread.slice(-9) } });
        if (owner !== session || messages !== thread) return;
        thread.push({ role: 'model', text: res.reply });
        const left = document.getElementById('ai-left');
        if (left) left.textContent = res.remaining;
      } catch (err) {
        error = err;
        if (owner !== session || messages !== thread) return;
        thread.pop();                       // soru gitmedi: kutuya geri koy
      }
      pending = false;
      redraw();
      if (error) {
        showToast(error.message, { type: 'error', duration: 6000 });
        const box = document.getElementById('ai-input');
        if (box && !box.value) { box.value = text; box.dispatchEvent(new Event('input')); }
      }
    }

    function resize() {
      input.style.height = 'auto';
      input.style.height = Math.min(input.scrollHeight + 2, 140) + 'px';
    }

    input.addEventListener('input', resize);
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); ask(input.value); }
    });
    form.addEventListener('submit', e => { e.preventDefault(); ask(input.value); });
    log.addEventListener('click', e => {
      const b = e.target.closest('[data-ask]');
      if (b) ask(b.dataset.ask);
    });
    $('#ai-clear', page).addEventListener('click', () => { messages = []; pending = false; draw(); input.focus(); });
    draw();
  }

  let redraw = () => {};
  return { view };
})();

function viewAssistant(page) {
  return Assistant.view(page);
}
