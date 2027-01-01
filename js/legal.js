/**
 * AKBABA DEPO - YASAL METİNLER (6698 sayılı KVKK)
 * Dosya: js/legal.js
 *
 *   viewPrivacy  → #/kvkk       Kişisel Verilerin Korunması Aydınlatma Metni + başvuru yolu
 *   viewCookies  → #/cerez      Çerez ve tarayıcı depolama bilgilendirmesi
 *   viewTerms    → #/kosullar   Kullanım koşulları
 *
 * Üç sayfa da herkese açıktır (giriş gerekmez).
 * Veri sorumlusu bilgileri yalnızca aşağıdaki LEGAL nesnesinden okunur:
 * "[ ... ]" ile başlayan değerler doldurulmadan site yayına alınmamalıdır,
 * bu değerler sayfada sarı işaretli görünür.
 */

const LEGAL = {
  version: '1.1',
  updated: '01.01.2027',
  controller: 'Hasan Akbaba (Akbaba Software)',                // gerçek kişi veri sorumlusu (öğrenci)
  address: '',                                                 // posta adresi verilmedi: başvurular e-postayla
  email: 'hasan@akbabasoftware.com',
  kep: '',                                                     // varsa KEP adresi, yoksa boş bırakın
  hosting: 'Keyubu (Türkiye)',
  hostingAbroad: false,                                        // sunucu Türkiye'deyse false, yurt dışındaysa true
  backupDays: 30,                                              // sunucu yedeklerinin en uzun saklanma süresi (gün)
  loginLogDays: 90                                             // api/auth.php içindeki temizleme süresiyle aynı olmalı
};

/** Doldurulmamış alanları sarı işaretle gösterir */
function legalValue(v) {
  return String(v).startsWith('[')
    ? `<mark class="legal-todo">${esc(v)}</mark>`
    : esc(v);
}

const LEGAL_PAGES = [
  ['#/kvkk', 'KVKK Aydınlatma Metni'],
  ['#/cerez', 'Çerez Bilgilendirmesi'],
  ['#/kosullar', 'Kullanım Koşulları']
];

function legalFrame(page, current, body) {
  const u = State.user;
  const back = !u ? ['#/vitrin', 'Ana sayfaya dön'] : u.role === 'admin' ? ['#/admin', 'Panele dön'] : ['#/panel', 'Panele dön'];
  page.innerHTML = `
    <div class="legal-wrap">
      <header class="legal-top">
        <a class="btn btn-ghost btn-sm legal-back" href="${back[0]}">${Icon.back}${back[1]}</a>
        <span class="legal-brand">${vendorLogo('md')}<span><strong>${esc(APP.name)}</strong><small>${esc(APP.credit)}</small></span></span>
        <nav class="legal-tabs" aria-label="Yasal metinler">
          ${LEGAL_PAGES.map(([href, label]) =>
            `<a href="${href}" ${href === current ? 'aria-current="page"' : ''}>${label}</a>`).join('')}
        </nav>
      </header>
      <article class="legal">
        ${body}
        <p class="legal-meta">Sürüm ${esc(LEGAL.version)} · Son güncelleme ${esc(LEGAL.updated)}</p>
      </article>
    </div>`;
  window.scrollTo(0, 0);
}

/* ==========================================================================
   #/kvkk — Aydınlatma Metni (KVKK m.10, Aydınlatma Yükümlülüğü Tebliği)
   ========================================================================== */
function viewPrivacy(page) {
  legalFrame(page, '#/kvkk', `
    <span class="eyebrow">6698 sayılı Kişisel Verilerin Korunması Kanunu</span>
    <h1>Kişisel Verilerin İşlenmesine İlişkin Aydınlatma Metni</h1>
    <p>Bu metin, ${esc(APP.name)} web uygulamasını (akbabasoftware.info) kullanırken kişisel verilerinizin
      nasıl işlendiğini, 6698 sayılı Kanun'un 10. maddesi gereğince açıklamak için hazırlanmıştır.</p>
    <p class="legal-callout"><strong>Öğrenci projesi:</strong> ${esc(APP.name)}, "${esc(APP.course)}" dersi kapsamında
      geliştirilen ticari olmayan bir öğrenci projesidir. Arkasında bir şirket yoktur; veri sorumlusu projeyi geliştiren
      öğrencidir. Hizmet ücretsizdir ve kişisel veriler hiçbir ticari amaçla kullanılmaz.</p>

    <h2>1. Veri sorumlusu</h2>
    <dl class="legal-facts">
      <div><dt>Veri sorumlusu</dt><dd>${legalValue(LEGAL.controller)}</dd></div>
      ${LEGAL.address ? `<div><dt>Adres</dt><dd>${esc(LEGAL.address)}</dd></div>` : ''}
      <div><dt>E-posta</dt><dd>${legalValue(LEGAL.email)}</dd></div>
      ${LEGAL.kep ? `<div><dt>KEP</dt><dd>${esc(LEGAL.kep)}</dd></div>` : ''}
    </dl>

    <h2>2. İşlenen kişisel veriler</h2>
    <div class="table-wrap"><table class="table legal-table">
      <thead><tr><th>Kategori</th><th>Veriler</th><th>Ne zaman alınır</th></tr></thead>
      <tbody>
        <tr><td>Kimlik ve iletişim</td><td>Kullanıcı adı, e-posta adresi</td><td>Kayıt olurken</td></tr>
        <tr><td>İşlem güvenliği</td><td>Şifrenizin geri çevrilemez özeti (şifrenin kendisi saklanmaz), giriş ve kayıt denemeleri, IP adresi, son giriş zamanı, oturum çerezi</td><td>Kayıt, giriş ve panel kullanımı sırasında otomatik olarak</td></tr>
        <tr><td>Görsel veri</td><td>Profil fotoğrafı (isteğe bağlı)</td><td>Siz yüklerseniz</td></tr>
        <tr><td>Şirket ve kullanım kayıtları</td><td>Şirket adı ve logosu, stok kartları, giriş/çıkış hareketleri ve bu hareketleri kimin yaptığı, kargo takip numaraları, notlar</td><td>Paneli kullanırken girdiğiniz bilgilerden</td></tr>
      </tbody>
    </table></div>
    <p>Hizmet için özel nitelikli kişisel veri (sağlık, biyometrik vb.) istenmez. Not alanlarına bu tür veriler
      ya da başka kişilere ait gereksiz kişisel veriler yazmamanızı rica ederiz.</p>

    <h2>3. İşleme amaçları ve hukuki sebepler</h2>
    <div class="table-wrap"><table class="table legal-table">
      <thead><tr><th>Amaç</th><th>Hukuki sebep (KVKK m.5/2)</th></tr></thead>
      <tbody>
        <tr><td>Hesabınızı oluşturmak, giriş yapmanızı ve stok, hareket, kargo, KDV modüllerini kullanmanızı sağlamak</td><td>(c) Sözleşmenin kurulması veya ifasıyla doğrudan ilgili olması</td></tr>
        <tr><td>Profil fotoğrafı ve şirket logosunu panelde göstermek</td><td>(c) Sözleşmenin ifası (isteğe bağlı özellik; dilediğiniz an kaldırabilirsiniz)</td></tr>
        <tr><td>Hesap güvenliği: kaba kuvvet (şifre deneme) saldırılarını engellemek, yetkisiz erişimi önlemek</td><td>(f) Veri sorumlusunun meşru menfaati ve (ç) veri güvenliğine ilişkin hukuki yükümlülük (KVKK m.12)</td></tr>
        <tr><td>Destek talebinde şifre sıfırlamak, kötüye kullanılan hesabı durdurmak</td><td>(c) Sözleşmenin ifası, (f) meşru menfaat</td></tr>
        <tr><td>Yetkili kurum ve mahkemelerin taleplerini karşılamak, olası uyuşmazlıklarda hakkımızı korumak</td><td>(ç) Hukuki yükümlülük, (e) bir hakkın tesisi, kullanılması veya korunması</td></tr>
      </tbody>
    </table></div>
    <p>Kişisel verileriniz pazarlama, reklam veya profilleme amacıyla kullanılmaz; üçüncü kişilere satılmaz.
      Yukarıdaki işlemler için açık rızanıza dayanılmaz, bu nedenle sizden ayrıca açık rıza istenmez.</p>

    <h2>4. Toplama yöntemi</h2>
    <p>Veriler, sitedeki kayıt, giriş ve panel formları aracılığıyla sizden; IP adresi, giriş zamanı ve oturum
      çerezi ise siteyi kullanırken elektronik ortamda otomatik yollarla toplanır.</p>

    <h2>5. Verilere kimler erişebilir, kimlere aktarılır</h2>
    <ul>
      <li><strong>Hesabınız:</strong> Şirketinize ait kayıtları yalnızca siz görürsünüz; diğer kullanıcılar göremez.</li>
      <li><strong>Site yöneticileri:</strong> Destek, güvenlik ve hizmetin yürütülmesi amacıyla ${esc(APP.vendor)} yöneticileri
        tüm hesapları ve şirket kayıtlarını görüntüleyebilir, gerektiğinde düzeltebilir veya silebilir. Bu işlemler hareket
        defterine "Yönetici" notuyla yazılır.</li>
      <li><strong>Barındırma hizmeti:</strong> Veriler ${legalValue(LEGAL.hosting)} tarafından sağlanan sunucuda saklanır. Hizmet sağlayıcı,
        veri işleyen sıfatıyla yalnızca altyapı hizmeti verir.</li>
      <li><strong>Depo Asistanı (isteğe bağlı):</strong> Yalnızca asistanı başlatıp soru sorarsanız; sorunuz, sohbetin son mesajları ve
        ürün, fiyat, stok hareketi ve kargo özetiniz cevap üretmek için Google Gemini hizmetine gönderilir. Kullanıcı adınız,
        e-postanız, şirket adınız, notlarınız ve tam takip numaralarınız gönderilmez. Ücretsiz sürüm kullanıldığı için
        Google bu verileri ürünlerini geliştirmek amacıyla kullanabilir. Asistana kişisel veri yazmayın.</li>
      <li><strong>Kamu kurumları:</strong> Yalnızca kanunen yetkili kurum ve mahkemelerin talebi hâlinde, talep edilen kapsamla sınırlı olarak.</li>
    </ul>
    ${LEGAL.hostingAbroad === null
      ? `<p>${legalValue('[Sunucunun Türkiye içinde mi dışında mı olduğu belirtilecek]')}</p>`
      : LEGAL.hostingAbroad
        ? `<p>Sunucu yurt dışında bulunduğundan veriler KVKK'nın 9. maddesine uygun güvencelerle yurt dışına aktarılmaktadır.</p>`
        : `<p>Verileriniz Türkiye'deki sunucuda saklanır. Depo Asistanı'nı kullanırsanız yukarıda belirtilen bilgiler Google'ın yurt
            dışındaki sunucularında işlenir; asistanı kullanmazsanız yurt dışına veri aktarılmaz.</p>`}

    <h2>6. Saklama süreleri</h2>
    <ul>
      <li>Hesap, şirket ve stok verileri: hesabınız açık olduğu sürece. Hesabınızı "Hesabım" sayfasından sildiğinizde bu veriler
        canlı sistemden hemen silinir; varsa sunucu yedeklerinden en geç ${esc(LEGAL.backupDays)} gün içinde kalkar.</li>
      <li>Giriş ve kayıt denemeleri (IP adresi dâhil): ${esc(LEGAL.loginLogDays)} gün, ardından otomatik olarak silinir.</li>
      <li>Depo Asistanı: sohbet metni sitede saklanmaz; yalnızca soru sayısı sınırı için sorunun zamanı en az 2 gün tutulur ve sonraki kullanımda silinir.</li>
      <li>Oturum çerezi: tarayıcı kapanınca veya 8 saat işlem yapılmayınca sona erer.</li>
    </ul>
    <p>Yasal bir saklama yükümlülüğü veya devam eden bir uyuşmazlık varsa ilgili veriler bu süre boyunca saklanabilir.</p>

    <h2>7. KVKK 11. madde kapsamındaki haklarınız</h2>
    <p>Veri sorumlusuna başvurarak:</p>
    <ol>
      <li>Kişisel verilerinizin işlenip işlenmediğini öğrenme,</li>
      <li>İşlenmişse buna ilişkin bilgi talep etme,</li>
      <li>İşlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme,</li>
      <li>Yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme,</li>
      <li>Eksik veya yanlış işlenmişse düzeltilmesini isteme,</li>
      <li>KVKK m.7'deki şartlar çerçevesinde silinmesini veya yok edilmesini isteme,</li>
      <li>Düzeltme ve silme işlemlerinin verilerin aktarıldığı üçüncü kişilere bildirilmesini isteme,</li>
      <li>Münhasıran otomatik sistemlerle analiz edilmesi suretiyle aleyhinize bir sonucun ortaya çıkmasına itiraz etme,</li>
      <li>Kanuna aykırı işleme sebebiyle zarara uğramanız hâlinde zararın giderilmesini talep etme</li>
    </ol>
    <p>haklarına sahipsiniz. E-posta adresinizi, profil fotoğrafınızı ve şirket bilgilerinizi panelden kendiniz
      güncelleyebilir; hesabınızı ve tüm verilerinizi "Hesabım → Hesabı sil" ile kendiniz silebilirsiniz.</p>

    <h2 id="basvuru">8. Başvuru yolu</h2>
    <p>Haklarınıza ilişkin taleplerinizi, Veri Sorumlusuna Başvuru Usul ve Esasları Hakkında Tebliğ uyarınca:</p>
    <ul>
      ${LEGAL.address ? `<li>${esc(LEGAL.address)} adresine ıslak imzalı dilekçe ile,</li>` : ''}
      <li>sitede kayıtlı e-posta adresinizden ${legalValue(LEGAL.email)} adresine e-posta ile,</li>
      ${LEGAL.kep ? `<li>${esc(LEGAL.kep)} KEP adresine kayıtlı elektronik posta, güvenli elektronik imza veya mobil imza ile</li>` : ''}
    </ul>
    <p>iletebilirsiniz. Başvurunuzda adınız soyadınız, imzanız (yazılı başvuruda), tebligata esas adresiniz veya e-posta
      adresiniz, sitedeki kullanıcı adınız ve talep konunuz yer almalıdır. Talebiniz en geç 30 gün içinde ücretsiz
      olarak sonuçlandırılır; işlemin ayrıca bir maliyet gerektirmesi hâlinde Kişisel Verileri Koruma Kurulu'nca
      belirlenen tarifedeki ücret alınabilir. Başvurunuz reddedilir, cevabı yetersiz bulunur veya süresinde cevap
      verilmezse Kişisel Verileri Koruma Kurulu'na şikâyette bulunabilirsiniz.</p>

    <h2>9. Veri güvenliği</h2>
    <p>Şifreler geri çevrilemez biçimde (Argon2id / bcrypt) saklanır; bağlantı HTTPS ile şifrelenir; her şirketin
      kayıtları diğerlerinden ayrılır; tekrarlanan hatalı girişler geçici olarak engellenir; oturum çerezi
      JavaScript tarafından okunamaz (HttpOnly).</p>
  `);
}

/* ==========================================================================
   #/cerez — Çerez ve tarayıcı depolama bilgilendirmesi
   ========================================================================== */
function viewCookies(page) {
  legalFrame(page, '#/cerez', `
    <span class="eyebrow">Çerez bilgilendirmesi</span>
    <h1>Çerezler ve tarayıcıda saklanan bilgiler</h1>
    <p>${esc(APP.name)} yalnızca sitenin çalışması için <strong>zorunlu</strong> olan bir çerez kullanır.
      Reklam, analiz (ör. Google Analytics), sosyal medya veya başka bir üçüncü taraf çerezi kullanılmaz;
      yazı tipleri ve görseller dahil hiçbir dosya başka bir siteden yüklenmez.</p>

    <div class="table-wrap"><table class="table legal-table">
      <thead><tr><th>Ad</th><th>Tür</th><th>Amaç</th><th>Süre</th></tr></thead>
      <tbody>
        <tr><td class="mono">akbaba_sid</td><td>Zorunlu oturum çerezi (birinci taraf)</td><td>Giriş yaptığınızı hatırlamak ve formları sahte isteklere (CSRF) karşı korumak</td><td>Tarayıcı kapanınca; 8 saat işlem yapılmazsa oturum düşer</td></tr>
        <tr><td class="mono">akbaba-stock-filters</td><td>Tarayıcı oturum deposu (sessionStorage)</td><td>Stok sayfasındaki arama ve filtre seçimlerinizi sekme açıkken korumak. Sunucuya gönderilmez.</td><td>Sekme kapanınca silinir</td></tr>
      </tbody>
    </table></div>

    <p>Zorunlu çerezler sitenin temel işlevi için gerekli olduğundan açık rızanıza bağlı değildir; bu yüzden sitede
      çerez onay penceresi gösterilmez. Tarayıcı ayarlarınızdan çerezleri engelleyebilirsiniz, ancak bu durumda
      giriş yapamazsınız.</p>
    <p>İleride analiz veya reklam amaçlı bir çerez eklenirse, kullanılmadan önce açık rızanız istenecek ve bu sayfa güncellenecektir.</p>
    <p>Kişisel verilerinizle ilgili ayrıntılar için <a class="link" href="#/kvkk">KVKK Aydınlatma Metni</a>'ne bakabilirsiniz.</p>
  `);
}

/* ==========================================================================
   #/kosullar — Kullanım koşulları
   ========================================================================== */
function viewTerms(page) {
  legalFrame(page, '#/kosullar', `
    <span class="eyebrow">Kullanım koşulları</span>
    <h1>${esc(APP.name)} kullanım koşulları</h1>
    <p>Bu koşullar, ${esc(APP.name)} web uygulamasını ("Hizmet") ${legalValue(LEGAL.controller)} ("${esc(APP.vendor)}")
      ile kullanıcı arasındaki ilişkiyi düzenler. Kayıt olarak bu koşulları kabul etmiş olursunuz.</p>
    <p class="legal-callout"><strong>Öğrenci projesi:</strong> Hizmet, "${esc(APP.course)}" dersi kapsamında geliştirilen,
      ücretsiz ve ticari olmayan bir öğrenci projesidir. Proje süresince geliştirilmeye devam eder; ders bittiğinde
      hizmet sona erebilir. Bu durumda en az 30 gün önce panelde duyurulur ve kayıtlarınızı indirebilmeniz için süre tanınır.</p>

    <h2>1. Hizmet</h2>
    <p>Hizmet; stok kartları, giriş/çıkış defteri, kargo takip listesi ve KDV hesabından oluşan çevrim içi bir depo
      yönetim panelidir. Hizmetin özellikleri önceden haber verilerek değiştirilebilir.</p>

    <h2>2. Hesap</h2>
    <ul>
      <li>Kayıt bilgilerinizin doğru olmasından ve şifrenizin gizliliğinden siz sorumlusunuz.</li>
      <li>Hesabınızda yetkiniz olmadan bir işlem yapıldığını fark ederseniz şifrenizi değiştirip ${legalValue(LEGAL.email)} adresine bildirin.</li>
      <li>Hesabınızı dilediğiniz zaman "Hesabım" sayfasından silebilirsiniz.</li>
    </ul>

    <h2>3. Girdiğiniz veriler</h2>
    <ul>
      <li>Panele girdiğiniz stok, hareket ve kargo bilgileri size aittir.</li>
      <li>Bu alanlara müşterileriniz veya çalışanlarınız gibi başka kişilere ait kişisel veri girerseniz, bu veriler
        bakımından veri sorumlusu sizsiniz; ilgili kişileri aydınlatmak ve gerekiyorsa rızalarını almak size aittir.
        ${esc(APP.vendor)} bu verileri yalnızca sizin adınıza saklar (veri işleyen) ve başka amaçla kullanmaz.</li>
      <li>Hukuka aykırı, başkalarının haklarını ihlal eden veya zararlı içerik yükleyemezsiniz.</li>
    </ul>

    <h2>4. Yönetici erişimi ve hesabın durdurulması</h2>
    <p>${esc(APP.vendor)} yöneticileri destek ve güvenlik amacıyla kayıtları görüntüleyebilir ve düzeltebilir. Bu
      koşullara aykırı kullanım veya güvenlik riski tespit edilirse hesap geçici olarak durdurulabilir.</p>

    <h2>5. Sorumluluk</h2>
    <p>Hizmet olduğu gibi sunulur. Kesintisiz ve hatasız çalışması için makul özen gösterilir; ancak önemli
      kayıtlarınızın ayrıca bir kopyasını tutmanızı öneririz (Stok sayfasındaki "CSV indir" düğmesi bu iş içindir).</p>

    <h2>6. Kişisel veriler</h2>
    <p>Kişisel verileriniz <a class="link" href="#/kvkk">KVKK Aydınlatma Metni</a> ve
      <a class="link" href="#/cerez">Çerez Bilgilendirmesi</a>'nde açıklandığı şekilde işlenir.</p>

    <h2>7. Değişiklikler ve uygulanacak hukuk</h2>
    <p>Bu koşullar güncellenebilir; önemli değişiklikler panelde duyurulur. Uyuşmazlıklarda Türkiye Cumhuriyeti
      hukuku uygulanır.</p>

    <h2>8. İletişim</h2>
    <p>${legalValue(LEGAL.email)}${LEGAL.address ? ' · ' + esc(LEGAL.address) : ''}</p>
  `);
}
