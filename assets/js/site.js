/* PhoneXpress — menu, horaires, choix de la panne, personnage */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- horaires : une seule source, à modifier ici ---------- */
const OUVRE = 9, FERME = 19, JOURS = [2, 3, 4, 5, 6];           /* mardi à samedi */
const FERMETURES = ['2026-12-25', '2026-12-26'];                 /* fermetures exceptionnelles, AAAA-MM-JJ */
const NOMS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const iso = d => d.toISOString().slice(0, 10);
const maintenant = () => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()).map(x => [x.type, x.value]));
  return { jour: new Date(Date.UTC(+p.year, p.month - 1, +p.day)), h: (+p.hour % 24) + p.minute / 60 }; };
const ferie = d => { const a = d.getUTCFullYear(), g = a % 19, c = a / 100 | 0, k = (c - (c / 4 | 0) - ((8 * c + 13) / 25 | 0) + 19 * g + 15) % 30, i = k - (k / 28 | 0) * (1 - (29 / (k + 1) | 0) * ((21 - g) / 11 | 0)), j = (a + (a / 4 | 0) + i + 2 - c + (c / 4 | 0)) % 7, l = i - j, m = 3 + ((l + 40) / 44 | 0), pq = Date.UTC(a, m - 1, l + 28 - 31 * (m / 4 | 0));
  return ['01-01', '05-01', '05-08', '07-14', '08-15', '11-01', '11-11', '12-25'].includes(iso(d).slice(5)) || [1, 39, 50].some(n => d.getTime() === pq + n * 864e5); };
const ouvrable = d => JOURS.includes(d.getUTCDay()) && !FERMETURES.includes(iso(d)) && !ferie(d);
const etat = () => {
  const { jour, h } = maintenant(), j = jour.getUTCDay();
  if (ouvrable(jour) && h >= OUVRE && h < FERME) return `Ouvert jusqu'à ${FERME}h`;
  if (j === 1 && h < FERME && !FERMETURES.includes(iso(jour))) return "Lundi : dépannages à domicile, appelez avant de passer";
  if (ouvrable(jour) && h < OUVRE) return `Fermé, ouvre à ${OUVRE}h`;
  for (let n = 1; n < 15; n++) { const d = new Date(jour.getTime() + n * 864e5); if (ouvrable(d)) return `Fermé, ouvre ${n === 1 ? 'demain' : NOMS[d.getUTCDay()]} à ${OUVRE}h`; }
  return 'Appelez avant de passer';
};
const jr = maintenant().jour.getUTCDay();
if ($('#etat')) $('#etat').textContent = etat();
$$('.peint [data-j]').forEach(d => d.classList.toggle('auj', d.dataset.j === String(jr)));
if ($('#dial-etat')) $('#dial-etat').textContent = etat() + '.';

/* ---------- affiché dans Odoo, le site est dans un cadre ---------- */
/* un guetteur dont les marges fonctionnent aussi dans un cadre venu d'un autre domaine */
const guetter = (f, m) => { try { return new IntersectionObserver(f, { root: document, rootMargin: m }); } catch { return new IntersectionObserver(f, { rootMargin: m }); } };
/* appels et e-mails : sur iPhone, ces liens ne partent pas toujours depuis un cadre. Le bloc Odoo les ouvre à notre place ; sans lui, on passe par la page entière. */
if (self !== top) {
  let relais = false;
  addEventListener('message', e => { if (e.source !== parent || !e.data || e.data.px !== 'pret') return;
    const c = !relais && /^#[\w-]+$/.test(e.data.ancre) && $(e.data.ancre); relais = true; if (!c) return;
    let libre = true; ['wheel', 'touchstart', 'keydown'].forEach(t => addEventListener(t, () => { libre = false; }, { once: true, passive: true }));
    const aller = () => { if (libre) c.scrollIntoView({ behavior: 'instant' }); }; aller(); document.fonts?.ready.then(aller); addEventListener('load', () => setTimeout(aller, 60), { once: true }); });
  parent.postMessage({ px: 'bonjour' }, '*');
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="tel:"],a[href^="mailto:"]'); if (!a) return;
    if (relais) { e.preventDefault(); parent.postMessage({ px: 'lien', url: a.href }, '*'); } else a.target = '_top'; });
}

/* ---------- menu ---------- */
const tete = $('.tete'), nav = $('#nav'), burger = $('.burger'), accueil = $('#accueil');
const menu = o => { nav.classList.toggle('ouvert', o); burger.setAttribute('aria-expanded', o); burger.setAttribute('aria-label', o ? 'Fermer le menu' : 'Ouvrir le menu'); document.body.style.overflow = o ? 'hidden' : ''; };
burger?.addEventListener('click', () => menu(burger.getAttribute('aria-expanded') !== 'true'));
nav?.addEventListener('click', e => { if (e.target.closest('a')) menu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape') { menu(false); dire(false); } });
matchMedia('(min-width:1021px)').addEventListener('change', () => menu(false));
if (accueil) { guetter(l => tete.classList.toggle('pleine', !l[l.length - 1].isIntersecting), '-97% 0px 0px 0px').observe(accueil); }
const liens = $$('.nav a[href^="#"]');
if (liens.length) { const S = ['accueil', 'boutique', 'reparations', 'avis', 'devis'].map(i => document.getElementById(i)).filter(Boolean);
  const io = guetter(() => { const s = S.filter(e => e.getBoundingClientRect().top < innerHeight * .45).pop(); liens.forEach(a => a.classList.toggle('ici', !!s && a.hash === '#' + s.id)); }, '-44% 0px -55% 0px'); S.forEach(s => io.observe(s)); }

/* ---------- la section reste posée pendant que la suivante glisse par-dessus ---------- */
if (!calme && 'ResizeObserver' in window) { const ro = new ResizeObserver(l => l.forEach(e => e.target.style.setProperty('--h', e.target.offsetHeight + 'px'))); $$('.pose').forEach(e => ro.observe(e)); }

/* ---------- les pictos de l'enseigne ---------- */
const tabs = $$('.pictos [role=tab]');
if (tabs.length) {
  const voir = (t, f) => tabs.forEach(b => { const on = b === t; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; document.getElementById(b.getAttribute('aria-controls')).hidden = !on; if (on && f) b.focus(); });
  tabs.forEach((b, i) => { b.addEventListener('click', () => voir(b)); b.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); voir(tabs[(i + k + tabs.length) % tabs.length], true); } }); });
  voir(tabs[0]);
  /* la panne choisie part dans « Quelques précisions », sauf si le client a déjà écrit. Le formulaire lui-même n'est pas modifié. */
  const desc = $('#quote-description'), app = $('#quote-device'), fo = $('#quote-form'), dit = () => fo.dispatchEvent(new CustomEvent('px:rempli')); let auto = '';
  const ecrire = v => { const t = desc.value.trim(); if (!t || t === auto) desc.value = auto = v; };
  $$('[data-detail]').forEach(a => a.addEventListener('click', () => { const o = [...app.options].find(o => o.value === a.dataset.device); if (o) app.value = o.value; ecrire(a.dataset.detail); dit(); }));
  $('[data-domicile]')?.addEventListener('click', e => { ecrire(e.currentTarget.dataset.domicile); dit(); });
}

/* ---------- devis : le personnage suit la demande ---------- */
const form = $('#quote-form'), px = $('#px-d'), bulle = $('#bulle');
if (form && px) {
  const N = '\u00a0';
  const D = [['quote-name', `Un coup de main${N}? Commencez par votre nom.`], ['quote-phone', 'Un numéro, pour que Thomas vous rappelle.'], ['quote-device', `Quel type d’appareil${N}?`], ['quote-model', 'La marque et le modèle exact, c’est l’idéal.'], ['quote-fault', `Et qu’est-ce qui ne va pas${N}?`], ['quote-privacy', 'Plus qu’une case à cocher.']];
  const suivre = () => { const m = D.find(([i]) => { const e = document.getElementById(i); return e.type === 'checkbox' ? !e.checked : !e.value.trim(); });
    px.classList.toggle('oui', !m); bulle.textContent = m ? m[1] : `Tout y est. Envoyez, on s’en occupe${N}!`; };
  for (const e of ['input', 'change', 'px:rempli']) form.addEventListener(e, suivre);
  new MutationObserver(() => { if ($('#quote-result').hidden) return suivre(); px.classList.add('oui'); bulle.textContent = `Bien reçu${N}!`; }).observe($('#quote-result'), { attributes: true, attributeFilter: ['hidden'] });
  suivre();
}

/* ---------- le personnage en bas de page ---------- */
const aide = $('#aide'), dial = $('#dialogue'), tetepx = $('.tetepx');
function dire(o) { if (!dial) return; dial.hidden = !o; tetepx.setAttribute('aria-expanded', o); }
if (aide) {
  tetepx.addEventListener('click', () => dire(dial.hidden)); $('.fermer', aide).addEventListener('click', () => { dire(false); tetepx.focus(); });
  dial.addEventListener('click', e => { if (e.target.closest('a')) dire(false); });
  document.addEventListener('click', e => { if (!aide.contains(e.target)) dire(false); });
  let h = true, d = false; const tetePx = $('.tetepx img');
  const maj = () => { if (!(h || d) && !tetePx.src) tetePx.src = tetePx.dataset.src; aide.classList.toggle('dort', h || d); if (h || d) dire(false); };
  guetter(l => { h = l[l.length - 1].isIntersecting; maj(); }, '-25% 0px 0px 0px').observe(accueil);
  guetter(l => { d = l[l.length - 1].isIntersecting; maj(); }, '0px 0px -25% 0px').observe($('#devis'));
}
})();
