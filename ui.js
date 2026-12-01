const menu = document.querySelector('.menu');
const nav = document.querySelector('.nav-links');
function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Tutup navigasi' : 'Buka navigasi');
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('click', () => setMenu(false));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('click', event => {
  if (!event.target.closest('.top')) setMenu(false);
});
function onMediaChange(query, callback) {
  if (query.addEventListener) query.addEventListener('change', callback);
  else if (query.addListener) query.addListener(callback);
}
onMediaChange(matchMedia('(min-width: 1001px)'), () => setMenu(false));

const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const entrances = new Map();

function stopEntrance(element) {
  const current = entrances.get(element);
  if (!current) return;
  current.cancel();
  entrances.delete(element);
}

function enterInOrder(elements) {
  if (!motion.matches || typeof Element.prototype.animate !== 'function') return;
  elements.forEach((element, index) => {
    stopEntrance(element);
    const animation = element.animate(
      [{opacity: 0.6, transform: 'translateY(7px)'}, {opacity: 1, transform: 'translateY(0)'}],
      {duration: 235, delay: index * 35, easing: 'cubic-bezier(.2,.7,.25,1)', fill: 'backwards'}
    );
    entrances.set(element, animation);
    animation.onfinish = () => {
      if (entrances.get(element) === animation) entrances.delete(element);
    };
  });
}
onMediaChange(motion, () => {
  if (!motion.matches) entrances.forEach((_, element) => stopEntrance(element));
});

const filters = document.querySelector('.filters');
if (filters) {
  const choices = [...filters.querySelectorAll('button')];
  const projects = [...document.querySelectorAll('.project')];
  const grid = document.querySelector('.project-grid');
  const techList = document.querySelector('.tools');
  let observer;
  if ('IntersectionObserver' in window && motion.matches) {
    observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        const items = [...entry.target.children].filter(item => !item.hidden);
        enterInOrder(items);
      });
    }, {threshold: 0.08});
    observer.observe(techList);
    observer.observe(grid);
  }

  filters.hidden = false;
  filters.dataset.slider = '';
  choices.forEach((button, index) => button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    if (observer) observer.unobserve(grid);
    const value = button.dataset.filter;
    filters.style.setProperty('--filter-offset', (index * 100) + '%');
    choices.forEach(choice => choice.setAttribute('aria-pressed', String(choice === button)));
    projects.forEach(project => {
      stopEntrance(project);
      project.hidden = value !== 'all' && project.dataset.category !== value;
    });
    const visible = projects.filter(project => !project.hidden);
    enterInOrder(visible);
    document.querySelector('#filter-state').textContent = visible.length + ' proyek ditampilkan untuk ' + button.textContent + '.';
  }));
}

const inkGroups = [...document.querySelectorAll('.education, .case-body li, .case-body p')]
  .filter(group => group.querySelector('.ink'));
if (inkGroups.length && motion.matches && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.dataset.ink = 'drawn';
      observer.unobserve(entry.target);
    }
  }, {threshold: 0.15});
  inkGroups.forEach(group => {
    group.dataset.ink = 'waiting';
    observer.observe(group);
  });
  onMediaChange(motion, () => {
    if (motion.matches) return;
    observer.disconnect();
    inkGroups.forEach(group => { group.dataset.ink = 'drawn'; });
  });
}

const nameHeading = document.querySelector('#nama');
if (nameHeading && window.CSS?.highlights && typeof Highlight === 'function') {
  const lines = [...nameHeading.children].map(line => line.firstChild);
  const suffix = document.createRange();
  let lineIndex = 0;
  let offset = 0;
  let timer;
  function finishTyping() {
    clearTimeout(timer);
    CSS.highlights.delete('untyped-name');
    delete nameHeading.dataset.typing;
  }
  function typeNext() {
    const line = lines[lineIndex];
    suffix.setStart(line, ++offset);
    const glyph = document.createRange();
    glyph.setStart(line, offset - 1);
    glyph.setEnd(line, offset);
    const box = glyph.getBoundingClientRect();
    const heading = nameHeading.getBoundingClientRect();
    nameHeading.style.setProperty('--caret-x', (box.right - heading.left + 2) + 'px');
    nameHeading.style.setProperty('--caret-y', (box.top - heading.top + box.height * .17) + 'px');
    nameHeading.style.setProperty('--caret-h', (box.height * .67) + 'px');
    if (offset === line.length) {
      lineIndex++;
      offset = 0;
    }
    if (lineIndex === lines.length) timer = setTimeout(finishTyping, 1000);
    else timer = setTimeout(typeNext, offset ? 52 : 160);
  }
  function replayTyping() {
    finishTyping();
    if (!motion.matches) return;
    nameHeading.dataset.typing = "";
    lineIndex = 0;
    offset = 0;
    suffix.selectNodeContents(nameHeading);
    CSS.highlights.set('untyped-name', new Highlight(suffix));
    typeNext();
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) replayTyping();
      else finishTyping();
    }, {threshold: 0.1});
    observer.observe(nameHeading);
  } else {
    replayTyping();
  }
  window.addEventListener('pageshow', event => {
    const bounds = nameHeading.getBoundingClientRect();
    if (event.persisted && bounds.top < innerHeight && bounds.bottom > 0) replayTyping();
  });
  onMediaChange(motion, () => { if (!motion.matches) finishTyping(); });
  window.addEventListener('pagehide', finishTyping);
}

const gallery = document.querySelector('.vt-gallery');
if (gallery) {
  const stage = gallery.querySelector('.vt-stage');
  const slides = [...stage.querySelectorAll('.vt-slide')];
  const controls = gallery.querySelector('.vt-controls');
  const count = controls.querySelector('.vt-count');
  let current = 0;
  function showSlide(index) {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => { slide.hidden = i !== current; });
    const title = slides[current].dataset.name;
    count.textContent = (current + 1) + ' / ' + slides.length + ' · ' + title;
  }

  gallery.dataset.carousel = '';
  gallery.setAttribute('aria-roledescription', 'karusel');
  stage.tabIndex = 0;
  stage.setAttribute('role', 'group');
  stage.setAttribute('aria-label', gallery.getAttribute('aria-label') + '. Gunakan tombol panah kiri dan kanan untuk berpindah.');
  controls.hidden = false;
  showSlide(0);

  controls.querySelectorAll('button[data-step]').forEach(button => {
    button.addEventListener('click', () => showSlide(current + Number(button.dataset.step)));
  });
  gallery.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const keys = {ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: slides.length - 1};
    if (!(event.key in keys)) return;
    event.preventDefault();
    showSlide(keys[event.key]);
  });

  let start = null;
  stage.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive: true});
  stage.addEventListener('touchcancel', () => { start = null; });
  stage.addEventListener('touchend', event => {
    if (!start || !event.changedTouches.length) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      showSlide(current + (dx < 0 ? 1 : -1));
    }
  }, {passive: true});
}

const emailDialog = document.querySelector('.email-dialog');
if (emailDialog && typeof emailDialog.showModal === 'function') {
  const form = emailDialog.querySelector('.compose');
  const status = emailDialog.querySelector('[role=status]');
  const submit = form.querySelector('[type=submit]');
  document.querySelector('.email-trigger').addEventListener('click', event => {
    event.preventDefault();
    emailDialog.showModal();
    form.elements.name.focus();
  });
  emailDialog.querySelector('.compose-close').addEventListener('click', () => emailDialog.close());
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    for (const field of [form.elements.name, form.elements.message]) {
      field.value = field.value.trim();
    }
    if (!form.reportValidity()) return;
    const data = Object.fromEntries(new FormData(form));
    data._subject = 'Web Portofolio';
    data._url = location.origin + location.pathname;
    submit.disabled = true;
    form.setAttribute('aria-busy', 'true');
    for (const field of [form.elements.name, form.elements.email, form.elements.message]) field.readOnly = true;
    submit.textContent = 'Mengirim…';
    status.textContent = '';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(form.action, {
        method: 'POST', headers: {'Content-Type': 'application/json', Accept: 'application/json'},
        body: JSON.stringify(data), signal: controller.signal, credentials: 'omit'
      });
      const result = await response.json();
      if (/activat|confirm/i.test(result.message || '')) {
        status.textContent = 'Formulir menunggu aktivasi pemilik. Isi pesan Anda tetap tersedia di sini.';
      } else if (response.ok && (result.success === true || result.success === 'true')) {
        status.textContent = 'Terima kasih. Pesan Anda sudah diterima oleh layanan pengiriman.';
        form.reset();
      } else {
        throw new Error('Submission rejected');
      }
    } catch {
      status.textContent = 'Pengiriman belum dapat dikonfirmasi. Pesan tetap tersimpan di formulir ini. Silakan coba kembali.';
    } finally {
      clearTimeout(timeout);
      submit.disabled = false;
      form.removeAttribute('aria-busy');
      for (const field of [form.elements.name, form.elements.email, form.elements.message]) field.readOnly = false;
      submit.textContent = 'Kirim pesan';
    }
  });
}
