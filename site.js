{
  const root = document.documentElement;
  const AR = window.I18N_AR || {};
  const EN_EXTRA = window.I18N_EN_EXTRA || {};
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduceMotion = motionQuery.matches;
  let lang = 'en';
  motionQuery.addEventListener('change', e => { reduceMotion = e.matches; });

  /* ---------- i18n ---------- */
  const textEls = Array.from(document.querySelectorAll('[data-i18n]'));
  textEls.forEach(el => { el.dataset.en = el.innerHTML; });
  const attrEls = Array.from(document.querySelectorAll('[data-i18n-attr]'));
  attrEls.forEach(el => { const [attr] = el.dataset.i18nAttr.split(':'); el.dataset.enAttr = el.getAttribute(attr) || ''; });
  const t = key => (lang === 'ar' ? AR[key] : EN_EXTRA[key]) || EN_EXTRA[key] || key;

  function applyLang(next) {
    lang = next;
    root.lang = next;
    root.dir = next === 'ar' ? 'rtl' : 'ltr';
    textEls.forEach(el => { const v = next === 'ar' ? AR[el.dataset.i18n] : el.dataset.en; if (v != null) el.innerHTML = v; });
    attrEls.forEach(el => {
      const [attr, key] = el.dataset.i18nAttr.split(':');
      el.setAttribute(attr, next === 'ar' ? (AR[key] || el.dataset.enAttr) : el.dataset.enAttr);
    });
    const btn = document.getElementById('langBtn');
    if (next === 'ar') { btn.textContent = 'English'; btn.lang = 'en'; btn.setAttribute('aria-label', 'View the site in English'); }
    else { btn.textContent = 'العربية'; btn.lang = 'ar'; btn.setAttribute('aria-label', 'عرض الموقع بالعربية'); }
    document.title = next === 'ar' ? 'العنود الرزين | محللة بيانات' : 'Alanoud AlRazin | Data Analyst';
    try { localStorage.setItem('lang', next); } catch (e) {}
  }
  document.getElementById('langBtn').addEventListener('click', () => applyLang(lang === 'ar' ? 'en' : 'ar'));

  /* ---------- menu overlay ---------- */
  const menu = document.getElementById('menu'), menuBtn = document.getElementById('menuBtn'), menuClose = document.getElementById('menuClose');
  const openMenu = () => { menu.hidden = false; menuBtn.setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden'; menuClose.focus(); };
  const closeMenu = (focusBtn = true) => { menu.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; if (focusBtn) menuBtn.focus(); };
  menuBtn.addEventListener('click', openMenu);
  menuClose.addEventListener('click', () => closeMenu());
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => closeMenu(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) closeMenu(); });

  /* ---------- screenshot viewer ---------- */
  const zoom = document.getElementById('zoom'), zoomImg = document.getElementById('zoomImg');
  let lastShot = null;
  document.querySelectorAll('.shot').forEach(b => b.addEventListener('click', () => {
    const img = b.querySelector('img'); zoomImg.src = img.src; zoomImg.alt = img.alt; lastShot = b;
    if (zoom.showModal) zoom.showModal(); else zoom.setAttribute('open', '');
  }));
  document.getElementById('zoomClose').addEventListener('click', () => zoom.close());
  zoom.addEventListener('click', e => { if (e.target === zoom) zoom.close(); });
  zoom.addEventListener('close', () => { if (lastShot) lastShot.focus(); });

  /* ---------- scroll state + reveal ---------- */
  const onScroll = () => root.classList.toggle('past-hero', window.scrollY > window.innerHeight * 0.75);
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const revealObs = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); revealObs.unobserve(e.target); } });
  }, { threshold: 0.06 });
  document.querySelectorAll('.reveal').forEach(el => revealObs.observe(el));

  /* ---------- motion after the intro ---------- */
  const prog = document.getElementById('prog');
  const afterImg = document.querySelector('.after-img');
  let ticking = false;
  const onMotionScroll = () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      prog.style.setProperty('--p', (scrollY / max).toFixed(4));
      if (!reduceMotion && afterImg) afterImg.style.setProperty('--par', Math.max(-scrollY * 0.03, -innerHeight * 0.18).toFixed(1) + 'px');
      ticking = false;
    });
  };
  addEventListener('scroll', onMotionScroll, { passive: true }); onMotionScroll();

  // stagger children inside each section
  const stagSel = '.entry, .entry > ul > li, .mini-cards article, .shots figure, .pcard, .skills > div, .plain li, .links li, form .fields > div';
  document.querySelectorAll('.panel').forEach(panel => {
    panel.querySelectorAll(stagSel).forEach((el, i) => { el.classList.add('st'); el.style.setProperty('--i', Math.min(i % 10, 9)); });
  });
  const stObs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); stObs.unobserve(e.target); } }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.st').forEach(el => stObs.observe(el));

  // soft glow follows the pointer (desktop)
  if (matchMedia('(pointer:fine)').matches) {
    addEventListener('pointermove', e => {
      if (reduceMotion) return;
      root.style.setProperty('--mx', e.clientX + 'px'); root.style.setProperty('--my', e.clientY + 'px');
    }, { passive: true });
  }

  /* ---------- contact form ---------- */
  const form = document.getElementById('contactForm');
  const status = document.getElementById('formStatus');
  const sendBtn = document.getElementById('sendBtn');
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    status.className = 'form-status';
    if (!form.checkValidity()) { status.textContent = t('f.invalid'); status.classList.add('err'); return; }
    sendBtn.disabled = true; const label = sendBtn.innerHTML; sendBtn.textContent = t('f.sending');
    try {
      const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(res.status);
      form.reset(); status.textContent = t('f.ok'); status.classList.add('ok');
    } catch (e) {
      status.textContent = t('f.err'); status.classList.add('err');
    } finally { sendBtn.disabled = false; sendBtn.innerHTML = label; }
  });

  /* ---------- boot ---------- */
  let saved = 'en';
  try { saved = localStorage.getItem('lang') || 'en'; } catch (e) {}
  if (saved === 'ar') applyLang('ar');
}
