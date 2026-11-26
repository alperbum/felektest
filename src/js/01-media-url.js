/* ==========================================================================
   01-media-url.js — Felek Mangalbaşı
   -----------------------------------------------------------------------
   Gorsel URL normalizasyonu. Supabase Storage adreslerini sitenin
   kendi /images/ alt yoluna cevirir (CDN + onbellek birligi icin).
   Bagimlilik: yok.
   -----------------------------------------------------------------------
   NOT: Bu dosya tek basina calismaz. tools/build.js tarafindan
   js/script.js icine birlestirilir; bu baslik blogu ciktiya girmez.
   ========================================================================== */
    function normalizeImageUrl(url) {
        if (!url) return '';
        if (url.includes('supabase.co/storage/v1/object/public/images/')) {
            url = url.replace(/https?:\/\/.*\.supabase\.co\/storage\/v1\/object\/public\/images\//, 'https://www.felekmangalbasi.com/images/');
        }
        return url.replace(/\/images\/mezeler\/(1781181200251_zd9ee47pn|1781181314329_aux5wmuu3|1781181361729_ct0z394n3)\.png$/i, '/images/mezeler/$1.webp');
    }

    function toSupabaseFallbackUrl(url) {
        if (!url || !window.SUPABASE_URL || window.SUPABASE_URL === 'BURAYA_SUPABASE_URL_GELECEK') return '';
        const match = url.match(/^https?:\/\/(?:www\.)?felekmangalbasi\.com\/images\/(.+?)(?:\?.*)?$/i);
        if (!match) return '';
        return window.SUPABASE_URL.replace(/\/$/, '') + '/storage/v1/object/public/images/' + match[1];
    }

    // --- Language Switcher ---
    const langSwitcher = document.getElementById('lang-switcher');