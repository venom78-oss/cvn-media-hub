(function () {
    const root = document.documentElement;
    const storageKey = "cvn-media-hub-theme";
    const systemPreference = window.matchMedia("(prefers-color-scheme: dark)");
    let hasSavedPreference = false;
    let theme = systemPreference.matches ? "dark" : "light";

    try {
        const savedPreference = window.localStorage.getItem(storageKey);
        if (savedPreference === "light" || savedPreference === "dark") {
            theme = savedPreference;
            hasSavedPreference = true;
        }
    } catch (error) {
        console.warn("Theme preference could not be read from browser storage.", error);
    }

    function applyTheme(nextTheme) {
        theme = nextTheme;
        root.dataset.theme = theme;

        const themeColor = document.querySelector('meta[name="theme-color"]');
        if (themeColor) {
            themeColor.content = theme === "dark" ? "#171512" : "#f6f2e9";
        }

        const toggle = document.querySelector(".theme-toggle");
        if (toggle) {
            const isDark = theme === "dark";
            const label = isDark ? "Switch to light mode" : "Switch to dark mode";
            toggle.setAttribute("aria-label", label);
            toggle.setAttribute("aria-pressed", String(isDark));
            toggle.title = label;
            toggle.querySelector(".theme-toggle-icon").textContent = isDark ? "☀" : "☾";
        }
    }

    function initializeToggle() {
        const toggle = document.querySelector(".theme-toggle");
        if (toggle) {
            toggle.addEventListener("click", function () {
                hasSavedPreference = true;
                applyTheme(theme === "dark" ? "light" : "dark");

                try {
                    window.localStorage.setItem(storageKey, theme);
                } catch (error) {
                    console.warn("Theme preference could not be saved in browser storage.", error);
                }
            });
        }

        const followSystemPreference = function (event) {
            if (!hasSavedPreference) {
                applyTheme(event.matches ? "dark" : "light");
            }
        };

        if (typeof systemPreference.addEventListener === "function") {
            systemPreference.addEventListener("change", followSystemPreference);
        } else if (typeof systemPreference.addListener === "function") {
            systemPreference.addListener(followSystemPreference);
        }

        applyTheme(theme);
    }

    applyTheme(theme);
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initializeToggle, { once: true });
    } else {
        initializeToggle();
    }
})();
