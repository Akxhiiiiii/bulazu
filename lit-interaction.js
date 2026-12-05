(() => {
  const stage = document.getElementById('lit-stage');
  const canvas = stage?.querySelector('.lit-stage__trail');
  const context = canvas?.getContext('2d', { alpha: true });
  if (!stage || !canvas || !context) return;

  // Lit's five defining pixel colors from the approved individual sheet.
  const colors = ['#FF791F', '#F968E5', '#1389FE', '#FFE552', '#00AB7B'];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const compactScreen = window.matchMedia('(max-width: 700px)');
  const particles = [];
  let width = 1;
  let height = 1;
  let lastPoint = null;
  let frame = 0;
  let lastFrameTime = 0;
  let colorIndex = 0;
  let keyboardX = 0;
  let keyboardY = 0;

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const centerY = () => height * (compactScreen.matches ? 0.5 : 0.6);

  function resize() {
    const bounds = stage.getBoundingClientRect();
    width = Math.max(1, bounds.width);
    height = Math.max(1, bounds.height);
    const density = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    context.setTransform(density, 0, 0, density, 0, 0);
    keyboardX = width / 2;
    keyboardY = centerY();
    lastPoint = null;
  }

  function addCube(x, y) {
    const size = (compactScreen.matches ? 6 : 8) + Math.random() * (compactScreen.matches ? 6 : 8);
    particles.push({
      x: x + (Math.random() - 0.5) * 12,
      y: y + (Math.random() - 0.5) * 12,
      vx: (Math.random() - 0.5) * 18,
      vy: -8 - Math.random() * 16,
      angle: (Math.random() - 0.5) * 0.55,
      spin: (Math.random() - 0.5) * 0.9,
      size,
      life: 1,
      color: colors[colorIndex++ % colors.length],
    });
    if (particles.length > 100) particles.splice(0, particles.length - 100);
  }

  function drawCube(cube) {
    const size = cube.size * (0.72 + cube.life * 0.28);
    context.save();
    context.translate(cube.x, cube.y);
    context.rotate(cube.angle);
    context.globalAlpha = Math.min(1, cube.life * 1.3);
    context.shadowBlur = 11;
    context.shadowColor = cube.color;
    context.fillStyle = cube.color;
    context.fillRect(-size / 2, -size / 2, size, size);
    context.shadowBlur = 0;
    context.fillStyle = '#ffffff77';
    context.beginPath();
    context.moveTo(-size / 2, -size / 2);
    context.lineTo(size / 2, -size / 2);
    context.lineTo(size * 0.26, -size * 0.22);
    context.lineTo(-size * 0.26, -size * 0.22);
    context.closePath();
    context.fill();
    context.fillStyle = '#00000044';
    context.beginPath();
    context.moveTo(size / 2, -size / 2);
    context.lineTo(size / 2, size / 2);
    context.lineTo(size * 0.27, size * 0.28);
    context.lineTo(size * 0.27, -size * 0.22);
    context.closePath();
    context.fill();
    context.restore();
  }

  function tick(now) {
    frame = 0;
    if (document.hidden || reducedMotion.matches) return;
    const elapsed = lastFrameTime ? Math.min(0.05, (now - lastFrameTime) / 1000) : 1 / 60;
    lastFrameTime = now;
    context.clearRect(0, 0, width, height);
    for (let i = particles.length - 1; i >= 0; i--) {
      const cube = particles[i];
      cube.life -= elapsed / 1.9;
      if (cube.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      cube.x += cube.vx * elapsed;
      cube.y += cube.vy * elapsed;
      cube.angle += cube.spin * elapsed;
      drawCube(cube);
    }
    if (particles.length) frame = requestAnimationFrame(tick);
    else lastFrameTime = 0;
  }

  function wake() {
    if (!frame && !reducedMotion.matches && !document.hidden) frame = requestAnimationFrame(tick);
  }

  function point(x, y) {
    if (reducedMotion.matches) return;
    if (lastPoint) {
      const step = 18;
      const length = Math.hypot(x - lastPoint.x, y - lastPoint.y);
      const count = Math.min(24, Math.max(1, Math.ceil(length / step)));
      for (let i = 1; i <= count; i++) {
        const t = i / count;
        addCube(lastPoint.x + (x - lastPoint.x) * t, lastPoint.y + (y - lastPoint.y) * t);
      }
    } else addCube(x, y);
    lastPoint = { x, y };
    wake();
  }

  function pointer(event) {
    const bounds = stage.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) {
      lastPoint = null;
      wake();
      return;
    }
    point(event.clientX - bounds.left, event.clientY - bounds.top);
  }

  stage.addEventListener('keydown', (event) => {
    const arrows = { ArrowLeft: [-28, 0], ArrowRight: [28, 0], ArrowUp: [0, -28], ArrowDown: [0, 28] };
    if (reducedMotion.matches || !arrows[event.key]) return;
    event.preventDefault();
    keyboardX = clamp(keyboardX + arrows[event.key][0], 12, width - 12);
    keyboardY = clamp(keyboardY + arrows[event.key][1], 12, height - 12);
    point(keyboardX, keyboardY);
  });
  stage.addEventListener('blur', () => { lastPoint = null; });
  window.addEventListener('pointermove', pointer, { passive: true });
  window.addEventListener('pointerdown', pointer, { passive: true });
  window.addEventListener('pointercancel', () => { lastPoint = null; });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  reducedMotion.addEventListener('change', () => {
    particles.length = 0;
    context.clearRect(0, 0, width, height);
    stage.tabIndex = reducedMotion.matches ? -1 : 0;
  });
  new ResizeObserver(resize).observe(stage);
  resize();
  stage.tabIndex = reducedMotion.matches ? -1 : 0;
})();
