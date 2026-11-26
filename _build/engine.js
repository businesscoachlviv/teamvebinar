var CONFIG = {
  TELEGRAM_PERSONAL: "oksanavynnytska",
  META_PIXEL_ID: "892749903784140"
};
var T = window.TEST;
var LET = ["А", "Б", "В", "Г"];
var DIMS = T.dims;
var TOTAL = DIMS.reduce(function (s, d) { return s + d.qs.length; }, 0);
var RES = DIMS.length;
var state = { answers: {}, tab: 0, leadSent: false };
try { var s0 = JSON.parse(localStorage.getItem(T.key)); if (s0 && s0.answers) state = s0; } catch (e) {}
function persist() { try { localStorage.setItem(T.key, JSON.stringify(state)); } catch (e) {} }
function qid(d, i) { return d + "_" + i; }
function answeredCount() { return Object.keys(state.answers).length; }
function dimDone(d) { return d.qs.every(function (_, i) { return state.answers[qid(d.id, i)] !== undefined; }); }
function optsOf(item) { return T.mode === "scale" ? T.scale : item.o; }
function qText(item) { return T.mode === "scale" ? item : item.q; }

var tabsEl = document.getElementById("tabs"), panelsEl = document.getElementById("panels");
var steps = DIMS.map(function (d) { return d.tab; }).concat(["Результат"]);
tabsEl.innerHTML = steps.map(function (t, i) {
  return '<button type="button" class="tab" id="tab-' + i + '" role="tab" aria-controls="panel-' + i + '" aria-selected="false"><span class="n">0' + (i + 1) + '</span><span>' + t + '</span><span class="tick" aria-hidden="true">✓</span></button>';
}).join("");

var html = "", n = 0;
DIMS.forEach(function (d, di) {
  html += '<section class="panel" id="panel-' + di + '" role="tabpanel" aria-labelledby="tab-' + di + '" hidden><div class="step-head"><span class="step-num">0' + (di + 1) + '</span><h2>' + d.title + '</h2></div><p class="step-intro">' + d.intro + '</p><div class="qs">';
  d.qs.forEach(function (item, i) {
    n++; var id = qid(d.id, i), num = (n < 10 ? "0" : "") + n, opts = optsOf(item);
    html += '<div class="q" id="card-' + id + '"><div class="q-top"><span class="q-idx">' + num + '</span><p class="q-text" id="lbl-' + id + '">' + qText(item) + '</p></div><fieldset class="opts' + (T.mode === "scale" ? " four" : "") + '" aria-labelledby="lbl-' + id + '"><legend>' + qText(item) + '</legend>' +
      opts.map(function (o, k) {
        return '<div class="opt"><input type="radio" name="' + id + '" id="' + id + '_o' + k + '" value="' + k + '"><label for="' + id + '_o' + k + '"><span class="k">' + LET[k] + '</span><span>' + o[1] + '</span></label></div>';
      }).join("") + '</fieldset></div>';
  });
  var next = di < DIMS.length - 1 ? "Далі: " + DIMS[di + 1].tab + " →" : "Побачити результат →";
  html += '</div><div class="nav">' + (di ? '<button type="button" class="btn" data-go="' + (di - 1) + '">← Назад</button>' : '<span></span>') + '<span class="hint" id="hint-' + di + '"></span><button type="button" class="btn primary" data-go="' + (di + 1) + '" data-check="' + di + '">' + next + '</button></div></section>';
});
html += '<section class="panel" id="panel-' + RES + '" role="tabpanel" aria-labelledby="tab-' + RES + '" hidden></section>';
panelsEl.innerHTML = html;
var resPanel = document.getElementById("panel-" + RES);

Object.keys(state.answers).forEach(function (id) { var el = document.getElementById(id + "_o" + state.answers[id]); if (el) el.checked = true; });

panelsEl.addEventListener("change", function (e) {
  if (e.target.type !== "radio") return;
  state.answers[e.target.name] = +e.target.value; persist(); refresh();
});
panelsEl.addEventListener("click", function (e) {
  var b = e.target.closest("[data-go]"); if (!b) return;
  var chk = b.getAttribute("data-check");
  if (chk !== null) {
    var d = DIMS[+chk];
    var miss = d.qs.map(function (_, i) { return qid(d.id, i); }).filter(function (id) { return state.answers[id] === undefined; });
    if (miss.length) {
      miss.forEach(function (id) { var c = document.getElementById("card-" + id); c.classList.remove("missing"); void c.offsetWidth; c.classList.add("missing"); });
      document.getElementById("card-" + miss[0]).scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
  }
  go(+b.getAttribute("data-go"));
});
tabsEl.addEventListener("click", function (e) { var t = e.target.closest(".tab"); if (t) go(+t.id.split("-")[1]); });

function go(i) {
  state.tab = i; persist();
  steps.forEach(function (_, k) {
    document.getElementById("panel-" + k).hidden = k !== i;
    document.getElementById("tab-" + k).setAttribute("aria-selected", k === i ? "true" : "false");
  });
  if (i === RES) renderResult();
  var top = tabsEl.getBoundingClientRect().top + window.scrollY - 16;
  if (window.scrollY > top) window.scrollTo({ top: top, behavior: "smooth" });
}
function refresh() {
  var c = answeredCount();
  document.getElementById("progText").textContent = c + " з " + TOTAL;
  document.getElementById("progBar").style.width = (c / TOTAL * 100) + "%";
  DIMS.forEach(function (d, di) {
    var left = d.qs.filter(function (_, i) { return state.answers[qid(d.id, i)] === undefined; }).length;
    d.qs.forEach(function (_, i) { document.getElementById("card-" + qid(d.id, i)).classList.toggle("answered", state.answers[qid(d.id, i)] !== undefined); });
    document.getElementById("hint-" + di).textContent = left ? "Залишилось питань у цьому кроці: " + left : "Крок завершено";
    document.getElementById("tab-" + di).classList.toggle("done", !left);
  });
  document.getElementById("tab-" + RES).classList.toggle("done", c === TOTAL);
}

/* ---------- scoring ---------- */
function computeStyle() {
  var per = {};
  T.styles.forEach(function (s) { per[s.id] = 0; });
  DIMS.forEach(function (d) { d.qs.forEach(function (item, i) { var a = state.answers[qid(d.id, i)]; if (a !== undefined) per[item.o[a][0]]++; }); });
  var sorted = T.styles.slice().sort(function (a, b) { return per[b.id] - per[a.id]; });
  return { per: per, top: sorted[0], second: sorted[1] };
}
function computeScale() {
  var per = {}, total = 0;
  DIMS.forEach(function (d) {
    per[d.id] = 0;
    d.qs.forEach(function (_, i) { var a = state.answers[qid(d.id, i)]; if (a !== undefined) { per[d.id] += T.scale[a][0]; total += T.scale[a][0]; } });
  });
  var max = TOTAL * 3;
  var level = T.levels.filter(function (l) { return total <= l.max; })[0];
  var minV = Math.min.apply(null, DIMS.map(function (d) { return per[d.id]; }));
  var low = DIMS.filter(function (d) { return per[d.id] === minV; })[0];
  return { per: per, total: total, max: max, level: level, low: low, minV: minV };
}

function tgLink(msg) { return "https://t.me/" + CONFIG.TELEGRAM_PERSONAL.replace(/^@/, "") + "?text=" + encodeURIComponent(msg); }

function bars(items) {
  return items.map(function (x) {
    return '<div class="zrow' + (x.hl ? ' low' : '') + '"><span class="zn">' + x.name + '</span><span class="track"><i data-w="' + (x.v / x.max * 100) + '"></i></span><span class="sc">' + x.v + '<small>/' + x.max + '</small></span></div>';
  }).join("");
}
function tail(t, msg, typeId) {
  return '<div class="res-grid"><div class="block"><h3>Ваша опора</h3><p>' + t.strong + '</p></div><div class="block risk"><h3>Зона ризику</h3><p>' + t.risk + '</p></div></div>' +
    '<div class="reflect"><span class="k">?</span><div><b>Питання для роздумів</b><p>' + t.q + '</p></div></div>' +
    '<div class="cta"><h3>Отримайте персональний розбір від бізнес-коуча Оксани Винницької</h3>' +
    '<p>Натисніть кнопку: відкриється чат зі мною в Telegram, де вже буде готове повідомлення з вашим результатом. Надішліть його, і я відповім з розбором саме вашої ситуації і першими кроками.</p>' +
    '<div class="cta-row"><a class="btn primary" id="tgBtn" href="' + tgLink(msg) + '" target="_blank" rel="noopener">Отримати персональний розбір у Telegram</a>' +
    '<button type="button" class="btn" id="savePdf">Зберегти результат у PDF</button></div>' +
    '<p class="sub-cta">' + T.subCta + '</p></div>' +
    '<div class="nav"><button type="button" class="btn" data-go="' + (RES - 1) + '">← Змінити відповіді</button><span></span></div>';
}

function renderResult() {
  var c = answeredCount();
  if (c < TOTAL) {
    var miss = DIMS.filter(function (d) { return !dimDone(d); });
    resPanel.innerHTML = '<div class="empty"><div class="step-head"><span class="step-num">0' + (RES + 1) + '</span><h2>Результат з\'явиться тут</h2></div><p class="step-intro" style="margin-bottom:0">Відповіли на ' + c + ' з ' + TOTAL + '. Залишились кроки:</p><ul class="missing">' +
      miss.map(function (d) { return '<li>' + d.title + '</li>'; }).join("") + '</ul><div class="nav"><span></span><button type="button" class="btn primary" data-go="' + DIMS.indexOf(miss[0]) + '">Продовжити тест →</button></div></div>';
    return;
  }
  var h, msg, typeId, dotLeft;
  if (T.mode === "style") {
    var r = computeStyle(), t = r.top, mx = r.per[t.id];
    typeId = t.id;
    var flex = mx >= 8 ? '<b>Ваш стиль дуже виражений.</b> Ви керуєте майже всіма людьми і в усіх ситуаціях однаково. Найефективніші керівники змінюють стиль залежно від людини і ситуації: новачку потрібен один підхід, досвідченому профі — зовсім інший.'
      : mx <= 5 ? '<b>У вас гнучкий стиль.</b> Ви використовуєте різні підходи залежно від ситуації, і це ознака зрілого керівника. Важливо, щоб гнучкість була свідомою, а не залежала від настрою.'
      : '<b>Додатковий стиль: ' + r.second.short + '.</b> Основа у вас одна, але ви вмієте перемикатися. Наступний крок — свідомо обирати стиль під людину і ситуацію.';
    h = '<div class="res-eyebrow">Ваш домінуючий стиль управління</div><div class="res-title">' + t.name + '</div><p class="res-lead">' + t.lead + '</p>' +
      '<div class="map"><h3>Профіль стилів</h3>' + bars(T.styles.map(function (s) { return { name: s.short, v: r.per[s.id], max: TOTAL, hl: s === t }; })) +
      '<p class="growth">' + flex + '</p><p class="growth"><b>Коли ваш стиль працює:</b> ' + t.when + '</p></div>';
    msg = "Оксано, добрий день! Пройшов(ла) тест «" + T.name + "».\nМій стиль: " + t.name + ".\nПрофіль: " + T.styles.map(function (s) { return s.short + " " + r.per[s.id] + "/" + TOTAL; }).join(", ") + ".\nХочу отримати розбір.";
    h += tail(t, msg, typeId);
  } else {
    var r2 = computeScale(), L = r2.level, li = T.levels.indexOf(L);
    typeId = L.id;
    var dimMax = function (d) { return d.qs.length * 3; };
    h = '<div class="res-eyebrow">Рівень вашої команди</div><div class="res-title">' + L.name + '</div><p class="res-lead">' + L.lead + '</p>' +
      '<div class="map"><h3>Де ваша команда зараз</h3><div class="axis"><span class="m">' + T.axis[0] + '</span><span class="l">' + T.axis[1] + '</span></div>' +
      '<div class="scale-line">' + T.levels.slice(0, -1).map(function (x) { return '<span class="cut" style="left:' + (x.max / r2.max * 100) + '%"></span>'; }).join("") + '<span class="dot" id="dot" style="left:50%"></span></div>' +
      '<div class="zones4">' + T.levels.map(function (x, k) { return '<span' + (k === li ? ' class="on"' : '') + '>' + x.name + '</span>'; }).join("") + '</div>' +
      '<p class="growth" style="margin-top:16px">Загальний бал команди: <b>' + r2.total + ' з ' + r2.max + '</b>.</p></div>' +
      '<div class="map"><h3>Профіль команди</h3>' + bars(DIMS.map(function (d) { return { name: d.title, v: r2.per[d.id], max: dimMax(d), hl: d === r2.low && r2.minV < dimMax(d) * 0.75 }; })) +
      '<div class="legend"><span class="l2">сила команди у вимірі</span></div>' +
      '<p class="growth">' + (r2.minV >= dimMax(r2.low) * 0.75 ? 'Усі виміри команди розвинені рівномірно. Ваш наступний рівень: масштаб і вирощування нових лідерів.' : '<b>Головна зона росту: ' + r2.low.title + '.</b> ' + r2.low.low) + '</p></div>';
    dotLeft = 3 + r2.total / r2.max * 94;
    msg = "Оксано, добрий день! Пройшов(ла) тест «" + T.name + "».\nРівень команди: " + L.name + " (" + r2.total + "/" + r2.max + ").\nПрофіль: " + DIMS.map(function (d) { return d.title + " " + r2.per[d.id] + "/" + dimMax(d); }).join(", ") + ".\nХочу отримати розбір.";
    h += tail(L, msg, typeId);
  }
  resPanel.innerHTML = h;
  requestAnimationFrame(function () { requestAnimationFrame(function () {
    var dot = document.getElementById("dot"); if (dot) dot.style.left = dotLeft + "%";
    resPanel.querySelectorAll(".track i").forEach(function (el) { el.style.width = el.getAttribute("data-w") + "%"; });
  }); });
  var pdf = document.getElementById("savePdf");
  if (window.self !== window.top) pdf.hidden = true;
  else pdf.addEventListener("click", function () { window.print(); });
  if (!state.leadSent && window.fbq) {
    try { window.fbq("track", "Lead", { content_name: T.pixelName, content_category: typeId }); state.leadSent = true; persist(); } catch (e) {}
  }
  document.getElementById("tgBtn").addEventListener("click", function () { try { window.fbq && window.fbq("trackCustom", T.pixelName.replace(/\s/g, "") + "TelegramClick", { type: typeId }); } catch (e) {} });
}

var resetBtn = document.getElementById("resetBtn"), armed = false, armTimer;
resetBtn.addEventListener("click", function () {
  if (!armed) { armed = true; resetBtn.textContent = "Натисніть ще раз, щоб стерти відповіді"; clearTimeout(armTimer); armTimer = setTimeout(function () { armed = false; resetBtn.textContent = "Почати тест заново"; }, 4000); return; }
  armed = false; resetBtn.textContent = "Почати тест заново";
  state = { answers: {}, tab: 0, leadSent: false }; persist();
  document.querySelectorAll(".opts input").forEach(function (i) { i.checked = false; });
  refresh(); go(0);
});

(function () {
  if (window.self !== window.top || !CONFIG.META_PIXEL_ID) return;
  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
  fbq("init", CONFIG.META_PIXEL_ID); fbq("track", "PageView");
})();

refresh();
go(state.tab || 0);
window.scrollTo(0, 0);
