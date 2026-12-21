(() => {
  const lab = document.querySelector("#firewall");
  const policies = {
    web: "HTTPS reaches the server. The firewall blocks SSH.",
    admin: "SSH reaches the server. The firewall blocks HTTPS.",
    deny: "The firewall blocks both connections. Neither reaches the server.",
  };
  function applyRule() {
    const mode = lab.querySelector("input:checked").value;
    lab.dataset.policy = mode;
    lab.querySelector(".policy-result").textContent = policies[mode];
  }
  lab.addEventListener("change", applyRule);
  window.addEventListener("pageshow", applyRule);

  const hero = document.querySelector(".hero");
  const craft = hero.querySelector(".interceptor");
  const ctx = craft.getContext("2d");
  const launch = hero.querySelector(".flyby");
  const streaks = document.createElement("canvas");
  streaks.className = "hyperdrive";
  streaks.setAttribute("aria-hidden", "true");
  streaks.hidden = true;
  hero.prepend(streaks);
  const warp = streaks.getContext("2d");
  if (!ctx || !warp) return;
  craft.width = 720;
  craft.height = 550;
  launch.hidden = false;

  // A small solid model. X points towards the nose, Y spans the wings and Z is up.
  const hull = [];
  function facet(color, ...vertices) {
    hull.push({ color, vertices });
  }
  // Successive octagonal cross-sections make the central hull and two nacelles.
  function body(y, rings, paint) {
    const loops = rings.map(([x, width, height, z]) =>
      Array.from({ length: 8 }, (_, i) => {
        const a = (i - .5) * Math.PI / 4;
        return [x, y + Math.sin(a) * width, z + Math.cos(a) * height];
      }),
    );
    for (let j = 1; j < loops.length; j++) {
      const prev = loops[j - 1], next = loops[j];
      for (let i = 0; i < 8; i++) {
        const k = (i + 1) % 8;
        facet(paint[i], prev[i], prev[k], next[k], next[i]);
      }
    }
    facet("#233148", ...loops[0]);
  }
  const alloy = ["#e8f3ff", "#9caec3", "#486584", "#192c42", "#0a1424", "#273950", "#94adc4", "#cadbec"];
  const graphite = ["#637992", "#2c4766", "#111e30", "#0a1728", "#07111d", "#142437", "#213957", "#476486"];
  const glass = ["#91e8ff", "#277ba8", "#10294b", "#0a192c", "#07111e", "#102039", "#1f5579", "#4fc7ff"];
  for (const side of [-1, 1]) {
    const v = (x, y, z) => [x, side * y, z];
    // Swept, notched wings, inspection panels, lights and twin canted stabilisers.
    facet("#4d6988", v(44,8,0), v(-51,78,-4), v(-79,80,-5), v(-62,36,-3), v(-72,7,0));
    facet("#b9ccdd", v(47,8,1), v(-51,78,-3), v(-68,78,-3), v(-39,24,1));
    facet("#ecf6ff", v(46,9,2), v(-50,77,-2), v(-48,68,-1), v(28,11,3));
    facet("#203b5b", v(10,27,3), v(-52,73,0), v(-56,73,0), v(-22,35,4));
    facet("#4586ab", v(-28,58,0), v(-37,65,0), v(-69,68,0), v(-62,61,0));
    facet("#98efff", v(-44,74,-1), v(-53,81,-1), v(-70,82,-1), v(-69,79,-1));
    facet("#435877", v(-7,9,2),v(-37,50,0),v(-65,48,1),v(-53,10,2));
    facet("#91abc3", v(-17,11,3),v(-42,45,1),v(-59,45,2),v(-51,10,3));
    body(side * 24, [[-81,9,9,1],[-73,11,11,1],[-51,10,11,1],[-26,11,10,1],[5,7,6,1],[29,1,1,1]], alloy);
    body(side * 24, [[-87,8,8,1],[-80,10,10,1],[-74,11,11,1]], graphite);
    facet("#1d3857", v(-15,23,9),v(-69,23,8),v(-85,38,32),v(-72,36,34));
    facet("#bdd5ec", v(-15,23,10),v(-72,36,34),v(-79,37,34),v(-54,26,12));
    facet("#55dafa", v(-58,33,28),v(-72,36,34),v(-83,38,33),v(-80,36,29));
    facet("#0e2136", v(-23,34,5),v(-58,35,6),v(-60,35,0),v(-26,34,0));
    facet("#59d9ff", v(-29,35,4),v(-49,36,5),v(-50,36,3),v(-30,35,2));
    facet("#e99a53", v(-53,24,14), v(-60,24,14), v(-64,35,6), v(-57,35,6));
  }
  body(0, [[-72,11,8,1],[-57,17,13,2],[-14,20,14,2],[26,15,11,2],[68,8,7,1],[103,1,1,-1]], alloy);
  body(0, [[-60,9,4,13],[-34,11,5,14],[16,9,6,14],[43,5,2,11],[52,1,1,9]], graphite);
  body(0, [[-13,10,4,17],[1,10,8,17],[14,9,7,16],[36,5,1,13]], glass);
  facet("#effaff", [38,0,13],[60,6,8],[102,0,0],[60,-6,8]);
  facet("#395775", [44,8,9],[57,8,8],[97,2,1],[60,5,9]);

  function render(t, boost, bank) {
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 360, 275);
    ctx.translate(223, 132 + Math.sin(t * 1.32) * 4);
    const azimuth = .58 + .07 * Math.sin(t * .54) - boost * .23;
    const elevation = .66 + .09 * Math.sin(t * .72);
    const pitch = -.14 - boost * .17;
    ctx.rotate(pitch);
    const c = Math.cos(azimuth), s = Math.sin(azimuth);
    const ce = Math.cos(elevation), se = Math.sin(elevation);
    const roll = Math.sin(t * .93) * .12 + bank;
    const cr = Math.cos(roll), sr = Math.sin(roll);
    const project = ([x, y, z]) => {
      const span = y * cr - z * sr, up = z * cr + y * sr;
      const near = span * c - x * s;
      return [x * c + span * s, near * se - up * ce, near * ce + up * se];
    };
    const faces = hull.map(({color, vertices}) => {
      const points = vertices.map(project);
      return {color, points, depth: points.reduce((sum, p) => sum + p[2], 0) / points.length};
    });
    faces.sort((a,b) => a.depth - b.depth);
    for (const {color, points} of faces) {
      ctx.beginPath();
      for (const [x,y] of points) ctx.lineTo(x,y);
      ctx.closePath();
      ctx.lineWidth = .55;
      ctx.fillStyle = ctx.strokeStyle = color;
      ctx.fill();
      ctx.stroke();
    }
    // Project the engine axis as well, so exhaust follows the bank of the hull.
    ctx.globalCompositeOperation = "lighter";
    for (const side of [-1,1]) {
      const [x,y] = project([-87,24 * side,1]);
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(Math.atan2(-s * se,c));
      const length = 92 + 9 * Math.sin(t * 12 + side) + boost * 68;
      const plume = ctx.createLinearGradient(0,0,-length,0);
      plume.addColorStop(0,"#aafaff");
      plume.addColorStop(.12,"#27bcff");
      plume.addColorStop(.45,"#125bff98");
      plume.addColorStop(1,"#005eff00");
      ctx.fillStyle = plume;
      ctx.shadowColor = "#0088ff";
      ctx.shadowBlur = 19;
      ctx.beginPath();
      ctx.moveTo(0,-6);
      ctx.quadraticCurveTo(-length*.28,-5,-length,0);
      ctx.quadraticCurveTo(-length*.28,5,0,6);
      ctx.fill();
      ctx.fillStyle = "#dffaff";
      ctx.beginPath();
      ctx.ellipse(0,0,4,7,0,0,Math.PI*2);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalCompositeOperation = "source-over";
  }

  // Stars travel along the viewing rays during a flyby. Only allocate the
  // full-size effects layer for a launch, leaving a small canvas at idle.
  const rays = Array.from({ length: 115 }, (_, i) => {
    const angle = i * 2.4;
    return [Math.cos(angle), Math.sin(angle), (i * .7549) % 1];
  });
  function warpField(u) {
    const w = streaks.width, h = streaks.height, reach = Math.max(w,h);
    warp.clearRect(0,0,w,h);
    const strength = Math.sin(Math.PI * u) ** 2;
    warp.lineWidth = 1.2;
    warp.strokeStyle = "rgba(132,213,255," + strength * .72 + ")";
    warp.beginPath();
    for (const [dx,dy,offset] of rays) {
      const r = ((offset + u * 1.45) % 1) ** 2;
      const tip = reach * (.16 + r);
      const tail = tip - (.004 + .14 * r * strength) * reach;
      const x = w * (w > h ? .73 : .5), y = h * (w > h ? .45 : .72);
      warp.moveTo(x + dx * tail, y + dy * tail);
      warp.lineTo(x + dx * tip, y + dy * tip);
    }
    warp.stroke();
  }
  let visible = false, frame, previous = 0, t = 0, flight = null;
  const paused = () => document.body.classList.contains("motion-paused");
  function dock() {
    flight = null;
    craft.style.transform = "";
    launch.removeAttribute("aria-disabled");
    streaks.hidden = true;
    streaks.width = streaks.height = 1;
  }
  function tick(now) {
    const elapsed = previous ? now - previous : 0;
    if (!previous || elapsed >= (flight === null ? 33 : 16)) {
      t += Math.min(75,elapsed) / 1000;
      previous = now;
      let boost = 0, bank = 0;
      if (flight !== null) {
        const k = Math.min(1, (t - flight) / 3.6);
        if (k < .58) {
          const a = k / .58;
          boost = Math.sin(Math.min(1, a * 1.65) * Math.PI * .5);
          bank = .74 * Math.sin(a * Math.PI * 1.25);
          craft.style.transform = 'translate(' + (430*a**3) + '%, ' + (-265*a**3) + '%) scale(' + (1 + .38*Math.sin(a*Math.PI) - .7*a**3) + ')';
        } else {
          const a = (1 - k) / .42;
          boost = a;
          bank = -.45 * Math.sin(a * Math.PI);
          craft.style.transform = 'translate(' + (-385*a**3) + '%, ' + (186*a**3) + '%) scale(' + (1 - .48*a) + ')';
        }
        warpField(k);
        if (k === 1) dock();
      }
      if (flight === null && launch.matches(":hover, :focus-visible")) boost = .32;
      render(t, boost, bank);
    }
    frame = requestAnimationFrame(tick);
  }
  function resume() {
    cancelAnimationFrame(frame);
    previous = 0;
    if (paused() || !visible || document.hidden) {
      dock();
      render(t, 0, 0);
    } else frame = requestAnimationFrame(tick);
  }
  launch.addEventListener("click", () => {
    if (paused() || flight !== null) return;
    flight = t;
    launch.setAttribute("aria-disabled", "true");
    streaks.width = hero.clientWidth;
    streaks.height = hero.clientHeight;
    streaks.hidden = false;
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    resume();
  }).observe(hero);
  document.addEventListener("visibilitychange", resume);
  document.addEventListener("motionchange", resume);
})();
