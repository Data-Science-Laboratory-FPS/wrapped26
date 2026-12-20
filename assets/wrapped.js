// Keep native dialogs separate from Swiper's transformed, swipeable faces.
(() => {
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
  const requestSelected = document.getElementById('request-selected');
  const requestTriggers = document.querySelectorAll('.lcd-request-trigger, .request-thumb');
  if (requestSheet) {
    document.body.append(requestSheet);
    for (const button of requestTriggers) {
      button.addEventListener('click', () => {
        const name = button.dataset.request;
        requestSelected.hidden = !name;
        requestSelected.textContent = name ? `Solicitud seleccionada: ${name}` : '';
        requestSheet.showModal();
        requestSheet.querySelector('.pub-body').scrollTop = 0;
      });
    }
    requestSheet.addEventListener('click', event => {
      if (event.target === requestSheet) requestSheet.close();
    });
  }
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
  const labels = slides.map(slide => slide.dataset.name.startsWith('Publicaciones')
    ? 'Publicaciones · ' + slide.querySelector('h2').textContent.trim()
    : slide.dataset.name);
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
    byId('announce').textContent = (current+1)+' de '+slides.length+'. '+labels[current];
    slides[current].querySelector('.slide-content').scrollTop = 0;
  }
  if (swiper) swiper.on('slideChange', () => display(swiper.activeIndex));
  display(0);

  function playMusic() {
    if (!muted && started && !document.hidden && music.paused) music.play().catch(()=>{});
  }
  function show(index, withAudio = true) {
    if (document.querySelector('dialog[open]')) return;
    if (index < 0 || index >= slides.length) return;
    const move = Math.abs(index - current);
    if (!move) {
      slides[index].querySelector('.slide-content').scrollTop = 0;
      return;
    }
    const focus = document.activeElement;
    if (stage.contains(focus) || (index === slides.length-1 && stepper.contains(focus))) {
      stage.focus({preventScroll:true});
    }
    if (swiper) swiper.slideTo(index, reduced.matches || move>1 ? 0 : 500);
    else display(index);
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
  function swipe(dx,dy) {
    if (Math.abs(dx) <= 65 || Math.abs(dx) <= Math.abs(dy)*1.25) return;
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
    const label = muted ? 'Activar música' : 'Silenciar música';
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
