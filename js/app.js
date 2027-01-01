/**
 * AKBABA DEPO - UYGULAMA BAŞLANGICI
 * Dosya: js/app.js
 * Saf Vanilla JavaScript (harici kütüphane yok).
 *
 * Yükleme sırası (index.html):
 *   motion.js → core.js → backdrop.js → layout.js → auth.js → onboarding.js → pages.js → assistant.js → account.js → admin.js → app.js
 */

document.addEventListener('DOMContentLoaded', () => {
  initRoutes();
  initApp();
});

/** Sayfa adresleri ve hangi düzende açılacakları */
function initRoutes() {
  // Tam ekran
  Router.add('#/giris', viewLogin, { layout: 'screen', title: 'Giriş' });
  Router.add('#/kayit', viewRegister, { layout: 'screen', title: 'Kayıt ol' });
  Router.add('#/egitim', viewTutorial, { layout: 'screen', title: 'Tanıtım' });
  Router.add('#/sirket-kurulum', viewCompanySetup, { layout: 'screen', title: 'Şirket profili' });
  Router.add('#/vitrin', viewShowcase, { layout: 'screen', title: 'Ana sayfa' });
  Router.add('#/kvkk', viewPrivacy, { layout: 'screen', title: 'KVKK Aydınlatma Metni' });
  Router.add('#/cerez', viewCookies, { layout: 'screen', title: 'Çerez Bilgilendirmesi' });
  Router.add('#/kosullar', viewTerms, { layout: 'screen', title: 'Kullanım Koşulları' });

  // Kullanıcı paneli
  Router.add('#/panel', viewDashboard, { layout: 'shell', title: 'Genel bakış' });
  Router.add('#/stok', viewStock, { layout: 'shell', title: 'Stok' });
  Router.add('#/hareketler', viewMovements, { layout: 'shell', title: 'Giriş / çıkış defteri' });
  Router.add('#/kargo', viewShipments, { layout: 'shell', title: 'Kargo takibi' });
  Router.add('#/kdv', viewTax, { layout: 'shell', title: 'KDV hesabı' });
  Router.add('#/asistan', viewAssistant, { layout: 'shell', title: 'Depo Asistanı' });
  Router.add('#/rehber', viewGuide, { layout: 'shell', title: 'Kullanım rehberi' });
  Router.add('#/ayarlar', viewSettings, { layout: 'shell', title: 'Şirket ayarları' });
  Router.add('#/hesap', viewAccount, { layout: 'shell', title: 'Hesabım' });

  // Yönetici paneli
  Router.add('#/admin', viewAdmin, { layout: 'shell', title: 'Genel durum' });
  Router.add('#/admin/kayitlar', viewAdminRecords, { layout: 'shell', title: 'Kayıt yönetimi' });
  Router.add('#/admin/sirket/:id', viewAdminCompany, { layout: 'shell', title: 'Şirket detayı' });
  Router.add('#/admin/hesap', viewAccount, { layout: 'shell', title: 'Hesabım' });
}

/** Oturumu sunucudan öğren, sonra doğru sayfayı aç */
async function initApp() {
  const boot = document.getElementById('boot');
  try {
    const data = await api('auth.php?action=me');
    applySession(data);
  } catch (err) {
    boot.innerHTML = `
      <div class="boot-error">
        <strong>Sunucuya bağlanılamadı</strong>
        <p>${esc(err.message)}</p>
        <p class="cell-muted">Site PHP desteği olan bir sunucuda (cPanel, XAMPP) çalışmalıdır; dosyayı doğrudan açmak veya Live Server yeterli değildir.</p>
        <button type="button" class="btn btn-primary" id="boot-retry">Tekrar dene</button>
      </div>`;
    $('#boot-retry', boot).addEventListener('click', () => location.reload());
    return;
  }
  boot.remove();
  Router.resolve();
}
