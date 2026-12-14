/* FitPlanner design prototype: in-memory state, saved to this browser only. */
(() => {
  const CATS = [
    { id: 'grain', name: '全穀雜糧類' },
    { id: 'protein', name: '豆魚蛋肉類' },
    { id: 'veg', name: '蔬菜類' },
    { id: 'fruit', name: '水果類' },
    { id: 'dairy', name: '乳品類' },
    { id: 'fat', name: '油脂與堅果類' },
  ];
  const CAT = Object.fromEntries(CATS.map((c) => [c.id, c]));
  const MEALS = [
    { id: 'breakfast', name: '早餐' },
    { id: 'lunch', name: '午餐' },
    { id: 'dinner', name: '晚餐' },
    { id: 'snack', name: '點心' },
  ];
  const MEAL = Object.fromEntries(MEALS.map((m) => [m.id, m]));

  // 示範代換標準：每 1 份對應的重量，需依營養師版本確認
  const FOODS = [
    { id: 'rice', name: '白飯', unit: 'g', per: 40, cat: 'grain' },
    { id: 'sweetpotato', name: '地瓜', unit: 'g', per: 55, cat: 'grain' },
    { id: 'oats', name: '燕麥片', unit: 'g', per: 20, cat: 'grain' },
    { id: 'chicken', name: '雞胸肉（生）', unit: 'g', per: 30, cat: 'protein' },
    { id: 'egg', name: '雞蛋', unit: 'g', per: 55, cat: 'protein' },
    { id: 'tofu', name: '傳統豆腐', unit: 'g', per: 80, cat: 'protein' },
    { id: 'salmon', name: '鮭魚', unit: 'g', per: 35, cat: 'protein' },
    { id: 'greens', name: '葉菜類（生）', unit: 'g', per: 100, cat: 'veg' },
    { id: 'banana', name: '香蕉', unit: 'g', per: 70, cat: 'fruit' },
    { id: 'apple', name: '蘋果', unit: 'g', per: 130, cat: 'fruit' },
    { id: 'milk', name: '鮮奶', unit: 'ml', per: 240, cat: 'dairy' },
    { id: 'oil', name: '橄欖油', unit: 'g', per: 5, cat: 'fat' },
    { id: 'almond', name: '杏仁果', unit: 'g', per: 7, cat: 'fat' },
  ];
  const SEED_PRODUCTS = [
    { id: 'p-chicken', name: '超商舒肥雞胸（示範）', unit: '包', ex: { protein: 3 } },
    { id: 'p-teaegg', name: '茶葉蛋（示範）', unit: '顆', ex: { protein: 1 } },
    { id: 'p-bento', name: '雞腿便當（示範）', unit: '個', ex: { grain: 4, protein: 3, veg: 1, fat: 2 } },
  ];
  const SEED_TARGETS = { grain: 8, protein: 16, veg: 4, fruit: 2, dairy: 1, fat: 3 };
  // 各餐分配：仿 OpenNutriTracker 的 meal distribution，以全天總份數乘比例
  const SPLITS = {
    none: null,
    standard: { breakfast: 0.25, lunch: 0.35, dinner: 0.3, snack: 0.1 },
    even: { breakfast: 1 / 3, lunch: 1 / 3, dinner: 1 / 3, snack: 0 },
    lunch: { breakfast: 0.3, lunch: 0.4, dinner: 0.2, snack: 0.1 },
  };

  const KEY = 'fitplanner-design-v1';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const uid = () => Math.random().toString(36).slice(2, 10);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const today = () => iso(new Date());
  const fmt = (n) => (Math.round(n * 2) / 2).toString();
  const exact = (n) => (Math.round(n * 100) / 100).toString();
  const half = (n) => Math.round(n * 2) / 2;
  const longDate = (s) => {
    const d = new Date(s + 'T00:00:00');
    return `${d.getMonth() + 1} 月 ${d.getDate()} 日，星期${'日一二三四五六'[d.getDay()]}`;
  };
  const shiftDate = (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return iso(d); };
  const mealByClock = () => {
    const h = new Date().getHours();
    if (h < 10) return 'breakfast';
    if (h < 14) return 'lunch';
    if (h < 17) return 'snack';
    if (h < 21) return 'dinner';
    return 'snack';
  };

  const seed = () => ({
    targets: { ...SEED_TARGETS },
    products: SEED_PRODUCTS.map((p) => ({ ...p, ex: { ...p.ex } })),
    logs: [
      { id: uid(), date: today(), meal: 'breakfast', cat: 'grain', s: 2 },
      { id: uid(), date: today(), meal: 'breakfast', cat: 'protein', s: 3 },
      { id: uid(), date: today(), meal: 'breakfast', cat: 'dairy', s: 1 },
    ],
  });

  let state;
  try { state = JSON.parse(localStorage.getItem(KEY)) || seed(); } catch { state = seed(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keep in memory */ } };

  const ui = { meal: mealByClock(), addDate: today(), historyDate: today(), undo: null };

  /* ---------- totals ---------- */
  const eaten = (date) => {
    const t = Object.fromEntries(CATS.map((c) => [c.id, 0]));
    state.logs.filter((l) => l.date === date).forEach((l) => { t[l.cat] += l.s; });
    return t;
  };
  const hasTargets = () => CATS.some((c) => (state.targets[c.id] || 0) > 0);
  const dailyTotal = () => CATS.reduce((a, c) => a + (state.targets[c.id] || 0), 0);
  const mealTarget = (meal) => {
    const split = SPLITS[state.split ?? 'standard'];
    if (!split) return null;
    // 四捨五入到 0.5 份後，晚餐補差額，讓各餐加起來等於全天目標
    if (meal !== 'dinner') return half(dailyTotal() * split[meal]);
    return dailyTotal() - ['breakfast', 'lunch', 'snack'].reduce((a, m) => a + half(dailyTotal() * split[m]), 0);
  };

  /* ---------- undo ---------- */
  let toastTimer;
  const remember = (text) => {
    ui.undo = JSON.stringify(state.logs);
    $('#toast-text').textContent = text;
    $('#toast').hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { $('#toast').hidden = true; ui.undo = null; }, 5000);
  };

  /* ---------- today: the tray ---------- */
  const renderTray = () => {
    const t = eaten(today());
    $('#tray').innerHTML = CATS.map((c) => {
      const target = state.targets[c.id] || 0;
      const had = t[c.id];
      const left = target - had;
      const fill = target > 0 ? Math.min(had / target, 1) : 0;
      const quick = state.logs.find((l) => l.date === today() && l.meal === ui.meal && l.cat === c.id && !l.src);
      const over = left < 0;
      const stamp = over
        ? `<span class="cmp__stamp cmp__stamp--over">多 ${fmt(-left)} 份</span>`
        : (target > 0 && left === 0 ? '<span class="cmp__stamp">吃滿了</span>' : '');
      return `<li class="cmp" data-cat="${c.id}" ${over ? 'data-over' : ''} style="--fill:${fill}">
        <span class="cmp__fill" aria-hidden="true"></span>
        <h3 class="cmp__name">${c.name}</h3>
        ${stamp}
        <p class="cmp__left"><span>剩</span><b>${fmt(Math.max(left, 0))}</b><span>份</span></p>
        <p class="cmp__dose">${fmt(had)} / ${fmt(target)}</p>
        <div class="cmp__keys">
          <button class="key" type="button" data-step="-0.5" data-cat="${c.id}" ${quick ? '' : 'disabled'} aria-label="${c.name}，${MEAL[ui.meal].name}減 0.5 份">−</button>
          <button class="key key--add" type="button" data-step="0.5" data-cat="${c.id}" aria-label="${c.name}，${MEAL[ui.meal].name}加 0.5 份">+ 0.5</button>
        </div>
      </li>`;
    }).join('');
  };

  const step = (cat, d, date = today(), meal = ui.meal) => {
    let row = state.logs.find((l) => l.date === date && l.meal === meal && l.cat === cat && !l.src);
    if (d < 0 && !row) return;
    remember(`${MEAL[meal].name}${CAT[cat].name} ${d > 0 ? '+' : '−'}${fmt(Math.abs(d))} 份`);
    if (!row) { row = { id: uid(), date, meal, cat, s: 0 }; state.logs.push(row); }
    row.s = half(row.s + d);
    if (row.s <= 0) state.logs = state.logs.filter((l) => l !== row);
    save(); render();
  };

  /* ---------- record slips ---------- */
  const SHORT = { grain: '全穀', protein: '豆魚蛋肉', veg: '蔬菜', fruit: '水果', dairy: '乳品', fat: '油脂堅果' };
  const quickRow = (date, m) => {
    const open = ui.openSlip === `${date}|${m.id}`;
    const toggle = `<button class="slip__more" type="button" data-slip-toggle="${date}|${m.id}" aria-expanded="${open}" aria-controls="qa-${date}-${m.id}">${open ? '收起' : '補記'}</button>`;
    const keys = open ? `<div class="quick" id="qa-${date}-${m.id}" role="group" aria-label="補記到${m.name}，每按一次加 0.5 份">
        ${CATS.map((c) => `<button class="key key--cat" type="button" data-cat="${c.id}" data-slip-add="${date}|${m.id}" aria-label="${m.name}加 0.5 份${c.name}"><span class="key__chip" aria-hidden="true"></span>${SHORT[c.id]}</button>`).join('')}
      </div>` : '';
    return { toggle, keys };
  };

  const renderLog = (date, el) => {
    const day = state.logs.filter((l) => l.date === date);
    el.innerHTML = MEALS.map((m) => {
      const rows = day.filter((l) => l.meal === m.id);
      const q = quickRow(date, m);
      const goal = mealTarget(m.id);
      const copy = date !== today() && rows.length
        ? `<button class="slip__more" type="button" data-copy-meal="${date}|${m.id}" aria-label="把這天${m.name}複製到今天${m.name}">複製到今天</button>` : '';
      if (!rows.length) {
        const empty = goal ? `尚未記錄，目標 ${fmt(goal)} 份` : '尚未記錄';
        return `<section class="slip slip--empty" aria-label="${m.name}" data-drop="${date}|${m.id}"><div class="slip__head"><h3>${m.name}</h3><p>${empty}</p>${q.toggle}</div>${q.keys}</section>`;
      }
      const total = rows.reduce((a, l) => a + l.s, 0);
      const totalText = goal ? `${fmt(total)} / ${fmt(goal)} 份` : `共 ${fmt(total)} 份`;
      return `<section class="slip" aria-label="${m.name}" data-drop="${date}|${m.id}">
        <div class="slip__head"><h3>${m.name}</h3><span class="slip__total">${totalText}</span>${copy}${q.toggle}</div>
        ${q.keys}
        <ul>${rows.map((l) => `<li data-entry="${l.id}">
          <span class="slip__what">${CAT[l.cat].name}${l.src ? `<small>${l.src}</small>` : ''}</span>
          <span class="slip__amt">${fmt(l.s)} 份</span>
          <button class="del" type="button" data-move-toggle="${l.id}" aria-expanded="${ui.openMove === l.id}" aria-label="把${m.name}的${CAT[l.cat].name}移到別餐">
            <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M6 3v13M3 13l3 3 3-3M14 17V4M11 7l3-3 3 3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <button class="del" type="button" data-del="${l.id}" aria-label="刪除${m.name}的${CAT[l.cat].name} ${fmt(l.s)} 份">
            <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M5 5l10 10M15 5 5 15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          </button>
          ${ui.openMove === l.id ? `<div class="moveto" role="group" aria-label="移到哪一餐">${MEALS.filter((x) => x.id !== m.id).map((x) => `<button class="key" type="button" data-move="${l.id}" data-meal="${x.id}">${x.name}</button>`).join('')}</div>` : ''}
        </li>`).join('')}</ul>
      </section>`;
    }).join('');
    return day.length;
  };

  /* ---------- move an entry to another meal ---------- */
  const moveEntry = (id, meal) => {
    const row = state.logs.find((l) => l.id === id);
    if (!row || row.meal === meal) return false;
    remember(`${CAT[row.cat].name} ${fmt(row.s)} 份移到${MEAL[meal].name}`);
    const same = !row.src && state.logs.find((l) => l !== row && l.date === row.date && l.meal === meal && l.cat === row.cat && !l.src);
    if (same) { same.s = half(same.s + row.s); state.logs = state.logs.filter((l) => l !== row); }
    else row.meal = meal;
    ui.openMove = null;
    save(); render();
    return true;
  };

  // long-press drag, pointer events so it works with touch and mouse
  const LIFT_MS = 350, SLOP = 8;
  let press = null;
  const endPress = () => {
    if (!press) return;
    clearTimeout(press.timer);
    press.ghost?.remove();
    press.li.classList.remove('is-lifted');
    $$('.slip.is-over').forEach((s) => s.classList.remove('is-over'));
    document.documentElement.classList.remove('is-dragging');
    press = null;
  };
  const dropAt = (x, y) => document.elementFromPoint(x, y)?.closest('[data-drop]');
  document.addEventListener('pointerdown', (e) => {
    const li = e.target.closest('li[data-entry]');
    if (!li || e.target.closest('button') || e.button > 0) return;
    press = { li, id: li.dataset.entry, x: e.clientX, y: e.clientY, lifted: false };
    press.timer = setTimeout(() => {
      if (!press) return;
      const r = li.getBoundingClientRect();
      const ghost = li.cloneNode(true);
      ghost.className = 'drag-ghost';
      ghost.setAttribute('aria-hidden', 'true');
      ghost.style.width = `${r.width}px`;
      ghost.style.setProperty('--x', `${r.left}px`);
      ghost.style.setProperty('--y', `${r.top}px`);
      document.body.append(ghost);
      Object.assign(press, { lifted: true, ghost, dx: press.x - r.left, dy: press.y - r.top });
      li.classList.add('is-lifted');
      document.documentElement.classList.add('is-dragging');
      navigator.vibrate?.(10);
    }, LIFT_MS);
  });
  document.addEventListener('pointermove', (e) => {
    if (!press) return;
    if (!press.lifted) {
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > SLOP) endPress();
      return;
    }
    press.ghost.style.setProperty('--x', `${e.clientX - press.dx}px`);
    press.ghost.style.setProperty('--y', `${e.clientY - press.dy}px`);
    const over = dropAt(e.clientX, e.clientY);
    $$('.slip.is-over').forEach((s) => { if (s !== over) s.classList.remove('is-over'); });
    if (over && !over.contains(press.li)) over.classList.add('is-over');
  });
  document.addEventListener('pointerup', (e) => {
    if (!press) return;
    if (press.lifted) {
      const over = dropAt(e.clientX, e.clientY);
      const id = press.id;
      endPress();
      if (over) moveEntry(id, over.dataset.drop.split('|')[1]);
      return;
    }
    endPress();
  });
  document.addEventListener('pointercancel', endPress);
  document.addEventListener('touchmove', (e) => { if (press?.lifted) e.preventDefault(); }, { passive: false });
  document.addEventListener('contextmenu', (e) => { if (e.target.closest('li[data-entry]')) e.preventDefault(); });

  /* ---------- add screen ---------- */
  const quickDraft = Object.fromEntries(CATS.map((c) => [c.id, 0]));
  const stepperRow = (c, val, group) => `<li class="stepper" data-cat="${c.id}">
      <span class="stepper__chip" aria-hidden="true"></span>
      <span class="stepper__name" id="${group}-${c.id}">${c.name}</span>
      <button class="key" type="button" data-${group}="-0.5" data-cat="${c.id}" ${val <= 0 ? 'disabled' : ''} aria-label="${c.name}減 0.5 份">−</button>
      <output class="stepper__val" aria-labelledby="${group}-${c.id}">${fmt(val)}</output>
      <button class="key" type="button" data-${group}="0.5" data-cat="${c.id}" aria-label="${c.name}加 0.5 份">+</button>
    </li>`;

  const renderQuick = () => { $('#quick-steppers').innerHTML = CATS.map((c) => stepperRow(c, quickDraft[c.id], 'q')).join(''); };

  const renderFoods = () => {
    const q = $('#food-search').value.trim();
    const picked = $('#food-list input:checked')?.value || 'rice';
    const list = FOODS.filter((f) => !q || f.name.includes(q) || CAT[f.cat].name.includes(q));
    const legend = '<legend class="visually-hidden">選一樣食材</legend>';
    $('#food-list').innerHTML = legend + list.map((f) => `
      <input type="radio" name="food" id="f-${f.id}" value="${f.id}" ${f.id === picked ? 'checked' : ''}>
      <label for="f-${f.id}"><span>${f.name}</span><small>1 份 ${f.per} ${f.unit}</small></label>`).join('');
    if (list.length && !$('#food-list input:checked')) $('#food-list input').checked = true;
    $('#food-empty').hidden = list.length > 0;
    renderFoodResult();
  };

  const pickedFood = () => FOODS.find((f) => f.id === $('#food-list input:checked')?.value);
  const renderFoodResult = () => {
    const f = pickedFood();
    const g = parseFloat($('#food-grams').value);
    const out = $('#food-result');
    if (!f) { out.innerHTML = ''; return; }
    $('#food-unit').textContent = f.unit;
    if (!(g > 0)) { out.innerHTML = `<p>輸入${f.name}的${f.unit === 'ml' ? '容量' : '重量'}</p>`; return; }
    const raw = g / f.per;
    out.innerHTML = `<p class="calc"><span>${g} ${f.unit} ÷ ${f.per} ${f.unit}</span><span>${exact(raw)} 份</span></p>
      <p><span>${CAT[f.cat].name}</span><strong>${fmt(raw)} 份</strong></p>`;
  };

  const renderProducts = () => {
    const picked = $('#product-list input:checked')?.value || state.products[0]?.id;
    const legend = '<legend class="visually-hidden">選一樣商品</legend>';
    $('#product-list').innerHTML = legend + state.products.map((p) => `
      <input type="radio" name="product" id="pr-${p.id}" value="${p.id}" ${p.id === picked ? 'checked' : ''}>
      <label for="pr-${p.id}"><span>${p.name}</span><small>1 ${p.unit}</small></label>`).join('');
    renderProductResult();
  };
  const pickedProduct = () => state.products.find((p) => p.id === $('#product-list input:checked')?.value);
  const renderProductResult = () => {
    const p = pickedProduct();
    const n = parseFloat($('#product-qty').value);
    const out = $('#product-result');
    if (!p) { out.innerHTML = ''; return; }
    $('#product-unit').textContent = p.unit;
    if (!(n > 0)) { out.innerHTML = '<p>輸入數量</p>'; return; }
    out.innerHTML = `<p class="calc"><span>${p.name}</span><span>× ${n} ${p.unit}</span></p>` +
      Object.entries(p.ex).map(([cat, s]) => `<p><span>${CAT[cat].name}</span><strong>${fmt(s * n)} 份</strong></p>`).join('');
  };

  const npDraft = Object.fromEntries(CATS.map((c) => [c.id, 0]));
  const renderNewProduct = () => { $('#np-steppers').innerHTML = CATS.map((c) => stepperRow(c, npDraft[c.id], 'np')).join(''); };

  const addMeal = () => $('input[name="meal-add"]:checked').value;
  const renderAddTarget = () => {
    const label = ui.addDate === today() ? '今天' : longDate(ui.addDate);
    $('#add-target').textContent = label;
    $$('[data-submit-label]').forEach((b) => { b.textContent = `記到${ui.addDate === today() ? '' : label.split('，')[0]}${MEAL[addMeal()].name}`; });
  };

  /* ---------- history ---------- */
  const renderHistory = () => {
    const d = ui.historyDate;
    $('#history-date').textContent = d === today() ? `今天，${longDate(d).split('，')[0]}` : longDate(d);
    $('#history-date').setAttribute('datetime', d);
    $('[data-action="day-next"]').disabled = d >= today();
    const t = eaten(d);
    $('#history-sum tbody').innerHTML = CATS.map((c) => {
      const target = state.targets[c.id] || 0;
      const diff = t[c.id] - target;
      const met = target > 0 && diff >= 0;
      return `<tr><th scope="row">${c.name}</th><td class="num">${fmt(t[c.id])}</td><td class="num">${fmt(target)}</td>
        <td class="num ${met ? 'met' : ''}">${diff === 0 ? '0' : (diff > 0 ? '+' : '−') + fmt(Math.abs(diff))}</td></tr>`;
    }).join('');
    const n = renderLog(d, $('#history-log'));
    $('#history-log').hidden = n === 0;
    $('#history-empty').hidden = n > 0;
  };

  /* ---------- targets ---------- */
  const renderTargets = () => {
    $('#target-steppers').innerHTML = CATS.map((c) => stepperRow(c, state.targets[c.id] || 0, 't')).join('');
    const key = state.split ?? 'standard';
    $$('input[name="split"]').forEach((i) => { i.checked = i.value === key; });
    $('#split-help').textContent = SPLITS[key]
      ? `全天 ${fmt(dailyTotal())} 份：` + MEALS.map((m) => `${m.name} ${fmt(mealTarget(m.id))}`).join('，') + ' 份'
      : '各餐不設目標，紀錄卡只顯示合計。';
  };

  /* ---------- recent: one tap to log again ---------- */
  const refKey = (r) => `${r.kind}:${r.id}:${r.amount}`;
  const recentItems = () => {
    const seen = new Set(), out = [];
    for (let i = state.logs.length - 1; i >= 0 && out.length < 8; i--) {
      const r = state.logs[i].ref;
      if (!r || seen.has(refKey(r))) continue;
      const src = r.kind === 'food' ? FOODS.find((f) => f.id === r.id) : state.products.find((p) => p.id === r.id);
      if (!src) continue;
      seen.add(refKey(r));
      out.push({ ref: r, src });
    }
    return out;
  };
  const entriesFor = (ref) => {
    if (ref.kind === 'food') {
      const f = FOODS.find((x) => x.id === ref.id);
      const s = half(ref.amount / f.per);
      return s > 0 ? [{ cat: f.cat, s, src: `${f.name} ${ref.amount} ${f.unit}` }] : [];
    }
    const p = state.products.find((x) => x.id === ref.id);
    return Object.entries(p.ex).map(([cat, s]) => ({ cat, s: half(s * ref.amount), src: `${p.name} ${ref.amount} ${p.unit}` }));
  };
  const renderRecent = () => {
    const items = recentItems();
    $('#recent-empty').hidden = items.length > 0;
    $('#recent-list').innerHTML = items.map(({ ref, src }) => {
      const parts = entriesFor(ref).map((e) => `${SHORT[e.cat]} ${fmt(e.s)}`).join('，');
      const amount = ref.kind === 'food' ? `${ref.amount} ${src.unit}` : `${ref.amount} ${src.unit}`;
      return `<li><span class="recent__what">${src.name}<small>${amount}，${parts} 份</small></span>
        <button class="key key--add" type="button" data-recent="${refKey(ref)}" aria-label="再記一次${src.name} ${amount}">記一筆</button></li>`;
    }).join('');
  };

  /* ---------- render all ---------- */
  const render = () => {
    $('#today-date').textContent = longDate(today());
    $('#today-date').setAttribute('datetime', today());
    const region = $('[data-region="tray"]');
    if (region.dataset.preview !== 'on') region.dataset.state = hasTargets() ? 'full' : 'empty';
    renderTray();
    renderLog(today(), $('#today-log'));
    renderQuick();
    renderAddTarget();
    renderHistory();
    renderTargets();
    renderRecent();
  };

  /* ---------- routing ---------- */
  const show = () => {
    const id = (location.hash || '#today').slice(1);
    const screen = document.getElementById(id);
    const target = screen && screen.classList.contains('screen') ? id : 'today';
    $$('.screen').forEach((s) => { s.hidden = s.id !== target; });
    $$('.tabs a').forEach((a) => { if (a.dataset.tab === target) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (target !== 'add') { /* leaving add resets a backfill date */ }
    window.scrollTo(0, 0);
  };
  window.addEventListener('hashchange', show);

  /* ---------- events ---------- */
  const setMeal = (m) => {
    ui.meal = m;
    $$(`input[name="meal"]`).forEach((i) => { i.checked = i.value === m; });
    $$(`input[name="meal-add"]`).forEach((i) => { i.checked = i.value === m; });
  };
  setMeal(ui.meal);

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'meal' || t.name === 'meal-add') { setMeal(t.value); render(); }
    if (t.name === 'split') { state.split = t.value; save(); render(); }
    if (t.name === 'meal' || t.name === 'meal-add' || t.name === 'food' || t.name === 'product') { ui.pendingDup = null; $$('[data-form-help]').forEach((h) => { h.textContent = ''; }); $('#recent-help').textContent = ''; }
    if (t.name === 'food') renderFoodResult();
    if (t.name === 'product') renderProductResult();
    if (t.name === 'preview') {
      const region = $('[data-region="tray"]');
      region.dataset.preview = t.value === 'full' ? 'off' : 'on';
      region.dataset.state = t.value === 'full' ? (hasTargets() ? 'full' : 'empty') : t.value;
    }
  });
  document.addEventListener('input', (e) => {
    if (e.target.id === 'food-search') renderFoods();
    if (e.target.id === 'food-grams') renderFoodResult();
    if (e.target.id === 'product-qty') renderProductResult();
  });

  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.step) step(b.dataset.cat, parseFloat(b.dataset.step));
    if (b.dataset.slipToggle) {
      ui.openSlip = ui.openSlip === b.dataset.slipToggle ? null : b.dataset.slipToggle;
      render();
      $$(`[data-slip-toggle="${b.dataset.slipToggle}"]`).find((x) => x.offsetParent)?.focus();
    }
    if (b.dataset.moveToggle) {
      ui.openMove = ui.openMove === b.dataset.moveToggle ? null : b.dataset.moveToggle;
      render();
      const first = $$(`[data-move="${b.dataset.moveToggle}"]`).find((x) => x.offsetParent);
      (first || $$(`[data-move-toggle="${b.dataset.moveToggle}"]`).find((x) => x.offsetParent))?.focus();
    }
    if (b.dataset.move) {
      const row = state.logs.find((l) => l.id === b.dataset.move);
      if (row && moveEntry(row.id, b.dataset.meal)) {
        const slip = $$(`[data-drop="${row.date}|${b.dataset.meal}"]`).find((x) => x.offsetParent);
        slip?.querySelector('[data-slip-toggle]')?.focus();
      }
    }
    if (b.dataset.copyMeal) {
      const [date, meal] = b.dataset.copyMeal.split('|');
      const rows = state.logs.filter((l) => l.date === date && l.meal === meal);
      if (rows.length) {
        remember(`已把${longDate(date).split('，')[0]}${MEAL[meal].name}複製到今天`);
        rows.forEach((l) => state.logs.push({ ...l, id: uid(), date: today() }));
        save(); render();
      }
    }
    if (b.dataset.slipAdd) {
      const [date, meal] = b.dataset.slipAdd.split('|');
      step(b.dataset.cat, 0.5, date, meal);
      const back = $$(`[data-slip-add="${b.dataset.slipAdd}"][data-cat="${b.dataset.cat}"]`).find((x) => x.offsetParent);
      back?.focus();
    }
    if (b.dataset.q) { quickDraft[b.dataset.cat] = Math.max(0, half(quickDraft[b.dataset.cat] + parseFloat(b.dataset.q))); renderQuick(); }
    if (b.dataset.np) { npDraft[b.dataset.cat] = Math.max(0, half(npDraft[b.dataset.cat] + parseFloat(b.dataset.np))); renderNewProduct(); }
    if (b.dataset.t) { state.targets[b.dataset.cat] = Math.max(0, half((state.targets[b.dataset.cat] || 0) + parseFloat(b.dataset.t))); save(); render(); }
    if (b.dataset.del) {
      const row = state.logs.find((l) => l.id === b.dataset.del);
      if (row) { remember(`已刪除${MEAL[row.meal].name}${CAT[row.cat].name} ${fmt(row.s)} 份`); state.logs = state.logs.filter((l) => l !== row); save(); render(); }
    }
    const a = b.dataset.action;
    if (a === 'undo' && ui.undo) { state.logs = JSON.parse(ui.undo); ui.undo = null; $('#toast').hidden = true; save(); render(); }
    if (a === 'day-prev') { ui.historyDate = shiftDate(ui.historyDate, -1); renderHistory(); }
    if (a === 'day-next' && ui.historyDate < today()) { ui.historyDate = shiftDate(ui.historyDate, 1); renderHistory(); }
    if (a === 'backfill') { ui.addDate = ui.historyDate; renderAddTarget(); location.hash = '#add'; }
    if (a === 'retry') {
      const region = $('[data-region="tray"]');
      region.dataset.state = 'loading';
      setTimeout(() => { region.dataset.preview = 'off'; $('#pv-full').checked = true; render(); }, 700);
    }
    if (a === 'reset') { state = seed(); save(); render(); }
    if (a === 'save-product') {
      const name = $('#np-name').value.trim();
      const unit = $('#np-unit').value.trim() || '份';
      const ex = Object.fromEntries(Object.entries(npDraft).filter(([, v]) => v > 0));
      const help = $('#np-help');
      if (!name) { $('#np-name').setAttribute('aria-invalid', ''); help.textContent = '先寫上商品名稱。'; $('#np-name').focus(); return; }
      $('#np-name').removeAttribute('aria-invalid');
      if (!Object.keys(ex).length) { help.textContent = '至少填一類份數，例如豆魚蛋肉類 3 份。'; return; }
      const p = { id: 'p-' + uid(), name, unit, ex };
      state.products.unshift(p); save();
      CATS.forEach((c) => { npDraft[c.id] = 0; });
      $('#np-name').value = '';
      help.textContent = `${name} 已存到這支手機的食品庫。`;
      renderNewProduct(); renderProducts();
      $(`#pr-${p.id}`).checked = true; renderProductResult();
    }
  });

  // method tabs
  const tabs = $$('[role="tab"]');
  const selectTab = (tab) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => selectTab(t));
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      const next = tabs[(i + d + tabs.length) % tabs.length];
      selectTab(next); next.focus();
    });
  });

  // submits
  const finish = (form, text) => {
    const help = $('[data-form-help]', form);
    help.textContent = text;
    setTimeout(() => { help.textContent = ''; }, 4000);
  };
  // 同一天同一餐已經記過同一樣食材或商品時，先提醒，再按一次才記（仿 OpenNutriTracker 的重複餐點確認）
  const isDuplicate = (ref, date, meal) => ref && state.logs.some((l) => l.date === date && l.meal === meal && l.ref && l.ref.kind === ref.kind && l.ref.id === ref.id);
  const confirmDup = (key, say) => {
    if (ui.pendingDup === key) { ui.pendingDup = null; return true; }
    ui.pendingDup = key;
    say();
    return false;
  };

  const commit = (entries, ref, date, meal) => {
    const before = JSON.stringify(state.logs);
    let added = 0;
    entries.forEach((e) => { state.logs.push({ id: uid(), date, meal, cat: e.cat, s: e.s, src: e.src, ref }); added += e.s; });
    ui.undo = before;
    ui.pendingDup = null;
    save(); render();
    return added;
  };

  const announce = (date, meal, added) => {
    const where = (date === today() ? '' : longDate(date).split('，')[0]) + MEAL[meal].name;
    $('#toast-text').textContent = `已記到${where}，共 ${fmt(added)} 份`;
    $('#toast').hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { $('#toast').hidden = true; ui.undo = null; }, 5000);
  };

  document.addEventListener('submit', (e) => {
    const form = e.target;
    e.preventDefault();
    const date = ui.addDate, meal = addMeal();
    const kind = form.dataset.form;
    let entries = [], ref = null, label = '';
    if (kind === 'quick') {
      const name = $('#quick-name').value.trim();
      entries = CATS.filter((c) => quickDraft[c.id] > 0).map((c) => ({ cat: c.id, s: quickDraft[c.id], src: name || undefined }));
      if (!entries.length) { finish(form, '先用 + 選幾份，再記下來。'); return; }
    }
    if (kind === 'food') {
      const f = pickedFood(); const g = parseFloat($('#food-grams').value);
      const input = $('#food-grams');
      if (!f || !(g > 0)) { input.setAttribute('aria-invalid', ''); finish(form, '輸入吃了多少，例如 150。'); input.focus(); return; }
      input.removeAttribute('aria-invalid');
      ref = { kind: 'food', id: f.id, amount: g };
      entries = entriesFor(ref);
      if (!entries.length) { finish(form, '不到 0.5 份，可以略過不記。'); return; }
      label = f.name;
    }
    if (kind === 'product') {
      const p = pickedProduct(); const n = parseFloat($('#product-qty').value);
      if (!p || !(n > 0)) { finish(form, '選一樣商品並輸入數量。'); return; }
      ref = { kind: 'product', id: p.id, amount: n };
      entries = entriesFor(ref);
      label = p.name;
    }
    if (isDuplicate(ref, date, meal) && !confirmDup(`${refKey(ref)}|${date}|${meal}`, () => {
      $('[data-form-help]', form).textContent = `${MEAL[meal].name}已經記過${label}。確定要再記一筆，就再按一次「記到${MEAL[meal].name}」。`;
    })) return;
    const added = commit(entries, ref, date, meal);
    if (kind === 'quick') { CATS.forEach((c) => { quickDraft[c.id] = 0; }); $('#quick-name').value = ''; }
    $('[data-form-help]', form).textContent = '';
    announce(date, meal, added);
    if (date !== today()) { ui.historyDate = date; ui.addDate = today(); location.hash = '#history'; }
    else location.hash = '#today';
  });

  // recent: one tap
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-recent]');
    if (!b) return;
    const [kind, id, amount] = b.dataset.recent.split(':');
    const ref = { kind, id, amount: parseFloat(amount) };
    const date = ui.addDate, meal = addMeal();
    const src = kind === 'food' ? FOODS.find((f) => f.id === id) : state.products.find((p) => p.id === id);
    if (isDuplicate(ref, date, meal) && !confirmDup(`${refKey(ref)}|${date}|${meal}`, () => {
      $('#recent-help').textContent = `${MEAL[meal].name}已經記過${src.name}。確定要再記一筆，就按「再記一筆」。`;
      b.textContent = '再記一筆';
    })) return;
    const added = commit(entriesFor(ref), ref, date, meal);
    $('#recent-help').textContent = '';
    announce(date, meal, added);
  });

  render();
  renderFoods();
  renderProducts();
  renderNewProduct();
  show();
})();
