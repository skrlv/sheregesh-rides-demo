(() => {
  var __defProp = Object.defineProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // sources/moments/lib.js
  var lib_exports = {};
  __export(lib_exports, {
    blocks: () => blocks,
    clamp: () => clamp,
    coarse: () => coarse,
    ease: () => ease,
    fontsReady: () => fontsReady,
    inCard: () => inCard,
    lerp: () => lerp,
    lines: () => lines,
    once: () => once,
    phone: () => phone,
    reduced: () => reduced,
    scrub: () => scrub,
    split: () => split,
    still: () => still,
    stillWhy: () => stillWhy
  });
  var rq = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  var reduced = () => !!(rq && rq.matches);
  var pq = typeof matchMedia === "function" ? [matchMedia("(max-width: 639px)"), matchMedia("(pointer: coarse) and (max-height: 499px) and (max-width: 959px)")] : [];
  var phone = () => pq.some((q) => q.matches);
  var still = () => reduced() || phone();
  var stillWhy = () => reduced() ? "reduced" : phone() ? "phone" : "";
  var inCard = (el) => !!(el && el.closest && el.closest(".card, .plan, .result, .knock, [data-card], .bento > *"));
  var coarse = () => typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
  var clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  var lerp = (a, b, t) => a + (b - a) * t;
  var ease = {
    out: (t) => 1 - Math.pow(1 - t, 3),
    quint: (t) => 1 - Math.pow(1 - t, 5),
    expo: (t) => t >= 1 ? 1 : 1 - Math.pow(2, -10 * t),
    inOut: (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    smooth: (a, b, x) => {
      const t = clamp((x - a) / (b - a));
      return t * t * (3 - 2 * t);
    }
  };
  function scrub(el, fn, { mode = "hold", margin = "25% 0px" } = {}) {
    let on = true, raf = 0, last = -1;
    const tick = () => {
      raf = 0;
      if (!on) return;
      const r = el.getBoundingClientRect(), vh = innerHeight;
      let p = mode === "view" ? (vh - r.top) / (vh + r.height) : -r.top / Math.max(1, r.height - vh);
      p = clamp(p);
      if (p !== last) {
        last = p;
        fn(p, r);
      }
    };
    const req = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver((es) => {
      on = es[es.length - 1].isIntersecting;
      removeEventListener("scroll", req);
      removeEventListener("resize", req);
      if (on) {
        addEventListener("scroll", req, { passive: true });
        addEventListener("resize", req);
        req();
      }
    }, { rootMargin: margin });
    io.observe(el);
    addEventListener("scroll", req, { passive: true });
    addEventListener("resize", req);
    req();
    return {
      update: () => {
        last = -1;
        req();
      },
      destroy() {
        io.disconnect();
        removeEventListener("scroll", req);
        removeEventListener("resize", req);
        if (raf) cancelAnimationFrame(raf);
      }
    };
  }
  function once(el, fn, { threshold = 0.35, margin = "0px", rescue = 3e3 } = {}) {
    let timer = 0, starve = 0, done = false;
    const go = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      clearTimeout(starve);
      io.disconnect();
      fn();
    };
    const steps = [0];
    for (let t = 0.1; t < threshold - 1e-6; t += 0.1) steps.push(+t.toFixed(2));
    steps.push(threshold);
    const io = new IntersectionObserver((es) => {
      clearTimeout(starve);
      const e = es[es.length - 1];
      if (!e.isIntersecting) {
        clearTimeout(timer);
        timer = 0;
        return;
      }
      const vh = e.rootBounds ? e.rootBounds.height : innerHeight;
      if (e.intersectionRatio >= threshold || e.intersectionRect.height >= vh * threshold) return go();
      if (!timer) timer = setTimeout(go, rescue);
    }, { threshold: steps, rootMargin: margin });
    const wait = () => {
      starve = setTimeout(() => document.hidden ? wait() : go(), 1500);
    };
    wait();
    io.observe(el);
    return { destroy() {
      done = true;
      clearTimeout(timer);
      clearTimeout(starve);
      io.disconnect();
    } };
  }
  function split(el, unit = "words") {
    if (!el.getAttribute("aria-label")) el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
    const inners = [];
    const wrap = (text, cls) => {
      const s = document.createElement("span");
      s.className = cls;
      const i = document.createElement("span");
      i.className = "mo-i";
      i.textContent = text;
      s.append(i);
      inners.push(i);
      return s;
    };
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.append(" ");
              return;
            }
            if (unit === "chars") {
              const w = document.createElement("span");
              w.className = "mo-w";
              for (const ch of part) w.append(wrap(ch, "mo-c"));
              frag.append(w);
            } else frag.append(wrap(part, "mo-w"));
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && !n.classList.contains("mo-w")) {
          if (n.matches("a[href], button") && !n.getAttribute("aria-label") && n.textContent.trim()) n.setAttribute("aria-label", n.textContent.replace(/\s+/g, " ").trim());
          walk(n);
        }
      });
    };
    walk(el);
    el.querySelectorAll(".mo-w").forEach((w) => w.setAttribute("aria-hidden", "true"));
    return inners;
  }
  function lines(words) {
    const out = [];
    let top = null;
    for (const w of words) {
      const t = w.offsetTop;
      if (top === null || Math.abs(t - top) > 2) {
        out.push([]);
        top = t;
      }
      out[out.length - 1].push(w);
    }
    return out;
  }
  var fontsReady = (ms = 900) => Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise((r) => setTimeout(r, ms))]);
  var BLOCK = "h1,h2,h3,h4,h5,h6,p,li,dt,dd,blockquote,figcaption,label,a,button,img,picture,video,canvas,svg,table,figure,.frame,.dw,[data-moment-block]";
  function blocks(root2, skip = []) {
    const list = [];
    const walk = (el) => {
      for (const c of el.children) {
        if (skip.includes(c) || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(c.tagName)) continue;
        const own = [...c.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
        if (c.matches(BLOCK) || own) list.push({ el: c, was: c.style.opacity, l: 0, t: 0, r: 0, b: 0 });
        else walk(c);
      }
    };
    walk(root2);
    const measure = () => {
      const rr = root2.getBoundingClientRect();
      for (const b of list) {
        const r = b.el.getBoundingClientRect();
        b.l = r.left - rr.left;
        b.t = r.top - rr.top;
        b.r = r.right - rr.left;
        b.b = r.bottom - rr.top;
      }
    };
    measure();
    const set = (fn) => {
      for (const b of list) {
        const o = fn(b);
        b.el.style.opacity = o >= 0.999 ? b.was : o <= 0 ? "0" : o.toFixed(3);
      }
    };
    const release = () => {
      for (const b of list) b.el.style.opacity = b.was;
    };
    return { list, measure, set, release };
  }

  // sources/moments/photo-chapters/moment.js
  function moment_default(root2, opts, lib) {
    const box = root2.querySelector(".mo-ph") || root2;
    const list = root2.querySelector(".mo-ph__list");
    const chapters = [...root2.querySelectorAll(".mo-ph__ch")];
    const pics = chapters.map((c) => c.querySelector(".mo-ph__pic"));
    if (!list || chapters.length < 2 || pics.some((p) => !p)) return {};
    const homes = pics.map((p) => p.parentElement);
    const listHome = { parent: list.parentElement, next: list.nextSibling };
    const zoom = lib.clamp(+opts.zoom || 1.06, 1, 1.1);
    const n = chapters.length;
    const hold = n <= 3 ? 2 : 3;
    chapters.forEach((c) => {
      if (c.querySelector(":scope > .mo-ph__words")) return;
      const w = document.createElement("div");
      w.className = "mo-ph__words";
      [...c.children].filter((el) => !el.classList.contains("mo-ph__pic")).forEach((el) => w.append(el));
      c.append(w);
    });
    const stage = document.createElement("div");
    stage.className = "mo-ph__stage";
    const panel = document.createElement("div");
    panel.className = "mo-ph__panel";
    const count = document.createElement("p");
    count.className = "mo-ph__count";
    count.setAttribute("aria-hidden", "true");
    panel.append(count);
    const pad = (v) => String(v).padStart(2, "0");
    let live = false, scrubber = null, on = -1;
    const fits = () => !lib.reduced() && innerHeight >= 600;
    const show = (k) => {
      if (k === on) return;
      on = k;
      chapters.forEach((c, i) => c.classList.toggle("is-on", i === k));
      count.textContent = `${pad(k + 1)} / ${pad(n)}`;
    };
    const draw = (p) => {
      const seg = 1 / n;
      let k = 0;
      pics.forEach((pic, i) => {
        const u = i === 0 ? 1 : lib.clamp((p - (i - 0.25) * seg) / (0.45 * seg));
        const e = lib.ease.out(u);
        pic.style.setProperty("--mo-c", `${((1 - e) * 100).toFixed(2)}%`);
        pic.style.setProperty("--mo-z", (zoom - (zoom - 1) * e).toFixed(4));
        if (u >= 0.5) k = i;
      });
      show(k);
    };
    const go = () => {
      if (live) return;
      live = true;
      root2.style.setProperty("--mo-hold", String(hold));
      pics.forEach((p) => stage.append(p));
      panel.append(list);
      stage.append(panel);
      box.append(stage);
      root2.classList.add("is-live");
      box.setAttribute("data-edge-free", "");
      draw(0);
      scrubber = lib.scrub(root2, draw);
    };
    const rest = () => {
      if (!live) return;
      live = false;
      scrubber?.destroy();
      scrubber = null;
      root2.classList.remove("is-live");
      root2.style.removeProperty("--mo-hold");
      box.removeAttribute("data-edge-free");
      listHome.parent.insertBefore(list, listHome.next);
      pics.forEach((p, i) => {
        homes[i].prepend(p);
        p.style.removeProperty("--mo-c");
        p.style.removeProperty("--mo-z");
      });
      chapters.forEach((c) => c.classList.remove("is-on"));
      stage.remove();
      on = -1;
    };
    const sync = () => fits() ? go() : rest();
    sync();
    let t = 0;
    const onResize = () => {
      clearTimeout(t);
      t = setTimeout(sync, 120);
    };
    addEventListener("resize", onResize);
    const rq2 = matchMedia("(prefers-reduced-motion: reduce)");
    rq2.addEventListener("change", sync);
    return { destroy() {
      removeEventListener("resize", onResize);
      rq2.removeEventListener("change", sync);
      rest();
    } };
  }

  // sources/story.js
  var root = document.getElementById("routes");
  moment_default(root, { zoom: 1.1 }, lib_exports);
})();
