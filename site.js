(() => {
  const images = [...document.querySelectorAll('[data-scene] .scene__image')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(pointer: fine)');
  let smoothScroll = null;
  let frameRequested = false;

  function paintScenes() {
    frameRequested = false;
    if (reducedMotion.matches) {
      images.forEach((image) => image.style.removeProperty('opacity'));
      return;
    }

    const viewportHeight = window.innerHeight;
    images.forEach((image) => {
      const box = image.getBoundingClientRect();
      const fadeDistance = Math.max(1, Math.min(viewportHeight * 0.2, box.height * 0.38));
      const entering = (viewportHeight - box.top) / fadeDistance;
      const leaving = box.bottom / fadeDistance;
      const opacity = Math.max(0, Math.min(1, entering, leaving));
      image.style.opacity = opacity.toFixed(3);
    });
  }

  function requestPaint() {
    if (frameRequested) return;
    frameRequested = true;
    window.requestAnimationFrame(paintScenes);
  }

  function updateScroller() {
    const shouldSmooth = !reducedMotion.matches && finePointer.matches && typeof window.Lenis === 'function';
    if (!shouldSmooth && smoothScroll) {
      smoothScroll.destroy();
      smoothScroll = null;
    } else if (shouldSmooth && !smoothScroll) {
      smoothScroll = new window.Lenis({
        autoRaf: true,
        anchors: true,
        smoothWheel: true,
        syncTouch: false,
        lerp: 0.085,
        respectReducedMotion: true,
        prevent: (node) => node instanceof Element && Boolean(node.closest('[data-lenis-prevent]'))
      });
      smoothScroll.on('scroll', requestPaint);
    }
    requestPaint();
  }

  window.addEventListener('scroll', requestPaint, { passive: true });
  window.addEventListener('resize', requestPaint, { passive: true });
  window.visualViewport?.addEventListener('resize', requestPaint, { passive: true });
  reducedMotion.addEventListener('change', updateScroller);
  finePointer.addEventListener('change', updateScroller);
  updateScroller();

  const viewer = document.getElementById('viewer');
  const viewerImage = document.getElementById('viewer-image');
  const viewerTitle = document.getElementById('viewer-title');
  const viewerCanvas = document.getElementById('viewer-canvas');
  const closeButton = document.getElementById('viewer-close');

  if (!viewer || !viewerImage || !viewerTitle || !viewerCanvas || !closeButton || !viewer.showModal) return;

  document.querySelectorAll('a[data-detail]').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const asset = new URL(link.href);
      if (asset.origin !== window.location.origin || !asset.pathname.includes('/assets/masters/')) return;

      event.preventDefault();
      const sceneImage = link.closest('[data-scene]')?.querySelector('.scene__image');
      viewerImage.src = asset.href;
      viewerImage.alt = sceneImage?.alt || 'Full landscape scene';
      viewerTitle.textContent = link.dataset.title || 'Scene detail';
      viewerCanvas.scrollLeft = 0;
      viewerCanvas.scrollTop = 0;
      viewer.showModal();
      document.documentElement.classList.add('dialog-open');
      smoothScroll?.stop();
      closeButton.focus();
    });
  });

  closeButton.addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', (event) => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('close', () => {
    document.documentElement.classList.remove('dialog-open');
    smoothScroll?.start();
    viewerImage.removeAttribute('src');
  });
})();

