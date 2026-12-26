const leetcodeProviders = [
  {
    name: "LeetCode Stats API",
    url: (username) => `https://leetcode-api-faisalshohag.vercel.app/${encodeURIComponent(username)}`
  },
  {
    name: "Alfa LeetCode Stats API",
    url: (username) => `https://alfa-leetcode-api.onrender.com/${encodeURIComponent(username)}/solved`
  }
];

function setLeetcodeUnavailable(message) {
  document.querySelector("[data-lc-status]").textContent = message;
  document.querySelector("[data-lc-total-label]").textContent = "Live stats unavailable";
  document.querySelector("[data-lc-activity-total]").textContent = "Not available";
  const heatmap = document.querySelector("[data-lc-heatmap]");
  heatmap.replaceChildren();
  const unavailable = document.createElement("p");
  unavailable.className = "data-message";
  unavailable.textContent = "Submission activity is not available from the stats service.";
  heatmap.append(unavailable);
}

function renderLeetcodeActivity(calendar) {
  const root = document.querySelector("[data-lc-heatmap]");
  const total = document.querySelector("[data-lc-activity-total]");
  let submissions = calendar;
  if (typeof submissions === "string") {
    try {
      submissions = JSON.parse(submissions);
    } catch {
      throw new Error("LeetCode submission calendar was not valid JSON");
    }
  }
  if (!submissions || typeof submissions !== "object" || Array.isArray(submissions)) {
    total.textContent = "Not available";
    root.replaceChildren();
    const message = document.createElement("p");
    message.className = "data-message";
    message.textContent = "This provider does not return a submission calendar.";
    root.append(message);
    document.querySelector("[data-lc-activity]").textContent = "Not available";
    return;
  }
  const byDate = new Map();
  Object.entries(submissions).forEach(([timestamp, value]) => {
    const numericTimestamp = Number(timestamp);
    const count = Number(value);
    if (!Number.isFinite(numericTimestamp) || !Number.isFinite(count) || count < 0) return;
    const date = new Date(numericTimestamp * 1000).toISOString().slice(0, 10);
    byDate.set(date, (byDate.get(date) || 0) + count);
  });
  if (!byDate.size) {
    total.textContent = "Not available";
    root.replaceChildren();
    const message = document.createElement("p");
    message.className = "data-message";
    message.textContent = "The live stats response contains no submission activity calendar.";
    root.append(message);
    document.querySelector("[data-lc-activity]").textContent = "Not available";
    return;
  }
  const today = new Date();
  const lastDate = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  const firstDate = new Date(lastDate);
  firstDate.setUTCDate(firstDate.getUTCDate() - 364);
  const dailyEntries = [];
  let activeDays = 0;
  for (let day = 0; day < 365; day += 1) {
    const date = new Date(firstDate);
    date.setUTCDate(firstDate.getUTCDate() + day);
    const isoDate = date.toISOString().slice(0, 10);
    const count = byDate.get(isoDate) || 0;
    if (count > 0) activeDays += 1;
    dailyEntries.push({ date: isoDate, count });
  }
  total.textContent = `${activeDays} ACTIVE DAYS`;
  document.querySelector("[data-lc-activity]").textContent = `${activeDays} active days / year`;
  window.renderContributionHeatmap(root, dailyEntries, {
    ariaLabel: "LeetCode submissions during the past year. Each day shows the date and submission count on hover."
  });
}

async function fetchLeetcodeProvider(provider, username) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);
  try {
    const response = await fetch(provider.url(username), {
      headers: { Accept: "application/json" },
      signal: controller.signal
    });
    if (!response.ok) throw new Error(`${provider.name} returned ${response.status}`);
    const stats = await response.json();
    if (stats.status === "error" || stats.message) throw new Error(stats.message || `${provider.name} reported an error`);
    const total = stats.totalSolved ?? stats.solvedProblem;
    if (total === null || total === "" || total === undefined || !Number.isFinite(Number(total))) {
      throw new Error(`${provider.name} response did not contain usable profile data`);
    }
    return { stats, provider };
  } finally {
    clearTimeout(timeout);
  }
}

async function loadLeetcodeStats(username) {
  if (!username) {
    setLeetcodeUnavailable("LeetCode username is not configured.");
    return;
  }
  try {
    let fetched;
    const failures = [];
    for (const provider of leetcodeProviders) {
      try {
        fetched = await fetchLeetcodeProvider(provider, username);
        break;
      } catch (error) {
        failures.push(error);
      }
    }
    if (!fetched) throw new Error(failures.map((error) => error.message).join("; "));
    const { stats, provider } = fetched;
    const showNumber = (value) => value !== null && value !== "" && value !== undefined && Number.isFinite(Number(value)) ? String(Number(value)) : "—";
    document.querySelector("[data-lc-total]").textContent = showNumber(stats.totalSolved ?? stats.solvedProblem);
    document.querySelector("[data-lc-easy]").textContent = showNumber(stats.easySolved);
    document.querySelector("[data-lc-medium]").textContent = showNumber(stats.mediumSolved);
    document.querySelector("[data-lc-hard]").textContent = showNumber(stats.hardSolved);
    const rating = Number(stats.contestRating);
    document.querySelector("[data-lc-rating]").textContent = Number.isFinite(rating) && rating > 0 ? Math.round(rating).toLocaleString() : "Not available";
    renderLeetcodeActivity(stats.submissionCalendar);
    document.querySelector("[data-lc-total-label]").textContent = "Live public profile data";
    document.querySelector("[data-lc-status]").textContent = `Live counts provided by the unofficial ${provider.name}; activity is shown only when the API returns calendar data.`;
  } catch (error) {
    console.warn("Live LeetCode stats are unavailable.", error);
    setLeetcodeUnavailable("Live stats could not be loaded. The public stats services may be unavailable.");
  }
}

window.addEventListener("portfolio:ready", (event) => {
  loadLeetcodeStats(event.detail.integrations?.leetcodeUsername);
});
