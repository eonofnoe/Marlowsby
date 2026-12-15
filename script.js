/* MARLOWBY interactions: accessible navigation, city carousel and demo form. */

const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

function closeMenu() {
  navLinks.classList.remove("is-open");
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Open navigation");
}

menuToggle.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
  navLinks.classList.toggle("is-open", !isOpen);
  menuToggle.setAttribute("aria-expanded", String(!isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
});

navLinks.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", closeMenu);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeMenu();
});

document.addEventListener("click", (event) => {
  if (!navLinks.contains(event.target) && !menuToggle.contains(event.target)) {
    closeMenu();
  }
});

/* City carousel */
const slider = document.getElementById("collectionSlider");
const slides = Array.from(slider.querySelectorAll(".collection-slide"));
const dots = Array.from(document.querySelectorAll(".progress-dot"));
const previousButton = document.getElementById("previousSlide");
const nextButton = document.getElementById("nextSlide");
const slideCaption = document.getElementById("slideCaption");
const slideNames = ["New Orleans", "Charleston", "New York", "Portland", "Santa Fe"];

let currentSlide = 0;
let slideshowTimer = null;
let isSliderHovered = false;
let isSliderFocused = false;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function showSlide(index) {
  currentSlide = (index + slides.length) % slides.length;

  slides.forEach((slide, slideIndex) => {
    const isActive = slideIndex === currentSlide;
    slide.classList.toggle("active", isActive);
    slide.setAttribute("aria-hidden", String(!isActive));
  });

  dots.forEach((dot, dotIndex) => {
    const isActive = dotIndex === currentSlide;
    dot.classList.toggle("active", isActive);
    if (isActive) {
      dot.setAttribute("aria-current", "true");
    } else {
      dot.removeAttribute("aria-current");
    }
  });

  slideCaption.textContent = `A first look at ${slideNames[currentSlide]}`;
}

function stopSlideshow() {
  if (slideshowTimer !== null) {
    window.clearInterval(slideshowTimer);
    slideshowTimer = null;
  }
}

function startSlideshow() {
  stopSlideshow();
  if (reducedMotion.matches || isSliderHovered || isSliderFocused) return;
  slideshowTimer = window.setInterval(() => showSlide(currentSlide + 1), 7000);
}

function moveSlide(direction) {
  showSlide(currentSlide + direction);
  startSlideshow();
}

nextButton.addEventListener("click", () => moveSlide(1));
previousButton.addEventListener("click", () => moveSlide(-1));

dots.forEach((dot, index) => {
  dot.addEventListener("click", () => {
    showSlide(index);
    startSlideshow();
  });
});

slider.addEventListener("mouseenter", () => {
  isSliderHovered = true;
  stopSlideshow();
});
slider.addEventListener("mouseleave", () => {
  isSliderHovered = false;
  startSlideshow();
});
slider.addEventListener("focusin", () => {
  isSliderFocused = true;
  stopSlideshow();
});
slider.addEventListener("focusout", (event) => {
  if (!slider.contains(event.relatedTarget)) {
    isSliderFocused = false;
    startSlideshow();
  }
});

reducedMotion.addEventListener?.("change", startSlideshow);

showSlide(0);
startSlideshow();

/* Demonstration only: no email is transmitted or saved. */
const signupForm = document.getElementById("signupForm");
const formMessage = document.getElementById("formMessage");

signupForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const email = document.getElementById("email").value.trim();
  if (!email) return;

  formMessage.textContent = `Thanks — ${email} was entered in this website demonstration. No information was sent or stored.`;
  signupForm.reset();
});
