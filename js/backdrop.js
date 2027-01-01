/**
 * AKBABA DEPO - HAREKETLİ ARKA PLAN ("süzülen koliler")
 * Dosya: js/backdrop.js
 *
 * Panelin kâğıt zemininde, ince çizgiyle çizilmiş küçük koliler yavaşça
 * yukarı süzülür ve hafifçe döner. Uzaktaki koliler küçük, soluk ve
 * yavaştır; fare hareket edince yakındakiler biraz daha fazla kayar
 * (derinlik / parallax).
 *
 * - Tek <canvas>, tek requestAnimationFrame döngüsü; DOM öğesi üretilmez.
 * - Sekme arka plandayken durur (pil ve işlemci dostu).
 * - "Hareketi azalt" açıksa koliler tek kare olarak, hareketsiz çizilir.
 *
 * Kullanım: Backdrop.start() → uygulama iskeleti açılınca
 *           Backdrop.stop()  → giriş/kayıt gibi tam ekran sayfalarda
 */

const Backdrop = (() => {
  const INK = '27, 23, 20';
  const RED = '200, 54, 43';
  const LAMP = '217, 149, 47';

  let canvas = null;
  let ctx = null;
  let boxes = [];
  let raf = 0;
  let running = false;
  let last = 0;
  let w = 0;
  let h = 0;
  let dpr = 1;

  // Fare parallax'ı: hedef ve yumuşatılmış değer (-1 … 1)
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };

  const rand = (a, b) => a + Math.random() * (b - a);
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** Tek bir koli: derinlik (z) büyüklüğü, opaklığı ve hızı belirler */
  function makeBox(anywhere) {
    const z = Math.pow(Math.random(), 1.6) * 0.75 + 0.25;   // çoğu uzakta, azı yakında
    const roll = Math.random();
    return {
      z,
      size: 9 + z * 34,
      x: rand(-40, w + 40),
      y: anywhere ? rand(-40, h + 40) : h + rand(20, 120),
      rot: rand(0, Math.PI * 2),
      vr: rand(-0.12, 0.12) * (0.4 + z),                   // rad/s
      vx: rand(-4, 4) * z,                                 // px/s
      vy: -(5 + z * 16),                                   // yukarı süzülme
      sway: rand(0, Math.PI * 2),
      kind: roll < 0.45 ? 'crate' : roll < 0.75 ? 'plain' : roll < 0.9 ? 'tape' : 'dash',
      color: roll > 0.93 ? RED : roll > 0.86 ? LAMP : INK,
      alpha: 0.05 + z * 0.11
    };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Ekran alanına göre koli sayısı (küçük ekranda daha az)
    const target = Math.max(14, Math.min(56, Math.round((w * h) / 26000)));
    while (boxes.length < target) boxes.push(makeBox(true));
    boxes.length = target;
    if (!running) draw();
  }

  /** Yuvarlatılmış kare yolu (merkez 0,0) */
  function roundRect(s, r) {
    const hs = s / 2;
    ctx.beginPath();
    ctx.moveTo(-hs + r, -hs);
    ctx.arcTo(hs, -hs, hs, hs, r);
    ctx.arcTo(hs, hs, -hs, hs, r);
    ctx.arcTo(-hs, hs, -hs, -hs, r);
    ctx.arcTo(-hs, -hs, hs, -hs, r);
    ctx.closePath();
  }

  function drawBox(b) {
    const s = b.size;
    const px = pointer.sx * 18 * b.z;
    const py = pointer.sy * 12 * b.z;
    ctx.save();
    ctx.translate(b.x + px, b.y + py);
    ctx.rotate(b.rot);
    ctx.lineWidth = 0.9 + b.z * 0.7;
    ctx.strokeStyle = `rgba(${b.color}, ${b.alpha})`;
    ctx.setLineDash(b.kind === 'dash' ? [3, 4] : []);
    roundRect(s, s * 0.16);
    ctx.stroke();
    ctx.setLineDash([]);

    const hs = s / 2;
    if (b.kind === 'crate') {
      // Koli bandı: ortadan dikey şerit + kapak çizgisi
      ctx.beginPath();
      ctx.moveTo(-s * 0.08, -hs); ctx.lineTo(-s * 0.08, hs);
      ctx.moveTo(s * 0.08, -hs); ctx.lineTo(s * 0.08, hs);
      ctx.moveTo(-hs, -hs + s * 0.3); ctx.lineTo(-s * 0.08, -hs + s * 0.3);
      ctx.moveTo(s * 0.08, -hs + s * 0.3); ctx.lineTo(hs, -hs + s * 0.3);
      ctx.stroke();
    } else if (b.kind === 'tape') {
      // Çapraz bantlı kasa
      ctx.beginPath();
      ctx.moveTo(-hs * 0.7, -hs * 0.7); ctx.lineTo(hs * 0.7, hs * 0.7);
      ctx.moveTo(hs * 0.7, -hs * 0.7); ctx.lineTo(-hs * 0.7, hs * 0.7);
      ctx.stroke();
    }
    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    for (const b of boxes) drawBox(b);
  }

  function step(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - (last || now)) / 1000);   // sekme dönüşünde sıçrama olmasın
    last = now;

    // Fare parallax'ı kritik sönümlü yumuşatma (frame hızından bağımsız)
    const k = 1 - Math.exp(-dt * 3);
    pointer.sx += (pointer.x - pointer.sx) * k;
    pointer.sy += (pointer.y - pointer.sy) * k;

    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      b.sway += dt * 0.6;
      b.x += (b.vx + Math.sin(b.sway) * 3 * b.z) * dt;
      b.y += b.vy * dt;
      b.rot += b.vr * dt;
      if (b.y < -60 || b.x < -80 || b.x > w + 80) boxes[i] = makeBox(false);
    }
    draw();
    raf = requestAnimationFrame(step);
  }

  function play() {
    if (running || reduced() || document.hidden || !canvas) return;
    running = true;
    last = 0;
    raf = requestAnimationFrame(step);
  }

  function pause() {
    running = false;
    cancelAnimationFrame(raf);
  }

  function onPointer(e) {
    if (e.pointerType !== 'mouse') return;
    pointer.x = (e.clientX / w) * 2 - 1;
    pointer.y = (e.clientY / h) * 2 - 1;
  }

  function onVisibility() {
    if (document.hidden) pause(); else play();
  }

  function start() {
    if (canvas) return;
    canvas = document.createElement('canvas');
    canvas.className = 'backdrop';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);
    ctx = canvas.getContext('2d');
    boxes = [];
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointer, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    play();
  }

  function stop() {
    if (!canvas) return;
    pause();
    window.removeEventListener('resize', resize);
    window.removeEventListener('pointermove', onPointer);
    document.removeEventListener('visibilitychange', onVisibility);
    canvas.remove();
    canvas = null;
    ctx = null;
  }

  return { start, stop };
})();
