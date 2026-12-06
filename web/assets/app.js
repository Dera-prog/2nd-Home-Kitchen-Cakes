/* ================================================================
   SUPABASE CONFIG — public client values, safe to ship in the page.
   Replace here if the project changes; nothing else hardcodes them.
   Dashboard: https://supabase.com/dashboard/project/nynnxkgnfpxqtmkvhmrk
   Note: a publishable key is public, so row-level security on every
   table is what actually protects the data.
   ================================================================ */
const SUPABASE = {
  url: "https://nynnxkgnfpxqtmkvhmrk.supabase.co",
  publishableKey: "sb_publishable_ojRQ0o_bRUygxekS-2k7Ew_496anNp1",
};

(() => {
  "use strict";

  const header = document.getElementById("siteHead");
  const burger = document.getElementById("burger");
  const mobileNav = document.getElementById("mobileNav");
  const yearEl = document.getElementById("year");
  const PHONE = "2348025239338";
  const EMAIL = "nwogucynthia24@gmail.com";

  /* Supabase REST helpers — reads and the review insert only. */
  const sbHeaders = {
    apikey: SUPABASE.publishableKey,
    Authorization: "Bearer " + SUPABASE.publishableKey,
  };

  const sbGet = async (query) => {
    const res = await fetch(SUPABASE.url + "/rest/v1/" + query, { headers: sbHeaders });
    if (!res.ok) throw new Error("GET " + query + " failed (" + res.status + ")");
    return res.json();
  };

  const sbPost = async (table, row) => {
    const res = await fetch(SUPABASE.url + "/rest/v1/" + table, {
      method: "POST",
      headers: { ...sbHeaders, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(row),
    });
    if (!res.ok) throw new Error("POST " + table + " failed (" + res.status + ")");
  };

  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* Sticky header hairline */
  const onScroll = () => header.classList.toggle("is-stuck", window.scrollY > 8);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* Mobile navigation */
  const closeNav = () => {
    mobileNav.hidden = true;
    burger.setAttribute("aria-expanded", "false");
    burger.setAttribute("aria-label", "Open menu");
  };
  burger.addEventListener("click", () => {
    const open = mobileNav.hidden;
    mobileNav.hidden = !open;
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });
  mobileNav.querySelectorAll("a").forEach((a) => a.addEventListener("click", closeNav));
  window.addEventListener("resize", () => {
    if (window.innerWidth > 900 && !mobileNav.hidden) closeNav();
  });

  /* Scroll reveal */
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-in"));
  }

  /* Menu lightbox */
  const lightbox = document.getElementById("lightbox");
  const menuOpen = document.getElementById("menuOpen");
  const lightboxClose = document.getElementById("lightboxClose");
  if (lightbox && menuOpen && typeof lightbox.showModal === "function") {
    menuOpen.addEventListener("click", () => lightbox.showModal());
    lightboxClose.addEventListener("click", () => lightbox.close());
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) lightbox.close();
    });
  }

  /* Keep the chat button clear of the quote form */
  const quoteSec = document.getElementById("quote");
  const fab = document.querySelector(".fab");
  if (quoteSec && fab && "IntersectionObserver" in window) {
    new IntersectionObserver(
      ([e]) => fab.classList.toggle("is-hidden", e.isIntersecting),
      { threshold: 0.12 }
    ).observe(quoteSec);
  }

  /* Order payload shared by the order and receipt pages */
  const toBase64Url = (text) => {
    const bytes = new TextEncoder().encode(text);
    let binary = "";
    bytes.forEach((b) => (binary += String.fromCharCode(b)));
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  };

  const fromBase64Url = (encoded) => {
    const b64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
    return new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
  };

  const receiptUrl = (order) => {
    const url = new URL("receipt.html", window.location.href);
    url.hash = toBase64Url(
      JSON.stringify({
        n: order.ref,
        c: order.name,
        p: order.phone,
        e: order.email,
        a: order.address,
        d: order.date,
        t: order.time,
        o: order.notes,
        i: order.items.map((it) => [it.name, it.qty, it.unit || "litres"]),
        x: (order.customs || []).map((it) => [it.name, it.qty, "litres"]),
      })
    );
    return url.href;
  };

  /* Order page: tap-to-select menu, review step, WhatsApp or email */
  (() => {
    const orderForm = document.getElementById("orderForm");
    if (!orderForm) return;

    const stepMenu = document.getElementById("orderStepMenu");
    const stepReview = document.getElementById("orderStepReview");
    const statusEl = document.getElementById("orderStatus");
    const receiptRow = document.getElementById("receiptRow");
    const receiptLink = document.getElementById("receiptLink");
    const fields = {
      name: document.getElementById("oName"),
      phone: document.getElementById("oPhone"),
      email: document.getElementById("oEmail"),
      address: document.getElementById("oAddress"),
      date: document.getElementById("oDate"),
      time: document.getElementById("oTime"),
      notes: document.getElementById("oNotes"),
    };
    const fieldErrors = {
      name: document.getElementById("oNameError"),
      phone: document.getElementById("oPhoneError"),
      email: document.getElementById("oEmailError"),
      address: document.getElementById("oAddressError"),
    };
    const cards = [...orderForm.querySelectorAll(".dish-card")];
    const selection = new Map();
    const unitLines = new Map();
    const activeUnit = new Map();
    const proteinErrors = new Map();
    const cake = { shape: "round", size: null, layers: 2, lines: [] };
    const cakeCard = orderForm.querySelector(".dish-card--cake");
    const customs = [];
    let customSeq = 0;
    let customQty = 1;
    const MAX_QTY = 99;
    const MIN_UNITS = 1;

    /* Cake shapes, inch/sheet sizes and serving guide — edit this list. */
    const CAKE = {
      inchSizes: [
        { label: '6"', servings: [8, 14] },
        { label: '8"', servings: [16, 24] },
        { label: '10"', servings: [28, 38] },
        { label: '12"', servings: [40, 56] },
        { label: '14"', servings: [60, 80] },
        { label: '16"', servings: [80, "100+"] },
      ],
      sheetSizes: [
        { label: "Quarter sheet", detail: "9x13 in", servings: [20, 30] },
        { label: "Half sheet", detail: "11x15 or 12x18 in", servings: [40, 60] },
        { label: "Full sheet", detail: "18x24 in", servings: [80, "100+"] },
      ],
      squareNote: "Serves about 25% more than a round cake of the same size.",
      note: "Servings vary with how the cake is cut. We'll confirm the size and layers with you.",
    };

    /* Protein minimum and note — edit these. */
    const PROTEIN = {
      minPcs: 10,
      note: "Minimum order: 10 pieces and above. A tray holds 10 pieces or more.",
    };

    const countEl = document.getElementById("orderCount");
    const countLabelEl = document.getElementById("orderCountLabel");
    const summaryListEl = document.getElementById("orderSummaryList");
    const barCountEl = document.getElementById("barCount");
    const barLabelEl = document.getElementById("barLabel");
    const reviewItemsEl = document.getElementById("reviewItems");
    const reviewCountEl = document.getElementById("reviewCount");
    const reviewCountLabelEl = document.getElementById("reviewCountLabel");
    const reviewButtons = [
      document.getElementById("reviewOrderPanel"),
      document.getElementById("reviewOrderBar"),
      document.getElementById("reviewOrderInline"),
    ].filter(Boolean);

    const customNameEl = document.getElementById("customName");
    const customNameError = document.getElementById("customNameError");
    const customQtyEl = document.getElementById("customQty");
    const customMinus = document.getElementById("customMinus");
    const customPlus = document.getElementById("customPlus");
    const customAdd = document.getElementById("customAdd");
    const customListEl = document.getElementById("customList");

    const plural = (n, one, many) => n + " " + (n === 1 ? one : many);

    const unitsText = (t) => {
      const parts = [];
      if (t.litres) parts.push(plural(t.litres, "litre", "litres"));
      if (t.pieces) parts.push(plural(t.pieces, "piece", "pieces"));
      if (t.trays) parts.push(plural(t.trays, "tray", "trays"));
      if (t.cakes) parts.push(plural(t.cakes, "cake", "cakes"));
      return parts.length ? parts.join(" + ") : "0";
    };

    const unitsTextShort = (t) => {
      const parts = [];
      if (t.litres) parts.push(t.litres + " L");
      if (t.pieces) parts.push(t.pieces + (t.pieces === 1 ? " pc" : " pcs"));
      if (t.trays) parts.push(plural(t.trays, "tray", "trays"));
      if (t.cakes) parts.push(plural(t.cakes, "cake", "cakes"));
      return parts.length ? parts.join(" + ") : "0";
    };

    const shortUnit = (it) => {
      if (it.unit === "litres") return it.qty + " L";
      if (it.unit === "pieces" || it.unit === "pcs") return it.qty + (it.qty === 1 ? " pc" : " pcs");
      if (it.unit === "trays") return plural(it.qty, "tray", "trays");
      if (it.unit === "cakes") return it.qty + " x";
      return String(it.qty);
    };

    const longUnit = (it) => {
      if (it.unit === "litres") return it.qty + " L";
      if (it.unit === "pieces") return plural(it.qty, "piece", "pieces");
      if (it.unit === "pcs") return it.qty + (it.qty === 1 ? " pc" : " pcs");
      if (it.unit === "trays") return plural(it.qty, "tray", "trays");
      if (it.unit === "cakes") return it.qty + " x";
      return String(it.qty);
    };

    const setCounts = (countNode, labelNode, t) => {
      if (countNode) countNode.textContent = unitsText(t);
      if (labelNode) labelNode.textContent = "selected";
    };

    const prettyDate = (iso) => {
      if (!iso) return "";
      const [y, m, d] = iso.split("-").map(Number);
      return new Date(y, m - 1, d).toLocaleDateString("en-NG", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    };

    const unitOf = (card) => (card.dataset.unit === "pieces" ? "pieces" : "litres");

    const cakeKey = (line) => [line.shape, line.size, line.layers].join("|");

    const cakeLineName = (line) =>
      line.shape === "sheet"
        ? "Celebration cake, " + line.size.toLowerCase()
        : "Celebration cake, " + line.shape + " " + line.size + " (" + line.layers + " layers)";

    const menuItems = () => {
      const out = [];
      cards.forEach((card) => {
        if (card === cakeCard) {
          cake.lines.forEach((line) =>
            out.push({ name: cakeLineName(line), qty: line.qty, unit: "cakes" })
          );
          return;
        }
        if (card.dataset.protein) {
          ["pcs", "trays"].forEach((unit) => {
            const qty = unitLines.get(card.dataset.name + "|" + unit);
            if (qty) out.push({ name: card.dataset.name, qty: qty, unit: unit });
          });
          return;
        }
        if (selection.has(card.dataset.name)) {
          out.push({
            name: card.dataset.name,
            qty: selection.get(card.dataset.name),
            unit: unitOf(card),
          });
        }
      });
      return out;
    };

    const customItems = () =>
      customs.map((entry) => ({ name: entry.name, qty: entry.qty, unit: "litres" }));

    const items = () => [...menuItems(), ...customItems()];

    const sumUnits = (list) => {
      const t = { litres: 0, pieces: 0, trays: 0, cakes: 0, count: 0 };
      list.forEach((it) => {
        t.count += it.qty;
        if (it.unit === "litres") t.litres += it.qty;
        else if (it.unit === "pieces" || it.unit === "pcs") t.pieces += it.qty;
        else if (it.unit === "trays") t.trays += it.qty;
        else if (it.unit === "cakes") t.cakes += it.qty;
      });
      return t;
    };

    const totals = () => sumUnits(items());

    const totalItems = () => totals().count;

    const setCustomQty = (qty) => {
      customQty = Math.max(1, Math.min(MAX_QTY, qty));
      customQtyEl.textContent = customQty + " L";
      customMinus.disabled = customQty <= 1;
    };

    const setCustomError = (message) => {
      customNameEl.classList.toggle("is-bad", Boolean(message));
      customNameEl.setAttribute("aria-invalid", message ? "true" : "false");
      customNameError.textContent = message || "";
      customNameError.hidden = !message;
    };

    const renderCustoms = () => {
      customListEl.textContent = "";
      customListEl.hidden = customs.length === 0;
      customs.forEach((entry) => {
        const li = document.createElement("li");
        li.className = "custom-list-item";

        const qtyEl = document.createElement("span");
        qtyEl.className = "summary-qty";
        qtyEl.textContent = entry.qty + " L";

        const nameEl = document.createElement("span");
        nameEl.className = "custom-list-name";
        nameEl.textContent = entry.name;

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "custom-remove";
        remove.dataset.customId = String(entry.id);
        remove.setAttribute("aria-label", "Remove " + entry.name);
        remove.textContent = "×";

        li.append(qtyEl, nameEl, remove);
        customListEl.appendChild(li);
      });
    };

    const addCustom = () => {
      const name = customNameEl.value.trim();
      if (!name) {
        setCustomError("Please name the dish or request you'd like.");
        customNameEl.focus();
        return;
      }
      customs.push({ id: ++customSeq, name: name.slice(0, 80), qty: customQty });
      customNameEl.value = "";
      setCustomError("");
      setCustomQty(1);
      render();
      customNameEl.focus();
    };

    const orderRef = () => {
      const d = new Date();
      const stamp =
        String(d.getFullYear()).slice(2) +
        String(d.getMonth() + 1).padStart(2, "0") +
        String(d.getDate()).padStart(2, "0");
      return "2HK-" + stamp + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
    };

    const fillList = (list, chosen) => {
      list.textContent = "";
      if (!chosen.length) {
        const li = document.createElement("li");
        li.className = "order-empty";
        li.textContent = "No dishes selected yet.";
        list.appendChild(li);
        return;
      }
      chosen.forEach((it) => {
        const li = document.createElement("li");
        const qtyEl = document.createElement("span");
        qtyEl.className = "summary-qty";
        qtyEl.textContent = shortUnit(it);
        const nameEl = document.createElement("span");
        nameEl.textContent = it.name;
        li.append(qtyEl, document.createTextNode(" "), nameEl);
        list.appendChild(li);
      });
    };

    const cakeSizes = () => (cake.shape === "sheet" ? CAKE.sheetSizes : CAKE.inchSizes);

    const servingText = () => {
      const size = cakeSizes().find((entry) => entry.label === cake.size);
      if (!size) return "";
      return "About " + size.servings[0] + " to " + size.servings[1] + " servings";
    };

    let cakeChipShape = null;

    const renderSizeChips = () => {
      if (cakeChipShape === cake.shape) return;
      cakeChipShape = cake.shape;
      const wrap = document.getElementById("cakeSizeChips");
      wrap.textContent = "";
      cakeSizes().forEach((size) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "option-chip" + (size.detail ? " option-chip--stacked" : "");
        btn.dataset.size = size.label;
        btn.setAttribute("aria-pressed", "false");
        const main = document.createElement("span");
        main.className = "chip-main";
        main.textContent = size.label;
        btn.appendChild(main);
        if (size.detail) {
          const sub = document.createElement("span");
          sub.className = "chip-sub";
          sub.textContent = size.detail;
          btn.appendChild(sub);
          btn.setAttribute("aria-label", size.label + ", " + size.detail);
        }
        wrap.appendChild(btn);
      });
    };

    const makeStepBtn = (attr, delta, label) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "step-btn";
      btn.dataset[attr] = String(delta);
      btn.setAttribute("aria-label", label);
      btn.textContent = delta < 0 ? "−" : "+";
      return btn;
    };

    const cakeLinesEl = document.getElementById("cakeLines");
    const cakeEmptyEl = document.getElementById("cakeEmpty");
    const cakeServingEl = document.getElementById("cakeServing");
    const cakeNoteEl = document.getElementById("cakeServingNote");

    const renderCake = () => {
      if (!cakeCard) return;
      renderSizeChips();
      cakeCard.querySelectorAll("[data-shape]").forEach((btn) => {
        btn.setAttribute("aria-pressed", String(btn.dataset.shape === cake.shape));
      });
      cakeCard.querySelectorAll("[data-size]").forEach((btn) => {
        const inOrder = cake.lines.some(
          (line) => line.shape === cake.shape && line.size === btn.dataset.size
        );
        btn.setAttribute("aria-pressed", String(inOrder));
      });
      document.getElementById("cakeLayersGroup").hidden = cake.shape === "sheet";
      cakeCard.querySelectorAll("[data-layers]").forEach((btn) => {
        btn.setAttribute("aria-pressed", String(Number(btn.dataset.layers) === cake.layers));
      });
      const serving = servingText();
      cakeServingEl.textContent = serving;
      cakeServingEl.hidden = !serving;
      cakeNoteEl.textContent = (cake.shape === "square" ? CAKE.squareNote + " " : "") + CAKE.note;
      cakeCard.classList.toggle("is-selected", cake.lines.length > 0);

      cakeLinesEl.textContent = "";
      cake.lines.forEach((line) => {
        const label = cakeLineName(line);
        const li = document.createElement("li");
        li.className = "cake-line";
        li.dataset.key = cakeKey(line);

        const nameEl = document.createElement("span");
        nameEl.className = "cake-line-name";
        nameEl.textContent = label;

        const stepper = document.createElement("div");
        stepper.className = "qty-stepper";
        const minus = makeStepBtn("step", -1, "Remove one cake from " + label);
        minus.disabled = line.qty <= 1;
        const input = document.createElement("input");
        input.className = "qty-input";
        input.type = "text";
        input.inputMode = "numeric";
        input.pattern = "[0-9]*";
        input.maxLength = 2;
        input.value = String(line.qty);
        input.setAttribute("aria-label", "Quantity for " + label);
        const unitEl = document.createElement("span");
        unitEl.className = "qty-unit";
        unitEl.textContent = line.qty === 1 ? "cake" : "cakes";
        const plus = makeStepBtn("step", 1, "Add another cake to " + label);
        plus.disabled = line.qty >= MAX_QTY;
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "line-remove";
        remove.setAttribute("aria-label", "Remove " + label + " from your order");
        remove.textContent = "×";
        stepper.append(minus, input, unitEl, plus, remove);

        li.append(nameEl, stepper);
        cakeLinesEl.appendChild(li);
      });
      cakeEmptyEl.hidden = cake.lines.length > 0;
    };

    const unitKey = (name, unit) => name + "|" + unit;

    const proteinUnitOf = (name) => activeUnit.get(name) || "pcs";

    const unitChipValue = (btn) => (btn.dataset.unit === "tray" ? "trays" : "pcs");

    const setProteinError = (name, message) => {
      if (message) proteinErrors.set(name, message);
      else proteinErrors.delete(name);
    };

    const unitMinimum = (unit) => (unit === "trays" ? 1 : PROTEIN.minPcs);

    const minimumMessage = (unit) =>
      unit === "trays"
        ? "Minimum order is 1 tray."
        : "Minimum order is " + PROTEIN.minPcs + " pieces.";

    const renderProtein = (card) => {
      const name = card.dataset.name;
      const unit = proteinUnitOf(name);
      const key = unitKey(name, unit);
      const hasLine = unitLines.has(key);
      const qty = hasLine ? unitLines.get(key) : 0;
      const min = unitMinimum(unit);
      const anyLine =
        unitLines.has(unitKey(name, "pcs")) || unitLines.has(unitKey(name, "trays"));
      const editor = card.querySelector(".unit-editor");

      card.classList.toggle("is-selected", anyLine);
      card.querySelector(".dish-add").hidden = anyLine;
      editor.hidden = !anyLine;

      card.querySelectorAll("[data-unit]").forEach((btn) => {
        btn.setAttribute("aria-pressed", String(unitChipValue(btn) === unit));
      });

      const input = editor.querySelector(".qty-input");
      input.value = hasLine ? String(qty) : "";
      input.placeholder = String(min);
      input.setAttribute(
        "aria-label",
        (unit === "trays" ? "Number of trays" : "Number of pieces") + " of " + name
      );

      const shown = hasLine ? qty : min;
      editor.querySelector(".qty-unit").textContent =
        unit === "trays" ? (shown === 1 ? "tray" : "trays") : "pcs";

      const minus = editor.querySelector('[data-unit-step="-1"]');
      const plus = editor.querySelector('[data-unit-step="1"]');
      minus.disabled = false;
      plus.disabled = hasLine && qty >= MAX_QTY;
      minus.setAttribute(
        "aria-label",
        "Remove one " + (unit === "trays" ? "tray" : "piece") + " of " + name
      );
      plus.setAttribute(
        "aria-label",
        "Add one " + (unit === "trays" ? "tray" : "piece") + " of " + name
      );

      const remove = editor.querySelector(".line-remove");
      remove.hidden = !hasLine;
      remove.setAttribute(
        "aria-label",
        "Remove " + name + " (" + (unit === "trays" ? "trays" : "pieces") + ") from your order"
      );

      editor.querySelector(".unit-note").textContent = PROTEIN.note;

      const error = editor.querySelector(".unit-error");
      const message = proteinErrors.get(name) || "";
      error.textContent = message;
      error.hidden = !message;
    };

    const render = () => {
      cards.forEach((card) => {
        if (card === cakeCard) {
          renderCake();
          return;
        }
        if (card.dataset.protein) {
          renderProtein(card);
          return;
        }
        const qty = selection.get(card.dataset.name) || 0;
        card.classList.toggle("is-selected", qty > 0);
        const addBtn = card.querySelector(".dish-add");
        if (addBtn) addBtn.hidden = qty > 0;
        const stepper = card.querySelector(".dish-stepper");
        stepper.hidden = qty === 0;
        if (qty > 0) {
          const unit = unitOf(card);
          card.querySelector(".step-count").textContent =
            qty + (unit === "pieces" ? (qty === 1 ? " pc" : " pcs") : " L");
          stepper.querySelector('[data-step="-1"]').setAttribute(
            "aria-label",
            qty === 1
              ? "Remove " + card.dataset.name + " from your order"
              : "Remove one " + (unit === "pieces" ? "piece" : "litre") + " of " + card.dataset.name
          );
          stepper.querySelector('[data-step="1"]').disabled = qty >= MAX_QTY;
        }
      });

      renderCustoms();

      const chosen = items();
      const t = totals();

      fillList(summaryListEl, chosen);
      fillList(reviewItemsEl, chosen);

      setCounts(countEl, countLabelEl, t);
      if (barCountEl) barCountEl.textContent = unitsTextShort(t);
      setCounts(reviewCountEl, reviewCountLabelEl, t);

      reviewButtons.forEach((btn) => {
        btn.disabled = t.count < MIN_UNITS;
      });
    };

    const setQty = (name, qty) => {
      if (qty <= 0) selection.delete(name);
      else selection.set(name, Math.min(MAX_QTY, qty));
      render();
    };

    const addDish = (card) => {
      const name = card.dataset.name;
      if (!selection.has(name)) selection.set(name, 1);
      render();
    };

    const addCakeLine = () => {
      if (!cake.size) return;
      const line = {
        shape: cake.shape,
        size: cake.size,
        layers: cake.shape === "sheet" ? null : cake.layers,
        qty: 1,
      };
      if (!cake.lines.some((entry) => cakeKey(entry) === cakeKey(line))) cake.lines.push(line);
    };

    const stepCakeLine = (key, delta) => {
      const index = cake.lines.findIndex((line) => cakeKey(line) === key);
      if (index < 0) return;
      const line = cake.lines[index];
      line.qty = Math.min(MAX_QTY, Math.max(1, line.qty + delta));
      render();
    };

    const addUnitLine = (name) => {
      const unit = proteinUnitOf(name);
      unitLines.set(unitKey(name, unit), unitMinimum(unit));
      setProteinError(name, "");
      render();
    };

    const stepUnit = (name, delta) => {
      const unit = proteinUnitOf(name);
      const key = unitKey(name, unit);
      const min = unitMinimum(unit);
      if (!unitLines.has(key)) {
        unitLines.set(key, min);
        setProteinError(name, "");
        render();
        return;
      }
      const qty = unitLines.get(key);
      if (delta < 0 && qty <= min) {
        setProteinError(name, minimumMessage(unit));
        render();
        return;
      }
      unitLines.set(key, Math.min(MAX_QTY, qty + delta));
      setProteinError(name, "");
      render();
    };

    const removeUnit = (name) => {
      unitLines.delete(unitKey(name, proteinUnitOf(name)));
      if (!unitLines.has(unitKey(name, "pcs")) && !unitLines.has(unitKey(name, "trays"))) {
        activeUnit.delete(name);
      }
      setProteinError(name, "");
      render();
    };

    orderForm.addEventListener("click", (event) => {
      const card = event.target.closest(".dish-card");
      if (!card) return;
      const name = card.dataset.name;

      if (card === cakeCard) {
        const shapeBtn = event.target.closest("[data-shape]");
        if (shapeBtn) {
          cake.shape = shapeBtn.dataset.shape;
          cake.size = null;
          render();
          return;
        }
        const sizeBtn = event.target.closest("[data-size]");
        if (sizeBtn) {
          cake.size = sizeBtn.dataset.size;
          addCakeLine();
          render();
          return;
        }
        const layerBtn = event.target.closest("[data-layers]");
        if (layerBtn) {
          cake.layers = Number(layerBtn.dataset.layers);
          render();
          return;
        }
        const lineEl = event.target.closest(".cake-line");
        if (lineEl) {
          const step = event.target.closest("[data-step]");
          if (step) {
            stepCakeLine(lineEl.dataset.key, Number(step.dataset.step));
            return;
          }
          if (event.target.closest(".line-remove")) {
            const key = lineEl.dataset.key;
            cake.lines = cake.lines.filter((line) => cakeKey(line) !== key);
            render();
          }
        }
        return;
      }

      if (card.dataset.protein) {
        const unitBtn = event.target.closest("[data-unit]");
        if (unitBtn) {
          activeUnit.set(name, unitChipValue(unitBtn));
          setProteinError(name, "");
          render();
          return;
        }
        const stepBtn = event.target.closest("[data-unit-step]");
        if (stepBtn) {
          stepUnit(name, Number(stepBtn.dataset.unitStep));
          return;
        }
        if (event.target.closest(".line-remove")) {
          removeUnit(name);
          return;
        }
        if (event.target.closest(".dish-add")) addUnitLine(name);
        return;
      }

      const stepBtn = event.target.closest(".step-btn");
      if (stepBtn) {
        setQty(name, (selection.get(name) || 0) + Number(stepBtn.dataset.step));
        return;
      }
      if (event.target.closest(".dish-add") || !selection.has(name)) addDish(card);
    });

    customMinus.addEventListener("click", () => setCustomQty(customQty - 1));
    customPlus.addEventListener("click", () => setCustomQty(customQty + 1));
    customAdd.addEventListener("click", addCustom);
    customNameEl.addEventListener("input", () => {
      if (customNameEl.value.trim()) setCustomError("");
    });
    customNameEl.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        addCustom();
      }
    });
    customListEl.addEventListener("click", (event) => {
      const btn = event.target.closest(".custom-remove");
      if (!btn) return;
      const index = customs.findIndex((entry) => entry.id === Number(btn.dataset.customId));
      if (index >= 0) customs.splice(index, 1);
      render();
    });
    orderForm.addEventListener("submit", (event) => event.preventDefault());

    const chips = [...document.querySelectorAll(".order-chip")];
    const sections = [...document.querySelectorAll(".menu-section")];

    const setActiveChip = (id) => {
      chips.forEach((chip) => {
        chip.setAttribute("aria-current", String(chip.getAttribute("href") === "#" + id));
      });
    };

    const updateChips = () => {
      let active = sections[0];
      sections.forEach((section) => {
        if (section.getBoundingClientRect().top <= 160) active = section;
      });
      if (active) setActiveChip(active.id);
    };

    window.addEventListener("scroll", updateChips, { passive: true });
    chips.forEach((chip) =>
      chip.addEventListener("click", () => setActiveChip(chip.getAttribute("href").slice(1)))
    );
    updateChips();

    const goToTop = (el) => {
      const top = el.getBoundingClientRect().top + window.scrollY - 90;
      window.scrollTo({ top, behavior: "smooth" });
    };

    const showReview = () => {
      if (totalItems() < MIN_UNITS) return;
      stepMenu.hidden = true;
      stepReview.hidden = false;
      document.body.classList.add("order-reviewing");
      render();
      goToTop(stepReview);
      const heading = stepReview.querySelector("h2");
      if (heading) {
        heading.setAttribute("tabindex", "-1");
        heading.focus({ preventScroll: true });
      }
    };

    const showMenu = () => {
      stepReview.hidden = true;
      stepMenu.hidden = false;
      document.body.classList.remove("order-reviewing");
      goToTop(stepMenu);
      if (chips[0]) chips[0].focus({ preventScroll: true });
    };

    reviewButtons.forEach((btn) => btn.addEventListener("click", showReview));
    document.getElementById("reviewBack").addEventListener("click", showMenu);

    const setFieldError = (key, message) => {
      const input = fields[key];
      const error = fieldErrors[key];
      if (!input) return;
      input.classList.toggle("is-bad", Boolean(message));
      input.setAttribute("aria-invalid", message ? "true" : "false");
      if (error) {
        error.textContent = message || "";
        error.hidden = !message;
      }
    };

    const validate = () => {
      let firstBad = null;

      [
        ["name", "Please add your name."],
        ["phone", "Please add a phone number so we can confirm your order."],
        ["address", "Please add the delivery address or area."],
      ].forEach(([key, message]) => {
        const bad = !fields[key].value.trim();
        setFieldError(key, bad ? message : "");
        if (bad && !firstBad) firstBad = fields[key];
      });

      const email = fields.email.value.trim();
      const emailOk = !email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      setFieldError(
        "email",
        emailOk ? "" : "That email address doesn't look right. Please check it, or leave it blank."
      );
      if (!emailOk && !firstBad) firstBad = fields.email;

      if (totalItems() < MIN_UNITS) {
        statusEl.textContent =
          "Please add at least one dish to your order before sending it.";
        statusEl.classList.remove("is-ok");
        showMenu();
        return false;
      }

      if (firstBad) {
        statusEl.textContent = "";
        statusEl.classList.remove("is-ok");
        firstBad.focus();
        return false;
      }
      return true;
    };

    const buildOrder = () => {
      const chosen = menuItems();
      const requested = customItems();
      return {
        ref: orderRef(),
        items: chosen,
        customs: requested,
        count: [...chosen, ...requested].reduce((n, it) => n + it.qty, 0),
        name: fields.name.value.trim(),
        phone: fields.phone.value.trim(),
        email: fields.email.value.trim(),
        address: fields.address.value.trim(),
        date: fields.date.value,
        time: fields.time.value.trim(),
        notes: fields.notes.value.trim(),
      };
    };

    const detailedText = (order) => {
      const lines = [
        "New order from " + order.name + " — 2nd Home Kitchen & Cakes",
        "Order ref: " + order.ref,
        "",
        "Name: " + order.name,
        "Phone: " + order.phone,
      ];
      if (order.email) lines.push("Email: " + order.email);
      lines.push("Delivery address: " + order.address);
      if (order.date) lines.push("Date needed: " + prettyDate(order.date));
      if (order.time) lines.push("Preferred time: " + order.time);
      lines.push("", "Order:");
      order.items.forEach((it) =>
        lines.push(
          it.unit === "cakes"
            ? "• " + longUnit(it) + " " + it.name
            : "• " + longUnit(it) + " — " + it.name
        )
      );
      if (order.customs.length) {
        lines.push("", "CUSTOM REQUESTS");
        order.customs.forEach((it) => lines.push("• " + longUnit(it) + " — " + it.name));
      }
      const all = [...order.items, ...order.customs];
      lines.push("", "Total: " + unitsText(sumUnits(all)));
      if (order.notes) lines.push("", "Notes: " + order.notes);
      lines.push("", "Please confirm availability, total price and delivery.");
      return lines.join("\n");
    };

    const orderSignature = (order) =>
      JSON.stringify({
        items: order.items,
        customs: order.customs,
        name: order.name,
        phone: order.phone,
        email: order.email,
        address: order.address,
        date: order.date,
        time: order.time,
        notes: order.notes,
      });

    const sentOrders = new Map();

    const saveOrder = (order) => {
      fetch(SUPABASE.url + "/rest/v1/orders", {
        method: "POST",
        headers: {
          ...sbHeaders,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          ref: order.ref,
          name: order.name,
          phone: order.phone,
          email: order.email || null,
          address: order.address,
          needed_date: order.date || null,
          needed_time: order.time || null,
          notes: order.notes || null,
          items: order.items,
          customs: order.customs,
          total: order.count,
        }),
        keepalive: true,
      })
        .then((res) => {
          if (!res.ok) {
            console.error("Order " + order.ref + " was not saved (" + res.status + ")");
          }
        })
        .catch((err) => console.error("Order " + order.ref + " was not saved", err));
    };

    const send = (channel) => {
      if (!validate()) return;
      const order = buildOrder();
      const signature = orderSignature(order);
      const savedRef = sentOrders.get(signature);
      if (savedRef) {
        order.ref = savedRef;
      } else {
        saveOrder(order);
        sentOrders.set(signature, order.ref);
      }
      receiptLink.href = receiptUrl(order);
      receiptRow.hidden = false;
      if (channel === "whatsapp") {
        window.open(
          "https://wa.me/" + PHONE + "?text=" + encodeURIComponent(detailedText(order)),
          "_blank",
          "noopener"
        );
        statusEl.textContent =
          "Order " + order.ref + " is ready — WhatsApp should open with the full order. Please press send.";
      } else {
        const text = detailedText(order);
        window.location.href =
          "mailto:" + EMAIL +
          "?subject=" + encodeURIComponent("Order " + order.ref + " — 2nd Home Kitchen & Cakes") +
          "&body=" + encodeURIComponent(text);
        statusEl.textContent =
          "Order " + order.ref + " is ready — your email app should open with it filled in. Please send it.";
      }
      statusEl.classList.add("is-ok");
    };

    document.getElementById("waOrder").addEventListener("click", () => send("whatsapp"));
    document.getElementById("mailOrder").addEventListener("click", () => send("email"));

    const commitQty = (input) => {
      const card = input.closest(".dish-card");
      if (!card) return;
      const digits = input.value.replace(/\D/g, "");
      if (!digits) {
        render();
        return;
      }

      if (card === cakeCard) {
        const lineEl = input.closest(".cake-line");
        if (!lineEl) return;
        const index = cake.lines.findIndex((line) => cakeKey(line) === lineEl.dataset.key);
        if (index < 0) return;
        let qty = parseInt(digits, 10);
        if (!qty || qty < 1) qty = 1;
        cake.lines[index].qty = Math.min(MAX_QTY, qty);
        render();
        return;
      }

      if (card.dataset.protein) {
        const name = card.dataset.name;
        const unit = proteinUnitOf(name);
        const min = unitMinimum(unit);
        let qty = parseInt(digits, 10);
        if (qty < min) {
          qty = min;
          setProteinError(name, minimumMessage(unit));
        } else {
          setProteinError(name, "");
        }
        unitLines.set(unitKey(name, unit), Math.min(MAX_QTY, qty));
        render();
      }
    };

    orderForm.addEventListener("change", (event) => {
      if (event.target.classList.contains("qty-input")) commitQty(event.target);
    });

    orderForm.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && event.target.classList.contains("qty-input")) {
        event.preventDefault();
        event.target.blur();
      }
    });

    orderForm.addEventListener("input", (event) => {
      Object.keys(fields).forEach((key) => {
        if (fields[key] === event.target) setFieldError(key, "");
      });
      if (event.target.classList.contains("qty-input")) {
        const card = event.target.closest(".dish-card");
        if (card && card.dataset.protein) {
          proteinErrors.delete(card.dataset.name);
          const error = card.querySelector(".unit-error");
          if (error) {
            error.textContent = "";
            error.hidden = true;
          }
        }
      }
      statusEl.textContent = "";
    });

    render();
  })();

  /* Receipt page -> render the order carried in the link */
  (() => {
    const card = document.getElementById("receiptCard");
    if (!card) return;

    const emptyEl = document.getElementById("receiptEmpty");
    const hash = window.location.hash.replace(/^#/, "");
    let order = null;

    if (hash) {
      try {
        order = JSON.parse(fromBase64Url(hash));
      } catch (err) {
        order = null;
      }
    }

    const menuRows = order && Array.isArray(order.i) ? order.i : [];
    const customRows = order && Array.isArray(order.x) ? order.x : [];

    if (!order || !order.n || (!menuRows.length && !customRows.length)) {
      emptyEl.hidden = false;
      return;
    }

    const setText = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.textContent = value || "";
    };

    setText("receiptRef", order.n);
    setText("receiptName", order.c);
    setText("receiptAddress", order.a);
    document.title = "Order " + order.n + " — 2nd Home Kitchen & Cakes";

    const phoneEl = document.getElementById("receiptPhone");
    if (order.p) {
      phoneEl.textContent = order.p;
      phoneEl.href = "tel:" + order.p.replace(/[^\d+]/g, "");
    } else {
      phoneEl.closest(".receipt-detail").hidden = true;
    }

    if (order.e) {
      const emailEl = document.getElementById("receiptEmail");
      emailEl.textContent = order.e;
      emailEl.href = "mailto:" + order.e;
      document.getElementById("receiptEmailRow").hidden = false;
    }

    if (order.d) {
      const [y, m, d] = order.d.split("-").map(Number);
      const when = new Date(y, m - 1, d);
      if (!isNaN(when)) {
        setText(
          "receiptDate",
          when.toLocaleDateString("en-NG", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
          })
        );
        document.getElementById("receiptDateRow").hidden = false;
      }
    }

    if (order.t) {
      setText("receiptTime", order.t);
      document.getElementById("receiptTimeRow").hidden = false;
    }

    const list = document.getElementById("receiptItems");
    let litres = 0;
    let pieces = 0;
    let trays = 0;
    let cakes = 0;

    const receiptQty = (qty, unit) => {
      if (unit === "pieces" || unit === "pcs") return qty + (qty === 1 ? " pc" : " pcs");
      if (unit === "trays") return qty + (qty === 1 ? " tray" : " trays");
      if (unit === "cakes") return qty + " x";
      return qty + " L";
    };

    menuRows.forEach(([name, qty, unit]) => {
      const qtyNum = Math.max(1, parseInt(qty, 10) || 1);
      const kind = unit || "litres";
      if (kind === "litres") litres += qtyNum;
      else if (kind === "pieces" || kind === "pcs") pieces += qtyNum;
      else if (kind === "trays") trays += qtyNum;
      else if (kind === "cakes") cakes += qtyNum;
      const li = document.createElement("li");
      const qtyEl = document.createElement("span");
      qtyEl.className = "receipt-qty";
      qtyEl.textContent = receiptQty(qtyNum, kind);
      const nameEl = document.createElement("span");
      nameEl.textContent = String(name);
      li.append(qtyEl, nameEl);
      list.appendChild(li);
    });
    if (!menuRows.length) document.getElementById("receiptItemsTitle").hidden = true;

    if (customRows.length) {
      const customList = document.getElementById("receiptCustoms");
      customRows.forEach(([name, qty]) => {
        const qtyNum = Math.max(1, parseInt(qty, 10) || 1);
        litres += qtyNum;
        const li = document.createElement("li");
        const qtyEl = document.createElement("span");
        qtyEl.className = "receipt-qty";
        qtyEl.textContent = qtyNum + " L";
        const nameEl = document.createElement("span");
        nameEl.textContent = String(name);
        li.append(qtyEl, nameEl);
        customList.appendChild(li);
      });
      document.getElementById("receiptCustomsRow").hidden = false;
    }

    setText(
      "receiptCount",
      [
        litres ? litres + (litres === 1 ? " litre" : " litres") : "",
        pieces ? pieces + (pieces === 1 ? " piece" : " pieces") : "",
        trays ? trays + (trays === 1 ? " tray" : " trays") : "",
        cakes ? cakes + (cakes === 1 ? " cake" : " cakes") : "",
      ]
        .filter(Boolean)
        .join(" + ") || "0"
    );

    if (order.o) {
      setText("receiptNotes", order.o);
      document.getElementById("receiptNotesRow").hidden = false;
    }

    const reply = document.getElementById("receiptReply");
    let digits = String(order.p || "").replace(/\D/g, "");
    if (digits.startsWith("0")) digits = "234" + digits.slice(1);
    else if (digits && !digits.startsWith("234") && digits.length === 10) digits = "234" + digits;

    if (digits) {
      const firstName = String(order.c || "").trim().split(/\s+/)[0] || "there";
      reply.href =
        "https://wa.me/" + digits + "?text=" +
        encodeURIComponent(
          "Hello " + firstName + ", thank you for order " + order.n +
          " with 2nd Home Kitchen & Cakes. We are confirming availability, price and delivery now."
        );
    } else {
      reply.hidden = true;
    }

    document.getElementById("receiptPrint").addEventListener("click", () => window.print());

    card.hidden = false;
  })();

  /* Reviews: read from Supabase, post new ones, fall back to WhatsApp */
  (function () {
    const reviewForm = document.getElementById("reviewForm");
    const rail = document.querySelector(".review-rail");
    if (!reviewForm || !rail) return;

    const nameEl = document.getElementById("rName");
    const commentEl = document.getElementById("rComment");
    const valueEl = document.getElementById("ratingValue");
    const statusEl = document.getElementById("reviewStatus");
    const google = document.getElementById("reviewGoogle");
    const submitBtn = document.getElementById("reviewSubmit");

    const rating = () => {
      const checked = reviewForm.querySelector('input[name="rating"]:checked');
      return checked ? Number(checked.value) : 5;
    };

    const formatMonth = (iso) => {
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) return "";
      return date.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
    };

    const cardFor = (review) => {
      const stars = Math.max(1, Math.min(5, Math.round(Number(review.rating)) || 5));

      const card = document.createElement("article");
      card.className = "review-card";

      const top = document.createElement("div");
      top.className = "review-top";

      const name = document.createElement("p");
      name.className = "review-name";
      name.textContent = review.name;

      const starRow = document.createElement("p");
      starRow.className = "review-stars";
      starRow.setAttribute("role", "img");
      starRow.setAttribute("aria-label", stars + " out of 5 stars");

      const filled = document.createElement("span");
      filled.textContent = "★".repeat(stars);
      starRow.append(filled);
      if (stars < 5) {
        const empty = document.createElement("span");
        empty.className = "is-off";
        empty.textContent = "★".repeat(5 - stars);
        starRow.append(empty);
      }

      top.append(name, starRow);

      const quote = document.createElement("blockquote");
      quote.textContent = review.comment;

      const date = document.createElement("p");
      date.className = "review-date";
      date.textContent = formatMonth(review.created_at);

      card.append(top, quote, date);
      return card;
    };

    const emptyCard = () => {
      const card = document.createElement("article");
      card.className = "review-card review-card--empty";
      const text = document.createElement("p");
      text.textContent = "No reviews yet — yours could be the first.";
      card.append(text);
      return card;
    };

    const showReview = (review) => {
      const first = rail.firstElementChild;
      rail.prepend(cardFor(review));
      if (first && first.classList.contains("review-card--empty")) first.remove();
      rail.scrollTo({ left: 0, behavior: "smooth" });
    };

    sbGet("reviews?select=name,rating,comment,created_at&order=created_at.desc&limit=12")
      .then((rows) => {
        rail.replaceChildren(...(rows.length ? rows.map(cardFor) : [emptyCard()]));
      })
      .catch(() => {
        /* Table unreachable: keep the placeholder cards in the page. */
      });

    reviewForm.querySelectorAll('input[name="rating"]').forEach((radio) => {
      radio.addEventListener("change", () => {
        valueEl.textContent = rating() + " of 5 stars";
      });
    });

    [nameEl, commentEl].forEach((el) => {
      el.addEventListener("input", () => {
        el.classList.remove("is-bad");
        statusEl.textContent = "";
        statusEl.classList.remove("is-ok");
      });
    });

    reviewForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (submitBtn.disabled) return;

      const name = nameEl.value.trim();
      const comment = commentEl.value.trim();
      const stars = rating();

      nameEl.classList.toggle("is-bad", !name);
      commentEl.classList.toggle("is-bad", !comment);
      if (!name || !comment) {
        statusEl.classList.remove("is-ok");
        statusEl.textContent = "Please add your name and a short comment.";
        (name ? commentEl : nameEl).focus();
        return;
      }

      submitBtn.disabled = true;
      statusEl.classList.remove("is-ok");
      statusEl.textContent = "Posting your review…";

      try {
        await sbPost("reviews", { name, rating: stars, comment });
        showReview({ name, rating: stars, comment, created_at: new Date().toISOString() });
        commentEl.value = "";
        statusEl.classList.add("is-ok");
        statusEl.textContent = "Thank you — your review is posted.";
      } catch (error) {
        const text = "New review from " + name + ", " + stars + " stars: " + comment;
        window.open("https://wa.me/" + PHONE + "?text=" + encodeURIComponent(text), "_blank", "noopener");
        statusEl.classList.remove("is-ok");
        statusEl.textContent = "Could not post right now — opening WhatsApp instead. Please press send.";
      } finally {
        submitBtn.disabled = false;
      }
    });

    google.addEventListener("click", (event) => {
      if (google.getAttribute("href") === "#") {
        event.preventDefault();
        statusEl.classList.remove("is-ok");
        statusEl.textContent = "The Google review link is not set yet.";
      }
    });
  })();

  /* Menu page: the four lists render from Supabase when rows exist */
  (function () {
    const lists = document.querySelectorAll("[data-menu-section]");
    if (!lists.length) return;

    sbGet("menu_items?select=section,name&is_active=is.true&order=section.asc,sort_order.asc")
      .then((rows) => {
        if (!rows.length) return;

        const bySection = new Map();
        rows.forEach((row) => {
          if (!bySection.has(row.section)) bySection.set(row.section, []);
          bySection.get(row.section).push(row.name);
        });

        lists.forEach((list) => {
          const names = bySection.get(list.dataset.menuSection);
          if (!names || !names.length) return;
          list.replaceChildren(
            ...names.map((text) => {
              const item = document.createElement("li");
              item.textContent = text;
              return item;
            })
          );
        });
      })
      .catch(() => {
        /* Table unreachable: keep the static menu in the page. */
      });
  })();

  /* Quote form -> WhatsApp or email */
  const form = document.getElementById("quoteForm");
  if (!form) return;

  const statusEl = document.getElementById("formStatus");
  const fields = {
    name: document.getElementById("qName"),
    phone: document.getElementById("qPhone"),
    email: document.getElementById("qEmail"),
    service: document.getElementById("qService"),
    people: document.getElementById("qPeople"),
    date: document.getElementById("qDate"),
    frequency: document.getElementById("qFrequency"),
    area: document.getElementById("qArea"),
    notes: document.getElementById("qNotes"),
  };

  const prettyDate = (iso) => {
    if (!iso) return "";
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("en-NG", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const validate = () => {
    let firstBad = null;
    let reason = "";
    [fields.name, fields.phone].forEach((el) => {
      const bad = !el.value.trim();
      el.classList.toggle("is-bad", bad);
      el.setAttribute("aria-invalid", String(bad));
      if (bad && !firstBad) {
        firstBad = el;
        reason = "Please add your name and a phone number so we can reply.";
      }
    });
    if (fields.email.value.trim()) {
      const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.value.trim());
      fields.email.classList.toggle("is-bad", !ok);
      fields.email.setAttribute("aria-invalid", String(!ok));
      if (!ok && !firstBad) {
        firstBad = fields.email;
        reason = "That email address doesn't look right. Please check it, or leave it blank.";
      }
    } else {
      fields.email.classList.remove("is-bad");
      fields.email.setAttribute("aria-invalid", "false");
    }
    if (firstBad) {
      statusEl.textContent = reason;
      statusEl.classList.remove("is-ok");
      firstBad.focus();
      return false;
    }
    return true;
  };

  const buildMessage = () => {
    const lines = [
      "Catering enquiry — 2nd Home Kitchen & Cakes",
      "",
      "Name: " + fields.name.value.trim(),
      "Phone: " + fields.phone.value.trim(),
    ];
    if (fields.email.value.trim()) lines.push("Email: " + fields.email.value.trim());
    lines.push("Service: " + fields.service.value);
    if (fields.people.value) lines.push("People to serve: " + fields.people.value);
    if (fields.date.value) lines.push("Date needed: " + prettyDate(fields.date.value));
    if (fields.frequency && fields.frequency.value) lines.push("Frequency: " + fields.frequency.value);
    if (fields.area && fields.area.value.trim()) lines.push("Delivery area: " + fields.area.value.trim());
    const cuisine = form.querySelector('input[name="cuisine"]:checked');
    if (cuisine) lines.push("Cuisine: " + cuisine.value);
    const interests = [...form.querySelectorAll('input[name="interests"]:checked')].map((i) => i.value);
    if (interests.length) lines.push("Menu interests: " + interests.join(", "));
    if (fields.notes.value.trim()) lines.push("", "Details: " + fields.notes.value.trim());
    return lines.join("\n");
  };

  const done = (channel) => {
    statusEl.textContent =
      "Your request is ready — " + channel + " should open with the message filled in. Please send it.";
    statusEl.classList.add("is-ok");
  };

  document.getElementById("waSend").addEventListener("click", () => {
    if (!validate()) return;
    const url = "https://wa.me/" + PHONE + "?text=" + encodeURIComponent(buildMessage());
    window.open(url, "_blank", "noopener");
    done("WhatsApp");
  });

  document.getElementById("mailSend").addEventListener("click", () => {
    if (!validate()) return;
    const subject = encodeURIComponent("Catering enquiry — " + fields.service.value);
    const body = encodeURIComponent(buildMessage());
    window.location.href = "mailto:" + EMAIL + "?subject=" + subject + "&body=" + body;
    done("your email app");
  });

  form.addEventListener("input", (e) => {
    if (e.target.classList.contains("is-bad") && e.target.value.trim()) {
      e.target.classList.remove("is-bad");
      e.target.setAttribute("aria-invalid", "false");
    }
  });
})();
