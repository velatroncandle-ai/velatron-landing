(function () {
  const MINT = (window.VLTN && window.VLTN.tokenMint) || "9Z3FmHsMvETwt42RS5U5bQ6HWztorCNgbjzAWRGPpump";
  const API = "https://api.dexscreener.com/latest/dex/tokens/" + MINT;
  const REFRESH_MS = 30000;

  function $(sel) { return document.querySelector(sel); }
  function $all(sel) { return document.querySelectorAll(sel); }

  function fmtPrice(n) {
    if (!isFinite(n)) return "—";
    if (n >= 1) return "$" + n.toFixed(4);
    if (n >= 0.001) return "$" + n.toFixed(6);
    return "$" + n.toExponential(3).replace("e-", "e-");
  }

  function fmtAbbr(n) {
    if (!isFinite(n)) return "—";
    const abs = Math.abs(n);
    if (abs >= 1e9) return "$" + (n / 1e9).toFixed(2) + "B";
    if (abs >= 1e6) return "$" + (n / 1e6).toFixed(2) + "M";
    if (abs >= 1e3) return "$" + (n / 1e3).toFixed(2) + "K";
    return "$" + n.toFixed(2);
  }

  function fmtPct(n) {
    if (!isFinite(n)) return "—";
    const sign = n > 0 ? "+" : "";
    return sign + n.toFixed(2) + "%";
  }

  const previous = {};

  function update(key, newValueText, numericValue) {
    const els = $all('[data-live="' + key + '"]');
    if (!els.length) return;
    const prev = previous[key];
    const changed = prev !== undefined && numericValue !== undefined && numericValue !== prev;
    const isUp = changed && numericValue > prev;
    const isDown = changed && numericValue < prev;
    els.forEach(el => {
      el.textContent = newValueText;
      if (isUp || isDown) {
        el.classList.remove("is-flash-up", "is-flash-down");
        // force reflow so animation restarts
        void el.offsetWidth;
        el.classList.add(isUp ? "is-flash-up" : "is-flash-down");
        setTimeout(() => el.classList.remove("is-flash-up", "is-flash-down"), 1200);
      }
    });
    if (numericValue !== undefined) previous[key] = numericValue;
  }

  function setStatus(state) {
    const status = $('[data-live="status"]');
    if (!status) return;
    status.classList.toggle("is-stale", state === "stale");
    status.classList.toggle("is-error", state === "error");
  }

  async function fetchOnce() {
    try {
      const res = await fetch(API, { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      const pairs = (data.pairs || []).filter(p => p.chainId === "solana");
      if (!pairs.length) throw new Error("no solana pair");
      // pick pair with highest liquidity
      pairs.sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0));
      const p = pairs[0];

      const price = parseFloat(p.priceUsd);
      const change = parseFloat(p.priceChange?.h24);
      const mcap = parseFloat(p.marketCap || p.fdv);
      const volume = parseFloat(p.volume?.h24);
      const symbol = p.baseToken?.symbol || "VLTN";

      update("price", fmtPrice(price), price);
      update("change24h", fmtPct(change), change);
      update("marketcap", fmtAbbr(mcap), mcap);
      update("volume24h", fmtAbbr(volume), volume);
      update("symbol", symbol + "/" + (p.quoteToken?.symbol || "SOL"));

      // change colour up/down
      $all('[data-live="change24h"]').forEach(el => {
        el.classList.remove("text-up", "text-down");
        if (isFinite(change)) el.classList.add(change >= 0 ? "text-up" : "text-down");
      });

      setStatus("ok");
    } catch (e) {
      console.warn("[live-data] fetch failed:", e.message);
      setStatus("stale");
    }
  }

  if (document.querySelector("[data-live]")) {
    fetchOnce();
    setInterval(fetchOnce, REFRESH_MS);
  }
})();
