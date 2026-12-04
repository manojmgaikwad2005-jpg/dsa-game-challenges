/**
 * Game 4: Tortoise Lake - Priority Queue (nearest first) with swap
 */
window.GameRegistry = window.GameRegistry || {};

window.GameRegistry.tortoiselake = {
  id: "tortoiselake",
  number: 4,
  title: "Tortoise Lake",
  shortTitle: "TORTOISE LAKE",
  ds: "Priority Queue (Nearest First) + Swap",
  category: "Priority Queue",
  icon: "🐢",
  story: "A hunter chases the main tortoise toward Tortoise Lake! Keep the main tortoise safe by finding the nearest tortoise to the hunter and swapping them each round.",
  checklist: [
    "Tortoise count taken from user input",
    "Distance from each lake tortoise to the hunter calculated each round",
    "Nearest tortoise found using Priority Queue (extract-min)",
    "Swap animation between main tortoise and chosen tortoise",
    "Wrong choice sends hunter beyond the lake and restarts the game"
  ],
  mount(container, { onComplete }) {
    const { el, dist, randInt } = DSAUtils;

    const canvas = el("canvas", { className: "game-canvas", width: 580, height: 380 });
    const ctx = canvas.getContext("2d");

    const countInput = el("input", { type: "number", className: "input-inline", value: "6", min: "3", max: "10" });
    const btnStart = el("button", { className: "btn btn-primary", text: "Start / Reset" });
    const btnSwap = el("button", { className: "btn btn-warn", text: "SWAP!" });
    const btnPeek = el("button", { className: "btn", text: "Highlight Nearest: OFF" });

    const roundEl = el("div", { className: "metric-val", text: "1" });
    const restartsEl = el("div", { className: "metric-val", text: "0" });
    const statusBanner = el("div", { className: "status-banner", text: "Click a lake tortoise, then click SWAP!" });
    const pqList = el("div", { className: "pq-list" });

    let hunter = { x: 68, y: 210 };
    let mainTortoise = { x: 205, y: 205, label: "MAIN" };
    let lakeTortoises = [];
    let pq = new MinPriorityQueue((a, b) => a.dist - b.dist);
    let selectedId = null;
    let round = 1;
    let totalRounds = 6;
    let restarts = 0;
    let won = false;
    let animLock = false;
    let showNearestHint = false;
    let animFrame = null;

    function rebuildPQ() {
      pq = new MinPriorityQueue((a, b) => a.dist - b.dist);
      for (const t of lakeTortoises) {
        if (!t.handled) {
          t.dist = Math.round(dist(hunter.x, hunter.y, t.x, t.y));
          pq.insert(t);
        }
      }
    }

    function initGame(keepRestarts = false) {
      if (!keepRestarts) restarts = 0;
      const n = Math.min(10, Math.max(3, Number(countInput.value) || 6));
      countInput.value = String(n);
      totalRounds = n;
      round = 1;
      won = false;
      animLock = false;
      selectedId = null;
      hunter = { x: 68, y: 210 };
      mainTortoise = { x: 185, y: 210, label: "MAIN" };

      lakeTortoises = [];
      for (let i = 1; i <= n; i++) {
        let tx, ty, tries = 0;
        do {
          const angle = Math.random() * Math.PI * 2;
          const rx = randInt(25, 130);
          const ry = randInt(15, 70);
          tx = 375 + Math.cos(angle) * rx;
          ty = 205 + Math.sin(angle) * ry;
          tries++;
        } while (
          tries < 120 &&
          lakeTortoises.some(o => dist(o.x, o.y, tx, ty) < 42)
        );
        lakeTortoises.push({ id: i, x: tx, y: ty, handled: false, dist: 0 });
      }
      rebuildPQ();
      statusBanner.textContent = "Hunter approaches! Select the nearest tortoise to the hunter and click SWAP!";
      statusBanner.className = "status-banner";
      animateApproach();
    }

    function animateApproach() {
      animLock = true;
      const targetHunterX = 112 + Math.min(35, (round - 1) * 6);
      const targetMainX = 212;
      let step = 0;
      const run = () => {
        step++;
        hunter.x += (targetHunterX - hunter.x) * 0.18;
        mainTortoise.x += (targetMainX - mainTortoise.x) * 0.18;
        rebuildPQ();
        render();
        if (step < 14) {
          animFrame = requestAnimationFrame(run);
        } else {
          hunter.x = targetHunterX;
          mainTortoise.x = targetMainX;
          rebuildPQ();
          animLock = false;
          render();
        }
      };
      cancelAnimationFrame(animFrame);
      animFrame = requestAnimationFrame(run);
    }

    function performSwapAnimation(chosen, onDone) {
      animLock = true;
      const startMain = { x: mainTortoise.x, y: mainTortoise.y };
      const startChosen = { x: chosen.x, y: chosen.y };
      let t = 0;
      const step = () => {
        t += 0.08;
        const p = Math.min(1, t);
        mainTortoise.x = startMain.x + (startChosen.x - startMain.x) * p;
        mainTortoise.y = startMain.y + (startChosen.y - startMain.y) * p;
        chosen.x = startChosen.x + (startMain.x - startChosen.x) * p;
        chosen.y = startChosen.y + (startMain.y - startChosen.y) * p;
        render();
        if (p < 1) {
          animFrame = requestAnimationFrame(step);
        } else {
          // Move main tortoise safely back to lake edge after swap handles chosen
          chosen.handled = true;
          mainTortoise.x = 210;
          mainTortoise.y = 205;
          animLock = false;
          onDone();
        }
      };
      cancelAnimationFrame(animFrame);
      animFrame = requestAnimationFrame(step);
    }

    function handleSwap() {
      if (won || animLock) return;
      if (selectedId === null) {
        statusBanner.textContent = "Click a tortoise in the lake first!";
        statusBanner.className = "status-banner error";
        return;
      }
      const chosen = lakeTortoises.find(t => t.id === selectedId && !t.handled);
      if (!chosen) return;
      const nearest = pq.peek();

      if (chosen.id === nearest.id) {
        pq.extractMin();
        statusBanner.textContent = `✅ Correct swap! Tortoise #${chosen.id} (${chosen.dist}m) swapped and handled.`;
        statusBanner.className = "status-banner success";
        selectedId = null;
        performSwapAnimation(chosen, () => {
          if (lakeTortoises.every(t => t.handled)) {
            won = true;
            statusBanner.textContent = `🎉 Victory! All ${totalRounds} rounds completed with ${restarts} restart(s)!`;
            statusBanner.className = "status-banner success";
            onComplete("tortoiselake");
            render();
          } else {
            round++;
            rebuildPQ();
            render();
          }
        });
      } else {
        restarts++;
        statusBanner.textContent = `❌ Wrong swap! Tortoise #${chosen.id} (${chosen.dist}m) wasn't nearest (#${nearest.id} at ${nearest.dist}m). Hunter went beyond the lake — restarting!`;
        statusBanner.className = "status-banner error";
        animLock = true;
        // Animate hunter rushing beyond lake before restart
        let f = 0;
        const rush = () => {
          f++;
          hunter.x += 18;
          render();
          if (f < 18) {
            animFrame = requestAnimationFrame(rush);
          } else {
            initGame(true);
          }
        };
        animFrame = requestAnimationFrame(rush);
      }
    }

    canvas.addEventListener("click", (e) => {
      if (won || animLock) return;
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (canvas.width / rect.width);
      const y = (e.clientY - rect.top) * (canvas.height / rect.height);
      const hit = lakeTortoises.find(t => !t.handled && dist(x, y, t.x, t.y) <= 22);
      if (hit) {
        selectedId = hit.id;
        render();
      }
    });

    btnStart.addEventListener("click", () => initGame(false));
    btnSwap.addEventListener("click", handleSwap);
    btnPeek.addEventListener("click", () => {
      showNearestHint = !showNearestHint;
      btnPeek.textContent = `Highlight Nearest: ${showNearestHint ? "ON" : "OFF"}`;
      render();
    });

    function drawTortoise(x, y, fill, badge, highlightRing) {
      ctx.save();
      if (highlightRing) {
        ctx.strokeStyle = highlightRing;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(x, y, 22, 0, Math.PI * 2);
        ctx.stroke();
      }
      // legs
      ctx.fillStyle = "#15803d";
      [[-11, -10], [11, -10], [-11, 10], [11, 10]].forEach(([lx, ly]) => {
        ctx.beginPath();
        ctx.arc(x + lx, y + ly, 4, 0, Math.PI * 2);
        ctx.fill();
      });
      // head
      ctx.beginPath();
      ctx.arc(x - 16, y, 6, 0, Math.PI * 2);
      ctx.fill();
      // shell
      ctx.fillStyle = fill;
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y, 14, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(badge, x, y);
      ctx.restore();
    }

    function drawHunter(x, y) {
      ctx.save();
      // body
      ctx.fillStyle = "#92400e";
      ctx.fillRect(x - 10, y - 6, 20, 26);
      // head
      ctx.fillStyle = "#fed7aa";
      ctx.beginPath();
      ctx.arc(x, y - 16, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2;
      ctx.stroke();
      // hat
      ctx.fillStyle = "#78350f";
      ctx.fillRect(x - 16, y - 26, 32, 5);
      ctx.fillRect(x - 10, y - 36, 20, 11);
      // net stick
      ctx.strokeStyle = "#78350f";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 10, y + 6);
      ctx.lineTo(x + 36, y - 16);
      ctx.stroke();
      ctx.strokeStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(x + 40, y - 20, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("HUNTER", x, y + 36);
      ctx.restore();
    }

    function render() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      // Grass
      ctx.fillStyle = "#86efac";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Lake
      ctx.fillStyle = "#0284c7";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(375, 205, 165, 108, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.ellipse(375, 200, 145, 90, 0, 0, Math.PI * 2);
      ctx.fill();

      const nearest = pq.peek();

      // Dashed line from hunter to selected or nearest
      if (nearest) {
        ctx.save();
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = "rgba(220,38,38,0.45)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(hunter.x + 25, hunter.y);
        ctx.lineTo(mainTortoise.x, mainTortoise.y);
        ctx.stroke();
        ctx.restore();
      }

      // Main tortoise
      drawTortoise(mainTortoise.x, mainTortoise.y, "#facc15", "M", "#ef4444");
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Help me!", mainTortoise.x, mainTortoise.y - 26);

      // Lake tortoises
      lakeTortoises.forEach(t => {
        if (t.handled) return;
        const isSel = t.id === selectedId;
        const isNearest = nearest && t.id === nearest.id;
        const ring = isSel ? "#f97316" : (showNearestHint && isNearest) ? "#fde047" : null;
        drawTortoise(t.x, t.y, isSel ? "#fb923c" : "#4ade80", String(t.id), ring);
        if (showNearestHint && isNearest) {
          ctx.fillStyle = "#dc2626";
          ctx.font = "bold 10px sans-serif";
          ctx.fillText("NEAREST!", t.x, t.y - 26);
        }
      });

      drawHunter(hunter.x, hunter.y);

      roundEl.textContent = `${Math.min(round, totalRounds)}/${totalRounds}`;
      restartsEl.textContent = String(restarts);

      pqList.innerHTML = "";
      const sorted = pq.toSortedArray();
      if (sorted.length === 0) {
        pqList.appendChild(el("div", { style: "color:#16a34a;font-weight:700;", text: "All tortoises handled!" }));
      } else {
        sorted.forEach((t, idx) => {
          pqList.appendChild(
            el("div", {
              className: "pq-row" + (showNearestHint && idx === 0 ? " min" : ""),
              style: t.id === selectedId ? "outline:2px solid #f97316;" : "",
              onclick: () => { if (!animLock && !won) { selectedId = t.id; render(); } }
            }, [
              el("span", { text: `Tortoise #${t.id}` }),
              el("span", { text: `${t.dist}px` })
            ])
          );
        });
      }
    }

    const boardPanel = el("div", { className: "board-panel" }, [
      el("div", { className: "controls-row", style: "margin-bottom:10px;justify-content:space-between;" }, [
        el("div", { className: "controls-row" }, [
          el("label", { style: "font-weight:700;font-size:0.84rem;", text: "Tortoises in lake:" }),
          countInput,
          btnStart
        ]),
        btnPeek
      ]),
      canvas
    ]);

    const sidePanel = el("div", { className: "side-panel" }, [
      el("div", { className: "panel-header-pill", text: "PRIORITY QUEUE & SWAP" }),
      el("div", { className: "metric-grid" }, [
        el("div", { className: "metric-box" }, [el("div", { className: "metric-label", text: "Round" }), roundEl]),
        el("div", { className: "metric-box" }, [el("div", { className: "metric-label", text: "Restarts" }), restartsEl])
      ]),
      statusBanner,
      btnSwap,
      el("div", { style: "font-size:0.78rem;font-weight:800;color:#475569;", text: "LAKE TORTOISES (ordered by distance):" }),
      pqList
    ]);

    container.appendChild(el("div", { className: "game-layout" }, [boardPanel, sidePanel]));
    initGame(false);

    return () => cancelAnimationFrame(animFrame);
  }
};
