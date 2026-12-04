/**
 * Game 5: Cross Me (Bridge Crossing Challenge) - Queue (FIFO) + Stack (LIFO)
 */
window.GameRegistry = window.GameRegistry || {};

window.GameRegistry.crossme = {
  id: "crossme",
  number: 5,
  title: "Cross Me (Bridge Crossing Challenge)",
  shortTitle: "CROSS ME",
  ds: "Queue (FIFO) + Stack (LIFO)",
  category: "Queue",
  icon: "🌉",
  story: "Seven people wait on the left bank to cross a fragile bridge. Normal people reduce bridge health by 5%, while a heavy person reduces it by 50%! Use the Stack to hold the heavy person and maximize your score.",
  checklist: [
    "Queue enqueue and dequeue (FIFO) for waiting people",
    "Stack push and pop (LIFO) for temporary heavy-person storage",
    "Heavy person handled via Push to Stack -> normal crossings -> Pop to Queue",
    "Bridge health updates live (-5% normal, -50% heavy)",
    "Animated crossing, score, and stack-efficiency bonus shown"
  ],
  mount(container, { onComplete }) {
    const { el } = DSAUtils;

    const canvas = el("canvas", { className: "game-canvas", width: 580, height: 240 });
    const ctx = canvas.getContext("2d");

    let queue = new Queue();
    let stack = new Stack();
    let crossed = [];
    let health = 100;
    let score = 0;
    let bonus = 0;
    let heavyHandledViaStack = false;
    let animatingPerson = null;
    let animProgress = 0;
    let animFrame = null;
    let gameEnded = false;
    let statusMsg = "Use Queue & Stack buttons so all 7 people cross safely!";
    let statusType = "";

    const healthBar = el("div", { className: "progress-fill", style: "width:100%;background:#22c55e;" });
    const healthText = el("div", { className: "metric-val", text: "100%" });
    const scoreText = el("div", { className: "metric-val", text: "0" });
    const bonusText = el("div", { className: "metric-val", text: "0" });
    const queueStrip = el("div", { className: "queue-strip" });
    const stackBox = el("div", { className: "stack-box", style: "min-height:110px;max-height:160px;" });
    const statusBanner = el("div", { className: "status-banner", text: statusMsg });

    const btnCross = el("button", { className: "btn btn-success", text: "Cross Bridge" });
    const btnPush = el("button", { className: "btn btn-primary", text: "Push to Stack" });
    const btnPop = el("button", { className: "btn btn-warn", text: "Pop from Stack" });
    const btnRear = el("button", { className: "btn btn-purple", text: "Move to Rear" });
    const btnReset = el("button", { className: "btn", text: "Reset" });

    function initGame() {
      cancelAnimationFrame(animFrame);
      queue = new Queue();
      stack = new Stack();
      crossed = [];
      health = 100;
      score = 0;
      bonus = 0;
      heavyHandledViaStack = false;
      animatingPerson = null;
      gameEnded = false;
      const heavyIdx = 2; // P3 is heavy (or P1..P7 with one heavy)
      for (let i = 1; i <= 7; i++) {
        queue.enqueue({
          id: `P${i}`,
          heavy: i === heavyIdx + 1,
          cost: i === heavyIdx + 1 ? 50 : 5,
          color: i === heavyIdx + 1 ? "#ef4444" : ["#3b82f6", "#8b5cf6", "#ec4899", "#14b8a6", "#f59e0b", "#6366f1"][i % 6]
        });
      }
      statusMsg = "P4 is HEAVY (50%)! Cross normal people first, or Push heavy to Stack for bonus points.";
      statusType = "";
      render();
    }

    function animateCross(person, onDone) {
      animatingPerson = person;
      animProgress = 0;
      const step = () => {
        animProgress += 0.05;
        render();
        if (animProgress < 1) {
          animFrame = requestAnimationFrame(step);
        } else {
          animatingPerson = null;
          onDone();
        }
      };
      animFrame = requestAnimationFrame(step);
    }

    function checkEnd() {
      if (health <= 0) {
        health = 0;
        gameEnded = true;
        statusMsg = "💥 Bridge collapsed (0% health)! Game Over.";
        statusType = "error";
        render();
        return true;
      }
      if (queue.isEmpty() && stack.isEmpty()) {
        gameEnded = true;
        if (heavyHandledViaStack) {
          bonus += 150;
        }
        statusMsg = `🎉 Everyone crossed! Score: ${score} + Bonus: ${bonus} = ${score + bonus} pts!`;
        statusType = "success";
        onComplete("crossme");
        render();
        return true;
      }
      return false;
    }

    btnCross.addEventListener("click", () => {
      if (gameEnded || animatingPerson) return;
      if (queue.isEmpty()) {
        statusMsg = "Queue is empty! Pop anyone waiting in the Stack back into the Queue.";
        statusType = "error";
        render();
        return;
      }
      const person = queue.dequeue();
      if (health - person.cost <= 0 && person.heavy) {
        health = 0;
        animateCross(person, () => checkEnd());
        return;
      }
      animateCross(person, () => {
        health = Math.max(0, health - person.cost);
        crossed.push(person);
        score += 100;
        if (person.heavy && queue.isEmpty() && stack.isEmpty()) {
          bonus += 150;
          statusMsg = `✅ ${person.id} (HEAVY) crossed last safely! +150 Stack Strategy Bonus!`;
        } else {
          statusMsg = `${person.id} crossed (-${person.cost}% bridge health). +100 pts!`;
        }
        statusType = "success";
        if (!checkEnd()) render();
      });
    });

    btnPush.addEventListener("click", () => {
      if (gameEnded || animatingPerson) return;
      if (queue.isEmpty()) {
        statusMsg = "No one in the queue to push!";
        statusType = "error";
        render();
        return;
      }
      const p = queue.dequeue();
      stack.push(p);
      if (p.heavy) {
        heavyHandledViaStack = true;
        bonus += 100;
        statusMsg = `📦 PUSHED ${p.id} (HEAVY) onto Stack! Let normal people cross, then POP & enqueue at rear. (+100 bonus)`;
        statusType = "success";
      } else {
        statusMsg = `PUSHED ${p.id} onto Stack (LIFO).`;
        statusType = "";
      }
      render();
    });

    btnPop.addEventListener("click", () => {
      if (gameEnded || animatingPerson) return;
      if (stack.isEmpty()) {
        statusMsg = "Stack is empty!";
        statusType = "error";
        render();
        return;
      }
      const p = stack.pop();
      queue.enqueue(p);
      statusMsg = `📤 POPPED ${p.id} from Stack and ENQUEUED at rear of Queue.`;
      statusType = "";
      render();
    });

    btnRear.addEventListener("click", () => {
      if (gameEnded || animatingPerson) return;
      if (queue.size() <= 1) {
        statusMsg = "Need at least 2 people in queue to move front to rear.";
        statusType = "";
        render();
        return;
      }
      const p = queue.dequeue();
      queue.enqueue(p);
      statusMsg = `🔄 Moved ${p.id} from front to rear of Queue.`;
      statusType = "";
      render();
    });

    btnReset.addEventListener("click", initGame);

    function drawPerson(x, y, p) {
      ctx.save();
      const r = p.heavy ? 16 : 12;
      ctx.fillStyle = p.color;
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x - r, y - 10, r * 2, 24, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fde68a";
      ctx.beginPath();
      ctx.arc(x, y - 18, p.heavy ? 10 : 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(p.id, x, y + 6);
      if (p.heavy) {
        ctx.fillStyle = "#dc2626";
        ctx.font = "bold 9px sans-serif";
        ctx.fillText("HEAVY", x, y - 32);
      }
      ctx.restore();
    }

    function render() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Sky
      ctx.fillStyle = "#bae6fd";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // River
      ctx.fillStyle = "#0284c7";
      ctx.fillRect(120, 155, 340, 85);

      // Left & Right banks
      ctx.fillStyle = "#16a34a";
      ctx.fillRect(0, 130, 140, 22);
      ctx.fillRect(440, 130, 140, 22);
      ctx.fillStyle = "#78350f";
      ctx.fillRect(0, 152, 140, 88);
      ctx.fillRect(440, 152, 140, 88);

      // Suspension Bridge
      ctx.fillStyle = health > 40 ? "#92400e" : "#dc2626";
      ctx.fillRect(138, 134, 304, 14);
      ctx.strokeStyle = "#451a03";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(140, 102);
      ctx.quadraticCurveTo(290, 132, 440, 102);
      ctx.stroke();
      ctx.fillStyle = "#451a03";
      ctx.fillRect(136, 98, 8, 38);
      ctx.fillRect(436, 98, 8, 38);

      // Queue front person waiting on left bank
      const front = queue.front();
      if (front) drawPerson(100, 114, front);

      // Animated walker
      if (animatingPerson) {
        const ax = 120 + animProgress * 340;
        const ay = 114 - Math.sin(animProgress * Math.PI) * 8;
        drawPerson(ax, ay, animatingPerson);
      }

      // Crossed people on right bank
      crossed.forEach((p, idx) => {
        drawPerson(465 + (idx % 4) * 28, idx < 4 ? 114 : 74, p);
      });

      // Health bar
      healthBar.style.width = `${health}%`;
      healthBar.style.backgroundColor = health > 50 ? "#22c55e" : health > 25 ? "#f59e0b" : "#ef4444";
      healthText.textContent = `${health}%`;
      scoreText.textContent = String(score);
      bonusText.textContent = String(bonus);

      statusBanner.textContent = statusMsg;
      statusBanner.className = "status-banner" + (statusType ? " " + statusType : "");

      // Queue strip
      queueStrip.innerHTML = "";
      const qArr = queue.toArray();
      if (qArr.length === 0) {
        queueStrip.appendChild(el("span", { style: "color:#64748b;font-weight:700;", text: "Queue Empty" }));
      } else {
        qArr.forEach((p, idx) => {
          queueStrip.appendChild(
            el("span", {
              className: "queue-chip" + (p.heavy ? " heavy" : idx === 0 ? " front" : ""),
              text: `${idx === 0 ? "FRONT: " : ""}${p.id} (${p.cost}%)`
            })
          );
        });
      }

      // Stack box
      stackBox.innerHTML = "";
      const sArr = stack.toArray();
      if (sArr.length === 0) {
        stackBox.appendChild(el("div", { style: "color:#94a3b8;font-weight:700;text-align:center;margin:auto;", text: "EMPTY (heavy waits here)" }));
      } else {
        sArr.forEach((p, idx) => {
          const isTop = idx === sArr.length - 1;
          stackBox.appendChild(
            el("div", { className: "stack-item" + (isTop ? " top" : "") }, [
              el("span", { text: `${p.id} (${p.heavy ? "HEAVY 50%" : "Normal 5%"})` }),
              el("span", { text: isTop ? "TOP" : "" })
            ])
          );
        });
      }
    }

    const boardPanel = el("div", { className: "board-panel" }, [
      el("div", { className: "controls-row", style: "margin-bottom:8px;justify-content:space-between;" }, [
        el("div", { style: "flex:1;min-width:200px;" }, [
          el("div", { style: "font-size:0.78rem;font-weight:800;margin-bottom:4px;", text: "BRIDGE HEALTH" }),
          el("div", { className: "progress-track" }, [healthBar])
        ]),
        btnReset
      ]),
      canvas,
      el("div", { style: "font-size:0.8rem;font-weight:800;color:#475569;margin:10px 0 4px;", text: "WAITING QUEUE (FIFO):" }),
      queueStrip
    ]);

    const sidePanel = el("div", { className: "side-panel" }, [
      el("div", { className: "panel-header-pill", text: "STACK (LIFO) & CONTROLS" }),
      el("div", { className: "metric-grid" }, [
        el("div", { className: "metric-box" }, [el("div", { className: "metric-label", text: "Bridge Health" }), healthText]),
        el("div", { className: "metric-box" }, [el("div", { className: "metric-label", text: "Score / Bonus" }), el("div", { className: "metric-val" }, [scoreText, el("span", { style: "font-size:0.8rem;color:#16a34a;", text: " +" }), bonusText])])
      ]),
      statusBanner,
      stackBox,
      el("div", { className: "controls-row", style: "display:grid;grid-template-columns:1fr 1fr;" }, [
        btnCross, btnPush, btnPop, btnRear
      ])
    ]);

    container.appendChild(el("div", { className: "game-layout" }, [boardPanel, sidePanel]));
    initGame();

    return () => cancelAnimationFrame(animFrame);
  }
};
