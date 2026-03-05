
(function () {
  const API_BASE = "http://localhost:3000";
  const toggle = document.createElement("div");
  toggle.id = "dietbot-toggle";
  toggle.innerHTML = '<img src="https://cdn-icons-png.flaticon.com/512/4712/4712100.png" />';
  document.body.appendChild(toggle);

  const panel = document.createElement("div");
  panel.id = "dietbot-panel";
  panel.innerHTML = `
    <div id="dietbot-header">
      <span>🍅 Swiggy DietBot</span>
      <div>
        <button id="dietbot-theme">🌙</button>
        <button id="dietbot-refresh">♻️</button>
      </div>
    </div>
    <div id="dietbot-messages"></div>
    <div id="dietbot-input-row">
      <input id="dietbot-input" placeholder="Type your answer..." />
      <button id="dietbot-send">➡️</button>
    </div>
  `;
  document.body.appendChild(panel);

  const messages = panel.querySelector("#dietbot-messages");
  const input = panel.querySelector("#dietbot-input");
  const send = panel.querySelector("#dietbot-send");
  const refreshBtn = panel.querySelector("#dietbot-refresh");
  const themeBtn = panel.querySelector("#dietbot-theme");

  let state = { step: 0, mode: null, weight: null, height: null, diet: null };
  let open = false;
  let theme = localStorage.getItem("dietbot-theme") || "light";

  function addMsg(text, who = "bot") {
    const div = document.createElement("div");
    div.className = "msg " + who;
    div.innerHTML = text;
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
  }

  function addOptions(options) {
    const wrapper = document.createElement("div");
    options.forEach(opt => {
      const btn = document.createElement("div");
      btn.className = "option-btn";
      btn.textContent = opt.text;
      btn.onclick = opt.action;
      wrapper.appendChild(btn);
    });
    messages.appendChild(wrapper);
    messages.scrollTop = messages.scrollHeight;
  }

  function resetChat() {
    messages.innerHTML = "";
    state = { step: 0, mode: null, weight: null, height: null, diet: null };
    addMsg("Hi! I’m Swiggy DietBot 🤖 Choose an option:");
    addOptions([
      { text: "🥗 Diet Plan", action: startDietPlan },
      { text: "🍱 Food Suggestion", action: showFoodSuggestionOptions }
    ]);
  }

  function startDietPlan() {
    state.mode = "diet";
    addMsg("What’s your weight (kg)?");
    state.step = 1;
  }

  function showFoodSuggestionOptions() {
    addMsg("Choose your suggestion type:");
    addOptions([
      { text: "✨ New Arrivals", action: getNewArrivals },
      { text: "😊 Mood Matter", action: askMood }
    ]);
  }

  function getNewArrivals() {
    fetch(API_BASE + "/foods").then(r => r.json()).then(data => {
      const newItems = data.filter(it => it.tags.includes("new"));
      showFoodCards(newItems, "🌟 New Arrivals");
    });
  }

  function askMood() {
    addMsg("How are you feeling now? (happy / sad / normal / angry / excited)");
    state.step = "mood";
  }

  function onSend() {
    const text = input.value.trim().toLowerCase();
    if (!text) return;
    addMsg(text, "user");
    input.value = "";

    if (state.mode === "diet" && state.step === 1) {
      const w = parseFloat(text);
      if (!w || w <= 0) return addMsg("Please enter valid weight.");
      state.weight = w; addMsg("Enter your height (cm):"); state.step = 2;
    } else if (state.mode === "diet" && state.step === 2) {
      const h = parseFloat(text);
      if (!h || h <= 0) return addMsg("Please enter valid height.");
      state.height = h; addMsg("Veg, Non-Veg or Vegan?"); state.step = 3;
    } else if (state.mode === "diet" && state.step === 3) {
      state.diet = text.includes("non") ? "non-veg" : text;
      addMsg("Calculating your personalized diet plan... 🍽️");
      fetch(API_BASE + "/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weight: state.weight, height: state.height, diet: state.diet })
      })
        .then(r => r.json())
        .then(data => showDietPlan(data));
    } else if (state.step === "mood") {
      const valid = ["happy", "sad", "normal", "angry", "excited"];
      if (!valid.includes(text)) return addMsg("Please choose: happy / sad / normal / angry / excited");
      fetch(API_BASE + "/foods").then(r => r.json()).then(data => {
        const moodItems = data.filter(it => it.mood.includes(text));
        showFoodCards(moodItems, `🍽️ Foods for your ${text} mood`);
      });
      state.step = 0;
    }
  }

  function showDietPlan(data) {
    addMsg("<b>Your Personalized Meal Plan 🍽️</b>");
    Object.keys(data).forEach(meal => {
      const items = data[meal];
      if (items.length > 0) {
        const title = `<div style='font-weight:bold;margin-top:8px;'>${meal.charAt(0).toUpperCase() + meal.slice(1)}</div>`;
        addMsg(title);
        items.forEach(it => {
          addMsg(`<div class='meal-card'>
            <div><img src='${it.image}'><b>${it.emoji} ${it.name}</b></div>
            <p>${it.desc}</p>
            <a href='${it.order_url}' target='_blank' class='place-order'>🛒 Place Order</a>
          </div>`);
        });
      }
    });
  }

  function showFoodCards(items, title) {
    addMsg(`<b>${title}</b>`);
    items.forEach(it => {
      addMsg(`<div class='meal-card'>
        <div><img src='${it.image}'><b>${it.emoji} ${it.name}</b></div>
        <p>${it.desc}</p>
        <a href='${it.order_url}' target='_blank' class='place-order'>🛒 Place Order</a>
      </div>`);
    });
  }

  toggle.addEventListener("click", () => {
    open = !open;
    panel.style.display = open ? "flex" : "none";
    if (open && state.step === 0) resetChat();
  });

  send.addEventListener("click", onSend);
  input.addEventListener("keydown", e => e.key === "Enter" && onSend());
  refreshBtn.addEventListener("click", resetChat);

  themeBtn.addEventListener("click", () => {
    theme = theme === "light" ? "dark" : "light";
    document.body.dataset.theme = theme;
    localStorage.setItem("dietbot-theme", theme);
    themeBtn.textContent = theme === "light" ? "🌙" : "☀️";
  });

  document.body.dataset.theme = theme;
  themeBtn.textContent = theme === "light" ? "🌙" : "☀️";
})();
