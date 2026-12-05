// 蓝紫霓虹粒子背景
(function () {
  const canvas = document.getElementById("bgCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  let W = 0, H = 0;
  let particles = [];
  const mouse = { x: null, y: null, radius: 155 };

  const COLORS = [
    { dot: "rgba(150, 180, 255, 0.95)", glow: "rgba(90, 130, 255, 1)" },
    { dot: "rgba(180, 150, 255, 0.95)", glow: "rgba(140, 90, 255, 1)" },
    { dot: "rgba(130, 220, 255, 0.95)", glow: "rgba(0, 190, 255, 1)" }
  ];

  function getCount() {
    const area = window.innerWidth * window.innerHeight;
    return Math.min(150, Math.max(55, Math.floor(area / 11000)));
  }

  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
    init();
  }

  function init() {
    particles = [];
    const count = getCount();
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        r: Math.random() * 1.9 + 1.2,
        c: COLORS[Math.floor(Math.random() * COLORS.length)],
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  let t = 0;

  function draw() {
    ctx.clearRect(0, 0, W, H);
    t += 0.01;

    // 粒子间连线
    for (let i = 0; i < particles.length; i++) {
      const p1 = particles[i];
      for (let j = i + 1; j < particles.length; j++) {
        const p2 = particles[j];
        const dx = p1.x - p2.x;
        const dy = p1.y - p2.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 135) {
          const alpha = (1 - dist / 135) * 0.55;
          const grad = ctx.createLinearGradient(p1.x, p1.y, p2.x, p2.y);
          grad.addColorStop(0, "rgba(100, 140, 255, " + alpha + ")");
          grad.addColorStop(1, "rgba(160, 100, 255, " + alpha + ")");
          ctx.strokeStyle = grad;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
      }

      // 鼠标吸附
      if (mouse.x !== null) {
        const mdx = p1.x - mouse.x;
        const mdy = p1.y - mouse.y;
        const mdist = Math.sqrt(mdx * mdx + mdy * mdy);
        if (mdist < mouse.radius) {
          const alpha = (1 - mdist / mouse.radius) * 0.7;
          ctx.strokeStyle = "rgba(170, 200, 255, " + alpha + ")";
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }
      }
    }

    // 粒子本体（带呼吸霓虹）
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const breath = 0.75 + Math.sin(t * 2 + p.phase) * 0.25;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.c.dot;
      ctx.shadowBlur = 14 * breath;
      ctx.shadowColor = p.c.glow;
      ctx.fill();
      ctx.shadowBlur = 0;

      p.x += p.vx;
      p.y += p.vy;

      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;
    }

    requestAnimationFrame(draw);
  }

  window.addEventListener("resize", resize);
  window.addEventListener("mousemove", function (e) {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });
  window.addEventListener("mouseleave", function () {
    mouse.x = null;
    mouse.y = null;
  });

  resize();
  draw();
})();
