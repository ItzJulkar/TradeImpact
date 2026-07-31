(() => {
  const $ = (id) => document.getElementById(id);
  let side = "buy";
  let data = null;
  let timer = null;

  const money = (value) => value == null || Number.isNaN(+value)
    ? "—"
    : `$${Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const pct = (value, digits = 4) => value == null || Number.isNaN(+value)
    ? "—"
    : `${(+value * 100).toFixed(digits)}%`;

  async function json(path) {
    const response = await fetch(path, { cache: "no-store" });
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
    return response.json();
  }

  function costCell(point) {
    if (!point) return `<div class="cost"><span>NO DATA</span></div>`;
    const incomplete = point.filled_ratio < 0.999;
    return `<div class="cost">
      <span>SLIPPAGE</span><b class="${point.slippage > .001 ? "bad" : "good"}">${pct(point.slippage)}</b>
      <span>SLIP COST</span><b>${money(point.slippage_usd)}</b>
      <span>TAKER FEE</span><b>${money(point.fee_usd)}</b>
      <span>TOTAL COST</span><b class="total">${money(point.total_cost_usd)}</b>
    </div>${point.estimated ? '<em class="estimated">10K ESTIMATED FROM RFQ CURVE</em>' : ""}${incomplete ? `<em class="estimated">ONLY ${(point.filled_ratio * 100).toFixed(1)}% BOOK DEPTH</em>` : ""}`;
  }

  function render() {
    if (!data) return;
    const venues = data.venues || [];
    $("asset").textContent = data.base;
    $("tableTitle").textContent = `${side.toUpperCase()} ${data.base}`;
    $("venueCount").textContent = `${venues.filter((venue) => !venue.error).length} / 8`;
    $("updated").textContent = new Date(data.updated_at * 1000).toLocaleTimeString();

    const valid100k = venues
      .filter((venue) => !venue.error && venue[side]?.[2]?.filled_ratio >= .999)
      .map((venue) => ({ exchange: venue.exchange, cost: venue[side][2].total_cost_usd }));
    valid100k.sort((a, b) => a.cost - b.cost);
    $("bestTotal").textContent = valid100k.length ? `${valid100k[0].exchange.toUpperCase()} · ${money(valid100k[0].cost)}` : "—";

    $("rows").innerHTML = venues.map((venue) => {
      if (venue.error) return `<tr><td><div class="exchange"><i>${venue.exchange.slice(0, 2).toUpperCase()}</i><div><b>${venue.exchange}</b><small>${venue.symbol}</small></div></div></td><td colspan="4" class="empty">ORDER BOOK UNAVAILABLE · ${venue.error}</td></tr>`;
      const points = venue[side] || [];
      return `<tr>
        <td><div class="exchange"><i>${venue.exchange.slice(0, 2).toUpperCase()}</i><div><b>${venue.exchange}</b><small>${venue.symbol} · ${venue.model === "rfq_quotes" ? "RFQ" : "ORDER BOOK"}</small></div></div></td>
        <td class="fee"><strong>${pct(venue.fee_rate, 3)}</strong><small>${venue.fee_note}</small></td>
        <td>${costCell(points[0])}</td>
        <td>${costCell(points[1])}</td>
        <td>${costCell(points[2])}</td>
      </tr>`;
    }).join("") || '<tr><td colspan="5" class="empty">NO VENUES FOR THIS TOKEN</td></tr>';
  }

  async function load() {
    const base = ($("baseInput").value || "BTC").trim().toUpperCase();
    $("loadBtn").textContent = "…";
    try {
      data = await json(`/api/impact?base=${encodeURIComponent(base)}`);
      render();
    } catch (error) {
      $("rows").innerHTML = `<tr><td colspan="5" class="empty">API OFFLINE · ${error.message}</td></tr>`;
      $("updated").textContent = "OFFLINE";
    } finally {
      $("loadBtn").textContent = "LOAD";
    }
    clearTimeout(timer);
    timer = setTimeout(load, 15000);
  }

  async function loadBases() {
    try {
      const payload = await json("/api/impact/bases");
      $("baseList").innerHTML = (payload.bases || []).map((item) => `<option value="${item.base}">${item.venues} venues</option>`).join("");
    } catch (_) {}
  }

  document.querySelectorAll("[data-side]").forEach((button) => button.addEventListener("click", () => {
    side = button.dataset.side;
    document.querySelectorAll("[data-side]").forEach((item) => item.classList.toggle("active", item === button));
    document.querySelector("[data-side='buy']").classList.toggle("buy", side === "buy");
    render();
  }));
  $("loadBtn").addEventListener("click", load);
  $("baseInput").addEventListener("keydown", (event) => { if (event.key === "Enter") load(); });
  loadBases();
  load();
})();
