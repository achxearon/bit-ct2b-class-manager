/* ==========================================================================
   Runtime configuration
   The frontend is hosted on GitHub Pages; the API lives on Render.
   Change PRODUCTION_API if your Render service uses a different URL.
   For local split testing, open the frontend with:
     ?api=http://localhost:3000
   ========================================================================== */
(function () {
    const PRODUCTION_API = 'https://bit-ct2b-class-manager-api.onrender.com';
    const STORAGE_KEY = 'classroom-api-base';

    const params = new URLSearchParams(location.search);
    if (params.has('api')) {
        const value = (params.get('api') || '').replace(/\/+$/, '');
        if (value) sessionStorage.setItem(STORAGE_KEY, value);
        else sessionStorage.removeItem(STORAGE_KEY);
    }

    const stored = sessionStorage.getItem(STORAGE_KEY);
    const isGitHubPages = /\.github\.io$/i.test(location.hostname);
    const base = stored || (isGitHubPages ? PRODUCTION_API : '');

    window.CLASSROOM_API_BASE = base.replace(/\/+$/, '');
})();
