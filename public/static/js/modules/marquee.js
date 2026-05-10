(function () {
  let index = 0;
  const slides = document.getElementById('slides');
  if (!slides) return;
  const totalSlides = slides.children.length;

  function updateSlide() {
    slides.style.transform = 'translateX(' + (-index * 100) + '%)';
  }

  function nextSlide() {
    index++;
    if (index >= totalSlides) index = 0;
    updateSlide();
  }

  setInterval(nextSlide, 4000);
})();
