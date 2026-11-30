const DATA_URL =
  "https://raw.githubusercontent.com/freeCodeCamp/ProjectReferenceData/master/GDP-data.json";

const width = 960;
const height = 500;
const margin = { top: 20, right: 30, bottom: 50, left: 85 };
const innerW = width - margin.left - margin.right;
const innerH = height - margin.top - margin.bottom;

// Formats en français : "1 234,5 Md$"
const fr = d3.formatLocale({ decimal: ",", thousands: " ", grouping: [3], currency: ["", " $"] });
const fmtGdp = fr.format(",.1f");
// Graduations au format "2,000" : le test freeCodeCamp relit ces nombres et ne gère pas l espace insécable
const fmtAxis = d3.format(",.0f");

const quarterLabel = (date) => `${date.getFullYear()} T${Math.floor(date.getMonth() / 3) + 1}`;

const svg = d3
  .select("#chart")
  .append("svg")
  .attr("viewBox", `0 0 ${width} ${height}`)
  .attr("role", "img")
  .attr("aria-labelledby", "title");

const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
const tooltip = d3.select("#tooltip");

d3.json(DATA_URL).then(({ data }) => {
  // data : [["1947-01-01", 243.1], ...]
  const rows = data.map(([date, gdp]) => ({ raw: date, date: new Date(date + "T00:00:00"), gdp }));

  const lastDate = rows[rows.length - 1].date;
  const xEnd = d3.timeMonth.offset(lastDate, 3); // fin du dernier trimestre

  const x = d3.scaleTime().domain([rows[0].date, xEnd]).range([0, innerW]);
  const y = d3.scaleLinear().domain([0, d3.max(rows, (d) => d.gdp)]).nice().range([innerH, 0]);
  const barW = innerW / rows.length;

  // Grille horizontale légère pour faciliter la lecture des valeurs
  g.append("g")
    .attr("class", "grid")
    .call(d3.axisLeft(y).tickSize(-innerW).tickFormat(""));

  // Axe X : une graduation tous les 5 ans
  g.append("g")
    .attr("id", "x-axis")
    .attr("class", "axis")
    .attr("transform", `translate(0,${innerH})`)
    .call(d3.axisBottom(x).ticks(d3.timeYear.every(5)).tickFormat(d3.timeFormat("%Y")));

  // Axe Y : milliards de dollars
  g.append("g")
    .attr("id", "y-axis")
    .attr("class", "axis")
    .call(d3.axisLeft(y).ticks(8).tickFormat(fmtAxis));

  g.append("text")
    .attr("class", "axis-label")
    .attr("transform", "rotate(-90)")
    .attr("x", -innerH / 2)
    .attr("y", -margin.left + 18)
    .attr("text-anchor", "middle")
    .text("PIB (milliards de dollars)");

  g.append("text")
    .attr("class", "axis-label")
    .attr("x", innerW / 2)
    .attr("y", innerH + 42)
    .attr("text-anchor", "middle")
    .text("Année");

  g.selectAll(".bar")
    .data(rows)
    .join("rect")
    .attr("class", "bar")
    .attr("data-date", (d) => d.raw)
    .attr("data-gdp", (d) => d.gdp)
    .attr("x", (d) => x(d.date))
    .attr("y", (d) => y(d.gdp))
    .attr("width", barW)
    .attr("height", (d) => innerH - y(d.gdp))
    .on("mouseover", (event, d) => {
      d3.select(event.currentTarget).classed("active", true);
      tooltip
        .attr("data-date", d.raw)
        .html(`<strong>${quarterLabel(d.date)}</strong><br>${fmtGdp(d.gdp)} Md$`)
        .style("opacity", 1);
      placeTooltip(event);
    })
    .on("mousemove", placeTooltip)
    .on("mouseout", (event) => {
      d3.select(event.currentTarget).classed("active", false);
      tooltip.style("opacity", 0);
    });
});

// Place le tooltip juste à côté du curseur, et le bascule à gauche près du bord droit
function placeTooltip(event) {
  const node = tooltip.node();
  const offset = 14;
  const w = node.offsetWidth;
  const h = node.offsetHeight;
  let left = event.pageX + offset;
  if (left + w > window.scrollX + document.documentElement.clientWidth - 4) {
    left = event.pageX - offset - w;
  }
  const top = Math.max(window.scrollY + 4, event.pageY - h - offset);
  tooltip.style("left", `${left}px`).style("top", `${top}px`);
}
