/* MrNoizXd — small progressive enhancements, no dependencies */

(function () {
  "use strict";

  var doc = document;
  var reduceMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- footer year ---------- */
  var yearEl = doc.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- header state + scroll progress ---------- */
  var header = doc.querySelector(".site-header");
  var progressBar = doc.getElementById("scroll-progress-bar");

  function onScroll() {
    var y = window.pageYOffset || doc.documentElement.scrollTop || 0;

    if (header) header.classList.toggle("is-scrolled", y > 12);

    if (progressBar) {
      var max = doc.documentElement.scrollHeight - window.innerHeight;
      var ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      progressBar.style.transform = "scaleX(" + ratio + ")";
    }
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  onScroll();

  /* ---------- mobile menu ---------- */
  var toggle = doc.getElementById("nav-toggle");
  var nav = doc.getElementById("primary-nav");

  function setMenu(open) {
    if (!toggle || !nav) return;
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      setMenu(!nav.classList.contains("is-open"));
    });

    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });

    doc.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        setMenu(false);
        toggle.focus();
      }
    });

    doc.addEventListener("click", function (e) {
      if (!nav.classList.contains("is-open")) return;
      if (nav.contains(e.target) || toggle.contains(e.target)) return;
      setMenu(false);
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 980) setMenu(false);
    });
  }

  /* ---------- highlight the section you're reading ---------- */
  var navLinks = Array.prototype.slice.call(
    doc.querySelectorAll('#primary-nav a[href^="#"]')
  );
  var navPairs = navLinks
    .map(function (link) {
      var el = doc.querySelector(link.getAttribute("href"));
      return el ? { link: link, el: el } : null;
    })
    .filter(Boolean);

  if (navPairs.length && "IntersectionObserver" in window) {
    var sectionObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            navPairs.forEach(function (pair) {
              pair.link.classList.toggle("is-active", pair.el === entry.target);
            });
            return;
          }
          navPairs.forEach(function (pair) {
            if (pair.el === entry.target) pair.link.classList.remove("is-active");
          });
        });
      },
      { rootMargin: "-42% 0px -52% 0px", threshold: 0 }
    );

    navPairs.forEach(function (pair) {
      sectionObserver.observe(pair.el);
    });
  }

  /* ---------- reveal on scroll ---------- */
  var revealEls = Array.prototype.slice.call(doc.querySelectorAll(".reveal"));

  if ("IntersectionObserver" in window && !reduceMotion) {
    var revealObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );

    revealEls.forEach(function (el) {
      revealObserver.observe(el);
    });
  } else {
    revealEls.forEach(function (el) {
      el.classList.add("is-visible");
    });
  }

  /* ---------- featured video: click to load, nothing fetched before ---------- */
  var player = doc.getElementById("featured-player");
  var playButtons = Array.prototype.slice.call(doc.querySelectorAll(".js-play-video"));
  var heroPlay = doc.querySelector(".js-hero-play");
  var videoId = "7z2cg11SCXw";
  var videoTitle = "MrNoizXD's craziest video ever";
  var videoLoaded = false;

  function loadFeaturedVideo() {
    if (!player || videoLoaded) return;
    videoLoaded = true;

    var frame = doc.createElement("iframe");
    frame.src =
      "https://www.youtube-nocookie.com/embed/" +
      encodeURIComponent(videoId) +
      "?autoplay=1&rel=0&modestbranding=1&playsinline=1";
    frame.title = videoTitle;
    frame.setAttribute(
      "allow",
      "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
    );
    frame.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    frame.setAttribute("allowfullscreen", "");

    frame.addEventListener("load", function () {
      try {
        frame.focus({ preventScroll: true });
      } catch (err) {
        /* focus options unsupported: not important */
      }
    });

    player.appendChild(frame);
    player.classList.add("is-playing");

    var featured = player.closest(".featured");
    if (featured) featured.classList.add("is-playing");
  }

  playButtons.forEach(function (button) {
    button.addEventListener("click", loadFeaturedVideo);
  });

  if (heroPlay) {
    heroPlay.addEventListener("click", function () {
      var target = player ? player.closest(".featured") || player : null;
      if (target) {
        target.scrollIntoView({
          behavior: reduceMotion ? "auto" : "smooth",
          block: "center"
        });
      }
      window.setTimeout(loadFeaturedVideo, reduceMotion ? 0 : 550);
    });
  }

  /* ---------- quote deck ---------- */
  var quoteTrack = doc.getElementById("quote-track");
  var quoteSlides = quoteTrack
    ? Array.prototype.slice.call(quoteTrack.children)
    : [];
  var quoteViewport = doc.getElementById("quote-viewport");
  var quotePrev = doc.getElementById("quote-prev");
  var quoteNext = doc.getElementById("quote-next");
  var quoteCount = doc.getElementById("quote-count");
  var quoteTabs = Array.prototype.slice.call(doc.querySelectorAll(".quote-tab"));
  var quoteIndex = 0;
  var quoteTotal = quoteSlides.length;

  function pad(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function showQuote(index) {
    if (!quoteTotal) return;
    quoteIndex = ((index % quoteTotal) + quoteTotal) % quoteTotal;

    quoteTrack.style.transform = "translate3d(" + -100 * quoteIndex + "%,0,0)";

    quoteSlides.forEach(function (slide, i) {
      slide.setAttribute("aria-hidden", i === quoteIndex ? "false" : "true");
    });

    quoteTabs.forEach(function (tab, i) {
      var active = i === quoteIndex;
      tab.classList.toggle("is-active", active);
      if (active) {
        tab.setAttribute("aria-current", "true");
      } else {
        tab.removeAttribute("aria-current");
      }
    });

    if (quoteCount) {
      quoteCount.textContent = pad(quoteIndex + 1) + " / " + pad(quoteTotal);
    }
  }

  if (quoteTotal) {
    showQuote(0);

    if (quotePrev) {
      quotePrev.addEventListener("click", function () {
        showQuote(quoteIndex - 1);
      });
    }

    if (quoteNext) {
      quoteNext.addEventListener("click", function () {
        showQuote(quoteIndex + 1);
      });
    }

    quoteTabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () {
        showQuote(i);
      });
    });

    if (quoteViewport) {
      quoteViewport.addEventListener("keydown", function (e) {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          showQuote(quoteIndex - 1);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          showQuote(quoteIndex + 1);
        }
      });

      /* simple swipe support */
      var startX = null;
      var startY = null;

      quoteViewport.addEventListener("pointerdown", function (e) {
        startX = e.clientX;
        startY = e.clientY;
      });

      quoteViewport.addEventListener("pointerup", function (e) {
        if (startX === null) return;
        var dx = e.clientX - startX;
        var dy = e.clientY - startY;

        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          showQuote(quoteIndex + (dx < 0 ? 1 : -1));
        }

        startX = null;
        startY = null;
      });

      quoteViewport.addEventListener("pointercancel", function () {
        startX = null;
        startY = null;
      });
    }
  }
})();
