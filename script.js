(() => {
  const PORTFOLIO_EMAIL = 'edachejohnekoja@gmail.com';
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const supportsHover = window.matchMedia('(hover: hover)').matches;

  const FILTER_BASE_CLASS =
    'filter-chip shrink-0 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border font-label text-label-lg transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dark-primary';
  const FILTER_ACTIVE_CLASS = `${FILTER_BASE_CLASS} border-dark-primary bg-dark-primary text-dark-on-primary`;
  const FILTER_INACTIVE_CLASS = `${FILTER_BASE_CLASS} border-dark-outline-variant bg-dark-surface-container-low text-dark-on-surface hover:bg-dark-surface-container`;

  const SCOPE_BASE_CLASS =
    'scope-chip px-3.5 py-1.5 rounded-full border font-label text-label-sm transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dark-primary';
  const SCOPE_ACTIVE_CLASS = `${SCOPE_BASE_CLASS} border-dark-primary bg-dark-primary text-dark-on-primary`;
  const SCOPE_INACTIVE_CLASS = `${SCOPE_BASE_CLASS} border-dark-outline-variant bg-dark-surface-container-low text-dark-on-surface hover:bg-dark-surface-container`;

  function createSoftware3DFallback(canvas, { particleCount = 48, scale = 1, interactive = false } = {}) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const phi = (1 + Math.sqrt(5)) / 2;
    const rawVerts = [
      [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
      [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
      [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
    ];
    const edges = [
      [0, 11], [0, 5], [0, 1], [0, 7], [0, 10],
      [1, 5], [5, 11], [11, 10], [10, 7], [7, 1],
      [3, 9], [3, 4], [3, 2], [3, 6], [3, 8],
      [4, 9], [9, 8], [8, 6], [6, 2], [2, 4],
      [1, 9], [5, 4], [11, 2], [10, 6], [7, 8],
      [9, 5], [4, 11], [2, 10], [6, 7], [8, 1],
    ];

    const particles = Array.from({ length: particleCount }, () => ({
      x: (Math.random() - 0.5) * 6,
      y: (Math.random() - 0.5) * 4,
      z: (Math.random() - 0.5) * 4,
    }));

    let rotX = 0.4;
    let rotY = 0.6;
    let targetOffsetX = 0;
    let targetOffsetY = 0;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function project([x, y, z], width, height, rx, ry) {
      const cosY = Math.cos(ry);
      const sinY = Math.sin(ry);
      const cosX = Math.cos(rx);
      const sinX = Math.sin(rx);

      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;
      const y2 = y * cosX - z1 * sinX;
      const z2 = y * sinX + z1 * cosX;

      const depth = 4.6 / (4.6 + z2);
      return {
        x: width / 2 + x1 * scale * Math.min(width, height) * 0.22 * depth,
        y: height / 2 + y2 * scale * Math.min(width, height) * 0.22 * depth,
        depth,
      };
    }

    function renderFrame() {
      const rect = canvas.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;
      ctx.clearRect(0, 0, width, height);

      if (!prefersReducedMotion) {
        rotY += interactive ? 0.006 : 0.0025;
        rotX += interactive ? 0.003 : 0.0012;
      }

      const rx = rotX + targetOffsetY * 0.6;
      const ry = rotY + targetOffsetX * 0.6;

      particles.forEach((p) => {
        const pt = project([p.x, p.y, p.z], width, height, rx * 0.35, ry * 0.35);
        ctx.fillStyle = `rgba(226, 226, 226, ${Math.min(0.45, Math.max(0.08, pt.depth * 0.3))})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, Math.max(0.9, pt.depth * 1.5), 0, Math.PI * 2);
        ctx.fill();
      });

      const projected = rawVerts.map((v) => project(v, width, height, rx, ry));
      ctx.strokeStyle = interactive ? 'rgba(255, 255, 255, 0.28)' : 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = interactive ? 1.25 : 0.9;
      edges.forEach(([a, b]) => {
        ctx.beginPath();
        ctx.moveTo(projected[a].x, projected[a].y);
        ctx.lineTo(projected[b].x, projected[b].y);
        ctx.stroke();
      });

      projected.forEach((pt) => {
        ctx.fillStyle = interactive ? 'rgba(255, 255, 255, 0.72)' : 'rgba(46, 125, 82, 0.5)';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, interactive ? 2.4 : 1.8, 0, Math.PI * 2);
        ctx.fill();
      });

      if (!prefersReducedMotion) {
        requestAnimationFrame(renderFrame);
      }
    }

    if (interactive && supportsHover) {
      canvas.addEventListener('pointermove', (e) => {
        const r = canvas.getBoundingClientRect();
        targetOffsetX = ((e.clientX - r.left) / r.width - 0.5) * 1.2;
        targetOffsetY = ((e.clientY - r.top) / r.height - 0.5) * 1.2;
      });
      canvas.addEventListener('pointerleave', () => {
        targetOffsetX = 0;
        targetOffsetY = 0;
      });
    }

    resize();
    window.addEventListener('resize', resize);
    renderFrame();
  }

  function initWebGLScenes() {
    const bgCanvas = document.getElementById('bg-3d-canvas');

    if (typeof window.THREE === 'undefined') {
      if (bgCanvas) createSoftware3DFallback(bgCanvas, { particleCount: 55, scale: 1.5 });
      return;
    }

    const THREE = window.THREE;

    function createThreeRenderer(canvas) {
      try {
        const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        return renderer;
      } catch {
        return null;
      }
    }

    // 1. Ambient full-viewport 3D particle + orbital wireframe field
    if (bgCanvas) {
      const renderer = createThreeRenderer(bgCanvas);
      if (!renderer) {
        createSoftware3DFallback(bgCanvas, { particleCount: 55, scale: 1.5 });
      } else {
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
        camera.position.z = 11;

        const group = new THREE.Group();
        scene.add(group);

        const icoGeo = new THREE.IcosahedronGeometry(3.4, 1);
        const wireGeo = new THREE.WireframeGeometry(icoGeo);
        const wireMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.08 });
        const wireMesh = new THREE.LineSegments(wireGeo, wireMat);
        wireMesh.position.set(3.2, 1.2, -2.5);
        group.add(wireMesh);

        const torusGeo = new THREE.TorusGeometry(4.4, 0.015, 8, 96);
        const torusMat = new THREE.MeshBasicMaterial({ color: 0x2e7d52, transparent: true, opacity: 0.25 });
        const torus = new THREE.Mesh(torusGeo, torusMat);
        torus.position.set(3.2, 1.2, -2.5);
        torus.rotation.x = Math.PI / 2.6;
        group.add(torus);

        const count = 140;
        const positions = new Float32Array(count * 3);
        for (let i = 0; i < count; i += 1) {
          positions[i * 3] = (Math.random() - 0.5) * 22;
          positions[i * 3 + 1] = (Math.random() - 0.5) * 14;
          positions[i * 3 + 2] = (Math.random() - 0.5) * 10 - 2;
        }
        const particleGeo = new THREE.BufferGeometry();
        particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const particleMat = new THREE.PointsMaterial({ color: 0xe2e2e2, size: 0.055, transparent: true, opacity: 0.45 });
        const points = new THREE.Points(particleGeo, particleMat);
        group.add(points);

        let mouseX = 0;
        let mouseY = 0;

        if (supportsHover) {
          window.addEventListener('pointermove', (e) => {
            mouseX = (e.clientX / window.innerWidth - 0.5) * 0.7;
            mouseY = (e.clientY / window.innerHeight - 0.5) * 0.7;
          });
        }

        function onResizeBg() {
          const w = window.innerWidth;
          const h = window.innerHeight;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h, false);
        }

        onResizeBg();
        window.addEventListener('resize', onResizeBg);

        function animateBg() {
          if (!prefersReducedMotion) {
            wireMesh.rotation.y += 0.0018;
            wireMesh.rotation.x += 0.0009;
            torus.rotation.z -= 0.0014;
            points.rotation.y += 0.0005;

            const scrollFactor = window.scrollY * 0.0008;
            group.rotation.y += (mouseX * 0.35 - group.rotation.y) * 0.04;
            group.rotation.x += (-mouseY * 0.25 + scrollFactor - group.rotation.x) * 0.04;
            requestAnimationFrame(animateBg);
          }
          renderer.render(scene, camera);
        }
        animateBg();
      }
    }
  }

  function initTilt3D() {
    if (prefersReducedMotion || !supportsHover) return;

    const tiltElements = document.querySelectorAll('[data-tilt-3d]');
    tiltElements.forEach((el) => {
      const maxTilt = Number(el.dataset.tiltMax || 6);

      el.addEventListener('pointermove', (event) => {
        const rect = el.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        const px = x / rect.width;
        const py = y / rect.height;

        const rotateY = (px - 0.5) * maxTilt * 2;
        const rotateX = (0.5 - py) * maxTilt * 2;

        el.style.setProperty('--mouse-x', `${(px * 100).toFixed(1)}%`);
        el.style.setProperty('--mouse-y', `${(py * 100).toFixed(1)}%`);
        el.style.transform = `perspective(1100px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateZ(6px)`;
      });

      el.addEventListener('pointerleave', () => {
        el.style.transform = 'perspective(1100px) rotateX(0deg) rotateY(0deg) translateZ(0px)';
      });
    });
  }

  function initProjectFilters() {
    const filterButtons = document.querySelectorAll('.filter-chip');
    const projectCards = document.querySelectorAll('.project-card');

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.filter;
        filterButtons.forEach((button) => {
          const isActive = button === btn;
          button.setAttribute('aria-pressed', String(isActive));
          button.className = isActive ? FILTER_ACTIVE_CLASS : FILTER_INACTIVE_CLASS;
        });

        projectCards.forEach((card) => {
          const match = filter === 'all' || card.dataset.category === filter;
          card.classList.toggle('hidden', !match);
        });
      });
    });
  }

  function initArchitectureNotes() {
    const noteButtons = document.querySelectorAll('[data-toggle-notes]');

    noteButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = btn.closest('.project-card');
        const notes = card ? card.querySelector('.arch-notes') : null;
        if (!notes) return;

        const isExpanded = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', String(!isExpanded));
        notes.classList.toggle('hidden', isExpanded);
      });
    });
  }

  function initScopeChips() {
    const scopeButtons = document.querySelectorAll('.scope-chip');

    scopeButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const pressed = btn.getAttribute('aria-pressed') === 'true';
        btn.setAttribute('aria-pressed', String(!pressed));
        btn.className = !pressed ? SCOPE_ACTIVE_CLASS : SCOPE_INACTIVE_CLASS;
      });
    });
  }

  function initInquiryForm() {
    const form = document.getElementById('inquiry-form');
    const status = document.getElementById('form-status');
    const statusText = document.getElementById('form-status-text');
    const mailtoFallback = document.getElementById('mailto-fallback');
    if (!form || !status) return;

    form.addEventListener('submit', (event) => {
      event.preventDefault();

      const selectedScopes = Array.from(document.querySelectorAll('.scope-chip[aria-pressed="true"]'))
        .map((chip) => chip.textContent.trim());
      const nameInput = form.querySelector('input[name="name"]');
      const emailInput = form.querySelector('input[name="email"]');
      const summaryInput = form.querySelector('textarea[name="summary"]');

      const senderName = nameInput ? nameInput.value.trim() : '';
      const senderEmail = emailInput ? emailInput.value.trim() : '';
      const summary = summaryInput ? summaryInput.value.trim() : '';

      const scopeSummary = selectedScopes.length > 0 ? selectedScopes.join(', ') : 'General Inquiry';

      if (mailtoFallback) {
        const subject = encodeURIComponent(`Project Brief from ${senderName || 'Client'} (${scopeSummary})`);
        const body = encodeURIComponent(
          `Name: ${senderName}\nEmail: ${senderEmail}\nScope: ${scopeSummary}\n\nSummary:\n${summary}`
        );
        mailtoFallback.href = `mailto:${PORTFOLIO_EMAIL}?subject=${subject}&body=${body}`;
      }

      // Store the brief in MongoDB via the API; mailto stays as a fallback.
      fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: senderName,
          email: senderEmail,
          scope: scopeSummary,
          summary: summary,
        }),
      })
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error('api error'))))
        .then((data) => {
          if (statusText) {
            statusText.textContent = (data && data.message) || `Brief received (${scopeSummary}) — I'll reply within 24h.`;
          }
          if (mailtoFallback) {
            mailtoFallback.classList.remove('hidden');
          }
          status.classList.remove('hidden');
          form.reset();
        })
        .catch(() => {
          // API unreachable — offer the email fallback instead
          if (statusText) {
            statusText.textContent = `Brief prepared (${scopeSummary}) — send it by email below and I'll reply within 24h.`;
          }
          if (mailtoFallback) {
            mailtoFallback.classList.remove('hidden');
          }
          status.classList.remove('hidden');
        });
    });
  }

  function initCopyEmail() {
    const copyBtn = document.getElementById('copy-email-btn');
    const copyLabel = document.getElementById('copy-email-label');
    if (!copyBtn || !copyLabel) return;

    let resetTimer;
    copyBtn.addEventListener('click', async () => {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(PORTFOLIO_EMAIL);
        }
        copyLabel.textContent = 'Copied';
        clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          copyLabel.textContent = 'Copy';
        }, 2000);
      } catch {
        copyLabel.textContent = PORTFOLIO_EMAIL;
      }
    });
  }

  function initMobileMenu() {
    const toggleBtn = document.getElementById('mobile-menu-toggle');
    const mobileMenu = document.getElementById('mobile-menu');
    const menuIcon = document.getElementById('mobile-menu-icon');
    if (!toggleBtn || !mobileMenu) return;

    const setMenuOpen = (open) => {
      toggleBtn.setAttribute('aria-expanded', String(open));
      mobileMenu.classList.toggle('hidden', !open);
      if (menuIcon) {
        menuIcon.textContent = open ? 'close' : 'menu';
      }
    };

    toggleBtn.addEventListener('click', () => {
      const isOpen = toggleBtn.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!isOpen);
    });

    mobileMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMenuOpen(false));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && toggleBtn.getAttribute('aria-expanded') === 'true') {
        setMenuOpen(false);
        toggleBtn.focus();
      }
    });
  }

  function stackCardHtml(tech) {
    const icon = (tech.icon || tech.name.slice(0, 4)).trim();
    const name = tech.name;
    const description = tech.description || '';
    return `
      <article class="stack-card-3d rounded-md border border-dark-outline-variant bg-dark-surface-container-low/90 backdrop-blur-sm p-6 flex flex-col gap-3">
        <div class="stack-icon-3d w-12 h-10 rounded border border-dark-outline-variant bg-dark-surface-container flex items-center justify-center font-mono text-mono-sm text-dark-primary">${escapeHtml(icon)}</div>
        <h3 class="font-headline text-title-lg text-dark-on-surface">${escapeHtml(name)}</h3>
        <p class="font-body text-body-md text-dark-on-surface-variant">${escapeHtml(description)}</p>
      </article>`;
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = String(text == null ? '' : text);
    return div.innerHTML;
  }

  function escapeAttr(text) {
    return String(text == null ? '' : text)
      .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
  }

  function initProfile() {
    const bio = document.getElementById('hero-bio');
    if (!bio) return;

    fetch('/api/profile')
      .then((res) => (res.ok ? res.json() : null))
      .then((profile) => {
        if (!profile) return;

        if (profile.bio) bio.textContent = profile.bio;

        const portrait = document.getElementById('hero-portrait');
        if (portrait && profile.picture_url) {
          portrait.src = `${profile.picture_url}?v=${encodeURIComponent(profile.updated_at || '')}`;
        }

        const availability = document.getElementById('availability-text');
        if (availability && profile.availability) {
          availability.textContent = profile.availability;
        }

        const grid = document.getElementById('stack-grid');
        if (grid && Array.isArray(profile.tech_stack) && profile.tech_stack.length > 0) {
          grid.innerHTML = profile.tech_stack.map(stackCardHtml).join('');
        }
      })
      .catch(() => {
        /* API unreachable — the hardcoded content stays */
      });
  }

  function projectCardHtml(p) {
    const category = p.category || 'solo';
    const isTeam = category === 'team';
    const badgeClass = isTeam
      ? 'bg-dark-secondary-container text-dark-on-secondary-container'
      : 'bg-dark-surface-container text-dark-primary';
    const accent = isTeam ? 'text-dark-secondary' : 'text-dark-primary';

    const badgeRow = `
      <div class="tilt-layer-sm flex flex-wrap items-center gap-3">
        <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full ${badgeClass} font-mono text-mono-sm shrink-0">${escapeHtml(p.badge || category)}</span>
        <span class="font-mono text-mono-sm text-dark-on-surface-variant min-w-0">${escapeHtml(p.stack || '')}</span>
      </div>`;

    const statsRow = Array.isArray(p.stats) && p.stats.length > 0 ? `
      <div class="grid grid-cols-3 gap-4 py-3 border-y border-dark-outline-variant">
        ${p.stats.map((s) => `
          <div>
            <div class="font-title text-title-md md:text-title-lg text-dark-on-surface tabular-nums">${escapeHtml(s.value)}</div>
            <div class="font-label text-label-sm text-dark-on-surface-variant">${escapeHtml(s.label)}</div>
          </div>`).join('')}
      </div>` : '';

    const linksRow = (p.arch_note || p.link || p.link_label) ? `
      <div class="flex flex-wrap items-center gap-4">
        ${p.arch_note ? `
          <button type="button" data-toggle-notes aria-expanded="false" class="inline-flex items-center gap-1.5 font-label text-label-lg ${accent} hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-dark-primary rounded">
            <span>Inspect Architecture</span>
            <span class="material-symbols-outlined text-title-md accordion-chevron" aria-hidden="true">expand_more</span>
          </button>` : ''}
        ${p.link ? `
          <a href="${escapeAttr(p.link)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 font-label text-label-lg text-dark-on-surface-variant hover:text-dark-on-surface">
            <span>${escapeHtml(p.link_label || 'View Project')}</span>
            <span class="material-symbols-outlined text-label-lg" aria-hidden="true">arrow_outward</span>
          </a>` : ''}
      </div>` : '';

    const notesRow = p.arch_note ? `
      <div class="arch-notes hidden rounded bg-dark-surface-container p-4 border border-dark-outline-variant">
        <p class="font-body text-body-md text-dark-on-surface-variant">${escapeHtml(p.arch_note)}</p>
      </div>` : '';

    const textColumn = `
      <div class="flex flex-col gap-4">
        ${badgeRow}
        <h3 class="tilt-layer-md font-headline text-headline-lg-mobile md:text-headline-lg text-dark-on-surface">${escapeHtml(p.title)}</h3>
        <p class="font-body text-body-md text-dark-on-surface-variant text-pretty">${escapeHtml(p.description || '')}</p>
        ${statsRow}
        ${linksRow}
        ${notesRow}
      </div>`;

    const teamAnchorClass = category === 'team' ? ' scroll-mt-24' : '';

    if (p.image) {
      return `
        <article data-category="${escapeAttr(category)}"${category === 'team' ? ' id="team"' : ''} data-tilt-3d data-tilt-max="3.5" class="project-card${teamAnchorClass} card-3d-shadow rounded-md border border-dark-outline-variant bg-dark-surface-container-low/90 backdrop-blur-sm p-6 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          <div class="lg:col-span-7">${textColumn}</div>
          <div class="lg:col-span-5 order-first lg:order-none tilt-layer-md">
            ${p.link ? `<a href="${escapeAttr(p.link)}" target="_blank" rel="noopener noreferrer" class="block rounded overflow-hidden border border-dark-outline-variant focus-visible:outline focus-visible:outline-2 focus-visible:outline-dark-primary">` : '<div>'}
              <img src="${escapeAttr(p.image)}" alt="${escapeAttr(p.image_alt || p.title)}" loading="lazy" decoding="async" class="w-full aspect-video object-cover bg-dark-surface-container shadow-lg">
            ${p.link ? '</a>' : '</div>'}
          </div>
        </article>`;
    }

    return `
      <article data-category="${escapeAttr(category)}"${category === 'team' ? ' id="team"' : ''} data-tilt-3d data-tilt-max="3.5" class="project-card${teamAnchorClass} card-3d-shadow rounded-md border border-dark-outline-variant bg-dark-surface-container-low/90 backdrop-blur-sm p-6 md:p-8 flex flex-col gap-4">
        ${textColumn}
      </article>`;
  }

  function renderProjectFilters(counts) {
    const container = document.getElementById('project-filters');
    if (!container) return;

    const chips = [
      { filter: 'all', label: `All Work (${counts.all})` },
      { filter: 'solo', label: `Solo Builds (${counts.solo})` },
      { filter: 'team', label: `Team Project (${counts.team})` },
    ];
    container.innerHTML = chips.map((chip, i) => `
      <button type="button" data-filter="${chip.filter}" aria-pressed="${i === 0 ? 'true' : 'false'}" class="${i === 0 ? FILTER_ACTIVE_CLASS : FILTER_INACTIVE_CLASS}">
        <span>${escapeHtml(chip.label)}</span>
      </button>`).join('');
  }

  function initProjectsDynamic() {
    const list = document.getElementById('project-list');
    if (!list) return;

    fetch('/api/projects')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data || !Array.isArray(data.projects) || data.projects.length === 0) return;

        const projects = data.projects;
        list.innerHTML = projects.map(projectCardHtml).join('');

        renderProjectFilters({
          all: projects.length,
          solo: projects.filter((p) => p.category !== 'team').length,
          team: projects.filter((p) => p.category === 'team').length,
        });

        // re-bind behaviours to the freshly rendered cards
        initProjectFilters();
        initTilt3D();
        initArchitectureNotes();
        initNavSpy();
      })
      .catch(() => {
        /* API unreachable — the hardcoded cards stay */
      });
  }

  let navSpyObserver = null;

  function initNavSpy() {
    if (!('IntersectionObserver' in window)) return;
    if (navSpyObserver) navSpyObserver.disconnect();

    const links = Array.from(document.querySelectorAll('header nav a[href^="#"], #mobile-menu a[href^="#"]'));
    const targets = new Map();
    links.forEach((link) => {
      const section = document.getElementById(link.getAttribute('href').slice(1));
      if (!section) return;
      if (!targets.has(section.id)) targets.set(section.id, []);
      targets.get(section.id).push(link);
    });
    if (targets.size === 0) return;

    const visible = new Set();
    const apply = () => {
      let current = null;
      // later sections in document order win (e.g. the team card inside #work)
      targets.forEach((_, id) => {
        if (visible.has(id)) current = id;
      });
      targets.forEach((sectionLinks, id) => {
        sectionLinks.forEach((link) => {
          const isActive = id === current;
          link.classList.toggle('text-dark-on-surface', isActive);
          link.classList.toggle('text-dark-on-surface-variant', !isActive);
        });
      });
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) visible.add(entry.target.id);
        else visible.delete(entry.target.id);
      });
      apply();
    }, { rootMargin: '-30% 0px -55% 0px' });

    targets.forEach((_, id) => {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    });

    navSpyObserver = observer;
  }

  function initFooterYear() {
    const el = document.getElementById('footer-year');
    if (el) el.textContent = String(new Date().getFullYear());
  }

  initWebGLScenes();
  initTilt3D();
  initProjectFilters();
  initArchitectureNotes();
  initScopeChips();
  initInquiryForm();
  initCopyEmail();
  initMobileMenu();
  initNavSpy();
  initFooterYear();
  initProfile();
  initProjectsDynamic();
})();
