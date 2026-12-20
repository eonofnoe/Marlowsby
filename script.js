/* Marlowby shared homepage navigation and manual collection selection. */
const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");
function closeMenu() {
  if (!menuToggle || !navLinks) return;
  navLinks.classList.remove("is-open");
  menuToggle.setAttribute("aria-expanded","false");
  menuToggle.setAttribute("aria-label","Open navigation");
}
if (menuToggle && navLinks) {
  document.documentElement.classList.add("js-nav");
  menuToggle.addEventListener("click", () => {
    const open = menuToggle.getAttribute("aria-expanded") !== "true";
    navLinks.classList.toggle("is-open",open);
    menuToggle.setAttribute("aria-expanded",String(open));
    menuToggle.setAttribute("aria-label",open ? "Close navigation" : "Open navigation");
  });
  navLinks.querySelectorAll("a").forEach(link => link.addEventListener("click",closeMenu));
  document.addEventListener("keydown",event => {
    if(event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true"){closeMenu();menuToggle.focus();}
  });
  document.addEventListener("click",event => {if(!navLinks.contains(event.target)&&!menuToggle.contains(event.target)) closeMenu();});
}
const slider = document.getElementById("collectionSlider");
if (slider) {
  const slides = [...slider.querySelectorAll(".collection-slide")];
  const buttons = [...slider.querySelectorAll(".progress-dot")];
  const caption = document.getElementById("slideCaption");
  let current = 0;
  function hashIndex(){ return slides.findIndex(slide => "#" + slide.id === location.hash); }
  function showSlide(index){
    current = (index+slides.length)%slides.length;
    slides.forEach((slide,i)=>{
      const active = i===current;
      slide.classList.toggle("active",active);
      slide.setAttribute("aria-hidden",String(!active));
      slide.inert = !active;
      slide.hidden = !active;
    });
    buttons.forEach((button,i)=>{
      const active = i===current;
      button.classList.toggle("active",active);
      if(active) button.setAttribute("aria-current","true");
      else button.removeAttribute("aria-current");
    });
    if(caption) caption.textContent = slides[current].querySelector("h3").textContent + " · " + (current+1) + " of " + slides.length;
    const chooser=slider.querySelector(".slider-progress");
    const selected=buttons[current];
    if(chooser && selected){
      const offset=selected.offsetLeft;
      if(offset<chooser.scrollLeft || offset+selected.offsetWidth>chooser.scrollLeft+chooser.clientWidth)
        chooser.scrollLeft=offset-(chooser.clientWidth-selected.offsetWidth)/2;
    }
  }
  document.getElementById("nextSlide")?.addEventListener("click",()=>showSlide(current+1));
  document.getElementById("previousSlide")?.addEventListener("click",()=>showSlide(current-1));
  buttons.forEach((button,i)=>button.addEventListener("click",()=>showSlide(i)));
  slider.addEventListener("keydown",event=>{
    const onChoice=buttons.includes(document.activeElement);
    if (!onChoice && !event.target.closest(".slider-arrow")) return;
    if (["ArrowRight","ArrowLeft","Home","End"].includes(event.key)) {
      event.preventDefault();
      showSlide(event.key==="Home"?0:event.key==="End"?slides.length-1:current+(event.key==="ArrowRight"?1:-1));
      if(onChoice) buttons[current].focus({preventScroll:true});
    }
  });
  showSlide(Math.max(0,hashIndex()));
  window.addEventListener("hashchange",()=>{const index=hashIndex();if(index>=0){showSlide(index);slides[index].scrollIntoView({block:"nearest"});}});
}
// Demo only: no email is transmitted or stored.
document.getElementById("signupForm")?.addEventListener("submit", event=>{
  event.preventDefault();
  const message=document.getElementById("formMessage");
  if(message) message.textContent="Demo sign-up complete. No email was sent or stored.";
  event.currentTarget.reset();
});

/* Reveal enhancement: no content starts hidden; reduced-motion users see no animation. */
if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-revealed");
        observer.unobserve(entry.target);
      }
    });
  }, {threshold:0.12});
  document.querySelectorAll("[data-reveal]").forEach(element=>observer.observe(element));
}
