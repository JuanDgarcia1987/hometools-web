/* Home Tools — interacciones de la home (carrito simple, búsqueda, filtros) */
(function () {
  'use strict';

  var WA = '584126724977';
  var STORAGE_KEY = 'hometools_cart_v1';
  var cart = {};
  try { cart = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}; } catch (e) { cart = {}; }

  var $ = function (s, ctx) { return (ctx || document).querySelector(s); };
  var $$ = function (s, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(s)); };

  function saveCart() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cart)); } catch (e) {} }
  function money(n) { return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

  /* ---------- Datos de productos desde las tarjetas ---------- */
  function readProducts() {
    var map = {};
    $$('.card').forEach(function (c) {
      map[c.dataset.sku] = {
        sku: c.dataset.sku,
        title: c.dataset.title,
        price: parseFloat(c.dataset.price),
        photo: c.dataset.photo
      };
    });
    return map;
  }
  var products = readProducts();

  /* ---------- Carrito ---------- */
  var cartEl = $('#cart'), overlay = $('#cartOverlay');
  function openCart() { document.body.classList.add('cart-open'); }
  function closeCart() { document.body.classList.remove('cart-open'); }

  window.__htAdd = function (sku, qty) {
    if (!products[sku]) return;
    cart[sku] = (cart[sku] || 0) + (qty || 1);
    saveCart(); renderCart(); openCart();
  };

  function renderCart() {
    var items = $('#cartItems'), count = 0, total = 0;
    var html = '';
    Object.keys(cart).forEach(function (sku) {
      var p = products[sku]; var q = cart[sku];
      if (!p || q <= 0) return;
      count += q; total += p.price * q;
      html += '<div class="cart-item" data-sku="' + sku + '">' +
        '<div class="cart-item__img"><img src="' + p.photo + '" alt=""></div>' +
        '<div class="cart-item__info">' +
          '<div class="cart-item__name">' + escapeHtml(p.title) + '</div>' +
          '<div class="cart-item__price">' + money(p.price) + ' c/u</div>' +
          '<div class="qty"><button type="button" data-dec aria-label="Restar">−</button><span>' + q + '</span><button type="button" data-inc aria-label="Sumar">+</button></div>' +
        '</div>' +
        '<button type="button" class="cart-item__rm" data-rm aria-label="Quitar">✕</button>' +
      '</div>';
    });
    items.innerHTML = html || '<div class="cart__empty">Tu carrito está vacío.<br>Agrega tus herramientas y pídelas por WhatsApp.</div>';
    $('#cartCount').textContent = count;
    $('#cartTotal').textContent = money(total);
    $('#cartCuotas').textContent = '6 cuotas de ' + money(total / 6) + ' con Cashea · 0% inicial';

    var lines = Object.keys(cart).filter(function (s) { return products[s] && cart[s] > 0; }).map(function (s) {
      var p = products[s];
      return '- ' + cart[s] + ' x ' + p.title + ' (' + p.sku + ') — ' + money(p.price * cart[s]);
    });
    var msg = lines.length
      ? 'Hola Home Tools 👋 Quiero hacer este pedido:\n' + lines.join('\n') + '\nTotal: ' + money(total) + '\n¿Puedo pagar con Cashea?'
      : 'Hola Home Tools 👋 Quiero información sobre sus productos.';
    $('#waCheckout').href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg);
  }

  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }

  document.addEventListener('click', function (e) {
    var add = e.target.closest('[data-add]');
    if (add) { window.__htAdd(add.dataset.add, 1); return; }
    var inc = e.target.closest('[data-inc]');
    if (inc) { var sk = inc.closest('.cart-item').dataset.sku; cart[sk]++; saveCart(); renderCart(); return; }
    var dec = e.target.closest('[data-dec]');
    if (dec) { var sk2 = dec.closest('.cart-item').dataset.sku; cart[sk2]--; if (cart[sk2] <= 0) delete cart[sk2]; saveCart(); renderCart(); return; }
    var rm = e.target.closest('[data-rm]');
    if (rm) { var sk3 = rm.closest('.cart-item').dataset.sku; delete cart[sk3]; saveCart(); renderCart(); return; }
  });

  $('#cartBtn').addEventListener('click', openCart);
  $('#cartClose').addEventListener('click', closeCart);
  overlay.addEventListener('click', closeCart);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeCart(); closeNav(); } });

  /* ---------- Búsqueda y filtro por categoría ---------- */
  var grid = $('#productGrid');
  var emptyMsg = $('#productsEmpty');
  var activeCat = null;

  function applyFilters() {
    var q = ($('#search').value || '').trim().toLowerCase();
    var visible = 0;
    $$('.card', grid).forEach(function (c) {
      var okText = !q || c.dataset.name.indexOf(q) !== -1;
      var okCat = !activeCat || c.dataset.cat === activeCat;
      var show = okText && okCat;
      c.style.display = show ? '' : 'none';
      if (show) visible++;
    });
    emptyMsg.style.display = visible ? 'none' : 'block';
  }

  $('#search').addEventListener('input', function () {
    activeCat = null;
    $$('.cat').forEach(function (c) { c.classList.remove('is-active'); });
    applyFilters();
    if (this.value.trim().length > 0) {
      var y = grid.getBoundingClientRect().top + window.pageYOffset - 140;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  });

  $$('.cat').forEach(function (c) {
    c.addEventListener('click', function () {
      activeCat = c.dataset.filter;
      $('#search').value = '';
      applyFilters();
      setTimeout(function () {
        var y = grid.getBoundingClientRect().top + window.pageYOffset - 140;
        window.scrollTo({ top: y, behavior: 'smooth' });
      }, 40);
    });
  });

  $$('a[href="#productos"]').forEach(function (a) {
    a.addEventListener('click', function () {
      activeCat = null; $('#search').value = ''; applyFilters();
      closeNav();
    });
  });

  /* ---------- Menú móvil ---------- */
  var nav = $('#mobileNav');
  function openNav() { nav.classList.add('is-open'); }
  function closeNav() { nav.classList.remove('is-open'); }
  $('#burger').addEventListener('click', openNav);
  $('#mobileClose').addEventListener('click', closeNav);
  $$('a', nav).forEach(function (a) { a.addEventListener('click', closeNav); });

  /* ---------- Header scroll ---------- */
  var header = $('.header');
  window.addEventListener('scroll', function () {
    header.classList.toggle('is-scrolled', window.scrollY > 10);
  }, { passive: true });

  renderCart();
})();
