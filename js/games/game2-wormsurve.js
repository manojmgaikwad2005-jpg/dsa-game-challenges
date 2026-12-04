/**
 * Game 2: Wormsurve (Worm Survival) - Queue (FIFO)
 */
window.GameRegistry = window.GameRegistry || {};

window.GameRegistry.wormsurve = {
  id: "wormsurve",
  number: 2,
  title: "Wormsurve (Worm Survival)",
  shortTitle: "WORMSURVE",
  ds: "Queue (FIFO)",
  category: "Queue",
  icon: "🐛",
  story: "A worm lives in a square arena filled with food balls. Every ball makes it longer, but walls keep spawning. Hitting a wall dequeues the oldest segment!",
  checklist: [
    "Worm body stored as a Queue (front = oldest tail, rear = head)",
    "Enqueue new head on move; dequeue oldest when no ball eaten",
    "Wall hit removes oldest segment (FIFO dequeue)",
    "New wall spawns after each ball eaten",
    "Survival timer & Game Over screen with total time"
  ],
  mount(container, { onComplete }) {
    const { el, formatTime, randInt } = DSAUtils;
    const GRID = 14;
    let bodyQueue = new Queue();
    let walls = new Set();
    let balls = [];
    let dir = { r: 0, c: 1 };
    let nextDir = { r: 0, c: 1 };
    let ballsEaten = 0;
    let seconds = 0;
    let running = false;
    let gameOver = false;
    let moveInterval = null;
    let secInterval = null;
    let statusMsg = "Press Arrow Keys / WASD or Start!";
    let statusErr = false;

    const canvas = el("canvas", { className: "game-canvas", width: 504, height: 504 });
    const ctx = canvas.getContext("2d");

    const timerBox = el("div", {
      style: "background:#0f172a;color:#fde047;font-family:monospace;font-size:1.7rem;font-weight:900;text-align:center;padding:8px;border-radius:10px;border:2px solid #0f172a;",
      text: "00:00"
    });
    const ballsEl = el("div", { className: "metric-val", text: "0" });
    const lengthEl = el("div", { className: "metric-val", text: "3" });
    const statusBanner = el("div", { className: "status-banner", text: statusMsg });
    const queueStrip = el("div", { className: "queue-strip" });

    const btnToggle = el("button", { className: "btn btn-primary", text: "▶ Start" });
    const btnRestart = el("button", { className: "btn", text: "Restart" });

    function key(r, c) { return `${r},${c}`; }

    function occupiedSet() {
      const s = new Set(walls);
      for (const seg of bodyQueue.toArray()) s.add(key(seg.r, seg.c));
      for (const b of balls) s.add(key(b.r, b.c));
      return s;
    }

    function spawnFreeCell(avoidHead = true) {
      const occ = occupiedSet();
      const head = bodyQueue.rear();
      for (let tries = 0; tries < 200; tries++) {
        const r = randInt(0, GRID - 1);
        const c = randInt(0, GRID - 1);
        if (occ.has(key(r, c))) continue;
        if (avoidHead && head && Math.abs(r - head.r) + Math.abs(c - head.c) <= 2) continue;
        return { r, c };
      }
      for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID; c++) {
          if (!occ.has(key(r, c))) return { r, c };
        }
      }
      return null;
    }

    function stopLoops() {
      clearInterval(moveInterval);
      clearInterval(secInterval);
      moveInterval = null;
      secInterval = null;
      running = false;
      btnToggle.textContent = "▶ Start";
    }

    function startLoops() {
      if (gameOver || running) return;
      running = true;
      btnToggle.textContent = "⏸ Pause";
      moveInterval = setInterval(tick, 210);
      secInterval = setInterval(() => {
        seconds++;
        timerBox.textContent = formatTime(seconds);
      }, 1000);
    }

    function resetGame() {
      stopLoops();
      bodyQueue = new Queue();
      bodyQueue.enqueue({ r: 7, c: 3 });
      bodyQueue.enqueue({ r: 7, c: 4 });
      bodyQueue.enqueue({ r: 7, c: 5 }); // rear = head
      dir = { r: 0, c: 1 };
      nextDir = { r: 0, c: 1 };
      walls = new Set(["2,3", "2,4", "10,9", "10,10"]);
      balls = [];
      for (let i = 0; i < 3; i++) {
        const cell = spawnFreeCell(true);
        if (cell) balls.push(cell);
      }
      ballsEaten = 0;
      seconds = 0;
      gameOver = false;
      statusMsg = "Use Arrow Keys / WASD or D-Pad to move!";
      statusErr = false;
      timerBox.textContent = "00:00";
      render();
    }

    function handleWallHit(reason) {
      const removed = bodyQueue.dequeue();
      statusMsg = `${reason} DEQUEUED oldest (${removed ? removed.r + "," + removed.c : ""})!`;
      statusErr = true;
      if (bodyQueue.isEmpty()) {
        gameOver = true;
        stopLoops();
        statusMsg = `💀 GAME OVER! Survived ${formatTime(seconds)} | Balls eaten: ${ballsEaten}`;
        if (ballsEaten >= 3) onComplete("wormsurve");
      }
      render();
    }

    function tick() {
      if (gameOver) return;
      dir = nextDir;
      const head = bodyQueue.rear();
      if (!head) return;

      const nr = head.r + dir.r;
      const nc = head.c + dir.c;

      // Boundary or wall collision => lose oldest segment (dequeue FIFO)
      if (nr < 0 || nr >= GRID || nc < 0 || nc >= GRID || walls.has(key(nr, nc))) {
        handleWallHit("Wall hit!");
        return;
      }

      // Check self collision (optional gentle shrink)
      const bodyArr = bodyQueue.toArray();
      if (bodyArr.slice(1).some(s => s.r === nr && s.c === nc)) {
        handleWallHit("Self hit!");
        return;
      }

      // Enqueue new head
      bodyQueue.enqueue({ r: nr, c: nc });

      const ballIdx = balls.findIndex(b => b.r === nr && b.c === nc);
      if (ballIdx !== -1) {
        // Ate a ball -> do NOT dequeue (grows by 1)
        balls.splice(ballIdx, 1);
        ballsEaten++;
        const nextBall = spawnFreeCell(true);
        if (nextBall) balls.push(nextBall);
        const newWall = spawnFreeCell(true);
        if (newWall) walls.add(key(newWall.r, newWall.c));
        statusMsg = `🍒 Ate ball! Enqueued head, skipped dequeue (Length: ${bodyQueue.size()}) + new wall!`;
        statusErr = false;
        if (ballsEaten >= 3) onComplete("wormsurve");
      } else {
        // Normal move -> dequeue oldest
        bodyQueue.dequeue();
        statusMsg = `Moved: ENQUEUE (${nr},${nc}), DEQUEUE oldest`;
        statusErr = false;
      }
      render();
    }

    function setDirection(dr, dc) {
      if (gameOver) return;
      if (dir.r + dr === 0 && dir.c + dc === 0 && bodyQueue.size() > 1) return;
      nextDir = { r: dr, c: dc };
      if (!running) startLoops();
    }

    function onKeyDown(e) {
      const k = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"].includes(k)) {
        e.preventDefault();
      }
      if (k === "arrowup" || k === "w") setDirection(-1, 0);
      else if (k === "arrowdown" || k === "s") setDirection(1, 0);
      else if (k === "arrowleft" || k === "a") setDirection(0, -1);
      else if (k === "arrowright" || k === "d") setDirection(0, 1);
    }

    window.addEventListener("keydown", onKeyDown);

    btnToggle.addEventListener("click", () => {
      if (gameOver) resetGame();
      else if (running) stopLoops();
      else startLoops();
    });
    btnRestart.addEventListener("click", resetGame);

    function render() {
      const cellPx = canvas.width / GRID;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Checkerboard green arena
      for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? "#86efac" : "#4ade80";
          ctx.fillRect(c * cellPx, r * cellPx, cellPx, cellPx);
        }
      }

      // Walls
      for (const wk of walls) {
        const [wr, wc] = wk.split(",").map(Number);
        const x = wc * cellPx + 2;
        const y = wr * cellPx + 2;
        ctx.fillStyle = "#9a3412";
        ctx.fillRect(x, y, cellPx - 4, cellPx - 4);
        ctx.strokeStyle = "#431407";
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, cellPx - 4, cellPx - 4);
      }

      // Food balls
      for (const b of balls) {
        const cx = (b.c + 0.5) * cellPx;
        const cy = (b.r + 0.5) * cellPx;
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.arc(cx, cy, cellPx * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2;
        ctx.stroke();
        // stem
        ctx.strokeStyle = "#166534";
        ctx.beginPath();
        ctx.moveTo(cx, cy - cellPx * 0.3);
        ctx.lineTo(cx + 4, cy - cellPx * 0.45);
        ctx.stroke();
      }

      // Worm segments from Queue (front -> rear)
      const segs = bodyQueue.toArray();
      segs.forEach((seg, idx) => {
        const isHead = idx === segs.length - 1;
        const cx = (seg.c + 0.5) * cellPx;
        const cy = (seg.r + 0.5) * cellPx;
        ctx.fillStyle = isHead ? "#f97316" : idx === 0 ? "#fde047" : "#fb923c";
        ctx.beginPath();
        ctx.arc(cx, cy, cellPx * (isHead ? 0.43 : 0.38), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2.2;
        ctx.stroke();

        if (isHead) {
          ctx.fillStyle = "#fff";
          ctx.beginPath();
          ctx.arc(cx + dir.c * 4 - dir.r * 5, cy + dir.r * 4 - dir.c * 5, 3.5, 0, Math.PI * 2);
          ctx.arc(cx + dir.c * 4 + dir.r * 5, cy + dir.r * 4 + dir.c * 5, 3.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#0f172a";
          ctx.beginPath();
          ctx.arc(cx + dir.c * 5 - dir.r * 5, cy + dir.r * 5 - dir.c * 5, 1.8, 0, Math.PI * 2);
          ctx.arc(cx + dir.c * 5 + dir.r * 5, cy + dir.r * 5 + dir.c * 5, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      ballsEl.textContent = String(ballsEaten);
      lengthEl.textContent = String(segs.length);
      statusBanner.textContent = statusMsg;
      statusBanner.className = "status-banner" + (gameOver || statusErr ? " error" : "");

      queueStrip.innerHTML = "";
      if (segs.length === 0) {
        queueStrip.appendChild(el("span", { style: "color:#64748b;font-weight:700;", text: "EMPTY (0 segments)" }));
      } else {
        segs.forEach((s, idx) => {
          const isFront = idx === 0;
          const isRear = idx === segs.length - 1;
          queueStrip.appendChild(
            el("span", {
              className: "queue-chip" + (isFront ? " front" : ""),
              text: `${isFront ? "FRONT " : isRear ? "HEAD " : ""}(${s.r},${s.c})`
            })
          );
        });
      }
    }

    const dpad = el("div", { className: "dpad" }, [
      el("div"),
      el("button", { text: "▲", onclick: () => setDirection(-1, 0) }),
      el("div"),
      el("button", { text: "◀", onclick: () => setDirection(0, -1) }),
      el("button", { text: "▼", onclick: () => setDirection(1, 0) }),
      el("button", { text: "▶", onclick: () => setDirection(0, 1) })
    ]);

    const boardPanel = el("div", { className: "board-panel" }, [
      el("div", { className: "controls-row", style: "margin-bottom:10px;" }, [btnToggle, btnRestart]),
      canvas
    ]);

    const sidePanel = el("div", { className: "side-panel" }, [
      el("div", { className: "panel-header-pill", text: "STATUS & BODY QUEUE" }),
      timerBox,
      el("div", { className: "metric-grid" }, [
        el("div", { className: "metric-box" }, [el("div", { className: "metric-label", text: "Balls Eaten" }), ballsEl]),
        el("div", { className: "metric-box" }, [el("div", { className: "metric-label", text: "Worm Length" }), lengthEl])
      ]),
      statusBanner,
      el("div", { style: "font-size:0.78rem;font-weight:800;color:#475569;", text: "BODY QUEUE (front → rear):" }),
      queueStrip,
      el("div", {
        style: "background:#dc2626;color:#fff;font-weight:800;font-size:0.8rem;text-align:center;padding:6px;border-radius:8px;border:2px solid #0f172a;",
        text: "Wall hit = lose oldest (DEQUEUE)"
      }),
      dpad
    ]);

    container.appendChild(el("div", { className: "game-layout" }, [boardPanel, sidePanel]));
    resetGame();

    return () => {
      stopLoops();
      window.removeEventListener("keydown", onKeyDown);
    };
  }
};
