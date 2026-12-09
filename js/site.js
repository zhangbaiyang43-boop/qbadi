(function () {
  // 收款微信。留空时，确认层只说明这页不会扣款。
  var CONTACT = "";

  // 留空或不以 https://.../count 结尾时，不请求 gc.zgo.at。
  var ANALYTICS = {
    goatcounter: "https://baiyang.goatcounter.com/count"
  };

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var goatQueue = [];

  function goatEndpoint(value) {
    if (typeof value !== "string") return "";
    var endpoint = value.trim();
    if (!/^https:\/\/[a-z0-9.-]+\/count$/.test(endpoint)) return "";
    return endpoint;
  }

  function sendGoat(name, data) {
    var title = (data && data.plan ? data.plan + " " : "") + location.pathname;
    var payload = { path: name, title: title, event: true };
    if (window.goatcounter && typeof window.goatcounter.count === "function") {
      window.goatcounter.count(payload);
      return;
    }
    goatQueue.push(payload);
  }

  function flushGoat() {
    if (!window.goatcounter || typeof window.goatcounter.count !== "function") return;
    while (goatQueue.length) window.goatcounter.count(goatQueue.shift());
  }

  function track(name, data) {
    window.qbadiEvents = window.qbadiEvents || [];
    window.qbadiEvents.push({ name: name, data: data || {}, at: Date.now() });
    if (name === "theme_toggle") return;
    if (!goatEndpoint(ANALYTICS.goatcounter)) return;
    sendGoat(name, data);
  }

  function loadAnalytics() {
    var endpoint = goatEndpoint(ANALYTICS.goatcounter);
    if (!endpoint) return;
    var script = document.createElement("script");
    script.async = true;
    script.src = "https://gc.zgo.at/count.js";
    script.dataset.goatcounter = endpoint;
    script.addEventListener("load", flushGoat);
    document.head.appendChild(script);
  }

  function toast(message) {
    var el = document.querySelector(".toast");
    if (!el) return;
    el.textContent = message;
    el.setAttribute("aria-hidden", "false");
    el.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () {
      el.classList.remove("show");
      el.setAttribute("aria-hidden", "true");
    }, 2200);
  }

  function flash(button, text) {
    var previous = button.textContent;
    button.textContent = text;
    setTimeout(function () { button.textContent = previous; }, 1600);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return Promise.reject(new Error("clipboard"));
  }

  function selectNode(node) {
    var range = document.createRange();
    range.selectNodeContents(node);
    var selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }

  function bindCopy() {
    document.querySelectorAll("[data-copy]").forEach(function (button) {
      button.addEventListener("click", function () {
        var source = document.getElementById(button.getAttribute("data-copy"));
        if (!source) return;
        var scrollId = button.getAttribute("data-scroll");
        if (scrollId) {
          var anchor = document.getElementById(scrollId);
          if (anchor) anchor.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
        }
        copyText(source.textContent.trim()).then(function () {
          flash(button, "已复制");
          toast("已复制提示词");
          track("copy_prompt");
        }).catch(function () {
          selectNode(source);
          toast("没有复制成功，文字已选中，请再复制一次");
        });
      });
    });
  }

  function orderMessage(name, price) {
    return [
      "Q八弟发票专题",
      "方案：" + name,
      "价格：" + price,
      "页面：" + location.href.split("#")[0]
    ].join("\n");
  }

  function nextStep() {
    if (CONTACT) {
      return "把下单信息发到微信 " + CONTACT + "。确认收款后发送文件。这页不会自动扣款。";
    }
    return "支付还没接通，这页不会扣款。你可以复制下单信息留存。免费提示词现在就能用。";
  }

  function bindPlans() {
    var dialog = document.getElementById("order-dialog");
    if (!dialog) return;
    var panel = dialog.querySelector(".dialog-panel");
    var backdrop = dialog.querySelector(".dialog-backdrop");
    var title = document.getElementById("order-title");
    var price = document.getElementById("order-price");
    var items = document.getElementById("order-items");
    var next = document.getElementById("order-next");
    var copyButton = document.getElementById("order-copy");
    var lastFocus = null;
    var current = null;

    function onKey(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== "Tab") return;
      var focusable = panel.querySelectorAll("button, a[href]");
      if (!focusable.length) return;
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    function close() {
      dialog.hidden = true;
      document.body.classList.remove("lock");
      document.removeEventListener("keydown", onKey);
      if (lastFocus) lastFocus.focus();
    }

    function open(plan) {
      current = plan;
      title.textContent = plan.name;
      price.textContent = plan.price;
      items.replaceChildren();
      plan.items.forEach(function (text) {
        var li = document.createElement("li");
        li.textContent = text;
        items.appendChild(li);
      });
      next.textContent = nextStep();
      lastFocus = document.activeElement;
      dialog.hidden = false;
      document.body.classList.add("lock");
      panel.focus();
      document.addEventListener("keydown", onKey);
      track("open_plan", { plan: plan.key });
    }

    document.querySelectorAll("[data-plan]").forEach(function (button) {
      button.addEventListener("click", function () {
        var card = button.closest(".plan");
        open({
          key: button.getAttribute("data-plan"),
          name: card.querySelector("h3").textContent.trim(),
          price: card.querySelector(".price").textContent.trim(),
          items: Array.prototype.map.call(card.querySelectorAll("li"), function (li) {
            return li.textContent.trim();
          })
        });
      });
    });

    dialog.addEventListener("click", function (event) {
      if (event.target === backdrop || event.target.closest("[data-close]")) close();
    });

    copyButton.addEventListener("click", function () {
      if (!current) return;
      var text = orderMessage(current.name, current.price);
      copyText(text).then(function () {
        toast("已复制定单信息");
        track("copy_order", { plan: current.key });
      }).catch(function () {
        toast("没有复制成功，请手动记下方案和价格");
      });
    });
  }

  function bindTheme() {
    var button = document.querySelector("[data-theme-toggle]");
    var meta = document.querySelector('meta[name="theme-color"]');
    function apply(theme) {
      document.documentElement.setAttribute("data-theme", theme);
      document.documentElement.style.colorScheme = theme;
      try { localStorage.setItem("qbadi-theme", theme); } catch (e) {}
      if (button) {
        var next = theme === "dark" ? "浅色" : "深色";
        button.textContent = next;
        button.setAttribute("aria-label", "切换到" + next);
      }
      if (meta) meta.setAttribute("content", theme === "dark" ? "#161616" : "#ffffff");
    }
    apply(document.documentElement.getAttribute("data-theme") || "light");
    if (!button) return;
    button.addEventListener("click", function () {
      var current = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      apply(current);
      track("theme_toggle", { theme: current });
    });
  }

  function bindCatalog() {
    var input = document.querySelector("[data-catalog-search]");
    if (!input) return;
    var items = Array.prototype.slice.call(document.querySelectorAll("[data-catalog-item]"));
    var groups = Array.prototype.slice.call(document.querySelectorAll("[data-catalog-group]"));
    var empty = document.querySelector("[data-catalog-empty]");
    function apply() {
      var q = input.value.trim().toLowerCase();
      items.forEach(function (item) {
        var hay = (item.getAttribute("data-keywords") + " " + item.textContent).toLowerCase();
        item.hidden = !!q && hay.indexOf(q) === -1;
      });
      groups.forEach(function (group) {
        group.hidden = !group.querySelector("[data-catalog-item]:not([hidden])");
      });
      if (empty) empty.hidden = !!document.querySelector("[data-catalog-item]:not([hidden])");
    }
    input.addEventListener("input", apply);
    if (input.form) {
      input.form.addEventListener("submit", function (event) {
        event.preventDefault();
      });
    }
    var preset = new URLSearchParams(location.search).get("q");
    if (preset) input.value = preset;
    apply();
  }

  function bindCountdown() {
    var node = document.querySelector(".countdown");
    if (!node) return;
    var end = Date.parse(node.getAttribute("data-end"));
    if (!end) return;
    var parts = {
      d: node.querySelector("[data-part='d']"),
      h: node.querySelector("[data-part='h']"),
      m: node.querySelector("[data-part='m']"),
      s: node.querySelector("[data-part='s']")
    };
    function pad(n) { return n < 10 ? "0" + n : String(n); }
    function tick() {
      var left = end - Date.now();
      if (left < 0) left = 0;
      var total = Math.floor(left / 1000);
      parts.d.textContent = pad(Math.floor(total / 86400));
      parts.h.textContent = pad(Math.floor((total % 86400) / 3600));
      parts.m.textContent = pad(Math.floor((total % 3600) / 60));
      parts.s.textContent = pad(total % 60);
    }
    tick();
    setInterval(tick, 1000);
  }

  loadAnalytics();
  bindTheme();
  bindCopy();
  bindPlans();
  bindCountdown();
  bindCatalog();
})();
