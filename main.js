/* ═══════════════════════════════════════
   AMS TECH — الحركات والتفاعلات
   (GSAP + ScrollTrigger + Lenis، مع بديل يعمل بدونها)
═══════════════════════════════════════ */
(() => {
  const root = document.documentElement;
  const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const toAr = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

  if (hasGSAP && !reduce) root.classList.add('anim-ready');

  /* ── التمرير الناعم ── */
  let lenis = null;
  if (typeof window.Lenis !== 'undefined' && !reduce) {
    lenis = new window.Lenis({ duration: 1.15, easing: (t) => 1 - Math.pow(1 - t, 4), smoothWheel: true });
    if (hasGSAP) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }
  // روابط الأقسام
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    const target = id.length > 1 && $(id);
    if (!target) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(target, { offset: -20 });
    else target.scrollIntoView({ behavior: 'smooth' });
  }));

  /* ── شريط التنقل ── */
  const nav = $('#nav');
  const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 40);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  const burger = $('#navBurger'), links = $('#navLinks');
  burger.addEventListener('click', () => { burger.classList.toggle('is-open'); links.classList.toggle('is-open'); });
  $$('a', links).forEach((a) => a.addEventListener('click', () => { burger.classList.remove('is-open'); links.classList.remove('is-open'); }));

  /* ── الكلمات المتبدلة في العنوان ── */
  const words = $$('#rotator b');
  let wi = 0;
  if (words.length > 1) setInterval(() => {
    const cur = words[wi];
    cur.classList.remove('is-on'); cur.classList.add('is-out');
    setTimeout(() => cur.classList.remove('is-out'), 650);
    wi = (wi + 1) % words.length;
    words[wi].classList.add('is-on');
  }, 2600);

  /* ── العدادات ── */
  const runCount = (el) => {
    const target = +el.dataset.count, dur = 1800, t0 = performance.now();
    const tick = (now) => {
      const p = Math.min((now - t0) / dur, 1);
      el.textContent = toAr(Math.round(target * (1 - Math.pow(1 - p, 4))));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const countIO = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { runCount(e.target); countIO.unobserve(e.target); }
  }), { threshold: 0.6 });
  $$('.count').forEach((el) => countIO.observe(el));

  /* ── إمالة ثلاثية الأبعاد + توهج يتبع المؤشر ── */
  if (finePointer && !reduce) {
    $$('.tilt').forEach((el) => {
      const max = el.classList.contains('tilt--soft') ? 5 : 9;
      let raf = 0;
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          el.style.transform = `perspective(1200px) rotateX(${(0.5 - y) * max}deg) rotateY(${(x - 0.5) * max}deg) translateZ(0)`;
          el.style.setProperty('--mx', `${x * 100}%`);
          el.style.setProperty('--my', `${y * 100}%`);
        });
      });
      el.addEventListener('pointerenter', () => { el.style.transition = 'transform .15s ease-out'; });
      el.addEventListener('pointerleave', () => {
        el.style.transition = 'transform .8s cubic-bezier(.22,1,.36,1)';
        el.style.transform = '';
      });
    });

    /* أزرار مغناطيسية */
    $$('.magnetic').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.22}px, ${(e.clientY - r.top - r.height / 2) * 0.3}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });

    /* المؤشر المخصص */
    const cur = $('#cursor');
    let cx = innerWidth / 2, cy = innerHeight / 2, tx = cx, ty = cy;
    window.addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; cur.classList.add('is-on'); }, { passive: true });
    document.addEventListener('pointerleave', () => cur.classList.remove('is-on'));
    const loop = () => { cx += (tx - cx) * 0.2; cy += (ty - cy) * 0.2; cur.style.transform = `translate3d(${cx}px, ${cy}px, 0)`; requestAnimationFrame(loop); };
    loop();
    $$('a, button, .choices span, .tilt').forEach((el) => {
      el.addEventListener('pointerenter', () => cur.classList.toggle('is-hover', !el.classList.contains('tilt')));
      el.addEventListener('pointerleave', () => cur.classList.remove('is-hover'));
    });

    /* البطاقات العائمة تتبع المؤشر بعمق مختلف */
    const chips = $$('.chip3d');
    window.addEventListener('pointermove', (e) => {
      const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
      chips.forEach((c) => {
        const d = +c.dataset.depth || 1;
        c.style.translate = `${nx * -40 * d}px ${ny * -30 * d}px`;
        c.style.rotate = `${nx * 6 * d}deg`;
      });
    }, { passive: true });
  }

  /* ── محادثة الوكيل الذكي ── */
  const chat = $('#aiChat');
  if (chat) {
    const msgs = $$('.msg', chat);
    let started = false;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const play = async () => {
      while (true) {
        msgs.forEach((m) => m.classList.remove('is-in'));
        await wait(500);
        for (const m of msgs) {
          if (m.classList.contains('msg--bot')) {
            const t = document.createElement('div');
            t.className = 'typing'; t.innerHTML = '<span><i></i><i></i><i></i></span>';
            m.before(t);
            await wait(1100);
            t.remove();
          }
          m.classList.add('is-in');
          await wait(m.classList.contains('msg--sys') ? 700 : 900);
        }
        await wait(5000);
      }
    };
    if (reduce) msgs.forEach((m) => m.classList.add('is-in'));
    else new IntersectionObserver((es, io) => {
      if (es[0].isIntersecting && !started) { started = true; play(); io.disconnect(); }
    }, { threshold: 0.35 }).observe(chat);
  }

  /* ── عارض لقطات المشاريع ── */
  const lb = $('#lightbox');
  if (lb) {
    const lbImg = $('img', lb);
    const close = () => { lb.hidden = true; lenis && lenis.start(); };
    $$('.shot').forEach((b) => b.addEventListener('click', () => {
      lbImg.src = b.dataset.full; lbImg.alt = $('img', b).alt;
      lb.hidden = false; lenis && lenis.stop();
    }));
    lb.addEventListener('click', close);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !lb.hidden) close(); });
  }

  /* ── نموذج التواصل: يُرسل الطلب إلى بريدك عبر Web3Forms (مجاني، دون إظهار بريدك) ──
     ضع هنا مفتاح الوصول (Access Key) الذي يصلك من https://web3forms.com */
  const WEB3FORMS_KEY = 'b80b0d94-e96f-4749-a0de-80c198c02d44';
  const FORM_ENDPOINT = 'https://api.web3forms.com/submit';

  const form = $('#contactForm');
  const note = $('#formNote');
  const submitBtn = $('button[type="submit"]', form);
  const submitLabel = $('span', submitBtn);
  const showNote = (msg, isError) => { note.textContent = msg; note.classList.toggle('is-error', !!isError); note.hidden = false; };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const fd = new FormData(form);
    if (fd.get('_honey')) return; // روبوت
    if (!WEB3FORMS_KEY) { showNote('نموذج التواصل غير مفعّل بعد — يرجى المحاولة لاحقاً.', true); return; }
    const payload = {
      access_key: WEB3FORMS_KEY,
      subject: `طلب مشروع جديد من ${fd.get('name')} — AMS TECH`,
      from_name: 'موقع AMS TECH',
      replyto: fd.get('email'),
      'الاسم': fd.get('name'),
      'الجوال': fd.get('phone') || '-',
      'البريد': fd.get('email'),
      'الخدمات المطلوبة': fd.getAll('type').join('، ') || 'غير محدد',
      'تفاصيل المشروع': fd.get('details') || '-',
      botcheck: '',
    };
    submitBtn.classList.add('is-loading');
    submitLabel.textContent = 'جاري الإرسال…';
    note.hidden = true;
    try {
      const res = await fetch(FORM_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success !== true) throw new Error(data.message || res.status);
      form.reset();
      showNote('✓ وصلني طلبك بنجاح — سأتواصل معك خلال ٢٤ ساعة.');
    } catch (err) {
      showNote('تعذّر الإرسال الآن. تحقق من اتصالك وحاول مرة أخرى بعد قليل.', true);
    } finally {
      submitBtn.classList.remove('is-loading');
      submitLabel.textContent = 'أرسل الطلب';
    }
  });

  /* ── شاشة التحميل ── */
  const loader = $('#loader'), bar = $('#loaderBar');
  let prog = 0;
  const fill = setInterval(() => { prog = Math.min(prog + Math.random() * 22, 92); bar.style.width = prog + '%'; }, 120);
  let introDone = false;
  const finishLoad = () => {
    if (introDone) return; introDone = true;
    clearInterval(fill); bar.style.width = '100%';
    setTimeout(() => { loader.classList.add('is-done'); intro(); }, reduce ? 0 : 350);
  };
  window.addEventListener('load', finishLoad);
  setTimeout(finishLoad, 3500); // أمان إن تأخر تحميل الخطوط/المكتبات

  /* ── حركات GSAP ── */
  function intro() {
    if (!hasGSAP || reduce) return;
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.from('.line__in', { yPercent: 115, rotate: 3, duration: 1.4, stagger: 0.12 })
      .to('.hero [data-anim]', { opacity: 1, duration: 1.2, stagger: 0.1 }, '-=1.0')
      .from('.hero [data-anim]', { y: 30, duration: 1.2, stagger: 0.1 }, '<')
      .from('.chip3d', { opacity: 0, scale: 0.7, y: 40, duration: 1.3, stagger: 0.15, ease: 'back.out(1.6)' }, '-=1.1')
      .from('.nav__inner', { y: -30, opacity: 0, duration: 1 }, 0.2)
      .from('.hero__scroll', { opacity: 0, duration: 1 }, '-=.6');
  }

  if (hasGSAP && !reduce) {
    gsap.registerPlugin(ScrollTrigger);

    const reveal = (sel, from, stagger = 0.1) => {
      const els = $$(sel).filter((el) => !el.closest('.hero'));
      gsap.set(els, from);
      ScrollTrigger.batch(els, {
        start: 'top 88%',
        once: true,
        onEnter: (b) => gsap.to(b, { opacity: 1, x: 0, y: 0, scale: 1, rotateX: 0, duration: 1.2, ease: 'expo.out', stagger, overwrite: true }),
      });
    };
    reveal('[data-anim="up"]', { y: 50 });
    reveal('[data-anim="card"]', { y: 80, rotateX: -18, scale: 0.94, transformOrigin: '50% 100%' }, 0.08);
    reveal('[data-anim="work"]', { y: 100, scale: 0.96 }, 0.12);

    // خط المنهجية يمتلئ مع التمرير
    gsap.to('#stepsFill', {
      width: '100%', ease: 'none',
      scrollTrigger: { trigger: '.steps', start: 'top 75%', end: 'bottom 55%', scrub: 0.6 },
    });

    // صور المشاريع: انزياح عمقي خفيف
    $$('.work__media .project__frame').forEach((f) => {
      gsap.fromTo(f, { yPercent: 6 }, {
        yPercent: -2, ease: 'none',
        scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });

    // عنوان الفوتر الكبير
    gsap.from('.footer__big', {
      yPercent: 40, opacity: 0, ease: 'none',
      scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'top 40%', scrub: true },
    });

    // محتوى الواجهة يتلاشى عند النزول
    gsap.to('.hero__content', {
      yPercent: -12, opacity: 0.15, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
    });

    window.addEventListener('load', () => ScrollTrigger.refresh());
  } else {
    root.classList.remove('anim-ready');
  }
})();
