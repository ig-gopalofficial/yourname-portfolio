const $ = (selector) => document.querySelector(selector);
const header = $('.header');
const menu = $('#menu');
const dialog = $('#terminal');
const input = $('#command');
const log = $('.log');
const email = $('.mail-line a').href.slice(7);
const links = [...document.querySelectorAll('#nav a')];
const sections = links.map((link) => $(link.hash));

let currentSection;
let updateQueued = false;
const progress = $('.progress');
function updateHeader() {
  updateQueued = false;
  const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  progress.style.transform = 'scaleX(' + Math.min(1, Math.max(0, scrollY / max)) + ')';
  header.classList.toggle('scrolled', window.scrollY > 20);
  const atBottom = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
  const active = atBottom
    ? sections.at(-1)
    : sections.findLast((section) => section.getBoundingClientRect().top <= innerHeight * 0.4);
  if (currentSection === active) return;
  currentSection = active;
  links.forEach((link, i) => {
    if (sections[i] === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
function queueHeader() {
  if (updateQueued) return;
  updateQueued = true;
  requestAnimationFrame(updateHeader);
}
addEventListener('scroll', queueHeader, { passive: true });
addEventListener('resize', queueHeader);
document.fonts.ready.then(queueHeader);
updateHeader();

function setMenu(open) {
  header.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
menu.onclick = () => setMenu(!header.classList.contains('open'));
document.addEventListener('click', (e) => {
  if (!menu.contains(e.target)) setMenu(false);
});
header.addEventListener('focusout', (e) => {
  if (!header.contains(e.relatedTarget)) setMenu(false);
});

const clock = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});
function tick() {
  $('time').textContent = clock.format(new Date());
}
tick();
let clockTimer = setInterval(tick, 1000);
document.addEventListener('visibilitychange', () => {
  clearInterval(clockTimer);
  if (!document.hidden) {
    tick();
    clockTimer = setInterval(tick, 1000);
  }
});

async function copyEmail() {
  try {
    await navigator.clipboard.writeText(email);
    return 'Email copied';
  } catch {
    const range = document.createRange();
    range.selectNodeContents($('.mail-line a'));
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    return 'Copy manually: ' + email;
  }
}

let toastTimer;
$('.copy').onclick = async () => {
  const toast = $('.toast');
  toast.textContent = await copyEmail();
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
};

function toggleTerminal() {
  setMenu(false);
  if (dialog.open) return dialog.close();
  if ($('#demo').open) $('#demo').close();
  dialog.showModal();
  input.focus();
}
$('.terminal-open').onclick = toggleTerminal;
dialog.querySelector('.close').onclick = () => dialog.close();
dialog.addEventListener('click', (e) => {
  if (e.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (
    e.clientX < bounds.left ||
    e.clientX > bounds.right ||
    e.clientY < bounds.top ||
    e.clientY > bounds.bottom
  )
    dialog.close();
});
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    toggleTerminal();
  }
  if (e.key === 'Escape' && header.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
if (!/Mac|iPhone|iPad/.test(navigator.platform)) $('kbd').textContent = 'Ctrl K';

function writeLine(text) {
  const line = document.createElement('p');
  line.textContent = text;
  if (log.children.length >= 60) log.firstChild.remove();
  log.append(line);
  log.scrollTop = log.scrollHeight;
  return line;
}
const commands = [...document.querySelectorAll('.commands button')];
const historyList = [];
let position = 0;
async function run(value) {
  const command = value.trim().toLowerCase();
  input.value = '';
  input.focus();
  if (!command) return;
  if (historyList.length === 60) historyList.shift();
  historyList.push(command);
  position = historyList.length;
  if (sections.some((s) => s.id === command)) {
    dialog.close();
    if (location.hash === '#' + command) $('#' + command).scrollIntoView();
    else location.hash = command;
    return;
  }
  writeLine('~ $ ' + command);
  switch (command) {
    case 'help':
      writeLine(commands.map((btn) => btn.textContent).join(' · ') + ' · exit');
      break;
    case 'stack':
      writeLine(
        [...document.querySelectorAll('dd')]
          .map((dd) => dd.querySelector('b').textContent + ' → ' + dd.lastChild.textContent)
          .join('\n'),
      );
      break;
    case 'github': {
      const link = $('.section-head a').cloneNode(true);
      link.textContent = link.host + link.pathname.replace(/\/$/, '') + ' ↗';
      writeLine('').append(link);
      log.scrollTop = log.scrollHeight;
      break;
    }
    case 'copy email':
      writeLine(await copyEmail());
      break;
    case 'clear':
      log.replaceChildren();
      break;
    case 'exit':
      dialog.close();
      break;
    default:
      writeLine('Unknown command. Type help for the list.');
  }
}
commands.forEach((button) => (button.onclick = () => run(button.textContent)));
$('form').onsubmit = (e) => {
  e.preventDefault();
  run(input.value);
};
input.onkeydown = (e) => {
  if (!['ArrowUp', 'ArrowDown'].includes(e.key)) return;
  e.preventDefault();
  position = Math.max(0, Math.min(historyList.length, position + (e.key === 'ArrowUp' ? -1 : 1)));
  input.value = historyList[position] ?? '';
};
