"use strict";

const atlasTypes = {
  related: ["风味亲缘", "#e8ac73"],
  kind: ["酿造工艺", "#ef8296"],
  flavor: ["主风味", "#ffdc92"],
  place: ["产地", "#a7d4c5"],
  food: ["酒食搭配", "#c598d9"],
};

function atlasData(drinks) {
  const attrs = new Map(), edges = [];
  for (const drink of drinks) {
    for (const type of ["kind", "flavor", "place", "food"]) {
      const values = type === "food" ? drink.food.split("、") : [drink[type]];
      for (const label of values) {
        const id = type + ":" + label;
        attrs.set(id, {id, label, type});
        edges.push({from: drink.id, to: id, type});
      }
    }
  }
  for (const [index, drink] of drinks.entries()) {
    for (const other of drinks.slice(index + 1)) {
      const distance = Math.hypot(...drink.axes.map((axis, i) => axis - other.axes[i]));
      if (distance <= .5) edges.push({from: drink.id, to: other.id, type: "related", distance});
    }
  }
  const attributes = [...attrs.values()].sort((a, b) => a.type.localeCompare(b.type));
  return {attributes, edges};
}

function atlasOrbit(items, rx, ry) {
  return items.map((item, index) => {
    const angle = index / items.length * Math.PI * 2 - Math.PI / 2;
    return {...item, x: 300 + Math.cos(angle) * rx, y: 220 + Math.sin(angle) * ry};
  });
}

let atlasSelection = "";
let atlasFilter = "all";
let atlasModel;

function graph(drinkId) {
  const drinks = state.drinks;
  const {attributes, edges} = atlasData(drinks);
  if (drinks.some(drink => drink.id === drinkId)) atlasSelection = drinkId;
  const inner = atlasOrbit(drinks, 177, 130);
  const outer = atlasOrbit(attributes, 263, 192);
  const nodes = new Map([...inner, ...outer].map(node => [node.id, node]));
  atlasModel = {nodes, edges};

  const categories = [["all", ["全部关系", "#ffe6c0"]], ...Object.entries(atlasTypes)];
  const count = type => type === "all" ? edges.length : edges.filter(edge => edge.type === type).length;
  const filters = categories.map(([type, [label, color]]) =>
    `<button type="button" class="atlas-tag" data-atlas-filter="${type}" style="--tone:${color}">
      ${label} <small>${count(type)}</small></button>`).join("");

  function marker(node) {
    const label = esc(node.label || node.name);
    const tone = node.type ? atlasTypes[node.type][1] : "#efbe81";
    return `<button type="button" class="atlas-node ${node.type ? "atlas-attr" : "atlas-drink"}"
      data-atlas-node="${esc(node.id)}" aria-label="${label}"
      style="left:${node.x / 6}%;top:${node.y / 4.4}%;--tone:${tone}">
      ${node.type ? "<i></i>" : `<img src="${art(node.id)}" alt="">`}<span>${label}</span></button>`;
  }
  const options = [...inner, ...outer].map(node =>
    `<option value="${esc(node.id)}">${esc(node.name || node.label)}</option>`).join("");
  return `<section class="atlas">
    <header class="atlas-header">
      <div><p class="eyebrow">FLAVOR ATLAS</p><h1>风味知识图谱</h1></div>
      ${btn("返回百科","culture","atlas-tag")}
    </header>
    <div class="atlas-layout">
      <div class="atlas-map">
        <div class="atlas-filters" role="group" aria-label="筛选关系">${filters}</div>
        <div class="atlas-stage">
          <svg class="atlas-lines" viewBox="0 0 600 440" preserveAspectRatio="none" aria-hidden="true">
            <ellipse cx="300" cy="220" rx="263" ry="192"/><ellipse cx="300" cy="220" rx="177" ry="130"/><g></g>
          </svg>
          <span class="atlas-center" aria-hidden="true"></span>
          ${inner.map(marker).join("")}${outer.map(marker).join("")}
        </div>
        <div class="atlas-summary">
          <select aria-label="查找饮品或属性" data-atlas-select><option value="">查找饮品或属性</option>${options}</select>
          <span>${inner.length} 饮品 · ${outer.length} 属性 · <b></b> 关系</span>
        </div>
      </div>
      <aside class="atlas-sidebar">
        <div class="atlas-inspector" aria-live="polite"></div>
        <div class="atlas-legend"><h2>关系图例</h2>
          ${categories.slice(1).map(([type,[label,color]])=>`<div><i style="background:${color}"></i>${label}<span>${count(type)}</span></div>`).join("")}
          <p>风味亲缘按三项风味刻度之间的距离计算。距离在 0.50 以内的饮品会连线，越接近，连线越亮。</p>
        </div>
      </aside>
    </div>
  </section>`;
}

// Keep photo nodes mounted when filtering. Recreating the image elements can
// trigger a fresh WebView resource request for every drink on every tap.
function updateAtlas() {
  const {nodes, edges} = atlasModel;
  const selected = nodes.get(atlasSelection);
  const shown = edges.filter(edge => atlasFilter === "all" || edge.type === atlasFilter);
  const incident = shown.filter(edge => edge.from === atlasSelection || edge.to === atlasSelection);
  const visible = new Set(shown.flatMap(edge => [edge.from, edge.to]));
  $(".atlas-lines g").innerHTML = shown.map(edge => {
    const a = nodes.get(edge.from), b = nodes.get(edge.to);
    const strength = edge.type === "related" ? .7 - edge.distance : .44;
    const alpha = selected ? (incident.includes(edge) ? .95 : .09) : strength;
    return `<path class="atlas-edge ${edge.type}" d="M ${a.x} ${a.y} Q 300 220 ${b.x} ${b.y}" stroke="${atlasTypes[edge.type][1]}" opacity="${alpha}"/>`;
  }).join("");
  document.querySelectorAll(".atlas-node").forEach(node => {
    node.setAttribute("aria-pressed", String(node.dataset.atlasNode === atlasSelection));
    node.classList.toggle("dim", !visible.has(node.dataset.atlasNode));
  });
  document.querySelectorAll("[data-atlas-filter]").forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.atlasFilter === atlasFilter));
  });
  $(".atlas-center").textContent = selected?.name || selected?.label || "酒搭";
  $(".atlas-summary select").value = atlasSelection;
  $(".atlas-summary b").textContent = shown.length;
  $(".atlas-inspector").innerHTML = atlasInspector(selected, incident, nodes);
}

function atlasInspector(node, edges, nodes) {
  if (!node) return '<h2>选择一个节点</h2><p>内圈酒图可查看产地和搭餐，外圈属性可查看关联饮品。</p>';
  const links = [...edges].sort((a,b) => (a.distance ?? 1) - (b.distance ?? 1)).map(edge => {
    const other = nodes.get(edge.from === node.id ? edge.to : edge.from);
    const description = edge.distance === undefined ? atlasTypes[edge.type][0] : '距离 '+edge.distance.toFixed(2);
    return '<li><button class="atlas-link" data-atlas-node="'+esc(other.id)+'">'+esc(other.name || other.label)+' <small>'+description+'</small></button></li>';
  });
  return '<h2>'+esc(node.name || node.label)+'</h2>'+
    (node.type ? '<p>'+atlasTypes[node.type][0]+'</p>' :
      '<img class="atlas-detail-photo" src="'+art(node.id)+'" alt=""><p>'+esc(node.place+' · '+node.kind+' · '+node.flavor)+'</p><p>'+esc(node.story)+'</p>'+btn("阅读酒故事","drink/"+node.id,"atlas-tag"))+
    (links.length ? '<ul>'+links.join("")+'</ul>' : '<p>当前筛选下无关联节点。</p>');
}
