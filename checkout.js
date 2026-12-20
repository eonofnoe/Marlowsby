/* Marlowby: client-side simulated checkout. No networking or storage. */
(function () {
  "use strict";

  function resolveSelection(data, planId, cityId) {
    const plan = data.plans.find(item => item.id === planId) ||
      data.plans.find(item => item.id === data.defaults.plan) || data.plans[0];
    const city = data.cities.find(item => item.id === cityId) ||
      data.cities.find(item => item.id === data.defaults.city) || data.cities[0];
    const products = plan.id === "explorer"
      ? city.products.filter(item => city.explorerProducts.includes(item.id))
      : city.products.slice();
    return { plan, city, products, monthlyPrice: plan.price, chargedToday: 0 };
  }

  function createFlow(data, planId, cityId) {
    let selection = resolveSelection(data, planId, cityId);
    let step = 0;
    let completed = false;
    return {
      get state() { return { selection, step, completed }; },
      select(plan, city) {
        if (!completed) selection = resolveSelection(data, plan, city);
      },
      next() { if (!completed && step < 2) step += 1; },
      back() { if (!completed && step > 0) step -= 1; },
      edit(target) {
        if (!completed && Number.isInteger(target) && target >= 0 && target < step) step = target;
      },
      finish(confirmed) {
        if (step !== 2 || completed || confirmed !== true) return false;
        completed = true;
        return true;
      },
      restart() { step = 0; completed = false; }
    };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { resolveSelection, createFlow };
  }
  if (typeof document === "undefined") return;

  const dataNode = document.getElementById("checkoutData");
  const layout = document.getElementById("checkoutLayout");
  const form = document.getElementById("checkoutForm");
  if (!dataNode || !layout || !form) return;
  const data = JSON.parse(dataNode.textContent);
  const params = new URLSearchParams(window.location.search);
  const flow = createFlow(data, params.get("plan"), params.get("city"));

  const get = id => document.getElementById(id);
  const set = (id, value) => { get(id).textContent = value; };
  const money = value => "$" + value.toFixed(2);
  const steps = Array.from(form.querySelectorAll("[data-checkout-step]"));
  const indicators = Array.from(document.querySelectorAll("[data-step-indicator]"));
  const progress = document.querySelector(".checkout-progress");
  const success = get("checkoutSuccess");
  const confirmation = get("demoConfirm");
  const error = get("demoConfirmError");
  confirmation.setAttribute("aria-describedby", "demoConfirmError");

  function focusSection(section) {
    const title = section.querySelector("h2");
    if (!title) return;
    title.focus({ preventScroll: true });
    title.scrollIntoView({ block: "start", behavior: "auto" });
  }

  function clearConfirmation() {
    confirmation.checked = false;
    confirmation.removeAttribute("aria-invalid");
    error.hidden = true;
  }

  function syncRadios() {
    const { plan, city } = flow.state.selection;
    for (const input of form.querySelectorAll('input[name="plan"]')) {
      input.checked = input.value === plan.id;
    }
    for (const input of form.querySelectorAll('input[name="city"]')) {
      input.checked = input.value === city.id;
    }
  }

  function updateUrl() {
    const { plan, city } = flow.state.selection;
    const url = new URL(window.location.href);
    url.searchParams.set("plan", plan.id);
    url.searchParams.set("city", city.id);
    // Only the non-personal selections are represented in the URL.
    try { window.history.replaceState(null, "", url); } catch (_) {}
  }

  function updateSummary(announce) {
    const { plan, city, products, monthlyPrice } = flow.state.selection;
    const image = get("summaryImage");
    image.src = city.image;
    image.alt = city.name + " collection packaging";
    set("summaryCity", city.name);
    set("summaryPlan", plan.name);
    set("summaryPrice", "$" + monthlyPrice + " / month");
    set("compactSelection", city.name + " · " + plan.name);
    set("compactPrice", "$" + monthlyPrice + " / month");
    set("summaryCount", products.length + " snacks in this preview");
    const items = products.map(product => {
      const item = document.createElement("li");
      item.textContent = product.name;
      return item;
    });
    get("summaryProducts").replaceChildren(...items);
    set("summaryExtras", [plan.guide, plan.extras].filter(Boolean).join(" · "));
    set("summaryTotal", money(monthlyPrice));
    set("reviewPlan", plan.name + " membership");
    set("reviewCity", city.name + " · " + products.length + " snacks");
    set("reviewPrice", money(monthlyPrice) + " / month (illustrative)");
    if (announce) set("selectionAnnouncement", plan.name + ", " + city.name + ", " +
      products.length + " snacks, " + money(monthlyPrice) + " per month. No payment today.");
  }

  function renderStep(focus) {
    const { step, completed } = flow.state;
    form.hidden = completed;
    progress.hidden = completed;
    get("compactSummary").hidden = completed;
    success.hidden = !completed;
    steps.forEach((section, index) => { section.hidden = index !== step; });
    indicators.forEach((indicator, index) => {
      if (index === step) indicator.setAttribute("aria-current", "step");
      else indicator.removeAttribute("aria-current");
      indicator.classList.toggle("is-complete", index < step || completed);
    });
    if (completed) {
      const { plan, city, monthlyPrice } = flow.state.selection;
      set("successMessage", "Your " + plan.name + " demo membership starts in " + city.name + ".");
      set("successPrice", money(monthlyPrice) + " / month");
      get("successCollection").href = "collections/" + city.id + ".html";
    }
    if (focus) focusSection(completed ? success : steps[step]);
  }

  form.addEventListener("change", event => {
    const input = event.target;
    if (input.name === "plan" || input.name === "city") {
      const selectedPlan = form.querySelector('input[name="plan"]:checked');
      const selectedCity = form.querySelector('input[name="city"]:checked');
      if (!selectedPlan || !selectedCity) return;
      flow.select(selectedPlan.value, selectedCity.value);
      clearConfirmation();
      updateSummary(true);
      updateUrl();
    } else if (input === confirmation && confirmation.checked) {
      confirmation.removeAttribute("aria-invalid");
      error.hidden = true;
    }
  });

  form.querySelectorAll("[data-next]").forEach(button => button.addEventListener("click", () => {
    flow.next();
    renderStep(true);
  }));
  form.querySelectorAll("[data-back]").forEach(button => button.addEventListener("click", () => {
    flow.back();
    renderStep(true);
  }));
  form.querySelectorAll("[data-edit-step]").forEach(button => button.addEventListener("click", () => {
    flow.edit(Number(button.dataset.editStep));
    renderStep(true);
  }));

  form.addEventListener("submit", event => {
    event.preventDefault();
    if (flow.state.step !== 2 || flow.state.completed) return;
    if (!flow.finish(confirmation.checked)) {
      error.hidden = false;
      confirmation.setAttribute("aria-invalid", "true");
      confirmation.focus();
      return;
    }
    renderStep(true);
  });

  get("restartCheckout").addEventListener("click", () => {
    flow.restart();
    clearConfirmation();
    syncRadios();
    updateSummary(false);
    renderStep(true);
  });

  syncRadios();
  updateSummary(false);
  renderStep(false);
  layout.hidden = false;
})();
