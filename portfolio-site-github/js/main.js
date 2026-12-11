/* =========================================================
   ЛОГИКА САЙТА
   1. Тема с сохранением выбора
   2. Мобильное меню
   3. Появление блоков при прокрутке
   4. Подсветка активного раздела
   5. Фильтр проектов
   6. Сравнение «до / после»
   7. Кнопка «наверх» и год в подвале
   ========================================================= */

"use strict";

const root = document.documentElement;
const body = document.body;
const header = document.querySelector(".site-header");
const themeToggle = document.getElementById("themeToggle");
const themeColor = document.getElementById("themeColor");
const menuToggle = document.getElementById("menuToggle");
const siteNav = document.getElementById("siteNav");
const toTop = document.getElementById("toTop");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const THEME_KEY = "portfolio-theme";

/* -------------------------
   1. Тема
   ------------------------- */

function readSavedTheme() {
  try {
    return localStorage.getItem(THEME_KEY);
  } catch (error) {
    return null;
  }
}

function saveTheme(theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (error) {
    // Приватный режим или запрет хранилища — тема просто не сохранится.
  }
}

function applyTheme(theme, shouldSave) {
  root.dataset.theme = theme;

  if (themeColor) {
    themeColor.setAttribute(
      "content",
      theme === "dark" ? "#0d0f13" : "#f3efe7"
    );
  }

  if (themeToggle) {
    const isDark = theme === "dark";
    themeToggle.setAttribute("aria-pressed", String(isDark));
    themeToggle.setAttribute(
      "aria-label",
      isDark ? "Включить светлую тему" : "Включить тёмную тему"
    );
  }

  if (shouldSave) {
    saveTheme(theme);
  }
}

applyTheme(root.dataset.theme || "light", false);

if (themeToggle) {
  themeToggle.addEventListener("click", function () {
    const nextTheme = root.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(nextTheme, true);
  });
}

const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");

function handleSystemThemeChange(event) {
  if (!readSavedTheme()) {
    applyTheme(event.matches ? "dark" : "light", false);
  }
}

if (typeof systemTheme.addEventListener === "function") {
  systemTheme.addEventListener("change", handleSystemThemeChange);
} else if (typeof systemTheme.addListener === "function") {
  systemTheme.addListener(handleSystemThemeChange);
}

/* -------------------------
   2. Мобильное меню
   ------------------------- */

const mobileQuery = window.matchMedia("(max-width: 900px)");

function setMenu(open) {
  if (!menuToggle || !siteNav) {
    return;
  }

  body.classList.toggle("nav-open", open);
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");

  if (open && mobileQuery.matches) {
    const firstLink = siteNav.querySelector("a");

    if (firstLink) {
      firstLink.focus({ preventScroll: true });
    }
  } else if (
    !open &&
    mobileQuery.matches &&
    siteNav.contains(document.activeElement)
  ) {
    menuToggle.focus({ preventScroll: true });
  }
}

if (menuToggle) {
  menuToggle.addEventListener("click", function () {
    setMenu(!body.classList.contains("nav-open"));
  });
}

if (siteNav) {
  siteNav.addEventListener("click", function (event) {
    if (event.target.closest("a")) {
      setMenu(false);
    }
  });
}

document.addEventListener("keydown", function (event) {
  if (event.key === "Escape" && body.classList.contains("nav-open")) {
    setMenu(false);
    menuToggle.focus();
  }
});

document.addEventListener("click", function (event) {
  if (
    body.classList.contains("nav-open") &&
    header &&
    !header.contains(event.target)
  ) {
    setMenu(false);
  }
});

function handleLayoutChange() {
  if (!mobileQuery.matches) {
    setMenu(false);
  }
}

if (typeof mobileQuery.addEventListener === "function") {
  mobileQuery.addEventListener("change", handleLayoutChange);
} else if (typeof mobileQuery.addListener === "function") {
  mobileQuery.addListener(handleLayoutChange);
}

/* -------------------------
   3. Появление блоков при прокрутке
   ------------------------- */

const revealItems = Array.from(document.querySelectorAll("[data-reveal]"));

revealItems.forEach(function (item) {
  const siblings = Array.from(item.parentElement.children).filter(function (
    child
  ) {
    return child.hasAttribute("data-reveal");
  });

  const index = siblings.indexOf(item);
  const delay = Math.min(Math.max(index, 0), 5) * 70;
  item.style.setProperty("--reveal-delay", delay + "ms");
});

if ("IntersectionObserver" in window && !reduceMotion.matches) {
  const revealObserver = new IntersectionObserver(
    function (entries, observer) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.12,
      rootMargin: "0px 0px -40px 0px",
    }
  );

  revealItems.forEach(function (item) {
    revealObserver.observe(item);
  });
} else {
  revealItems.forEach(function (item) {
    item.classList.add("is-visible");
  });
}

/* -------------------------
   4. Подсветка активного раздела
   ------------------------- */

const sectionLinks = Array.from(
  document.querySelectorAll('.nav-link[href^="#"]')
);

const sections = sectionLinks
  .map(function (link) {
    return document.querySelector(link.getAttribute("href"));
  })
  .filter(Boolean);

function setActiveLink(id) {
  sectionLinks.forEach(function (link) {
    const isActive = link.getAttribute("href") === "#" + id;

    if (isActive) {
      link.setAttribute("aria-current", "location");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

function updateActiveSection() {
  if (!sections.length) {
    return;
  }

  const marker = window.innerHeight * 0.45;
  let currentSection = null;

  sections.forEach(function (section) {
    const rect = section.getBoundingClientRect();

    if (rect.top <= marker && rect.bottom > marker) {
      currentSection = section;
    }
  });

  if (!currentSection) {
    sections.forEach(function (section) {
      if (section.getBoundingClientRect().top <= marker) {
        currentSection = section;
      }
    });
  }

  if (window.scrollY < 80) {
    currentSection = null;
  }

  setActiveLink(currentSection ? currentSection.id : "");
}

window.addEventListener("scroll", updateActiveSection, { passive: true });
updateActiveSection();

/* -------------------------
   5. Фильтр проектов
   ------------------------- */

const filterButtons = Array.from(document.querySelectorAll("[data-filter]"));
const projectCards = Array.from(document.querySelectorAll("[data-status]"));
const filterStatus = document.getElementById("filterStatus");

filterButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    const filter = button.dataset.filter;

    filterButtons.forEach(function (item) {
      const isActive = item === button;
      item.classList.toggle("is-active", isActive);
      item.setAttribute("aria-pressed", String(isActive));
    });

    let visibleCount = 0;

    projectCards.forEach(function (card) {
      const show = filter === "all" || card.dataset.status === filter;
      card.classList.toggle("is-hidden", !show);

      if (show) {
        visibleCount += 1;
        card.classList.add("is-visible");
      }
    });

    if (filterStatus) {
      filterStatus.textContent =
        "Показано проектов: " + visibleCount + " из " + projectCards.length;
    }
  });
});

/* -------------------------
   6. Сравнение «до / после»
   ------------------------- */

const compare = document.querySelector("[data-compare]");
const compareRange = compare
  ? compare.querySelector(".compare-range")
  : null;

if (compare && compareRange) {
  const updateCompare = function () {
    compare.style.setProperty("--compare-position", compareRange.value + "%");
  };

  compareRange.addEventListener("input", updateCompare);
  updateCompare();
}

/* -------------------------
   7. Кнопка «наверх», шапка и год
   ------------------------- */

const year = document.getElementById("year");

if (year) {
  year.textContent = new Date().getFullYear();
}

function handleScroll() {
  if (header) {
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  }

  if (toTop) {
    toTop.classList.toggle("is-visible", window.scrollY > 500);
  }
}

window.addEventListener("scroll", handleScroll, { passive: true });
handleScroll();

if (toTop) {
  toTop.addEventListener("click", function () {
    window.scrollTo({
      top: 0,
      behavior: reduceMotion.matches ? "auto" : "smooth",
    });
  });
}
