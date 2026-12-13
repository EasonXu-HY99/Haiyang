const dialog = document.querySelector("dialog");
const form = dialog.querySelector("form");
const preview = dialog.querySelector("section");
const { day, choice, slot } = form.elements;
function edit() {
  form.hidden = false;
  preview.hidden = true;
}
document.querySelectorAll("[data-book]").forEach(
  (button) =>
    (button.onclick = () => {
      edit();
      if (button.dataset.book)
        choice.selectedIndex = Number(button.dataset.book);
      day.min = new Date().toLocaleDateString("sv-SE", {
        timeZone: "Asia/Singapore",
      });
      dialog.showModal();
    }),
);
dialog.querySelector(".close").onclick = () => dialog.close();
dialog.querySelector(".edit").onclick = edit;
day.oninput = () => day.setCustomValidity("");
form.onsubmit = (e) => {
  e.preventDefault();
  if (day.valueAsDate.getUTCDay() === 1) {
    day.setCustomValidity("Closed on Mondays. Please choose another day.");
    day.reportValidity();
    return;
  }
  preview.querySelector("p").textContent =
    choice.value + " · " + day.value + " at " + slot.value + " SGT";
  const share = preview.querySelector("#share");
  if (share) {
    const message = "Rosso Osteria · Demo reservation request · " + preview.querySelector("p").textContent;
    share.href = "https://wa.me/?text=" + encodeURIComponent(message);
  }
  form.hidden = true;
  preview.hidden = false;
  preview.querySelector("button").focus();
};
const filters = document.querySelectorAll(".filters button");
filters.forEach(
  (button) =>
    (button.onclick = () => {
      filters.forEach((el) =>
        el.setAttribute("aria-pressed", String(el === button)),
      );
      document
        .querySelectorAll("[data-type]")
        .forEach(
          (el) =>
            (el.hidden =
              button.textContent !== "All" &&
              el.dataset.type !== button.textContent),
        );
    }),
);
