/**
 * Game 3: D Map (Serve the Neighbourhood) - Priority Queue (Min-Heap by distance)
 */
window.GameRegistry = window.GameRegistry || {};

window.GameRegistry.dmap = {
  id: "dmap",
  number: 3,
  title: "D Map (Serve the Neighbourhood)",
  shortTitle: "D MAP",
  ds: "Priority Queue (Min-Heap)",
  category: "Priority Queue",
  icon: "🏘️",
  story: "You own MY HOME on a neighbourhood map. Your neighbours need Electricity, Food, or Water—serve them strictly in nearest-first order using a Min-Heap Priority Queue!",
  checklist: [
    "Number of resident homes taken from user input",
    "Homes stored in a Priority Queue (min-heap) by distance from MY HOME",
    "Service menu selectable (Electricity, Food, Water)",
    "Serving a non-nearest home ends the game",
    "Serving all in exact nearest-first order shows Win screen & full order"
  ],
  mount(container, { onComplete }) {
    const { el, dist, randInt } = DSAUtils;
    const SERVICES = [
      { id: "electricity", name: "Electricity", icon: "⚡", color: "#fde047" },
      { id: "food", name: "Food", icon: "🍎", color: "#fca5a5" },
      { id: "water", name: "Water", icon: "💧", color: "#93c5fd" }
    ];

    const MY_HOME = { x: 145, y: 120 };
    let selectedService = SERVICES[0];
    let homes = [];
    let pq = new MinPriorityQueue((a, b) => a.dist - b.dist);
    let servedOrder = [];
    let fullCorrectOrder = [];
    let gameEnded = false;
    let won = false;
    let showDistances = false;
    let statusMsg = "Pick a service and click the nearest unserved home to MY HOME!";
    let statusType = "";

    const canvas = el("canvas", { className: "game-canvas", width: 580, height: 390 });
    const ctx = canvas.getContext("2d");

    const countInput = el("input", { type: "number", className: "input-inline", value: "5", min: "3", max: "12" });
    const btnGen = el("button", { className: "btn btn-primary", text: "Generate Map" });
    const btnHint = el("button", { className: "btn", text: "Show Distances: OFF" });
    const statusBanner = el("div", { className: "status-banner", text: statusMsg });
    const orderBox = el("div", { className: "pq-list" });
    const residentsBadge = el("div", {
      style: "background:#7c3aed;color:#fff;font-weight:800;text-align:center;padding:6px;border-radius:10px;border:2px solid #0f172a;",
      text: "Residents: 5"
    });

    const serviceBtns = SERVICES.map(svc => {
      const b = el("button", {
        className: "btn" + (svc.id === selectedService.id ? " btn-warn" : ""),
        style: "width:100%;display:flex;align-items:center;justify-content:space-between;padding:8px 12px;",
        onclick: () => {
          selectedService = svc;
          serviceBtns.forEach((btn, i) => {
            btn.className = "btn" + (SERVICES[i].id === svc.id ? " btn-warn" : "");
          });
          render();
        }
      }, [
        el("span", { text: `${svc.icon} ${svc.name}` }),
        el("span", { style: "font-size:0.75rem;", text: "Select" })
      ]);
      return b;
    });

    function generateHomes() {
      const n = Math.min(12, Math.max(3, Number(countInput.value) || 5));
      countInput.value = String(n);
      homes = [];
      pq = new MinPriorityQueue((a, b) => a.dist - b.dist);
      servedOrder = [];
      gameEnded = false;
      won = false;
      statusMsg = `Created ${n} homes. Click the nearest unserved home to MY HOME!`;
      statusType = "";

      const usedDists = new Set();
      for (let i = 1; i <= n; i++) {
        let hx, hy, d, tries = 0;
        do {
          hx = randInt(60, canvas.width - 55);
          hy = randInt(55, canvas.height - 50);
          d = Math.round(dist(MY_HOME.x, MY_HOME.y, hx, hy));
          tries++;
        } while (
          tries < 150 &&
          (d < 65 ||
            usedDists.has(d) ||
            homes.some(h => dist(h.x, h.y, hx, hy) < 58))
        );
        usedDists.add(d);
        const home = { id: i, x: hx, y: hy, dist: d, servedBy: null, color: ["#60a5fa", "#a78bfa", "#f472b6", "#34d399", "#fbbf24"][i % 5] };
        homes.push(home);
        pq.insert(home);
      }
      fullCorrectOrder = pq.toSortedArray();
      residentsBadge.textContent = `Residents: ${n}`;
      render();
    }

    btnGen.addEventListener("click", generateHomes);
    btnHint.addEventListener("click", () => {
      showDistances = !showDistances;
      btnHint.textContent = `Show Distances: ${showDistances ? "ON" : "OFF"}`;
      render();
    });

    canvas.addEventListener("click", (e) => {
      if (gameEnded) return;
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (canvas.width / rect.width);
      const y = (e.clientY - rect.top) * (canvas.height / rect.height);

      const clicked = homes.find(h => !h.servedBy && Math.abs(x - h.x) <= 28 && Math.abs(y - h.y) <= 28);
      if (!clicked) return;

      const nearest = pq.peek();
      if (clicked.id === nearest.id) {
        pq.extractMin();
        clicked.servedBy = selectedService;
        servedOrder.push(clicked);
        if (pq.isEmpty()) {
          gameEnded = true;
          won = true;
          statusMsg = "🎉 YOU WIN! All homes served in exact nearest-first Priority Queue order!";
          statusType = "success";
          onComplete("dmap");
        } else {
          statusMsg = `✅ Served Home #${clicked.id} (${clicked.dist}m) with ${selectedService.name}! Pick next nearest.`;
          statusType = "success";
        }
      } else {
        gameEnded = true;
        won = false;
        statusMsg = `❌ Out of the game! Home #${clicked.id} (${clicked.dist}m) was NOT the nearest. Nearest was Home #${nearest.id} (${nearest.dist}m).`;
        statusType = "error";
      }
      render();
    });

    function drawHouse(x, y, scale, roofColor, wallColor, label, badgeText) {
      ctx.save();
      ctx.translate(x, y);
      // body
      ctx.fillStyle = wallColor;
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2.4;
      ctx.fillRect(-18 * scale, -6 * scale, 36 * scale, 26 * scale);
      ctx.strokeRect(-18 * scale, -6 * scale, 36 * scale, 26 * scale);
      // roof
      ctx.fillStyle = roofColor;
      ctx.beginPath();
      ctx.moveTo(-23 * scale, -6 * scale);
      ctx.lineTo(0, -24 * scale);
      ctx.lineTo(23 * scale, -6 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // badge
      if (badgeText) {
        ctx.fillStyle = "#2563eb";
        ctx.beginPath();
        ctx.arc(0, -24 * scale, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(badgeText, 0, -24 * scale);
      }
      if (label) {
        ctx.fillStyle = "#0f172a";
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(label, 0, 32 * scale);
      }
      ctx.restore();
    }

    function render() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Green neighbourhood background & roads
      ctx.fillStyle = "#bbf7d0";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Roads
      ctx.fillStyle = "#64748b";
      ctx.fillRect(0, 185, canvas.width, 32);
      ctx.fillRect(215, 0, 32, canvas.height);
      ctx.strokeStyle = "#fff";
      ctx.setLineDash([12, 10]);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 201); ctx.lineTo(canvas.width, 201);
      ctx.moveTo(231, 0); ctx.lineTo(231, canvas.height);
      ctx.stroke();
      ctx.setLineDash([]);

      // Pond
      ctx.fillStyle = "#38bdf8";
      ctx.strokeStyle = "#0369a1";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(390, 201, 56, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Dashed lines from MY HOME to homes
      homes.forEach(h => {
        ctx.save();
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = h.servedBy ? "#16a34a" : "rgba(79, 70, 229, 0.35)";
        ctx.lineWidth = h.servedBy ? 3 : 1.8;
        ctx.beginPath();
        ctx.moveTo(MY_HOME.x, MY_HOME.y);
        ctx.lineTo(h.x, h.y);
        ctx.stroke();
        ctx.restore();
      });

      // MY HOME
      drawHouse(MY_HOME.x, MY_HOME.y, 1.35, "#f97316", "#fde047", "MY HOME", "★");

      // Resident homes
      homes.forEach(h => {
        const roof = h.servedBy ? h.servedBy.color : h.color;
        const wall = h.servedBy ? "#dcfce7" : "#f8fafc";
        const distLabel = (showDistances || gameEnded || h.servedBy) ? `${h.dist}m` : "";
        drawHouse(h.x, h.y, 0.95, roof, wall, distLabel, String(h.id));
        if (h.servedBy) {
          ctx.font = "18px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(h.servedBy.icon, h.x, h.y + 8);
        }
      });

      statusBanner.textContent = statusMsg;
      statusBanner.className = "status-banner" + (statusType ? " " + statusType : "");

      orderBox.innerHTML = "";
      const listToShow = gameEnded ? fullCorrectOrder : servedOrder;
      if (listToShow.length === 0) {
        orderBox.appendChild(el("div", { style: "color:#64748b;font-size:0.82rem;font-weight:600;", text: "No homes served yet." }));
      } else {
        listToShow.forEach((h, i) => {
          const isNext = !gameEnded && i === servedOrder.length - 1;
          orderBox.appendChild(
            el("div", { className: "pq-row" + (isNext ? " min" : "") }, [
              el("span", { text: `${i + 1}. Home #${h.id} ${h.servedBy ? h.servedBy.icon : ""}` }),
              el("span", { text: `${h.dist}m` })
            ])
          );
        });
      }
    }

    const boardPanel = el("div", { className: "board-panel" }, [
      el("div", { className: "controls-row", style: "margin-bottom:10px;justify-content:space-between;" }, [
        el("div", { className: "controls-row" }, [
          el("label", { style: "font-weight:700;font-size:0.84rem;", text: "How many residents do you want to add?" }),
          countInput,
          btnGen
        ]),
        btnHint
      ]),
      canvas
    ]);

    const sidePanel = el("div", { className: "side-panel" }, [
      el("div", { className: "panel-header-pill", text: "CHOOSE SERVICE" }),
      ...serviceBtns,
      residentsBadge,
      statusBanner,
      el("div", {
        style: "font-size:0.78rem;font-weight:800;color:#475569;",
        text: gameEnded ? "CORRECT MIN-HEAP ORDER:" : "SERVED ORDER (Min-Heap Extract):"
      }),
      orderBox
    ]);

    container.appendChild(el("div", { className: "game-layout" }, [boardPanel, sidePanel]));
    generateHomes();
    return () => {};
  }
};
