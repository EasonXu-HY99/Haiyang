const $ = (selector) => document.querySelector(selector);
const films = [
  {
    title: "Northbound",
    genre: "Adventure",
    length: "1 h 48 min",
    times: ["14:30", "17:15", "20:00"],
    art: "A cable car crosses snow-covered mountains under a vermilion sun.",
  },
  {
    title: "Low Tide",
    genre: "Mystery",
    length: "1 h 36 min",
    times: ["13:00", "16:45", "19:30"],
    art: "A lighthouse casts a beam over a dark teal sea.",
  },
  {
    title: "After Hours",
    genre: "Romance",
    length: "1 h 54 min",
    times: ["15:00", "18:30", "21:15"],
    art: "A train crosses a city of glowing windows at dusk.",
  },
];
let film = 0,
  time = 1;
const picks = new Map();
const key = () => film * 3 + time;
const selected = () => picks.get(key());
const ordered = () => Array.from(selected()).sort().join(", ");
const poster = $("#poster");

// Three original screen-print style illustrations, also used on the ticket.
function drawPoster() {
  const c = poster.getContext("2d");
  let seed = 73;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rect = (colour, x, y, w, h) => {
    c.fillStyle = colour;
    c.fillRect(x, y, w, h);
  };
  const path = (colour, d) => {
    c.fillStyle = colour;
    c.fill(new Path2D(d));
  };
  const circle = (colour, x, y, r) => {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = colour;
    c.fill();
  };
  const cream = "#fff0c4",
    navy = "#102b35";
  if (film === 0) {
    rect("#f9d59c", 0, 0, 900, 1260);
    circle("#ea472b", 592, 477, 232);
    path("#e98c54", "M0 680L206 423 290 539 370 480 527 681 689 549 900 723V1260H0Z");
    path("#517277", "M0 496L100 566 236 698 358 577 515 769 664 658 756 509 900 390V1260H0Z");
    path(
      cream,
      "M0 496L100 566 236 698 108 616 129 656 0 568ZM358 577L515 769 401 657 401 693 351 629 312 661ZM900 390L756 509 664 658 766 577 764 624 823 541 839 562 900 483Z",
    );
    path("#214653", "M0 750L161 648 323 847 421 788 518 890 612 766 675 810 900 572V1260H0Z");
    path(navy, "M0 769L402 1080 630 1020 900 812V1260H0Z");
    for (let i = 0; i < 240; i++) {
      const x = rand() * 900,
        y = 1110 - Math.abs(x - 458) * 0.64 + rand() * 85;
      const h = rand() * 132 + 46;
      path(navy, `M${x} ${y - h}l${-h * 0.14} ${h}h${h * 0.28}Z`);
    }
    c.save();
    c.translate(339, 516);
    c.rotate(-0.34);
    rect(navy, -550, -4, 1300, 7);
    rect(navy, -550, 9, 1300, 3);
    rect(navy, -38, -12, 79, 24);
    c.restore();
    path(navy, "M336 519L351 515 363 580 407 588 407 608 349 596Z");
    path("#e74723", "M303 607L399 582 466 598 497 722 390 759 307 732Z");
    path("#862922", "M399 582L466 598 497 722 415 699Z");
    path(
      navy,
      "M296 598L398 574 474 593 468 607 398 590 296 614ZM314 626L349 618 353 677 314 685ZM357 615L394 606 402 665 362 675ZM410 606L455 616 468 669 418 660Z",
    );
    path(cream, "M306 700L409 679 411 688 306 710Z");
  } else if (film === 1) {
    rect("#063644", 0, 0, 900, 1260);
    circle("#ff9366", 614, 430, 145);
    for (let i = 0; i < 170; i++) circle(cream, rand() * 900, rand() * 620, rand() * 2);
    path("#e8c18a", "M250 494L900 377 900 585Z");
    rect("#419293", 0, 754, 900, 506);
    for (let i = 0; i < 125; i++)
      rect(
        ["#11495a", "#84b7ac", "#f9c791"][i % 3],
        rand() * 870,
        760 + rand() * 442,
        rand() * 140 + 18,
        rand() * 6 + 1,
      );
    path(
      "#082432",
      "M0 652L185 701 275 760 420 778 529 883 430 901 0 989ZM0 1260V1130L375 1041 579 981 900 1005V1260Z",
    );
    path(cream, "M204 517L267 517 300 798H173Z");
    path("#ea5734", "M194 598H276L284 670H186ZM174 794H299L303 823H169ZM182 462L238 414 292 462Z");
    rect("#eb5834", 197, 462, 76, 62);
    rect(cream, 213, 469, 45, 45);
    rect("#082432", 174, 521, 126, 12);
    rect("#082432", 215, 739, 37, 59);
  } else {
    rect("#f69076", 0, 0, 900, 1260);
    circle("#ffd09a", 431, 495, 200);
    for (let j = 0; j < 3; j++) {
      for (let x = -20; x < 900;) {
        const w = 64 + rand() * 111,
          y = 345 + rand() * 320 + j * 149;
        const shade = ["#ac4762", "#69294b", "#2b1e3b"][j];
        rect(shade, x, y, w, 1260 - y);
        rect(shade, x + 27, y - 33, 4, 34);
        for (let i = x + 12; i < x + w - 14; i += 23)
          for (let k = y + 21; k < 1110; k += 34)
            if (rand() < 0.35) rect(j === 2 ? "#ff9f52" : "#ffc882", i, k, 10, 17);
        x += w + 10;
      }
    }
    rect("#261730", 0, 977, 900, 283);
    c.save();
    c.translate(0, 846);
    c.rotate(0.077);
    for (let x = -70; x < 903; x += 245) {
      rect("#c33832", x, 0, 238, 99);
      rect("#ffcb84", x, 0, 238, 73);
      for (let i = 0; i < 6; i++) rect("#331635", x + 11 + i * 37, 11, 28, 42);
    }
    rect("#291a37", 0, 100, 1000, 28);
    c.restore();
  }
  c.textAlign = "center";
  c.fillStyle = film === 1 ? cream : "#30212b";
  c.font = "bold 24px DM";
  c.fillText("M A T I N É E     P I C T U R E S", 450, 77);
  c.font = "128px Fraunces, Georgia";
  c.fillText(films[film].title, 450, 215, 806);
  c.fillStyle = cream;
  c.font = "bold 27px DM";
  c.fillText(films[film].genre + "    /    " + films[film].length, 450, 1188);
  const pixels = c.getImageData(0, 0, 900, 1260);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const grain = (rand() - 0.5) * 26;
    for (let j = i; j < i + 3; j++) pixels.data[j] += grain;
  }
  c.putImageData(pixels, 0, 0);
  poster.setAttribute("aria-label", films[film].title + ". " + films[film].art);
}

function updateBill() {
  const count = selected().size;
  $("#total").textContent = count
    ? count + (count === 1 ? " seat" : " seats") + " · S$" + count * 14
    : "Choose your seats";
  $("#selection").textContent = count ? ordered() : "Up to six per screening";
  $("#preview").disabled = !count;
  document.querySelectorAll("#seats button:enabled").forEach((b) => {
    b.setAttribute("aria-pressed", selected().has(b.value));
  });
}
function chooseTime(index) {
  time = index;
  if (!picks.has(key())) picks.set(key(), new Set());
  Array.from($("#times").children).forEach((btn, i) => btn.setAttribute("aria-pressed", i === time));
  $("#seats").replaceChildren();
  for (const [r, row] of Array.from("ABCDEF").entries()) {
    for (let i = 0; i <= 10; i++) {
      if (i === 5 || i === 0 || i === 10) {
        const label = document.createElement("span");
        if (i !== 5) label.textContent = row;
        label.setAttribute("aria-hidden", "true");
        $("#seats").append(label);
        continue;
      }
      const number = i < 5 ? i : i - 1,
        code = row + number;
      const seat = document.createElement("button");
      seat.disabled = (r * r * 13 + number * 7 + key() * 9 + r * number * 2) % 23 < 6;
      seat.value = code;
      seat.textContent = number;
      seat.title = seat.ariaLabel = code + (seat.disabled ? " occupied" : "");
      seat.onclick = () => {
        if (selected().has(code)) selected().delete(code);
        else if (selected().size < 6) selected().add(code);
        else {
          $("#selection").textContent = "Six seats selected. Deselect one to change.";
          return;
        }
        updateBill();
      };
      $("#seats").append(seat);
    }
  }
  updateBill();
}
function chooseFilm(index) {
  film = index;
  const data = films[film];
  Array.from($("#films").children).forEach((btn, i) => btn.setAttribute("aria-pressed", i === film));
  $("#film").textContent = data.title;
  $("#info").textContent = data.genre + " · " + data.length + " · Hall " + (film + 1);
  $("#times").replaceChildren(
    ...data.times.map((value, i) => {
      const btn = document.createElement("button");
      btn.textContent = value;
      btn.onclick = () => chooseTime(i);
      return btn;
    }),
  );
  chooseTime(1);
  drawPoster();
}

const dialog = $("dialog");
$("#preview").onclick = () => {
  const ticket = $("#ticket"),
    c = ticket.getContext("2d"),
    data = films[film];
  c.fillStyle = "#411e21";
  c.fillRect(0, 0, 1440, 640);
  c.drawImage(poster, 22, 22, 426, 596);
  c.fillStyle = "#ffe6b4";
  c.font = "46px Fraunces, Georgia";
  c.fillText("✳  Matinée", 512, 104);
  c.font = "114px Fraunces, Georgia";
  c.fillText(data.title, 512, 264, 850);
  c.font = "bold 43px DM";
  c.fillText(data.times[time] + "     /     Hall " + (film + 1), 512, 365);
  c.fillText("Seats    " + ordered(), 512, 440, 838);
  c.fillStyle = "#f3ab81";
  for (let i = 505; i < 1370; i += 22) c.fillRect(i, 501, 12, 3);
  c.font = "32px DM";
  c.fillText("Souvenir only     ·     No admission", 512, 572);
  ticket.setAttribute(
    "aria-label",
    data.title + ", " + data.times[time] + ", Hall " + (film + 1) + ", seats " + ordered(),
  );
  $("#download").href = ticket.toDataURL("image/png");
  $("#download").download = "Matinee-" + data.title.replaceAll(" ", "-") + ".png";
  dialog.showModal();
};
$(".close").onclick = () => dialog.close();
films.forEach((f, i) => {
  const btn = document.createElement("button");
  btn.textContent = f.title;
  btn.onclick = () => chooseFilm(i);
  $("#films").append(btn);
});
chooseFilm(0);
document.fonts.ready.then(drawPoster);
