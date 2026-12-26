function renderContributionHeatmap(root, entries, options = {}) {
  root.replaceChildren();
  if (!Array.isArray(entries) || entries.length === 0) {
    const message = document.createElement("p");
    message.className = "data-message";
    message.textContent = options.emptyMessage || "Contribution activity is not available.";
    root.append(message);
    return false;
  }

  const contributions = new Map(entries.map((entry) => [entry.date, entry]));
  const dates = entries.map((entry) => entry.date).sort();
  const firstDate = new Date(`${dates[0]}T00:00:00Z`);
  const lastDate = new Date(`${dates[dates.length - 1]}T00:00:00Z`);
  if (Number.isNaN(firstDate.getTime()) || Number.isNaN(lastDate.getTime())) {
    const message = document.createElement("p");
    message.className = "data-message";
    message.textContent = options.errorMessage || "Contribution activity has an invalid date range.";
    root.append(message);
    return false;
  }

  const startDate = new Date(firstDate);
  startDate.setUTCDate(startDate.getUTCDate() - startDate.getUTCDay());
  const dayCount = Math.floor((lastDate - startDate) / 86400000) + 1;
  const weekCount = Math.ceil(dayCount / 7);
  const weeks = Array.from({ length: weekCount }, () => []);
  const maximum = Math.max(0, ...entries.map((entry) => Number(entry.count) || 0));
  const levelFor = options.levelFor || ((count, suppliedLevel) => (
    Number.isInteger(suppliedLevel) ? Math.min(4, Math.max(0, suppliedLevel)) :
      count === 0 ? 0 : count <= maximum * 0.25 ? 1 : count <= maximum * 0.5 ? 2 : count <= maximum * 0.75 ? 3 : 4
  ));
  const weekdayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const formatter = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

  for (let offset = 0; offset < dayCount; offset += 1) {
    const date = new Date(startDate);
    date.setUTCDate(startDate.getUTCDate() + offset);
    const isoDate = date.toISOString().slice(0, 10);
    const entry = contributions.get(isoDate);
    if (!entry) {
      weeks[Math.floor(offset / 7)].push(null);
      continue;
    }
    const count = Number(entry.count);
    if (!Number.isFinite(count) || count < 0) {
      weeks[Math.floor(offset / 7)].push(null);
      continue;
    }
    const dateLabel = formatter.format(date);
    const countLabel = `${count} ${count === 1 ? "contribution" : "contributions"}`;
    weeks[Math.floor(offset / 7)].push({
      date: isoDate,
      day: weekdayNames[date.getUTCDay()],
      count,
      level: levelFor(count, entry.level),
      label: `${dateLabel}: ${countLabel}`
    });
  }

  const figure = document.createElement("div");
  figure.className = "heatmap-figure";
  const scroll = document.createElement("div");
  scroll.className = "heatmap-scroll";
  scroll.tabIndex = 0;
  scroll.setAttribute("role", "region");
  scroll.setAttribute("aria-label", options.ariaLabel || "Contribution activity heatmap. Scroll horizontally to explore dates.");
  const layout = document.createElement("div");
  layout.className = "heatmap-layout";
  const weekdays = document.createElement("div");
  weekdays.className = "heatmap-weekday-labels";
  weekdays.setAttribute("aria-hidden", "true");
  ["", "Mon", "", "Wed", "", "Fri", ""].forEach((label) => {
    const item = document.createElement("span");
    item.textContent = label;
    weekdays.append(item);
  });
  const calendar = document.createElement("div");
  calendar.className = "heatmap-calendar";
  calendar.style.setProperty("--week-count", weekCount);

  const monthLabels = document.createElement("div");
  monthLabels.className = "heatmap-months";
  monthLabels.style.setProperty("--week-count", weekCount);
  const monthWeeks = new Map();
  weeks.forEach((week, weekIndex) => {
    const firstEntry = week.find(Boolean);
    if (firstEntry && weekIndex === 0) monthWeeks.set(firstEntry.date.slice(0, 7), weekIndex);
    week.forEach((entry) => {
      if (entry && entry.date.endsWith("-01")) monthWeeks.set(entry.date.slice(0, 7), weekIndex);
    });
  });
  monthWeeks.forEach((weekIndex, month) => {
    const label = document.createElement("span");
    label.className = "heatmap-month";
    label.style.gridColumn = String(weekIndex + 1);
    label.textContent = new Intl.DateTimeFormat(undefined, { month: "short", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));
    monthLabels.append(label);
  });
  calendar.append(monthLabels);

  const weekColumns = document.createElement("div");
  weekColumns.className = "heatmap-weeks";
  weekColumns.style.setProperty("--week-count", weekCount);
  weeks.forEach((week) => {
    const column = document.createElement("div");
    column.className = "heatmap-week";
    for (let dayIndex = 0; dayIndex < 7; dayIndex += 1) {
      const cell = document.createElement("span");
      cell.className = "heatmap-day";
      const entry = week[dayIndex];
      if (entry) {
        cell.dataset.level = String(entry.level);
        cell.title = entry.label;
        cell.setAttribute("aria-label", entry.label);
        cell.setAttribute("role", "img");
        cell.tabIndex = 0;
        cell.dataset.date = entry.date;
        cell.dataset.count = String(entry.count);
      } else {
        cell.dataset.level = "empty";
        cell.setAttribute("aria-hidden", "true");
      }
      column.append(cell);
    }
    weekColumns.append(column);
  });
  calendar.append(weekColumns);
  layout.append(weekdays, calendar);
  scroll.append(layout);

  const footer = document.createElement("div");
  footer.className = "heatmap-footer";
  footer.setAttribute("aria-label", "Contribution intensity legend");
  const less = document.createElement("span");
  less.textContent = "Less";
  footer.append(less);
  for (let level = 0; level <= 4; level += 1) {
    const swatch = document.createElement("span");
    swatch.className = "heatmap-day heatmap-legend-swatch";
    swatch.dataset.level = String(level);
    swatch.setAttribute("aria-hidden", "true");
    footer.append(swatch);
  }
  const more = document.createElement("span");
  more.textContent = "More";
  footer.append(more);

  const hint = document.createElement("p");
  hint.className = "heatmap-hint";
  hint.textContent = "Hover or focus a day to see its date and contribution count.";
  figure.append(scroll, footer, hint);
  root.append(figure);
  return true;
}

window.renderContributionHeatmap = renderContributionHeatmap;
