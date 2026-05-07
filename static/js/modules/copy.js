(function () {
  const buttons = document.querySelectorAll('[data-copy]');
  if (!buttons.length) return;

  let toast = null;
  function ensureToast() {
    if (toast) return toast;
    toast = document.createElement('div');
    toast.className = 'copy-toast';
    toast.textContent = 'Copied to clipboard';
    document.body.appendChild(toast);
    return toast;
  }

  function showToast(label) {
    const t = ensureToast();
    t.textContent = label;
    t.classList.add('is-visible');
    clearTimeout(t._hideTimer);
    t._hideTimer = setTimeout(() => t.classList.remove('is-visible'), 1600);
  }

  buttons.forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      const text = btn.dataset.copy;
      if (!text) return;
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
        } else {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
        }
        btn.classList.add('is-copied');
        showToast('Copied · ' + text.slice(0, 8) + '…' + text.slice(-4));
        setTimeout(() => btn.classList.remove('is-copied'), 1400);
      } catch (err) {
        showToast('Copy failed');
      }
    });
  });
})();
