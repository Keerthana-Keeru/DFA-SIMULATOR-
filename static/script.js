const API = "http://127.0.0.1:5000/api";

// ===== BACKEND COMMUNICATION =====
async function saveDFA() {
  let name = document.getElementById("dfaName").value.trim();
  const dfaText = document.getElementById("dfaDef").value.trim();

  if (!dfaText) {
    document.getElementById("output").textContent = "Error: Missing DFA definition";
    return;
  }

  // Default name if none provided
  if (!name) name = "default_dfa";

  const dfa = JSON.parse(dfaText);
  const res = await fetch(`${API}/save_dfa`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, dfa })
  });

  document.getElementById("output").textContent = JSON.stringify(await res.json(), null, 2);
  drawDFA(dfa);
  drawTable(dfa);
}

async function listDFAs() {
  const res = await fetch(`${API}/list_dfas`);
  const dfas = await res.json();
  const sel = document.getElementById("dfaList");
  sel.innerHTML = dfas.map(n => `<option>${n}</option>`).join("");
}

async function loadDFA() {
  const name = document.getElementById("dfaList").value;
  const res = await fetch(`${API}/get_dfa/${name}`);
  const dfa = await res.json();
  document.getElementById("dfaDef").value = JSON.stringify(dfa, null, 2);
  document.getElementById("dfaName").value = name;
  drawDFA(dfa);
  drawTable(dfa);
}

async function simulate() {
  const dfa = JSON.parse(document.getElementById("dfaDef").value);
  const input = document.getElementById("inputStr").value;
  const res = await fetch(`${API}/simulate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dfa, input })
  });
  const result = await res.json();
  document.getElementById("output").textContent = JSON.stringify(result, null, 2);
  animatePath(result.path);
}

// ===== TRANSITION TABLE =====
function drawTable(dfa) {
  const table = document.getElementById("transitionTable");
  let html = "<tr><th>State</th>";
  dfa.alphabet.forEach(sym => { html += `<th>${sym}</th>`; });
  html += "</tr>";

  dfa.states.forEach(state => {
    html += `<tr><td>${state}</td>`;
    dfa.alphabet.forEach(sym => {
      html += `<td>${dfa.transitions[state][sym]}</td>`;
    });
    html += "</tr>";
  });

  table.innerHTML = html;
}

// ===== VISUALIZATION =====
function drawDFA(dfa) {
  const svg = document.getElementById("dfaDiagram");
  svg.innerHTML = `
    <defs>
      <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
        <polygon points="0 0, 10 3.5, 0 7" fill="#333"/>
      </marker>
    </defs>
  `;

  const states = dfa.states;
  const centerX = 300, centerY = 200, radius = 180; 
  const coords = {};

  // Place states in a circle
  states.forEach((s, i) => {
    const angle = (2 * Math.PI * i) / states.length;
    coords[s] = {
      x: centerX + radius * Math.cos(angle),
      y: centerY + radius * Math.sin(angle)
    };
  });

  // === Draw Start Arrow ===
  const startX = coords[dfa.start].x - 60;
  const startY = coords[dfa.start].y;
  const startArrow = document.createElementNS("http://www.w3.org/2000/svg", "line");
  startArrow.setAttribute("x1", startX);
  startArrow.setAttribute("y1", startY);
  startArrow.setAttribute("x2", coords[dfa.start].x - 30);
  startArrow.setAttribute("y2", startY);
  startArrow.setAttribute("stroke", "#000");
  startArrow.setAttribute("stroke-width", "2");
  startArrow.setAttribute("marker-end", "url(#arrowhead)");
  svg.appendChild(startArrow);

  // === Draw Transitions ===
  for (let from in dfa.transitions) {
    for (let sym in dfa.transitions[from]) {
      const to = dfa.transitions[from][sym];
      const x1 = coords[from].x, y1 = coords[from].y;
      const x2 = coords[to].x, y2 = coords[to].y;

      // Self-loop
      if (from === to) {
        const loopRadius = 25;
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        const d = `
          M ${x1} ${y1 - loopRadius}
          a 20 20 0 1 1 1 0.0001
        `;
        path.setAttribute("d", d.trim());
        path.setAttribute("stroke", "#333");
        path.setAttribute("fill", "none");
        path.setAttribute("marker-end", "url(#arrowhead)");
        svg.appendChild(path);

        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("x", x1);
        text.setAttribute("y", y1 - loopRadius - 10);
        text.setAttribute("font-size", "14");
        text.setAttribute("font-weight", "bold");
        text.setAttribute("fill", "black");
        text.setAttribute("text-anchor", "middle");
        text.textContent = sym;
        svg.appendChild(text);
        continue;
      }

      // Normal transition
      const path = document.createElementNS("http://www.w3.org/2000/svg", "line");
      path.setAttribute("x1", x1);
      path.setAttribute("y1", y1);
      path.setAttribute("x2", x2);
      path.setAttribute("y2", y2);
      path.setAttribute("stroke", "#333");
      path.setAttribute("stroke-width", "1.5");
      path.setAttribute("marker-end", "url(#arrowhead)");
      svg.appendChild(path);

      // Label midpoint with offset so it's visible
      const dx = x2 - x1;
      const dy = y2 - y1;
      const angle = Math.atan2(dy, dx);
      const offset = 15;
      const midX = (x1 + x2) / 2 - offset * Math.sin(angle);
      const midY = (y1 + y2) / 2 + offset * Math.cos(angle);

      const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
      text.setAttribute("x", midX);
      text.setAttribute("y", midY);
      text.textContent = sym;
      text.setAttribute("font-size", "14");
      text.setAttribute("font-weight", "bold");
      text.setAttribute("fill", "black");
      text.setAttribute("text-anchor", "middle");
      svg.appendChild(text);
    }
  }

  // === Draw States ===
  states.forEach(s => {
    const { x, y } = coords[s];

    const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circle.setAttribute("cx", x);
    circle.setAttribute("cy", y);
    circle.setAttribute("r", 25);
    circle.setAttribute("class", "state");
    circle.setAttribute("id", "state-" + s);
    circle.setAttribute("stroke", "#000");
    circle.setAttribute("stroke-width", "2");
    circle.setAttribute("fill", "white");
    svg.appendChild(circle);

    // Double circle if accept state
    if (dfa.accept.includes(s)) {
      const inner = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      inner.setAttribute("cx", x);
      inner.setAttribute("cy", y);
      inner.setAttribute("r", 20);
      inner.setAttribute("stroke", "#000");
      inner.setAttribute("stroke-width", "1.5");
      inner.setAttribute("fill", "none");
      svg.appendChild(inner);
    }

    const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
    label.setAttribute("x", x);
    label.setAttribute("y", y + 4);
    label.setAttribute("text-anchor", "middle");
    label.textContent = s;
    svg.appendChild(label);
  });
}

// ===== ANIMATION =====
async function animatePath(path) {
  if (!path || path.length === 0) return;
  for (let i = 0; i < path.length; i++) {
    const state = path[i];
    const circle = document.getElementById("state-" + state);
    if (!circle) continue;
    circle.classList.add("active");
    await new Promise(r => setTimeout(r, 800));
    circle.classList.remove("active");
  }
}
