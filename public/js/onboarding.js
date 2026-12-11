// FitSphere — member onboarding wizard (steps, live price, BMI, review)
// Without JavaScript the form is one long page and still submits normally.
(function () {
  "use strict";

  var form = document.querySelector("[data-wizard]");
  if (!form) return;

  var steps = Array.prototype.slice.call(form.querySelectorAll("[data-step]"));
  var tabs = Array.prototype.slice.call(form.querySelectorAll("[data-step-tab]"));
  var btnBack = form.querySelector("[data-wizard-back]");
  var btnNext = form.querySelector("[data-wizard-next]");
  var btnSubmit = form.querySelector("[data-wizard-submit]");
  var progress = form.querySelector("[data-wizard-progress]");
  var total = steps.length;
  var current = Math.min(Math.max(Number(form.getAttribute("data-start-step")) || 1, 1), total);

  var rupee = function (n) {
    var v = Number(n) || 0;
    return "₹" + v.toLocaleString("en-IN", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });
  };
  var fmtDate = function (iso) {
    if (!iso) return "—";
    var d = new Date(iso + "T00:00:00");
    return isNaN(d) ? "—" : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  };
  var addDays = function (iso, days) {
    var p = iso.split("-").map(Number);
    var d = new Date(p[0], p[1] - 1, p[2] + days);
    var pad = function (x) { return String(x).padStart(2, "0"); };
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  };
  var checked = function (name) { return form.querySelector('input[name="' + name + '"]:checked'); };
  var val = function (name) {
    var el = form.elements[name];
    if (!el) return "";
    if (el.type === "checkbox") return el.checked;
    return (el.value || "").trim();
  };

  /* ---------------- Steps ---------------- */

  function show(n, initial) {
    current = n;
    steps.forEach(function (s) {
      s.classList.toggle("is-current", Number(s.getAttribute("data-step")) === n);
    });
    tabs.forEach(function (t) {
      var k = Number(t.getAttribute("data-step-tab"));
      t.classList.toggle("is-current", k === n);
      t.classList.toggle("is-done", k < n);
      if (k === n) t.setAttribute("aria-current", "step");
      else t.removeAttribute("aria-current");
    });
    btnBack.style.visibility = n === 1 ? "hidden" : "visible";
    btnNext.hidden = n === total;
    btnSubmit.hidden = n !== total;
    progress.textContent = "Step " + n + " of " + total;
    if (n === total) buildReview();

    var section = steps[n - 1];
    var firstInvalid = section.querySelector("[aria-invalid='true']");
    var focusEl = firstInvalid || section.querySelector("input:not([type=hidden]), select, textarea");
    if (initial && n === 1) return; // first load: don't jump the page
    if (focusEl && document.activeElement !== focusEl) focusEl.focus({ preventScroll: true });
    form.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // Extra rules the browser can't express on its own
  function applyCustomRules() {
    var h = form.elements.heightCm;
    var w = form.elements.weightKg;
    if (h && w) {
      var msg = (h.value && !w.value) || (!h.value && w.value) ? "Enter both height and weight (or neither)" : "";
      (h.value ? w : h).setCustomValidity(msg);
      (h.value ? h : w).setCustomValidity("");
    }
    var type = checked("trainingTypeId");
    var trainer = form.elements.trainerId;
    if (trainer) {
      var needs = type && type.getAttribute("data-requires") === "1";
      trainer.setCustomValidity(needs && !trainer.value ? "Personal training needs a trainer" : "");
    }
  }

  function stepIsValid(n) {
    applyCustomRules();
    var fields = steps[n - 1].querySelectorAll("input, select, textarea");
    for (var i = 0; i < fields.length; i += 1) {
      var el = fields[i];
      if (el.closest("[hidden]")) continue;
      if (!el.checkValidity()) {
        el.reportValidity();
        return false;
      }
    }
    return true;
  }

  btnNext.addEventListener("click", function () {
    if (stepIsValid(current)) show(Math.min(current + 1, total));
  });
  btnBack.addEventListener("click", function () {
    show(Math.max(current - 1, 1));
  });
  form.querySelectorAll("[data-goto-step]").forEach(function (b) {
    b.addEventListener("click", function () { show(Number(b.getAttribute("data-goto-step"))); });
  });
  // Clicking a finished step in the stepper jumps back to it
  tabs.forEach(function (t) {
    t.addEventListener("click", function () {
      var k = Number(t.getAttribute("data-step-tab"));
      if (k < current) show(k);
    });
  });

  // Enter key moves to the next step instead of submitting early
  form.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && current < total && e.target.tagName !== "TEXTAREA" && e.target.type !== "submit") {
      e.preventDefault();
      btnNext.click();
    }
  });
  form.addEventListener("submit", function (e) {
    if (current < total) {
      // Not a real submit: stop here so the double-submit guard in app.js doesn't lock the form
      e.preventDefault();
      e.stopImmediatePropagation();
      btnNext.click();
      return;
    }
    // Final check of every step before sending
    for (var n = 1; n < total; n += 1) {
      if (!stepIsValid(n)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        show(n);
        stepIsValid(n);
        return;
      }
    }
  }, true);

  /* ---------------- Trainer field ---------------- */

  var trainerWrap = form.querySelector("[data-trainer-field]");
  function syncTrainer() {
    if (!trainerWrap) return;
    var type = checked("trainingTypeId");
    var allows = type && (type.getAttribute("data-requires") === "1" || type.getAttribute("data-allows") === "1");
    trainerWrap.hidden = !allows;
    var select = trainerWrap.querySelector("select");
    if (!allows && select) select.value = "";
    if (select) select.required = Boolean(type && type.getAttribute("data-requires") === "1");
  }

  /* ---------------- Price summary ---------------- */

  function priceSummary() {
    var plan = checked("planId");
    var type = checked("trainingTypeId");
    var start = val("startDate");
    var discount = Math.max(0, Number(val("discount")) || 0);
    var set = function (sel, text) {
      var el = form.querySelector(sel);
      if (el) el.textContent = text;
    };

    if (!plan) {
      ["[data-sum-plan]", "[data-sum-training]", "[data-sum-discount]", "[data-sum-period]", "[data-sum-total]"].forEach(function (s) { set(s, "—"); });
      return null;
    }
    var price = Number(plan.getAttribute("data-price")) || 0;
    var days = Number(plan.getAttribute("data-days")) || 30;
    var months = Math.max(1, Math.round(days / 30));
    var fee = type ? (Number(type.getAttribute("data-fee")) || 0) * months : 0;
    var gross = price + fee;
    var disc = Math.min(discount, gross);
    var end = start ? addDays(start, days - 1) : "";

    set("[data-sum-plan]", plan.getAttribute("data-name") + " · " + rupee(price));
    set("[data-sum-training]", type ? (fee ? rupee(fee) + " (" + months + " × " + rupee(type.getAttribute("data-fee")) + ")" : "Included") : "—");
    set("[data-sum-discount]", disc ? "− " + rupee(disc) : "—");
    set("[data-sum-period]", start ? fmtDate(start) + " → " + fmtDate(end) : "—");
    set("[data-sum-total]", rupee(gross - disc));
    return { plan: plan.getAttribute("data-name"), type: type && type.getAttribute("data-name"), total: gross - disc, start: start, end: end };
  }

  /* ---------------- BMI ---------------- */

  var bmiOut = form.querySelector("[data-bmi-output]");
  function bmi() {
    var h = Number(val("heightCm"));
    var w = Number(val("weightKg"));
    if (!bmiOut) return null;
    if (!h || !w) {
      bmiOut.textContent = "—";
      return null;
    }
    var b = w / Math.pow(h / 100, 2);
    var band = b < 18.5 ? "Underweight" : b < 25 ? "Healthy" : b < 30 ? "Overweight" : "Obese";
    bmiOut.textContent = b.toFixed(1) + " · " + band;
    return b.toFixed(1) + " (" + band + ")";
  }

  /* ---------------- Review ---------------- */

  function optionText(name) {
    var el = form.elements[name];
    if (!el || !el.value) return "";
    return el.tagName === "SELECT" ? el.options[el.selectedIndex].text : el.value;
  }

  function fill(n, rows) {
    var dl = form.querySelector('[data-review="' + n + '"]');
    if (!dl) return;
    dl.innerHTML = "";
    rows.forEach(function (r) {
      var dt = document.createElement("dt");
      var dd = document.createElement("dd");
      dt.textContent = r[0];
      dd.textContent = r[1] || "—"; // textContent: user input is never parsed as HTML
      dl.appendChild(dt);
      dl.appendChild(dd);
    });
  }

  function buildReview() {
    var sum = priceSummary() || {};
    fill(1, [
      ["Name", [val("firstName"), val("lastName")].filter(Boolean).join(" ")],
      ["Mobile", val("phone")],
      ["Email", val("email")],
      ["Gender", optionText("gender")],
      ["Date of birth", fmtDate(val("dob"))],
    ]);
    fill(2, [
      ["Address", [val("addressLine1"), val("addressLine2"), val("city"), val("state"), val("pincode")].filter(Boolean).join(", ")],
      ["Emergency contact", [val("emergencyContactName"), val("emergencyContactPhone")].filter(Boolean).join(" · ")],
    ]);
    fill(3, [
      ["Goal", optionText("fitnessGoal")],
      ["Level / activity", [optionText("fitnessLevel"), optionText("activityLevel")].filter(Boolean).join(" · ")],
      ["Height / weight", val("heightCm") ? val("heightCm") + " cm · " + val("weightKg") + " kg" : ""],
      ["BMI", bmi() || ""],
      ["Medical notes", val("medicalConditions") || "None declared"],
    ]);
    fill(4, [
      ["Plan", sum.plan],
      ["Training", sum.type],
      ["Trainer", optionText("trainerId")],
      ["Period", sum.start ? fmtDate(sum.start) + " → " + fmtDate(sum.end) : ""],
      ["Total", sum.total !== undefined ? rupee(sum.total) + (val("paymentReceived") ? " · paid" : " · payment pending") : ""],
    ]);
  }

  /* ---------------- Wire up ---------------- */

  form.addEventListener("change", function (e) {
    if (e.target.name === "trainingTypeId") syncTrainer();
    priceSummary();
  });
  form.addEventListener("input", function (e) {
    if (e.target.name === "heightCm" || e.target.name === "weightKg") bmi();
    if (e.target.name === "discount") priceSummary();
    if (e.target.setCustomValidity) e.target.setCustomValidity("");
  });

  syncTrainer();
  priceSummary();
  bmi();
  show(current, true);
})();
