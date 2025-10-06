/* ==========================
   parental.js  (FULL FILE)
   - Password gate for Parent Controls
   - Lock/Hide toggles for games
   - Superhero Image Manager (upload/replace/remove)
   - Public API: Parental.isGameLocked(id), Parental.getSuperRoster()
   ========================== */

(function () {
  const GAME_IDS = [
    "letters","phonics","numbers","math","patterns","missing","shapes","shapefit",
    "pictures","lego","avengers","pong","maze","listen"
  ];

  // Default roster (names only; parents can add images)
  const DEFAULT_ROSTER = [
    { name: "Iron Man", role: "hero" },
    { name: "Captain America", role: "hero" },
    { name: "Hulk", role: "hero" },
    { name: "Thor", role: "hero" },
    { name: "Spider-Man", role: "hero" },
    { name: "Black Widow", role: "hero" },
    { name: "Batman", role: "hero" },
    { name: "Robin", role: "hero" },
    { name: "Joker", role: "villain" },
    { name: "Two-Face", role: "villain" },
    { name: "Poison Ivy", role: "villain" },
    { name: "Harley Quinn", role: "villain" },
  ];

  const DEFAULT_SETTINGS = {
    passHash: null,
    games: GAME_IDS.reduce((m, id) => { m[id] = { locked: false, hidden: false }; return m; }, {}),
    superRoster: DEFAULT_ROSTER,
  };

  /* ---------- Storage ---------- */
  function load() {
    try {
      const j = localStorage.getItem("parentSettingsV3");
      const obj = j ? JSON.parse(j) : JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
      // ensure game keys exist
      if (!obj.games) obj.games = {};
      GAME_IDS.forEach(id => {
        if (!obj.games[id]) obj.games[id] = { locked: false, hidden: false };
      });
      if (!Array.isArray(obj.superRoster)) obj.superRoster = DEFAULT_ROSTER.slice();
      return obj;
    } catch {
      return JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
    }
  }
  function save(s) { localStorage.setItem("parentSettingsV3", JSON.stringify(s)); }

  /* ---------- Password helpers ---------- */
  async function hash(str) {
    const buf = new TextEncoder().encode(str);
    const dig = await crypto.subtle.digest("SHA-256", buf);
    return Array.from(new Uint8Array(dig)).map(b => b.toString(16).padStart(2, "0")).join("");
  }
  async function verifyPassword(pw, settings) {
    if (!settings.passHash) return true;       // no password set yet
    if (!pw) return false;
    return (await hash(pw)) === settings.passHash;
  }

  /* ---------- Apply locks/visibility to the left nav ---------- */
  function applyNavVisibility(settings) {
    GAME_IDS.forEach(id => {
      const btn = document.getElementById("nav-" + id);
      if (!btn) return;

      // Hide or show the whole button
      if (settings.games[id].hidden) {
        btn.style.display = "none";
      } else {
        btn.style.display = "";
      }

      // Update the little lock icon <span class="lock-ico" data-lock="id">
      const ico = document.querySelector(`.lock-ico[data-lock="${id}"]`);
      if (ico) ico.textContent = settings.games[id].locked ? "🔒" : "";
    });
  }

  /* ---------- Build Game Lock UI in modal ---------- */
  function ensureGameLocksUI(settings, mainContainer) {
    let container = mainContainer.querySelector("#gameLocks");
    if (!container) {
      const fieldset = document.createElement("div");
      fieldset.className = "fieldset";
      fieldset.innerHTML = `
        <div style="font-weight:900;margin-bottom:6px">Game Locks</div>
        <div id="gameLocks"></div>`;
      mainContainer.appendChild(fieldset);
      container = fieldset.querySelector("#gameLocks");
    }

    container.innerHTML = "";
    GAME_IDS.forEach(id => {
      const row = document.createElement("div");
      row.className = "game-row";

      const name = document.createElement("div");
      name.style.fontWeight = "800";
      name.textContent = id.charAt(0).toUpperCase() + id.slice(1);

      const actions = document.createElement("div");

      // Lock toggle
      const lockLbl = document.createElement("label");
      lockLbl.style.marginRight = "12px";
      lockLbl.style.cursor = "pointer";
      const lock = document.createElement("input");
      lock.type = "checkbox";
      lock.checked = !!settings.games[id].locked;
      lockLbl.appendChild(lock);
      lockLbl.appendChild(document.createTextNode(" Lock"));
      actions.appendChild(lockLbl);

      // Hide toggle
      const hideLbl = document.createElement("label");
      hideLbl.style.cursor = "pointer";
      const hide = document.createElement("input");
      hide.type = "checkbox";
      hide.checked = !!settings.games[id].hidden;
      hideLbl.appendChild(hide);
      hideLbl.appendChild(document.createTextNode(" Hide"));
      actions.appendChild(hideLbl);

      row.appendChild(name);
      row.appendChild(actions);
      container.appendChild(row);

      lock.addEventListener("change", () => {
        settings.games[id].locked = lock.checked;
        save(settings);
        applyNavVisibility(settings);
      });
      hide.addEventListener("change", () => {
        settings.games[id].hidden = hide.checked;
        save(settings);
        applyNavVisibility(settings);
      });
    });
  }

  /* ---------- Superhero / Villain image manager ---------- */
  function ensureSuperheroManagerUI(settings, mainContainer) {
    let field = mainContainer.querySelector("#superMgrFieldset");
    if (!field) {
      field = document.createElement("div");
      field.className = "fieldset";
      field.id = "superMgrFieldset";
      field.innerHTML = `
        <div style="font-weight:900;margin-bottom:6px">Superhero & Villain Images</div>
        <div class="mini" style="margin-bottom:10px">
          Add/update characters for the Superhero game. You can upload an image for each.
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;margin-bottom:12px">
          <div>
            <label class="inline" style="min-width:auto;display:block;margin-bottom:6px">Name</label>
            <input id="heroName" type="text" placeholder="e.g., Batman" />
          </div>
          <div>
            <label class="inline" style="min-width:auto;display:block;margin-bottom:6px">Role</label>
            <select id="heroRole" style="padding:10px;border:1px solid #dbe4ff;border-radius:10px">
              <option value="hero">Hero</option>
              <option value="villain">Villain</option>
            </select>
          </div>
          <div>
            <label class="inline" style="min-width:auto;display:block;margin-bottom:6px">Image</label>
            <input id="heroImage" type="file" accept="image/*" />
          </div>
          <div>
            <button class="btn secondary" id="addHeroBtn">Add / Update</button>
          </div>
        </div>
        <div id="heroList"></div>`;
      mainContainer.appendChild(field);
    }

    const list = field.querySelector("#heroList");
    const nameInp = field.querySelector("#heroName");
    const roleSel = field.querySelector("#heroRole");
    const imgInp = field.querySelector("#heroImage");
    const addBtn = field.querySelector("#addHeroBtn");

    function renderList() {
      list.innerHTML = "";
      if (!settings.superRoster.length) {
        const p = document.createElement("div");
        p.className = "mini";
        p.textContent = "No characters yet.";
        list.appendChild(p);
        return;
      }

      settings.superRoster.forEach((ch, idx) => {
        const row = document.createElement("div");
        row.className = "game-row";

        const left = document.createElement("div");
        left.style.display = "flex";
        left.style.alignItems = "center";
        left.style.gap = "10px";

        const thumb = document.createElement("img");
        thumb.alt = ch.name;
        thumb.style.width = "56px";
        thumb.style.height = "56px";
        thumb.style.objectFit = "cover";
        thumb.style.border = "1px solid #e5e7f5";
        thumb.style.borderRadius = "10px";
        if (ch.img) {
          thumb.src = ch.img;
        } else {
          thumb.style.display = "none";
        }

        const label = document.createElement("div");
        label.innerHTML = `<strong>${ch.name}</strong><div class="mini" style="margin-top:2px">${ch.role === "villain" ? "Villain" : "Hero"}</div>`;

        left.appendChild(thumb);
        left.appendChild(label);

        const right = document.createElement("div");
        right.style.display = "flex";
        right.style.gap = "8px";

        const replaceBtn = document.createElement("button");
        replaceBtn.className = "btn secondary";
        replaceBtn.textContent = "Replace Image";

        const removeBtn = document.createElement("button");
        removeBtn.className = "btn ghost";
        removeBtn.textContent = "Remove";

        const file = document.createElement("input");
        file.type = "file";
        file.accept = "image/*";
        file.style.display = "none";

        replaceBtn.onclick = () => file.click();
        file.onchange = (e) => {
          const f = e.target.files[0];
          if (!f) return;
          const r = new FileReader();
          r.onload = () => {
            ch.img = r.result;
            save(settings);
            renderList();
          };
          r.readAsDataURL(f);
        };

        removeBtn.onclick = () => {
          if (!confirm("Remove this character?")) return;
          settings.superRoster.splice(idx, 1);
          save(settings);
          renderList();
        };

        right.appendChild(replaceBtn);
        right.appendChild(removeBtn);
        right.appendChild(file);

        row.appendChild(left);
        row.appendChild(right);
        list.appendChild(row);
      });
    }

    addBtn.onclick = () => {
      const name = (nameInp.value || "").trim();
      const role = roleSel.value === "villain" ? "villain" : "hero";
      if (!name) { alert("Enter a name"); return; }

      const idx = settings.superRoster.findIndex(x => x.name.toLowerCase() === name.toLowerCase());
      const finish = (imgData) => {
        const rec = { name, role, img: imgData || null };
        if (idx >= 0) settings.superRoster[idx] = { ...settings.superRoster[idx], ...rec };
        else settings.superRoster.push(rec);
        save(settings);
        nameInp.value = ""; imgInp.value = "";
        renderList();
        alert("Character saved!");
      };

      const f = imgInp.files && imgInp.files[0];
      if (f) {
        const r = new FileReader();
        r.onload = () => finish(r.result);
        r.readAsDataURL(f);
      } else {
        finish(null);
      }
    };

    renderList();
  }

  /* ---------- Parent Controls modal wiring ---------- */
  function wireParentControls(settings) {
    const openBtn = document.getElementById("btn-admin");
    const modal = document.getElementById("parentModal");
    const closeA = document.getElementById("closeParentModal");
    const closeB = document.getElementById("closeParentModal2");

    const pwInput = document.getElementById("parentPassword");
    const setPwBtn = document.getElementById("setParentPwBtn");

    const setScreenBtn = document.getElementById("setScreenBtn");
    const clearScreenBtn = document.getElementById("clearScreenBtn");
    const screenLimit = document.getElementById("screenLimit");
    const countdownHint = document.getElementById("screenCountdownHint");

    if (!openBtn || !modal) return;

    const main = modal.querySelector("main") || modal;

    openBtn.onclick = async () => {
      // If a password is set, gate the modal
      if (settings.passHash) {
        const pw = prompt("Enter parent password:");
        const ok = await verifyPassword(pw, settings);
        if (!ok) { alert("Wrong password"); return; }
      }
      ensureGameLocksUI(settings, main);
      ensureSuperheroManagerUI(settings, main);
      applyNavVisibility(settings);

      modal.classList.remove("hidden");
      modal.setAttribute("aria-hidden", "false");
    };

    function closeModal() {
      modal.classList.add("hidden");
      modal.setAttribute("aria-hidden", "true");
    }
    if (closeA) closeA.onclick = closeModal;
    if (closeB) closeB.onclick = closeModal;

    if (setPwBtn && pwInput) {
      setPwBtn.onclick = async () => {
        const val = pwInput.value.trim();
        if (!val) { alert("Password cannot be empty"); return; }
        settings.passHash = await hash(val);
        save(settings);
        alert("Password set!");
        pwInput.value = "";
      };
    }

    // screen timer (store end time for overlay logic handled elsewhere)
    function setHint(txt) { if (countdownHint) countdownHint.textContent = txt || ""; }
    if (setScreenBtn && screenLimit) {
      setScreenBtn.onclick = () => {
        const mins = Math.max(1, Number(screenLimit.value || 0));
        const until = Date.now() + mins * 60000;
        localStorage.setItem("screenLockEnd", String(until));
        setHint(`Timer running — will lock in ~${mins} minute(s).`);
        alert("Screen timer started.");
      };
    }
    if (clearScreenBtn) {
      clearScreenBtn.onclick = () => {
        localStorage.removeItem("screenLockEnd");
        setHint("");
        alert("Screen timer cleared.");
      };
    }
  }

  /* ---------- Boot ---------- */
  const settings = load();
  applyNavVisibility(settings);
  wireParentControls(settings);

  /* ---------- Public API ---------- */
  window.Parental = {
    isGameLocked(id) { return !!(settings.games[id] && settings.games[id].locked); },
    getSuperRoster() {
      return (settings.superRoster || []).map(x => ({ name: x.name, role: x.role, img: x.img || null }));
    },
    lock(id, val = true) { if (settings.games[id]) { settings.games[id].locked = !!val; save(settings); applyNavVisibility(settings); } },
    unlock(id) { this.lock(id, false); },
  };
})();
