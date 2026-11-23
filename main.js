const root = document.documentElement;
const header = document.querySelector("header");
const navLinks = document.querySelectorAll(".links a");
const themeToggle = document.querySelector(".theme-toggle");
const themeIcon = themeToggle.querySelector("i");
const scrollTopBtn = document.querySelector(".scroll-to-top");
const preloader = document.querySelector(".preloader");

// Preloader: fade out once everything has loaded, with a fallback in case a CDN is slow
function hidePreloader() {
    preloader.classList.add("hidden");
}
window.addEventListener("load", hidePreloader);
setTimeout(hidePreloader, 3000);

// Theme toggle (persisted in localStorage when available)
function applyTheme(theme) {
    const isLight = theme === "light";
    root.classList.toggle("light-theme", isLight);
    themeIcon.classList.toggle("fa-sun", !isLight);
    themeIcon.classList.toggle("fa-moon", isLight);
    themeToggle.setAttribute("aria-label", isLight ? "Switch to dark theme" : "Switch to light theme");
}

function getSavedTheme() {
    try {
        return localStorage.getItem("theme");
    } catch (e) {
        return null;
    }
}

function saveTheme(theme) {
    try {
        localStorage.setItem("theme", theme);
    } catch (e) {
        // storage unavailable; theme just won't persist
    }
}

applyTheme(getSavedTheme() || "dark");

themeToggle.addEventListener("click", () => {
    const next = root.classList.contains("light-theme") ? "dark" : "light";
    applyTheme(next);
    saveTheme(next);
});

// Scroll-to-top button
scrollTopBtn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
});

// Scroll state: header style, scroll-to-top visibility, active nav link
const navSections = Array.from(navLinks)
    .map((link) => ({ link, section: document.querySelector(link.getAttribute("href")) }))
    .filter((item) => item.section);

function updateActiveLink() {
    let current = navSections[0];
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;

    if (atBottom) {
        current = navSections[navSections.length - 1];
    } else {
        navSections.forEach((item) => {
            if (item.section.getBoundingClientRect().top <= window.innerHeight * 0.4) {
                current = item;
            }
        });
    }

    navSections.forEach((item) => item.link.classList.toggle("active", item === current));
}

function onScroll() {
    const y = window.scrollY;
    header.classList.toggle("active", y >= 50);
    scrollTopBtn.classList.toggle("show", y >= 300);
    updateActiveLink();
}

window.addEventListener("scroll", onScroll, { passive: true });
onScroll();
