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
  
  async function fetchData() {
    try {
      console.log("Starting to get graphic design project data...")
      const response = await fetch("./graphic.json")
  
      if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`)
  
      console.log("Got the graphic design project data file!")
      const data = await response.json()
      console.log("Graphic design project data is ready to use!")
  
      sections = data.sections || []
      projects = data.projects || []
  
      if (!Array.isArray(sections) || !Array.isArray(projects)) {
        throw new Error("Graphic design project data is not in the right shape.")
      }
  
      handleInitialRoute()
    } catch (error) {
      console.log("Oops! Could not get graphic design project data.")
      document.getElementById("grid-content").innerHTML = "<p>Failed to load graphic design projects. Please try again later.</p>"
    }
  }
  
  function loadSections() {
    console.log("Starting to show all graphic design sections...")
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
    console.log("All graphic design sections are now showing!")
  }
  
  function loadProjects(sectionName = currentSection, callback = null) {
    console.log(`Starting to show graphic design projects for ${sectionName}...`)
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
  
    if (filteredProjects.length === 0) {
      console.log(`No graphic design projects found for section: ${sectionName}`)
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
    console.log(`Graphic design projects for ${sectionName} are now showing!`)
  }
  
  function showProject(project) {
    console.log(`Starting to show graphic design project: ${project.name}...`)
    currentProject = project
    currentSection = project.section.toUpperCase()
    const gridSection = document.getElementById("grid-section")
    const albumSection = document.getElementById("album-section")
  
    gridSection.style.display = "none"
    document.getElementById("showMoreBtn").style.display = "none"
    albumSection.style.display = "block"
  
    document.querySelector(".album-header h1").textContent = `GRAPHIC DESIGN | ${project.section}`
    document.querySelector(".album-header h2").textContent = project.name
  
    document.querySelector(".project-info").innerHTML = `
      <h3>${project.name}</h3>
      <p>${project.date}</p>
      <p>${project.description}</p>
    `
  
    const loadingOverlay = showLoadingAnimation()
    const mainImage = document.getElementById("main-image")
    mainImage.style.display = "none"
  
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
  
    setTimeout(() => {
      const header = document.querySelector(".album-header")
      const headerRect = header.getBoundingClientRect()
      const scrollPosition = window.pageYOffset + headerRect.top - 20
      window.scrollTo({
        top: scrollPosition,
        behavior: "smooth",
      })
    }, 100)
    console.log(`Graphic design project ${project.name} is now showing!`)
  }
  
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
    thumbnailList.scrollTo({
      left: scrollPosition,
      behavior: "smooth",
    })
  }
  
  function prevImage() {
    const currentIndex = Number.parseInt(document.getElementById("main-image").src.split("/").pop().split(".")[0])
    const newIndex =
      (currentIndex - 1 + currentProject["images-count"]) % currentProject["images-count"] ||
      currentProject["images-count"]
    setImage(newIndex)
  }
  
  function nextImage() {
    const currentIndex = Number.parseInt(document.getElementById("main-image").src.split("/").pop().split(".")[0])
    const newIndex = (currentIndex % currentProject["images-count"]) + 1
    setImage(newIndex)
  }
  
  function updateNavigation() {
    const filteredProjects = projects.filter((project) => project.section.toUpperCase() === currentSection)
    const currentIndex = filteredProjects.findIndex((project) => project.id === currentProject.id)
  
    const prevProject =
      currentIndex > 0 ? filteredProjects[currentIndex - 1] : filteredProjects[filteredProjects.length - 1]
    const nextProject =
      currentIndex < filteredProjects.length - 1 ? filteredProjects[currentIndex + 1] : filteredProjects[0]
  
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
      currentProject = null
      document.getElementById("album-section").style.display = "none"
      document.getElementById("grid-section").style.display = "block"
      document.getElementById("showMoreBtn").style.display = "block"
      showBackButton("grid")
      loadProjects()
    } else if (currentSection) {
      currentSection = null
      loadSections()
    }
  }
  
  function handleInitialRoute() {
    console.log("Current state:", state)
    console.log("Starting to figure out what to show based on the web address...")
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
      console.log("Found section in URL:", state.section)
      currentIndex = 0
      currentSection = state.section
  
      if (state.projectId) {
        console.log(`Found a project ID in the web address: ${state.projectId}`)
        loadProjects(state.section, () => {
          const targetProject = projects.find(
            (p) => p.id.toString() === state.projectId && p.section.toUpperCase() === state.section,
          )
          if (targetProject) {
            console.log(`Showing the graphic design project: ${targetProject.name}`)
            showProject(targetProject)
          } else {
            console.log(`Couldn't find the project, showing all graphic design projects in ${state.section} instead`)
            loadProjects(state.section)
          }
        })
      } else {
        console.log(`Showing all graphic design projects in ${state.section}`)
        loadProjects(state.section)
      }
    } else {
      console.log("No section found in URL, showing all graphic design sections")
      loadSections()
    }
    setTimeout(adjustInitialScroll, 200)
  }
  
  function adjustInitialScroll() {
    const header = document.querySelector(".album-header, #grid-section h2")
    if (header) {
      const headerRect = header.getBoundingClientRect()
      const scrollPosition = window.pageYOffset + headerRect.top - 20
      window.scrollTo({
        top: scrollPosition,
        behavior: "smooth",
      })
    }
  }
  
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
  
    fetchData()
      .then(() => {
        handleInitialRoute()
      })
      .catch((error) => {
        console.error("Error loading graphic design data:", error)
        const gridContent = document.getElementById("grid-content")
        if (gridContent) {
          gridContent.innerHTML = "<p>Failed to load graphic design projects. Please try again later.</p>"
        }
      })
  
    window.addEventListener("popstate", handlePopState)
  })
  
  // Call fetchData to start loading the graphic design data
  fetchData()