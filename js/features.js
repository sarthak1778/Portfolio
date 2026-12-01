/**
 * PORTFOLIO ENHANCEMENT ENGINE
 * 20 Interactive UX/UI, Accessibility, and Tracking Features
 * Sarthak Choudhary Portfolio
 */

// Paste your Formspree Form ID here (e.g., 'xyzwabcd')
const FORMSPREE_FORM_ID = '<FORMSPREE_FORM_ID>';

(function () {
  'use strict';

  // =========================================================================
  // UTILITY HELPERS
  // =========================================================================
  function $(selector) {
    return document.querySelector(selector);
  }

  function $$(selector) {
    return Array.from(document.querySelectorAll(selector));
  }

  function safeEscape(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // =========================================================================
  // 01. SKIP TO CONTENT LINK
  // =========================================================================
  function initSkipToContent() {
    const skipLink = $('#skipToContentLink');
    const mainEl = $('#main');
    if (skipLink && mainEl) {
      skipLink.addEventListener('click', (e) => {
        e.preventDefault();
        mainEl.tabIndex = -1;
        mainEl.focus({ preventScroll: false });
        mainEl.scrollIntoView({ behavior: 'smooth' });
      });
    }
  }

  // =========================================================================
  // 02. SCROLL PROGRESS BAR
  // =========================================================================
  function initScrollProgressBar() {
    const progressBar = $('#scrollProgressBar');
    if (!progressBar) return;

    let ticking = false;
    function updateProgress() {
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? Math.min(100, Math.max(0, (scrollY / docHeight) * 100)) : 0;
      progressBar.style.width = progress + '%';
      progressBar.setAttribute('aria-valuenow', Math.round(progress));
      ticking = false;
    }

    window.addEventListener('scroll', () => {
      if (!ticking) {
        window.requestAnimationFrame(updateProgress);
        ticking = true;
      }
    }, { passive: true });

    updateProgress();
  }

  // =========================================================================
  // 03. THEME INITIALIZATION (EDITORIAL LIGHT DEFAULT)
  // =========================================================================
  function initDarkMode() {
    let preferred = 'light';
    try {
      const stored = localStorage.getItem('sarthak_portfolio_theme');
      if (stored === 'light' || stored === 'dark') {
        preferred = stored;
      }
    } catch (e) { }
    document.documentElement.setAttribute('data-theme', preferred);
    document.documentElement.style.colorScheme = preferred;
  }

  // =========================================================================
  // 04. SIMPLE COOKIE BANNER
  // =========================================================================
  function initCookieBanner() {
    const banner = $('#cookieBanner');
    const acceptBtn = $('#cookieAcceptBtn');
    const declineBtn = $('#cookieDeclineBtn');
    const prefsBtn = $('#cookiePreferencesBtn');
    const footerLink = $('#footerCookieSettings');

    if (!banner) return;

    const consent = localStorage.getItem('sarthak_cookie_consent');
    if (!consent) {
      setTimeout(() => {
        banner.classList.add('show');
      }, 1200);
    }

    if (acceptBtn) {
      acceptBtn.addEventListener('click', () => {
        localStorage.setItem('sarthak_cookie_consent', 'all');
        banner.classList.remove('show');
        if (typeof window.showToast === 'function') {
          window.showToast('Preferences saved: All cookies & local storage enabled', 'success');
        }
      });
    }

    if (declineBtn) {
      declineBtn.addEventListener('click', () => {
        localStorage.setItem('sarthak_cookie_consent', 'essential');
        banner.classList.remove('show');
        if (typeof window.showToast === 'function') {
          window.showToast('Preferences saved: Essential storage only', 'info');
        }
      });
    }

    if (prefsBtn) {
      prefsBtn.addEventListener('click', () => {
        if (window.showConfirmModal) {
          window.showConfirmModal({
            title: 'Privacy & Storage Settings',
            message: 'Choose your storage preference. Essential storage remembers theme choice and search preferences. Analytics helps calculate anonymous visit counts without tracking identity.',
            confirmText: 'Accept All',
            cancelText: 'Essential Only',
            icon: '🔒',
            onConfirm: () => {
              localStorage.setItem('sarthak_cookie_consent', 'all');
              banner.classList.remove('show');
            },
            onCancel: () => {
              localStorage.setItem('sarthak_cookie_consent', 'essential');
              banner.classList.remove('show');
            }
          });
        }
      });
    }

    if (footerLink) {
      footerLink.addEventListener('click', (e) => {
        e.preventDefault();
        banner.classList.add('show');
      });
    }
  }

  // =========================================================================
  // 05. SITE SEARCH & COMMAND PALETTE
  // =========================================================================
  function initSiteSearch() {
    const searchModal = $('#searchModal');
    const searchInput = $('#siteSearchInput');
    const searchResults = $('#searchResultsList');
    const clearBtn = $('#searchClearBtn');
    const openBtns = $$('#siteSearchBtn, #mobileSearchBtn');
    const filterChips = $$('.search-chip');

    if (!searchModal || !searchInput || !searchResults) return;

    let activeFilter = 'all';
    let selectedIndex = -1;
    let currentMatches = [];

    // Build Search Index from DOM + PROFILE_DATA
    function buildSearchIndex() {
      const items = [];

      // 1. Page Sections
      const sections = [
        { title: '01 / Introduction', desc: 'Profile summary, positioning statement, academic record, Google Student Ambassador 2026', target: '#hero', type: 'sections' },
        { title: 'Overview & Highlights', desc: 'At a glance engineering highlights, core capstone summary, credentials', target: '#overview', type: 'sections' },
        { title: 'About Sarthak', desc: 'Embedded firmware, IoT hardware, MATLAB/Simulink, and engineering background', target: '#about', type: 'sections' },
        { title: '03 / Technical Capabilities', desc: 'Grouped electrical/control, embedded/IoT, software, AI/ML competencies & evidence table', target: '#skills', type: 'skills' },
        { title: '02 / Selected Engineering Work', desc: 'PMSM Hybrid ANN-PID capstone, IoT Smart Irrigation, Radar, Smart Fan, Voice ML, Commercial Web', target: '#projects', type: 'projects' },
        { title: 'Repositories & Code', desc: 'GitHub active repositories, source code commits, hardware schemas', target: '#github', type: 'projects' },
        { title: '04 / Experience & Leadership', desc: 'Google Student Ambassador 2026, Kreo, Susamskriti, Quillz, Team Electrimo, Aero India', target: '#experience', type: 'experience' },
        { title: '05 / Education & Credentials', desc: 'Sir MVIT 8.11 CGPA, MathWorks, Coursera, DeepLearning.AI, Postman certificates', target: '#certificates', type: 'certificates' },
        { title: '06 / Beyond Engineering', desc: 'Nature and macro photography portfolio (@_nature_156) and creative storytelling', target: '#creative-photography', type: 'sections' },
        { title: 'Frequently Asked Questions', desc: 'Internships, 2027 graduating batch availability, PMSM simulations, embedded hardware', target: '#faq', type: 'sections' },
        { title: 'Collaboration & Roles', desc: 'Engineering internships, embedded IoT prototyping, motor control consulting', target: '#work-with-me', type: 'sections' },
        { title: '07 / Contact & Inquiries', desc: 'Send structured inquiry via Formspree, call +91 93416 64156, direct email', target: '#contact', type: 'sections' }
      ];
      items.push(...sections);

      // 2. Profile Data (if available)
      if (window.PROFILE_DATA) {
        const pd = window.PROFILE_DATA;
        if (pd.projects) {
          pd.projects.forEach(p => {
            items.push({
              title: p.title,
              desc: p.summary || p.description || p.category,
              target: '#projects',
              type: 'projects',
              extra: p.technologies ? p.technologies.join(', ') : ''
            });
          });
        }
        if (pd.certifications) {
          pd.certifications.forEach(c => {
            items.push({
              title: c.name || c.title,
              desc: `Issued by ${c.issuer || c.organization} (${c.issueDate || c.year || 'Verified'})`,
              target: '#certificates',
              type: 'certificates'
            });
          });
        }
        if (pd.technicalSkills) {
          Object.values(pd.technicalSkills).forEach(cat => {
            if (cat.skills) {
              cat.skills.forEach(s => {
                items.push({
                  title: s.name,
                  desc: `${cat.category} • Related project: ${s.project || 'Embedded Architecture'}`,
                  target: '#skills',
                  type: 'skills'
                });
              });
            }
          });
        }
        if (Array.isArray(pd.experience)) {
          pd.experience.forEach(exp => {
            items.push({
              title: `${exp.role} — ${exp.organization}`,
              desc: `${exp.period || ''} • ${exp.description || ''}`.trim(),
              target: '#experience',
              type: 'experience'
            });
          });
        }
      }

      return items;
    }

    const searchIndex = buildSearchIndex();

    function openSearch() {
      searchModal.classList.add('open');
      searchModal.removeAttribute('inert');
      searchModal.setAttribute('aria-hidden', 'false');
      searchInput.value = '';
      selectedIndex = -1;
      renderResults('');
      setTimeout(() => searchInput.focus(), 50);
      document.body.style.overflow = 'hidden';
    }

    function closeSearch() {
      searchModal.classList.remove('open');
      searchModal.setAttribute('inert', '');
      searchModal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }

    function renderResults(query) {
      const q = query.trim().toLowerCase();
      clearBtn.style.display = q ? 'block' : 'none';

      let filtered = searchIndex;
      if (activeFilter !== 'all') {
        filtered = filtered.filter(item => item.type === activeFilter);
      }

      if (q) {
        filtered = filtered.filter(item => {
          return item.title.toLowerCase().includes(q) ||
            item.desc.toLowerCase().includes(q) ||
            (item.extra && item.extra.toLowerCase().includes(q));
        });
      }

      currentMatches = filtered.slice(0, 15);
      selectedIndex = currentMatches.length > 0 ? 0 : -1;

      if (currentMatches.length === 0) {
        searchResults.innerHTML = `
          <div class="search-empty-state">
            <p>No results found for "<strong>${safeEscape(query)}</strong>"</p>
            <p style="font-size: 12px; margin-top: 4px; color: var(--text-faint);">Try searching for "PMSM", "Simulink", "Arduino", "Google", "Certificates", or "Contact".</p>
          </div>
        `;
        return;
      }

      searchResults.innerHTML = currentMatches.map((item, idx) => `
        <div class="search-result-item ${idx === selectedIndex ? 'selected' : ''}" data-index="${idx}" data-target="${item.target}">
          <div>
            <div class="search-result-title">${highlightMatch(item.title, q)}</div>
            <div class="search-result-snippet">${highlightMatch(item.desc, q)}</div>
          </div>
          <span class="search-result-badge">${item.type}</span>
        </div>
      `).join('');

      // Click listener for items
      $$('.search-result-item').forEach(el => {
        el.addEventListener('click', () => {
          const target = el.getAttribute('data-target');
          selectItem(target);
        });
      });
    }

    function highlightMatch(text, query) {
      if (!query || !text) return safeEscape(text);
      const safeText = safeEscape(text);
      const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(${escapedQuery})`, 'gi');
      return safeText.replace(regex, '<mark style="background:var(--copper-soft); color:var(--copper); border-radius:2px; padding:0 2px;">$1</mark>');
    }

    function selectItem(target) {
      closeSearch();
      if (target && target.startsWith('#')) {
        const dest = $(target);
        if (dest) {
          dest.scrollIntoView({ behavior: 'smooth' });
          if (dest.tabIndex < 0) dest.tabIndex = -1;
          dest.focus();
        }
      }
    }

    // Open events
    openBtns.forEach(btn => btn.addEventListener('click', openSearch));

    // Global keyboard shortcut: Ctrl+K, Cmd+K, or "/"
    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (searchModal.classList.contains('open')) {
          closeSearch();
        } else {
          openSearch();
        }
      } else if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
        e.preventDefault();
        openSearch();
      } else if (e.key === 'Escape' && searchModal.classList.contains('open')) {
        closeSearch();
      }
    });

    // Modal navigation via arrow keys
    searchInput.addEventListener('keydown', (e) => {
      if (currentMatches.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        selectedIndex = (selectedIndex + 1) % currentMatches.length;
        updateSelectedVisual();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        selectedIndex = (selectedIndex - 1 + currentMatches.length) % currentMatches.length;
        updateSelectedVisual();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (selectedIndex >= 0 && currentMatches[selectedIndex]) {
          selectItem(currentMatches[selectedIndex].target);
        }
      }
    });

    function updateSelectedVisual() {
      const items = $$('.search-result-item');
      items.forEach((item, idx) => {
        item.classList.toggle('selected', idx === selectedIndex);
        if (idx === selectedIndex) {
          item.scrollIntoView({ block: 'nearest' });
        }
      });
    }

    searchInput.addEventListener('input', (e) => {
      renderResults(e.target.value);
    });

    clearBtn.addEventListener('click', () => {
      searchInput.value = '';
      searchInput.focus();
      renderResults('');
    });

    // Filter bar chips
    filterChips.forEach(chip => {
      chip.addEventListener('click', () => {
        filterChips.forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        activeFilter = chip.getAttribute('data-filter') || 'all';
        renderResults(searchInput.value);
      });
    });

    // Click outside search container to close
    searchModal.addEventListener('click', (e) => {
      if (e.target === searchModal) {
        closeSearch();
      }
    });
  }

  // =========================================================================
  // 06. EXPANDABLE FAQ ACCORDION
  // =========================================================================
  function initFAQ() {
    const faqItems = $$('.faq-item');
    faqItems.forEach(item => {
      const btn = item.querySelector('.faq-question-btn');
      if (!btn) return;

      btn.addEventListener('click', () => {
        const isOpen = item.classList.contains('active');
        // Close other accordion items for clean accordion behavior
        faqItems.forEach(other => {
          if (other !== item) {
            other.classList.remove('active');
            const otherBtn = other.querySelector('.faq-question-btn');
            if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
          }
        });

        item.classList.toggle('active', !isOpen);
        btn.setAttribute('aria-expanded', !isOpen ? 'true' : 'false');
      });
    });
  }

  // =========================================================================
  // 08. FORM SUCCESS & ERROR STATES
  // =========================================================================
  function initEnhancedForm() {
    const form = $('#directContactForm');
    const successCard = $('#formSuccessCard');
    const resetFormBtn = $('#resetFormBtn');
    const clearFormBtn = $('#clearFormBtn');

    if (!form) return;

    const nameInput = $('#contactSenderName');
    const emailInput = $('#contactSenderEmail');
    const msgInput = $('#contactBodyText');
    const topicInput = $('#contactTopic');
    const alertBox = $('#contactFormAlert');
    const submitBtn = $('#contactFormSubmitBtn');

    function showFormAlert(htmlMsg, isError = true) {
      if (!alertBox) return;
      alertBox.style.display = 'block';
      if (isError) {
        alertBox.style.background = 'rgba(244, 63, 94, 0.12)';
        alertBox.style.border = '1px solid #F43F5E';
        alertBox.style.color = '#F43F5E';
      } else {
        alertBox.style.background = 'rgba(94, 234, 212, 0.12)';
        alertBox.style.border = '1px solid var(--teal)';
        alertBox.style.color = 'var(--teal)';
      }
      alertBox.innerHTML = htmlMsg;
    }

    function hideFormAlert() {
      if (alertBox) {
        alertBox.style.display = 'none';
        alertBox.innerHTML = '';
      }
    }

    function validateField(input, errorId, validator, message) {
      const errorEl = $(errorId);
      const val = (input.value || '').trim();
      const isValid = validator(val);

      if (!isValid) {
        input.classList.add('input-has-error');
        if (errorEl) {
          errorEl.textContent = message;
          errorEl.style.display = 'block';
        }
      } else {
        input.classList.remove('input-has-error');
        if (errorEl) {
          errorEl.style.display = 'none';
        }
      }
      return isValid;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    // Real-time blur validation
    if (nameInput) {
      nameInput.addEventListener('blur', () => {
        validateField(nameInput, '#nameErrorMsg', v => v.length >= 2, 'Please enter your name (at least 2 characters)');
      });
    }

    if (emailInput) {
      emailInput.addEventListener('blur', () => {
        validateField(emailInput, '#emailErrorMsg', v => emailRegex.test(v), 'Please enter a valid email address');
      });
    }

    if (msgInput) {
      msgInput.addEventListener('blur', () => {
        validateField(msgInput, '#msgErrorMsg', v => v.length >= 10, 'Please enter a message of at least 10 characters');
      });
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      hideFormAlert();

      const isNameValid = validateField(nameInput, '#nameErrorMsg', v => v.length >= 2, 'Please enter your name (at least 2 characters)');
      const isEmailValid = validateField(emailInput, '#emailErrorMsg', v => emailRegex.test(v), 'Please enter a valid email address');
      const isMsgValid = validateField(msgInput, '#msgErrorMsg', v => v.length >= 10, 'Please enter a message of at least 10 characters');

      if (!isNameValid || !isEmailValid || !isMsgValid) {
        form.classList.remove('form-shake');
        void form.offsetWidth; // Force reflow
        form.classList.add('form-shake');
        showFormAlert('<strong>✕ Please check the highlighted fields</strong> before sending your message.', true);
        if (typeof window.showToast === 'function') {
          window.showToast('Please correct the highlighted fields in the form', 'error');
        }
        return;
      }

      const name = nameInput.value.trim();
      const email = emailInput.value.trim();
      const topic = topicInput ? topicInput.value : 'General Inquiry';
      const message = msgInput.value.trim();

      const originalBtnText = submitBtn ? submitBtn.textContent : 'Send Message';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending...';
      }

      try {
        const res = await fetch(`https://formspree.io/f/${FORMSPREE_FORM_ID.trim()}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify({ name, email, topic, message })
        });

        let payload = null;
        try {
          payload = await res.json();
        } catch (_) {
          payload = null;
        }

        if (!res.ok) {
          const detail = payload && Array.isArray(payload.errors) && payload.errors.length
            ? payload.errors.map(err => safeEscape(err.message || '')).filter(Boolean).join(', ')
            : `Submission failed (HTTP ${res.status}).`;
          throw new Error(detail);
        }

        form.reset();
        $$('.field-error-msg').forEach(el => { el.style.display = 'none'; });
        $$('.input-has-error').forEach(el => el.classList.remove('input-has-error'));

        if (successCard) {
          form.style.display = 'none';
          successCard.style.display = 'block';
          const senderNameEl = $('#successSenderName');
          if (senderNameEl) senderNameEl.textContent = name;
          const topicEl = $('#successTopic');
          if (topicEl) topicEl.textContent = topic;
        } else {
          showFormAlert('<strong>✓ Message sent - I reply within 12-24 hours.</strong>', false);
        }

        if (typeof window.showToast === 'function') {
          window.showToast('Message sent - I reply within 12-24 hours', 'success');
        }
      } catch (err) {
        const errMsg = err && err.message ? safeEscape(err.message) : 'Unable to send message right now.';
        showFormAlert(
          `<strong>✕ Could not send message:</strong> ${errMsg} You can reach me directly at <a href="mailto:sarthakchoudhary1778@gmail.com" style="color:var(--copper); font-weight:700;">sarthakchoudhary1778@gmail.com</a>.`,
          true
        );
        if (typeof window.showToast === 'function') {
          window.showToast('Failed to send message. Please try again.', 'error');
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalBtnText;
        }
      }
    });

    if (resetFormBtn) {
      resetFormBtn.addEventListener('click', () => {
        form.reset();
        hideFormAlert();
        form.style.display = 'block';
        if (successCard) successCard.style.display = 'none';
        $$('.field-error-msg').forEach(el => el.style.display = 'none');
        $$('.input-has-error').forEach(el => el.classList.remove('input-has-error'));
      });
    }

    if (clearFormBtn) {
      clearFormBtn.addEventListener('click', () => {
        if (nameInput.value || emailInput.value || msgInput.value) {
          if (window.showConfirmModal) {
            window.showConfirmModal({
              title: 'Clear inquiry form?',
              message: 'Are you sure you want to discard your entered message? This cannot be undone.',
              confirmText: 'Yes, clear form',
              cancelText: 'Keep writing',
              icon: '🗑️',
              onConfirm: () => {
                form.reset();
                hideFormAlert();
                $$('.field-error-msg').forEach(el => el.style.display = 'none');
                $$('.input-has-error').forEach(el => el.classList.remove('input-has-error'));
              }
            });
          } else {
            form.reset();
            hideFormAlert();
          }
        }
      });
    }
  }

  // =========================================================================
  // 09. REUSABLE CONFIRMATION MODALS
  // =========================================================================
  function initConfirmModal() {
    const modal = $('#confirmModal');
    const titleEl = $('#confirmModalTitle');
    const descEl = $('#confirmModalDesc');
    const iconEl = $('#confirmModalIcon');
    const confirmBtn = $('#confirmModalConfirmBtn');
    const cancelBtn = $('#confirmModalCancelBtn');

    if (!modal) return;

    let activeConfirmCallback = null;
    let activeCancelCallback = null;

    window.showConfirmModal = function (opts) {
      if (titleEl) titleEl.textContent = opts.title || 'Confirm Action';
      if (descEl) descEl.textContent = opts.message || 'Are you sure you want to proceed?';
      if (iconEl) iconEl.textContent = opts.icon || '⚠️';
      if (confirmBtn) confirmBtn.textContent = opts.confirmText || 'Confirm';
      if (cancelBtn) cancelBtn.textContent = opts.cancelText || 'Cancel';

      activeConfirmCallback = opts.onConfirm || null;
      activeCancelCallback = opts.onCancel || null;

      modal.classList.add('open');
      modal.removeAttribute('inert');
      modal.setAttribute('aria-hidden', 'false');
      if (confirmBtn) confirmBtn.focus();
    };

    function closeModal() {
      modal.classList.remove('open');
      modal.setAttribute('inert', '');
      modal.setAttribute('aria-hidden', 'true');
    }

    if (confirmBtn) {
      confirmBtn.addEventListener('click', () => {
        closeModal();
        if (activeConfirmCallback) activeConfirmCallback();
      });
    }

    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => {
        closeModal();
        if (activeCancelCallback) activeCancelCallback();
      });
    }

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeModal();
        if (activeCancelCallback) activeCancelCallback();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('open')) {
        closeModal();
        if (activeCancelCallback) activeCancelCallback();
      }
    });
  }

  // =========================================================================
  // 10. FLOATING CONTACT BUTTON & QUICK MENU
  // =========================================================================
  function initFloatingContact() {
    const wrap = $('#floatingContactWrap');
    const menu = $('#floatingContactMenu');
    const btn = $('#floatingContactBtn');
    const copyBtn = $('#floatingCopyEmailBtn');
    const formLink = $('#floatingJumpForm');

    if (!wrap || !btn) return;

    function setFloatingMenuOpen(isOpen) {
      wrap.classList.toggle('open', isOpen);
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      if (menu) {
        menu.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
        menu.toggleAttribute('inert', !isOpen);
      }
    }

    setFloatingMenuOpen(false);

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      setFloatingMenuOpen(!wrap.classList.contains('open'));
    });

    // Close on outside click
    document.addEventListener('click', (e) => {
      if (wrap.classList.contains('open') && !wrap.contains(e.target)) {
        setFloatingMenuOpen(false);
      }
    });

    // Close on ESC
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && wrap.classList.contains('open')) {
        setFloatingMenuOpen(false);
        btn.focus();
      }
    });

    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        navigator.clipboard.writeText('sarthakchoudhary1778@gmail.com').then(() => {
          if (typeof window.showToast === 'function') {
            window.showToast('Copied sarthakchoudhary1778@gmail.com to clipboard!', 'success');
          }
          setFloatingMenuOpen(false);
        });
      });
    }

    if (formLink) {
      formLink.addEventListener('click', () => {
        setFloatingMenuOpen(false);
        setTimeout(() => {
          const nameInput = $('#contactSenderName');
          if (nameInput) nameInput.focus();
        }, 600);
      });
    }
  }

  // =========================================================================
  // 11. UTM TRACKING ENGINE & SHARE LINK
  // =========================================================================
  function initUTMTracking() {
    const params = new URLSearchParams(window.location.search);
    const utmData = {};

    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref'].forEach(key => {
      if (params.has(key)) {
        utmData[key] = params.get(key);
      }
    });

    if (Object.keys(utmData).length > 0) {
      sessionStorage.setItem('portfolio_utm', JSON.stringify(utmData));
      window.__utmTrackingData = utmData;

      // Show welcome pill in hero if arrived from a campaign
      const source = utmData.utm_source || utmData.ref;
      if (source) {
        const heroActions = $('.hero-actions');
        if (heroActions && !$('#utmWelcomeBadge')) {
          const badge = document.createElement('div');
          badge.id = 'utmWelcomeBadge';
          badge.className = 'utm-welcome-badge';
          badge.innerHTML = `<span>👋 Welcome visitor via <strong>${safeEscape(source)}</strong></span>`;
          heroActions.parentNode.insertBefore(badge, heroActions);
        }
      }
    } else {
      const stored = sessionStorage.getItem('portfolio_utm');
      if (stored) {
        try {
          window.__utmTrackingData = JSON.parse(stored);
        } catch (e) { }
      }
    }

    // Share Portfolio Button with UTM parameters
    const shareBtns = $$('.btn-share-portfolio, #sharePortfolioBtn');
    shareBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const shareUrl = new URL('https://sarthak-choudhary.vercel.app/');
        shareUrl.searchParams.set('utm_source', 'shared_link');
        shareUrl.searchParams.set('utm_medium', 'direct_share');
        shareUrl.searchParams.set('utm_campaign', 'peer_network');

        if (navigator.share) {
          navigator.share({
            title: 'Sarthak Choudhary | EEE & Embedded Systems Portfolio',
            text: 'Explore the engineering portfolio of Sarthak Choudhary (Sir MVIT 8.11 CGPA, Google Student Ambassador 2026, PMSM simulations & IoT prototypes).',
            url: shareUrl.toString()
          }).catch(() => { });
        } else {
          navigator.clipboard.writeText(shareUrl.toString()).then(() => {
            if (typeof window.showToast === 'function') {
              window.showToast('Shareable portfolio link with tracking copied to clipboard!', 'success');
            }
          });
        }
      });
    });
  }

  // =========================================================================
  // 12. LAST UPDATED DATE FORMATTER
  // =========================================================================
  function initLastUpdated() {
    const lastUpdatedElements = $$('.last-updated-text, #footerLastUpdated, #heroLastUpdated');
    const now = new Date();
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const formatted = `${months[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;

    lastUpdatedElements.forEach(el => {
      el.textContent = `Updated: ${formatted} • v2.4 Verified`;
    });
  }

  // =========================================================================
  // 13. LOADING ANIMATIONS & SCROLL REVEAL
  // =========================================================================
  function initScrollReveal() {
    // Add reveal-on-scroll class to main sections and cards
    const targets = $$('.section-pad, .project-card, .cert-card, .service-card, .about-card, .faq-item');
    targets.forEach(el => el.classList.add('reveal-on-scroll'));

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
            obs.unobserve(entry.target);
          }
        });
      }, {
        threshold: 0.1,
        rootMargin: '0px 0px -40px 0px'
      });

      targets.forEach(el => observer.observe(el));
    } else {
      targets.forEach(el => el.classList.add('revealed'));
    }
  }

  // =========================================================================
  // 14. GENERIC COPY BUTTON HANDLER
  // =========================================================================
  function initCopyButtons() {
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-copy-text], [data-copy-target]');
      if (!btn) return;

      let textToCopy = btn.getAttribute('data-copy-text');
      const targetSelector = btn.getAttribute('data-copy-target');
      if (targetSelector) {
        const targetEl = $(targetSelector);
        if (targetEl) textToCopy = targetEl.textContent.trim();
      }

      if (!textToCopy) return;

      navigator.clipboard.writeText(textToCopy).then(() => {
        const originalText = btn.innerHTML;
        btn.classList.add('copied');
        btn.innerHTML = '<span>✓ Copied!</span>';
        if (typeof window.showToast === 'function') {
          window.showToast(`Copied "${textToCopy.substring(0, 32)}${textToCopy.length > 32 ? '...' : ''}" to clipboard!`, 'success');
        }
        setTimeout(() => {
          btn.innerHTML = originalText;
          btn.classList.remove('copied');
        }, 2200);
      }).catch(err => {
        console.error('Copy failed:', err);
      });
    });
  }

  // =========================================================================
  // 15. PRINT STYLESHEET TRIGGER
  // =========================================================================
  function initPrintTrigger() {
    const printBtns = $$('#printPortfolioBtn, .btn-print-portfolio');
    printBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        window.print();
      });
    });
  }

  // =========================================================================
  // INITIALIZE ALL 20 FEATURES ON DOM READY
  // =========================================================================
  document.addEventListener('DOMContentLoaded', () => {
    initSkipToContent();
    initScrollProgressBar();
    initDarkMode();
    initCookieBanner();
    initSiteSearch();
    initFAQ();
    initEnhancedForm();
    initConfirmModal();
    initFloatingContact();
    initUTMTracking();
    initLastUpdated();
    initScrollReveal();
    initCopyButtons();
    initPrintTrigger();
  });

})();
