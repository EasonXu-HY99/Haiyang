// Shared navigation keeps the portfolio, archive and individual briefings connected.
const paths = {
  upRight: "M5 19 19 5M5 5h14v14",
  down: "M12 3v18m-7-7 7 7 7-7",
  right: "M3 12h18m-7-7 7 7-7 7",
  left: "M21 12H3m7 7-7-7 7-7",
  download: "M12 2v13m-5-5 5 5 5-5M4 15v5h16v-5",
  mail: "M2 5h20v14H2zM2 5l10 8L22 5",
  linkedin: "M4 9v11M4 4v.3M10 20V9m0 5c0-7 10-7 10 0v6",
  github:
    "M9 22v-4c-6 2-5-3-7-3m13 7v-4c0-1-.4-1.8-1-2.2 3.5-.4 7-1.7 7-6.7 0-1.5-.5-2.8-1.5-3.8.2-.8.4-2-.2-3.4-1.4 0-3 .7-4 1.5a14 14 0 0 0-6.6 0C7.5 2.5 6 2 4.6 2c-.5 1.4-.4 2.5-.1 3.3C3.5 6.4 3 7.6 3 9c0 5 3.4 6.4 7 6.8-.5.4-1 1.1-1 2.2",
  globe: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c6 4 6 16 0 20-6-4-6-16 0-20Z",
  network: "M12 3a3 3 0 1 0 .01 0M5 16a3 3 0 1 0 .01 0M19 16a3 3 0 1 0 .01 0M6 16l4-7m4 0 4 7M8 19h8",
  reset: "M3 10a9 9 0 1 1 1 7M3 4v6h6",
  drag: "M2 12h20m-4-4 4 4-4 4M6 8l-4 4 4 4M12 2v20m-4-4 4 4 4-4M8 6l4-4 4 4",
  search: "M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0",
  pulse: "M1 12h5l3-9 5 18 3-9h6",
  copy: "M9 8h12v13H9zM4 16H3V3h12v1",
  link: "M9 15l6-6m-6 1-4 4a4 4 0 0 0 5 6l4-4m-4-8 4-4a4 4 0 0 1 6 5l-4 4",
  close: "M5 5l14 14M19 5 5 19",
  menu: "M2 8h20M2 16h20",
  pause: "M8 5v14M16 5v14",
  play: "M6 4v16l14-8Z",
};
export const icon = (name) => {
  if (!paths[name]) throw Error("Missing icon " + name);
  return `<svg class="icon i-${name}" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
};
const logo =
  '<a class="wordmark" href="/" aria-label="Haiyang Xu home"><img src="/assets/favicon.svg" width="66" height="31" alt="HX"></a>';
export function header(journal = false) {
  const root = journal ? "/" : "";
  return `<div class="reading-progress" aria-hidden="true"></div>
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header">
    <div class="nav-inner">
    ${logo}
    <nav id="main-nav" aria-label="Main navigation">
    ${["Home", "About", "Experience", "Expertise", "Work"].map((label) => `<a href="${root}#${label.toLowerCase()}"${!journal && label === "Home" ? ' aria-current="location"' : ""}>${label}</a>`).join("")}
    <a href="/ai.html" class="nav-blog"${journal ? ' aria-current="page"' : ""}>AI Journal</a>
    </nav>
    <div class="nav-tools">
      <button class="open-search icon-btn" type="button" title="Search site (Ctrl or ⌘ K)" aria-label="Search site" hidden>${icon("search")}</button>
      <a class="button contact-button" href="${root}#contact">Contact ${icon("upRight")}</a>
      <button class="menu-toggle icon-btn" aria-label="Menu" aria-expanded="false" aria-controls="main-nav" hidden>${icon("menu")}${icon("close")}</button>
    </div></div>
  </header>
  <dialog id="finder" aria-label="Site search">
    <form method="dialog">${icon("search")}<input type="search" aria-label="Find sections or briefings" placeholder="Search sections and briefings" autocomplete="off"><button aria-label="Close search" class="icon-btn">${icon("close")}</button></form>
    <div class="results"></div>
    <small>↑ ↓ &nbsp; Navigate &nbsp; · &nbsp; Enter &nbsp; Open &nbsp; · &nbsp; Esc &nbsp; Close</small>
  </dialog>`;
}
export const footer = `<footer class="wrap footer">${logo}<p>© ${new Date().getFullYear()} Haiyang Xu</p>
<button class="motion-toggle" type="button" hidden>Pause motion</button>
<a href="#main">Back to top ↑</a></footer>`;
export const head = `<meta name="theme-color" content="#030508">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/assets/manrope.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/portfolio.css">
<script src="/assets/portfolio.js" defer></script>
<script src="/assets/sky.js" defer></script>
<script src="/assets/flight.js" defer></script>`;
