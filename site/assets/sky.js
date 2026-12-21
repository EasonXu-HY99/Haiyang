// Sky behind the portfolio and the margins of the journal. Build the texture
// once per viewport. Only the small glints and the separator traces animate.
(() => {
  const sky = document.createElement("div");
  sky.className = "deep-sky";
  sky.setAttribute("aria-hidden", "true");
  const stars = document.createElement("canvas");
  const ink = stars.getContext("2d");
  if (!ink) return;
  sky.append(stars);
  document.body.prepend(sky);

  function paint() {
    const w = sky.clientWidth,
      h = sky.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(devicePixelRatio, 2, Math.sqrt(4500000 / (w * h)));
    stars.width = w * scale;
    stars.height = h * scale;
    ink.setTransform(scale, 0, 0, scale, 0, 0);
    let seed = 22021;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const table = Float32Array.from({ length: 65536 }, random);
    const smooth = (v) => v * v * (3 - 2 * v);
    const mix = (a, b, t) => a + (b - a) * t;
    const noise = (x, y) => {
      const i = Math.floor(x),
        j = Math.floor(y);
      const k = i + j * 256;
      const a = smooth(x - i),
        b = smooth(y - j);
      return mix(mix(table[k], table[k + 1], a), mix(table[k + 256], table[k + 257], a), b);
    };
    // Low-resolution dust clouds follow two curved arms, leaving the reading column clear.
    const dust = document.createElement("canvas");
    const dw = (dust.width = Math.min(512, Math.ceil(w / 3)));
    const dh = (dust.height = Math.min(360, Math.ceil(h / 3)));
    const brush = dust.getContext("2d");
    const pixels = brush.createImageData(dw, dh);
    const ridge = (x) => 0.79 - x * 0.64 + 0.105 * Math.sin(6 * x + 0.18);
    for (let y = 0; y < dh; y++) {
      for (let x = 0; x < dw; x++) {
        const u = x / dw,
          v = y / dh,
          k = (y * dw + x) * 4;
        const warp = noise(5 * u, 6 * v);
        const a = u * 7 + warp,
          b = v * 6 + warp;
        const texture =
          0.46 * noise(a, b) +
          0.28 * noise(a * 2, b * 2) +
          0.16 * noise(a * 5, b * 5) +
          0.1 * noise(a * 12, b * 12);
        const d = v - ridge(u) + (warp - 0.5) * 0.28;
        const arm = Math.exp(-d * d * 17);
        const light = (0.18 + 0.82 * Math.pow(Math.abs(2 * u - 1), 1.4)) * (0.16 + arm) * texture ** 2;
        pixels.data[k] = 2 + light * (20 + u * 53);
        pixels.data[k + 1] = 5 + light * (87 - u * 20);
        pixels.data[k + 2] = 11 + light * 177;
        pixels.data[k + 3] = 255;
      }
    }
    brush.putImageData(pixels, 0, 0);
    ink.drawImage(dust, 0, 0, w, h);
    const count = Math.round((w * h) / 600);
    for (let i = 0; i < count; i++) {
      const u = random(),
        x = w * u;
      const y = h * (i < count * 0.28 ? ridge(u) + (random() + random() - 1) * 0.29 : random());
      const intensity = random() ** 5;
      const size = 0.29 + intensity * 0.85;
      ink.globalAlpha = (0.23 + random() * 0.51) * (0.58 + 0.42 * Math.abs(u * 2 - 1));
      ink.fillStyle = i % 12 === 0 ? "#ffe3bf" : i % 3 === 0 ? "#7bbaff" : "#e6f3ff";
      ink.beginPath();
      ink.arc(x, y, size, 0, Math.PI * 2);
      ink.fill();
      if (intensity < 0.965 || (u > 0.31 && u < 0.78)) continue;
      const halo = ink.createRadialGradient(x, y, 0, x, y, 14);
      halo.addColorStop(0, "#ffffff");
      halo.addColorStop(0.2, "#70caff91");
      halo.addColorStop(1, "#147aff00");
      ink.fillStyle = halo;
      ink.fillRect(x - 14, y - 14, 28, 28);
      ink.fillStyle = "#b3dcff";
      ink.fillRect(x - 0.35, y - 5, 0.7, 10);
      ink.fillRect(x - 5, y - 0.35, 10, 0.7);
    }
    ink.globalAlpha = 1;
  }
  new ResizeObserver(paint).observe(sky);
  for (let i = 0; i < 22; i++) {
    const spark = document.createElement("i");
    spark.style.left = ((i * 37.18) % 100) + "%";
    spark.style.top = ((i * 67.4 + 11) % 100) + "%";
    spark.style.animationDelay = -(i * 1.43) + "s";
    sky.append(spark);
  }

  // The heartbeat travels along a single thin section divider.
  for (const section of document.querySelectorAll(".experience-section,.education-section,.contact-section")) {
    const ns = "http://www.w3.org/2000/svg";
    const trace = document.createElementNS(ns, "svg");
    trace.setAttribute("aria-hidden", "true");
    trace.setAttribute("viewBox", "0 0 580 72");
    trace.setAttribute("class", "heartbeat");
    const path = document.createElementNS(ns, "path");
    path.setAttribute(
      "d",
      "M0 36H195 Q201 36 205 31 T215 36H231L238 44 248 8 258 59 267 31 274 36H293Q300 36 305 29T320 36H580",
    );
    path.setAttribute("pathLength", "100");
    trace.append(path, path.cloneNode());
    section.prepend(trace);
  }
})();
