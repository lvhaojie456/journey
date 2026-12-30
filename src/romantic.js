// ==========================================
// Our Journey · Romantic Edition Controller
// Handles atmospheric river-light canvas, mode/mood toggles,
// dynamic editorial metadata, scroll reveals, wax-seal letter,
// and cinema lightbox navigation without mutating data.json.
// ==========================================

const MODE_KEY = 'ourjourney_style_mode';
const MOOD_KEY = 'ourjourney_romantic_mood';

export function getStyleMode() {
    return document.documentElement.dataset.mode === 'classic' ? 'classic' : 'romantic';
}

export function isRomanticMode() {
    return getStyleMode() === 'romantic';
}

export function getMood() {
    return document.documentElement.dataset.mood === 'twilight' ? 'twilight' : 'daylight';
}

function updateThemeColorMeta() {
    const meta = document.getElementById('theme-color-meta');
    if (!meta) return;
    if (getStyleMode() === 'classic') {
        meta.setAttribute('content', '#FCFAF8');
    } else {
        meta.setAttribute('content', getMood() === 'twilight' ? '#121013' : '#F6F1E9');
    }
}

function syncControlLabels() {
    const romantic = isRomanticMode();
    const twilight = getMood() === 'twilight';

    const modeLabel = document.getElementById('mode-toggle-label');
    if (modeLabel) modeLabel.textContent = romantic ? '回到原版' : '诗意版';

    const footerModeBtn = document.getElementById('footer-mode-btn');
    if (footerModeBtn) footerModeBtn.textContent = romantic ? '切换回最初原版' : '切换到诗意版';

    const moodIcon = document.getElementById('mood-toggle-icon');
    const moodLabel = document.getElementById('mood-toggle-label');
    if (moodIcon) moodIcon.textContent = twilight ? '☀' : '☾';
    if (moodLabel) moodLabel.textContent = twilight ? '白昼' : '暮色';

    const footerMoodBtn = document.getElementById('footer-mood-btn');
    if (footerMoodBtn) footerMoodBtn.textContent = twilight ? '切换白昼纸笺' : '切换暮色氛围';

    const catVisible = document.body.classList.contains('show-cat');
    const catToggle = document.getElementById('cat-toggle');
    if (catToggle) catToggle.setAttribute('aria-pressed', String(catVisible));
    const footerCatBtn = document.getElementById('footer-cat-btn');
    if (footerCatBtn) footerCatBtn.textContent = catVisible ? '收起桌面小猫' : '呼出桌面小猫';

    const editLabel = document.getElementById('edit-trigger-label');
    if (editLabel) editLabel.textContent = document.body.classList.contains('edit-mode') ? '编辑中' : '编辑';
}

export function setStyleMode(mode, { persist = true, notify = null } = {}) {
    const next = mode === 'classic' ? 'classic' : 'romantic';
    document.documentElement.dataset.mode = next;
    if (persist) {
        try {
            localStorage.setItem(MODE_KEY, next);
        } catch (_) {}
    }

    // Reset layout state cleanly between modes
    document.body.classList.remove('view-single');
    document.querySelectorAll('.card').forEach((card) => {
        card.classList.remove('active');
        card.style.transform = '';
    });

    // Reset active nav link to top
    document.querySelectorAll('nav ul li a').forEach((a) => {
        a.classList.toggle('active-nav', a.getAttribute('href') === '#hero');
    });

    if (next === 'romantic') {
        startAtmosphereCanvas();
        refreshRomanticDecorations();
    } else {
        stopAtmosphereCanvas();
    }

    updateThemeColorMeta();
    syncControlLabels();
    window.dispatchEvent(new CustomEvent('ourjourney:modechange', { detail: { mode: next } }));
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (typeof notify === 'function') {
        notify(next === 'classic' ? '已切换回最初的原版界面' : '已切换至诗意版手札');
    }
}

export function toggleMood(notify = null) {
    const next = getMood() === 'twilight' ? 'daylight' : 'twilight';
    document.documentElement.dataset.mood = next;
    try {
        localStorage.setItem(MOOD_KEY, next);
    } catch (_) {}
    updateThemeColorMeta();
    syncControlLabels();
    if (typeof notify === 'function') {
        notify(next === 'twilight' ? '已切换至「沱江暮色」氛围' : '已切换至「白昼纸笺」氛围');
    }
}

export function toggleCat(notify = null) {
    const active = document.body.classList.toggle('show-cat');
    syncControlLabels();
    if (typeof notify === 'function') {
        notify(active ? '小猫已悄悄来到右下角' : '已收起桌面小猫');
    }
}

export function syncEditBadge() {
    syncControlLabels();
}

// ==========================================
// Atmospheric Canvas: Slow River-Light & Silver Motes
// ==========================================
let canvasRafId = null;
let canvasRunning = false;
let pointerRatio = { x: 0.5, y: 0.4 };

function createMotes(width, height, count) {
    const motes = [];
    for (let i = 0; i < count; i++) {
        motes.push({
            x: Math.random() * width,
            y: Math.random() * height,
            r: Math.random() * 1.9 + 0.65,
            vx: (Math.random() - 0.5) * 0.16,
            vy: -(Math.random() * 0.14 + 0.04),
            phase: Math.random() * Math.PI * 2,
            speed: Math.random() * 0.009 + 0.004,
            kind: Math.random() > 0.35 ? 'gold' : 'silver',
            depth: Math.random() * 0.8 + 0.2,
        });
    }
    return motes;
}

let motes = [];

function resizeCanvas(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const targetCount = width < 640 ? 22 : 40;
    if (motes.length !== targetCount) {
        motes = createMotes(width, height, targetCount);
    }
}

function renderAtmosphereFrame() {
    if (!canvasRunning || !isRomanticMode() || document.hidden) {
        canvasRafId = null;
        return;
    }

    const canvas = document.getElementById('romantic-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = window.innerWidth;
    const height = window.innerHeight;
    ctx.clearRect(0, 0, width, height);

    const twilight = getMood() === 'twilight';
    const offsetX = (pointerRatio.x - 0.5) * 20;
    const offsetY = (pointerRatio.y - 0.5) * 14;

    for (const m of motes) {
        m.phase += m.speed;
        m.x += m.vx + Math.sin(m.phase * 0.6) * 0.08;
        m.y += m.vy;

        if (m.y < -12) {
            m.y = height + 12;
            m.x = Math.random() * width;
        }
        if (m.x < -12) m.x = width + 12;
        if (m.x > width + 12) m.x = -12;

        const breath = 0.45 + 0.55 * Math.sin(m.phase);
        const alpha = twilight
            ? (m.kind === 'gold' ? 0.34 : 0.24) * breath
            : (m.kind === 'gold' ? 0.24 : 0.16) * breath;

        const px = m.x + offsetX * m.depth;
        const py = m.y + offsetY * m.depth;

        const grad = ctx.createRadialGradient(px, py, 0, px, py, m.r * 5.2);
        if (m.kind === 'gold') {
            grad.addColorStop(0, twilight ? `rgba(226, 192, 138, ${alpha})` : `rgba(174, 137, 88, ${alpha})`);
            grad.addColorStop(1, 'rgba(174, 137, 88, 0)');
        } else {
            grad.addColorStop(0, twilight ? `rgba(232, 228, 222, ${alpha})` : `rgba(168, 134, 128, ${alpha})`);
            grad.addColorStop(1, 'rgba(200, 180, 175, 0)');
        }

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, m.r * 5.2, 0, Math.PI * 2);
        ctx.fill();
    }

    canvasRafId = requestAnimationFrame(renderAtmosphereFrame);
}

function startAtmosphereCanvas() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = document.getElementById('romantic-canvas');
    if (!canvas) return;
    resizeCanvas(canvas);
    canvasRunning = true;
    if (!canvasRafId) {
        canvasRafId = requestAnimationFrame(renderAtmosphereFrame);
    }
}

function stopAtmosphereCanvas() {
    canvasRunning = false;
    if (canvasRafId) {
        cancelAnimationFrame(canvasRafId);
        canvasRafId = null;
    }
    const canvas = document.getElementById('romantic-canvas');
    if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
}

// ==========================================
// Dynamic Editorial Metadata & Reveals
// (Strict rule: NEVER mutate elements inside .timeline, .gallery-grid, .bucket-list
//  except harmless transient .is-visible stripped before saveEdits!)
// ==========================================
let revealObserver = null;
let startDateRef = new Date('2025-05-02T19:06:00');

function getValidTitleText(item) {
    const titles = Array.from(item.querySelectorAll('.timeline-title'))
        .map((el) => el.textContent.trim())
        .filter(Boolean);
    return titles[titles.length - 1] || item.querySelector('.timeline-date')?.textContent.trim() || '片段';
}

export function updateMilestoneLedger(startDate = startDateRef) {
    startDateRef = startDate;
    const now = new Date();
    const diffMs = Math.max(0, now - startDate);
    const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    const totalDaysEl = document.getElementById('hero-total-days');
    if (totalDaysEl) {
        totalDaysEl.textContent = `共度第 ${totalDays} 天`;
    }

    // Next May 2nd milestone countdown
    const nextAnniv = new Date(startDate);
    nextAnniv.setFullYear(now.getFullYear());
    if (nextAnniv < now) {
        nextAnniv.setFullYear(now.getFullYear() + 1);
    }
    const daysToAnniv = Math.ceil((nextAnniv - now) / (1000 * 60 * 60 * 24));
    const annivYearCount = nextAnniv.getFullYear() - startDate.getFullYear();

    const milestoneEl = document.getElementById('hero-next-milestone');
    if (milestoneEl) {
        if (now.getMonth() === startDate.getMonth() && now.getDate() === startDate.getDate()) {
            milestoneEl.textContent = `今天是我们的 ${annivYearCount} 周年纪念日`;
        } else {
            milestoneEl.textContent = `距 ${annivYearCount} 周年还有 ${daysToAnniv} 天`;
        }
    }

    const letterDays = document.getElementById('letter-days-count');
    if (letterDays) letterDays.textContent = String(totalDays);

    const stamp = document.getElementById('letter-today-stamp');
    if (stamp) {
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        stamp.textContent = `${y}.${m}.${d}`;
    }
}

export function refreshRomanticDecorations() {
    const timelineItems = Array.from(document.querySelectorAll('.timeline .timeline-item'));
    const galleryItems = Array.from(document.querySelectorAll('.gallery-grid .gallery-item'));
    const bucketItems = Array.from(document.querySelectorAll('.bucket-list .bucket-item'));
    const completedWishes = bucketItems.filter((item) => item.classList.contains('completed')).length;
    const totalWishes = bucketItems.length;
    const pendingWishes = Math.max(0, totalWishes - completedWishes);

    // Hero live summary
    const statsEl = document.getElementById('hero-stats-summary');
    if (statsEl) {
        statsEl.textContent = `${timelineItems.length} 篇足迹 · ${galleryItems.length} 帧影像 · ${completedWishes}/${totalWishes} 心愿`;
    }

    // Chapter I: Footprint itinerary rail (rendered OUTSIDE .timeline)
    const rail = document.getElementById('footprint-rail');
    if (rail) {
        rail.innerHTML = '';
        timelineItems.forEach((item, index) => {
            const label = getValidTitleText(item);
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'footprint-stop';
            btn.textContent = label;
            btn.addEventListener('click', () => {
                const top = item.getBoundingClientRect().top + window.scrollY - 96;
                window.scrollTo({ top, behavior: 'smooth' });
            });
            rail.appendChild(btn);

            if (index < timelineItems.length - 1) {
                const arrow = document.createElement('span');
                arrow.className = 'footprint-arrow';
                arrow.setAttribute('aria-hidden', 'true');
                arrow.textContent = '→';
                rail.appendChild(arrow);
            }
        });
    }

    // Chapter III: Wish progress ribbon (rendered OUTSIDE .bucket-list)
    const ratioEl = document.getElementById('wish-progress-ratio');
    const textEl = document.getElementById('wish-progress-text');
    const fillEl = document.getElementById('wish-progress-fill');
    const pct = totalWishes > 0 ? Math.round((completedWishes / totalWishes) * 100) : 0;

    if (ratioEl) ratioEl.textContent = `${completedWishes} / ${totalWishes}`;
    if (textEl) {
        textEl.textContent = pendingWishes > 0
            ? `已共同实现 ${completedWishes} 项心愿，还有 ${pendingWishes} 项留给以后`
            : (totalWishes > 0 ? '清单上的心愿已全部抵达，继续写下新的约定吧' : '写下你们的第一个心愿');
    }
    if (fillEl) fillEl.style.width = `${pct}%`;

    // Epilogue keepsake letter dynamic figures
    const storiesCount = document.getElementById('letter-stories-count');
    const mediaCount = document.getElementById('letter-media-count');
    const wishesDone = document.getElementById('letter-wishes-done');
    const wishesLeft = document.getElementById('letter-wishes-left');

    if (storiesCount) storiesCount.textContent = String(timelineItems.length);
    if (mediaCount) mediaCount.textContent = String(galleryItems.length);
    if (wishesDone) wishesDone.textContent = String(completedWishes);
    if (wishesLeft) wishesLeft.textContent = String(pendingWishes);

    updateMilestoneLedger();
    observeRevealTargets();
}

function observeRevealTargets() {
    const targets = document.querySelectorAll('.timeline-item, .gallery-item, .bucket-item');
    if (typeof IntersectionObserver === 'undefined') {
        targets.forEach((el) => el.classList.add('is-visible'));
        return;
    }

    if (revealObserver) revealObserver.disconnect();

    revealObserver = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    revealObserver.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.02, rootMargin: '120px 0px 120px 0px' }
    );

    targets.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.96) {
            el.classList.add('is-visible');
        } else {
            revealObserver.observe(el);
        }
    });
}

// ==========================================
// Scroll Progress, Sticky Nav & Scroll Spy
// ==========================================
function updateScrollState() {
    if (!isRomanticMode()) return;

    const nav = document.getElementById('site-nav');
    if (nav) {
        nav.classList.toggle('is-scrolled', window.scrollY > 24);
    }

    const bar = document.getElementById('reading-progress-bar');
    if (bar) {
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const progress = Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100));
        bar.style.width = `${progress}%`;
    }

    // Active chapter highlight
    const sections = ['hero', 'timeline', 'gallery', 'bucketlist'];
    let activeId = 'hero';
    const probe = window.scrollY + window.innerHeight * 0.34;
    for (const id of sections) {
        const sec = document.getElementById(id);
        if (sec && sec.offsetTop <= probe) {
            activeId = id;
        }
    }

    document.querySelectorAll('nav ul.nav-links li a').forEach((link) => {
        const href = link.getAttribute('href');
        if (href && href.startsWith('#')) {
            link.classList.toggle('active-nav', href === `#${activeId}`);
        }
    });
}

// ==========================================
// Subtle River Ripple on Surface Click (Romantic Mode)
// ==========================================
export function spawnRiverRipple(x, y) {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ripple = document.createElement('div');
    ripple.className = 'romantic-ripple';
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    document.body.appendChild(ripple);
    setTimeout(() => ripple.remove(), 900);
}

// ==========================================
// Initialize Romantic Edition Event Bindings
// ==========================================
export function initRomanticExperience({ startDate, showToast, openAuthModal }) {
    startDateRef = startDate;
    updateThemeColorMeta();
    syncControlLabels();
    updateMilestoneLedger(startDate);
    refreshRomanticDecorations();

    if (isRomanticMode()) {
        startAtmosphereCanvas();
    }

    // Resize & visibility lifecycle for canvas
    window.addEventListener('resize', () => {
        const canvas = document.getElementById('romantic-canvas');
        if (canvas && isRomanticMode()) resizeCanvas(canvas);
    });

    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && isRomanticMode() && canvasRunning && !canvasRafId) {
            canvasRafId = requestAnimationFrame(renderAtmosphereFrame);
        }
    });

    document.addEventListener('mousemove', (e) => {
        pointerRatio.x = e.clientX / Math.max(1, window.innerWidth);
        pointerRatio.y = e.clientY / Math.max(1, window.innerHeight);
    }, { passive: true });

    window.addEventListener('scroll', updateScrollState, { passive: true });
    updateScrollState();

    // Smooth scroll for brand link and hero scroll cue
    document.querySelectorAll('.brand-link, .hero-scroll-cue').forEach((anchor) => {
        anchor.addEventListener('click', (e) => {
            const href = anchor.getAttribute('href');
            if (!href?.startsWith('#')) return;
            e.preventDefault();
            const target = document.querySelector(href);
            if (target) {
                const top = href === '#hero' ? 0 : target.getBoundingClientRect().top + window.scrollY - 82;
                window.scrollTo({ top, behavior: 'smooth' });
            }
        });
    });

    // Mode / Mood / Cat / Edit Controls (nav + footer)
    const modeToggle = document.getElementById('mode-toggle');
    const footerModeBtn = document.getElementById('footer-mode-btn');
    const handleModeToggle = () => {
        setStyleMode(isRomanticMode() ? 'classic' : 'romantic', { persist: true, notify: showToast });
    };
    modeToggle?.addEventListener('click', handleModeToggle);
    footerModeBtn?.addEventListener('click', handleModeToggle);

    const moodToggle = document.getElementById('mood-toggle');
    const footerMoodBtn = document.getElementById('footer-mood-btn');
    moodToggle?.addEventListener('click', () => toggleMood(showToast));
    footerMoodBtn?.addEventListener('click', () => toggleMood(showToast));

    const catToggle = document.getElementById('cat-toggle');
    const footerCatBtn = document.getElementById('footer-cat-btn');
    catToggle?.addEventListener('click', () => toggleCat(showToast));
    footerCatBtn?.addEventListener('click', () => toggleCat(showToast));

    const editTrigger = document.getElementById('edit-trigger');
    const footerEditBtn = document.getElementById('footer-edit-btn');
    const handleEditTrigger = () => {
        if (document.body.classList.contains('edit-mode')) {
            showToast?.('当前已处于编辑模式，可直接点击文字编辑并保存');
            return;
        }
        openAuthModal?.();
    };
    editTrigger?.addEventListener('click', handleEditTrigger);
    footerEditBtn?.addEventListener('click', handleEditTrigger);

    // Wax-Sealed Keepsake Letter interaction
    const envelopeBtn = document.getElementById('envelope-trigger');
    const letterPaper = document.getElementById('letter-paper');
    const letterCloseBtn = document.getElementById('letter-close-btn');

    if (envelopeBtn && letterPaper) {
        envelopeBtn.addEventListener('click', () => {
            envelopeBtn.hidden = true;
            envelopeBtn.setAttribute('aria-expanded', 'true');
            letterPaper.hidden = false;
            refreshRomanticDecorations();
        });
    }

    if (letterCloseBtn && envelopeBtn && letterPaper) {
        letterCloseBtn.addEventListener('click', () => {
            letterPaper.hidden = true;
            envelopeBtn.hidden = false;
            envelopeBtn.setAttribute('aria-expanded', 'false');
        });
    }
}
