/* MrNoizXd - deep slate interactions, no dependencies */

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
              var active = pair.el === entry.target;
              pair.link.classList.toggle("is-active", active);
              if (active) {
                pair.link.setAttribute("aria-current", "location");
              } else {
                pair.link.removeAttribute("aria-current");
              }
            });
            return;
          }
          navPairs.forEach(function (pair) {
            if (pair.el === entry.target) {
              pair.link.classList.remove("is-active");
              pair.link.removeAttribute("aria-current");
            }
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

  /* ---------- latest uploads: pulled from the channel's YouTube feed ---------- */
  var latestGrid = doc.getElementById("latest-grid");
  var CHANNEL_FEED =
    "https://www.youtube.com/feeds/videos.xml?channel_id=UC12qDR3JfaytDhIqMWoHAow";
  var LATEST_LIMIT = 6;
  var LATEST_CACHE_KEY = "noiz-latest-uploads-v1";
  var LATEST_CACHE_TTL = 10 * 60 * 1000;

  function parseUploadDate(value) {
    if (!value) return null;
    var normalized = String(value).trim().replace(" ", "T");
    var date = new Date(normalized);
    if (isNaN(date.getTime())) date = new Date(normalized + "Z");
    return isNaN(date.getTime()) ? null : date;
  }

  function formatViews(count) {
    if (typeof count !== "number" || isNaN(count)) return "";
    if (count >= 1000000) return (count / 1000000).toFixed(1).replace(/\.0$/, "") + "M views";
    if (count >= 1000) return (count / 1000).toFixed(1).replace(/\.0$/, "") + "K views";
    return count + (count === 1 ? " view" : " views");
  }

  function parseFeedXml(text) {
    var xml = new DOMParser().parseFromString(text, "application/xml");
    if (xml.getElementsByTagName("parsererror").length) throw new Error("Feed is not valid XML");

    return Array.prototype.slice.call(xml.getElementsByTagName("entry")).map(function (entry) {
      var idEl = entry.getElementsByTagName("yt:videoId")[0];
      var titleEl = entry.getElementsByTagName("title")[0];
      var linkEl = entry.querySelector('link[rel="alternate"]');
      var publishedEl = entry.getElementsByTagName("published")[0];
      var statsEl = entry.getElementsByTagName("media:statistics")[0];
      var id = idEl ? idEl.textContent.trim() : "";
      return {
        id: id,
        title: titleEl ? titleEl.textContent.trim() : "Untitled video",
        link: linkEl ? linkEl.getAttribute("href") : "https://www.youtube.com/watch?v=" + id,
        published: publishedEl ? publishedEl.textContent.trim() : "",
        views: statsEl ? parseInt(statsEl.getAttribute("views"), 10) : null
      };
    }).filter(function (video) {
      return !!video.id;
    });
  }

  function fetchWithTimeout(url, ms) {
    return new Promise(function (resolve, reject) {
      var done = false;
      var timer = window.setTimeout(function () {
        if (done) return;
        done = true;
        reject(new Error("Request timed out"));
      }, ms);

      fetch(url, { credentials: "omit" })
        .then(function (response) {
          if (!response.ok) throw new Error("HTTP " + response.status);
          return response.text();
        })
        .then(function (text) {
          if (done) return;
          done = true;
          window.clearTimeout(timer);
          resolve(text);
        })
        .catch(function (err) {
          if (done) return;
          done = true;
          window.clearTimeout(timer);
          reject(err);
        });
    });
  }

  function readLatestCache() {
    try {
      var raw = window.sessionStorage.getItem(LATEST_CACHE_KEY);
      if (!raw) return null;
      var saved = JSON.parse(raw);
      if (!saved || !Array.isArray(saved.videos) || !saved.videos.length) return null;
      if (Date.now() - saved.at > LATEST_CACHE_TTL) return null;
      return saved.videos;
    } catch (err) {
      return null;
    }
  }

  function writeLatestCache(videos) {
    try {
      window.sessionStorage.setItem(
        LATEST_CACHE_KEY,
        JSON.stringify({ at: Date.now(), videos: videos })
      );
    } catch (err) {
      /* storage blocked: not important */
    }
  }

  function showLatestError() {
    if (!latestGrid) return;
    latestGrid.textContent = "";
    var note = doc.createElement("p");
    note.className = "latest-status";
    note.appendChild(doc.createTextNode("New uploads could not load right now. "));
    var link = doc.createElement("a");
    link.href = "https://www.youtube.com/@noizxd/videos";
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = "Watch on YouTube \u2197";
    note.appendChild(link);
    latestGrid.appendChild(note);
  }

  function renderLatestVideos(videos) {
    if (!latestGrid) return;
    var now = Date.now();
    var fragment = doc.createDocumentFragment();

    videos.forEach(function (video, index) {
      var card = doc.createElement("a");
      card.className = "latest-card";
      card.href = video.link;
      card.target = "_blank";
      card.rel = "noopener";

      var thumb = doc.createElement("div");
      thumb.className = "latest-thumb";

      var img = doc.createElement("img");
      img.src = "https://i.ytimg.com/vi/" + encodeURIComponent(video.id) + "/hqdefault.jpg";
      img.alt = "";
      img.width = 480;
      img.height = 360;
      img.loading = "lazy";
      img.decoding = "async";
      img.addEventListener("error", function () {
        if (img.src.indexOf("mqdefault") === -1) {
          img.src = "https://i.ytimg.com/vi/" + encodeURIComponent(video.id) + "/mqdefault.jpg";
        }
      });
      thumb.appendChild(img);

      var num = doc.createElement("span");
      num.className = "latest-num";
      num.setAttribute("aria-hidden", "true");
      num.textContent = (index < 9 ? "0" : "") + (index + 1);
      thumb.appendChild(num);

      var date = parseUploadDate(video.published);
      var isNew = date && now - date.getTime() < 10 * 24 * 60 * 60 * 1000;
      if (isNew) {
        var newBadge = doc.createElement("span");
        newBadge.className = "latest-new";
        newBadge.textContent = "New";
        thumb.appendChild(newBadge);
      }

      var play = doc.createElement("span");
      play.className = "latest-play";
      play.setAttribute("aria-hidden", "true");
      play.innerHTML =
        '<svg viewBox="0 0 16 16" focusable="false"><rect x="4" y="3" width="2" height="10"/><rect x="6" y="4" width="2" height="8"/><rect x="8" y="5" width="2" height="6"/><rect x="10" y="6" width="2" height="4"/><rect x="12" y="7" width="2" height="2"/></svg>';
      thumb.appendChild(play);

      var body = doc.createElement("div");
      body.className = "latest-body";

      var heading = doc.createElement("h3");
      heading.className = "latest-title";
      heading.textContent = video.title;
      body.appendChild(heading);

      var meta = doc.createElement("p");
      meta.className = "latest-meta";

      if (date) {
        var dateSpan = doc.createElement("span");
        dateSpan.textContent = date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric"
        });
        meta.appendChild(dateSpan);
      }

      var viewsText = formatViews(video.views);
      if (viewsText) {
        var viewsSpan = doc.createElement("span");
        viewsSpan.textContent = viewsText;
        meta.appendChild(viewsSpan);
      }

      if (meta.childNodes.length) body.appendChild(meta);

      card.appendChild(thumb);
      card.appendChild(body);
      fragment.appendChild(card);
    });

    latestGrid.textContent = "";
    latestGrid.appendChild(fragment);
  }

  function fetchLatestVideos() {
    if (!latestGrid) return;

    var cached = readLatestCache();
    if (cached) {
      renderLatestVideos(cached);
      return;
    }

    var xmlUrl = "https://proxy.cors.dev/" + CHANNEL_FEED;
    var jsonUrl =
      "https://api.rss2json.com/v1/api.json?rss_url=" + encodeURIComponent(CHANNEL_FEED);

    fetchWithTimeout(xmlUrl, 9000)
      .then(parseFeedXml)
      .catch(function () {
        return fetchWithTimeout(jsonUrl, 9000).then(function (text) {
          var data = JSON.parse(text);
          if (!data || data.status !== "ok" || !Array.isArray(data.items)) {
            throw new Error("Feed unavailable");
          }
          return data.items.map(function (item) {
            var id = String(item.guid || "").replace("yt:video:", "");
            return {
              id: id,
              title: item.title || "Untitled video",
              link: item.link || "https://www.youtube.com/watch?v=" + id,
              published: item.pubDate || "",
              views: null
            };
          });
        });
      })
      .then(function (videos) {
        if (!videos.length) throw new Error("No videos in feed");
        var latest = videos.slice(0, LATEST_LIMIT);
        writeLatestCache(latest);
        renderLatestVideos(latest);
      })
      .catch(function () {
        showLatestError();
      });
  }

  fetchLatestVideos();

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
