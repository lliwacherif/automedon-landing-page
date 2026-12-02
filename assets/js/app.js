(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const saveData = Boolean(
    navigator.connection && navigator.connection.saveData
  );

  function t(key) {
    if (typeof translations === "undefined") return "";
    const lang =
      (typeof currentLanguage !== "undefined" && currentLanguage) ||
      document.documentElement.lang ||
      "fr";
    const dict = translations[lang] || translations.fr || {};
    return dict[key] || "";
  }

  // ── 1. Navbar, Mobile Menu & Coalesced Scroll State ──
  const navbar = document.getElementById("navbar");
  const backTop = document.getElementById("backTop");
  const menuBtn = document.getElementById("menuBtn");
  const navLinksEl = document.getElementById("navLinks");

  let isScrolled = null;
  let isBackTopVisible = null;
  let chromeScrollRaf = 0;

  function updateChromeOnScroll() {
    chromeScrollRaf = 0;
    const y = window.scrollY || window.pageYOffset || 0;
    const nextScrolled = y > 10;
    const nextBackTop = y > 400;

    if (navbar && nextScrolled !== isScrolled) {
      isScrolled = nextScrolled;
      navbar.classList.toggle("scrolled", nextScrolled);
    }
    if (backTop && nextBackTop !== isBackTopVisible) {
      isBackTopVisible = nextBackTop;
      backTop.classList.toggle("visible", nextBackTop);
    }
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!chromeScrollRaf) {
        chromeScrollRaf = requestAnimationFrame(updateChromeOnScroll);
      }
    },
    { passive: true }
  );
  updateChromeOnScroll();

  function closeMobileMenu() {
    if (!navbar || !menuBtn) return;
    navbar.classList.remove("menu-open");
    menuBtn.setAttribute("aria-expanded", "false");
  }

  if (menuBtn && navbar) {
    menuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = navbar.classList.toggle("menu-open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });

    document.addEventListener("click", (e) => {
      if (
        navbar.classList.contains("menu-open") &&
        !navbar.contains(e.target)
      ) {
        closeMobileMenu();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && navbar.classList.contains("menu-open")) {
        closeMobileMenu();
        menuBtn.focus();
      }
    });
  }

  if (navLinksEl) {
    navLinksEl.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", closeMobileMenu);
    });
  }

  // ── 2. Smooth Anchor Navigation & #contact-demo Auto-Tab ──
  function openContactDemo() {
    const tabPro = document.getElementById("tabPro");
    const contact = document.getElementById("contact");
    if (tabPro) tabPro.click();
    if (contact) {
      contact.scrollIntoView({
        behavior: reduceMotion.matches ? "auto" : "smooth",
      });
    }
  }

  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const hash = a.getAttribute("href");
      if (!hash || hash === "#") return;
      if (hash === "#contact-demo") {
        const contact = document.getElementById("contact");
        if (!contact) return;
        e.preventDefault();
        openContactDemo();
        history.replaceState(null, "", "#contact-demo");
        return;
      }
      let target = null;
      try {
        target = document.querySelector(hash);
      } catch (_) {}
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({
        behavior: reduceMotion.matches ? "auto" : "smooth",
      });
      history.replaceState(null, "", hash);
      if (!target.hasAttribute("tabindex")) {
        target.setAttribute("tabindex", "-1");
      }
      target.focus({ preventScroll: true });
    });
  });

  if (location.hash === "#contact-demo") {
    window.addEventListener("load", () => setTimeout(openContactDemo, 40), {
      once: true,
    });
  }

  // ── 3. Active Section Scroll-Spy (Zero Scroll Listener Cost) ──
  if (navLinksEl && "IntersectionObserver" in window) {
    const sectionLinks = new Map();
    navLinksEl.querySelectorAll('a[href^="#"]').forEach((link) => {
      const id = link.getAttribute("href").slice(1);
      const sec = id ? document.getElementById(id) : null;
      if (sec) sectionLinks.set(sec, link);
    });

    if (sectionLinks.size > 1) {
      const spyObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const activeLink = sectionLinks.get(entry.target);
            if (!activeLink) return;
            sectionLinks.forEach((lnk) => lnk.removeAttribute("aria-current"));
            activeLink.setAttribute("aria-current", "page");
          });
        },
        { rootMargin: "-35% 0px -55% 0px", threshold: 0 }
      );
      sectionLinks.forEach((_, sec) => spyObserver.observe(sec));
    }
  }

  // ── 4. Scroll Reveal ──
  const revealNodes = document.querySelectorAll(".reveal");
  if (reduceMotion.matches || !("IntersectionObserver" in window)) {
    revealNodes.forEach((el) => el.classList.add("visible"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
    );
    revealNodes.forEach((el) => revealObserver.observe(el));
  }

  // ── 5. Smart Background Video & Partner Marquee Lifecycle ──
  const bgVideos = document.querySelectorAll(".hero-bg-video, .why-bg-video");

  function syncBackgroundVideosForMotion() {
    if (reduceMotion.matches || saveData) {
      bgVideos.forEach((vid) => {
        try {
          vid.pause();
        } catch (_) {}
      });
    }
  }
  syncBackgroundVideosForMotion();
  reduceMotion.addEventListener("change", syncBackgroundVideosForMotion);

  if ("IntersectionObserver" in window && bgVideos.length) {
    const videoObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const vid = entry.target;
          if (reduceMotion.matches || saveData) {
            vid.pause();
            return;
          }
          if (entry.isIntersecting) {
            const source = vid.querySelector("source[data-src]");
            if (source) {
              source.src = source.getAttribute("data-src");
              source.removeAttribute("data-src");
              vid.load();
            }
            const playPromise = vid.play();
            if (playPromise && typeof playPromise.catch === "function") {
              playPromise.catch(() => {});
            }
          } else if (!vid.paused) {
            vid.pause();
          }
        });
      },
      { rootMargin: "320px 0px" }
    );
    bgVideos.forEach((vid) => videoObserver.observe(vid));
  }

  const partnersSection = document.getElementById("partners");
  if (partnersSection && "IntersectionObserver" in window) {
    const marqueeObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          partnersSection.classList.toggle(
            "is-offscreen",
            !entry.isIntersecting
          );
        });
      },
      { rootMargin: "150px 0px" }
    );
    marqueeObserver.observe(partnersSection);
  }

  // ── 6. Zero-Reflow 60/120fps Device Family Scroll Scatter ──
  const deviceStage = document.getElementById("deviceStage");
  if (deviceStage) {
    const deviceScene = deviceStage.querySelector(".device-scene");
    let deviceScrollFrame = 0;
    let previousDeviceProgress = -1;
    let stageMetrics = {
      top: 0,
      height: 1,
      travel: 1,
      stickyTop: 72,
      vh: window.innerHeight || 800,
    };

    function measureDeviceStage() {
      if (!deviceScene || reduceMotion.matches) return;
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const rect = deviceStage.getBoundingClientRect();
      const stickyTop = parseFloat(getComputedStyle(deviceScene).top) || 0;
      const sceneHeight = deviceScene.offsetHeight || 1;
      stageMetrics = {
        top: rect.top + scrollY,
        height: rect.height,
        travel: Math.max(1, rect.height - sceneHeight),
        stickyTop,
        vh: window.innerHeight || 800,
      };
    }

    function updateDeviceScroll() {
      deviceScrollFrame = 0;
      if (!deviceScene || reduceMotion.matches) return;

      const scrollY = window.scrollY || window.pageYOffset || 0;
      const rectTop = stageMetrics.top - scrollY;
      const rectBottom = rectTop + stageMetrics.height;
      if (rectTop >= stageMetrics.vh || rectBottom <= 0) return;

      const progress = Math.min(
        1,
        Math.max(0, (stageMetrics.stickyTop - rectTop) / stageMetrics.travel)
      );
      if (Math.abs(progress - previousDeviceProgress) < 0.0005) return;

      previousDeviceProgress = progress;
      const eased = progress * progress * (3 - 2 * progress);
      deviceScene.style.setProperty("--device-motion", eased.toFixed(4));
    }

    function requestDeviceScrollUpdate() {
      if (deviceScrollFrame || reduceMotion.matches) return;
      deviceScrollFrame = requestAnimationFrame(updateDeviceScroll);
    }

    measureDeviceStage();
    requestDeviceScrollUpdate();

    window.addEventListener("scroll", requestDeviceScrollUpdate, {
      passive: true,
    });
    window.addEventListener(
      "resize",
      () => {
        measureDeviceStage();
        previousDeviceProgress = -1;
        requestDeviceScrollUpdate();
      },
      { passive: true }
    );
    window.addEventListener(
      "load",
      () => {
        measureDeviceStage();
        previousDeviceProgress = -1;
        requestDeviceScrollUpdate();
      },
      { once: true }
    );
    reduceMotion.addEventListener("change", () => {
      if (reduceMotion.matches && deviceScene) {
        deviceScene.style.setProperty("--device-motion", "0");
      } else {
        measureDeviceStage();
        previousDeviceProgress = -1;
        requestDeviceScrollUpdate();
      }
    });
  }

  // ── 7. Platform Showcase Carousel & Accessible Lightbox ──
  const carouselEl = document.getElementById("platformCarousel");
  if (carouselEl && typeof Swiper !== "undefined") {
    let heroSwiper = null;
    const showcaseTabs = Array.from(document.querySelectorAll(".showcase-tab"));
    const showcaseCaption = document.getElementById("showcaseCaption");
    const showcaseTablist = document.querySelector(".showcase-tabs");

    function syncShowcaseTabs(realIndex) {
      showcaseTabs.forEach((tab, i) => {
        const selected = i === realIndex;
        tab.setAttribute("aria-selected", selected ? "true" : "false");
        tab.tabIndex = selected ? 0 : -1;
      });
      const active = showcaseTabs[realIndex];
      if (active && showcaseCaption) {
        const key = active.getAttribute("data-caption-key");
        showcaseCaption.setAttribute("data-i18n", key);
        const translated = t(key);
        if (translated) showcaseCaption.textContent = translated;
      }
      if (
        showcaseTablist &&
        active &&
        showcaseTablist.scrollWidth > showcaseTablist.clientWidth
      ) {
        const offset =
          active.offsetLeft -
          showcaseTablist.clientWidth / 2 +
          active.offsetWidth / 2;
        showcaseTablist.scrollTo({
          left: Math.max(0, offset),
          behavior: reduceMotion.matches ? "auto" : "smooth",
        });
      }
    }

    const showcaseSrcs = Array.from(
      carouselEl.querySelectorAll(".swiper-wrapper > .swiper-slide img")
    ).map((img) => img.getAttribute("src"));

    function showcaseImageSrcs() {
      return showcaseSrcs.map((src) => new URL(src, document.baseURI).href);
    }

    function initHeroSwiper() {
      const prevIndex = heroSwiper ? heroSwiper.realIndex || 0 : 0;
      if (heroSwiper) {
        try {
          heroSwiper.destroy(true, true);
        } catch (_) {}
        heroSwiper = null;
      }
      heroSwiper = new Swiper(".hero-carousel", {
        slidesPerView: "auto",
        centeredSlides: true,
        spaceBetween: 40,
        loop: false,
        rewind: true,
        initialSlide: prevIndex,
        speed: reduceMotion.matches ? 0 : 650,
        grabCursor: true,
        autoplay: reduceMotion.matches
          ? false
          : {
              delay: 6000,
              disableOnInteraction: true,
              pauseOnMouseEnter: true,
            },
        navigation: {
          nextEl: ".hero-carousel .swiper-button-next",
          prevEl: ".hero-carousel .swiper-button-prev",
        },
        keyboard: { enabled: true },
        a11y: { enabled: true },
        breakpoints: {
          0: { spaceBetween: 16 },
          768: { spaceBetween: 28 },
          1200: { spaceBetween: 40 },
        },
        on: {
          slideChange(sw) {
            syncShowcaseTabs(sw.realIndex);
          },
        },
      });
      syncShowcaseTabs(heroSwiper.realIndex || 0);
    }
    initHeroSwiper();

    showcaseTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const index = Number(tab.getAttribute("data-slide") || 0);
        if (heroSwiper) {
          if (heroSwiper.autoplay) heroSwiper.autoplay.stop();
          heroSwiper.slideTo(index);
        }
      });
    });

    if (showcaseTablist) {
      showcaseTablist.addEventListener("keydown", (e) => {
        const rtl = document.documentElement.dir === "rtl";
        let current = showcaseTabs.findIndex(
          (tab) => tab.getAttribute("aria-selected") === "true"
        );
        if (current < 0) current = 0;
        let next = current;
        if (e.key === "ArrowRight") next = current + (rtl ? -1 : 1);
        else if (e.key === "ArrowLeft") next = current + (rtl ? 1 : -1);
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = showcaseTabs.length - 1;
        else return;
        e.preventDefault();
        next = (next + showcaseTabs.length) % showcaseTabs.length;
        showcaseTabs[next].focus();
        if (heroSwiper) heroSwiper.slideTo(next);
      });
    }

    document.addEventListener("directionchange", () => {
      requestAnimationFrame(() => initHeroSwiper());
    });

    // Lightbox
    const lightbox = document.getElementById("lightbox");
    const lbImg = document.getElementById("lbImg");
    const lbCounter = document.getElementById("lbCounter");
    const lbClose = document.getElementById("lbClose");
    const lbPrev = document.getElementById("lbPrev");
    const lbNext = document.getElementById("lbNext");
    let lbIndex = 0;
    let lbLastFocus = null;

    function openLightbox(idx) {
      const srcs = showcaseImageSrcs();
      if (!srcs.length || !lightbox) return;
      lbLastFocus = document.activeElement;
      lbIndex = ((idx % srcs.length) + srcs.length) % srcs.length;
      lbImg.src = srcs[lbIndex];
      lbImg.alt = showcaseTabs[lbIndex]
        ? showcaseTabs[lbIndex].textContent.trim()
        : "";
      lbCounter.textContent = `${lbIndex + 1} / ${srcs.length}`;
      lightbox.classList.add("open");
      document.body.style.overflow = "hidden";
      if (heroSwiper && heroSwiper.autoplay) heroSwiper.autoplay.stop();
      lbClose.focus();
    }

    function closeLightbox() {
      if (!lightbox) return;
      lightbox.classList.remove("open");
      document.body.style.overflow = "";
      if (heroSwiper && heroSwiper.autoplay && !reduceMotion.matches) {
        heroSwiper.autoplay.start();
      }
      if (lbLastFocus && typeof lbLastFocus.focus === "function") {
        lbLastFocus.focus();
      }
    }

    function navLightbox(delta) {
      const srcs = showcaseImageSrcs();
      if (!srcs.length) return;
      lbIndex = (lbIndex + delta + srcs.length) % srcs.length;
      lbImg.src = srcs[lbIndex];
      lbImg.alt = showcaseTabs[lbIndex]
        ? showcaseTabs[lbIndex].textContent.trim()
        : "";
      lbCounter.textContent = `${lbIndex + 1} / ${srcs.length}`;
    }

    carouselEl.addEventListener("click", (e) => {
      if (e.target.closest(".hero-nav")) return;
      const slide = e.target.closest(".swiper-slide");
      if (!slide || !slide.classList.contains("swiper-slide-active")) return;
      openLightbox(heroSwiper ? heroSwiper.realIndex || 0 : 0);
    });

    if (lightbox && lbClose && lbPrev && lbNext) {
      lbClose.addEventListener("click", closeLightbox);
      lbPrev.addEventListener("click", () => navLightbox(-1));
      lbNext.addEventListener("click", () => navLightbox(1));
      lightbox.addEventListener("click", (e) => {
        if (e.target === lightbox) closeLightbox();
      });
      lightbox.addEventListener("keydown", (e) => {
        if (!lightbox.classList.contains("open") || e.key !== "Tab") return;
        const nodes = [lbPrev, lbNext, lbClose];
        const i = nodes.indexOf(document.activeElement);
        e.preventDefault();
        if (e.shiftKey) nodes[i <= 0 ? nodes.length - 1 : i - 1].focus();
        else nodes[(i + 1) % nodes.length].focus();
      });
      document.addEventListener("keydown", (e) => {
        if (!lightbox.classList.contains("open")) return;
        const rtl = document.documentElement.dir === "rtl";
        if (e.key === "Escape") closeLightbox();
        if (e.key === "ArrowLeft") navLightbox(rtl ? 1 : -1);
        if (e.key === "ArrowRight") navLightbox(rtl ? -1 : 1);
      });
    }

    // Demo videos: pause other videos and carousel autoplay while playing
    const demoVideos = document.querySelectorAll(".demo-video");
    demoVideos.forEach((vid) => {
      vid.addEventListener("play", () => {
        demoVideos.forEach((other) => {
          if (other !== vid && !other.paused) other.pause();
        });
        if (heroSwiper && heroSwiper.autoplay) heroSwiper.autoplay.stop();
      });
      vid.addEventListener("pause", () => {
        const anyPlaying = Array.from(demoVideos).some((v) => !v.paused);
        if (
          !anyPlaying &&
          heroSwiper &&
          heroSwiper.autoplay &&
          !reduceMotion.matches
        ) {
          heroSwiper.autoplay.start();
        }
      });
    });
  }

  // ── 8. AETHON Interactive Prompt Console ──
  const aethonBtns = Array.from(document.querySelectorAll(".aethon-q-btn"));
  const aethonConsoleQ = document.getElementById("aethonConsoleQ");
  const aethonConsoleA = document.getElementById("aethonConsoleA");

  if (aethonBtns.length && aethonConsoleQ && aethonConsoleA) {
    aethonBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        aethonBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", active ? "true" : "false");
        });
        const qKey = btn.getAttribute("data-q-key");
        const aKey = btn.getAttribute("data-a-key");
        if (qKey) {
          aethonConsoleQ.setAttribute("data-i18n", qKey);
          aethonConsoleQ.textContent = t(qKey) || aethonConsoleQ.textContent;
        }
        if (aKey) {
          aethonConsoleA.setAttribute("data-i18n", aKey);
          aethonConsoleA.textContent = t(aKey) || aethonConsoleA.textContent;
        }
      });
    });
  }

  // ── 9. Facture Pro Live Tunisian Rental Invoice Calculator ──
  const invModeBtns = Array.from(document.querySelectorAll(".inv-mode-btn"));
  const invStampToggle = document.getElementById("invStampToggle");
  const invRatePill = document.getElementById("invRatePill");
  const invLineHt = document.getElementById("invLineHt");
  const invSubtotalHt = document.getElementById("invSubtotalHt");
  const invTva = document.getElementById("invTva");
  const invDailyStampRow = document.getElementById("invDailyStampRow");
  const invGrandTotal = document.getElementById("invGrandTotal");

  if (invModeBtns.length && invStampToggle && invGrandTotal) {
    let invMode = "ttc"; // 'ttc' (100 DT/j TTC agreed) or 'ht' (85 DT/j HT base)
    let includeRentalStamp = false; // +2 DT/day * 13 days = 26,000 DT

    function formatMillimes(millimes) {
      const sign = millimes < 0 ? "-" : "";
      const abs = Math.abs(Math.round(millimes));
      const dinars = Math.floor(abs / 1000);
      const rem = String(abs % 1000).padStart(3, "0");
      const dinarsFormatted = String(dinars).replace(
        /\B(?=(\d{3})+(?!\d))/g,
        " "
      );
      return `${sign}${dinarsFormatted},${rem} DT`;
    }

    function renderInvoicePreview() {
      const days = 13;
      const fiscalStamp = 1000; // 1,000 DT
      const dailyStampTotal = includeRentalStamp ? days * 2000 : 0; // 26,000 DT

      let subtotalHt = 1091597; // 1 091,597 DT
      let tva = 207403; // 207,403 DT
      let rateLabel =
        t("einvoice.mock.rate_ttc") || "100,000 DT/j TTC";

      if (invMode === "ht") {
        // 85,000 DT H.T / day * 13 days = 1 105,000 DT H.T
        subtotalHt = 85000 * days;
        tva = Math.round(subtotalHt * 0.19); // 209,950 DT
        rateLabel = t("einvoice.mock.rate_ht") || "85,000 DT/j H.T";
      }

      const grandTotal = subtotalHt + tva + dailyStampTotal + fiscalStamp;

      if (invRatePill) invRatePill.textContent = rateLabel;
      if (invLineHt) invLineHt.textContent = formatMillimes(subtotalHt);
      if (invSubtotalHt) invSubtotalHt.textContent = formatMillimes(subtotalHt);
      if (invTva) invTva.textContent = formatMillimes(tva);
      if (invDailyStampRow) invDailyStampRow.hidden = !includeRentalStamp;
      invGrandTotal.textContent = formatMillimes(grandTotal);
    }

    invModeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        invMode = btn.getAttribute("data-inv-mode") || "ttc";
        invModeBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", active ? "true" : "false");
        });
        renderInvoicePreview();
      });
    });

    invStampToggle.addEventListener("click", () => {
      includeRentalStamp = !includeRentalStamp;
      invStampToggle.setAttribute(
        "aria-pressed",
        includeRentalStamp ? "true" : "false"
      );
      renderInvoicePreview();
    });

    document.addEventListener("languagechange", renderInvoicePreview);
    renderInvoicePreview();
  }

  // ── 10. Contact Form Tab Switcher & Keyboard Navigation ──
  const formTabs = Array.from(document.querySelectorAll(".form-tab-btn"));
  const formPanels = Array.from(document.querySelectorAll(".form-panel"));

  function activateFormTab(tab) {
    const targetId = tab.getAttribute("data-form-target");
    formTabs.forEach((btn) => {
      const active = btn === tab;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
      btn.tabIndex = active ? 0 : -1;
    });
    formPanels.forEach((panel) => {
      const active = panel.id === targetId;
      panel.classList.toggle("active", active);
      panel.hidden = !active;
    });
  }

  if (formTabs.length) {
    formTabs.forEach((tab) => {
      tab.addEventListener("click", () => activateFormTab(tab));
      tab.addEventListener("keydown", (e) => {
        const rtl = document.documentElement.dir === "rtl";
        const idx = formTabs.indexOf(tab);
        let nextIdx = idx;
        if (e.key === "ArrowRight") nextIdx = idx + (rtl ? -1 : 1);
        else if (e.key === "ArrowLeft") nextIdx = idx + (rtl ? 1 : -1);
        else return;
        e.preventDefault();
        nextIdx = (nextIdx + formTabs.length) % formTabs.length;
        formTabs[nextIdx].focus();
        activateFormTab(formTabs[nextIdx]);
      });
    });
  }

  // ── 11. Formspree Progressive AJAX Submission ──
  document.querySelectorAll(".contact-form").forEach((form) => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = form.querySelector('[type="submit"]');
      const err = form.querySelector(".form-error");
      const fields = form.querySelector(".form-fields");
      const success = form.querySelector(".form-success");
      if (err) err.classList.remove("show");
      if (btn) {
        btn.disabled = true;
        btn.classList.add("is-loading");
        btn.setAttribute("aria-busy", "true");
      }
      try {
        const res = await fetch(form.action, {
          method: "POST",
          body: new FormData(form),
          headers: { Accept: "application/json" },
        });
        if (!res.ok) throw new Error("submit failed");
        if (fields) fields.classList.add("is-hidden");
        if (success) success.classList.add("show");
      } catch (_) {
        if (err) err.classList.add("show");
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.classList.remove("is-loading");
          btn.removeAttribute("aria-busy");
        }
      }
    });
  });
})();
