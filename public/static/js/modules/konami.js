(function () {
  const SEQUENCE = [
    "ArrowUp", "ArrowUp",
    "ArrowDown", "ArrowDown",
    "ArrowLeft", "ArrowRight",
    "ArrowLeft", "ArrowRight",
    "b", "a"
  ];

  let progress = 0;
  let triggeredByHold = false;

  function trigger() {
    if (document.body.classList.contains("bull-mode")) return;
    document.body.classList.add("bull-mode");
    localStorage.setItem("vltn-bullmode-unlocked", "1");
    spawnCandles();
    showToast();
    setTimeout(() => document.body.classList.remove("bull-mode"), 12000);
  }

  function spawnCandles() {
    const root = document.createElement("div");
    root.className = "bull-confetti";
    document.body.appendChild(root);
    const count = 80;
    const colors = ["#4dff5a", "#3eff43", "#a3e635", "#3ad6ff", "#80ff60"];
    for (let i = 0; i < count; i++) {
      const candle = document.createElement("span");
      const w = 4 + Math.random() * 6;
      const h = 14 + Math.random() * 28;
      const color = colors[i % colors.length];
      candle.style.cssText = [
        "position:fixed",
        "top:-40px",
        "left:" + (Math.random() * 100) + "%",
        "width:" + w + "px",
        "height:" + h + "px",
        "background:" + color,
        "box-shadow:0 0 12px " + color,
        "border-radius:1px",
        "opacity:0.92",
        "pointer-events:none",
        "transform:rotate(" + (Math.random() * 360) + "deg)",
        "animation:bull-fall " + (3 + Math.random() * 3) + "s linear " + (Math.random() * 1.5) + "s forwards"
      ].join(";");
      root.appendChild(candle);
    }
    setTimeout(() => root.remove(), 8000);
  }

  function showToast() {
    const toast = document.createElement("div");
    toast.className = "bull-toast";

    const icon = document.createElement("span");
    icon.className = "bull-toast-icon";
    icon.textContent = "▲";
    toast.appendChild(icon);

    const body = document.createElement("div");
    body.className = "bull-toast-body";
    const title = document.createElement("strong");
    title.textContent = "BULL MODE ACTIVATED";
    const sub = document.createElement("span");
    sub.textContent = "Achievement unlocked · Konami";
    body.appendChild(title);
    body.appendChild(sub);
    toast.appendChild(body);

    document.body.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add("is-visible"));
    setTimeout(() => {
      toast.classList.remove("is-visible");
      setTimeout(() => toast.remove(), 600);
    }, 4500);
  }

  function onKeyDown(e) {
    const expected = SEQUENCE[progress];
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (key === expected) {
      progress++;
      if (progress === SEQUENCE.length) {
        progress = 0;
        trigger();
      }
    } else {
      progress = (key === SEQUENCE[0]) ? 1 : 0;
    }
  }

  document.addEventListener("keydown", onKeyDown);

  // Mobile-friendly easter egg: long-press the brand logo for ~700ms.
  // Quick taps still navigate normally; only the sustained press triggers Bull Mode.
  const HOLD_MS = 700;
  const MOVE_TOLERANCE = 12;

  document.addEventListener("DOMContentLoaded", () => {
    const brand = document.querySelector(".brand");
    if (!brand) return;

    // Prevent iOS double-tap-to-zoom on the brand area
    brand.style.touchAction = "manipulation";

    // If the brand is now a <button> (not an <a>), wire the click to navigate to "/"
    if (brand.tagName === "BUTTON" && brand.dataset.href) {
      brand.addEventListener("click", (e) => {
        if (triggeredByHold) return;
        window.location.href = brand.dataset.href;
      });
    }

    let holdTimer = null;
    let startX = 0;
    let startY = 0;

    function clearHold() {
      if (holdTimer) {
        clearTimeout(holdTimer);
        holdTimer = null;
      }
    }

    function onPressStart(e) {
      triggeredByHold = false;
      const point = e.touches ? e.touches[0] : e;
      startX = point.clientX;
      startY = point.clientY;
      clearHold();
      holdTimer = setTimeout(() => {
        triggeredByHold = true;
        trigger();
        if (navigator.vibrate) navigator.vibrate(30);
      }, HOLD_MS);
    }

    function onPressMove(e) {
      const point = e.touches ? e.touches[0] : e;
      if (!point) return;
      if (Math.abs(point.clientX - startX) > MOVE_TOLERANCE ||
          Math.abs(point.clientY - startY) > MOVE_TOLERANCE) {
        clearHold();
      }
    }

    function onPressEnd() {
      clearHold();
    }

    // If the long-press fired, swallow the click that follows so the link
    // doesn't navigate after the easter-egg activates
    function onClickGuard(e) {
      if (triggeredByHold) {
        e.preventDefault();
        e.stopPropagation();
        triggeredByHold = false;
      }
    }

    brand.addEventListener("touchstart", onPressStart, { passive: true });
    brand.addEventListener("touchmove", onPressMove, { passive: true });
    brand.addEventListener("touchend", onPressEnd);
    brand.addEventListener("touchcancel", onPressEnd);
    brand.addEventListener("mousedown", onPressStart);
    brand.addEventListener("mousemove", onPressMove);
    brand.addEventListener("mouseup", onPressEnd);
    brand.addEventListener("mouseleave", onPressEnd);
    brand.addEventListener("click", onClickGuard, true);
    brand.addEventListener("contextmenu", (e) => {
      // suppress the long-press context menu on iOS Safari
      if (triggeredByHold) e.preventDefault();
    });
  });
})();
