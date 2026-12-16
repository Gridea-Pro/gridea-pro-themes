/*!
 * vCard Portfolio for Gridea Pro — 主页交互脚本
 * 移植自 Atelier 数字工坊（halo-theme-atelier，MIT License，作者 Dream）
 */
const zt = "vcard-portfolio-mode",
  Xt = "vcard-portfolio-preset";
function z() {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return !1;
  }
}
function _t(t, n) {
  try {
    window.localStorage.setItem(t, n);
  } catch {}
}
function Mt(t) {
  const n = t.trim();
  return n.startsWith("https://") ||
    n.startsWith("http://") ||
    n.startsWith("/") ||
    n.startsWith("mailto:")
    ? n
    : "";
}
async function Zt(t) {
  if (!t) return !1;
  if (navigator.clipboard?.writeText)
    try {
      return (await navigator.clipboard.writeText(t), !0);
    } catch {
      return Ft(t);
    }
  return Ft(t);
}
function $t(t, n) {
  const e = (t.textContent || "复制").trim();
  let a = 0;
  t.addEventListener("click", async () => {
    const r = n();
    (await Zt(r)) &&
      ((t.textContent = "已复制 ✓"),
      t.classList.add("is-copied"),
      a && window.clearTimeout(a),
      (a = window.setTimeout(() => {
        ((t.textContent = e), t.classList.remove("is-copied"));
      }, 1800)));
  });
}
function Qt() {
  const t = document.querySelector("[data-brand-home]");
  if (!t) return;
  // 与原主题一致：已在首页时点击品牌标识平滑回到顶部；去掉原主题双击进入 Halo 后台的行为
  t.addEventListener("click", (a) => {
    if (a.metaKey || a.ctrlKey || a.shiftKey || a.altKey || a.button !== 0)
      return;
    try {
      const o = new URL(t.getAttribute("href") || "/", window.location.origin);
      if (
        o.pathname === window.location.pathname &&
        !o.search &&
        !window.location.search
      ) {
        (a.preventDefault(),
          window.scrollTo({ top: 0, behavior: z() ? "auto" : "smooth" }));
      }
    } catch {}
  });
}
function Gt() {
  const t = document.querySelector("[data-navbar]"),
    n = document.querySelector("[data-scroll-progress]"),
    e = document.querySelector("[data-nav-links]"),
    a = document.querySelector("[data-nav-indicator]");
  if (!t) return;
  // 导航来自 Gridea Pro 菜单：指向本页锚点（如 /#section-projects）的菜单项参与滚动高亮，
  // 其余菜单项按当前页面路径高亮
  const r = e ? Array.from(e.querySelectorAll("[data-nav-link]")) : [],
    P = (s) => s.replace(/\/index\.html$/, "/").replace(/\/+$/, "") || "/",
    o = r
      .map((s) => {
        if (!s.hash || P(s.pathname) !== P(window.location.pathname))
          return null;
        const c = document.getElementById(decodeURIComponent(s.hash.slice(1)));
        return c ? { link: s, sec: c } : null;
      })
      .filter((s) => s !== null),
    pg = (() => {
      const s = P(window.location.pathname);
      let y = null,
        c = -1;
      return (
        r.forEach((m) => {
          if (m.hash || m.origin !== window.location.origin) return;
          const w = P(m.pathname);
          (w === s || (w !== "/" && s.startsWith(w + "/"))) &&
            w.length > c &&
            ((y = m), (c = w.length));
        }),
        y
      );
    })();
  let i = pg;
  pg && pg.classList.add("is-active");
  const l = (s) => {
    if (!a || !e) return;
    if (!s) {
      a.classList.remove("is-visible");
      return;
    }
    const y = e.getBoundingClientRect(),
      c = s.getBoundingClientRect();
    ((a.style.width = `${c.width}px`),
      (a.style.transform = `translateX(${c.left - y.left}px)`),
      a.classList.add("is-visible"));
  };
  (r.forEach((s) => {
    s.addEventListener("mouseenter", () => l(s));
  }),
    e?.addEventListener("mouseleave", () => l(i)),
    i && requestAnimationFrame(() => l(i)));
  const d = () => {
    const s = window.scrollY;
    if ((t.classList.toggle("is-scrolled", s > 32), n)) {
      const y = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight,
        ),
        c = Math.min(1, Math.max(0, s / y));
      n.style.transform = `scaleX(${c.toFixed(4)})`;
    }
    if (o.length > 0) {
      const y = s + Math.min(220, window.innerHeight * 0.32);
      let c = null;
      for (const m of o) {
        const w = m.sec.getBoundingClientRect().top + s;
        y >= w && (c = m.link);
      }
      c || (c = pg);
      c !== i &&
        ((i = c),
        r.forEach((m) => m.classList.toggle("is-active", m === i)),
        l(i));
    }
  };
  (window.addEventListener("scroll", d, { passive: !0 }),
    window.addEventListener("resize", () => l(i), { passive: !0 }),
    d());
}
function Jt() {
  const t = document.querySelector("[data-navbar]"),
    n = document.querySelector("[data-mobile-nav-toggle]"),
    e = document.querySelector("[data-mobile-nav-drawer]");
  if (!n || !e) return;
  let a = null;
  const r = (o) => {
    (a && (a.cancel(), (a = null)),
      n.setAttribute("aria-expanded", String(o)),
      n.classList.toggle("is-open", o),
      o
        ? (t?.classList.add("is-menu-open"),
          (e.hidden = !1),
          !z() &&
            typeof e.animate == "function" &&
            e.animate(
              [
                { opacity: 0, transform: "translateY(-8px)" },
                { opacity: 1, transform: "translateY(0)" },
              ],
              { duration: 220, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
            ))
        : e.hidden
          ? t?.classList.remove("is-menu-open")
          : !z() && typeof e.animate == "function"
            ? ((a = e.animate(
                [
                  { opacity: 1, transform: "translateY(0)" },
                  { opacity: 0, transform: "translateY(-6px)" },
                ],
                {
                  duration: 150,
                  easing: "cubic-bezier(0.55, 0, 1, 0.45)",
                  fill: "forwards",
                },
              )),
              (a.onfinish = () => {
                (a?.cancel(),
                  (a = null),
                  (e.hidden = !0),
                  t?.classList.remove("is-menu-open"));
              }))
            : ((e.hidden = !0), t?.classList.remove("is-menu-open")));
  };
  (n.addEventListener("click", (o) => {
    (o.stopPropagation(), r(e.hidden));
  }),
    e.querySelectorAll("[data-mobile-nav-link]").forEach((o) => {
      o.addEventListener("click", () => r(!1));
    }),
    document.addEventListener("click", (o) => {
      if (e.hidden) return;
      const i = o.target;
      i && !e.contains(i) && !n.contains(i) && r(!1);
    }),
    document.addEventListener("keydown", (o) => {
      o.key === "Escape" && !e.hidden && r(!1);
    }),
    window.addEventListener("resize", () => {
      window.innerWidth > 780 && !e.hidden && r(!1);
    }));
}
function te() {
  const t = document.documentElement,
    n = document.querySelectorAll("[data-theme-toggle]"),
    e = document.querySelector("[data-preset-trigger]"),
    a = document.querySelector("[data-preset-popover]"),
    r = Array.from(document.querySelectorAll("[data-preset-option]")),
    o = (l) => {
      const d = l === "dark";
      n.forEach((s) => {
        s.setAttribute("aria-pressed", String(!d));
      });
    },
    i = (l) => {
      r.forEach((d) => {
        const s = d.getAttribute("data-preset-option") === l;
        (d.setAttribute("aria-checked", String(s)),
          d.classList.toggle("is-active", s));
      });
    };
  if (
    (o(t.getAttribute("data-theme") || "dark"),
    i(t.getAttribute("data-preset") || "dark"),
    n.forEach((l) => {
      l.addEventListener("click", () => {
        const s =
          (t.getAttribute("data-theme") === "light" ? "light" : "dark") ===
          "dark"
            ? "light"
            : "dark";
        (t.setAttribute("data-theme", s), _t(zt, s), o(s));
      });
    }),
    e && a)
  ) {
    let l = null;
    const d = (s) => {
      (l && (l.cancel(), (l = null)),
        e.setAttribute("aria-expanded", String(s)),
        s
          ? ((a.hidden = !1),
            !z() &&
              typeof a.animate == "function" &&
              a.animate(
                [
                  { opacity: 0, transform: "translateY(-4px) scale(0.96)" },
                  { opacity: 1, transform: "translateY(0) scale(1)" },
                ],
                { duration: 200, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
              ))
          : a.hidden ||
            (!z() && typeof a.animate == "function"
              ? ((l = a.animate(
                  [
                    { opacity: 1, transform: "translateY(0) scale(1)" },
                    { opacity: 0, transform: "translateY(-4px) scale(0.96)" },
                  ],
                  {
                    duration: 130,
                    easing: "cubic-bezier(0.55, 0, 1, 0.45)",
                    fill: "forwards",
                  },
                )),
                (l.onfinish = () => {
                  (l?.cancel(), (l = null), (a.hidden = !0));
                }))
              : (a.hidden = !0)));
    };
    (e.addEventListener("click", (s) => {
      (s.stopPropagation(), d(a.hidden));
    }),
      r.forEach((s) => {
        s.addEventListener("click", () => {
          const y = s.getAttribute("data-preset-option") || "dark",
            c = y === "light" || y === "mint" ? "light" : "dark";
          (t.setAttribute("data-preset", y),
            t.setAttribute("data-theme", c),
            _t(Xt, y),
            _t(zt, c),
            i(y),
            o(c),
            d(!1));
        });
      }),
      document.addEventListener("click", (s) => {
        if (a.hidden) return;
        const y = s.target;
        y && !a.contains(y) && !e.contains(y) && d(!1);
      }),
      document.addEventListener("keydown", (s) => {
        s.key === "Escape" && !a.hidden && d(!1);
      }));
  }
}
function ee() {
  document.querySelectorAll("[data-police-icp]").forEach((t) => {
    const e = (t.getAttribute("data-police-icp") || "").replace(/\D+/g, "");
    e && (t.href = `https://beian.mps.gov.cn/#/query/webSearch?code=${e}`);
  });
}
function ne() {
  const t = document.querySelectorAll("[data-greeting-text]"),
    n = document.querySelectorAll("[data-live-clock]"),
    e = () => {
      const a = new Date(),
        r = a.getHours(),
        o = String(a.getMinutes()).padStart(2, "0");
      if (t.length > 0) {
        let i = "欢迎来到我的个人主页";
        (r >= 5 && r < 12
          ? (i = "早上好，保持专注与创造")
          : r >= 12 && r < 18
            ? (i = "下午好，探索产品与工程细节")
            : r >= 18 && r < 23
              ? (i = "晚上好，欢迎浏览作品与导览")
              : (i = "夜深了，注意休息"),
          t.forEach((l) => {
            l.textContent = i;
          }));
      }
      n.forEach((i) => {
        ((i.textContent = `${String(r).padStart(2, "0")}:${o}`),
          (i.hidden = !1));
      });
    };
  (e(), window.setInterval(e, 3e4));
}
function ae() {
  const t = document.querySelector("[data-site-cat-tabs]"),
    n = document.querySelector("[data-sites-grid]"),
    e = t?.querySelector("[data-tab-indicator]");
  if (!t || !n) return;
  const a = Array.from(t.querySelectorAll("[data-site-cat]")),
    r = Array.from(n.querySelectorAll("[data-site-card]"));
  if (a.length < 2 || r.length === 0) return;
  const o = (i) => {
    if (!e) return;
    const l = t.getBoundingClientRect(),
      d = i.getBoundingClientRect(),
      s = d.left - l.left + t.scrollLeft;
    ((e.style.width = `${d.width}px`),
      (e.style.transform = `translateX(${s}px)`));
  };
  (a.forEach((i) => {
    i.addEventListener("click", () => {
      const l = i.getAttribute("data-site-cat") || "__all__";
      (a.forEach((d) => d.setAttribute("aria-selected", String(d === i))),
        o(i),
        r.forEach((d) => {
          const s = d.getAttribute("data-site-category") || "";
          d.hidden = l !== "__all__" && s !== l;
        }));
    });
  }),
    (t.hidden = !1),
    requestAnimationFrame(() => o(a[0])),
    window.addEventListener("resize", () => {
      const i = a.find((l) => l.getAttribute("aria-selected") === "true");
      i && o(i);
    }));
}
let O = null,
  Y = null,
  ft = null,
  V = null,
  qt = !1;
function Et() {
  if (!O || !O.open || qt) return;
  if (z() || !Y || typeof Y.animate != "function") {
    O.close();
    return;
  }
  qt = !0;
  let t = "scale(0.95)";
  if (V) {
    const e = Y.getBoundingClientRect();
    if (e.width > 0 && e.height > 0) {
      const a = V.left + V.width / 2 - (e.left + e.width / 2),
        r = V.top + V.height / 2 - (e.top + e.height / 2),
        o = Math.max(0.25, Math.min(1, V.width / e.width));
      t = `translate(${a * 0.45}px, ${r * 0.45}px) scale(${Math.max(0.7, o)})`;
    }
  }
  const n = Y.animate(
    [
      { opacity: 1, transform: "translate(0, 0) scale(1)" },
      { opacity: 0, transform: t },
    ],
    {
      duration: 185,
      easing: "cubic-bezier(0.55, 0, 1, 0.45)",
      fill: "forwards",
    },
  );
  n.onfinish = () => {
    (n.cancel(), (qt = !1), (V = null), O?.close());
  };
}
function oe(t, n = "", e) {
  if (!(!t || typeof HTMLDialogElement > "u")) {
    if (((V = e ? e.getBoundingClientRect() : null), !O)) {
      ((O = document.createElement("dialog")),
        (O.className = "image-lightbox"),
        O.setAttribute("aria-label", "图片放大预览"));
      const a = document.createElement("div");
      a.className = "image-lightbox__shell";
      const r = document.createElement("button");
      ((r.type = "button"),
        (r.className = "image-lightbox__close"),
        r.setAttribute("aria-label", "关闭大图预览"),
        (r.textContent = "✕"),
        r.addEventListener("click", Et),
        (Y = document.createElement("img")),
        (Y.className = "image-lightbox__img"),
        (Y.alt = ""),
        (ft = document.createElement("p")),
        (ft.className = "image-lightbox__caption"),
        a.append(r, Y, ft),
        O.appendChild(a),
        O.addEventListener("click", (o) => {
          (o.target === O || o.target === a) && Et();
        }),
        O.addEventListener("cancel", (o) => {
          (o.preventDefault(), o.stopPropagation(), Et());
        }),
        window.addEventListener(
          "keydown",
          (o) => {
            o.key === "Escape" &&
              O?.open &&
              (o.preventDefault(), o.stopPropagation(), Et());
          },
          !0,
        ),
        document.body.appendChild(O));
    }
    (Y && ((Y.src = t), (Y.alt = n || "放大预览图")),
      ft && ((ft.textContent = n), (ft.hidden = !n)),
      O.open ||
        (O.showModal(),
        O.querySelector(".image-lightbox__close")?.focus({
          preventScroll: !0,
        })),
      !z() &&
        Y &&
        typeof Y.animate == "function" &&
        requestAnimationFrame(() => {
          if (!Y) return;
          let a = "scale(0.95)";
          if (V) {
            const r = Y.getBoundingClientRect();
            if (r.width > 0 && r.height > 0) {
              const o = V.left + V.width / 2 - (r.left + r.width / 2),
                i = V.top + V.height / 2 - (r.top + r.height / 2),
                l = Math.max(0.45, Math.min(0.96, V.width / r.width));
              a = `translate(${o * 0.45}px, ${i * 0.45}px) scale(${l})`;
            }
          }
          Y.animate(
            [
              { opacity: 0, transform: a },
              { opacity: 1, transform: "translate(0, 0) scale(1)" },
            ],
            { duration: 300, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
          );
        }));
  }
}
function St(t) {
  t.querySelectorAll(
    "img[data-lightbox-img], [data-prose-lightbox] img",
  ).forEach((n) => {
    n.dataset.lightboxBound !== "true" &&
      ((n.dataset.lightboxBound = "true"),
      n.classList.add("is-zoomable"),
      n.title || (n.title = "点击放大查看原图"),
      n.addEventListener("click", (e) => {
        (e.stopPropagation(), n.closest("a") && e.preventDefault());
        const a =
          n
            .closest("figure")
            ?.querySelector("figcaption")
            ?.textContent?.trim() ||
          n.alt ||
          "";
        oe(n.currentSrc || n.src, a, n);
      }));
  });
}
function re() {
  St(document);
}
function ie() {
  document.querySelectorAll("[data-project-stack]").forEach((t) => {
    t.setAttribute(
      "data-project-stack",
      (t.getAttribute("data-project-stack") || "").replace(/，/g, ","),
    );
  });
  const t = document.querySelector("[data-stack-filter]"),
    n = document.querySelector("[data-project-facet-list]"),
    e = document.querySelector("[data-facet-indicator]"),
    a = document.querySelector("[data-stack-drawer-toggle]"),
    r = document.querySelector("[data-stack-toggle-label]"),
    o = document.querySelector("[data-stack-drawer]"),
    i = document.querySelector("[data-stack-filter-list]"),
    l = document.querySelector("[data-project-search-wrap]"),
    d = document.querySelector("[data-project-search]"),
    s = document.querySelector("[data-stack-filter-empty]"),
    y = document.querySelector("[data-project-grid]");
  if (!y) return;
  const c = Array.from(y.querySelectorAll("[data-project-card]"));
  if (c.length < 2) return;
  l && (l.hidden = !1);
  const m = new Map(),
    w = new Map(),
    M = new Map(),
    _ = new WeakMap(),
    K = new WeakMap();
  c.forEach((f) => {
    const p = f.getAttribute("data-project-stack") || "",
      g = p
        .split(",")
        .map((j) => j.trim())
        .filter(Boolean),
      E = new Set(g);
    (_.set(f, E), E.forEach((j) => m.set(j, (m.get(j) || 0) + 1)));
    const S = (f.getAttribute("data-project-status") || "").trim();
    S && w.set(S, (w.get(S) || 0) + 1);
    const h = (f.getAttribute("data-project-type") || "").trim();
    h && M.set(h, (M.get(h) || 0) + 1);
    const T = [
      f.getAttribute("data-project-title") || "",
      f.getAttribute("data-project-summary") || "",
      f.getAttribute("data-project-description") || "",
      p,
      S,
      h,
      f.getAttribute("data-project-platform") || "",
    ]
      .join(" ")
      .toLowerCase();
    K.set(f, T);
  });
  let I = "__all__",
    L = "__all__",
    H = "";
  const R = [],
    X = [],
    tt = () => {
      if (!e || !n) return;
      const f = R.find((p) => p.dataset.filterValue === I);
      f &&
        ((e.style.width = `${f.offsetWidth}px`),
        (e.style.transform = `translateX(${f.offsetLeft}px)`));
    },
    U = () => {
      const f = z(),
        p = new Map(),
        g = new Set();
      f ||
        c.forEach((h) => {
          h.hidden || (g.add(h), p.set(h, h.getBoundingClientRect()));
        });
      let E = 0;
      const S = H.trim().toLowerCase();
      if (
        (c.forEach((h) => {
          const T = _.get(h),
            j = L === "__all__" || (T !== void 0 && T.has(L));
          let Z = !0;
          I.startsWith("status:")
            ? (Z =
                (h.getAttribute("data-project-status") || "").trim() ===
                I.slice(7))
            : I.startsWith("type:") &&
              (Z =
                (h.getAttribute("data-project-type") || "").trim() ===
                I.slice(5));
          const F = !S || (K.get(h) || "").includes(S),
            st = j && Z && F;
          ((h.hidden = !st), st && (E += 1));
        }),
        f ||
          c.forEach((h) => {
            if (h.hidden || typeof h.animate != "function") return;
            const T = h.getBoundingClientRect(),
              j = p.get(h);
            if (j && g.has(h)) {
              const Z = j.left - T.left,
                F = j.top - T.top;
              (Math.abs(Z) > 1 || Math.abs(F) > 1) &&
                h.animate(
                  [
                    { transform: `translate(${Z}px, ${F}px)` },
                    { transform: "translate(0, 0)" },
                  ],
                  { duration: 300, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
                );
            } else
              h.animate(
                [
                  { opacity: 0, transform: "scale(0.97) translateY(6px)" },
                  { opacity: 1, transform: "scale(1) translateY(0)" },
                ],
                { duration: 240, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
              );
          }),
        R.forEach((h) =>
          h.setAttribute("aria-pressed", String(h.dataset.filterValue === I)),
        ),
        X.forEach((h) =>
          h.setAttribute("aria-pressed", String(h.dataset.filterValue === L)),
        ),
        a && r)
      ) {
        const h = L !== "__all__";
        (a.classList.toggle("has-active", h),
          (r.textContent = h ? `技术栈：${L}` : "技术栈筛选"));
      }
      (s && (s.hidden = E > 0), requestAnimationFrame(tt));
    },
    C = (f, p, g, E, S = "") => {
      const h = document.createElement("button");
      return (
        (h.type = "button"),
        (h.className = S ? `filter-chip ${S}` : "filter-chip"),
        (h.dataset.filterValue = p),
        h.setAttribute("aria-pressed", String(g)),
        (h.textContent = f),
        h.addEventListener("click", E),
        h
      );
    };
  let q = !1;
  if (n && (w.size >= 2 || M.size >= 2)) {
    if (
      (R.push(
        C(
          `全部 (${c.length})`,
          "__all__",
          !0,
          () => {
            ((I = "__all__"), U());
          },
          "filter-chip--facet",
        ),
      ),
      w.size >= 2)
    ) {
      const f = ["已发布", "维护中", "开发中", "暂停中", "已归档"];
      Array.from(w.entries())
        .sort((p, g) => {
          const E = f.indexOf(p[0]),
            S = f.indexOf(g[0]);
          return (E === -1 ? 99 : E) - (S === -1 ? 99 : S);
        })
        .forEach(([p, g]) => {
          R.push(
            C(
              `${p} (${g})`,
              `status:${p}`,
              !1,
              () => {
                ((I = I === `status:${p}` ? "__all__" : `status:${p}`), U());
              },
              "filter-chip--facet",
            ),
          );
        });
    }
    (M.size >= 2 &&
      Array.from(M.entries())
        .sort((f, p) => p[1] - f[1] || f[0].localeCompare(p[0], "zh-CN"))
        .forEach(([f, p]) => {
          R.push(
            C(
              `${f} (${p})`,
              `type:${f}`,
              !1,
              () => {
                ((I = I === `type:${f}` ? "__all__" : `type:${f}`), U());
              },
              "filter-chip--facet",
            ),
          );
        }),
      R.forEach((f) => n.appendChild(f)),
      (n.hidden = !1),
      (q = !0),
      requestAnimationFrame(tt),
      window.addEventListener("resize", tt, { passive: !0 }));
  }
  if (i && o && a && m.size >= 2) {
    const f = Array.from(m.entries()).sort(
        (g, E) => E[1] - g[1] || g[0].localeCompare(E[0], "zh-CN"),
      ),
      p = C("全部技术栈", "__all__", !0, () => {
        ((L = "__all__"), U());
      });
    (X.push(p),
      i.appendChild(p),
      f.forEach(([g, E]) => {
        const S = C(`${g} (${E})`, g, !1, () => {
          ((L = L === g ? "__all__" : g), U());
        });
        (X.push(S), i.appendChild(S));
      }),
      (a.hidden = !1),
      a.addEventListener("click", () => {
        const g = o.hidden;
        ((o.hidden = !g),
          a.setAttribute("aria-expanded", String(g)),
          g &&
            !z() &&
            typeof o.animate == "function" &&
            o.animate(
              [
                { opacity: 0, transform: "translateY(-6px)" },
                { opacity: 1, transform: "translateY(0)" },
              ],
              { duration: 220, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
            ));
      }),
      (q = !0));
  }
  (t && q && (t.hidden = !1),
    d &&
      d.addEventListener("input", () => {
        ((H = d.value), U());
      }));
}
function dt(t, n) {
  const e =
    /(!\[[^\]]*\]\([^)]+\)|\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`)/g;
  let a = 0,
    r;
  for (; (r = e.exec(n)) !== null; ) {
    r.index > a && t.appendChild(document.createTextNode(n.slice(a, r.index)));
    const o = r[0];
    if (o.startsWith("![")) {
      const i = o.match(/^!\[([^\]]*)\]\(([^)]+)\)$/),
        l = i ? Mt(i[2]) : "";
      if (i && l) {
        const d = document.createElement("img");
        ((d.src = l),
          (d.alt = i[1]),
          (d.loading = "lazy"),
          d.setAttribute("data-lightbox-img", ""),
          t.appendChild(d));
      } else t.appendChild(document.createTextNode(o));
    } else if (o.startsWith("[")) {
      const i = o.match(/^\[([^\]]+)\]\(([^)]+)\)$/),
        l = i ? Mt(i[2]) : "";
      if (i && l) {
        const d = document.createElement("a");
        ((d.href = l),
          (d.textContent = i[1]),
          (l.startsWith("http://") || l.startsWith("https://")) &&
            ((d.target = "_blank"), (d.rel = "noopener noreferrer")),
          t.appendChild(d));
      } else t.appendChild(document.createTextNode(o));
    } else if (o.startsWith("**") && o.endsWith("**")) {
      const i = document.createElement("strong");
      ((i.textContent = o.slice(2, -2)), t.appendChild(i));
    } else if (o.startsWith("*") && o.endsWith("*")) {
      const i = document.createElement("em");
      ((i.textContent = o.slice(1, -1)), t.appendChild(i));
    } else if (o.startsWith("`") && o.endsWith("`")) {
      const i = document.createElement("code");
      ((i.textContent = o.slice(1, -1)), t.appendChild(i));
    }
    a = r.index + o.length;
  }
  a < n.length && t.appendChild(document.createTextNode(n.slice(a)));
}
function Nt(t) {
  return t
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((n) => n.trim());
}
function se(t) {
  const n = t.trim();
  if (!n.includes("|") && !n.includes("-")) return !1;
  const e = Nt(n);
  return e.length > 0 && e.every((a) => /^:?-{3,}:?$/.test(a));
}
function xt(t, n) {
  t.replaceChildren();
  const e = n.replace(
    /\r\n/g,
    `
`,
  ).split(`
`);
  let a = null,
    r = null,
    o = [],
    i = !1,
    l = [];
  const d = () => {
      if (o.length === 0) return;
      const c = document.createElement("p");
      (o.forEach((m, w) => {
        (w > 0 && c.appendChild(document.createElement("br")), dt(c, m));
      }),
        t.appendChild(c),
        (o = []));
    },
    s = () => {
      a && (t.appendChild(a), (a = null), (r = null));
    },
    y = () => {
      const c = document.createElement("pre"),
        m = document.createElement("code");
      ((m.textContent = l.join(`
`)),
        c.appendChild(m),
        t.appendChild(c),
        (l = []));
    };
  for (let c = 0; c < e.length; c += 1) {
    const m = e[c],
      w = m.trim();
    if (w.startsWith("```")) {
      (d(), s(), i ? (y(), (i = !1)) : (i = !0));
      continue;
    }
    if (i) {
      l.push(m);
      continue;
    }
    if (w.includes("|") && c + 1 < e.length && se(e[c + 1])) {
      (d(), s());
      const L = Nt(w),
        H = [];
      for (c += 2; c < e.length && e[c].trim().includes("|"); )
        (H.push(Nt(e[c])), (c += 1));
      c -= 1;
      const R = document.createElement("div");
      R.className = "prose-table-wrap";
      const X = document.createElement("table"),
        tt = document.createElement("thead"),
        U = document.createElement("tr");
      if (
        (L.forEach((C) => {
          const q = document.createElement("th");
          (dt(q, C), U.appendChild(q));
        }),
        tt.appendChild(U),
        X.appendChild(tt),
        H.length > 0)
      ) {
        const C = document.createElement("tbody");
        (H.forEach((q) => {
          const f = document.createElement("tr");
          (L.forEach((p, g) => {
            const E = document.createElement("td");
            (dt(E, q[g] ?? ""), f.appendChild(E));
          }),
            C.appendChild(f));
        }),
          X.appendChild(C));
      }
      (R.appendChild(X), t.appendChild(R));
      continue;
    }
    const M = w.match(/^(#{1,3})\s+(.+)$/),
      _ = w.match(/^[-*]\s+(.+)$/),
      K = w.match(/^\d+[.)]\s+(.+)$/),
      I = w.match(/^>\s*(.+)$/);
    if (!w) (d(), s());
    else if (/^[-*_]{3,}$/.test(w))
      (d(), s(), t.appendChild(document.createElement("hr")));
    else if (I) {
      (d(), s());
      const L = document.createElement("blockquote");
      (dt(L, I[1]), t.appendChild(L));
    } else if (M) {
      (d(), s());
      const L = Math.min(M[1].length + 2, 5),
        H = document.createElement(`h${L}`);
      (dt(H, M[2]), t.appendChild(H));
    } else if (_) {
      (d(),
        r !== "ul" && (s(), (a = document.createElement("ul")), (r = "ul")));
      const L = document.createElement("li");
      (dt(L, _[1]), a.appendChild(L));
    } else if (K) {
      (d(),
        r !== "ol" && (s(), (a = document.createElement("ol")), (r = "ol")));
      const L = document.createElement("li");
      (dt(L, K[1]), a.appendChild(L));
    } else (s(), o.push(m));
  }
  (i && y(), d(), s(), St(t));
}
function ce() {
  document.querySelectorAll("[data-markdown-source]").forEach((t) => {
    const n = (t.textContent || "").trim();
    n && xt(t, n);
  });
}
function le() {
  const t = document.querySelectorAll("[data-project-modal-trigger]");
  if (t.length === 0 || typeof HTMLDialogElement > "u") return;
  let n = null,
    e = null,
    a = null,
    r = null,
    o = null,
    i = null,
    l = null,
    d = null,
    s = null,
    y = null,
    c = null,
    m = null,
    w = null,
    M = null,
    _ = null,
    K = "",
    I = null,
    L = !1;
  const H = (C) => {
      try {
        const q = new URL(window.location.href);
        (C
          ? q.searchParams.set("project", C)
          : q.searchParams.delete("project"),
          window.history.replaceState(null, "", q.toString()));
      } catch {}
    },
    R = (C, q, f, p = !1) => {
      const g = document.createElement("a");
      if (
        ((g.className = f
          ? "btn btn--primary btn--sm"
          : "btn btn--secondary btn--sm"),
        (g.href = C),
        p)
      ) {
        C.startsWith("/") && g.setAttribute("download", "");
        const E = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        (E.setAttribute("viewBox", "0 0 24 24"),
          E.setAttribute("width", "14"),
          E.setAttribute("height", "14"),
          E.setAttribute("fill", "none"),
          E.setAttribute("stroke", "currentColor"),
          E.setAttribute("stroke-width", "2"),
          E.setAttribute("stroke-linecap", "round"),
          E.setAttribute("stroke-linejoin", "round"),
          E.setAttribute("aria-hidden", "true"));
        const S = document.createElementNS(
          "http://www.w3.org/2000/svg",
          "path",
        );
        S.setAttribute("d", "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4");
        const h = document.createElementNS(
          "http://www.w3.org/2000/svg",
          "polyline",
        );
        h.setAttribute("points", "7 10 12 15 17 10");
        const T = document.createElementNS(
          "http://www.w3.org/2000/svg",
          "line",
        );
        (T.setAttribute("x1", "12"),
          T.setAttribute("x2", "12"),
          T.setAttribute("y1", "15"),
          T.setAttribute("y2", "3"),
          E.append(S, h, T));
        const j = document.createElement("span");
        ((j.textContent = q), g.append(E, j));
      } else g.textContent = q;
      return (
        (C.startsWith("http://") || C.startsWith("https://")) &&
          ((g.target = "_blank"), (g.rel = "noopener noreferrer")),
        g
      );
    },
    X = () => {
      if (!n || !n.open || L) return;
      if ((H(null), z() || typeof n.animate != "function")) {
        n.close();
        return;
      }
      L = !0;
      const C = window.innerWidth <= 639,
        q = I?.dx ?? 0,
        f = I?.dy ?? 12,
        p = C
          ? "translateY(12px) scale(0.96)"
          : `translate(${q * 0.14}px, ${f * 0.14}px) scale(0.95)`,
        g = n.animate(
          [
            { opacity: 1, transform: "translate(0, 0) scale(1)" },
            { opacity: 0, transform: p },
          ],
          {
            duration: 190,
            easing: "cubic-bezier(0.55, 0, 1, 0.45)",
            fill: "forwards",
          },
        );
      g.onfinish = () => {
        (g.cancel(), (L = !1), n?.close());
      };
    },
    tt = () => {
      if (n) return n;
      ((n = document.createElement("dialog")),
        (n.className = "project-modal"),
        n.setAttribute("aria-labelledby", "project-modal-title"));
      const C = document.createElement("div");
      C.className = "project-modal__shell";
      const q = document.createElement("div");
      q.className = "project-modal__header";
      const f = document.createElement("div");
      ((e = document.createElement("div")),
        (e.className = "project-card__badges"),
        (a = document.createElement("h2")),
        (a.id = "project-modal-title"),
        (a.className = "project-modal__title"),
        (r = document.createElement("p")),
        (r.className = "project-modal__meta"),
        f.append(e, a, r));
      const p = document.createElement("div");
      ((p.className = "project-modal__head-actions"),
        (o = document.createElement("button")),
        (o.type = "button"),
        (o.className = "btn btn--ghost btn--sm project-modal__share"),
        (o.textContent = "复制分享链接"),
        $t(o, () => K || window.location.href));
      const g = document.createElement("button");
      ((g.type = "button"),
        (g.className = "project-modal__close"),
        g.setAttribute("aria-label", "关闭作品详情"),
        (g.textContent = "✕"),
        g.addEventListener("click", X),
        p.append(o, g),
        q.append(f, p));
      const E = document.createElement("div");
      ((E.className = "project-modal__body"),
        (i = document.createElement("figure")),
        (i.className = "project-modal__cover"),
        (l = document.createElement("img")),
        (l.alt = ""),
        l.setAttribute("data-lightbox-img", ""),
        i.appendChild(l),
        St(i),
        (d = document.createElement("p")),
        (d.className = "project-modal__summary"),
        (s = document.createElement("div")),
        (s.className = "project-modal__dist"),
        (y = document.createElement("div")),
        (y.className = "project-modal__desc prose"),
        (c = document.createElement("div")),
        (c.className = "project-modal__blocks"),
        (m = document.createElement("details")),
        (m.className = "changelog-panel"));
      const S = document.createElement("summary");
      S.className = "changelog-panel__summary";
      const h = document.createElement("span");
      h.textContent = "更新日志";
      const T = document.createElement("span");
      return (
        (T.className = "changelog-panel__hint"),
        (T.textContent = "点击展开"),
        S.append(h, T),
        (w = document.createElement("div")),
        (w.className = "changelog-panel__body prose"),
        m.append(S, w),
        (M = document.createElement("ul")),
        (M.className = "tech-chip-list"),
        E.append(i, d, s, y, c, m, M),
        (_ = document.createElement("div")),
        (_.className = "project-modal__footer"),
        C.append(q, E, _),
        n.appendChild(C),
        n.addEventListener("click", (j) => {
          j.target === n && X();
        }),
        n.addEventListener("cancel", (j) => {
          (j.preventDefault(), X());
        }),
        document.body.appendChild(n),
        n
      );
    },
    U = (C, q = !0) => {
      const f = tt(),
        p = (b) => (C.getAttribute(b) || "").trim(),
        g = p("data-project-slug"),
        E = p("data-project-page-url"),
        S = p("data-project-title"),
        h = p("data-project-type"),
        T = p("data-project-ownership"),
        j = p("data-project-status"),
        Z = p("data-project-version"),
        F = p("data-project-role"),
        st = p("data-project-period"),
        et = p("data-project-cover"),
        ct = p("data-project-summary"),
        ut = p("data-project-description").replace(/\\n/g, "\n"),
        ht = p("data-project-stack"),
        pt = p("data-project-demo"),
        wt = p("data-project-repo"),
        gt = p("data-project-docs"),
        rt = p("data-project-download"),
        At = p("data-project-platform"),
        v = p("data-project-package-size"),
        x = p("data-project-mirror-url"),
        $ = p("data-project-mirror-code"),
        W = p("data-project-changelog").replace(/\\n/g, "\n");
      try {
        const b = new URL(window.location.href);
        (g && b.searchParams.set("project", g), (K = b.toString()));
      } catch {
        K = window.location.href;
      }
      if (
        (o &&
          ((o.textContent = "复制分享链接"), o.classList.remove("is-copied")),
        a && (a.textContent = S),
        e)
      ) {
        if ((e.replaceChildren(), h)) {
          const b = document.createElement("span");
          ((b.className = "badge badge--type"),
            (b.textContent = h),
            e.appendChild(b));
        }
        if (T) {
          const b = document.createElement("span");
          ((b.className = `badge badge--ownership ${T === "原创" ? "badge--ownership-original" : "badge--ownership-fork"}`),
            (b.textContent = T),
            e.appendChild(b));
        }
        if (j) {
          const b = document.createElement("span"),
            N =
              j === "已发布"
                ? "badge--status-released"
                : j === "维护中"
                  ? "badge--status-active"
                  : j === "开发中"
                    ? "badge--status-wip"
                    : j === "暂停中"
                      ? "badge--status-paused"
                      : "badge--status-archived";
          b.className = `badge badge--status ${N}`;
          const D = document.createElement("span");
          ((D.className = "badge__dot"), D.setAttribute("aria-hidden", "true"));
          const B = document.createElement("span");
          ((B.textContent = j), b.append(D, B), e.appendChild(b));
        }
        if (Z) {
          const b = document.createElement("span");
          ((b.className = "badge badge--version"),
            (b.textContent = Z),
            e.appendChild(b));
        }
        e.hidden = e.childElementCount === 0;
      }
      if (r) {
        const b = [F, st].filter(Boolean);
        ((r.textContent = b.join(" · ")), (r.hidden = b.length === 0));
      }
      if (
        (i &&
          l &&
          ((i.hidden = !et), et && ((l.src = et), (l.alt = `${S} 预览图`))),
        d && ((d.textContent = ct), (d.hidden = !ct)),
        s)
      ) {
        s.replaceChildren();
        const b = [
          At ? `适用平台：${At}` : "",
          v ? `安装包体积：${v}` : "",
        ].filter(Boolean);
        if (b.length > 0) {
          const N = document.createElement("div");
          ((N.className = "project-modal__dist-meta"),
            b.forEach((D) => {
              const B = document.createElement("span");
              ((B.className = "project-modal__dist-pill"),
                (B.textContent = D),
                N.appendChild(B));
            }),
            s.appendChild(N));
        }
        if (x || $) {
          const N = document.createElement("div");
          if (((N.className = "project-mirror-bar"), x)) {
            const D = Mt(x);
            D && N.appendChild(R(D, "备用下载 ↗", !1));
          }
          if ($) {
            const D = document.createElement("div");
            D.className = "project-mirror-code";
            const B = document.createElement("span");
            B.textContent = "提取码：";
            const it = document.createElement("strong");
            ((it.textContent = $), B.appendChild(it));
            const at = document.createElement("button");
            ((at.type = "button"),
              (at.className = "btn btn--ghost btn--sm"),
              (at.textContent = "复制提取码"),
              $t(at, () => $),
              D.append(B, at),
              N.appendChild(D));
          }
          s.appendChild(N);
        }
        s.hidden = s.childElementCount === 0;
      }
      if ((y && (ut ? xt(y, ut) : y.replaceChildren(), (y.hidden = !ut)), c)) {
        c.replaceChildren();
        const b = C.querySelector("template[data-project-blocks]");
        if (b) {
          const N = b.content.cloneNode(!0);
          (N.querySelectorAll(".modal-block__text").forEach((D) => {
            const B = (D.textContent || "").trim().replace(/\\n/g, "\n");
            B && xt(D, B);
          }),
            N.querySelectorAll("img").forEach((D) => {
              D.setAttribute("data-lightbox-img", "");
            }),
            c.appendChild(N),
            St(c));
        }
        c.hidden = !c.querySelector(".modal-block");
      }
      (m &&
        w &&
        ((m.open = !1),
        W
          ? (xt(w, W), (m.hidden = !1))
          : (w.replaceChildren(), (m.hidden = !0))),
        M &&
          (M.replaceChildren(),
          ht
            .split(",")
            .map((b) => b.trim())
            .filter(Boolean)
            .forEach((b) => {
              const N = document.createElement("li");
              ((N.className = "tech-chip"),
                (N.textContent = b),
                M?.appendChild(N));
            }),
          (M.hidden = M.childElementCount === 0)),
        _ &&
          (_.replaceChildren(),
          rt && _.appendChild(R(rt, "下载安装包", !0, !0)),
          pt && _.appendChild(R(pt, "在线演示", !rt)),
          wt && _.appendChild(R(wt, "源码仓库", !1)),
          gt && _.appendChild(R(gt, "文档", !1)),
          E && _.appendChild(R(E, "查看详情页 ↗", !1)),
          (_.hidden = _.childElementCount === 0)));
      const nt = C.getBoundingClientRect(),
        Q = nt.left + nt.width / 2 - window.innerWidth / 2,
        G = nt.top + nt.height / 2 - window.innerHeight / 2;
      if (
        ((I = { dx: Q, dy: G }),
        q && g && H(g),
        f.open || f.showModal(),
        !z() && typeof f.animate == "function")
      ) {
        const b = window.innerWidth <= 639,
          N = b
            ? "translateY(16px) scale(0.96)"
            : `translate(${Q * 0.14}px, ${G * 0.14}px) scale(0.95)`;
        f.animate(
          [
            { opacity: 0, transform: N },
            { opacity: 1, transform: "translate(0, 0) scale(1)" },
          ],
          { duration: b ? 260 : 340, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
        );
      }
    };
  t.forEach((C) => {
    C.addEventListener("click", () => {
      const q = C.closest("[data-project-card]");
      q && U(q, !0);
    });
  });
  try {
    const C = new URLSearchParams(window.location.search).get("project");
    if (C) {
      const q = Array.from(
        document.querySelectorAll("[data-project-card]"),
      ).find((f) => f.getAttribute("data-project-slug") === C);
      q && requestAnimationFrame(() => U(q, !1));
    }
  } catch {}
}
function de() {
  if (z() || !window.matchMedia("(hover: hover) and (pointer: fine)").matches)
    return;
  document
    .querySelectorAll(".project-card, .site-row, .ai-telemetry-card")
    .forEach((c) => {
      c.addEventListener("pointermove", (m) => {
        const w = c.getBoundingClientRect();
        (c.style.setProperty("--mx", `${m.clientX - w.left}px`),
          c.style.setProperty("--my", `${m.clientY - w.top}px`));
      });
    });
  const n = document.querySelector(".hero-stage"),
    e = document.querySelector("[data-hero-parallax]");
  if (!n || !e) return;
  let a = 0,
    r = 0,
    o = 0,
    i = 0,
    l = 0,
    d = !0;
  const s = () => {
    l && (cancelAnimationFrame(l), (l = 0));
  };
  (typeof IntersectionObserver < "u" &&
    new IntersectionObserver(
      (m) => {
        ((d = m[0]?.isIntersecting ?? !0), d || s());
      },
      { threshold: 0.01 },
    ).observe(n),
    document.addEventListener("visibilitychange", () => {
      document.hidden && s();
    }));
  const y = () => {
    if (!d || document.hidden) {
      l = 0;
      return;
    }
    ((o += (a - o) * 0.08),
      (i += (r - i) * 0.08),
      (e.style.transform = `translate3d(${o.toFixed(2)}px, ${i.toFixed(2)}px, 0)`),
      Math.abs(a - o) > 0.05 || Math.abs(r - i) > 0.05
        ? (l = requestAnimationFrame(y))
        : (l = 0));
  };
  (n.addEventListener("pointermove", (c) => {
    if (!d || document.hidden) return;
    const m = n.getBoundingClientRect(),
      w = (c.clientX - m.left) / m.width - 0.5,
      M = (c.clientY - m.top) / m.height - 0.5;
    ((a = -w * 14), (r = -M * 10), l || (l = requestAnimationFrame(y)));
  }),
    n.addEventListener("pointerleave", () => {
      ((a = 0),
        (r = 0),
        !l && d && !document.hidden && (l = requestAnimationFrame(y)));
    }));
}
function ue() {
  document.documentElement.getAttribute("data-click-effect") !== "true" ||
    z() ||
    document.addEventListener("pointerdown", (t) => {
      if (t.button !== 0) return;
      const n = document.createElement("span");
      ((n.className = "click-ripple"),
        (n.style.left = `${t.clientX}px`),
        (n.style.top = `${t.clientY}px`),
        document.body.appendChild(n),
        window.setTimeout(() => n.remove(), 480));
    });
}
function pe() {
  const t = document.querySelector("[data-back-to-top]");
  if (!t) return;
  const n = () => {
    t.hidden = window.scrollY < 420;
  };
  (window.addEventListener("scroll", n, { passive: !0 }),
    n(),
    t.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: z() ? "auto" : "smooth" });
    }));
}
function Ft(t) {
  const n = document.createElement("textarea");
  ((n.value = t),
    n.setAttribute("readonly", ""),
    (n.style.position = "fixed"),
    (n.style.opacity = "0"),
    document.body.appendChild(n),
    n.select());
  let e = !1;
  try {
    e = document.execCommand("copy");
  } catch {
    e = !1;
  }
  return (n.remove(), e);
}
function me() {
  document.querySelectorAll("[data-copy-text]").forEach((s) => {
    $t(s, () => s.getAttribute("data-copy-text") || "");
  });
  const n = document.querySelectorAll("[data-qr-zoom-src]");
  if (n.length === 0 || typeof HTMLDialogElement > "u") return;
  let e = null,
    a = null,
    r = null,
    o = null,
    i = !1;
  const l = () => {
      if (!e || !e.open || i) return;
      if (z() || typeof e.animate != "function") {
        e.close();
        return;
      }
      i = !0;
      const s = o?.dx ?? 0,
        y = o?.dy ?? 10,
        c = e.animate(
          [
            { opacity: 1, transform: "translate(0, 0) scale(1)" },
            {
              opacity: 0,
              transform: `translate(${s * 0.12}px, ${y * 0.12}px) scale(0.95)`,
            },
          ],
          {
            duration: 180,
            easing: "cubic-bezier(0.55, 0, 1, 0.45)",
            fill: "forwards",
          },
        );
      c.onfinish = () => {
        (c.cancel(), (i = !1), e?.close());
      };
    },
    d = () => {
      if (e) return e;
      ((e = document.createElement("dialog")),
        (e.className = "project-modal contact-qr-modal"),
        e.setAttribute("aria-labelledby", "contact-qr-modal-title"));
      const s = document.createElement("div");
      s.className = "contact-qr-modal__shell";
      const y = document.createElement("div");
      ((y.className = "project-modal__header"),
        (r = document.createElement("h2")),
        (r.id = "contact-qr-modal-title"),
        (r.className = "project-modal__title"));
      const c = document.createElement("button");
      ((c.type = "button"),
        (c.className = "project-modal__close"),
        c.setAttribute("aria-label", "关闭二维码放大弹窗"),
        (c.textContent = "✕"),
        c.addEventListener("click", l),
        y.append(r, c));
      const m = document.createElement("div");
      m.className = "contact-qr-modal__body";
      const w = document.createElement("div");
      ((w.className = "contact-qr-modal__frame"),
        (a = document.createElement("img")),
        (a.alt = ""),
        w.appendChild(a));
      const M = document.createElement("p");
      return (
        (M.className = "contact-qr-modal__hint"),
        (M.textContent = "请使用微信 / QQ 扫描上方二维码"),
        m.append(w, M),
        s.append(y, m),
        e.appendChild(s),
        e.addEventListener("click", (_) => {
          _.target === e && l();
        }),
        e.addEventListener("cancel", (_) => {
          (_.preventDefault(), l());
        }),
        document.body.appendChild(e),
        e
      );
    };
  n.forEach((s) => {
    s.addEventListener("click", () => {
      const y = s.getAttribute("data-qr-zoom-src") || "",
        c = s.getAttribute("data-qr-zoom-title") || "扫码联系";
      if (!y) return;
      const m = d();
      (a && ((a.src = y), (a.alt = c)), r && (r.textContent = c));
      const w = s.getBoundingClientRect(),
        M = w.left + w.width / 2 - window.innerWidth / 2,
        _ = w.top + w.height / 2 - window.innerHeight / 2;
      ((o = { dx: M, dy: _ }),
        m.open || m.showModal(),
        !z() &&
          typeof m.animate == "function" &&
          m.animate(
            [
              {
                opacity: 0,
                transform: `translate(${M * 0.12}px, ${_ * 0.12}px) scale(0.95)`,
              },
              { opacity: 1, transform: "translate(0, 0) scale(1)" },
            ],
            { duration: 300, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
          ));
    });
  });
}
function Lt(t) {
  return !Number.isFinite(t) || t <= 0
    ? "0"
    : t >= 1e9
      ? `${(t / 1e9).toFixed(2)}B`
      : t >= 1e6
        ? `${(t / 1e6).toFixed(2)}M`
        : t >= 1e3
          ? `${(t / 1e3).toFixed(1)}K`
          : String(Math.round(t));
}
function Ct(t) {
  const n = t.getFullYear(),
    e = String(t.getMonth() + 1).padStart(2, "0"),
    a = String(t.getDate()).padStart(2, "0");
  return `${n}-${e}-${a}`;
}
const fe = [
  {
    id: "gemini",
    color: "#4285f4",
    aliases: ["gemini", "google", "vertex"],
    svgInner:
      '<path d="M12 2c.6 5.2 4.8 9.4 10 10-5.2.6-9.4 4.8-10 10-.6-5.2-4.8-9.4-10-10 5.2-.6 9.4-4.8 10-10Z"/>',
  },
  {
    id: "openai",
    color: "#10a37f",
    aliases: ["openai", "gpt", "chatgpt", "codex", "o1", "o3", "o4"],
    svgInner:
      '<circle cx="12" cy="12" r="3.2"/><path d="M12 3.5a4.5 4.5 0 0 1 4.3 3.2A4.5 4.5 0 0 1 20 11a4.5 4.5 0 0 1-1.7 3.5 4.5 4.5 0 0 1-4.1 6 4.5 4.5 0 0 1-4.3-1.4A4.5 4.5 0 0 1 4 14a4.5 4.5 0 0 1 1.7-3.5A4.5 4.5 0 0 1 9.8 4.5 4.5 4.5 0 0 1 12 3.5Z"/>',
  },
  {
    id: "claude",
    color: "#d97757",
    aliases: ["claude", "anthropic"],
    svgInner:
      '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M7.5 4.2l9 15.6M16.5 4.2l-9 15.6"/>',
  },
  {
    id: "antigravity",
    color: "#f59e0b",
    aliases: ["antigravity", "反重力"],
    svgInner:
      '<path d="M7.5 16C4.4 16 2 13.8 2 11s2.4-5 5.5-5c3.8 0 6.2 10 9 10 3.1 0 5.5-2.2 5.5-5s-2.4-5-5.5-5c-3.8 0-6.2 10-9 10Z"/>',
  },
  {
    id: "opencode",
    color: "#22d3ee",
    aliases: ["opencode"],
    svgInner:
      '<polyline points="8 7 3 12 8 17"/><polyline points="16 7 21 12 16 17"/><line x1="14" y1="5" x2="10" y2="19"/>',
  },
  {
    id: "openrouter",
    color: "#6366f1",
    aliases: ["openrouter"],
    svgInner:
      '<circle cx="5" cy="12" r="2.2"/><circle cx="19" cy="6" r="2.2"/><circle cx="19" cy="18" r="2.2"/><path d="M7.2 12h4.2c1.6 0 2.4-6 5.4-6M11.4 12c1.6 0 2.4 6 5.4 6"/>',
  },
  {
    id: "grok",
    color: "#cbd5e1",
    aliases: ["grok", "xai"],
    svgInner: '<circle cx="12" cy="12" r="8"/><path d="M5.5 18.5 18.5 5.5"/>',
  },
  {
    id: "deepseek",
    color: "#4f46e5",
    aliases: ["deepseek", "深度求索"],
    svgInner:
      '<path d="M3 14c2.5-5 6.5-7 11-7 3.2 0 5.5 1.8 7 4.2-2.2 0-3.5.8-4.5 2 1.2 1.8.4 4.8-3.5 4.8-4.2 0-7.5-1.5-10-4Z"/><circle cx="14.5" cy="11" r="1" fill="currentColor" stroke="none"/>',
  },
  {
    id: "qwen",
    color: "#8b5cf6",
    aliases: ["qwen", "通义", "通义千问"],
    svgInner:
      '<polygon points="12 2.5 20.2 7.25 20.2 16.75 12 21.5 3.8 16.75 3.8 7.25"/><circle cx="12" cy="12" r="3"/>',
  },
  {
    id: "kimi",
    color: "#06b6d4",
    aliases: ["kimi", "moonshot", "月之暗面"],
    svgInner: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z"/>',
  },
  {
    id: "zhipu",
    color: "#3b82f6",
    aliases: ["zhipu", "glm", "智谱"],
    svgInner: '<path d="M5 6h14L5 18h14"/>',
  },
  {
    id: "doubao",
    color: "#ec4899",
    aliases: ["doubao", "豆包", "火山"],
    svgInner:
      '<path d="M12 3c2.5 3 6 5.5 6 10a6 6 0 0 1-12 0c0-4.5 3.5-7 6-10Z"/><circle cx="12" cy="14" r="2"/>',
  },
  {
    id: "minimax",
    color: "#f43f5e",
    aliases: ["minimax"],
    svgInner: '<path d="M3 17V7l4.5 6L12 7l4.5 6L21 7v10"/>',
  },
  {
    id: "cursor",
    color: "#38bdf8",
    aliases: ["cursor"],
    svgInner:
      '<polygon points="12 2.5 20.5 7.2 12 12 3.5 7.2"/><path d="M3.5 7.2v9.6L12 21.5l8.5-4.7V7.2"/><line x1="12" y1="12" x2="12" y2="21.5"/>',
  },
  {
    id: "copilot",
    color: "#a78bfa",
    aliases: ["copilot"],
    svgInner:
      '<rect x="3" y="8" width="18" height="10" rx="4"/><circle cx="9" cy="13" r="1.5"/><circle cx="15" cy="13" r="1.5"/><path d="M8 8V6a4 4 0 0 1 8 0v2"/>',
  },
  {
    id: "mistral",
    color: "#fb923c",
    aliases: ["mistral"],
    svgInner: '<path d="M4 5h4v4h8V5h4v14h-4v-6h-2v3h-4v-3H8v6H4V5Z"/>',
  },
  {
    id: "llama",
    color: "#0ea5e9",
    aliases: ["llama", "meta"],
    svgInner:
      '<path d="M4 15c0-3.5 2.2-6 4.6-6 2.1 0 3.4 2.2 3.4 3 0-.8 1.3-3 3.4-3 2.4 0 4.6 2.5 4.6 6s-2.2 4-4.2 4c-1.8 0-3-1.4-3.8-2.8-.8 1.4-2 2.8-3.8 2.8-2 0-4.2-1.2-4.2-4Z"/>',
  },
  {
    id: "perplexity",
    color: "#14b8a6",
    aliases: ["perplexity", "sonar"],
    svgInner: '<path d="M12 3v18M5 7l7 5 7-5M5 17l7-5 7 5M5 7v10M19 7v10"/>',
  },
  {
    id: "siliconflow",
    color: "#a855f7",
    aliases: ["siliconflow", "硅基"],
    svgInner:
      '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
  },
  {
    id: "oneapi",
    color: "#eab308",
    aliases: ["oneapi", "newapi", "one-api"],
    svgInner:
      '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="4" r="1.8"/><circle cx="19" cy="16" r="1.8"/><circle cx="5" cy="16" r="1.8"/><path d="M12 6v3M14.6 13.5l2.8 1.6M9.4 13.5l-2.8 1.6"/>',
  },
];
function Ot(t, n) {
  const e = (t || "").trim().toLowerCase();
  for (const a of fe)
    if (a.id === e || a.aliases.some((r) => e.includes(r))) return a;
  return {
    id: "custom",
    color: n,
    aliases: [],
    svgInner: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
  };
}
function Yt(t, n = 13) {
  const e = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  return (
    e.setAttribute("viewBox", "0 0 24 24"),
    e.setAttribute("width", String(n)),
    e.setAttribute("height", String(n)),
    e.setAttribute("fill", "none"),
    e.setAttribute("stroke", "currentColor"),
    e.setAttribute("stroke-width", "1.9"),
    e.setAttribute("stroke-linecap", "round"),
    e.setAttribute("stroke-linejoin", "round"),
    e.setAttribute("aria-hidden", "true"),
    e.classList.add("ai-provider-icon"),
    (e.style.color = t.color),
    (e.innerHTML = t.svgInner),
    e
  );
}
function he() {
  const t = [],
    n = ["Gemini", "OpenAI / GPT", "反重力", "OpenCode"],
    e = new Date();
  e.setHours(12, 0, 0, 0);
  const a = { Gemini: 0, "OpenAI / GPT": 0, 反重力: 0, OpenCode: 0 };
  for (let r = 364; r >= 0; r -= 1) {
    const o = new Date(e);
    o.setDate(e.getDate() - r);
    const i =
        (o.getFullYear() * 37 + (o.getMonth() + 1) * 101 + o.getDate() * 17) %
        97,
      l = o.getDay() === 0 || o.getDay() === 6;
    if (r > 12 && (l ? i % 3 === 0 : i % 7 === 0)) continue;
    const d = 0.55 + 0.45 * Math.sin(r / 13),
      s = Math.round((32e4 + i * 36e3) * d * (l ? 0.65 : 1.15)),
      y = Math.max(8, Math.round(s / 16500)),
      c = Number(((s / 1e6) * 0.95).toFixed(2)),
      m =
        r < 35
          ? i % 4 === 0
            ? n[2]
            : i % 3 === 0
              ? n[3]
              : n[0]
          : r < 120
            ? i % 3 === 0
              ? n[0]
              : n[1]
            : n[i % 4];
    ((a[m] += s),
      t.push({ date: Ct(o), tokens: s, requests: y, cost: c, top_model: m }));
  }
  return {
    updated_at: new Date().toISOString(),
    currency: "USD",
    models: Object.entries(a)
      .map(([r, o]) => ({ name: r, tokens: o }))
      .sort((r, o) => o.tokens - r.tokens),
    days: t,
  };
}
function ge(t, n, e) {
  if (z()) {
    t.textContent = e(n);
    return;
  }
  const a = 450,
    r = performance.now(),
    o = (i) => {
      const l = Math.min(1, (i - r) / a),
        d = 1 - Math.pow(1 - l, 3);
      ((t.textContent = e(n * d)),
        l < 1 ? requestAnimationFrame(o) : (t.textContent = e(n)));
    };
  requestAnimationFrame(o);
}
function ye() {
  const t = document.querySelector("[data-ai-telemetry]");
  if (!t) return;
  const n = (t.getAttribute("data-ai-url") || "").trim(),
    e = t.getAttribute("data-ai-default-range") === "365" ? 365 : 180,
    a =
      t.getAttribute("data-ai-default-metric") === "requests"
        ? "requests"
        : "tokens",
    r = t.getAttribute("data-ai-hide-cost") !== "false",
    o = (t.getAttribute("data-ai-currency") || "USD").trim(),
    i = t.getAttribute("data-ai-demo") === "true",
    l = t.querySelector("[data-ai-snapshot]"),
    d = t.querySelector("[data-ai-heatmap-stage]"),
    s = t.querySelector("[data-ai-heatmap-scroll]"),
    y = t.querySelector("[data-ai-months]"),
    c = t.querySelector("[data-ai-grid]"),
    m = t.querySelector("[data-ai-tooltip]"),
    w = t.querySelector("[data-ai-tip-date]"),
    M = t.querySelector("[data-ai-tip-metrics]"),
    _ = t.querySelector("[data-ai-tip-model]"),
    K = t.querySelector("[data-ai-models-panel]"),
    I = t.querySelector("[data-ai-models-bar]"),
    L = t.querySelector("[data-ai-models-legend]"),
    H = t.querySelector("[data-ai-sync-text]"),
    R = t.querySelector('[data-ai-kpi="tokens"]'),
    X = t.querySelector('[data-ai-kpi="requests"]'),
    tt = t.querySelector('[data-ai-kpi="active_days"]'),
    U = t.querySelector('[data-ai-kpi="streak"]'),
    C = t.querySelector('[data-ai-kpi="cost"]'),
    q = t.closest("#section-ai-usage"),
    f = q?.querySelector("[data-ai-metric-tabs]") ?? null,
    p = q?.querySelector("[data-ai-range-tabs]") ?? null;
  if (!c || !y || !d || !s) return;
  let g = e,
    E = a,
    S = null,
    h = "",
    T = !1,
    j = null,
    Z = null,
    F = null;
  const st = [
      "var(--accent)",
      "#38bdf8",
      "#34d399",
      "#fb7185",
      "#a78bfa",
      "#94a3b8",
    ],
    et = (v) => {
      if (!v) return;
      const x = v.querySelector("[data-ai-seg-indicator]"),
        $ = v.querySelector('[aria-selected="true"]');
      !x ||
        !$ ||
        ((x.style.width = `${$.offsetWidth}px`),
        (x.style.transform = `translateX(${$.offsetLeft}px)`));
    },
    ct = () => {
      const v = Z || j;
      (c.classList.toggle("has-model-focus", !!v),
        c.querySelectorAll(".ai-cell[data-day-model]").forEach((x) => {
          const $ = x.getAttribute("data-day-model") || "";
          x.classList.toggle("is-model-match", !!(v && $ === v));
        }),
        I &&
          (I.classList.toggle("has-focus", !!v),
          I.querySelectorAll(".ai-models-bar__seg").forEach((x) => {
            x.classList.toggle("is-active", !!(v && x.dataset.modelName === v));
          })),
        L &&
          L.querySelectorAll(".ai-model-pill").forEach((x) => {
            x.classList.toggle("is-active", !!(v && x.dataset.modelName === v));
          }));
    },
    ut = (v) => {
      if (!m || !w || !M || !_) return;
      const x = v.dataset.date || "",
        $ = Number(v.dataset.tokens || "0"),
        W = Number(v.dataset.requests || "0"),
        nt = Number(v.dataset.cost || "0"),
        Q = v.dataset.dayModel || "";
      if (((w.textContent = x), $ === 0 && W === 0))
        ((M.textContent = "当日无 AI 调用记录"),
          (_.textContent = ""),
          (_.hidden = !0));
      else {
        const it = [`${Lt($)} Tokens`, `${W} 次调用`];
        if (
          (!r && nt > 0 && it.push(`${o} ${nt.toFixed(2)}`),
          (M.textContent = it.join(" · ")),
          _.replaceChildren(),
          Q)
        ) {
          const at = Ot(Q, "var(--accent)");
          _.appendChild(Yt(at, 12));
          const lt = document.createElement("span");
          ((lt.textContent = `主力：${Q}`), _.appendChild(lt), (_.hidden = !1));
        } else _.hidden = !0;
      }
      m.hidden = !1;
      const G = d.getBoundingClientRect(),
        b = v.getBoundingClientRect(),
        N = m.getBoundingClientRect();
      let D = b.left - G.left + b.width / 2 - N.width / 2;
      D = Math.max(4, Math.min(D, G.width - N.width - 4));
      let B = b.top - G.top - N.height - 10;
      (B < -6 && (B = b.bottom - G.top + 10),
        (m.style.transform = `translate3d(${Math.round(D)}px, ${Math.round(B)}px, 0)`),
        m.classList.add("is-visible"));
    },
    ht = () => {
      m &&
        (m.classList.remove("is-visible"),
        F && (F.classList.remove("is-focused"), (F = null)));
    },
    pt = (v = !1) => {
      if (!S) return;
      const x = new Map();
      for (const u of S.days) u && u.date && x.set(u.date, u);
      const $ = new Date();
      $.setHours(12, 0, 0, 0);
      const W = new Date($);
      W.setDate($.getDate() - (g - 1));
      const nt = W.getDay(),
        Q = [];
      for (let u = 0; u < nt; u += 1) Q.push({ pad: !0, date: "", col: 0 });
      const G = new Date(W);
      let b = nt;
      const N = [];
      let D = 0,
        B = 0,
        it = 0,
        at = 0;
      const lt = new Map();
      for (; G <= $; ) {
        const u = Ct(G),
          P = Math.floor(b / 7),
          A = x.get(u);
        if (A && (A.tokens > 0 || A.requests > 0)) {
          const k = E === "requests" ? A.requests : A.tokens;
          (k > 0 && N.push(k),
            (D += A.tokens || 0),
            (B += A.requests || 0),
            (it += A.cost || 0),
            (at += 1),
            A.top_model &&
              lt.set(
                A.top_model,
                (lt.get(A.top_model) || 0) + (A.tokens || A.requests || 1),
              ));
        }
        (Q.push({ date: u, col: P, point: A }),
          G.setDate(G.getDate() + 1),
          (b += 1));
      }
      const jt = Math.ceil(Q.length / 7);
      (t.style.setProperty("--ai-weeks", String(jt)), N.sort((u, P) => u - P));
      const vt = (u) => {
          if (N.length === 0) return 0;
          const P = Math.min(N.length - 1, Math.floor(N.length * u));
          return N[P];
        },
        Ht = vt(0.25),
        It = vt(0.5),
        Tt = vt(0.75),
        Dt = vt(0.9),
        Ut = (u) =>
          u <= 0
            ? 0
            : u >= Dt && Dt > 0
              ? 4
              : u >= Tt && Tt > 0
                ? 3
                : u >= It && It > 0
                  ? 2
                  : u >= Ht || u > 0
                    ? 1
                    : 0;
      let Bt = 0;
      const mt = new Date($);
      for (x.has(Ct(mt)) || mt.setDate(mt.getDate() - 1); x.has(Ct(mt)); )
        ((Bt += 1), mt.setDate(mt.getDate() - 1));
      const yt = (u, P, A) => {
        u && (v ? ge(u, P, A) : (u.textContent = A(P)));
      };
      (yt(R, D, Lt),
        yt(X, B, (u) => Math.round(u).toLocaleString("en-US")),
        yt(tt, at, (u) => String(Math.round(u))),
        yt(U, Bt, (u) => `${Math.round(u)}d`),
        !r && C && yt(C, it, (u) => u.toFixed(2)),
        y.replaceChildren());
      let Rt = -1;
      const Vt = [
        "1月",
        "2月",
        "3月",
        "4月",
        "5月",
        "6月",
        "7月",
        "8月",
        "9月",
        "10月",
        "11月",
        "12月",
      ];
      for (let u = 0; u < jt; u += 1) {
        const P = document.createElement("span"),
          A = Q.find((k) => k.col === u && !k.pad);
        if (A) {
          const k = Number(A.date.slice(5, 7)) - 1;
          k !== Rt &&
            (u === 0 || u > 1) &&
            ((P.textContent = Vt[k] || ""), (Rt = k));
        }
        y.appendChild(P);
      }
      const kt = document.createDocumentFragment();
      for (const u of Q) {
        if (u.pad) {
          const J = document.createElement("span");
          ((J.className = "ai-cell ai-cell--pad"),
            J.setAttribute("aria-hidden", "true"),
            kt.appendChild(J));
          continue;
        }
        const P = u.point
            ? E === "requests"
              ? u.point.requests
              : u.point.tokens
            : 0,
          A = Ut(P),
          k = document.createElement("button");
        ((k.type = "button"),
          (k.className = `ai-cell ai-cell--l${A}`),
          k.style.setProperty("--col", String(u.col)),
          (k.dataset.date = u.date),
          (k.dataset.tokens = String(u.point?.tokens ?? 0)),
          (k.dataset.requests = String(u.point?.requests ?? 0)),
          (k.dataset.cost = String(u.point?.cost ?? 0)),
          (k.dataset.dayModel = u.point?.top_model ?? ""),
          k.setAttribute(
            "aria-label",
            `${u.date}: ${Lt(u.point?.tokens ?? 0)} Tokens, ${u.point?.requests ?? 0} 次调用`,
          ),
          k.addEventListener("pointerenter", (J) => {
            J.pointerType !== "touch" &&
              (F && F.classList.remove("is-focused"),
              (F = k),
              k.classList.add("is-focused"),
              ut(k));
          }),
          k.addEventListener("click", (J) => {
            if (
              (J.stopPropagation(),
              F === k && m?.classList.contains("is-visible"))
            ) {
              ht();
              return;
            }
            (F && F.classList.remove("is-focused"),
              (F = k),
              k.classList.add("is-focused"),
              ut(k));
          }),
          kt.appendChild(k));
      }
      if ((c.replaceChildren(kt), ct(), K && I && L)) {
        const u =
            lt.size > 0
              ? Array.from(lt.entries())
                  .map(([A, k]) => ({ name: A, tokens: k }))
                  .sort((A, k) => k.tokens - A.tokens)
                  .slice(0, 6)
              : (S.models ?? []).slice(0, 6),
          P = u.reduce((A, k) => A + (k.tokens || 0), 0);
        (I.replaceChildren(),
          L.replaceChildren(),
          u.length > 0 && P > 0
            ? (u.forEach((A, k) => {
                const J = (A.tokens / P) * 100,
                  Wt = Ot(A.name, st[k % st.length]),
                  Kt = Wt.color,
                  bt = document.createElement("span");
                ((bt.className = "ai-models-bar__seg"),
                  (bt.style.flexGrow = String(Math.max(J, 2))),
                  (bt.style.background = Kt),
                  (bt.dataset.modelName = A.name),
                  I.appendChild(bt));
                const ot = document.createElement("button");
                ((ot.type = "button"),
                  (ot.className = "ai-model-pill"),
                  (ot.dataset.modelName = A.name),
                  ot.appendChild(Yt(Wt, 13)));
                const Pt = document.createElement("span");
                ((Pt.textContent = `${A.name} ${J.toFixed(J >= 10 ? 0 : 1)}%`),
                  ot.appendChild(Pt),
                  ot.addEventListener("pointerenter", () => {
                    ((Z = A.name), ct());
                  }),
                  ot.addEventListener("pointerleave", () => {
                    ((Z = null), ct());
                  }),
                  ot.addEventListener("click", () => {
                    ((j = j === A.name ? null : A.name), ct());
                  }),
                  L.appendChild(ot));
              }),
              (K.hidden = !1))
            : (K.hidden = !0));
      }
      if (H) {
        const u = S.updated_at ? new Date(S.updated_at) : null,
          P =
            u && !Number.isNaN(u.getTime())
              ? `${u.getFullYear()}-${String(u.getMonth() + 1).padStart(2, "0")}-${String(u.getDate()).padStart(2, "0")} ${String(u.getHours()).padStart(2, "0")}:${String(u.getMinutes()).padStart(2, "0")}`
              : "实时汇总";
        H.textContent = h ? `${h} · ${P}` : `已同步 · ${P}`;
      }
      requestAnimationFrame(() => {
        s.scrollWidth > s.clientWidth && (s.scrollLeft = s.scrollWidth);
      });
    };
  (d.addEventListener("pointerleave", () => {
    ht();
  }),
    document.addEventListener("click", (v) => {
      const x = v.target;
      x && !d.contains(x) && ht();
    }),
    f?.querySelectorAll("[data-ai-metric]").forEach((v) => {
      v.addEventListener("click", () => {
        const x =
          v.getAttribute("data-ai-metric") === "requests"
            ? "requests"
            : "tokens";
        x !== E &&
          ((E = x),
          f.querySelectorAll("[data-ai-metric]").forEach(($) => {
            $.setAttribute("aria-selected", String($ === v));
          }),
          et(f),
          pt(!1));
      });
    }),
    p?.querySelectorAll("[data-ai-range]").forEach((v) => {
      v.addEventListener("click", () => {
        const x = v.getAttribute("data-ai-range") === "365" ? 365 : 180;
        x !== g &&
          ((g = x),
          p.querySelectorAll("[data-ai-range]").forEach(($) => {
            $.setAttribute("aria-selected", String($ === v));
          }),
          et(p),
          pt(!1));
      });
    }),
    requestAnimationFrame(() => {
      (et(f), et(p));
    }),
    window.addEventListener(
      "resize",
      () => {
        (et(f), et(p));
      },
      { passive: !0 },
    ));
  const wt = () => {
      if (!l) return null;
      const v = (l.textContent || "").trim();
      if (!v) return null;
      try {
        const x = JSON.parse(v);
        if (x && Array.isArray(x.days)) return x;
      } catch {}
      return null;
    },
    gt = () => {
      T ||
        !S ||
        ((T = !0),
        pt(!0),
        z() ||
          (c.classList.add("is-animating"),
          window.setTimeout(() => c.classList.remove("is-animating"), 700)));
    },
    rt = () => {
      if (typeof IntersectionObserver < "u" && !z()) {
        const v = new IntersectionObserver(
          (x) => {
            x[0]?.isIntersecting && (v.disconnect(), gt());
          },
          { threshold: 0.15 },
        );
        v.observe(t);
      } else gt();
    };
  (async () => {
    const v = wt();
    if (n) {
      const x = `zyyo-ai-cache:${n}`;
      try {
        const $ = window.sessionStorage.getItem(x);
        if ($) {
          const W = JSON.parse($);
          if (
            W &&
            Date.now() - W.ts < 300 * 1e3 &&
            Array.isArray(W.data?.days)
          ) {
            ((S = W.data), (h = "数据地址缓存"), rt());
            return;
          }
        }
      } catch {}
      try {
        const $ = await fetch(n, { headers: { Accept: "application/json" } });
        if ($.ok) {
          const W = await $.json();
          if (W && Array.isArray(W.days)) {
            ((S = W), (h = "数据地址"));
            try {
              window.sessionStorage.setItem(
                x,
                JSON.stringify({ ts: Date.now(), data: W }),
              );
            } catch {}
            rt();
            return;
          }
        }
      } catch {}
    }
    if (v) {
      ((S = v), (h = "内嵌数据"), rt());
      return;
    }
    if (i) {
      ((S = he()), (h = "演示数据"), rt());
      return;
    }
    q && (q.hidden = !0);
  })();
}
document.documentElement.classList.add("js-ready");
Qt();
Gt();
Jt();
te();
ee();
ne();
ae();
ie();
ye();
ce();
re();
le();
me();
de();
ue();
pe();
