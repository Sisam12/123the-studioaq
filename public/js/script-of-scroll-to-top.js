// Get the button
const scrollToTopBtn = document.getElementById("scrollToTop")

// Show the button with a smooth appearance when scrolling down 20% from the top
window.onscroll = () => {
  const totalHeight = document.documentElement.scrollHeight - window.innerHeight
  const threshold = totalHeight * 0.2

  if (document.body.scrollTop > threshold || document.documentElement.scrollTop > threshold) {
    scrollToTopBtn.classList.add("show")
  } else {
    scrollToTopBtn.classList.remove("show")
  }
}

// Scroll to the top of the page when the button is clicked
scrollToTopBtn.onclick = () => {
  window.scrollTo({
    top: 0,
    behavior: "smooth",
  })
}
