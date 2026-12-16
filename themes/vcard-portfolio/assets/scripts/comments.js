/*
 * vCard Portfolio · 评论组件
 * 读取 Gridea Pro 评论设置（写在 [data-comments] 的 data-* 属性上），评论区进入视口后再加载对应服务：
 * Valine、Waline、Twikoo、Gitalk、Giscus、Disqus（填写 API Key 时使用 DisqusJS）、Cusdis。
 * 明暗模式切换时，Waline、Giscus、Disqus、Cusdis 同步配色。
 */
(function () {
  "use strict";

  var mount = document.querySelector("[data-comments]");
  if (!mount || mount.getAttribute("data-comments-ready")) return;
  mount.setAttribute("data-comments-ready", "true");

  var html = document.documentElement;
  var statusEl = mount.querySelector("[data-comments-status]");
  var target = document.createElement("div");
  target.className = "vc-comments__widget";
  mount.appendChild(target);

  function attr(name) {
    return (mount.getAttribute("data-" + name) || "").trim();
  }
  function setStatus(text) {
    if (!statusEl) return;
    statusEl.hidden = !text;
    statusEl.textContent = text || "";
  }
  function isDark() {
    return html.getAttribute("data-theme") !== "light";
  }
  function langCode() {
    var lang = attr("lang") || html.lang || "zh-CN";
    return /^zh/i.test(lang) ? "zh-CN" : lang.toLowerCase().indexOf("en") === 0 ? "en" : lang;
  }
  function pagePath() {
    return window.location.pathname.replace(/index\.html$/, "");
  }

  var loaded = {};
  function loadScript(src, extra) {
    if (loaded[src]) return loaded[src];
    loaded[src] = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = src;
      s.async = true;
      if (extra) {
        Object.keys(extra).forEach(function (k) {
          s.setAttribute(k, extra[k]);
        });
      }
      s.onload = function () { resolve(); };
      s.onerror = function () {
        delete loaded[src];
        reject(new Error("加载失败：" + src));
      };
      document.head.appendChild(s);
    });
    return loaded[src];
  }
  function loadStyle(href) {
    if (document.querySelector('link[href="' + href + '"]')) return;
    var l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = href;
    document.head.appendChild(l);
  }

  function missing(fields) {
    var empty = fields.filter(function (f) { return !attr(f[0]); }).map(function (f) { return f[1]; });
    if (empty.length) {
      setStatus("评论暂不可用。");
      if (window.console) console.warn("[vcard-portfolio] 评论设置缺少：" + empty.join("、"));
      return true;
    }
    return false;
  }

  var themeListeners = [];
  function onThemeChange(fn) {
    themeListeners.push(fn);
  }
  new MutationObserver(function (list) {
    for (var i = 0; i < list.length; i += 1) {
      if (list[i].attributeName === "data-theme") {
        themeListeners.forEach(function (fn) { fn(isDark()); });
        return;
      }
    }
  }).observe(html, { attributes: true, attributeFilter: ["data-theme"] });

  var platforms = {
    Valine: function () {
      if (missing([["app-id", "App ID"], ["app-key", "App Key"]])) return null;
      return loadScript("https://unpkg.com/valine@1.5.1/dist/Valine.min.js").then(function () {
        var opts = {
          el: target,
          appId: attr("app-id"),
          appKey: attr("app-key"),
          path: pagePath(),
          placeholder: "发表评论",
          visitor: false,
          lang: langCode() === "zh-CN" ? "zh-CN" : "en",
        };
        if (attr("server-urls")) opts.serverURLs = attr("server-urls");
        new window.Valine(opts);
      });
    },

    Waline: function () {
      if (missing([["server-urls", "Server URL"]])) return null;
      loadStyle("https://unpkg.com/@waline/client@v3/dist/waline.css");
      return import("https://unpkg.com/@waline/client@v3/dist/waline.js").then(function (mod) {
        mod.init({
          el: target,
          serverURL: attr("server-urls"),
          path: pagePath(),
          lang: langCode(),
          dark: 'html[data-theme="dark"]',
        });
      });
    },

    Twikoo: function () {
      if (missing([["env-id", "Environment ID"]])) return null;
      target.id = "vc-twikoo";
      return loadScript("https://cdn.jsdelivr.net/npm/twikoo@1/dist/twikoo.all.min.js").then(function () {
        return window.twikoo.init({
          envId: attr("env-id"),
          el: "#vc-twikoo",
          path: pagePath(),
          lang: langCode(),
        });
      });
    },

    Gitalk: function () {
      if (missing([["client-id", "Client ID"], ["client-secret", "Client Secret"], ["repo", "Repository"], ["owner", "Owner"]])) return null;
      loadStyle("https://unpkg.com/gitalk@1/dist/gitalk.css");
      return loadScript("https://unpkg.com/gitalk@1/dist/gitalk.min.js").then(function () {
        var admin = attr("admin") || attr("owner");
        var gitalk = new window.Gitalk({
          clientID: attr("client-id"),
          clientSecret: attr("client-secret"),
          repo: attr("repo"),
          owner: attr("owner"),
          admin: admin.split(/[,，\s]+/).filter(Boolean),
          id: pagePath().slice(0, 50),
          title: document.title,
          language: langCode() === "zh-CN" ? "zh-CN" : "en",
          distractionFreeMode: false,
        });
        gitalk.render(target);
      });
    },

    Giscus: function () {
      if (missing([["repo", "Repository"], ["repo-id", "Repository ID"], ["category", "Category"], ["category-id", "Category ID"]])) return null;
      var giscusTheme = function (dark) { return dark ? "transparent_dark" : "light"; };
      var s = document.createElement("script");
      s.src = "https://giscus.app/client.js";
      s.async = true;
      s.crossOrigin = "anonymous";
      var data = {
        repo: attr("repo"),
        "repo-id": attr("repo-id"),
        category: attr("category"),
        "category-id": attr("category-id"),
        mapping: "pathname",
        strict: "0",
        "reactions-enabled": "1",
        "emit-metadata": "0",
        "input-position": "top",
        theme: giscusTheme(isDark()),
        lang: langCode() === "zh-CN" ? "zh-CN" : "en",
        loading: "lazy",
      };
      Object.keys(data).forEach(function (k) { s.setAttribute("data-" + k, data[k]); });
      onThemeChange(function (dark) {
        var frame = target.querySelector("iframe.giscus-frame");
        if (frame && frame.contentWindow) {
          frame.contentWindow.postMessage({ giscus: { setConfig: { theme: giscusTheme(dark) } } }, "https://giscus.app");
        }
      });
      return new Promise(function (resolve, reject) {
        s.onload = function () { resolve(); };
        s.onerror = function () { reject(new Error("加载失败：giscus")); };
        target.appendChild(s);
      });
    },

    Disqus: function () {
      if (missing([["shortname", "Shortname"]])) return null;
      target.id = "disqus_thread";
      if (attr("api-key")) {
        // 填写了 API Key：使用 DisqusJS，通过 API 读取评论
        loadStyle("https://unpkg.com/disqusjs@1.3/dist/disqusjs.css");
        return loadScript("https://unpkg.com/disqusjs@1.3/dist/disqus.js").then(function () {
          var opts = {
            shortname: attr("shortname"),
            apikey: attr("api-key"),
            identifier: pagePath(),
            url: window.location.origin + pagePath(),
            title: document.title,
          };
          if (attr("api")) opts.api = attr("api");
          new window.DisqusJS(opts);
        });
      }
      window.disqus_config = function () {
        this.page.url = window.location.origin + pagePath();
        this.page.identifier = pagePath();
      };
      onThemeChange(function () {
        if (window.DISQUS) window.DISQUS.reset({ reload: true, config: window.disqus_config });
      });
      return loadScript("https://" + encodeURIComponent(attr("shortname")) + ".disqus.com/embed.js", {
        "data-timestamp": String(Date.now()),
      });
    },

    Cusdis: function () {
      if (missing([["app-id", "App ID"]])) return null;
      var host = (attr("host") || "https://cusdis.com").replace(/\/+$/, "");
      target.id = "cusdis_thread";
      var data = {
        host: host,
        "app-id": attr("app-id"),
        "page-id": pagePath(),
        "page-url": window.location.origin + pagePath(),
        "page-title": document.title,
        theme: isDark() ? "dark" : "light",
      };
      Object.keys(data).forEach(function (k) { target.setAttribute("data-" + k, data[k]); });
      onThemeChange(function (dark) {
        if (window.CUSDIS && typeof window.CUSDIS.setTheme === "function") window.CUSDIS.setTheme(dark ? "dark" : "light");
      });
      var langPromise = langCode() === "zh-CN"
        ? loadScript(host + "/js/widget/lang/zh-cn.js").catch(function () {})
        : Promise.resolve();
      return langPromise.then(function () {
        return loadScript(host + "/js/cusdis.es.js", { type: "module" });
      });
    },
  };

  function start() {
    var name = attr("platform");
    var key = Object.keys(platforms).filter(function (k) { return k.toLowerCase() === name.toLowerCase(); })[0];
    if (!key) {
      setStatus("评论暂不可用。");
      if (window.console) console.warn("[vcard-portfolio] 不支持的评论服务：" + name);
      return;
    }
    var result;
    try {
      result = platforms[key]();
    } catch (err) {
      setStatus("评论加载失败，请刷新页面重试。");
      return;
    }
    if (!result) return; // 配置不完整，已显示提示
    Promise.resolve(result).then(
      function () { setStatus(""); },
      function () { setStatus("评论加载失败，请检查网络后刷新页面重试。"); }
    );
  }

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(
      function (entries) {
        if (entries.some(function (e) { return e.isIntersecting; })) {
          io.disconnect();
          start();
        }
      },
      { rootMargin: "400px 0px" }
    );
    io.observe(mount);
  } else {
    start();
  }
})();
