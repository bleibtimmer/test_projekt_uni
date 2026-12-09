/* =========================================================
   jaymeera — Skript
   1. Einstellungen
   2. Titel in Buchstaben zerlegen (für die Einblend-Animation)
   3. Inhalte beim Scrollen einblenden
   4. Ausgaben-Umschalter mit Kopierer-Scan
   5. Cursor-Punkt
   6. Formulare
   ========================================================= */

/* ---------- 1. Einstellungen ---------- */
const EMAIL = 'hello@example.com'; // PLATZHALTER: deine E-Mail-Adresse
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Infos pro Ausgabe: Name im Stempel, Seitentitel und Farben für den Scan
const ISSUES = {
  '00':          { name: 'jaymeera',     no: 'issue no. 00', title: 'jaymeera — what moves, what marks', bg: '#F3F0EB', licht: '#FF3D8B' },
  '01':          { name: 'die jane.',    no: 'issue no. 01', title: 'die jane. — issue no. 01',           bg: '#131214', licht: '#A77FE0' },
  '02':          { name: 'bleibt immer', no: 'issue no. 02', title: 'bleibt immer — issue no. 02',        bg: '#F6F1E9', licht: '#B3121C' },
  'about':       { name: 'jaymeera',     no: 'about',        title: 'about — jaymeera',                   bg: '#F3F0EB', licht: '#FF3D8B' },
  'impressum':   { name: 'jaymeera',     no: 'impressum',    title: 'Impressum — jaymeera',               bg: '#F3F0EB', licht: '#FF3D8B' },
  'datenschutz': { name: 'jaymeera',     no: 'datenschutz',  title: 'Datenschutz — jaymeera',             bg: '#F3F0EB', licht: '#FF3D8B' }
};

const pages = document.querySelectorAll('[data-page]');
const navLinks = document.querySelectorAll('[data-link]');
const scan = document.querySelector('.scan');
const stampName = document.querySelector('[data-stamp-name]');
const stampNo = document.querySelector('[data-stamp-no]');
let current = null;
let busy = false;

/* ---------- 2. Titel zerlegen ---------- */
// Aus <h1>die jane<span class="accent">.</span></h1> wird jedes Zeichen ein eigenes <span>,
// damit die Buchstaben nacheinander hochfahren können. Screenreader lesen weiter den ganzen Titel.
document.querySelectorAll('[data-split]').forEach(title => {
  const label = title.textContent.trim();
  let i = 0;
  const out = document.createElement('span');
  out.setAttribute('aria-hidden', 'true');

  function addText(text, extraClass) {
    text.split(/(\s+)/).forEach(part => {
      if (!part) return;
      if (/^\s+$/.test(part)) { out.append(' '); return; }
      const word = document.createElement('span');
      word.className = 'split-line';
      [...part].forEach(ch => {
        const c = document.createElement('span');
        c.className = 'char' + (extraClass ? ' ' + extraClass : '');
        c.style.setProperty('--i', i++);
        c.textContent = ch;
        word.append(c);
      });
      out.append(word);
    });
  }

  title.childNodes.forEach(node => {
    if (node.nodeType === Node.TEXT_NODE) addText(node.textContent);
    else if (node.nodeType === Node.ELEMENT_NODE) addText(node.textContent, node.className);
  });

  title.textContent = '';
  title.append(out);
  title.setAttribute('aria-label', label);
});

/* ---------- 3. Einblenden beim Scrollen ---------- */
const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

function prepareReveals(page) {
  const items = page.querySelectorAll('[data-reveal]');
  items.forEach(el => {
    // Geschwister nacheinander einblenden (kleine Verzögerung)
    const siblings = [...el.parentElement.children].filter(c => c.hasAttribute('data-reveal'));
    el.style.setProperty('--d', Math.min(siblings.indexOf(el), 5) * 80 + 'ms');
    el.classList.remove('is-visible');
    if (reduceMotion) el.classList.add('is-visible');
    else observer.observe(el);
  });

  // Titel-Animation neu starten
  page.querySelectorAll('[data-split]').forEach(t => {
    t.classList.remove('is-shown');
    void t.offsetWidth; // erzwingt Neuberechnung, damit die Animation wieder von vorn startet
    t.classList.add('is-shown');
  });
}

/* ---------- 4. Ausgaben-Umschalter ---------- */
function render(id) {
  const info = ISSUES[id];
  document.body.dataset.issue = id;
  pages.forEach(p => { p.hidden = p.dataset.page !== id; });
  navLinks.forEach(a => {
    if (a.dataset.link === id) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  stampName.textContent = info.name;
  stampNo.textContent = info.no;
  document.title = info.title;
  window.scrollTo({ top: 0, behavior: 'instant' });
  prepareReveals(document.querySelector(`[data-page="${id}"]`));
  current = id;
}

function showIssue(id, animate) {
  if (!ISSUES[id]) id = '00';
  if (id === current || busy) return;

  // Ohne Animation (erster Aufruf oder "weniger Bewegung" eingestellt)
  if (!animate || reduceMotion) { render(id); return; }

  // Kopierer-Scan: Fläche in der Farbe der neuen Ausgabe fährt rein,
  // dahinter wird die Seite getauscht, dann fährt die Fläche wieder raus.
  busy = true;
  scan.style.setProperty('--scan-bg', ISSUES[id].bg);
  scan.style.setProperty('--scan-licht', ISSUES[id].licht);
  scan.classList.remove('is-out');
  scan.classList.add('is-in');

  scan.addEventListener('animationend', function rein() {
    scan.removeEventListener('animationend', rein);
    render(id);
    scan.classList.remove('is-in');
    scan.classList.add('is-out');
    scan.addEventListener('animationend', function raus() {
      scan.removeEventListener('animationend', raus);
      scan.classList.remove('is-out');
      busy = false;
      document.getElementById('main').focus({ preventScroll: true });
    });
  });
}

function route(animate) {
  const hash = location.hash;
  // Nur Links wie #/01 wechseln die Ausgabe; #booking o. Ä. springt innerhalb der Seite
  if (hash.startsWith('#/')) showIssue(hash.slice(2), animate);
  else if (!current) showIssue('00', false);
}

window.addEventListener('hashchange', () => route(true));
route(false);

/* ---------- 5. Cursor-Punkt ---------- */
const cursor = document.querySelector('.cursor');
const cursorLabel = document.querySelector('.cursor__label');

if (cursor && !reduceMotion && window.matchMedia('(hover: hover)').matches) {
  let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y;

  window.addEventListener('mousemove', e => { x = e.clientX; y = e.clientY; cursor.classList.add('is-visible'); });
  document.addEventListener('mouseleave', () => cursor.classList.remove('is-visible'));

  document.addEventListener('mouseover', e => {
    const labelled = e.target.closest('[data-cursor]');
    const clickable = e.target.closest('a, button, input, textarea');
    cursor.classList.toggle('has-label', !!labelled);
    cursor.classList.toggle('is-hover', !labelled && !!clickable);
    cursorLabel.textContent = labelled ? labelled.dataset.cursor : '';
  });

  (function loop() {
    cx += (x - cx) * 0.2;
    cy += (y - cy) * 0.2;
    cursor.style.transform = `translate(${cx}px, ${cy}px)`;
    requestAnimationFrame(loop);
  })();
}

/* ---------- 6. Formulare ---------- */
// Ohne Server öffnet das Formular das E-Mail-Programm mit allen Angaben.
// Später ersetzbar durch einen Dienst wie Formspree oder Netlify Forms.
document.querySelectorAll('form[data-subject]').forEach(form => {
  form.addEventListener('submit', e => {
    e.preventDefault();
    let body = '';
    for (const [key, value] of new FormData(form).entries()) body += `${key}: ${value}\n\n`;
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(form.dataset.subject)}&body=${encodeURIComponent(body)}`;
  });
});
