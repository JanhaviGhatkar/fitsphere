// FitSphere — shared UI behaviour (no inline scripts, so the CSP stays strict)
(function () {
  "use strict";

  // Lets CSS tell JS-enhanced pages apart (e.g. the wizard shows one step at a time)
  document.documentElement.classList.add("js");

  // Buttons / links that need a confirmation: data-confirm="Deactivate this member?"
  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-confirm]");
    if (el && !window.confirm(el.getAttribute("data-confirm"))) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);

  // Show / hide password
  document.querySelectorAll("[data-toggle-password]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var input = document.getElementById(btn.getAttribute("data-toggle-password"));
      if (!input) return;
      var show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
      btn.setAttribute("aria-pressed", String(show));
    });
  });

  // Prevent double submit + show a busy label
  document.querySelectorAll("form[data-busy]").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      if (form.dataset.submitted) {
        e.preventDefault(); // e.g. OTP auto-submit + Enter key
        return;
      }
      form.dataset.submitted = "1";
      var btn = form.querySelector("button[type=submit]");
      if (!btn || btn.disabled) return;
      btn.disabled = true;
      btn.dataset.label = btn.textContent;
      btn.textContent = form.getAttribute("data-busy") || "Please wait…";
    });
  });

  // OTP box: digits only, auto-submit when complete
  document.querySelectorAll("[data-otp-input]").forEach(function (input) {
    input.addEventListener("input", function () {
      var max = Number(input.getAttribute("maxlength")) || 6;
      input.value = input.value.replace(/\D/g, "").slice(0, max);
      if (input.value.length === max && input.form) {
        if (typeof input.form.requestSubmit === "function") input.form.requestSubmit();
        else input.form.submit();
      }
    });
  });

  // "Resend code" countdown
  document.querySelectorAll("[data-resend-in]").forEach(function (btn) {
    var left = Number(btn.getAttribute("data-resend-in")) || 0;
    if (left <= 0) return;
    var label = btn.textContent;
    btn.disabled = true;
    var tick = function () {
      if (left <= 0) {
        btn.disabled = false;
        btn.textContent = label;
        return;
      }
      btn.textContent = label + " in " + left + "s";
      left -= 1;
      setTimeout(tick, 1000);
    };
    tick();
  });

  // Copy-to-clipboard buttons: data-copy="<selector of element to copy>"
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var src = document.querySelector(btn.getAttribute("data-copy"));
      if (!src || !navigator.clipboard) return;
      navigator.clipboard.writeText(src.textContent.trim()).then(function () {
        var label = btn.textContent;
        btn.textContent = "Copied";
        setTimeout(function () { btn.textContent = label; }, 1500);
      });
    });
  });

  // Plan form: number of days only for "custom" plans
  var planType = document.querySelector("[data-plan-type]");
  var customDays = document.querySelector("[data-custom-days]");
  if (planType && customDays) {
    var syncDays = function () { customDays.hidden = planType.value !== "custom"; };
    planType.addEventListener("change", syncDays);
    syncDays();
  }

  // Plan form: highlight ticked facilities, show their note box, keep the count
  var facilityRows = document.querySelectorAll("[data-facility-row]");
  var facilityCount = document.querySelector("[data-facility-count]");
  var syncFacilities = function () {
    var n = 0;
    facilityRows.forEach(function (row) {
      var box = row.querySelector("[data-facility-toggle]");
      row.classList.toggle("is-on", box.checked);
      if (box.checked) n += 1;
    });
    if (facilityCount) facilityCount.textContent = n + " selected";
  };
  facilityRows.forEach(function (row) {
    var box = row.querySelector("[data-facility-toggle]");
    box.addEventListener("change", function () {
      syncFacilities();
      if (box.checked) row.querySelector("input[type=text]").focus();
    });
  });
  if (facilityRows.length) syncFacilities();

  // Facility form: price per hour only for "booked by the hour"
  var pricingType = document.querySelector("[data-pricing-type]");
  var hourlyRate = document.querySelector("[data-hourly-rate]");
  if (pricingType && hourlyRate) {
    var syncPricing = function () { hourlyRate.hidden = pricingType.value !== "hourly"; };
    pricingType.addEventListener("change", syncPricing);
    syncPricing();
  }

  // Staff form: trainer details only for the Trainer role
  var roleSelect = document.querySelector("[data-role-select]");
  var trainerOnly = document.querySelector("[data-trainer-only]");
  if (roleSelect && trainerOnly) {
    var syncRole = function () { trainerOnly.hidden = roleSelect.value !== "TRAINER"; };
    roleSelect.addEventListener("change", syncRole);
    syncRole();
  }

  // Mobile sidebar
  var body = document.body;
  document.querySelectorAll("[data-nav-toggle]").forEach(function (el) {
    el.addEventListener("click", function () {
      body.classList.toggle("fs-nav-open");
    });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") body.classList.remove("fs-nav-open");
  });

  // Today's date in the top bar
  var dateEl = document.querySelector("[data-today]");
  if (dateEl) {
    dateEl.textContent = new Date().toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }
})();
