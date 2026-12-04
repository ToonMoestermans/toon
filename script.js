// Toon Moestermans — Portfolio 2027

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------------------------------------------------------------- videos play only while visible
// (muted loops are the work itself, so they also play when the OS asks for reduced motion)
const videos = [...document.querySelectorAll(".media video")];
const visible = new Set();
function warm(v) {                       // start downloading (once)
    if (v.preload !== "auto") { v.preload = "auto"; v.load(); }
}
function start(v) {
    warm(v);
    v.muted = true;
    v.play().catch(() => {});
}
const videoObserver = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) { visible.add(target); start(target); }
        else { visible.delete(target); target.pause(); }
    });
}, { threshold: 0.2 });
videos.forEach((v) => videoObserver.observe(v));

// load videos before they scroll into view: anything within two screens starts downloading
const nearObserver = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => { if (isIntersecting) { warm(target); nearObserver.unobserve(target); } });
}, { rootMargin: "200% 0px 200% 0px" });
videos.forEach((v) => nearObserver.observe(v));

// once the page is in, fetch the rest quietly one by one in page order (skipped when a phone asks to save data)
const saveData = navigator.connection && (navigator.connection.saveData || /2g/.test(navigator.connection.effectiveType || ""));
if (!saveData) addEventListener("load", async () => {
    for (const v of videos) {
        if (v.readyState >= 4) continue;
        warm(v);
        await new Promise((done) => {
            if (v.readyState >= 4) return done();
            v.addEventListener("canplaythrough", done, { once: true });
            v.addEventListener("error", done, { once: true });
            setTimeout(done, 8000);      // never wait forever on one file
        });
    }
});
// if a browser blocked autoplay, the first tap, click or key starts whatever is on screen
["pointerdown", "keydown", "touchstart"].forEach((ev) =>
    addEventListener(ev, () => visible.forEach((v) => { if (v.paused) v.play().catch(() => {}); }), { passive: true }));

// ---------------------------------------------------------------- header: current chapter / project
const curCh = document.getElementById("cur-ch");
const curPr = document.getElementById("cur-pr");
const sections = document.querySelectorAll("[data-ch]");
const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        curCh.textContent = target.dataset.ch;
        curPr.textContent = target.dataset.title;
    });
}, { rootMargin: "-40% 0px -55% 0px" });
sections.forEach((s) => sectionObserver.observe(s));
const hero = document.getElementById("top");
new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { curCh.textContent = ""; curPr.textContent = ""; }
}, { rootMargin: "0px 0px -60% 0px" }).observe(hero);

// ---------------------------------------------------------------- lightbox
const items = [...document.querySelectorAll(".media img, .media video")];
const lightbox = document.querySelector(".lightbox");
const stage = lightbox.querySelector(".lb-stage");
const lbTitle = lightbox.querySelector(".lb-title");
const lbCap = lightbox.querySelector(".lb-cap");
const lbCount = lightbox.querySelector(".lb-count");
let current = 0;

function show(i) {
    current = (i + items.length) % items.length;
    const el = items[current];
    stage.innerHTML = "";
    let m;
    if (el.tagName === "VIDEO") {
        m = document.createElement("video");
        Object.assign(m, { src: el.currentSrc || el.src, poster: el.poster, muted: true, loop: true, playsInline: true, autoplay: true });
    } else {
        m = document.createElement("img");
        m.src = el.src; m.alt = el.alt;
    }
    stage.appendChild(m);
    lbTitle.textContent = el.dataset.title;
    lbCap.textContent = el.dataset.cap;
    lbCount.textContent = `${current + 1} / ${items.length}`;
}

function open(i) {
    show(i);
    lightbox.classList.add("active");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    videos.forEach((v) => v.pause());
}

function close() {
    lightbox.classList.remove("active");
    lightbox.setAttribute("aria-hidden", "true");
    stage.innerHTML = "";
    document.body.style.overflow = "";
    videos.forEach((v) => { if (visible.has(v)) v.play().catch(() => {}); });
}

items.forEach((el, i) => el.addEventListener("click", () => open(i)));
lightbox.querySelector(".lb-next").addEventListener("click", () => show(current + 1));
lightbox.querySelector(".lb-prev").addEventListener("click", () => show(current - 1));
lightbox.querySelector(".lb-close").addEventListener("click", close);
lightbox.addEventListener("click", (e) => { if (e.target === lightbox || e.target === stage) close(); });

document.addEventListener("keydown", (e) => {
    if (!lightbox.classList.contains("active")) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowRight") show(current + 1);
    if (e.key === "ArrowLeft") show(current - 1);
});

// swipe on touch screens
let x0 = null;
lightbox.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
lightbox.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
    x0 = null;
});
