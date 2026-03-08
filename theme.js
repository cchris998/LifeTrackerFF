// theme.js - Global Theme Manager
(function () {
    // Check local storage for preference, default to dark
    const storedTheme = localStorage.getItem('ws_theme') || 'dark';
    document.documentElement.setAttribute('data-theme', storedTheme);

    // Expose toggle function globally
    window.toggleTheme = function () {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('ws_theme', newTheme);

        // Update toggle switch UI if present
        const toggleIcon = document.getElementById('theme-toggle-icon');
        if (toggleIcon) {
            toggleIcon.className = newTheme === 'dark' ? 'fa-solid fa-moon' : 'fa-solid fa-sun';
        }
    };
})();
