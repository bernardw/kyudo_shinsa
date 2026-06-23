(function () {
  "use strict";
  var DATA = window.KYUDO_DATA || [];
  var META = window.KYUDO_META || {};
  var danOrder = META.danOrder || [];
  var danLabels = META.danLabels || { ja: {}, en: {} };
  var tagOrder = META.tagOrder || [];
  var tagLabels = META.tagLabels || { ja: {}, en: {} };

  var DAN_COLORS = {
    "初段": "#7a8b99", "二段": "#5a7d9a", "三段": "#3f6b8e", "四段": "#2b5277",
    "五段": "#1f3a5f", "六段": "#4a2f6b", "錬士": "#8a5a2b", "教士": "#b3424a",
    "共通": "#5f6b3a"
  };

  var I18N = {
    ja: {
      title: "弓道 審査 学科問題集",
      tagline: "昇段・称号審査 学科問題と解答例",
      filterDan: "段位・称号", filterTag: "タグ", filterSource: "出典",
      reset: "クリア", back: "一覧へ戻る", all: "すべて",
      searchPlaceholder: "問題・解答を検索…",
      noResults: "該当する問題がありません。",
      footer: "出典各サイトの内容をまとめた学習用資料です。各解答の典拠は主に『弓道教本』。",
      countTpl: function (n) { return n + " 問"; }
    },
    en: {
      title: "Kyudo Shinsa Written Exam Q&A",
      tagline: "Grading & title exam questions with model answers",
      filterDan: "Rank / Title", filterTag: "Tags", filterSource: "Source",
      reset: "Clear", back: "Back to list", all: "All",
      searchPlaceholder: "Search questions & answers…",
      noResults: "No questions match your filters.",
      footer: "A study compilation of content from the source sites. Answers draw mainly on the Kyudo Kyohon.",
      countTpl: function (n) { return n + (n === 1 ? " question" : " questions"); }
    }
  };

  var state = {
    lang: localStorage.getItem("kyudo_lang") || "ja",
    dan: "all",
    tags: [],
    sources: [],
    q: ""
  };

  var $ = function (s) { return document.querySelector(s); };
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }

  /* ---------- markdown ---------- */
  function esc(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function inline(s) {
    s = esc(s);
    s = s.replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener">$1</a>');
    // bare URLs not already inside an attribute
    s = s.replace(/(^|[^"=])((https?:\/\/[^\s<]+))/g,
      '$1<a href="$2" target="_blank" rel="noopener">$2</a>');
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    return s;
  }
  function mdToHtml(md) {
    var lines = md.split("\n");
    var out = [], i = 0;
    function flushList(buf, ordered) {
      if (!buf.length) return;
      out.push("<" + (ordered ? "ol" : "ul") + ">");
      buf.forEach(function (t) { out.push("<li>" + inline(t) + "</li>"); });
      out.push("</" + (ordered ? "ol" : "ul") + ">");
    }
    while (i < lines.length) {
      var ln = lines[i];
      if (/^\s*$/.test(ln)) { i++; continue; }
      var h = ln.match(/^(#{2,4})\s+(.*)$/);
      if (h) {
        var lvl = h[1].length === 2 ? 3 : 4;
        out.push("<h" + lvl + ">" + inline(h[2]) + "</h" + lvl + ">");
        i++; continue;
      }
      if (/^\s*[-*]\s+/.test(ln)) {
        var ub = [];
        while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
          ub.push(lines[i].replace(/^\s*[-*]\s+/, "")); i++;
        }
        flushList(ub, false); continue;
      }
      if (/^\s*\d+[.)]\s+/.test(ln)) {
        var ob = [];
        while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
          ob.push(lines[i].replace(/^\s*\d+[.)]\s+/, "")); i++;
        }
        flushList(ob, true); continue;
      }
      // paragraph (gather until blank line)
      var para = [];
      while (i < lines.length && !/^\s*$/.test(lines[i]) &&
             !/^(#{2,4})\s/.test(lines[i]) && !/^\s*[-*]\s/.test(lines[i]) &&
             !/^\s*\d+[.)]\s/.test(lines[i])) {
        para.push(lines[i]); i++;
      }
      var cls = /^\s*[※*]/.test(para[0] || "") ? ' class="note"' : "";
      out.push("<p" + cls + ">" + para.map(inline).join("<br>") + "</p>");
    }
    return out.join("\n");
  }
  function plain(md) {
    return md.replace(/^#{1,4}\s+.*$/gm, "").replace(/[*#>`\-]/g, "")
      .replace(/\[[^\]]*\]\([^)]*\)/g, "").replace(/https?:\/\/\S+/g, "")
      .replace(/\s+/g, " ").trim();
  }

  /* ---------- counts ---------- */
  function danCount(d) {
    return DATA.filter(function (r) { return r.dan === d; }).length;
  }

  /* ---------- rendering ---------- */
  function t() { return I18N[state.lang]; }

  function applyStaticI18n() {
    document.querySelectorAll("[data-i18n]").forEach(function (n) {
      var k = n.getAttribute("data-i18n");
      if (t()[k] && typeof t()[k] === "string") n.textContent = t()[k];
    });
    $("#search").placeholder = t().searchPlaceholder;
    document.documentElement.lang = state.lang;
    document.querySelectorAll(".lang-switch button").forEach(function (b) {
      b.classList.toggle("active", b.dataset.lang === state.lang);
    });
  }

  function buildFilters() {
    // Dan pills
    var dan = $("#danFilter"); dan.innerHTML = "";
    var allBtn = el("button", state.dan === "all" ? "active" : "", t().all);
    allBtn.onclick = function () { state.dan = "all"; render(); };
    dan.appendChild(allBtn);
    danOrder.forEach(function (d) {
      var b = el("button", state.dan === d ? "active" : "");
      b.innerHTML = esc(danLabels[state.lang][d] || d) +
        '<span class="badge-count">' + danCount(d) + "</span>";
      b.onclick = function () { state.dan = state.dan === d ? "all" : d; render(); };
      dan.appendChild(b);
    });
    // Tag chips
    var tg = $("#tagFilter"); tg.innerHTML = "";
    tagOrder.forEach(function (id) {
      if (!DATA.some(function (r) { return r.tags.indexOf(id) >= 0; })) return;
      var b = el("button", state.tags.indexOf(id) >= 0 ? "active" : "",
        tagLabels[state.lang][id] || id);
      b.onclick = function () { toggle(state.tags, id); render(); };
      tg.appendChild(b);
    });
    // Source chips
    var srcSet = {};
    DATA.forEach(function (r) { r.sources.forEach(function (s) { srcSet[s] = 1; }); });
    var sf = $("#sourceFilter"); sf.innerHTML = "";
    Object.keys(srcSet).sort().forEach(function (s) {
      var label = (META.sourceLabels && META.sourceLabels[s]) || s;
      var b = el("button", state.sources.indexOf(s) >= 0 ? "active" : "", label);
      b.onclick = function () { toggle(state.sources, s); render(); };
      sf.appendChild(b);
    });
  }
  function toggle(arr, v) {
    var i = arr.indexOf(v);
    if (i >= 0) arr.splice(i, 1); else arr.push(v);
  }

  function matches(r) {
    if (state.dan !== "all" && r.dan !== state.dan) return false;
    if (state.tags.length && !state.tags.some(function (x) { return r.tags.indexOf(x) >= 0; })) return false;
    if (state.sources.length && !state.sources.some(function (x) { return r.sources.indexOf(x) >= 0; })) return false;
    if (state.q) {
      var hay = (r[state.lang].title + " " + r[state.lang].body).toLowerCase();
      if (hay.indexOf(state.q.toLowerCase()) < 0) return false;
    }
    return true;
  }

  function card(r) {
    var c = el("button", "card");
    c.setAttribute("aria-label", r[state.lang].title);
    var top = el("div", "card-top");
    var badge = el("span", "dan-badge", danLabels[state.lang][r.dan] || r.dan);
    badge.style.background = DAN_COLORS[r.dan] || "#555";
    top.appendChild(badge);
    c.appendChild(top);
    c.appendChild(el("h3", null, r[state.lang].title));
    var sn = plain(r[state.lang].body).slice(0, 150);
    c.appendChild(el("p", "snippet", sn));
    var tags = el("div", "card-tags");
    r.tags.slice(0, 4).forEach(function (id) {
      tags.appendChild(el("span", "tag", tagLabels[state.lang][id] || id));
    });
    r.sources.forEach(function (s) {
      tags.appendChild(el("span", "src", (META.sourceLabels && META.sourceLabels[s]) || s));
    });
    c.appendChild(tags);
    c.onclick = function () { location.hash = encodeURIComponent(r.id); };
    return c;
  }

  function renderList() {
    var list = DATA.filter(matches);
    var wrap = $("#cards"); wrap.innerHTML = "";
    list.forEach(function (r) { wrap.appendChild(card(r)); });
    $("#empty").hidden = list.length !== 0;
    $("#count").textContent = t().countTpl(list.length);
  }

  function renderDetail(r) {
    var d = $("#detailContent"); d.innerHTML = "";
    var head = el("div", "detail-head");
    var top = el("div", "card-top");
    var badge = el("span", "dan-badge", danLabels[state.lang][r.dan] || r.dan);
    badge.style.background = DAN_COLORS[r.dan] || "#555";
    top.appendChild(badge);
    head.appendChild(top);
    head.appendChild(el("h2", null, r[state.lang].title));
    var meta = el("div", "detail-meta");
    r.tags.forEach(function (id) {
      meta.appendChild(el("span", "tag", tagLabels[state.lang][id] || id));
    });
    r.sources.forEach(function (s) {
      meta.appendChild(el("span", "src", (META.sourceLabels && META.sourceLabels[s]) || s));
    });
    head.appendChild(meta);
    d.appendChild(head);
    var body = el("div", "md");
    body.innerHTML = mdToHtml(r[state.lang].body);
    d.appendChild(body);
  }

  function currentDetailId() {
    var h = location.hash.replace(/^#/, "");
    return h ? decodeURIComponent(h) : null;
  }

  function render() {
    applyStaticI18n();
    buildFilters();
    var id = currentDetailId();
    var rec = id && DATA.filter(function (r) { return r.id === id; })[0];
    if (rec) {
      $("#listView").hidden = true;
      $("#detailView").hidden = false;
      renderDetail(rec);
      window.scrollTo(0, 0);
    } else {
      $("#detailView").hidden = true;
      $("#listView").hidden = false;
      renderList();
    }
  }

  /* ---------- events ---------- */
  document.querySelectorAll(".lang-switch button").forEach(function (b) {
    b.onclick = function () {
      state.lang = b.dataset.lang;
      localStorage.setItem("kyudo_lang", state.lang);
      render();
    };
  });
  $("#search").addEventListener("input", function (e) {
    state.q = e.target.value; renderList(); $("#count").textContent = t().countTpl(DATA.filter(matches).length);
  });
  $("#resetBtn").onclick = function () {
    state.dan = "all"; state.tags = []; state.sources = []; state.q = "";
    $("#search").value = ""; render();
  };
  $("#backBtn").onclick = function () { location.hash = ""; };
  window.addEventListener("hashchange", render);

  render();
})();
