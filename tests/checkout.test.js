// Run with: node --test tests/checkout.test.js
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { resolveSelection, createFlow } = require("../checkout.js");
const html = fs.readFileSync(path.join(__dirname, "..", "checkout.html"), "utf8");
const data = JSON.parse(html.match(/<script type="application\/json" id="checkoutData">([\s\S]*?)<\/script>/)[1]);
const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "collections.json"), "utf8"));

for (const city of data.cities) {
  test(city.name + " — Explorer and Collector previews match catalog", () => {
    const entry = catalog.collections.find(item => item.slug === city.id);
    assert.ok(entry, "City exists in catalog");
    assert.deepEqual(city.products.map(p => p.id), entry.products.map(p => p.slug));
    assert.deepEqual(city.products.map(p => p.name), entry.products.map(p => p.name));
    for (const plan of data.plans) {
      const result = resolveSelection(data, plan.id, city.id);
      assert.equal(result.city.id, city.id);
      assert.equal(result.plan.id, plan.id);
      assert.equal(result.monthlyPrice, plan.id === "explorer" ? 29 : 49);
      assert.equal(result.chargedToday, 0);
      if (plan.id === "explorer") {
        assert.ok(result.products.length >= 3 && result.products.length <= 4);
        assert.deepEqual(result.products.map(p => p.id).sort(), city.explorerProducts.slice().sort());
      } else {
        assert.equal(result.products.length, entry.products.length);
        assert.ok(result.products.length >= 5 && result.products.length <= 7);
      }
    }
  });
}
test("Invalid parameters use a safe default", () => {
  const result = resolveSelection(data, "<script>", "unknown");
  assert.equal(result.plan.id, data.defaults.plan);
  assert.equal(result.city.id, data.defaults.city);
});
test("Each plan/city deep link starts a consistent flow", () => {
  for (const plan of data.plans) {
    for (const city of data.cities) {
      const flow = createFlow(data, plan.id, city.id);
      assert.equal(flow.state.step, 0);
      assert.equal(flow.state.selection.plan.id, plan.id);
      assert.equal(flow.state.selection.city.id, city.id);
      assert.equal(flow.finish(true), false, "Cannot confirm before review");
      flow.next();
      assert.equal(flow.state.step, 1);
      flow.next();
      assert.equal(flow.state.step, 2);
      assert.equal(flow.finish(false), false, "Explicit demo confirmation required");
      assert.equal(flow.finish(true), true);
      assert.equal(flow.state.completed, true);
      assert.equal(flow.state.selection.chargedToday, 0);
      assert.equal(flow.finish(true), false, "Cannot complete twice");
      flow.restart();
      assert.equal(flow.state.completed, false);
      assert.equal(flow.state.step, 0);
    }
  }
});
test("Back, edit, plan changes and city changes preserve a consistent summary", () => {
  const flow = createFlow(data, "explorer", "new-york");
  flow.back();
  assert.equal(flow.state.step, 0);
  flow.next();
  flow.next();
  flow.edit(0);
  assert.equal(flow.state.step, 0);
  flow.select("collector","austin");
  assert.equal(flow.state.selection.monthlyPrice, 49);
  assert.equal(flow.state.selection.products.length, 6);
  flow.next();
  flow.next();
  flow.back();
  assert.equal(flow.state.step, 1);
  flow.next();
  flow.next();
  assert.equal(flow.state.step, 2);
  assert.equal(flow.finish(true), true);
  flow.select("explorer","miami");
  assert.equal(flow.state.selection.city.id, "austin");
  flow.restart();
  flow.select("explorer","miami");
  assert.equal(flow.state.selection.monthlyPrice, 29);
  assert.equal(flow.state.selection.products.length, 3);
});

test("Browser handler harness — deep link, summary, review, confirmation and restart", () => {
  const vm = require("node:vm");
  function element(properties = {}) {
    return {
      hidden: false, textContent: "", checked: false, listeners: {}, attributes: {},
      classList: { toggle() {} },
      addEventListener(name, handler) { this.listeners[name] = handler; },
      dispatch(name, event = {}) { this.listeners[name]?.(event); },
      setAttribute(name, value) { this.attributes[name] = value; },
      removeAttribute(name) { delete this.attributes[name]; },
      replaceChildren(...children) { this.children = children; },
      focus() { this.focused = true; },
      scrollIntoView() { this.scrolled = true; },
      ...properties
    };
  }
  const ids = Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(match => [match[1], element()]));
  ids.checkoutData.textContent = JSON.stringify(data);
  const form = ids.checkoutForm;
  const planInputs = data.plans.map(plan => element({ name: "plan", value: plan.id }));
  const cityInputs = data.cities.map(city => element({ name: "city", value: city.id }));
  const steps = Array.from({ length: 3 }, () => element({ querySelector: () => element() }));
  const indicators = Array.from({ length: 3 }, () => element());
  const next = [element(), element()], back = [element(), element()];
  const edit = [element({ dataset: { editStep: "0" } }), element({ dataset: { editStep: "1" } })];
  ids.checkoutSuccess.querySelector = () => element();
  const progress = element();
  const queries = {
    "[data-checkout-step]": steps, 'input[name="plan"]': planInputs, 'input[name="city"]': cityInputs,
    "[data-next]": next, "[data-back]": back, "[data-edit-step]": edit
  };
  form.querySelectorAll = selector => queries[selector] || [];
  form.querySelector = selector => selector.includes("plan") ? planInputs.find(i => i.checked) : cityInputs.find(i => i.checked);
  const document = {
    getElementById: id => ids[id],
    querySelectorAll: () => indicators, querySelector: () => progress,
    createElement: () => element()
  };
  const window = { location: { search: "?plan=collector&city=austin", href: "https://example.com/checkout.html?plan=collector&city=austin" },
    history: { replaceState(_state, _title, url) { this.lastUrl = url; } } };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "checkout.js"), "utf8"), { document, window, URL, URLSearchParams });
  assert.equal(ids.checkoutLayout.hidden, false);
  assert.equal(ids.summaryCity.textContent, "Austin");
  assert.equal(ids.summaryTotal.textContent, "$49.00");
  assert.equal(ids.summaryProducts.children.length, 6);
  assert.equal(steps[0].hidden, false);
  assert.equal(steps[1].hidden, true);
  for (const radio of planInputs) radio.checked = radio.value === "explorer";
  for (const radio of cityInputs) radio.checked = radio.value === "miami";
  form.dispatch("change", { target: cityInputs.find(radio => radio.checked) });
  assert.equal(ids.summaryCity.textContent, "Miami");
  assert.equal(ids.summaryTotal.textContent, "$29.00");
  assert.equal(ids.summaryProducts.children.length, 3);
  assert.equal(window.history.lastUrl.searchParams.get("city"), "miami");
  next[0].dispatch("click");
  assert.equal(steps[1].hidden, false);
  next[1].dispatch("click");
  assert.equal(steps[2].hidden, false);
  assert.equal(ids.reviewPlan.textContent, "Explorer membership");
  let prevented = false;
  form.dispatch("submit", { preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(ids.demoConfirmError.hidden, false);
  assert.equal(ids.demoConfirm.focused, true);
  ids.demoConfirm.checked = true;
  form.dispatch("change", { target: ids.demoConfirm });
  form.dispatch("submit", { preventDefault() {} });
  assert.equal(ids.checkoutSuccess.hidden, false);
  assert.equal(form.hidden, true);
  assert.equal(ids.successCollection.href, "collections/miami.html");
  assert.equal(ids.successPrice.textContent, "$29.00 / month");
  ids.restartCheckout.dispatch("click");
  assert.equal(form.hidden, false);
  assert.equal(steps[0].hidden, false);
  assert.equal(ids.checkoutSuccess.hidden, true);
  assert.equal(ids.demoConfirm.checked, false);
});
