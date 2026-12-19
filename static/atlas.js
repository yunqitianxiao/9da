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
let atlasLayout = "orbit";
let atlasModel;
const atlasLayouts = [["orbit", "星云"], ["layers", "同心层"], ["flow", "关系流"]];

function atlasMarker(node, x, y, focus = false) {
  const label = esc(node.label || node.name);
  const tone = node.type ? atlasTypes[node.type][1] : "#efbe81";
  return `<button type="button" class="atlas-node ${node.type ? "atlas-attr" : "atlas-drink"}${focus ? " atlas-focus" : ""}"
    data-atlas-node="${esc(node.id)}" aria-label="${label}" aria-pressed="${focus}"
    style="left:${x / 6}%;top:${y / 4.4}%;--tone:${tone};--node-order:${node.order ?? 0}">
    ${node.type ? '<i class="atlas-node-mark" aria-hidden="true"></i>' : `<img src="${art(node.id)}" alt="">`}
    <span>${label}</span></button>`;
}

function graph(drinkId) {
  const drinks = state.drinks;
  const {attributes, edges} = atlasData(drinks);
  if (drinks.some(drink => drink.id === drinkId)) atlasSelection = drinkId;
  const nodes = new Map([...drinks, ...attributes].map(node => [node.id, node]));
  if (!nodes.has(atlasSelection)) atlasSelection = drinks[0]?.id || "";
  atlasModel = {nodes, edges};

  const categories = [["all", ["全部关系", "#ffe6c0"]], ...Object.entries(atlasTypes)];
  const count = type => type === "all" ? edges.length : edges.filter(edge => edge.type === type).length;
  const filters = categories.map(([type, [label, color]]) =>
    `<button type="button" class="atlas-tag" data-atlas-filter="${type}" style="--tone:${color}">
      ${label} <small>${count(type)}</small></button>`).join("");

  const options = [...drinks, ...attributes].map(node =>
    `<option value="${esc(node.id)}">${esc(node.name || node.label)}</option>`).join("");
  return `<section class="atlas">
    <header class="atlas-header">
      <div><p class="eyebrow">FLAVOR ATLAS</p><h1>风味知识图谱</h1></div>
      ${btn("返回地域故事","culture","atlas-tag")}
    </header>
    <div class="atlas-layout">
      <div class="atlas-map">
        <div class="atlas-filters" role="group" aria-label="筛选关系">${filters}</div>
        <div class="atlas-layout-switch" role="group" aria-label="选择图谱排布">
          ${atlasLayouts.map(([id,label]) => `<button type="button" class="atlas-layout-button" data-atlas-layout="${id}" aria-pressed="${id === atlasLayout}">${label}</button>`).join("")}
        </div>
        <div class="atlas-stage" role="group" aria-label="选中节点及其直接关联"></div>
        <div class="atlas-summary">
          <select aria-label="查找饮品或属性" data-atlas-select><option value="">查找饮品或属性</option>${options}</select>
          <span><b></b> 条直接关联</span>
        </div>
      </div>
      <aside class="atlas-sidebar">
        <div class="atlas-inspector" aria-live="polite"></div>
        <div class="atlas-legend"><h2>关系图例</h2>
          ${categories.slice(1).map(([type,[label,color]])=>`<div><i style="background:${color}"></i>${label}<span>${count(type)}</span></div>`).join("")}
          <p>选择中心节点，查看与它直接相连的产地、工艺、风味、搭餐或相近酒款。</p>
        </div>
      </aside>
    </div>
  </section>`;
}

function atlasArrange(neighbors) {
  if (atlasLayout === "layers") {
    const drinks = neighbors.filter(node => !node.type).map((node, order) => ({...node, order}));
    const attributes = neighbors.filter(node => node.type).map((node, order) => ({...node, order: order + drinks.length}));
    return [...atlasOrbit(drinks, 132, 96), ...atlasOrbit(attributes, 222, 158)];
  }
  if (atlasLayout === "flow") {
    const drinks = neighbors.filter(node => !node.type);
    const attributes = neighbors.filter(node => node.type);
    const stack = (items, x, offset) => items.map((node, index) => ({
      ...node,
      x,
      y: items.length === 1 ? 220 : 74 + index * (292 / (items.length - 1)),
      order: offset + index,
    }));
    return [...stack(drinks, 88, 0), ...stack(attributes, 512, drinks.length)];
  }
  return atlasOrbit(neighbors, 222, 158).map((node, order) => ({...node, order}));
}

function updateAtlas() {
  const {nodes, edges} = atlasModel;
  const selected = nodes.get(atlasSelection);
  const shown = edges.filter(edge => atlasFilter === "all" || edge.type === atlasFilter);
  const incident = shown.filter(edge => edge.from === atlasSelection || edge.to === atlasSelection);
  const neighbors = [...new Set(incident.map(edge => edge.from === atlasSelection ? edge.to : edge.from))]
    .map(id => nodes.get(id)).filter(Boolean)
    .sort((a, b) => Number(Boolean(a.type)) - Number(Boolean(b.type)) || (a.name || a.label).localeCompare(b.name || b.label, "zh-CN"))
    .slice(0, 10);
  const satellites = atlasArrange(neighbors);
  const stage = $(".atlas-stage");
  stage.dataset.layout = atlasLayout;
  stage.classList.remove("atlas-enter");
  stage.innerHTML = `<svg class="atlas-lines" viewBox="0 0 600 440" preserveAspectRatio="none" aria-hidden="true">
      <ellipse cx="300" cy="220" rx="238" ry="174"/><ellipse cx="300" cy="220" rx="155" ry="112"/>
      <g>${satellites.map(node => {
        const edge = incident.find(item => item.from === node.id || item.to === node.id);
        const color = atlasTypes[edge?.type || "related"][1];
        const controlX = atlasLayout === "flow" ? 300 : 300 + (node.x - 300) * .48;
        const controlY = atlasLayout === "flow" ? node.y : 220 + (node.y - 220) * .48;
        return `<path class="atlas-edge ${edge?.type || "related"}" d="M 300 220 Q ${controlX} ${controlY} ${node.x} ${node.y}" stroke="${color}"/>`;
      }).join("")}</g>
    </svg>
    ${atlasLayout === "flow" ? '<span class="atlas-flow-label left">相近酒款</span><span class="atlas-flow-label right">产地 · 工艺 · 风味</span>' : ""}
    ${selected ? atlasMarker(selected, 300, 220, true) : '<div class="atlas-empty">选择一个节点开始探索</div>'}
    ${satellites.map(node => atlasMarker(node, node.x, node.y)).join("")}`;
  void stage.offsetWidth;
  stage.classList.add("atlas-enter");
  document.querySelectorAll("[data-atlas-filter]").forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.atlasFilter === atlasFilter));
  });
  document.querySelectorAll("[data-atlas-layout]").forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.atlasLayout === atlasLayout));
  });
  $(".atlas-summary select").value = atlasSelection;
  $(".atlas-summary b").textContent = incident.length;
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
      '<img class="atlas-detail-photo" src="'+art(node.id)+'" alt=""><p>'+esc(node.place+' · '+node.kind+' · '+node.flavor)+'</p><p>'+esc(node.story)+'</p>'+btn("阅读产地故事","drink/"+node.id,"atlas-tag"))+
    (links.length ? '<ul>'+links.join("")+'</ul>' : '<p>当前筛选下无关联节点。</p>');
}
