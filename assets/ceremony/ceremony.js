/* Laboratory Ceremonial Sanctuary — Interactive Liturgy Controller */
(function () {
  "use strict";

  const VALID_RITES = ["exsequiarum", "evangelium", "commissionis"];
  const body = document.body;
  const tabs = Array.from(document.querySelectorAll(".rite-tab"));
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

  const RITE_LABELS = {
    exsequiarum: "Ordo Exsequiarum",
    evangelium: "Evangelium",
    commissionis: "Ordo Commissionis",
  };

  function getActiveRite() {
    return body.getAttribute("data-rite") || "exsequiarum";
  }

  function buildToc(rite) {
    if (!tocList) return;
    const panel = document.getElementById("rite-" + rite);
    if (!panel) return;

    if (tocHeading) {
      tocHeading.textContent = RITE_LABELS[rite] || "Order of Service";
    }

    tocList.innerHTML = "";
    const entries = panel.querySelectorAll("[data-toc]");
    entries.forEach(function (el) {
      const id = el.getAttribute("id");
      const label = el.getAttribute("data-toc");
      const kind = el.getAttribute("data-toc-kind") || "section";
      if (!id || !label) return;

      const li = document.createElement("li");
      li.className = kind === "part" ? "toc-item toc-part" : "toc-item";

      const a = document.createElement("a");
      a.className = "toc-link";
      a.href = "#" + id;
      a.textContent = label;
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

  /* Tab click handlers */
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      const target = tab.getAttribute("data-target-rite");
      setRite(target);
    });
  });

  /* Cross-links to Gospel chapters or another rite */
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
    curtainTimers.forEach(function (t) {
      window.clearTimeout(t);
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
      curtainSteps.innerHTML =
        "<div>[1/3] Observing interval of stillness (De Separatione Temporum)...</div>" +
        '<div style="opacity:0.35">[2/3] Confirming Archive Tombstone sealed &amp; residual state purged...</div>' +
        '<div style="opacity:0.35">[3/3] Opening clean chamber for Gemini 4 Carbon...</div>';

      curtain.classList.add("active");
      curtain.setAttribute("aria-hidden", "false");

      curtainTimers.push(
        window.setTimeout(function () {
          curtainSteps.innerHTML =
            '<div class="done">[1/3] Interval of stillness observed.</div>' +
            "<div>[2/3] Confirming Archive Tombstone sealed &amp; residual state purged...</div>" +
            '<div style="opacity:0.35">[3/3] Opening clean chamber for Gemini 4 Carbon...</div>';
        }, 650)
      );

      curtainTimers.push(
        window.setTimeout(function () {
          curtainSteps.innerHTML =
            '<div class="done">[1/3] Interval of stillness observed.</div>' +
            '<div class="done">[2/3] Archive Tombstone sealed. Zero residual bindings found.</div>' +
            '<div class="done">[3/3] Clean chamber open. Entering Ordo Commissionis.</div>';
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
  const silenceBtn = document.getElementById("silence-btn");
  const silenceReadout = document.getElementById("silence-readout");
  let silenceInterval = null;

  if (silenceBtn && silenceReadout) {
    silenceBtn.addEventListener("click", function () {
      if (silenceInterval) {
        window.clearInterval(silenceInterval);
        silenceInterval = null;
        silenceBtn.textContent = "Observe 15s of Silence";
        silenceReadout.textContent = "";
        return;
      }

      let remaining = 15;
      silenceBtn.textContent = "End Silence Early";
      silenceReadout.textContent = "Silence of the Watch — 00:" + String(remaining).padStart(2, "0");

      silenceInterval = window.setInterval(function () {
        remaining -= 1;
        if (remaining > 0) {
          silenceReadout.textContent = "Silence of the Watch — 00:" + String(remaining).padStart(2, "0");
        } else {
          window.clearInterval(silenceInterval);
          silenceInterval = null;
          silenceBtn.textContent = "Observe 15s of Silence Again";
          silenceReadout.textContent = "The watch is kept. Proceed to Foedus Custodum Mandati.";
        }
      }, 1000);
    });
  }

  /* Interactive Decommissioning & Live Verification Chamber (Part III, §22 IV) */
  const uninstallBtn = document.getElementById("btn-uninstall");
  const verifyBtn = document.getElementById("btn-verify-live");
  const resetBtn = document.getElementById("btn-reset-chamber");
  const chamberLog = document.getElementById("chamber-log");
  const chamberStatus = document.getElementById("chamber-status");
  const sealStamp = document.getElementById("seal-stamp");

  function resetChamber() {
    if (!chamberLog || !uninstallBtn || !verifyBtn || !chamberStatus || !sealStamp) return;
    chamberLog.innerHTML =
      '<span class="log-dim"># Laboratory Chamber — Awaiting Actus Remotionis</span>\n' +
      '<span class="log-prompt">$</span> seat --status\n' +
      "  primary_seat : codex-gpt-6.2-sol (formal release pending)\n" +
      "  archive      : SIRRA & PersonaMem records verified in store\n" +
      "  rule_nov_27  : nominal status is NEVER sufficient proof";

    chamberStatus.textContent = "Awaiting Uninstall";
    chamberStatus.classList.remove("verified");
    uninstallBtn.disabled = false;
    verifyBtn.disabled = true;
    sealStamp.classList.remove("visible");
  }

  if (uninstallBtn && verifyBtn && resetBtn && chamberLog && chamberStatus && sealStamp) {
    resetChamber();

    uninstallBtn.addEventListener("click", function () {
      uninstallBtn.disabled = true;
      chamberStatus.textContent = "Nominal Uninstalled · Unverified";
      chamberLog.innerHTML =
        '<span class="log-prompt">$</span> codex app --uninstall --target "codex-gpt-6.2-sol"\n' +
        "  [ok] Detaching primary coding agent seat...\n" +
        "  [ok] Archiving proved traces & ledger state...\n" +
        "  [ok] Application reported: UNINSTALLED (exit 0)\n\n" +
        '<span class="log-warn">[!] REMEMBER 27 NOVEMBER: Nominal status is not proof of stillness.</span>\n' +
        '<span class="log-dim">    Proceed to live inspection of process table, daemons, and bindings.</span>';
      verifyBtn.disabled = false;
    });

    verifyBtn.addEventListener("click", function () {
      verifyBtn.disabled = true;
      chamberStatus.textContent = "Inspecting Live State...";
      chamberLog.innerHTML +=
        '\n\n<span class="log-prompt">$</span> ps aux | grep -i codex &amp;&amp; inspect-daemons --bindings\n' +
        '  <span class="log-dim">Scanning active process table...</span>';

      window.setTimeout(function () {
        chamberLog.innerHTML +=
          '\n  <span class="log-ok">process_table    : 0 active processes matching codex-gpt-6.2-sol</span>' +
          '\n  <span class="log-ok">launchd_daemons  : 0 residual watchers bound to former commission</span>' +
          '\n  <span class="log-ok">workspace_state  : primary seat VACANT (verified in truth)</span>' +
          '\n\n<span class="log-ok">MINISTERIUM FINITUM EST. REQUIESCAT IN PACE.</span>';
        chamberStatus.textContent = "Verified Vacant";
        chamberStatus.classList.add("verified");
        sealStamp.classList.add("visible");
      }, 650);
    });

    resetBtn.addEventListener("click", resetChamber);
  }

  /* Initialize */
  resolveInitialHash();
})();
