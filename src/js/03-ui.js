/* ==========================================================================
   03-ui.js — Felek Mangalbaşı
   -----------------------------------------------------------------------
   Sayfa iskeleti etkilesimleri:
   - Vitrin karuselleri (initCarousel) ve bfcache temizligi
   - Mobil hamburger menu (<details> + aria-expanded + Escape)
   - Kaydirinca header'in kuculmesi (tek rAF ile, INP dostu)
   - IntersectionObserver ile .reveal animasyonlari ve hero fallback
   Bagimlilik: yok.
   -----------------------------------------------------------------------
   NOT: Bu dosya tek basina calismaz. tools/build.js tarafindan
   js/script.js icine birlestirilir; bu baslik blogu ciktiya girmez.
   ========================================================================== */

    // --- Mobile Menu Toggle ---
    const menuToggle = document.getElementById('menu-toggle');
    const headerNav = document.getElementById('header');
    const navLinks = document.querySelectorAll('.nav-links a');

    function setMenuOpen(isOpen) {
        if (!menuToggle || !headerNav) return;
        headerNav.classList.toggle('active', isOpen);
        menuToggle.classList.toggle('active', isOpen);
        menuToggle.setAttribute('aria-expanded', String(isOpen));
        const toggleKey = isOpen ? 'aria_menu_toggle_close' : 'aria_menu_toggle_open';
        if (typeof translations !== 'undefined' && translations[currentLang] && translations[currentLang][toggleKey]) {
            menuToggle.setAttribute('aria-label', translations[currentLang][toggleKey]);
        } else {
            menuToggle.setAttribute('aria-label', isOpen ? 'Menüyü kapat' : 'Menüyü aç');
        }
    }

    if (menuToggle && headerNav) {
        menuToggle.addEventListener('click', () => {
            setMenuOpen(!headerNav.classList.contains('active'));
        });

        // Close menu when a link is clicked
        navLinks.forEach(link => {
            link.addEventListener('click', () => setMenuOpen(false));
        });

        // Close menu on Escape and return focus to toggle button
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && headerNav.classList.contains('active')) {
                setMenuOpen(false);
                menuToggle.focus();
            }
        });
    }

    // --- Footer year (kept in sync with js/site.js used on the landing pages) ---
    const yearEl = document.getElementById('year');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    // --- Sticky Header ---
    const header = document.getElementById('header');
    if (header) {
        let scrollTicking = false;
        window.addEventListener('scroll', () => {
            if (!scrollTicking) {
                requestAnimationFrame(() => {
                    if (window.scrollY > 50) {
                        header.classList.add('scrolled');
                    } else {
                        header.classList.remove('scrolled');
                    }
                    scrollTicking = false;
                });
                scrollTicking = true;
            }
        }, { passive: true });
    }

    // --- Reveal Animations ---
    const reveals = document.querySelectorAll('.reveal');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('visible');
          observer.unobserve(e.target);
        }
      });
    }, { threshold: 0.1 });

    reveals.forEach(el => observer.observe(el));

    // Hero instant reveal on load
    window.addEventListener('load', () => {
      document.querySelectorAll('.hero .reveal').forEach((el, i) => {
        setTimeout(() => el.classList.add('visible'), 200 + i * 150);
      });
    });

