var CART_KEY = 'nyxtech_cart';

function getCart() {
  try {
    var raw = localStorage.getItem(CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) { return []; }
}

function saveCart(cart) {
  try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) { /* storage unavailable */ }
}

function addToCart(id, name, price) {
  var cart = getCart();
  var existing = cart.find(function (item) { return item.id === id; });
  if (existing) { existing.qty += 1; }
  else { cart.push({ id: id, name: name, price: price, qty: 1 }); }
  saveCart(cart);
  renderCart();
}

function removeFromCart(id) {
  var cart = getCart().filter(function (item) { return item.id !== id; });
  saveCart(cart);
  renderCart();
}

function cartTotal(cart) {
  return cart.reduce(function (sum, item) { return sum + item.price * item.qty; }, 0);
}

function formatNPR(n) {
  return 'NPR ' + n.toLocaleString('en-IN');
}

function renderCart() {
  var cart = getCart();
  var countEls = document.querySelectorAll('.cart-count');
  countEls.forEach(function (el) { el.textContent = cart.reduce(function (s, i) { return s + i.qty; }, 0); });

  var itemsEl = document.getElementById('cart-items');
  var totalEl = document.getElementById('cart-total-amount');
  if (!itemsEl) return;

  if (cart.length === 0) {
    itemsEl.innerHTML = '<p class="cart-empty">Your cart is empty. Browse the <a href="shop.html">shop</a> to add something.</p>';
  } else {
    itemsEl.innerHTML = cart.map(function (item) {
      return '<div class="cart-item">' +
        '<span>' + item.name + ' &times; ' + item.qty + '</span>' +
        '<span>' + formatNPR(item.price * item.qty) + '<br><button type="button" data-remove="' + item.id + '">Remove</button></span>' +
        '</div>';
    }).join('');
  }
  if (totalEl) totalEl.textContent = formatNPR(cartTotal(cart));
}

document.addEventListener('DOMContentLoaded', function () {

  /* 1. HERO SLIDER */
  var slider = document.querySelector('.hero-slider');
  if (slider) {
    var slides = Array.prototype.slice.call(slider.querySelectorAll('.slide'));
    var dotsWrap = slider.querySelector('.slider-dots');
    var current = 0, timer;

    function goTo(index) {
      slides[current].classList.remove('is-active');
      if (dotsWrap) dotsWrap.children[current].setAttribute('aria-current', 'false');
      current = (index + slides.length) % slides.length;
      slides[current].classList.add('is-active');
      if (dotsWrap) dotsWrap.children[current].setAttribute('aria-current', 'true');
    }
    function next() { goTo(current + 1); }
    function prev() { goTo(current - 1); }
    function restart() { clearInterval(timer); timer = setInterval(next, 5000); }

    if (dotsWrap) {
      slides.forEach(function (s, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', 'Show slide ' + (i + 1));
        b.setAttribute('aria-current', i === 0 ? 'true' : 'false');
        b.addEventListener('click', function () { goTo(i); restart(); });
        dotsWrap.appendChild(b);
      });
    }
    var nextBtn = slider.querySelector('.slider-arrow.next');
    var prevBtn = slider.querySelector('.slider-arrow.prev');
    if (nextBtn) nextBtn.addEventListener('click', function () { next(); restart(); });
    if (prevBtn) prevBtn.addEventListener('click', function () { prev(); restart(); });
    restart();
  }

  /* 2. CART */
  renderCart();

  document.querySelectorAll('.add-cart-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      addToCart(btn.getAttribute('data-id'), btn.getAttribute('data-name'), parseFloat(btn.getAttribute('data-price')));
      var original = btn.textContent;
      btn.textContent = 'Added ✓';
      btn.classList.add('added');
      setTimeout(function () { btn.textContent = original; btn.classList.remove('added'); }, 1200);
    });
  });

  var cartPanel = document.getElementById('cart-panel');
  var cartOverlay = document.getElementById('cart-overlay');
  function openCart() { if (cartPanel) cartPanel.classList.add('open'); if (cartOverlay) cartOverlay.classList.add('open'); }
  function closeCart() { if (cartPanel) cartPanel.classList.remove('open'); if (cartOverlay) cartOverlay.classList.remove('open'); }

  document.querySelectorAll('.cart-btn').forEach(function (btn) { btn.addEventListener('click', openCart); });
  var closeBtn = document.getElementById('cart-close');
  if (closeBtn) closeBtn.addEventListener('click', closeCart);
  if (cartOverlay) cartOverlay.addEventListener('click', closeCart);

  var itemsEl = document.getElementById('cart-items');
  if (itemsEl) {
    itemsEl.addEventListener('click', function (e) {
      if (e.target.matches('[data-remove]')) { removeFromCart(e.target.getAttribute('data-remove')); }
    });
  }

  var checkoutBtn = document.getElementById('cart-checkout');
  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', function () {
      if (getCart().length === 0) return;
      window.location.href = 'contact.html?order=1';
    });
  }

  /* 3. CONTACT FORM */
  var form = document.getElementById('contact-form');
  if (form) {
    var successBox = document.getElementById('form-success');

    // Prefill message with cart summary if arriving from "Checkout"
    var params = new URLSearchParams(window.location.search);
    if (params.get('order') === '1') {
      var cart = getCart();
      if (cart.length > 0) {
        var lines = cart.map(function (i) { return '- ' + i.name + ' x' + i.qty + ' (' + formatNPR(i.price * i.qty) + ')'; });
        var msgField = document.getElementById('cf-message');
        var subjField = document.getElementById('cf-subject');
        if (msgField) msgField.value = 'I would like to order:\n' + lines.join('\n') + '\nTotal: ' + formatNPR(cartTotal(cart)) + '\n\nPlease confirm availability and payment options.';
        if (subjField) subjField.value = 'Order enquiry';
        var note = document.getElementById('order-note');
        if (note) note.style.display = 'block';
      }
    }

    function setError(rowId, show) {
      var row = document.getElementById(rowId);
      if (row) row.classList.toggle('has-error', show);
    }
    function isValidEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var valid = true;

      var nameField = document.getElementById('cf-name');
      if (!nameField.value.trim()) { setError('row-name', true); valid = false; } else { setError('row-name', false); }

      var emailField = document.getElementById('cf-email');
      if (!isValidEmail(emailField.value.trim())) { setError('row-email', true); valid = false; } else { setError('row-email', false); }

      var phoneField = document.getElementById('cf-phone');
      if (phoneField.value.trim() && !/^[0-9+\-\s()]{7,}$/.test(phoneField.value.trim())) { setError('row-phone', true); valid = false; } else { setError('row-phone', false); }

      var subjectField = document.getElementById('cf-subject');
      if (!subjectField.value.trim()) { setError('row-subject', true); valid = false; } else { setError('row-subject', false); }

      var messageField = document.getElementById('cf-message');
      if (messageField.value.trim().length < 10) { setError('row-message', true); valid = false; } else { setError('row-message', false); }

      if (valid) {
        successBox.style.display = 'block';
        successBox.textContent = 'Thanks, ' + nameField.value.trim() + ' — your message has been noted. We reply within two business days.';
        var hadCart = params.get('order') === '1';
        form.reset();
        if (hadCart) { saveCart([]); renderCart(); }
        successBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        successBox.style.display = 'none';
      }
    });
  }

});

