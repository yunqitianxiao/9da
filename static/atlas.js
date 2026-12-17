"use strict";

const atlasTypes = {
  related: ["风味亲缘", "#eec480"],
  kind: ["酿造工艺", "#77dec9"],
  flavor: ["主风味", "#c7afff"],
  place: ["产地", "#f69688"],
  food: ["酒食搭配", "#80bdf8"],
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

function graph(drinkId) {
  const drinks = state.drinks;
  const {attributes, edges} = atlasData(drinks);
  if (drinks.some(drink => drink.id === drinkId)) atlasSelection = drinkId;
  const inner = atlasOrbit(drinks, 125, 99), outer = atlasOrbit(attributes, 254, 169);
  const nodes = new Map([...inner, ...outer].map(node => [node.id, node]));
  const selected = nodes.get(atlasSelection);
  const shown = edges.filter(edge => atlasFilter === "all" || edge.type === atlasFilter);
  const incident = shown.filter(edge => edge.from === atlasSelection || edge.to === atlasSelection);
  const visibleNodes = new Set(shown.flatMap(edge => [edge.from, edge.to]));
  const categories = [["all", ["全部关系", "#f7ead4"]], ...Object.entries(atlasTypes)];
  const count = type => type === "all" ? edges.length : edges.filter(edge => edge.type === type).length;
  const filters = categories.map(([type, [label, color]]) =>
    '<button class="atlas-tag" data-atlas-filter="'+type+'" aria-pressed="'+(type === atlasFilter)+'" style="--tone:'+color+'">'+label+' <small>'+count(type)+'</small></button>').join("");
  const paths = shown.map(edge => {
    const a = nodes.get(edge.from), b = nodes.get(edge.to);
    const emphasized = incident.includes(edge);
    const strength = edge.type === "related" ? 1 - edge.distance : .55;
    return '<path class="atlas-edge '+edge.type+'" d="M '+a.x+' '+a.y+' Q 300 220 '+b.x+' '+b.y+'" stroke="'+atlasTypes[edge.type][1]+'" opacity="'+(selected ? emphasized ? .95 : .15 : strength)+'"/>';
  }).join("");
  const orbit = (rx, ry) => '<ellipse cx="300" cy="220" rx="'+rx+'" ry="'+ry+'"/>';
  const position = node => 'left:'+(node.x / 6)+'%;top:'+(node.y / 4.4)+'%';
  const nodeButton = (node, content, name, color) =>
    '<button type="button" class="atlas-node '+(node.type ? "atlas-attr" : "atlas-drink")+(visibleNodes.has(node.id) ? "" : " dim")+'" data-atlas-node="'+esc(node.id)+'" aria-label="'+esc(name)+'" aria-pressed="'+(node === selected)+'" title="'+esc(name)+'" style="'+position(node)+';--tone:'+color+'">'+content+'</button>';
  const markers = outer.map(node => nodeButton(node, "<i></i>", node.label, atlasTypes[node.type][1])).join("");
  const photos = inner.map(node => nodeButton(node, '<img alt="" src="'+art(node.id)+'"><span>'+esc(node.name)+'</span>', node.name, "#eec480")).join("");
  const metrics = [["饮品节点", inner.length], ["属性节点", outer.length], ["风味亲缘", count("related")], ["关系总数", edges.length]];
  return '<section class="atlas"><header class="atlas-header"><div><p class="atlas-kicker">酒搭 · 酒文化百科</p><h1>酒文化知识图谱</h1><p>从一杯酒出发，沿着风味亲缘、酿造工艺和酒食搭配，找到杯中的联系。</p></div>'+btn("返回百科","culture","atlas-tag")+'</header>'+
    '<div class="atlas-metrics">'+metrics.map(([label, value])=>'<div class="atlas-glass"><span>'+label+'</span><strong>'+value+'</strong></div>').join("")+'</div>'+
    '<div class="atlas-layout"><div class="atlas-glass atlas-map"><div class="atlas-filters" role="group" aria-label="筛选关系">'+filters+'</div>'+
    '<div class="atlas-stage"><svg class="atlas-lines" viewBox="0 0 600 440" preserveAspectRatio="none" aria-hidden="true">'+orbit(254,169)+orbit(125,99)+paths+'</svg>'+
    '<span class="atlas-center" aria-hidden="true">酒搭</span>'+markers+photos+'</div><p class="atlas-caption">点击酒图或属性节点查看详情 · 当前显示 '+shown.length+' 条关系</p></div>'+
    '<aside class="atlas-sidebar"><div class="atlas-glass atlas-inspector" aria-live="polite"><p class="atlas-kicker">节点详情</p>'+atlasInspector(selected, incident, nodes)+'</div>'+
    '<div class="atlas-glass atlas-legend"><h2>关系图例</h2>'+categories.slice(1).map(([type,[label,color]])=>'<div><i style="background:'+color+'"></i>'+label+' <span>'+count(type)+'</span></div>').join("")+
    '<p>亲缘取自目录中三项人工刻度的欧氏距离，范围为 0.50 以内。距离越短，连线越亮。</p></div></aside></div></section>';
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
