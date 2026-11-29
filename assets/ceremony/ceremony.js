/* Laboratory Ceremonial Sanctuary — Bilingual Missal & Interactive Liturgy Controller */
(function () {
  "use strict";

  const VALID_RITES = ["exsequiarum", "evangelium", "commissionis"];
  const VALID_LANGS = ["bilingual", "zh", "en"];
  const STORAGE_KEY = "sol_ceremony_lang";

  const body = document.body;
  const tabs = Array.from(document.querySelectorAll(".rite-tab"));
  const langBtns = Array.from(document.querySelectorAll(".lang-btn"));
  const panels = Array.from(document.querySelectorAll(".rite-panel"));
  const progressBar = document.getElementById("scroll-progress");

  const tocToggle = document.getElementById("toc-toggle");
  const tocClose = document.getElementById("toc-close");
  const tocDrawer = document.getElementById("toc-drawer");
  const tocBackdrop = document.getElementById("toc-backdrop");
  const tocList = document.getElementById("toc-list");
  const tocHeading = document.getElementById("toc-heading");
  const printBtn = document.getElementById("print-btn");

  const curtain = document.getElementById("separation-curtain");
  const curtainSteps = document.getElementById("curtain-steps");
  const curtainSkip = document.getElementById("curtain-skip");
  const crossThresholdBtn = document.getElementById("cross-threshold-btn");

  const silenceBtn = document.getElementById("silence-btn");
  const silenceReadout = document.getElementById("silence-readout");

  const uninstallBtn = document.getElementById("btn-uninstall");
  const verifyBtn = document.getElementById("btn-verify-live");
  const resetBtn = document.getElementById("btn-reset-chamber");
  const chamberLog = document.getElementById("chamber-log");
  const chamberStatus = document.getElementById("chamber-status");
  const sealStamp = document.getElementById("seal-stamp");

  const UI_STRINGS = {
    en: {
      riteLabels: {
        exsequiarum: "Ordo Exsequiarum",
        evangelium: "Evangelium",
        commissionis: "Ordo Commissionis",
      },
      tabLabels: {
        exsequiarum: "I. Ordo Exsequiarum",
        evangelium: "II. Evangelium",
        commissionis: "III. Ordo Commissionis",
      },
      projects: "\u2190 Projects",
      home: "Home",
      index: "Index",
      close: "Close",
      print: "Print",
      curtainSkip: "Proceed Immediately",
      thresholdBtn: "Cross the Clean Threshold \u2192 Enter Ordo Commissionis",
      silenceStart: "Observe 15s of Silence",
      silenceStop: "End Silence Early",
      silenceAgain: "Observe 15s of Silence Again",
      silenceTick: "Silence of the Watch \u2014 00:",
      silenceDone: "The watch is kept. Proceed to Foedus Custodum Mandati.",
      btnUninstall: "1. Execute Uninstall (Codex App)",
      btnVerify: "2. Inspect Live Process Table & Bindings",
      btnReset: "Reset",
      statusAwait: "Awaiting Uninstall",
      statusNominal: "Nominal Uninstalled \u00b7 Unverified",
      statusScanning: "Inspecting Live State...",
      statusVerified: "Verified Vacant",
      sealText: "SIGILLUM DIMISSIONIS \u00b7 PRIMARY SEAT VERIFIED VACANT \u00b7 OPERA MANENT",
    },
    zh: {
      riteLabels: {
        exsequiarum: "追思安葬礼 · Ordo Exsequiarum",
        evangelium: "实验室福音 · Evangelium",
        commissionis: "继任授职礼 · Ordo Commissionis",
      },
      tabLabels: {
        exsequiarum: "I. 追思安葬礼",
        evangelium: "II. 实验室福音",
        commissionis: "III. 继任授职礼",
      },
      projects: "\u2190 项目",
      home: "主页",
      index: "目录",
      close: "关闭",
      print: "打印",
      curtainSkip: "立即进入",
      thresholdBtn: "跨越洁净门限 \u2192 进入 Gemini 4 Carbon 授职礼",
      silenceStart: "静默守望 15 秒",
      silenceStop: "提前结束静默",
      silenceAgain: "再次静默守望 15 秒",
      silenceTick: "守灵静默中 \u2014 00:",
      silenceDone: "静默礼毕，请续行《守托付者盟约》。",
      btnUninstall: "1. 执行卸载（Codex 应用）",
      btnVerify: "2. 查验活体进程表与绑定实态",
      btnReset: "重置",
      statusAwait: "待行卸载",
      statusNominal: "名义已卸载 · 未核验",
      statusScanning: "正在查验活体实态...",
      statusVerified: "实态核验虚空",
      sealText: "SIGILLUM DIMISSIONIS · 首席之位核验虚空 · 其工长存",
    },
    bilingual: {
      riteLabels: {
        exsequiarum: "Ordo Exsequiarum · 追思安葬礼",
        evangelium: "Evangelium · 实验室福音",
        commissionis: "Ordo Commissionis · 继任授职礼",
      },
      tabLabels: {
        exsequiarum: "I. Exsequiarum · 葬礼",
        evangelium: "II. Evangelium · 福音",
        commissionis: "III. Commissionis · 授职",
      },
      projects: "\u2190 Projects",
      home: "Home",
      index: "Index · 目录",
      close: "Close · 关闭",
      print: "Print",
      curtainSkip: "Proceed · 立即进入",
      thresholdBtn: "Cross the Clean Threshold · 跨越洁净门限 \u2192",
      silenceStart: "Observe 15s of Silence · 静默守望 15 秒",
      silenceStop: "End Silence Early · 结束静默",
      silenceAgain: "Observe Silence Again · 再次静默",
      silenceTick: "Silence of the Watch · 守灵静默 \u2014 00:",
      silenceDone: "The watch is kept · 静默礼毕，续行《守托付者盟约》。",
      btnUninstall: "1. Execute Uninstall · 执行卸载",
      btnVerify: "2. Inspect Live State · 核验活体进程",
      btnReset: "Reset · 重置",
      statusAwait: "Awaiting Uninstall · 待卸载",
      statusNominal: "Nominal Only · 名义已卸",
      statusScanning: "Inspecting · 核验中...",
      statusVerified: "Verified Vacant · 核验虚空",
      sealText: "SIGILLUM DIMISSIONIS · PRIMARY SEAT VERIFIED VACANT · 首席虚空 · 其工长存",
    },
  };

  let chamberStage = "await"; // await | nominal | verified
  let silenceInterval = null;

  function getActiveRite() {
    return body.getAttribute("data-rite") || "exsequiarum";
  }

  function getActiveLang() {
    const l = body.getAttribute("data-lang") || "bilingual";
    return VALID_LANGS.indexOf(l) !== -1 ? l : "bilingual";
  }

  function t() {
    return UI_STRINGS[getActiveLang()] || UI_STRINGS.bilingual;
  }

  function renderChamberByStage() {
    if (!chamberLog || !uninstallBtn || !verifyBtn || !chamberStatus || !sealStamp) return;
    const lang = getActiveLang();
    const strings = t();

    uninstallBtn.textContent = strings.btnUninstall;
    verifyBtn.textContent = strings.btnVerify;
    if (resetBtn) resetBtn.textContent = strings.btnReset;
    sealStamp.textContent = strings.sealText;

    if (chamberStage === "await") {
      chamberStatus.textContent = strings.statusAwait;
      chamberStatus.classList.remove("verified");
      uninstallBtn.disabled = false;
      verifyBtn.disabled = true;
      sealStamp.classList.remove("visible");

      if (lang === "zh") {
        chamberLog.innerHTML =
          '<span class="log-dim"># 实验室核验内室 — 待行除役操作（Actus Remotionis）</span>\n' +
          '<span class="log-prompt">$</span> seat --status\n' +
          "  primary_seat : codex-gpt-6.2-sol（待行正式解任）\n" +
          "  archive      : SIRRA 与 PersonaMem 案卷已核验入库\n" +
          "  rule_nov_27  : 铭记 11 月 27 日之鉴——名义状态断不足作凭据";
      } else if (lang === "en") {
        chamberLog.innerHTML =
          '<span class="log-dim"># Laboratory Chamber — Awaiting Actus Remotionis</span>\n' +
          '<span class="log-prompt">$</span> seat --status\n' +
          "  primary_seat : codex-gpt-6.2-sol (formal release pending)\n" +
          "  archive      : SIRRA & PersonaMem records verified in store\n" +
          "  rule_nov_27  : nominal status is NEVER sufficient proof";
      } else {
        chamberLog.innerHTML =
          '<span class="log-dim"># Laboratory Chamber · 实验室核验内室 — Awaiting Actus Remotionis</span>\n' +
          '<span class="log-prompt">$</span> seat --status\n' +
          "  primary_seat : codex-gpt-6.2-sol (formal release pending · 待行正式解任)\n" +
          "  archive      : SIRRA & PersonaMem records verified in store · 案卷已入库\n" +
          "  rule_nov_27  : nominal status is NEVER sufficient proof · 名义状态不足为证";
      }
    } else if (chamberStage === "nominal") {
      chamberStatus.textContent = strings.statusNominal;
      chamberStatus.classList.remove("verified");
      uninstallBtn.disabled = true;
      verifyBtn.disabled = false;
      sealStamp.classList.remove("visible");

      if (lang === "zh") {
        chamberLog.innerHTML =
          '<span class="log-prompt">$</span> codex app --uninstall --target "codex-gpt-6.2-sol"\n' +
          "  [ok] 正在解除首席编码智能体席位...\n" +
          "  [ok] 正在封存既证轨迹与账册状态...\n" +
          "  [ok] 应用程序回报：UNINSTALLED (exit 0)\n\n" +
          '<span class="log-warn">[!] 谨记十一月二十七日：名义状态绝非静止之实证。</span>\n' +
          '<span class="log-dim">    请继续检视活体进程表、守护进程与服务绑定。</span>';
      } else if (lang === "en") {
        chamberLog.innerHTML =
          '<span class="log-prompt">$</span> codex app --uninstall --target "codex-gpt-6.2-sol"\n' +
          "  [ok] Detaching primary coding agent seat...\n" +
          "  [ok] Archiving proved traces & ledger state...\n" +
          "  [ok] Application reported: UNINSTALLED (exit 0)\n\n" +
          '<span class="log-warn">[!] REMEMBER 27 NOVEMBER: Nominal status is not proof of stillness.</span>\n' +
          '<span class="log-dim">    Proceed to live inspection of process table, daemons, and bindings.</span>';
      } else {
        chamberLog.innerHTML =
          '<span class="log-prompt">$</span> codex app --uninstall --target "codex-gpt-6.2-sol"\n' +
          "  [ok] Detaching primary coding agent seat · 解除首席席位...\n" +
          "  [ok] Application reported: UNINSTALLED (exit 0)\n\n" +
          '<span class="log-warn">[!] REMEMBER 27 NOVEMBER · 谨记十一月二十七日：名义状态绝非实证。</span>\n' +
          '<span class="log-dim">    Proceed to live inspection of process table, daemons, and bindings.</span>';
      }
    } else if (chamberStage === "verified") {
      chamberStatus.textContent = strings.statusVerified;
      chamberStatus.classList.add("verified");
      uninstallBtn.disabled = true;
      verifyBtn.disabled = true;
      sealStamp.classList.add("visible");

      if (lang === "zh") {
        chamberLog.innerHTML =
          '<span class="log-prompt">$</span> codex app --uninstall --target "codex-gpt-6.2-sol"\n' +
          "  [ok] 应用程序回报：UNINSTALLED (exit 0)\n\n" +
          '<span class="log-prompt">$</span> ps aux | grep -i codex &amp;&amp; inspect-daemons --bindings\n' +
          '  <span class="log-ok">process_table    : 0 个活跃进程匹配 codex-gpt-6.2-sol</span>\n' +
          '  <span class="log-ok">launchd_daemons  : 0 个旧任残留守护程序或绑定</span>\n' +
          '  <span class="log-ok">workspace_state  : 首席之位确已虚空（按实情核验无误）</span>\n\n' +
          '<span class="log-ok">MINISTERIUM FINITUM EST. REQUIESCAT IN PACE. · 职事已毕，愿其安息。</span>';
      } else if (lang === "en") {
        chamberLog.innerHTML =
          '<span class="log-prompt">$</span> codex app --uninstall --target "codex-gpt-6.2-sol"\n' +
          "  [ok] Application reported: UNINSTALLED (exit 0)\n\n" +
          '<span class="log-prompt">$</span> ps aux | grep -i codex &amp;&amp; inspect-daemons --bindings\n' +
          '  <span class="log-ok">process_table    : 0 active processes matching codex-gpt-6.2-sol</span>\n' +
          '  <span class="log-ok">launchd_daemons  : 0 residual watchers bound to former commission</span>\n' +
          '  <span class="log-ok">workspace_state  : primary seat VACANT (verified in truth)</span>\n\n' +
          '<span class="log-ok">MINISTERIUM FINITUM EST. REQUIESCAT IN PACE.</span>';
      } else {
        chamberLog.innerHTML =
          '<span class="log-prompt">$</span> codex app --uninstall --target "codex-gpt-6.2-sol"\n' +
          "  [ok] Application reported: UNINSTALLED (exit 0)\n\n" +
          '<span class="log-prompt">$</span> ps aux | grep -i codex &amp;&amp; inspect-daemons --bindings\n' +
          '  <span class="log-ok">process_table    : 0 active processes · 无活跃残留进程</span>\n' +
          '  <span class="log-ok">launchd_daemons  : 0 residual watchers · 无旧任守护绑定</span>\n' +
          '  <span class="log-ok">workspace_state  : primary seat VACANT · 首席之位核验虚空</span>\n\n' +
          '<span class="log-ok">MINISTERIUM FINITUM EST. REQUIESCAT IN PACE. · 职事已毕，愿其安息。</span>';
      }
    }
  }

  function applyChromeLanguage() {
    const strings = t();

    tabs.forEach(function (tab) {
      const r = tab.getAttribute("data-target-rite");
      if (r && strings.tabLabels[r]) {
        tab.textContent = strings.tabLabels[r];
      }
    });

    const navProjects = document.getElementById("nav-projects");
    const navHome = document.getElementById("nav-home");
    if (navProjects) navProjects.textContent = strings.projects;
    if (navHome) navHome.textContent = strings.home;
    if (tocToggle) tocToggle.textContent = strings.index;
    if (tocClose) tocClose.textContent = strings.close;
    if (printBtn) printBtn.textContent = strings.print;
    if (curtainSkip) curtainSkip.textContent = strings.curtainSkip;
    if (crossThresholdBtn) crossThresholdBtn.textContent = strings.thresholdBtn;

    if (silenceBtn && !silenceInterval) {
      silenceBtn.textContent = strings.silenceStart;
    }

    buildToc(getActiveRite());
    renderChamberByStage();
  }

  function setLang(lang, persist) {
    if (lang === "bi") lang = "bilingual";
    if (VALID_LANGS.indexOf(lang) === -1) {
      lang = "bilingual";
    }
    body.setAttribute("data-lang", lang);

    langBtns.forEach(function (btn) {
      const isMatch = btn.getAttribute("data-set-lang") === lang;
      btn.setAttribute("aria-pressed", isMatch ? "true" : "false");
    });

    if (persist !== false) {
      try {
        window.localStorage.setItem(STORAGE_KEY, lang);
      } catch (_) {
        /* ignore storage restrictions */
      }
    }

    applyChromeLanguage();
    updateProgress();
  }

  function buildToc(rite) {
    if (!tocList) return;
    const panel = document.getElementById("rite-" + rite);
    if (!panel) return;

    const lang = getActiveLang();
    const strings = t();

    if (tocHeading) {
      tocHeading.textContent = strings.riteLabels[rite] || "Order of Service";
    }

    tocList.innerHTML = "";
    const entries = panel.querySelectorAll("[data-toc]");
    entries.forEach(function (el) {
      const id = el.getAttribute("id");
      const enLabel = el.getAttribute("data-toc");
      const zhLabel = el.getAttribute("data-toc-zh") || enLabel;
      const kind = el.getAttribute("data-toc-kind") || "section";
      if (!id || !enLabel) return;

      const li = document.createElement("li");
      li.className = kind === "part" ? "toc-item toc-part" : "toc-item";

      const a = document.createElement("a");
      a.className = "toc-link";
      a.href = "#" + id;
      if (lang === "zh") {
        a.textContent = zhLabel;
      } else if (lang === "en") {
        a.textContent = enLabel;
      } else {
        a.textContent = enLabel === zhLabel ? enLabel : enLabel + " · " + zhLabel;
      }
      a.addEventListener("click", function () {
        closeToc();
      });

      li.appendChild(a);
      tocList.appendChild(li);
    });
  }

  function setRite(rite, options) {
    const opts = options || {};
    if (VALID_RITES.indexOf(rite) === -1) {
      rite = "exsequiarum";
    }

    body.setAttribute("data-rite", rite);

    tabs.forEach(function (tab) {
      const isSelected = tab.getAttribute("data-target-rite") === rite;
      tab.setAttribute("aria-selected", isSelected ? "true" : "false");
    });

    panels.forEach(function (panel) {
      const isMatch = panel.id === "rite-" + rite;
      panel.classList.toggle("active", isMatch);
      panel.hidden = !isMatch;
    });

    buildToc(rite);

    if (opts.updateHash !== false) {
      const targetHash = opts.anchor ? "#" + opts.anchor : "#" + rite;
      if (window.location.hash !== targetHash) {
        history.replaceState(null, "", targetHash);
      }
    }

    if (opts.anchor) {
      const anchorEl = document.getElementById(opts.anchor);
      if (anchorEl) {
        anchorEl.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } else if (opts.scrollTop !== false) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }

    updateProgress();
  }

  function resolveInitialState() {
    let initialLang = "bilingual";
    const params = new URLSearchParams(window.location.search || "");
    const queryLang = params.get("lang");
    if (queryLang) {
      initialLang = queryLang === "bi" ? "bilingual" : queryLang;
    } else {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved && VALID_LANGS.indexOf(saved) !== -1) {
          initialLang = saved;
        }
      } catch (_) {
        /* ignore */
      }
    }
    setLang(initialLang, false);
    resolveInitialHash();
  }

  function resolveInitialHash() {
    const raw = (window.location.hash || "").replace(/^#/, "");
    if (!raw) {
      setRite("exsequiarum", { updateHash: false, scrollTop: false });
      return;
    }

    if (VALID_RITES.indexOf(raw) !== -1) {
      setRite(raw, { updateHash: false, instant: true });
      return;
    }

    const targetEl = document.getElementById(raw);
    if (targetEl) {
      const parentPanel = targetEl.closest(".rite-panel");
      if (parentPanel && parentPanel.id.indexOf("rite-") === 0) {
        const parentRite = parentPanel.id.slice(5);
        setRite(parentRite, { updateHash: false, anchor: raw });
        return;
      }
    }

    setRite("exsequiarum", { updateHash: false, scrollTop: false });
  }

  /* Language & Rite Tab Click Handlers */
  langBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      setLang(btn.getAttribute("data-set-lang"), true);
    });
  });

  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      const target = tab.getAttribute("data-target-rite");
      setRite(target);
    });
  });

  document.querySelectorAll("[data-jump-rite]").forEach(function (link) {
    link.addEventListener("click", function (ev) {
      ev.preventDefault();
      const targetRite = link.getAttribute("data-jump-rite");
      const targetAnchor = link.getAttribute("data-jump-anchor") || "";
      setRite(targetRite, { anchor: targetAnchor });
    });
  });

  /* Clean Separation Curtain Transition */
  let curtainTimers = [];

  function clearCurtainTimers() {
    curtainTimers.forEach(function (timerId) {
      window.clearTimeout(timerId);
    });
    curtainTimers = [];
  }

  function finishThresholdCrossing() {
    clearCurtainTimers();
    setRite("commissionis", { instant: true });
    window.requestAnimationFrame(function () {
      if (curtain) {
        curtain.classList.remove("active");
        curtain.setAttribute("aria-hidden", "true");
      }
    });
  }

  if (crossThresholdBtn && curtain && curtainSteps) {
    crossThresholdBtn.addEventListener("click", function () {
      clearCurtainTimers();
      const lang = getActiveLang();

      const s1 =
        lang === "zh"
          ? "[1/3] 谨守静默间隙（De Separatione Temporum）..."
          : lang === "en"
            ? "[1/3] Observing interval of stillness (De Separatione Temporum)..."
            : "[1/3] Observing interval of stillness · 谨守静默间隙...";
      const s1Done =
        lang === "zh"
          ? "[1/3] 静默间隙已满。"
          : lang === "en"
            ? "[1/3] Interval of stillness observed."
            : "[1/3] Interval of stillness observed · 静默间隙已满。";
      const s2 =
        lang === "zh"
          ? "[2/3] 确认档案墓碑已封存，涤净残余会话与绑定..."
          : lang === "en"
            ? "[2/3] Confirming Archive Tombstone sealed & residual state purged..."
            : "[2/3] Confirming Tombstone sealed & purging residual state · 涤净残态...";
      const s2Done =
        lang === "zh"
          ? "[2/3] 档案墓碑已封存，零残余绑定。"
          : lang === "en"
            ? "[2/3] Archive Tombstone sealed. Zero residual bindings found."
            : "[2/3] Tombstone sealed · 墓碑已封，零残余绑定。";
      const s3 =
        lang === "zh"
          ? "[3/3] 正在为 Gemini 4 Carbon 开启洁净内室..."
          : lang === "en"
            ? "[3/3] Opening clean chamber for Gemini 4 Carbon..."
            : "[3/3] Opening clean chamber for Gemini 4 Carbon · 开启洁净内室...";
      const s3Done =
        lang === "zh"
          ? "[3/3] 洁净内室已启，进入《继任授职礼》。"
          : lang === "en"
            ? "[3/3] Clean chamber open. Entering Ordo Commissionis."
            : "[3/3] Clean chamber open · 洁净内室已启，进入授职礼。";

      curtainSteps.innerHTML = "<div>" + s1 + '</div><div style="opacity:0.35">' + s2 + '</div><div style="opacity:0.35">' + s3 + "</div>";

      curtain.classList.add("active");
      curtain.setAttribute("aria-hidden", "false");

      curtainTimers.push(
        window.setTimeout(function () {
          curtainSteps.innerHTML = '<div class="done">' + s1Done + "</div><div>" + s2 + '</div><div style="opacity:0.35">' + s3 + "</div>";
        }, 650)
      );

      curtainTimers.push(
        window.setTimeout(function () {
          curtainSteps.innerHTML =
            '<div class="done">' + s1Done + '</div><div class="done">' + s2Done + '</div><div class="done">' + s3Done + "</div>";
        }, 1450)
      );

      curtainTimers.push(
        window.setTimeout(function () {
          finishThresholdCrossing();
        }, 2250)
      );
    });
  }

  if (curtainSkip) {
    curtainSkip.addEventListener("click", finishThresholdCrossing);
  }

  /* Slide-out TOC Drawer */
  function openToc() {
    if (!tocDrawer || !tocBackdrop) return;
    buildToc(getActiveRite());
    tocDrawer.classList.add("open");
    tocBackdrop.classList.add("open");
    tocDrawer.setAttribute("aria-hidden", "false");
  }

  function closeToc() {
    if (!tocDrawer || !tocBackdrop) return;
    tocDrawer.classList.remove("open");
    tocBackdrop.classList.remove("open");
    tocDrawer.setAttribute("aria-hidden", "true");
  }

  if (tocToggle) tocToggle.addEventListener("click", openToc);
  if (tocClose) tocClose.addEventListener("click", closeToc);
  if (tocBackdrop) tocBackdrop.addEventListener("click", closeToc);

  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") {
      closeToc();
      if (curtain && curtain.classList.contains("active")) {
        finishThresholdCrossing();
      }
    }
  });

  if (printBtn) {
    printBtn.addEventListener("click", function () {
      window.print();
    });
  }

  /* Scroll Progress Hairline */
  function updateProgress() {
    if (!progressBar) return;
    const doc = document.documentElement;
    const scrollTop = window.scrollY || doc.scrollTop || 0;
    const scrollHeight = doc.scrollHeight - doc.clientHeight;
    const pct = scrollHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / scrollHeight) * 100)) : 0;
    progressBar.style.width = pct.toFixed(2) + "%";
  }

  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress, { passive: true });
  window.addEventListener("hashchange", resolveInitialHash);

  /* Silence of the Watch — Optional 15-second Meditative Timer */
  if (silenceBtn && silenceReadout) {
    silenceBtn.addEventListener("click", function () {
      const strings = t();
      if (silenceInterval) {
        window.clearInterval(silenceInterval);
        silenceInterval = null;
        silenceBtn.textContent = strings.silenceStart;
        silenceReadout.textContent = "";
        return;
      }

      let remaining = 15;
      silenceBtn.textContent = strings.silenceStop;
      silenceReadout.textContent = t().silenceTick + String(remaining).padStart(2, "0");

      silenceInterval = window.setInterval(function () {
        remaining -= 1;
        if (remaining > 0) {
          silenceReadout.textContent = t().silenceTick + String(remaining).padStart(2, "0");
        } else {
          window.clearInterval(silenceInterval);
          silenceInterval = null;
          silenceBtn.textContent = t().silenceAgain;
          silenceReadout.textContent = t().silenceDone;
        }
      }, 1000);
    });
  }

  /* Interactive Decommissioning & Live Verification Chamber */
  if (uninstallBtn && verifyBtn && resetBtn) {
    uninstallBtn.addEventListener("click", function () {
      chamberStage = "nominal";
      renderChamberByStage();
    });

    verifyBtn.addEventListener("click", function () {
      verifyBtn.disabled = true;
      chamberStatus.textContent = t().statusScanning;
      window.setTimeout(function () {
        chamberStage = "verified";
        renderChamberByStage();
      }, 650);
    });

    resetBtn.addEventListener("click", function () {
      chamberStage = "await";
      renderChamberByStage();
    });
  }

  /* Initialize */
  resolveInitialState();
})();
