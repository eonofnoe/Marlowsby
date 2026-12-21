/* Product viewer enhances the static collection pages without fetching data. */
(() => {
  const dialog = document.getElementById("productDialog");
  if (!dialog || typeof dialog.showModal !== "function") return;
  const cards = [...document.querySelectorAll("[data-product-card]")];
  if (!cards.length) return;
  const image = document.getElementById("dialogProductImage");
  const title = document.getElementById("dialogProductName");
  const description = document.getElementById("dialogProductDescription");
  const category = document.getElementById("dialogProductCategory");
  const inspiration = document.getElementById("dialogProductInspiration");
  const counter = document.getElementById("dialogProductCount");
  let current = 0, opener;
  function show(index) {
    current = (index + cards.length) % cards.length;
    const card = cards[current];
    const source = card.querySelector(".product-image");
    image.src = source.src;
    image.alt = source.alt;
    title.textContent = card.querySelector(".product-name").textContent;
    description.textContent = card.querySelector(".product-description").textContent;
    category.textContent = card.querySelector(".product-category").textContent;
    if (inspiration) {
      const staticInspiration = card.querySelector(".product-inspiration");
      inspiration.textContent =
        (card.getAttribute ? card.getAttribute("data-inspiration") : card.dataset?.inspiration) ||
        (staticInspiration && staticInspiration.textContent.trim()) || "";
    }
    counter.textContent = (current + 1) + " of " + cards.length + " — " + title.textContent;
  }
  cards.forEach((card,index) => {
    const button = card.querySelector("[data-product-open]");
    button.hidden = false;
    button.addEventListener("click", () => {
      opener = button;
      show(index);
      dialog.showModal();
      document.body.classList.add("dialog-open");
    });
  });
  document.body.classList.add("has-product-viewer");
  dialog.querySelector(".dialog-close").addEventListener("click", () => dialog.close());
  document.getElementById("previousProduct").addEventListener("click", () => show(current - 1));
  document.getElementById("nextProduct").addEventListener("click", () => show(current + 1));
  dialog.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      show(current + (event.key === "ArrowRight" ? 1 : -1));
    }
    if (event.key === "Tab") {
      const controls = [...dialog.querySelectorAll("button:not([disabled]), [href], [tabindex]:not([tabindex='-1'])")]
        .filter(control => !control.hidden);
      if (!controls.length) return;
      const first = controls[0], last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault(); first.focus();
      }
    }
  });
  dialog.addEventListener("click", event => {
    if (event.target === dialog) {
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
    }
  });
  dialog.addEventListener("close", () => {
    document.body.classList.remove("dialog-open");
    if (opener) opener.focus();
  });
})();
