(function () {
  function init() {
    const hamburger = document.getElementById('hamburger');
    const drawer = document.getElementById('drawer');
    if (!hamburger || !drawer) return;
    hamburger.addEventListener('click', () => {
      hamburger.classList.toggle('active');
      drawer.classList.toggle('open');
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
