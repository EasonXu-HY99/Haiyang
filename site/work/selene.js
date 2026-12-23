// Apollo landing sites, traverse distances, EVA times and sample weights from NASA NSSDCA.
const sites = [
  [11, "20 Jul 1969", "Sea of Tranquility", 0.674, 23.473, 0.25, 2.53, 21.55],
  [12, "19 Nov 1969", "Ocean of Storms", -3.013, -23.422, 1.35, 7.75, 34.35],
  [14, "05 Feb 1971", "Fra Mauro", -3.646, -17.472, 3.45, 9.38, 42.28],
  [15, "30 Jul 1971", "Hadley Rille", 26.132, 3.633, 27.9, 19.13, 77.31],
  [16, "20 Apr 1972", "Descartes", -8.973, 15.501, 27, 20.23, 95.71],
  [17, "11 Dec 1972", "Taurus–Littrow", 20.191, 30.772, 35, 22.07, 110.52],
];
const $ = (selector) => document.querySelector(selector);
const sphere = $("#sphere"),
  ctx = sphere.getContext("2d"),
  sun = $("#sun");
const texture = new Image();
const rad = Math.PI / 180;
let map,
  width,
  height,
  lon = 3,
  lat = 6,
  selected = 0,
  frame,
  moving,
  drag;
const markers = sites.map(([id], index) => {
  const pin = document.createElement("i");
  pin.dataset.id = id;
  $("#pins").append(pin);
  const button = document.createElement("button");
  button.textContent = "Apollo " + id;
  button.addEventListener("click", () => select(index));
  $(".missions").append(button);
  return { pin, button };
});

function stars() {
  const sky = $("#stars"),
    c = sky.getContext("2d");
  sky.width = sky.clientWidth;
  sky.height = sky.clientHeight;
  let seed = 374;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  c.fillStyle = "#d7e8ff";
  for (let i = 0; i < (sky.width * sky.height) / 1350; i++) {
    c.globalAlpha = random() ** 2 * 0.72;
    c.beginPath();
    c.arc(random() * sky.width, random() * sky.height, 0.28 + random() ** 3, 0, 2 * Math.PI);
    c.fill();
  }
}

// Inverse orthographic projection. Each visible pixel samples the lunar sphere
// at the same rotation as the mission pins. Render full resolution when at rest.
function draw(preview = false) {
  if (!map) return;
  const n = preview ? 320 : 900;
  if (sphere.width !== n) sphere.width = sphere.height = n;
  const image = ctx.createImageData(n, n);
  const out = image.data,
    scale = 2 / n;
  const tilt = lat * rad,
    s = Math.sin(tilt),
    c = Math.cos(tilt);
  const light = sun.valueAsNumber * rad,
    lx = Math.sin(light),
    lz = Math.cos(light);
  const u0 = (0.5 + lon / 360) * width;
  for (let i = 0; i < n; i++) {
    const y = 1 - (i + 0.5) * scale;
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * scale - 1;
      const depth = 1 - x * x - y * y;
      if (depth < 0) continue;
      const z = Math.sqrt(depth);
      const u =
        ((Math.floor(u0 + (Math.atan2(x, z * c - y * s) * width) / (2 * Math.PI)) % width) + width) % width;
      const v = Math.min(height - 1, Math.floor((0.5 - Math.asin(y * c + z * s) / Math.PI) * height));
      const offset = 4 * (v * width + u);
      const intensity = 0.08 + 1.16 * Math.sqrt(Math.max(0, lx * x + 0.21 * y + lz * z));
      const target = (i * n + j) * 4;
      const gray = (map[offset + 1] - 152) * 1.42 + 134;
      out[target] = gray * intensity;
      out[target + 1] = gray * intensity + 2;
      out[target + 2] = gray * intensity + 6;
      out[target + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  markers.forEach((m, index) => {
    const phi = sites[index][3] * rad,
      lambda = (sites[index][4] - lon) * rad;
    const x = Math.sin(lambda) * Math.cos(phi),
      z = Math.cos(lambda) * Math.cos(phi);
    const y = Math.sin(phi) * c - z * s;
    m.pin.hidden = z * c + Math.sin(phi) * s < 0;
    m.pin.style.left = (1 + x) * 50 + "%";
    m.pin.style.top = (1 - y) * 50 + "%";
    m.pin.classList.toggle("selected", index === selected);
  });
}
function moveTo(x, y) {
  cancelAnimationFrame(frame);
  const a = lon,
    b = lat,
    delta = ((((x - lon) % 360) + 540) % 360) - 180;
  const start = performance.now();
  const duration = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 540;
  function tick(time) {
    const t = duration ? Math.min(1, Math.max(0, (time - start) / duration)) : 1;
    const k = t * t * (3 - 2 * t);
    lon = a + delta * k;
    lat = b + (y - b) * k;
    draw(t < 1);
    if (t < 1) frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
}
function select(index, centre = true) {
  selected = index;
  const [id, date, site, y, x, travel, time, samples] = sites[index];
  $("#date").textContent = date;
  $("#name").textContent = "Apollo " + id;
  $("#site").textContent = site;
  $("#coords").textContent =
    Math.abs(y).toFixed(3) +
    "°" +
    (y < 0 ? "S" : "N") +
    "   /   " +
    Math.abs(x).toFixed(3) +
    "°" +
    (x < 0 ? "W" : "E");
  $("#distance").textContent = travel + " km";
  $("#hours").textContent = time + " h";
  $("#weight").textContent = samples + " kg";
  markers.forEach((m, i) => m.button.setAttribute("aria-pressed", i === selected));
  if (centre) moveTo(x, y);
}
function changeView(x, y) {
  cancelAnimationFrame(frame);
  lon = x;
  lat = Math.max(-90, Math.min(90, y));
  frame = requestAnimationFrame(() => draw(true));
  clearTimeout(moving);
  moving = setTimeout(() => draw(), 135);
}
sphere.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  cancelAnimationFrame(frame);
  sphere.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, y: e.clientY, lat, lon, moved: false };
};
sphere.onpointermove = (e) => {
  if (!e.isPrimary || !drag) return;
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  if (!drag.moved && Math.hypot(dx, dy) < 4) return;
  drag.moved = true;
  const factor = 145 / sphere.getBoundingClientRect().width;
  changeView(drag.lon - dx * factor, drag.lat + dy * factor);
};
sphere.onpointerup = (e) => {
  if (!e.isPrimary || !drag) return;
  if (!drag.moved) {
    let best = -1,
      limit = 21;
    markers.forEach(({ pin }, i) => {
      if (pin.hidden) return;
      const box = pin.getBoundingClientRect();
      const d = Math.hypot(e.clientX - box.x - box.width / 2, e.clientY - box.y - box.height / 2);
      if (d < limit) {
        limit = d;
        best = i;
      }
    });
    if (best !== -1) select(best);
    else draw();
  }
  drag = null;
};
sphere.onlostpointercapture = () => {
  drag = null;
};
sphere.onkeydown = (e) => {
  const step = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[e.key];
  if (step) {
    e.preventDefault();
    changeView(lon + step[0], lat + step[1]);
  }
};
sun.oninput = () => changeView(lon, lat);
function zoom(value) {
  $(".viewer").classList.toggle("enlarged", value);
  $("#zoom").setAttribute("aria-pressed", value);
  $("#zoom").setAttribute("aria-label", value ? "Return to full Moon view" : "Enlarge Moon");
}
$("#zoom").onclick = () => zoom(!$(".viewer").classList.contains("enlarged"));
$("#reset").onclick = () => {
  sun.value = -28;
  zoom(false);
  moveTo(3, 6);
};
texture.onload = () => {
  const source = document.createElement("canvas");
  width = source.width = texture.naturalWidth;
  height = source.height = texture.naturalHeight;
  const original = source.getContext("2d");
  original.drawImage(texture, 0, 0);
  map = original.getImageData(0, 0, width, height).data;
  draw();
};
texture.src = "lroc_color_2k.jpg";
select(0, false);
new ResizeObserver(stars).observe($("main"));
