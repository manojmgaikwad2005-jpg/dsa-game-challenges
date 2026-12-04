/**
 * Game 6: Cyber Escape (Find the Main Server) - Graph (Adjacency List) + Stack + BFS
 */
window.GameRegistry = window.GameRegistry || {};

window.GameRegistry.cyberescape = {
  id: "cyberescape",
  number: 6,
  title: "Cyber Escape (Find the Main Server)",
  shortTitle: "CYBER ESCAPE",
  ds: "Graph + Stack + BFS",
  category: "Graph",
  icon: "🖥️",
  story: "You start at Client 12 in a 18-node company network. Solve a DSA security checkpoint at each connected node to unlock it, track your route on a Navigation Stack, and solve the BFS Shortest-Path Challenge!",
  checklist: [
    "Network map stored as a Graph adjacency list (18 nodes)",
    "Clickable connected nodes open a Security Checkpoint DSA question",
    "Correct answer unlocks & pushes node onto Navigation Stack; Back pops stack",
    "BFS Shortest-Path challenge (plus optional weighted Dijkstra mode)",
    "Live timer, hints, and victory summary with final path & score"
  ],
  mount(container, { onComplete }) {
    const { el, formatTime, shuffle } = DSAUtils;

    const canvas = el("canvas", { className: "game-canvas", width: 580, height: 420 });
    const ctx = canvas.getContext("2d");

    // 18 nodes (Clients, Backup Servers, Main Server)
    const NODE_DEFS = [
      { id: "MAIN", label: "MAIN SERVER", type: "main", x: 290, y: 52 },
      { id: "BKP-A", label: "BKP-A", type: "backup", x: 130, y: 120 },
      { id: "BKP-B", label: "BKP-B", type: "backup", x: 290, y: 125 },
      { id: "BKP-C", label: "BKP-C", type: "backup", x: 455, y: 120 },
      { id: "BKP-D", label: "BKP-D", type: "backup", x: 205, y: 195 },
      { id: "BKP-E", label: "BKP-E", type: "backup", x: 380, y: 195 },
      { id: "C1", label: "C1", type: "client", x: 70, y: 200 },
      { id: "C2", label: "C2", type: "client", x: 145, y: 270 },
      { id: "C3", label: "C3", type: "client", x: 290, y: 265 },
      { id: "C4", label: "C4", type: "client", x: 440, y: 270 },
      { id: "C5", label: "C5", type: "client", x: 515, y: 200 },
      { id: "C6", label: "C6", type: "client", x: 65, y: 315 },
      { id: "C7", label: "C7", type: "client", x: 155, y: 365 },
      { id: "C8", label: "C8", type: "client", x: 245, y: 350 },
      { id: "C9", label: "C9", type: "client", x: 345, y: 350 },
      { id: "C10", label: "C10", type: "client", x: 430, y: 365 },
      { id: "C11", label: "C11", type: "client", x: 515, y: 315 },
      { id: "C12", label: "C12 (START)", type: "client", x: 290, y: 392 }
    ];

    const EDGE_LIST = [
      ["C12", "C8", 2], ["C12", "C9", 4], ["C8", "C7", 3], ["C8", "C3", 2],
      ["C9", "C10", 2], ["C9", "C3", 5], ["C7", "C6", 2], ["C7", "C2", 3],
      ["C10", "C11", 3], ["C10", "C4", 2], ["C6", "C1", 2], ["C11", "C5", 3],
      ["C1", "BKP-A", 4], ["C2", "BKP-A", 3], ["C2", "BKP-D", 2],
      ["C3", "BKP-D", 3], ["C3", "BKP-E", 2], ["C4", "BKP-E", 3], ["C4", "BKP-C", 4],
      ["C5", "BKP-C", 2], ["BKP-A", "MAIN", 5], ["BKP-D", "BKP-B", 2],
      ["BKP-E", "BKP-B", 4], ["BKP-B", "MAIN", 2], ["BKP-C", "MAIN", 6]
    ];

    let graph = new Graph();
    let navStack = new Stack();
    let unlocked = new Set(["C12"]);
    let pendingTarget = null;
    let currentQ = null;
    let hintsLeft = 2;
    let score = 0;
    let seconds = 0;
    let timerId = null;
    let weightedMode = false;
    let reachedMain = false;
    let bfsAnswered = false;
    let statusMsg = "Click a connected neighbor of C12 to unlock & travel!";
    let statusType = "";

    const navStackBox = el("div", { className: "stack-box", style: "min-height:110px;max-height:175px;" });
    const checkpointBox = el("div", { className: "speech-bubble" });
    const statusBanner = el("div", { className: "status-banner", text: statusMsg });
    const scoreEl = el("div", { className: "metric-val", text: "0" });
    const timeEl = el("div", { className: "metric-val", text: "00:00" });

    const btnBack = el("button", { className: "btn btn-warn", text: "← Back (POP)" });
    const btnMode = el("button", { className: "btn", text: "Weights: OFF (BFS)" });
    const btnReset = el("button", { className: "btn", text: "Restart" });

    function buildGraph() {
      graph = new Graph();
      NODE_DEFS.forEach(n => graph.addNode(n.id, n));
      EDGE_LIST.forEach(([u, v, w]) => graph.addEdge(u, v, w));
    }

    function stopTimer() {
      clearInterval(timerId);
      timerId = null;
    }

    function resetGame() {
      stopTimer();
      buildGraph();
      navStack = new Stack();
      navStack.push("C12");
      unlocked = new Set(["C12"]);
      pendingTarget = null;
      currentQ = null;
      hintsLeft = 2;
      score = 0;
      seconds = 0;
      reachedMain = false;
      bfsAnswered = false;
      statusMsg = "You start at C12. Click any glowing connected node to breach its checkpoint!";
      statusType = "";
      timerId = setInterval(() => {
        if (!reachedMain) {
          seconds++;
          timeEl.textContent = formatTime(seconds);
        }
      }, 1000);
      render();
    }

    function openCheckpoint(nodeId) {
      pendingTarget = nodeId;
      currentQ = DSA_QUESTIONS[Math.floor(Math.random() * DSA_QUESTIONS.length)];
      render();
    }

    function answerCheckpoint(optIdx) {
      if (!currentQ || !pendingTarget) return;
      if (optIdx === currentQ.answer) {
        unlocked.add(pendingTarget);
        navStack.push(pendingTarget);
        score += 100;
        const arrived = pendingTarget;
        pendingTarget = null;
        currentQ = null;
        if (arrived === "MAIN") {
          reachedMain = true;
          score += Math.max(50, 300 - seconds * 2);
          statusMsg = "🎉 MAIN SERVER REACHED! Complete the Shortest-Path Challenge below!";
          statusType = "success";
          onComplete("cyberescape");
        } else {
          statusMsg = `🔓 Unlocked ${arrived}! PUSHED onto Navigation Stack.`;
          statusType = "success";
        }
      } else {
        score = Math.max(0, score - 20);
        statusMsg = `🔒 Wrong answer! ${pendingTarget} stays locked. Try again or use a hint.`;
        statusType = "error";
      }
      render();
    }

    btnBack.addEventListener("click", () => {
      if (navStack.size() <= 1 || reachedMain) return;
      const popped = navStack.pop();
      pendingTarget = null;
      currentQ = null;
      statusMsg = `↩ POPPED ${popped}. Returned to ${navStack.peek()}.`;
      statusType = "";
      render();
    });

    btnMode.addEventListener("click", () => {
      weightedMode = !weightedMode;
      btnMode.textContent = weightedMode ? "Weights: ON (Dijkstra)" : "Weights: OFF (BFS)";
      render();
    });

    btnReset.addEventListener("click", resetGame);

    canvas.addEventListener("click", (e) => {
      if (reachedMain) return;
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (canvas.width / rect.width);
      const y = (e.clientY - rect.top) * (canvas.height / rect.height);
      const curr = navStack.peek();
      const neighbors = graph.getNeighbors(curr).map(edge => edge.to);

      const hit = NODE_DEFS.find(n => Math.hypot(x - n.x, y - n.y) <= (n.type === "main" ? 28 : 20));
      if (!hit) return;
      if (hit.id === curr) return;
      if (!neighbors.includes(hit.id)) {
        statusMsg = `${hit.id} is not directly connected to ${curr}! Follow graph edges.`;
        statusType = "error";
        render();
        return;
      }
      if (unlocked.has(hit.id)) {
        navStack.push(hit.id);
        pendingTarget = null;
        currentQ = null;
        if (hit.id === "MAIN") {
          reachedMain = true;
          onComplete("cyberescape");
          statusMsg = "🎉 MAIN SERVER REACHED! Solve the Shortest-Path Challenge!";
          statusType = "success";
        } else {
          statusMsg = `Moved to already-unlocked ${hit.id} (PUSHED).`;
          statusType = "";
        }
        render();
      } else {
        openCheckpoint(hit.id);
      }
    });

    function renderCheckpointPanel() {
      checkpointBox.innerHTML = "";
      if (reachedMain) {
        const bfsPath = graph.bfsShortestPath("C12", "MAIN");
        const dij = graph.dijkstraShortestPath("C12", "MAIN");
        const altPath = ["C12", "C9", "C10", "C4", "C5", "BKP-C", "MAIN"];
        const correctOpt = weightedMode ? dij.path : bfsPath;
        const optA = correctOpt;
        const optB = altPath;

        checkpointBox.appendChild(el("div", { style: "font-weight:900;color:#b91c1c;margin-bottom:6px;", text: "⚡ SHORTEST-PATH CHALLENGE" }));
        checkpointBox.appendChild(
          el("p", {
            style: "font-size:0.84rem;margin-bottom:8px;",
            text: weightedMode
              ? "Which route has the lowest total weight from C12 to MAIN (Dijkstra)?"
              : "Which route has fewer connections from C12 to MAIN (BFS Queue)?"
          })
        );
        if (!bfsAnswered) {
          const choices = shuffle([
            { label: optA.join(" → "), isBest: true },
            { label: optB.join(" → "), isBest: false }
          ]);
          choices.forEach(c => {
            checkpointBox.appendChild(
              el("button", {
                className: "btn btn-primary",
                style: "width:100%;margin-bottom:6px;text-align:left;font-size:0.78rem;",
                text: c.label,
                onclick: () => {
                  bfsAnswered = true;
                  if (c.isBest) {
                    score += 200;
                    statusMsg = `🏆 Correct! Optimal path verified (+200 bonus). Final Score: ${score}`;
                    statusType = "success";
                  } else {
                    statusMsg = `Not the shortest! Optimal path was: ${optA.join(" → ")}`;
                    statusType = "error";
                  }
                  render();
                }
              })
            );
          });
        } else {
          checkpointBox.appendChild(
            el("div", {
              style: "font-size:0.82rem;font-weight:700;color:#166534;",
              text: `Optimal (${weightedMode ? "Dijkstra cost " + dij.cost : "BFS " + (bfsPath.length - 1) + " hops"}): ${optA.join(" → ")}`
            })
          );
        }
        return;
      }

      if (!currentQ || !pendingTarget) {
        checkpointBox.appendChild(el("div", { style: "font-weight:800;font-size:0.85rem;color:#334155;", text: "SECURITY CHECKPOINT" }));
        checkpointBox.appendChild(el("p", { style: "font-size:0.82rem;color:#64748b;margin-top:4px;", text: "Click any highlighted neighboring node on the map to answer its DSA question and unlock it." }));
        return;
      }

      checkpointBox.appendChild(el("div", { style: "font-weight:900;color:#dc2626;font-size:0.82rem;", text: `SECURITY CHECKPOINT → ${pendingTarget}` }));
      checkpointBox.appendChild(el("p", { style: "font-weight:700;font-size:0.9rem;margin:6px 0 8px;", text: currentQ.q }));
      currentQ.options.forEach((opt, idx) => {
        checkpointBox.appendChild(
          el("button", {
            className: "btn btn-primary",
            style: "width:100%;margin-bottom:6px;text-align:left;",
            text: opt,
            onclick: () => answerCheckpoint(idx)
          })
        );
      });
      checkpointBox.appendChild(
        el("button", {
          className: "btn btn-warn",
          style: "width:100%;margin-top:2px;font-size:0.78rem;",
          disabled: hintsLeft <= 0 ? "disabled" : null,
          text: `💡 Use Hint (${hintsLeft} left)`,
          onclick: () => {
            if (hintsLeft <= 0) return;
            hintsLeft--;
            statusMsg = `💡 Hint: ${currentQ.hint}`;
            statusType = "";
            render();
          }
        })
      );
    }

    function render() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const curr = navStack.peek();
      const neighbors = new Set(graph.getNeighbors(curr).map(e => e.to));
      const bfsHighlight = reachedMain ? new Set(
        weightedMode ? graph.dijkstraShortestPath("C12", "MAIN").path : graph.bfsShortestPath("C12", "MAIN").path
      ) : new Set();

      // Edges
      EDGE_LIST.forEach(([u, v, w]) => {
        const nu = NODE_DEFS.find(n => n.id === u);
        const nv = NODE_DEFS.find(n => n.id === v);
        const isNeighborEdge = (u === curr && neighbors.has(v)) || (v === curr && neighbors.has(u));
        const isBestEdge = bfsHighlight.has(u) && bfsHighlight.has(v);
        ctx.strokeStyle = isBestEdge ? "#4ade80" : isNeighborEdge ? "#38bdf8" : "#334155";
        ctx.lineWidth = isBestEdge ? 4 : isNeighborEdge ? 3.5 : 2;
        ctx.beginPath();
        ctx.moveTo(nu.x, nu.y);
        ctx.lineTo(nv.x, nv.y);
        ctx.stroke();

        if (weightedMode) {
          const mx = (nu.x + nv.x) / 2;
          const my = (nu.y + nv.y) / 2;
          ctx.fillStyle = "#1e293b";
          ctx.fillRect(mx - 9, my - 8, 18, 16);
          ctx.fillStyle = "#fde047";
          ctx.font = "bold 10px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(w), mx, my);
        }
      });

      // Nodes
      NODE_DEFS.forEach(n => {
        const isCurr = n.id === curr;
        const isNeigh = neighbors.has(n.id);
        const isUnlocked = unlocked.has(n.id);
        const rad = n.type === "main" ? 26 : n.type === "backup" ? 18 : 15;

        ctx.save();
        if (isNeigh && !reachedMain) {
          ctx.strokeStyle = "#fde047";
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(n.x, n.y, rad + 5, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = isCurr
          ? "#22c55e"
          : n.type === "main"
          ? "#dc2626"
          : isUnlocked
          ? "#3b82f6"
          : n.type === "backup"
          ? "#7c3aed"
          : "#1e293b";
        ctx.strokeStyle = isCurr ? "#fff" : "#94a3b8";
        ctx.lineWidth = isCurr ? 3 : 2;
        ctx.beginPath();
        ctx.arc(n.x, n.y, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#fff";
        ctx.font = `bold ${n.type === "main" ? 9 : 10}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(n.id, n.x, n.y);

        if (isCurr) {
          ctx.fillStyle = "#4ade80";
          ctx.font = "bold 10px sans-serif";
          ctx.fillText("YOU", n.x, n.y - rad - 10);
        }
        ctx.restore();
      });

      scoreEl.textContent = String(score);
      timeEl.textContent = formatTime(seconds);
      statusBanner.textContent = statusMsg;
      statusBanner.className = "status-banner" + (statusType ? " " + statusType : "");
      btnBack.disabled = navStack.size() <= 1 || reachedMain;

      navStackBox.innerHTML = "";
      const sArr = navStack.toArray();
      sArr.forEach((id, idx) => {
        const isTop = idx === sArr.length - 1;
        navStackBox.appendChild(
          el("div", { className: "stack-item" + (isTop ? " top" : "") }, [
            el("span", { text: id }),
            el("span", { text: isTop ? "TOP (YOU)" : `#${idx + 1}` })
          ])
        );
      });

      renderCheckpointPanel();
    }

    const boardPanel = el("div", { className: "board-panel", style: "background:#0f172a;" }, [
      el("div", { className: "controls-row", style: "margin-bottom:8px;justify-content:space-between;" }, [
        el("div", { className: "controls-row" }, [btnBack, btnMode]),
        btnReset
      ]),
      canvas
    ]);

    const sidePanel = el("div", { className: "side-panel" }, [
      el("div", { className: "panel-header-pill", text: "SECURITY & NAV STACK" }),
      el("div", { className: "metric-grid" }, [
        el("div", { className: "metric-box" }, [el("div", { className: "metric-label", text: "Score" }), scoreEl]),
        el("div", { className: "metric-box" }, [el("div", { className: "metric-label", text: "Time" }), timeEl])
      ]),
      statusBanner,
      checkpointBox,
      el("div", { style: "font-size:0.78rem;font-weight:800;color:#475569;", text: "NAVIGATION STACK (top = current):" }),
      navStackBox
    ]);

    container.appendChild(el("div", { className: "game-layout" }, [boardPanel, sidePanel]));
    resetGame();

    return () => stopTimer();
  }
};
