/* ============================================================================
   album-overlay.js  —  Thumbnail grid + full-screen image viewer
   ----------------------------------------------------------------------------
   Builds the visible square thumbnail grid inside an album and shows a
   full-screen overlay when a thumbnail is clicked (with close button, prev/next
   buttons, keyboard arrows and Escape). It "hooks into" gallery-engine.js:
   it watches the hidden #thumbnails strip the engine fills, mirrors it into the
   #thumbnail-grid, and wraps the engine's global prevImage()/nextImage() so the
   overlay stays in sync with the underlying carousel.

   This code used to be copy-pasted as an inline <script> into all three section
   pages; it now lives here once and is loaded via <script src>.
   ========================================================================== */

// Only initialise when the album section is actually present and visible.
document.addEventListener("DOMContentLoaded", () => {
  const albumSection = document.getElementById("album-section")
  if (albumSection && !albumSection.classList.contains("hidden")) {
    initializeAlbumGrid()
  }
})

function initializeAlbumGrid() {
  setupOverlayListeners()
  hookIntoExistingCode()
}

/* ----------------------------------------------------------------------------
   Overlay controls: close (button / click-outside), prev, next, and keyboard.
   -------------------------------------------------------------------------- */
function setupOverlayListeners() {
  const overlay = document.getElementById("image-overlay")
  if (!overlay) return

  const closeButton = overlay.querySelector(".close-overlay")
  if (closeButton) {
    closeButton.addEventListener("click", (e) => {
      e.stopPropagation()
      hideImageOverlay()
    })
  }

  // Click on the dark backdrop (but not the image) closes the overlay.
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay || e.target.classList.contains("overlay-content")) {
      hideImageOverlay()
    }
  })

  const prevButton = overlay.querySelector(".overlay-prev")
  const nextButton = overlay.querySelector(".overlay-next")

  if (prevButton) {
    prevButton.addEventListener("click", (e) => {
      e.stopPropagation()
      navigateOverlayImage("prev")
    })
  }

  if (nextButton) {
    nextButton.addEventListener("click", (e) => {
      e.stopPropagation()
      navigateOverlayImage("next")
    })
  }

  // Keyboard shortcuts while the overlay is open.
  document.addEventListener("keydown", (e) => {
    if (!overlay.classList.contains("active")) return
    if (e.key === "Escape") {
      hideImageOverlay()
    } else if (e.key === "ArrowLeft") {
      navigateOverlayImage("prev")
    } else if (e.key === "ArrowRight") {
      navigateOverlayImage("next")
    }
  })
}

/* ----------------------------------------------------------------------------
   Bridge to gallery-engine.js: wrap its prev/next and rebuild the grid whenever
   the engine repopulates the hidden #thumbnails strip.
   -------------------------------------------------------------------------- */
function hookIntoExistingCode() {
  const originalNextImage = window.nextImage
  const originalPrevImage = window.prevImage

  window.nextImage = () => {
    if (typeof originalNextImage === "function") originalNextImage()
    const mainImage = document.getElementById("main-image")
    if (mainImage && mainImage.dataset.index) {
      updateOverlayImage(parseInt(mainImage.dataset.index))
    }
  }

  window.prevImage = () => {
    if (typeof originalPrevImage === "function") originalPrevImage()
    const mainImage = document.getElementById("main-image")
    if (mainImage && mainImage.dataset.index) {
      updateOverlayImage(parseInt(mainImage.dataset.index))
    }
  }

  // Rebuild the visible grid each time the engine refills the hidden strip.
  const thumbnailsObserver = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      if (mutation.type === "childList" && mutation.addedNodes.length > 0) {
        createThumbnailGrid()
      }
    })
  })

  const thumbnails = document.getElementById("thumbnails")
  if (thumbnails) {
    thumbnailsObserver.observe(thumbnails, { childList: true })
  }

  // If thumbnails were already present, build the grid immediately.
  if (thumbnails && thumbnails.children.length > 0) {
    createThumbnailGrid()
  }
}

/* ----------------------------------------------------------------------------
   Mirror the hidden #thumbnails strip into the visible #thumbnail-grid.
   -------------------------------------------------------------------------- */
function createThumbnailGrid() {
  const thumbnails = document.getElementById("thumbnails")
  const grid = document.getElementById("thumbnail-grid")
  if (!thumbnails || !grid) return

  grid.innerHTML = ""

  const thumbnailImages = thumbnails.querySelectorAll("img")
  thumbnailImages.forEach((img, index) => {
    const thumbnailItem = document.createElement("div")
    thumbnailItem.className = "thumbnail-item"
    thumbnailItem.dataset.index = index

    const newImg = document.createElement("img")
    newImg.src = img.src
    newImg.alt = img.alt || `Project image ${index + 1}`

    thumbnailItem.appendChild(newImg)
    grid.appendChild(thumbnailItem)

    thumbnailItem.addEventListener("click", () => {
      showImageOverlay(index)
    })
  })
}

/* ----------------------------------------------------------------------------
   Open / update / close the full-screen overlay.
   -------------------------------------------------------------------------- */
function showImageOverlay(index) {
  const overlay = document.getElementById("image-overlay")
  const overlayImage = document.getElementById("overlay-image")
  const thumbnails = document.getElementById("thumbnails")
  if (!overlay || !overlayImage || !thumbnails) return

  const thumbnailImages = thumbnails.querySelectorAll("img")
  if (thumbnailImages.length > 0 && thumbnailImages[index]) {
    // Prefer a full-size URL if one is provided, otherwise reuse the thumbnail.
    const fullSizeUrl = thumbnailImages[index].dataset.full || thumbnailImages[index].src

    overlay.dataset.currentIndex = index
    overlayImage.src = fullSizeUrl
    overlayImage.style.opacity = "1"
    overlay.classList.add("active")
    document.body.classList.add("overlay-active")
    document.body.style.overflow = "hidden" // lock background scroll

    // Keep the hidden carousel's main image in sync for compatibility.
    const mainImage = document.getElementById("main-image")
    if (mainImage) {
      mainImage.src = fullSizeUrl
      mainImage.dataset.index = index
    }
  }
}

function hideImageOverlay() {
  const overlay = document.getElementById("image-overlay")
  if (overlay) {
    overlay.classList.remove("active")
    document.body.classList.remove("overlay-active")
    document.body.style.overflow = "" // restore background scroll
  }
}

function navigateOverlayImage(direction) {
  const overlay = document.getElementById("image-overlay")
  const thumbnails = document.getElementById("thumbnails")
  if (!overlay || !thumbnails) return

  const thumbnailImages = thumbnails.querySelectorAll("img")
  if (thumbnailImages.length > 0) {
    let currentIndex = parseInt(overlay.dataset.currentIndex) || 0
    if (direction === "prev") {
      currentIndex = (currentIndex - 1 + thumbnailImages.length) % thumbnailImages.length
    } else {
      currentIndex = (currentIndex + 1) % thumbnailImages.length
    }
    showImageOverlay(currentIndex)
  }
}

function updateOverlayImage(index) {
  const overlay = document.getElementById("image-overlay")
  if (overlay && overlay.classList.contains("active")) {
    showImageOverlay(index)
  }
}

// Keep the header hidden (via body.overlay-active) if the window is resized
// while the overlay is open.
window.addEventListener("resize", () => {
  const overlay = document.getElementById("image-overlay")
  if (overlay && overlay.classList.contains("active")) {
    if (!document.body.classList.contains("overlay-active")) {
      document.body.classList.add("overlay-active")
    }
  }
})
