/**
 * Game 8: Ticket Counter (Answer to Sell) - Queue (FIFO) + Array (Question Bank)
 */
window.GameRegistry = window.GameRegistry || {};

window.GameRegistry.ticketcounter = {
  id: "ticketcounter",
  number: 8,
  title: "Ticket Counter (Answer to Sell)",
  shortTitle: "TICKET COUNTER",
  ds: "Queue (FIFO) + Array (Question Bank)",
  category: "Queue",
  icon: "🎟️",
  story: "You run a theatre ticket counter! Customers stand in a FIFO Queue and each asks a DSA question before buying. Answer fast before their anger meter fills up and costs you a life!",
  checklist: [
    "Customer line implemented as a FIFO Queue (enqueue rear, dequeue front)",
    "Question bank stored in an Array with text, options & answer",
    "Correct answer sells a ticket (+score) and dequeues customer",
    "Anger meter rises continuously with time and jumps on wrong answers",
    "Full anger meter removes 1 life and dequeues the angry customer",
    "Win & Game Over screens with tickets sold, lives left & total score"
  ],
  mount(container, { onComplete }) {
    const { el, formatTime, shuffle } = DSAUtils;

    const canvas = el("canvas", { className: "game-canvas", width: 580, height: 270 });
    const ctx = canvas.getContext("2d");

    const TOTAL_CUSTOMERS = 10;
    let queue = new Queue();
    let questionBank = DSA_QUESTIONS.slice();
    let currentQ = null;
    let lives = 3;
    let score = 0;
    let sold = 0;
    let seconds = 0;
    let tickInterval = null;
    let secInterval = null;
    let ended = false;
    let statusMsg = "Answer the front customer's DSA question before their anger hits 100%!";
    let statusType = "";

    const heartsEl = el("div", { className: "hearts", text: "❤️❤️❤️" });
    const scoreEl = el("div", { className: "metric-val", text: "0" });
    const soldEl = el("div", { className: "metric-val", text: "0/10" });
    const timeEl = el("div", { className: "metric-val", text: "00:00" });
    const bubbleEl = el("div", { className: "speech-bubble" });
    const angerFill = el("div", { className: "progress-fill", style: "width:0%;background:#22c55e;" });
    const statusBanner = el("div", { className: "status-banner", text: statusMsg });
    const btnRestart = el("button", { className: "btn", text: "Restart Shift" });

    function stopTimers() {
      clearInterval(tickInterval);
      clearInterval(secInterval);
      tickInterval = null;
      secInterval = null;
    }

    function pickNextQuestion() {
      const idx = Math.floor(Math.random() * questionBank.length);
      currentQ = questionBank[idx];
    }

    function resetGame() {
      stopTimers();
      queue = new Queue();
      const colors = ["#38bdf8", "#a78bfa", "#f472b6", "#34d399", "#fbbf24"];
      for (let i = 1; i <= TOTAL_CUSTOMERS; i++) {
        queue.enqueue({
          id: i,
          name: `Cust #${i}`,
          anger: 0,
          shirt: colors[i % colors.length]
        });
      }
      lives = 3;
      score = 0;
      sold = 0;
      seconds = 0;
      ended = false;
      statusMsg = "Front customer is waiting! Answer correctly to sell a ticket.";
      statusType = "";
      pickNextQuestion();

      tickInterval = setInterval(() => {
        if (ended) return;
        const front = queue.front();
        if (!front) return;
        front.anger = Math.min(100, front.anger + 1.4);
        if (front.anger >= 100) {
          // Customer leaves angry -> dequeue & lose 1 life
          const left = queue.dequeue();
          lives--;
          statusMsg = `😡 ${left.name} got too angry and left! Lost 1 life (${lives} left).`;
          statusType = "error";
          checkEndOrNext();
        } else {
          renderAngerAndCanvas();
        }
      }, 150);

      secInterval = setInterval(() => {
        if (!ended) {
          seconds++;
          timeEl.textContent = formatTime(seconds);
        }
      }, 1000);

      render();
    }

    function checkEndOrNext() {
      if (lives <= 0) {
        lives = 0;
        ended = true;
        stopTimers();
        statusMsg = `💀 GAME OVER! Sold ${sold}/${TOTAL_CUSTOMERS} tickets | Score: ${score}`;
        statusType = "error";
        render();
        return;
      }
      if (queue.isEmpty()) {
        ended = true;
        stopTimers();
        score += lives * 50;
        statusMsg = `🎉 SHIFT COMPLETE! Sold ${sold}/${TOTAL_CUSTOMERS} tickets | Lives left: ${lives} | Total Score: ${score}`;
        statusType = "success";
        onComplete("ticketcounter");
        render();
        return;
      }
      pickNextQuestion();
      render();
    }

    function submitAnswer(idx) {
      if (ended || queue.isEmpty()) return;
      const front = queue.front();
      if (idx === currentQ.answer) {
        const speedBonus = Math.max(10, Math.round((100 - front.anger) * 0.5));
        score += 50 + speedBonus;
        sold++;
        queue.dequeue();
        statusMsg = `🎟️ Ticket sold to ${front.name}! (+${50 + speedBonus} pts) — DEQUEUED.`;
        statusType = "success";
        checkEndOrNext();
      } else {
        front.anger = Math.min(100, front.anger + 26);
        statusMsg = `❌ Wrong answer! ${front.name}'s anger jumped to ${Math.round(front.anger)}%!`;
        statusType = "error";
        if (front.anger >= 100) {
          const left = queue.dequeue();
          lives--;
          statusMsg = `😡 ${left.name} left angry! Lost 1 life.`;
          checkEndOrNext();
        } else {
          render();
        }
      }
    }

    btnRestart.addEventListener("click", resetGame);

    function renderAngerAndCanvas() {
      const front = queue.front();
      const anger = front ? front.anger : 0;
      angerFill.style.width = `${anger}%`;
      angerFill.style.backgroundColor = anger < 50 ? "#22c55e" : anger < 80 ? "#f59e0b" : "#dc2626";
      drawCanvas();
    }

    function drawCanvas() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Theatre floor & wall
      ctx.fillStyle = "#fef3c7";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#991b1b";
      ctx.fillRect(0, 0, 175, canvas.height);

      // Ticket booth
      ctx.fillStyle = "#facc15";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3;
      ctx.fillRect(20, 38, 130, 145);
      ctx.strokeRect(20, 38, 130, 145);
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 14px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("TICKETS", 85, 62);

      // Seller
      ctx.fillStyle = "#3b82f6";
      ctx.fillRect(65, 118, 40, 42);
      ctx.fillStyle = "#fed7aa";
      ctx.beginPath();
      ctx.arc(85, 102, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.font = "bold 11px sans-serif";
      ctx.fillText("YOU (SELLER)", 85, 205);

      // Floor queue track
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(175, 212, 405, 58);

      // Draw customers in queue (FRONT at left near counter)
      const list = queue.toArray();
      list.slice(0, 6).forEach((cust, idx) => {
        const cx = 225 + idx * 62;
        const cy = 175;
        // Anger bar above each customer
        ctx.fillStyle = "#e2e8f0";
        ctx.fillRect(cx - 20, cy - 52, 40, 8);
        ctx.fillStyle = cust.anger < 50 ? "#22c55e" : cust.anger < 80 ? "#f59e0b" : "#dc2626";
        ctx.fillRect(cx - 20, cy - 52, (40 * cust.anger) / 100, 8);
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(cx - 20, cy - 52, 40, 8);

        // Person
        ctx.fillStyle = cust.shirt;
        ctx.beginPath();
        ctx.roundRect(cx - 14, cy - 12, 28, 36, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = cust.anger > 75 ? "#fca5a5" : "#fed7aa";
        ctx.beginPath();
        ctx.arc(cx, cy - 24, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#0f172a";
        ctx.font = "bold 10px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(idx === 0 ? "FRONT" : `#${cust.id}`, cx, cy + 38);
      });

      if (list.length > 6) {
        ctx.fillStyle = "#475569";
        ctx.font = "bold 12px sans-serif";
        ctx.fillText(`+${list.length - 6} more`, 545, 165);
      }
    }

    function render() {
      heartsEl.textContent = "❤️".repeat(lives) + "🖤".repeat(Math.max(0, 3 - lives));
      scoreEl.textContent = String(score);
      soldEl.textContent = `${sold}/${TOTAL_CUSTOMERS}`;
      timeEl.textContent = formatTime(seconds);
      statusBanner.textContent = statusMsg;
      statusBanner.className = "status-banner" + (statusType ? " " + statusType : "");

      bubbleEl.innerHTML = "";
      if (ended) {
        bubbleEl.appendChild(
          el("div", { style: "text-align:center;font-weight:800;" }, [
            el("div", { style: "font-size:1.1rem;margin-bottom:6px;", text: lives > 0 ? "🎉 All Customers Served!" : "💀 Shift Ended (0 Lives)" }),
            el("div", { style: "font-size:0.9rem;color:#475569;", text: `Tickets Sold: ${sold} | Lives Left: ${lives} | Score: ${score}` })
          ])
        );
      } else if (currentQ && !queue.isEmpty()) {
        const front = queue.front();
        bubbleEl.appendChild(el("div", { style: "font-size:0.78rem;font-weight:800;color:#2563eb;", text: `${front.name} asks:` }));
        bubbleEl.appendChild(el("div", { style: "font-size:1rem;font-weight:800;margin:4px 0 10px;", text: currentQ.q }));
        const btns = el("div", { className: "controls-row" });
        currentQ.options.forEach((opt, i) => {
          btns.appendChild(
            el("button", {
              className: "btn btn-primary",
              style: "flex:1;min-width:120px;",
              text: opt,
              onclick: () => submitAnswer(i)
            })
          );
        });
        bubbleEl.appendChild(btns);
      }

      renderAngerAndCanvas();
    }

    const boardPanel = el("div", { className: "board-panel" }, [
      bubbleEl,
      el("div", { style: "margin-bottom:8px;" }, [
        el("div", { style: "font-size:0.76rem;font-weight:800;margin-bottom:3px;", text: "FRONT CUSTOMER ANGER METER" }),
        el("div", { className: "progress-track" }, [angerFill])
      ]),
      canvas
    ]);

    const sidePanel = el("div", { className: "side-panel" }, [
      el("div", { className: "panel-header-pill", text: "COUNTER STATS" }),
      el("div", { style: "text-align:center;" }, [
        el("div", { className: "metric-label", text: "LIVES" }),
        heartsEl
      ]),
      el("div", { className: "metric-grid" }, [
        el("div", { className: "metric-box" }, [el("div", { className: "metric-label", text: "Score" }), scoreEl]),
        el("div", { className: "metric-box" }, [el("div", { className: "metric-label", text: "Sold" }), soldEl]),
        el("div", { className: "metric-box" }, [el("div", { className: "metric-label", text: "Time" }), timeEl]),
        el("div", { className: "metric-box" }, [el("div", { className: "metric-label", text: "Queue Size" }), el("div", { className: "metric-val", text: "FIFO" })])
      ]),
      statusBanner,
      btnRestart
    ]);

    container.appendChild(el("div", { className: "game-layout" }, [boardPanel, sidePanel]));
    resetGame();

    return () => stopTimers();
  }
};
