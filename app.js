(() => {
  // main.ts
  var I18N = { "en": { "add": "Add holding", "coin": "Coin", "amount": "Amount", "buy": "Buy price ($)", "refresh": "\u27F3 Prices", "clear": "\u2715 Clear all", "total": "Total value", "disc": "Prices via CoinGecko \u2014 demo portfolio, not financial advice." }, "de": { "add": "Position hinzuf\xFCgen", "coin": "Coin", "amount": "Menge", "buy": "Kaufpreis ($)", "refresh": "\u27F3 Preise", "clear": "\u2715 Alles l\xF6schen", "total": "Gesamtwert", "disc": "Preise via CoinGecko \u2014 Demo-Portfolio, keine Finanzberatung." } };
  var lang = localStorage.getItem("lang") || "en";
  var t = (k) => I18N[lang][k] || k;
  function applyLang() {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i]").forEach((el) => el.textContent = t(el.dataset.i));
    document.querySelectorAll(".lang button").forEach((b) => b.classList.toggle("on", b.dataset.lang === lang));
  }
  document.querySelectorAll(".lang button").forEach((b) => b.onclick = () => {
    lang = b.dataset.lang;
    localStorage.setItem("lang", lang);
    applyLang();
  });
  var $ = (id) => document.getElementById(id);
  var cv = $("cv");
  var ctx = cv.getContext("2d");
  var rows = $("rows");
  var COINS = [["bitcoin", "BTC"], ["ethereum", "ETH"], ["solana", "SOL"], ["binancecoin", "BNB"], ["ripple", "XRP"], ["cardano", "ADA"], ["dogecoin", "DOGE"], ["avalanche-2", "AVAX"], ["chainlink", "LINK"], ["polygon", "MATIC"]];
  var prices = {};
  var holdings = JSON.parse(localStorage.getItem("cl-hold") || "[]");
  $("coin").innerHTML = COINS.map((c) => '<option value="' + c[0] + '">' + c[1] + "</option>").join("");
  function resize() {
    const r = cv.parentElement.getBoundingClientRect();
    cv.width = r.width * devicePixelRatio;
    cv.height = Math.min(320, r.height * 0.5) * devicePixelRatio;
    draw();
  }
  addEventListener("resize", resize);
  resize();
  var fmt$ = (v) => "$" + v.toLocaleString("en-US", { maximumFractionDigits: 2 });
  async function fetchPrices() {
    try {
      const ids = COINS.map((c) => c[0]).join(",");
      const d = await (await fetch("https://api.coingecko.com/api/v3/simple/price?ids=" + ids + "&vs_currencies=usd")).json();
      COINS.forEach((c) => prices[c[0]] = d[c[0]]?.usd || 0);
    } catch (e) {
      COINS.forEach((c, i) => prices[c[0]] = [97e3, 3400, 210, 690, 2.4, 0.9, 0.32, 38, 18, 0.55][i] || 1);
    }
    draw();
    renderRows();
  }
  function draw() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    const data = holdings.map((h) => ({ h, v: (h.amount || 0) * (prices[h.coin] || 0) })).filter((d) => d.v > 0);
    const total = data.reduce((s, d) => s + d.v, 0) || 1;
    if (!data.length) {
      ctx.fillStyle = "rgba(255,255,255,.3)";
      ctx.font = "14px monospace";
      ctx.textAlign = "center";
      ctx.fillText("add a holding to see allocation", cv.width / 2, cv.height / 2);
      return;
    }
    const cx = cv.width / 2, cy = cv.height / 2, R = Math.min(cv.width, cv.height) * 0.36;
    let a = -Math.PI / 2;
    const hues = [190, 320, 45, 140, 260, 10, 180, 300, 90, 220];
    data.forEach((d, i) => {
      const slice = d.v / total * Math.PI * 2;
      ctx.fillStyle = "hsla(" + hues[i % hues.length] + ",85%,60%,.85)";
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, R, a, a + slice);
      ctx.closePath();
      ctx.fill();
      a += slice;
    });
    ctx.fillStyle = "#fff";
    ctx.font = R * 0.42 + "px monospace";
    ctx.textAlign = "center";
    ctx.fillText(fmt$(total), cx, cy);
    ctx.font = R * 0.2 + "px monospace";
    ctx.fillStyle = "rgba(255,255,255,.6)";
    ctx.fillText("TOTAL", cx, cy + R * 0.3);
  }
  function renderRows() {
    const data = holdings.map((h, i) => ({ ...h, v: (h.amount || 0) * (prices[h.coin] || 0), pnl: h.buy ? (prices[h.coin] / h.buy - 1) * 100 : null }));
    const total = data.reduce((s, d) => s + d.v, 0);
    $("total").textContent = fmt$(total);
    rows.innerHTML = data.map((d, i) => {
      const sym = COINS.find((c) => c[0] === d.coin)?.[1] || d.coin;
      return '<div class="prow"><span>' + sym + " \xD7" + d.amount + "</span><span>" + fmt$(d.v) + "</span>" + (d.pnl != null ? '<span class="chg ' + (d.pnl >= 0 ? "up" : "dn") + '">' + (d.pnl >= 0 ? "+" : "") + d.pnl.toFixed(1) + "%</span>" : "") + '<button class="del" data-i="' + i + '">\u2715</button></div>';
    }).join("") || '<p class="dim">no holdings yet</p>';
    rows.querySelectorAll(".del").forEach((b) => b.onclick = () => {
      holdings.splice(+b.dataset.i, 1);
      save();
      fetchPrices();
    });
  }
  function save() {
    localStorage.setItem("cl-hold", JSON.stringify(holdings));
  }
  $("add").onclick = () => {
    const amount = +$("amount").value;
    if (!(amount > 0)) return;
    holdings.push({ coin: $("coin").value, amount, buy: +$("buy").value || 0 });
    save();
    fetchPrices();
  };
  $("refresh").onclick = fetchPrices;
  $("clear").onclick = () => {
    holdings = [];
    save();
    fetchPrices();
  };
  fetchPrices();
  applyLang();
})();
