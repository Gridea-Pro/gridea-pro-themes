/* HeiBai — 交互脚本：阅读进度 / 明暗模式 / 搜索 / 移动端菜单 / 返回顶部 */
(function () {
    'use strict';

    var html = document.documentElement;

    /* 阅读进度 */
    var progress = document.getElementById('reading-progress');
    function updateProgress() {
        if (!progress) return;
        var doc = document.documentElement;
        var scrollable = doc.scrollHeight - window.innerHeight;
        var ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.pageYOffset / scrollable)) : 0;
        progress.style.transform = 'scaleX(' + ratio + ')';
    }
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress);
    updateProgress();

    /* 返回顶部 */
    var backTop = document.getElementById('back-to-top');
    if (backTop) {
        function toggleBackTop() {
            if (window.pageYOffset > 320) {
                backTop.classList.add('visible');
            } else {
                backTop.classList.remove('visible');
            }
        }
        window.addEventListener('scroll', toggleBackTop, { passive: true });
        toggleBackTop();
        backTop.addEventListener('click', function () {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    /* 明暗模式 */
    var themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', function () {
            var isDark = html.getAttribute('data-theme') === 'dark' ||
                (!html.getAttribute('data-theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
            var next = isDark ? 'light' : 'dark';
            html.setAttribute('data-theme', next);
            localStorage.setItem('heibai-theme', next);
            themeToggle.setAttribute('aria-label', isDark ? '切换到深色模式' : '切换到浅色模式');
        });
    }

    /* 移动端菜单 */
    var hamburger = document.getElementById('hamburger-btn');
    var nav = document.getElementById('main-nav');
    var navOverlay = document.getElementById('nav-overlay');
    function closeNav() {
        if (nav) nav.classList.remove('open');
        if (hamburger) hamburger.classList.remove('active');
        if (navOverlay) navOverlay.classList.remove('visible');
    }
    if (hamburger && nav) {
        hamburger.addEventListener('click', function () {
            var open = !nav.classList.contains('open');
            nav.classList.toggle('open', open);
            hamburger.classList.toggle('active', open);
            if (navOverlay) navOverlay.classList.toggle('visible', open);
        });
    }
    if (navOverlay) navOverlay.addEventListener('click', closeNav);

    /* 当前页导航高亮：按 URL 路径匹配菜单链接 */
    function normalizePath(raw) {
        try {
            var url = new URL(raw, window.location.href);
            var path = url.pathname.replace(/\/+$/, '');
            return path === '' ? '/' : path;
        } catch (e) {
            return (raw || '').replace(/\/+$/, '') || '/';
        }
    }
    var currentPath = normalizePath(window.location.pathname);
    var isAboutPost = currentPath === '/about' || /^\/post\/about(\/|$)/.test(currentPath);
    var isPostPage = /^\/post\//.test(currentPath);
    var navLinks = document.querySelectorAll('.nav-menu .nav-link');
    navLinks.forEach(function (link) {
        var linkPath = normalizePath(link.getAttribute('href'));
        var label = (link.textContent || '').trim();
        var active = false;
        if (isAboutPost) {
            /* 关于页：只高亮「关于」菜单 */
            active = label === '关于' || /^\/about(\/|$)/.test(linkPath);
        } else if (isPostPage) {
            /* 文章详情页：高亮「文章 / 博客」菜单，但排除「关于」 */
            var isAboutMenu = label === '关于' || /^\/about(\/|$)/.test(linkPath);
            active = !isAboutMenu && (label === '文章' || label === '博客' ||
                /^\/(post|blog|article)(\/|$)/.test(linkPath));
        } else if (linkPath === '/') {
            active = currentPath === '/' || /^\/page\/\d+$/.test(currentPath);
        } else {
            active = currentPath === linkPath || currentPath.indexOf(linkPath + '/') === 0;
        }
        if (active) {
            link.classList.add('active');
            link.setAttribute('aria-current', 'page');
        }
    });

    /* 分页：生成「1 2 3 … 57」数字页码，当前页加粗带下划线 */
    var paginationNav = document.querySelector('.pagination[data-total]');
    if (paginationNav) {
        var pgCurrent = parseInt(paginationNav.getAttribute('data-current'), 10) || 1;
        var pgTotal = parseInt(paginationNav.getAttribute('data-total'), 10) || 0;
        var prevURL = paginationNav.getAttribute('data-prev') || '';
        var nextURL = paginationNav.getAttribute('data-next') || '';

        /* 从 prev/next URL 推断页码链接模板，如 /page/2/ -> /page/{n}/ */
        function pageURL(n) {
            if (n === 1 && pgCurrent === 2 && prevURL) return prevURL;
            if (n === pgCurrent - 1 && prevURL) return prevURL;
            if (n === pgCurrent + 1 && nextURL) return nextURL;
            var sample = nextURL || prevURL;
            var m = sample.match(/^(.*?)(\d+)(\/?.*)$/);
            if (m) return m[1] + n + m[3];
            return '/page/' + n + '/';
        }

        /* 计算要显示的页码：首 3 页 + 末页 + 当前页邻域，省略处插入 … */
        function pageItems(current, total) {
            var set = {};
            function add(n) { if (n >= 1 && n <= total) set[n] = true; }
            add(1); add(2); add(3);
            add(total);
            add(current - 1); add(current); add(current + 1);
            var nums = Object.keys(set).map(Number).sort(function (a, b) { return a - b; });
            var items = [];
            for (var i = 0; i < nums.length; i++) {
                if (i > 0 && nums[i] - nums[i - 1] > 1) items.push('...');
                items.push(nums[i]);
            }
            return items;
        }

        if (pgTotal > 1) {
            var frag = document.createDocumentFragment();
            pageItems(pgCurrent, pgTotal).forEach(function (item) {
                if (item === '...') {
                    var dots = document.createElement('span');
                    dots.className = 'page-ellipsis';
                    dots.textContent = '…';
                    frag.appendChild(dots);
                } else if (item === pgCurrent) {
                    var cur = document.createElement('span');
                    cur.className = 'page-current';
                    cur.setAttribute('aria-current', 'page');
                    cur.textContent = String(item);
                    frag.appendChild(cur);
                } else {
                    var link = document.createElement('a');
                    link.className = 'page-link';
                    link.href = pageURL(item);
                    link.textContent = String(item);
                    frag.appendChild(link);
                }
            });
            paginationNav.appendChild(frag);
        }
    }

    /* 客户端搜索：读取引擎自动生成的 /api/search.json */
    var overlay = document.getElementById('search-overlay');
    var trigger = document.getElementById('search-trigger');
    var closeBtn = document.getElementById('search-modal-close');
    var input = document.getElementById('search-input');
    var results = document.getElementById('search-results');
    var index = null;
    var loading = null;

    function escapeHTML(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
        });
    }

    function loadIndex() {
        if (index) return Promise.resolve(index);
        if (loading) return loading;
        loading = fetch('/api/search.json')
            .then(function (response) {
                if (!response.ok) throw new Error('search index unavailable');
                return response.json();
            })
            .then(function (data) {
                index = Array.isArray(data) ? data : [];
                return index;
            })
            .catch(function () {
                index = [];
                return index;
            });
        return loading;
    }

    function renderResults(query) {
        if (!results) return;
        var keyword = query.trim().toLowerCase();
        if (!keyword) {
            results.innerHTML = '';
            return;
        }
        loadIndex().then(function (entries) {
            var matched = entries.filter(function (entry) {
                var haystack = [entry.title, entry.content, (entry.tags || []).join(' ')].join(' ').toLowerCase();
                return haystack.indexOf(keyword) !== -1;
            }).slice(0, 10);

            if (matched.length === 0) {
                results.innerHTML = '<div class="search-no-result">没有找到相关内容。</div>';
                return;
            }

            var htmlParts = matched.map(function (entry) {
                var date = String(entry.date || '').slice(0, 10);
                var tags = (entry.tags || []).map(function (tag) {
                    return typeof tag === 'string' ? tag : (tag.name || '');
                }).filter(Boolean).join(' · ');
                var snippet = String(entry.content || '').replace(/\s+/g, ' ').slice(0, 110);
                var meta = [date, tags].filter(Boolean).join(' / ');
                return '<a class="search-result-item" href="' + escapeHTML(entry.link) + '">' +
                    '<span class="search-result-title">' + escapeHTML(entry.title) + '</span>' +
                    (meta ? '<span class="search-result-meta">' + escapeHTML(meta) + '</span>' : '') +
                    (snippet ? '<span class="search-result-excerpt">' + escapeHTML(snippet) + '…</span>' : '') +
                    '</a>';
            });
            results.innerHTML = htmlParts.join('');
        });
    }

    function openSearch() {
        if (!overlay) return;
        closeNav();
        overlay.classList.add('active');
        if (input) {
            input.value = '';
            input.focus();
        }
        if (results) results.innerHTML = '';
        loadIndex();
    }

    function closeSearch() {
        if (overlay) overlay.classList.remove('active');
    }

    if (trigger) trigger.addEventListener('click', openSearch);
    if (closeBtn) closeBtn.addEventListener('click', closeSearch);
    if (overlay) {
        overlay.addEventListener('click', function (event) {
            if (event.target === overlay) closeSearch();
        });
    }
    if (input) {
        var debounce;
        input.addEventListener('input', function () {
            clearTimeout(debounce);
            debounce = setTimeout(function () { renderResults(input.value); }, 180);
        });
    }
    /* 文章目录浮层：点右下角按钮显示 / 再点隐藏（仅文章页有目录时启用） */
    var tocPanel = document.getElementById('article-toc');
    var tocToggle = document.getElementById('toc-toggle');
    var rollBar = document.querySelector('.roll');
    function positionToc() {
        if (!tocPanel) return;
        tocPanel.style.bottom = '';
        if (!rollBar) return;
        /* 让浮层底部贴在悬浮按钮组上方，留 12px 间隙 */
        var rect = rollBar.getBoundingClientRect();
        tocPanel.style.bottom = (window.innerHeight - rect.top + 12) + 'px';
    }
    function openToc() {
        if (!tocPanel || !tocToggle) return;
        positionToc();
        tocPanel.classList.add('visible');
        tocPanel.setAttribute('aria-hidden', 'false');
        tocToggle.classList.add('active');
        tocToggle.setAttribute('aria-expanded', 'true');
    }
    function closeToc() {
        if (!tocPanel || !tocToggle) return;
        tocPanel.classList.remove('visible');
        tocPanel.setAttribute('aria-hidden', 'true');
        tocToggle.classList.remove('active');
        tocToggle.setAttribute('aria-expanded', 'false');
    }
    if (tocPanel && tocToggle) {
        tocToggle.classList.add('visible');
        positionToc();
        tocToggle.addEventListener('click', function (event) {
            event.stopPropagation();
            if (tocPanel.classList.contains('visible')) closeToc();
            else openToc();
        });
        /* 点目录内链接跳转后自动收起 */
        tocPanel.addEventListener('click', function (event) {
            event.stopPropagation();
            if (event.target.closest && event.target.closest('a[href^="#"]')) closeToc();
        });
        /* 点浮层与按钮以外区域关闭 */
        document.addEventListener('click', function (event) {
            if (tocPanel.classList.contains('visible') &&
                !tocPanel.contains(event.target) && !tocToggle.contains(event.target)) closeToc();
        });
        window.addEventListener('resize', positionToc);
    }

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') {
            closeSearch();
            closeNav();
            closeToc();
        }
    });

    /* 文章目录滚动高亮 */
    var tocLinks = document.querySelectorAll('.article-toc-body a[href^="#"]');
    if (tocLinks.length) {
        var tocItems = [];
        tocLinks.forEach(function (link) {
            var id = decodeURIComponent(link.getAttribute('href').slice(1));
            var target = document.getElementById(id);
            if (target) tocItems.push({ link: link, target: target });
        });
        function highlightToc() {
            var active = null;
            for (var i = 0; i < tocItems.length; i++) {
                if (tocItems[i].target.getBoundingClientRect().top <= 140) {
                    active = tocItems[i].link;
                }
            }
            tocLinks.forEach(function (link) { link.classList.remove('active'); });
            if (active) active.classList.add('active');
        }
        window.addEventListener('scroll', highlightToc, { passive: true });
        highlightToc();
    }

    /* 轻量语法着色：把纯文本代码转成带 tok-* class 的 span，保持 textContent 不变 */
    var KEYWORDS = [
        'const','let','var','function','return','if','else','for','while','do','switch','case','break','continue',
        'class','extends','new','this','super','import','export','from','default','async','await','try','catch',
        'finally','throw','typeof','instanceof','in','of','delete','void','yield','interface','type','enum',
        'def','elif','pass','lambda','global','nonlocal','with','as','raise','assert','del','and','or','not','is',
        'package','func','range','struct','map','chan','go','defer','select','public','private','protected',
        'static','final','implements','throws','null','true','false','None','True','False','nil',
        'SELECT','FROM','WHERE','INSERT','UPDATE','DELETE','CREATE','TABLE','JOIN','ON','ORDER','GROUP','BY','LIMIT'
    ].join('|');
    var BUILTINS = [
        'console','log','window','document','Math','JSON','Object','Array','String','Number','Boolean',
        'Promise','Date','RegExp','Error','undefined','NaN','Infinity','print','len','range','list','dict',
        'set','tuple','str','int','float','bool','self','fmt','make','new','printf','echo','sudo','npm','node'
    ].join('|');
    var TOKEN_TYPES = ['comment','string','number','keyword','builtin','function','tag','property','punct'];

    function buildTokenRegex(lang) {
        var hashComment = /^(py|python|bash|sh|shell|zsh|yaml|yml|css|scss|less|ruby|rb|ini|conf|toml)$/i.test(lang || '');
        var comment = hashComment
            ? '#[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/'
            : '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/';
        var parts = [
            '(' + comment + ')',
            '("(?:\\\\.|[^"\\\\])*"|\'(?:\\\\.|[^\'\\\\])*\'|`(?:\\\\.|[^`\\\\])*`)',
            '(\\b\\d+(?:\\.\\d+)?\\b)',
            '(\\b(?:' + KEYWORDS + ')\\b)',
            '(\\b(?:' + BUILTINS + ')\\b)',
            '([A-Za-z_$][\\w$]*(?=\\s*\\())',
            '(<\\/?[A-Za-z][\\w-]*)',
            '([A-Za-z_$][\\w$]*(?=\\s*:))',
            '([{}()\\[\\];,.])'
        ];
        return new RegExp(parts.join('|'), 'g');
    }

    function highlightCode(codeEl) {
        if (/class="[^"]*(?:token|hljs|tok-)/.test(codeEl.innerHTML)) return;
        var text = codeEl.textContent;
        if (!text) return;
        var match = (codeEl.className || '').match(/language-([\w+#-]+)/);
        var re = buildTokenRegex(match ? match[1] : '');
        var out = '', last = 0, m, i, type;
        while ((m = re.exec(text)) !== null) {
            out += escapeHTML(text.slice(last, m.index));
            type = '';
            for (i = 0; i < TOKEN_TYPES.length; i++) {
                if (m[i + 1] !== undefined) { type = TOKEN_TYPES[i]; break; }
            }
            var chunk = escapeHTML(m[0]);
            out += type ? '<span class="tok-' + type + '">' + chunk + '</span>' : chunk;
            last = m.index + m[0].length;
        }
        out += escapeHTML(text.slice(last));
        codeEl.innerHTML = out;
    }

    /* 代码块：包裹外壳，生成行号 / 语言标签 / 复制按钮 */
    var pres = document.querySelectorAll('.article-content pre');
    pres.forEach(function (pre) {
        if (pre.parentNode && pre.parentNode.classList.contains('code-body')) return;
        var code = pre.querySelector('code');
        if (!code) return;

        highlightCode(code);

        var wrapper = document.createElement('div');
        wrapper.className = 'code-block';

        var header = document.createElement('div');
        header.className = 'code-header';
        var langClass = (code.className || '').match(/language-([\w+#-]+)/);
        var lang = langClass ? langClass[1] : 'code';
        var langEl = document.createElement('span');
        langEl.className = 'code-lang';
        langEl.textContent = lang;
        var copyBtn = document.createElement('button');
        copyBtn.className = 'code-copy';
        copyBtn.type = 'button';
        copyBtn.textContent = '复制';
        header.appendChild(langEl);
        header.appendChild(copyBtn);

        var body = document.createElement('div');
        body.className = 'code-body';

        pre.parentNode.insertBefore(wrapper, pre);
        wrapper.appendChild(header);
        wrapper.appendChild(body);
        body.appendChild(pre);

        var lineCount = code.textContent.replace(/\n$/, '').split('\n').length;
        var gutter = document.createElement('div');
        gutter.className = 'code-lines';
        gutter.setAttribute('aria-hidden', 'true');
        for (var i = 1; i <= lineCount; i++) {
            var n = document.createElement('span');
            n.textContent = i;
            gutter.appendChild(n);
        }
        body.insertBefore(gutter, pre);

        var expandThreshold = 12;
        if (lineCount > expandThreshold) {
            wrapper.classList.add('has-expand', 'collapsed');
            var expandBtn = document.createElement('button');
            expandBtn.className = 'code-expand';
            expandBtn.type = 'button';
            expandBtn.textContent = '展开代码（共 ' + lineCount + ' 行）';
            expandBtn.setAttribute('aria-expanded', 'false');
            expandBtn.addEventListener('click', function () {
                var collapsed = wrapper.classList.toggle('collapsed');
                expandBtn.textContent = collapsed ? '展开代码（共 ' + lineCount + ' 行）' : '收起代码';
                expandBtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
            });
            wrapper.appendChild(expandBtn);
        }

        copyBtn.addEventListener('click', function () {
            var text = code.textContent;
            function done() {
                copyBtn.textContent = '已复制';
                copyBtn.classList.add('copied');
                setTimeout(function () {
                    copyBtn.textContent = '复制';
                    copyBtn.classList.remove('copied');
                }, 1600);
            }
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(text).then(done).catch(function () {});
            } else {
                var ta = document.createElement('textarea');
                ta.value = text;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                try { document.execCommand('copy'); done(); } catch (e) {}
                document.body.removeChild(ta);
            }
        });
    });

    /* 首页公告关闭：按内容记录，内容更新后重新显示 */
    var notice = document.getElementById('home-notice');
    var noticeClose = document.getElementById('notice-close');
    if (notice && noticeClose) {
        var noticeText = (notice.querySelector('.notice-content') || notice).textContent.trim();
        var noticeKey = 'heibai-notice-' + noticeText.length + '-' + noticeText.slice(0, 16);
        var dismissed;
        try { dismissed = localStorage.getItem(noticeKey); } catch (e) { dismissed = null; }
        if (dismissed === '1') notice.classList.add('dismissed');
        noticeClose.addEventListener('click', function () {
            notice.classList.add('dismissed');
            try { localStorage.setItem(noticeKey, '1'); } catch (e) { /* 隐私模式下忽略 */ }
        });
    }

    /* 马卡龙固定配色：按内容种子生成，刷新不变，同批不重复、相邻不同色 */
    /* 低饱和、高明度的马卡龙色，深浅底色文字都能压住 */
    var MACARONS = [
        '#FBE1E4', '#FCE9D9', '#FCF3CF', '#E4F2D9', '#DAF0EA',
        '#DCEDF7', '#E6E3F6', '#F4E1F1', '#FBE6D6', '#E1F0F4',
        '#F3EAD9', '#EFE4D5', '#F9DEE8', '#FDEBCE', '#D9F0E3',
        '#D7E8FA', '#EDE0F7', '#F5E3DA', '#E8F1D6', '#F7E1D7'
    ];
    /* FNV-1a：把内容转成稳定种子 */
    function hashString(str) {
        var h = 2166136261;
        for (var i = 0; i < str.length; i++) {
            h ^= str.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return h >>> 0;
    }
    /* mulberry32：由种子驱动的确定性随机数 */
    function seededRandom(seed) {
        var s = seed >>> 0;
        return function () {
            s = (s + 0x6D2B79F5) >>> 0;
            var t = s;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }
    function shuffleSeeded(list, rnd) {
        var a = list.slice();
        for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(rnd() * (i + 1));
            var t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
    }
    /* 把马卡龙色按 0.88 压暗，作为同色系 hover 高亮色 */
    function shadeColor(hex, factor) {
        var n = parseInt(hex.slice(1), 16);
        var r = Math.round(((n >> 16) & 255) * factor);
        var g = Math.round(((n >> 8) & 255) * factor);
        var b = Math.round((n & 255) * factor);
        return '#' + [r, g, b].map(function (v) {
            return ('0' + v.toString(16)).slice(-2);
        }).join('');
    }
    /* 为一组元素按各自文本生成固定配色；textOf 可提取用于种子的文本 */
    function applyMacaronTint(elements, textOf, withShade) {
        if (!elements.length) return;
        var seedText = Array.prototype.map.call(elements, function (el) {
            return ((textOf ? textOf(el) : el.textContent) || '').replace(/\s+/g, ' ').trim();
        }).join('|');
        var rnd = seededRandom(hashString(seedText));
        var pool = [];
        var prevColor = null;
        elements.forEach(function (el) {
            if (pool.length === 0) pool = shuffleSeeded(MACARONS, rnd);
            var color = pool.pop();
            if (color === prevColor && pool.length) {
                pool.unshift(color);
                color = pool.pop();
            }
            prevColor = color;
            el.style.setProperty('--bubble-bg', color);
            if (withShade) el.style.setProperty('--bubble-strong', shadeColor(color, 0.88));
            el.classList.add('tinted');
        });
    }

    /* 闪念气泡：用正文做种子，日期/标签等元信息变化不影响配色 */
    applyMacaronTint(document.querySelectorAll('.memo-bubble'), function (b) {
        var c = b.querySelector('.memo-content');
        return c ? c.textContent : b.textContent;
    }, false);

    /* 标签 / 分类云：用标签名做种子，hover 用同色加深高亮 */
    var tagItems = document.querySelectorAll('.tag-item, .category-item');
    applyMacaronTint(tagItems, function (el) {
        return el.getAttribute('title') || el.textContent;
    }, true);

    /* 友链卡片：默认常驻马卡龙底色 + 同色边框，hover 用 --bubble-strong 加深 */
    var linkItems = document.querySelectorAll('.link-item');
    applyMacaronTint(linkItems, function (el) {
        return (el.querySelector('.link-name') || el).textContent;
    }, true);

    /* 本站信息条首字头像：单独上色（不隶属卡片） */
    var selfLetterAvatar = document.querySelectorAll('.link-self-avatar:not(img)');
    applyMacaronTint(selfLetterAvatar, function (el) {
        return el.textContent;
    }, false);

    /* 友链：复制本站信息（站名 / 简介 / 网址），供对方添加友链 */
    var siteInfoButtons = [document.getElementById('link-self-copy')].filter(Boolean);
    if (siteInfoButtons.length) {
        var selfName = (document.querySelector('.link-self-name') || {}).textContent || '';
        var selfDesc = (document.querySelector('.link-self-desc') || {}).textContent || '';
        var siteInfo = [selfName.trim(), selfDesc.trim(), window.location.origin].filter(Boolean).join('\n');
        siteInfoButtons.forEach(function (btn) {
            btn.addEventListener('click', function () {
                function done() {
                    var original = '复制站点信息';
                    btn.textContent = '已复制 ✓';
                    btn.classList.add('copied');
                    setTimeout(function () {
                        btn.textContent = original;
                        btn.classList.remove('copied');
                    }, 1600);
                }
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(siteInfo).then(done).catch(function () {});
                } else {
                    var ta = document.createElement('textarea');
                    ta.value = siteInfo;
                    ta.style.position = 'fixed';
                    ta.style.opacity = '0';
                    document.body.appendChild(ta);
                    ta.select();
                    try { document.execCommand('copy'); done(); } catch (e) {}
                    document.body.removeChild(ta);
                }
            });
        });
    }

    /* 归档手风琴：展开某一年时收起其他年份 */
    var archiveYears = document.querySelectorAll('.archive-year');
    if (archiveYears.length) {
        archiveYears.forEach(function (group) {
            var summary = group.querySelector('.archive-year-title');
            if (!summary) return;
            summary.addEventListener('click', function () {
                archiveYears.forEach(function (other) {
                    if (other !== group) other.open = false;
                });
            });
        });
    }
})();
