document.addEventListener('DOMContentLoaded', function() {
    // Auto slider functionality
    const slides = document.querySelectorAll('.slide');
    let currentSlide = 0;
    const totalSlides = slides.length; // This will now be 10
    
    // Function to show the current slide
    function showSlide() {
        // Remove active class from all slides
        slides.forEach(slide => {
            slide.classList.remove('active');
        });
        
        // Add active class to current slide
        slides[currentSlide].classList.add('active');
        
        // Move to next slide
        currentSlide = (currentSlide + 1) % totalSlides;
    }
    
    // Initialize the first slide
    showSlide();
    
    // Set interval for automatic sliding (5 seconds)
    setInterval(showSlide, 5000);
});