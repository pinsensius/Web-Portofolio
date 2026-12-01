const viewer = document.querySelector('.viewer');
if (typeof viewer.showModal === 'function') {
  const stage = viewer.querySelector('.doc-stage');
  const image = stage.querySelector('img');
  const title = viewer.querySelector('#doc-title');
  const previous = viewer.querySelector('[data-prev]');
  const next = viewer.querySelector('[data-next]');
  const zoom = viewer.querySelector('[data-zoom]');
  const status = viewer.querySelector('[role="status"]');
  let active;
  let page = 1;
  let pages = 1;

  function setZoom(enlarged) {
    stage.classList.toggle('zoomed', enlarged);
    zoom.setAttribute('aria-pressed', String(enlarged));
    zoom.textContent = enlarged ? 'Perkecil' : 'Perbesar';
    stage.scrollTo(0, 0);
  }

  function showPage(number) {
    if (number < 1 || number > pages) return;
    page = number;
    setZoom(false);
    previous.disabled = page === 1;
    next.disabled = page === pages;
    image.alt = title.textContent + ', halaman ' + page;
    status.textContent = 'Hal. ' + page + ' / ' + pages;
    image.src = active.href.replace(/\.pdf$/, '-' + page + '.webp');
  }

  document.querySelectorAll('.certificate').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      active = link;
      const isLanguageTest = link.dataset.scores === 'eprt';
      viewer.querySelector('#eprt-scores').hidden = !isLanguageTest;
      stage.classList.toggle('readable-page', isLanguageTest);
      pages = Number(link.dataset.pages);
      title.textContent = link.querySelector('h3').textContent;
      viewer.querySelector('[data-pdf]').href = link.href;
      viewer.showModal();
      showPage(1);
    });
  });

  previous.addEventListener('click', () => showPage(page - 1));
  next.addEventListener('click', () => showPage(page + 1));
  zoom.addEventListener('click', () => setZoom(!stage.classList.contains('zoomed')));
  viewer.querySelector('[data-close]').addEventListener('click', () => viewer.close());
  viewer.addEventListener('keydown', event => {
    if (stage.classList.contains('zoomed')) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      showPage(page + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  viewer.addEventListener('click', event => { if (event.target === viewer) viewer.close(); });
  viewer.addEventListener('close', () => {
    image.removeAttribute('src');
    active.focus({preventScroll: true});
  });
}
