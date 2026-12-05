(() => {
  const stage = document.getElementById('lit-stage');
  const character = stage?.querySelector('.lit-stage__character');
  const canvas = stage?.querySelector('.lit-stage__trail');
  const context = canvas?.getContext('2d', { alpha: true });
  if (!stage || !character || !canvas || !context) return;

  // Lit's five defining pixel colors from the approved individual sheet.
  const colors = ['#FF791F', '#F968E5', '#1389FE', '#FFE552', '#00AB7B'];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const compactScreen = window.matchMedia('(max-width: 700px)');
  const particles = [];
  const pose = { x: 0, y: 0, angle: 0, targetX: 0, targetY: 0, targetAngle: 0 };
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
    const ease = 1 - Math.exp(-elapsed * 12);
    pose.x += (pose.targetX - pose.x) * ease;
    pose.y += (pose.targetY - pose.y) * ease;
    pose.angle += (pose.targetAngle - pose.angle) * ease;
    character.style.transform = `translate(-50%,-50%) translate3d(${pose.x.toFixed(2)}px,${pose.y.toFixed(2)}px,0) rotate(${pose.angle.toFixed(2)}deg)`;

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
    const moving = Math.abs(pose.x - pose.targetX) + Math.abs(pose.y - pose.targetY) + Math.abs(pose.angle - pose.targetAngle) > 0.12;
    if (particles.length || moving) frame = requestAnimationFrame(tick);
    else lastFrameTime = 0;
  }

  function wake() {
    if (!frame && !reducedMotion.matches && !document.hidden) frame = requestAnimationFrame(tick);
  }

  function point(x, y) {
    if (reducedMotion.matches) return;
    const dx = x - width / 2;
    const dy = y - centerY();
    const distance = Math.hypot(dx, dy);
    const near = Math.max(0, 1 - distance / Math.max(160, Math.min(width, height) * 0.45));
    pose.targetX = clamp(dx * (0.07 + near * 0.12), -24, 24);
    pose.targetY = clamp(dy * (0.05 + near * 0.08), -16, 16);
    pose.targetAngle = clamp(dx * (0.05 + near * 0.08), -11, 11);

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
      pose.targetX = pose.targetY = pose.targetAngle = 0;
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
    pose.x = pose.y = pose.angle = pose.targetX = pose.targetY = pose.targetAngle = 0;
    character.style.removeProperty('transform');
    stage.tabIndex = reducedMotion.matches ? -1 : 0;
  });
  new ResizeObserver(resize).observe(stage);
  resize();
  stage.tabIndex = reducedMotion.matches ? -1 : 0;
})();
