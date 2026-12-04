/**
 * Game 7: Toll Master (The Smart Toll Puzzle) - Queue + Stack (Undo) + Greedy
 */
window.GameRegistry = window.GameRegistry || {};

window.GameRegistry.tollmaster = {
  id: "tollmaster",
  number: 7,
  title: "Toll Master (The Smart Toll Puzzle)",
  shortTitle: "TOLL MASTER",
  ds: "Queue + Stack (Undo) + Greedy",
  category: "Queue",
  icon: "🚗",
  story: "Vehicles arrive at a 2-unit toll gate. Small cars need 1 pass (1 unit). Long buses/trucks need 2 passes (2 units each: pass 1 moves to Waiting Area, pass 2 exits). Clear all vehicles in minimum rounds!",
  checklist: [
    "Queue of waiting vehicles with type & remaining passes",
    "Gate capacity = 2 units (accepts only valid combinations)",
    "Long vehicles take 2 passes with a Waiting Area after pass 1",
    "Undo Stack saves every round snapshot for instant Undo",
    "Levels 1–3 including Level 3 strict FIFO & waiting space limit",
    "Round counter compared against optimal minimum rounds"
  ],
  mount(container, { onComplete }) {
    const { el } = DSAUtils;

    let level = 2; // 1 = Basic, 2 = Strategy, 3 = Strict FIFO
    let waitingQueue = [];
    let waitingArea = [];
    let exited = [];
    let selectedIds = new Set();
    let undoStack = new Stack();
    let round = 0;
    let bestRounds = 6;
    let won = false;
    let statusMsg = "Select 1–2 small cars OR 1 long vehicle, then click GO!";
    let statusType = "";

    const levelSelect = el("select", { className: "select-inline" }, [
      el("option", { value: "1", text: "Level 1: Basic (Free Select)" }),
      el("option", { value: "2", text: "Level 2: Strategy (Min Rounds)", selected: "selected" }),
      el("option", { value: "3", text: "Level 3: Advanced (Strict FIFO + Limit 1 Wait)" })
    ]);

    const btnGo = el("button", { className: "btn btn-success", text: "GO! (Clear Round)" });
    const btnUndo = el("button", { className: "btn btn-warn", text: "↩ Undo (POP)" });
    const btnReset = el("button", { className: "btn", text: "Reset" });
    const btnRand = el("button", { className: "btn btn-primary", text: "New Traffic" });

    const roundEl = el("div", { className: "metric-val", text: "0" });
    const bestEl = el("div", { className: "metric-val", text: "6" });
    const capEl = el("div", { className: "status-banner", text: "Selected: 0 / 2 units" });
    const statusBanner = el("div", { className: "status-banner", text: statusMsg });
    const undoBox = el("div", { className: "stack-box", style: "min-height:100px;max-height:170px;" });

    const waitingAreaEl = el("div", { className: "queue-strip", style: "background:#dcfce7;min-height:68px;" });
    const queueAreaEl = el("div", { className: "queue-strip", style: "background:#dbeafe;min-height:78px;" });
    const exitAreaEl = el("div", { className: "queue-strip", style: "background:#f1f5f9;min-height:52px;" });

    function computeBestRounds(vehicles, lvl) {
      if (lvl !== 3) {
        const S = vehicles.filter(v => v.type === "S").length;
        const L = vehicles.filter(v => v.type === "L").length;
        return Math.ceil(S / 2) + 2 * L;
      }
      // Strict FIFO DP / greedy simulation for adjacent small pairs in queue + waiting area
      let rounds = 0;
      let i = 0;
      let longCount = 0;
      while (i < vehicles.length) {
        if (vehicles[i].type === "L") {
          longCount++;
          i++;
        } else if (i + 1 < vehicles.length && vehicles[i + 1].type === "S") {
          rounds++;
          i += 2;
        } else {
          rounds++;
          i += 1;
        }
      }
      return rounds + longCount * 2;
    }

    function createPresetTraffic() {
      // Verified PDF example: S#1, L#2, S#3, L#4, S#5, S#6 (Best = 6 free, 7 FIFO)
      return [
        { id: "S#1", type: "S", units: 1, passesLeft: 1 },
        { id: "L#2", type: "L", units: 2, passesLeft: 2 },
        { id: "S#3", type: "S", units: 1, passesLeft: 1 },
        { id: "L#4", type: "L", units: 2, passesLeft: 2 },
        { id: "S#5", type: "S", units: 1, passesLeft: 1 },
        { id: "S#6", type: "S", units: 1, passesLeft: 1 }
      ];
    }

    function createRandomTraffic() {
      const len = 6;
      const list = [];
      for (let i = 1; i <= len; i++) {
        const isLong = Math.random() < 0.35;
        list.push({
          id: `${isLong ? "L" : "S"}#${i}`,
          type: isLong ? "L" : "S",
          units: isLong ? 2 : 1,
          passesLeft: isLong ? 2 : 1
        });
      }
      return list;
    }

    function loadTraffic(list) {
      level = Number(levelSelect.value);
      waitingQueue = list.map(v => ({ ...v }));
      waitingArea = [];
      exited = [];
      selectedIds.clear();
      undoStack = new Stack();
      round = 0;
      won = false;
      bestRounds = computeBestRounds(waitingQueue, level);
      statusMsg = level === 3
        ? "Level 3 (Strict FIFO): Pick from the front of the queue or Waiting Area (Waiting limit: 1)."
        : "Select up to 2 gate units (2 Small or 1 Long) and click GO!";
      statusType = "";
      render();
    }

    function allVehicles() {
      return [...waitingQueue, ...waitingArea];
    }

    function selectedVehicles() {
      return allVehicles().filter(v => selectedIds.has(v.id));
    }

    function isValidSelection(sel) {
      if (sel.length === 0) return { ok: false, reason: "Select at least 1 vehicle." };
      const totalUnits = sel.reduce((sum, v) => sum + v.units, 0);
      if (totalUnits > 2) return { ok: false, reason: "Gate capacity is 2 units max! (Invalid: 1 Small + 1 Long or 2 Long)" };
      if (sel.length === 2 && sel.some(v => v.type === "L")) {
        return { ok: false, reason: "Invalid combination: Long vehicle uses all 2 units alone." };
      }
      if (level === 3) {
        // Strict FIFO: must come from Waiting Area OR front of waitingQueue (adjacent if 2 small)
        const qSel = sel.filter(v => waitingQueue.some(q => q.id === v.id));
        const wSel = sel.filter(v => waitingArea.some(w => w.id === v.id));
        if (qSel.length > 0 && wSel.length > 0) {
          return { ok: false, reason: "Strict FIFO: Cannot mix queue front and waiting area in same round." };
        }
        if (qSel.length === 1 && waitingQueue[0].id !== qSel[0].id) {
          return { ok: false, reason: `Strict FIFO: Only front vehicle (${waitingQueue[0].id}) can be chosen.` };
        }
        if (qSel.length === 2) {
          const ids = [waitingQueue[0]?.id, waitingQueue[1]?.id];
          if (!qSel.every(v => ids.includes(v.id))) {
            return { ok: false, reason: "Strict FIFO: Two small cars pass together only if both are at the front!" };
          }
        }
        // Waiting area limit of 1 in Level 3 when moving a long vehicle's 1st pass
        if (qSel.length === 1 && qSel[0].type === "L" && waitingArea.length >= 1) {
          return { ok: false, reason: "Waiting Area full (Level 3 limit: 1)! Give the waiting long vehicle its 2nd pass first." };
        }
      }
      return { ok: true };
    }

    function toggleSelect(v) {
      if (won) return;
      if (selectedIds.has(v.id)) {
        selectedIds.delete(v.id);
      } else {
        selectedIds.add(v.id);
      }
      render();
    }

    function executeRound() {
      if (won) return;
      const sel = selectedVehicles();
      const check = isValidSelection(sel);
      if (!check.ok) {
        statusMsg = `⛔ ${check.reason}`;
        statusType = "error";
        render();
        return;
      }

      // Push snapshot to Undo Stack
      undoStack.push({
        round,
        waitingQueue: waitingQueue.map(v => ({ ...v })),
        waitingArea: waitingArea.map(v => ({ ...v })),
        exited: exited.map(v => ({ ...v })),
        desc: `R${round + 1}: ${sel.map(v => v.id).join(" + ")}`
      });

      round++;
      const processedNames = [];

      sel.forEach(v => {
        const qIdx = waitingQueue.findIndex(x => x.id === v.id);
        const wIdx = waitingArea.findIndex(x => x.id === v.id);
        let item;
        if (qIdx !== -1) {
          item = waitingQueue.splice(qIdx, 1)[0];
        } else {
          item = waitingArea.splice(wIdx, 1)[0];
        }
        item.passesLeft--;
        if (item.passesLeft > 0) {
          waitingArea.push(item);
          processedNames.push(`${item.id} → Waiting Area (1 pass left)`);
        } else {
          exited.push(item);
          processedNames.push(`${item.id} → Exited!`);
        }
      });

      selectedIds.clear();

      if (waitingQueue.length === 0 && waitingArea.length === 0) {
        won = true;
        const diff = round - bestRounds;
        statusMsg = diff === 0
          ? `🏆 PERFECT! Cleared in ${round} rounds (Optimal: ${bestRounds})!`
          : `🎉 All vehicles exited in ${round} rounds (Best possible: ${bestRounds}).`;
        statusType = "success";
        onComplete("tollmaster");
      } else {
        statusMsg = `Round ${round}: ${processedNames.join(" | ")}`;
        statusType = "success";
      }
      render();
    }

    function undoRound() {
      if (undoStack.isEmpty()) return;
      const snap = undoStack.pop();
      round = snap.round;
      waitingQueue = snap.waitingQueue;
      waitingArea = snap.waitingArea;
      exited = snap.exited;
      selectedIds.clear();
      won = false;
      statusMsg = `↩ Undid ${snap.desc}. Restored to Round ${round}.`;
      statusType = "";
      render();
    }

    btnGo.addEventListener("click", executeRound);
    btnUndo.addEventListener("click", undoRound);
    btnReset.addEventListener("click", () => loadTraffic(createPresetTraffic()));
    btnRand.addEventListener("click", () => loadTraffic(createRandomTraffic()));
    levelSelect.addEventListener("change", () => loadTraffic(createPresetTraffic()));

    function makeVehicleCard(v, location) {
      const sel = selectedIds.has(v.id);
      const isLong = v.type === "L";
      return el("button", {
        className: "btn",
        style: `background:${sel ? "#fde047" : isLong ? "#fbbf24" : "#3b82f6"};color:${sel || isLong ? "#0f172a" : "#fff"};min-width:${isLong ? 115 : 74}px;display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 10px;outline:${sel ? "3px solid #dc2626" : "none"};`,
        onclick: () => toggleSelect(v)
      }, [
        el("span", { style: "font-size:1.15rem;", text: isLong ? "🚌" : "🚗" }),
        el("span", { text: v.id }),
        el("span", { style: "font-size:0.68rem;opacity:0.9;", text: `${v.units}u • ${v.passesLeft} pass${v.passesLeft > 1 ? "es" : ""}` })
      ]);
    }

    function render() {
      waitingAreaEl.innerHTML = "";
      if (waitingArea.length === 0) {
        waitingAreaEl.appendChild(el("span", { style: "color:#15803d;font-weight:700;font-size:0.84rem;", text: "Waiting Area empty (Long vehicles stop here after Pass 1)" }));
      } else {
        waitingArea.forEach(v => waitingAreaEl.appendChild(makeVehicleCard(v, "wait")));
      }

      queueAreaEl.innerHTML = "";
      if (waitingQueue.length === 0) {
        queueAreaEl.appendChild(el("span", { style: "color:#1e40af;font-weight:700;font-size:0.84rem;", text: "Queue empty!" }));
      } else {
        waitingQueue.forEach((v, idx) => {
          const card = makeVehicleCard(v, "queue");
          if (idx === 0) {
            card.title = "Front of Queue";
          }
          queueAreaEl.appendChild(card);
        });
      }

      exitAreaEl.innerHTML = "";
      if (exited.length === 0) {
        exitAreaEl.appendChild(el("span", { style: "color:#64748b;font-weight:700;font-size:0.82rem;", text: "No vehicles exited yet." }));
      } else {
        exited.forEach(v => {
          exitAreaEl.appendChild(el("span", { className: "queue-chip front", text: `${v.type === "L" ? "🚌" : "🚗"} ${v.id}` }));
        });
      }

      const sel = selectedVehicles();
      const units = sel.reduce((s, v) => s + v.units, 0);
      capEl.textContent = `Gate Capacity: ${units} / 2 units selected`;
      capEl.className = "status-banner" + (units > 2 ? " error" : units > 0 ? " success" : "");

      roundEl.textContent = String(round);
      bestEl.textContent = String(bestRounds);
      statusBanner.textContent = statusMsg;
      statusBanner.className = "status-banner" + (statusType ? " " + statusType : "");
      btnUndo.disabled = undoStack.isEmpty();

      undoBox.innerHTML = "";
      const uArr = undoStack.toArray();
      if (uArr.length === 0) {
        undoBox.appendChild(el("div", { style: "color:#94a3b8;font-weight:700;text-align:center;margin:auto;", text: "Undo Stack Empty" }));
      } else {
        uArr.forEach((snap, idx) => {
          const isTop = idx === uArr.length - 1;
          undoBox.appendChild(
            el("div", { className: "stack-item" + (isTop ? " top" : "") }, [
              el("span", { text: snap.desc }),
              el("span", { text: isTop ? "TOP" : "" })
            ])
          );
        });
      }
    }

    const boardPanel = el("div", { className: "board-panel" }, [
      el("div", { className: "controls-row", style: "margin-bottom:10px;justify-content:space-between;" }, [
        levelSelect,
        el("div", { className: "controls-row" }, [btnRand, btnReset])
      ]),
      el("div", { style: "font-size:0.8rem;font-weight:800;color:#166534;margin-bottom:4px;", text: "WAITING AREA (Long vehicles after Pass 1):" }),
      waitingAreaEl,
      el("div", { style: "font-size:0.8rem;font-weight:800;color:#1e40af;margin:10px 0 4px;", text: "QUEUE (FIFO) — FRONT IS ON THE LEFT → TOLL GATE (2 units):" }),
      queueAreaEl,
      el("div", { style: "font-size:0.8rem;font-weight:800;color:#475569;margin:10px 0 4px;", text: "EXITED:" }),
      exitAreaEl
    ]);

    const sidePanel = el("div", { className: "side-panel" }, [
      el("div", { className: "panel-header-pill", text: "GATE & UNDO STACK" }),
      el("div", { className: "metric-grid" }, [
        el("div", { className: "metric-box" }, [el("div", { className: "metric-label", text: "Rounds Used" }), roundEl]),
        el("div", { className: "metric-box" }, [el("div", { className: "metric-label", text: "Best Possible" }), bestEl])
      ]),
      capEl,
      statusBanner,
      el("div", { className: "controls-row", style: "display:grid;grid-template-columns:1fr 1fr;" }, [btnGo, btnUndo]),
      el("div", { style: "font-size:0.78rem;font-weight:800;color:#475569;", text: "UNDO STACK (LIFO):" }),
      undoBox
    ]);

    container.appendChild(el("div", { className: "game-layout" }, [boardPanel, sidePanel]));
    loadTraffic(createPresetTraffic());
    return () => {};
  }
};
