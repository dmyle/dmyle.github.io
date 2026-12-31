// ============================================================================
// dmyle portfolio — interactions
// Mobile menu, scroll chrome, carousels, lightbox, reveals, copy email
// ============================================================================

(() => {
  "use strict";

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // --------------------------------------------------------------------------
  // Mobile menu
  // --------------------------------------------------------------------------
  const menuToggle = document.querySelector(".menu-toggle");
  const navLinks = document.querySelector(".nav-links");

  function setMenu(open, returnFocus = false) {
    if (!menuToggle || !navLinks) return;
    navLinks.classList.toggle("open", open);
    menuToggle.classList.toggle("active", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    if (!open && returnFocus) menuToggle.focus();
  }

  if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", () => {
      setMenu(!navLinks.classList.contains("open"));
    });

    navLinks.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMenu(false));
    });

    document.addEventListener("click", (event) => {
      if (!navLinks.classList.contains("open")) return;
      const withinNav = navLinks.contains(event.target);
      const withinToggle = menuToggle.contains(event.target);
      if (!withinNav && !withinToggle) setMenu(false);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && navLinks.classList.contains("open")) {
        event.preventDefault();
        setMenu(false, true);
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 940) setMenu(false);
    });
  }

  // --------------------------------------------------------------------------
  // Header polish + scrollspy
  // --------------------------------------------------------------------------
  const header = document.querySelector(".site-header");
  const backToTopBtn = document.querySelector("[data-back-to-top]");
  const spyLinks = Array.from(
    document.querySelectorAll('.nav-links a[href^="#"]:not(.social-icon)'),
  );
  const spySections = spyLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  function setActiveSection(id) {
    spyLinks.forEach((link) => {
      const active = link.getAttribute("href") === `#${id}`;
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }

  let scrollTicking = false;
  function updateOnScroll() {
    scrollTicking = false;

    if (header) header.classList.toggle("is-scrolled", window.scrollY > 6);
    if (backToTopBtn) backToTopBtn.classList.toggle("is-visible", window.scrollY > 600);

    if (!spySections.length) return;

    const doc = document.documentElement;
    const atBottom = window.innerHeight + window.scrollY >= doc.scrollHeight - 4;
    let current = null;

    if (atBottom) {
      current = spySections[spySections.length - 1].id;
    } else {
      const probe = window.scrollY + window.innerHeight * 0.4;
      for (const section of spySections) {
        const top = section.getBoundingClientRect().top + window.scrollY;
        if (top <= probe) current = section.id;
      }
    }

    setActiveSection(current);
  }

  function requestScrollUpdate() {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(updateOnScroll);
  }

  window.addEventListener("scroll", requestScrollUpdate, { passive: true });
  window.addEventListener("resize", requestScrollUpdate);
  updateOnScroll();

  if (backToTopBtn) {
    backToTopBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
      const heroTitle = document.getElementById("hero-title");
      if (heroTitle) {
        window.requestAnimationFrame(() => heroTitle.focus({ preventScroll: true }));
      }
    });
  }

  // --------------------------------------------------------------------------
  // Footer year
  // --------------------------------------------------------------------------
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // --------------------------------------------------------------------------
  // Fullscreen image preview
  // --------------------------------------------------------------------------
  const lightbox = document.querySelector("[data-lightbox]");
  const lightboxImg = lightbox ? lightbox.querySelector("[data-lightbox-img]") : null;
  const lightboxCaption = lightbox ? lightbox.querySelector("[data-lightbox-caption]") : null;
  const lightboxCloseBtn = lightbox ? lightbox.querySelector(".lightbox-close") : null;
  let lastFocusedEl = null;

  function openLightbox(img) {
    if (!lightbox || !lightboxImg) return;

    lastFocusedEl = document.activeElement;
    lightboxImg.src = img.currentSrc || img.src;
    lightboxImg.alt = img.alt || "";

    if (lightboxCaption) {
      const figure = img.closest("figure");
      const caption = figure && figure.querySelector("figcaption");
      lightboxCaption.textContent = caption ? caption.textContent.trim() : img.alt || "";
    }

    lightbox.hidden = false;
    document.body.classList.add("lightbox-open");

    if (lightboxCloseBtn) lightboxCloseBtn.focus();
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;

    lightbox.hidden = true;
    if (lightboxImg) lightboxImg.removeAttribute("src");
    document.body.classList.remove("lightbox-open");

    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
    }
    lastFocusedEl = null;
  }

  if (lightbox) {
    lightbox.querySelectorAll("[data-lightbox-close]").forEach((button) => {
      button.addEventListener("click", closeLightbox);
    });
  }

  document.addEventListener("keydown", (event) => {
    if (!lightbox || lightbox.hidden) return;

    if (event.key === "Escape") {
      closeLightbox();
      return;
    }

    if (event.key === "Tab") {
      // Only the close button is in the tab order while the preview is open.
      event.preventDefault();
      if (lightboxCloseBtn) lightboxCloseBtn.focus();
    }
  });

  // --------------------------------------------------------------------------
  // Carousel image prefetching
  // --------------------------------------------------------------------------
  const prefetchedImages = new WeakSet();

  function prefetchSlide(slide) {
    if (!slide) return;
    const img = slide.querySelector("img");
    if (!img || prefetchedImages.has(img)) return;

    prefetchedImages.add(img);
    const preloader = new Image();
    preloader.src = img.currentSrc || img.src;
  }

  function prefetchNeighbors(slides, index) {
    const total = slides.length;
    if (!total) return;
    prefetchSlide(slides[(index + 1) % total]);
    prefetchSlide(slides[(index - 1 + total) % total]);
  }

  function scheduleAfterLoad(callback) {
    const run = () => {
      if ("requestIdleCallback" in window) {
        window.requestIdleCallback(callback, { timeout: 2000 });
      } else {
        window.setTimeout(callback, 800);
      }
    };

    if (document.readyState === "complete") run();
    else window.addEventListener("load", run, { once: true });
  }

  // --------------------------------------------------------------------------
  // Screenshot carousels
  // --------------------------------------------------------------------------
  function initCarousel(carousel) {
    const slides = Array.from(carousel.querySelectorAll(".carousel-slide"));
    const prevBtn = carousel.querySelector("[data-carousel-prev]");
    const nextBtn = carousel.querySelector("[data-carousel-next]");
    const dotsContainer = carousel.querySelector(".carousel-dots");

    if (!slides.length || !prevBtn || !nextBtn || !dotsContainer) return;

    let current = slides.findIndex((slide) => slide.classList.contains("is-active"));
    if (current < 0) current = 0;

    const dots = slides.map((_, index) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "carousel-dot" + (index === current ? " is-active" : "");
      dot.setAttribute("aria-label", `Go to screenshot ${index + 1}`);
      dot.addEventListener("click", () => goTo(index));
      dotsContainer.appendChild(dot);
      return dot;
    });

    const counter = carousel.querySelector("[data-carousel-counter]");
    const status = carousel.querySelector("[data-carousel-status]");
    const label = carousel.getAttribute("aria-label") || "Screenshots";

    function render(index) {
      slides.forEach((slide, i) => {
        const active = i === index;
        slide.classList.toggle("is-active", active);
        slide.setAttribute("aria-hidden", active ? "false" : "true");
      });
      dots.forEach((dot, i) => {
        const active = i === index;
        dot.classList.toggle("is-active", active);
        dot.setAttribute("aria-current", active ? "true" : "false");
      });
      if (counter) {
        counter.textContent = `${String(index + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
      }
      if (status) status.textContent = `${label}: slide ${index + 1} of ${slides.length}`;
    }

    function goTo(index) {
      const total = slides.length;
      current = (index + total) % total;
      render(current);
      prefetchNeighbors(slides, current);
    }

    prevBtn.addEventListener("click", () => goTo(current - 1));
    nextBtn.addEventListener("click", () => goTo(current + 1));

    // Clicking or pressing Enter/Space on a screenshot opens the lightbox.
    slides.forEach((slide) => {
      const img = slide.querySelector("img");
      const trigger = slide.querySelector(".carousel-zoom") || img;
      if (trigger && img) {
        trigger.addEventListener("click", (event) => {
          event.preventDefault();
          openLightbox(img);
        });
      }
    });

    // Keyboard arrows when the carousel is focused.
    carousel.setAttribute("tabindex", "0");
    carousel.addEventListener("keydown", (event) => {
      if (event.target !== carousel) return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        goTo(current - 1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        goTo(current + 1);
      }
    });

    // Touch swipe.
    let startX = 0;
    let deltaX = 0;
    let tracking = false;

    const viewport = carousel.querySelector(".carousel-viewport");
    if (viewport) {
      viewport.addEventListener(
        "touchstart",
        (event) => {
          if (!event.changedTouches.length) return;
          startX = event.changedTouches[0].clientX;
          deltaX = 0;
          tracking = true;
        },
        { passive: true },
      );

      viewport.addEventListener(
        "touchmove",
        (event) => {
          if (!tracking || !event.changedTouches.length) return;
          deltaX = event.changedTouches[0].clientX - startX;
        },
        { passive: true },
      );

      viewport.addEventListener("touchend", () => {
        if (!tracking) return;
        tracking = false;
        if (Math.abs(deltaX) > 45) {
          if (deltaX < 0) goTo(current + 1);
          else goTo(current - 1);
        }
        deltaX = 0;
      });
    }

    render(current);
    scheduleAfterLoad(() => prefetchNeighbors(slides, current));
  }

  document.querySelectorAll("[data-carousel]").forEach(initCarousel);

  // --------------------------------------------------------------------------
  // Scroll reveal
  // --------------------------------------------------------------------------
  const revealItems = Array.from(document.querySelectorAll(".reveal"));
  if (revealItems.length) {
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      revealItems.forEach((el) => el.classList.add("is-visible"));
    } else {
      const revealObserver = new IntersectionObserver(
        (entries, observer) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          });
        },
        { threshold: 0.1, rootMargin: "0px 0px -36px 0px" },
      );

      revealItems.forEach((el) => revealObserver.observe(el));
    }
  }

  // --------------------------------------------------------------------------
  // Pause the ticker marquee while it is offscreen
  // --------------------------------------------------------------------------
  const ticker = document.querySelector(".ticker");
  if (ticker && "IntersectionObserver" in window) {
    new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          ticker.classList.toggle("is-offscreen", !entry.isIntersecting);
        });
      },
      { rootMargin: "80px" },
    ).observe(ticker);
  }

  // --------------------------------------------------------------------------
  // Copy email button
  // --------------------------------------------------------------------------
  const copyBtn = document.querySelector("[data-copy-email]");
  if (copyBtn) {
    const label = copyBtn.querySelector("[data-copy-label]");
    const original = label ? label.textContent : "Copy email";
    let resetTimer = 0;

    copyBtn.addEventListener("click", async () => {
      const email = copyBtn.getAttribute("data-copy-email") || "";
      if (!email) return;

      let copied = false;
      try {
        await navigator.clipboard.writeText(email);
        copied = true;
      } catch {
        const helper = document.createElement("textarea");
        helper.value = email;
        helper.setAttribute("readonly", "");
        helper.style.position = "fixed";
        helper.style.opacity = "0";
        document.body.appendChild(helper);
        helper.select();
        try {
          copied = document.execCommand("copy");
        } catch {
          copied = false;
        }
        document.body.removeChild(helper);
      }

      if (!copied) return;

      copyBtn.classList.add("is-copied");
      if (label) label.textContent = "Copied!";
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        copyBtn.classList.remove("is-copied");
        if (label) label.textContent = original;
      }, 1800);
    });
  }
})();
