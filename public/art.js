// Build the three prints once, then redraw only while someone is interacting.
(() => {
  const stage = document.querySelector('.stage');
  const canvas = stage.querySelector('canvas');
  const preview = stage.querySelector('img');
  const image = new Image();
  const ctx = canvas.getContext('2d');
  const controls = document.querySelector('figcaption');
  const paused = () => document.documentElement.dataset.motion !== 'on';
  const names = ['ASCII', 'Halftone', 'Marble'];
  const lite = document.documentElement.classList.contains('lite') || location.protocol === 'file:';
  // Bound all backing buffers on mobile. A 640px surface uses 28% of a 1200px surface.
  const size = lite ? 640 : Math.min(1200, Math.max(800, Math.ceil(stage.clientWidth * 2)));
  const scale = size / 1200;
  const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  const prints = [];
  let index = 0;
  let frame;
  let loaded = false;
  canvas.width = canvas.height = size;
  const makeLayer = (width = size, height = width) => {
    const layer = document.createElement('canvas');
    layer.width = width;
    layer.height = height;
    return layer.getContext('2d');
  };
  const clamp = (n) => Math.min(1, Math.max(0, n));
  let seed = 85;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }

  function sample(cols, rows) {
    const map = makeLayer(cols, rows);
    map.imageSmoothingQuality = 'high';
    map.drawImage(prints[2], 0, 0, cols, rows);
    const pixels = map.getImageData(0, 0, cols, rows).data;
    return (x, y) => {
      if (x < 0 || y < 0 || x >= cols || y >= rows) return 0;
      const i = (y * cols + x) * 4;
      return ((pixels[i] / 255) * pixels[i + 3]) / 255;
    };
  }

  function marble() {
    const layer = makeLayer();
    layer.drawImage(image, 48 * scale, 37 * scale, 1110 * scale, 1110 * scale);
    const mask = layer.createLinearGradient(0, 0, 0, size);
    mask.addColorStop(0.62, '#fff');
    mask.addColorStop(0.78, '#fffb');
    mask.addColorStop(0.945, '#fff0');
    layer.globalCompositeOperation = 'destination-in';
    layer.fillStyle = mask;
    layer.fillRect(0, 0, size, size);
    return layer.canvas;
  }

  async function ascii() {
    const layer = makeLayer();
    const cols = lite ? 105 : 152,
      rows = lite ? 70 : 101;
    const read = sample(cols, rows);
    const stepX = size / cols,
      stepY = size / rows;
    const ramp = '  ..:;!+~=i/tl1xv?zX0o%&#@M88@@';
    const stray = '01{}+=./*-:<>$[]';
    const glyph = (letters) => letters[Math.floor(random() * letters.length)];
    layer.globalAlpha = 0.34;
    layer.drawImage(prints[2], 0, 0);
    layer.fillStyle = '#fff';
    layer.font = '630 ' + stepX * 1.71 + 'px Mono,monospace';
    layer.textBaseline = 'middle';
    layer.textAlign = 'center';
    // Yield during rasterization so a tap or navigation can run between batches.
    let batchStart = performance.now();
    for (let y = 0; y < rows; y++) {
      if (performance.now() - batchStart >= 5) {
        await nextFrame();
        batchStart = performance.now();
      }
      const falloff = clamp((y / rows - 0.64) * 3.6);
      const offset = random() > 0.92 ? (random() * 24 - 12) * scale : 0;
      for (let x = 0; x < cols; x++) {
        let px = (x + 0.5) * stepX + offset;
        let py = (y + 0.5) * stepY;
        const v = read(x, y);
        const scattered = read(
          x + Math.round((random() - 0.55) * 32),
          y + Math.round((random() - 0.6) * 19),
        );
        const value = v ** 0.86 + (random() - 0.5) * 0.11;
        if (v < 0.036 || random() < falloff * falloff) {
          if (random() > scattered * 0.46 + 0.013) continue;
          layer.globalAlpha = random() * (0.12 + scattered * 0.8);
          layer.fillText(glyph(stray), px, py);
          continue;
        }
        if (random() < 0.07 + 0.74 * falloff) {
          px += (random() - 0.5) * (28 + falloff * 200) * scale;
          py += (random() - 0.45) * (9 + falloff * 120) * scale;
        }
        const letter =
          random() < 0.18 ? glyph(stray) : ramp[Math.floor(clamp(value) * (ramp.length - 1))];
        layer.globalAlpha = clamp(0.26 + value * 1.2);
        layer.fillText(letter, px, py);
      }
    }
    return layer.canvas;
  }

  function halftone() {
    const layer = makeLayer();
    const count = lite ? 104 : 164,
      step = size / count;
    const read = sample(count, count);
    layer.fillStyle = '#fff';
    for (let y = 0; y < count; y++) {
      layer.beginPath();
      for (let x = 0; x < count; x++) {
        const v = read(x, y);
        if (v < 0.04) continue;
        const r = Math.sqrt(v) * step * 0.585;
        const px = (x + (y % 2) / 2) * step,
          py = y * step;
        layer.moveTo(px + r, py);
        layer.arc(px, py, r, 0, 2 * Math.PI);
      }
      layer.fill();
    }
    return layer.canvas;
  }

  function paint() {
    stage.classList.remove('passive');
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(prints[index], 0, 0);
  }

  function change(direction, automatic = false) {
    if (!automatic) scheduleChange(10500);
    if (!loaded) return;
    if (!prints[2] || (lite && !prints[1])) {
      queuedStep += direction;
      preloadViews();
      return;
    }
    pointer.target = pointer.radius = 0;
    dirty = null;
    stage.classList.remove('passive');
    const previous = index;
    index = (((index + direction) % names.length) + names.length) % names.length;
    controls.querySelector('[aria-live]').setAttribute('aria-live', automatic ? 'off' : 'polite');
    document.querySelector('#art-number').textContent = '0' + (index + 1);
    document.querySelector('#art-name').textContent = ' ' + names[index];
    if (!paused()) {
      document.querySelector('#art-number').animate?.(
        [
          { opacity: 0, translate: '0 6px' },
          { opacity: 1, translate: '0 0' },
        ],
        { duration: 240 },
      );
    }
    if (index === 1 && !prints[1]) prints[1] = halftone();
    cancelAnimationFrame(frame);
    if (paused()) return paint();
    const start = performance.now();
    function scan(now) {
      const progress = clamp((now - start) / (lite ? 520 : 860));
      if (progress === 1) return paint();
      ctx.clearRect(0, 0, size, size);
      // Only slice the moving scan line. The rest takes two draw calls.
      const band = lite ? 40 : 100;
      const center = Math.round(progress * (size + 2 * band) - band);
      const top = clamp((center - band) / size) * size;
      const bottom = clamp((center + band) / size) * size;
      if (top > 0) ctx.drawImage(prints[index], 0, 0, size, top, 0, 0, size, top);
      const rest = size - bottom;
      if (rest > 0) ctx.drawImage(prints[previous], 0, bottom, size, rest, 0, bottom, size, rest);
      for (let y = top; y < bottom; y += 10) {
        const h = Math.min(bottom - y, 10);
        const src = y < center ? prints[index] : prints[previous];
        const shift = (random() - 0.5) * (band - Math.abs(center - y));
        ctx.drawImage(src, 0, y, size, h, shift, y, size, h);
      }
      frame = requestAnimationFrame(scan);
    }
    frame = requestAnimationFrame(scan);
  }
  controls.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => change(Number(btn.dataset.step)));
  });
  controls.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      change(e.key === 'ArrowRight' ? 1 : -1);
    }
  });

  // Reveal the underlying marble (or type) along the pointer's path.
  const pointer = { x: 0, y: 0, radius: 0, target: 0 };
  const side = Math.ceil(320 * scale);
  const half = side / 2;
  const lens = makeLayer(side);
  let dirty = null;
  function reveal() {
    pointer.radius += (pointer.target - pointer.radius) * (lite ? 0.32 : 0.19);
    if (dirty) {
      ctx.clearRect(dirty.x, dirty.y, side, side);
      ctx.drawImage(prints[index], dirty.x, dirty.y, side, side, dirty.x, dirty.y, side, side);
      dirty = null;
    }
    if (pointer.radius < 1) return;
    const { x, y, radius } = pointer;
    lens.globalCompositeOperation = 'source-over';
    lens.fillStyle = '#080808';
    lens.fillRect(0, 0, side, side);
    lens.drawImage(prints[index === 2 ? 0 : 2], half - x, half - y);
    const fade = lens.createRadialGradient(half, half, radius * 0.47, half, half, radius);
    fade.addColorStop(0, 'white');
    fade.addColorStop(1, 'transparent');
    lens.globalCompositeOperation = 'destination-in';
    lens.fillStyle = fade;
    lens.fillRect(0, 0, side, side);
    dirty = { x: Math.round(x - half), y: Math.round(y - half) };
    ctx.drawImage(lens.canvas, dirty.x, dirty.y);
    if (Math.abs(pointer.target - radius) > 0.75) frame = requestAnimationFrame(reveal);
  }
  function move(e) {
    if (!loaded || paused()) return;
    if (!prints[2]) {
      preloadViews();
      return;
    }
    if (!pointer.target) paint();
    const box = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - box.left) / box.width) * size;
    pointer.y = ((e.clientY - box.top) / box.height) * size;
    pointer.target = 140 * scale;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(reveal);
  }
  function leave() {
    if (!pointer.target) return;
    pointer.target = 0;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(reveal);
  }
  function settle() {
    if (!loaded || stage.classList.contains('passive')) return;
    cancelAnimationFrame(frame);
    pointer.target = pointer.radius = 0;
    dirty = null;
    paint();
  }
  document.addEventListener('motionchange', settle);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) settle();
  });
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerdown', move);
  canvas.addEventListener('pointerleave', leave);
  canvas.addEventListener('pointercancel', leave);
  canvas.addEventListener('pointerup', (e) => {
    if (e.pointerType !== 'mouse') leave();
  });

  // Pause automatic transitions while a visitor inspects the print or opens a dialog.
  let timer;
  let visible = false;
  function scheduleChange(delay = 5700) {
    clearTimeout(timer);
    if (!visible || !loaded || paused() || document.hidden || document.querySelector('dialog[open]'))
      return;
    timer = setTimeout(() => {
      if (!pointer.target && (!navigator.connection?.saveData || prints[2])) change(1, true);
      scheduleChange();
    }, delay);
  }
  const refresh = () => scheduleChange();
  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) settle();
      scheduleChange();
    },
    { threshold: 0.24 },
  );
  observer.observe(stage);
  document.addEventListener('motionchange', refresh);
  document.addEventListener('visibilitychange', refresh);
  document.querySelectorAll('dialog').forEach((dialog) => {
    new MutationObserver(refresh).observe(dialog, { attributes: true, attributeFilter: ['open'] });
  });

  let queuedStep = 0;
  let loadingViews = false;
  function show() {
    if (lite) stage.classList.add('passive');
    else paint();
    loaded = true;
    scheduleChange();
    stage.classList.add('rendered');
    controls.querySelectorAll('button').forEach((btn) => (btn.disabled = false));
  }

  // The small prints also work from file://, where sampling a local image can taint Canvas.
  async function preloadViews() {
    if (loadingViews) return;
    loadingViews = true;
    try {
      const dots = new Image();
      dots.src = 'art/halftone-640.webp';
      image.src = 'art/marble.webp';
      await Promise.all([image.decode(), dots.decode(), preview.decode()]);
      prints[2] = marble();
      prints[1] = dots;
      if (queuedStep) {
        const direction = queuedStep;
        queuedStep = 0;
        change(direction);
      }
    } catch {
      loadingViews = false;
      queuedStep = 0;
      controls.hidden = true;
    }
  }

  async function init() {
    if (lite) {
      prints[0] = preview;
      show();
      if (!navigator.connection?.saveData) {
        setTimeout(() => {
          if ('requestIdleCallback' in window) requestIdleCallback(preloadViews, { timeout: 1800 });
          else preloadViews();
        }, 850);
      }
    } else {
      image.src = 'art/marble.webp';
      await Promise.all([image.decode(), document.fonts.load('650 16px Mono')]);
      prints[2] = marble();
      prints[0] = await ascii();
      show();
    }
  }
  init().catch(() => {
    controls.hidden = true;
  });
})();
