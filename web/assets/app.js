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
    const customs = [];
    let customSeq = 0;
    let customQty = 1;
    const MAX_QTY = 99;
    const MIN_LITRES = 1;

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

    const unitsText = (t) => {
      const parts = [];
      if (t.litres) parts.push(t.litres + (t.litres === 1 ? " litre" : " litres"));
      if (t.pieces) parts.push(t.pieces + (t.pieces === 1 ? " piece" : " pieces"));
      return parts.length ? parts.join(" + ") : "0";
    };

    const shortUnit = (it) =>
      it.qty + (it.unit === "pieces" ? (it.qty === 1 ? " pc" : " pcs") : " L");

    const unitsTextShort = (t) => {
      const parts = [];
      if (t.litres) parts.push(t.litres + " L");
      if (t.pieces) parts.push(t.pieces + (t.pieces === 1 ? " pc" : " pcs"));
      return parts.length ? parts.join(" + ") : "0";
    };

    const longUnit = (it) => {
      if (it.unit !== "pieces") return it.qty + " L";
      return it.qty + (it.qty === 1 ? " piece" : " pieces");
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

    const sizes = new Map();
    const sized = (card) => Boolean(card.querySelector(".size-picker"));

    const itemName = (card) =>
      sized(card)
        ? card.dataset.name + " (size " + (sizes.get(card.dataset.name) || "M") + ")"
        : card.dataset.name;

    const menuItems = () =>
      cards
        .filter((card) => selection.has(card.dataset.name))
        .map((card) => ({
          name: itemName(card),
          qty: selection.get(card.dataset.name),
          unit: unitOf(card),
        }));

    const customItems = () =>
      customs.map((entry) => ({ name: entry.name, qty: entry.qty, unit: "litres" }));

    const items = () => [...menuItems(), ...customItems()];

    const totals = () => {
      const chosen = items();
      return {
        units: chosen.reduce((n, it) => n + it.qty, 0),
        litres: chosen.filter((it) => it.unit === "litres").reduce((n, it) => n + it.qty, 0),
        pieces: chosen.filter((it) => it.unit === "pieces").reduce((n, it) => n + it.qty, 0),
      };
    };

    const totalItems = () => totals().units;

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

    const render = () => {
      cards.forEach((card) => {
        const qty = selection.get(card.dataset.name) || 0;
        card.classList.toggle("is-selected", qty > 0);
        const addBtn = card.querySelector(".dish-add");
        if (addBtn) addBtn.hidden = qty > 0;
        if (sized(card)) {
          const chosenSize = qty > 0 ? sizes.get(card.dataset.name) || "M" : "";
          card.querySelectorAll(".size-btn").forEach((btn) => {
            btn.setAttribute("aria-pressed", String(btn.dataset.size === chosenSize));
          });
        }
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
        btn.disabled = t.units < MIN_LITRES;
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

    orderForm.addEventListener("click", (event) => {
      const card = event.target.closest(".dish-card");
      if (!card) return;
      const name = card.dataset.name;
      const stepBtn = event.target.closest(".step-btn");
      if (stepBtn) {
        setQty(name, (selection.get(name) || 0) + Number(stepBtn.dataset.step));
        return;
      }
      const sizeBtn = event.target.closest(".size-btn");
      if (sizeBtn) {
        sizes.set(name, sizeBtn.dataset.size);
        if (!selection.has(name)) selection.set(name, 1);
        render();
        return;
      }
      if (sized(card)) return;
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
      if (totalItems() < MIN_LITRES) return;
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

      if (totalItems() < MIN_LITRES) {
        statusEl.textContent =
          "The minimum order is " + MIN_LITRES + " litre. Please add at least " + MIN_LITRES + " litre.";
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
      order.items.forEach((it) => lines.push("• " + longUnit(it) + " — " + it.name));
      if (order.customs.length) {
        lines.push("", "CUSTOM REQUESTS");
        order.customs.forEach((it) => lines.push("• " + longUnit(it) + " — " + it.name));
      }
      const all = [...order.items, ...order.customs];
      lines.push(
        "",
        "Total: " +
          unitsText({
            litres: all.filter((it) => it.unit !== "pieces").reduce((n, it) => n + it.qty, 0),
            pieces: all.filter((it) => it.unit === "pieces").reduce((n, it) => n + it.qty, 0),
          })
      );
      if (order.notes) lines.push("", "Notes: " + order.notes);
      lines.push("", "Please confirm availability, total price and delivery.");
      return lines.join("\n");
    };

    const send = (channel) => {
      if (!validate()) return;
      const order = buildOrder();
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

    orderForm.addEventListener("input", (event) => {
      Object.keys(fields).forEach((key) => {
        if (fields[key] === event.target) setFieldError(key, "");
      });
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
    menuRows.forEach(([name, qty, unit]) => {
      const qtyNum = Math.max(1, parseInt(qty, 10) || 1);
      const isPiece = unit === "pieces";
      if (isPiece) pieces += qtyNum;
      else litres += qtyNum;
      const li = document.createElement("li");
      const qtyEl = document.createElement("span");
      qtyEl.className = "receipt-qty";
      qtyEl.textContent = qtyNum + (isPiece ? (qtyNum === 1 ? " pc" : " pcs") : " L");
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
