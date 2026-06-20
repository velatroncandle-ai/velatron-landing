(function () {
  const STORAGE_KEY = "vltn-intro-seen";
  const TAGLINE = "The Guardian of the Bullrun has Awakened.";

  // Only run on the landing page
  const path = window.location.pathname;
  if (path !== "/" && path !== "/index.html") return;

  // Skip if already seen, or if user explicitly forces replay via #intro
  const forceReplay = window.location.hash === "#intro";
  if (!forceReplay && localStorage.getItem(STORAGE_KEY) === "1") return;

  // Skip if reduced motion is preferred
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) {
    localStorage.setItem(STORAGE_KEY, "1");
    return;
  }

  function build() {
    const overlay = document.createElement("div");
    overlay.className = "intro-overlay";
    overlay.setAttribute("aria-hidden", "true");

    const inner = document.createElement("div");
    inner.className = "intro-inner";

    const logo = document.createElement("img");
    logo.className = "intro-logo";
    logo.src = "/static/images/vltn-logo-256.png";
    logo.alt = "";
    logo.draggable = false;

    const brand = document.createElement("div");
    brand.className = "intro-brand";
    brand.textContent = "VELATRON";

    const tag = document.createElement("div");
    tag.className = "intro-tagline";
    const tagText = document.createElement("span");
    tagText.className = "intro-tagline-text";
    tag.appendChild(tagText);
    const caret = document.createElement("span");
    caret.className = "intro-caret";
    tag.appendChild(caret);

    const skip = document.createElement("button");
    skip.type = "button";
    skip.className = "intro-skip";
    skip.textContent = "Skip ↵";

    const grid = document.createElement("div");
    grid.className = "intro-grid";

    inner.appendChild(logo);
    inner.appendChild(brand);
    inner.appendChild(tag);
    overlay.appendChild(grid);
    overlay.appendChild(inner);
    overlay.appendChild(skip);
    document.body.appendChild(overlay);
    return { overlay, tagText, caret, skip };
  }

  function typeOut(el, text, perChar = 38) {
    return new Promise(resolve => {
      let i = 0;
      function step() {
        if (i > text.length) return resolve();
        el.textContent = text.slice(0, i);
        i++;
        setTimeout(step, perChar);
      }
      step();
    });
  }

  async function run() {
    document.documentElement.classList.add("intro-active");
    const { overlay, tagText, caret, skip } = build();
    let dismissed = false;

    function dismiss() {
      if (dismissed) return;
      dismissed = true;
      overlay.classList.add("is-leaving");
      setTimeout(() => {
        overlay.remove();
        document.documentElement.classList.remove("intro-active");
        localStorage.setItem(STORAGE_KEY, "1");
      }, 700);
    }

    skip.addEventListener("click", dismiss);
    document.addEventListener("keydown", function onKey(e) {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        dismiss();
        document.removeEventListener("keydown", onKey);
      }
    });
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) dismiss();
    });

    // Reveal phase
    requestAnimationFrame(() => overlay.classList.add("is-visible"));

    // Wait for the logo + brand to settle
    await new Promise(r => setTimeout(r, 1300));
    if (dismissed) return;

    // Type the tagline
    await typeOut(tagText, TAGLINE, 36);
    if (dismissed) return;

    // Hold the final frame briefly
    caret.classList.add("is-static");
    await new Promise(r => setTimeout(r, 1200));
    if (dismissed) return;

    dismiss();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else {
    run();
  }
})();
