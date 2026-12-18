/**
 * AKBABA DEPO - HAREKET (MOTION) MOTORU
 * Dosya: js/motion.js — Saf JavaScript, kütüphane yok.
 *
 * Neden yay (spring)? Sabit süreli CSS animasyonu yarıda yakalanıp ters
 * çevrilemez. Yay ise her zaman "şu anki" değerden ve hızdan devam eder:
 * kullanıcı paneli kapanırken tekrar açarsa hareket kesilmeden döner.
 *
 * Parametreler (Apple'ın tasarımcı dostu ikilisi):
 *   response → hedefe ne kadar çabuk varılır (saniye, "süre" değildir)
 *   damping  → 1 = sekmeden yumuşak durur, 1'den küçük = hafif sekme
 */

const Motion = (() => {
  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  function prefersReducedMotion() {
    return reduceQuery.matches;
  }

  /**
   * Yay oluştur.
   * const s = Motion.spring(0, { response: 0.35, damping: 1 }, (x, v) => el.style.transform = ...);
   * s.set(100)                     → hedefe yay ile git (kesintisiz yeniden hedefleme)
   * s.set(100, { velocity: 800 })  → parmağın bırakma hızını devral (px/sn)
   * s.jump(0)                      → animasyonsuz anında yerleştir
   */
  function spring(initial, options = {}, onUpdate = () => {}) {
    let value = initial;
    let velocity = 0;
    let target = initial;
    let response = options.response ?? 0.4;
    let damping = options.damping ?? 1;
    const restDelta = options.restDelta ?? 0.01;
    let frame = null;
    let lastTime = 0;
    let waiters = [];

    function settle() {
      frame = null;
      const done = waiters;
      waiters = [];
      done.forEach(resolve => resolve());
    }

    function step(now) {
      const dt = Math.min((now - lastTime) / 1000, 1 / 30); // sekme değişiminde zıplamayı önle
      lastTime = now;

      const stiffness = Math.pow((2 * Math.PI) / response, 2);
      const friction = (4 * Math.PI * damping) / response;
      const subSteps = 4; // küçük adımlarla kararlı fizik
      const h = dt / subSteps;
      for (let i = 0; i < subSteps; i++) {
        const accel = -stiffness * (value - target) - friction * velocity;
        velocity += accel * h;
        value += velocity * h;
      }

      if (Math.abs(value - target) < restDelta && Math.abs(velocity) < restDelta * 10) {
        value = target;
        velocity = 0;
        onUpdate(value, 0);
        settle();
        return;
      }
      onUpdate(value, velocity);
      frame = requestAnimationFrame(step);
    }

    return {
      set(next, opts = {}) {
        target = next;
        if (opts.velocity !== undefined) velocity = opts.velocity;
        if (opts.response) response = opts.response;
        if (opts.damping) damping = opts.damping;

        // Azaltılmış hareket: yay yerine anında yerleş (çağıran isterse opaklık geçişi ekler)
        if (prefersReducedMotion()) {
          this.jump(next);
          return Promise.resolve();
        }
        const promise = new Promise(resolve => waiters.push(resolve));
        if (!frame) {
          lastTime = performance.now();
          frame = requestAnimationFrame(step);
        }
        return promise;
      },
      jump(next) {
        if (frame) cancelAnimationFrame(frame);
        value = target = next;
        velocity = 0;
        onUpdate(value, 0);
        settle();
      },
      get value() { return value; },
      get velocity() { return velocity; },
      get target() { return target; },
      get moving() { return frame !== null; }
    };
  }

  /**
   * Momentum tahmini: parmak bırakıldığında elemanın "gideceği" yer.
   * Apple'ın kaydırma yavaşlaması ile aynı üstel formül.
   */
  function project(velocity, decelerationRate = 0.998) {
    return (velocity / 1000) * decelerationRate / (1 - decelerationRate);
  }

  /** Sınırın ötesinde artan direnç (lastik bant etkisi) */
  function rubberband(overshoot, dimension, constant = 0.55) {
    return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
  }

  /** Son birkaç pointermove olayından hız (px/sn) hesaplayan izleyici */
  function velocityTracker() {
    let samples = [];
    return {
      add(x, t = performance.now()) {
        samples.push({ x, t });
        samples = samples.filter(s => t - s.t < 100);
      },
      velocity() {
        if (samples.length < 2) return 0;
        const first = samples[0];
        const last = samples[samples.length - 1];
        const dt = (last.t - first.t) / 1000;
        return dt > 0 ? (last.x - first.x) / dt : 0;
      },
      reset() { samples = []; }
    };
  }

  /**
   * Giriş animasyonu: eleman hafifçe yukarı süzülerek belirir.
   * Azaltılmış harekette yalnızca kısa bir opaklık geçişi yapılır.
   */
  function enter(el, { delay = 0, distance = 12, response = 0.45 } = {}) {
    if (!el) return;
    if (prefersReducedMotion()) {
      el.style.opacity = '0';
      el.style.transition = 'opacity 180ms ease';
      requestAnimationFrame(() => { el.style.opacity = '1'; });
      return;
    }
    el.style.opacity = '0';
    el.style.transform = `translateY(${distance}px)`;
    const s = spring(0, { response, damping: 1, restDelta: 0.001 }, p => {
      el.style.opacity = String(Math.min(1, p * 1.4));
      el.style.transform = p >= 1 ? '' : `translateY(${(1 - p) * distance}px)`;
    });
    setTimeout(() => s.set(1), delay);
  }

  /** Bir grup elemanı sırayla (kademeli) içeri al */
  function stagger(elements, { step = 40, max = 10 } = {}) {
    Array.from(elements).forEach((el, i) => enter(el, { delay: Math.min(i, max) * step }));
  }

  return { spring, project, rubberband, velocityTracker, enter, stagger, prefersReducedMotion };
})();
