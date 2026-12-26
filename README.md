# Devang Portfolio

A lightweight personal portfolio built with semantic HTML, CSS, vanilla JavaScript, and editable JSON. No build step or framework is required.

## Run locally

Because the page fetches `data/portfolio.json`, serve the project through a local HTTP server rather than opening `index.html` directly.

For example, with Python installed:

```sh
python -m http.server 8000
```

Then open `http://localhost:8000`. You can also use the VS Code Live Server extension.

## Update your content

Edit [`data/portfolio.json`](data/portfolio.json). The page renders the skills, project cards, certifications, education, profile links, and contact details from this file. Social profile URLs are stored in the top-level `socialLinks` object.

- **Skills:** add or remove objects in `skills`. Each item has a `name` and optional `category`.
- **Projects:** the `projects` array contains exactly Airbnb Clone and BuildEstate. Each card has one GitHub link and one thumbnail source; its modal uses that same `thumbnail` value. No extra screenshots are needed or rendered. Both `thumbnail` values are currently `null` because the repositories do not contain suitable project screenshots. When you have real images, place them at `assets/projects/airbnb-clone.jpg` and `assets/projects/buildestate.jpg`, then set the corresponding JSON `thumbnail` paths. Until then, each card and modal show the same clearly labeled project-specific placeholder. The Airbnb Clone stack and listed booking features are based on its public README and source routes. BuildEstate's reviewed source includes property discovery/search, authentication, saved homes, owner listing tools, admin property review, and inquiries. No AI-property feature or live deployment was found in the reviewed BuildEstate routes, so neither is claimed here. Provide `contribution` details only when you can accurately describe your own work. Set `repository` and `liveDemo` to verified HTTPS URLs.
- **Photographs:** put your own portrait files at `assets/images/profile-main.jpg` and `assets/images/profile-about.jpg`, matching `owner.photos.hero.src` and `owner.photos.about.src`. Set each entry's `enabled` to `true` after placing the file; until then the page shows a labeled placeholder and avoids requesting a missing image. No stock or generated portraits are included.
- **Certifications:** the four current records use `title`, `organization`, `certificateId`, `credentialUrl`, and `thumbnail` in `certifications`. The card and preview modal use the same `thumbnail` path. The current images are at `assets/images/certificates/` using the certificate-specific filenames in the JSON; change only `thumbnail` to use another image. Missing images show a placeholder. Verification links open in a new tab. Optional PDF controls appear only when a real `pdfUrl` is provided; none are currently set.
- **Achievements:** add objects to the independent `achievements` array with `title`, `recognition`, `event`, `organization`, `date`, `description`, `supportingImage`, `verificationLink`, and optional `status`. Use `"status": "provisional"` to visibly flag unconfirmed details. The section and navigation link render automatically when the array has entries. The I2I finalist entry preserves the supplied event and location wording and remains provisional until those details are confirmed. PRAGATI, SANGUNEX, eRise, and KOSHFIN participation are not listed as awards.
- **Education:** update `education.cgpa`, `institution`, `expectedGraduation`, and other education fields.
- **Resume, LinkedIn, email:** `owner.resume` points to `assets/Resume/Devang_Resume.pdf`. Download and preview controls are enabled only after the same-origin PDF check succeeds. Preview opens the native browser PDF viewer with download and open-in-new-tab actions; zoom and page controls depend on browser support. Downloads use `Devang_Ghongade_Resume.pdf`; if the file is unavailable, the page shows an unavailable notice. Update LinkedIn under `socialLinks.linkedin` and email under `owner.email`. The current email and LinkedIn URL were supplied by Devang.
- **About and role:** update the text and profile data in `owner`.
- **About:** update `owner.intro`, `owner.aboutLead`, `owner.about`, and the `owner.focus` list.
- **GitHub/LeetCode:** `socialLinks` holds the profile URLs; `integrations` holds usernames used by the live data panels.

Use valid JSON (double quotes, no trailing commas). Frequently changed content should stay in this file; visual structure and styles live in `index.html` and `css/`.

## Live profile data and privacy

- **GitHub:** the frontend reads public profile, repository, and public-event data from GitHub's unauthenticated REST API. It displays up to five recently updated public repository names and links, latest public activity, repository count, follower count, and stars across the fetched public repositories. The full-year, weekday-aligned green contribution heatmap uses daily public contribution counts from `github-contributions-api.jogruber.de`, an unauthenticated community API backed by GitHub activity. Tooltips show the date and actual returned count. GitHub or the community API may rate-limit or be unavailable; the page shows an explicit message rather than invented activity.
- **LeetCode:** LeetCode does not provide a stable official public browser API for these statistics. The page tries the third-party, unofficial `alfa-leetcode-api.onrender.com` service, then `leetcode-api-faisalshohag.vercel.app` if that fails. Neither needs an API key; availability, CORS support, and data freshness remain outside this project's control. On failure, counts stay blank and the page explains that live stats are unavailable. Contest rating and activity are displayed only if returned by a provider; unavailable values are labeled as such. Do not treat these community services as authoritative.
- No API secrets are stored in the frontend.

The page uses Google Fonts when online, with local system-font fallbacks.

## Deploy

### Vercel

Import the repository into Vercel and deploy it as a static site. No build command, output directory, or `vercel.json` is needed; the project root contains `index.html`.

### GitHub Pages

Push the files to GitHub and enable GitHub Pages for the branch and root directory containing `index.html`. The project uses relative asset and data paths.

Before publishing, confirm that the email, resume, project links, certification details, and LinkedIn URL are information you actually want public.
