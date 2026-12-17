/* MARLOWBY — navigation, cinematic city carousel, reveals, demo signup. */
const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");
const siteHeader = document.querySelector(".site-header");

function closeMenu() {
  navLinks.classList.remove("is-open");
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Open navigation");
}
menuToggle.addEventListener("click", () => {
  const open = menuToggle.getAttribute("aria-expanded") === "true";
  navLinks.classList.toggle("is-open", !open);
  menuToggle.setAttribute("aria-expanded", String(!open));
  menuToggle.setAttribute("aria-label", open ? "Open navigation" : "Close navigation");
});
navLinks.querySelectorAll("a").forEach(link => link.addEventListener("click", closeMenu));
document.addEventListener("keydown", event => { if (event.key === "Escape") closeMenu(); });
document.addEventListener("click", event => {
  if (!navLinks.contains(event.target) && !menuToggle.contains(event.target)) closeMenu();
});

// Header quietly changes from transparent to frosted paper as the page moves.
const updateHeader = () => siteHeader.classList.toggle("is-scrolled", window.scrollY > 48);
updateHeader();
window.addEventListener("scroll", updateHeader, { passive: true });

// Subtle section reveals; content remains visible when reduced motion is preferred.
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
if (!reducedMotion.matches && "IntersectionObserver" in window) {
  const revealTargets = document.querySelectorAll(
    ".intro-top, .intro-layout, .process-item, .city-edit-heading, .box-preview-heading, .box-preview-card, .membership-heading, .plan, .manifesto-copy, .signup-copy, .signup-form"
  );
  revealTargets.forEach((element, index) => {
    element.classList.add("js-reveal");
    if (element.classList.contains("process-item") || element.classList.contains("box-preview-card")) {
      element.style.transitionDelay = `${(index % 3) * 100}ms`;
    }
  });
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.14, rootMargin: "0px 0px -35px 0px" });
  revealTargets.forEach(element => revealObserver.observe(element));
}

// City carousel: slow crossfades and image drift, paused on hover/focus.
const slider = document.getElementById("collectionSlider");
const slides = Array.from(slider.querySelectorAll(".collection-slide"));
const dots = Array.from(document.querySelectorAll(".progress-dot"));
const previousButton = document.getElementById("previousSlide");
const nextButton = document.getElementById("nextSlide");
const slideCaption = document.getElementById("slideCaption");
const slideNames = ["New Orleans", "Charleston", "New York", "Portland", "Santa Fe"];
let currentSlide = 0;
let timer = null;
let hovered = false;
let focused = false;
function showSlide(index) {
  currentSlide = (index + slides.length) % slides.length;
  slides.forEach((slide, i) => {
    const active = i === currentSlide;
    slide.classList.toggle("active", active);
    slide.setAttribute("aria-hidden", String(!active));
  });
  dots.forEach((dot, i) => {
    const active = i === currentSlide;
    dot.classList.toggle("active", active);
    if (active) dot.setAttribute("aria-current", "true");
    else dot.removeAttribute("aria-current");
  });
  slideCaption.textContent = `A little piece of ${slideNames[currentSlide]}`;
}
function stopSlideshow() {
  if (timer !== null) { clearInterval(timer); timer = null; }
}
function startSlideshow() {
  stopSlideshow();
  if (reducedMotion.matches || hovered || focused) return;
  timer = setInterval(() => showSlide(currentSlide + 1), 7500);
}
function moveSlide(direction) { showSlide(currentSlide + direction); startSlideshow(); }
nextButton.addEventListener("click", () => moveSlide(1));
previousButton.addEventListener("click", () => moveSlide(-1));
dots.forEach((dot, i) => dot.addEventListener("click", () => { showSlide(i); startSlideshow(); }));
slider.addEventListener("mouseenter", () => { hovered = true; stopSlideshow(); });
slider.addEventListener("mouseleave", () => { hovered = false; startSlideshow(); });
slider.addEventListener("focusin", () => { focused = true; stopSlideshow(); });
slider.addEventListener("focusout", event => {
  if (!slider.contains(event.relatedTarget)) { focused = false; startSlideshow(); }
});
reducedMotion.addEventListener?.("change", startSlideshow);
showSlide(0);
startSlideshow();

// Demonstration only: no email is transmitted or saved.
const signupForm = document.getElementById("signupForm");
const formMessage = document.getElementById("formMessage");
signupForm.addEventListener("submit", event => {
  event.preventDefault();
  const email = document.getElementById("email").value.trim();
  if (!email) return;
  formMessage.textContent = `Thanks — ${email} was entered in this demonstration. Nothing was sent or stored.`;
  signupForm.reset();
});