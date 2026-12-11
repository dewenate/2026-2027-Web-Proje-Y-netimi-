/**
 * AKBABA DEPO - UYGULAMA BAŞLANGICI
 * Dosya: js/app.js
 * Saf Vanilla JavaScript (harici kütüphane yok).
 *
 * Yükleme sırası (index.html):
 *   motion.js → core.js → layout.js → auth.js → onboarding.js → pages.js → admin.js → app.js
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

  // Kullanıcı paneli
  Router.add('#/panel', viewDashboard, { layout: 'shell', title: 'Genel bakış' });
  Router.add('#/stok', viewStock, { layout: 'shell', title: 'Stok' });
  Router.add('#/hareketler', viewMovements, { layout: 'shell', title: 'Giriş / çıkış defteri' });
  Router.add('#/kargo', viewShipments, { layout: 'shell', title: 'Kargo takibi' });
  Router.add('#/kdv', viewTax, { layout: 'shell', title: 'KDV hesabı' });
  Router.add('#/rehber', viewGuide, { layout: 'shell', title: 'Kullanım rehberi' });
  Router.add('#/ayarlar', viewSettings, { layout: 'shell', title: 'Şirket ayarları' });

  // Yönetici paneli
  Router.add('#/admin', viewAdmin, { layout: 'shell', title: 'Şirketler' });
  Router.add('#/admin/sirket/:id', viewAdminCompany, { layout: 'shell', title: 'Şirket detayı' });
  Router.add('#/admin/hesap', viewAdminAccount, { layout: 'shell', title: 'Yönetici hesabı' });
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
        <button type="button" class="btn btn-primary" onclick="location.reload()">Tekrar dene</button>
      </div>`;
    return;
  }
  boot.remove();
  Router.resolve();
}
