// Orthographic projection. Texture coordinates use NASA Black Marble's 2:1 world map.
(() => {
  const earth = document.querySelector("#earth"),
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
  let clock;
  let city = 0;
  let zone = "SGT";
  const update = () => {
    pin.querySelector("time").textContent = clock.format(new Date()) + " " + zone;
  };

  const image = new Image();
  const initial = [108, 19],
    rad = Math.PI / 180;
  let [lng, lat] = initial,
    network = false,
    frame,
    move,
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
  const sites = [
    [103.82, 1.35],
    [139.7, 35.7],
    [151.2, -33.9],
    [121.47, 31.2],
    [72.88, 19.08],
    [55.27, 25.2],
    [37.62, 55.75],
    [28.04, -26.2],
    [-0.12, 51.5],
    [2.35, 48.86],
    [-74, 40.71],
    [-122.4, 37.8],
    [-46.64, -23.55],
    [-99.13, 19.43],
    [-157.85, 21.3],
    [174.7, -36.85],
    [126.97, 37.56],
  ];
  const cities = [
    ["Singapore", "Asia/Singapore"],
    ["Tokyo", "Asia/Tokyo"],
    ["Sydney", "Australia/Sydney"],
    ["Shanghai", "Asia/Shanghai"],
    ["Mumbai", "Asia/Kolkata"],
    ["Dubai", "Asia/Dubai"],
    ["Moscow", "Europe/Moscow"],
    ["Johannesburg", "Africa/Johannesburg"],
    ["London", "Europe/London"],
    ["Paris", "Europe/Paris"],
    ["New York", "America/New_York"],
    ["San Francisco", "America/Los_Angeles"],
    ["São Paulo", "America/Sao_Paulo"],
    ["Mexico City", "America/Mexico_City"],
    ["Honolulu", "Pacific/Honolulu"],
    ["Auckland", "Pacific/Auckland"],
    ["Seoul", "Asia/Seoul"],
  ];
  function locate(index) {
    city = index;
    const [name, timeZone] = cities[city];
    pin.querySelector("b").textContent = name;
    clock = new Intl.DateTimeFormat("en-GB", { timeZone, timeStyle: "medium" });
    zone = city ? "local" : "SGT";
    update();
  }
  locate(0);
  setInterval(update, 1000);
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
  const points = sites.map(unit);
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
  function plot() {
    routes.hidden = !network;
    if (!network) return;
    if (routes.width !== earth.width) routes.width = routes.height = earth.width;
    const r = routes.width / 2;
    ink.setTransform(r / 1.16, 0, 0, -r / 1.16, r, r);
    ink.clearRect(-1.16, -1.16, 2.32, 2.32);
    ink.lineWidth = 0.0034;
    ink.strokeStyle = "#92e3ffc4";
    ink.fillStyle = "#fff";
    for (const path of paths) {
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
    }
    ink.shadowColor = "#2dbeff";
    ink.shadowBlur = 10;
    for (const point of points) {
      const [x, y, z] = project(point);
      if (z <= 0) continue;
      ink.beginPath();
      ink.arc(x, y, 0.011, 0, 7);
      ink.fill();
    }
    ink.shadowBlur = 0;
  }
  function render() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const [x, y, z] = project(points[city]);
      pin.hidden = z < 0.15 || y > 0.8;
      pin.style.left = 50 + x * 50 + "%";
      pin.style.top = 50 - y * 50 + "%";
      pin.classList.toggle("flip", x > 0.29);
      draw();
      plot();
    });
  }
  function rotate(x, y) {
    lng = (((x % 360) + 540) % 360) - 180;
    lat = Math.min(76, Math.max(-76, y));
    render();
  }
  image.onload = () => {
    try {
      draw = renderer();
    } catch {
      draw = null;
    }
    draw ??= software();
    document.querySelector(".controls").hidden = false;
    new ResizeObserver(() => {
      const size = Math.min(1400, Math.round(earth.clientWidth * Math.max(1.5, devicePixelRatio)));
      earth.width = earth.height = size;
      render();
    }).observe(earth);
    earth.addEventListener("webglcontextrestored", () => {
      draw = renderer() || software();
      render();
    });
    earth.addEventListener("pointerdown", (e) => {
      if (!e.isPrimary) return;
      earth.setPointerCapture(e.pointerId);
      start = [e.clientX, e.clientY, lng, lat];
      cancelAnimationFrame(move);
    });
    earth.addEventListener("pointermove", (e) => {
      if (!start || !earth.hasPointerCapture(e.pointerId)) return;
      const k = 165 / earth.clientWidth;
      rotate(start[2] + (start[0] - e.clientX) * k, start[3] + (e.clientY - start[1]) * k);
    });
    earth.addEventListener("lostpointercapture", () => (start = null));
    earth.addEventListener("keydown", (e) => {
      const d = { ArrowRight: [10, 0], ArrowLeft: [-10, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[
        e.key
      ];
      if (d) {
        e.preventDefault();
        cancelAnimationFrame(move);
        rotate(lng + d[0], lat + d[1]);
      }
    });
    document.querySelector("#mode").onclick = (e) => {
      network = !network;
      e.currentTarget.setAttribute("aria-pressed", network);
      document.querySelector("#city").hidden = !network;
      if (!network && city) fly(0);
      else render();
    };
    document.querySelector("#reset").onclick = () => fly(0);
    document.querySelector("#city").onclick = () => fly((city + 1) % cities.length);
    function fly(index) {
      locate(index);
      const goal = index ? sites[index] : initial;
      cancelAnimationFrame(move);
      const begin = performance.now(),
        dx = ((lng - goal[0] + 540) % 360) - 180,
        dy = lat - goal[1];
      function step(now) {
        const k = document.body.classList.contains("motion-paused")
          ? 0
          : Math.max(0, 1 - (now - begin) / 650) ** 3;
        rotate(goal[0] + dx * k, goal[1] + dy * k);
        if (k > 0) move = requestAnimationFrame(step);
      }
      step(begin);
    }
  };
  image.src = "/assets/earth.jpg";
})();
