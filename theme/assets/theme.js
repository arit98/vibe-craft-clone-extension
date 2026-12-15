/**
 * VibeCrafts Theme Core JavaScript
 * Handles: Cart AJAX, Quick Add, Carousels, Mobile Menu, Product Gallery, Variant Selection, PIN Checker, Accordions
 */
(function () {
  'use strict';

  function showToast(message) {
    const toast = document.getElementById('ToastNotification');
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
      toast.hidden = true;
    }, 3000);
  }

  function updateCartCount(count) {
    document.querySelectorAll('[data-cart-count]').forEach((el) => {
      el.textContent = count;
      el.hidden = count === 0;
    });
  }

  async function addToCart(variantId, quantity = 1, button = null) {
    if (!variantId) return;
    const originalText = button ? button.textContent : '';
    if (button) {
      button.disabled = true;
      button.textContent = 'Adding...';
    }

    try {
      const response = await fetch('/cart/add.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ id: Number(variantId), quantity: Number(quantity) }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.description || 'Could not add item to cart');
      }

      const cartRes = await fetch('/cart.js');
      const cart = await cartRes.json();
      updateCartCount(cart.item_count);
      showToast('Added to cart!');
    } catch (error) {
      showToast(error.message || 'Error adding to cart');
    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = originalText;
      }
    }
  }

  // Quick Add buttons on Product Cards
  document.addEventListener('click', (e) => {
    const quickAddBtn = e.target.closest('[data-quick-add]');
    if (quickAddBtn) {
      e.preventDefault();
      const variantId = quickAddBtn.getAttribute('data-variant-id');
      addToCart(variantId, 1, quickAddBtn);
    }
  });

  // Carousel Navigation
  document.querySelectorAll('[data-carousel]').forEach((carousel) => {
    const track = carousel.querySelector('[data-carousel-track]');
    const prevBtn = carousel.querySelector('[data-carousel-prev]');
    const nextBtn = carousel.querySelector('[data-carousel-next]');
    if (!track) return;

    const scrollAmount = () => Math.max(track.clientWidth * 0.75, 280);

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        track.scrollBy({ left: -scrollAmount(), behavior: 'smooth' });
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        track.scrollBy({ left: scrollAmount(), behavior: 'smooth' });
      });
    }
  });

  // Mobile Menu Drawer
  const menuToggle = document.querySelector('[data-mobile-menu-toggle]');
  const mobileDrawer = document.getElementById('MobileNavDrawer');
  const menuClose = document.querySelector('[data-mobile-menu-close]');

  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener('click', () => {
      const isOpen = mobileDrawer.classList.toggle('is-open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
      document.body.style.overflow = isOpen ? 'hidden' : '';
    });
  }

  if (menuClose && mobileDrawer) {
    menuClose.addEventListener('click', () => {
      mobileDrawer.classList.remove('is-open');
      if (menuToggle) menuToggle.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    });
  }

  // Close mobile drawer when clicking outside
  if (mobileDrawer) {
    mobileDrawer.addEventListener('click', (e) => {
      if (e.target === mobileDrawer) {
        mobileDrawer.classList.remove('is-open');
        if (menuToggle) menuToggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      }
    });
  }

  // Product Page: Gallery Thumbnails
  document.querySelectorAll('[data-product-gallery]').forEach((gallery) => {
    const mainImg = gallery.querySelector('[data-gallery-main]');
    const thumbs = gallery.querySelectorAll('[data-gallery-thumb]');
    if (!mainImg || !thumbs.length) return;

    thumbs.forEach((thumb) => {
      thumb.addEventListener('click', () => {
        const newSrc = thumb.getAttribute('data-full-src');
        const newAlt = thumb.getAttribute('data-alt') || '';
        if (newSrc) {
          // Add fade transition
          mainImg.style.opacity = '0.5';
          mainImg.onload = () => {
            mainImg.style.opacity = '1';
          };
          mainImg.src = newSrc;
          mainImg.alt = newAlt;
        }
        thumbs.forEach((t) => t.classList.remove('is-active'));
        thumb.classList.add('is-active');
      });
    });
  });

  // Product Page: Quantity Selector
  document.querySelectorAll('[data-quantity-selector]').forEach((selector) => {
    const input = selector.querySelector('input[name="quantity"]');
    const minus = selector.querySelector('[data-qty-minus]');
    const plus = selector.querySelector('[data-qty-plus]');
    if (!input) return;

    if (minus) {
      minus.addEventListener('click', () => {
        const val = parseInt(input.value, 10) || 1;
        if (val > 1) input.value = val - 1;
      });
    }
    if (plus) {
      plus.addEventListener('click', () => {
        const val = parseInt(input.value, 10) || 1;
        input.value = val + 1;
      });
    }
  });

  // Product Page: Variant Selector
  const productForm = document.querySelector('[data-product-form]');
  if (productForm) {
    const variantsJsonEl = document.getElementById('ProductVariantsJson');
    const variants = variantsJsonEl ? JSON.parse(variantsJsonEl.textContent) : [];
    const variantIdInput = productForm.querySelector('input[name="id"]');
    const priceEl = document.querySelector('[data-product-price]');
    const compareEl = document.querySelector('[data-product-compare-price]');
    const discountEl = document.querySelector('.product-info__discount');
    const addBtn = productForm.querySelector('[data-add-to-cart]');

    const updateSelectedVariant = () => {
      const selectedOptions = Array.from(productForm.querySelectorAll('[data-option-select]')).map((group) => {
        const checked = group.querySelector('input[type="radio"]:checked');
        return checked ? checked.value : null;
      });

      const matched = variants.find((v) =>
        v.options.every((opt, idx) => opt === selectedOptions[idx])
      );

      if (matched && variantIdInput) {
        variantIdInput.value = matched.id;
        if (priceEl && matched.price_formatted) priceEl.textContent = matched.price_formatted;
        if (compareEl) {
          if (matched.compare_at_price > matched.price && matched.compare_formatted) {
            compareEl.textContent = matched.compare_formatted;
            compareEl.hidden = false;
          } else {
            compareEl.hidden = true;
          }
        }
        if (discountEl) {
          if (matched.compare_at_price > matched.price) {
            const discountPct = Math.round((matched.compare_at_price - matched.price) * 100 / matched.compare_at_price);
            discountEl.textContent = `${discountPct}% OFF`;
            discountEl.style.display = 'inline-block';
          } else {
            discountEl.style.display = 'none';
          }
        }
        if (addBtn) {
          addBtn.disabled = !matched.available;
          addBtn.textContent = matched.available ? 'Add to Cart' : 'Sold Out';
        }
      }
    };

    productForm.addEventListener('change', (e) => {
      if (e.target.matches('input[type="radio"]')) {
        updateSelectedVariant();
      }
    });

    productForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const id = variantIdInput ? variantIdInput.value : null;
      const qtyInput = productForm.querySelector('input[name="quantity"]');
      const qty = qtyInput ? qtyInput.value : 1;
      addToCart(id, qty, addBtn);
    });
  }

  // PIN Code Delivery Checker
  const pinForm = document.querySelector('[data-pin-checker]');
  if (pinForm) {
    const pinInput = pinForm.querySelector('input[name="pincode"]');
    const pinResult = pinForm.querySelector('[data-pin-result]');
    pinForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const code = (pinInput.value || '').trim();
      if (!/^\d{6}$/.test(code)) {
        pinResult.textContent = 'Please enter a valid 6-digit PIN code.';
        pinResult.className = 'pin-checker__result is-error';
        return;
      }
      const deliveryDate = new Date();
      deliveryDate.setDate(deliveryDate.getDate() + 5);
      const formatted = deliveryDate.toLocaleDateString('en-IN', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });
      pinResult.textContent = `Free delivery available to ${code} by ${formatted}.`;
      pinResult.className = 'pin-checker__result is-success';
    });
  }

  // Accordions
  document.querySelectorAll('[data-accordion-trigger]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const expanded = trigger.getAttribute('aria-expanded') === 'true';
      trigger.setAttribute('aria-expanded', String(!expanded));
      const panel = trigger.nextElementSibling;
      if (panel) panel.hidden = expanded;
    });
  });

  // Sticky Header scroll effect
  const siteHeader = document.querySelector('.site-header[data-sticky-header]');
  if (siteHeader) {
    let lastScrollY = window.scrollY;
    let ticking = false;

    function onScroll() {
      const scrollY = window.scrollY;
      if (scrollY > 100) {
        siteHeader.classList.add('site-header--scrolled');
      } else {
        siteHeader.classList.remove('site-header--scrolled');
      }
      lastScrollY = scrollY;
      ticking = false;
    }

    window.addEventListener('scroll', () => {
      if (!ticking) {
        window.requestAnimationFrame(onScroll);
        ticking = true;
      }
    }, { passive: true });
  }

  // Close mega menu when clicking outside
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.site-nav__item.has-mega-menu')) {
      document.querySelectorAll('.site-nav__item.has-mega-menu').forEach((item) => {
        // Mega menu is CSS hover-based, no JS needed to close
      });
    }
  });

  // Smooth scroll for anchor links
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', function (e) {
      const targetId = this.getAttribute('href');
      if (targetId === '#') return;
      const target = document.querySelector(targetId);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
})();