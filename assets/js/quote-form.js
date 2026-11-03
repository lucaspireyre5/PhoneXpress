/* Phone Xpress V27 — envoi vers un webhook Make, relayé sur Telegram (sans redirection).
   Confirmation seulement si Make répond {"success": true} (module « Webhook response »)
   ou « Accepted » (réponse par défaut). Le token du bot et les ID Telegram restent dans Make.
   Ne jamais relancer automatiquement : en cas de problème réseau,
   une requête pourrait déjà avoir été traitée. Compatible iframe Odoo. */
(() => {
  'use strict';
  const form = document.getElementById('quote-form');
  if (!form || form.dataset.initialized === 'yes') return;
  form.dataset.initialized = 'yes';

  const byId = id => document.getElementById(id);
  const status = byId('quote-status');
  const submit = form.querySelector('[type="submit"]');
  const device = byId('quote-device');
  const fault = byId('quote-fault');
  const phone = byId('quote-phone');
  const name = byId('quote-name');
  const email = byId('quote-email');
  const model = byId('quote-model');
  const description = byId('quote-description');
  const privacy = byId('quote-privacy');
  const honey = byId('px-honey');
  const result = byId('quote-result');
  const resultTitle = byId('quote-result-title');
  const summary = byId('quote-summary');
  const newQuote = byId('quote-new');
  const copyQuote = byId('quote-copy');
  const copyStatus = byId('quote-copy-status');
  const fallback = byId('quote-fallback');
  const draft = byId('quote-draft');
  const draftEmail = byId('quote-draft-email');
  const draftCopy = byId('quote-draft-copy');
  const draftCopyStatus = byId('quote-draft-copy-status');
  // Adresse utilisée uniquement pour le brouillon e-mail de secours.
  const recipient = 'phonexpress34480@gmail.com';
  const necessary = [status, submit, device, fault, phone, name, email, model, description,
    privacy, honey, result, resultTitle, summary, newQuote, copyQuote, copyStatus, fallback,
    draft, draftEmail, draftCopy, draftCopyStatus];
  if (!necessary.every(Boolean)) return;

  let sending = false;
  const section = byId('devis');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const textLabel = submit.querySelector('span');
  const originalSubmitText = textLabel?.textContent || 'Envoyer ma demande';

  const notify = (message, error = false) => {
    status.textContent = message;
    status.classList.toggle('error', error);
  };
  const hideFallback = () => {
    fallback.hidden = true;
    draft.value = '';
    draftCopyStatus.textContent = '';
    draftEmail.removeAttribute('href');
  };
  const showFallback = recap => {
    draft.value = recap;
    draftEmail.href = 'mailto:' + recipient
      + '?subject=' + encodeURIComponent('Phone Xpress — Demande de devis')
      + '&body=' + encodeURIComponent(recap);
    fallback.hidden = false;
  };
  const setSending = value => {
    sending = value;
    submit.disabled = value;
    if (value) form.setAttribute('aria-busy', 'true');
    else form.removeAttribute('aria-busy');
    if (textLabel) textLabel.textContent = value ? 'Envoi en cours…' : originalSubmitText;
  };
  const copy = async (source, feedback) => {
    try {
      await navigator.clipboard.writeText(source.value);
      feedback.textContent = 'Récapitulatif copié.';
    } catch {
      source.focus(); source.select();
      feedback.textContent = 'Texte sélectionné. Appuyez sur Ctrl+C pour le copier.';
    }
  };
  copyQuote.addEventListener('click', () => copy(summary, copyStatus));
  draftCopy.addEventListener('click', () => copy(draft, draftCopyStatus));

  document.querySelectorAll('[data-problem]').forEach(link => link.addEventListener('click', () => {
    if (sending) return;
    const option = Array.from(fault.options).find(o => o.value === link.dataset.problem);
    if (option) fault.value = option.value;
    if (link.dataset.problem === 'Autre problème') device.value = 'Tablette';
    else if (!device.value) device.value = 'Smartphone';
  }));

  form.addEventListener('input', event => {
    if (sending) return;
    event.target.setCustomValidity?.('');
    hideFallback();
    notify('');
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending) return;
    hideFallback();
    notify('');
    for (const field of [name, phone, email, model, description]) {
      field.setCustomValidity('');
      field.value = field.value.trim();
    }
    if (name.value.length < 2) name.setCustomValidity('Indiquez votre nom et prénom.');
    if (!model.value) model.setCustomValidity('Indiquez la marque et le modèle.');
    const digits = phone.value.replace(/\D/g, '');
    if (!/^\+?[\d\s().-]+$/.test(phone.value) || digits.length < 9 || digits.length > 15) {
      phone.setCustomValidity('Indiquez un numéro valide (9 à 15 chiffres).');
    }
    if (email.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) {
      email.setCustomValidity('Vérifiez votre adresse e-mail.');
    }
    if (!form.reportValidity()) return;
    if (honey.value.trim()) { notify('Le formulaire n’a pas pu être validé.', true); return; }

    const recap = [
      'DEMANDE DE DEVIS — PHONE XPRESS',
      'Nom et prénom : ' + name.value,
      'Téléphone : ' + phone.value,
      email.value ? 'E-mail : ' + email.value : null,
      'Type d’appareil : ' + device.value,
      'Marque et modèle : ' + model.value,
      'Nature de la panne : ' + fault.value,
      'Description complémentaire : ' + (description.value || 'Non précisée'),
      'Information données personnelles lue : ' + (privacy.checked ? 'Oui' : 'Non')
    ].filter(Boolean).join('\n');

    if (!['http:', 'https:'].includes(location.protocol) || navigator.onLine === false) {
      showFallback(recap);
      notify('Connexion indisponible ou aperçu local : aucun envoi n’a été tenté. Vous pouvez conserver votre demande ci-dessous.', true);
      return;
    }

    // L'URL du webhook Make est dans data-endpoint (index.html), ex. https://hook.eu1.make.com/xxxx
    let url;
    try {
      const endpoint = new URL(form.dataset.endpoint);
      if (endpoint.protocol !== 'https:'
          || !/^hook\.[a-z0-9-]+\.make\.com$/.test(endpoint.hostname)
          || !/^\/[a-z0-9]+$/i.test(endpoint.pathname)
          || endpoint.search || endpoint.hash) throw Error('invalid endpoint');
      url = endpoint.href;
    } catch {
      showFallback(recap);
      notify('La destination du formulaire est incorrecte. Contactez Phone Xpress.', true);
      return;
    }

    const page = location.href.split('#')[0];
    const date = new Date().toLocaleString('fr-FR', {timeZone: 'Europe/Paris', dateStyle: 'short', timeStyle: 'short'});
    // Texte prêt à envoyer tel quel par le bot (sans mise en forme Markdown/HTML).
    const message = [
      '📱 NOUVELLE DEMANDE DE DEVIS',
      '',
      '👤 ' + name.value,
      '📞 ' + phone.value,
      email.value ? '✉️ ' + email.value : null,
      '',
      '🔧 ' + device.value + ' — ' + model.value,
      '⚠️ ' + fault.value,
      '📝 ' + (description.value || 'Pas de précision'),
      '',
      '🕒 ' + date,
      '🌐 ' + page
    ].filter(line => line !== null).join('\n');
    // Clés sans accents pour un mappage simple dans Make.
    const payload = {
      message,
      nom: name.value,
      telephone: phone.value,
      email: email.value,
      appareil: device.value,
      modele: model.value,
      panne: fault.value,
      description: description.value,
      consentement: privacy.checked ? 'Oui' : 'Non',
      page,
      date
    };

    setSending(true);
    notify('Transmission de votre demande en cours…');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 22000);
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {'Content-Type': 'application/json', 'Accept': 'application/json'},
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      const text = (await response.text()).trim();
      let data = null;
      try { data = JSON.parse(text); } catch {}
      // « Accepted » = réponse par défaut de Make ; {"success": true} = module Webhook response.
      // "false" (chaîne) doit rester un échec.
      const accepted = response.ok
        && (text === 'Accepted' || data?.success === true || data?.success === 'true');
      if (!accepted) {
        showFallback(recap);
        notify('L’envoi n’a pas été confirmé. Votre demande est conservée ci-dessous ; vous pouvez l’envoyer par e-mail ou appeler Phone Xpress.', true);
        return;
      }

      hideFallback();
      notify('');
      summary.value = recap;
      copyStatus.textContent = '';
      form.hidden = true;
      result.hidden = false;
      section?.classList.add('quote-is-confirmed');
      result.scrollIntoView({behavior: reduced.matches ? 'auto' : 'smooth', block: 'center'});
      resultTitle.focus({preventScroll:true});
    } catch {
      showFallback(recap);
      notify('Impossible de vérifier la réponse du service d’envoi (réseau ou navigateur). L’envoi a peut-être abouti : vérifiez sa réception avant un nouvel essai pour éviter les doublons.', true);
    } finally {
      clearTimeout(timeout);
      setSending(false);
    }
  });

  newQuote.addEventListener('click', () => {
    if (sending) return;
    form.reset();
    [name, phone, email, model, description].forEach(field => field.setCustomValidity(''));
    hideFallback();
    notify('');
    summary.value = '';
    copyStatus.textContent = '';
    result.hidden = true;
    form.hidden = false;
    section?.classList.remove('quote-is-confirmed');
    name.focus();
  });

  // Une erreur de chargement de ce script ne doit pas provoquer un POST non contrôlé.
  submit.disabled = false;
})();
