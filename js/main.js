const dataUrl = new URL("../data/portfolio.json", document.currentScript.src);

function setText(selector, value) {
  document.querySelectorAll(selector).forEach((element) => {
    element.textContent = value == null || value === "" ? "" : String(value);
  });
}

function setOptionalLink(selector, url, missingSelector) {
  const links = document.querySelectorAll(selector);
  links.forEach((link) => {
    if (url) {
      link.href = url;
      link.hidden = false;
    } else {
      link.hidden = true;
    }
  });
  if (missingSelector) {
    document.querySelectorAll(missingSelector).forEach((element) => { element.hidden = Boolean(url); });
  }
}

function safeExternalUrl(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function renderSkills(skills) {
  const root = document.querySelector("[data-skills-grid]");
  root.replaceChildren();
  if (!Array.isArray(skills) || skills.length === 0) {
    root.innerHTML = '<p class="empty-skills">Skills will be added soon.</p>';
    return;
  }
  skills.forEach((skill, index) => {
    const card = document.createElement("article");
    card.className = "skill-card reveal";
    card.innerHTML = `<span class="skill-number">${String(index + 1).padStart(2, "0")}</span><div><span class="skill-name"></span><span class="skill-category"></span></div><span class="skill-accent" aria-hidden="true"></span>`;
    card.querySelector(".skill-name").textContent = skill.name || "Skill";
    card.querySelector(".skill-category").textContent = (skill.category || "SKILL").toUpperCase();
    root.append(card);
  });
}

function safeAssetUrl(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value, location.href);
    if (url.protocol === "https:" || url.origin === location.origin) return url.href;
  } catch {
    return null;
  }
  return null;
}

async function configureResumeLink(source) {
  const link = document.querySelector("[data-resume-link]");
  const previewButton = document.querySelector("[data-resume-preview]");
  const fallback = document.querySelector("[data-resume-missing]");
  link.hidden = true;
  link.removeAttribute("href");
  link.removeAttribute("download");
  previewButton.hidden = true;
  fallback.textContent = "Checking resume…";
  fallback.hidden = false;

  const resumeUrl = safeAssetUrl(source);
  if (!resumeUrl || new URL(resumeUrl).origin !== location.origin) {
    fallback.textContent = "Resume unavailable";
    console.warn("Resume path is missing or is not a same-origin asset.", source);
    return;
  }

  try {
    const response = await fetch(resumeUrl, { method: "HEAD" });
    if (!response.ok) throw new Error(`Resume request returned ${response.status}`);
    const contentType = response.headers.get("content-type")?.split(";")[0].toLowerCase();
    if (contentType && contentType !== "application/pdf" && contentType !== "application/octet-stream") {
      throw new Error(`Unexpected resume content type: ${contentType}`);
    }
    link.href = resumeUrl;
    link.download = "Devang_Ghongade_Resume.pdf";
    link.hidden = false;
    previewButton.hidden = false;
    fallback.hidden = true;
  } catch (error) {
    fallback.textContent = "Resume unavailable";
    fallback.hidden = false;
    console.warn("Resume file is unavailable. Check owner.resume in portfolio.json.", error);
  }
}

let resumeDialogReturnFocus = null;
let resumeDialogClosing = false;
let resumeDialogCloseTimer = null;

function openResumeDialog(trigger) {
  const dialog = document.querySelector("[data-resume-dialog]");
  const downloadLink = document.querySelector("[data-resume-link]");
  const resumeUrl = safeAssetUrl(downloadLink.href);
  if (!resumeUrl || downloadLink.hidden) return;

  resumeDialogReturnFocus = trigger;
  resumeDialogClosing = false;
  window.clearTimeout(resumeDialogCloseTimer);
  dialog.classList.remove("is-closing");

  const modalDownloadLink = document.querySelector("[data-resume-modal-download]");
  const openLink = document.querySelector("[data-resume-modal-open]");
  const frame = document.querySelector("[data-resume-frame]");
  modalDownloadLink.href = resumeUrl;
  modalDownloadLink.download = downloadLink.download;
  openLink.href = resumeUrl;
  if (frame.src !== resumeUrl) frame.src = resumeUrl;

  if (!dialog.open) dialog.showModal();
  document.body.classList.add("project-dialog-open");
  document.querySelector("[data-resume-modal-close]").focus();
}

function closeResumeDialog() {
  const dialog = document.querySelector("[data-resume-dialog]");
  if (!dialog.open || resumeDialogClosing) return;
  resumeDialogClosing = true;
  dialog.classList.add("is-closing");
  resumeDialogCloseTimer = window.setTimeout(() => dialog.close(), 170);
}

function handleResumeFrameKeydown(event) {
  if (event.key === "Escape" && document.querySelector("[data-resume-dialog]").open) {
    event.preventDefault();
    closeResumeDialog();
  }
}

function initializeResumeDialog() {
  const dialog = document.querySelector("[data-resume-dialog]");
  const frame = document.querySelector("[data-resume-frame]");
  frame.addEventListener("load", () => {
    const frameDocument = frame.contentDocument;
    if (frameDocument) frameDocument.addEventListener("keydown", handleResumeFrameKeydown, true);
  });
  document.querySelector("[data-resume-preview]").addEventListener("click", (event) => {
    openResumeDialog(event.currentTarget);
  });
  document.querySelector("[data-resume-modal-close]").addEventListener("click", closeResumeDialog);
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeResumeDialog();
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeResumeDialog();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && dialog.open) {
      event.preventDefault();
      closeResumeDialog();
    }
  }, true);
  dialog.addEventListener("close", () => {
    document.body.classList.remove("project-dialog-open");
    dialog.classList.remove("is-closing");
    resumeDialogClosing = false;
    if (resumeDialogReturnFocus?.isConnected) resumeDialogReturnFocus.focus();
  });
}

function getProjectThumbnail(project) {
  return safeAssetUrl(project.thumbnail);
}

function addListItems(root, items) {
  root.replaceChildren();
  (Array.isArray(items) ? items : []).filter(Boolean).forEach((value) => {
    const item = document.createElement("li");
    item.textContent = value;
    root.append(item);
  });
}

function setProjectModalSection(sectionSelector, contentSelector, value, missingText) {
  const section = document.querySelector(sectionSelector);
  const content = document.querySelector(contentSelector);
  section.hidden = false;
  if (Array.isArray(value)) {
    addListItems(content, value);
    if (!content.children.length) {
      const empty = document.createElement("li");
      empty.className = "project-modal-empty";
      empty.textContent = missingText;
      content.append(empty);
    }
  } else {
    content.textContent = value || missingText;
  }
}

function getProjectMark(project) {
  if (project.slug === "buildestate") return "BE";
  return project.name?.trim().charAt(0).toUpperCase() || "P";
}

let projectDialogReturnFocus = null;
let projectDialogClosing = false;
let projectDialogCloseTimer = null;

function openProjectDialog(project, trigger) {
  const dialog = document.querySelector("[data-project-dialog]");
  const thumbnail = getProjectThumbnail(project);
  const overview = project.overview || project.description;
  projectDialogReturnFocus = trigger;
  projectDialogClosing = false;
  window.clearTimeout(projectDialogCloseTimer);
  dialog.classList.remove("is-closing");
  setText("[data-modal-number]", project.number || "");
  setText("[data-modal-category]", project.category || "PROJECT");
  setText("[data-modal-title]", project.name || "Project details");
  setText("[data-modal-description]", project.description || "Project description has not been added yet.");
  setText("[data-modal-overview]", overview || "Project details have not been added yet.");
  setProjectModalSection("[data-modal-problem-section]", "[data-modal-problem]", project.problem, "Problem statement not provided yet.");
  setProjectModalSection("[data-modal-solution-section]", "[data-modal-solution]", project.solution, "Solution details not provided yet.");
  setProjectModalSection("[data-modal-contribution-section]", "[data-modal-contribution]", project.contribution, "Contribution details have not been documented separately.");
  setProjectModalSection("[data-modal-features-section]", "[data-modal-features]", project.features, "Feature details not provided yet.");
  setProjectModalSection("[data-modal-highlights-section]", "[data-modal-highlights]", project.developmentHighlights, "Development highlights not provided yet.");
  const technologiesSection = document.querySelector("[data-modal-technologies-section]");
  const technologies = document.querySelector("[data-modal-technologies]");
  const projectTechnologies = Array.isArray(project.technologies) ? project.technologies.filter(Boolean) : [];
  technologiesSection.hidden = false;
  technologies.replaceChildren();
  if (!projectTechnologies.length) {
    const empty = document.createElement("span");
    empty.className = "project-modal-empty";
    empty.textContent = "Technology stack not provided yet.";
    technologies.append(empty);
  }
  projectTechnologies.forEach((technology) => {
    const tag = document.createElement("span");
    tag.className = "tech-tag";
    tag.textContent = technology;
    technologies.append(tag);
  });

  const modalVisual = document.querySelector("[data-modal-project-visual]");
  modalVisual.dataset.thumbnail = thumbnail || "";
  document.querySelector("[data-modal-placeholder-mark]").textContent = getProjectMark(project);
  setProjectImage(thumbnail, project.name, document.querySelector("[data-modal-image]"), document.querySelector("[data-modal-image-placeholder]"));

  const repository = safeExternalUrl(project.repository);
  const repositoryLink = document.querySelector("[data-modal-repository]");
  const repositoryMissing = document.querySelector("[data-modal-repository-missing]");
  repositoryLink.hidden = !repository;
  repositoryMissing.hidden = Boolean(repository);
  if (repository) repositoryLink.href = repository;
  const liveDemo = safeExternalUrl(project.liveDemo);
  const liveLink = document.querySelector("[data-modal-live]");
  liveLink.hidden = !liveDemo;
  if (liveDemo) liveLink.href = liveDemo;

  if (!dialog.open) dialog.showModal();
  document.body.classList.add("project-dialog-open");
  document.querySelector("[data-modal-close]").focus();
}

function setProjectImage(source, alt, image, placeholder) {
  image.hidden = true;
  placeholder.hidden = false;
  image.onload = () => {
    image.hidden = false;
    placeholder.hidden = true;
  };
  image.onerror = () => {
    image.hidden = true;
    placeholder.hidden = false;
  };
  image.alt = alt || "Project screenshot";
  if (source) image.src = safeAssetUrl(source) || "";
  else image.removeAttribute("src");
}

function addProjectThumbnailFallback(visual, project) {
  const placeholder = document.createElement("div");
  placeholder.className = "project-placeholder";
  placeholder.innerHTML = '<div class="project-placeholder-mark" aria-hidden="true"></div><span class="project-placeholder-label">PROJECT THUMBNAIL NOT ADDED</span>';
  placeholder.querySelector(".project-placeholder-mark").textContent = getProjectMark(project);
  visual.append(placeholder);
}

function closeProjectDialog() {
  const dialog = document.querySelector("[data-project-dialog]");
  if (!dialog.open || projectDialogClosing) return;
  projectDialogClosing = true;
  dialog.classList.add("is-closing");
  projectDialogCloseTimer = window.setTimeout(() => dialog.close(), 170);
}

function initializeProjectDialog() {
  const dialog = document.querySelector("[data-project-dialog]");
  document.querySelector("[data-modal-close]").addEventListener("click", closeProjectDialog);
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeProjectDialog();
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeProjectDialog();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && dialog.open) {
      event.preventDefault();
      closeProjectDialog();
    }
  }, true);
  dialog.addEventListener("close", () => {
    document.body.classList.remove("project-dialog-open");
    dialog.classList.remove("is-closing");
    projectDialogClosing = false;
    if (projectDialogReturnFocus?.isConnected) projectDialogReturnFocus.focus();
  });
}

let certificateDialogReturnFocus = null;
let certificateDialogClosing = false;
let certificateDialogCloseTimer = null;

function openCertificateDialog(certificate, trigger) {
  const dialog = document.querySelector("[data-certificate-dialog]");
  const image = document.querySelector("[data-certificate-modal-image]");
  const placeholder = document.querySelector("[data-certificate-modal-placeholder]");
  const verificationUrl = safeExternalUrl(certificate.credentialUrl);
  certificateDialogReturnFocus = trigger;
  certificateDialogClosing = false;
  window.clearTimeout(certificateDialogCloseTimer);
  dialog.classList.remove("is-closing");
  setText("[data-certificate-modal-title]", certificate.title || "Certificate preview");
  setText("[data-certificate-modal-id]", certificate.certificateId ? `Certificate ID: ${certificate.certificateId}` : "Certificate ID not provided");
  setCertificateImage(certificate.thumbnail, certificate.title, image, placeholder);
  dialog.dataset.imageSource = safeAssetUrl(certificate.thumbnail) || "";

  const verificationLink = document.querySelector("[data-certificate-modal-verify]");
  verificationLink.hidden = !verificationUrl;
  if (verificationUrl) verificationLink.href = verificationUrl;

  if (!dialog.open) dialog.showModal();
  document.body.classList.add("project-dialog-open");
  document.querySelector("[data-certificate-modal-close]").focus();
}

function setCertificateImage(source, title, image, placeholder) {
  image.hidden = true;
  placeholder.hidden = false;
  image.alt = title ? `${title} certificate` : "Certificate preview";
  image.onload = () => {
    image.hidden = false;
    placeholder.hidden = true;
  };
  image.onerror = () => {
    image.hidden = true;
    placeholder.hidden = false;
  };
  const imageUrl = safeAssetUrl(source);
  if (imageUrl) image.src = imageUrl;
  else image.removeAttribute("src");
  if (image.complete && image.naturalWidth > 0) {
    image.hidden = false;
    placeholder.hidden = true;
  }
}

function closeCertificateDialog() {
  const dialog = document.querySelector("[data-certificate-dialog]");
  if (!dialog.open || certificateDialogClosing) return;
  certificateDialogClosing = true;
  dialog.classList.add("is-closing");
  certificateDialogCloseTimer = window.setTimeout(() => dialog.close(), 170);
}

function initializeCertificateDialog() {
  const dialog = document.querySelector("[data-certificate-dialog]");
  document.querySelector("[data-certificate-modal-close]").addEventListener("click", closeCertificateDialog);
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeCertificateDialog();
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeCertificateDialog();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && dialog.open) {
      event.preventDefault();
      closeCertificateDialog();
    }
  }, true);
  dialog.addEventListener("close", () => {
    document.body.classList.remove("project-dialog-open");
    dialog.classList.remove("is-closing");
    certificateDialogClosing = false;
    if (certificateDialogReturnFocus?.isConnected) certificateDialogReturnFocus.focus();
  });
}

function renderProjects(projects) {
  const root = document.querySelector("[data-projects-list]");
  root.replaceChildren();
  if (!Array.isArray(projects) || projects.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-project";
    empty.textContent = "Projects will be added soon.";
    root.append(empty);
    return;
  }
  projects.forEach((project, index) => {
    const article = document.createElement("article");
    article.className = "project-card reveal";
    const thumbnail = getProjectThumbnail(project);
    const visual = document.createElement("div");
    visual.className = "project-visual";
    visual.dataset.projectSlug = project.slug || "";
    visual.dataset.thumbnail = thumbnail || "";
    if (thumbnail) {
      visual.dataset.hasImage = "true";
      const image = document.createElement("img");
      image.className = "project-screenshot";
      image.src = thumbnail;
      image.alt = `${project.name || "Project"} thumbnail`;
      image.loading = "lazy";
      image.addEventListener("error", () => {
        visual.dataset.hasImage = "false";
        image.remove();
        addProjectThumbnailFallback(visual, project);
      }, { once: true });
      visual.append(image);
    } else {
      addProjectThumbnailFallback(visual, project);
    }

    const content = document.createElement("div");
    content.className = "project-content";
    content.innerHTML = `<div class="project-topline"><span class="mono"></span><span class="mono"></span></div><h3></h3><p class="project-description"></p><div class="project-card-actions"><span class="project-view-details">View Details ↗</span></div>`;
    content.querySelector(".project-topline span:first-child").textContent = project.category || "PROJECT";
    content.querySelector(".project-topline span:last-child").textContent = project.number || String(index + 1).padStart(2, "0");
    content.querySelector("h3").textContent = project.name || "Untitled project";
    content.querySelector(".project-description").textContent = project.description || "Project overview has not been added yet.";
    const cardActions = content.querySelector(".project-card-actions");
    const repository = safeExternalUrl(project.repository);
    if (repository) {
      const repositoryLink = document.createElement("a");
      repositoryLink.className = "project-repository-link";
      repositoryLink.href = repository;
      repositoryLink.target = "_blank";
      repositoryLink.rel = "noreferrer";
      repositoryLink.textContent = "GitHub repository ↗";
      cardActions.prepend(repositoryLink);
    } else {
      const repositoryMissing = document.createElement("span");
      repositoryMissing.className = "project-repository-missing";
      repositoryMissing.textContent = "GitHub repository unavailable";
      cardActions.prepend(repositoryMissing);
    }

    const openButton = document.createElement("button");
    openButton.className = "project-card-trigger";
    openButton.type = "button";
    openButton.setAttribute("aria-label", `View details for ${project.name || "project"}`);
    openButton.setAttribute("aria-haspopup", "dialog");
    openButton.addEventListener("click", () => openProjectDialog(project, openButton));
    article.append(visual, content, openButton);
    root.append(article);
  });
}

function renderCertifications(certifications) {
  const root = document.querySelector("[data-certifications-list]");
  root.replaceChildren();
  const entries = Array.isArray(certifications) ? certifications : [];
  setText("[data-certification-count]", `${String(entries.length).padStart(2, "0")} ${entries.length === 1 ? "ENTRY" : "ENTRIES"}`);
  if (!entries.length) {
    const empty = document.createElement("p");
    empty.className = "empty-certification";
    empty.textContent = "Certifications will be added here.";
    root.append(empty);
    return;
  }
  entries.forEach((certificate) => {
    const card = document.createElement("article");
    card.className = "certification-card reveal";
    const thumbnail = document.createElement("div");
    thumbnail.className = "certificate-thumbnail";
    const image = document.createElement("img");
    image.loading = "eager";
    const placeholder = document.createElement("span");
    placeholder.className = "certificate-preview-placeholder";
    placeholder.textContent = "CERTIFICATE IMAGE NOT PROVIDED";
    thumbnail.append(image, placeholder);
    setCertificateImage(certificate.thumbnail, certificate.title, image, placeholder);
    thumbnail.dataset.imageSource = safeAssetUrl(certificate.thumbnail) || "";

    const info = document.createElement("div");
    info.className = "certification-info";
    const title = document.createElement("h3");
    title.textContent = certificate.title || "Certificate title to be added";
    const issuer = document.createElement("p");
    issuer.className = "certificate-issuer";
    issuer.textContent = certificate.organization || certificate.issuer || "Organization not provided";
    info.append(title, issuer);
    if (certificate.certificateId) {
      const certificateId = document.createElement("p");
      certificateId.className = "certificate-id";
      certificateId.textContent = `Certificate ID: ${certificate.certificateId}`;
      info.append(certificateId);
    }
    const dateValue = certificate.date || certificate.completionDate;
    if (dateValue) {
      const date = document.createElement("p");
      date.className = "certificate-date";
      date.textContent = dateValue;
      info.append(date);
    }
    if (certificate.description) {
      const description = document.createElement("p");
      description.className = "certification-description";
      description.textContent = certificate.description;
      info.append(description);
    }

    const actions = document.createElement("div");
    actions.className = "certificate-actions";
    const previewButton = document.createElement("button");
    previewButton.className = "certificate-action button button-primary";
    previewButton.type = "button";
    previewButton.setAttribute("aria-haspopup", "dialog");
    previewButton.textContent = "Preview Certificate";
    previewButton.addEventListener("click", () => openCertificateDialog(certificate, previewButton));
    actions.append(previewButton);

    const pdfUrl = safeAssetUrl(certificate.pdfUrl);
    if (pdfUrl) {
      const viewLink = document.createElement("a");
      viewLink.className = "certificate-action button button-primary";
      viewLink.href = pdfUrl;
      viewLink.target = "_blank";
      viewLink.rel = "noreferrer";
      viewLink.textContent = "View Certificate";
      const downloadLink = document.createElement("a");
      downloadLink.className = "certificate-action button button-quiet";
      downloadLink.href = pdfUrl;
      downloadLink.download = decodeURIComponent(new URL(pdfUrl).pathname.split("/").pop() || "certificate.pdf");
      downloadLink.textContent = "Download Certificate";
      actions.append(viewLink, downloadLink);
    }
    const verificationUrl = safeExternalUrl(certificate.credentialUrl);
    if (verificationUrl) {
      const credential = document.createElement("a");
      credential.className = "certificate-action button button-primary certificate-verify";
      credential.href = verificationUrl;
      credential.target = "_blank";
      credential.rel = "noopener noreferrer";
      credential.textContent = "Verify Certificate";
      actions.append(credential);
    }
    card.append(thumbnail, info, actions);
    root.append(card);
  });
}

function renderAchievements(achievements) {
  const section = document.querySelector("[data-achievements-section]");
  const root = document.querySelector("[data-achievements-list]");
  root.replaceChildren();
  const entries = Array.isArray(achievements) ? achievements : [];
  section.hidden = entries.length === 0;
  document.querySelectorAll("[data-achievements-nav]").forEach((link) => { link.hidden = entries.length === 0; });
  setText("[data-achievement-count]", `${String(entries.length).padStart(2, "0")} ${entries.length === 1 ? "ENTRY" : "ENTRIES"}`);
  entries.forEach((achievement) => {
    const card = document.createElement("article");
    card.className = "achievement-card";
    if (achievement.supportingImage) {
      const image = document.createElement("img");
      image.className = "achievement-image";
      image.src = achievement.supportingImage;
      image.alt = achievement.title ? `${achievement.title} supporting image` : "Achievement supporting image";
      image.loading = "lazy";
      card.append(image);
    }
    const title = document.createElement("h4");
    title.textContent = achievement.title || "Achievement";
    const details = document.createElement("p");
    details.textContent = [achievement.recognition, achievement.event, achievement.organization, achievement.date, achievement.description]
      .filter(Boolean)
      .filter((value, index, values) => values.indexOf(value) === index && !achievement.title?.includes(value))
      .join(" · ");
    card.append(title, details);
    if (achievement.status === "provisional") {
      const status = document.createElement("span");
      status.className = "achievement-status";
      status.textContent = "PROVISIONAL · CONFIRM DETAILS BEFORE PUBLISHING";
      card.append(status);
    }
    const verificationLink = safeExternalUrl(achievement.verificationLink);
    if (verificationLink) {
      const link = document.createElement("a");
      link.href = verificationLink;
      link.target = "_blank";
      link.rel = "noreferrer";
      link.textContent = "Verify achievement ↗";
      card.append(link);
    }
    root.append(card);
  });
}

function populatePortfolio(data) {
  const owner = data.owner || {};
  const education = data.education || {};
  const social = data.socialLinks || owner.social || {};
  document.querySelectorAll("[data-owner-name]").forEach((element) => { element.textContent = owner.displayName || owner.fullName || "Portfolio"; });
  setText("[data-owner-full-name]", owner.fullName);
  setText("[data-title]", owner.title);
  setText("[data-hero-status]", owner.status || "Developer & designer");
  setText("[data-hero-intro]", owner.intro);
  setText("[data-about-lead]", owner.aboutLead);
  setText("[data-about-body]", owner.about);
  const aboutFocus = document.querySelector("[data-about-focus]");
  aboutFocus.replaceChildren();
  (Array.isArray(owner.focus) ? owner.focus : []).forEach((focus) => {
    const tag = document.createElement("span");
    tag.className = "about-focus-tag";
    tag.textContent = focus;
    aboutFocus.append(tag);
  });
  document.querySelectorAll("[data-portrait]").forEach((portrait) => {
    const image = portrait.querySelector("[data-portrait-image]");
    const fallback = portrait.querySelector("[data-portrait-fallback]");
    const photo = owner.photos?.[portrait.dataset.portrait];
    const source = typeof photo === "string" ? photo : photo?.src;
    const pathLabel = portrait.querySelector("[data-portrait-path]");
    if (pathLabel) pathLabel.textContent = source || "Add a photo path to portfolio.json";
    if (!source || (typeof photo === "object" && photo.enabled !== true)) return;
    image.alt = `${owner.fullName || "Portfolio owner"} portrait`;
    image.addEventListener("load", () => {
      image.hidden = false;
      fallback.hidden = true;
      portrait.classList.add("photo-loaded");
    }, { once: true });
    image.addEventListener("error", () => {
      image.hidden = true;
      fallback.hidden = false;
      console.info(`Personal photo not found at ${source}. Add your own image at this path.`);
    }, { once: true });
    const showPhoto = () => { image.src = source; };
    if (new URL(source, location.href).origin === location.origin) {
      fetch(source, { method: "HEAD" }).then((response) => {
        if (!response.ok) throw new Error(`Image request returned ${response.status}`);
        const contentType = response.headers.get("content-type");
        if (contentType && !contentType.startsWith("image/")) throw new Error("Configured portrait is not an image");
        showPhoto();
      }).catch(() => {
        image.hidden = true;
        fallback.hidden = false;
        console.info(`Personal photo not found at ${source}. Add your own image at this path.`);
      });
    } else {
      showPhoto();
    }
  });
  setText("[data-education-short]", education.shortDegree || education.degree);
  setText("[data-expected-year]", education.expectedGraduation);
  setText("[data-cgpa]", education.cgpa);
  setText("[data-education-degree]", education.degree);
  setText("[data-college]", education.institution);
  setText("[data-education-location]", education.location);
  setText("[data-education-years]", education.startYear && education.expectedGraduation ? `${education.startYear} — ${education.expectedGraduation}` : `Expected ${education.expectedGraduation || "graduation date not set"}`);
  setText("[data-cgpa-pill]", education.cgpa);
  setText(".footer-year", `© ${new Date().getFullYear()}`);
  const githubUrl = safeExternalUrl(social.github);
  const linkedInUrl = safeExternalUrl(social.linkedin);
  const leetcodeUrl = safeExternalUrl(social.leetcode);
  setOptionalLink("[data-github-link]", githubUrl);
  setOptionalLink("[data-linkedin-link]", linkedInUrl, "[data-linkedin-missing]");
  setOptionalLink("[data-contact-linkedin]", linkedInUrl, "[data-contact-linkedin-missing]");
  setOptionalLink("[data-contact-github]", githubUrl);
  setOptionalLink("[data-leetcode-link]", leetcodeUrl);
  setText("[data-github-handle]", githubUrl ? `@${data.integrations?.githubUsername || ""}` : "Profile URL not added");
  setText("[data-leetcode-handle]", leetcodeUrl ? `@${data.integrations?.leetcodeUsername || ""}` : "Profile URL not added");
  configureResumeLink(owner.resume);
  const emailLink = document.querySelector("[data-email-link]");
  const emailMissing = document.querySelector("[data-email-missing]");
  if (owner.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(owner.email)) {
    emailLink.href = `mailto:${owner.email}`;
    emailLink.textContent = owner.email;
    emailLink.hidden = false;
    emailMissing.hidden = true;
  } else {
    emailLink.hidden = true;
    emailMissing.hidden = false;
  }
  renderSkills(data.skills);
  renderProjects(data.projects);
  renderCertifications(data.certifications);
  renderAchievements(data.achievements);
  window.dispatchEvent(new CustomEvent("portfolio:ready", { detail: data }));
}

function initializeNavigation() {
  const button = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".primary-nav");
  button.addEventListener("click", () => {
    const expanded = button.getAttribute("aria-expanded") === "true";
    button.setAttribute("aria-expanded", String(!expanded));
    button.setAttribute("aria-label", expanded ? "Open navigation" : "Close navigation");
    nav.classList.toggle("is-open", !expanded);
  });
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      button.setAttribute("aria-expanded", "false");
      button.setAttribute("aria-label", "Open navigation");
      nav.classList.remove("is-open");
    }
  });
}

async function loadPortfolio() {
  try {
    const response = await fetch(dataUrl);
    if (!response.ok) throw new Error(`Portfolio data request failed (${response.status})`);
    const data = await response.json();
    populatePortfolio(data);
  } catch (error) {
    console.error("Could not load portfolio.json.", error);
    document.querySelectorAll("[data-hero-intro], [data-about-lead], [data-about-body]").forEach((element) => {
      element.textContent = "Portfolio content could not be loaded. Please try again later.";
    });
  }
}

initializeNavigation();
initializeResumeDialog();
initializeProjectDialog();
initializeCertificateDialog();
loadPortfolio();
