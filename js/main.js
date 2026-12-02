// Core Portfolio Client Controller (Extracted from index.html)
// ---------- Theme Switcher Controller ----------
function initTheme() {
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const themeIcon = document.getElementById('themeIcon');
  const themeMeta = document.getElementById('themeColorMeta');

  function updateThemeUI(isDark) {
    if (themeIcon) themeIcon.textContent = isDark ? '☀' : '☾';
    if (themeMeta) themeMeta.setAttribute('content', isDark ? '#0B132B' : '#F2F0E9');
    if (themeToggleBtn) {
      themeToggleBtn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
      themeToggleBtn.setAttribute('aria-label', isDark ? 'Switch to light editorial theme' : 'Switch to dark navy theme');
      themeToggleBtn.title = isDark ? 'Switch to Light Editorial Theme' : 'Switch to Dark Navy Theme';
    }
  }

  const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
  updateThemeUI(currentTheme === 'dark');

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const nextTheme = isDark ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', nextTheme);
      document.documentElement.style.colorScheme = nextTheme;
      try { localStorage.setItem('sarthak_portfolio_theme', nextTheme); } catch (e) { }
      updateThemeUI(nextTheme === 'dark');
    });
  }
}

// ---------- Navigation Controller (Sticky, Scroll-Spy, Mobile Drawer & Back-to-Top) ----------
function initNavigation() {
  const menuToggle = document.getElementById('menuToggle');
  const primaryNav = document.getElementById('primaryNav');
  const navBackdrop = document.getElementById('navBackdrop');
  const topbar = document.querySelector('.topbar');
  const backToTopBtn = document.getElementById('backToTopBtn');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));

  function closeNav() {
    if (!primaryNav) return;
    primaryNav.classList.remove('open');
    if (menuToggle) menuToggle.setAttribute('aria-expanded', 'false');
    if (navBackdrop) navBackdrop.classList.remove('active');
    document.body.style.overflow = '';
  }

  window.closeMobileNav = closeNav;

  function openNav() {
    if (!primaryNav) return;
    primaryNav.classList.add('open');
    if (menuToggle) menuToggle.setAttribute('aria-expanded', 'true');
    if (navBackdrop) navBackdrop.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  // Mobile Drawer Controller
  if (menuToggle && primaryNav) {
    menuToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = primaryNav.classList.contains('open');
      if (isOpen) {
        closeNav();
      } else {
        openNav();
      }
    });

    if (navBackdrop) {
      navBackdrop.addEventListener('click', closeNav);
    }

    navLinks.forEach(link => {
      link.addEventListener('click', () => {
        closeNav();
      });
    });

    const mobileSocialBtns = Array.from(document.querySelectorAll('.nav-social-btn'));
    mobileSocialBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        closeNav();
      });
    });

    document.addEventListener('click', (e) => {
      if (!primaryNav.classList.contains('open')) return;
      if (primaryNav.contains(e.target) || menuToggle.contains(e.target)) return;
      closeNav();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && primaryNav.classList.contains('open')) {
        closeNav();
        menuToggle.focus();
      }
    });
  }

  // Floating Back to Top Button
  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({
        top: 0,
        behavior: prefersReduced ? 'auto' : 'smooth'
      });
    });
  }

  // Section-to-Nav-Target Mapping (aligned with 8 primary nav items in DOM order)
  const sectionNavMap = {
    'hero': '#hero',
    'overview': '#about',
    'about': '#about',
    'engineering-workflow': '#about',
    'projects': '#projects',
    'pmsm-major': '#projects',
    'skills': '#skills',
    'github': '#skills',
    'experience': '#experience',
    'leadership-operations': '#experience',
    'education': '#certificates',
    'certificates': '#certificates',
    'certifications': '#certificates',
    'recognition': '#certificates',
    'linkedin': '#certificates',
    'creative-photography': '#creative-photography',
    'work-with-me': '#contact',
    'faq': '#contact',
    'contact': '#contact'
  };

  const trackedSections = Object.keys(sectionNavMap).map(id => {
    const el = document.getElementById(id);
    return el ? { id, el, targetHref: sectionNavMap[id] } : null;
  }).filter(Boolean);

  function setActiveTarget(targetHref) {
    navLinks.forEach(l => {
      const isMatch = l.getAttribute('href') === targetHref;
      l.classList.toggle('active', isMatch);
      if (isMatch) {
        l.setAttribute('aria-current', 'page');
      } else {
        l.removeAttribute('aria-current');
      }
    });
  }

  // Smooth scroll click handler for nav links
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (href && href.startsWith('#')) {
        const targetEl = document.getElementById(href.slice(1));
        if (targetEl) {
          e.preventDefault();
          setActiveTarget(href);
          const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          targetEl.scrollIntoView({
            behavior: prefersReduced ? 'auto' : 'smooth'
          });
          if (history.pushState) {
            history.pushState(null, '', href);
          }
        }
      }
    });
  });

  // Optimized Scroll-Spy & Sticky Header State Handler
  let isTicking = false;
  function handleScroll() {
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const windowHeight = window.innerHeight;
    const docHeight = document.documentElement.scrollHeight;

    // 1. Topbar scrolled elevation
    if (topbar) {
      topbar.classList.toggle('scrolled', scrollY > 20);
    }

    // 2. Back to top button visibility
    if (backToTopBtn) {
      backToTopBtn.classList.toggle('visible', scrollY > 350);
    }

    // 3. Scroll-spy detection
    // Top boundary: First section (Home)
    if (scrollY < 140) {
      setActiveTarget('#hero');
      return;
    }

    // Bottom boundary: Last section (Contact)
    if (scrollY + windowHeight >= docHeight - 70) {
      setActiveTarget('#contact');
      return;
    }

    // Proximity detection (header offset threshold ~170px)
    const headerOffset = 170;
    let activeTarget = null;

    for (let i = 0; i < trackedSections.length; i++) {
      const rect = trackedSections[i].el.getBoundingClientRect();
      if (rect.top <= headerOffset && rect.bottom > headerOffset) {
        activeTarget = trackedSections[i].targetHref;
        break;
      }
    }

    if (!activeTarget) {
      for (let i = trackedSections.length - 1; i >= 0; i--) {
        const rect = trackedSections[i].el.getBoundingClientRect();
        if (rect.top <= headerOffset) {
          activeTarget = trackedSections[i].targetHref;
          break;
        }
      }
    }

    if (activeTarget) {
      setActiveTarget(activeTarget);
    }
  }

  window.addEventListener('scroll', () => {
    if (!isTicking) {
      window.requestAnimationFrame(() => {
        handleScroll();
        isTicking = false;
      });
      isTicking = true;
    }
  }, { passive: true });

  // Initial check on load, hash navigation, and full page restore
  handleScroll();
  window.addEventListener('load', () => {
    if (window.location.hash && window.location.hash.length > 1) {
      const hashTarget = document.getElementById(window.location.hash.slice(1));
      if (hashTarget) {
        hashTarget.scrollIntoView({ behavior: 'auto' });
      }
    }
    setTimeout(handleScroll, 60);
  });
  window.addEventListener('hashchange', () => setTimeout(handleScroll, 60));
}

// ---------- Shared Clipboard Helper ----------
window.copyTextWithFallback = async function (text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (_) {
      // Fall through to execCommand fallback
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
};

// ---------- Shared Modal Focus Trap Helper ----------
window.__trapModalFocus = function (modalEl, e) {
  if (e.key !== 'Tab' || !modalEl) return;
  const focusables = Array.from(
    modalEl.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
  ).filter(el => el.offsetParent !== null && !el.closest('[inert]'));
  if (focusables.length === 0) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
};

// ---------- Toast Controller ----------
function showToast(msg, type = 'info') {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.className = 'toast show toast-' + type;
  let icon = '';
  if (type === 'success') {
    icon = '<span class="toast-icon toast-icon-success">✓</span> ';
  } else if (type === 'error') {
    icon = '<span class="toast-icon toast-icon-error">✕</span> ';
  } else {
    icon = '<span class="toast-icon toast-icon-info">ℹ</span> ';
  }
  toast.innerHTML = icon + '<span>' + escapeHtml(msg) + '</span>';
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 3500);
}

// ---------- Copy Email Feature ----------
function initCopyEmail() {
  const copyBtn = document.getElementById('copyEmailBtn');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const copied = await window.copyTextWithFallback('sarthakchoudhary1778@gmail.com');
      if (copied) {
        copyBtn.textContent = 'Copied!';
        copyBtn.classList.add('copied');
        showToast('Email address copied to clipboard!', 'success');
        setTimeout(() => {
          copyBtn.textContent = 'Copy';
          copyBtn.classList.remove('copied');
        }, 2200);
      } else {
        showToast('Could not copy automatically. Email: sarthakchoudhary1778@gmail.com', 'error');
      }
    });
  }
}

// ---------- Direct Contact Message Controller ----------
// Handled by email-client handoff in js/features.js (initEnhancedForm)

// ---------- Render Static Master Profile Sections ----------
function renderProfileContent() {
  const data = window.PROFILE_DATA;
  if (!data) return;

  // 1. Credibility Strip
  const credEl = document.getElementById('credibilityStrip');
  if (credEl && Array.isArray(data.credibilityIndicators)) {
    credEl.innerHTML = data.credibilityIndicators.map(c => `
      <div class="cred-item">
        <div class="cred-val">${escapeHtml(c.value)}</div>
        <div class="cred-lbl">${escapeHtml(c.label)}</div>
      </div>
    `).join('');
  }

  // 2. About Paragraphs, Areas & Engineering Workflow Subsection
  const aboutLeadEl = document.getElementById('aboutLead');
  if (aboutLeadEl && data.personal && Array.isArray(data.personal.aboutParagraphs)) {
    aboutLeadEl.innerHTML = data.personal.aboutParagraphs.map(p => `<p>${escapeHtml(p)}</p>`).join('');
  }

  const aboutEl = document.getElementById('aboutGrid');
  if (aboutEl && Array.isArray(data.aboutAreas)) {
    aboutEl.innerHTML = data.aboutAreas.map(a => `
      <div class="about-card">
        <div class="about-card-title">${escapeHtml(a.title)}</div>
        <div class="about-card-desc">${escapeHtml(a.summary)}</div>
        <div class="tech-pill-list">
          ${a.technologies.map(t => `<span class="tech-pill">${escapeHtml(t)}</span>`).join('')}
        </div>
      </div>
    `).join('');
    setupMobileTabs({
      barId: 'aboutTabsBar',
      containerId: 'aboutGrid',
      itemSelector: '.about-card',
      shortLabels: ['Embedded', 'IoT', 'Control', 'AI / ML', 'Software']
    });
  }

  if (data.engineeringWorkflow) {
    const wfTitle = document.getElementById('workflowTitle');
    const wfDesc = document.getElementById('workflowDesc');
    const wfGrid = document.getElementById('workflowGrid');
    const wfNote = document.getElementById('workflowBoundaryNote');
    if (wfTitle && data.engineeringWorkflow.title) wfTitle.textContent = data.engineeringWorkflow.title;
    if (wfDesc && data.engineeringWorkflow.description) wfDesc.textContent = data.engineeringWorkflow.description;
    if (wfNote && data.engineeringWorkflow.validationNote) {
      wfNote.innerHTML = `<strong>Engineering Validation Boundary:</strong> ${escapeHtml(data.engineeringWorkflow.validationNote)}`;
    }
    if (wfGrid && Array.isArray(data.engineeringWorkflow.pillars)) {
      wfGrid.innerHTML = data.engineeringWorkflow.pillars.map(pillar => `
        <div class="workflow-pillar-card">
          <span class="workflow-pillar-tag">${escapeHtml(pillar.tag)}</span>
          <h4 class="workflow-pillar-title">${escapeHtml(pillar.title)}</h4>
          <p class="workflow-pillar-desc">${escapeHtml(pillar.summary)}</p>
        </div>
      `).join('');
      setupMobileTabs({
        barId: 'workflowTabsBar',
        containerId: 'workflowGrid',
        itemSelector: '.workflow-pillar-card',
        shortLabels: ['Gemini', 'C++ Debug', 'Problem-Solving', 'HW Visuals', 'AI Experiments']
      });
    }
  }

  // 3. Technical Focus Categories
  const skillsEl = document.getElementById('skillsGrid');
  if (skillsEl && data.technicalSkills) {
    skillsEl.innerHTML = Object.values(data.technicalSkills).map(cat => `
      <div class="skill-cat-card">
        <div class="skill-cat-title">
          <span>${escapeHtml(cat.category)}</span>
          <span>●</span>
        </div>
        <div class="skill-chips">
          ${cat.skills.map(s => `
            <a href="${escapeHtml(s.link)}" class="skill-row">
              <span class="skill-row-name">${escapeHtml(s.name)}</span>
              <span class="skill-row-project">${escapeHtml(s.project)} ↗</span>
            </a>
          `).join('')}
        </div>
      </div>
    `).join('');
    setupMobileTabs({
      barId: 'skillsTabsBar',
      containerId: 'skillsGrid',
      itemSelector: '.skill-cat-card',
      shortLabels: ['Electrical', 'Embedded & SW', 'AI & Analytics', 'Management']
    });
  }

  const s2sToggleBtn = document.getElementById('s2sToggleBtn');
  const s2sTableWrap = document.getElementById('s2sTableWrap');
  if (s2sToggleBtn && s2sTableWrap && !s2sToggleBtn.dataset.bound) {
    s2sToggleBtn.dataset.bound = 'true';
    s2sToggleBtn.addEventListener('click', () => {
      const nextOpen = !s2sTableWrap.classList.contains('is-open');
      s2sTableWrap.classList.toggle('is-open', nextOpen);
      s2sToggleBtn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
      s2sToggleBtn.textContent = nextOpen ? 'Hide Skill Traceability Matrix ▴' : 'View Skill Traceability Matrix ▾';
    });
  }

  // 3b. Skills-to-Services Pipeline Table
  const s2sEl = document.getElementById('s2sTableBody');
  if (s2sEl && Array.isArray(data.skillsToServices)) {
    s2sEl.innerHTML = data.skillsToServices.map(item => `
      <tr>
        <td class="s2s-skill-cell">${escapeHtml(item.skill)}</td>
        <td class="s2s-app-cell">${escapeHtml(item.application)}</td>
        <td class="s2s-evidence-cell">
          <a href="${escapeHtml(item.evidenceLink)}" ${item.isExternal ? 'target="_blank" rel="noopener noreferrer"' : ''}>
            <span>${escapeHtml(item.evidence)}</span> ↗
          </a>
        </td>
      </tr>
    `).join('');
  }

  // 4. Featured Projects Grid
  renderProjects('all');

  // 6. Experience & Leadership (accordion toggle on mobile)
  const expEl = document.getElementById('experienceList');
  if (expEl && Array.isArray(data.experience)) {
    expEl.innerHTML = data.experience.map((e, idx) => `
      <div class="exp-card circuit-timeline-node${idx === 0 ? ' is-expanded' : ''}" id="${escapeHtml(e.id)}">
        <div class="exp-header">
          <div>
            <div class="exp-role">${escapeHtml(e.role)}</div>
            <div class="exp-org">${escapeHtml(e.organization)} • ${escapeHtml(e.location)}</div>
          </div>
          <div class="exp-header-meta">
            <span class="badge badge-copper">${escapeHtml(e.badge)}</span>
            <div class="exp-period" style="margin-top: 4px;">${escapeHtml(e.period)}</div>
            <button type="button" class="exp-mobile-toggle" aria-expanded="${idx === 0 ? 'true' : 'false'}" aria-controls="${escapeHtml(e.id)}-details" aria-label="Toggle details for ${escapeHtml(e.role)}">
              ${idx === 0 ? 'Less ▴' : 'Details ▾'}
            </button>
          </div>
        </div>
        <div class="exp-details-body" id="${escapeHtml(e.id)}-details">
          <p class="exp-desc">${escapeHtml(e.description)}</p>
          <ul class="exp-highlights">
            ${e.highlights.map(h => `<li>${escapeHtml(h)}</li>`).join('')}
          </ul>
        </div>
      </div>
    `).join('');

    expEl.querySelectorAll('.exp-card').forEach(card => {
      const btn = card.querySelector('.exp-mobile-toggle');
      const header = card.querySelector('.exp-header');
      const toggleCard = () => {
        const nextOpen = !card.classList.contains('is-expanded');
        card.classList.toggle('is-expanded', nextOpen);
        if (btn) {
          btn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
          btn.textContent = nextOpen ? 'Less ▴' : 'Details ▾';
        }
      };
      if (btn) {
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          toggleCard();
        });
      }
      if (header) {
        header.addEventListener('click', () => {
          if (window.matchMedia('(max-width: 768px)').matches) {
            toggleCard();
          }
        });
      }
    });
  }

  const opsGridEl = document.getElementById('leadershipOpsGrid');
  if (opsGridEl && data.leadershipOperations && Array.isArray(data.leadershipOperations.records)) {
    opsGridEl.innerHTML = data.leadershipOperations.records.map(r => `
      <div class="leadership-ops-card">
        <h4 class="leadership-ops-comp">${escapeHtml(r.competency)}</h4>
        <div class="leadership-ops-org">${escapeHtml(r.organization)}</div>
        <p class="leadership-ops-scope">${escapeHtml(r.scope)}</p>
      </div>
    `).join('');
  }

  // 7. Education
  const eduEl = document.getElementById('educationList');
  if (eduEl && Array.isArray(data.education)) {
    eduEl.innerHTML = data.education.map(ed => `
      <div class="edu-card">
        <div class="edu-degree">${escapeHtml(ed.level)}</div>
        <div class="edu-inst">${escapeHtml(ed.institution)}</div>
        <div class="edu-meta">
          <span>Score: <strong style="color: var(--teal);">${escapeHtml(ed.score)}</strong></span>
          <span>•</span>
          <span>Period: ${escapeHtml(ed.year)}</span>
        </div>
        <p class="edu-details">${escapeHtml(ed.details)}</p>
      </div>
    `).join('');
  }

  // 8. Certifications & Credentials Showcase
  let allCertificates = Array.isArray(data.certifications) ? data.certifications : [];
  let activeFilterCertificates = allCertificates;
  let currentCertIndex = 0;

  function updateCertFilterCounters() {
    const countAll = document.getElementById('certCountAll');
    const countTech = document.getElementById('certCountTech');
    const countOps = document.getElementById('certCountOps');
    const countWork = document.getElementById('certCountWork');

    if (countAll) countAll.textContent = allCertificates.length;
    if (countTech) countTech.textContent = allCertificates.filter(c => c.categoryFilter === 'technical').length;
    if (countOps) countOps.textContent = allCertificates.filter(c => c.categoryFilter === 'operations').length;
    if (countWork) countWork.textContent = allCertificates.filter(c => c.categoryFilter === 'workshops').length;
  }

  function renderCertificates(filterCategory = 'all') {
    const certEl = document.getElementById('certsGrid');
    if (!certEl) return;

    if (filterCategory === 'all') {
      activeFilterCertificates = allCertificates;
    } else {
      activeFilterCertificates = allCertificates.filter(c => c.categoryFilter === filterCategory);
    }

    if (activeFilterCertificates.length === 0) {
      certEl.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: var(--text-dim); background: var(--surface); border-radius: var(--radius-md); border: 1px dashed var(--border);">
          No certificates found for this category.
        </div>
      `;
      return;
    }

    certEl.innerHTML = activeFilterCertificates.map(c => {
      const hasRemoteVerify = Boolean(c.credentialUrl && /^https?:\/\//i.test(c.credentialUrl));
      const safeImg = c.image ? encodeURI(c.image) : '';
      return `
      <article class="cert-card" data-category="${escapeHtml(c.categoryFilter || 'all')}" data-cert-id="${escapeHtml(c.id)}">
        ${safeImg ? `
          <div class="cert-thumb-container" onclick="openCertLightbox('${escapeHtml(c.id)}')" aria-hidden="true">
            <img src="${escapeHtml(safeImg)}" alt="${escapeHtml(c.title)}" class="cert-thumb-img" loading="lazy" />
            <div class="cert-thumb-overlay">
              <span class="cert-zoom-btn">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
                Inspect Photo
              </span>
            </div>
            <div class="cert-category-badge">${escapeHtml(c.category || 'Credential')}</div>
          </div>
        ` : `
          <div class="cert-text-thumb-banner">
            <span class="badge badge-teal">${escapeHtml(c.source || 'Verified Credential')}</span>
            <span class="badge badge-neutral">${escapeHtml(c.category || 'Credential')}</span>
          </div>
        `}

        <div class="cert-card-body">
          <div class="cert-header-meta">
            <span class="cert-issuer-badge">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
              ${escapeHtml(c.source || c.issuer)}
            </span>
            <span class="cert-date">${escapeHtml(c.issueDate || '')}</span>
          </div>

          <h3 class="cert-title">${escapeHtml(c.title)}</h3>
          <div class="cert-issuer">${escapeHtml(c.issuer)}</div>
          <p class="cert-desc">${escapeHtml(c.description || '')}</p>

          <div class="tech-pill-list cert-skills">
            ${(c.skills || []).map(s => `<span class="tech-pill">${escapeHtml(s)}</span>`).join('')}
          </div>

          <div class="cert-actions">
            <button type="button" class="cert-view-btn" onclick="openCertLightbox('${escapeHtml(c.id)}')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              ${safeImg ? 'Inspect Photo' : 'View Credential'}
            </button>
            ${hasRemoteVerify ? `
              <a href="${escapeHtml(c.credentialUrl)}" target="_blank" rel="noopener noreferrer" class="cert-link">
                <span>Verify Online</span> ↗
              </a>
            ` : ''}
          </div>
        </div>
      </article>
    `;
    }).join('');
  }

  // Filter Bar Handlers
  const certFilterBar = document.getElementById('certFilterBar');
  if (certFilterBar) {
    const pills = certFilterBar.querySelectorAll('.cert-filter-pill');
    pills.forEach(pill => {
      pill.addEventListener('click', () => {
        pills.forEach(p => {
          p.classList.remove('active');
          p.setAttribute('aria-selected', 'false');
        });
        pill.classList.add('active');
        pill.setAttribute('aria-selected', 'true');
        const filter = pill.getAttribute('data-filter') || 'all';
        renderCertificates(filter);
      });
    });
  }

  updateCertFilterCounters();
  renderCertificates('all');

  // Lightbox Modal Functions
  let lastCertFocusEl = null;

  function setCertZoom(zoomed) {
    const imgEl = document.getElementById('certModalImage');
    const stageEl = document.querySelector('.cert-modal-stage');
    const zoomBtn = document.getElementById('certZoomToggleBtn');
    if (imgEl) imgEl.classList.toggle('zoomed', Boolean(zoomed));
    if (stageEl) stageEl.classList.toggle('is-zoomed', Boolean(zoomed));
    if (zoomBtn) {
      zoomBtn.setAttribute('aria-pressed', zoomed ? 'true' : 'false');
      zoomBtn.textContent = zoomed ? 'Reset Zoom' : 'Zoom 1.35×';
    }
  }

  const certZoomToggleBtn = document.getElementById('certZoomToggleBtn');
  const certModalImgEl = document.getElementById('certModalImage');
  if (certZoomToggleBtn) {
    certZoomToggleBtn.addEventListener('click', () => {
      const isZoomed = certModalImgEl ? certModalImgEl.classList.contains('zoomed') : false;
      setCertZoom(!isZoomed);
    });
  }
  if (certModalImgEl) {
    certModalImgEl.addEventListener('click', () => {
      setCertZoom(!certModalImgEl.classList.contains('zoomed'));
    });
  }

  window.openCertLightbox = function (id) {
    const index = activeFilterCertificates.findIndex(c => c.id === id);
    if (index !== -1) {
      currentCertIndex = index;
    } else {
      const globalIndex = allCertificates.findIndex(c => c.id === id);
      if (globalIndex !== -1) {
        activeFilterCertificates = allCertificates;
        currentCertIndex = globalIndex;
      } else {
        currentCertIndex = 0;
      }
    }
    const modal = document.getElementById('certLightboxModal');
    if (modal && !modal.classList.contains('open')) {
      lastCertFocusEl = document.activeElement;
    }
    updateModalDisplay();
    if (modal) {
      modal.classList.add('open');
      modal.removeAttribute('inert');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      const closeBtn = document.getElementById('certModalCloseBtn');
      if (closeBtn) closeBtn.focus();
    }
  };

  window.closeCertLightbox = function () {
    const modal = document.getElementById('certLightboxModal');
    if (modal && modal.classList.contains('open')) {
      if (document.activeElement && modal.contains(document.activeElement)) {
        document.activeElement.blur();
      }
      setCertZoom(false);
      modal.classList.remove('open');
      modal.setAttribute('inert', '');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (lastCertFocusEl && typeof lastCertFocusEl.focus === 'function') {
        lastCertFocusEl.focus();
      }
      lastCertFocusEl = null;
    }
  };

  window.navigateCert = function (direction) {
    if (!activeFilterCertificates.length) return;
    currentCertIndex = (currentCertIndex + direction + activeFilterCertificates.length) % activeFilterCertificates.length;
    updateModalDisplay();
  };

  function updateModalDisplay() {
    const cert = activeFilterCertificates[currentCertIndex];
    if (!cert) return;

    setCertZoom(false);

    const titleEl = document.getElementById('certModalTitle');
    const catEl = document.getElementById('certModalCategory');
    const counterEl = document.getElementById('certModalCounter');
    const imgEl = document.getElementById('certModalImage');
    const zoomBtn = document.getElementById('certZoomToggleBtn');
    const placeholderEl = document.getElementById('certModalPlaceholder');
    const issuerEl = document.getElementById('certModalIssuer');
    const dateEl = document.getElementById('certModalDate');
    const credIdEl = document.getElementById('certModalCredId');
    const descEl = document.getElementById('certModalDesc');
    const skillsEl = document.getElementById('certModalSkills');
    const verifyBtn = document.getElementById('certModalVerifyBtn');
    const downloadBtn = document.getElementById('certModalDownloadBtn');

    if (titleEl) titleEl.textContent = cert.title;
    if (catEl) catEl.textContent = cert.category || 'Credential';
    if (counterEl) counterEl.textContent = `${currentCertIndex + 1} / ${activeFilterCertificates.length}`;
    if (issuerEl) issuerEl.textContent = cert.issuer;
    if (dateEl) dateEl.textContent = cert.issueDate;
    if (credIdEl) credIdEl.textContent = cert.credentialId || 'Verified Record';
    if (descEl) descEl.textContent = cert.description;

    if (skillsEl) {
      skillsEl.innerHTML = (cert.skills || []).map(s => `<span class="tech-pill">${escapeHtml(s)}</span>`).join('');
    }

    const safeImg = cert.image ? encodeURI(cert.image) : '';
    if (safeImg) {
      if (imgEl) {
        imgEl.src = safeImg;
        imgEl.alt = cert.title;
        imgEl.style.display = 'block';
      }
      if (zoomBtn) zoomBtn.style.display = 'inline-flex';
      if (placeholderEl) placeholderEl.style.display = 'none';
      if (downloadBtn) {
        downloadBtn.href = safeImg;
        downloadBtn.style.display = 'inline-flex';
        downloadBtn.textContent = 'Open Full Resolution ↗';
      }
    } else {
      if (imgEl) {
        imgEl.style.display = 'none';
        imgEl.removeAttribute('src');
      }
      if (zoomBtn) zoomBtn.style.display = 'none';
      if (placeholderEl) {
        placeholderEl.style.display = 'block';
        placeholderEl.innerHTML = `
          <div style="font-size: 40px; margin-bottom: 12px;">🏆</div>
          <div style="font-family: var(--font-display); font-size: 1.2rem; font-weight: 700; color: var(--text);">${escapeHtml(cert.title)}</div>
          <div style="color: var(--teal); font-family: var(--font-mono); font-size: 13px; margin-top: 6px;">${escapeHtml(cert.issuer)}</div>
        `;
      }
      if (downloadBtn) {
        downloadBtn.style.display = 'none';
        downloadBtn.removeAttribute('href');
      }
    }

    const hasRemoteVerify = Boolean(cert.credentialUrl && /^https?:\/\//i.test(cert.credentialUrl));
    if (verifyBtn) {
      if (hasRemoteVerify) {
        verifyBtn.href = cert.credentialUrl;
        verifyBtn.style.display = 'inline-flex';
        verifyBtn.textContent = 'Verify Online ↗';
      } else {
        verifyBtn.style.display = 'none';
        verifyBtn.removeAttribute('href');
      }
    }
  }

  document.addEventListener('keydown', (e) => {
    const modal = document.getElementById('certLightboxModal');
    if (modal && modal.classList.contains('open')) {
      if (e.key === 'Escape') {
        closeCertLightbox();
      } else if (e.key === 'ArrowLeft') {
        navigateCert(-1);
      } else if (e.key === 'ArrowRight') {
        navigateCert(1);
      } else if (e.key === 'Tab' && window.__trapModalFocus) {
        window.__trapModalFocus(modal, e);
      }
    }
  });

  // 9. Key Achievements
  const achieveEl = document.getElementById('achievementsGrid');
  if (achieveEl && Array.isArray(data.achievements)) {
    achieveEl.innerHTML = data.achievements.map(a => `
      <div class="achievement-card">
        <div class="achieve-metric">${escapeHtml(a.metric)}</div>
        <div class="achieve-label">${escapeHtml(a.label)}</div>
        <p class="achieve-detail">${escapeHtml(a.detail)}</p>
      </div>
    `).join('');
  }

  // 10. Curated LinkedIn Activity Showcase (Secondary)
  if (Array.isArray(data.linkedinActivity)) {
    renderLinkedInCards(data.linkedinActivity);
  }
}

const PROJECT_SCHEMATICS = {
  'hybrid-ann-pid-pmsm': `
    <svg viewBox="0 0 360 92" aria-hidden="true" class="schematic-svg">
      <line x1="24" y1="74" x2="342" y2="74" stroke="var(--border-bright)" stroke-width="1"/>
      <line x1="24" y1="16" x2="24" y2="74" stroke="var(--border-bright)" stroke-width="1"/>
      <line x1="24" y1="30" x2="342" y2="30" stroke="var(--teal)" stroke-width="1.2" stroke-dasharray="4 4"/>
      <path d="M 24 72 Q 52 18 96 28 T 185 30 L 336 30" fill="none" stroke="var(--copper)" stroke-width="2.2"/>
      <path d="M 24 70 L 44 20 L 66 52 L 106 48 L 155 48 L 336 48" fill="none" stroke="var(--teal)" stroke-width="1.4" opacity="0.8"/>
      <circle cx="44" cy="20" r="3" fill="var(--copper)"/>
      <text x="52" y="21" fill="var(--copper)" font-size="8.5" font-family="var(--font-mono)">80 N·m STARTUP</text>
      <text x="206" y="43" fill="var(--teal)" font-size="8.5" font-family="var(--font-mono)">35 N·m STEADY (FOC/SVPWM)</text>
    </svg>`,
  'smart-plant-monitoring': `
    <svg viewBox="0 0 360 92" aria-hidden="true" class="schematic-svg">
      <rect x="16" y="26" width="76" height="40" rx="5" fill="var(--surface)" stroke="var(--teal)" stroke-width="1.4"/>
      <text x="54" y="44" text-anchor="middle" fill="var(--text)" font-size="8.5" font-family="var(--font-mono)">SOIL + DHT11</text>
      <text x="54" y="57" text-anchor="middle" fill="var(--teal)" font-size="7.5" font-family="var(--font-mono)">ADC SENSORS</text>
      <line x1="92" y1="46" x2="128" y2="46" stroke="var(--copper)" stroke-width="1.6"/>
      <rect x="128" y="22" width="92" height="48" rx="5" fill="var(--surface)" stroke="var(--copper)" stroke-width="1.6"/>
      <text x="174" y="43" text-anchor="middle" fill="var(--text)" font-size="8.5" font-family="var(--font-mono)">ARDUINO + ESP8266</text>
      <text x="174" y="57" text-anchor="middle" fill="var(--copper)" font-size="7.5" font-family="var(--font-mono)">HYSTERESIS LOGIC</text>
      <line x1="220" y1="36" x2="256" y2="28" stroke="var(--teal)" stroke-width="1.4" stroke-dasharray="3 3"/>
      <line x1="220" y1="56" x2="256" y2="64" stroke="var(--copper)" stroke-width="1.6"/>
      <rect x="256" y="14" width="88" height="26" rx="4" fill="var(--surface)" stroke="var(--teal)" stroke-width="1.2"/>
      <text x="300" y="30" text-anchor="middle" fill="var(--teal)" font-size="8" font-family="var(--font-mono)">HTTP THINGSPEAK</text>
      <rect x="256" y="52" width="88" height="26" rx="4" fill="var(--surface)" stroke="var(--copper)" stroke-width="1.2"/>
      <text x="300" y="68" text-anchor="middle" fill="var(--copper)" font-size="8" font-family="var(--font-mono)">5V RELAY + PUMP</text>
    </svg>`,
  'ultrasonic-radar': `
    <svg viewBox="0 0 360 92" aria-hidden="true" class="schematic-svg">
      <path d="M 85 80 A 85 68 0 0 1 255 80" fill="none" stroke="var(--border-bright)" stroke-width="1.2"/>
      <path d="M 113 80 A 57 45 0 0 1 227 80" fill="none" stroke="var(--border-bright)" stroke-width="1"/>
      <path d="M 142 80 A 28 22 0 0 1 198 80" fill="none" stroke="var(--border-bright)" stroke-width="1"/>
      <line x1="170" y1="80" x2="232" y2="28" stroke="var(--teal)" stroke-width="1.8"/>
      <line x1="170" y1="80" x2="112" y2="34" stroke="var(--copper)" stroke-width="1.2" stroke-dasharray="3 3"/>
      <circle cx="212" cy="44" r="4.5" fill="var(--copper)"/>
      <circle cx="170" cy="80" r="4" fill="var(--teal)"/>
      <text x="270" y="38" fill="var(--copper)" font-size="8.5" font-family="var(--font-mono)">180° SWEEP</text>
      <text x="270" y="53" fill="var(--teal)" font-size="8" font-family="var(--font-mono)">±1 CM RANGE</text>
    </svg>`,
  'temp-controlled-fan': `
    <svg viewBox="0 0 360 92" aria-hidden="true" class="schematic-svg">
      <line x1="26" y1="70" x2="210" y2="70" stroke="var(--border-bright)" stroke-width="1"/>
      <path d="M 32 62 L 96 62 L 96 26 L 176 26" fill="none" stroke="var(--copper)" stroke-width="2"/>
      <path d="M 176 26 L 176 62 L 64 62" fill="none" stroke="var(--teal)" stroke-width="1.5" stroke-dasharray="3 3"/>
      <text x="96" y="18" text-anchor="middle" fill="var(--copper)" font-size="8" font-family="var(--font-mono)">32°C ON</text>
      <text x="176" y="79" text-anchor="middle" fill="var(--teal)" font-size="8" font-family="var(--font-mono)">28°C OFF</text>
      <rect x="234" y="20" width="108" height="52" rx="5" fill="var(--surface)" stroke="var(--teal)" stroke-width="1.3"/>
      <text x="288" y="42" text-anchor="middle" fill="var(--text)" font-size="11" font-family="var(--font-mono)">32.4°C [ON]</text>
      <text x="288" y="59" text-anchor="middle" fill="var(--teal)" font-size="7.5" font-family="var(--font-mono)">SSD1306 I2C OLED</text>
    </svg>`,
  'voice-emotion-recognition': `
    <svg viewBox="0 0 360 92" aria-hidden="true" class="schematic-svg">
      <path d="M 16 46 Q 28 18 40 46 T 64 46 T 88 46 T 112 46 T 136 46" fill="none" stroke="var(--copper)" stroke-width="1.8"/>
      <rect x="160" y="50" width="8" height="22" rx="1.5" fill="var(--teal)"/>
      <rect x="174" y="34" width="8" height="38" rx="1.5" fill="var(--copper)"/>
      <rect x="188" y="24" width="8" height="48" rx="1.5" fill="var(--teal)"/>
      <rect x="202" y="40" width="8" height="32" rx="1.5" fill="var(--copper)"/>
      <rect x="216" y="18" width="8" height="54" rx="1.5" fill="var(--teal)"/>
      <rect x="230" y="36" width="8" height="36" rx="1.5" fill="var(--copper)"/>
      <rect x="254" y="24" width="90" height="44" rx="5" fill="var(--surface)" stroke="var(--teal)" stroke-width="1.2"/>
      <text x="299" y="44" text-anchor="middle" fill="var(--text)" font-size="8.5" font-family="var(--font-mono)">40 MFCC BANDS</text>
      <text x="299" y="57" text-anchor="middle" fill="var(--teal)" font-size="7.5" font-family="var(--font-mono)">SVM / MLP CLASS</text>
    </svg>`,
  'prakash-jewellers': `
    <svg viewBox="0 0 360 92" aria-hidden="true" class="schematic-svg">
      <rect x="22" y="18" width="66" height="56" rx="6" fill="var(--surface)" stroke="var(--copper)" stroke-width="1.4"/>
      <rect x="30" y="26" width="50" height="10" rx="2" fill="var(--copper)" opacity="0.35"/>
      <rect x="30" y="42" width="22" height="22" rx="2" fill="var(--teal)" opacity="0.35"/>
      <rect x="58" y="42" width="22" height="22" rx="2" fill="var(--copper)" opacity="0.25"/>
      <line x1="88" y1="46" x2="132" y2="46" stroke="var(--teal)" stroke-width="1.6"/>
      <rect x="132" y="24" width="96" height="44" rx="5" fill="var(--surface)" stroke="var(--teal)" stroke-width="1.3"/>
      <text x="180" y="44" text-anchor="middle" fill="var(--text)" font-size="8.5" font-family="var(--font-mono)">VERCEL EDGE</text>
      <text x="180" y="57" text-anchor="middle" fill="var(--teal)" font-size="7.5" font-family="var(--font-mono)">STATIC CDN</text>
      <line x1="228" y1="46" x2="262" y2="46" stroke="var(--copper)" stroke-width="1.6"/>
      <rect x="262" y="28" width="80" height="36" rx="5" fill="var(--surface)" stroke="var(--copper)" stroke-width="1.3"/>
      <text x="302" y="49" text-anchor="middle" fill="var(--copper)" font-size="8.5" font-family="var(--font-mono)">WHATSAPP CTA</text>
    </svg>`
};

function getProjectSchematicSvg(projectId) {
  return PROJECT_SCHEMATICS[projectId] || '';
}

// ---------- Projects Filter & Render ----------
function renderProjects(filter = 'all') {
  const projectsEl = document.getElementById('projectsGrid');
  const data = window.PROFILE_DATA;
  if (!projectsEl || !data || !Array.isArray(data.projects)) return;

  let items = data.projects;
  if (filter === 'control') {
    items = items.filter(p => p.category.toLowerCase().includes('control') || p.technologies.includes('MATLAB'));
  } else if (filter === 'embedded') {
    items = items.filter(p => p.category.toLowerCase().includes('embedded') || p.category.toLowerCase().includes('iot') || p.technologies.includes('Arduino Uno'));
  } else if (filter === 'ai') {
    items = items.filter(p => p.category.toLowerCase().includes('ai') || p.technologies.includes('Python') || p.technologies.includes('Machine Learning'));
  } else if (filter === 'web') {
    items = items.filter(p => p.category.toLowerCase().includes('commercial') || p.category.toLowerCase().includes('web'));
  }

  projectsEl.innerHTML = items.map(p => {
    const canShowMedia = window.canRenderProjectImg ? window.canRenderProjectImg(p.image, p.imageFallback) : Boolean(p.image);
    const mediaSrc = window.resolveProjectImgSrc ? window.resolveProjectImgSrc(p.image, p.imageFallback) : p.image;
    const schematicSvg = getProjectSchematicSvg(p.id);
    return `
    <article class="project-card ${p.featured ? 'is-featured' : ''}" id="${escapeHtml(p.id)}">
      ${canShowMedia && mediaSrc ? `
        <div class="project-card-media">
          <img src="${escapeHtml(mediaSrc)}" alt="${escapeHtml(p.title)} visual preview" class="project-card-img" ${p.imageFallback && mediaSrc !== p.imageFallback ? `data-fallback-src="${escapeHtml(p.imageFallback)}"` : ''} onerror="handleProjectImageError(this)" />
        </div>
      ` : (schematicSvg ? `<div class="project-schematic-preview">${schematicSvg}</div>` : '')}
      <div class="project-card-top">
        <span class="badge badge-neutral">${escapeHtml(p.category)}</span>
        <span class="badge ${p.id === 'hybrid-ann-pid-pmsm' || p.status.includes('PROGRESS') ? 'badge-teal' : (p.status === 'PRODUCTION' ? 'badge-copper' : 'badge-neutral')}">${escapeHtml(p.status)}</span>
      </div>

      <h3 class="project-title">${escapeHtml(p.title)}</h3>
      <div class="project-subtitle">${escapeHtml(p.subtitle || p.scope)}</div>
      <p class="project-problem">${escapeHtml(p.cardSummary || p.problem)}</p>

      <div class="project-result-box">
        <strong>Key Result:</strong> ${escapeHtml(p.keyResult)}
      </div>

      <div class="project-tech-tags">
        ${p.technologies.map(t => `<span class="tech-pill">${escapeHtml(t)}</span>`).join('')}
      </div>

      <div class="project-actions">
        <button type="button" class="btn btn-primary btn-sm case-study-trigger" data-project-id="${escapeHtml(p.id)}">
          View Case Study ↗
        </button>
        ${p.liveUrl ? `<a href="${escapeHtml(p.liveUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-sm">Live Demo ↗</a>` : ''}
        ${isProjectRepoUploaded(p.githubUrl) ? `<a href="${escapeHtml(p.githubUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-sm">GitHub ↗</a>` : ''}
      </div>
    </article>
  `;
  }).join('');

  // Attach case study modal click triggers
  document.querySelectorAll('.case-study-trigger').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.currentTarget.getAttribute('data-project-id');
      openCaseStudyModal(id);
    });
  });
}

// Filter Buttons Listener & Helper
function setProjectFilter(filter = 'all') {
  document.querySelectorAll('.filter-btn').forEach(b => {
    const isActive = b.getAttribute('data-filter') === filter;
    b.classList.toggle('active', isActive);
    b.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  });
  renderProjects(filter);
}

window.setProjectFilter = setProjectFilter;

document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const filter = btn.getAttribute('data-filter') || 'all';
    setProjectFilter(filter);
  });
});

// ---------- Case Study Modal Dialog Controller ----------
let lastFocusedElement = null;

function openCaseStudyModal(projectId) {
  const data = window.PROFILE_DATA;
  if (!data || !Array.isArray(data.projects)) return;

  const projectIdx = data.projects.findIndex(p => p.id === projectId);
  if (projectIdx === -1) return;
  const project = data.projects[projectIdx];
  const prevProject = data.projects[(projectIdx - 1 + data.projects.length) % data.projects.length];
  const nextProject = data.projects[(projectIdx + 1) % data.projects.length];

  const modal = document.getElementById('caseStudyModal');
  const titleEl = document.getElementById('modalTitle');
  const subtitleEl = document.getElementById('modalSubtitle');
  const badgeEl = document.getElementById('modalBadge');
  const bodyEl = document.getElementById('modalBody');
  const footerEl = document.getElementById('modalFooter');

  if (!modal || !titleEl || !bodyEl) return;

  if (!modal.classList.contains('open')) {
    lastFocusedElement = document.activeElement;
  }

  titleEl.textContent = project.title;
  if (subtitleEl) subtitleEl.textContent = project.subtitle || project.scope;
  if (badgeEl) badgeEl.textContent = project.status;

  const canShowModalMedia = window.canRenderProjectImg ? window.canRenderProjectImg(project.image, project.imageFallback) : Boolean(project.image);
  const modalMediaSrc = window.resolveProjectImgSrc ? window.resolveProjectImgSrc(project.image, project.imageFallback) : project.image;

  bodyEl.innerHTML = `
    ${canShowModalMedia && modalMediaSrc ? `
      <div class="modal-media-wrap">
        <img src="${escapeHtml(modalMediaSrc)}" alt="${escapeHtml(project.title)} preview" class="modal-media-img" ${project.imageFallback && modalMediaSrc !== project.imageFallback ? `data-fallback-src="${escapeHtml(project.imageFallback)}"` : ''} onerror="handleProjectImageError(this)" />
      </div>
    ` : ''}

    <div class="modal-spec-grid">
      <div class="modal-spec-item">
        <span class="modal-spec-lbl">Category</span>
        <span class="modal-spec-val">${escapeHtml(project.category)}</span>
      </div>
      <div class="modal-spec-item">
        <span class="modal-spec-lbl">Domain Scope</span>
        <span class="modal-spec-val">${escapeHtml(project.scope)}</span>
      </div>
      <div class="modal-spec-item">
        <span class="modal-spec-lbl">Status</span>
        <span class="modal-spec-val" style="color: var(--copper);">${escapeHtml(project.status)}</span>
      </div>
    </div>

    ${project.overview ? `
      <div class="modal-section-h3">1. Overview</div>
      <p class="modal-text">${escapeHtml(project.overview)}</p>
    ` : ''}

    <div class="modal-section-h3">2. Problem Statement</div>
    <p class="modal-text">${escapeHtml(project.problem)}</p>

    ${Array.isArray(project.objectives) && project.objectives.length ? `
      <div class="modal-section-h3">3. Engineering Objectives</div>
      <ul class="modal-list">
        ${project.objectives.map(o => `<li>${escapeHtml(o)}</li>`).join('')}
      </ul>
    ` : ''}

    <div class="modal-section-h3">4. System Architecture &amp; Signal Flow</div>
    <div style="background: var(--surface-2); padding: 12px 16px; border-radius: 6px; font-family: var(--font-mono); font-size: 12px; color: var(--teal); margin-bottom: 14px; border: 1px solid var(--border);">
      ${escapeHtml(project.architectureFlow || 'Sensor Input → Microcontroller Processing → Closed-Loop Actuation')}
    </div>
    <p class="modal-text">${escapeHtml(project.solution)}</p>

    <div class="modal-section-h3">5. Technology Stack</div>
    ${project.hardware ? `<p class="modal-text"><strong>Hardware / Target Stage:</strong> ${escapeHtml(project.hardware)}</p>` : ''}
    ${project.software ? `<p class="modal-text"><strong>Software &amp; Simulation Stack:</strong> ${escapeHtml(project.software)}</p>` : ''}
    ${Array.isArray(project.technologies) && project.technologies.length ? `
      <div class="tech-pill-list" style="margin-bottom: 14px;">
        ${project.technologies.map(t => `<span class="tech-pill">${escapeHtml(t)}</span>`).join('')}
      </div>
    ` : ''}

    ${(project.methodology || project.implementation) ? `
      <div class="modal-section-h3">6. Implementation Methodology</div>
      ${project.methodology ? `<p class="modal-text">${escapeHtml(project.methodology)}</p>` : ''}
      ${project.implementation ? `<p class="modal-text">${escapeHtml(project.implementation)}</p>` : ''}
    ` : ''}

    ${project.individualContribution ? `
      <div class="modal-section-h3">7. Individual Contribution</div>
      <p class="modal-text">${escapeHtml(project.individualContribution)}</p>
    ` : ''}

    ${Array.isArray(project.challenges) && project.challenges.length ? `
      <div class="modal-section-h3">8. Technical Challenges &amp; Solutions Implemented</div>
      <ul class="modal-list">
        ${project.challenges.map((c, i) => `
          <li>
            <strong>Challenge:</strong> ${escapeHtml(c)}<br>
            <span style="color: var(--teal);"><strong>Solution Implemented:</strong> ${escapeHtml(project.solutions?.[i] || 'Engineered circuit/algorithmic countermeasure.')}</span>
          </li>
        `).join('')}
      </ul>
    ` : ''}

    <div class="modal-section-h3">9. Results &amp; Validation</div>
    <p class="modal-text" style="color: var(--text); background: var(--surface-2); padding: 12px 16px; border-radius: 4px; border-left: 3px solid var(--copper-line);">
      ${escapeHtml(project.results)}
    </p>

    ${project.limitations ? `
      <div class="modal-section-h3">10. Limitations &amp; Scope Boundaries</div>
      <p class="modal-text">${escapeHtml(project.limitations)}</p>
    ` : ''}

    ${project.learnings ? `
      <div class="modal-section-h3">11. Technical Learnings</div>
      <p class="modal-text">${escapeHtml(project.learnings)}</p>
    ` : ''}

    ${project.futureRoadmap ? `
      <div class="modal-section-h3">12. Future Improvements</div>
      <p class="modal-text">${escapeHtml(project.futureRoadmap)}</p>
    ` : ''}
  `;

  if (footerEl) {
    footerEl.innerHTML = `
      <div class="modal-footer-links">
        ${isProjectRepoUploaded(project.githubUrl) ? `<a href="${escapeHtml(project.githubUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">GitHub ↗</a>` : ''}
        ${project.liveUrl ? `<a href="${escapeHtml(project.liveUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">View Live Demo ↗</a>` : ''}
      </div>
      <div class="modal-footer-nav">
        <button type="button" class="btn btn-ghost btn-sm" id="modalPrevProjectBtn" aria-label="Previous case study: ${escapeHtml(prevProject.title)}">← Prev</button>
        <button type="button" class="btn btn-ghost btn-sm" id="modalNextProjectBtn" aria-label="Next case study: ${escapeHtml(nextProject.title)}">Next →</button>
        <button type="button" class="btn btn-ghost btn-sm" id="modalFooterCloseBtn">Close ✕</button>
      </div>
    `;
    const prevBtn = document.getElementById('modalPrevProjectBtn');
    const nextBtn = document.getElementById('modalNextProjectBtn');
    const footClose = document.getElementById('modalFooterCloseBtn');
    if (prevBtn) prevBtn.addEventListener('click', () => openCaseStudyModal(prevProject.id));
    if (nextBtn) nextBtn.addEventListener('click', () => openCaseStudyModal(nextProject.id));
    if (footClose) footClose.addEventListener('click', closeCaseStudyModal);
  }

  modal.removeAttribute('inert');
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';

  const dialog = modal.querySelector('.modal-dialog');
  if (dialog) dialog.scrollTop = 0;

  const closeBtn = document.getElementById('modalCloseBtn');
  if (closeBtn) closeBtn.focus();
}

window.openCaseStudyModal = openCaseStudyModal;

function closeCaseStudyModal() {
  const modal = document.getElementById('caseStudyModal');
  if (modal && modal.classList.contains('open')) {
    if (document.activeElement && modal.contains(document.activeElement)) {
      document.activeElement.blur();
    }
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    modal.setAttribute('inert', '');
    document.body.style.overflow = '';

    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
      lastFocusedElement.focus();
    }
    lastFocusedElement = null;
  }
}

const closeBtn = document.getElementById('modalCloseBtn');
if (closeBtn) closeBtn.addEventListener('click', closeCaseStudyModal);

const modalOverlay = document.getElementById('caseStudyModal');
if (modalOverlay) {
  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) closeCaseStudyModal();
  });
}

document.addEventListener('keydown', (e) => {
  if (modalOverlay && modalOverlay.classList.contains('open')) {
    if (e.key === 'Escape') {
      closeCaseStudyModal();
    } else if (e.key === 'Tab' && window.__trapModalFocus) {
      window.__trapModalFocus(modalOverlay, e);
    }
  }
});

// ---------- Live Telemetry Synchronizer (GitHub & LinkedIn) ----------
async function fetchLiveTelemetry() {
  try {
    const res = await fetch('/api/activity');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    // 1. Ticker
    const tickerMsg = document.getElementById('tickerMsg');
    const tickerTime = document.getElementById('tickerTime');
    const isLiveGithub = Boolean(data.sources && data.sources.github === 'ok');
    if (tickerMsg && data.latestActivity) {
      const act = data.latestActivity;
      if (act.title && act.description) {
        tickerMsg.textContent = `${act.title} — ${act.description}`;
      } else if (act.text) {
        tickerMsg.textContent = act.text;
      } else if (act.title) {
        tickerMsg.textContent = act.title;
      } else if (act.description) {
        tickerMsg.textContent = act.description;
      } else {
        tickerMsg.textContent = isLiveGithub
          ? 'GitHub & LinkedIn activity synced.'
          : 'Cached engineering & GitHub activity snapshot.';
      }
    }
    if (tickerTime) {
      tickerTime.textContent = isLiveGithub ? 'Live Synced' : 'Cached Snapshot';
    }

    // 2. GitHub Stats
    const statRepos = document.getElementById('statRepos');
    const statFollowers = document.getElementById('statFollowers');
    const statStars = document.getElementById('statStars');
    const statYear = document.getElementById('statYear');

    if (statRepos && data.githubTelemetry) statRepos.textContent = `${data.githubTelemetry.repositories ?? 9}+`;
    if (statFollowers && data.githubTelemetry) statFollowers.textContent = `${data.githubTelemetry.followers ?? 0}`;
    if (statStars && data.githubTelemetry) statStars.textContent = `${data.githubTelemetry.stars ?? 0}`;
    if (statYear && data.githubTelemetry?.githubSince) {
      statYear.textContent = new Date(data.githubTelemetry.githubSince).getFullYear();
    }

    // 3. GitHub Repositories Grid
    const reposGrid = document.getElementById('reposGrid');
    if (reposGrid && Array.isArray(data.categorizedProjects) && data.categorizedProjects.length > 0) {
      reposGrid.innerHTML = data.categorizedProjects.map(r => `
        <a href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer" class="repo-card">
          <div class="repo-head">
            <span class="repo-name">${escapeHtml(r.name)}</span>
            <span class="badge badge-neutral">${escapeHtml(r.language || 'Code')}</span>
          </div>
          <p class="repo-desc">${escapeHtml(r.description || 'Public engineering repository.')}</p>
          <div class="repo-footer">
            <span><span class="repo-lang-dot"></span>${escapeHtml(r.category || 'Software')}</span>
            <span>★ ${r.stars || 0}</span>
          </div>
        </a>
      `).join('');
    }

    // 4. Sync Curated LinkedIn Activity Cards (newest first, excluding reposts/analytics)
    if (Array.isArray(data.activities)) {
      const liItems = data.activities.filter(a => a && a.source === 'linkedin');
      if (liItems.length > 0) {
        renderLinkedInCards(liItems);
      }
    }

  } catch (err) {
    console.warn('Telemetry fallback engaged:', err.message);
    loadFallbackTelemetry();
  }
}

function renderLinkedInCards(items) {
  const container = document.getElementById('linkedinCards');
  if (!container || !Array.isArray(items)) return;

  const curated = [...items]
    .filter(item => {
      const hay = `${item?.title || ''} ${item?.description || ''} ${item?.metadata?.author || ''}`.toLowerCase();
      return !hay.includes('ayush thakur') && !hay.includes('interviewgen');
    })
    .sort((a, b) => new Date(b.date || b.timestamp || 0) - new Date(a.date || a.timestamp || 0))
    .slice(0, 7);

  container.innerHTML = curated.map(item => {
    const rawUrl = typeof item.url === 'string' ? item.url.trim() : '';
    const safeUrl = /^https:\/\/(www\.)?linkedin\.com\//i.test(rawUrl)
      ? rawUrl
      : 'https://www.linkedin.com/in/sarthak-choudhary-455098293/recent-activity/all/';
    const dateLabel = formatDate(item.date || item.timestamp);
    const typeLabel = item.type === 'milestone' ? 'Milestone' : 'LinkedIn Update';
    return `
      <article class="li-card">
        <div class="li-card-top">
          <span class="badge badge-blue">${escapeHtml(typeLabel)}</span>
          <span style="font-family: var(--font-mono); font-size: 11px; color: var(--text-faint);">${escapeHtml(dateLabel)}</span>
        </div>
        <h3 class="li-title">${escapeHtml(item.title)}</h3>
        <p class="li-desc">${escapeHtml(item.description)}</p>
        ${Array.isArray(item.technologies) && item.technologies.length ? `
          <div class="tech-pill-list" style="margin-bottom: 14px;">
            ${item.technologies.slice(0, 3).map(t => `<span class="tech-pill">${escapeHtml(t)}</span>`).join('')}
          </div>
        ` : ''}
        <div class="li-footer">
          <span style="color: var(--text-faint);">@sarthak-choudhary</span>
          <a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" style="color: var(--copper); font-weight: 600;">View on LinkedIn ↗</a>
        </div>
      </article>
    `;
  }).join('');
}

// Fallback if local dev server or API is disconnected
function loadFallbackTelemetry() {
  const reposGrid = document.getElementById('reposGrid');
  if (reposGrid) {
    reposGrid.innerHTML = `
      <a href="https://github.com/sarthak1778/Portfolio" target="_blank" rel="noopener noreferrer" class="repo-card">
        <div class="repo-head">
          <span class="repo-name">Portfolio</span>
          <span class="badge badge-neutral">HTML/CSS/JS</span>
        </div>
        <p class="repo-desc">Electrical &amp; Electronics Engineering portfolio featuring control simulations and embedded IoT telemetry.</p>
        <div class="repo-footer">
          <span><span class="repo-lang-dot"></span>Active Portfolio</span>
          <span>★ 0</span>
        </div>
      </a>
      <a href="https://github.com/sarthak1778/DocMind-AI" target="_blank" rel="noopener noreferrer" class="repo-card">
        <div class="repo-head">
          <span class="repo-name">DocMind-AI</span>
          <span class="badge badge-neutral">Python</span>
        </div>
        <p class="repo-desc">Document intelligence and context-aware technical extraction pipeline.</p>
        <div class="repo-footer">
          <span><span class="repo-lang-dot"></span>AI &amp; Software</span>
          <span>★ 0</span>
        </div>
      </a>
      <a href="https://github.com/sarthak1778/Colourselector" target="_blank" rel="noopener noreferrer" class="repo-card">
        <div class="repo-head">
          <span class="repo-name">Colourselector</span>
          <span class="badge badge-neutral">TypeScript</span>
        </div>
        <p class="repo-desc">Interactive reactive tool for precise web and UI color token manipulation.</p>
        <div class="repo-footer">
          <span><span class="repo-lang-dot"></span>Web &amp; Tools</span>
          <span>★ 0</span>
        </div>
      </a>
    `;
  }

  const tickerMsg = document.getElementById('tickerMsg');
  if (tickerMsg) tickerMsg.textContent = 'Completed capstone: Hybrid ANN-PID PMSM motor speed regulation in MATLAB/Simulink.';
  const tickerTime = document.getElementById('tickerTime');
  if (tickerTime) tickerTime.textContent = 'Static Snapshot';
}

// ---------- Master Static Sections Renderer ----------
function renderStaticSections() {
  renderProfileContent();
}

window.renderStaticSections = renderStaticSections;

// Helper: Escape HTML string
function escapeHtml(str) {
  if (typeof str !== 'string') return String(str || '');
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Helper: Show project GitHub button only for an actual uploaded repository URL (not a generic profile link)
function isProjectRepoUploaded(url) {
  if (typeof url !== 'string') return false;
  return /^https?:\/\/(www\.)?github\.com\/[^/\s?#]+\/[^/\s?#]+/i.test(url.trim());
}

// Helper: Shared mobile pill-tab switcher for multi-card grids (desktop displays full grid unchanged)
function setupMobileTabs({ barId, containerId, itemSelector, shortLabels }) {
  const bar = document.getElementById(barId);
  const container = document.getElementById(containerId);
  if (!bar || !container) return;
  const items = Array.from(container.querySelectorAll(itemSelector));
  if (items.length <= 1) {
    bar.innerHTML = '';
    return;
  }

  bar.innerHTML = items.map((_, idx) => {
    const label = (shortLabels && shortLabels[idx]) ? shortLabels[idx] : `Item ${idx + 1}`;
    return `<button type="button" class="mobile-tab-btn${idx === 0 ? ' active' : ''}" role="tab" aria-selected="${idx === 0 ? 'true' : 'false'}" data-tab-index="${idx}">${escapeHtml(label)}</button>`;
  }).join('');

  const activate = (activeIdx) => {
    items.forEach((item, idx) => item.classList.toggle('mobile-tab-active', idx === activeIdx));
    bar.querySelectorAll('.mobile-tab-btn').forEach((btn, idx) => {
      const active = idx === activeIdx;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  };

  activate(0);
  bar.querySelectorAll('.mobile-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.getAttribute('data-tab-index') || '0', 10);
      activate(idx);
    });
  });
}

// Helper: Format Date
function formatDate(dateStr) {
  if (!dateStr) return 'Recent';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  } catch (e) {
    return 'Recent';
  }
}

// ---------- Standout Micro-Interactions ----------
// 1. Mouse Spotlight Tracker (Active in Dark Theme)
function initSpotlightCards() {
  const cards = document.querySelectorAll('.spotlight-card, .project-card, .overview-card, .exp-card, .edu-card, .cert-card, .service-card, .about-card, .dimension-card, .stat-ring-card');
  cards.forEach(card => {
    card.addEventListener('mousemove', e => {
      if (document.documentElement.getAttribute('data-theme') !== 'dark') return;
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty('--mouse-x', `${x}px`);
      card.style.setProperty('--mouse-y', `${y}px`);
    });
    card.addEventListener('mouseleave', () => {
      card.style.setProperty('--mouse-x', '-999px');
      card.style.setProperty('--mouse-y', '-999px');
    });
  });
}

// 2. 3D Tilt for Hero Profile Card (Disabled in Editorial Light Theme)
function init3DCardTilt() {
  const card = document.querySelector('.hero-card-telemetry');
  if (!card || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  card.addEventListener('mousemove', e => {
    if (document.documentElement.getAttribute('data-theme') !== 'dark') {
      card.style.transform = '';
      return;
    }
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = ((y - centerY) / centerY) * -7;
    const rotateY = ((x - centerX) / centerX) * 7;
    card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-3px)`;
  });
  card.addEventListener('mouseleave', () => {
    card.style.transform = '';
  });
}

// ---------- 2-Second Warm Builder Intro Controller ----------
function initBuilderIntro() {
  const introEl = document.getElementById('builderIntro');
  const skipBtn = document.getElementById('builderIntroSkip');
  const stageEl = document.getElementById('builderStage');
  if (!introEl) return;

  // Check session storage (Section 17) & reduced motion (Section 15)
  const hasSeen = sessionStorage.getItem('portfolioIntroSeen');
  const isReplay = window.location.hash === '#replay-intro';
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if ((hasSeen && !isReplay) || prefersReduced) {
    introEl.style.display = 'none';
    introEl.classList.add('dismissed');
    introEl.setAttribute('aria-hidden', 'true');
    introEl.setAttribute('inert', '');
    return;
  }

  let isDismissed = false;

  function dismissIntro() {
    if (isDismissed) return;
    isDismissed = true;
    sessionStorage.setItem('portfolioIntroSeen', 'true');
    if (document.activeElement && introEl.contains(document.activeElement)) {
      document.activeElement.blur();
    }
    introEl.classList.add('dismissed');
    introEl.setAttribute('aria-hidden', 'true');
    introEl.setAttribute('inert', '');

    window.removeEventListener('keydown', handleKey);

    setTimeout(() => {
      introEl.style.display = 'none';
    }, 400);
  }

  function handleKey(e) {
    if (e.key === 'Escape' || e.key === 'Esc') {
      dismissIntro();
    }
  }

  window.addEventListener('keydown', handleKey);
  if (skipBtn) {
    skipBtn.addEventListener('click', dismissIntro);
  }

  // Choreographed Reading Timeline
  // At 3.4s: Add settled class so technical cards soften to 38% opacity and identity dominates
  setTimeout(() => {
    if (!isDismissed && stageEl) {
      stageEl.classList.add('builder-stage-settled');
    }
  }, 3400);

  // At 5.2s: Transition smoothly into existing hero
  setTimeout(() => {
    dismissIntro();
  }, 5200);

  // Failure Safety Hard Timeout (Section 21): Guarantee removal at 6500ms
  setTimeout(() => {
    if (!isDismissed) {
      dismissIntro();
    }
  }, 6500);
}

// ---------- Initialization ----------
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initNavigation();
  initCopyEmail();
  const yrEl = document.getElementById('copyrightYear');
  if (yrEl) yrEl.textContent = new Date().getFullYear();
  renderStaticSections();
  fetchLiveTelemetry();
  initSpotlightCards();
  init3DCardTilt();
  initBuilderIntro();
  setInterval(fetchLiveTelemetry, 5 * 60 * 1000);
});
