// Orthographic projection. Texture coordinates use NASA Black Marble's 2:1 world map.
(() => {
  const earth = document.querySelector("#earth"),
    networkButton = document.querySelector("#mode"),
    sky = document.querySelector(".stars"),
    pin = document.querySelector(".pin");
  const stars = document.createElement("canvas"),
    ctx = stars.getContext("2d");
  sky.append(stars);
  new ResizeObserver(() => {
    const w = (stars.width = sky.clientWidth * 1.5),
      h = (stars.height = sky.clientHeight * 1.5);
    let seed = 347;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < (w * h) / 2150; i++) {
      const x = rand() * w,
        y = rand() * h,
        s = rand() ** 6;
      ctx.fillStyle = "rgba(203,225,255," + (0.18 + s * 0.72) + ")";
      ctx.beginPath();
      ctx.arc(x, y, 0.65 + s * 0.95, 0, 7);
      ctx.fill();
    }
  }).observe(sky);
  const image = new Image();
  const initial = [108, 19],
    rad = Math.PI / 180;
  let [lng, lat] = initial,
    network = networkButton.getAttribute("aria-pressed") === "true",
    frame,
    start,
    draw;
  function renderer() {
    const gl = earth.getContext("webgl", {
      alpha: true,
      antialias: false,
      premultipliedAlpha: false,
    });
    if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < image.width) return null;
    const prog = gl.createProgram();
    function add(type, src) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(prog, shader);
    }
    add(
      gl.VERTEX_SHADER,
      `attribute vec2 xy; varying vec2 v;
    void main(){v=xy*1.16;gl_Position=vec4(xy,0.,1.);}`,
    );
    add(
      gl.FRAGMENT_SHADER,
      `precision highp float;
    varying vec2 v;
    uniform sampler2D tex;
    uniform vec2 center;
    uniform float mode;
    void main(){
      float r=length(v);
      float s=sin(center.y), c=cos(center.y);
      float z=sqrt(max(0.,1.-r*r));
      vec3 p=vec3(v.x,c*v.y+s*z,c*z-s*v.y);
      vec2 uv=vec2(.5+(atan(p.x,p.z)+center.x)/6.2831853,.5-asin(clamp(p.y,-1.,1.))/3.1415926);
      vec3 t=texture2D(tex,uv).rgb;
      float dawn=clamp(dot(v,vec2(-.57,.83))*.62+.48,0.,1.);
      float land=clamp((t.b-.08)*6.,0.,1.);
      vec3 sea=vec3(.009,.021,.055)+dawn*vec3(.014,.04,.08);
      vec3 ground=sea+vec3(.48,.79,1.)*max(0.,t.g-.036)*(.58+1.7*dawn);
      float lights=smoothstep(.13,.47,t.r);
      vec3 cities=mix(vec3(.24,.51,1.),vec3(1.,.86,.66),smoothstep(.18,.58,t.r));
      vec3 color=ground+mix(cities,vec3(.15,.78,1.),mode)*lights*1.55;
      vec2 lines=abs(fract(uv*vec2(36.,18.)+.5)-.5);
      float grid=1.-smoothstep(.002,.016,min(lines.x,lines.y));
      float dots=1.-smoothstep(.13,.33,length(fract(uv*vec2(405.,202.5))-.5));
      color=mix(color,color*.39+vec3(.1,.58,1.)*(dots*land*.95+grid*.37+lights),mode);
      float edge=pow(1.-z,3.);
      color+=vec3(.075,.31,.84)*edge*(.29+1.35*dawn);
      color+=vec3(.65,.89,1.)*pow(1.-z,12.)*(.34+dawn);
      float dist=max(0.,r-1.);
      vec3 halo=vec3(.07,.35,.99)*(.23+dawn);
      halo+=vec3(.74,.95,1.)*exp(-dist*190.)*(dawn+.24);
      float opacity=exp(-dist*37.)*(.28+.72*dawn);
      gl_FragColor=mix(vec4(color,1.),vec4(halo,opacity),smoothstep(.998,1.002,r));
    }`,
    );
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const pos = gl.getAttribLocation(prog, "xy");
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    const center = gl.getUniformLocation(prog, "center"),
      mode = gl.getUniformLocation(prog, "mode");
    return () => {
      gl.viewport(0, 0, earth.width, earth.height);
      gl.uniform2f(center, lng * rad, lat * rad);
      gl.uniform1f(mode, Number(network));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }
  // Keep dragging available on devices without hardware acceleration.
  function software() {
    const source = document.createElement("canvas"),
      target = document.createElement("canvas");
    source.width = 2048;
    source.height = 1024;
    const input = source.getContext("2d"),
      out = target.getContext("2d");
    input.drawImage(image, 0, 0, 2048, 1024);
    const pixels = input.getImageData(0, 0, 2048, 1024).data;
    target.width = target.height = 540;
    target.className = "fallback";
    target.setAttribute("aria-hidden", "true");
    earth.after(target);
    const buf = out.createImageData(540, 540);
    return () => {
      const s = Math.sin(lat * rad),
        c = Math.cos(lat * rad);
      for (let i = 0; i < 540 * 540; i++) {
        const x = ((i % 540) - 270) / 270,
          y = (270 - Math.floor(i / 540)) / 270;
        if (x * x + y * y >= 1) continue;
        const z = Math.sqrt(1 - x * x - y * y),
          u = (0.5 + (Math.atan2(x, c * z - s * y) + lng * rad) / (2 * Math.PI)) * 2048,
          v = (0.5 - Math.asin(c * y + s * z) / Math.PI) * 1024;
        const j = 4 * ((Math.floor(u) & 2047) + Math.floor(v) * 2048);
        const grid = network && (u % 57 < 1 || v % 57 < 1) ? 60 : 0;
        const edge = 140 * (1 - z) ** 3 + grid;
        buf.data[4 * i] = pixels[j] * 1.6 + edge * 0.35;
        buf.data[4 * i + 1] = pixels[j + 1] * 1.9 + edge;
        buf.data[4 * i + 2] = pixels[j + 2] * 1.7 + edge * 2;
        buf.data[4 * i + 3] = 255;
      }
      out.putImageData(buf, 0, 0);
    };
  }

  // Great-circle links illustrate the network layer. No live traffic data.
  const routes = document.querySelector(".routes"),
    ink = routes.getContext("2d");
  // Coordinates, time zones and route endpoints share the same order.
  const cities = [
    ["Singapore", "Singapore", "Asia/Singapore", 103.82, 1.35],
    ["Tokyo", "Japan", "Asia/Tokyo", 139.7, 35.7],
    ["Sydney", "Australia", "Australia/Sydney", 151.2, -33.9],
    ["Shanghai", "China", "Asia/Shanghai", 121.47, 31.2],
    ["Mumbai", "India", "Asia/Kolkata", 72.88, 19.08],
    ["Dubai", "United Arab Emirates", "Asia/Dubai", 55.27, 25.2],
    ["Moscow", "Russia", "Europe/Moscow", 37.62, 55.75],
    ["Johannesburg", "South Africa", "Africa/Johannesburg", 28.04, -26.2],
    ["London", "United Kingdom", "Europe/London", -0.12, 51.5],
    ["Paris", "France", "Europe/Paris", 2.35, 48.86],
    ["New York", "United States", "America/New_York", -74, 40.71],
    ["San Francisco", "United States", "America/Los_Angeles", -122.4, 37.8],
    ["São Paulo", "Brazil", "America/Sao_Paulo", -46.64, -23.55],
    ["Mexico City", "Mexico", "America/Mexico_City", -99.13, 19.43],
    ["Honolulu", "United States", "Pacific/Honolulu", -157.85, 21.3],
    ["Auckland", "New Zealand", "Pacific/Auckland", 174.7, -36.85],
    ["Seoul", "South Korea", "Asia/Seoul", 126.97, 37.56],
  ].map(([name, country, timeZone, lon, latitude]) => ({
    name,
    country,
    location: [lon, latitude],
    clock: new Intl.DateTimeFormat("en-GB", { timeZone, timeStyle: "medium" }),
    date: new Intl.DateTimeFormat("en-GB", {
      timeZone,
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
    offset: new Intl.DateTimeFormat("en-GB", { timeZone, timeZoneName: "longOffset" }),
  }));

  const space = document.querySelector(".space"),
    layer = document.querySelector(".city-layer"),
    card = document.querySelector("#city-card"),
    select = card.querySelector("select"),
    coordinates = document.querySelector(".coordinates");
  let city = 0,
    preview = null,
    label = 0;

  function offsetMinutes(place, now) {
    const zone = place.offset.formatToParts(now).find((part) => part.type === "timeZoneName").value;
    // en-GB longOffset returns GMT for zero, otherwise GMT±HH:MM.
    return zone === "GMT"
      ? 0
      : (zone[3] === "-" ? -1 : 1) * (Number(zone.slice(4, 6)) * 60 + Number(zone.slice(7)));
  }
  function updateClocks() {
    const now = new Date();
    if (!pin.hidden) {
      const place = cities[label];
      pin.querySelector("b").textContent = place.name;
      pin.querySelector("time").textContent =
        place.clock.format(now) + (label === 0 ? " SGT" : " local");
    }
    if (card.hidden) return;
    const place = cities[city];
    const offset = offsetMinutes(place, now);
    const delta = offset - offsetMinutes(cities[0], now);
    const minutes = Math.abs(delta) % 60;
    const hours = Math.floor(Math.abs(delta) / 60);
    card.querySelector(".city-place").textContent = place.country + " · " + place.date.format(now);
    card.querySelector("time").textContent = place.clock.format(now);
    card.querySelector(".city-clock span").textContent =
      "UTC" +
      (offset < 0 ? "−" : "+") +
      String(Math.floor(Math.abs(offset) / 60)).padStart(2, "0") +
      ":" +
      String(Math.abs(offset) % 60).padStart(2, "0");
    card.querySelector(".city-difference").textContent = !delta
      ? city === 0
        ? "Singapore reference time"
        : "Same time as Singapore"
      : hours +
        "h " +
        (minutes ? minutes + "m " : "") +
        (delta < 0 ? "behind" : "ahead of") +
        " Singapore";
  }

  const connections = [
    [0, 1],
    [0, 2],
    [0, 3],
    [0, 4],
    [0, 5],
    [0, 15],
    [0, 16],
    [1, 14],
    [1, 11],
    [2, 15],
    [4, 5],
    [5, 7],
    [5, 9],
    [6, 8],
    [6, 3],
    [7, 9],
    [7, 12],
    [8, 10],
    [9, 10],
    [10, 11],
    [10, 12],
    [10, 13],
    [11, 14],
    [13, 12],
    [14, 15],
  ];
  const unit = ([lon, latitude]) => [
    Math.cos(latitude * rad) * Math.sin(lon * rad),
    Math.sin(latitude * rad),
    Math.cos(latitude * rad) * Math.cos(lon * rad),
  ];
  const points = cities.map((place) => unit(place.location));
  const paths = connections.map(([a, b]) =>
    Array.from({ length: 61 }, (_, i) => {
      const k = i / 60,
        v = points[a].map((x, j) => x * (1 - k) + points[b][j] * k);
      const scale = (1 + Math.sin(k * Math.PI) * 0.13) / Math.hypot(...v);
      return v.map((x) => x * scale);
    }),
  );
  function project([x, y, z]) {
    const t = lng * rad,
      p = lat * rad,
      front = z * Math.cos(t) + x * Math.sin(t);
    return [
      x * Math.cos(t) - z * Math.sin(t),
      y * Math.cos(p) - front * Math.sin(p),
      front * Math.cos(p) + y * Math.sin(p),
    ];
  }
  function plot(time) {
    routes.hidden = !network;
    if (!network) return;
    if (routes.width !== earth.width) routes.width = routes.height = earth.width;
    const r = routes.width / 2;
    ink.setTransform(r / 1.16, 0, 0, -r / 1.16, r, r);
    ink.clearRect(-1.16, -1.16, 2.32, 2.32);
    ink.lineWidth = 0.0034;
    ink.strokeStyle = "#92e3ff9c";
    for (const [index, path] of paths.entries()) {
      let visible = false;
      ink.beginPath();
      for (const v of path) {
        const [x, y, z] = project(v);
        if (z < 0 && x * x + y * y < 1) {
          visible = false;
          continue;
        }
        if (visible) ink.lineTo(x, y);
        else ink.moveTo(x, y);
        visible = true;
      }
      ink.stroke();
      // Move each pulse along its great circle, clipping the far side of Earth.
      const step = ((time / (3600 + (index % 5) * 420) + index * 0.618) % 1) * 60;
      const i = Math.floor(step);
      const p = path[i].map((v, axis) => v + (step - i) * (path[i + 1][axis] - v));
      const [x, y, z] = project(p);
      if (z < 0 && x * x + y * y < 1) continue;
      ink.fillStyle = "#4fdfff45";
      ink.beginPath();
      ink.arc(x, y, .022, 0, 2 * Math.PI);
      ink.fill();
      ink.fillStyle = "#e2ffff";
      ink.beginPath();
      ink.arc(x, y, .009, 0, 2 * Math.PI);
      ink.fill();
    }
  }

  // Keep the interactive targets in the same projection as the night lights.
  const markers = cities.map(({ name }, index) => {
    const marker = document.createElement("button");
    marker.type = "button";
    marker.hidden = true;
    marker.className = "city-marker";
    marker.setAttribute("aria-label", name);
    marker.setAttribute("aria-controls", card.id);
    marker.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse" && !start && !flight) showPreview(index);
    });
    marker.addEventListener("pointerleave", () => {
      if (preview === index) showPreview(null);
    });
    marker.onfocus = () => {
      if (marker.matches(":focus-visible")) showPreview(index);
    };
    marker.onblur = () => showPreview(null);
    marker.onclick = (event) => {
      fly(index);
      if (event.detail === 0) select.focus({ preventScroll: true });
    };
    layer.append(marker);
    select.add(new Option(name, index));
    return marker;
  });

  let diameter = 0,
    positions = [];
  function showPreview(index) {
    preview = index;
    if (!positions.length) return;
    const target =
      preview ?? (markers[city].hidden ? positions.findIndex((_, i) => !markers[i].hidden) : city);
    const wasHidden = pin.hidden;
    pin.hidden = target < 0 || (!card.hidden && (preview === null || preview === city));
    markers.forEach((marker, i) => {
      marker.classList.toggle("active", i === target || (!card.hidden && i === city));
    });
    if (pin.hidden) return;
    const [x, y] = positions[target];
    pin.style.left = 50 + x * 50 + "%";
    pin.style.top = 50 - y * 50 + "%";
    pin.classList.toggle("flip", x > (diameter > 420 ? 0.24 : 0));
    pin.classList.toggle("below", y > 0.66);
    if (label !== target || wasHidden) {
      label = target;
      updateClocks();
    }
  }

  function placeMarkers() {
    positions = points.map(project);
    // At the horizon or on a small screen, close cities share a hit area.
    // Give the selected city priority. The picker always includes every city.
    const visible = [];
    function place(i) {
      const [x, y, z] = positions[i],
        marker = markers[i];
      const left = ((1 + x) * diameter) / 2,
        top = ((1 - y) * diameter) / 2;
      marker.hidden = z < 0.12 || visible.some(([a, b]) => Math.hypot(left - a, top - b) < 26);
      if (marker.hidden) return;
      marker.style.transform = "translate(" + left + "px, " + top + "px)";
      visible.push([left, top]);
    }
    place(city);
    markers.forEach((_, i) => {
      if (i !== city) place(i);
    });
    if (preview !== null && markers[preview].hidden) preview = null;
    showPreview(preview);
  }

  // Convert the pointer back through the orthographic projection for a coordinate readout.
  function track(event) {
    const bounds = space.getBoundingClientRect();
    const x = (2 * (event.clientX - bounds.left)) / bounds.width - 1,
      y = 1 - (2 * (event.clientY - bounds.top)) / bounds.height;
    const d = 1 - x * x - y * y;
    if (d < 0) return clearReadout();
    const z = Math.sqrt(d),
      p = lat * rad;
    const lon = wrap(lng + Math.atan2(x, Math.cos(p) * z - Math.sin(p) * y) / rad);
    const latitude = Math.asin(Math.min(1, Math.max(-1, Math.cos(p) * y + Math.sin(p) * z))) / rad;
    coordinates.textContent =
      Math.abs(latitude).toFixed(1) +
      (latitude < 0 ? "°S  " : "°N  ") +
      Math.abs(lon).toFixed(1) +
      (lon < 0 ? "°W" : "°E");
    coordinates.hidden = false;
    coordinates.previousElementSibling.hidden = true;
  }
  function clearReadout() {
    coordinates.hidden = true;
    coordinates.previousElementSibling.hidden = false;
  }

  // Use one frame loop for dragging, flights and the idle three-minute revolution.
  let flight = null,
    hovering = false,
    visible = false,
    last = 0,
    dirty = true,
    fallback = false,
    pulseTime = 0,
    lastPlot = 0;
  const wrap = (angle) => (((angle % 360) + 540) % 360) - 180;
  const paused = () => document.body.classList.contains("motion-paused");
  function schedule() {
    if (frame || !visible || document.hidden || !draw) return;
    frame = requestAnimationFrame(tick);
  }
  function refresh() {
    dirty = true;
    schedule();
  }
  function tick(now) {
    frame = null;
    if (!visible || document.hidden) return;
    const spin =
      !hovering &&
      !start &&
      card.hidden &&
      !paused() &&
      !space.querySelector(":focus-visible");
    if (flight) {
      const { lon, latitude, dx, dy, begin } = flight;
      const k = paused() ? 0 : Math.max(0, 1 - (now - begin) / 650) ** 3;
      lng = wrap(lon + dx * k);
      lat = latitude + dy * k;
      if (!k) flight = null;
      dirty = true;
    } else if (spin && last && now - last >= (fallback ? 80 : 32)) {
      lng = wrap(lng + Math.min(now - last, 120) * 0.002);
      dirty = true;
    }
    const stream = network && !paused();
    if (dirty || (stream && now - lastPlot >= 33)) {
      if (stream && lastPlot) pulseTime += Math.min(100, now - lastPlot);
      plot(pulseTime);
      lastPlot = now;
    }
    if (dirty) {
      draw();
      placeMarkers();
      dirty = false;
      last = now;
    }
    if (spin || flight || stream) {
      last ||= now;
      schedule();
    } else last = 0;
  }

  function details(open) {
    preview = null;
    card.hidden = !open;
    select.value = city;
    markers.forEach((marker, i) => {
      marker.setAttribute("aria-expanded", open && i === city);
      marker.tabIndex = open ? -1 : 0;
    });
    clearReadout();
    updateClocks();
    refresh();
  }
  function fly(index, reset = false) {
    city = index;
    details(!reset);
    const [lon, latitude] = reset ? initial : cities[index].location;
    // Leave space under the selected point for the clock.
    const target = reset ? latitude : latitude - 24;
    flight = {
      lon,
      latitude: target,
      dx: wrap(lng - lon),
      dy: lat - target,
      begin: performance.now(),
    };
  }
  function closeCard() {
    if (card.hidden) return;
    const restore = card.contains(document.activeElement);
    flight = null;
    details(false);
    if (restore) earth.focus({ preventScroll: true });
  }

  image.onload = () => {
    try {
      draw = renderer();
    } catch {
      draw = null;
    }
    fallback = !draw;
    draw ??= software();
    document.querySelector(".controls").hidden = false;
    details(false);
    new ResizeObserver(() => {
      diameter = space.clientWidth;
      const size = Math.min(1400, Math.round(earth.clientWidth * Math.max(1.5, devicePixelRatio)));
      earth.width = earth.height = size;
      refresh();
    }).observe(earth);
    earth.addEventListener("webglcontextrestored", () => {
      draw = renderer() || software();
      refresh();
    });
    const wake = () => {
      last = 0;
      if (!visible || document.hidden) {
        cancelAnimationFrame(frame);
        frame = null;
        return;
      }
      updateClocks();
      schedule();
    };
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    }).observe(space);
    document.addEventListener("visibilitychange", wake);
    document.addEventListener("motionchange", wake);
    setInterval(() => {
      if (visible && !document.hidden) updateClocks();
    }, 1000);

    space.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse") hovering = true;
    });
    space.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "mouse") return;
      hovering = false;
      clearReadout();
      schedule();
    });
    space.addEventListener("focusout", schedule);
    space.addEventListener("pointerdown", (e) => {
      if (!e.isPrimary || e.button !== 0 || card.contains(e.target) || pin.contains(e.target) || e.target.closest(".flyby")) return;
      start = { id: e.pointerId, x: e.clientX, y: e.clientY, lng, lat, dragging: false };
      flight = null;
    });
    space.addEventListener("pointermove", (e) => {
      if (!start) {
        if (e.pointerType === "mouse" && e.target === earth && !flight) track(e);
        else clearReadout();
        return;
      }
      if (start.id !== e.pointerId) return;
      const dx = e.clientX - start.x,
        dy = e.clientY - start.y;
      if (!start.dragging) {
        if (Math.hypot(dx, dy) < 5) return;
        start.dragging = true;
        space.setPointerCapture(e.pointerId);
        closeCard();
        showPreview(null);
        clearReadout();
      }
      const scale = 165 / earth.getBoundingClientRect().width;
      lng = wrap(start.lng - dx * scale);
      lat = Math.min(76, Math.max(-76, start.lat + dy * scale));
      refresh();
    });
    const release = (e) => {
      if (start?.id !== e.pointerId) return;
      start = null;
      schedule();
    };
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    earth.onclick = closeCard;
    earth.addEventListener("keydown", (e) => {
      const d = { ArrowRight: [10, 0], ArrowLeft: [-10, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[
        e.key
      ];
      if (!d) return;
      e.preventDefault();
      closeCard();
      flight = null;
      lng = wrap(lng + d[0]);
      lat = Math.min(76, Math.max(-76, lat + d[1]));
      refresh();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeCard();
    });
    pin.querySelector("button").onclick = () => fly(label);
    card.querySelector("button").onclick = closeCard;
    select.onchange = () => fly(Number(select.value));
    networkButton.onclick = () => {
      network = !network;
      networkButton.setAttribute("aria-pressed", network);
      refresh();
    };
    document.querySelector("#reset").onclick = () => fly(0, true);
    document.querySelector("#city").onclick = () => fly((city + 1) % cities.length);
  };
  image.src = "/assets/earth.jpg";
})();
