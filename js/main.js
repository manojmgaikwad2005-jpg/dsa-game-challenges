/**
 * Main App Router & Arcade Registry for DSA Game Challenges
 */
(() => {
  const { el } = DSAUtils;
  const COMPLETED_KEY = "dsa_arcade_completed_games";

  const ORDERED_IDS = [
    "freedox",
    "wormsurve",
    "dmap",
    "tortoiselake",
    "crossme",
    "cyberescape",
    "tollmaster",
    "ticketcounter",
    "classroomchaos",
    "airportrunway"
  ];

  const homeScreen = document.getElementById("home-screen");
  const gameScreen = document.getElementById("game-screen");
  const gameGrid = document.getElementById("game-grid");
  const heroStats = document.getElementById("hero-stats");
  const gameTitleBanner = document.getElementById("game-title-banner");
  const gameDsBadge = document.getElementById("game-ds-badge");
  const gameStage = document.getElementById("game-stage");
  const btnHome = document.getElementById("btn-home");
  const btnChecklist = document.getElementById("btn-checklist");
  const modalOverlay = document.getElementById("modal-overlay");
  const modalTitle = document.getElementById("modal-title");
  const modalBody = document.getElementById("modal-body");
  const modalClose = document.getElementById("modal-close");

  let activeFilter = "all";
  let currentGame = null;
  let currentCleanup = null;

  function getCompletedSet() {
    try {
      return new Set(JSON.parse(localStorage.getItem(COMPLETED_KEY) || "[]"));
    } catch {
      return new Set();
    }
  }

  function markCompleted(gameId) {
    const set = getCompletedSet();
    set.add(gameId);
    localStorage.setItem(COMPLETED_KEY, JSON.stringify([...set]));
    renderHeroStats();
  }

  function renderHeroStats() {
    const completed = getCompletedSet();
    heroStats.innerHTML = "";
    heroStats.appendChild(el("span", { className: "stat-chip", text: "🎮 10 Playable Games" }));
    heroStats.appendChild(el("span", { className: "stat-chip", text: `🏆 Completed: ${completed.size} / 10` }));
    heroStats.appendChild(el("span", { className: "stat-chip", text: "⚡ Pure HTML/CSS/JS (Zero Dependencies)" }));
  }

  function renderHome() {
    const completed = getCompletedSet();
    renderHeroStats();
    gameGrid.innerHTML = "";

    ORDERED_IDS.forEach(id => {
      const g = window.GameRegistry[id];
      if (!g) return;
      if (activeFilter !== "all" && !g.ds.toLowerCase().includes(activeFilter.toLowerCase())) {
        return;
      }
      const isDone = completed.has(g.id);
      const card = el("article", { className: "game-card", onclick: () => openGame(g.id) }, [
        el("div", { className: "game-card-top" }, [
          el("span", { className: "game-num", text: `Game ${g.number}` }),
          el("span", { className: "game-icon", text: g.icon })
        ]),
        el("h3", { text: g.title }),
        el("span", { className: "game-ds-tag", text: g.ds }),
        el("p", { text: g.story }),
        el("div", { className: "game-card-footer" }, [
          el("span", {
            className: "completed-badge",
            text: isDone ? "✔ Completed" : "Ready to play"
          }),
          el("button", {
            className: "btn-play",
            text: "Play →",
            onclick: (e) => {
              e.stopPropagation();
              openGame(g.id);
            }
          })
        ])
      ]);
      gameGrid.appendChild(card);
    });
  }

  function openGame(id) {
    const g = window.GameRegistry[id];
    if (!g) return;
    if (currentCleanup) {
      currentCleanup();
      currentCleanup = null;
    }
    currentGame = g;
    gameTitleBanner.textContent = g.shortTitle;
    gameDsBadge.textContent = g.ds;
    gameStage.innerHTML = "";

    homeScreen.classList.add("hidden");
    gameScreen.classList.remove("hidden");
    window.location.hash = g.id;

    currentCleanup = g.mount(gameStage, {
      onComplete: markCompleted
    });
  }

  function goHome() {
    if (currentCleanup) {
      currentCleanup();
      currentCleanup = null;
    }
    currentGame = null;
    gameStage.innerHTML = "";
    gameScreen.classList.add("hidden");
    homeScreen.classList.remove("hidden");
    if (window.location.hash) {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    renderHome();
  }

  function openChecklistModal() {
    if (!currentGame) return;
    modalTitle.textContent = `Game ${currentGame.number}: ${currentGame.title}`;
    modalBody.innerHTML = "";
    modalBody.appendChild(el("p", { style: "color:#334155;line-height:1.5;", text: currentGame.story }));
    modalBody.appendChild(el("h4", { text: `Data Structure: ${currentGame.ds}` }));
    modalBody.appendChild(el("h4", { text: "Checklist" }));
    const ul = el("ul");
    currentGame.checklist.forEach(item => {
      ul.appendChild(el("li", { text: `☑ ${item}` }));
    });
    modalBody.appendChild(ul);
    modalOverlay.classList.remove("hidden");
  }

  btnHome.addEventListener("click", goHome);
  btnChecklist.addEventListener("click", openChecklistModal);
  modalClose.addEventListener("click", () => modalOverlay.classList.add("hidden"));
  modalOverlay.addEventListener("click", (e) => {
    if (e.target === modalOverlay) modalOverlay.classList.add("hidden");
  });

  document.querySelectorAll(".filter-chip").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".filter-chip").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      activeFilter = btn.dataset.filter;
      renderHome();
    });
  });

  renderHome();
  const initialHash = window.location.hash.replace("#", "");
  if (initialHash && window.GameRegistry[initialHash]) {
    openGame(initialHash);
  }
})();
