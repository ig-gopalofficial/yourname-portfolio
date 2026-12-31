// Sample projects open locally. Replacing a card's href with your project URL bypasses the demo.
(() => {
  const dialog = document.querySelector('#demo');
  if (!dialog.showModal) return;
  const stage = dialog.querySelector('.playground');
  const title = dialog.querySelector('#demo-title');
  const paused = () => document.documentElement.dataset.motion !== 'on';
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });

  function slider(label, start, max, change) {
    const field = document.createElement('label');
    field.className = 'slider';
    const range = document.createElement('input');
    const output = document.createElement('output');
    range.type = 'range';
    range.min = 0;
    range.max = max;
    range.value = start;
    range.setAttribute('aria-label', label);
    range.oninput = () => {
      output.textContent = change(Number(range.value));
    };
    range.oninput();
    field.append(label, range, output);
    stage.append(field);
  }

  function layers() {
    stage.innerHTML =
      '<div class="scene layers"><div><span>HTML</span><span>CSS</span><span>JS</span></div></div>';
    const planes = stage.querySelectorAll('.layers span');
    slider('Spacing', 46, 85, (value) => {
      planes.forEach((plane, i) => (plane.style.transform = 'translateZ(' + (i - 1) * value + 'px)'));
      return value + 'px';
    });
  }

  function orbit() {
    stage.innerHTML = '<div class="scene orbit"><div></div></div>';
    const group = stage.querySelector('.orbit div');
    for (let i = 0; i < 12; i++) group.append(document.createElement('i'));
    slider('Angle', 15, 60, (value) => {
      [...group.children].forEach((ring, i) => (ring.style.rotate = i * value + 'deg'));
      return value + '°';
    });
    const toggle = document.createElement('button');
    toggle.className = 'toggle-orbit';
    let playing = !paused();
    function update() {
      group.classList.toggle('playing', playing);
      toggle.textContent = playing ? 'Pause rotation' : 'Start rotation';
    }
    toggle.onclick = () => {
      if (paused()) {
        // The visitor explicitly started this demo while global motion is off.
        group.style.setProperty(
          'animation',
          playing ? 'none' : 'orbit 22s linear infinite',
          'important',
        );
      }
      playing = !playing;
      update();
    };
    update();
    stage.append(toggle);
  }

  function knight() {
    stage.innerHTML =
      '<div class="board" role="group" aria-label="Choose a highlighted knight move"></div><p role="status"></p>';
    const board = stage.querySelector('.board');
    const status = stage.querySelector('[role="status"]');
    const coord = (n) => 'abcdefgh'[n % 8] + (8 - Math.floor(n / 8));
    let at = 35;
    const squares = Array.from({ length: 64 }, (_, n) => {
      const btn = document.createElement('button');
      if ((n + Math.floor(n / 8)) % 2) btn.className = 'light';
      btn.onclick = (e) => move(n, e.detail === 0);
      board.append(btn);
      return btn;
    });
    const piece = document.createElement('span');
    piece.setAttribute('aria-hidden', 'true');
    piece.textContent = '♞';
    board.append(piece);

    function move(to, focus = false) {
      at = to;
      let total = 0;
      squares.forEach((button, n) => {
        const dx = Math.abs((n % 8) - (at % 8));
        const dy = Math.abs(Math.floor(n / 8) - Math.floor(at / 8));
        const valid = dx * dy === 2;
        button.disabled = !valid;
        button.setAttribute('aria-label', (valid ? 'Move to ' : '') + coord(n));
        if (valid) total++;
      });
      piece.style.transform = 'translate(' + (at % 8) * 100 + '%, ' + Math.floor(at / 8) * 100 + '%)';
      status.textContent = 'Knight on ' + coord(at) + ' · ' + total + ' moves available';
      if (focus) board.querySelector(':enabled').focus({ preventScroll: true });
    }
    move(at);
  }

  const samples = { 'art/layers.webp': layers, 'art/orbit.webp': orbit, 'art/knight.webp': knight };
  document.querySelectorAll('.project').forEach((link) => {
    const draw = samples[link.getAttribute('href')];
    if (!draw) return;
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      title.textContent = link.querySelector('h3').textContent;
      draw();
      dialog.showModal();
    });
  });
})();

// Cycle the visible covers through small, non-interactive versions of the demos.
(() => {
  const previews = {
    'art/layers.webp':
      '<div class="layers scene"><div><span>HTML</span><span>CSS</span><span>JS</span></div></div>',
    'art/orbit.webp':
      '<div class="orbit scene"><div>' +
      Array.from({ length: 10 }, (_, i) => '<i style="rotate:' + i * 18 + 'deg"></i>').join('') +
      '</div></div>',
    'art/knight.webp': '<div class="scene"><div class="mini-board"><span>♞</span></div></div>',
  };
  const cards = [...document.querySelectorAll('.project')].filter((card) => {
    const html = previews[card.getAttribute('href')];
    if (!html) return false;
    const layer = document.createElement('div');
    layer.className = 'motion-preview';
    layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML = html;
    card.querySelector('.cover').append(layer);
    return true;
  });
  const seen = new Set();
  let current;
  let timer;
  function show(card) {
    current?.classList.remove('previewing');
    current = card;
    current?.classList.add('previewing');
  }
  function allowed() {
    return (
      document.documentElement.dataset.motion === 'on' &&
      !document.hidden &&
      !document.querySelector('dialog[open]')
    );
  }
  function rotate() {
    if (!allowed()) return;
    const visible = cards.filter((card) => seen.has(card));
    if (!visible.length) return;
    const next = (visible.indexOf(current) + 1) % visible.length;
    if (visible.length === 1 && current) show(null);
    else show(visible[next]);
    timer = setTimeout(rotate, current ? 3900 : 2000);
  }
  function reschedule() {
    clearTimeout(timer);
    if (!allowed() || !seen.has(current)) show(null);
    if (allowed() && seen.size) timer = setTimeout(rotate, current ? 3900 : 1150);
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const card = entry.target.closest('.project');
        if (entry.intersectionRatio >= 0.33) seen.add(card);
        else seen.delete(card);
      }
      reschedule();
    },
    { threshold: [0, 0.33] },
  );
  cards.forEach((card) => {
    observer.observe(card.querySelector('.cover'));
    card.addEventListener('pointerenter', (e) => {
      if (!allowed() || e.pointerType !== 'mouse' || !seen.has(card)) return;
      show(card);
      reschedule();
    });
  });
  document.addEventListener('motionchange', reschedule);
  document.addEventListener('visibilitychange', reschedule);
  document
    .querySelectorAll('dialog')
    .forEach((el) =>
      new MutationObserver(reschedule).observe(el, { attributes: true, attributeFilter: ['open'] }),
    );
})();
