(() => {
  const $ = (selector) => document.querySelector(selector);
  const choices = [...document.querySelectorAll("input")];
  const prints = [...document.querySelectorAll(".art img")];
  const finishes = {
    Walnut: ["#71452b", "#422418", 30],
    Oak: ["#cb9d65", "#895629", 15],
    Black: ["#292825", "#0b0908", 0],
  };
  const prices = { 45: 84, 60: 138, 75: 202 };
  const wall = $("canvas");
  const ctx = wall.getContext("2d");
  const modal = $("dialog");
  const value = (name) => $('input[name="' + name + '"]:checked').value;
  let active,
    version = 0;

  // A single material sample keeps the plaster and grain consistent between choices.
  const base = document.createElement("canvas");
  base.width = wall.width;
  base.height = wall.height;
  const b = base.getContext("2d");
  let seed = 41;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const plaster = b.createLinearGradient(0, 0, 1500, 1090);
  plaster.addColorStop(0, "#f8efd9");
  plaster.addColorStop(0.6, "#ddceb6");
  plaster.addColorStop(1, "#bbaa92");
  b.fillStyle = plaster;
  b.fillRect(0, 0, 1500, 1230);
  const surface = b.getImageData(0, 0, 1500, 1230);
  for (let i = 0; i < surface.data.length; i += 4) {
    const tone = (random() - 0.5) * 15;
    for (let n = 0; n < 3; n++) surface.data[i + n] += tone;
  }
  b.putImageData(surface, 0, 0);
  // Window light and the soft shadow of a branch fall across the wall.
  b.save();
  b.filter = "blur(18px)";
  b.fillStyle = "#49331833";
  b.transform(1, 0, -0.58, 1, 250, 0);
  b.fillRect(-650, -65, 680, 1600);
  b.fillRect(430, -65, 58, 1600);
  b.fillRect(1400, -65, 900, 1600);
  b.fillRect(-50, 885, 1460, 58);
  b.restore();
  b.save();
  b.filter = "blur(12px)";
  b.fillStyle = "#39230342";
  b.beginPath();
  for (let j = 0; j < 3; j++) {
    const bx = 270 + j * 95,
      by = 445 + j * 189;
    b.moveTo(-55, 1210);
    b.quadraticCurveTo(65, by + 250, bx, by);
    b.quadraticCurveTo(80, by + 250, -24, 1235);
    for (let n = 0; n < 21; n++) {
      const t = n / 20;
      const x = bx * t * t + 110 * t * (1 - t) - 29 * (1 - t),
        y = 1210 * (1 - t) + t * by;
      b.moveTo(x, y);
      const dir = n % 2 ? 1 : -1;
      b.quadraticCurveTo(x + 35 * dir, y - 82, x + dir * (85 + random() * 100), y - 110 + random() * 76);
      b.quadraticCurveTo(x + 75 * dir, y - 10, x, y);
    }
  }
  b.fill();
  b.restore();

  function draw({ picture, finish, width }) {
    ctx.drawImage(base, 0, 0);
    // Use the same pixels per centimetre throughout, including the frame.
    const w = 17 * width,
      h = (w * 2) / 3,
      edge = 27;
    const x = (1500 - w) / 2,
      y = (1230 - h) / 2 - 24;
    const [face, side] = finishes[finish];
    ctx.save();
    ctx.translate(x, y);
    for (const [offset, blur, alpha] of [
      [42, 65, 0.43],
      [14, 18, 0.4],
      [6, 5, 0.35],
    ]) {
      ctx.shadowColor = "rgba(34,18,6," + alpha + ")";
      ctx.shadowOffsetX = offset * 0.56;
      ctx.shadowOffsetY = offset;
      ctx.shadowBlur = blur;
      ctx.fillStyle = side;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.shadowColor = "transparent";
    ctx.fillStyle = face;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < edge; i++) {
      ctx.fillStyle = i % 3 ? "#ffffff14" : "#08000021";
      for (const a of [i, h - 1 - i]) ctx.fillRect(0, a, w, 0.75);
      for (const a of [i, w - 1 - i]) ctx.fillRect(a, i, 0.75, h - 2 * i);
    }
    ctx.fillStyle = "#fff5cf78";
    ctx.fillRect(0, 0, w, 3);
    ctx.fillRect(0, 0, 2, h);
    ctx.fillStyle = side;
    ctx.fillRect(0, h - 5, w, 5);
    ctx.fillRect(w - 4, 0, 4, h);
    ctx.fillRect(edge - 4, edge - 4, w - 2 * edge + 8, h - 2 * edge + 8);
    const paper = ctx.createLinearGradient(0, 0, w, h);
    paper.addColorStop(0, "#fffef6");
    paper.addColorStop(1, "#eae6d9");
    ctx.fillStyle = paper;
    ctx.fillRect(edge, edge, w - 2 * edge, h - 2 * edge);
    const iw = w - 2 * edge - 100,
      ih = (iw * picture.naturalHeight) / picture.naturalWidth;
    ctx.drawImage(picture, (w - iw) / 2, (h - ih) / 2, iw, ih);
    ctx.strokeStyle = "#60543d4a";
    ctx.strokeRect((w - iw) / 2, (h - ih) / 2, iw, ih);
    ctx.beginPath();
    ctx.rect(edge, edge, w - 2 * edge, h - 2 * edge);
    ctx.clip();
    ctx.shadowColor = "#211707ab";
    ctx.shadowOffsetX = 5;
    ctx.shadowOffsetY = 7;
    ctx.shadowBlur = 13;
    ctx.lineWidth = 30;
    ctx.strokeStyle = side;
    ctx.strokeRect(edge - 15, edge - 15, w - 2 * edge + 30, h - 2 * edge + 30);
    ctx.restore();
  }

  async function update() {
    const request = ++version;
    const picture = $(".art input:checked + img");
    const width = Number(value("width")),
      finish = value("finish");
    const price = "S$" + (prices[width] + finishes[finish][2]);
    const label = picture.alt + " · " + finish + " · " + width + " × " + (width * 2) / 3 + " cm";
    $("h1").textContent = picture.alt;
    $("#credit").href = "https://www.metmuseum.org/art/collection/search/" + value("art");
    $("#number").textContent = "0" + (prints.indexOf(picture) + 1) + " / 03";
    $("output").textContent = price;
    wall.setAttribute("aria-label", label);
    $("#save").disabled = true;
    try {
      await picture.decode();
    } catch {
      if (request === version) $(".notice").textContent = "Image unavailable. Try another print.";
      return;
    }
    if (request !== version) return;
    active = { picture, width, finish, price, label };
    draw(active);
    $("#save").disabled = false;
    $(".notice").textContent = "Design demo. Save a PNG with your frame and size.";
  }
  choices.forEach((input) => input.addEventListener("change", update));
  $("#reset").onclick = () => {
    choices.forEach((input) => (input.checked = input.defaultChecked));
    update();
  };
  $("#zoom").onclick = () => {
    const picture = $(".art input:checked + img");
    $("dialog img").src = picture.src;
    $("dialog img").alt = picture.alt;
    modal.showModal();
  };
  $(".close").onclick = () => modal.close();
  $("#save").onclick = () => {
    const sheet = document.createElement("canvas");
    sheet.width = wall.width;
    sheet.height = wall.height + 174;
    const g = sheet.getContext("2d");
    g.fillStyle = "#faf8f2";
    g.fillRect(0, 0, sheet.width, sheet.height);
    g.drawImage(wall, 0, 0);
    g.fillStyle = "#27221c";
    g.font = "42px Fraunces, Georgia";
    g.fillText(active.label, 55, 1305);
    g.textAlign = "right";
    g.fillText(active.price, 1445, 1305);
    g.textAlign = "left";
    g.font = "24px DM, sans-serif";
    g.fillText(
      "Kiso Prints   /   Sample design      •      Katsushika Hokusai, c. 1830–32      •      The Met, Public Domain",
      55,
      1363,
    );
    const a = document.createElement("a");
    a.download = "Kiso-" + value("art") + "-" + active.width + "-" + active.finish + ".png";
    a.href = sheet.toDataURL("image/png");
    a.click();
  };
  update();
})();
