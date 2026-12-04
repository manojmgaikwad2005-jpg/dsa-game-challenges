/**
 * Game 9: Classroom Chaos (The DSA Arrangement Challenge)
 * Array + Queue + Stack + Sorting + Binary Search
 */
window.GameRegistry = window.GameRegistry || {};

window.GameRegistry.classroomchaos = {
  id: "classroomchaos",
  number: 9,
  title: "Classroom Chaos (DSA Arrangement)",
  shortTitle: "CLASSROOM CHAOS",
  ds: "Array + Queue + Stack + Sort + Binary Search",
  category: "Stack",
  icon: "🏫",
  story: "Students enter the classroom via an entry Queue and sit in an Array of seats. Use PUSH, POP, SWAP, Sorting Algorithms, and Binary Search (only on sorted seats!) to pass every stage.",
  checklist: [
    "Classroom seats stored as an Array (N = 5 to 30)",
    "Entry Queue outside classroom (ENQUEUE & DEQUEUE)",
    "Temporary Stack (PUSH from seat, POP to any empty seat)",
    "SWAP + Sorting demos (Bubble, Selection, Insertion, Merge, Quick)",
    "Binary Search enabled only when the seats array is sorted",
    "60s Timer, challenge stages, operation counter & localStorage high score"
  ],
  mount(container, { onComplete }) {
    const { el, formatTime, shuffle, randInt } = DSAUtils;
    const HS_KEY = "dsa_arcade_classroom_hs";

    let seatCount = 8;
    let seats = []; // Array of roll numbers or null
    let entryQueue = new Queue();
    let tempStack = new Stack();
    let selectedIndices = [];
    let comparingIndices = [];
    let foundIndex = -1;
    let stage = 1; // 1: New students, 2: Arrange Ascending, 3: Search, 4: Even-then-Odd
    let ops = 0;
    let score = 0;
    let timeLeft = 60;
    let timerId = null;
    let demoTimer = null;
    let searchTarget = null;
    let highScore = Number(localStorage.getItem(HS_KEY) || "0");
    let statusMsg = "Stage 1: Click DEQUEUE to seat students from the Entry Queue!";
    let statusType = "";

    const countInput = el("input", { type: "number", className: "input-inline", value: "8", min: "5", max: "30" });
    const stageSelect = el("select", { className: "select-inline" }, [
      el("option", { value: "1", text: "Stage 1: New Students (Queue → Array)" }),
      el("option", { value: "2", text: "Stage 2: Arrange Ascending (Stack/Swap)" }),
      el("option", { value: "3", text: "Stage 3: Exam Day (Linear & Binary Search)" }),
      el("option", { value: "4", text: "Stage 4: Emergency (Evens First, Then Odds)" })
    ]);
    const sortSelect = el("select", { className: "select-inline" }, [
      el("option", { value: "bubble", text: "Bubble Sort" }),
      el("option", { value: "selection", text: "Selection Sort" }),
      el("option", { value: "insertion", text: "Insertion Sort" }),
      el("option", { value: "merge", text: "Merge Sort" }),
      el("option", { value: "quick", text: "Quick Sort" })
    ]);

    const timerEl = el("div", { className: "metric-val", text: "01:00" });
    const scoreEl = el("div", { className: "metric-val", text: "0" });
    const opsEl = el("div", { className: "metric-val", text: "0" });
    const hsEl = el("div", { className: "metric-val", text: String(highScore) });
    const challengeBanner = el("div", { className: "status-banner", style: "background:#14532d;color:#fff;border-color:#0f172a;" });
    const statusBanner = el("div", { className: "status-banner", text: statusMsg });
    const queueStrip = el("div", { className: "queue-strip" });
    const seatGrid = el("div", { className: "seat-grid" });
    const stackBox = el("div", { className: "stack-box", style: "min-height:110px;max-height:180px;" });

    const btnNew = el("button", { className: "btn", text: "New Class" });
    const btnPush = el("button", { className: "btn btn-primary", text: "PUSH" });
    const btnPop = el("button", { className: "btn btn-warn", text: "POP" });
    const btnEnq = el("button", { className: "btn btn-purple", text: "ENQUEUE" });
    const btnDeq = el("button", { className: "btn btn-success", text: "DEQUEUE" });
    const btnSwap = el("button", { className: "btn btn-danger", text: "SWAP" });
    const btnDemoSort = el("button", { className: "btn btn-primary", text: "▶ Demo Sort" });
    const btnLinear = el("button", { className: "btn", text: "Linear Search" });
    const btnBinary = el("button", { className: "btn btn-success", text: "Binary Search" });

    function stopTimers() {
      clearInterval(timerId);
      clearInterval(demoTimer);
      timerId = null;
      demoTimer = null;
    }

    function isSortedAscending() {
      if (seats.some(v => v === null)) return false;
      for (let i = 1; i < seats.length; i++) {
        if (seats[i] < seats[i - 1]) return false;
      }
      return true;
    }

    function isEvenThenOdd(arr, original) {
      if (arr.some(v => v === null)) return false;
      const expected = [
        ...original.filter(v => v % 2 === 0),
        ...original.filter(v => v % 2 !== 0)
      ];
      return arr.every((v, i) => v === expected[i]);
    }

    let stage4Initial = [];

    function initStage(newStage = stage) {
      clearInterval(demoTimer);
      demoTimer = null;
      stage = Number(newStage);
      stageSelect.value = String(stage);
      seatCount = Math.min(30, Math.max(5, Number(countInput.value) || 8));
      countInput.value = String(seatCount);

      selectedIndices = [];
      comparingIndices = [];
      foundIndex = -1;
      tempStack = new Stack();
      entryQueue = new Queue();
      ops = 0;

      const rolls = shuffle(Array.from({ length: seatCount }, (_, i) => i + 1));

      if (stage === 1) {
        // Half seated, rest in entryQueue
        const seatedCount = Math.floor(seatCount / 2);
        seats = rolls.slice(0, seatedCount).concat(Array(seatCount - seatedCount).fill(null));
        rolls.slice(seatedCount).forEach(r => entryQueue.enqueue(r));
        statusMsg = "Stage 1: Use DEQUEUE to seat waiting students into empty seats!";
      } else if (stage === 2) {
        seats = rolls.slice();
        statusMsg = "Stage 2: Sort roll numbers ascending (1 → " + seatCount + ") using SWAP, PUSH & POP!";
      } else if (stage === 3) {
        // Start scrambled or sorted, user must sort if needed before Binary Search
        seats = rolls.slice();
        searchTarget = rolls[randInt(0, rolls.length - 1)];
        statusMsg = `Stage 3: Find Roll #${searchTarget}! Linear Search works anytime; Binary Search unlocks once sorted!`;
      } else {
        seats = rolls.slice();
        stage4Initial = rolls.slice();
        statusMsg = "Stage 4: Put all EVEN roll numbers first, then ODD (keep original relative order inside each group)!";
      }

      statusType = "";
      timeLeft = 60;
      clearInterval(timerId);
      timerId = setInterval(() => {
        if (timeLeft > 0) {
          timeLeft--;
          timerEl.textContent = formatTime(timeLeft);
          if (timeLeft === 0) {
            statusMsg = "⏱ Time's up for this 60s challenge! Try again or switch stage.";
            statusType = "error";
            render();
          }
        }
      }, 1000);
      render();
    }

    function addScore(pts) {
      score += pts;
      if (score > highScore) {
        highScore = score;
        localStorage.setItem(HS_KEY, String(highScore));
      }
    }

    function checkStageCompletion() {
      if (stage === 1 && entryQueue.isEmpty() && seats.every(s => s !== null)) {
        addScore(120 + timeLeft);
        statusMsg = "🎉 Stage 1 Complete! All students seated! Try Stage 2 next.";
        statusType = "success";
        onComplete("classroomchaos");
      } else if (stage === 2 && isSortedAscending()) {
        addScore(200 + timeLeft * 2 - ops * 2);
        statusMsg = `🎉 Stage 2 Complete! Class sorted in ${ops} operations!`;
        statusType = "success";
        onComplete("classroomchaos");
      } else if (stage === 4 && isEvenThenOdd(seats, stage4Initial)) {
        addScore(250 + timeLeft * 2);
        statusMsg = "🎉 Stage 4 Complete! Even rolls first, then odds (relative order preserved)!";
        statusType = "success";
        onComplete("classroomchaos");
      }
    }

    btnNew.addEventListener("click", () => initStage(stage));
    stageSelect.addEventListener("change", () => initStage(stageSelect.value));

    btnEnq.addEventListener("click", () => {
      if (selectedIndices.length !== 1) {
        statusMsg = "Select 1 seated student to move back to the Entry Queue (ENQUEUE).";
        statusType = "error";
        render();
        return;
      }
      const idx = selectedIndices[0];
      if (seats[idx] === null) return;
      entryQueue.enqueue(seats[idx]);
      seats[idx] = null;
      selectedIndices = [];
      ops++;
      statusMsg = `ENQUEUED student into entry queue.`;
      statusType = "";
      render();
    });

    btnDeq.addEventListener("click", () => {
      if (entryQueue.isEmpty()) {
        statusMsg = "Entry Queue is empty!";
        statusType = "error";
        render();
        return;
      }
      const emptyIdx = selectedIndices.length === 1 && seats[selectedIndices[0]] === null
        ? selectedIndices[0]
        : seats.findIndex(s => s === null);
      if (emptyIdx === -1) {
        statusMsg = "No empty seats! PUSH a student to the Temp Stack first.";
        statusType = "error";
        render();
        return;
      }
      const roll = entryQueue.dequeue();
      seats[emptyIdx] = roll;
      selectedIndices = [];
      ops++;
      statusMsg = `DEQUEUED Roll #${roll} → Seat ${emptyIdx + 1}`;
      statusType = "";
      checkStageCompletion();
      render();
    });

    btnPush.addEventListener("click", () => {
      if (selectedIndices.length !== 1 || seats[selectedIndices[0]] === null) {
        statusMsg = "Select 1 occupied seat to PUSH onto Temp Stack.";
        statusType = "error";
        render();
        return;
      }
      const idx = selectedIndices[0];
      const roll = seats[idx];
      tempStack.push(roll);
      seats[idx] = null;
      selectedIndices = [];
      ops++;
      statusMsg = `PUSHED Roll #${roll} onto Temp Stack (Seat ${idx + 1} is now empty).`;
      statusType = "";
      render();
    });

    btnPop.addEventListener("click", () => {
      if (tempStack.isEmpty()) {
        statusMsg = "Temp Stack is empty!";
        statusType = "error";
        render();
        return;
      }
      const targetIdx = selectedIndices.length === 1 && seats[selectedIndices[0]] === null
        ? selectedIndices[0]
        : seats.findIndex(s => s === null);
      if (targetIdx === -1) {
        statusMsg = "Select or free an empty seat before popping from Temp Stack.";
        statusType = "error";
        render();
        return;
      }
      const roll = tempStack.pop();
      seats[targetIdx] = roll;
      selectedIndices = [];
      ops++;
      statusMsg = `POPPED Roll #${roll} → Seat ${targetIdx + 1}`;
      statusType = "";
      checkStageCompletion();
      render();
    });

    btnSwap.addEventListener("click", () => {
      if (selectedIndices.length !== 2) {
        statusMsg = "Select 2 seats to SWAP!";
        statusType = "error";
        render();
        return;
      }
      const [i, j] = selectedIndices;
      [seats[i], seats[j]] = [seats[j], seats[i]];
      selectedIndices = [];
      ops++;
      statusMsg = `SWAPPED Seat ${i + 1} ↔ Seat ${j + 1}`;
      statusType = "";
      checkStageCompletion();
      render();
    });

    function recordSortSteps(algo) {
      const a = seats.slice();
      const steps = [];
      const snap = (comp = []) => steps.push({ arr: a.slice(), comp });

      if (algo === "bubble") {
        for (let i = 0; i < a.length; i++) {
          for (let j = 0; j < a.length - 1 - i; j++) {
            snap([j, j + 1]);
            if (a[j] > a[j + 1]) {
              [a[j], a[j + 1]] = [a[j + 1], a[j]];
              snap([j, j + 1]);
            }
          }
        }
      } else if (algo === "selection") {
        for (let i = 0; i < a.length; i++) {
          let min = i;
          for (let j = i + 1; j < a.length; j++) {
            snap([min, j]);
            if (a[j] < a[min]) min = j;
          }
          if (min !== i) {
            [a[i], a[min]] = [a[min], a[i]];
            snap([i, min]);
          }
        }
      } else if (algo === "insertion") {
        for (let i = 1; i < a.length; i++) {
          let j = i;
          while (j > 0) {
            snap([j - 1, j]);
            if (a[j - 1] > a[j]) {
              [a[j - 1], a[j]] = [a[j], a[j - 1]];
              snap([j - 1, j]);
              j--;
            } else break;
          }
        }
      } else if (algo === "merge") {
        const mergeSort = (l, r) => {
          if (l >= r) return;
          const m = (l + r) >> 1;
          mergeSort(l, m);
          mergeSort(m + 1, r);
          const merged = [];
          let i = l, j = m + 1;
          while (i <= m && j <= r) {
            snap([i, j]);
            merged.push(a[i] <= a[j] ? a[i++] : a[j++]);
          }
          while (i <= m) merged.push(a[i++]);
          while (j <= r) merged.push(a[j++]);
          for (let k = 0; k < merged.length; k++) {
            a[l + k] = merged[k];
            snap([l + k]);
          }
        };
        mergeSort(0, a.length - 1);
      } else {
        const quick = (l, r) => {
          if (l >= r) return;
          const pivot = a[r];
          let i = l;
          for (let j = l; j < r; j++) {
            snap([j, r]);
            if (a[j] < pivot) {
              [a[i], a[j]] = [a[j], a[i]];
              snap([i, j]);
              i++;
            }
          }
          [a[i], a[r]] = [a[r], a[i]];
          snap([i, r]);
          quick(l, i - 1);
          quick(i + 1, r);
        };
        quick(0, a.length - 1);
      }
      return steps;
    }

    btnDemoSort.addEventListener("click", () => {
      if (seats.some(s => s === null)) {
        statusMsg = "Fill all empty seats before running a sorting algorithm demo!";
        statusType = "error";
        render();
        return;
      }
      clearInterval(demoTimer);
      const steps = recordSortSteps(sortSelect.value);
      let idx = 0;
      demoTimer = setInterval(() => {
        if (idx >= steps.length) {
          clearInterval(demoTimer);
          demoTimer = null;
          comparingIndices = [];
          statusMsg = `✅ ${sortSelect.options[sortSelect.selectedIndex].text} complete! Binary Search is now unlocked!`;
          statusType = "success";
          checkStageCompletion();
          render();
          return;
        }
        seats = steps[idx].arr;
        comparingIndices = steps[idx].comp;
        ops++;
        idx++;
        render();
      }, 220);
    });

    function runSearch(mode) {
      if (seats.some(s => s === null)) {
        statusMsg = "All seats must be filled before searching!";
        statusType = "error";
        render();
        return;
      }
      if (mode === "binary" && !isSortedAscending()) {
        statusMsg = "⛔ Binary Search is allowed ONLY after the array is sorted!";
        statusType = "error";
        render();
        return;
      }
      if (!searchTarget) searchTarget = seats[randInt(0, seats.length - 1)];
      clearInterval(demoTimer);
      foundIndex = -1;
      const steps = [];

      if (mode === "linear") {
        for (let i = 0; i < seats.length; i++) {
          steps.push({ comp: [i], hit: seats[i] === searchTarget ? i : -1 });
          if (seats[i] === searchTarget) break;
        }
      } else {
        let lo = 0, hi = seats.length - 1;
        while (lo <= hi) {
          const mid = (lo + hi) >> 1;
          steps.push({ comp: [mid], hit: seats[mid] === searchTarget ? mid : -1 });
          if (seats[mid] === searchTarget) break;
          if (seats[mid] < searchTarget) lo = mid + 1;
          else hi = mid - 1;
        }
      }

      let sIdx = 0;
      demoTimer = setInterval(() => {
        if (sIdx >= steps.length) {
          clearInterval(demoTimer);
          demoTimer = null;
          return;
        }
        const st = steps[sIdx++];
        comparingIndices = st.comp;
        ops++;
        if (st.hit !== -1) {
          foundIndex = st.hit;
          clearInterval(demoTimer);
          demoTimer = null;
          addScore(mode === "binary" ? 150 : 80);
          statusMsg = `🎯 ${mode === "binary" ? "Binary" : "Linear"} Search found Roll #${searchTarget} at Seat ${foundIndex + 1} in ${sIdx} check(s)!`;
          statusType = "success";
          onComplete("classroomchaos");
        }
        render();
      }, 320);
    }

    btnLinear.addEventListener("click", () => runSearch("linear"));
    btnBinary.addEventListener("click", () => runSearch("binary"));

    function render() {
      const sorted = isSortedAscending();
      timerEl.textContent = formatTime(timeLeft);
      scoreEl.textContent = String(score);
      opsEl.textContent = String(ops);
      hsEl.textContent = String(highScore);

      const challengeText = stage === 1
        ? `STAGE 1: Seat all students from Entry Queue (${entryQueue.size()} waiting)`
        : stage === 2
        ? `STAGE 2: Arrange roll numbers ascending (1 → ${seatCount})`
        : stage === 3
        ? `STAGE 3 (EXAM DAY): Find Roll #${searchTarget} • Sorted: ${sorted ? "YES ✅" : "NO ❌ (Sort first for Binary Search!)"}`
        : `STAGE 4 (EMERGENCY): Arrange EVEN rolls first, then ODD rolls (preserve order)`;

      challengeBanner.textContent = challengeText;
      statusBanner.textContent = statusMsg;
      statusBanner.className = "status-banner" + (statusType ? " " + statusType : "");
      btnBinary.disabled = !sorted;

      // Queue strip
      queueStrip.innerHTML = "";
      const qArr = entryQueue.toArray();
      if (qArr.length === 0) {
        queueStrip.appendChild(el("span", { style: "color:#64748b;font-weight:700;font-size:0.82rem;", text: "Entry Queue Empty" }));
      } else {
        qArr.forEach((r, idx) => {
          queueStrip.appendChild(
            el("span", {
              className: "queue-chip" + (idx === 0 ? " front" : ""),
              text: `${idx === 0 ? "FRONT " : ""}#${r}`
            })
          );
        });
      }

      // Seats Array
      seatGrid.innerHTML = "";
      seats.forEach((roll, idx) => {
        const isSel = selectedIndices.includes(idx);
        const isComp = comparingIndices.includes(idx);
        const isHit = foundIndex === idx;
        const card = el("div", {
          className:
            "seat-card" +
            (roll === null ? " empty" : "") +
            (isSel ? " selected" : "") +
            (isComp ? " comparing" : "") +
            (isHit ? " sorted-hit" : ""),
          onclick: () => {
            if (isSel) {
              selectedIndices = selectedIndices.filter(x => x !== idx);
            } else {
              if (selectedIndices.length >= 2) selectedIndices.shift();
              selectedIndices.push(idx);
            }
            render();
          }
        }, [
          el("div", { className: "seat-idx", text: `Seat ${idx + 1}` }),
          el("div", { className: "seat-roll", text: roll === null ? "Empty" : `#${roll}` })
        ]);
        seatGrid.appendChild(card);
      });

      // Temp Stack
      stackBox.innerHTML = "";
      const sArr = tempStack.toArray();
      if (sArr.length === 0) {
        stackBox.appendChild(el("div", { style: "color:#94a3b8;font-weight:700;text-align:center;margin:auto;", text: "EMPTY (LIFO)" }));
      } else {
        sArr.forEach((r, idx) => {
          const isTop = idx === sArr.length - 1;
          stackBox.appendChild(
            el("div", { className: "stack-item" + (isTop ? " top" : "") }, [
              el("span", { text: `Student #${r}` }),
              el("span", { text: isTop ? "TOP" : "" })
            ])
          );
        });
      }
    }

    const boardPanel = el("div", { className: "board-panel" }, [
      el("div", { className: "controls-row", style: "margin-bottom:8px;justify-content:space-between;" }, [
        stageSelect,
        el("div", { className: "controls-row" }, [
          el("label", { style: "font-weight:700;font-size:0.82rem;", text: "Seats:" }),
          countInput,
          btnNew
        ])
      ]),
      challengeBanner,
      el("div", { style: "font-size:0.78rem;font-weight:800;color:#475569;margin:8px 0 4px;", text: "ENTRY QUEUE (FIFO):" }),
      queueStrip,
      el("div", { style: "font-size:0.78rem;font-weight:800;color:#475569;margin:10px 0 2px;", text: "CLASSROOM SEATS ARRAY (Click 1–2 seats):" }),
      seatGrid,
      el("div", { className: "controls-row", style: "margin-top:12px;padding-top:10px;border-top:2px dashed #cbd5e1;" }, [
        btnPush, btnPop, btnEnq, btnDeq, btnSwap
      ]),
      el("div", { className: "controls-row", style: "margin-top:8px;" }, [
        sortSelect, btnDemoSort, btnLinear, btnBinary
      ])
    ]);

    const sidePanel = el("div", { className: "side-panel" }, [
      el("div", { className: "panel-header-pill", text: "TEMP STACK & SCORE" }),
      el("div", { className: "metric-grid" }, [
        el("div", { className: "metric-box" }, [el("div", { className: "metric-label", text: "Timer" }), timerEl]),
        el("div", { className: "metric-box" }, [el("div", { className: "metric-label", text: "Operations" }), opsEl]),
        el("div", { className: "metric-box" }, [el("div", { className: "metric-label", text: "Score" }), scoreEl]),
        el("div", { className: "metric-box" }, [el("div", { className: "metric-label", text: "High Score" }), hsEl])
      ]),
      statusBanner,
      el("div", { style: "font-size:0.78rem;font-weight:800;color:#475569;", text: "TEMP STACK (LIFO):" }),
      stackBox
    ]);

    container.appendChild(el("div", { className: "game-layout" }, [boardPanel, sidePanel]));
    initStage(1);

    return () => stopTimers();
  }
};
