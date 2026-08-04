/* ============================================================================
   gallery-engine.js  —  Shared portfolio gallery engine
   ----------------------------------------------------------------------------
   This single engine powers the Graphic Design, Interior Design and
   Photography pages. Each page only differs in (1) which JSON file holds its
   projects and (2) the label shown in the album header, so those two values
   are supplied per-page through a global config object set BEFORE this script
   loads:

       <script>
         window.GALLERY_CONFIG = {
           dataUrl: "./graphic.json",     // project data for this page
           headerLabel: "GRAPHIC DESIGN"  // label shown in the album header
         };
       </script>
       <script src="/js/gallery-engine.js"></script>

   Previously this same code lived in three ~300-line copies
   (graphic.js / photography.js / script-grid.js); it is now defined once here.
   ========================================================================== */

// Read the per-page settings (with safe fallbacks if the page forgot to set them).
const GALLERY_CONFIG = window.GALLERY_CONFIG || {}
const DATA_URL = GALLERY_CONFIG.dataUrl || "./projects.json"
const HEADER_LABEL = GALLERY_CONFIG.headerLabel || "PORTFOLIO"

/* ----------------------------------------------------------------------------
   Loading animation — a thin progress bar shown while images download.
   -------------------------------------------------------------------------- */
function showLoadingAnimation() {
  const loadingOverlay = document.createElement("div")
  loadingOverlay.className = "loading-overlay"
  loadingOverlay.innerHTML = `
    <div class="progress-bar">
      <div class="progress"></div>
    </div>
  `
  document.body.appendChild(loadingOverlay)
  return loadingOverlay
}

function updateProgress(loadingOverlay, progress) {
  const progressBar = loadingOverlay.querySelector(".progress")
  progressBar.style.width = `${progress}%`
}

function hideLoadingAnimation(loadingOverlay) {
  loadingOverlay.remove()
}

/* ----------------------------------------------------------------------------
   Shared state — the loaded data plus what the visitor is currently viewing.
   -------------------------------------------------------------------------- */
let sections = []
let projects = []
let currentSection = null
let currentProject = null
let currentIndex = 0
const itemsPerLoad = 6

const state = {
  section: null,
  projectId: null,
}

function handlePopState(event) {
  handleInitialRoute()
}

/* ----------------------------------------------------------------------------
   Data loading — fetch the page's JSON file and kick off the initial render.
   -------------------------------------------------------------------------- */
async function fetchData() {
  try {
    const response = await fetch(DATA_URL)
    if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`)

    const data = await response.json()
    sections = data.sections || []
    projects = data.projects || []

    if (!Array.isArray(sections) || !Array.isArray(projects)) {
      throw new Error("Project data is not in the right shape.")
    }

    handleInitialRoute()
  } catch (error) {
    console.error("Failed to load project data:", error)
    document.getElementById("grid-content").innerHTML =
      "<p>Failed to load projects. Please try again later.</p>"
  }
}

/* ----------------------------------------------------------------------------
   Section grid — the top-level list of categories (e.g. "Logos", "Weddings").
   -------------------------------------------------------------------------- */
function loadSections() {
  const grid = document.getElementById("grid-content")
  if (!grid) return

  grid.innerHTML = ""
  currentSection = null
  currentProject = null
  currentIndex = 0

  document.getElementById("grid-section").style.display = "block"
  document.getElementById("album-section").style.display = "none"
  hideAllBackButtons()
  grid.style.display = "flex"

  const sectionsToLoad = sections.slice(currentIndex, currentIndex + itemsPerLoad)
  sectionsToLoad.forEach((section) => {
    const sectionItem = document.createElement("div")
    sectionItem.className = "section-item"
    sectionItem.innerHTML = `
            <img src="${section.thumbnail}" alt="${section.name}" onerror="this.onerror=null; this.src='/imgs/default-thumb.jpg';">
            <h3>${section.name}</h3>
        `
    sectionItem.addEventListener("click", () => {
      currentSection = section.name.toUpperCase()
      currentIndex = 0
      loadProjects()
    })
    grid.appendChild(sectionItem)
  })

  currentIndex += sectionsToLoad.length
  toggleShowMoreButton(sections.length > currentIndex)
  history.pushState({ type: "sections" }, "", `${window.location.pathname}`)
}

/* ----------------------------------------------------------------------------
   Project grid — the projects inside the selected section (newest first),
   paged via the "Show More" button.
   -------------------------------------------------------------------------- */
function loadProjects(sectionName = currentSection, callback = null) {
  const gridSection = document.getElementById("grid-section")
  const grid = document.getElementById("grid-content")
  if (!grid) return

  gridSection.style.display = "block"
  document.getElementById("album-section").style.display = "none"

  if (currentIndex === 0) grid.innerHTML = ""

  showBackButton("grid")

  const sectionNameUpper = sectionName.toUpperCase()
  const filteredProjects = projects.filter((project) => project.section.toUpperCase() === sectionNameUpper)
  filteredProjects.sort((a, b) => b.id - a.id)

  // No projects in this section -> fall back to the section grid.
  if (filteredProjects.length === 0) {
    loadSections()
    return
  }

  currentSection = sectionNameUpper

  const projectsToLoad = filteredProjects.slice(currentIndex, currentIndex + itemsPerLoad)
  projectsToLoad.forEach((project) => {
    const projectItem = document.createElement("div")
    projectItem.className = "project-item"
    projectItem.innerHTML = `
      <img src="${project.thumbnail}" alt="${project.name}" onerror="this.onerror=null; this.src='/imgs/default-thumb.jpg';">
      <h3>${project.name}</h3>
    `
    projectItem.addEventListener("click", () => showProject(project))
    grid.appendChild(projectItem)
  })

  currentIndex += projectsToLoad.length
  toggleShowMoreButton(filteredProjects.length > currentIndex)

  const sectionSlug = encodeURIComponent(sectionNameUpper.toLowerCase())
  history.pushState(
    { type: "projects", section: sectionNameUpper },
    "",
    `${window.location.pathname}?section=${sectionSlug}`,
  )

  if (callback) callback()
}

/* ----------------------------------------------------------------------------
   Album view — the single-project page with its main image, thumbnails,
   description and prev/next navigation.
   -------------------------------------------------------------------------- */
function showProject(project) {
  currentProject = project
  currentSection = project.section.toUpperCase()
  const gridSection = document.getElementById("grid-section")
  const albumSection = document.getElementById("album-section")

  gridSection.style.display = "none"
  document.getElementById("showMoreBtn").style.display = "none"
  albumSection.style.display = "block"

  // HEADER_LABEL is the only page-specific text (GRAPHIC DESIGN / PHOTOGRAPHY / ...).
  document.querySelector(".album-header h1").textContent = `${HEADER_LABEL} | ${project.section}`
  document.querySelector(".album-header h2").textContent = project.name

  document.querySelector(".project-info").innerHTML = `
    <h3>${project.name}</h3>
    <p>${project.date}</p>
    <p>${project.description}</p>
  `

  const loadingOverlay = showLoadingAnimation()
  const mainImage = document.getElementById("main-image")
  mainImage.style.display = "none"

  // Load the first image, then thumbnails; fall back to a placeholder on error.
  const img = new Image()
  img.src = `${project.path}/1.jpg`
  img.onload = () => {
    mainImage.src = img.src
    mainImage.style.display = "block"
    hideLoadingAnimation(loadingOverlay)
    loadThumbnails(project)
    updateNavigation()
    showBackButton("project")
  }
  img.onerror = () => {
    hideLoadingAnimation(loadingOverlay)
    mainImage.src = "/imgs/default-thumb.jpg"
    mainImage.style.display = "block"
    loadThumbnails(project)
    updateNavigation()
    showBackButton("project")
  }

  const sectionSlug = encodeURIComponent(project.section.toLowerCase())
  const projectSlug = encodeURIComponent(project.id)
  history.pushState(
    { type: "project", id: project.id },
    "",
    `${window.location.pathname}?section=${sectionSlug}&id=${projectSlug}`,
  )

  // Scroll so the album header sits just below the top of the viewport.
  setTimeout(() => {
    const header = document.querySelector(".album-header")
    const headerRect = header.getBoundingClientRect()
    const scrollPosition = window.pageYOffset + headerRect.top - 20
    window.scrollTo({ top: scrollPosition, behavior: "smooth" })
  }, 100)
}

/* ----------------------------------------------------------------------------
   Thumbnails — build the horizontal strip and track download progress.
   (The visible thumbnail grid + full-screen overlay live in album-overlay.js.)
   -------------------------------------------------------------------------- */
function loadThumbnails(project) {
  const thumbnailList = document.getElementById("thumbnails")
  thumbnailList.innerHTML = ""

  const loadingOverlay = showLoadingAnimation()
  let loadedImages = 0

  for (let i = 1; i <= project["images-count"]; i++) {
    const thumbnail = document.createElement("img")
    thumbnail.src = `${project.path}/${i}.jpg`
    thumbnail.alt = `Thumbnail ${i}`
    thumbnail.onclick = () => setImage(i)
    if (i === 1) thumbnail.classList.add("selected")
    thumbnailList.appendChild(thumbnail)

    thumbnail.onload = thumbnail.onerror = () => {
      loadedImages++
      const progress = (loadedImages / project["images-count"]) * 100
      updateProgress(loadingOverlay, progress)
      if (loadedImages === project["images-count"]) {
        hideLoadingAnimation(loadingOverlay)
      }
    }
  }

  setTimeout(() => centerSelectedThumbnail(0), 100)
}

function setImage(index) {
  const mainImage = document.getElementById("main-image")
  const thumbnails = document.querySelectorAll(".thumbnail-list img")

  mainImage.src = `${currentProject.path}/${index}.jpg`
  thumbnails.forEach((thumb, i) => {
    thumb.classList.toggle("selected", i === index - 1)
  })

  centerSelectedThumbnail(index - 1)
}

function centerSelectedThumbnail(index) {
  const thumbnailList = document.querySelector(".thumbnail-list")
  const thumbnails = document.querySelectorAll(".thumbnail-list img")
  const thumbnailWidth = thumbnails[0].offsetWidth
  const gap = 10

  const scrollPosition = (thumbnailWidth + gap) * index - thumbnailList.offsetWidth / 2 + thumbnailWidth / 2
  thumbnailList.scrollTo({ left: scrollPosition, behavior: "smooth" })
}

// prevImage / nextImage are global on purpose: the hidden carousel arrows call
// them via inline onclick, and album-overlay.js wraps them to sync the overlay.
function prevImage() {
  const currentImgIndex = Number.parseInt(document.getElementById("main-image").src.split("/").pop().split(".")[0])
  const newIndex =
    (currentImgIndex - 1 + currentProject["images-count"]) % currentProject["images-count"] ||
    currentProject["images-count"]
  setImage(newIndex)
}

function nextImage() {
  const currentImgIndex = Number.parseInt(document.getElementById("main-image").src.split("/").pop().split(".")[0])
  const newIndex = (currentImgIndex % currentProject["images-count"]) + 1
  setImage(newIndex)
}

/* ----------------------------------------------------------------------------
   Prev/next project navigation shown at the bottom of the album view.
   -------------------------------------------------------------------------- */
function updateNavigation() {
  const filteredProjects = projects.filter((project) => project.section.toUpperCase() === currentSection)
  const projectIndex = filteredProjects.findIndex((project) => project.id === currentProject.id)

  const prevProject =
    projectIndex > 0 ? filteredProjects[projectIndex - 1] : filteredProjects[filteredProjects.length - 1]
  const nextProject =
    projectIndex < filteredProjects.length - 1 ? filteredProjects[projectIndex + 1] : filteredProjects[0]

  const prevLink = document.querySelector(".project-navigation a:first-child")
  const nextLink = document.querySelector(".project-navigation a:last-child")

  prevLink.querySelector("img").src = prevProject.thumbnail
  prevLink.onclick = (e) => {
    e.preventDefault()
    showProject(prevProject)
  }

  nextLink.querySelector("img").src = nextProject.thumbnail
  nextLink.onclick = (e) => {
    e.preventDefault()
    showProject(nextProject)
  }
}

/* ----------------------------------------------------------------------------
   Small UI helpers — "Show More" button and the two back arrows.
   -------------------------------------------------------------------------- */
function toggleShowMoreButton(visible) {
  const showMoreBtn = document.getElementById("showMoreBtn")
  if (showMoreBtn) {
    showMoreBtn.style.display = visible ? "block" : "none"
  }
}

function hideAllBackButtons() {
  const backButtons = document.querySelectorAll(".back-arrow")
  backButtons.forEach((button) => (button.style.display = "none"))
}

function showBackButton(context) {
  hideAllBackButtons()
  if (context === "grid") {
    document.querySelector("#grid-section > .back-arrow").style.display = "block"
  } else if (context === "project") {
    document.querySelector("#album-section .back-arrow").style.display = "block"
  }
}

function handleBackButtonClick(e) {
  e.preventDefault()
  if (currentProject) {
    // From an album, go back to that section's project grid.
    currentProject = null
    document.getElementById("album-section").style.display = "none"
    document.getElementById("grid-section").style.display = "block"
    document.getElementById("showMoreBtn").style.display = "block"
    showBackButton("grid")
    loadProjects()
  } else if (currentSection) {
    // From a project grid, go back to the section grid.
    currentSection = null
    loadSections()
  }
}

/* ----------------------------------------------------------------------------
   Routing — decode ?section= and ?id= from the URL and render accordingly, so
   deep links and the browser back/forward buttons show the right view.
   -------------------------------------------------------------------------- */
function handleInitialRoute() {
  const urlParams = new URLSearchParams(window.location.search)

  try {
    const section = urlParams.get("section")
    state.section = section ? decodeURIComponent(section).toUpperCase() : null
  } catch (error) {
    console.error("Malformed section value in URL:", error)
    state.section = null
  }

  try {
    const projectId = urlParams.get("id")
    state.projectId = projectId ? decodeURIComponent(projectId) : null
  } catch (error) {
    console.error("Malformed projectId value in URL:", error)
    state.projectId = null
  }

  if (state.section) {
    currentIndex = 0
    currentSection = state.section

    if (state.projectId) {
      // Deep link to a specific project: load its grid, then open the album.
      loadProjects(state.section, () => {
        const targetProject = projects.find(
          (p) => p.id.toString() === state.projectId && p.section.toUpperCase() === state.section,
        )
        if (targetProject) {
          showProject(targetProject)
        } else {
          loadProjects(state.section)
        }
      })
    } else {
      loadProjects(state.section)
    }
  } else {
    loadSections()
  }
  setTimeout(adjustInitialScroll, 200)
}

function adjustInitialScroll() {
  const header = document.querySelector(".album-header, #grid-section h2")
  if (header) {
    const headerRect = header.getBoundingClientRect()
    const scrollPosition = window.pageYOffset + headerRect.top - 20
    window.scrollTo({ top: scrollPosition, behavior: "smooth" })
  }
}

/* ----------------------------------------------------------------------------
   Wire up events and start. fetchData() is called exactly once, on
   DOMContentLoaded (the old graphic.js/photography.js called it twice, which
   double-loaded the data — that bug is fixed here).
   -------------------------------------------------------------------------- */
document.querySelectorAll(".back-arrow").forEach((button) => {
  button.addEventListener("click", handleBackButtonClick)
})

document.getElementById("showMoreBtn").addEventListener("click", () => {
  if (currentSection) {
    loadProjects()
  } else {
    loadSections()
  }
})

document.addEventListener("DOMContentLoaded", () => {
  const gridSection = document.getElementById("grid-section")
  const albumSection = document.getElementById("album-section")
  if (gridSection) gridSection.style.display = "none"
  if (albumSection) albumSection.style.display = "none"

  fetchData().catch((error) => {
    console.error("Error loading data:", error)
    const gridContent = document.getElementById("grid-content")
    if (gridContent) {
      gridContent.innerHTML = "<p>Failed to load projects. Please try again later.</p>"
    }
  })

  window.addEventListener("popstate", handlePopState)
})
