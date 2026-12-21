(() => {
  const $ = (selector) => document.querySelector(selector);
  const rate = 44100,
    tau = Math.PI * 2;
  // Each row is a 16-bit pattern, with the first step on the left.
  const grooves = [
    [
      110,
      "1000100010101000",
      "0000100000001000",
      "1010101110101011",
      "0000100000001000",
      "0000001001000010",
      "0010000000100000",
    ],
    [
      92,
      "1000001001010000",
      "0000100000001010",
      "1010101000101010",
      "0000000000001000",
      "0010000001000010",
      "0001000000010000",
    ],
    [
      132,
      "1000100010001000",
      "0000100000001000",
      "1110111011101110",
      "0010000000100000",
      "0000010100000110",
      "0100001001000010",
    ],
  ];
  const voices = [
    ["Kick", "#c0ff78", "M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M9 12h6"],
    ["Snare", "#ad99ff", "M2 8l19-3 1 11-19 3zM3 11l18-3M5 4l9 3"],
    ["Hi-hat", "#62dcfa", "M2 9h20M2 13h20M12 3v18"],
    ["Clap", "#ff8fae", "m4 15 5-7m-1 9 6-11m-1 12 6-10m-2 10 4-6"],
    ["Tom", "#ffa764", "M3 8q9-6 18 0v9q-9 6-18 0zM3 8q9 6 18 0"],
    ["Bell", "#f7da6e", "M3 16h18l-4-10h-10zM10 20h4m-2-17v3"],
  ];
  let muted,
    steps,
    undo = [];
  const padRows = [],
    trackButtons = [],
    numbers = [];
  const toolbar = $("#pads"),
    tempo = $("#tempo"),
    volume = $("#volume");
  const stepsBar = document.createElement("div");
  stepsBar.className = "steps pad-row";
  stepsBar.innerHTML = "<span>Sound</span>";
  for (let i = 0; i < 16; i++) {
    const num = document.createElement("span");
    num.textContent = i + 1;
    numbers.push(num);
    stepsBar.append(num);
  }
  toolbar.append(stepsBar);
  voices.forEach(([name, color, icon], r) => {
    const row = document.createElement("div");
    row.className = "pad-row";
    row.style.setProperty("--voice", color);
    const sound = document.createElement("button");
    sound.innerHTML =
      '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="' +
      icon +
      '"/></svg>' +
      name;
    sound.className = "sound";
    sound.setAttribute("aria-label", "Mute " + name);
    sound.onclick = () => {
      remember();
      muted[r] = !muted[r];
      refresh();
    };
    trackButtons.push(sound);
    row.append(sound);
    const buttons = [];
    for (let i = 0; i < 16; i++) {
      const pad = document.createElement("button");
      pad.className = "pad";
      pad.setAttribute("aria-label", name + " step " + (i + 1));
      pad.onclick = () => {
        remember();
        steps[r][i] = !steps[r][i];
        refresh();
        if (steps[r][i] && !muted[r] && !playing) {
          enableAudio()
            .then(() => playSound(r, context.currentTime))
            .catch(failure);
        }
      };
      pad.onkeydown = (event) => {
        const direction = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[
          event.key
        ];
        if (!direction) return;
        event.preventDefault();
        const column = (i + direction[1] + 16) % 16;
        selectBank(column < 8 ? 0 : 1);
        padRows[(r + direction[0] + voices.length) % voices.length][column].focus();
      };
      buttons.push(pad);
      row.append(pad);
    }
    padRows.push(buttons);
    toolbar.append(row);
  });

  function selectBank(bank) {
    toolbar.dataset.bank = bank;
    document
      .querySelectorAll(".bank button")
      .forEach((button) => button.setAttribute("aria-pressed", button.dataset.bank === String(bank)));
  }
  document
    .querySelectorAll(".bank button")
    .forEach((button) => (button.onclick = () => selectBank(button.dataset.bank)));

  // Synthesize six percussion samples locally. Both the audio player and the WAV
  // writer use these exact samples, including the tail across the loop boundary.
  let seed = 1920;
  const noise = () => (seed = (seed * 16807) % 2147483647) / 1073741824 - 1;
  function synthesize(r) {
    const result = new Float32Array(Math.ceil(rate * [0.46, 0.26, 0.105, 0.24, 0.36, 0.29][r]));
    let previous = 0;
    for (let i = 0; i < result.length; i++) {
      const t = i / rate,
        n = noise(),
        bright = n - previous;
      previous = n;
      const decay = (speed) => Math.exp(-t * speed);
      const tone = (hz) => Math.sin(tau * hz * t);
      let value;
      if (r === 0) value = 0.68 * Math.sin(tau * (49 * t + 2.15 * (1 - decay(61)))) * decay(10);
      if (r === 1) value = (0.32 * n + 0.26 * tone(186) * decay(9)) * decay(21);
      if (r === 2) value = (0.102 * bright + 0.034 * tone(8327)) * decay(49);
      if (r === 3) value = 0.13 * bright * (t < 0.035 ? Math.exp(-240 * (t % 0.011)) : decay(20) * 1.9);
      if (r === 4) value = 0.36 * Math.sin(tau * (102 * t + 0.85 * (1 - decay(38)))) * decay(14);
      if (r === 5) value = 0.105 * (tone(552) + tone(829)) * decay(19);
      result[i] = value * Math.min(1, i / 20, (result.length - i) / 180);
    }
    return result;
  }
  const samples = voices.map((_, r) => synthesize(r));
  let context,
    master,
    buffers,
    playing = false,
    timer,
    nextTime,
    nextStep,
    frame,
    queue = [];
  const active = new Set();
  const play = $("#play");
  const scope = $("canvas"),
    pen = scope.getContext("2d");
  const gain = () => Number(volume.value) / 125;
  const interval = () => 15 / Number(tempo.value);
  async function enableAudio() {
    if (!context) {
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = gain();
      master.connect(context.destination);
      buffers = samples.map((sample) => {
        const b = context.createBuffer(1, sample.length, rate);
        b.copyToChannel(sample, 0);
        return b;
      });
    }
    if (context.state !== "running") await context.resume();
  }
  function playSound(r, time) {
    const source = context.createBufferSource();
    source.buffer = buffers[r];
    source.connect(master);
    active.add(source);
    source.onended = () => active.delete(source);
    source.start(time);
  }
  function showBeat(i) {
    numbers.forEach((num, j) => num.classList.toggle("on", j === i));
    padRows.forEach((row) => row.forEach((pad, j) => pad.classList.toggle("on", j === i)));
    $("#counter b").textContent = String(Math.max(i + 1, 1)).padStart(2, "0");
    pen.clearRect(0, 0, 500, 125);
    for (let j = 0; j < 64; j++) {
      const n = Math.floor(j / 4);
      const weight = steps.reduce((v, row, r) => v + (row[n] && !muted[r] ? 1 : 0), 0);
      const h = 4 + (weight * 18 + 4) * (0.55 + 0.45 * Math.cos(j * 3.9));
      pen.fillStyle = i < 0 || n === i ? "#bcff78" : "#587650";
      pen.fillRect(j * 7.8 + 1, (125 - h) / 2, 4.3, h);
    }
  }
  function schedule() {
    // Schedule from the audio clock so layout and timer jitter cannot move beats.
    const now = context.currentTime;
    if (nextTime < now - 0.1) nextTime = now + 0.015;
    while (nextTime < now + 0.08) {
      steps.forEach((row, r) => {
        if (!muted[r] && row[nextStep]) playSound(r, nextTime);
      });
      queue.push([nextTime, nextStep]);
      nextStep = (nextStep + 1) % 16;
      nextTime += interval();
    }
  }
  function highlight() {
    while (queue.length && queue[0][0] <= context.currentTime) showBeat(queue.shift()[1]);
    frame = requestAnimationFrame(highlight);
  }
  function stop() {
    playing = false;
    clearInterval(timer);
    cancelAnimationFrame(frame);
    for (const node of active) node.stop();
    active.clear();
    queue = [];
    play.title = "Play loop";
    play.setAttribute("aria-label", play.title);
    play.querySelector("path").setAttribute("d", "M6 3 21 12 6 21Z");
    showBeat(-1);
  }
  function failure() {
    stop();
    $("#message").textContent = "Audio is unavailable in this browser. You can still export a WAV.";
  }
  play.onclick = async () => {
    if (playing) return stop();
    playing = true;
    try {
      await enableAudio();
      if (!playing) return;
      play.title = "Stop loop";
      play.setAttribute("aria-label", play.title);
      play.querySelector("path").setAttribute("d", "M5 5H19V19H5Z");
      nextStep = 0;
      nextTime = context.currentTime + 0.02;
      schedule();
      timer = setInterval(schedule, 25);
      highlight();
    } catch {
      failure();
    }
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
  window.addEventListener("pagehide", stop);
  document.addEventListener("keydown", (e) => {
    if (e.code === "Space" && !e.repeat && !e.target.closest("input,button,a,select")) {
      e.preventDefault();
      play.click();
    }
  });

  function refresh() {
    trackButtons.forEach((button, r) => {
      button.setAttribute("aria-pressed", muted[r]);
      button.title = (muted[r] ? "Unmute " : "Mute ") + voices[r][0];
      padRows[r].forEach((pad, i) => pad.setAttribute("aria-pressed", steps[r][i]));
    });
    $("output[for=tempo]").textContent = tempo.value + " BPM";
    $("output[for=volume]").textContent = volume.value + "%";
    if (master) master.gain.setTargetAtTime(gain(), context.currentTime, 0.012);
    $("#undo").disabled = !undo.length;
    $("#message").textContent = "";
    if (!playing) showBeat(-1);
  }
  function remember() {
    undo.push({ steps: steps.map((row) => row.slice()), muted: muted.slice(), tempo: tempo.value });
    if (undo.length > 80) undo.shift();
  }
  function reset() {
    const [bpm, ...pattern] = grooves[$("#pattern").selectedIndex];
    tempo.value = bpm;
    steps = pattern.map((row) => [...row].map((s) => s === "1"));
    muted = voices.map(() => false);
    selectBank(0);
    refresh();
  }
  $("#pattern").onchange = () => {
    undo = [];
    reset();
  };
  $("#reset").onclick = () => {
    remember();
    reset();
  };
  $("#clear").onclick = () => {
    remember();
    steps.forEach((row) => row.fill(false));
    refresh();
  };
  $("#undo").onclick = () => {
    const state = undo.pop();
    steps = state.steps;
    muted = state.muted;
    tempo.value = state.tempo;
    refresh();
  };
  tempo.oninput = volume.oninput = refresh;
  reset();

  $("#download").onclick = () => {
    const length = Math.round(rate * interval() * 16);
    const mix = new Float32Array(length);
    steps.forEach((row, r) => {
      if (muted[r]) return;
      row.forEach((on, i) => {
        if (!on) return;
        const start = Math.round(rate * interval() * i);
        samples[r].forEach((v, j) => (mix[(start + j) % length] += v * gain()));
      });
    });
    if (!mix.some((v) => v !== 0)) {
      $("#message").textContent = "Turn up the volume and add a hit to an unmuted row before exporting.";
      return;
    }
    const data = new DataView(new ArrayBuffer(44 + length * 2));
    const text = (offset, word) => [...word].forEach((c, j) => data.setUint8(offset + j, c.charCodeAt(0)));
    const int = (offset, n) => data.setUint32(offset, n, true);
    text(0, "RIFF");
    int(4, data.byteLength - 8);
    text(8, "WAVEfmt ");
    int(16, 16);
    data.setUint16(20, 1, true);
    data.setUint16(22, 1, true);
    int(24, rate);
    int(28, rate * 2);
    data.setUint16(32, 2, true);
    data.setUint16(34, 16, true);
    text(36, "data");
    int(40, length * 2);
    mix.forEach((v, i) => data.setInt16(44 + i * 2, Math.round(Math.min(1, Math.max(-1, v)) * 32767), true));
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([data], { type: "audio/wav" }));
    link.download = "Loopline-" + tempo.value + "bpm.wav";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  };
})();
