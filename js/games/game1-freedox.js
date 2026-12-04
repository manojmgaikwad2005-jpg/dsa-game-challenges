/**
 * Game 1: Freedox (Free the Spider) - Stack (DFS and Backtracking)
 */
window.GameRegistry = window.GameRegistry || {};

window.GameRegistry.freedox = {
  id: "freedox",
  number: 1,
  title: "Freedox (Free the Spider)",
  shortTitle: "FREEDOX",
  ds: "Stack (DFS & Backtracking)",
  category: "Stack",
  icon: "🕷️",
  story: "A spider is trapped at entrance (A) of a square maze. Help it reach exit (B) using DFS and a Stack—pushing forward paths and popping dead ends in red.",
  checklist: [
    "Maze stored as a grid with visited & dead-end marking",
    "PUSH when the spider enters a cell with a way forward",
    "POP when the cell is a dead end, then backtrack",
    "Dead ends shown in red and live Stack visible on screen",
    "Final path A → B, total moves & popped count shown when free"
  ],
  mount(container, { onComplete }) {
    const { el } = DSAUtils;
    let gridSize = 7;
    let maze = [];
    let stack = new Stack();
    let visited = new Set();
    let deadEnds = new Set();
    let moves = 0;
    let poppedCount = 0;
    let finished = false;
    let timerId = null;
    let lastOp = "PUSH A (0,0) onto stack";
    let lastOpError = false;

    const canvas = el("canvas", { className: "game-canvas", width: 540, height: 540 });
    const ctx = canvas.getContext("2d");

    const opBanner = el("div", { className: "status-banner", text: lastOp });
    const stackBox = el("div", { className: "stack-box" });
    const movesEl = el("div", { className: "metric-val", text: "0" });
    const poppedEl = el("div", { className: "metric-val", text: "0" });
    const sizeSelect = el("select", { className: "select-inline" }, [
      el("option", { value: "5", text: "5×5 Maze" }),
      el("option", { value: "7", text: "7×7 Maze", selected: "selected" }),
      el("option", { value: "9", text: "9×9 Maze" })
    ]);

    const btnAuto = el("button", { className: "btn btn-primary", text: "▶ Auto DFS" });
    const btnStep = el("button", { className: "btn btn-warn", text: "Step DFS" });
    const btnPush = el("button", { className: "btn btn-success", text: "PUSH Next" });
    const btnPop = el("button", { className: "btn btn-danger", text: "POP Back" });
    const btnNew = el("button", { className: "btn", text: "New Maze" });

    function key(r, c) {
      return `${r},${c}`;
    }

    function generateMaze(n) {
      const cells = Array.from({ length: n }, (_, r) =>
        Array.from({ length: n }, (_, c) => ({
          r, c,
          walls: { top: true, right: true, bottom: true, left: true }
        }))
      );
      const seen = new Set(["0,0"]);
      const genStack = [[0, 0]];
      const dirs = [
        [-1, 0, "top", "bottom"],
        [0, 1, "right", "left"],
        [1, 0, "bottom", "top"],
        [0, -1, "left", "right"]
      ];
      while (genStack.length > 0) {
        const [r, c] = genStack[genStack.length - 1];
        const neighbors = [];
        for (const [dr, dc, w1, w2] of dirs) {
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < n && nc >= 0 && nc < n && !seen.has(key(nr, nc))) {
            neighbors.push([nr, nc, w1, w2]);
          }
        }
        if (neighbors.length === 0) {
          genStack.pop();
        } else {
          const [nr, nc, w1, w2] = neighbors[Math.floor(Math.random() * neighbors.length)];
          cells[r][c].walls[w1] = false;
          cells[nr][nc].walls[w2] = false;
          seen.add(key(nr, nc));
          genStack.push([nr, nc]);
        }
      }
      return cells;
    }

    function getUnvisitedNeighbors(r, c) {
      const cell = maze[r][c];
      const list = [];
      if (!cell.walls.right && c + 1 < gridSize && !visited.has(key(r, c + 1))) list.push([r, c + 1]);
      if (!cell.walls.bottom && r + 1 < gridSize && !visited.has(key(r + 1, c))) list.push([r + 1, c]);
      if (!cell.walls.left && c - 1 >= 0 && !visited.has(key(r, c - 1))) list.push([r, c - 1]);
      if (!cell.walls.top && r - 1 >= 0 && !visited.has(key(r - 1, c))) list.push([r - 1, c]);
      return list;
    }

    function canMoveBetween(r1, c1, r2, c2) {
      if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return false;
      const cell = maze[r1][c1];
      if (r2 === r1 - 1) return !cell.walls.top;
      if (r2 === r1 + 1) return !cell.walls.bottom;
      if (c2 === c1 - 1) return !cell.walls.left;
      if (c2 === c1 + 1) return !cell.walls.right;
      return false;
    }

    function stopAuto() {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
        btnAuto.textContent = "▶ Auto DFS";
      }
    }

    function resetGame() {
      stopAuto();
      gridSize = Number(sizeSelect.value);
      maze = generateMaze(gridSize);
      stack = new Stack();
      visited = new Set(["0,0"]);
      deadEnds = new Set();
      stack.push({ r: 0, c: 0 });
      moves = 0;
      poppedCount = 0;
      finished = false;
      lastOp = "Start at A (0,0) — PUSHED onto stack";
      lastOpError = false;
      render();
    }

    function checkWin() {
      const top = stack.peek();
      if (top && top.r === gridSize - 1 && top.c === gridSize - 1) {
        finished = true;
        stopAuto();
        const pathText = stack.toArray().map(p => `(${p.r},${p.c})`).join(" → ");
        lastOp = `🎉 Spider is FREE! Path length: ${stack.size()} | Moves: ${moves} | Dead ends popped: ${poppedCount}`;
        lastOpError = false;
        onComplete("freedox");
        render();
        setTimeout(() => {
          opBanner.title = pathText;
        }, 0);
        return true;
      }
      return false;
    }

    function pushStep(nr, nc) {
      if (finished) return;
      visited.add(key(nr, nc));
      stack.push({ r: nr, c: nc });
      moves++;
      lastOp = `PUSH (${nr},${nc}) onto stack`;
      lastOpError = false;
      if (!checkWin()) render();
    }

    function popStep() {
      if (finished) return;
      if (stack.size() <= 1) {
        lastOp = "Cannot pop start cell A (0,0)!";
        lastOpError = true;
        render();
        return;
      }
      const popped = stack.pop();
      deadEnds.add(key(popped.r, popped.c));
      poppedCount++;
      moves++;
      lastOp = `POP (${popped.r},${popped.c}): dead end`;
      lastOpError = true;
      render();
    }

    function stepDFS() {
      if (finished) return;
      const top = stack.peek();
      if (!top) return;
      const nexts = getUnvisitedNeighbors(top.r, top.c);
      if (nexts.length > 0) {
        const [nr, nc] = nexts[0];
        pushStep(nr, nc);
      } else {
        popStep();
      }
    }

    btnAuto.addEventListener("click", () => {
      if (finished) resetGame();
      if (timerId) {
        stopAuto();
      } else {
        btnAuto.textContent = "⏸ Pause";
        timerId = setInterval(stepDFS, 280);
      }
    });

    btnStep.addEventListener("click", () => {
      stopAuto();
      stepDFS();
    });

    btnPush.addEventListener("click", () => {
      stopAuto();
      if (finished) return;
      const top = stack.peek();
      const nexts = getUnvisitedNeighbors(top.r, top.c);
      if (nexts.length === 0) {
        lastOp = `No unvisited open neighbor from (${top.r},${top.c}) — dead end! Use POP.`;
        lastOpError = true;
        render();
      } else {
        pushStep(nexts[0][0], nexts[0][1]);
      }
    });

    btnPop.addEventListener("click", () => {
      stopAuto();
      popStep();
    });

    btnNew.addEventListener("click", resetGame);
    sizeSelect.addEventListener("change", resetGame);

    canvas.addEventListener("click", (e) => {
      if (finished) return;
      stopAuto();
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      const x = (e.clientX - rect.left) * scaleX;
      const y = (e.clientY - rect.top) * scaleY;
      const pad = 24;
      const cellPx = (canvas.width - pad * 2) / gridSize;
      const c = Math.floor((x - pad) / cellPx);
      const r = Math.floor((y - pad) / cellPx);
      if (r < 0 || r >= gridSize || c < 0 || c >= gridSize) return;
      const top = stack.peek();
      const stackArr = stack.toArray();
      const prev = stackArr.length >= 2 ? stackArr[stackArr.length - 2] : null;
      if (prev && prev.r === r && prev.c === c) {
        popStep();
      } else if (canMoveBetween(top.r, top.c, r, c) && !visited.has(key(r, c))) {
        pushStep(r, c);
      } else {
        lastOp = `Cell (${r},${c}) is blocked or already visited.`;
        lastOpError = true;
        render();
      }
    });

    function drawSpider(cx, cy, radius) {
      ctx.save();
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2.4;
      for (let i = -1; i <= 1; i += 0.65) {
        const yOff = i * radius * 0.6;
        ctx.beginPath();
        ctx.moveTo(cx - radius * 0.4, cy + yOff * 0.3);
        ctx.lineTo(cx - radius * 1.15, cy + yOff - 4);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx + radius * 0.4, cy + yOff * 0.3);
        ctx.lineTo(cx + radius * 1.15, cy + yOff - 4);
        ctx.stroke();
      }
      ctx.fillStyle = "#111827";
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(cx - radius * 0.2, cy - radius * 0.14, 3, 0, Math.PI * 2);
      ctx.arc(cx + radius * 0.2, cy - radius * 0.14, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function render() {
      const pad = 24;
      const boardPx = canvas.width - pad * 2;
      const cellPx = boardPx / gridSize;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#fef9c3";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Cells fill
      const stackSet = new Set(stack.toArray().map(p => key(p.r, p.c)));
      for (let r = 0; r < gridSize; r++) {
        for (let c = 0; c < gridSize; c++) {
          const x = pad + c * cellPx;
          const y = pad + r * cellPx;
          const k = key(r, c);
          if (deadEnds.has(k)) {
            ctx.fillStyle = "#fecaca";
          } else if (stackSet.has(k)) {
            ctx.fillStyle = finished ? "#bbf7d0" : "#fde68a";
          } else {
            ctx.fillStyle = "#fefce8";
          }
          ctx.fillRect(x, y, cellPx, cellPx);

          if (deadEnds.has(k)) {
            ctx.strokeStyle = "#dc2626";
            ctx.lineWidth = 3;
            const m = cellPx * 0.28;
            ctx.beginPath();
            ctx.moveTo(x + m, y + m);
            ctx.lineTo(x + cellPx - m, y + cellPx - m);
            ctx.moveTo(x + cellPx - m, y + m);
            ctx.lineTo(x + m, y + cellPx - m);
            ctx.stroke();
          }
        }
      }

      // Draw current path line
      const pathArr = stack.toArray();
      if (pathArr.length > 1) {
        ctx.save();
        ctx.strokeStyle = finished ? "#16a34a" : "#ea580c";
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        pathArr.forEach((p, i) => {
          const cx = pad + (p.c + 0.5) * cellPx;
          const cy = pad + (p.r + 0.5) * cellPx;
          if (i === 0) ctx.moveTo(cx, cy);
          else ctx.lineTo(cx, cy);
        });
        ctx.stroke();
        ctx.restore();
      }

      // Maze walls
      ctx.strokeStyle = "#713f12";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      for (let r = 0; r < gridSize; r++) {
        for (let c = 0; c < gridSize; c++) {
          const x = pad + c * cellPx;
          const y = pad + r * cellPx;
          const w = maze[r][c].walls;
          ctx.beginPath();
          if (w.top) { ctx.moveTo(x, y); ctx.lineTo(x + cellPx, y); }
          if (w.right) { ctx.moveTo(x + cellPx, y); ctx.lineTo(x + cellPx, y + cellPx); }
          if (w.bottom) { ctx.moveTo(x, y + cellPx); ctx.lineTo(x + cellPx, y + cellPx); }
          if (w.left) { ctx.moveTo(x, y); ctx.lineTo(x, y + cellPx); }
          ctx.stroke();
        }
      }

      // Start A & Exit B badges
      const drawBadge = (r, c, label, bg) => {
        const cx = pad + (c + 0.5) * cellPx;
        const cy = pad + (r + 0.5) * cellPx;
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.min(18, cellPx * 0.28), 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#0f172a";
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.font = "bold 14px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, cx, cy);
      };
      drawBadge(0, 0, "A", "#dc2626");
      drawBadge(gridSize - 1, gridSize - 1, "B", "#16a34a");

      // Spider at top of stack
      const top = stack.peek();
      if (top) {
        drawSpider(
          pad + (top.c + 0.5) * cellPx,
          pad + (top.r + 0.5) * cellPx,
          Math.min(18, cellPx * 0.28)
        );
      }

      // Side panel updates
      opBanner.textContent = lastOp;
      opBanner.className = "status-banner" + (finished ? " success" : lastOpError ? " error" : "");
      movesEl.textContent = String(moves);
      poppedEl.textContent = String(poppedCount);

      stackBox.innerHTML = "";
      const items = stack.toArray();
      items.forEach((cell, idx) => {
        const isTop = idx === items.length - 1;
        const label = idx === 0 ? `A (${cell.r},${cell.c})` : `(${cell.r},${cell.c})`;
        stackBox.appendChild(
          el("div", { className: "stack-item" + (isTop ? " top" : "") }, [
            el("span", { text: label }),
            el("span", { text: isTop ? "TOP" : `#${idx + 1}` })
          ])
        );
      });
    }

    const boardPanel = el("div", { className: "board-panel" }, [
      el("div", { className: "controls-row", style: "margin-bottom:10px;justify-content:space-between;" }, [
        el("div", { className: "controls-row" }, [btnAuto, btnStep, btnNew]),
        sizeSelect
      ]),
      canvas,
      el("p", {
        style: "margin-top:8px;font-size:0.82rem;color:#475569;font-weight:600;",
        text: "Tip: Click adjacent open cells to move manually, or use Step DFS / Auto DFS."
      })
    ]);

    const sidePanel = el("div", { className: "side-panel" }, [
      el("div", { className: "panel-header-pill", text: "STACK (LIFO)" }),
      opBanner,
      stackBox,
      el("div", { className: "controls-row", style: "justify-content:center;" }, [btnPush, btnPop]),
      el("div", { className: "metric-grid" }, [
        el("div", { className: "metric-box" }, [el("div", { className: "metric-label", text: "Total Moves" }), movesEl]),
        el("div", { className: "metric-box" }, [el("div", { className: "metric-label", text: "Dead Ends Popped" }), poppedEl])
      ])
    ]);

    container.appendChild(el("div", { className: "game-layout" }, [boardPanel, sidePanel]));
    resetGame();

    return () => {
      stopAuto();
    };
  }
};
