/*!
 * SkyBlog for Gridea Pro — 评论加载器
 * 支持 Gridea Pro「评论设置」里的七个平台：Valine、Waline、Twikoo、Gitalk、Giscus、Disqus、Cusdis。
 * 评论区接近视口时才加载第三方脚本，明暗模式切换时同步评论区主题。
 */
(function () {
  'use strict';

  var host = document.getElementById('sb-comment-root');
  if (!host) return;
  var state = host.parentElement.querySelector('.sb-comment-state');
  var cfg = host.dataset;
  var platform = (cfg.platform || '').trim().toLowerCase();
  var root = document.documentElement;
  var path = location.pathname;
  var lang = (root.lang || 'zh-CN');

  function isDark() { return root.classList.contains('dark'); }
  function showState(text) {
    if (!state) return;
    state.textContent = text;
    state.hidden = !text;
  }
  function loadScript(src, attrs) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.async = true;
      if (attrs) Object.keys(attrs).forEach(function (k) { s.setAttribute(k, attrs[k]); });
      s.onload = resolve;
      s.onerror = function () { reject(new Error('加载失败：' + src)); };
      document.head.appendChild(s);
    });
  }
  function loadStyle(href) {
    if (document.querySelector('link[data-sb-comment-style="' + href + '"]')) return;
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = href;
    l.dataset.sbCommentStyle = href;
    document.head.appendChild(l);
  }
  function required(names) {
    var missing = names.filter(function (n) { return !cfg[n]; });
    if (missing.length) {
      showState('评论服务还没有配置完整，请在 Gridea Pro 的「评论设置」里补齐。');
      return false;
    }
    return true;
  }
  function onSchemeChange(fn) { window.addEventListener('skyblog:color-scheme-change', fn); }

  var loaders = {
    valine: function () {
      if (!required(['appId', 'appKey'])) return;
      return loadScript('https://unpkg.com/valine@1/dist/Valine.min.js').then(function () {
        host.innerHTML = '<div id="vcomments"></div>';
        var options = { el: '#vcomments', appId: cfg.appId, appKey: cfg.appKey, path: path, placeholder: '写下你的评论…', visitor: true, lang: 'zh-CN' };
        if (cfg.serverUrls) options.serverURLs = cfg.serverUrls;
        new window.Valine(options);
      });
    },
    waline: function () {
      var serverURL = cfg.serverUrls || cfg.api;
      if (!serverURL) { showState('评论服务还没有配置完整，请在 Gridea Pro 的「评论设置」里填写 Waline 服务地址。'); return; }
      loadStyle('https://unpkg.com/@waline/client@v3/dist/waline.css');
      return import('https://unpkg.com/@waline/client@v3/dist/waline.js').then(function (mod) {
        mod.init({ el: host, serverURL: serverURL, path: path, dark: 'html.dark', lang: lang });
      });
    },
    twikoo: function () {
      if (!required(['envId'])) return;
      return loadScript('https://cdn.jsdelivr.net/npm/twikoo@1/dist/twikoo.all.min.js').then(function () {
        host.innerHTML = '<div id="tcomment"></div>';
        return window.twikoo.init({ envId: cfg.envId, el: '#tcomment', path: path, lang: lang });
      });
    },
    gitalk: function () {
      if (!required(['clientId', 'clientSecret', 'repo', 'owner'])) return;
      loadStyle('https://unpkg.com/gitalk/dist/gitalk.css');
      return loadScript('https://unpkg.com/gitalk/dist/gitalk.min.js').then(function () {
        host.innerHTML = '<div id="gitalk-container"></div>';
        var admin = (cfg.admin || cfg.owner).split(',').map(function (s) { return s.trim(); }).filter(Boolean);
        new window.Gitalk({
          clientID: cfg.clientId,
          clientSecret: cfg.clientSecret,
          repo: cfg.repo,
          owner: cfg.owner,
          admin: admin,
          id: path.slice(0, 50),
          distractionFreeMode: false
        }).render('gitalk-container');
      });
    },
    giscus: function () {
      if (!required(['repo', 'repoId', 'categoryId'])) return;
      var theme = function () { return isDark() ? 'transparent_dark' : 'light'; };
      var repo = cfg.repo.indexOf('/') > 0 ? cfg.repo : (cfg.owner ? cfg.owner + '/' + cfg.repo : cfg.repo);
      var attrs = {
        'data-repo': repo,
        'data-repo-id': cfg.repoId,
        'data-category': cfg.category || '',
        'data-category-id': cfg.categoryId,
        'data-mapping': 'pathname',
        'data-strict': '0',
        'data-reactions-enabled': '1',
        'data-emit-metadata': '0',
        'data-input-position': 'top',
        'data-theme': theme(),
        'data-lang': /^zh/i.test(lang) ? 'zh-CN' : 'en',
        'data-loading': 'lazy',
        crossorigin: 'anonymous'
      };
      var s = document.createElement('script');
      s.src = 'https://giscus.app/client.js';
      s.async = true;
      Object.keys(attrs).forEach(function (k) { s.setAttribute(k, attrs[k]); });
      host.appendChild(s);
      onSchemeChange(function () {
        var frame = host.querySelector('iframe.giscus-frame');
        if (frame && frame.contentWindow) frame.contentWindow.postMessage({ giscus: { setConfig: { theme: theme() } } }, 'https://giscus.app');
      });
    },
    disqus: function () {
      if (!required(['shortname'])) return;
      host.innerHTML = '<div id="disqus_thread"></div>';
      // 填了 API Key 时用 DisqusJS（国内可访问），否则用官方嵌入脚本
      if (cfg.apiKey) {
        loadStyle('https://cdn.jsdelivr.net/npm/disqusjs@1.1/dist/disqusjs.css');
        return loadScript('https://cdn.jsdelivr.net/npm/disqusjs@1.1/dist/disqus.js').then(function () {
          var options = { shortname: cfg.shortname, siteName: document.title, identifier: path, url: location.origin + path, apikey: cfg.apiKey };
          if (cfg.api) options.api = cfg.api;
          new window.DisqusJS(options);
        });
      }
      window.disqus_config = function () { this.page.url = location.origin + path; this.page.identifier = path; };
      return loadScript('https://' + encodeURIComponent(cfg.shortname) + '.disqus.com/embed.js', { 'data-timestamp': String(Date.now()) });
    },
    cusdis: function () {
      if (!required(['appId'])) return;
      var origin = (cfg.host || 'https://cusdis.com').replace(/\/+$/, '');
      host.innerHTML = '';
      var box = document.createElement('div');
      box.id = 'cusdis_thread';
      box.dataset.host = origin;
      box.dataset.appId = cfg.appId;
      box.dataset.pageId = path;
      box.dataset.pageUrl = location.origin + path;
      box.dataset.pageTitle = document.title;
      box.dataset.theme = isDark() ? 'dark' : 'light';
      host.appendChild(box);
      onSchemeChange(function () { if (window.CUSDIS && window.CUSDIS.setTheme) window.CUSDIS.setTheme(isDark() ? 'dark' : 'light'); });
      return loadScript(origin + '/js/widget/lang/zh-cn.js').catch(function () {}).then(function () {
        return loadScript(origin + '/js/cusdis.es.js', { type: 'module' });
      });
    }
  };

  var loader = loaders[platform];
  if (!loader) {
    if (platform) showState('暂不支持这个评论平台：' + cfg.platform);
    return;
  }

  var started = false;
  function start() {
    if (started) return;
    started = true;
    showState('正在加载评论…');
    var result;
    try { result = loader(); } catch (e) { result = Promise.reject(e); }
    Promise.resolve(result).then(function () {
      if (state && state.textContent === '正在加载评论…') showState('');
    }, function () {
      showState('评论加载失败，请检查网络后刷新页面。');
    });
  }

  if ('IntersectionObserver' in window && location.hash !== '#comments') {
    var io = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) { io.disconnect(); start(); }
    }, { rootMargin: '400px 0px' });
    io.observe(host);
  } else {
    start();
  }
})();
