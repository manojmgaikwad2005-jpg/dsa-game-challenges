/**
 * Game 10: Airport Runway - Priority Queue (Min-Heap)
 */
window.GameRegistry = window.GameRegistry || {};

window.GameRegistry.airportrunway = {
  id: "airportrunway",
  number: 10,
  title: "Airport Runway",
  shortTitle: "AIRPORT RUNWAY",
  ds: "Priority Queue (Min-Heap)",
  category: "Priority Queue",
  icon: "✈️",
  story: "You are an air traffic controller! Planes circle above the runway with varying fuel levels and emergencies. Always land the highest-priority plane (Emergency first, then lowest fuel) before anyone runs out of fuel!",
  checklist: [
    "Priority Queue (min-heap) prioritizing Emergencies, then lowest fuel%",
    "Landing choice checked against heap extractMin()",
    "Live fuel countdown on circling planes (0% fuel causes crash)",
    "New planes arrive & insert into the Priority Queue over time",
    "Animated sky/runway, 3 lives, and final landing report"
  ],
  mount(container, { onComplete }) {
    const { el, randInt } = DSAUtils;

    const canvas = el("canvas", { className: "game-canvas", width: 580, height: 370 });
    const ctx = canvas.getContext("2d");

    const comparePlanes = (a, b) => {
      if (a.emergency !== b.emergency) return a.emergency ? -1 : 1;
      if (a.fuel !== b.fuel) return a.fuel - b.fuel;
      return a.id - b.id;
    };

    let planes = [];
    let nextPlaneId = 1;
    let selectedPlaneId = null;
    let landingAnim = null;
    let lives = 3;
    let score = 0;
    let correctLandings = 0;
    let wrongLandings = 0;
    let fuelCrashes = 0;
    let ended = false;
    let showHeapOrder = false;
    let animFrame = null;
    let tickInterval = null;
    let spawnCounter = 0;
    let statusMsg = "Select the highest-priority plane (Emergency first, else lowest fuel) and click LAND!";
    let statusType = "";

    const heartsEl = el("div", { className: "hearts", text: "❤️❤️❤️" });
    const scoreEl = el("div", { className: "metric-val", text: "0" });
    const landedEl = el("div", { className: "metric-val", text: "0" });
    const statusBanner = el("div", { className: "status-banner", text: statusMsg });
    const pqList = el("div", { className: "pq-list" });

    const btnLand = el("button", { className: "btn btn-success", text: "🛬 LAND SELECTED" });
    const btnPeek = el("button", { className: "btn", text: "Sort Heap Panel: OFF" });
    const btnRestart = el("button", { className: "btn", text: "Restart" });

    function buildHeap() {
      const pq = new MinPriorityQueue(comparePlanes);
      planes.forEach(p => pq.insert(p));
      return pq;
    }

    function spawnPlane(forceEmergency = false) {
      if (planes.length >= 6) return;
      const isEmerg = forceEmergency || Math.random() < 0.22;
      const fuel = isEmerg ? randInt(18, 55) : randInt(25, 95);
      const colors = ["#ef4444", "#fb923c", "#22c55e", "#8b5cf6", "#38bdf8"];
      planes.push({
        id: nextPlaneId++,
        code: `FL-${100 + nextPlaneId}`,
        fuel,
        emergency: isEmerg,
        color: isEmerg ? "#ef4444" : colors[nextPlaneId % colors.length],
        angle: Math.random() * Math.PI * 2,
        orbitRx: randInt(125, 225),
        orbitRy: randInt(55, 105),
        speed: 0.012 + Math.random() * 0.01,
        x: 290,
        y: 140
      });
    }

    function stopLoops() {
      cancelAnimationFrame(animFrame);
      clearInterval(tickInterval);
      tickInterval = null;
    }

    function resetGame() {
      stopLoops();
      planes = [];
      nextPlaneId = 1;
      selectedPlaneId = null;
      landingAnim = null;
      lives = 3;
      score = 0;
      correctLandings = 0;
      wrongLandings = 0;
      fuelCrashes = 0;
      spawnCounter = 0;
      ended = false;
      statusMsg = "Select the plane with Emergency or lowest fuel%, then click LAND!";
      statusType = "";

      spawnPlane(true);
      spawnPlane(false);
      spawnPlane(false);
      spawnPlane(false);

      tickInterval = setInterval(() => {
        if (ended) return;
        spawnCounter++;
        // Drain fuel gently
        const crashed = [];
        planes.forEach(p => {
          p.fuel = Math.max(0, p.fuel - (p.emergency ? 1.1 : 0.8));
          if (p.fuel <= 0) crashed.push(p);
        });
        if (crashed.length > 0) {
          crashed.forEach(cp => {
            planes = planes.filter(p => p.id !== cp.id);
            if (selectedPlaneId === cp.id) selectedPlaneId = null;
            fuelCrashes++;
            lives--;
            statusMsg = `💥 ${cp.code} ran out of fuel and crashed! Lives left: ${Math.max(0, lives)}`;
            statusType = "error";
          });
          if (lives <= 0) {
            finishGame("Game Over! Out of lives.");
            return;
          }
        }
        if (spawnCounter % 7 === 0 && planes.length < 5) {
          spawnPlane(false);
        }
        renderSide();
      }, 1000);

      const animate = () => {
        planes.forEach(p => {
          p.angle += p.speed;
          p.x = 290 + Math.cos(p.angle) * p.orbitRx;
          p.y = 148 + Math.sin(p.angle) * p.orbitRy;
        });
        if (landingAnim) {
          landingAnim.progress += 0.05;
          if (landingAnim.progress >= 1) landingAnim = null;
        }
        drawCanvas();
        if (!ended) animFrame = requestAnimationFrame(animate);
      };
      animFrame = requestAnimationFrame(animate);
      renderSide();
    }

    function finishGame(msg) {
      lives = Math.max(0, lives);
      ended = true;
      stopLoops();
      statusMsg = `${msg} Correct: ${correctLandings} | Wrong: ${wrongLandings} | Fuel Crashes: ${fuelCrashes} | Final Score: ${score}`;
      statusType = lives > 0 ? "success" : "error";
      if (correctLandings >= 5) onComplete("airportrunway");
      drawCanvas();
      renderSide();
    }

    function attemptLand() {
      if (ended || planes.length === 0) return;
      const chosen = planes.find(p => p.id === selectedPlaneId);
      if (!chosen) {
        statusMsg = "Click a plane in the sky or in the list first!";
        statusType = "error";
        renderSide();
        return;
      }
      const pq = buildHeap();
      const topPriority = pq.extractMin();

      if (chosen.id === topPriority.id) {
        planes = planes.filter(p => p.id !== chosen.id);
        selectedPlaneId = null;
        correctLandings++;
        score += chosen.emergency ? 150 : 100;
        landingAnim = { plane: chosen, startX: chosen.x, startY: chosen.y, progress: 0 };
        statusMsg = `✅ Landed ${chosen.code} (${chosen.emergency ? "EMERGENCY" : Math.round(chosen.fuel) + "% fuel"})! +${chosen.emergency ? 150 : 100} pts`;
        statusType = "success";
        if (correctLandings >= 8) {
          finishGame("🏆 Shift Complete! Great Air Traffic Control!");
          return;
        }
        if (planes.length < 3) spawnPlane(false);
      } else {
        planes = planes.filter(p => p.id !== chosen.id);
        selectedPlaneId = null;
        wrongLandings++;
        lives--;
        statusMsg = `💥 Wrong priority! ${topPriority.code} (${topPriority.emergency ? "EMERGENCY!" : Math.round(topPriority.fuel) + "%"}) needed to land first! Crash (-1 life).`;
        statusType = "error";
        if (lives <= 0) {
          finishGame("💀 GAME OVER!");
          return;
        }
        spawnPlane(false);
      }
      renderSide();
    }

    canvas.addEventListener("click", (e) => {
      if (ended) return;
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (canvas.width / rect.width);
      const y = (e.clientY - rect.top) * (canvas.height / rect.height);
      const hit = planes.find(p => Math.hypot(x - p.x, y - p.y) <= 28);
      if (hit) {
        selectedPlaneId = hit.id;
        renderSide();
      }
    });

    btnLand.addEventListener("click", attemptLand);
    btnPeek.addEventListener("click", () => {
      showHeapOrder = !showHeapOrder;
      btnPeek.textContent = `Sort Heap Panel: ${showHeapOrder ? "ON" : "OFF"}`;
      renderSide();
    });
    btnRestart.addEventListener("click", resetGame);

    function drawPlane(x, y, p, isSelected) {
      ctx.save();
      if (isSelected) {
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(x, y, 27, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Fuselage
      ctx.fillStyle = p.color;
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y, 20, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Wing & tail
      ctx.beginPath();
      ctx.moveTo(x - 16, y - 4);
      ctx.lineTo(x - 22, y - 16);
      ctx.lineTo(x - 8, y - 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Label + Fuel bar
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(p.code, x, y - 18);
      if (p.emergency) {
        ctx.fillStyle = "#dc2626";
        ctx.font = "bold 10px sans-serif";
        ctx.fillText("🚨 EMERGENCY", x, y + 26);
      }
      // Fuel bar
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(x - 18, y + 12, 36, 6);
      ctx.fillStyle = p.fuel < 30 ? "#dc2626" : p.fuel < 60 ? "#f59e0b" : "#22c55e";
      ctx.fillRect(x - 18, y + 12, (36 * p.fuel) / 100, 6);
      ctx.strokeRect(x - 18, y + 12, 36, 6);
      ctx.restore();
    }

    function drawCanvas() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, 290);
      sky.addColorStop(0, "#38bdf8");
      sky.addColorStop(1, "#bae6fd");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, canvas.width, 290);

      // Clouds
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      [[120, 60], [320, 45], [470, 80]].forEach(([cx, cy]) => {
        ctx.beginPath();
        ctx.arc(cx, cy, 18, 0, Math.PI * 2);
        ctx.arc(cx + 16, cy - 4, 22, 0, Math.PI * 2);
        ctx.arc(cx + 34, cy + 2, 16, 0, Math.PI * 2);
        ctx.fill();
      });

      // Control Tower
      ctx.fillStyle = "#e2e8f0";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2;
      ctx.fillRect(42, 160, 18, 125);
      ctx.strokeRect(42, 160, 18, 125);
      ctx.fillStyle = "#dc2626";
      ctx.beginPath();
      ctx.moveTo(30, 160);
      ctx.lineTo(51, 136);
      ctx.lineTo(72, 160);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Grass & Runway
      ctx.fillStyle = "#22c55e";
      ctx.fillRect(0, 285, canvas.width, 18);
      ctx.fillStyle = "#334155";
      ctx.fillRect(0, 303, canvas.width, 67);
      ctx.strokeStyle = "#fff";
      ctx.setLineDash([22, 16]);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(15, 336);
      ctx.lineTo(canvas.width - 15, 336);
      ctx.stroke();
      ctx.setLineDash([]);

      // Planes
      planes.forEach(p => drawPlane(p.x, p.y, p, p.id === selectedPlaneId));

      // Landing animation
      if (landingAnim) {
        const lx = landingAnim.startX + (460 - landingAnim.startX) * landingAnim.progress;
        const ly = landingAnim.startY + (332 - landingAnim.startY) * landingAnim.progress;
        drawPlane(lx, ly, landingAnim.plane, false);
      }
    }

    function renderSide() {
      heartsEl.textContent = "❤️".repeat(lives) + "🖤".repeat(Math.max(0, 3 - lives));
      scoreEl.textContent = String(score);
      landedEl.textContent = `${correctLandings}/8`;
      statusBanner.textContent = statusMsg;
      statusBanner.className = "status-banner" + (statusType ? " " + statusType : "");

      pqList.innerHTML = "";
      const items = showHeapOrder ? buildHeap().toSortedArray() : planes.slice();
      items.forEach((p, idx) => {
        const statusLabel = p.emergency ? "Emergency" : p.fuel < 35 ? "Low Fuel" : "Normal";
        pqList.appendChild(
          el("div", {
            className: "pq-row" + (p.emergency ? " emergency" : showHeapOrder && idx === 0 ? " min" : ""),
            style: `cursor:pointer;${p.id === selectedPlaneId ? "outline:3px solid #f97316;" : ""}`,
            onclick: () => { if (!ended) { selectedPlaneId = p.id; renderSide(); } }
          }, [
            el("span", { text: `${showHeapOrder ? (idx + 1) + ". " : ""}${p.code} (${statusLabel})` }),
            el("span", { text: `Fuel ${Math.round(p.fuel)}%` })
          ])
        );
      });
    }

    const boardPanel = el("div", { className: "board-panel" }, [
      el("div", { className: "controls-row", style: "margin-bottom:8px;justify-content:space-between;" }, [
        btnPeek,
        btnRestart
      ]),
      canvas
    ]);

    const sidePanel = el("div", { className: "side-panel" }, [
      el("div", { className: "panel-header-pill", text: "PRIORITY QUEUE (HEAP)" }),
      el("div", { style: "text-align:center;" }, [
        el("div", { className: "metric-label", text: "LIVES" }),
        heartsEl
      ]),
      el("div", { className: "metric-grid" }, [
        el("div", { className: "metric-box" }, [el("div", { className: "metric-label", text: "Score" }), scoreEl]),
        el("div", { className: "metric-box" }, [el("div", { className: "metric-label", text: "Safe Landings" }), landedEl])
      ]),
      statusBanner,
      pqList,
      btnLand
    ]);

    container.appendChild(el("div", { className: "game-layout" }, [boardPanel, sidePanel]));
    resetGame();

    return () => stopLoops();
  }
};
