const SVG_NS = "http://www.w3.org/2000/svg";

// Creates one SVG shape and adds it to the drawing
function addShape(parent, tag, attributes, text = "") {
  const shape = document.createElementNS(SVG_NS, tag);
  for (const name in attributes) {
    shape.setAttribute(name, attributes[name]);
  }
  shape.textContent = text;
  parent.append(shape);
  return shape;
}

export function drawXpGraph(svg, transactions) {
  const width = 600;
  const height = 300;
  const padding = 40;

  svg.replaceChildren(); // clear the old drawing
  if (transactions.length === 0) return;

  // 1. Running total: 100, 50, 200 → 100, 150, 350
  let total = 0;
  const data = transactions.map((t) => {
    total += t.amount;
    return { date: new Date(t.createdAt), total, name: t.object?.name ?? "XP" };
  });

  // 2. Scaling: turn a date and an XP total into a position
  const start = data[0].date;
  const end = data[data.length - 1].date;
  const maxXp = Math.max(...data.map((d) => d.total));

  const getX = (date) =>
    padding + ((date - start) / (end - start || 1)) * (width - padding * 2);
  const getY = (xp) => height - padding - (xp / maxXp) * (height - padding * 2);

  // 3. Month labels and vertical guide lines
  const months = [];
  const month = new Date(start.getFullYear(), start.getMonth() + 1, 1);
  while (month <= end) {
    months.push(new Date(month));
    month.setMonth(month.getMonth() + 1);
  }

  const step = Math.ceil(months.length / 12); // show 12 labels at most
  months.forEach((m, i) => {
    if (i % step !== 0) return;
    const x = getX(m);

    addShape(svg, "line", {
      x1: x,
      y1: padding,
      x2: x,
      y2: height - padding,
      stroke: "#14242b26",
    });
    addShape(
      svg,
      "text",
      {
        x,
        y: height - 15,
        "text-anchor": "middle",
        "font-size": 11,
      },
      m.toLocaleDateString("en", { month: "short", year: "2-digit" }),
    );
  });

  // 4. The XP line
  const points = data.map((d) => `${getX(d.date)},${getY(d.total)}`).join(" ");
  addShape(svg, "polyline", {
    points,
    fill: "none",
    stroke: "#c8202f",
    "stroke-width": 4,
    pathLength: 1, // lets the CSS animate the line being drawn
    class: "xp-line",
  });

  // 5. A dot for each project, with details on hover
  for (const d of data) {
    const dot = addShape(svg, "circle", {
      cx: getX(d.date),
      cy: getY(d.total),
      r: 4,
      fill: "#c8202f",
    });
    addShape(
      dot,
      "title",
      {},
      `${d.name}: ${Math.round(d.total / 1000)} kB total`,
    );
  }

  // 6. Highest XP label
  addShape(
    svg,
    "text",
    { x: padding, y: 20 },
    `${Math.round(maxXp / 1000)} kB`,
  );
}

export function drawAuditDonut(svg, done, received, ratio) {
  svg.replaceChildren();
  const total = done + received;
  if (total === 0) return;

  const donePercent = (done / total) * 100;
  const ring = { cx: 100, cy: 100, r: 70, fill: "none", "stroke-width": 25 };

  // 1. Full ring = received
  addShape(svg, "circle", { ...ring, stroke: "#0f7173" });

  // 2. Partial ring on top = done
  addShape(svg, "circle", {
    ...ring,
    stroke: "#c8202f",
    pathLength: 100,
    "stroke-dasharray": `${donePercent} 100`,
    transform: "rotate(-90 100 100)",
  });

  // 3. Ratio in the middle
  addShape(
    svg,
    "text",
    {
      x: 100,
      y: 108,
      "text-anchor": "middle",
      "font-size": 26,
    },
    ratio.toFixed(2),
  );

  // 4. Labels on the right
  addShape(
    svg,
    "text",
    { x: 210, y: 90, fill: "#c8202f" },
    `Done: ${Math.round(done / 1000)} kB`,
  );
  addShape(
    svg,
    "text",
    { x: 210, y: 120, fill: "#0f7173" },
    `Received: ${Math.round(received / 1000)} kB`,
  );
}
