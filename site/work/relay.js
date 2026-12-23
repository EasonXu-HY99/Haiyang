// Fictional, self-contained training records. Nothing is sent to a live system.
const cases = [
  {
    id: "1042",
    name: "New inbox rule",
    level: "High",
    question:
      "A new rule sends a copy of incoming mail outside the company. Trace the four events to decide whether the change was authorised.",
    events: [
      [
        "Sign-in",
        "09:12",
        "user",
        "Identity log",
        "Kai signed in to the mail portal from a new browser. The sign-in succeeded after a verification prompt.",
      ],
      [
        "Device",
        "09:13",
        "device",
        "Device inventory",
        "The browser session has no device record. Kai’s assigned laptop is still active in a different session.",
      ],
      [
        "Mailbox",
        "09:16",
        "mail",
        "Mail audit",
        "The new browser session created a forwarding rule for all invoices. The destination is an external mailbox.",
      ],
      [
        "Reply",
        "09:23",
        "chat",
        "Service desk",
        "Kai confirmed by phone that they did not sign in from a new browser or request any forwarding rule.",
      ],
    ],
    answer: 2,
    explanation:
      "The account owner denied both actions, and the audit log ties the forwarding rule to that session. Escalate for investigation of possible unauthorised mailbox access. The initial sign-in alone would have been inconclusive.",
  },
  {
    id: "1043",
    name: "Bulk file transfer",
    level: "Medium",
    question:
      "A service account moved 840 files before the office opened. Check the source, timing and destination against its approved work.",
    events: [
      [
        "Account",
        "06:30",
        "user",
        "Identity log",
        "The cataloguing service signed in from its assigned internal worker, ARCH-02.",
      ],
      [
        "Job",
        "06:31",
        "device",
        "Job history",
        "ARCH-02 began the scheduled catalogue migration. Its run identifier is JOB-071.",
      ],
      [
        "Storage",
        "06:44",
        "files",
        "Storage log",
        "JOB-071 copied 840 public brochure files to the internal archive. No other destination appears in the run.",
      ],
      [
        "Approval",
        "06:47",
        "check",
        "Change record",
        "The approved ticket lists JOB-071, worker ARCH-02 and the same 840 files. It allows the internal transfer from 06:30 to 07:00.",
      ],
    ],
    answer: 0,
    explanation:
      "The account, worker, file set, destination and timing all match the approved change. Record the matching job and approval, then close this simulated alert as expected activity.",
  },
  {
    id: "1044",
    name: "Location change",
    level: "Medium",
    question:
      "Mira’s account appears in two regions minutes apart. Find out what the records establish and what remains uncertain.",
    events: [
      [
        "Office",
        "14:02",
        "device",
        "Office network",
        "A sign-in from the Singapore office used Mira’s registered laptop.",
      ],
      [
        "Sign-in",
        "14:10",
        "user",
        "Identity log",
        "The next successful sign-in appears to come from Sydney. The record contains no device identifier.",
      ],
      [
        "Network",
        "14:11",
        "network",
        "Network directory",
        "The company operates a Sydney VPN exit. The directory does not include the exit address for this session.",
      ],
      [
        "Ticket",
        "14:17",
        "chat",
        "Service desk",
        "Mira has not replied yet. The network team has not supplied the session logs and there are no further events in this case.",
      ],
    ],
    answer: 1,
    explanation:
      "The VPN might explain the change, but no record links this sign-in to it. Request the VPN session record and confirmation from Mira before treating the sign-in as either approved or malicious.",
  },
];
const icons = {
  user: '<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2Z"/>',
  device: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4m-5 0h10"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m3 5 9 8 9-8"/>',
  chat: '<path d="M3 3h18v15H9l-6 4Zm5 6h8m-8 4h5"/>',
  files: '<path d="M2 5h8l2 3h10v12H2Z"/>',
  check: '<circle cx="12" cy="12" r="10"/><path d="m7 12 3 3 7-7"/>',
  network: '<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4" ry="10"/><path d="M2 12h20"/>',
};
const $ = (selector) => document.querySelector(selector);
const choices = [...$("#options").children];
let active = 0;
const state = cases.map(() => ({ read: new Set(), event: 0, decision: null }));
function nodeArt(icon) {
  return `<svg viewBox="0 0 112 96" aria-hidden="true">
    <path d="M2 58 56 29 110 58 56 88Z" stroke="var(--beam)" fill="none" opacity=".65"/>
    <path d="M10 48 56 23 102 48V60L56 86 10 60Z" fill="var(--beam)" opacity=".38"/>
    <path d="M10 51 56 76 102 51M10 56 56 81 102 56" stroke="var(--beam)" fill="none"/>
    <path d="M14 40 56 18 98 40V50L56 73 14 50Z" fill="#171f45" stroke="var(--beam)"/>
    <path d="M14 40 56 17 98 40 56 63Z" fill="var(--beam)"/>
    <path d="M14 40 56 17 98 40 56 63Z" fill="#fff" opacity=".14" stroke="#fff"/>
    <path d="M65 63 77 56" stroke="var(--beam)" stroke-width="2"/>
    <g transform="translate(43 26) scale(1.1)" stroke="#111531" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.1" fill="none">${icons[icon]}</g>
  </svg>`;
}
function updateQueue() {
  const reviewed = state.filter((item) => item.decision !== null).length;
  $("#progress").textContent = reviewed + " / " + cases.length + " reviewed";
  $("#report").disabled = !reviewed;
  [...$("#queue").children].forEach((button, i) => {
    button.setAttribute("aria-pressed", i === active);
    const done = state[i].decision !== null;
    button.querySelector("em").textContent = done ? "Reviewed" : cases[i].level;
    button.style.setProperty("--dot", done ? "#128574" : cases[i].level === "High" ? "#e25939" : "#e39c1b");
  });
}
function evidence(index) {
  const item = state[active],
    current = cases[active];
  item.read.add(index);
  item.event = index;
  [...$("#nodes").children].forEach((b, i) => b.setAttribute("aria-pressed", index === i));
  const [, time, , source, fact] = current.events[index];
  $("#source").textContent = source + " · " + time + " SGT";
  $("#fact").textContent = fact;
  $("#examined").textContent = item.read.size + " of 4 read";
}
function chooseCase(index) {
  active = index;
  const current = cases[index];
  $("#case-id").textContent = "CASE " + current.id;
  $("#subject").textContent = current.name;
  $("#prompt").textContent = current.question;
  $("#nodes").replaceChildren(
    ...current.events.map(([label, time, icon], i) => {
      const b = document.createElement("button");
      b.style.setProperty("--i", i);
      b.style.setProperty("--y", 7 + ([65, 107, 44, 89][i] / 138) * 56 + "%");
      b.innerHTML = nodeArt(icon) + "<b>" + label + "</b><span>" + time + "</span>";
      b.onclick = () => evidence(i);
      return b;
    }),
  );
  evidence(state[index].event);
  review();
}
function review() {
  updateQueue();
  const current = cases[active],
    decision = state[active].decision;
  choices.forEach((btn, i) => {
    btn.disabled = decision !== null;
    btn.setAttribute("aria-pressed", i === decision);
  });
  $("#review").hidden = decision === null;
  if (decision === null) return;
  const complete = state.every((item) => item.decision !== null);
  const score = state.filter((item, i) => item.decision === cases[i].answer).length;
  $("#outcome").textContent =
    decision === current.answer
      ? "Your call matches the review."
      : "Recommended action · " + choices[current.answer].textContent;
  $("#reason").textContent =
    current.explanation + (complete ? " You matched " + score + " of 3 reviews." : "");
  $("#next-case").textContent = complete ? "Save report ↓" : "Next open case →";
}
choices.forEach(
  (btn, i) =>
    (btn.onclick = () => {
      state[active].decision = i;
      review();
      $("#review").focus({ preventScroll: true });
      $("#review").scrollIntoView({ block: "nearest" });
    }),
);
$("#next-case").onclick = () => {
  const next = state.findIndex((item) => item.decision === null);
  if (next === -1) return saveReport();
  chooseCase(next);
  $(".workspace").scrollIntoView({ block: "nearest" });
  $("#nodes button").focus({ preventScroll: true });
};
function saveReport() {
  const lines = ["Relay security triage lab", "Fictional cases · All times SGT", ""];
  cases.forEach((item, i) => {
    const result = state[i];
    if (result.decision === null) return;
    lines.push(
      item.id + " · " + item.name,
      "Your decision — " + choices[result.decision].textContent,
      "Review — " + choices[item.answer].textContent,
      item.explanation,
      "Evidence",
    );
    for (const [, time, , source, fact] of item.events) lines.push(time + " " + source + " — " + fact);
    lines.push("");
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" }));
  a.download = "Relay-case-review.txt";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
$("#report").onclick = saveReport;
const dialog = $("dialog");
$("#restart").onclick = () => dialog.showModal();
dialog.onclose = () => {
  if (dialog.returnValue !== "restart") return;
  dialog.returnValue = "";
  state.forEach((item) => {
    item.decision = null;
    item.event = 0;
    item.read.clear();
  });
  chooseCase(0);
};
cases.forEach(({ id, name }, i) => {
  const btn = document.createElement("button");
  btn.innerHTML = "<span>#" + id + " <em></em></span><strong>" + name + "</strong>";
  btn.onclick = () => chooseCase(i);
  $("#queue").append(btn);
});
chooseCase(0);
