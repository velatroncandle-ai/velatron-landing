(function () {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function parseTarget(raw) {
    if (raw === undefined || raw === null) return null;
    const str = String(raw).trim();
    const num = parseFloat(str.replace(/[, ]/g, ""));
    if (!isFinite(num)) return null;
    const isInt = !str.includes(".") && Math.abs(num) >= 1;
    const useGrouping = str.includes(",") || (isInt && Math.abs(num) >= 1000);
    return { num, isInt, useGrouping };
  }

  function fmt(value, info, decimals) {
    if (info.isInt) {
      const v = Math.round(value);
      return info.useGrouping ? v.toLocaleString("en-US") : String(v);
    }
    const dp = typeof decimals === "number" ? decimals : 2;
    return info.useGrouping
      ? value.toLocaleString("en-US", { minimumFractionDigits: dp, maximumFractionDigits: dp })
      : value.toFixed(dp);
  }

  // Ease-out quart — fast start, gentle finish
  function ease(t) { return 1 - Math.pow(1 - t, 4); }

  function animateCounter(el) {
    if (el.dataset.counted === "1") return;
    const info = parseTarget(el.dataset.target ?? el.textContent);
    if (!info) {
      el.dataset.counted = "1";
      return;
    }
    if (reduced) {
      el.textContent = fmt(info.num, info);
      el.dataset.counted = "1";
      return;
    }
    el.dataset.counted = "1";
    const duration = parseInt(el.dataset.duration, 10) || 1500;
    const decimals = el.dataset.decimals !== undefined ? parseInt(el.dataset.decimals, 10) : undefined;
    const start = performance.now();
    function step(now) {
      const t = Math.min(1, (now - start) / duration);
      const value = info.num * ease(t);
      el.textContent = fmt(value, info, decimals);
      if (t < 1) requestAnimationFrame(step);
      else el.textContent = fmt(info.num, info, decimals);
    }
    requestAnimationFrame(step);
  }

  function animateBar(el) {
    if (el.dataset.barAnimated === "1") return;
    const target = parseFloat(el.dataset.barTarget);
    if (!isFinite(target)) {
      el.dataset.barAnimated = "1";
      return;
    }
    el.dataset.barAnimated = "1";
    if (reduced) {
      el.style.width = target + "%";
      return;
    }
    // ensure transition exists
    el.style.transition = "width 1.4s cubic-bezier(.2,.7,.2,1)";
    el.style.width = "0%";
    requestAnimationFrame(() => {
      requestAnimationFrame(() => { el.style.width = target + "%"; });
    });
  }

  function init() {
    const counters = document.querySelectorAll(".counter[data-target], [data-counter]");
    const bars = document.querySelectorAll("[data-bar-target]");
    const all = [...counters, ...bars];
    if (!all.length) return;

    // Initial state for counters: zero them out so the animation starts from 0
    counters.forEach(el => {
      const info = parseTarget(el.dataset.target ?? el.textContent);
      if (info && !reduced) el.textContent = fmt(0, info);
    });

    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        if (el.dataset.barTarget !== undefined) animateBar(el);
        else animateCounter(el);
        io.unobserve(el);
      });
    }, { threshold: 0.35 });

    all.forEach(el => io.observe(el));
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
