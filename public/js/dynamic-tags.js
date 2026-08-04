;(() => {
    let sections = []
    let projects = []
  
    async function fetchData() {
      try {
        const response = await fetch("./interior-design-projects.json")
        if (!response.ok) {
          throw new Error(`HTTP error! Status: ${response.status}`)
        }
        const data = await response.json()
        sections = data.sections || []
        projects = data.projects || []
      } catch (error) {
        console.error("Failed to load project data:", error)
      }
    }
  
    function updateMetaTags(data) {
      const baseUrl = "https://the-studio91.com"
      const defaultDescription =
        "Based in Oman Muscat, The Studio is a professional design studio offering interior design, graphic design, and photography services. We create unique, functional designs that exceed client expectations."
  
      document.title = data.name ? `The Studio | ${data.name}` : "The Studio | You Imagine We Create"
      document.querySelector('link[rel="canonical"]').href =
        `${baseUrl}${window.location.pathname}${window.location.search}`
      document.querySelector('meta[name="twitter:image"]').content = data.thumbnail
        ? `${baseUrl}${data.thumbnail}`
        : `${baseUrl}/assets/summary_large_image.png`
      document.querySelector('meta[property="og:url"]').content =
        `${baseUrl}${window.location.pathname}${window.location.search}`
      document.querySelector('meta[property="og:image"]').content = data.thumbnail
        ? `${baseUrl}${data.thumbnail}`
        : `${baseUrl}/assets/logo-Social.png`
      document.querySelector('meta[property="og:description"]').content = data.description || defaultDescription
      const title = data.name ? `The Studio | ${data.name}` : "The Studio | You Imagine We Create"
      document.querySelector('meta[property="og:title"]').content = title
      document.querySelector('meta[name="twitter:title"]').content = title
      document.querySelector('meta[name="description"]').content = data.description || defaultDescription
      document.querySelector('meta[name="twitter:description"]').content = data.description || defaultDescription
    }
  
    async function handleRouteChange() {
      if (sections.length === 0 || projects.length === 0) {
        await fetchData()
      }
  
      const urlParams = new URLSearchParams(window.location.search)
      const sectionName = urlParams.get("section")
      const projectId = urlParams.get("id")
  
      if (projectId) {
        const project = projects.find((p) => p.id === projectId)
        if (project) {
          updateMetaTags(project)
        } else {
          updateMetaTags({})
        }
      } else if (sectionName) {
        const section = sections.find((s) => s.name.toLowerCase() === sectionName.toLowerCase())
        if (section) {
          updateMetaTags(section)
        } else {
          updateMetaTags({})
        }
      } else {
        updateMetaTags({})
      }
    }
  
    window.addEventListener("load", handleRouteChange)
    window.addEventListener("popstate", handleRouteChange)
  
    const originalPushState = history.pushState
    history.pushState = function () {
      originalPushState.apply(this, arguments)
      handleRouteChange()
    }
  
    const originalReplaceState = history.replaceState
    history.replaceState = function () {
      originalReplaceState.apply(this, arguments)
      handleRouteChange()
    }
  })()
  
  // Log when the script has finished loading
console.log("dynamic-tags.js has finished loading")