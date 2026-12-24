(() => {
    const $ = (id) => document.getElementById(id);
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    const colors = { dark: '#07060f', light: '#f4f6fb' };

    function applyTheme(theme) {
        const next = theme === 'light' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('theme', next);
        if (themeMeta) themeMeta.setAttribute('content', colors[next]);
        const toggle = $('theme-toggle');
        toggle?.setAttribute('aria-checked', next === 'light' ? 'true' : 'false');
        toggle?.setAttribute('aria-label', 'Light theme');
    }

    applyTheme(document.documentElement.getAttribute('data-theme'));
    const themeToggle = $('theme-toggle');
    themeToggle?.addEventListener('click', () => {
        applyTheme(document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light');
    });
    themeToggle?.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) return;
        themeToggle.classList.add('is-held');
    });
    window.addEventListener('pointerup', () => themeToggle?.classList.remove('is-held'));
    window.addEventListener('pointercancel', () => themeToggle?.classList.remove('is-held'));

    initScroll();

    function initScroll() {
        const root = document.documentElement;
        const header = $('header');
        const progress = document.querySelector('[data-scroll-progress]');
        const parallax = [...document.querySelectorAll('[data-parallax]')];
        const reveals = [...document.querySelectorAll('[data-reveal]')];
        const counters = [...document.querySelectorAll('[data-count]')];
        const sections = [...document.querySelectorAll('[data-section]')];
        const navLinks = [...document.querySelectorAll('[data-nav]')];
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        let lastY = window.scrollY;
        let ticking = false;

        function setActive(id) {
            root.setAttribute('data-section', id);
            navLinks.forEach((link) => {
                if (link.dataset.nav === id) link.setAttribute('aria-current', 'true');
                else link.removeAttribute('aria-current');
            });
        }

        function updateScroll() {
            const y = window.scrollY;
            const max = Math.max(1, root.scrollHeight - window.innerHeight);
            const amount = Math.min(1, Math.max(0, y / max));
            root.style.setProperty('--scroll', amount.toFixed(4));
            root.setAttribute('data-scroll', amount.toFixed(2));
            document.body.setAttribute('data-scroll-dir', y >= lastY ? 'down' : 'up');
            header?.classList.toggle('is-scrolled', y > 8);
            if (progress) progress.style.setProperty('--scroll-progress', amount.toFixed(4));

            if (!reduced) {
                parallax.forEach((el) => {
                    const speed = Number(el.dataset.parallax) || 0;
                    el.style.setProperty('--parallax', `${(y * speed).toFixed(1)}px`);
                });
            }

            const mark = window.innerHeight * 0.4;
            let current = sections[0];
            sections.forEach((section) => {
                if (section.getBoundingClientRect().top <= mark) current = section;
            });
            if (max - y <= Math.max(48, window.innerHeight * 0.08)) {
                current = sections[sections.length - 1] || current;
            }
            if (current?.dataset.section) setActive(current.dataset.section);

            lastY = y;
            ticking = false;
        }

        function onScroll() {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(updateScroll);
        }

        if (reduced) {
            reveals.forEach((el) => el.classList.add('is-in'));
        } else {
            reveals.forEach((el) => {
                const delay = Number(el.dataset.delay) || 0;
                el.style.setProperty('--reveal-delay', `${delay}ms`);
            });
            const revealIo = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    entry.target.classList.add('is-in');
                    revealIo.unobserve(entry.target);
                });
            }, { threshold: 0.16, rootMargin: '0px 0px -8% 0px' });
            reveals.forEach((el) => revealIo.observe(el));
        }

        const countIo = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                const el = entry.target;
                const target = Number(el.dataset.count);
                countIo.unobserve(el);
                if (reduced || !Number.isFinite(target)) {
                    el.textContent = `${target}+`;
                    return;
                }
                const start = performance.now();
                const tick = (now) => {
                    const t = Math.min(1, (now - start) / 900);
                    const eased = 1 - (1 - t) ** 3;
                    el.textContent = `${Math.round(target * eased)}+`;
                    if (t < 1) requestAnimationFrame(tick);
                };
                requestAnimationFrame(tick);
            });
        }, { threshold: 0.6 });
        counters.forEach((el) => countIo.observe(el));

        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll, { passive: true });
        window.addEventListener('hashchange', onScroll);
        updateScroll();
    }

    const menuBtn = $('menu-btn');
    const menu = $('menu');
    function setMenu(open) {
        if (!menu || !menuBtn) return;
        menu.hidden = !open;
        menuBtn.setAttribute('aria-expanded', String(open));
        menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        document.body.style.overflow = open ? 'hidden' : '';
    }
    menuBtn?.addEventListener('click', () => setMenu(menu.hidden));
    menu?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') setMenu(false);
    });

    const audio = $('bg-music');
    const sound = $('sound');
    const soundToggle = $('sound-toggle');
    const volume = $('volume');

    function setSoundUi(playing) {
        sound?.classList.toggle('is-playing', playing);
        soundToggle?.setAttribute('aria-pressed', String(playing));
        soundToggle?.setAttribute('aria-label', playing ? 'Pause background music' : 'Play background music');
    }

    if (audio && volume) {
        const raw = localStorage.getItem('musicVolume');
        const saved = raw === null ? NaN : Number(raw);
        const level = Number.isFinite(saved) ? Math.min(1, Math.max(0, saved)) : 0.5;
        audio.volume = level;
        volume.value = String(Math.round(level * 100));
        volume.addEventListener('input', () => {
            audio.volume = Number(volume.value) / 100;
            localStorage.setItem('musicVolume', String(audio.volume));
        });
    }

    soundToggle?.addEventListener('click', async () => {
        if (!audio) return;
        if (audio.paused) {
            try {
                await audio.play();
                setSoundUi(true);
                localStorage.setItem('musicEnabled', 'true');
            } catch {
                setSoundUi(false);
            }
        } else {
            audio.pause();
            setSoundUi(false);
            localStorage.setItem('musicEnabled', 'false');
        }
    });

    const card = $('presence-card');
    if (!card) return;

    const userId = card.dataset.userId;
    const nameEl = $('presence-name');
    const handleEl = $('presence-handle');
    const statusEl = $('presence-status');
    const activityEl = $('presence-activity');
    const avatarEl = $('presence-avatar');
    const spotifyEl = $('spotify');
    const spotifyArt = $('spotify-art');
    const spotifyTrack = $('spotify-track');
    const spotifyProgress = $('spotify-progress');
    const labels = { online: 'Online', idle: 'Idle', dnd: 'Do not disturb', offline: 'Offline' };
    let spotifyRange = null;
    let lastAvatar = '';

    function avatarUrl(user) {
        if (user?.avatar) {
            const ext = user.avatar.startsWith('a_') ? 'gif' : 'png';
            return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${ext}?size=128`;
        }
        return 'https://cdn.discordapp.com/embed/avatars/0.png';
    }

    function activityCopy(presence) {
        if (presence.listening_to_spotify && presence.spotify) {
            const song = presence.spotify.song || 'Spotify';
            const artist = presence.spotify.artist ? ` · ${presence.spotify.artist}` : '';
            return `Listening to ${song}${artist}`;
        }
        const list = presence.activities || [];
        const active = list.find((item) => item.type === 0 || item.type === 1 || item.type === 2)
            || list.find((item) => item.type === 4);
        if (!active) return 'No active activity';
        if (active.type === 4) return active.state || active.name || 'Custom status';
        return [active.name, active.details, active.state].filter(Boolean).slice(0, 2).join(' · ') || 'Active on Discord';
    }

    function render(presence) {
        const user = presence.discord_user || {};
        const status = ['online', 'idle', 'dnd'].includes(presence.discord_status) ? presence.discord_status : 'offline';
        card.classList.remove('is-connecting', 'is-online', 'is-idle', 'is-dnd', 'is-offline', 'is-error');
        card.classList.add(`is-${status}`);
        nameEl.textContent = user.global_name || user.display_name || user.username || 'Unknown';
        handleEl.textContent = user.username ? `@${user.username}` : '';
        statusEl.textContent = labels[status];
        activityEl.textContent = activityCopy(presence);

        const src = avatarUrl(user);
        if (src !== lastAvatar) {
            lastAvatar = src;
            avatarEl.src = src;
            avatarEl.alt = user.username ? `${user.username}'s Discord avatar` : 'Discord avatar';
            avatarEl.hidden = false;
        }

        const listening = Boolean(presence.listening_to_spotify && presence.spotify);
        if (listening) {
            const song = presence.spotify.song || 'Unknown track';
            const artist = presence.spotify.artist || '';
            spotifyTrack.textContent = artist ? `${song} · ${artist}` : song;
            if (presence.spotify.album_art_url) {
                spotifyArt.src = presence.spotify.album_art_url;
                spotifyArt.alt = presence.spotify.album ? `${presence.spotify.album} cover` : '';
            }
            const start = presence.spotify.timestamps?.start;
            const end = presence.spotify.timestamps?.end;
            spotifyRange = start && end ? { start, end } : null;
            spotifyEl.hidden = false;
        } else {
            spotifyRange = null;
            spotifyEl.hidden = true;
        }
    }

    function tickProgress() {
        if (!spotifyProgress) return;
        if (!spotifyRange) {
            spotifyProgress.style.width = '0%';
            return;
        }
        const span = spotifyRange.end - spotifyRange.start;
        if (span <= 0) return;
        const ratio = Math.min(1, Math.max(0, (Date.now() - spotifyRange.start) / span));
        spotifyProgress.style.width = `${(ratio * 100).toFixed(1)}%`;
    }

    async function loadPresence() {
        try {
            const response = await fetch(`https://api.lanyard.rest/v1/users/${encodeURIComponent(userId)}`, { cache: 'no-store' });
            if (!response.ok) throw new Error(String(response.status));
            const payload = await response.json();
            if (!payload?.success || !payload.data) throw new Error('empty');
            render(payload.data);
        } catch {
            if (card.classList.contains('is-connecting')) {
                card.classList.remove('is-connecting');
                card.classList.add('is-error');
                nameEl.textContent = 'Presence unavailable';
                statusEl.textContent = 'Offline';
                activityEl.textContent = 'Could not load Discord presence.';
            }
        }
    }

    loadPresence();
    setInterval(loadPresence, 30000);
    setInterval(tickProgress, 1000);
})();
