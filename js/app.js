/**
 * AKBABA DEPO - TANITIM VE ENVANTER KONSOLU
 * Dosya: js/app.js
 * Saf Vanilla JavaScript (Harici kütüphane bağımlılığı yoktur)
 */

document.addEventListener('DOMContentLoaded', () => {
  initTabs();
  initTaxCalculator();
  initMobileMenu();
  initInventoryConsole();
  initGuideSearch();
});

/**
 * 6. Bildirim (Toast) Sistemi
 * showToast('Mesaj', { type: 'success' | 'error' | 'info', actionLabel, onAction, duration })
 */
function showToast(message, options = {}) {
  const stack = document.getElementById('toast-stack');
  if (!stack) return;

  const { type = 'success', actionLabel, onAction, duration = 4000 } = options;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');

  const msg = document.createElement('span');
  msg.className = 'toast-msg';
  msg.textContent = message;
  toast.appendChild(msg);

  const removeToast = () => {
    if (!toast.isConnected) return;
    toast.classList.add('leaving');
    setTimeout(() => toast.remove(), 200);
  };

  if (actionLabel && typeof onAction === 'function') {
    const actionBtn = document.createElement('button');
    actionBtn.type = 'button';
    actionBtn.className = 'toast-action';
    actionBtn.textContent = actionLabel;
    actionBtn.addEventListener('click', () => {
      onAction();
      removeToast();
    });
    toast.appendChild(actionBtn);
  }

  stack.appendChild(toast);
  setTimeout(removeToast, duration);
}

/**
 * Yardımcı: Türkçe karakterleri dikkate alan küçük harfe çevirme
 */
function normalizeTR(text) {
  return (text || '').toLocaleLowerCase('tr-TR').trim();
}

/**
 * 5. Rehber Arama Özelliği
 * Modül kartlarında başlık, açıklama ve madde metinlerinde anlık arama yapar,
 * eşleşen kelimeleri vurgular ve sonuç sayısını gösterir.
 */
function initGuideSearch() {
  const input = document.getElementById('guide-search-input');
  const countEl = document.getElementById('guide-search-count');
  const emptyEl = document.getElementById('guide-search-empty');
  const cards = document.querySelectorAll('#moduller .feature-card');

  if (!input || !cards.length) return;

  // Vurgulama yapılacak metin alanlarının orijinal hallerini sakla
  const textNodes = [];
  cards.forEach(card => {
    card.querySelectorAll('.feature-heading, .feature-text, .feature-list-item span').forEach(el => {
      textNodes.push({ el, card, original: el.textContent });
    });
  });

  const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const escapeHTML = (s) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function runSearch() {
    const term = normalizeTR(input.value);
    let visible = 0;

    cards.forEach(card => {
      const haystack = normalizeTR(card.textContent);
      const match = !term || haystack.includes(term);
      card.classList.toggle('is-hidden', !match);
      if (match) visible++;
    });

    // Eşleşen kelimeleri <mark> ile vurgula
    textNodes.forEach(({ el, original }) => {
      if (!term) {
        el.textContent = original;
        return;
      }
      const regex = new RegExp('(' + escapeRegExp(term) + ')', 'giu');
      el.innerHTML = escapeHTML(original).replace(regex, '<mark class="search-hit">$1</mark>');
    });

    if (countEl) countEl.textContent = term ? `${visible} / ${cards.length} modül` : `${cards.length} modül`;
    if (emptyEl) emptyEl.hidden = visible !== 0;
  }

  input.addEventListener('input', runSearch);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      input.value = '';
      runSearch();
    }
  });

  // Klavye kısayolu: "/" tuşu ile rehber aramasına odaklan
  document.addEventListener('keydown', (e) => {
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) {
      e.preventDefault();
      input.focus();
      input.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });
}

/**
 * 1. Modül Ekran Görüntüleri & Sekme (Tab) Değiştirici
 */
function initTabs() {
  const tabButtons = document.querySelectorAll('.tab-button');
  const tabPanes = document.querySelectorAll('.tab-pane');

  if (!tabButtons.length || !tabPanes.length) return;

  tabButtons.forEach(button => {
    button.addEventListener('click', () => {
      const targetId = button.getAttribute('data-tab');

      tabButtons.forEach(btn => btn.classList.remove('active'));
      button.classList.add('active');

      tabPanes.forEach(pane => {
        if (pane.id === targetId) {
          pane.classList.add('active');
        } else {
          pane.classList.remove('active');
        }
      });
    });
  });
}

/**
 * 2. Canlı KDV ve Fiyat Hesaplama Simülatörü
 */
function initTaxCalculator() {
  const priceInput = document.getElementById('calc-price');
  const taxRateSelect = document.getElementById('calc-tax-rate');
  const quantityInput = document.getElementById('calc-quantity');

  const displayBase = document.getElementById('disp-base-price');
  const displayTax = document.getElementById('disp-tax-amount');
  const displayTotal = document.getElementById('disp-total-price');

  if (!priceInput || !taxRateSelect || !quantityInput) return;

  function calculate() {
    const unitPrice = parseFloat(priceInput.value) || 0;
    const taxRate = parseFloat(taxRateSelect.value) || 0;
    const quantity = parseFloat(quantityInput.value) || 1;

    const baseTotal = unitPrice * quantity;
    const taxAmount = baseTotal * (taxRate / 100);
    const grandTotal = baseTotal + taxAmount;

    const formatTL = (val) => {
      return '₺' + val.toLocaleString('tr-TR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });
    };

    if (displayBase) displayBase.textContent = formatTL(baseTotal);
    if (displayTax) displayTax.textContent = formatTL(taxAmount);
    if (displayTotal) displayTotal.textContent = formatTL(grandTotal);
  }

  priceInput.addEventListener('input', calculate);
  taxRateSelect.addEventListener('change', calculate);
  quantityInput.addEventListener('input', calculate);

  calculate();
}

/**
 * 3. Mobil Hamburger Menü Aç/Kapa
 */
function initMobileMenu() {
  const toggleBtn = document.getElementById('mobile-toggle');
  const navMenu = document.getElementById('nav-menu');

  if (!toggleBtn || !navMenu) return;

  toggleBtn.addEventListener('click', () => {
    navMenu.classList.toggle('open');
  });

  // Menüdeki linklere tıklanınca mobilde menüyü kapat
  const navLinks = navMenu.querySelectorAll('.nav-link');
  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      navMenu.classList.remove('open');
    });
  });
}

/**
 * 4. Canlı Stok ve Envanter Konsolu (CRUD & Arama & Modal Simülasyonu)
 */
function initInventoryConsole() {
  // Başlangıç envanter verileri (Ekran görüntülerinizdeki gerçek Akbaba Depo verisiyle)
  let inventory = [
    {
      id: 1,
      code: 'KBL-101',
      name: 'A KABLO (3x2.5mm Bakır Tesisat Kablosu)',
      category: 'Kablo & Tel',
      location: '3B RAF 15',
      quantity: 25,
      unit: 'Metre',
      unitPrice: 120.00,
      taxRate: 20
    },
    {
      id: 2,
      code: 'AYD-210',
      name: 'LED Panel Armatür 60x60 40W',
      category: 'Aydınlatma',
      location: '2A RAF 04',
      quantity: 14,
      unit: 'Adet',
      unitPrice: 385.00,
      taxRate: 20
    },
    {
      id: 3,
      code: 'SLT-032',
      name: 'Otomatik Sigorta C16 Tek Kutup',
      category: 'Şalt Malzeme',
      location: '1C RAF 09',
      quantity: 6,
      unit: 'Adet',
      unitPrice: 92.50,
      taxRate: 20
    },
    {
      id: 4,
      code: 'HRD-118',
      name: 'Dübel Vida Seti 8mm',
      category: 'Hırdavat',
      location: '4D RAF 02',
      quantity: 40,
      unit: 'Paket',
      unitPrice: 48.00,
      taxRate: 20
    },
    {
      id: 5,
      code: 'GNL-007',
      name: 'Streç Film 50cm',
      category: 'Genel Depo',
      location: '5A RAF 01',
      quantity: 3,
      unit: 'Koli',
      unitPrice: 640.00,
      taxRate: 10
    }
  ];

  // Kritik stok eşiği (bu değerin altındaki ürünler uyarı alır)
  const CRITICAL_LIMIT = 10;

  const tbody = document.getElementById('inventory-tbody');
  const statItemCount = document.getElementById('stat-item-count');
  const statTotalQty = document.getElementById('stat-total-qty');
  const statTotalVal = document.getElementById('stat-total-val');
  const searchInput = document.getElementById('console-search-input');

  const modal = document.getElementById('product-modal');
  const btnOpenModal = document.getElementById('btn-open-modal');
  const btnCloseModal = document.getElementById('btn-close-modal');
  const btnCancelModal = document.getElementById('btn-cancel-modal');
  const productForm = document.getElementById('product-form');

  const inpPrice = document.getElementById('inp-price');
  const inpTax = document.getElementById('inp-tax');
  const modalTaxSum = document.getElementById('modal-tax-sum');
  const modalPriceSum = document.getElementById('modal-price-sum');

  const formatTL = (val) => {
    return '₺' + val.toLocaleString('tr-TR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  // Tabloyu ve istatistikleri ekrana render et
  function render(data = inventory) {
    if (!tbody) return;

    if (data.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="8" class="empty-state">
            Arama kriterinize uygun veya kayıtlı ürün bulunmamaktadır.
          </td>
        </tr>
      `;
    } else {
      tbody.innerHTML = data.map(item => {
        const itemTax = item.unitPrice * (item.taxRate / 100);
        const itemGross = item.unitPrice + itemTax;
        const totalRowVal = itemGross * item.quantity;

        const isCritical = item.quantity < CRITICAL_LIMIT;

        return `
          <tr class="${isCritical ? 'row-critical' : ''}">
            <td><span class="table-tag tag-red mono">${item.code}</span></td>
            <td><strong>${item.name}</strong>${isCritical ? '<span class="critical-badge">KRİTİK</span>' : ''}</td>
            <td>
              <span class="table-tag">${item.category}</span>
              <span class="mono" style="font-size: 0.75rem; color: #64748b; margin-left: 4px;">${item.location}</span>
            </td>
            <td class="mono">
              <div class="qty-stepper">
                <button type="button" class="qty-btn" data-qty-step="-1" data-id="${item.id}" aria-label="${item.code} miktarını azalt" ${item.quantity <= 0 ? 'disabled' : ''}>−</button>
                <strong class="qty-value" data-qty-for="${item.id}">${item.quantity}</strong>
                <button type="button" class="qty-btn" data-qty-step="1" data-id="${item.id}" aria-label="${item.code} miktarını artır">+</button>
                <span>${item.unit}</span>
              </div>
            </td>
            <td class="mono">${formatTL(item.unitPrice)}</td>
            <td class="mono" style="color: #64748b;">%${item.taxRate}</td>
            <td class="mono" style="color: var(--color-primary); font-weight: 700;">${formatTL(totalRowVal)}</td>
            <td style="text-align: right;">
              <button class="btn-icon-danger" data-delete-id="${item.id}" title="Ürünü Sil" aria-label="Ürünü Sil">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" width="16" height="16" style="stroke-width: 2;">
                  <polyline points="3 6 5 6 21 6"></polyline>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                </svg>
              </button>
            </td>
          </tr>
        `;
      }).join('');
    }

    // Toplam istatistikleri güncelle
    if (statItemCount) statItemCount.textContent = inventory.length + ' Çeşit';
    
    const totalQuantity = inventory.reduce((acc, curr) => acc + curr.quantity, 0);
    if (statTotalQty) statTotalQty.textContent = totalQuantity.toLocaleString('tr-TR');

    const totalPortfolioVal = inventory.reduce((acc, curr) => {
      const gross = curr.unitPrice * (1 + curr.taxRate / 100);
      return acc + (gross * curr.quantity);
    }, 0);
    if (statTotalVal) statTotalVal.textContent = formatTL(totalPortfolioVal);

    // Silme butonlarına olay dinleyicisi bağla
    const deleteButtons = tbody.querySelectorAll('[data-delete-id]');
    deleteButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idToDelete = parseInt(btn.getAttribute('data-delete-id'), 10);
        const index = inventory.findIndex(p => p.id === idToDelete);
        if (index === -1) return;
        const [removed] = inventory.splice(index, 1);
        applyFilters();

        // Silinen ürünü "Geri Al" ile eski yerine geri koyma imkânı
        showToast(`${removed.code} silindi.`, {
          type: 'info',
          actionLabel: 'Geri Al',
          duration: 6000,
          onAction: () => {
            inventory.splice(Math.min(index, inventory.length), 0, removed);
            applyFilters();
            showToast(`${removed.code} geri yüklendi.`);
          }
        });
      });
    });

    // Satır içi miktar artırma / azaltma butonları
    tbody.querySelectorAll('[data-qty-step]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = parseInt(btn.dataset.id, 10);
        const step = parseInt(btn.dataset.qtyStep, 10);
        const product = inventory.find(p => p.id === id);
        if (!product) return;

        const wasCritical = product.quantity < CRITICAL_LIMIT;
        product.quantity = Math.max(0, product.quantity + step);
        applyFilters();

        const valueEl = tbody.querySelector(`[data-qty-for="${id}"]`);
        if (valueEl) valueEl.classList.add('bump');

        if (!wasCritical && product.quantity < CRITICAL_LIMIT) {
          showToast(`Uyarı: ${product.code} kritik stok seviyesine düştü (${product.quantity} ${product.unit}).`, { type: 'error' });
        } else if (product.quantity === 0) {
          showToast(`${product.code} stoğu tükendi!`, { type: 'error' });
        }
      });
    });
  }

  // Arama filtresi (Türkçe karakter uyumlu, sonuç sayısı göstergeli)
  const searchInfo = document.getElementById('console-search-info');

  const filterCategory = document.getElementById('filter-category');
  const filterCritical = document.getElementById('filter-critical');
  const sortSelect = document.getElementById('sort-select');
  const sortableHeaders = document.querySelectorAll('.console-table th.sortable');

  // Sıralama ölçütleri: her biri üründen karşılaştırılacak değeri döndürür
  const sortGetters = {
    code: item => item.code,
    name: item => item.name,
    price: item => item.unitPrice,
    qty: item => item.quantity,
    total: item => item.unitPrice * (1 + item.taxRate / 100) * item.quantity
  };

  function sortItems(list, key, direction) {
    const getter = sortGetters[key];
    if (!getter) return list;
    const factor = direction === 'desc' ? -1 : 1;
    return [...list].sort((a, b) => {
      const va = getter(a);
      const vb = getter(b);
      if (typeof va === 'string') return va.localeCompare(vb, 'tr-TR') * factor;
      return (va - vb) * factor;
    });
  }

  // Arama + kategori filtresi + kritik stok filtresi + sıralama
  function applyFilters() {
    const term = normalizeTR(searchInput ? searchInput.value : '');
    const category = filterCategory ? filterCategory.value : 'all';
    const onlyCritical = filterCritical ? filterCritical.checked : false;

    let result = inventory.filter(item =>
      normalizeTR(item.name).includes(term) ||
      normalizeTR(item.code).includes(term) ||
      normalizeTR(item.location).includes(term) ||
      normalizeTR(item.category).includes(term)
    );

    if (category !== 'all') result = result.filter(item => item.category === category);
    if (onlyCritical) result = result.filter(item => item.quantity < CRITICAL_LIMIT);

    const sortValue = sortSelect ? sortSelect.value : 'default';
    if (sortValue !== 'default') {
      const [key, direction] = sortValue.split('-');
      result = sortItems(result, key, direction);
    }

    // Tablo başlıklarındaki sıralama okunu güncelle
    sortableHeaders.forEach(th => {
      th.classList.remove('sort-asc', 'sort-desc');
      if (sortValue !== 'default' && sortValue.startsWith(th.dataset.sortKey + '-')) {
        th.classList.add(sortValue.endsWith('-desc') ? 'sort-desc' : 'sort-asc');
      }
    });

    const isFiltered = term || category !== 'all' || onlyCritical;
    if (searchInfo) searchInfo.textContent = isFiltered ? `${result.length} sonuç` : '';
    render(result);
  }

  if (searchInput) {
    searchInput.addEventListener('input', applyFilters);
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        searchInput.value = '';
        applyFilters();
      }
    });
  }
  if (filterCategory) filterCategory.addEventListener('change', applyFilters);
  if (filterCritical) filterCritical.addEventListener('change', applyFilters);
  if (sortSelect) sortSelect.addEventListener('change', applyFilters);

  // Tablo başlığına tıklayınca sırala (tekrar tıklayınca yön değişir)
  sortableHeaders.forEach(th => {
    th.addEventListener('click', () => {
      if (!sortSelect) return;
      const key = th.dataset.sortKey;
      const current = sortSelect.value;
      const next = current === key + '-asc' ? key + '-desc' : key + '-asc';
      // Seçim kutusunda bu seçenek yoksa geçici olarak ekle
      if (!sortSelect.querySelector(`option[value="${next}"]`)) {
        const opt = document.createElement('option');
        opt.value = next;
        opt.textContent = th.textContent.trim() + (next.endsWith('-asc') ? ' (Artan)' : ' (Azalan)');
        sortSelect.appendChild(opt);
      }
      sortSelect.value = next;
      applyFilters();
    });
  });

  // Modal içindeki canlı vergi hesaplaması
  function updateModalTax() {
    if (!inpPrice || !inpTax || !modalTaxSum || !modalPriceSum) return;
    const price = parseFloat(inpPrice.value) || 0;
    const taxRate = parseFloat(inpTax.value) || 0;
    const taxVal = price * (taxRate / 100);
    const grossVal = price + taxVal;

    modalTaxSum.textContent = formatTL(taxVal);
    modalPriceSum.textContent = formatTL(grossVal);
  }

  if (inpPrice) inpPrice.addEventListener('input', updateModalTax);
  if (inpTax) inpTax.addEventListener('change', updateModalTax);

  // Modal Aç/Kapa
  const openModal = () => {
    if (modal) {
      modal.classList.add('active');
      updateModalTax();
    }
  };

  const closeModal = () => {
    if (modal) {
      modal.classList.remove('active');
      if (productForm) productForm.reset();
      updateModalTax();
    }
  };

  // Esc tuşu ile modalı kapat
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && modal.classList.contains('active')) closeModal();
  });

  if (btnOpenModal) btnOpenModal.addEventListener('click', openModal);
  if (btnCloseModal) btnCloseModal.addEventListener('click', closeModal);
  if (btnCancelModal) btnCancelModal.addEventListener('click', closeModal);

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
  }

  // Yeni Ürün Formu Kaydetme
  if (productForm) {
    productForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const newProduct = {
        id: Date.now(),
        code: document.getElementById('inp-code').value.trim().toUpperCase(),
        name: document.getElementById('inp-name').value.trim(),
        category: document.getElementById('inp-category').value,
        location: document.getElementById('inp-location').value.trim().toUpperCase(),
        quantity: parseInt(document.getElementById('inp-quantity').value, 10) || 1,
        unit: document.getElementById('inp-unit').value,
        unitPrice: parseFloat(document.getElementById('inp-price').value) || 0,
        taxRate: parseFloat(document.getElementById('inp-tax').value) || 0
      };

      // Aynı ürün kodu ile ikinci kayıt engellenir
      if (inventory.some(p => p.code === newProduct.code)) {
        showToast(`${newProduct.code} kodlu ürün zaten kayıtlı.`, { type: 'error' });
        const codeInput = document.getElementById('inp-code');
        if (codeInput) codeInput.focus();
        return;
      }

      inventory.push(newProduct);
      closeModal();
      applyFilters();
      showToast(`${newProduct.code} - ${newProduct.name} stoğa eklendi.`);
    });
  }

  // İlk render
  applyFilters();
}
