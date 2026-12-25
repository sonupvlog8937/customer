// Scroll-reveal + global circular button click loader.
// Header / main.jsx me ek baar call hota hai; dobara call karna safe hai.
let started = false;

const SELECTOR = [
  "main section",
  ".benefit-card",
  ".review-card",
  ".promo-banner-card",
  ".section-heading",
  ".card",
].join(",");

const BTN_MATCH = [
  "button",
  ".MuiButton-root",
  ".MuiIconButton-root",
  "a.btn-org",
  "a.btn-primary",
  "a.btn-border",
  ".gmo-action-btn",
].join(",");

const BTN_IGNORE_CLOSEST =
  ".swiper-button-next, .swiper-button-prev, .MuiPagination-root, .zd-no-btn-loader";

const INLINE_SPINNER_SELECTOR =
  ".MuiCircularProgress-root, .gmo-spin, .gmo-spin--current, [role='progressbar']";

const BTN_LOADER_MS = 480;

const attachButtonClickLoader = () => {
  const btnTimers = new WeakMap();

  document.addEventListener(
    "click",
    (e) => {
      const target = e.target;
      if (!target || typeof target.closest !== "function") return;
      const btn = target.closest(BTN_MATCH);
      if (!btn) return;
      if (btn.disabled || btn.getAttribute("aria-disabled") === "true") return;
      if (btn.hasAttribute("data-no-btn-loader")) return;
      if (btn.closest(BTN_IGNORE_CLOSEST)) return;
      if (btn.querySelector(INLINE_SPINNER_SELECTOR)) return;

      const prevTimer = btnTimers.get(btn);
      if (prevTimer) {
        clearTimeout(prevTimer);
      }

      btn.classList.add("zd-btn-loading");

      const earlyCheck = setTimeout(() => {
        if (btn.disabled || btn.querySelector(INLINE_SPINNER_SELECTOR)) {
          btn.classList.remove("zd-btn-loading");
        }
      }, 60);

      const timer = setTimeout(() => {
        clearTimeout(earlyCheck);
        btn.classList.remove("zd-btn-loading");
        btnTimers.delete(btn);
      }, BTN_LOADER_MS);

      btnTimers.set(btn, timer);
    },
    true,
  );
};

export function initUIEnhance() {
  if (started || typeof window === "undefined") return;
  started = true;

  // Always wire circular loading feedback on button clicks
  attachButtonClickLoader();

  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("ue-visible");
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: "0px 0px -40px 0px" }
  );

  const scan = () => {
    document.querySelectorAll(SELECTOR).forEach((el) => {
      if (el.dataset.ue || el.classList.contains("scroll-reveal") || el.closest(".home-root")) return;
      el.dataset.ue = "1";
      el.classList.add("ue-reveal");
      io.observe(el);
    });
  };

  scan();
  // route change / lazy load hone par naye elements bhi pakdo
  let t;
  new MutationObserver(() => { clearTimeout(t); t = setTimeout(scan, 120); })
    .observe(document.body, { childList: true, subtree: true });
}
