(function () {
  function init() {
    const hamburger = document.getElementById('hamburger');
    const drawer = document.getElementById('drawer');
    if (!hamburger || !drawer) return;

    function closeDrawer() {
      hamburger.classList.remove('active');
      drawer.classList.remove('open');
    }

    hamburger.addEventListener('click', () => {
      hamburger.classList.toggle('active');
      drawer.classList.toggle('open');
    });

    drawer.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', closeDrawer);
    });

    document.addEventListener('click', (e) => {
      if (!drawer.classList.contains('open')) return;
      if (drawer.contains(e.target) || hamburger.contains(e.target)) return;
      closeDrawer();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeDrawer();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
