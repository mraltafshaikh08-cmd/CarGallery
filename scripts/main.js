/* ==========================================================================
   CarGallery — Interactive Scroll, Panorama, Analytics & Anti-Spam Form JS
   ========================================================================== */

(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ------------------------------------------------------------------------
  // 1. Analytics & Consent-Gated GA4 Helper (Zero Secret Keys in Frontend)
  // ------------------------------------------------------------------------
  const GA_MEASUREMENT_ID = 'G-CARGALLERY00'; // Replace with live GA4 ID before launch
  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }

  function loadGA4() {
    if (document.getElementById('ga4-script') || GA_MEASUREMENT_ID === 'G-CARGALLERY00') {
      return;
    }
    const script = document.createElement('script');
    script.id = 'ga4-script';
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_MEASUREMENT_ID)}`;
    document.head.appendChild(script);
    gtag('js', new Date());
    gtag('config', GA_MEASUREMENT_ID, { anonymize_ip: true });
  }

  function trackEvent(eventName, params = {}) {
    window.dataLayer.push({ event: eventName, ...params });
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, params);
    }
  }

  document.querySelectorAll('[data-track]').forEach((el) => {
    el.addEventListener('click', () => {
      trackEvent(el.dataset.track, {
        label: el.dataset.trackLabel || el.textContent.trim().slice(0, 60),
      });
    });
  });

  // ------------------------------------------------------------------------
  // 2. Cookie Consent Banner
  // ------------------------------------------------------------------------
  const cookieBanner = document.getElementById('cookie-banner');
  const CONSENT_KEY = 'cg_cookie_consent_v1';

  if (cookieBanner) {
    const savedConsent = localStorage.getItem(CONSENT_KEY);
    if (!savedConsent) {
      cookieBanner.classList.add('is-visible');
    } else if (savedConsent === 'all') {
      loadGA4();
    }

    cookieBanner.querySelectorAll('[data-consent]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const choice = btn.dataset.consent;
        localStorage.setItem(CONSENT_KEY, choice);
        cookieBanner.classList.remove('is-visible');
        if (choice === 'all') {
          loadGA4();
          trackEvent('cookie_consent_accepted');
        }
      });
    });
  }

  // ------------------------------------------------------------------------
  // 3. Header Scroll State & Mobile Navigation
  // ------------------------------------------------------------------------
  const header = document.getElementById('site-header');
  const navToggle = document.getElementById('nav-toggle');
  const navLinks = document.getElementById('nav-links');

  const updateHeaderOnScroll = () => {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 32);
  };
  window.addEventListener('scroll', updateHeaderOnScroll, { passive: true });
  updateHeaderOnScroll();

  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
    });

    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // ------------------------------------------------------------------------
  // 4. Scroll-Driven Progress Fallback (when CSS scroll() is unsupported)
  // ------------------------------------------------------------------------
  const progressBar = document.querySelector('.scroll-progress');
  const supportsScrollTimeline =
    window.CSS &&
    CSS.supports('(animation-timeline: scroll()) and (animation-range: 0% 100%)');

  if (progressBar && !supportsScrollTimeline && !prefersReducedMotion) {
    const updateProgress = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
      progressBar.style.transform = `scaleX(${ratio})`;
    };
    window.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();
  }

  // ------------------------------------------------------------------------
  // 5. Video Play/Pause Accessibility Controls (WCAG 2.2.2)
  // ------------------------------------------------------------------------
  document.querySelectorAll('[data-video-toggle]').forEach((btn) => {
    const targetId = btn.dataset.videoToggle;
    const video = document.getElementById(targetId);
    if (!video) return;

    if (prefersReducedMotion) {
      video.pause();
      btn.textContent = 'Play Video';
    }

    btn.addEventListener('click', () => {
      if (video.paused) {
        video.play().catch(() => {});
        btn.textContent = 'Pause Video';
      } else {
        video.pause();
        btn.textContent = 'Play Video';
      }
      trackEvent('video_toggle', { video_id: targetId, paused: video.paused });
    });
  });

  // ------------------------------------------------------------------------
  // 6. 180-Degree Panoramic Showroom Scroller + Drag + Scroll Sync
  // ------------------------------------------------------------------------
  const panoViewport = document.getElementById('panorama-viewport');
  const panoRange = document.getElementById('panorama-range');

  if (panoViewport && panoRange) {
    const syncRangeFromScroll = () => {
      const max = panoViewport.scrollWidth - panoViewport.clientWidth;
      if (max > 0) {
        panoRange.value = String(Math.round((panoViewport.scrollLeft / max) * 100));
      }
    };

    panoRange.addEventListener('input', () => {
      const max = panoViewport.scrollWidth - panoViewport.clientWidth;
      panoViewport.scrollLeft = (Number(panoRange.value) / 100) * max;
    });

    panoViewport.addEventListener('scroll', syncRangeFromScroll, { passive: true });

    let isDragging = false;
    let startX = 0;
    let startScrollLeft = 0;

    panoViewport.addEventListener('pointerdown', (e) => {
      isDragging = true;
      startX = e.clientX;
      startScrollLeft = panoViewport.scrollLeft;
      panoViewport.setPointerCapture(e.pointerId);
    });

    panoViewport.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      panoViewport.scrollLeft = startScrollLeft - (e.clientX - startX);
    });

    const stopDrag = () => {
      isDragging = false;
    };
    panoViewport.addEventListener('pointerup', stopDrag);
    panoViewport.addEventListener('pointercancel', stopDrag);

    // Center panorama initially
    requestAnimationFrame(() => {
      const max = panoViewport.scrollWidth - panoViewport.clientWidth;
      if (max > 0) {
        panoViewport.scrollLeft = max * 0.35;
        syncRangeFromScroll();
      }
    });
  }

  // ------------------------------------------------------------------------
  // 7. Preview Marquee Pause/Play & Carousel Navigation
  // ------------------------------------------------------------------------
  const marqueeToggle = document.getElementById('marquee-toggle');
  const marquees = document.querySelectorAll('.marquee-wrapper');
  let marqueesPaused = false;

  if (marqueeToggle && marquees.length) {
    marqueeToggle.addEventListener('click', () => {
      marqueesPaused = !marqueesPaused;
      marquees.forEach((m) => m.classList.toggle('is-paused', marqueesPaused));
      marqueeToggle.textContent = marqueesPaused ? 'Resume Sliding' : 'Pause Sliding';
    });
  }

  const previewScroller = document.getElementById('preview-scroller');
  document.querySelectorAll('[data-carousel-dir]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!previewScroller) return;
      const dir = btn.dataset.carouselDir === 'next' ? 1 : -1;
      previewScroller.scrollBy({ left: dir * 360, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });
  });

  // ------------------------------------------------------------------------
  // 8. Structured Contact Form with Anti-Spam + Human Math Captcha
  // ------------------------------------------------------------------------
  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    const formLoadedAt = Date.now();
    const captchaPrompt = document.getElementById('captcha-prompt');
    const captchaInput = document.getElementById('captcha-answer');
    const formStatus = document.getElementById('form-status');

    let a = Math.floor(Math.random() * 6) + 2;
    let b = Math.floor(Math.random() * 5) + 1;
    const refreshCaptcha = () => {
      a = Math.floor(Math.random() * 6) + 2;
      b = Math.floor(Math.random() * 5) + 1;
      if (captchaPrompt) {
        captchaPrompt.textContent = `Human Check: ${a} + ${b} =`;
      }
    };
    refreshCaptcha();

    const showStatus = (message, isError = false) => {
      if (!formStatus) return;
      formStatus.textContent = message;
      formStatus.className = `form-status is-visible ${isError ? 'form-status--error' : 'form-status--success'}`;
    };

    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();

      // Honeypot check
      const hp = contactForm.querySelector('input[name="website"]');
      if (hp && hp.value.trim() !== '') {
        return;
      }

      // Time-trap check (< 2 seconds indicates automated bot)
      if (Date.now() - formLoadedAt < 2000) {
        showStatus('Please take a moment to complete the form before submitting.', true);
        return;
      }

      if (!contactForm.checkValidity()) {
        contactForm.reportValidity();
        return;
      }

      if (!captchaInput || Number(captchaInput.value.trim()) !== a + b) {
        showStatus('Incorrect verification answer. Please solve the simple sum.', true);
        captchaInput?.focus();
        return;
      }

      const data = new FormData(contactForm);
      const name = String(data.get('name') || '').trim();
      const phone = String(data.get('phone') || '').trim();
      const service = String(data.get('service') || '').trim();
      const model = String(data.get('model') || '').trim();
      const message = String(data.get('message') || '').trim();

      trackEvent('form_submit', { service });

      const waText = [
        `Hello CarGallery Jalgaon!`,
        `Name: ${name}`,
        `Phone: ${phone}`,
        `Inquiry: ${service}`,
        model ? `Preferred Car/Budget: ${model}` : '',
        message ? `Message: ${message}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const waUrl = `https://wa.me/919049599696?text=${encodeURIComponent(waText)}`;
      showStatus('Verified! Opening WhatsApp with your structured inquiry to CarGallery Jalgaon...', false);
      contactForm.reset();
      refreshCaptcha();

      window.open(waUrl, '_blank', 'noopener,noreferrer');
    });
  }
})();
