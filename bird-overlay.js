window.homeBirdReady = (async () => {
  const stage = document.getElementById("keyhole");
  if (!stage) return;

  // The ledge in snow.mjs and the doors share the 1920 × 1080 artwork.
  // Register the sole in the last pose, not the corner of the sprite.
  const perchX = 771, perchY = 633;
  const width = 384, height = 216, soleX = 195, soleY = 165, bodyY = 87;
  const scale = 0.54; // 10.8% of the artwork width
  const canvas = document.createElement("canvas");
  canvas.id = "home-bird";
  canvas.width = width;
  canvas.height = height;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:auto;height:auto;pointer-events:none;z-index:2";
  canvas.style.width = 100 * width * scale / 1920 + "%";
  canvas.style.left = 100 * (perchX - soleX * scale) / 1920 + "%";
  canvas.style.top = 100 * (perchY - soleY * scale) / 1080 + "%";
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = getComputedStyle(document.getElementById("camera")).color;
  // Split the lower leg and the whole foot off the landing pose. Snow can
  // then cover them to its actual depth, with the tapering tail in front.
  const toes = canvas.cloneNode(false);
  toes.id = "bird-toes";
  toes.style.zIndex = "0";
  const under = toes.getContext("2d");
  const lowerLeg = new Path2D("M188 117 H222 V173 H171 V153 L180 140 L188 129 Z");
  const sheet = new Image();
  sheet.src = "bird-sheet.png";
  try {
    await sheet.decode();
  } catch (error) {
    console.error("Bird animation could not load", error);
    return;
  }

  // Sheet rows 1–6 are already cut off at the left edge of the PNGs.
  // Rows 7–12 have the same wing phases with the entire silhouette intact.
  // Each tuple is [tucked foot x, body y, original scale] in rows 7–13.
  const flight = [
    [72, 72, .853], [89, 71, .872], [105, 72, .891], [121, 76, .908],
    [135, 82, .925], [146, 86, .940], [155, 87, .954]
  ];
  const footX = [165, 175, 185, 192]; // extending, rows 14–17
  let shown = 0;
  function draw(frame) {
    if (shown === frame) return;
    shown = frame;
    const row = frame <= 6 ? frame + 6 : frame;
    let dx, dy = 0, size = 1;
    if (row <= 13) {
      // Cancel the baked-in travel before applying the single flight path.
      const [x, y, originalSize] = flight[row - 7];
      size = (.78 + .174 * (frame - 1) / 12) / originalSize;
      dx = soleX - x * size;
      dy = bodyY - y * size;
    } else {
      // Keep the feet over the same spot as the body pitches up and settles.
      dx = soleX - (footX[row - 14] ?? soleX);
    }
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(sheet, 0, (row - 1) * height, width, height,
      dx, dy, width * size, height * size);
    // Tint the entire silhouette before separating the feet beneath the snow.
    ctx.globalCompositeOperation = "source-in";
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = "source-over";
    if (row >= 16) {
      // Overlap a few pixels inside the opaque body so scaled canvases
      // cannot leave a hairline across the leg when the snow is swept.
      under.clearRect(170, 113, 54, 62);
      under.save();
      under.beginPath();
      under.rect(185, 113, 38, 62);
      under.rect(171, 137, 52, 38);
      under.clip();
      under.drawImage(canvas, 170, 113, 54, 62, 170, 113, 54, 62);
      under.restore();
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.fill(lowerLeg);
      ctx.restore();
    }
  }

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const flightMs = 1200, landingStepMs = 83;
  const approachY = perchY + (bodyY - soleY) * scale;
  let previous, elapsed = 0;
  function play(now) {
    if (document.body.dataset.panel === 'about') return;
    if (reduced.matches || !document.body.classList.contains("is-entry")) {
      canvas.style.transform = "";
      draw(28);
      return;
    }
    // Do not skip the approach or touchdown after a slow initial paint.
    elapsed += Math.min(80, now - (previous ?? now));
    previous = now;
    if (elapsed < flightMs) {
      const t = elapsed / flightMs;
      const remaining = (1 - t) ** 2 * (1 + t);
      // Start a quarter of the viewport up from the bottom. Begin the
      // climb as the body crosses the left edge, then ease down to the ledge.
      const bounds = stage.getBoundingClientRect();
      const unit = bounds.height / 1080 || 1;
      const endX = bounds.left + perchX * unit;
      const endY = bounds.top + approachY * unit;
      const dx = -(endX + 72 * unit) * remaining;
      const u = endX > 0 ? Math.max(0, 1 + dx / endX) : 1 - remaining;
      const rise = u * u * (3 - 2 * u);
      const arc = 300 * unit * u * u * (1 - u);
      const dy = (innerHeight * 0.75 - endY) * (1 - rise) - arc;
      canvas.style.transform = `translate(${100 * dx / (width * scale * unit)}%, ${100 * dy / (height * scale * unit)}%)`;
      draw(1 + Math.floor(12 * t));
    } else {
      // Arrive in pose 13, still tucked. Only then play the landing.
      if (shown < 13) canvas.style.transform = "";
      draw(Math.min(28, 13 + Math.floor((elapsed - flightMs) / landingStepMs)));
    }
    if (shown < 28) requestAnimationFrame(play);
  }
  window.aboutBirdFrame = frame => {
    elapsed = flightMs + 15 * landingStepMs;
    canvas.style.transform = '';
    draw(frame);
  };
  stage.prepend(toes);
  stage.appendChild(canvas);
  document.addEventListener("home-ready", () => requestAnimationFrame(play), {once:true});
})();
