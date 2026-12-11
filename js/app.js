// js/app.js — Alpine Optics Layered Parallax, Optical Trajectory Canvas, Theme & Interactive Controls

(() => {
    const root = document.documentElement;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    if (!prefersReducedMotion) {
        root.classList.add('js-ready');
    }

    document.addEventListener('DOMContentLoaded', () => {
        const navbar = document.querySelector('.navbar');
        const hero = document.querySelector('.layered-hero');

        // 1. Scroll progress hairline & header surface separation
        const progressEl = document.createElement('div');
        progressEl.className = 'scroll-progress';
        progressEl.setAttribute('aria-hidden', 'true');
        document.body.prepend(progressEl);

        let ticking = false;
        function onScroll() {
            if (ticking) return;
            ticking = true;
            window.requestAnimationFrame(() => {
                const y = window.scrollY;
                const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
                const progress = maxScroll > 0 ? Math.min(Math.max(y / maxScroll, 0), 1) : 0;
                root.style.setProperty('--scroll-progress', progress.toFixed(4));

                if (navbar && !navbar.classList.contains('solid')) {
                    navbar.classList.toggle('scrolled', y > 24);
                }

                if (hero && !prefersReducedMotion) {
                    const heroH = hero.offsetHeight || window.innerHeight;
                    const heroRatio = Math.min(Math.max(y / heroH, 0), 1);
                    hero.style.setProperty('--hero-scroll', heroRatio.toFixed(4));
                }

                ticking = false;
            });
        }

        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll, { passive: true });
        onScroll();

        // 2. Theme Toggle
        const themeToggle = document.getElementById('themeToggle');
        function applyTheme(theme) {
            root.dataset.theme = theme;
            if (!themeToggle) return;
            const isDark = theme === 'dark';
            themeToggle.innerHTML = isDark
                ? '<i class="fas fa-sun" aria-hidden="true"></i>'
                : '<i class="fas fa-moon" aria-hidden="true"></i>';
            themeToggle.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
            themeToggle.setAttribute('title', isDark ? 'Light theme' : 'Dark theme');
        }

        const initialTheme = localStorage.getItem('theme') || root.dataset.theme || 'light';
        applyTheme(initialTheme);

        if (themeToggle) {
            themeToggle.addEventListener('click', () => {
                const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
                localStorage.setItem('theme', next);
                applyTheme(next);
            });
        }

        // 3. Mobile Navigation Toggle
        const mobileBtn = document.getElementById('mobileMenuBtn');
        const navLinks = document.getElementById('navLinks');
        if (mobileBtn && navLinks) {
            mobileBtn.addEventListener('click', () => {
                const isOpen = navLinks.classList.toggle('open');
                mobileBtn.setAttribute('aria-expanded', String(isOpen));
                const icon = mobileBtn.querySelector('i');
                if (icon) {
                    icon.className = isOpen ? 'fas fa-times' : 'fas fa-bars';
                }
            });

            navLinks.querySelectorAll('a').forEach(link => {
                link.addEventListener('click', () => {
                    navLinks.classList.remove('open');
                    mobileBtn.setAttribute('aria-expanded', 'false');
                    const icon = mobileBtn.querySelector('i');
                    if (icon) icon.className = 'fas fa-bars';
                });
            });
        }

        // 4. Multi-Layer Hero Pointer Parallax (Smooth damped interpolation)
        if (hero && !prefersReducedMotion && hasFinePointer) {
            let targetX = 0;
            let targetY = 0;
            let curX = 0;
            let curY = 0;
            let rafId = null;

            function animateParallax() {
                curX += (targetX - curX) * 0.08;
                curY += (targetY - curY) * 0.08;
                hero.style.setProperty('--px', curX.toFixed(4));
                hero.style.setProperty('--py', curY.toFixed(4));

                if (Math.abs(targetX - curX) > 0.001 || Math.abs(targetY - curY) > 0.001) {
                    rafId = window.requestAnimationFrame(animateParallax);
                } else {
                    rafId = null;
                }
            }

            hero.addEventListener('pointermove', (e) => {
                const rect = hero.getBoundingClientRect();
                targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
                targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
                if (!rafId) rafId = window.requestAnimationFrame(animateParallax);
            });

            hero.addEventListener('pointerleave', () => {
                targetX = 0;
                targetY = 0;
                if (!rafId) rafId = window.requestAnimationFrame(animateParallax);
            });
        }

        // 5. Subtle 3D Optical Trajectory Field Canvas (TrajPilot / World Models motif)
        const canvas = document.getElementById('heroTrajectoryCanvas');
        if (canvas && hero) {
            const ctx = canvas.getContext('2d');
            let width = 0;
            let height = 0;
            let dpr = Math.min(window.devicePixelRatio || 1, 2);
            let pointerOffsetX = 0;
            let pointerOffsetY = 0;

            function resizeCanvas() {
                const rect = hero.getBoundingClientRect();
                width = rect.width;
                height = rect.height;
                dpr = Math.min(window.devicePixelRatio || 1, 2);
                canvas.width = Math.round(width * dpr);
                canvas.height = Math.round(height * dpr);
                ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                drawField(0);
            }

            function drawField(time) {
                if (!ctx || width === 0 || height === 0) return;
                ctx.clearRect(0, 0, width, height);

                const isDark = root.dataset.theme === 'dark';
                const lineStroke = isDark ? 'rgba(88, 162, 250, 0.24)' : 'rgba(11, 99, 206, 0.20)';
                const softStroke = isDark ? 'rgba(237, 242, 247, 0.14)' : 'rgba(11, 19, 28, 0.10)';
                const nodeFill = isDark ? 'rgba(130, 188, 255, 0.65)' : 'rgba(11, 99, 206, 0.58)';

                const phase = prefersReducedMotion ? 0 : time * 0.00035;
                const ox = pointerOffsetX * 16;
                const oy = pointerOffsetY * 10;

                // Delicate horizon grid ticks
                const horizonY = height * 0.64 + oy * 0.4;
                ctx.strokeStyle = softStroke;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(0, horizonY);
                ctx.lineTo(width, horizonY);
                ctx.stroke();

                // 3 predictive trajectory arcs sweeping past the horizon (World Models / TrajPilot visual language)
                const arcs = [
                    { x0: width * 0.08, y0: height * 0.78, cx: width * 0.34, cy: height * 0.48, x1: width * 0.62, y1: height * 0.56, tShift: 0.0 },
                    { x0: width * 0.16, y0: height * 0.84, cx: width * 0.52, cy: height * 0.52, x1: width * 0.88, y1: height * 0.46, tShift: 0.33 },
                    { x0: width * 0.94, y0: height * 0.76, cx: width * 0.70, cy: height * 0.44, x1: width * 0.36, y1: height * 0.58, tShift: 0.66 }
                ];

                arcs.forEach((arc, idx) => {
                    ctx.save();
                    ctx.strokeStyle = idx === 1 ? lineStroke : softStroke;
                    ctx.lineWidth = idx === 1 ? 1.35 : 1;
                    ctx.setLineDash(idx === 1 ? [] : [4, 7]);
                    ctx.beginPath();
                    ctx.moveTo(arc.x0 + ox * 0.6, arc.y0 + oy * 0.5);
                    ctx.quadraticCurveTo(arc.cx + ox, arc.cy + oy, arc.x1 + ox * 0.5, arc.y1 + oy * 0.35);
                    ctx.stroke();
                    ctx.restore();

                    // Waypoint marker along predicted trajectory
                    const t = (0.28 + ((phase + arc.tShift) % 0.55));
                    const inv = 1 - t;
                    const px = inv * inv * (arc.x0 + ox * 0.6) + 2 * inv * t * (arc.cx + ox) + t * t * (arc.x1 + ox * 0.5);
                    const py = inv * inv * (arc.y0 + oy * 0.5) + 2 * inv * t * (arc.cy + oy) + t * t * (arc.y1 + oy * 0.35);

                    ctx.fillStyle = nodeFill;
                    ctx.beginPath();
                    ctx.arc(px, py, 2.6, 0, Math.PI * 2);
                    ctx.fill();
                });
            }

            if (hasFinePointer && !prefersReducedMotion) {
                hero.addEventListener('pointermove', (e) => {
                    const rect = hero.getBoundingClientRect();
                    pointerOffsetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
                    pointerOffsetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
                });
            }

            window.addEventListener('resize', resizeCanvas);
            resizeCanvas();

            if (!prefersReducedMotion) {
                let isHeroVisible = true;
                const heroObserver = new IntersectionObserver((entries) => {
                    isHeroVisible = entries[0]?.isIntersecting ?? true;
                }, { threshold: 0.01 });
                heroObserver.observe(hero);

                function loop(now) {
                    if (isHeroVisible) drawField(now);
                    window.requestAnimationFrame(loop);
                }
                window.requestAnimationFrame(loop);
            }
        }

        // 6. Real Paper Media Showcase Switcher (OMR videos, TrajPilot talk GIF/figures, ORDER playful clock toy)
        const pillarTabs = document.querySelectorAll('[data-pillar-tab]');
        if (pillarTabs.length) {
            const panels = document.querySelectorAll('[data-pillar-panel]');
            const omrVideo = document.getElementById('omrVideoPlayer');

            // Top-level pillar switching (pause hidden videos cleanly)
            pillarTabs.forEach((tab) => {
                tab.addEventListener('click', () => {
                    const key = tab.getAttribute('data-pillar-tab');
                    pillarTabs.forEach((t) => {
                        const active = t === tab;
                        t.setAttribute('aria-selected', String(active));
                        t.classList.toggle('active', active);
                    });
                    panels.forEach((p) => {
                        p.classList.toggle('active', p.getAttribute('data-pillar-panel') === key);
                    });
                    if (omrVideo) {
                        if (key === 'world-models' && !prefersReducedMotion) omrVideo.play().catch(() => {});
                        else omrVideo.pause();
                    }
                });
            });

            // OMR Clip Switcher
            const omrClipBtns = document.querySelectorAll('[data-omr-clip]');
            const omrClipCaption = document.getElementById('omrClipCaption');
            omrClipBtns.forEach((btn) => {
                btn.addEventListener('click', () => {
                    omrClipBtns.forEach((b) => {
                        const active = b === btn;
                        b.classList.toggle('active', active);
                        b.setAttribute('aria-selected', String(active));
                    });
                    if (omrVideo) {
                        const src = btn.getAttribute('data-omr-clip');
                        const poster = btn.getAttribute('data-omr-poster');
                        if (poster) omrVideo.poster = poster;
                        omrVideo.src = src;
                        omrVideo.load();
                        if (!prefersReducedMotion) omrVideo.play().catch(() => {});
                    }
                    if (omrClipCaption) {
                        omrClipCaption.textContent = btn.getAttribute('data-omr-note') || '';
                    }
                });
            });

            // TrajPilot Media Switcher (Exact 1:1 square for Story GIF, wide stacked for Teaser/Results)
            const trajPanel = document.getElementById('trajPilotPanel');
            const trajMediaBtns = document.querySelectorAll('[data-traj-media]');
            const trajMediaImg = document.getElementById('trajMediaImg');
            const trajMediaCaption = document.getElementById('trajMediaCaption');
            trajMediaBtns.forEach((btn) => {
                btn.addEventListener('click', () => {
                    trajMediaBtns.forEach((b) => {
                        const active = b === btn;
                        b.classList.toggle('active', active);
                        b.setAttribute('aria-selected', String(active));
                    });
                    if (trajMediaImg) {
                        trajMediaImg.src = btn.getAttribute('data-traj-media');
                    }
                    if (trajPanel) {
                        trajPanel.classList.toggle('is-wide-media', btn.getAttribute('data-traj-layout') === 'wide');
                    }
                    if (trajMediaCaption) {
                        trajMediaCaption.textContent = btn.getAttribute('data-traj-note') || '';
                    }
                });
            });

            // ORDER Dual Photographic Filmstrips + Lightweight Paper Figures
            const orderVisualStage = document.getElementById('orderVisualStage');
            const orderStripsWrap = document.getElementById('orderStripsWrap');
            const orderFigureImg = document.getElementById('orderFigureImg');
            const orderSliderGroup = document.getElementById('orderSliderGroup');
            const orderFigureCaption = document.getElementById('orderFigureCaption');
            const orderViewBtns = document.querySelectorAll('[data-order-view]');
            const orderSlider = document.getElementById('orderClockSlider');
            const orderValOut = document.getElementById('orderClockVal');
            const orderCells = document.querySelectorAll('[data-clock-step]');
            const orderSyncMarker = document.getElementById('orderSyncMarker');
            const orderBinLabelA = document.getElementById('orderBinLabelA');
            const orderBinLabelB = document.getElementById('orderBinLabelB');
            const clockTaus = ['0.13', '0.38', '0.63', '0.88'];

            function setOrderStep(stepIdx) {
                const idx = Math.min(3, Math.max(0, Number(stepIdx)));
                const tau = clockTaus[idx];
                if (orderSlider) orderSlider.value = String(idx);
                if (orderValOut) orderValOut.textContent = tau;
                if (orderBinLabelA) orderBinLabelA.textContent = `Clock bin ${idx + 1} / 4`;
                if (orderBinLabelB) orderBinLabelB.textContent = `Clock bin ${idx + 1} / 4`;
                if (orderSyncMarker) {
                    orderSyncMarker.innerHTML = `Same relative clock (&tau; = ${tau}) &rarr; aligned procedural step, zero labels`;
                }
                orderCells.forEach((cell) => {
                    cell.classList.toggle('active', Number(cell.getAttribute('data-clock-step')) === idx);
                });
            }

            if (orderSlider) {
                orderSlider.addEventListener('input', () => setOrderStep(orderSlider.value));
            }
            orderCells.forEach((cell) => {
                cell.addEventListener('click', () => setOrderStep(cell.getAttribute('data-clock-step')));
            });
            setOrderStep(2);

            orderViewBtns.forEach((btn) => {
                btn.addEventListener('click', () => {
                    orderViewBtns.forEach((b) => {
                        const active = b === btn;
                        b.classList.toggle('active', active);
                        b.setAttribute('aria-selected', String(active));
                    });
                    const view = btn.getAttribute('data-order-view');
                    if (view === 'strips') {
                        if (orderFigureImg) orderFigureImg.hidden = true;
                        if (orderStripsWrap) orderStripsWrap.hidden = false;
                        if (orderSliderGroup) orderSliderGroup.hidden = false;
                        if (orderFigureCaption) orderFigureCaption.hidden = true;
                        if (orderVisualStage) orderVisualStage.classList.remove('showing-figure');
                    } else {
                        if (orderStripsWrap) orderStripsWrap.hidden = true;
                        if (orderSliderGroup) orderSliderGroup.hidden = true;
                        if (orderFigureCaption) orderFigureCaption.hidden = false;
                        if (orderFigureImg) {
                            orderFigureImg.src = btn.getAttribute('data-order-src');
                            orderFigureImg.hidden = false;
                        }
                        if (orderVisualStage) orderVisualStage.classList.add('showing-figure');
                    }
                });
            });
        }

        // 7. Hydrate Obfuscated Email Links
        document.querySelectorAll('a[data-email-user][data-email-domain]').forEach((link) => {
            const addr = `${link.dataset.emailUser}@${link.dataset.emailDomain}`;
            link.href = `mailto:${addr}`;
        });

        // 8. Scroll Reveal Observer
        const revealEls = document.querySelectorAll('.reveal');
        if (revealEls.length && !prefersReducedMotion && 'IntersectionObserver' in window) {
            const observer = new IntersectionObserver((entries, obs) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('is-visible');
                        obs.unobserve(entry.target);
                    }
                });
            }, { rootMargin: '0px 0px -60px 0px', threshold: 0.08 });

            revealEls.forEach((el) => observer.observe(el));
        } else {
            revealEls.forEach((el) => el.classList.add('is-visible'));
        }
    });
})();
