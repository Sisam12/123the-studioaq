document.addEventListener("DOMContentLoaded", () => {
  const introOverlay = document.getElementById("intro-overlay");
  const introImage = introOverlay.querySelector("img");
  const mainContent = document.getElementById("main-content");

  const INTRO_SHOWN_KEY = 'intro_shown';
  const INTRO_TIMESTAMP_KEY = 'intro_timestamp';
  const INTRO_COOLDOWN = 1 * 60 * 60 * 1000; // 1 hour in milliseconds

  function shouldShowIntro() {
    const introShown = sessionStorage.getItem(INTRO_SHOWN_KEY);
    const introTimestamp = sessionStorage.getItem(INTRO_TIMESTAMP_KEY);
    const currentTime = new Date().getTime();

    if (!introShown) return true;
    if (!introTimestamp) return true;
    if (currentTime - parseInt(introTimestamp) > INTRO_COOLDOWN) return true;

    return false;
  }

  function setIntroShown() {
    sessionStorage.setItem(INTRO_SHOWN_KEY, 'true');
    sessionStorage.setItem(INTRO_TIMESTAMP_KEY, new Date().getTime().toString());
  }

  // Function to hide the overlay and show main content
  const showMainContent = () => {
    introOverlay.classList.add("hidden");
    setTimeout(() => {
      document.body.classList.add("content-loaded");
      mainContent.style.opacity = "1";
    }, 50); // Slight delay to start fading in the main content
    setIntroShown();
  };

  // Set the correct GIF duration
  const gifDuration = 1500; // 3.3 seconds in milliseconds

  if (shouldShowIntro()) {
    introOverlay.style.display = 'flex'; // Make sure the overlay is visible
    // Create a new Image object to handle the GIF
    const img = new Image();
    img.src = introImage.src;
    img.onload = () => {
      // Start a timer as soon as the GIF starts playing
      setTimeout(showMainContent, gifDuration);
    };
    // Fallback: If the GIF doesn't load properly, ensure it still hides after a maximum duration
    const maxDuration = 2000; // Maximum time to wait (gifDuration + buffer)
    setTimeout(showMainContent, maxDuration);
  } else {
    // If we shouldn't show the intro, immediately show the main content
    introOverlay.style.display = 'none';
    document.body.classList.add("content-loaded");
    mainContent.style.opacity = "1";
  }
});