/* MARLOWBY — connected navigation, cinematic city edit, restrained reveals. */
const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");
const siteHeader = document.querySelector(".site-header");

function closeMenu() {
  if (!menuToggle || !navLinks) return;
  navLinks.classList.remove("is-open");
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Open navigation");
}

if (menuToggle && navLinks) {
  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    navLinks.classList.toggle("is-open", !isOpen);
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
  });
  navLinks.querySelectorAll("a").forEach(link => link.addEventListener("click", closeMenu));
  document.addEventListener("keydown", event => { if (event.key === "Escape") closeMenu(); });
  document.addEventListener("click", event => {
    if (!navLinks.contains(event.target) && !menuToggle.contains(event.target)) closeMenu();
  });
}

// The navigation changes gently from the hero photograph to the shared paper surface.
if (siteHeader) {
  const updateHeader = () => siteHeader.classList.toggle("is-scrolled", window.scrollY > 48);
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });
}

// Reveal related content in a calm sequence; leave everything visible without support.
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
if (!reducedMotion.matches && "IntersectionObserver" in window) {
  const targets = document.querySelectorAll(
    ".intro-top, .intro-layout, .process-item, .city-edit-heading, .box-preview-heading, .box-preview-card, .box-preview-note, .membership-heading, .plan, .fine-print, .manifesto-image, .manifesto-copy, .signup-copy, .signup-form"
  );
  targets.forEach((element, index) => {
    element.classList.add("js-reveal");
    if (element.classList.contains("process-item") || element.classList.contains("box-preview-card") || element.classList.contains("plan")) {
      element.style.transitionDelay = `${(index % 3) * 90}ms`;
    }
  });
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
  targets.forEach(element => observer.observe(element));
}

// City carousel: slow cinematic crossfades, with controls and sensible pause behavior.
const slider = document.getElementById("collectionSlider");
if (slider) {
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
    if (slideCaption) slideCaption.textContent = `A little piece of ${slideNames[currentSlide]}`;
  }
  function stopSlideshow() {
    if (timer !== null) { window.clearInterval(timer); timer = null; }
  }
  function startSlideshow() {
    stopSlideshow();
    if (reducedMotion.matches || hovered || focused || document.hidden) return;
    timer = window.setInterval(() => showSlide(currentSlide + 1), 7500);
  }
  function moveSlide(direction) { showSlide(currentSlide + direction); startSlideshow(); }

  nextButton?.addEventListener("click", () => moveSlide(1));
  previousButton?.addEventListener("click", () => moveSlide(-1));
  dots.forEach((dot, i) => dot.addEventListener("click", () => { showSlide(i); startSlideshow(); }));
  slider.addEventListener("mouseenter", () => { hovered = true; stopSlideshow(); });
  slider.addEventListener("mouseleave", () => { hovered = false; startSlideshow(); });
  slider.addEventListener("focusin", () => { focused = true; stopSlideshow(); });
  slider.addEventListener("focusout", event => {
    if (!slider.contains(event.relatedTarget)) { focused = false; startSlideshow(); }
  });
  document.addEventListener("visibilitychange", () => document.hidden ? stopSlideshow() : startSlideshow());
  reducedMotion.addEventListener?.("change", startSlideshow);
  showSlide(0);
  startSlideshow();
}

// Demonstration only: no email is transmitted or saved.
const signupForm = document.getElementById("signupForm");
const formMessage = document.getElementById("formMessage");
if (signupForm && formMessage) {
  signupForm.addEventListener("submit", event => {
    event.preventDefault();
    const email = document.getElementById("email")?.value.trim();
    if (!email) return;
    formMessage.textContent = `Thanks — ${email} was entered in this website demonstration. Nothing was sent or stored.`;
    signupForm.reset();
  });
}
