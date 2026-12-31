// Keep all content visible by default. Animations start only when a target enters view.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const lite = Boolean(
    navigator.connection?.saveData || navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4,
  );
  document.documentElement.classList.toggle('lite', lite);
  const ease = 'cubic-bezier(.19,.84,.27,1)';
  const duration = lite ? 410 : 610;

  // Keep the name inside its column when someone changes the template text.
  const name = document.querySelector('h1');
  function fitName() {
    name.style.fontSize = '';
    const available = name.parentElement.clientWidth;
    const range = document.createRange();
    range.selectNodeContents(name);
    const width = range.getBoundingClientRect().width;
    if (width > available) {
      name.style.fontSize = (parseFloat(getComputedStyle(name).fontSize) * available) / width + 'px';
    }
  }
  document.fonts.ready.then(fitName);
  let resizeFrame;
  addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(fitName);
  });
  if (!Element.prototype.animate) return;

  function animate(el, frames, delay = 0, ms = duration) {
    if (reduced.matches) return;
    return el.animate(frames, { duration: ms, delay, easing: ease, fill: 'backwards' });
  }

  // Return to a plain text node after the entrance so selection and kerning stay native.
  function revealHeading(heading) {
    if (reduced.matches || !heading.firstChild?.textContent) return;
    const textNode = heading.firstChild;
    const text = textNode.textContent;
    const run = document.createElement('span');
    run.className = 'letter-run';
    run.setAttribute('aria-hidden', 'true');
    heading.setAttribute('aria-label', text);
    textNode.replaceWith(run);
    const parts =
      text.length > 18 ? text.split(/(\s+)/) : lite ? text.match(/\S{1,2}|\s+/gu) : Array.from(text);
    const animations = [];
    parts.forEach((part, i) => {
      if (!part.trim()) return run.append(part);
      const letter = document.createElement('span');
      letter.textContent = part;
      run.append(letter);
      animations.push(
        animate(
          letter,
          [
            { opacity: 0, transform: 'translateY(.36em) rotate(4deg)' },
            { opacity: 1, transform: 'translateY(0) rotate(0)' },
          ],
          i * 28,
        ).finished,
      );
    });
    function restore() {
      run.replaceWith(textNode);
      heading.removeAttribute('aria-label');
      if (heading === name) fitName();
    }
    Promise.all(animations).then(restore, restore);
  }
  const lift = [
    { opacity: 0, translate: '0 16px' },
    { opacity: 1, translate: '0 0' },
  ];
  const stagger = (query, step, start = 0) => {
    document.querySelectorAll(query).forEach((item, index) => animate(item, lift, start + index * step));
  };
  if (!lite) {
    stagger('.brand, nav a, .terminal-open, #menu', 42);
    stagger('.status, .bio, .actions a', 75, 45);
    stagger('.hero-foot > *, figcaption > *', 52, 210);
    revealHeading(name);
  }

  const targets = document.querySelectorAll(
    '.section-tag, h2, .section-head a, .project, .about-text p:not(.section-tag), .stack, .stack dl > div, .mail-line > *, footer > *',
  );
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        let i = 0;
        for (const entry of entries) {
          const el = entry.target;
          if (!entry.isIntersecting) continue;
          observer.unobserve(el);
          if (el.tagName === 'H2') revealHeading(el);
          else {
            const delay = Math.min(4, i++) * (lite ? 30 : 60);
            animate(el, lift, delay);
            if (el.matches('.project')) {
              animate(
                el.querySelector('img'),
                [{ transform: 'scale(1.13)' }, { transform: 'scale(1)' }],
                delay,
                duration + 160,
              );
              animate(el.querySelector('.project-title'), lift, delay + 85);
            }
          }
        }
      },
      { threshold: 0.06 },
    );
    targets.forEach((el) => observer.observe(el));
    const hero = document.querySelector('.hero');
    const visibility = new IntersectionObserver(([entry]) => {
      hero.classList.toggle('offscreen', !entry.isIntersecting);
    });
    visibility.observe(hero);
  }

  // One click listener also covers keyboard activation, user-added links and the terminal.
  const presses = new WeakMap();
  const ripples = new Set();
  document.addEventListener(
    'click',
    (e) => {
      if (reduced.matches) return;
      const control = e.target.closest('a, button, input');
      if (control && !control.matches('input')) {
        presses.get(control)?.cancel();
        presses.set(
          control,
          control.animate(
            [
              { scale: 1 },
              { scale: control.matches('.project') ? 0.975 : 0.93, offset: 0.28 },
              { scale: 1.015, offset: 0.7 },
              { scale: 1 },
            ],
            { duration: lite ? 215 : 330, easing: 'ease-out' },
          ),
        );
      }
      const bounds = e.target.getBoundingClientRect();
      const keyboard = e.detail === 0;
      const x = keyboard ? bounds.x + bounds.width / 2 : e.clientX;
      const y = keyboard ? bounds.y + bounds.height / 2 : e.clientY;
      const dialog = e.target.closest('dialog[open]');
      const host = dialog || document.body;
      const ring = document.createElement('i');
      ring.className = 'click-wave';
      ring.setAttribute('aria-hidden', 'true');
      if (dialog) {
        const box = dialog.getBoundingClientRect();
        ring.style.position = 'absolute';
        ring.style.left = x - box.x + dialog.scrollLeft + 'px';
        ring.style.top = y - box.y + dialog.scrollTop + 'px';
      } else {
        ring.style.left = x + 'px';
        ring.style.top = y + 'px';
      }
      if (ripples.size >= (lite ? 2 : 5)) ripples.values().next().value.cancel();
      host.append(ring);
      const wave = ring.animate(
        [
          { opacity: 0.95, scale: 0.18 },
          { opacity: 0, scale: 1 },
        ],
        { duration: lite ? 280 : 460, easing: 'ease-out' },
      );
      ripples.add(wave);
      wave.oncancel = wave.onfinish = () => {
        ring.remove();
        ripples.delete(wave);
      };
    },
    true,
  );

  reduced.addEventListener('change', () => {
    if (reduced.matches) document.getAnimations().forEach((a) => a.cancel());
  });
})();
