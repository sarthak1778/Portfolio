/**
 * PORTFOLIO INTERACTIVE FEATURES ENGINE
 * Accessibility, Search, FAQ, Form Validation & Email Handoff, Quick Actions, Print
 * Sarthak Choudhary Portfolio
 */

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

  async function copyToClipboard(text) {
    if (typeof window.copyTextWithFallback === 'function') {
      return window.copyTextWithFallback(text);
    }
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {
        // fallback below
      }
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return Boolean(ok);
    } catch (_) {
      return false;
    }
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
    } catch (_) { }
    document.documentElement.setAttribute('data-theme', preferred);
    document.documentElement.style.colorScheme = preferred;
  }

  // =========================================================================
  // 04. SITE SEARCH & COMMAND PALETTE
  // =========================================================================
  function initSiteSearch() {
    const searchModal = $('#searchModal');
    const searchInput = $('#siteSearchInput');
    const searchResults = $('#searchResultsList');
    const clearBtn = $('#searchClearBtn');
    const closeBtn = $('#searchCloseBtn');
    const openBtns = $$('#siteSearchBtn');
    const filterChips = $$('.search-chip');

    if (!searchModal || !searchInput || !searchResults) return;

    let activeFilter = 'all';
    let selectedIndex = -1;
    let currentMatches = [];
    let lastSearchFocusEl = null;

    function buildSearchIndex() {
      const items = [];

      const sections = [
        { title: '01 / Introduction & Hero', desc: 'Profile summary, positioning statement, 8.11 CGPA academic record, Google Student Ambassador 2026', target: '#hero', type: 'sections' },
        { title: '01A / Overview & Highlights', desc: 'At a glance engineering highlights, completed PMSM capstone summary, GitHub & roles', target: '#overview', type: 'sections' },
        { title: '01B / About Sarthak', desc: 'EEE at Sir MVIT, embedded hardware, MATLAB/Simulink, Google Gemini workflows, leadership & photography', target: '#about', type: 'sections' },
        { title: '01C / Engineering Workflow & Applied AI', desc: 'Google Gemini, C++ debugging, AI-assisted problem-solving, hardware concept visualisation & validation discipline', target: '#engineering-workflow', type: 'sections' },
        { title: '02 / Selected Engineering Work', desc: 'PMSM Hybrid ANN-PID capstone, IoT Smart Irrigation, Radar, Smart Fan, Voice ML, Commercial Web', target: '#projects', type: 'projects' },
        { title: '03 / Technical Capabilities', desc: 'Electrical engineering, embedded & software, AI & analytics, management & communication competencies', target: '#skills', type: 'skills' },
        { title: '03B / GitHub Repositories', desc: 'Public GitHub repositories, codebases, and commit activity', target: '#github', type: 'projects' },
        { title: '04 / Experience & Leadership', desc: 'Google Student Ambassador 2026, Susamskriti Cultural Club, O3 Events, Aero India 2025, Team Electrimo', target: '#experience', type: 'experience' },
        { title: '04B / Leadership & Operations', desc: 'Sponsorship coordination, event logistics, stakeholder communication, and team collaboration records', target: '#leadership-operations', type: 'experience' },
        { title: '05 / Education & Credentials', desc: 'Sir MVIT 8.11 CGPA, MathWorks, Coursera, Siemens, Deloitte, EV MATLAB certificates', target: '#certificates', type: 'certificates' },
        { title: '05D / LinkedIn Milestones & Activity', desc: 'Curated LinkedIn announcements covering certifications, Google Gemini workflows, and GSA 2026', target: '#linkedin', type: 'sections' },
        { title: '06 / Beyond Engineering & Photography', desc: 'Nature and macro photography portfolio (@_nature_156) and visual storytelling', target: '#creative-photography', type: 'sections' },
        { title: '06B / Work With Me', desc: 'Engineering internships, embedded IoT prototyping, web showcases, visual media', target: '#work-with-me', type: 'sections' },
        { title: '06C / Frequently Asked Questions', desc: 'Internships, 2027 graduating batch availability, PMSM simulations, embedded hardware', target: '#faq', type: 'sections' },
        { title: '07 / Contact & Direct Inquiry', desc: 'Email draft handoff, call +91 93416 64156, WhatsApp, LinkedIn, Resume PDF', target: '#contact', type: 'sections' }
      ];
      items.push(...sections);

      if (window.PROFILE_DATA) {
        const pd = window.PROFILE_DATA;
        if (Array.isArray(pd.projects)) {
          pd.projects.forEach(p => {
            items.push({
              title: p.title,
              desc: p.cardSummary || p.problem || p.category,
              target: '#' + p.id,
              projectId: p.id,
              type: 'projects',
              extra: p.technologies ? p.technologies.join(', ') : ''
            });
          });
        }
        if (Array.isArray(pd.certifications)) {
          pd.certifications.forEach(c => {
            items.push({
              title: c.name || c.title,
              desc: `Issued by ${c.issuer || c.organization} (${c.issueDate || c.year || 'Verified'})`,
              target: '#certificates',
              certId: c.id,
              type: 'certificates',
              extra: Array.isArray(c.skills) ? c.skills.join(', ') : ''
            });
          });
        }
        if (pd.technicalSkills) {
          Object.values(pd.technicalSkills).forEach(cat => {
            if (Array.isArray(cat.skills)) {
              cat.skills.forEach(s => {
                items.push({
                  title: s.name,
                  desc: `${cat.category} • Related project: ${s.project || 'Engineering Architecture'}`,
                  target: s.link || '#skills',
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
      if (typeof window.closeMobileNav === 'function') {
        window.closeMobileNav();
      }
      if (!searchModal.classList.contains('open')) {
        lastSearchFocusEl = document.activeElement;
      }
      searchModal.classList.add('open');
      searchModal.removeAttribute('inert');
      searchModal.setAttribute('aria-hidden', 'false');
      searchInput.value = '';
      selectedIndex = -1;
      renderResults('');
      setTimeout(() => searchInput.focus(), 40);
      document.body.style.overflow = 'hidden';
    }

    function closeSearch(restoreFocus = true) {
      if (!searchModal.classList.contains('open')) return;
      if (document.activeElement && searchModal.contains(document.activeElement)) {
        document.activeElement.blur();
      }
      searchModal.classList.remove('open');
      searchModal.setAttribute('inert', '');
      searchModal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (restoreFocus && lastSearchFocusEl && typeof lastSearchFocusEl.focus === 'function') {
        lastSearchFocusEl.focus();
      }
      lastSearchFocusEl = null;
    }

    function renderResults(query) {
      const q = query.trim().toLowerCase();
      if (clearBtn) {
        clearBtn.style.display = q ? 'inline-flex' : 'none';
      }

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
        <div class="search-result-item ${idx === selectedIndex ? 'selected' : ''}" role="option" aria-selected="${idx === selectedIndex ? 'true' : 'false'}" data-index="${idx}" data-target="${safeEscape(item.target)}">
          <div>
            <div class="search-result-title">${highlightMatch(item.title, q)}</div>
            <div class="search-result-snippet">${highlightMatch(item.desc, q)}</div>
          </div>
          <span class="search-result-badge">${safeEscape(item.type)}</span>
        </div>
      `).join('');

      $$('.search-result-item').forEach(el => {
        el.addEventListener('click', () => {
          const idx = parseInt(el.getAttribute('data-index') || '-1', 10);
          const item = currentMatches[idx];
          if (item) {
            selectItem(item);
          }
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

    function selectItem(item) {
      closeSearch(false);
      if (!item) return;

      // If item belongs to a project, reset filter to 'all' so the card is visible
      if (item.projectId && typeof window.setProjectFilter === 'function') {
        window.setProjectFilter('all');
      }

      // If item belongs to a certificate, reset cert filter to 'all'
      if (item.certId) {
        const allCertPill = $('#certFilterBar .cert-filter-pill[data-filter="all"]');
        if (allCertPill && !allCertPill.classList.contains('active')) {
          allCertPill.click();
        }
        const certCard = document.querySelector(`.cert-card[data-cert-id="${CSS.escape(item.certId)}"]`);
        if (certCard) {
          certCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
          const viewBtn = certCard.querySelector('.cert-view-btn');
          if (viewBtn) viewBtn.focus({ preventScroll: true });
          return;
        }
      }

      function revealForMobile(dest) {
        if (!dest) return;

        // 1. Reveal inactive mobile tab when target lies in About, Workflow, or Skills
        const tabConfigs = [
          { selector: '#aboutGrid .about-card', barId: 'aboutTabsBar' },
          { selector: '#workflowGrid .workflow-pillar-card', barId: 'workflowTabsBar' },
          { selector: '#skillsGrid .skill-cat-card', barId: 'skillsTabsBar' },
        ];
        tabConfigs.forEach(({ selector, barId }) => {
          const card = dest.matches(selector) ? dest : dest.closest(selector);
          if (!card) return;
          const cards = Array.from(document.querySelectorAll(selector));
          const idx = cards.indexOf(card);
          if (idx < 0) return;
          const tabBtn = document.querySelector(`#${barId} .mobile-tab-btn[data-tab-index="${idx}"]`);
          if (tabBtn && !tabBtn.classList.contains('active')) {
            tabBtn.click();
          }
        });

        // 2. Expand Skill Traceability Matrix accordion if target is inside it
        const s2sWrap = document.getElementById('s2sTableWrap');
        if (s2sWrap && (dest === s2sWrap || s2sWrap.contains(dest))) {
          if (!s2sWrap.classList.contains('is-open')) {
            const toggleBtn = document.getElementById('s2sToggleBtn');
            if (toggleBtn) toggleBtn.click();
          }
        }

        // 3. Expand collapsed Experience card on mobile before scrolling
        const expCard = dest.matches('.exp-card') ? dest : dest.closest('.exp-card');
        if (expCard && !expCard.classList.contains('is-expanded')) {
          const expToggle = expCard.querySelector('.exp-mobile-toggle');
          if (expToggle) {
            expToggle.click();
          } else {
            expCard.classList.add('is-expanded');
          }
        }
      }

      const target = item.target;
      if (target && target.startsWith('#')) {
        const dest = $(target);
        if (dest) {
          revealForMobile(dest);
          dest.scrollIntoView({ behavior: 'smooth', block: item.projectId ? 'center' : 'start' });
          const trigger = item.projectId ? dest.querySelector('.case-study-trigger') : null;
          if (trigger) {
            trigger.focus({ preventScroll: true });
          } else {
            if (dest.tabIndex < 0) dest.tabIndex = -1;
            dest.focus({ preventScroll: true });
          }
        }
      }
    }

    openBtns.forEach(btn => btn.addEventListener('click', openSearch));
    if (closeBtn) closeBtn.addEventListener('click', () => closeSearch(true));

    window.addEventListener('keydown', (e) => {
      const otherModalOpen = Boolean($('.modal-overlay.open, .cert-modal-overlay.open'));
      const activeTag = document.activeElement ? document.activeElement.tagName : '';
      const isTyping = ['INPUT', 'TEXTAREA', 'SELECT'].includes(activeTag) || Boolean(document.activeElement && document.activeElement.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (searchModal.classList.contains('open')) {
          closeSearch(true);
        } else if (!otherModalOpen) {
          openSearch();
        }
      } else if (e.key === '/' && !isTyping && !otherModalOpen && !searchModal.classList.contains('open')) {
        e.preventDefault();
        openSearch();
      } else if (searchModal.classList.contains('open')) {
        if (e.key === 'Escape') {
          closeSearch(true);
        } else if (e.key === 'Tab' && typeof window.__trapModalFocus === 'function') {
          window.__trapModalFocus(searchModal, e);
        }
      }
    });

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
          selectItem(currentMatches[selectedIndex]);
        }
      }
    });

    function updateSelectedVisual() {
      const items = $$('.search-result-item');
      items.forEach((item, idx) => {
        const isSelected = idx === selectedIndex;
        item.classList.toggle('selected', isSelected);
        item.setAttribute('aria-selected', isSelected ? 'true' : 'false');
        if (isSelected) {
          item.scrollIntoView({ block: 'nearest' });
        }
      });
    }

    searchInput.addEventListener('input', (e) => {
      renderResults(e.target.value);
    });

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchInput.focus();
        renderResults('');
      });
    }

    filterChips.forEach(chip => {
      chip.addEventListener('click', () => {
        filterChips.forEach(c => {
          c.classList.remove('active');
          c.setAttribute('aria-pressed', 'false');
        });
        chip.classList.add('active');
        chip.setAttribute('aria-pressed', 'true');
        activeFilter = chip.getAttribute('data-filter') || 'all';
        renderResults(searchInput.value);
      });
    });

    searchModal.addEventListener('click', (e) => {
      if (e.target === searchModal) {
        closeSearch(true);
      }
    });
  }

  // =========================================================================
  // 05. EXPANDABLE FAQ ACCORDION
  // =========================================================================
  function initFAQ() {
    const faqItems = $$('.faq-item');
    faqItems.forEach(item => {
      const btn = item.querySelector('.faq-question-btn');
      const answer = item.querySelector('.faq-answer');
      if (!btn) return;

      const initiallyOpen = item.classList.contains('active');
      btn.setAttribute('aria-expanded', initiallyOpen ? 'true' : 'false');
      if (answer) {
        answer.toggleAttribute('inert', !initiallyOpen);
        answer.setAttribute('aria-hidden', initiallyOpen ? 'false' : 'true');
      }

      btn.addEventListener('click', () => {
        const isOpen = item.classList.contains('active');
        faqItems.forEach(other => {
          if (other !== item) {
            other.classList.remove('active');
            const otherBtn = other.querySelector('.faq-question-btn');
            const otherAns = other.querySelector('.faq-answer');
            if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
            if (otherAns) {
              otherAns.setAttribute('inert', '');
              otherAns.setAttribute('aria-hidden', 'true');
            }
          }
        });

        const nextOpen = !isOpen;
        item.classList.toggle('active', nextOpen);
        btn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
        if (answer) {
          answer.toggleAttribute('inert', !nextOpen);
          answer.setAttribute('aria-hidden', nextOpen ? 'false' : 'true');
        }
      });
    });
  }

  // =========================================================================
  // 06. CONTACT FORM VALIDATION, API DISPATCH & EMAIL-CLIENT FALLBACK
  // =========================================================================
  function initEnhancedForm() {
    const form = $('#directContactForm');
    const successCard = $('#formSuccessCard');
    const successIcon = $('#formSuccessIcon');
    const successTitle = $('#formSuccessTitle');
    const successDesc = $('#formSuccessDesc');
    const submitBtn = $('#contactFormSubmitBtn');
    const resetFormBtn = $('#resetFormBtn');
    const clearFormBtn = $('#clearFormBtn');
    const mailtoFallbackLink = $('#mailtoFallbackLink');
    const copyDraftBtn = $('#copyDraftBtn');
    const honeypotInput = $('#contactWebsiteField');

    if (!form) return;

    const nameInput = $('#contactSenderName');
    const emailInput = $('#contactSenderEmail');
    const msgInput = $('#contactBodyText');
    const topicInput = $('#contactTopic');
    const alertBox = $('#contactFormAlert');

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    let lastPreparedDraftText = '';
    const originalSubmitLabel = submitBtn ? submitBtn.textContent.trim() : 'Send Message ↗';

    function launchMailtoFallback(mailtoUrl) {
      if (typeof window.__interceptMailto === 'function') {
        window.__interceptMailto(mailtoUrl);
        return;
      }
      const tempLink = document.createElement('a');
      tempLink.href = mailtoUrl;
      tempLink.style.display = 'none';
      document.body.appendChild(tempLink);
      tempLink.click();
      document.body.removeChild(tempLink);
    }

    function showSuccessState({ name, topic, mode, mailtoUrl }) {
      const safeName = safeEscape(name);
      const safeTopic = safeEscape(topic);
      if (!successCard) {
        showFormAlert(
          mode === 'email-api'
            ? '<strong>✓ Message delivered directly</strong> to sarthakchoudhary1778@gmail.com.'
            : '<strong>✉ Email draft prepared</strong> — complete sending in your email application.',
          false
        );
        return;
      }

      if (mailtoFallbackLink) {
        mailtoFallbackLink.href = mailtoUrl;
        mailtoFallbackLink.style.display = mode === 'email-api' ? 'none' : 'inline-flex';
      }
      if (successIcon) {
        successIcon.textContent = mode === 'email-api' ? '✓' : '✉';
      }
      if (successTitle) {
        successTitle.textContent = mode === 'email-api'
          ? 'Message Delivered Directly'
          : 'Email Draft Prepared for Your Mail App';
      }
      if (successDesc) {
        successDesc.innerHTML = mode === 'email-api'
          ? `Thank you, <strong id="successSenderName">${safeName}</strong>! Your message regarding <strong id="successTopic">${safeTopic}</strong> has been sent directly to <strong>sarthakchoudhary1778@gmail.com</strong>.`
          : `Thank you, <strong id="successSenderName">${safeName}</strong>! Your email app has been prompted to open a pre-filled draft for <strong id="successTopic">${safeTopic}</strong> addressed to <strong>sarthakchoudhary1778@gmail.com</strong>. Complete sending in your email app—or use the options below if no mail client opened.`;
      } else {
        const senderNameEl = $('#successSenderName');
        if (senderNameEl) senderNameEl.textContent = name;
        const topicEl = $('#successTopic');
        if (topicEl) topicEl.textContent = topic;
      }

      form.style.display = 'none';
      successCard.style.display = 'block';
      if (resetFormBtn) resetFormBtn.focus();
    }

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

    function clearFieldErrors() {
      $$('.field-error-msg').forEach(el => { el.style.display = 'none'; });
      $$('.input-has-error').forEach(el => {
        el.classList.remove('input-has-error');
        el.removeAttribute('aria-invalid');
      });
    }

    function validateField(input, errorId, validator, message) {
      if (!input) return true;
      const errorEl = $(errorId);
      const val = (input.value || '').trim();
      const isValid = validator(val);

      if (!isValid) {
        input.classList.add('input-has-error');
        input.setAttribute('aria-invalid', 'true');
        if (errorEl) {
          errorEl.textContent = message;
          errorEl.style.display = 'block';
        }
      } else {
        input.classList.remove('input-has-error');
        input.removeAttribute('aria-invalid');
        if (errorEl) {
          errorEl.style.display = 'none';
        }
      }
      return isValid;
    }

    const nameValidator = v => v.length >= 2;
    const emailValidator = v => emailRegex.test(v);
    const msgValidator = v => v.length >= 10;

    if (nameInput) {
      nameInput.addEventListener('blur', () => validateField(nameInput, '#nameErrorMsg', nameValidator, 'Please enter your name (at least 2 characters)'));
      nameInput.addEventListener('input', () => {
        if (nameInput.classList.contains('input-has-error')) {
          validateField(nameInput, '#nameErrorMsg', nameValidator, 'Please enter your name (at least 2 characters)');
        }
      });
    }

    if (emailInput) {
      emailInput.addEventListener('blur', () => validateField(emailInput, '#emailErrorMsg', emailValidator, 'Please enter a valid email address'));
      emailInput.addEventListener('input', () => {
        if (emailInput.classList.contains('input-has-error')) {
          validateField(emailInput, '#emailErrorMsg', emailValidator, 'Please enter a valid email address');
        }
      });
    }

    if (msgInput) {
      msgInput.addEventListener('blur', () => validateField(msgInput, '#msgErrorMsg', msgValidator, 'Please enter a message of at least 10 characters'));
      msgInput.addEventListener('input', () => {
        if (msgInput.classList.contains('input-has-error')) {
          validateField(msgInput, '#msgErrorMsg', msgValidator, 'Please enter a message of at least 10 characters');
        }
      });
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      hideFormAlert();

      const isNameValid = validateField(nameInput, '#nameErrorMsg', nameValidator, 'Please enter your name (at least 2 characters)');
      const isEmailValid = validateField(emailInput, '#emailErrorMsg', emailValidator, 'Please enter a valid email address');
      const isMsgValid = validateField(msgInput, '#msgErrorMsg', msgValidator, 'Please enter a message of at least 10 characters');

      if (!isNameValid || !isEmailValid || !isMsgValid) {
        form.classList.remove('form-shake');
        void form.offsetWidth;
        form.classList.add('form-shake');
        showFormAlert('<strong>✕ Please check the highlighted fields</strong> before sending your inquiry.', true);
        if (!isNameValid && nameInput) nameInput.focus();
        else if (!isEmailValid && emailInput) emailInput.focus();
        else if (!isMsgValid && msgInput) msgInput.focus();

        if (typeof window.showToast === 'function') {
          window.showToast('Please correct the highlighted fields in the form', 'error');
        }
        return;
      }

      const name = nameInput.value.trim();
      const email = emailInput.value.trim();
      const topic = topicInput ? topicInput.value : 'General Inquiry';
      const message = msgInput.value.trim();
      const website = honeypotInput ? honeypotInput.value.trim() : '';

      const subjectText = `[Portfolio Inquiry] ${topic} - from ${name}`;
      const bodyText = `Hi Sarthak,\n\nName: ${name}\nEmail: ${email}\nTopic: ${topic}\n\nMessage:\n${message}\n\n---\nPrepared via sarthak-choudhary.vercel.app contact form.`;
      lastPreparedDraftText = `To: sarthakchoudhary1778@gmail.com\nSubject: ${subjectText}\n\n${bodyText}`;

      const mailtoUrl = `mailto:sarthakchoudhary1778@gmail.com?subject=${encodeURIComponent(subjectText)}&body=${encodeURIComponent(bodyText)}`;
      window.__lastPreparedMailto = mailtoUrl;

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending...';
      }

      try {
        let deliveredViaApi = false;
        if (window.location.protocol !== 'file:') {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 4000);
          try {
            const res = await fetch('/api/contact', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ name, email, topic, message, website }),
              signal: controller.signal
            });
            clearTimeout(timer);
            const json = await res.json().catch(() => ({}));

            if (res.ok && json && json.ok && (json.mode === 'email-api' || json.mode === 'filtered')) {
              deliveredViaApi = true;
              showSuccessState({ name, topic, mode: 'email-api', mailtoUrl });
              if (typeof window.showToast === 'function') {
                window.showToast('Message delivered directly to Sarthak!', 'success');
              }
              return;
            }

            if ((res.status === 400 || res.status === 429) && json && json.error && json.mode !== 'mailto-fallback') {
              showFormAlert(`<strong>✕ Unable to send:</strong> ${safeEscape(json.error)}`, true);
              if (typeof window.showToast === 'function') {
                window.showToast(json.error, 'error');
              }
              return;
            }
          } catch (_) {
            clearTimeout(timer);
          }
        }

        if (!deliveredViaApi) {
          launchMailtoFallback(mailtoUrl);
          showSuccessState({ name, topic, mode: 'mailto-fallback', mailtoUrl });
          if (typeof window.showToast === 'function') {
            window.showToast('Email draft prepared! Opening your email client...', 'success');
          }
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalSubmitLabel;
        }
      }
    });

    if (copyDraftBtn) {
      copyDraftBtn.addEventListener('click', async () => {
        if (!lastPreparedDraftText) return;
        const copied = await copyToClipboard(lastPreparedDraftText);
        if (copied) {
          const orig = copyDraftBtn.textContent;
          copyDraftBtn.textContent = '✓ Draft Copied!';
          if (typeof window.showToast === 'function') {
            window.showToast('Formatted message copied to clipboard!', 'success');
          }
          setTimeout(() => { copyDraftBtn.textContent = orig; }, 2200);
        } else if (typeof window.showToast === 'function') {
          window.showToast('Could not copy automatically. Email: sarthakchoudhary1778@gmail.com', 'error');
        }
      });
    }

    if (resetFormBtn) {
      resetFormBtn.addEventListener('click', () => {
        form.reset();
        hideFormAlert();
        clearFieldErrors();
        lastPreparedDraftText = '';
        form.style.display = 'block';
        if (successCard) successCard.style.display = 'none';
        if (nameInput) nameInput.focus();
      });
    }

    if (clearFormBtn) {
      clearFormBtn.addEventListener('click', () => {
        form.reset();
        hideFormAlert();
        clearFieldErrors();
        if (nameInput) nameInput.focus();
        if (typeof window.showToast === 'function') {
          window.showToast('Inquiry form cleared', 'info');
        }
      });
    }
  }

  // =========================================================================
  // 07. FLOATING CONTACT BUTTON & QUICK ACTIONS MENU
  // =========================================================================
  function initFloatingContact() {
    const wrap = $('#floatingContactWrap');
    const menu = $('#floatingContactMenu');
    const btn = $('#floatingContactBtn');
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

    if (menu) {
      menu.querySelectorAll('.floating-menu-item').forEach(item => {
        item.addEventListener('click', () => {
          setFloatingMenuOpen(false);
        });
      });
    }

    document.addEventListener('click', (e) => {
      if (wrap.classList.contains('open') && !wrap.contains(e.target)) {
        setFloatingMenuOpen(false);
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && wrap.classList.contains('open')) {
        setFloatingMenuOpen(false);
        btn.focus();
      }
    });

    if (formLink) {
      formLink.addEventListener('click', () => {
        setFloatingMenuOpen(false);
        setTimeout(() => {
          const nameInput = $('#contactSenderName');
          const resetBtn = $('#resetFormBtn');
          if (nameInput && nameInput.offsetParent !== null) {
            nameInput.focus();
          } else if (resetBtn && resetBtn.offsetParent !== null) {
            resetBtn.focus();
          }
        }, 450);
      });
    }
  }

  // =========================================================================
  // 08. SCROLL REVEAL
  // =========================================================================
  function initScrollReveal() {
    const targets = $$('.section-pad, .project-card, .cert-card, .about-card, .faq-item');
    const revealVisibleOrPassed = () => {
      const vh = window.innerHeight || 900;
      targets.forEach(el => {
        const rect = el.getBoundingClientRect();
        if (rect.top <= vh) {
          el.classList.add('revealed');
        }
      });
    };

    targets.forEach(el => el.classList.add('reveal-on-scroll'));
    revealVisibleOrPassed();

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
          if (entry.isIntersecting || entry.boundingClientRect.top <= (window.innerHeight || 900)) {
            entry.target.classList.add('revealed');
            obs.unobserve(entry.target);
          }
        });
      }, {
        threshold: 0.08,
        rootMargin: '0px 0px -20px 0px'
      });

      targets.forEach(el => {
        if (!el.classList.contains('revealed')) {
          observer.observe(el);
        }
      });
      window.addEventListener('hashchange', () => setTimeout(revealVisibleOrPassed, 80));
      window.addEventListener('load', () => setTimeout(revealVisibleOrPassed, 80));
    } else {
      targets.forEach(el => el.classList.add('revealed'));
    }
  }

  // =========================================================================
  // 09. GENERIC COPY BUTTON HANDLER
  // =========================================================================
  function initCopyButtons() {
    document.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-copy-text], [data-copy-target]');
      if (!btn) return;

      let textToCopy = btn.getAttribute('data-copy-text');
      const targetSelector = btn.getAttribute('data-copy-target');
      if (targetSelector) {
        const targetEl = $(targetSelector);
        if (targetEl) textToCopy = targetEl.textContent.trim();
      }

      if (!textToCopy) return;

      const copied = await copyToClipboard(textToCopy);
      if (copied) {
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
      } else if (typeof window.showToast === 'function') {
        window.showToast('Copy failed. Please copy manually.', 'error');
      }
    });
  }

  // =========================================================================
  // 10. PRINT STYLESHEET TRIGGER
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
  // INITIALIZE ALL FEATURES ON DOM READY
  // =========================================================================
  document.addEventListener('DOMContentLoaded', () => {
    initSkipToContent();
    initScrollProgressBar();
    initDarkMode();
    initSiteSearch();
    initFAQ();
    initEnhancedForm();
    initFloatingContact();
    initScrollReveal();
    initCopyButtons();
    initPrintTrigger();
  });

})();
