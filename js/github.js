const githubApiBase = "https://api.github.com";
const githubContributionApi = "https://github-contributions-api.jogruber.de/v4";

function formatRelativeDate(dateString) {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "recently";
  const days = Math.max(0, Math.floor((Date.now() - date.getTime()) / 86400000));
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

async function githubRequest(path, signal) {
  const response = await fetch(`${githubApiBase}${path}`, {
    headers: { Accept: "application/vnd.github+json" },
    signal
  });
  if (!response.ok) throw new Error(`GitHub API request failed (${response.status})`);
  return response.json();
}

function renderGithubActivity(events, unavailable = false) {
  const root = document.querySelector("[data-github-activity]");
  root.replaceChildren();
  if (unavailable) {
    const message = document.createElement("p");
    message.className = "data-message";
    message.textContent = "Recent public activity is temporarily unavailable.";
    root.append(message);
    return;
  }
  const meaningfulEvents = (Array.isArray(events) ? events : [])
    .filter((event) => ["PushEvent", "PullRequestEvent", "IssuesEvent", "CreateEvent", "ReleaseEvent"].includes(event.type))
    .slice(0, 3);
  if (!meaningfulEvents.length) {
    const message = document.createElement("p");
    message.className = "data-message";
    message.textContent = "No recent public activity to display.";
    root.append(message);
    return;
  }
  meaningfulEvents.forEach((event) => {
    const row = document.createElement("div");
    row.className = "activity-item";
    const description = document.createElement("span");
    description.className = "activity-event";
    const repo = event.repo?.name?.split("/").pop() || "a repository";
    const actions = {
      PushEvent: `Pushed updates to ${repo}`,
      PullRequestEvent: `Worked on a pull request in ${repo}`,
      IssuesEvent: `Updated an issue in ${repo}`,
      CreateEvent: `Created something in ${repo}`,
      ReleaseEvent: `Published a release for ${repo}`
    };
    description.textContent = actions[event.type];
    const date = document.createElement("span");
    date.className = "activity-date";
    date.textContent = formatRelativeDate(event.created_at);
    row.append(description, date);
    root.append(row);
  });
}

function renderGithubRepositories(repositories, unavailable = false) {
  const root = document.querySelector("[data-github-repository-list]");
  root.replaceChildren();
  if (unavailable) {
    const message = document.createElement("p");
    message.className = "data-message";
    message.textContent = "Public repositories are temporarily unavailable.";
    root.append(message);
    return;
  }

  const visibleRepositories = (Array.isArray(repositories) ? repositories : [])
    .filter((repository) => repository && repository.private !== true && repository.name)
    .sort((left, right) => Date.parse(right.updated_at) - Date.parse(left.updated_at))
    .slice(0, 5);
  const entries = visibleRepositories.flatMap((repository) => {
    let url;
    try {
      url = new URL(repository.html_url);
    } catch {
      return [];
    }
    if (url.protocol !== "https:" || url.hostname !== "github.com") return [];

    const item = document.createElement("article");
    item.className = "github-repository-item";
    const link = document.createElement("a");
    link.className = "github-repository-name";
    link.href = url.href;
    link.target = "_blank";
    link.rel = "noreferrer";
    link.textContent = repository.name;
    const description = document.createElement("p");
    description.className = "github-repository-description";
    description.textContent = repository.description || "No repository description provided.";
    const meta = document.createElement("span");
    meta.className = "github-repository-meta";
    const stars = Number(repository.stargazers_count);
    const starLabel = Number.isFinite(stars) ? `${stars} ${stars === 1 ? "star" : "stars"}` : "Stars not reported";
    meta.textContent = `${starLabel} · updated ${formatRelativeDate(repository.updated_at)}`;
    item.append(link, description, meta);
    return [item];
  });

  if (!entries.length) {
    const message = document.createElement("p");
    message.className = "data-message";
    message.textContent = visibleRepositories.length
      ? "Repository links could not be validated."
      : "No public repositories to display.";
    root.append(message);
    return;
  }
  root.append(...entries);
}

async function loadGithubData(username) {
  if (!username) {
    document.querySelector("[data-github-bio]").textContent = "GitHub username is not configured.";
    renderGithubRepositories([], true);
    renderGithubActivity([], true);
    return;
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);
  try {
    const user = await githubRequest(`/users/${encodeURIComponent(username)}`, controller.signal);
    document.querySelector("[data-github-bio]").textContent = user.bio || "Public profile data is available. Visit GitHub to see more.";
    document.querySelector("[data-github-repos]").textContent = String(user.public_repos ?? "—");
    document.querySelector("[data-github-followers]").textContent = String(user.followers ?? "—");
    const pageCount = Math.ceil((Number(user.public_repos) || 0) / 100);
    const [repoResult, eventResult] = await Promise.allSettled([
      Promise.all(Array.from({ length: pageCount }, (_, index) =>
        githubRequest(`/users/${encodeURIComponent(username)}/repos?per_page=100&page=${index + 1}&sort=updated`, controller.signal)
      )),
      githubRequest(`/users/${encodeURIComponent(username)}/events/public?per_page=30`, controller.signal)
    ]);
    if (repoResult.status === "fulfilled") {
      const repositories = repoResult.value.flat();
      const stars = repositories.reduce((total, repo) => total + (Number(repo.stargazers_count) || 0), 0);
      document.querySelector("[data-github-stars]").textContent = String(stars);
      renderGithubRepositories(repositories);
    } else {
      console.warn("GitHub repository stars are unavailable.", repoResult.reason);
      renderGithubRepositories([], true);
    }
    if (eventResult.status === "fulfilled") renderGithubActivity(eventResult.value);
    else {
      console.warn("GitHub public activity is unavailable.", eventResult.reason);
      renderGithubActivity([], true);
    }
  } catch (error) {
    console.warn("Live GitHub profile data is unavailable.", error);
    document.querySelector("[data-github-bio]").textContent = "Live public profile data is temporarily unavailable.";
    renderGithubRepositories([], true);
    renderGithubActivity([], true);
  } finally {
    clearTimeout(timeout);
  }
}

async function loadGithubContributionGraph(username) {
  const root = document.querySelector("[data-github-heatmap]");
  const total = document.querySelector("[data-github-contribution-total]");
  if (!username) {
    root.replaceChildren();
    const message = document.createElement("p");
    message.className = "data-message";
    message.textContent = "GitHub username is not configured.";
    root.append(message);
    total.textContent = "Not available";
    return;
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(`${githubContributionApi}/${encodeURIComponent(username)}?y=last`, { signal: controller.signal });
    if (!response.ok) throw new Error(`Contribution service returned ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data.contributions)) throw new Error("Contribution response did not contain daily activity");
    const contributionTotal = Number(data.total?.lastYear);
    const count = Number.isFinite(contributionTotal)
      ? contributionTotal
      : data.contributions.reduce((sum, entry) => sum + (Number(entry.count) || 0), 0);
    total.textContent = `${count.toLocaleString()} CONTRIBUTIONS`;
    const rendered = window.renderContributionHeatmap(root, data.contributions, {
      ariaLabel: `GitHub contributions for ${username} during the last year. Each day shows the date and contribution count on hover.`,
      errorMessage: "GitHub contribution data could not be aligned to a calendar.",
      levelFor: (count) => count === 0 ? 0 : count <= 3 ? 1 : count <= 6 ? 2 : count <= 9 ? 3 : 4
    });
    if (!rendered) total.textContent = "Not available";
  } catch (error) {
    console.warn("Live GitHub contribution activity is unavailable.", error);
    root.replaceChildren();
    const message = document.createElement("p");
    message.className = "data-message";
    message.textContent = "Contribution activity could not be loaded. Visit GitHub to view the live profile.";
    root.append(message);
    total.textContent = "Not available";
  } finally {
    clearTimeout(timeout);
  }
}

window.addEventListener("portfolio:ready", (event) => {
  const { integrations = {} } = event.detail;
  loadGithubData(integrations.githubUsername);
  loadGithubContributionGraph(integrations.githubUsername);
});
