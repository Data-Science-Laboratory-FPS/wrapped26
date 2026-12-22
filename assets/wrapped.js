// Keep native dialogs separate from Swiper's transformed, swipeable faces.
(() => {
  // The author list is self-explanatory; do not add a redundant “últ.” label.
  document.querySelectorAll('.pub-author-mark[title="Última autoría"]').forEach(mark => mark.remove());
  document.querySelectorAll('.pub-author-legend span').forEach(note => {
    if (/^últ\./i.test(note.textContent.trim())) note.remove();
  });
  for (const button of document.querySelectorAll('.pub-info')) {
    const sheet = document.getElementById(button.getAttribute('aria-controls'));
    document.body.append(sheet);
    button.addEventListener('click', () => {
      sheet.showModal();
      sheet.querySelector('.pub-body').scrollTop = 0;
    });
    sheet.addEventListener('click', event => {
      if (event.target === sheet) sheet.close();
    });
  }
  const requestSheet = document.getElementById('requests-info');
  const requestTriggers = document.querySelectorAll('.lcd-request-trigger, .request-thumb, .request-nav-button');
  const requestTitle = document.getElementById('requests-info-title');
  const requestSummary = document.getElementById('request-summary');
  const requestPoints = document.getElementById('request-points');
  const requestStatus = document.getElementById('request-status');
  const requestNavButtons = Array.from(document.querySelectorAll('.request-nav-button'));
  const requestDetails = {
    SAIDIS: {
      title:'SAIDIS · Prevención de intentos graves de suicidio',
      summary:'Predicción del riesgo de reintento grave mediante la historia clínica y el análisis de texto con IA.',
      points:['Orientado a facilitar la intervención preventiva tras el alta.'],
      status:'Solicitud presentada en 2026.'
    },
    VIGIA: {
      title:'VIGIA · Emergencias prehospitalarias',
      summary:'Estudio de pacientes críticos atendidos por el 061 y predicción de eventos adversos durante la atención.',
      points:[],
      status:'Solicitud AES 2026.'
    },
    'ARIES-UCI': {
      title:'ARIES-UCI · Resistencia antimicrobiana',
      summary:'Predicción temprana de la resistencia a antibióticos para apoyar la elección del tratamiento empírico en UCI.',
      points:[],
      status:'Solicitud presentada en 2026.'
    },
    'iARIES-ICU': {
      title:'iARIES-ICU · Colaboración España–Corea',
      summary:'Validación y recalibración de modelos de resistencia antimicrobiana en UCI entre dos sistemas sanitarios.',
      points:[],
      status:'La solicitud INT2026 AEI–NRF figura como no concedida.'
    },
    'ORIONE-GEO': {
      title:'ORIONE-GEO · Planificación territorial del 061',
      summary:'Predicción de demanda, gravedad y tiempos de respuesta para distribuir los recursos asistenciales con eficiencia y equidad.',
      points:[],
      status:'Solicitud presentada en 2026.'
    },
    'DECIDE-Dx': {
      title:'DECIDE-Dx · Tecnologías diagnósticas',
      summary:'Marco de decisión para priorizar, proteger, evaluar y transferir tecnologías diagnósticas de valor para el sistema público.',
      points:[],
      status:'Solicitud presentada en 2026.'
    },
    CLIMAPER: {
      title:'CLIMAPER · Climatología y aprendizaje predictivo perinatal',
      summary:'Sistema de inteligencia sanitaria para anticipar, monitorizar y prevenir los efectos del cambio climático sobre la salud materno-perinatal en Andalucía.',
      points:[
        'Integra datos clínicos de la Base Poblacional de Salud, meteorología, REDIAM y determinantes sociales.',
        'Predice el riesgo de parto prematuro, bajo peso al nacer, pérdida gestacional y otras complicaciones obstétricas asociadas a exposiciones ambientales.',
        'Identifica zonas y poblaciones vulnerables, genera alertas tempranas ante olas de calor y ayuda a anticipar la demanda obstétrica y neonatal.',
        'Valida los modelos con datos del Sistema Sanitario Público de Andalucía siguiendo la metodología VALID-AI.'
      ],
      status:'Propuesta en preparación durante 2026; no presupone financiación aprobada.'
    }
  };
  function selectRequest(name) {
    const details = requestDetails[name];
    if (!details) {
      requestTitle.textContent = 'Nuevas solicitudes del LCD';
      requestSummary.textContent = 'Se presentaron siete propuestas de investigación e innovación. Pulsa una miniatura para consultar su objetivo.';
      requestPoints.replaceChildren();
      requestPoints.hidden = true;
      requestStatus.hidden = true;
      requestStatus.textContent = '';
    } else {
      requestTitle.textContent = details.title;
      requestSummary.textContent = details.summary;
      requestPoints.replaceChildren(...details.points.map(text => {
        const point = document.createElement('li');
        point.textContent = text;
        return point;
      }));
      requestPoints.hidden = !details.points.length;
      requestStatus.hidden = !details.status;
      requestStatus.textContent = details.status || '';
    }
    for (const button of requestNavButtons) {
      button.setAttribute('aria-pressed',String(button.dataset.request === name));
    }
    window.LCDLanguage?.translateTree(requestSheet);
  }
  if (requestSheet) {
    document.body.append(requestSheet);
    for (const button of requestTriggers) {
      button.addEventListener('click', () => {
        const name = button.dataset.request || '';
        selectRequest(name);
        if (!requestSheet.open) requestSheet.showModal();
        requestSheet.querySelector('.pub-body').scrollTop = 0;
      });
    }
    requestSheet.addEventListener('click', event => {
      if (event.target === requestSheet) requestSheet.close();
    });
  }
})();

// Use a single native dialog for original pages and their readable previews.
(() => {
  const viewer = document.getElementById('external-viewer');
  if (!viewer) return;

  let frame = document.getElementById('external-viewer-frame');
  const webPanel = document.getElementById('external-viewer-web');
  const reader = document.getElementById('external-viewer-reader');
  const closeButton = document.getElementById('external-viewer-close');
  const switchButton = document.getElementById('external-viewer-switch');
  const title = document.getElementById('external-viewer-title');
  const emblem = document.getElementById('external-viewer-emblem');
  const loading = document.getElementById('external-viewer-loading');
  const meta = document.getElementById('external-viewer-meta');
  const openOutside = document.getElementById('external-viewer-open');
  const paperSheets = new Map(
    Array.from(document.querySelectorAll('dialog[data-paper-url]'), sheet => [
      new URL(sheet.dataset.paperUrl, document.baseURI).href, sheet
    ])
  );
  let activeSource = null;
  let lastTrigger = null;
  let loadTimer = null;

  // Keep the public-news sequence chronological, newest first.  The cards are
  // distributed in pairs across the six news slides, so this also keeps each
  // slide in the same compact two-card layout while making the whole section
  // read as a descending timeline.
  const newsOrder = [
    'read-news-ehds', 'read-news-valid',
    'read-news-intellilung', 'read-news-stroke',
    'read-news-digital', 'read-news-arai',
    'read-news-hospital', 'read-news-perinatal',
    'read-news-eii', 'read-news-icu',
    'read-news-melatonin', 'read-news-chest'
  ];
  const newsCardsByStory = new Map(
    Array.from(document.querySelectorAll('.press-card'), card => [
      card.querySelector('a[data-preview]')?.dataset.preview,
      card
    ])
  );
  const newsGrids = Array.from(document.querySelectorAll('.press-grid'));
  const orderedNewsCards = newsOrder.map(story => newsCardsByStory.get(story)).filter(Boolean);
  if (orderedNewsCards.length === newsOrder.length && newsGrids.length * 2 >= orderedNewsCards.length) {
    newsGrids.forEach((grid, index) => {
      const pair = orderedNewsCards.slice(index * 2, index * 2 + 2);
      if (pair.length) grid.replaceChildren(...pair);
    });
  }

  const newsCards = Array.from(document.querySelectorAll('.press-card'));

  const languageText = value => window.LCDLanguage?.text(value) || value;

  function openNewsCard(card) {
    const link = card?.querySelector('a[data-preview]');
    if (!link) return;
    openViewer(link);
  }

  function localiseNewsCardTriggers() {
    const label = languageText('Ver más');
    for (const card of newsCards) {
      const heading = card.querySelector('.press-paper-title')?.textContent.trim() ||
        card.querySelector('.press-masthead')?.textContent.trim() || 'noticia';
      const more = card.querySelector('.press-more-label');
      if (more) more.textContent = label;
      card.setAttribute('aria-label', `${label}: ${heading}`);
      const button = card.querySelector('.press-more');
      if (button) button.setAttribute('aria-label', `${label}: ${heading}`);
    }
  }

  function prepareNewsCards() {
    for (const card of newsCards) {
      const link = card.querySelector('a[data-preview]');
      if (!link) continue;
      card.dataset.preview = link.dataset.preview || '';
      card.setAttribute('tabindex', '0');
      card.setAttribute('role', 'button');
      card.setAttribute('aria-haspopup', 'dialog');
      card.setAttribute('aria-controls', viewer.id);

      const body = card.querySelector('.press-paper-body');
      if (body && !body.querySelector('.press-more')) {
        // Keep a real link as a no-JavaScript safety net. On older Safari
        // builds where <dialog> cannot be opened, the original article still
        // remains reachable instead of producing an inert “Ver más” control.
        const more = document.createElement('a');
        more.href = link.href;
        more.target = '_blank';
        more.rel = 'noopener noreferrer';
        more.className = 'press-more';
        const icon = document.createElement('i');
        icon.className = 'fa fa-plus-circle';
        icon.setAttribute('aria-hidden', 'true');
        const text = document.createElement('span');
        text.className = 'press-more-label';
        more.append(icon, text);
        body.append(more);
        more.addEventListener('click', event => {
          try {
            openNewsCard(card);
            event.preventDefault();
            event.stopPropagation();
          } catch (_) {
            // Let the real link navigate when the in-app viewer is not
            // supported by the browser.
          }
        });
      }
      // Keep the entire card as a reliable touch target. The masthead remains
      // the only newspaper link; tapping the image, headline or summary opens
      // the same in-app reader as the explicit “Ver más” control.
      card.addEventListener('click', event => {
        const target = event.target instanceof Element ? event.target : null;
        if (target?.closest('a,button')) return;
        try {
          openNewsCard(card);
          event.preventDefault();
          event.stopPropagation();
        } catch (_) {
          const fallback = card.querySelector('a[data-preview]');
          if (fallback?.href) window.open(fallback.href, '_blank', 'noopener,noreferrer');
        }
      });
      card.addEventListener('keydown', event => {
        if (event.target !== card || (event.key !== 'Enter' && event.key !== ' ')) return;
        event.preventDefault();
        openNewsCard(card);
      });
    }
    localiseNewsCardTriggers();
  }

  prepareNewsCards();
  window.addEventListener('lcd-language-change', localiseNewsCardTriggers);

  const resources = {
    'https://assess-dht.eu/': {
      source:'ASSESS-DHT', mark:'EU',
      title:'Evaluación de tecnologías digitales en salud',
      description:'Proyecto europeo para desarrollar metodologías de evaluación aplicables a las distintas etapas de una tecnología sanitaria digital.'
    },
    'https://knowledge-hub.assess-dht.eu/': {
      source:'ASSESS-DHT Knowledge Hub', mark:'HUB',
      title:'Knowledge Hub de ASSESS-DHT',
      description:'Repositorio abierto de herramientas, manuales y recursos para evaluar tecnologías digitales sanitarias y apoyar su adopción basada en evidencia.'
    },
    'https://doi.org/10.5281/zenodo.24679436': {
      source:'VALID-AI', mark:'AI',
      title:'VALID-AI · guía de validación local',
      description:'Guía basada en consenso para la validación local previa al despliegue de sistemas de inteligencia artificial que apoyan decisiones clínicas.'
    },
    'https://www.aetsa.org/': {
      source:'AETSA', mark:'AETSA',
      title:'Servicio de Evaluación de Tecnologías Sanitarias de Andalucía',
      description:'Servicio que genera evidencia para apoyar decisiones informadas sobre tecnologías sanitarias y su uso en el sistema público andaluz.'
    },
    'https://www.aetsa.org/2026/01/21/aetsa-clave-en-el-proyecto-europeo-assess-dht/': {
      source:'AETSA', mark:'AETSA',
      title:'AETSA y ASSESS-DHT',
      description:'Noticia oficial sobre la participación de AETSA en ASSESS-DHT y la integración de VALID-AI como instrumento metodológico para validar IA clínica con datos locales.'
    },
    'https://bridge-ihi.eu/': {
      source:'BRIDGE', mark:'EU',
      title:'Entornos de prueba para innovaciones sanitarias',
      description:'Iniciativa europea para explorar cómo evaluar herramientas innovadoras en entornos controlados y facilitar su incorporación responsable al sistema sanitario.'
    },
    'https://intellilung-project.eu/': {
      source:'IntelliLung', mark:'EU',
      title:'IntelliLung · soporte respiratorio inteligente',
      description:'Proyecto europeo de desarrollo y validación de sistemas de apoyo clínico para personalizar la ventilación mecánica de pacientes en cuidados intensivos.'
    },
    'https://eperinatal.es/': {
      source:'e-Perinatal', mark:'EU',
      title:'e-Perinatal · salud mental durante la maternidad',
      description:'Proyecto liderado por Emma Motrico, de la Universidad de Sevilla y del IBiS. La línea e-Perinatal–Clinical desarrolla herramientas de apoyo a la prevención y la detección temprana de problemas de salud mental durante el embarazo y el posparto.'
    },
    'https://aida.scika.org/?page=proceedingsjournals': {
      source:'AIDA 2026', mark:'AIDA',
      title:'International Conference on AI and Data Analytics for Digital Transformation',
      description:'Congreso celebrado en Sevilla del 11 al 13 de noviembre de 2026. Las contribuciones aceptadas como póster pueden incorporarse al libro de actas con ISBN tras la entrega de la versión final.'
    },
    'https://commons.wikimedia.org/wiki/File:Boehringer_Ingelheim_Logo_RGB_Accent_Green.svg': {
      source:'Wikimedia Commons', mark:'BI',
      title:'Logotipo de Boehringer Ingelheim',
      description:'Fuente y atribución del logotipo que aparece en el proyecto ARAI.'
    },
    'https://creativecommons.org/licenses/by-sa/4.0/deed.es': {
      source:'Creative Commons', mark:'CC',
      title:'Licencia CC BY-SA 4.0',
      description:'Licencia de reconocimiento y compartir igual aplicable al recurso indicado.'
    }
  };

  function element(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content) node.textContent = content;
    return node;
  }

  function originalButton(url, label) {
    const a = element('a', 'reader-original', label);
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    const icon = element('i', 'fa fa-external-link');
    icon.setAttribute('aria-hidden', 'true');
    a.append(' ', icon);
    return a;
  }

  function paperPreview(sheet, url) {
    const article = element('article', 'reader-article reader-paper');
    const bar = element('div', 'reader-section', 'Referencia científica · Vista de lectura');
    const reference = sheet.querySelector('.pub-reference').cloneNode(true);
    const impact = sheet.querySelector('.pub-impact').cloneNode(true);
    reference.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
    impact.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
    article.append(bar, reference, impact, originalButton(url, 'Consultar la publicación original'));
    return article;
  }

  function resourcePreview(details, url) {
    const article = element('article', 'reader-article reader-resource');
    article.append(
      element('div', 'reader-section', 'Información de la fuente'),
      element('h2', 'reader-headline', details.title),
      element('p', 'reader-deck', details.description || ''),
      element('p', 'reader-url', new URL(url).hostname),
      originalButton(url, 'Consultar la fuente original')
    );
    return article;
  }

  function sourceFor(link) {
    const url = link.href;
    const template = document.getElementById(link.dataset.preview || '');
    if (template instanceof HTMLTemplateElement) {
      // Open the newspaper itself in the in-app viewer. A self-contained
      // reader remains available through the viewer's “Lectura” control and
      // is used only when a source explicitly requests reader-only mode.
      const readerOnly = link.dataset.readerOnly === 'true';
      const readerFirst = readerOnly || (link.dataset.readerFirst === 'true' && !link.classList.contains('press-masthead'));
      return {
        url,
        // The self-contained reader is the stable in-app view. The original
        // newspaper URL remains available from the viewer toolbar.
        readerFirst,
        webUrl: readerOnly ? '' : (link.dataset.embed === 'true' || link.classList.contains('press-masthead') ? url : ''),
        name: template.dataset.source,
        mark: template.dataset.mark,
        icon: 'fa-newspaper-o',
        content: template.content.cloneNode(true)
      };
    }

    const paper = paperSheets.get(url);
    if (paper) {
      return {
        url,
        webUrl: paper.dataset.frameUrl || '',
        name: paper.querySelector('.pub-journal-name').textContent.trim(),
        mark: '',
        icon: 'fa-book',
        content: paperPreview(paper, url)
      };
    }

    const host = new URL(url).hostname.replace(/^www\./, '');
    const fallbackLabel = link.getAttribute('aria-label') ||
      link.textContent.replace(/\s+/g, ' ').trim() ||
      link.querySelector('img')?.alt || host;
    const details = resources[url] || {
      source: host,
      title: fallbackLabel,
      description: ''
    };
    return {
      url,
      webUrl: link.dataset.embed === 'true' ? url : '',
      name: details.source,
      mark: details.mark || '',
      icon: 'fa-globe',
      content: resourcePreview(details, url)
    };
  }

  function showMode(mode) {
    if (!activeSource) return;
    clearTimeout(loadTimer);
    const showWeb = mode === 'web' && Boolean(activeSource.webUrl);
    viewer.dataset.mode = showWeb ? 'web' : 'reader';
    reader.hidden = showWeb;
    webPanel.hidden = !showWeb;
    switchButton.hidden = !activeSource.webUrl;

    const switchIcon = switchButton.querySelector('.fa');
    const switchText = switchButton.querySelector('span');
    const switchLabel = showWeb ? 'Vista de lectura' : 'Página original';
    switchIcon.className = showWeb ? 'fa fa-align-left' : 'fa fa-globe';
    switchText.textContent = showWeb ? 'Lectura' : 'Página';
    switchButton.setAttribute('aria-label', switchLabel);
    switchButton.title = switchLabel;
    switchButton.setAttribute('aria-pressed', String(!showWeb));
    meta.textContent = showWeb ? 'Página original' : 'Vista de lectura · Wrapped';
    window.LCDLanguage?.translateTree(viewer);

    if (showWeb) {
      loading.hidden = false;
      const freshFrame = frame.cloneNode(false);
      freshFrame.title = activeSource.name + ' · página original';
      freshFrame.src = activeSource.webUrl;
      freshFrame.addEventListener('load', () => {
        if (freshFrame !== frame || !viewer.open || viewer.dataset.mode !== 'web') return;
        loading.hidden = true;
        clearTimeout(loadTimer);
      });
      freshFrame.addEventListener('error', () => {
        if (freshFrame === frame && viewer.open) showMode('reader');
      });
      frame.replaceWith(freshFrame);
      frame = freshFrame;
      // A document may be visible before its ads and other resources finish loading.
      // Fall back only if navigation has not left the initial empty document.
      loadTimer = setTimeout(() => {
        if (freshFrame !== frame || !viewer.open || viewer.dataset.mode !== 'web') return;
        loading.hidden = true;
        if (freshFrame.contentDocument?.URL === 'about:blank') showMode('reader');
      }, 9000);
    } else {
      frame.removeAttribute('src');
      loading.hidden = true;
      reader.scrollTop = 0;
    }
  }

  function openViewer(link) {
    const source = sourceFor(link);
    lastTrigger = link;
    activeSource = source;
    title.textContent = source.name;
    title.title = source.name;
    if (source.mark) {
      emblem.textContent = source.mark;
    } else {
      emblem.replaceChildren(element('i', 'fa ' + source.icon));
    }
    openOutside.href = source.url;
    reader.replaceChildren(source.content);
    // Safari versions without a fully working <dialog>.showModal() can leave
    // the click handled but no window visible. Keep the same component as a
    // fixed overlay in that case, so the article is never an inert control.
    viewer.dataset.manual = '';
    try {
      if (typeof viewer.showModal === 'function') viewer.showModal();
    } catch (_) {
      viewer.dataset.manual = 'true';
    }
    if (!viewer.open) {
      viewer.dataset.manual = 'true';
      viewer.setAttribute('open', '');
    }
    viewer.setAttribute('aria-modal', 'true');
    showMode(source.readerFirst ? 'reader' : (source.webUrl ? 'web' : 'reader'));
    window.LCDLanguage?.translateTree(viewer);
    closeButton.focus({preventScroll:true});
  }

  function closeViewer() {
    if (!viewer.open) return;
    if (viewer.dataset.manual === 'true') {
      viewer.removeAttribute('open');
      viewer.dataset.manual = '';
      viewer.dispatchEvent(new Event('close'));
    } else {
      viewer.close();
    }
  }

  // This handler runs after the stage's swipe handler, so a gesture cannot open a link.
  for (const link of document.querySelectorAll('a[href^="https://"], a[href^="http://"]')) {
    if (link.closest('#external-viewer')) continue;
    link.setAttribute('aria-haspopup', 'dialog');
    link.setAttribute('aria-controls', viewer.id);
  }
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 ||
        event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const target = event.target instanceof Element ? event.target : null;
    const newsCard = target && target.closest('.press-card[data-preview]');
    if (newsCard && !target.closest('a[href]') && !target.closest('button')) {
      event.preventDefault();
      try {
        openNewsCard(newsCard);
      } catch (error) {
        if (viewer.open) viewer.close();
      }
      return;
    }
    const link = target && target.closest('a[href]');
    if (!link || link.closest('#external-viewer')) return;
    if (!/^https?:\/\//i.test(link.getAttribute('href') || '')) return;
    try {
      openViewer(link);
      event.preventDefault();
    } catch (error) {
      // Preserve the link's normal behaviour if a browser cannot create a dialog.
      if (viewer.open) viewer.close();
    }
  });

  switchButton.addEventListener('click', () => {
    showMode(viewer.dataset.mode === 'web' ? 'reader' : 'web');
  });
  closeButton.addEventListener('click', closeViewer);
  viewer.addEventListener('cancel', event => {
    event.preventDefault();
    closeViewer();
  });
  viewer.addEventListener('close', () => {
    clearTimeout(loadTimer);
    frame.removeAttribute('src');
    webPanel.hidden = true;
    reader.hidden = true;
    reader.replaceChildren();
    loading.hidden = true;
    activeSource = null;
    if (lastTrigger && lastTrigger.isConnected) lastTrigger.focus({preventScroll:true});
    lastTrigger = null;
  });
})();

"use strict";

(() => {
  const byId = id => document.getElementById(id);
  const stage = byId('stage');
  const slides = Array.from(stage.querySelectorAll('.slide'));
  const stepper = document.querySelector('.stepper');
  const chapters = byId('contents');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const music = byId('music');
  const sound = byId('sound');
  let muted = false;
  let started = false;
  let current = 0;

  // A set of ECG traces around the year. Only the group animates.
  const svgNS = 'http://www.w3.org/2000/svg';
  for (let i = -10; i <= 10; i++) {
    const trace = document.createElementNS(svgNS, 'path');
    const y = 319 + i * 1.6;
    trace.setAttribute('d', [
      'M 0',y, 'C 95',y-4*i,128,y+i*5,170,y,
      'L',189+i,303+i,210,327+i*2,230,287+i*1.6,254,364+i*2,
      273,295-i,292,319+i,'C 366',y+6*i,419,y-5*i,520,y
    ].join(' '));
    trace.setAttribute('stroke-width', i === 0 ? 2 : 1);
    trace.setAttribute('opacity', i === 0 ? 1 : .53 - Math.abs(i)*.035);
    byId('traces').append(trace);
  }
  const clinicalSvgs={
    emergency:'<svg class="clinical-svg" viewBox="0 0 48 48" aria-hidden="true"><path d="M4 16h25v20H4zM29 22h8l7 8v6H29z"/><path d="M8 16l4-7h10l4 7M34 22v8h10M15 22v9M11 26h8"/><circle cx="12" cy="37" r="4"/><circle cx="36" cy="37" r="4"/></svg>',
    critical:'<svg class="clinical-svg" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 40S6 29 6 18c0-6 4-10 10-10 4 0 7 2 8 6 2-4 5-6 9-6 6 0 10 4 10 10 0 11-19 22-19 22Z"/><path d="M7 24h10l4-7 6 14 4-8h10"/></svg>',
    followup:'<svg class="clinical-svg" viewBox="0 0 48 48" aria-hidden="true"><rect x="8" y="10" width="32" height="32" rx="5"/><path d="M16 6v9M32 6v9M8 19h32M16 28h7M16 34h5M29 31l4 4 7-8"/></svg>',
    stomach:'<svg class="clinical-svg" viewBox="0 0 48 48" aria-hidden="true"><path d="M18 5v10c0 3-2 5-5 7-4 2-7 5-7 10 0 6 4 10 10 10 4 0 6-2 8-5 2-3 5-4 9-5 5-1 8-5 8-10 0-5-3-8-8-10-4-1-6-4-6-8V5"/><path d="M18 15c3 2 7 2 10 0M18 29c3 2 7 2 11 0"/></svg>',
    geography:'<svg class="clinical-svg" viewBox="0 0 48 48" aria-hidden="true"><path d="M5 12l12-5 14 5 12-5v29l-12 5-14-5-12 5zM17 7v29M31 12v29"/><path d="M24 20c0-4 3-7 7-7s7 3 7 7c0 5-7 12-7 12s-7-7-7-12Z"/><circle cx="31" cy="20" r="2"/></svg>',
    digital:'<svg class="clinical-svg" viewBox="0 0 48 48" aria-hidden="true"><rect x="6" y="7" width="36" height="27" rx="3"/><path d="M3 40h42l-4-6H7zM14 19h7l4-5 5 11 4-6h5"/></svg>'
  };
  document.querySelectorAll('.clinical-icon[data-icon]').forEach(icon=>{icon.innerHTML=clinicalSvgs[icon.dataset.icon]||'';});

  const pad = n => String(n).padStart(2, '0');
  const labelsEs = slides.map(slide => slide.dataset.name);
  let labels = labelsEs.map(label => window.LCDLanguage?.text(label) || label);
  const bars = [];
  const jumpLinks = [];
  stage.dir = 'rtl'; // Next face enters from the left on a rightward swipe.
  stage.classList.add('swiper');
  slides.forEach((slide, i) => {
    slide.dir = 'ltr';
    slide.classList.add('swiper-slide');
    slide.setAttribute('aria-roledescription','diapositiva');
    slide.setAttribute('role','group');
    if (!slide.hasAttribute('aria-labelledby')) slide.setAttribute('aria-label',labels[i]);
    const bar = document.createElement('span');
    byId('progress').append(bar);
    bars.push(bar);
    const jump = document.createElement('button');
    const number = document.createElement('span');
    number.textContent = pad(i+1);
    const icon = document.createElement('i');
    icon.className = 'fa fa-angle-right';
    icon.setAttribute('aria-hidden','true');
    jump.append(number,labels[i],icon);
    jump.addEventListener('click', () => {
      chapters.close();
      show(i);
    });
    byId('jump').append(jump);
    jumpLinks.push(jump);
  });

  // Let Swiper draw the cube only. Native links, taps and the existing gesture
  // recognizer handle interaction. No delayed click filter from the slider.
  const swiper = window.Swiper ? new Swiper(stage, {
    effect:'cube',
    cubeEffect:{slideShadows:true,shadow:false},
    speed:500, loop:false, allowTouchMove:false,
    touchStartPreventDefault:false, preventClicks:false, preventClicksPropagation:false,
    preventInteractionOnTransition:false, a11y:{enabled:false}
  }) : null;
  let transitionTimer = 0;

  function finishCubeTransition() {
    clearTimeout(transitionTimer);
    transitionTimer = 0;
    stage.classList.remove('is-transitioning');
    if (swiper) display(swiper.activeIndex);
  }

  function display(index) {
    current = index;
    const first = index === 0;
    const last = index === slides.length-1;
    slides.forEach((slide,i) => {
      const active = i === current;
      slide.inert = !active;
      slide.classList.toggle('active',active);
      if (!swiper) slide.hidden = !active;
      bars[i].classList.toggle('seen',i < current);
      bars[i].classList.toggle('current',active);
      if (active) jumpLinks[i].setAttribute('aria-current','step');
      else jumpLinks[i].removeAttribute('aria-current');
    });
    stepper.classList.toggle('start',first);
    stepper.classList.toggle('end',last);
    byId('back').disabled = first;
    byId('forward').disabled = last;
    byId('hint').hidden = last;
    byId('restart').hidden = !last;
    byId('count').innerHTML = '<b>'+pad(current+1)+'</b> / '+pad(slides.length);
    const ofText = window.LCDLanguage?.language === 'en' ? ' of ' : ' de ';
    byId('announce').textContent = (current+1)+ofText+slides.length+'. '+labels[current];
    slides[current].querySelector('.slide-content').scrollTop = 0;
  }
  if (swiper) {
    swiper.on('slideChange', () => display(swiper.activeIndex));
    swiper.on('slideChangeTransitionEnd', finishCubeTransition);
  }
  display(0);
  window.addEventListener('lcd-language-change', () => {
    labels = labelsEs.map(label => window.LCDLanguage?.text(label) || label);
    for (const jump of jumpLinks) {
      const number = jump.querySelector('span');
      const icon = jump.querySelector('.fa');
      const index = jumpLinks.indexOf(jump);
      jump.replaceChildren(number,labels[index],icon);
    }
    display(current);
  });

  function playMusic() {
    if (!muted && started && !document.hidden && music.paused) music.play().catch(()=>{});
  }
  function show(index, withAudio = true) {
    if (document.querySelector('dialog[open]')) return;
    if (index < 0 || index >= slides.length) return;
    // Do not start a second cube rotation while the first one is still
    // composing. Overlapping slideTo calls are perceived as a shake on Safari.
    if (swiper && stage.classList.contains('is-transitioning')) return;
    const move = Math.abs(index - current);
    if (!move) {
      slides[index].querySelector('.slide-content').scrollTop = 0;
      return;
    }
    const focus = document.activeElement;
    if (stage.contains(focus) || (index === slides.length-1 && stepper.contains(focus))) {
      stage.focus({preventScroll:true});
    }
    const duration = reduced.matches || move>1 ? 0 : 500;
    if (swiper) {
      clearTimeout(transitionTimer);
      stage.classList.toggle('is-transitioning', duration > 0);
      swiper.slideTo(index, duration);
      if (duration > 0) transitionTimer = setTimeout(finishCubeTransition,duration + 160);
      else finishCubeTransition();
    } else {
      stage.classList.remove('is-transitioning');
      display(index);
    }
    if (withAudio) {
      started = true;
      playMusic();
    }
  }
  const next = () => show(current+1);
  const previous = () => show(current-1);
  byId('home').addEventListener('click', () => show(0,false));
  byId('restart').addEventListener('click', () => show(0,false));
  byId('back').addEventListener('click', previous);
  byId('forward').addEventListener('click', next);
  byId('hint').addEventListener('click', next);
  byId('chapters').addEventListener('click', () => {
    chapters.showModal();
    jumpLinks[current].scrollIntoView({block:'nearest'});
  });
  chapters.addEventListener('click', event => { if (event.target === chapters) chapters.close(); });
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey ||
        document.querySelector('dialog[open]')) return;
    switch(event.key) {
      case 'ArrowRight': case 'PageDown': next(); break;
      case 'ArrowLeft': case 'PageUp': previous(); break;
      case 'Home': show(0,false); break;
      case 'End': show(slides.length-1); break;
      default: return;
    }
    event.preventDefault();
  });

  // Touch and pointer streams stay separate. A new press always cancels
  // suppression, so a tap on a link immediately after a swipe goes through.
  let touchStart = null, pointerStart = null, ignoreClick = false;
  const surface = document.querySelector('.app');
  // Match the short guided gesture shown on the cover; 65px made a natural
  // left-to-right swipe feel unresponsive on compact mobile screens.
  const minSwipeDistance = 42;
  function swipe(dx,dy) {
    if (Math.abs(dx) <= minSwipeDistance || Math.abs(dx) <= Math.abs(dy)*1.25) return;
    ignoreClick = true;
    if (dx > 0) next();
    else previous();
  }
  surface.addEventListener('click',event => {
    if (!ignoreClick || event.detail === 0) return;
    ignoreClick = false;
    event.preventDefault();
    event.stopPropagation();
  },true);
  surface.addEventListener('touchstart', event => {
    ignoreClick = false;
    touchStart = event.touches.length === 1 ? event.touches[0] : null;
  },{passive:true});
  // Stop the browser treating a deliberate horizontal swipe as a scroll
  // which can swallow the first tap on the next slide. Leave pinch and pan-y alone.
  surface.addEventListener('touchmove', event => {
    if (!touchStart || event.touches.length !== 1 || !event.cancelable) return;
    const point = event.touches[0];
    const dx = Math.abs(point.clientX - touchStart.clientX);
    const dy = Math.abs(point.clientY - touchStart.clientY);
    if (dx > 10 && dx > dy * 1.25) event.preventDefault();
  },{passive:false});
  surface.addEventListener('touchend', event => {
    if (!touchStart) return;
    const start = touchStart;
    touchStart = null;
    const end = event.changedTouches[0];
    if (end.identifier === start.identifier) swipe(end.clientX-start.clientX,end.clientY-start.clientY);
  },{passive:true});
  surface.addEventListener('touchcancel', () => { touchStart=null; },{passive:true});
  surface.addEventListener('pointerdown', event => {
    ignoreClick = false;
    if (event.pointerType === 'touch' || !event.isPrimary || event.button !== 0) return;
    pointerStart = event;
  });
  window.addEventListener('pointerup', event => {
    if (!pointerStart || event.pointerId !== pointerStart.pointerId) return;
    const start = pointerStart;
    pointerStart = null;
    swipe(event.clientX-start.clientX,event.clientY-start.clientY);
  });
  window.addEventListener('pointercancel', () => { pointerStart=null; });
  surface.addEventListener('dragstart', event => { if (pointerStart) event.preventDefault(); });

  sound.addEventListener('click', () => {
    muted = !muted;
    const labelEs = muted ? 'Activar música' : 'Silenciar música';
    const label = window.LCDLanguage?.text(labelEs) || labelEs;
    sound.setAttribute('aria-label',label);
    sound.title = label;
    sound.firstElementChild.className = muted ? 'fa fa-volume-off' : 'fa fa-volume-up';
    if (muted) music.pause();
    else { started = true; playMusic(); }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) music.pause();
    else playMusic();
  });
  window.addEventListener('pagehide', () => music.pause());
  window.addEventListener('pageshow', event => {
    if (event.persisted) playMusic();
  });
})();
