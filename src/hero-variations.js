function stagingComparison(hero) {
  hero.innerHTML = `
    <img data-src="/cloudypictures-assets/generated/before-virtual-staging.webp" alt="Preview of the empty room before staging" width="960" height="640" decoding="async">
    <img class="split-after" data-src="/cloudypictures-assets/portfolio/portfolio-4.webp" alt="The same room with a sofa, tables and plants" width="960" height="640" decoding="async">
    <div class="split-overlay">
      <div class="split-labels variant-label"><span>Before</span><span>After</span></div>
    </div>
    <button class="split-photo" type="button" aria-label="Next photo. Drag to compare the empty and staged rooms."></button>
    <input class="split-slider" type="range" min="0" max="100" aria-label="Compare the empty room and the staged room">
    <div class="split-track" aria-hidden="true">
      <svg class="split-knob" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
        <path d="M11 10l-6 6 6 6m10-12 6 6-6 6"/>
      </svg>
    </div>`;
  const slider = hero.querySelector('input');
  slider.value = parseFloat(getComputedStyle(hero).getPropertyValue('--split'));
  function compare() {
    hero.style.setProperty('--split', slider.value + '%');
    slider.setAttribute('aria-valuetext', slider.value + '% empty room, ' + (100 - slider.value) + '% staged room');
  }
  slider.addEventListener('input', compare);
  hero.querySelector('.split-photo').addEventListener('pointermove', event => {
    if (!hero.hasAttribute('data-dragging') || !event.isPrimary) return;
    slider.value = event.offsetX / hero.clientWidth * 100;
    compare();
  });
  compare();
}

function photoGallery(hero) {
  const shots = [
    {title: 'Flambient', photo: 5, preview: 'flambient', alt: 'Living room with a fireplace and an amber sofa'},
    {title: 'Decluttering', photo: 2, preview: 'object-removal', alt: 'Cleared bedroom with a dormer window'},
    {title: 'Twilight', photo: 3, preview: 'day-to-dusk', alt: 'Courtyard villa and pool at twilight'}
  ];
  hero.innerHTML = shots.map((shot, index) => `
    <div class="photo-panel">
      <img data-src="/cloudypictures-assets/portfolio/portfolio-${shot.photo}.webp" alt="${shot.alt}" width="960" height="640" decoding="async">
      <img class="preview" data-src="/cloudypictures-assets/generated/before-${shot.preview}.webp" alt="" aria-hidden="true" width="960" height="640" decoding="async">
      <button type="button" class="panel-select" aria-label="Select ${shot.title}">
        <span class="panel-index variant-label">0${index + 1}</span>
        <span class="panel-title display-serif">${shot.title}</span>
      </button>
      <button type="button" class="hero-compare panel-toggle">See before</button>
    </div>`).join('');
  const panels = Array.from(hero.children);
  function showBefore(panel, before) {
    panel.classList.toggle('before', before);
    const button = panel.querySelector('.panel-toggle');
    button.textContent = before ? 'See edit' : 'See before';
    button.setAttribute('aria-pressed', String(before));
    panel.querySelector('img').alt = before ? 'Simulated before preview' : shots[panels.indexOf(panel)].alt;
  }
  function select(active) {
    if (active.classList.contains('active')) return;
    panels.forEach(panel => {
      panel.classList.toggle('active', panel === active);
      const selectButton = panel.querySelector('.panel-select');
      selectButton.setAttribute('aria-expanded', String(panel === active));
      selectButton.setAttribute('aria-label', panel === active
        ? 'Next photo'
        : 'Expand ' + panel.querySelector('.panel-title').textContent);
      showBefore(panel, false);
    });
  }
  panels.forEach(panel => {
    panel.querySelector('.panel-select').addEventListener('click', event => {
      if (panel.classList.contains('active')) advance(event);
      else select(panel);
    });
    panel.querySelector('.panel-toggle').addEventListener('click', () => {
      showBefore(panel, !panel.classList.contains('before'));
    });
    panel.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse' && !event.buttons && !hero.closest('[inert]')) select(panel);
    });
  });
  select(panels[0]);
}

stagingComparison(document.querySelector('[data-variant="split"]'));
photoGallery(document.querySelector('[data-variant="gallery"]'));

const prints = Array.from(document.querySelectorAll('.print'));
const counter = document.querySelector('.proof-count strong');
const tip = document.querySelector('.proof-tip span');
const touch = matchMedia('(pointer: coarse)');
const stack = document.querySelector('.print-stack');
let current = 0;

function updateTip() {
  const lens = document.getElementById('hero');
  const next = touch.matches ? 'Tap for next' : 'Click for next';
  const lensTip = lens.classList.contains('full') ? next : touch.matches ? 'Slide to reveal' : 'Move to reveal';
  tip.textContent = [lensTip, 'Slide to compare', next][current];
}

// A tap advances the stack. Once a pointer starts dragging, keep that
// gesture on the comparison even when it returns to its starting point.
let press;
let dragged = false;
stack.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  dragged = false;
  const photo = event.target.closest('#heroCanvas, .split-photo, .panel-select');
  if (!photo) return;
  press = { id: event.pointerId, x: event.clientX, y: event.clientY, photo };
  photo.setPointerCapture(event.pointerId);
}, true);
stack.addEventListener('pointermove', event => {
  if (event.pointerId !== press?.id || dragged) return;
  if (Math.hypot(event.clientX - press.x, event.clientY - press.y) < 8) return;
  dragged = true;
  press.photo.closest('.hero').setAttribute('data-dragging', '');
}, true);
function endPress(event) {
  if (event.pointerId !== press?.id) return;
  press.photo.closest('.hero').removeAttribute('data-dragging');
  press = null;
}
stack.addEventListener('pointerup', endPress);
stack.addEventListener('pointercancel', endPress);
stack.addEventListener('lostpointercapture', endPress);

function advance(event) {
  if (dragged && event.detail !== 0) return;
  showPrint(current + 1);
  if (event.detail === 0) {
    prints[current].querySelector('#heroCanvas, .split-photo, .active .panel-select').focus({ preventScroll: true });
  }
}
const lensCanvas = document.getElementById('heroCanvas');
lensCanvas.addEventListener('click', advance);
lensCanvas.addEventListener('keydown', event => {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  if (!event.repeat) lensCanvas.click();
});
stack.querySelector('.split-photo').addEventListener('click', advance);

function hydratePrint(print) {
  print.querySelectorAll('img[data-src]').forEach(img => {
    img.src = img.dataset.src;
    img.removeAttribute('data-src');
  });
}

function showPrint(index) {
  current = (index + prints.length) % prints.length;
  prints.forEach((print, i) => {
    print.dataset.position = (i - current + prints.length) % prints.length;
    print.inert = i !== current;
    if (i === current) hydratePrint(print);
  });
  counter.textContent = String(current + 1).padStart(2, '0');
  counter.parentElement.setAttribute('aria-label', prints[current].querySelector('.print-caption span').textContent + ', ' + (current + 1) + ' of ' + prints.length);
  updateTip();
}
const variant = new URLSearchParams(location.search).get('hero');
showPrint(Math.max(0, prints.findIndex(print => print.dataset.print === variant)));
document.querySelectorAll('[data-step]').forEach(button => {
  button.addEventListener('click', () => showPrint(current + Number(button.dataset.step)));
});
new MutationObserver(updateTip).observe(document.getElementById('hero'), {attributes: true, attributeFilter: ['class']});
touch.addEventListener('change', updateTip);

document.querySelector('.proofs').addEventListener('keydown', event => {
  if (event.target.matches('input') || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  const step = event.key === 'ArrowRight' ? 1 : -1;
  const arrow = document.querySelector('[data-step="' + step + '"]');
  arrow.focus({ preventScroll: true });
  arrow.click();
});

const menu = document.querySelector('.studio-menu');
const links = document.getElementById('studioLinks');
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  links.classList.toggle('open', open);
  if (open) links.querySelector('a').focus();
}
document.addEventListener('click', e => setMenu(menu.contains(e.target) && !links.classList.contains('open')));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && links.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
