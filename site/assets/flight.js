// A fleet of four original interceptors. The geometry and lit poses are shared.
// Model axes: nose +X, starboard +Y, dorsal +Z.
(() => {
  const fleet = document.createElement("div");
  fleet.className = "fleet";
  fleet.setAttribute("aria-hidden", "true");
  const surface = (w, h) => {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    return canvas;
  };
  if (!surface(1, 1).getContext("2d")) return;

  const { sin, cos, PI, random } = Math;
  const shell = 0xc2cee0,
    edge = 0xf2f9ff,
    steel = 0x697f9d,
    iron = 0x354969;
  const carbon = 0x152238,
    gap = 0x080e1a,
    cobalt = 0x1961ad,
    copper = 0xe38c35;
  const glass = 0x08719c,
    light = 0x84f4ff;
  const triangles = [];
  function panel(color, ...points) {
    for (let i = 2; i < points.length; i++) triangles.push([color, points[0], points[i - 1], points[i]]);
  }
  // Join tapered rings. The flat top facets accept separate, raised armor plates.
  function loft(y, color, rings, sides = 8) {
    let last;
    for (const [x, width, height, z] of rings) {
      const ring = Array.from({ length: sides }, (_, i) => {
        const a = ((i - 0.5) * 2 * PI) / sides;
        return [x, y + width * sin(a), z + height * cos(a)];
      });
      if (!last) panel(color, ...ring);
      else
        for (let i = 0; i < sides; i++) {
          const j = (i + 1) % sides;
          panel(color, last[i], last[j], ring[j], ring[i]);
        }
      last = ring;
    }
    panel(color, ...last);
  }
  function shaft(y, z, x, end, r, color) {
    loft(y, color, [
      [x, r, r, z],
      [end, r, r, z],
    ]);
  }

  // Central keel, dorsal spine, split nose, canopy and its metal rim.
  loft(0, iron, [
    [-76, 9, 8, 0],
    [-51, 18, 13, 1],
    [-8, 21, 14, 1],
    [34, 14, 10, 1],
    [105, 1, 2, -3],
  ]);
  loft(0, shell, [
    [29, 14, 10, 1],
    [54, 11, 9, 0],
    [85, 6, 5, -2],
    [112, 1, 1, -3],
  ]);
  loft(0, carbon, [
    [-67, 8, 6, 11],
    [-16, 15, 8, 12],
    [24, 12, 7, 10],
    [60, 4, 2, 7],
  ]);
  loft(0, steel, [
    [-64, 6, 3, 15],
    [-42, 8, 5, 17],
    [-15, 8, 5, 16],
    [-6, 6, 2, 15],
  ]);
  for (let x = -51; x < -17; x += 5) shaft(0, 21, x, x + 2, 3, carbon);
  loft(0, edge, [
    [-18, 10, 4, 16],
    [-8, 12, 10, 15],
    [13, 11, 8, 14],
    [45, 5, 3, 10],
  ]);
  loft(0, gap, [
    [-12, 10, 7, 18],
    [-3, 11, 10, 17],
    [20, 10, 7, 15],
    [48, 3, 2, 10],
  ]);
  loft(0, glass, [
    [-8, 9, 7, 19],
    [0, 10, 10, 18],
    [16, 9, 8, 16],
    [43, 3, 2, 12],
  ]);
  loft(0, iron, [
    [1, 10.6, 10.3, 18],
    [3, 10.6, 10.3, 18],
  ]);
  panel(light, [6, -3, 27], [17, -3, 23.4], [34, -2, 16], [15, -2, 24.4]);
  loft(0, iron, [
    [47, 4, 2, 9],
    [64, 3, 2, 7],
    [99, 0.4, 0.6, 0],
  ]);
  shaft(0, -3, 102, 119, 0.9, steel);

  for (const side of [-1, 1]) {
    const v = (x, y, z) => [x, y * side, z];
    function plate(color, ...coords) {
      panel(color, ...coords.map((p) => v(...p)));
    }
    // Stepped leading edge, recessed hinge, separate outer wing and trailing blades.
    plate(iron, [42, 10, 1], [-41, 85, -5], [-75, 87, -6], [-55, 47, -3], [-68, 10, 1]);
    plate(steel, [42, 10, 1], [-41, 85, -5], [-44, 81, -2], [17, 20, 5]);
    plate(shell, [18, 29, 5], [-41, 85, -4], [-61, 86, -4], [-28, 47, 5]);
    plate(edge, [18, 29, 5], [-41, 85, -4], [-46, 85, -3], [-3, 43, 5]);
    plate(cobalt, [0, 48, 3], [-31, 76, -0.8], [-46, 76, -0.4], [-34, 62, 2]);
    plate(copper, [-29, 74, 0], [-32, 77, 0], [-48, 77, 0], [-45, 74, 0.5]);
    plate(carbon, [-16, 50, 4], [-54, 84, -1], [-63, 84, -1], [-39, 53, 5]);
    plate(shell, [-32, 51, 4], [-50, 77, 0.5], [-54, 77, 0.5], [-42, 52, 5]);
    plate(steel, [-24, 37, 6], [-58, 77, -1], [-79, 77, -3], [-55, 37, 5]);
    plate(carbon, [-41, 45, 6], [-59, 70, 1], [-73, 69, 0], [-62, 44, 5]);
    plate(shell, [-47, 46, 7], [-53, 57, 5], [-71, 58, 3], [-64, 45, 4]);
    for (let i = 0; i < 4; i++) {
      const y = 49 + i * 5;
      plate(
        iron,
        [-21 - i * 4, y, 6 - i],
        [-23 - i * 4, y + 2, 6 - i],
        [-38 - i * 3, y + 2, 6 - i],
        [-37 - i * 3, y, 6 - i],
      );
    }
    loft(side * 84, iron, [
      [-82, 2, 2, -4],
      [-68, 5, 4, -3],
      [-40, 4, 3, -3],
      [-9, 0.6, 0.5, -3],
    ]);
    shaft(side * 84, -3, -18, -3, 0.8, edge);
    shaft(side * 84, -3, -84, -76, 2.7, light);
    shaft(side * 84, 0.6, -65, -45, 1.2, light);
    // Wing roots and exposed piston pairs in the gap between hull and engine.
    loft(side * 21, carbon, [
      [-70, 10, 8, 1],
      [-44, 13, 10, 2],
      [1, 14, 12, 1],
      [46, 3, 3, 0],
    ]);
    for (const y of [16, 21, 41]) {
      shaft(side * y, 11, -60, -9, 2.25, steel);
      shaft(side * y, 11, -44, -30, 3, carbon);
      shaft(side * y, 11, -50, -46, 2.8, copper);
    }
    // Twin turbines. Bright annular throats sit inside dark nested collars.
    const y = 32 * side;
    loft(
      y,
      carbon,
      [
        [-85, 11, 11, 2],
        [-69, 14, 14, 2],
        [-28, 15, 14, 2],
        [10, 13, 11, 2],
        [38, 6, 5, 1],
      ],
      12,
    );
    for (const [x, r, color] of [
      [-91, 9, light],
      [-89, 11, iron],
      [-84, 12, steel],
      [-79, 12.6, carbon],
      [-74, 14, copper],
      [-71, 14.5, iron],
      [-66, 14.7, steel],
    ]) {
      loft(
        y,
        color,
        [
          [x, r, r, 2],
          [x + 2, r + 0.6, r + 0.6, 2],
          [x + 5, r, r, 2],
        ],
        12,
      );
    }
    for (let i = 0; i < 12; i++) {
      const a = (PI * i) / 6;
      shaft(y + cos(a) * 13, 2 + sin(a) * 13, -81, -66, 1, i % 2 ? steel : carbon);
    }
    // Raised shoulder shells, stepped air intakes and articulated forward forks.
    loft(y, shell, [
      [-62, 14, 13, 3],
      [-55, 16, 15, 3],
      [-32, 16, 16, 4],
      [-27, 12, 11, 4],
    ]);
    loft(y, iron, [
      [-30, 14, 13, 3],
      [-7, 14, 14, 3],
      [6, 12, 12, 4],
    ]);
    for (let x = -25; x < -6; x += 5) shaft(y, 16, x, x + 2.8, 3, steel);
    loft(y, shell, [
      [-7, 14, 14, 4],
      [5, 15, 15, 4],
      [21, 13, 12, 3],
      [43, 6, 6, 1],
    ]);
    loft(y, carbon, [
      [18, 11, 9, 3],
      [34, 9, 7, 3],
      [60, 5, 4, 1],
      [76, 0.8, 1, -2],
    ]);
    loft(y, steel, [
      [26, 7, 6, 6],
      [48, 5, 5, 4],
      [72, 1, 1, 0],
    ]);
    shaft(y, 10, 28, 47, 1.3, light);
    plate(cobalt, [-6, 26, 17], [6, 26, 18], [29, 29, 13], [19, 35, 15], [-6, 36, 17.5]);
    plate(edge, [1, 26, 19], [11, 26, 18], [29, 29, 13], [4, 30, 19]);
    plate(copper, [9, 36, 18], [14, 36, 17], [17, 43, 11], [12, 44, 12]);
    plate(shell, [38, 11, 7], [84, 6, 0], [66, 13, 0], [15, 20, 11], [-9, 17, 15]);
    plate(cobalt, [23, 14, 12], [68, 9, 4], [50, 13, 7], [23, 17, 11]);
    plate(light, [-43, 44, 12], [-53, 45, 11], [-51, 47, 8], [-40, 46, 9]);
    // Canted, double-skin stabilizers and narrow luminous tips.
    const root = [-7, 34, 14],
      tip = [-68, 54, 42],
      rear = [-88, 55, 42];
    plate(iron, root, tip, rear, [-64, 34, 12]);
    plate(steel, root, tip, [-65, 48, 38], [-48, 29, 12]);
    plate(shell, root, tip, [-77, 54, 42], [-49, 39, 20]);
    plate(cobalt, [-38, 45, 29], tip, rear, [-67, 45, 29]);
    plate(edge, root, tip, [-66, 55, 42], [-17, 37, 16]);
    plate(light, tip, rear, [-86, 54, 40], [-65, 53, 40]);
    plate(copper, [-51, 49, 35], [-56, 51, 37], [-77, 51, 37], [-74, 49, 35]);
  }

  // Render each bank angle once. A shared depth buffer keeps all the moving
  // overlaps between the fins, shoulders and turbines correct without WebGL.
  const poses = new Map();
  const size = 480,
    depth = new Float32Array(size * size);
  function triangle(pixels, material, [x, y, z], b, c) {
    const ux = b[0] - x,
      uy = b[1] - y,
      uz = b[2] - z;
    const vx = c[0] - x,
      vy = c[1] - y,
      vz = c[2] - z;
    const area = ux * vy - uy * vx;
    if (Math.abs(area) < 0.05) return;
    let nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz;
    const norm = Math.sign(area) / Math.hypot(nx, ny, area);
    nx *= norm;
    ny *= norm;
    const nz = area * norm;
    // Cool rim light and a narrow highlight on the sun-facing bevels.
    const diffuse = Math.max(0, nx * 0.43 - ny * 0.77 + nz * 0.47);
    const bounce = Math.max(0, -nx * 0.85 + ny * 0.32 + nz * 0.41);
    const brightness = 0.3 + 0.78 * diffuse + 0.24 * bounce;
    const glint = 130 * Math.pow(Math.max(0, 0.25 * nx - 0.45 * ny + 0.857 * nz), 28);
    const rim = (1 - nz) ** 3 * 56 + bounce ** 6 * 31;
    const r = Math.min(255, (material >> 16) * brightness + glint + 0.42 * rim);
    const g = Math.min(255, ((material >> 8) & 255) * brightness + glint + 0.76 * rim);
    const blue = Math.min(255, (material & 255) * brightness + glint + rim);
    const color = material === light ? light : (r << 16) | (g << 8) | blue;
    const x0 = Math.max(0, Math.ceil(Math.min(x, b[0], c[0])));
    const x1 = Math.min(size - 1, Math.floor(Math.max(x, b[0], c[0])));
    const y0 = Math.max(0, Math.ceil(Math.min(y, b[1], c[1])));
    const y1 = Math.min(size - 1, Math.floor(Math.max(y, b[1], c[1])));
    for (let j = y0; j <= y1; j++) {
      let u = ((x0 - x) * vy - (j - y) * vx) / area;
      let v = ((j - y) * ux - (x0 - x) * uy) / area;
      for (let i = x0; i <= x1; i++, u += vy / area, v -= uy / area) {
        if (u < -0.00001 || v < -0.00001 || u + v > 1.00001) continue;
        const k = j * size + i,
          distance = z + uz * u + vz * v;
        if (distance < depth[k]) continue;
        depth[k] = distance;
        pixels[4 * k] = color >> 16;
        pixels[4 * k + 1] = (color >> 8) & 255;
        pixels[4 * k + 2] = color & 255;
        pixels[4 * k + 3] = 255;
      }
    }
  }

  function pose(key) {
    if (poses.has(key)) return poses.get(key);
    const bank = 0.37 + key * 0.029,
      yaw = 0.68 - key * 0.012;
    const s = sin(yaw),
      c = cos(yaw),
      se = sin(bank),
      ce = cos(bank);
    const project = ([x, y, z]) => [x * c + y * s, (y * c - x * s) * se - z * ce, (y * c - x * s) * ce + z * se];
    const canvas = surface(size, size),
      ctx = canvas.getContext("2d");
    const image = ctx.createImageData(size, size);
    const vertices = new Map();
    function vertex(p) {
      if (!vertices.has(p)) {
        const [x, y, z] = project(p);
        vertices.set(p, [size / 2 + x * 2, size / 2 + y * 2, z * 2]);
      }
      return vertices.get(p);
    }
    depth.fill(-Infinity);
    for (const [color, a, b, d] of triangles) triangle(image.data, color, vertex(a), vertex(b), vertex(d));
    // Pick up a glint on the lip of a plate and darken the recess behind it.
    // This inexpensive depth comparison only runs when a new pose is baked.
    const px = image.data;
    for (let k = 0; k < depth.length; k++) {
      if (!px[4 * k + 3]) continue;
      const step = depth[k] - depth[k - size + 1];
      const edge = step > 4 ? 52 : step < -4 ? -26 : 0;
      const grain = (((k * 317) % 113) / 113 - 0.5) * 14;
      const gloss = 13 * cos(((k % size) + (k / size) * 0.45) * 0.057);
      for (let ch = 0; ch < 3; ch++) px[4 * k + ch] += edge + grain + gloss;
    }
    ctx.putImageData(image, 0, 0);
    const view = {
      canvas,
      angle: Math.atan2(-s * se, c),
      nozzles: [-32, 32].map((y) => project([-91, y, 2])),
      tips: [-84, 84].map((y) => project([-82, y, -3])),
    };
    poses.set(key, view);
    return view;
  }

  function glow(ctx, x, y, r, tint) {
    const halo = ctx.createRadialGradient(x, y, 0, x, y, r);
    halo.addColorStop(0, "#ffffff");
    halo.addColorStop(0.14, tint);
    halo.addColorStop(0.42, tint + "60");
    halo.addColorStop(1, tint + "00");
    ctx.fillStyle = halo;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function draw(ship, view, boost, t) {
    const { ctx, tint } = ship;
    const d = ctx.canvas.width / 440;
    ctx.setTransform(d, 0, 0, d, 300 * d, 124 * d);
    ctx.clearRect(-300, -124, 440, 248);
    // Draw the exhaust behind the geometry, then the reflected engine light.
    for (const [x, y] of view.nozzles) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(view.angle);
      const length = 108 + 57 * boost + 5 * sin(17 * t + y);
      const jet = ctx.createLinearGradient(0, 0, -length, 0);
      jet.addColorStop(0, "#fff");
      jet.addColorStop(0.1, "#d7fbff");
      jet.addColorStop(0.26, tint);
      jet.addColorStop(0.61, tint + "78");
      jet.addColorStop(1, tint + "00");
      ctx.fillStyle = jet;
      for (const r of [20, 15, 11, 8, 5, 3]) {
        ctx.globalAlpha = (3 / r) ** 1.22;
        ctx.beginPath();
        ctx.moveTo(2, -r * 0.56);
        ctx.quadraticCurveTo(-length * 0.24, -r, -length, 0);
        ctx.quadraticCurveTo(-length * 0.24, r, 2, r * 0.56);
        ctx.fill();
      }
      for (let i = 0; i < 4; i++) {
        ctx.globalAlpha = 0.54 - i * 0.11;
        glow(ctx, -14 - i * 16, 0, 10 - i, tint);
      }
      ctx.restore();
    }
    ctx.drawImage(view.canvas, -120, -120, 240, 240);
    ctx.globalCompositeOperation = "lighter";
    for (const [x, y] of view.nozzles) {
      glow(ctx, x, y, 26 + boost * 10, tint);
      ctx.fillStyle = "#ecffff";
      ctx.beginPath();
      ctx.ellipse(x, y, 3.3, 7, view.angle, 0, 2 * PI);
      ctx.fill();
    }
    for (const [x, y] of view.tips) glow(ctx, x, y, 8 + sin(t * 3), tint);
    if (boost > 0.4) {
      ctx.save();
      ctx.rotate(view.angle);
      ctx.fillStyle = tint;
      for (let i = 0; i < 16; i++) {
        const u = (t * 1.68 + i * 0.618) % 1;
        ctx.globalAlpha = (boost - 0.4) * sin(PI * u) * 0.8;
        ctx.fillRect(42 - u * 225, (i % 2 ? 1 : -1) * (65 + ((i * 17) % 27)), 10 + 18 * u, 0.85);
      }
      ctx.restore();
    }
    ctx.globalCompositeOperation = "source-over";
  }

  // Each route starts outside the viewport and crosses to the opposite edge.
  // Stagger the close approaches. Inside the closest pass, apparent speed
  // and the length of the jets rise together with the projected hull size.
  const between = (min, max) => min + random() * (max - min);
  let nextPass = 4;
  function route(t) {
    const near = t >= nextPass;
    if (near) nextPass = t + between(5.5, 8);
    const vertical = random() < 0.33;
    const clearance = (near ? 138 : 94) / (vertical ? innerHeight : innerWidth);
    const edge = random() < 0.5 ? -clearance : 1 + clearance;
    const from = between(0.1, 0.94),
      to = between(0.12, 0.92);
    const bend = between(-0.3, 0.3);
    const points = [
      [edge, from],
      [0.5, (from + to) / 2 + bend],
      [1 - edge, to],
    ];
    return {
      points: vertical ? points.map(([x, y]) => [y, x]) : points,
      start: t,
      duration: near ? between(6, 8) : between(10, 17),
      peak: near ? between(0.84, 1.1) : between(0.18, 0.47),
      phase: between(0, 2 * PI),
    };
  }
  const portfolio = document.body.classList.contains("portfolio");
  const small = innerWidth <= 760;
  const start = [
    small
      ? [
          [-0.03, 0.92],
          [0.44, 0.74],
          [1.45, 0.36],
        ]
      : [
          [0.414, 0.774],
          [0.79, 0.636],
          [1.31, 0.22],
        ],
    [
      [1.03, 0.17],
      [0.53, between(0.13, 0.16)],
      [-0.2, 0.16],
    ],
    [
      [0.038, 0.102],
      [0.52, between(0.24, 0.33)],
      [1.17, 0.62],
    ],
    [
      [1.08, 0.84],
      [0.55, between(0.46, 0.6)],
      [-0.24, 0.89],
    ],
  ];
  const ships = ["#2eaaff", "#9c7bff", "#24e1d2", "#ff9647"].map((tint, i) => {
    const canvas = surface(i ? 440 : 880, i ? 248 : 496);
    fleet.append(canvas);
    return {
      ctx: canvas.getContext("2d"),
      tint,
      lastPaint: -1,
      path: {
        points: start[i],
        start: [-0.48, -2.1, -2, -3.5][i],
        duration: [8, 14, 12, 15][i],
        peak: [0.9, 0.31, 0.22, 0.37][i],
        phase: i * 2 + between(-0.42, 0.44),
        opening: i === 0,
      },
    };
  });
  document.body.append(fleet);

  // Cache document coordinates so a flight never forces layout on every frame.
  let bounds = [];
  function measure() {
    const protectedAreas =
      "main :is(h1,h2,h3,p,ul,.hint,.controls button,.latest-strip,.hero-actions a,.hero-links a,.profile,.capability,.work-grid a,.blog-feature,.button,.contact-links,.tags,summary),.footer,.attribution";
    bounds = Array.from(document.querySelectorAll(protectedAreas), (element) => {
      const { left, right, top, bottom } = element.getBoundingClientRect();
      return { left, right, top: top + scrollY, bottom: bottom + scrollY };
    }).filter((box) => box.right > box.left);
  }
  if (portfolio) {
    new ResizeObserver(measure).observe(document.body);
    document.fonts.ready.then(measure);
  }
  const details = document.querySelector(".city-card");
  const planet = document.querySelector(".space");
  const pin = document.querySelector(".pin button");
  function travel(ship, t, w, h, reading, scroll) {
    if (t > ship.path.start + ship.path.duration) ship.path = route(t);
    const {
      points: [a, b, c],
      start,
      duration,
      peak,
      phase,
      opening,
    } = ship.path;
    const u = (t - start) / duration;
    const p = opening ? u : u - 0.032 * sin(2 * PI * u),
      q = 1 - p;
    const pos = (i) => a[i] * q * q + 2 * b[i] * q * p + c[i] * p * p;
    const direction = (i) => (b[i] - a[i]) * q + (c[i] - b[i]) * p;
    const x = w * pos(0),
      y = h * pos(1);
    const angle = Math.atan2(h * direction(1), w * direction(0));
    const approach = opening ? Math.exp(-((p - 0.29) ** 2) * 9) : sin(PI * p) ** 2;
    const proximity = peak * (0.23 + 0.77 * approach);
    const length = portfolio
      ? (w <= 760 ? 23 : 29) + Math.min(244, w * 0.245 + 41, h * 0.277) * proximity
      : 24 + proximity * 85;
    const scale = length / 200;
    const canvas = ship.ctx.canvas;
    const style = canvas.style;
    const concealed = !portfolio && Math.abs(x - w * 0.5) + length * 1.5 < Math.min(w * 0.4, 640);
    if (concealed || x < -length * 1.4 || x > w + length * 1.4 || y < -length * 1.4 || y > h + length * 1.4) {
      style.visibility = "hidden";
      return;
    }
    const bank = Math.round(16 + 11 * sin(phase + u * PI * 2) + 4 * sin(phase + u * PI * 4));
    const view = pose(bank);
    const d = portfolio && peak > 0.6 ? 2 : 1;
    if (canvas.width !== 440 * d) {
      canvas.width = 440 * d;
      canvas.height = 248 * d;
    }
    if (t - ship.lastPaint > 0.05 || ship.view !== view) {
      draw(ship, view, proximity ** 2, t);
      ship.lastPaint = t;
      ship.view = view;
    }
    const r = length * 0.39;
    const overText = bounds.some(
      (box) => x > box.left - r && x < box.right + r && y + scroll > box.top - r && y + scroll < box.bottom + r,
    );
    const overCity =
      reading?.width &&
      x > reading.left - r &&
      x < reading.right + r &&
      y > reading.top - r &&
      y < reading.bottom + r;
    style.visibility = "visible";
    style.zIndex = Math.round(length);
    style.opacity = overCity ? 0.052 : overText ? 0.07 : Math.min(1, 0.55 + proximity * 0.74);
    style.transform =
      "translate3d(" +
      (x - 300) +
      "px," +
      (y - 124) +
      "px,0) rotate(" +
      (angle - view.angle) +
      "rad) scale(" +
      scale +
      ")";
  }

  let frame,
    previous = 0,
    elapsed = 0;
  function tick(now) {
    if (!previous || now - previous >= 15) {
      elapsed += previous ? Math.min(now - previous, 80) / 1000 : 0;
      previous = now;
      const w = innerWidth,
        h = innerHeight,
        scroll = scrollY;
      const reading =
        !portfolio || scroll > h + 100 ? null : (details.hidden ? pin : planet).getBoundingClientRect();
      for (const ship of ships) travel(ship, elapsed, w, h, reading, scroll);
    }
    frame = requestAnimationFrame(tick);
  }
  function resume() {
    cancelAnimationFrame(frame);
    previous = 0;
    if (document.hidden || document.body.classList.contains("motion-paused")) return;
    frame = requestAnimationFrame(tick);
  }
  document.addEventListener("visibilitychange", resume);
  document.addEventListener("motionchange", resume);
  resume();
})();
