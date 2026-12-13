const $ = (s) => document.querySelector(s);
const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const sales = [
  16200, 14800, 19600, 17700, 21800, 20900, 24600, 21200, 26400, 25100, 28300,
  31200,
];
const samples = sales.flatMap((amount, index) => {
  const date = "2026-" + String(index + 1).padStart(2, "0") + "-";
  return Object.entries({
    Sales: amount,
    Payroll: 6500 + index * 180,
    Supplies: Math.round(amount * 0.18),
    Rent: 2450,
    Marketing: 1000 + index * 95,
  }).map(([category, value], i) => ({
    date: date + String(4 + i * 5).padStart(2, "0"),
    category,
    cents: value * 100,
  }));
});
let items = [...samples];
const money = (cents) =>
  (cents / 100).toLocaleString("en-SG", {
    style: "currency",
    currency: "SGD",
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: cents % 100 ? 2 : 0,
  });
const total = (rows) => rows.reduce((sum, r) => sum + r.cents, 0);
const quarter = (date) => Math.ceil(Number(date.slice(5, 7)) / 3);
const filtered = () =>
  items
    .filter(
      (r) =>
        !Number($("#range").value) ||
        quarter(r.date) === Number($("#range").value),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
const income = (r) => r.category === "Sales";
function render() {
  const rows = filtered(),
    revenue = total(rows.filter(income)),
    expenses = total(rows) - revenue;
  $("#kpis").innerHTML = [
    ["Total income", revenue],
    ["Total expenses", expenses],
    ["Net cash flow", revenue - expenses],
  ]
    .map(
      ([label, value]) =>
        "<section>" + label + "<strong>" + money(value) + "</strong></section>",
    )
    .join("");
  const series = months
    .map((name, index) => {
      const group = rows.filter(
        (r) => Number(r.date.slice(5, 7)) === index + 1,
      );
      const received = total(group.filter(income));
      return { name, received, paid: total(group) - received };
    })
    .filter((m) => m.received || m.paid);
  const peak = Math.max(...series.flatMap((m) => [m.received, m.paid]));
  $("#graph").replaceChildren();
  for (const m of series) {
    const column = document.createElement("div");
    column.title =
      m.name +
      " · Income " +
      money(m.received) +
      " · Expenses " +
      money(m.paid);
    column.setAttribute("aria-label", column.title);
    column.innerHTML = "<i></i><i></i><span>" + m.name + "</span>";
    column.children[0].style.height = (m.received / peak) * 100 + "%";
    column.children[1].style.height = (m.paid / peak) * 100 + "%";
    $("#graph").append(column);
  }
  $("#mix").innerHTML = ["Payroll", "Supplies", "Rent", "Marketing"]
    .map((category) => {
      const amount = total(rows.filter((r) => r.category === category));
      return (
        "<p>" +
        category +
        "<b>" +
        money(amount) +
        '</b></p><progress max="' +
        expenses +
        '" value="' +
        amount +
        '"></progress>'
      );
    })
    .join("");
  $("tbody").innerHTML = rows
    .map(
      (r) =>
        "<tr><td>" +
        r.date +
        "</td><td>" +
        r.category +
        "</td><td>" +
        (income(r) ? "Income" : "Expense") +
        "</td><td>" +
        (income(r) ? "+" : "−") +
        money(r.cents) +
        "</td></tr>",
    )
    .join("");
}
$("#range").onchange = render;
const dialog = $("dialog"),
  form = $("form");
$("#add").onclick = () => {
  form.reset();
  const q = Number($("#range").value) || 4;
  form.elements.date.value = "2026-" + String(q * 3).padStart(2, "0") + "-01";
  dialog.showModal();
};
$(".close").onclick = () => dialog.close();
form.onsubmit = (e) => {
  e.preventDefault();
  const { date, category, amount } = form.elements;
  items.push({
    date: date.value,
    category: category.value,
    cents: Math.round(amount.valueAsNumber * 100),
  });
  if (Number($("#range").value)) $("#range").value = quarter(date.value);
  dialog.close();
  render();
};
$("#reset").onclick = () => {
  items = [...samples];
  $("#range").value = 0;
  render();
};
$("#export").onclick = () => {
  const csv = [
    "Date,Category,Type,Amount SGD",
    ...filtered().map((r) =>
      [
        r.date,
        r.category,
        income(r) ? "Income" : "Expense",
        (((income(r) ? 1 : -1) * r.cents) / 100).toFixed(2),
      ].join(","),
    ),
  ].join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  link.download =
    "ledgerly-2026-" +
    (Number($("#range").value) ? "Q" + $("#range").value : "annual") +
    ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
};
render();
