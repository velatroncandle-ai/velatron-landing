(function () {
  const links = document.querySelectorAll('.primary-nav a[data-anchor]');
  if (!links.length) return;

  const linkMap = new Map();
  const sections = [];

  links.forEach(link => {
    const id = link.dataset.anchor;
    const target = document.getElementById(id);
    if (target) {
      linkMap.set(id, link);
      sections.push(target);
    }
  });

  if (!sections.length) return;

  function setActive(id) {
    links.forEach(l => l.classList.remove('is-active'));
    const link = linkMap.get(id);
    if (link) link.classList.add('is-active');
  }

  const io = new IntersectionObserver((entries) => {
    const visible = entries
      .filter(e => e.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
    if (visible.length) setActive(visible[0].target.id);
  }, {
    rootMargin: '-30% 0px -50% 0px',
    threshold: [0, 0.2, 0.5]
  });

  sections.forEach(s => io.observe(s));
})();
