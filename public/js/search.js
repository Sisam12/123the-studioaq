// Elements
const searchIcon = document.querySelector("#header .search-icon")
const mobileSearchIcon = document.querySelector("#mobile-search-icon")
const searchOverlay = document.getElementById("search-overlay")
const searchBox = document.getElementById("search-box")
const searchResults = document.getElementById("search-results")

// Variables
let allProjects = []

// Fetch projects data from all three JSON files
Promise.all([
  fetch("./interior-design-projects.json").then((response) => response.json()),
  fetch("./graphic.json").then((response) => response.json()),
  fetch("./photography.json").then((response) => response.json()),
])
  .then(([interiorData, graphicData, photographyData]) => {
    allProjects = [
      ...interiorData.projects.map((project) => ({ ...project, category: "Interior Design" })),
      ...graphicData.projects.map((project) => ({ ...project, category: "Graphic Design" })),
      ...photographyData.projects.map((project) => ({ ...project, category: "Photography" })),
    ]
  })
  .catch((error) => console.error("Error loading projects:", error))

// Function to Activate the Search Overlay
function activateSearchOverlay() {
  searchOverlay.classList.add("active")
  searchBox.focus()
}

// Function to Deactivate the Search Overlay
function deactivateSearchOverlay() {
  searchOverlay.classList.remove("active")
  searchResults.innerHTML = ""
  searchResults.classList.remove("active")
  searchBox.value = ""
}
// Event Listeners for Search Icons (Desktop & Mobile)
;[searchIcon, mobileSearchIcon].forEach((icon) => {
  if (icon) {
    icon.addEventListener("click", activateSearchOverlay)
  }
})

// Close the Search Overlay on Clicking Outside or Pressing ESC
searchOverlay.addEventListener("click", (e) => {
  if (e.target === searchOverlay) {
    deactivateSearchOverlay()
  }
})

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && searchOverlay.classList.contains("active")) {
    deactivateSearchOverlay()
  }
})

// Filter Projects on Search
searchBox.addEventListener("input", () => {
  const query = searchBox.value.toLowerCase().trim()
  if (query) {
    searchResults.classList.add("active")
    const filteredProjects = allProjects.filter(
      (project) =>
        project.name.toLowerCase().includes(query) ||
        (project.description && project.description.toLowerCase().includes(query)) ||
        project.category.toLowerCase().includes(query),
    )
    displayResults(filteredProjects)
  } else {
    searchResults.classList.remove("active")
    searchResults.innerHTML = ""
  }
})

// Display Search Results
function displayResults(results) {
  searchResults.innerHTML = ""

  if (results.length > 0) {
    results.forEach((project) => {
      const resultElement = document.createElement("div")
      resultElement.innerHTML = `
        <a href="/sections/${project.category.replace(" ", "-")}.html?section=${encodeURIComponent(project.section.toLowerCase())}&id=${encodeURIComponent(project.id)}">
          <div>
            <img src="${project.thumbnail}" alt="${project.name}">
            <div class="text-content">
              <strong>${project.name}</strong>
              <span class="section">${project.section}</span>
              <span class="category">${project.category}</span>
              <p>${project.description}</p>
            </div>
          </div>
        </a>
      `
      searchResults.appendChild(resultElement)
    })
  } else {
    searchResults.innerHTML = "<p>No results found</p>"
  }

  adjustSearchResultsHeight()
}

function adjustSearchResultsHeight() {
  const maxResults = 5
  const results = searchResults.children
  const resultHeight = results.length > 0 ? results[0].offsetHeight : 0

  if (results.length > maxResults) {
    searchResults.style.height = `${maxResults * resultHeight}px`
  } else {
    searchResults.style.height = "auto"
  }
}

// Add event listener for window resize
window.addEventListener("resize", adjustSearchResultsHeight)

