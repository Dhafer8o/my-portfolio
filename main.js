const root = document.documentElement;
const header = document.querySelector("header");
const navLinks = document.querySelectorAll(".links a");
const themeToggle = document.querySelector(".theme-toggle");
const themeIcon = themeToggle.querySelector("i");
const langToggle = document.querySelector(".lang-toggle");
const scrollTopBtn = document.querySelector(".scroll-to-top");
const preloader = document.querySelector(".preloader");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const menuToggle = document.querySelector(".menu-toggle");
const menuIcon = menuToggle.querySelector("i");
const navDrawer = document.querySelector(".links");
const navOverlay = document.querySelector(".nav-overlay");
const mobileNav = window.matchMedia("(max-width: 768px)");

// Preloader: fade out once everything has loaded, with a fallback in case a CDN is slow
function hidePreloader() {
    preloader.classList.add("hidden");
}
window.addEventListener("load", hidePreloader);
setTimeout(hidePreloader, 3000);

// localStorage helpers (storage can be unavailable, e.g. in some private modes)
function getSaved(key) {
    try {
        return localStorage.getItem(key);
    } catch (e) {
        return null;
    }
}

function save(key, value) {
    try {
        localStorage.setItem(key, value);
    } catch (e) {
        // storage unavailable; the choice just won't persist
    }
}

// =========================================================
// Language (English is the markup; other languages come from translations.js)
// =========================================================

const I18N_ATTRS = ["placeholder", "aria-label", "alt", "title"];
const i18nText = Array.from(document.querySelectorAll("[data-i18n]"))
    .map((el) => ({ el, key: el.dataset.i18n, en: el.innerHTML }));
const i18nAttrs = I18N_ATTRS.flatMap((attr) =>
    Array.from(document.querySelectorAll(`[data-i18n-${attr}]`))
        .map((el) => ({ el, attr, key: el.getAttribute(`data-i18n-${attr}`), en: el.getAttribute(attr) }))
);
const enTitle = document.title;
let currentLang = "en";

function t(key) {
    const dict = TRANSLATIONS[currentLang] || {};
    return dict[key] ?? TRANSLATIONS.en[key] ?? key;
}

function translated(key, english) {
    if (currentLang === "en") return english;
    return TRANSLATIONS[currentLang]?.[key] ?? english;
}

function applyLanguage(lang) {
    currentLang = lang === "ar" ? "ar" : "en";

    i18nText.forEach(({ el, key, en }) => {
        el.innerHTML = translated(key, en);
    });
    i18nAttrs.forEach(({ el, attr, key, en }) => {
        el.setAttribute(attr, translated(key, en));
    });
    document.title = translated("meta.title", enTitle);

    root.lang = currentLang;
    root.dir = currentLang === "ar" ? "rtl" : "ltr";

    langToggle.textContent = t("lang.toggle");
    langToggle.lang = currentLang === "ar" ? "en" : "ar";
    langToggle.setAttribute("aria-label", t("lang.label"));
    langToggle.title = t("lang.label");

    updateThemeLabel();
    updateMenuLabel();
    resetSlider();
}

// =========================================================
// Mobile menu: .links slides in as a drawer on small screens
// =========================================================

function isMenuOpen() {
    return navDrawer.classList.contains("open");
}

function updateMenuLabel() {
    menuToggle.setAttribute("aria-label", t(isMenuOpen() ? "menu.close" : "menu.open"));
}

function setMenu(open) {
    navDrawer.classList.toggle("open", open);
    navOverlay.classList.toggle("show", open);
    document.body.classList.toggle("menu-open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    menuIcon.classList.toggle("fa-bars", !open);
    menuIcon.classList.toggle("fa-xmark", open);
    updateMenuLabel();
}

menuToggle.addEventListener("click", () => {
    const open = !isMenuOpen();
    setMenu(open);
    if (open) navDrawer.querySelector("a").focus();
});

navOverlay.addEventListener("click", () => setMenu(false));

navDrawer.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setMenu(false));
});

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isMenuOpen()) {
        setMenu(false);
        menuToggle.focus();
    }
});

// Close the drawer if the screen grows past the mobile breakpoint
mobileNav.addEventListener("change", (e) => {
    if (!e.matches) setMenu(false);
});

// =========================================================
// Theme toggle
// =========================================================

function updateThemeLabel() {
    const isLight = root.classList.contains("light-theme");
    themeToggle.setAttribute("aria-label", t(isLight ? "theme.toDark" : "theme.toLight"));
}

function applyTheme(theme) {
    const isLight = theme === "light";
    root.classList.toggle("light-theme", isLight);
    themeIcon.classList.toggle("fa-sun", !isLight);
    themeIcon.classList.toggle("fa-moon", isLight);
    updateThemeLabel();
}

themeToggle.addEventListener("click", () => {
    const next = root.classList.contains("light-theme") ? "dark" : "light";
    applyTheme(next);
    save("theme", next);
});

// =========================================================
// Projects slider (a scroll-snap track, so touch swipe and keyboard scrolling work natively)
// =========================================================

const track = document.querySelector(".project-cards");
const slides = Array.from(track.children);
const prevBtn = document.querySelector(".slider-prev");
const nextBtn = document.querySelector(".slider-next");
const dotsWrap = document.querySelector(".slider-dots");

function slideStep() {
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return slides[0].offsetWidth + gap;
}

function maxIndex() {
    const visible = Math.max(1, Math.round(track.clientWidth / slideStep()));
    return Math.max(0, slides.length - visible);
}

function currentIndex() {
    // scrollLeft is negative in right-to-left layouts, so compare magnitudes
    const pos = Math.abs(track.scrollLeft);
    const maxScroll = track.scrollWidth - track.clientWidth;
    if (pos >= maxScroll - 2) return maxIndex();
    return Math.min(maxIndex(), Math.round(pos / slideStep()));
}

function goTo(index, instant) {
    const i = Math.max(0, Math.min(index, maxIndex()));
    const sign = root.dir === "rtl" ? -1 : 1;
    track.scrollTo({
        left: i * slideStep() * sign,
        behavior: instant || reduceMotion.matches ? "auto" : "smooth"
    });
}

function buildDots() {
    dotsWrap.innerHTML = "";
    for (let i = 0; i <= maxIndex(); i++) {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "slider-dot";
        dot.setAttribute("aria-label", t("slider.goTo").replace("{n}", i + 1));
        dot.addEventListener("click", () => goTo(i));
        dotsWrap.appendChild(dot);
    }
}

function updateSlider() {
    const index = currentIndex();
    Array.from(dotsWrap.children).forEach((dot, i) => {
        const active = i === index;
        dot.classList.toggle("active", active);
        if (active) {
            dot.setAttribute("aria-current", "true");
        } else {
            dot.removeAttribute("aria-current");
        }
    });
    prevBtn.disabled = index === 0;
    nextBtn.disabled = index >= maxIndex();
}

function resetSlider() {
    goTo(0, true);
    buildDots();
    updateSlider();
}

prevBtn.addEventListener("click", () => goTo(currentIndex() - 1));
nextBtn.addEventListener("click", () => goTo(currentIndex() + 1));

let sliderFrame = null;
track.addEventListener("scroll", () => {
    if (sliderFrame) return;
    sliderFrame = requestAnimationFrame(() => {
        sliderFrame = null;
        updateSlider();
    });
}, { passive: true });

let lastDotCount = 0;
window.addEventListener("resize", () => {
    const count = maxIndex() + 1;
    if (count !== lastDotCount) {
        lastDotCount = count;
        buildDots();
    }
    updateSlider();
});

// =========================================================
// Designs lightbox: click a design to view it larger
// =========================================================

const lightbox = document.querySelector(".lightbox");
const lightboxImg = lightbox.querySelector("img");
const lightboxTitle = lightbox.querySelector(".lightbox-title");
const lightboxCounter = lightbox.querySelector(".lightbox-counter");
const lightboxToolbar = lightbox.querySelector(".lightbox-toolbar");
const lightboxPrev = lightbox.querySelector(".lightbox-prev");
const lightboxNext = lightbox.querySelector(".lightbox-next");

// A card with data-gallery opens a browsable set of screens: { card, device, mode, index }
let gallery = null;

// "12-home" -> "home"; the label comes from TRANSLATIONS ("screens.home")
const screenSlug = (file) => file.replace(/^\d+-/, "").replace(/\.\w+$/, "");
// Screens are .jpg unless the list names another extension, e.g. "01-sign-in.png"
const screenSrc = (file) =>
    `${gallery.card.dataset.gallery}/${gallery.device}/${gallery.mode}/${/\.\w+$/.test(file) ? file : `${file}.jpg`}`;
const galleryScreens = () => gallery.card.dataset[gallery.device].trim().split(/\s+/);
// data-modes lists the colour modes a design has; defaults to both
const galleryModes = (card) => (card.dataset.modes || "dark light").trim().split(/\s+/);
const modeSwitch = lightboxToolbar.querySelector("[data-mode]").parentElement;

function showGalleryScreen() {
    const screens = galleryScreens();
    const file = screens[gallery.index];
    const title = gallery.card.querySelector("h3").textContent;
    const screenName = t(`screens.${screenSlug(file)}`);

    lightboxImg.src = screenSrc(file);
    lightboxImg.alt = `${title}: ${screenName}`;
    // A single-screen set needs no arrows, counter, or screen name
    const single = screens.length < 2;
    lightboxTitle.textContent = single ? title : `${title} · ${screenName}`;
    lightboxCounter.textContent = `${gallery.index + 1} / ${screens.length}`;
    lightboxCounter.hidden = single;
    lightboxPrev.hidden = single;
    lightboxNext.hidden = single;
    lightbox.classList.toggle("is-mobile", gallery.device === "mobile");

    lightboxToolbar.querySelectorAll("[data-device]").forEach((b) =>
        b.setAttribute("aria-pressed", b.dataset.device === gallery.device));
    lightboxToolbar.querySelectorAll("[data-mode]").forEach((b) =>
        b.setAttribute("aria-pressed", b.dataset.mode === gallery.mode));

    // Warm the cache for the next screen so stepping through feels instant
    const nextFile = screens[(gallery.index + 1) % screens.length];
    new Image().src = screenSrc(nextFile);
}

function stepGallery(delta) {
    const count = galleryScreens().length;
    gallery.index = (gallery.index + delta + count) % count;
    showGalleryScreen();
}

function setGalleryMode(isGallery) {
    lightbox.classList.toggle("is-gallery", isGallery);
    lightboxToolbar.hidden = !isGallery;
    lightboxPrev.hidden = !isGallery;
    lightboxNext.hidden = !isGallery;
    lightboxCounter.hidden = !isGallery;
}

document.querySelectorAll(".design-thumb").forEach((thumb) => {
    thumb.addEventListener("click", () => {
        const card = thumb.closest(".design-card");

        if (card.dataset.gallery) {
            // Start on the home screen, matching the site's current theme when the design has it
            const modes = galleryModes(card);
            const themeMode = root.classList.contains("light-theme") ? "light" : "dark";
            const mode = modes.includes(themeMode) ? themeMode : modes[0];
            modeSwitch.hidden = modes.length < 2;
            gallery = { card, device: "desktop", mode, index: 0 };
            const home = galleryScreens().findIndex((f) => screenSlug(f) === "home");
            gallery.index = Math.max(home, 0);
            setGalleryMode(true);
            showGalleryScreen();
        } else {
            gallery = null;
            setGalleryMode(false);
            const img = thumb.querySelector("img");
            lightboxImg.src = img.src;
            lightboxImg.alt = img.alt;
            lightboxTitle.textContent = card.querySelector("h3").textContent;
        }
        lightbox.showModal();
    });
});

lightboxToolbar.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn || !gallery) return;

    if (btn.dataset.device && btn.dataset.device !== gallery.device) {
        // Stay on the same screen if the other device has it
        const slug = screenSlug(galleryScreens()[gallery.index]);
        gallery.device = btn.dataset.device;
        const match = galleryScreens().findIndex((f) => screenSlug(f) === slug);
        gallery.index = match >= 0 ? match : Math.min(gallery.index, galleryScreens().length - 1);
    }
    if (btn.dataset.mode) gallery.mode = btn.dataset.mode;
    showGalleryScreen();
});

// Full-page screenshots are much taller than wide: show them at full width and let them scroll
lightboxImg.addEventListener("load", () => {
    lightbox.classList.toggle("is-tall", lightboxImg.naturalHeight > lightboxImg.naturalWidth * 1.3);
    lightboxImg.parentElement.scrollTop = 0;
});

lightboxPrev.addEventListener("click", () => stepGallery(-1));
lightboxNext.addEventListener("click", () => stepGallery(1));

lightbox.addEventListener("keydown", (e) => {
    if (!gallery || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
    // In right-to-left the "next" arrow points left
    const forward = (e.key === "ArrowRight") !== (root.dir === "rtl");
    stepGallery(forward ? 1 : -1);
    e.preventDefault();
});

lightbox.querySelector(".lightbox-close").addEventListener("click", () => lightbox.close());

// A click on the dimmed backdrop lands on the dialog element itself
lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) lightbox.close();
});

// =========================================================
// Initial state
// =========================================================

applyTheme(getSaved("theme") || "dark");

const browserLang = (navigator.language || "").toLowerCase().startsWith("ar") ? "ar" : "en";
applyLanguage(getSaved("lang") || browserLang);
lastDotCount = maxIndex() + 1;

langToggle.addEventListener("click", () => {
    const next = currentLang === "ar" ? "en" : "ar";
    applyLanguage(next);
    save("lang", next);
});

// =========================================================
// Scroll-to-top, header state, active nav link
// =========================================================

scrollTopBtn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
});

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
