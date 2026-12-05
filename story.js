(() => {
  const index = document.querySelector('.story-index__details');
  if (!index) return;
  index.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', () => { index.open = false; });
  });
  index.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && index.open) {
      index.open = false;
      index.querySelector('summary')?.focus();
    }
  });
})();
