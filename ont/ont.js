/* FitPlanner, OpenNutriTracker-style design prototype.
 * Shares its records with the Dose prototype (same localStorage key and shape). */
(() => {
  /* ---------- data ---------- */
  const CATS = [
    { id: 'grain', name: '全穀雜糧類', short: '全穀' },
    { id: 'protein', name: '豆魚蛋肉類', short: '豆魚蛋肉' },
    { id: 'veg', name: '蔬菜類', short: '蔬菜' },
    { id: 'fruit', name: '水果類', short: '水果' },
    { id: 'dairy', name: '乳品類', short: '乳品' },
    { id: 'fat', name: '油脂與堅果類', short: '油脂堅果' },
  ];
  const CAT = Object.fromEntries(CATS.map((c) => [c.id, c]));
  // 餐次是可自訂的：state.slots 是所有用過的餐次（紀錄靠 id 找名稱），每個日程用 order 決定當天有哪幾餐、順序如何
  const DEFAULT_SLOTS = {
    breakfast: { name: '早餐', icon: 'breakfast' },
    lunch: { name: '午餐', icon: 'lunch' },
    dinner: { name: '晚餐', icon: 'dinner' },
    snack: { name: '點心', icon: 'snack' },
  };
  const DEFAULT_ORDER = ['breakfast', 'lunch', 'dinner', 'snack'];
  const MAX_SLOTS = 8;
  const guessIcon = (name) => (/早/.test(name) ? 'breakfast' : /午|中/.test(name) ? 'lunch' : /晚|宵|夜/.test(name) ? 'dinner' : 'snack');
  /* 代換標準：馬偕紀念醫院《食物份量代換手冊》2023 年版。per 是 1 份的重量。
     水果是可食重（去皮去籽），蔬菜是可食生重；pc 是生活單位，由手冊寫的「幾顆、幾張、幾湯匙」換算。
     id 不能改：紀錄和組合餐用 id 對回食材。手冊沒有的舊項目標 hidden，舊資料照常可用，但清單和搜尋不再出現。 */
  const pcOf = (name, g) => ({ pc: { name, g } });
  const foodsOf = (cat, lv, note) => (rows) => rows.map(([id, name, per, extra]) => ({ id, name, unit: 'g', per, cat, ...(lv ? { lv } : {}), ...(note ? { note } : {}), ...extra }));
  const FOODS = [
    ...foodsOf('grain')([
      ['rice', '飯', 50, { ...pcOf('碗', 200) }], ['dumpwrap', '餃子皮', 30, pcOf('張', 10)], ['wontonwrap', '餛飩皮', 30, pcOf('張', 3)],
      ['eggcrepe', '蛋餅皮', 35, pcOf('張', 70)], ['mantou', '饅頭', 30], ['soda', '蘇打餅乾', 20], ['toast', '吐司', 30], ['bun', '漢堡麵包', 25],
      ['taro', '芋頭（丁）', 66], ['pumpkin', '南瓜', 85], ['potato', '馬鈴薯', 90], ['sweetpotato', '地瓜', 55], ['cornkernel', '玉米粒', 55],
      ['yam', '山藥', 83], ['barley', '洋薏仁', 20], ['redbean', '紅豆', 20], ['lotusseed', '蓮子', 25], ['glassnoodle', '冬粉', 15],
      ['yangchun', '陽春麵', 20], ['pasta', '義大利麵', 20], ['guanmiao', '關廟麵', 20], ['oilnoodle', '油麵', 45], ['udon', '烏龍麵', 50],
      ['misua', '白麵線', 25], ['ricenoodle', '米粉', 20], ['tapioca', '粉圓', 15], ['lotuspowder', '蓮藕粉', 15], ['kwayteow', '粄條', 75],
      ['lotusroot', '蓮藕', 89], ['waterchestnut', '菱角', 60, pcOf('粒', 7.5)], ['hefen', '河粉皮', 50, pcOf('張', 100)], ['chestnut', '栗子（乾）', 20],
      ['corn', '玉米', 85, pcOf('根', 128)], ['coix', '薏仁', 20], ['flour', '中筋麵粉', 20], ['niangao', '寧波年糕', 30],
      ['oats', '燕麥片', 20, { hidden: true }],
    ]),
    ...foodsOf('protein', 'low')([
      ['whitebait', '吻仔魚', 30], ['fish', '一般魚類', 35], ['shrimp', '蝦仁', 50], ['clam', '文蛤', 160], ['squid', '花枝', 60],
      ['porkloin', '豬大里肌', 35], ['chicken', '去皮雞胸肉', 30], ['chickenleg', '去皮雞腿肉', 40], ['tofustrip', '白干絲', 40],
      ['douchang', '豆腸', 35], ['soymilk', '豆漿（無糖）', 190], ['tofuskin', '白豆包', 30, pcOf('片', 60)], ['kaofu', '烤麩', 35],
      ['gluten', '麵腸', 35], ['glutenball', '麵丸', 40],
    ]),
    ...foodsOf('protein', 'mid')([
      ['porkham', '豬後腿肉（片）', 35], ['mince', '豬後腿絞肉', 35], ['egg', '雞蛋', 55, pcOf('顆', 55)], ['tofu', '傳統豆腐', 80, pcOf('塊', 80)],
      ['dougan', '五香豆干', 35], ['softtofu', '嫩豆腐', 140, pcOf('盒', 280)], ['beefslice', '火鍋牛肉片', 35], ['rousong', '豬肉鬆', 20],
      ['sujie', '素雞', 40], ['salmon', '鮭魚', 35, { hidden: true }],
    ]),
    ...foodsOf('protein', 'high')([['rousu', '豬肉酥', 20], ['saury', '秋刀魚', 35], ['lanhua', '蘭花干', 30], ['baiye', '百頁豆腐', 70]]),
    ...foodsOf('veg', '', '可食生重')([
      ['greens', '葉菜類'], ['kelp', '海帶結'], ['woodear', '木耳'], ['bokchoy', '青江菜'], ['radish', '蘿蔔'], ['bellpepper', '甜椒'],
      ['cucumber', '小黃瓜'], ['cabbage', '高麗菜'], ['greenbean', '四季豆'], ['carrot', '紅蘿蔔'], ['rapeseed', '油菜'], ['babycorn', '玉米筍'],
      ['eggplant', '茄子'], ['tomato', '牛番茄'], ['celery', '西洋芹'], ['napa', '小白菜'], ['kingoyster', '杏鮑菇'], ['shiitake', '生鮮香菇'],
      ['alettuce', 'A 仔菜'], ['gynura', '紅鳳菜'], ['chive', '韭菜'], ['chcelery', '芹菜'], ['enoki', '金針菇'], ['spleaf', '地瓜葉'],
      ['wamaranth', '白莧菜'], ['gourd', '扁蒲'], ['loofah', '絲瓜'], ['sprout', '綠豆芽'], ['onion', '洋蔥'], ['waterspinach', '空心菜'],
      ['greenpepper', '青椒'], ['okra', '黃秋葵'], ['bittermelon', '苦瓜'], ['bigtomato', '大番茄'], ['wildrice', '筊白筍'],
      ['bamboo', '烏殼綠竹筍'], ['alfalfa', '苜蓿芽'], ['mushroom', '洋菇'], ['asparagus', '蘆筍'], ['gbamboo', '綠竹筍'],
      ['broccoli', '青花菜'], ['crowndaisy', '茼蒿'], ['yzucchini', '黃櫛瓜'], ['zucchini', '綠櫛瓜'], ['ramaranth', '紅莧菜'], ['spinach', '菠菜'],
    ].map(([id, name]) => [id, name, 100])),
    ...foodsOf('fruit', '', '可食重')([
      ['apple', '蘋果', 130, pcOf('小顆', 130)], ['waxapple', '蓮霧', 165], ['mango', '芒果', 150], ['minimelon', '小玉西瓜', 170],
      ['pineapple', '鳳梨', 110], ['orange', '柳丁', 120], ['lychee', '荔枝', 100], ['bajiao', '芭蕉', 45], ['guava', '芭樂', 160],
      ['banana', '香蕉', 70, pcOf('大根', 140)], ['dragonfruit', '火龍果', 120], ['cherrytomato', '小番茄', 220, pcOf('個', 10)],
      ['blueberry', '藍莓', 75], ['ponkan', '椪柑', 150, pcOf('個', 150)], ['pear', '西洋梨', 105, pcOf('個', 105)], ['plum', '加州李', 120, pcOf('小個', 120)],
      ['persimmon', '紅柿', 100, pcOf('個', 133)], ['grape', '葡萄（紅地球）', 85], ['nashi', '水梨', 145, pcOf('個', 193)], ['cherry', '櫻桃', 80, pcOf('個', 9)],
      ['durian', '榴槤', 45], ['watermelon', '紅西瓜', 180, pcOf('片', 180)], ['sugarapple', '釋迦', 60, pcOf('個', 120)], ['jujube', '棗子', 130, pcOf('個', 65)],
      ['wendan', '文旦', 180], ['pomelo', '白柚', 155], ['longan', '龍眼', 90, pcOf('個', 7)], ['grapefruit', '西施柚', 150],
      ['papaya', '木瓜', 150, pcOf('個', 450)], ['passion', '百香果', 140, pcOf('個', 70)], ['peach', '玫瑰桃', 145, pcOf('個', 145)],
      ['kiwi', '奇異果', 105, pcOf('個', 70)], ['strawberry', '草莓', 160, pcOf('小個', 10)], ['honeydew', '哈密瓜', 150], ['cantaloupe', '美濃瓜', 165, pcOf('個', 248)],
    ]),
    ...foodsOf('dairy', 'full')([
      ['milk', '全脂牛奶', 240, { unit: 'ml', ...pcOf('杯', 240) }], ['milkpowder', '全脂奶粉', 30, pcOf('湯匙', 7.5)],
      ['cheeseslice', '起司片', 45, pcOf('片', 22.5)], ['cheese', '起司絲', 35],
    ]),
    ...foodsOf('dairy', 'low')([
      ['lowmilk', '低脂牛奶', 240, { unit: 'ml', ...pcOf('杯', 240) }], ['lowpowder', '低脂奶粉', 25, pcOf('湯匙', 8.3)],
      ['yogurt', '無糖優格', 210, { unit: 'ml' }], ['drinkyogurt', '無糖優酪乳', 240, { unit: 'ml', ...pcOf('杯', 240) }],
    ]),
    ...foodsOf('fat')([
      ['oil', '一般油類', 5, pcOf('茶匙', 5)], ['mayo', '沙拉醬', 10, pcOf('茶匙', 5)], ['peanutbutter', '花生醬', 9, pcOf('茶匙', 9)],
      ['shacha', '沙茶醬', 7, pcOf('湯匙', 14)], ['lard', '豬油', 7, pcOf('茶匙', 7)], ['butter', '奶油', 6], ['avocado', '酪梨', 40, pcOf('湯匙', 20)],
      ['bacon', '培根', 15, pcOf('片', 15)], ['peanutpowder', '花生粉', 13, pcOf('湯匙', 13)], ['peanut', '花生仁', 13, pcOf('粒', 1.1)],
      ['almond', '杏仁果', 7, pcOf('粒', 1.2)], ['cashew', '腰果', 10, pcOf('粒', 2.2)], ['walnut', '核桃仁', 7, pcOf('粒', 3.5)],
      ['pistachio', '開心果', 10, pcOf('粒', 0.7)], ['whiteseed', '白瓜子', 10], ['melonseed', '原味瓜子（去殼）', 13], ['sunflower', '葵瓜子', 10],
    ]),
  ];
  const FOOD_LIST = FOODS.filter((f) => !f.hidden); // 清單、搜尋、組合餐挑選用
  const FOOD_SOURCE = '馬偕紀念醫院《食物份量代換手冊》2023 年版';
  /* 每份熱量：同上馬偕手冊的速查目錄（與國健署代換表相同）。豆魚蛋肉、乳品依脂肪等級不同，沒指定時用中脂、全脂。
     熱量只是估算，主畫面仍以份數為主；開關在「個人 → 顯示估算熱量」。 */
  const KCAL = { grain: 70, protein: 75, veg: 25, fruit: 60, dairy: 150, fat: 45 };
  const FAT_LV = {
    protein: [{ id: 'low', name: '低脂', kcal: 55, hint: '雞胸、魚、蝦、無糖豆漿' }, { id: 'mid', name: '中脂', kcal: 75, hint: '雞蛋、豆腐、豆干、豬後腿肉' }, { id: 'high', name: '高脂', kcal: 120, hint: '秋刀魚、肉酥、百頁豆腐' }],
    dairy: [{ id: 'full', name: '全脂', kcal: 150, hint: '全脂奶、起司片' }, { id: 'low', name: '低脂', kcal: 120, hint: '低脂奶、無糖優格' }, { id: 'skim', name: '脫脂', kcal: 80, hint: '脫脂奶' }],
  };
  const DEFAULT_LV = { protein: 'mid', dairy: 'full' };
  const lvOf = (cat, lv) => FAT_LV[cat]?.find((x) => x.id === (lv || DEFAULT_LV[cat]));
  const catKcal = (cat, lv) => lvOf(cat, lv)?.kcal ?? KCAL[cat];
  // 一筆紀錄的熱量：有營養標示的商品存了 k（標示熱量），其他用份數 × 每份熱量
  const logKcal = (l) => (l.k != null ? l.k : l.s * catKcal(l.cat, l.lv));
  const SEED_PRODUCTS = [
    { id: 'p-chicken', name: '超商舒肥雞胸（示範）', unit: '包', ex: { protein: 3 } },
    { id: 'p-teaegg', name: '茶葉蛋（示範）', unit: '顆', ex: { protein: 1 } },
    { id: 'p-bento', name: '雞腿便當（示範）', unit: '個', ex: { grain: 4, protein: 3, veg: 1, fat: 2 } },
  ];
  const SEED_TARGETS = { grain: 8, protein: 16, veg: 4, fruit: 2, dairy: 1, fat: 3 };
  // 營養師依行程開的日程：每一餐各類幾份（示範數字）
  const SEED_PLANS = [
    { id: 'work', name: '上班日', meals: { breakfast: { grain: 2, protein: 4, dairy: 1 }, lunch: { grain: 3, protein: 5, veg: 2, fat: 1.5 }, dinner: { grain: 3, protein: 5, veg: 2, fat: 1.5 }, snack: { fruit: 2, protein: 2 } } },
    { id: 'train', name: '訓練日', order: ['breakfast', 'lunch', 'pre', 'post', 'dinner'], meals: { breakfast: { grain: 3, protein: 4, dairy: 1 }, lunch: { grain: 3, protein: 5, veg: 2, fat: 1.5 }, pre: { grain: 1, fruit: 1 }, post: { grain: 1, protein: 4, fruit: 1, dairy: 1 }, dinner: { grain: 2, protein: 5, veg: 2, fat: 1.5 } } },
    { id: 'rest', name: '休假日', meals: { breakfast: { grain: 2, protein: 4, dairy: 1 }, lunch: { grain: 2, protein: 5, veg: 2, fat: 1.5 }, dinner: { grain: 3, protein: 5, veg: 2, fat: 1.5 }, snack: { fruit: 2 } } },
  ];
  const SEED_WEEK = ['rest', 'work', 'train', 'work', 'train', 'work', 'rest']; // index = getDay(), 0 是星期日
  const WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  const SEED_SLOTS = { ...DEFAULT_SLOTS, pre: { name: '訓練前', icon: 'snack' }, post: { name: '訓練後', icon: 'snack' } };
  // 組合餐：一道菜由幾樣食材組成，記一次就依食材加總各類份數（示範）
  const SEED_RECIPES = [
    { id: 'r-bento', name: '自備雞胸便當（示範）', items: [{ kind: 'food', id: 'rice', amount: 160 }, { kind: 'food', id: 'chicken', amount: 120 }, { kind: 'food', id: 'greens', amount: 200 }, { kind: 'food', id: 'oil', amount: 10 }] },
    { id: 'r-oats', name: '燕麥牛奶（示範）', items: [{ kind: 'food', id: 'oats', amount: 40 }, { kind: 'food', id: 'milk', amount: 240 }, { kind: 'food', id: 'banana', amount: 70 }] },
  ];
  // demo: 還是示範份數，使用者編輯儲存過才拿掉，畫面上會標「示範」
  const clonePlans = () => JSON.parse(JSON.stringify(SEED_PLANS)).map((p) => ({ order: [...DEFAULT_ORDER], ...p, demo: true }));

  const KEY = 'fitplanner-design-v1';
  const THEME_KEY = 'fitplanner-ont-theme';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Math.random().toString(36).slice(2, 10);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  // 一天從 state.dayStart 點開始算：凌晨 2 點吃的宵夜，dayStart 設 3 就記在前一天
  const today = () => iso(new Date(Date.now() - (state?.dayStart || 0) * 3600e3));
  const half = (n) => Math.round(n * 2) / 2;
  const fmt = (n) => half(n).toString();
  const parse = (s) => new Date(s + 'T00:00:00');
  const longDate = (s) => { const d = parse(s); return `${d.getMonth() + 1} 月 ${d.getDate()} 日，星期${'日一二三四五六'[d.getDay()]}`; };
  const icon = (name, size = 24) => `<svg width="${size}" height="${size}" aria-hidden="true"><use href="#i-${name}"/></svg>`;

  const seed = () => ({
    targets: { ...SEED_TARGETS },
    products: SEED_PRODUCTS.map((p) => ({ ...p, ex: { ...p.ex } })),
    split: 'standard',
    plans: clonePlans(),
    slots: JSON.parse(JSON.stringify(SEED_SLOTS)),
    week: [...SEED_WEEK],
    dayPlan: {},
    onboarded: false,
    logs: [], // 新使用者第一天從 0 份開始，不放示範紀錄
  });
  // fill in fields added after the data was first saved (also runs on imported backups)
  // 每日指標的內建項目，預設關閉，在「個人」打開（說明見下方 daily metrics）
  const SEED_METRICS = [
    { id: 'steps', name: '步數', unit: '步', kind: 'int', dir: 'up', goal: 8000, on: false, home: true, builtin: true },
    { id: 'active', name: '每日動態消耗', unit: 'kcal', kind: 'int', dir: 'up', on: false, home: true, builtin: true, help: '填手錶整天的動態或活動卡路里（Apple 叫動態能量，Garmin 叫活動卡路里），不要填含基礎代謝的總消耗。這個數字已經包含當天的運動，只是記錄，不會加回份數。' },
    { id: 'sleep', name: '睡眠', unit: '', kind: 'time', dir: 'range', lo: 420, hi: 540, on: false, home: true, builtin: true, quality: true, score: true, clock: true, help: '記在醒來的那一天，例如週一晚上睡到週二早上，記在週二。' },
    { id: 'rhr', name: '靜止心率', unit: 'bpm', kind: 'int', dir: 'down', on: false, home: false, builtin: true },
    { id: 'hrv', name: '心率變異 HRV', unit: 'ms', kind: 'int', dir: 'up', on: false, home: false, builtin: true },
    { id: 'energy', name: '身體能量', unit: '分', kind: 'int', dir: 'up', on: false, home: false, builtin: true, help: '各品牌名稱不同，例如 Garmin 叫身體能量指數，可以改成你手錶的名稱。' },
  ];
  const migrate = (s) => {
    s.logs ||= [];
    s.products ||= SEED_PRODUCTS.map((p) => ({ ...p, ex: { ...p.ex } }));
    s.targets ||= { ...SEED_TARGETS };
    if (!s.plans?.length) s.plans = clonePlans();
    s.slots ||= JSON.parse(JSON.stringify(SEED_SLOTS));
    Object.entries(DEFAULT_SLOTS).forEach(([id, v]) => { s.slots[id] ||= { ...v }; });
    s.plans.forEach((p) => { if (!Array.isArray(p.order)) p.order = [...DEFAULT_ORDER]; p.meals ||= {}; });
    s.week ||= [...SEED_WEEK];
    s.dayPlan ||= {};
    s.notes ||= {}; // "date|meal" 或 "date|day" → { text, photos: [照片編號，圖片在 IndexedDB] }
    s.water ||= {}; // date → ml
    s.waterGoal ??= 2000;
    s.weights ||= []; // [{ date, kg }]，一天一筆
    s.metrics ||= SEED_METRICS.map((m) => ({ ...m })); // 每日指標的定義
    s.metricVals ||= {}; // "date|metricId" → { v, q?, s? }；時間類存分鐘，s 是手錶的睡眠分數 0–100
    // 之後新增的內建指標補進舊資料，放在它在內建清單裡的前一項後面
    SEED_METRICS.forEach((seed, i) => {
      if (s.metrics.some((m) => m.id === seed.id)) return;
      const after = s.metrics.findIndex((m) => m.id === SEED_METRICS[i - 1]?.id);
      s.metrics.splice(after + 1, 0, { ...seed });
    });
    s.metrics.forEach((m) => { if (m.id === 'sleep' && m.builtin) { m.score ??= true; m.clock ??= true; } }); // clock: 填上床、起床時間，自動算時長
    s.workouts ||= []; // [{ id, date, type, min, kcal, src: 'watch' | 'met', level }]，kcal 是活動消耗（不含基礎代謝）
    s.body ||= { height: null, target: null };
    s.recipes ||= JSON.parse(JSON.stringify(SEED_RECIPES));
    s.dayStart ??= 0; // 幾點以前算前一天
    s.sort ||= 'added';
    s.mealView ||= 'list'; // 每餐的品項：清單（預設）或卡片
    s.showKcal ??= false; // 顯示估算熱量，預設關閉：主畫面以份數為主
    s.onboarded ??= true; // 舊資料視為已經用過
    return s;
  };
  let state;
  try { state = JSON.parse(localStorage.getItem(KEY)) || seed(); } catch { state = seed(); }
  migrate(state);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; } };

  /* ---------- photos ----------
     縮到長邊 960px 的 JPEG，圖片本身存在 IndexedDB，state 裡只記照片編號（ph-…）。
     舊版把照片轉成文字（data URL）存在 localStorage，啟動時自動搬過來。
     重新繪製一次會去掉 EXIF（拍攝地點等）；備份檔匯入的照片也會重新繪製，不是圖片的一律丟掉。 */
  const MAX_PHOTOS = 4, PHOTO_EDGE = 960;
  const DATA_IMG = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
  const NOTE_KEY = /^\d{4}-\d{2}-\d{2}\|[A-Za-z0-9_-]{1,40}$/;
  const shrinkPhoto = async (src) => { // File 或 Blob → JPEG Blob
    const bmp = await createImageBitmap(src);
    const k = Math.min(1, PHOTO_EDGE / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close?.();
    return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('encode'))), 'image/jpeg', 0.78));
  };
  const photoDB = (() => {
    let opening;
    const open = () => (opening ||= new Promise((res, rej) => {
      const r = indexedDB.open('fitplanner-photos', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('photos');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
      setTimeout(() => rej(new Error('timeout')), 4000);
    }));
    const tx = async (mode, fn) => {
      const db = await open();
      return new Promise((res, rej) => {
        const t = db.transaction('photos', mode), out = fn(t.objectStore('photos'));
        t.oncomplete = () => res(out);
        t.onerror = t.onabort = () => rej(t.error);
      });
    };
    return {
      put: (id, blob) => tx('readwrite', (st) => { st.put(blob, id); }),
      del: (ids) => tx('readwrite', (st) => { ids.forEach((id) => st.delete(id)); }),
      all: () => tx('readonly', (st) => {
        const out = new Map();
        st.openCursor().onsuccess = (e) => { const c = e.target.result; if (c) { out.set(c.key, c.value); c.continue(); } };
        return out;
      }),
    };
  })();
  let idbOK = false;
  const photoURLs = new Map(); // 照片編號 → blob: 網址（App 自己產生的）
  // 畫面上用的網址：IndexedDB 的照片，或（瀏覽器不支援 IndexedDB 時）驗證過的 data URL；其他一律不顯示
  const photoSrc = (p) => photoURLs.get(p) || (typeof p === 'string' && DATA_IMG.test(p) ? p : '');
  const blobToData = (b) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(b); });
  const dataToBlob = (s) => {
    const [head, b64] = s.split(','), bin = atob(b64), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new Blob([u], { type: head.slice(5, head.indexOf(';')) });
  };
  const askPersist = () => { navigator.storage?.persist?.().catch(() => {}); };
  // 新照片：存進 IndexedDB 回傳編號；不支援 IndexedDB 就退回 data URL
  const keepPhoto = async (blob) => {
    if (!idbOK) return blobToData(blob);
    const id = `ph-${uid()}${uid()}`;
    await photoDB.put(id, blob);
    photoURLs.set(id, URL.createObjectURL(blob));
    askPersist();
    return id;
  };
  // 只留格式正確的備註：鍵是「日期|餐次」，內容只有 text 與 photos
  const cleanNotes = (s) => {
    const src = s.notes && typeof s.notes === 'object' && !Array.isArray(s.notes) ? s.notes : {};
    s.notes = Object.fromEntries(Object.entries(src)
      .filter(([k, n]) => NOTE_KEY.test(k) && n && typeof n === 'object')
      .map(([k, n]) => [k, { text: typeof n.text === 'string' ? n.text.slice(0, 500) : '', photos: Array.isArray(n.photos) ? n.photos.slice(0, MAX_PHOTOS) : [] }]));
  };
  // 把資料裡的照片都換成 IndexedDB 的編號：data URL 驗證後重新繪製再存，不合格或找不到的丟掉
  const storePhotos = async (s) => {
    cleanNotes(s);
    let dropped = 0;
    for (const n of Object.values(s.notes)) {
      const out = [];
      for (const p of n.photos) {
        if (photoURLs.has(p)) { out.push(p); continue; }
        if (typeof p !== 'string' || !DATA_IMG.test(p)) { dropped++; continue; }
        if (!idbOK) { out.push(p); continue; }
        try { out.push(await keepPhoto(await shrinkPhoto(dataToBlob(p)))); } catch { dropped++; }
      }
      n.photos = out;
    }
    return dropped;
  };
  // 啟動時：載入照片、搬舊照片、清掉沒有任何備註用到的照片（取消編輯留下的）
  const loadPhotos = async () => {
    try {
      const all = await photoDB.all();
      all.forEach((b, id) => photoURLs.set(id, URL.createObjectURL(b)));
      idbOK = true;
    } catch { idbOK = false; return; }
    const needs = Object.values(state.notes || {}).some((n) => n?.photos?.some((p) => !photoURLs.has(p)));
    if (needs) { await storePhotos(state); save(); }
    const used = new Set(Object.values(state.notes).flatMap((n) => n.photos || []));
    const stale = [...photoURLs.keys()].filter((id) => !used.has(id));
    stale.forEach((id) => { URL.revokeObjectURL(photoURLs.get(id)); photoURLs.delete(id); });
    if (stale.length) await photoDB.del(stale).catch(() => {});
    if (photoURLs.size) askPersist();
  };
  const noteOf = (key) => state.notes[key];

  const ui = { diaryDate: today(), calMonth: today().slice(0, 7), addTab: 'foods', query: '', undo: null };

  /* ---------- sums ---------- */
  const eaten = (date) => {
    const t = Object.fromEntries(CATS.map((c) => [c.id, 0]));
    state.logs.filter((l) => l.date === date).forEach((l) => { t[l.cat] += l.s; });
    return t;
  };
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  const planById = (id) => state.plans.find((p) => p.id === id);
  const weekPlanId = (date) => state.week[parse(date).getDay()];
  const planFor = (date) => planById(state.dayPlan[date]) || planById(weekPlanId(date)) || state.plans[0];
  const slot = (id) => ({ id, ...(state.slots[id] || { name: '其他', icon: 'snack' }) });
  const slotName = (id) => slot(id).name;
  const hasSlot = (id) => !!(id && state.slots[id]);
  const planSlots = (p) => p.order.filter(hasSlot).map(slot);
  // 當天的餐次 = 日程的餐次，加上紀錄或備註裡用到、但日程已經拿掉的餐次（資料不會被藏起來）
  const slotsFor = (date) => {
    const ids = [...planFor(date).order.filter(hasSlot)];
    state.logs.forEach((l) => { if (l.date === date && !ids.includes(l.meal)) ids.push(l.meal); });
    Object.keys(state.notes).forEach((k) => { const [d, m] = k.split('|'); if (d === date && m !== 'day' && !ids.includes(m)) ids.push(m); });
    return ids.map(slot);
  };
  const planCat = (p, cat) => p.order.reduce((a, m) => a + (p.meals[m]?.[cat] || 0), 0);
  const planMeal = (p, meal) => (p.order.includes(meal) ? sum(p.meals[meal] || {}) : 0);
  const planTotal = (p) => p.order.reduce((a, m) => a + planMeal(p, m), 0);
  const dayTargets = (date) => { const p = planFor(date); return Object.fromEntries(CATS.map((c) => [c.id, planCat(p, c.id)])); };
  const dailyTotal = (date) => planTotal(planFor(date));
  const mealTarget = (date, meal) => planMeal(planFor(date), meal);
  const mealCats = (p, meal) => CATS.filter((c) => p.meals[meal]?.[c.id]).map((c) => `${c.short} ${fmt(p.meals[meal][c.id])}`).join('，') || '沒有安排';
  const planTitle = (p) => `${esc(p.name)}${p.demo ? ' <span class="badge">示範</span>' : ''}`;
  const planSummary = (p) => `每日 ${fmt(planTotal(p))} 份，` + planSlots(p).map((m) => `${m.name} ${fmt(planMeal(p, m.id))}`).join('，');
  // 今天每一類還剩幾份：新增食物時一直看得到（驗收條件「剩餘份數隨時可見」）
  const remainOf = (date) => { const tg = dayTargets(date), e = eaten(date); return Object.fromEntries(CATS.map((c) => [c.id, tg[c.id] - e[c.id]])); };
  const leftText = (n) => (n >= 0 ? `剩 ${fmt(n)}` : `超 ${fmt(-n)}`);
  const remainLine = (date) => {
    const r = remainOf(date);
    return `<div class="remain"><span class="remain__lab">${date === today() ? '今天' : shortDate(date)}還可吃</span>
      <ul class="remain__list">${CATS.map((c) => `<li data-cat="${c.id}" ${r[c.id] < 0 ? 'data-over' : ''}><span>${c.short.slice(0, 2)}</span><b>${r[c.id] < 0 ? `超${fmt(-r[c.id])}` : fmt(r[c.id])}</b></li>`).join('')}</ul></div>`;
  };
  const mealEaten = (date, meal) => state.logs.filter((l) => l.date === date && l.meal === meal).reduce((a, l) => a + l.s, 0);

  /* ---------- body: weight, water ---------- */
  const sortedWeights = () => [...state.weights].sort((a, b) => a.date.localeCompare(b.date));
  const latestWeight = () => sortedWeights().at(-1);
  const weightOn = (date) => state.weights.find((w) => w.date === date);
  const bmiOf = (kg) => (state.body.height ? Math.round((kg / (state.body.height / 100) ** 2) * 10) / 10 : null);
  const waterOn = (date) => state.water[date] || 0;

  /* ---------- workouts ----------
     有手錶就填手錶的「活動卡路里」（不是總卡路里）；沒有手錶才用 MET 估算。
     MET 取自 2024 成人身體活動綱要（Compendium）的常見項目，示範用，待營養師或教練確認。
     估算的活動消耗 = (MET − 1) × 體重 kg × 小時，扣掉 1 MET 是靜止時本來就會燒的部分，才能和手錶的活動卡路里比。
     運動只記錄，不加回當天的份數目標：訓練日的份數由營養師排在日程裡。 */
  const WORKOUTS = [
    { id: 'lift', name: '重量訓練', met: [3.5, 5, 6] },
    { id: 'run', name: '跑步', met: [8, 9.8, 11.8], hint: ['時速 8 公里', '時速 10 公里', '時速 12 公里'] },
    { id: 'walk', name: '快走', met: [3.5, 4.3, 5], hint: ['時速 4.5 公里', '時速 5.5 公里', '時速 6.5 公里'] },
    { id: 'bike', name: '騎腳踏車', met: [4, 6.8, 10], hint: ['通勤', '時速 20 公里', '時速 25 公里以上'] },
    { id: 'swim', name: '游泳', met: [5.8, 8.3, 9.8] },
    { id: 'ball', name: '球類', met: [4.5, 6.5, 8] },
    { id: 'hiit', name: '間歇、有氧課', met: [5, 7, 8.5] },
    { id: 'yoga', name: '瑜伽、伸展', met: [2.5, 3, 4] },
    { id: 'other', name: '其他', met: [3, 5, 7] },
  ];
  const LEVELS = ['輕鬆', '中等', '吃力'];
  const workoutType = (id) => WORKOUTS.find((w) => w.id === id) || WORKOUTS.at(-1);
  const metKcal = (type, level, min, kg) => Math.round((workoutType(type).met[level] - 1) * kg * (min / 60));
  const workoutsOn = (date) => state.workouts.filter((w) => w.date === date);
  const burnedOn = (date) => workoutsOn(date).reduce((a, w) => a + w.kcal, 0);
  /* ---------- daily metrics ----------
     睡眠、步數這類手錶數值。只記錄、看趨勢，不換算熱量也不影響份數：
     手錶的整天活動卡路里已經含走路，步數再換成熱量會和運動紀錄重複算。
     dir: up 越多越好、down 越少越好、range 落在 lo–hi 之間。kind: int、dec、time（存分鐘）。 */
  const MAX_HOME_METRICS = 4;
  const METRIC_KINDS = { int: '整數', dec: '小數', time: '時長（小時、分鐘）' };
  const METRIC_DIRS = { up: '越多越好', down: '越少越好', range: '落在範圍內' };
  const QUALITY = ['差', '普通', '好'];
  const metricDef = (id) => state.metrics.find((m) => m.id === id);
  const metricOn = (date, id) => state.metricVals[`${date}|${id}`];
  const activeMetrics = () => state.metrics.filter((m) => m.on);
  const homeMetrics = () => activeMetrics().filter((m) => m.home).slice(0, MAX_HOME_METRICS);
  // 時長一律寫成「7 小時 20 分」，不用 7:20，免得看成時鐘時間。CSV 才用 h:mm 方便試算表計算
  const hm = (min) => `${Math.floor(min / 60)}:${String(Math.round(min % 60)).padStart(2, '0')}`;
  const dur = (min) => { const h = Math.floor(Math.round(min) / 60), mm = Math.round(min) % 60; return h && mm ? `${h} 小時 ${mm} 分` : h ? `${h} 小時` : `${mm} 分`; };
  const hours = (min) => String(Math.round((min / 60) * 10) / 10); // 目標和軸線用小時，例如 7.5
  const fmtMetric = (m, v) => (v == null ? '－' : m.kind === 'time' ? dur(v) : m.kind === 'int' ? Math.round(v).toLocaleString('zh-TW') : String(Math.round(v * 10) / 10));
  // 卡片上的大數字：時長把「小時」「分」縮小
  const metricBig = (m, v) => {
    if (v == null) return '－';
    if (m.kind !== 'time') return `${fmtMetric(m, v)}${m.unit ? `<small> ${esc(m.unit)}</small>` : ''}`;
    const h = Math.floor(Math.round(v) / 60), mm = Math.round(v) % 60;
    return `${h}<small> 小時 </small>${mm ? `${mm}<small> 分</small>` : ''}`;
  };
  const metricGoalText = (m) => {
    const t = m.kind === 'time', u = t ? ' 小時' : m.unit ? ' ' + m.unit : '';
    const f = (v) => (t ? hours(v) : fmtMetric(m, v));
    if (m.dir === 'range' && m.lo != null && m.hi != null) return `目標 ${f(m.lo)}–${f(m.hi)}${u}`;
    if (m.goal != null && m.dir !== 'range') return `目標 ${m.dir === 'down' ? '低於 ' : ''}${f(m.goal)}${u}${m.dir === 'up' ? ' 以上' : ''}`;
    return '';
  };
  const metricMet = (m, v) => {
    if (v == null) return null;
    if (m.dir === 'range') return m.lo != null && m.hi != null ? v >= m.lo && v <= m.hi : null;
    if (m.goal == null) return null;
    return m.dir === 'down' ? v <= m.goal : v >= m.goal;
  };
  // 上床到起床的分鐘數；起床比上床早就是跨過午夜。超過 16 小時多半是上午下午填反
  const toMin = (t) => { const [h, mm] = t.split(':').map(Number); return h * 60 + mm; };
  // 把使用者打的字整理成 HH:MM：7 → 07:00、730 → 07:30、2330 → 23:30；不合法回傳 null
  const normTime = (s) => {
    s = String(s || '').trim();
    if (!s) return null;
    let h, mm;
    if (s.includes(':')) [h, mm] = s.split(':');
    else { const d = s.replace(/\D/g, ''); if (!d || d.length > 4) return null; [h, mm] = d.length <= 2 ? [d, '0'] : [d.slice(0, -2), d.slice(-2)]; }
    h = Number(h); mm = Number(mm || 0);
    if (!Number.isInteger(h) || !Number.isInteger(mm) || h < 0 || h > 23 || mm < 0 || mm > 59) return null;
    return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  };
  const sleepSpan = (bedRaw, wakeRaw) => {
    const bed = normTime(bedRaw), wake = normTime(wakeRaw);
    if (!bed || !wake) return { min: null };
    let min = toMin(wake) - toMin(bed);
    if (min <= 0) min += 24 * 60;
    if (min > 16 * 60) return { min, bad: `算出來是 ${dur(min)}，請檢查上午、下午有沒有選錯。` };
    return { min };
  };
  const syncSleep = (form) => {
    const out = form.querySelector('[data-sleep-out]');
    if (!out) return;
    const r = sleepSpan(form.bed.value, form.wake.value);
    out.innerHTML = r.min == null ? '<span>填上床和起床時間，會自動算出睡多久</span>'
      : `<span>${toMin(normTime(form.wake.value)) <= toMin(normTime(form.bed.value)) ? '跨夜，' : ''}睡了</span><strong>${dur(r.min)}</strong>`;
    out.classList.toggle('calc--warn', !!r.bad);
  };
  // 睡眠分數和品質，例如「分數 82，品質好」
  const extraText = (o) => [o.s != null ? `分數 ${o.s}` : '', o.q != null ? `品質${QUALITY[o.q]}` : ''].filter(Boolean).join('，');
  const metricSeries = (id) => Object.entries(state.metricVals)
    .filter(([k]) => k.endsWith(`|${id}`)).map(([k, o]) => ({ date: k.split('|')[0], v: o.v }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const BIG_DAY = 300; // 活動消耗超過這個數，提醒換成訓練用的日程
  const isTrainingPlan = (p) => p.order.some((id) => /訓練|運動/.test(slotName(id))) || /訓練|運動/.test(p.name);
  const trainingNudge = (date) => {
    const plan = planFor(date);
    if (burnedOn(date) < BIG_DAY || isTrainingPlan(plan)) return null;
    return state.plans.find(isTrainingPlan) || null;
  };

  /* ---------- accent colour ---------- */
  const ACCENT_KEY = 'fitplanner-ont-accent';
  const ACCENTS = [
    { id: 'green', name: '綠', hue: 150 }, { id: 'teal', name: '青', hue: 195 }, { id: 'blue', name: '藍', hue: 255 },
    { id: 'orange', name: '橙', hue: 55 }, { id: 'rose', name: '玫瑰', hue: 10 },
  ];
  const currentAccent = () => { try { return localStorage.getItem(ACCENT_KEY) || 'green'; } catch { return 'green'; } };

  /* ---------- export / import ---------- */
  const download = (name, text, type) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  const exportJson = async () => {
    // 備份檔是單一 JSON：照片從 IndexedDB 取出，轉回文字放進去，換手機也能還原
    const data = JSON.parse(JSON.stringify(state));
    const blobs = idbOK ? await photoDB.all().catch(() => new Map()) : new Map();
    for (const n of Object.values(data.notes)) {
      const out = [];
      for (const p of n.photos || []) {
        if (blobs.has(p)) out.push(await blobToData(blobs.get(p)));
        else if (DATA_IMG.test(p)) out.push(p);
      }
      n.photos = out;
    }
    download(`FitPlanner備份-${today()}.json`, JSON.stringify({ app: 'FitPlanner', format: 1, exported: new Date().toISOString(), data }, null, 1), 'application/json');
    snack('已匯出備份檔，請存到雲端硬碟或電腦', false);
  };
  const csvCell = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const exportCsv = () => {
    const head = ['日期', '日程', '餐次', '類別', '脂肪等級', '份數', '估算熱量 kcal', '內容'];
    const rows = [...state.logs].sort((a, b) => a.date.localeCompare(b.date)).map((l) => [l.date, planFor(l.date).name, slotName(l.meal), CAT[l.cat]?.name, FAT_LV[l.cat] ? (l.k != null ? '依標示' : lvOf(l.cat, l.lv).name) : '', l.s, Math.round(logKcal(l)), l.src || '']);
    // 每天一列：喝水、體重、每個有紀錄的指標（時間類寫成 時:分）、當天備註
    const mets = state.metrics.filter((m) => metricSeries(m.id).length);
    const extra = [[], ['日期', '喝水 ml', '體重 kg', ...mets.map((m) => `${m.name}${m.kind === 'time' ? ' 時:分' : m.unit ? ' ' + m.unit : ''}`), ...(mets.some((m) => m.clock) ? ['上床時間', '起床時間'] : []), ...(mets.some((m) => m.score) ? ['睡眠分數'] : []), ...(mets.some((m) => m.quality) ? ['睡眠品質'] : []), '當天備註']];
    const days = [...new Set([...Object.keys(state.water), ...state.weights.map((w) => w.date), ...Object.keys(state.metricVals).map((k) => k.split('|')[0]), ...Object.keys(state.notes).filter((k) => k.endsWith('|day')).map((k) => k.split('|')[0])])].sort();
    days.forEach((d) => extra.push([d, state.water[d] || '', weightOn(d)?.kg ?? '',
      ...mets.map((m) => { const o = metricOn(d, m.id); return o ? (m.kind === 'time' ? hm(o.v) : o.v) : ''; }),
      ...(mets.some((m) => m.clock) ? (() => { const o = mets.filter((m) => m.clock).map((m) => metricOn(d, m.id)).find((x) => x?.bed); return [o?.bed ?? '', o?.wake ?? '']; })() : []),
      ...(mets.some((m) => m.score) ? [mets.filter((m) => m.score).map((m) => metricOn(d, m.id)?.s).find((x) => x != null) ?? ''] : []),
      ...(mets.some((m) => m.quality) ? [mets.filter((m) => m.quality).map((m) => metricOn(d, m.id)?.q).filter((q) => q != null).map((q) => QUALITY[q]).join('') ] : []),
      state.notes[`${d}|day`]?.text || '']));
    const wk = [...state.workouts].sort((a, b) => a.date.localeCompare(b.date));
    if (wk.length) extra.push([], ['日期', '運動', '分鐘', '活動消耗 kcal', '來源'], ...wk.map((w) => [w.date, workoutType(w.type).name, w.min, w.kcal, w.src === 'watch' ? '手錶' : `MET 估算（${LEVELS[w.level]}）`]));
    // BOM so Excel opens the Chinese text correctly
    download(`FitPlanner紀錄-${today()}.csv`, '﻿' + [head, ...rows, ...extra].map((r) => r.map(csvCell).join(',')).join('\r\n'), 'text/csv');
    snack(`已匯出 ${rows.length} 筆紀錄`, false);
  };
  const importJson = async (file) => {
    let data;
    try { const j = JSON.parse(await file.text()); data = j.app === 'FitPlanner' ? j.data : j; } catch { return snack('這個檔案讀不出來，請選 FitPlanner 匯出的 JSON 檔', false); }
    if (!data || !Array.isArray(data.logs) || !Array.isArray(data.plans)) return snack('這不是 FitPlanner 的備份檔', false);
    const ok = await ask('從備份還原', `備份裡有 ${data.logs.length} 筆紀錄、${data.plans.length} 個日程。還原後會取代目前的資料，建議先匯出目前的備份。`, '還原');
    if (!ok) return;
    const before = state;
    let next, dropped;
    try { next = migrate(data); dropped = await storePhotos(next); } catch { return snack('備份檔的內容格式不對，沒有還原，原本的資料沒有變', false); }
    state = next;
    state.onboarded = true;
    if (!save()) { state = before; return snack('瀏覽器空間不夠，還原失敗，原本的資料沒有變', false); }
    ui.diaryDate = today(); render();
    snack(dropped ? `已從備份還原，${dropped} 張照片格式不對，沒有匯入` : '已從備份還原', false);
  };

  /* ---------- barcode scanning ----------
     用瀏覽器內建的 BarcodeDetector（Android Chrome 有，iPhone Safari 沒有）。沒有就不顯示掃描按鈕，改用手動輸入條碼。
     開相機需要 HTTPS 或 localhost。 */
  const canScan = 'BarcodeDetector' in window && !!navigator.mediaDevices?.getUserMedia;
  let scan = null;
  const stopScan = () => {
    if (!scan) return;
    clearTimeout(scan.timer);
    scan.stream?.getTracks().forEach((tr) => tr.stop());
    scan = null;
  };
  const openScanner = async (target) => {
    const dlg = $('#scanner'), msg = $('#scanner-msg'), video = $('#scanner-video');
    msg.textContent = '把條碼放進框裡';
    dlg.showModal();
    try {
      const detector = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      scan = { stream, target };
      video.srcObject = stream;
      await video.play();
      const tick = async () => {
        if (!scan) return;
        const found = (await detector.detect(video).catch(() => []))[0]?.rawValue;
        if (found && isBarcode(found)) { gotBarcode(found, target); return; }
        scan.timer = setTimeout(tick, 250);
      };
      tick();
    } catch (err) {
      msg.textContent = err?.name === 'NotAllowedError' ? '沒有相機權限。可以到瀏覽器設定打開，或直接輸入條碼數字。' : '這個瀏覽器沒辦法掃描，請直接輸入條碼數字。';
    }
  };
  const gotBarcode = (code, target) => {
    stopScan();
    $('#scanner').close();
    navigator.vibrate?.(30);
    if (target === 'product') {
      const inp = sheet.querySelector('form[data-product] [name="barcode"]');
      if (inp) { inp.value = code; inp.focus(); }
      return;
    }
    ui.query = code;
    const q = $('#q');
    if (q) q.value = code;
    $('#add-results').innerHTML = addResults();
    $('#add-results').querySelector('button')?.focus();
  };

  /* ---------- snackbar with undo ---------- */
  let snackTimer;
  const snack = (text, undoable = true) => {
    $('#snackbar-text').textContent = text;
    $('[data-undo]').hidden = !undoable;
    $('#snackbar').hidden = false;
    clearTimeout(snackTimer);
    snackTimer = setTimeout(() => { $('#snackbar').hidden = true; ui.undo = null; }, 5000);
  };
  const checkpoint = () => { ui.undo = JSON.stringify(state.logs); };

  /* ---------- rings ---------- */
  const R = 82, C = 2 * Math.PI * R, ARC = C * 0.75;
  const bigRing = (p) => `<svg viewBox="0 0 180 180" aria-hidden="true">
      <circle class="ring__track" cx="90" cy="90" r="${R}" stroke-dasharray="${ARC} ${C}" transform="rotate(135 90 90)"/>
      <circle class="ring__bar" cx="90" cy="90" r="${R}" stroke-dasharray="${ARC} ${C}" stroke-dashoffset="${ARC * (1 - Math.min(p, 1))}" transform="rotate(135 90 90)"/>
    </svg>`;
  const r2 = 13, c2 = 2 * Math.PI * r2;
  const miniRing = (p) => `<svg viewBox="0 0 32 32" aria-hidden="true">
      <circle class="t" cx="16" cy="16" r="${r2}"/>
      <circle class="b" cx="16" cy="16" r="${r2}" stroke-dasharray="${c2}" stroke-dashoffset="${c2 * (1 - Math.min(p, 1))}"/>
    </svg>`;

  const dashboard = (date) => {
    const plan = planFor(date);
    const chip = `<button class="chip" type="button" data-pick-plan="${date}" aria-label="${date === today() ? '今天' : longDate(date)}的日程：${esc(plan.name)}${state.dayPlan[date] ? '（單日更換）' : ''}，點一下更換">${icon('event', 18)}<span>${esc(plan.name)}</span>${icon('down', 18)}</button>`;
    if (!dailyTotal(date)) {
      return `<section class="empty-card"><div class="dash__top">${chip}</div><h2>「${esc(plan.name)}」還沒有份數</h2><p>照營養師開的飲食計畫，填好每一餐各類幾份，才算得出還剩多少。</p><button class="btn" type="button" data-edit-plan="${plan.id}">填寫這個日程</button></section>`;
    }
    const tg = dayTargets(date);
    const t = eaten(date), had = sum(t), goal = dailyTotal(date), left = goal - had, over = left < 0;
    return `<section class="dash" ${over ? 'data-over' : ''} aria-label="${date === today() ? '今日' : longDate(date)}份數總覽">
      <div class="dash__top">${chip}<a class="icon-btn" href="#profile" aria-label="日程與代換標準">${icon('info', 22)}</a></div>
      <div class="dash__row">
        <div class="dash__side"><svg aria-hidden="true"><use href="#i-add"/></svg><b>${fmt(had)}</b><span>已吃</span></div>
        <div class="ring">${bigRing(goal ? had / goal : 0)}
          <div class="ring__center"><b>${fmt(Math.abs(left))}</b><span>${over ? '份超過' : '份可吃'}</span></div>
        </div>
        <div class="dash__side"><svg aria-hidden="true"><use href="#i-diary"/></svg><b>${fmt(goal)}</b><span>目標</span></div>
      </div>
      <ul class="minis" aria-label="六大類">
        ${CATS.map((c) => {
          const g = tg[c.id] || 0;
          return `<li class="mini">${miniRing(g ? t[c.id] / g : 0)}<span class="mini__txt"><b>${fmt(t[c.id])}/${fmt(g)}</b><span>${c.short}</span></span></li>`;
        }).join('')}
      </ul>
      ${state.showKcal ? (() => {
        const k = dayKcal(date), g = planKcal(plan);
        return `<p class="dash__kcal"><span>估算熱量</span><b>約 ${Math.round(k).toLocaleString('zh-TW')}<small> / ${Math.round(g).toLocaleString('zh-TW')} kcal</small></b></p>`;
      })() : ''}
    </section>`;
  };
  const dayKcal = (date) => state.logs.filter((l) => l.date === date).reduce((a, l) => a + logKcal(l), 0);
  const mealKcal = (date, meal) => state.logs.filter((l) => l.date === date && l.meal === meal).reduce((a, l) => a + logKcal(l), 0);

  /* ---------- meal rows ---------- */
  const SORTS = { added: '記錄順序', servings: '份數多到少', cat: '依六大類' };
  /* 一張卡 = 一個品項（同一次加入的幾類份數）。舊紀錄沒有 g，就用同一個來源（商品、組合餐、份量）合併 */
  const groupKey = (l) => l.g || (l.ref ? `${l.ref.kind}:${l.ref.id}:${l.ref.amount}|${l.src}` : `id:${l.id}`);
  const groupLogs = (logs) => {
    const map = new Map();
    logs.forEach((l) => { const k = groupKey(l); if (!map.has(k)) map.set(k, []); map.get(k).push(l); });
    return [...map.values()].map((ls) => ({ id: ls[0].id, logs: ls, s: ls.reduce((a, l) => a + l.s, 0) }));
  };
  // 和某筆紀錄同一張卡的所有紀錄
  const groupOf = (id) => {
    const l = state.logs.find((x) => x.id === id);
    if (!l) return [];
    const k = groupKey(l);
    return state.logs.filter((x) => x.date === l.date && x.meal === l.meal && groupKey(x) === k);
  };
  // 品項名稱：新紀錄存了 nm；舊紀錄用來源文字；都沒有就用類別
  const itemName = (l) => l.nm || (l.ref && sourceOf(l.ref.kind, l.ref.id)?.name) || l.src || CAT[l.cat].name;
  // 吃了多少：新紀錄存了 q；舊紀錄從來源推回來
  const itemQty = (l) => {
    if (l.q) return l.q;
    const src = l.ref && sourceOf(l.ref.kind, l.ref.id);
    if (!src) return '';
    return l.ref.kind === 'food' ? `${l.ref.amount} ${src.unit}` : `${l.ref.amount} ${src.unit || '人份'}`;
  };
  const itemBreak = (ls) => ls.map((l) => `${CAT[l.cat].short} ${fmt(l.s)}`).join('，');
  const itemCard = (gr, m) => {
    const ls = gr.logs, one = ls.length === 1, l = ls[0];
    const sub = one ? `${CAT[l.cat].short}${itemQty(l) ? `，${esc(itemQty(l))}` : ''}${FAT_LV[l.cat] && l.k == null && l.lv ? `，${lvOf(l.cat, l.lv).name}` : ''}` : itemBreak(ls);
    return `<li><button class="icard" type="button" data-cat="${one ? l.cat : 'mixed'}" data-entry="${gr.id}" aria-label="${m.name}：${esc(itemName(l))}${itemQty(l) ? ` ${esc(itemQty(l))}` : ''}，${one ? `${CAT[l.cat].name} ${fmt(l.s)} 份` : `${itemBreak(ls)} 份`}。點一下編輯，長按拖到別餐">
        <span class="pill">${fmt(gr.s)} 份</span>
        <span class="icard__name">${esc(itemName(l))}</span>
        <span class="icard__sub">${sub}</span>
        ${one ? '' : `<span class="icard__mix" aria-hidden="true">${ls.map((x) => `<span data-cat="${x.cat}" style="flex: ${x.s}"></span>`).join('')}</span>`}
      </button></li>`;
  };
  // 清單列：左邊類別色塊，中間品項與份量，右邊份數（開了熱量就加上 kcal）
  const itemRow = (gr, m) => {
    const ls = gr.logs, one = ls.length === 1, l = ls[0], q = itemQty(l);
    const lv = one && FAT_LV[l.cat] && l.k == null && l.lv ? `，${lvOf(l.cat, l.lv).name}` : '';
    const sub = (q ? `${esc(q)}，` : '') + (one ? `${CAT[l.cat].short}${lv}` : itemBreak(ls));
    const kc = state.showKcal ? Math.round(ls.reduce((a, x) => a + logKcal(x), 0)) : null;
    return `<li><button class="irow" type="button" data-entry="${gr.id}" aria-label="${m.name}：${esc(itemName(l))}${q ? ` ${esc(q)}` : ''}，${one ? `${CAT[l.cat].name} ${fmt(l.s)} 份` : `${itemBreak(ls)} 份`}。點一下編輯，長按拖到別餐">
        <span class="irow__dots" aria-hidden="true">${ls.slice(0, 4).map((x) => `<i data-cat="${x.cat}"></i>`).join('')}</span>
        <span class="irow__txt"><span class="irow__name">${esc(itemName(l))}</span><span class="irow__sub">${sub}</span></span>
        <span class="irow__num"><span><b>${fmt(gr.s)}</b> 份</span>${kc != null ? `<small>${kc} kcal</small>` : ''}</span>
      </button></li>`;
  };
  const VIEWS = { list: '清單', cards: '卡片' };
  const sortGroups = (groups) => {
    if (state.sort === 'servings') return [...groups].sort((a, b) => b.s - a.s);
    if (state.sort === 'cat') return [...groups].sort((a, b) => CATS.findIndex((c) => c.id === a.logs[0].cat) - CATS.findIndex((c) => c.id === b.logs[0].cat));
    return groups;
  };
  const mealRows = (date) => slotsFor(date).map((m) => {
    const rows = sortGroups(groupLogs(state.logs.filter((l) => l.date === date && l.meal === m.id)));
    const goal = mealTarget(date, m.id);
    const had = mealEaten(date, m.id);
    const inPlan = planFor(date).order.includes(m.id);
    const goalText = (goal ? `${fmt(had)} / ${fmt(goal)} 份` : (had ? `${fmt(had)} 份${inPlan ? '' : '，不在日程'}` : '不安排'))
      + (state.showKcal && had ? `，約 ${Math.round(mealKcal(date, m.id))} kcal` : '');
    return `<section class="meal" data-drop="${date}|${m.id}" aria-labelledby="mh-${date}-${m.id}">
      <div class="meal__head">${icon(m.icon)}<h2 id="mh-${date}-${m.id}">${m.name}</h2><span class="meal__goal">${goalText}</span>
        <button class="icon-btn" type="button" data-note-open="${date}|${m.id}" aria-label="${m.name}的照片與備註">${icon('camera', 22)}</button></div>
      ${mealPhotos(`${date}|${m.id}`, m.name)}
      ${state.mealView === 'cards' ? `<ul class="cards" aria-label="${m.name}的紀錄">
        ${rows.map((gr) => itemCard(gr, m)).join('')}
        <li><button class="icard icard--add" type="button" data-add-meal="${m.id}" data-add-date="${date}" aria-label="新增到${m.name}">${icon('add')}</button></li>
      </ul>` : `<ul class="irows" aria-label="${m.name}的紀錄">
        ${rows.map((gr) => itemRow(gr, m)).join('')}
        <li><button class="irow irow--add" type="button" data-add-meal="${m.id}" data-add-date="${date}">${icon('add', 20)}<span>新增到${m.name}</span></button></li>
      </ul>`}
      ${memo(`${date}|${m.id}`, m.name, undefined, false)}
    </section>`;
  }).join('');

  /* a saved note: thumbnails plus two lines of text, tap to edit */
  /* 餐次照片放在清單上方，一排鋪滿寬度：張數越多每張越小，超過 MAX_PICS 張顯示 +N */
  const MAX_PICS = 6;
  const mealPhotos = (key, label) => {
    const pics = (noteOf(key)?.photos || []).map(photoSrc).filter(Boolean);
    if (!pics.length) return '';
    const shown = pics.slice(0, MAX_PICS), more = pics.length - shown.length;
    return `<button class="mpics" type="button" data-note-open="${esc(key)}" data-count="${Math.min(shown.length, 4)}" style="--n: ${shown.length}" aria-label="${label}的 ${pics.length} 張照片，點一下編輯">
      ${shown.map((src, i) => `<span class="mpics__cell"><img src="${esc(src)}" alt="" loading="lazy">${more && i === shown.length - 1 ? `<span class="mpics__more">+${more}</span>` : ''}</span>`).join('')}
    </button>`;
  };
  const memo = (key, label, placeholder, withPics = true) => {
    const n = noteOf(key);
    if (!n && !placeholder) return '';
    if (!withPics && n && !n.text) return ''; // 照片已經在上方，只有照片就不再重複
    const pics = withPics ? (n?.photos || []).map(photoSrc).filter(Boolean) : [];
    return `<button class="memo ${n ? '' : 'memo--empty'}" type="button" data-note-open="${esc(key)}" aria-label="${label}的${n ? '照片與備註，點一下編輯' : '備註，點一下新增'}">
      ${pics.length ? `<span class="memo__pics">${pics.slice(0, 3).map((src) => `<img src="${esc(src)}" alt="" width="56" height="56">`).join('')}${pics.length > 3 ? `<span class="memo__more">+${pics.length - 3}</span>` : ''}</span>` : ''}
      <span class="memo__text">${n?.text ? esc(n.text) : (n ? `${pics.length} 張照片` : placeholder)}</span>
    </button>`;
  };

  /* water and weight cards under the dashboard */
  const quickCards = (date, all = false) => {
    const w = waterOn(date), g = state.waterGoal || 0, kg = weightOn(date)?.kg, last = latestWeight();
    const tgt = state.body.target;
    const wSub = kg != null
      ? (tgt ? (Math.abs(kg - tgt) < 0.05 ? '已到目標' : `離目標 ${Math.round(Math.abs(kg - tgt) * 10) / 10} kg`) : `${shortDate(date)}已記`)
      : (last ? `上次 ${shortDate(last.date)}` : '點一下記錄');
    return `<div class="quick">
      <section class="qcard" aria-labelledby="qw-${date}">
        <button class="qcard__main" type="button" data-water-open="${date}">
          <span class="qcard__head" id="qw-${date}">${icon('water', 20)}喝水</span>
          <b>${w}<small> / ${g} ml</small></b>
          <span class="bar" aria-hidden="true"><span style="--p: ${g ? Math.min(1, w / g) : 0}"></span></span>
        </button>
        <button class="qcard__add" type="button" data-water-add="${date}|250" aria-label="${date === today() ? '今天' : shortDate(date)}喝水加 250 ml">${icon('add', 18)}250</button>
      </section>
      <section class="qcard" aria-labelledby="qk-${date}">
        <button class="qcard__main" type="button" data-weight-open="${date}">
          <span class="qcard__head" id="qk-${date}">${icon('scale', 20)}體重</span>
          <b>${kg ?? (last ? last.kg : '－')}<small> kg</small></b>
          <span class="qcard__sub">${wSub}</span>
        </button>
      </section>
      ${workoutCard(date)}
      ${metricCards(date, all)}
    </div>`;
  };
  // 首頁只放勾了「顯示在首頁」的前 4 個，日記放全部打開的
  const metricCards = (date, all) => {
    const list = all ? activeMetrics() : homeMetrics();
    if (!activeMetrics().length) {
      return `<button class="qcard qcard--wide qcard--ghost" type="button" data-metrics-manage>${icon('add', 20)}<span>加入睡眠、步數等手錶數值</span></button>`;
    }
    // 永遠留一個入口，打開其他指標或自訂新的
    const manage = `<button class="qcard qcard--ghost" type="button" data-metrics-manage>${icon('add', 20)}<span>新增或管理指標</span></button>`;
    return list.map((m) => {
      const o = metricOn(date, m.id), met = metricMet(m, o?.v);
      return `<section class="qcard" aria-labelledby="qm-${m.id}-${date}">
        <button class="qcard__main" type="button" data-metric-open="${date}|${m.id}">
          <span class="qcard__head" id="qm-${m.id}-${date}"><span class="qcard__name">${esc(m.name)}</span>${met ? `<span class="qcard__met" aria-label="達到目標">${icon('check', 18)}</span>` : ''}</span>
          <b>${metricBig(m, o?.v)}</b>
          <span class="qcard__sub">${o ? (extraText(o) || metricGoalText(m) || shortDate(date) + '已記') : '點一下記錄'}</span>
        </button>
      </section>`;
    }).join('') + manage;
  };
  const workoutCard = (date) => {
    const ws = workoutsOn(date), kcal = burnedOn(date), day = date === today() ? '今天' : shortDate(date);
    const sub = ws.length ? ws.map((w) => `${workoutType(w.type).name} ${w.min} 分`).join('，') : '有手錶就填手錶的活動卡路里';
    const nudge = trainingNudge(date);
    return `<section class="qcard qcard--wide" aria-labelledby="qx-${date}">
        <button class="qcard__main" type="button" data-workout-open="${date}">
          <span class="qcard__head" id="qx-${date}">${icon('workout', 20)}運動</span>
          <b>${ws.length ? kcal : '－'}<small> kcal 活動消耗</small></b>
          <span class="qcard__sub">${sub}</span>
        </button>
        <button class="qcard__add" type="button" data-workout-new="${date}" aria-label="${day}新增運動">${icon('add', 18)}記錄</button>
        ${nudge ? `<p class="qcard__nudge">運動量比較大，要改用「${esc(nudge.name)}」的份數嗎？<button class="btn btn--tonal btn--sm" type="button" data-set-plan="${date}|${nudge.id}">改用${esc(nudge.name)}</button></p>` : ''}
      </section>`;
  };

  // 當天的運動清單＋新增表單
  const workoutSheet = (date, focusNew = false) => {
    const ws = workoutsOn(date), kg = weightOn(date)?.kg ?? latestWeight()?.kg ?? '';
    const last = [...state.workouts].reverse()[0];
    const type = last?.type || 'lift', src = last?.src || 'watch';
    openSheet(`<form data-workout="${date}">
      <h2 id="sheet-title">運動</h2>
      <p class="sheet__sub">${longDate(date)}。只記錄，不會加回份數目標；訓練日的份數由營養師排在日程裡。</p>
      ${ws.length ? `<ul class="wlist wlist--x">${ws.map((w) => `<li><span>${workoutType(w.type).name} ${w.min} 分<small>${w.src === 'watch' ? '手錶' : `估算，${LEVELS[w.level]}`}</small></span><b>${w.kcal} kcal</b>
          <button class="icon-btn" type="button" data-workout-del="${w.id}" aria-label="刪除${workoutType(w.type).name} ${w.min} 分">${icon('close', 20)}</button></li>`).join('')}
          <li class="wlist__total"><span>合計</span><b>${burnedOn(date)} kcal</b><span></span></li></ul>` : ''}
      <h3 class="sheet__h3">${ws.length ? '再加一筆' : '新增一筆'}</h3>
      <div class="field-row">
        <label class="field"><span>運動</span><select name="type">${WORKOUTS.map((w) => `<option value="${w.id}" ${w.id === type ? 'selected' : ''}>${w.name}</option>`).join('')}</select></label>
        <label class="field"><span>時間（分鐘）</span><input name="min" type="number" inputmode="numeric" min="1" max="600" step="1" required value="${last?.min ?? ''}" placeholder="60"></label>
      </div>
      <fieldset class="seg" aria-label="熱量從哪裡來">
        <label><input type="radio" name="src" value="watch" ${src === 'watch' ? 'checked' : ''}><span>手錶的數字</span></label>
        <label><input type="radio" name="src" value="met" ${src === 'met' ? 'checked' : ''}><span>沒有手錶，估算</span></label>
      </fieldset>
      <div data-src="watch" ${src === 'watch' ? '' : 'hidden'}>
        <label class="field"><span>活動卡路里（kcal）</span><input name="kcal" type="number" inputmode="numeric" min="0" max="5000" step="1"></label>
        <p class="list-note list-note--flush">填「活動」或「動態」卡路里，不要填含基礎代謝的總卡路里，不然會重複算。</p>
      </div>
      <div data-src="met" ${src === 'met' ? '' : 'hidden'}>
        <fieldset class="seg" aria-label="強度">${LEVELS.map((l, i) => `<label><input type="radio" name="level" value="${i}" ${i === (last?.level ?? 1) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</fieldset>
        <p class="list-note list-note--flush" data-level-hint></p>
        <label class="field"><span>體重（kg）</span><input name="kg" type="number" inputmode="decimal" min="20" max="300" step="0.1" value="${kg}"></label>
        <p class="calc" data-met-out aria-live="polite"></p>
      </div>
      <p class="form-help" aria-live="polite" data-help></p>
      <div class="sheet__actions"><button class="btn" type="submit">${icon('add')}記錄</button></div>
    </form>`);
    syncWorkout(sheet.querySelector('form[data-workout]'));
    if (focusNew) sheet.querySelector('[name="min"]').focus();
  };
  const syncWorkout = (form) => {
    const src = form.src.value;
    form.querySelectorAll('[data-src]').forEach((el) => { el.hidden = el.dataset.src !== src; });
    if (src !== 'met') return;
    const tp = workoutType(form.type.value), lv = Number(form.level.value), min = parseFloat(form.min.value), kg = parseFloat(form.kg.value);
    form.querySelector('[data-level-hint]').textContent = tp.hint ? `${LEVELS[lv]}約${tp.hint[lv]}，MET ${tp.met[lv]}` : `MET ${tp.met[lv]}`;
    form.querySelector('[data-met-out]').innerHTML = min > 0 && kg > 0
      ? `<span>估算活動消耗</span><strong>約 ${metKcal(tp.id, lv, min, kg)} kcal</strong>`
      : '<span>填時間和體重就會算出來</span>';
  };

  const waterSheet = (date) => openSheet(`<form data-water="${date}">
      <h2 id="sheet-title">喝水</h2><p class="sheet__sub">${longDate(date)}，目標 ${state.waterGoal} ml</p>
      <label class="field"><span>今天喝了（ml）</span><input name="ml" type="number" inputmode="numeric" min="0" step="50" value="${waterOn(date)}"></label>
      <div class="chips">${[-250, 250, 500].map((v) => `<button class="chip" type="button" data-water-step="${v}">${v > 0 ? '+' : '−'}${Math.abs(v)} ml</button>`).join('')}</div>
      <p class="form-help" aria-live="polite" data-help></p>
      <div class="sheet__actions"><button class="btn" type="submit">儲存</button></div>
    </form>`);

  // 最近 30 筆的折線圖。series: [{ date, v }]；targets: 要畫的目標線 [{ v, label }]
  const lineChart = (series, { name, unit = '', fmtV = String, axis = fmtV, targets = [], pad = 0.5, step = 1 }) => {
    const ws = series.slice(-30);
    if (ws.length < 2) return `<p class="list-note list-note--flush">記錄兩天以上，這裡就會出現趨勢圖。</p>`;
    const W = 320, H = 132, L = 40, T = 10, B = 22;
    const vals = ws.map((w) => w.v).concat(targets.map((t) => t.v));
    // 上下界對齊到 step 的倍數，軸上的數字才好讀
    const lo = Math.floor((Math.min(...vals) - pad) / step) * step, hi = Math.ceil((Math.max(...vals) + pad) / step) * step;
    const t0 = parse(ws[0].date).getTime(), span = Math.max(1, parse(ws.at(-1).date).getTime() - t0);
    const x = (d) => L + ((parse(d).getTime() - t0) / span) * (W - L - 8);
    const y = (v) => T + ((hi - v) / (hi - lo || 1)) * (H - T - B);
    const pts = ws.map((w) => `${x(w.date).toFixed(1)},${y(w.v).toFixed(1)}`).join(' ');
    const first = ws[0], last = ws.at(-1), u = unit ? ` ${unit}` : '';
    return `<figure class="wchart">
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${name}趨勢：${shortDate(first.date)} ${fmtV(first.v)}${u}，到 ${shortDate(last.date)} ${fmtV(last.v)}${u}${targets.map((t) => `，${t.label}`).join('')}">
        <line class="wchart__grid" x1="${L}" x2="${W}" y1="${y(hi)}" y2="${y(hi)}"/><line class="wchart__grid" x1="${L}" x2="${W}" y1="${y(lo)}" y2="${y(lo)}"/>
        <text class="wchart__lab" x="${L - 6}" y="${y(hi) + 4}" text-anchor="end">${axis(hi)}</text><text class="wchart__lab" x="${L - 6}" y="${y(lo) + 4}" text-anchor="end">${axis(lo)}</text>
        ${targets.map((t) => `<line class="wchart__target" x1="${L}" x2="${W}" y1="${y(t.v)}" y2="${y(t.v)}"/><text class="wchart__lab" x="${W}" y="${y(t.v) - 4}" text-anchor="end">${t.label}</text>`).join('')}
        <polyline class="wchart__line" points="${pts}"/>
        <circle class="wchart__dot" cx="${x(last.date)}" cy="${y(last.v)}" r="4"/>
        <text class="wchart__lab" x="${L}" y="${H - 4}">${shortDate(first.date)}</text><text class="wchart__lab" x="${W}" y="${H - 4}" text-anchor="end">${shortDate(last.date)}</text>
      </svg>
    </figure>`;
  };
  const weightChart = () => {
    const tgt = state.body.target;
    return lineChart(sortedWeights().map((w) => ({ date: w.date, v: w.kg })), { name: '體重', unit: 'kg', targets: tgt ? [{ v: tgt, label: `目標 ${tgt}` }] : [] });
  };
  // 1、2、5 × 10ⁿ 的刻度，讓軸上的數字好讀
  const niceStep = (span, min = 4) => { const r = Math.max(span, min) / 4, p = 10 ** Math.floor(Math.log10(r)); return [1, 2, 5, 10].map((k) => k * p).find((k) => k >= r); };
  // 睡眠分數趨勢：只取有填分數的日子
  const scoreChart = (m) => {
    const s = metricSeries(m.id).map((p) => ({ date: p.date, v: metricOn(p.date, m.id).s })).filter((p) => p.v != null);
    if (s.length < 2) return `<p class="list-note list-note--flush">填了兩天以上的睡眠分數，這裡就會出現分數的趨勢圖。</p>`;
    const vals = s.map((p) => p.v);
    return lineChart(s, { name: `${m.name}分數`, unit: '分', pad: 0, step: niceStep(Math.max(...vals) - Math.min(...vals), 10) });
  };
  // 有分數的指標（睡眠）可以在時長、分數兩張圖之間切換，選擇會記住
  const metricChartBlock = (m) => {
    if (!m.score) return metricChart(m);
    const view = ui.metricView === 'score' ? 'score' : 'value';
    return `<fieldset class="seg seg--chart" aria-label="趨勢圖顯示">
        <label><input type="radio" name="chartview" value="value" ${view === 'value' ? 'checked' : ''}><span>${m.kind === 'time' ? '時長' : '數值'}</span></label>
        <label><input type="radio" name="chartview" value="score" ${view === 'score' ? 'checked' : ''}><span>分數</span></label>
      </fieldset>
      <div data-chart>${view === 'score' ? scoreChart(m) : metricChart(m)}</div>`;
  };
  const metricChart = (m) => {
    const s = metricSeries(m.id);
    const targets = m.dir === 'range' ? [m.lo, m.hi].filter((v) => v != null) : (m.goal != null ? [m.goal] : []);
    const all = s.map((p) => p.v).concat(targets), span = all.length ? Math.max(...all) - Math.min(...all) : 0;
    // 時間對齊半小時；其他依範圍取 1、2、5 × 10ⁿ
    const step = m.kind === 'time' ? 30 : niceStep(span, m.kind === 'dec' ? 1 : 4);
    return lineChart(s, {
      name: m.name, unit: m.kind === 'time' ? '' : m.unit, fmtV: (v) => fmtMetric(m, v),
      axis: m.kind === 'time' ? (v) => `${hours(v)} 時` : undefined, // 軸上空間小，時長只寫小時數
      pad: 0, step,
      targets: targets.map((v) => ({ v, label: `目標 ${m.kind === 'time' ? hours(v) + ' 小時' : fmtMetric(m, v)}` })),
    });
  };

  // 個人頁的指標管理：打開、放首頁、編輯
  const metricsManageSheet = () => {
    const homeCount = activeMetrics().filter((m) => m.home).length;
    openSheet(`<form data-metrics-list>
      <h2 id="sheet-title">每日指標</h2>
      <p class="sheet__sub">記手錶上的睡眠、步數等數值，看趨勢用，不會換算成熱量或份數。首頁最多放 ${MAX_HOME_METRICS} 個${homeCount > MAX_HOME_METRICS ? `，目前勾了 ${homeCount} 個，只會顯示前 ${MAX_HOME_METRICS} 個` : ''}。</p>
      <ul class="mlist">${state.metrics.map((m) => `<li>
        <label class="mlist__on"><input type="checkbox" name="on" value="${m.id}" ${m.on ? 'checked' : ''}><span><b>${esc(m.name)}</b><small>${[m.unit && m.kind !== 'time' ? m.unit : (m.kind === 'time' ? '時長' : ''), metricGoalText(m), m.source].filter(Boolean).map(esc).join('，') || '沒有目標'}</small></span></label>
        <label class="mlist__home"><input type="checkbox" name="home" value="${m.id}" ${m.home ? 'checked' : ''} ${m.on ? '' : 'disabled'}><span>首頁</span></label>
        <button class="icon-btn" type="button" data-metric-edit="${m.id}" aria-label="編輯${esc(m.name)}">${icon('edit', 20)}</button>
      </li>`).join('')}</ul>
      <button class="btn btn--tonal btn--wide" type="button" data-metric-edit="">${icon('add')}新增自訂指標</button>
    </form>`);
  };
  const metricEditor = (id) => {
    const m = id ? metricDef(id) : { name: '', unit: '', kind: 'int', dir: 'up', home: false };
    const isTime = m.kind === 'time';
    const g = (v) => (v == null ? '' : isTime ? Math.round(v / 6) / 10 : v); // 時間類的目標用小時填
    openSheet(`<form data-metric-def="${id || 'new'}">
      <h2 id="sheet-title">${id ? `編輯${esc(m.name)}` : '新增自訂指標'}</h2>
      <p class="sheet__sub">例如壓力指數、血氧、站立時數。每天記一個數字。</p>
      <div class="field-row"><label class="field"><span>名稱 *</span><input name="name" type="text" maxlength="12" required autocomplete="off" value="${esc(m.name)}" placeholder="壓力指數"></label>
        <label class="field"><span>單位</span><input name="unit" type="text" maxlength="6" autocomplete="off" value="${esc(m.unit || '')}" placeholder="分"></label></div>
      <div class="field-row"><label class="field"><span>數值類型</span><select name="kind" ${m.builtin ? 'disabled' : ''}>${Object.entries(METRIC_KINDS).map(([k, v]) => `<option value="${k}" ${k === m.kind ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label class="field"><span>目標方向</span><select name="dir">${Object.entries(METRIC_DIRS).map(([k, v]) => `<option value="${k}" ${k === m.dir ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
      <div class="field-row" data-goal="one" ${m.dir === 'range' ? 'hidden' : ''}><label class="field"><span>目標（選填）<span data-goal-unit>${isTime ? '，小時' : ''}</span></span><input name="goal" type="number" inputmode="decimal" min="0" step="any" value="${g(m.goal)}"></label></div>
      <div class="field-row" data-goal="range" ${m.dir === 'range' ? '' : 'hidden'}>
        <label class="field"><span>最低<span data-goal-unit>${isTime ? '，小時' : ''}</span></span><input name="lo" type="number" inputmode="decimal" min="0" step="any" value="${g(m.lo)}"></label>
        <label class="field"><span>最高<span data-goal-unit>${isTime ? '，小時' : ''}</span></span><input name="hi" type="number" inputmode="decimal" min="0" step="any" value="${g(m.hi)}"></label></div>
      <label class="field"><span>來源（選填）</span><input name="source" type="text" maxlength="20" autocomplete="off" value="${esc(m.source || '')}" placeholder="Garmin Forerunner 265"></label>
      <p class="list-note list-note--flush">不同品牌的分數算法不一樣，換手錶後趨勢可能會斷掉，填來源比較好對照。</p>
      <p class="form-help" aria-live="polite" data-help></p>
      <div class="sheet__actions">${id && !m.builtin ? `<button class="btn btn--text" type="button" data-metric-remove="${id}">刪除</button>` : ''}<button class="btn" type="submit">儲存</button></div>
    </form>`);
  };
  const syncMetricEditor = (form) => {
    const range = form.dir.value === 'range';
    form.querySelector('[data-goal="one"]').hidden = range;
    form.querySelector('[data-goal="range"]').hidden = !range;
    const kind = form.kind.value;
    form.querySelectorAll('[data-goal-unit]').forEach((s) => { s.textContent = kind === 'time' ? '，小時' : ''; });
  };

  // 記一天的指標：時間類用時、分兩格
  const metricSheet = (date, id) => {
    const m = metricDef(id), o = metricOn(date, id), recent = metricSeries(id).reverse().slice(0, 7);
    const step = m.kind === 'dec' ? '0.1' : '1';
    openSheet(`<form data-metric="${date}|${id}">
      <h2 id="sheet-title">${esc(m.name)}</h2>
      <p class="sheet__sub">${longDate(date)}${metricGoalText(m) ? `，${metricGoalText(m)}` : ''}${m.source ? `，${esc(m.source)}` : ''}</p>
      ${m.clock
        ? (() => {
          // 沒填過這天就帶上一次的時間，作息固定的人只要按儲存
          const prev = o?.bed ? o : metricSeries(id).map((p) => metricOn(p.date, id)).reverse().find((x) => x?.bed);
          // 不用 type="time"：它跟著系統語言顯示上午、下午，沒辦法固定 24 小時制
          const t24 = (n, label, v) => `<label class="field"><span>${label}</span><input name="${n}" type="text" inputmode="numeric" autocomplete="off" maxlength="5" placeholder="${n === 'bed' ? '23:30' : '07:00'}" aria-describedby="t24-hint" value="${v ?? ''}"></label>`;
          return `<div class="field-row field-row--even">${t24('bed', '上床時間', prev?.bed)}${t24('wake', '起床時間', prev?.wake)}</div>
            <p class="list-note list-note--flush" id="t24-hint">24 小時制，直接打數字，例如 2330 會變成 23:30。</p>
            <p class="calc" data-sleep-out aria-live="polite"></p>`;
        })()
        : m.kind === 'time'
        ? `<div class="field-row field-row--even"><label class="field"><span>小時</span><input name="h" type="number" inputmode="numeric" min="0" max="24" step="1" value="${o ? Math.floor(o.v / 60) : ''}"></label>
            <label class="field"><span>分鐘</span><input name="m" type="number" inputmode="numeric" min="0" max="59" step="1" value="${o ? Math.round(o.v % 60) : ''}"></label></div>`
        : `<label class="field"><span>${esc(m.name)}${m.unit ? `（${esc(m.unit)}）` : ''}</span><input name="v" type="number" inputmode="${m.kind === 'dec' ? 'decimal' : 'numeric'}" min="0" step="${step}" value="${o ? o.v : ''}"></label>`}
      ${m.score ? `<label class="field"><span>睡眠分數（選填，0–100）</span><input name="s" type="number" inputmode="numeric" min="0" max="100" step="1" value="${o?.s ?? ''}" placeholder="手錶 App 上的分數"></label>` : ''}
      ${m.quality ? `<fieldset class="seg" aria-label="睡眠品質（選填）">${QUALITY.map((q, i) => `<label><input type="radio" name="q" value="${i}" ${o?.q === i ? 'checked' : ''}><span>${q}</span></label>`).join('')}</fieldset>` : ''}
      ${m.help ? `<p class="list-note list-note--flush">${esc(m.help)}</p>` : ''}
      <p class="form-help" aria-live="polite" data-help></p>
      <div class="sheet__actions">${o ? `<button class="btn btn--text" type="button" data-metric-del="${date}|${id}">刪除這天</button>` : ''}<button class="btn" type="submit">儲存</button></div>
      ${metricChartBlock(m)}
      ${recent.length ? `<h3 class="sheet__h3">最近紀錄</h3><ul class="wlist">${recent.map((p) => { const o2 = metricOn(p.date, id); const ex = [o2.bed ? `${o2.bed}–${o2.wake}` : '', extraText(o2)].filter(Boolean).join('，'); return `<li><span>${longDate(p.date).split('，')[0]}${ex ? `<small class="wlist__ex">${ex}</small>` : ''}</span><b>${fmtMetric(m, p.v)}${m.unit && m.kind !== 'time' ? ' ' + esc(m.unit) : ''}</b></li>`; }).join('')}</ul>` : ''}
    </form>`);
    if (m.clock) syncSleep(sheet.querySelector('form[data-metric]'));
  };
  const weightSheet = (date) => {
    const cur = weightOn(date)?.kg ?? latestWeight()?.kg ?? '';
    const recent = sortedWeights().reverse().slice(0, 8);
    openSheet(`<form data-weight="${date}">
      <h2 id="sheet-title">體重</h2><p class="sheet__sub">${longDate(date)}${state.body.target ? `，目標 ${state.body.target} kg` : ''}</p>
      <label class="field"><span>體重（kg）</span><input name="kg" type="number" inputmode="decimal" min="20" max="300" step="0.1" value="${cur}" required></label>
      <p class="list-note list-note--flush" data-bmi>${state.body.height ? '' : '到「個人」填身高，就會算出 BMI。'}</p>
      <p class="form-help" aria-live="polite" data-help></p>
      <div class="sheet__actions">${weightOn(date) ? `<button class="btn btn--text" type="button" data-weight-del="${date}">刪除這天</button>` : ''}<button class="btn" type="submit">儲存</button></div>
      ${weightChart()}
      ${recent.length ? `<h3 class="sheet__h3">最近紀錄</h3><ul class="wlist">${recent.map((w) => `<li><span>${longDate(w.date).split('，')[0]}</span><b>${w.kg} kg</b></li>`).join('')}</ul>` : ''}
    </form>`);
    updateBmi();
  };
  const updateBmi = () => {
    const form = sheet.querySelector('form[data-weight]');
    if (!form || !state.body.height) return;
    const b = bmiOf(parseFloat(form.kg.value));
    form.querySelector('[data-bmi]').textContent = b ? `BMI ${b}（身高 ${state.body.height} cm）` : '';
  };

  /* ---------- pages ---------- */
  const topbar = (html) => { $('#topbar').innerHTML = html; };
  const brandBar = () => topbar(`<div class="brand"><svg class="brand__mark" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12" stroke-width="4" stroke-dasharray="56 76" stroke-linecap="round" transform="rotate(135 16 16)"/></svg></div>
    <h1>FitPlanner</h1>
    <a class="icon-btn" href="#profile" aria-label="設定">${icon('settings')}</a>`);

  const pageHome = () => {
    brandBar();
    document.title = 'FitPlanner 首頁';
    return dashboard(today()) + quickCards(today()) + `<p class="hint">點卡片可修改份數，長按可拖到別的餐次</p>` + mealRows(today());
  };

  const pageDiary = () => {
    topbar(`<span class="tile__lead" aria-hidden="true">${icon('diary', 22)}</span><h1>日記</h1>`);
    document.title = 'FitPlanner 日記';
    const [y, mo] = ui.calMonth.split('-').map(Number);
    const first = new Date(y, mo - 1, 1);
    const startOffset = (first.getDay() + 6) % 7; // Monday first
    const start = new Date(y, mo - 1, 1 - startOffset);
    const t0 = today();
    const cells = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      const s = iso(d);
      const had = sum(eaten(s)), goal = dailyTotal(s);
      const has = state.logs.some((l) => l.date === s);
      const met = has && goal && Math.abs(had - goal) <= goal * 0.1;
      cells.push(`<td><button class="day ${d.getMonth() !== mo - 1 ? 'is-out' : ''} ${s === t0 ? 'is-today' : ''}" type="button" data-day="${s}" aria-pressed="${s === ui.diaryDate}" ${s > t0 ? 'disabled' : ''} aria-label="${longDate(s)}${has ? (met ? '，達標' : '，有紀錄未達標') : ''}">${d.getDate()}${has ? `<span class="day__mark ${met ? 'met' : 'off'}" aria-hidden="true"></span>` : ''}</button></td>`);
      if (i >= 34 && d.getMonth() !== mo - 1 && (i + 1) % 7 === 0) break;
    }
    const rows = [];
    for (let i = 0; i < cells.length; i += 7) rows.push(`<tr>${cells.slice(i, i + 7).join('')}</tr>`);
    const nextDisabled = `${y}-${String(mo).padStart(2, '0')}` >= t0.slice(0, 7);
    const has = state.logs.some((l) => l.date === ui.diaryDate);
    return `<section class="cal" aria-label="月曆">
        <div class="cal__head">
          <button class="icon-btn" type="button" data-month="-1" aria-label="上個月">${icon('left')}</button>
          <h2>${y} 年 ${mo} 月</h2>
          <button class="icon-btn" type="button" data-month="1" aria-label="下個月" ${nextDisabled ? 'disabled' : ''}>${icon('right')}</button>
        </div>
        <table><thead><tr>${'一二三四五六日'.split('').map((d) => `<th scope="col">${d}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>
      </section>
      <div class="legend"><span><i class="met"></i>總份數在目標 ±10% 內</span><span><i class="off"></i>有紀錄</span></div>
      <div class="day-head"><h2 class="day-title">${ui.diaryDate === t0 ? '今天' : longDate(ui.diaryDate)}</h2>
        <span class="day-head__tools"><button class="chip" type="button" data-meal-view aria-label="顯示方式：${VIEWS[state.mealView]}，點一下換成${VIEWS[state.mealView === 'list' ? 'cards' : 'list']}">${icon(state.mealView === 'list' ? 'list' : 'grid', 18)}<span>${VIEWS[state.mealView]}</span></button>
        <button class="chip" type="button" data-sort aria-label="排序：${SORTS[state.sort]}，點一下更換">${icon('sort', 18)}<span>${SORTS[state.sort]}</span></button></span></div>
      ${dashboard(ui.diaryDate)}
      ${quickCards(ui.diaryDate, true)}
      <div class="day-memo">${memo(`${ui.diaryDate}|day`, ui.diaryDate === t0 ? '今天' : '這天', '寫下這天的狀況：運動、睡眠、外食、身體感覺')}</div>
      ${has ? mealRows(ui.diaryDate) : `<div class="state">${icon('diary', 40)}<h2>這天沒有紀錄</h2><p>按下面餐次的「＋」可以補記到這一天。</p></div>${mealRows(ui.diaryDate)}`}`;
  };

  const pageLibrary = () => {
    topbar(`<span class="tile__lead" aria-hidden="true">${icon('library', 22)}</span><h1>食品庫</h1>
      <button class="icon-btn" type="button" data-new-product aria-label="新增商品">${icon('add')}</button>`);
    document.title = 'FitPlanner 食品庫';
    return `<h2 class="list-head">我的組合餐</h2>
      <ul class="list">${state.recipes.map((rc) => `<li class="split"><button class="tile" type="button" data-pick="recipe:${rc.id}">
        <span class="tile__lead">${icon('recipe', 22)}</span>
        <span class="tile__txt"><span class="tile__title">${esc(rc.name)}</span><span class="tile__sub">${exText(recipeEx(rc))}</span></span>
        <span class="tile__trail">${icon('add-circle')}</span></button>
        <span class="split__acts"><button class="icon-btn" type="button" data-edit-recipe="${rc.id}" aria-label="編輯${esc(rc.name)}">${icon('edit', 22)}</button>
        <button class="icon-btn" type="button" data-recipe-del="${rc.id}" aria-label="刪除${esc(rc.name)}">${icon('trash', 22)}</button></span></li>`).join('')}
        <li><button class="tile" type="button" data-new-recipe><span class="tile__lead">${icon('add', 22)}</span><span class="tile__txt"><span class="tile__title">新增組合餐</span><span class="tile__sub">例如自備便當：白飯、雞胸、青菜、油</span></span><span></span></button></li></ul>
      <h2 class="list-head">我的商品</h2>
      <ul class="list">${state.products.map((p) => `<li class="split"><button class="tile" type="button" data-pick="product:${p.id}">
        <span class="tile__lead">${esc(p.name.slice(0, 1))}</span>
        <span class="tile__txt"><span class="tile__title">${esc(p.name)}</span><span class="tile__sub">${productSub(p)}</span></span>
        <span class="tile__trail">${icon('add-circle')}</span></button>
        <span class="split__acts"><button class="icon-btn" type="button" data-edit-product="${p.id}" aria-label="編輯${esc(p.name)}">${icon('edit', 22)}</button>
        <button class="icon-btn" type="button" data-product-del="${p.id}" aria-label="刪除${esc(p.name)}">${icon('trash', 22)}</button></span></li>`).join('')}
        <li><button class="tile" type="button" data-new-product><span class="tile__lead">${icon('add', 22)}</span><span class="tile__txt"><span class="tile__title">新增商品</span><span class="tile__sub">照包裝的營養標示填，自動換算份數</span></span><span></span></button></li></ul>
      <h2 class="list-head">代換標準</h2>
      <p class="list-note">依${FOOD_SOURCE}。點類別展開，點食材可以直接記錄。</p>
      ${CATS.map((c) => { const fs = FOOD_LIST.filter((f) => f.cat === c.id); return `<details class="fgroup">
        <summary class="tile"><span class="tile__lead tile__lead--sq" data-cat="${c.id}">${c.short.slice(0, 2)}</span>
          <span class="tile__txt"><span class="tile__title">${c.name}</span><span class="tile__sub">${fs.length} 項，1 份 ${FAT_LV[c.id] ? `${Math.min(...FAT_LV[c.id].map((x) => x.kcal))}～${Math.max(...FAT_LV[c.id].map((x) => x.kcal))}` : KCAL[c.id]} kcal</span></span>
          <span class="tile__trail fgroup__chev">${icon('down')}</span></summary>
        <ul class="list">${fs.map(foodTile).join('')}</ul></details>`; }).join('')}`;
  };
  // 生活單位：比 1 份大的寫「1 碗約 4 份」，比 1 份小的寫「約 3 張」（餃子皮、堅果、小番茄）
  const pcText = (f) => (!f.pc ? '' : f.pc.g >= f.per ? `，1 ${f.pc.name}約 ${fmt(f.pc.g / f.per)} 份` : `，約 ${Math.round(f.per / f.pc.g)} ${f.pc.name}`);
  const foodSub = (f) => `1 份 ${f.note ? `${f.note} ` : ''}${f.per} ${f.unit}${pcText(f)}${f.lv ? `，${lvOf(f.cat, f.lv).name}` : ''}`;
  const foodTile = (f) => `<li><button class="tile" type="button" data-pick="food:${f.id}">
        <span class="tile__lead tile__lead--sq" data-cat="${f.cat}">${CAT[f.cat].short.slice(0, 2)}</span>
        <span class="tile__txt"><span class="tile__title">${f.name}</span><span class="tile__sub">${foodSub(f)}</span></span>
        <span class="tile__trail">${icon('add-circle')}</span></button></li>`;
  const productSub = (p) => `1 ${esc(p.unit)}：${exText(p.ex)}${p.estimated ? '，估算' : ''}${p.barcode ? `，條碼 ${p.barcode}` : ''}`;
  const setTile = (ic, title, sub, trail, attr) => `<li><button class="tile" type="button" ${attr}><span class="tile__lead">${icon(ic, 22)}</span>
      <span class="tile__txt"><span class="tile__title">${title}</span>${sub ? `<span class="tile__sub">${sub}</span>` : ''}</span><span class="tile__trail">${trail}</span></button></li>`;
  const shortDate = (s) => { const d = parse(s); return s === today() ? '今天' : `${d.getMonth() + 1}/${d.getDate()}`; };
  const exText = (ex) => (Object.keys(ex).length ? Object.entries(ex).map(([c, s]) => `${CAT[c].short} ${fmt(s)}`).join('，') + ' 份' : '不到 0.5 份');

  const pageProfile = () => {
    topbar(`<span class="tile__lead" aria-hidden="true">${icon('person', 22)}</span><h1>個人</h1>`);
    document.title = 'FitPlanner 個人';
    const theme = document.documentElement.dataset.theme || 'system';
    const used = (id) => state.week.filter((w) => w === id).length;
    const lastW = latestWeight();
    const accent = currentAccent();
    return `<h2 class="list-head">日程範本</h2>
      <p class="list-note">營養師依一天的行程開不同的計畫，每個範本寫好每一餐各類幾份。</p>
      <ul class="list">${state.plans.map((p) => `<li><button class="tile" type="button" data-edit-plan="${p.id}">
        <span class="tile__lead">${esc(p.name.slice(0, 1))}</span>
        <span class="tile__txt"><span class="tile__title">${planTitle(p)}</span><span class="tile__sub">${planSummary(p)}</span></span>
        <span class="tile__trail">${used(p.id) ? `每週 ${used(p.id)} 天` : '未排入'}</span></button></li>`).join('')}
        <li><button class="tile" type="button" data-new-plan><span class="tile__lead">${icon('add', 22)}</span><span class="tile__txt"><span class="tile__title">新增日程範本</span><span class="tile__sub">從今天的日程複製一份再改</span></span><span></span></button></li></ul>
      <h2 class="list-head">每週預設</h2>
      <ul class="list">${[1, 2, 3, 4, 5, 6, 0].map((i) => `<li><button class="tile tile--compact" type="button" data-week="${i}">
        <span class="tile__lead tile__lead--day">${WEEKDAYS[i].slice(-1)}</span>
        <span class="tile__txt"><span class="tile__title">${WEEKDAYS[i]}</span></span>
        <span class="tile__trail">${esc(planById(state.week[i])?.name ?? state.plans[0].name)}</span></button></li>`).join('')}</ul>
      <h2 class="list-head">身體與目標</h2>
      <ul class="list">
        ${setTile('scale', '體重', lastW ? `最近 ${lastW.kg} kg，${shortDate(lastW.date)}${bmiOf(lastW.kg) ? `，BMI ${bmiOf(lastW.kg)}` : ''}` : '還沒有紀錄', `${state.weights.length} 筆`, 'data-weight-open')}
        ${setTile('ruler', '身高', '算 BMI 用', state.body.height ? `${state.body.height} cm` : '未填', 'data-set-height')}
        ${setTile('flag', '目標體重', '營養師或自己設定的目標', state.body.target ? `${state.body.target} kg` : '未填', 'data-set-target')}
        ${setTile('water', '每日喝水目標', '首頁的喝水進度依這個計算', `${state.waterGoal} ml`, 'data-set-water-goal')}
        ${setTile('info', '顯示估算熱量', '依食物代換表從份數換算，只是約略值', state.showKcal ? '開' : '關', `data-toggle-kcal aria-pressed="${state.showKcal}"`)}
        ${setTile('watch', '每日指標', activeMetrics().length ? activeMetrics().map((m) => m.name).join('、') : '睡眠、步數等手錶數值，可以自訂', `${activeMetrics().length} 個`, 'data-metrics-manage')}
      </ul>
      <h2 class="list-head">時間</h2>
      <ul class="list">${setTile('clock', '一天從幾點開始算', '在這之前記的東西算前一天，適合吃宵夜或輪班', state.dayStart ? `凌晨 ${state.dayStart} 點` : '午夜 0 點', 'data-set-day-start')}</ul>
      <h2 class="list-head">外觀</h2>
      <fieldset class="segbtn"><legend>主題</legend>
        <input type="radio" name="theme" id="th-system" value="system" ${theme === 'system' ? 'checked' : ''}><label for="th-system">跟隨系統</label>
        <input type="radio" name="theme" id="th-light" value="light" ${theme === 'light' ? 'checked' : ''}><label for="th-light">淺色</label>
        <input type="radio" name="theme" id="th-dark" value="dark" ${theme === 'dark' ? 'checked' : ''}><label for="th-dark">深色</label>
      </fieldset>
      <fieldset class="swatches"><legend>強調色</legend>
        ${ACCENTS.map((a) => `<input type="radio" name="accent" id="ac-${a.id}" value="${a.id}" ${a.id === accent ? 'checked' : ''}><label for="ac-${a.id}" style="--h: ${a.hue}"><span class="swatch" aria-hidden="true"></span>${a.name}</label>`).join('')}
      </fieldset>
      <h2 class="list-head">資料</h2>
      <p class="list-note">紀錄只存在這個瀏覽器。換手機、清除瀏覽器資料之前，先匯出備份。</p>
      <ul class="list">
        ${setTile('download', '匯出備份', '全部資料存成一個 JSON 檔，含照片', '', 'data-export-json')}
        ${setTile('table', '匯出紀錄表', '每一筆紀錄存成 CSV，可以用 Excel 開，給營養師看', '', 'data-export-csv')}
        <li><label class="tile"><span class="tile__lead">${icon('upload', 22)}</span><span class="tile__txt"><span class="tile__title">從備份還原</span><span class="tile__sub">選之前匯出的 JSON 檔，會取代目前的資料</span></span><span></span>
          <input class="visually-hidden" type="file" accept="application/json,.json" data-import-json></label></li>
        <li><div class="tile" role="group" aria-label="代換標準"><span class="tile__lead">${icon('info', 22)}</span><span class="tile__txt"><span class="tile__title">代換標準</span><span class="tile__sub">示範版本，待依營養師版本確認</span></span><span></span></div></li>
        ${setTile('back', '重新看一次使用引導', '', '', 'data-onboard-again')}
        ${setTile('close', '清除並重設示範資料', '目前的紀錄、日程、照片都會不見', '', 'data-reset')}
      </ul>`;
  };

  /* first-run guide: #welcome, four short steps, every step can be skipped */
  const STEPS = 4;
  const pageWelcome = () => {
    const s = ui.onboardStep ?? 0;
    topbar(`${s ? `<button class="icon-btn" type="button" data-onboard-go="${s - 1}" aria-label="上一步">${icon('back')}</button>` : ''}<h1>${['歡迎使用', '你的日程', '每週怎麼排', '身體與喝水'][s]}</h1>
      <button class="btn btn--text" type="button" data-onboard-done>略過</button>`);
    document.title = 'FitPlanner 開始使用';
    const progress = `<div class="steps" role="progressbar" aria-label="設定進度" aria-valuemin="1" aria-valuemax="${STEPS}" aria-valuenow="${s + 1}" aria-valuetext="第 ${s + 1} 步，共 ${STEPS} 步">${Array.from({ length: STEPS }, (_, i) => `<span class="${i <= s ? 'on' : ''}"></span>`).join('')}</div>`;
    const next = (label = '下一步') => `<div class="welcome__act"><button class="btn btn--wide" type="button" data-onboard-go="${s + 1}">${label}</button></div>`;
    if (s === 0) return `${progress}<section class="welcome">
        <div class="welcome__ring">${bigRing(0.62)}<div class="ring__center"><b>12</b><span>份可吃</span></div></div>
        <h2>照營養師開的份數吃</h2>
        <p>把營養師給的六大類份數放進來，每吃一餐就記幾份，隨時看到今天還能吃多少。</p>
        ${next('開始設定')}</section>`;
    if (s === 1) return `${progress}<section class="welcome welcome--left">
        <h2>營養師給你幾種日程？</h2>
        <p>上班、訓練、休假的份數常常不一樣。標「示範」的是範例份數，點一下改成營養師給你的；用不到的日程，打開後可以刪除。</p></section>
        <ul class="list">${state.plans.map((p) => `<li><button class="tile" type="button" data-edit-plan="${p.id}"><span class="tile__lead">${esc(p.name.slice(0, 1))}</span><span class="tile__txt"><span class="tile__title">${planTitle(p)}</span><span class="tile__sub">${planSummary(p)}</span></span><span class="tile__trail">${icon('right')}</span></button></li>`).join('')}
        <li><button class="tile" type="button" data-new-plan><span class="tile__lead">${icon('add', 22)}</span><span class="tile__txt"><span class="tile__title">新增日程</span></span><span></span></button></li></ul>
        ${next()}`;
    if (s === 2) return `${progress}<section class="welcome welcome--left">
        <h2>每週哪幾天用哪個日程？</h2>
        <p>之後每天會自動套用，臨時有變動再到首頁換。</p></section>
        <ul class="list">${[1, 2, 3, 4, 5, 6, 0].map((i) => `<li><button class="tile tile--compact" type="button" data-week="${i}"><span class="tile__lead tile__lead--day">${WEEKDAYS[i].slice(-1)}</span><span class="tile__txt"><span class="tile__title">${WEEKDAYS[i]}</span></span><span class="tile__trail">${esc(planById(state.week[i])?.name ?? state.plans[0].name)}</span></button></li>`).join('')}</ul>
        ${next()}`;
    const w = latestWeight();
    return `${progress}<form class="welcome welcome--left" data-onboard>
        <h2>最後，幾個數字</h2>
        <p>都可以先空著，之後在「個人」再填。</p>
        <div class="field-grid">
          <label class="field"><span>身高（cm）</span><input name="height" type="number" inputmode="decimal" min="100" max="230" step="0.5" value="${state.body.height ?? ''}"></label>
          <label class="field"><span>今天體重（kg）</span><input name="kg" type="number" inputmode="decimal" min="20" max="300" step="0.1" value="${weightOn(today())?.kg ?? ''}" placeholder="${w?.kg ?? ''}"></label>
          <label class="field"><span>目標體重（kg）</span><input name="target" type="number" inputmode="decimal" min="20" max="300" step="0.5" value="${state.body.target ?? ''}"></label>
          <label class="field"><span>每日喝水（ml）</span><input name="water" type="number" inputmode="numeric" min="500" max="6000" step="100" value="${state.waterGoal}"></label>
        </div>
        <p class="form-help" aria-live="polite" data-help></p>
        <div class="welcome__act"><button class="btn btn--wide" type="submit">完成，開始記錄</button></div>
      </form>`;
  };
  const finishOnboarding = () => { state.onboarded = true; save(); ui.onboardStep = 0; location.hash = '#home'; };

  /* add screen: #add/<meal>/<date> */
  const pageAdd = (meal, date) => {
    const where = (date === today() ? '' : longDate(date).split('，')[0]) + slotName(meal);
    topbar(`<a class="icon-btn" href="#${date === today() ? 'home' : 'diary'}" aria-label="返回">${icon('back')}</a><h1>新增${where}</h1>
      <button class="btn btn--text btn--sm" type="button" data-quick-add>直接填份數</button>`);
    document.title = `FitPlanner 新增${where}`;
    const tabs = [['foods', '代換食材'], ['recipes', '組合餐'], ['products', '我的商品'], ['recent', '最近']];
    return `${remainLine(date)}<div class="search"><label class="search__field"><span class="visually-hidden">搜尋食品或輸入條碼</span>${icon('search')}<input id="q" type="search" autocomplete="off" placeholder="搜尋白飯、便當，或輸入條碼" value="${esc(ui.query)}"></label>
        ${canScan ? `<button class="icon-btn" type="button" data-scan="search" aria-label="用相機掃條碼">${icon('barcode')}</button>` : ''}</div>
      <div class="tabbar" role="tablist" aria-label="食品來源">${tabs.map(([id, label]) => `<button type="button" role="tab" id="tab-${id}" aria-controls="add-results" aria-selected="${ui.addTab === id}" tabindex="${ui.addTab === id ? 0 : -1}" data-tab="${id}">${label}</button>`).join('')}</div>
      <div id="add-results" role="tabpanel" aria-labelledby="tab-${ui.addTab}">${addResults()}</div>`;
  };
  const recentItems = () => {
    const seen = new Set(), out = [];
    for (let i = state.logs.length - 1; i >= 0 && out.length < 10; i--) {
      const r = state.logs[i].ref;
      if (!r) continue;
      const k = `${r.kind}:${r.id}:${r.amount}`;
      if (seen.has(k)) continue;
      const src = sourceOf(r.kind, r.id);
      if (!src) continue;
      seen.add(k); out.push({ r, src });
    }
    return out;
  };
  const isBarcode = (s) => /^\d{8,14}$/.test(s);
  const addResults = () => {
    const q = ui.query.trim();
    // a barcode in the search box looks only in the products the user has bound, on every tab
    if (isBarcode(q)) {
      const hit = state.products.filter((p) => p.barcode === q);
      if (!hit.length) return `<div class="state">${icon('barcode', 40)}<h2>食品庫裡還沒有這個條碼</h2><p>照包裝背面的營養標示填一次，之後掃這個條碼就會直接出現。</p><button class="btn btn--tonal" type="button" data-new-product="${q}">${icon('add')}用營養標示新增</button></div>`;
      return `<h2 class="results-head">條碼 ${q}</h2><ul class="list">${hit.map((p) => `<li><button class="tile" type="button" data-pick="product:${p.id}"><span class="tile__lead">${esc(p.name.slice(0, 1))}</span><span class="tile__txt"><span class="tile__title">${esc(p.name)}</span><span class="tile__sub">${productSub(p)}</span></span><span class="tile__trail">${icon('add-circle')}</span></button></li>`).join('')}</ul>`;
    }
    const match = (name, cat) => !q || name.includes(q) || (cat && CAT[cat].name.includes(q));
    const from = (label) => (q ? `${label}，` : '');
    const src = {
      foods: () => FOOD_LIST.filter((f) => match(f.name, f.cat)).map((f) => ({ key: `food:${f.id}`, lead: `<span class="tile__lead tile__lead--sq" data-cat="${f.cat}">${CAT[f.cat].short.slice(0, 2)}</span>`, title: f.name, sub: `${from('代換食材')}${foodSub(f)}，${CAT[f.cat].short}` })),
      recipes: () => state.recipes.filter((rc) => match(rc.name)).map((rc) => ({ key: `recipe:${rc.id}`, lead: `<span class="tile__lead">${icon('recipe', 22)}</span>`, title: esc(rc.name), sub: `${from('組合餐')}1 人份：${exText(recipeEx(rc))}` })),
      products: () => state.products.filter((p) => match(p.name) || (p.barcode && p.barcode.includes(q))).map((p) => ({ key: `product:${p.id}`, lead: `<span class="tile__lead">${esc(p.name.slice(0, 1))}</span>`, title: esc(p.name), sub: `${from('我的商品')}${productSub(p)}` })),
      recent: () => recentItems().filter(({ src: s }) => match(s.name)).map(({ r, src: s }) => ({ key: `${r.kind}:${r.id}:${r.amount}`, lead: r.kind === 'food' ? `<span class="tile__lead tile__lead--sq" data-cat="${s.cat}">${CAT[s.cat].short.slice(0, 2)}</span>` : r.kind === 'recipe' ? `<span class="tile__lead">${icon('recipe', 22)}</span>` : `<span class="tile__lead">${esc(s.name.slice(0, 1))}</span>`, title: esc(s.name), sub: `上次 ${r.amount} ${esc(s.unit || '人份')}` })),
    };
    // 有關鍵字就搜全部來源（不管停在哪個分頁），免得自己存過的商品搜不到又重建一次
    const items = q ? [...src.foods(), ...src.recipes(), ...src.products()] : src[ui.addTab]();
    if (!items.length && ui.addTab === 'recipes' && !q) return `<div class="state">${icon('recipe', 40)}<h2>還沒有組合餐</h2><p>把常吃的便當、早餐組合存起來，之後一次記完。</p><button class="btn btn--tonal" type="button" data-new-recipe>${icon('add')}新增組合餐</button></div>`;
    if (!items.length) {
      if (ui.addTab === 'recent' && !q) return `<div class="state">${icon('diary', 40)}<h2>還沒有最近新增</h2><p>從代換食材或我的商品記過的東西，會出現在這裡。</p></div>`;
      return `<div class="state">${icon('search', 40)}<h2>找不到「${esc(q)}」</h2><p>知道幾份就直接填；包裝上有營養標示，可以存成商品，下次直接選。</p>
        <div class="state__acts"><button class="btn" type="button" data-quick-add="${esc(q)}">${icon('add')}直接填份數</button><button class="btn btn--text" type="button" data-new-product>用營養標示新增</button></div></div>`;
    }
    return `<h2 class="results-head">${q ? `搜尋結果（全部來源，${items.length} 項）` : (ui.addTab === 'recent' ? '最近新增' : '全部')}</h2>
      <ul class="list">${items.map((it) => `<li><button class="tile" type="button" data-pick="${it.key}">${it.lead}<span class="tile__txt"><span class="tile__title">${it.title}</span><span class="tile__sub">${it.sub}</span></span><span class="tile__trail">${icon('add-circle')}</span></button></li>`).join('')}</ul>`;
  };

  /* ---------- router ---------- */
  const route = () => {
    const [name, a, b] = (location.hash || '#home').slice(1).split('/');
    return { name: ['home', 'diary', 'library', 'profile', 'add', 'welcome'].includes(name) ? name : 'home', a, b };
  };
  const render = (keepScroll = true) => {
    const r = route();
    const y = window.scrollY;
    let html = '';
    if (r.name === 'home') html = pageHome();
    if (r.name === 'diary') html = pageDiary();
    if (r.name === 'library') html = pageLibrary();
    if (r.name === 'profile') html = pageProfile();
    if (r.name === 'add') html = pageAdd(hasSlot(r.a) ? r.a : defaultMeal(r.b || today()), r.b || today());
    if (r.name === 'welcome') html = pageWelcome();
    $('#main').innerHTML = html;
    $('#fab').hidden = r.name !== 'home';
    document.body.classList.toggle('is-onboarding', r.name === 'welcome');
    const navName = r.name === 'add' ? ((r.b && r.b !== today()) ? 'diary' : 'home') : r.name;
    $$('.navbar a').forEach((n) => { if (n.dataset.nav === navName) n.setAttribute('aria-current', 'page'); else n.removeAttribute('aria-current'); });
    if (keepScroll) window.scrollTo(0, y);
  };
  let lastRoute = '';
  window.addEventListener('hashchange', () => {
    const now = location.hash;
    if (!now.startsWith('#add')) ui.query = '';
    render(false);
    window.scrollTo(0, 0);
    if (lastRoute && now !== lastRoute) $('#main').focus({ preventScroll: true });
    lastRoute = now;
  });

  /* ---------- sheets and dialogs ---------- */
  const sheet = $('#sheet');
  let sheetReturn = null;
  // titleFocus：只是要按按鈕（改份數）的表單，焦點放標題，手機不會一打開就跳鍵盤
  const openSheet = (html, titleFocus = false) => {
    sheetReturn = document.activeElement;
    $('#sheet-body').innerHTML = html;
    if (!sheet.open) sheet.showModal();
    const title = sheet.querySelector('#sheet-title');
    if (titleFocus && title) { title.tabIndex = -1; title.focus(); return; }
    const f = sheet.querySelector('input, select, button.tile, .btn');
    f?.focus();
  };
  const closeSheet = () => { if (sheet.open) sheet.close(); };
  sheet.addEventListener('close', () => { sheetReturn?.isConnected && sheetReturn.focus(); });
  sheet.addEventListener('click', (e) => { if (e.target === sheet) closeSheet(); });

  $('#scanner').addEventListener('close', stopScan);
  const alertDlg = $('#alert');
  const ask = (title, body, okLabel, extra = '') => new Promise((resolve) => {
    $('#alert-body').innerHTML = `<h2 id="alert-title">${title}</h2>${body ? `<p>${body}</p>` : ''}${extra}
      <div class="sheet__actions"><button class="btn btn--text" value="cancel" type="submit">取消</button><button class="btn btn--text" value="ok" type="submit">${okLabel}</button></div>`;
    alertDlg.returnValue = '';
    alertDlg.showModal();
    alertDlg.querySelector('input')?.focus();
    alertDlg.addEventListener('close', () => resolve(alertDlg.returnValue === 'ok' ? (alertDlg.querySelector('input, select')?.value ?? true) : null), { once: true });
  });

  /* meal picker (FAB) */
  const mealSheet = () => openSheet(`<h2 id="sheet-title">新增到哪一餐</h2><p class="sheet__sub">今天，${longDate(today()).split('，')[1]}，${esc(planFor(today()).name)}</p>
    <ul class="list">${slotsFor(today()).map((m) => `<li><a class="tile" href="#add/${m.id}/${today()}">
      <span class="tile__lead">${icon(m.icon, 22)}</span>
      <span class="tile__txt"><span class="tile__title">${m.name}</span><span class="tile__sub">${mealCats(planFor(today()), m.id)}</span></span>
      <span class="tile__trail">${fmt(mealEaten(today(), m.id))} / ${fmt(mealTarget(today(), m.id))} 份</span></a></li>`).join('')}</ul>`);

  /* quantity sheet (meal detail) */
  const qtySheet = (kind, id, amount) => {
    const r = route();
    const meal = r.name === 'add' && hasSlot(r.a) ? r.a : null;
    const date = r.name === 'add' ? (r.b || today()) : today();
    if (kind === 'food') {
      const f = FOODS.find((x) => x.id === id);
      openSheet(`<form data-qty="food:${f.id}">
        <h2 id="sheet-title">${f.name}</h2><p class="sheet__sub">${CAT[f.cat].name}${f.lv ? `（${lvOf(f.cat, f.lv).name}）` : ''}，1 份 ${f.note ? `${f.note} ` : ''}${f.per} ${f.unit}，約 ${catKcal(f.cat, f.lv)} kcal</p>
        ${mealSelect(meal, date)}
        <div class="field-row">
          <label class="field"><span>數量</span><input name="amount" type="number" inputmode="decimal" min="0" step="any" value="${amount ?? (f.pc ? 1 : f.per)}" required></label>
          <label class="field"><span>單位</span><select name="unit">${f.pc ? `<option value="pc" ${amount == null ? 'selected' : ''}>${f.pc.name}（${f.pc.g} ${f.unit}）</option>` : ''}<option value="raw" ${amount != null ? 'selected' : ''}>${f.unit}</option><option value="serv">份</option></select></label>
        </div>
        <div class="calc" data-calc></div>
        <p class="form-help" aria-live="polite" data-help></p>
        <button class="btn btn--wide" type="submit">${icon('add')}加入</button>
        <input type="hidden" name="date" value="${date}">
      </form>`);
    } else {
      const p = sourceOf(kind, id);
      if (!p) return;
      const unit = p.unit || '人份';
      const ex = kind === 'recipe' ? recipeEx(p) : p.ex;
      openSheet(`<form data-qty="${kind}:${p.id}">
        <h2 id="sheet-title">${esc(p.name)}</h2><p class="sheet__sub">1 ${esc(unit)}：${exText(ex)}${kind === 'recipe' ? `。${esc(recipeText(p))}` : ''}</p>
        ${mealSelect(meal, date)}
        <div class="field-row">
          <label class="field"><span>數量</span><input name="amount" type="number" inputmode="decimal" min="0" step="0.5" value="${amount ?? 1}" required></label>
          <label class="field"><span>單位</span><select name="unit"><option value="raw">${esc(unit)}</option></select></label>
        </div>
        <div class="calc" data-calc></div>
        <p class="form-help" aria-live="polite" data-help></p>
        <button class="btn btn--wide" type="submit">${icon('add')}加入</button>
        <input type="hidden" name="date" value="${date}">
      </form>`);
    }
    updateCalc();
  };
  const mealSelect = (meal, date) => {
    const list = slotsFor(date);
    const pick = meal || defaultMeal(date);
    if (hasSlot(pick) && !list.some((m) => m.id === pick)) list.push(slot(pick));
    return `<label class="field"><span>餐次</span><select name="meal">${list.map((m) => `<option value="${m.id}" ${m.id === pick ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select></label>`;
  };
  // 依現在時間猜餐次；當天日程沒有那一餐，就用日程裡依時段排序最接近的一餐
  const defaultMeal = (date = today()) => {
    const order = planFor(date).order.filter(hasSlot);
    if (!order.length) return 'breakfast';
    const h = new Date().getHours();
    const guess = h < 10 ? 'breakfast' : h < 14 ? 'lunch' : h < 17 ? 'snack' : h < 21 ? 'dinner' : 'snack';
    if (order.includes(guess)) return guess;
    return order[Math.min(order.length - 1, Math.floor(Math.max(0, h - 6) / 16 * order.length))];
  };

  const entriesFor = (kind, id, amount, unit) => {
    if (kind === 'food') {
      const f = FOODS.find((x) => x.id === id);
      const grams = unit === 'serv' ? amount * f.per : unit === 'pc' ? amount * f.pc.g : amount;
      const s = half(grams / f.per);
      const q = unit === 'pc' ? `${fmt(amount)} ${f.pc.name}` : `${Math.round(grams)} ${f.unit}`;
      return { ref: { kind, id, amount: Math.round(grams) }, entries: s > 0 ? [{ cat: f.cat, s, src: `${f.name} ${q}`, nm: f.name, q, ...(f.lv ? { lv: f.lv } : {}) }] : [], name: f.name, raw: grams / f.per };
    }
    const p = sourceOf(kind, id);
    const ex = kind === 'recipe' ? recipeEx(p) : p.ex;
    const u = p.unit || '人份';
    // 有營養標示的商品、組合餐：每類的熱量另外算好存進 k，不用份數 × 標準熱量
    const kc = kind === 'recipe' ? recipeKcalByCat(p) : productKcal(p) != null ? splitKcal(p.ex, productKcal(p)) : null;
    return { ref: { kind, id, amount }, entries: Object.entries(ex).map(([cat, s]) => ({ cat, s: half(s * amount), src: `${p.name} ${amount} ${u}`, nm: p.name, q: `${amount} ${u}`, ...(kc?.[cat] != null ? { k: Math.round(kc[cat] * amount) } : {}) })).filter((e) => e.s > 0), name: p.name };
  };
  // 商品 1 單位的標示熱量（每份熱量 × 本包裝份數）；沒填標示就是 null
  const productKcal = (p) => (p?.label && p.label.kcal >= 0 ? p.label.kcal * (p.label.servings || 1) : null);
  // 把一個總熱量依各類「份數 × 標準熱量」的比例分給各類
  const splitKcal = (ex, total) => {
    const w = Object.fromEntries(Object.entries(ex).map(([c, s]) => [c, s * KCAL[c]]));
    const all = Object.values(w).reduce((a, b) => a + b, 0) || 1;
    return Object.fromEntries(Object.entries(w).map(([c, v]) => [c, (total * v) / all]));
  };
  // 組合餐每類的熱量：食材用它的脂肪等級，商品有標示就用標示
  const itemKcalByCat = (it) => {
    const src = sourceOf(it.kind, it.id);
    if (!src) return {};
    if (it.kind === 'food') return { [src.cat]: (it.amount / src.per) * catKcal(src.cat, src.lv) };
    const pk = productKcal(src);
    if (pk != null) return Object.fromEntries(Object.entries(splitKcal(src.ex, pk)).map(([c, v]) => [c, v * it.amount]));
    return Object.fromEntries(Object.entries(src.ex).map(([c, s]) => [c, s * it.amount * KCAL[c]]));
  };
  const recipeKcalByCat = (rc) => {
    const t = {};
    rc.items.forEach((it) => Object.entries(itemKcalByCat(it)).forEach(([c, v]) => { t[c] = (t[c] || 0) + v; }));
    return t;
  };
  /* nutrition label → servings
     每類 1 份的標準營養素（衛福部食物代換表；豆魚蛋肉用中脂、乳品用全脂）。
     換算順序照營養師看包裝標示的估法：乳品或水果先扣，碳水算全穀雜糧（每份順便扣 2g 蛋白質），
     剩下的蛋白質算豆魚蛋肉（每份扣 5g 脂肪），剩下的脂肪算油脂。蔬菜無法從標示判斷，不自動算。 */
  const EXCH = {
    grain: { c: 15, p: 2, f: 0, kcal: 70 }, protein: { c: 0, p: 7, f: 5, kcal: 75 }, veg: { c: 5, p: 1, f: 0, kcal: 25 },
    fruit: { c: 15, p: 0, f: 0, kcal: 60 }, dairy: { c: 12, p: 8, f: 8, kcal: 150 }, fat: { c: 0, p: 0, f: 5, kcal: 45 },
  };
  const LABEL_KINDS = { mixed: '一般食品（便當、飯糰、麵包、零食、含糖飲料）', dairy: '乳品（鮮奶、優酪乳、起司）', fruit: '水果製品（果汁、果乾）' };
  const labelToEx = ({ p, f, c, kind }) => {
    let P = p, F = f, C = c;
    const raw = {};
    if (kind === 'dairy' && P > 0) { raw.dairy = P / 8; P = 0; C -= 12 * raw.dairy; F -= 8 * raw.dairy; }
    if (kind === 'fruit' && C > 0) { raw.fruit = C / 15; C = 0; }
    if (C > 0) { raw.grain = C / 15; P -= 2 * raw.grain; }
    if (P > 0) { raw.protein = P / 7; F -= 5 * raw.protein; }
    if (F > 0) raw.fat = F / 5;
    const ex = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, half(v)]).filter(([, v]) => v > 0));
    return { raw, ex };
  };
  const exKcal = (ex) => Object.entries(ex).reduce((a, [k, v]) => a + v * EXCH[k].kcal, 0);
  const sourceOf = (kind, id) => (kind === 'food' ? FOODS.find((f) => f.id === id) : kind === 'recipe' ? state.recipes.find((r) => r.id === id) : state.products.find((p) => p.id === id));
  // 組合餐的份數：先用原始值加總，最後每類才取到 0.5，避免每樣食材各自四捨五入造成誤差
  const itemRaw = (it) => {
    const src = sourceOf(it.kind, it.id);
    if (!src) return {};
    if (it.kind === 'food') return { [src.cat]: it.amount / src.per };
    return Object.fromEntries(Object.entries(src.ex).map(([c, s]) => [c, s * it.amount]));
  };
  const recipeRaw = (rc) => {
    const t = {};
    rc.items.forEach((it) => Object.entries(itemRaw(it)).forEach(([c, s]) => { t[c] = (t[c] || 0) + s; }));
    return t;
  };
  const recipeEx = (rc) => Object.fromEntries(Object.entries(recipeRaw(rc)).map(([c, s]) => [c, half(s)]).filter(([, s]) => s > 0));
  const itemLabel = (it) => { const s = sourceOf(it.kind, it.id); return s ? `${s.name} ${it.amount} ${s.unit}` : '已刪除的食材'; };
  const recipeText = (rc) => rc.items.map(itemLabel).join('、');
  const updateCalc = () => {
    const form = sheet.querySelector('form[data-qty]');
    if (!form) return;
    const [kind, id] = form.dataset.qty.split(':');
    const amount = parseFloat(form.amount.value);
    const out = form.querySelector('[data-calc]');
    if (!(amount > 0)) { out.innerHTML = '<p>輸入數量後，這裡會換算成份數</p>'; return; }
    const res = entriesFor(kind, id, amount, form.unit.value);
    const left = remainOf(form.date.value);
    out.innerHTML = res.entries.length
      ? res.entries.map((e) => { const after = left[e.cat] - e.s; return `<p><span>${CAT[e.cat].name}<small class="calc__left ${after < 0 ? 'is-over' : ''}">加入後${leftText(after)} 份</small></span><strong>${fmt(e.s)} 份</strong></p>`; }).join('') + (res.raw != null && Math.abs(res.raw - half(res.raw)) > 0.01 ? `<p><span>精確值 ${Math.round(res.raw * 100) / 100} 份，取到 0.5</span><span></span></p>` : '')
      : '<p>不到 0.5 份，可以略過不記</p>';
  };

  /* quick add sheet */
  const quickSheet = (name = '') => {
    const r = route();
    const date = r.name === 'add' ? (r.b || today()) : today();
    const meal = hasSlot(r.a) ? r.a : defaultMeal(date);
    openSheet(`<form data-quick>
      <h2 id="sheet-title">直接填份數</h2><p class="sheet__sub">沒有營養標示的便當、外食，照營養師教的估份數直接填。</p>
      ${remainLine(date)}
      ${mealSelect(meal, date)}
      <label class="field"><span>吃了什麼 *</span><input name="name" type="text" autocomplete="off" required placeholder="例如：雞腿便當" value="${esc(name)}"></label>
      <div class="field-grid">${CATS.map((c) => `<label class="field"><span>${c.short}（份）</span><input name="${c.id}" type="number" inputmode="decimal" min="0" step="0.5" placeholder="0"></label>`).join('')}</div>
      <div class="field-row field-row--even">${['protein', 'dairy'].map((c) => `<label class="field"><span>${CAT[c].short}脂肪</span><select name="lv-${c}">${FAT_LV[c].map((x) => `<option value="${x.id}" ${x.id === DEFAULT_LV[c] ? 'selected' : ''}>${x.name} ${x.kcal} kcal</option>`).join('')}</select></label>`).join('')}</div>
      <p class="form-help" aria-live="polite" data-help></p>
      <button class="btn btn--wide" type="submit">${icon('add')}加入</button>
      <input type="hidden" name="date" value="${date}">
    </form>`);
    if (name) sheet.querySelector('[name="grain"]').focus();
  };

  /* edit sheet (tap a card) */
  const editSheet = (id) => {
    const grp = groupOf(id);
    if (grp.length > 1) return groupSheet(grp);
    const l = grp[0];
    if (!l) return;
    openSheet(`<form data-edit="${l.id}">
      <h2 id="sheet-title">${esc(itemName(l))}</h2><p class="sheet__sub">${CAT[l.cat].name}${itemQty(l) ? `，${esc(itemQty(l))}` : ''}，${longDate(l.date)}</p>
      <div class="stepper"><button class="icon-btn" type="button" data-edit-step="-0.5" aria-label="減 0.5 份"><svg width="24" height="24" aria-hidden="true"><path d="M5 12h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
        <output name="s" aria-live="polite">${fmt(l.s)} 份</output>
        <button class="icon-btn" type="button" data-edit-step="0.5" aria-label="加 0.5 份">${icon('add')}</button></div>
      <input type="hidden" name="servings" value="${l.s}">
      ${l.k != null ? `<p class="list-note list-note--flush">熱量依營養標示，約 ${Math.round(l.k)} kcal。</p>` : lvPicker(l.cat, l.lv)}
      ${mealSelect(l.meal, l.date)}
      ${nameField(l)}
      <div class="sheet__actions"><button class="btn btn--text" type="button" data-delete="${l.id}">刪除</button><button class="btn" type="submit">儲存</button></div>
    </form>`, true);
  };
  /* 一個品項有好幾類（便當、組合餐、快速新增）：一起改餐次、各類份數、脂肪等級，或整個刪掉 */
  const groupSheet = (ls) => {
    const l = ls[0];
    openSheet(`<form data-edit-group="${l.id}">
      <h2 id="sheet-title">${esc(itemName(l))}</h2><p class="sheet__sub">${itemQty(l) ? `${esc(itemQty(l))}，` : ''}${longDate(l.date)}</p>
      <ul class="glist">${ls.map((x) => `<li data-cat="${x.cat}">
        <span class="glist__name">${CAT[x.cat].short}</span>
        <span class="glist__step"><button class="icon-btn" type="button" data-gstep="${x.id}|-0.5" aria-label="${CAT[x.cat].short}減 0.5 份"><svg width="24" height="24" aria-hidden="true"><path d="M5 12h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
          <output data-gout="${x.id}" aria-live="polite">${fmt(x.s)} 份</output>
          <button class="icon-btn" type="button" data-gstep="${x.id}|0.5" aria-label="${CAT[x.cat].short}加 0.5 份">${icon('add')}</button></span>
        <input type="hidden" name="s.${x.id}" value="${x.s}">
        ${FAT_LV[x.cat] && x.k == null ? `<div class="glist__lv">${lvPicker(x.cat, x.lv, `lv.${x.id}`)}</div>` : ''}
      </li>`).join('')}</ul>
      ${ls.some((x) => x.k != null) ? '<p class="list-note list-note--flush">熱量已依食材或營養標示算好，份數改了會等比例調整。</p>' : ''}
      ${mealSelect(l.meal, l.date)}
      ${nameField(l)}
      <div class="sheet__actions"><button class="btn btn--text" type="button" data-delete-group="${l.id}">刪除整個品項</button><button class="btn" type="submit">儲存</button></div>
    </form>`, true);
  };
  const setName = (l, v) => { const nm = v.trim(); if (nm && nm !== (l.nm || l.src)) l.nm = nm; else if (!nm) delete l.nm; };
  // 品項名稱：從食品庫加的已經有名字；舊紀錄沒有，可以在這裡補
  const nameField = (l) => `<label class="field"><span>吃了什麼</span><input name="nm" maxlength="40" value="${esc(itemName(l) === CAT[l.cat].name && !l.nm ? '' : itemName(l))}" placeholder="例如：雞腿便當"></label>`;
  // 豆魚蛋肉、乳品的脂肪等級；其他類回傳空字串
  const lvPicker = (cat, cur, name = 'lv') => {
    const list = FAT_LV[cat];
    if (!list) return '';
    const pick = cur || DEFAULT_LV[cat];
    return `<fieldset class="seg seg--lv" aria-label="${CAT[cat].short}的脂肪等級">${list.map((x) => `<label><input type="radio" name="${name}" value="${x.id}" ${x.id === pick ? 'checked' : ''}><span>${x.name}<small>${x.kcal} kcal</small></span></label>`).join('')}</fieldset>
      <p class="list-note list-note--flush">${list.map((x) => `${x.name}：${x.hint}`).join('。')}。</p>`;
  };

  /* photos and note for a meal or a whole day */
  const noteSheet = (key) => {
    const [date, part] = key.split('|');
    const n = noteOf(key);
    ui.draft = { key, photos: (n?.photos || []).filter(photoSrc) };
    const what = part === 'day' ? '這天' : slotName(part);
    openSheet(`<form data-note="${key}">
      <h2 id="sheet-title">${what}的照片與備註</h2><p class="sheet__sub">${longDate(date)}</p>
      <div class="photos" data-photos>${photoStrip()}</div>
      <label class="field field--area"><span>備註</span><textarea name="text" rows="4" maxlength="500" placeholder="${part === 'day' ? '例如：下午重訓一小時，睡不到 6 小時' : '例如：公司便當，白飯只吃一半'}">${esc(n?.text || '')}</textarea></label>
      <p class="form-help" aria-live="polite" data-help></p>
      <div class="sheet__actions">${n ? '<button class="btn btn--text" type="button" data-note-clear>全部清除</button>' : ''}<button class="btn" type="submit">儲存</button></div>
    </form>`);
    sheet.querySelector('textarea').focus();
  };
  const photoStrip = () => ui.draft.photos.map((src, i) => `<figure class="photo">
      <img src="${esc(photoSrc(src))}" alt="第 ${i + 1} 張照片" width="88" height="88">
      <button class="photo__del" type="button" data-photo-del="${i}" aria-label="移除第 ${i + 1} 張照片">${icon('close', 16)}</button>
    </figure>`).join('') + (ui.draft.photos.length < MAX_PHOTOS ? `<label class="photo-add">
      <input class="visually-hidden" type="file" accept="image/*" multiple data-photo-input>
      ${icon('camera', 24)}<span>加照片</span></label>` : '');
  const refreshPhotos = () => { const el = sheet.querySelector('[data-photos]'); if (el) el.innerHTML = photoStrip(); };

  /* day plan: pick for one date, weekly default, editor */
  const planTile = (p, attr, on, isDefault) => `<li><button class="tile" type="button" ${attr} aria-pressed="${on}">
      <span class="tile__lead">${esc(p.name.slice(0, 1))}</span>
      <span class="tile__txt"><span class="tile__title">${esc(p.name)}${isDefault ? '（預設）' : ''}</span><span class="tile__sub">${planSummary(p)}</span></span>
      <span class="tile__trail">${on ? icon('check') : ''}</span></button></li>`;
  const planPickSheet = (date) => {
    const cur = planFor(date).id, def = weekPlanId(date);
    openSheet(`<h2 id="sheet-title">${date === today() ? '今天' : longDate(date).split('，')[0]}的日程</h2>
      <p class="sheet__sub">${WEEKDAYS[parse(date).getDay()]}預設是「${esc(planById(def)?.name ?? '')}」。在這裡換只影響這一天。</p>
      <ul class="list">${state.plans.map((p) => planTile(p, `data-set-plan="${date}|${p.id}"`, p.id === cur, p.id === def)).join('')}</ul>
      <div class="sheet__actions"><a class="btn btn--text" href="#profile">編輯日程範本</a></div>`);
  };
  const weekSheet = (i) => openSheet(`<h2 id="sheet-title">每${WEEKDAYS[i]}</h2><p class="sheet__sub">之後每${WEEKDAYS[i]}都先套用這個日程，單日仍可以臨時換。</p>
    <ul class="list">${state.plans.map((p) => planTile(p, `data-set-week="${i}|${p.id}"`, p.id === state.week[i], false)).join('')}</ul>`);
  /* plan editor: one card per meal, meals can be added, renamed, reordered and removed.
     Edits live in ui.plan until 儲存, so 取消 (closing the sheet) leaves the plan untouched. */
  const planEditor = (id) => {
    const src = id ? planById(id) : { name: '新日程', order: [...planFor(today()).order], meals: planFor(today()).meals };
    ui.plan = { id, name: src.name, order: src.order.filter(hasSlot), meals: JSON.parse(JSON.stringify(src.meals)), names: {}, fresh: {}, fat: { ...(src.fat || {}) } };
    openSheet(planEditorHtml());
    updatePlanSums();
  };
  const draftName = (sid) => ui.plan.names[sid] ?? ui.plan.fresh[sid]?.name ?? slotName(sid);
  const draftIcon = (sid) => ui.plan.fresh[sid]?.icon ?? slot(sid).icon;
  const planEditorHtml = () => {
    const P = ui.plan, n = P.order.length;
    const unused = Object.entries(state.slots).filter(([sid]) => !P.order.includes(sid)).map(([, s]) => s.name);
    return `<form data-plan="${P.id || 'new'}">
      <h2 id="sheet-title">${P.id ? '編輯日程' : '新增日程'}</h2><p class="sheet__sub">照營養師開的飲食計畫，決定這天有哪幾餐，再填每一餐各類幾份。空白是 0。</p>
      <label class="field"><span>名稱 *</span><input name="name" type="text" autocomplete="off" required value="${esc(P.name)}"></label>
      <ol class="pslots">${P.order.map((sid, i) => `<li><fieldset class="pslot" data-slot="${sid}">
        <legend class="visually-hidden">${esc(draftName(sid))}</legend>
        <div class="pslot__head">
          <span class="pslot__icon">${icon(draftIcon(sid), 22)}</span>
          <input class="pslot__name" name="slotname.${sid}" type="text" autocomplete="off" maxlength="8" value="${esc(draftName(sid))}" aria-label="第 ${i + 1} 餐的名稱" required>
          <span class="pslot__sum" data-col="${sid}"></span>
          <button class="icon-btn" type="button" data-slot-move="${i}|-1" aria-label="${esc(draftName(sid))}往前移" ${i === 0 ? 'disabled' : ''}>${icon('up', 20)}</button>
          <button class="icon-btn" type="button" data-slot-move="${i}|1" aria-label="${esc(draftName(sid))}往後移" ${i === n - 1 ? 'disabled' : ''}>${icon('down', 20)}</button>
          <button class="icon-btn" type="button" data-slot-del="${i}" aria-label="從這個日程移除${esc(draftName(sid))}" ${n <= 1 ? 'disabled' : ''}>${icon('close', 20)}</button>
        </div>
        <div class="pslot__grid">${CATS.map((c) => {
          const v = P.meals[sid]?.[c.id] || 0;
          return `<label class="pcell" data-cat="${c.id}"><span>${c.short}</span><input name="${sid}.${c.id}" type="number" inputmode="decimal" min="0" step="0.5" value="${v ? fmt(v) : ''}" placeholder="0" aria-label="${esc(draftName(sid))}，${c.name}份數"></label>`;
        }).join('')}</div>
      </fieldset></li>`).join('')}</ol>
      ${n < MAX_SLOTS ? `<div class="slot-add">
        <label class="field"><span>新增餐次</span><input name="newslot" type="text" autocomplete="off" maxlength="8" list="slot-names" placeholder="例如：早點心、訓練後、宵夜"></label>
        <datalist id="slot-names">${unused.map((s) => `<option value="${esc(s)}"></option>`).join('')}</datalist>
        <button class="btn btn--tonal" type="button" data-slot-add>${icon('add')}加入</button>
      </div>` : `<p class="list-note list-note--flush">一天最多 ${MAX_SLOTS} 餐。</p>`}
      <div class="ptotal"><span>全天</span><span data-all></span></div>
      <fieldset class="pfat">
        <legend>脂肪等級（算熱量用，選填）</legend>
        <p class="list-note list-note--flush">營養師有指定的話再填，沒填的豆魚蛋肉算中脂、乳品算全脂。</p>
        <div class="field-grid field-grid--3">
          <label class="field"><span>低脂豆魚蛋肉</span><input name="fat.pLow" type="number" inputmode="decimal" min="0" step="0.5" placeholder="0" value="${P.fat.pLow ? fmt(P.fat.pLow) : ''}"></label>
          <label class="field"><span>高脂豆魚蛋肉</span><input name="fat.pHigh" type="number" inputmode="decimal" min="0" step="0.5" placeholder="0" value="${P.fat.pHigh ? fmt(P.fat.pHigh) : ''}"></label>
          <label class="field"><span>低脂乳品</span><input name="fat.dLow" type="number" inputmode="decimal" min="0" step="0.5" placeholder="0" value="${P.fat.dLow ? fmt(P.fat.dLow) : ''}"></label>
        </div>
        <p class="ptotal"><span>全天約</span><span data-kcal></span></p>
      </fieldset>
      <p class="list-note list-note--flush">改餐次名稱會套用到所有日程和過去的紀錄。只想在這個日程用別的名稱，就移除再新增一餐。</p>
      <p class="form-help" aria-live="polite" data-help></p>
      <div class="sheet__actions">${P.id && state.plans.length > 1 ? `<button class="btn btn--text" type="button" data-delete-plan="${P.id}">刪除日程</button>` : ''}<button class="btn" type="submit">儲存</button></div>
    </form>`;
  };
  // copy what's typed in the sheet into ui.plan before re-rendering it
  const syncPlanDraft = (form) => {
    const P = ui.plan;
    P.name = form.name.value;
    P.order.forEach((sid) => {
      const nm = form[`slotname.${sid}`]?.value.trim();
      if (nm != null) { if (P.fresh[sid]) P.fresh[sid].name = nm || P.fresh[sid].name; else if (nm && nm !== slotName(sid)) P.names[sid] = nm; else delete P.names[sid]; }
    });
    P.meals = readPlan(form);
    P.fat = readFat(form);
  };
  const readFat = (form) => Object.fromEntries(['pLow', 'pHigh', 'dLow'].map((k) => [k, Math.max(0, half(parseFloat(form[`fat.${k}`]?.value) || 0))]).filter(([, v]) => v > 0));
  const rerenderPlan = (focusSel) => {
    $('#sheet-body').innerHTML = planEditorHtml();
    updatePlanSums();
    (sheet.querySelector(focusSel) || sheet.querySelector('[name="newslot"]') || sheet.querySelector('[name="name"]'))?.focus();
  };
  const readPlan = (form) => Object.fromEntries(ui.plan.order.map((sid) => [sid, Object.fromEntries(CATS.map((c) => [c.id, Math.max(0, half(parseFloat(form[`${sid}.${c.id}`]?.value) || 0))]).filter(([, v]) => v > 0))]));
  const updatePlanSums = () => {
    const form = sheet.querySelector('form[data-plan]');
    if (!form) return;
    const p = { order: ui.plan.order, meals: readPlan(form) };
    ui.plan.order.forEach((sid) => { form.querySelector(`[data-col="${sid}"]`).textContent = `${fmt(planMeal(p, sid))} 份`; });
    form.querySelector('[data-all]').textContent = CATS.map((c) => `${c.short} ${fmt(planCat(p, c.id))}`).join('，') + `，共 ${fmt(planTotal(p))} 份`;
    p.fat = readFat(form);
    form.querySelector('[data-kcal]').textContent = `${Math.round(planKcal(p)).toLocaleString('zh-TW')} kcal${fatOver(p) ? '（低脂、高脂份數超過總份數）' : ''}`;
  };
  // 日程的目標熱量：豆魚蛋肉、乳品依營養師指定的脂肪等級份數，其餘用中脂、全脂
  const planKcal = (p) => CATS.reduce((a, c) => {
    const n = planCat(p, c.id), f = p.fat || {};
    if (c.id === 'protein') { const lo = Math.min(f.pLow || 0, n), hi = Math.min(f.pHigh || 0, n - lo); return a + lo * 55 + hi * 120 + (n - lo - hi) * 75; }
    if (c.id === 'dairy') { const lo = Math.min(f.dLow || 0, n); return a + lo * 120 + (n - lo) * 150; }
    return a + n * KCAL[c.id];
  }, 0);
  const fatOver = (p) => { const f = p.fat || {}; return (f.pLow || 0) + (f.pHigh || 0) > planCat(p, 'protein') || (f.dLow || 0) > planCat(p, 'dairy'); };

  /* recipe (組合餐) editor, edits kept in ui.recipe until 儲存 */
  const recipeEditor = (id) => {
    const rc = id ? state.recipes.find((r) => r.id === id) : null;
    ui.recipe = { id, name: rc?.name ?? '', items: JSON.parse(JSON.stringify(rc?.items ?? [])) };
    openSheet(recipeHtml());
    updateRecipeSum();
  };
  const recipeHtml = () => {
    const R = ui.recipe;
    return `<form data-recipe="${R.id || 'new'}">
      <h2 id="sheet-title">${R.id ? '編輯組合餐' : '新增組合餐'}</h2><p class="sheet__sub">填每樣食材的份量，會自動加總成各類份數。記錄時選幾人份就好。</p>
      <label class="field"><span>名稱 *</span><input name="name" type="text" autocomplete="off" required maxlength="30" value="${esc(R.name)}" placeholder="自備雞胸便當"></label>
      <h3 class="sheet__h3">1 人份的食材</h3>
      ${R.items.length ? `<ul class="ingr">${R.items.map((it, i) => {
        const s = sourceOf(it.kind, it.id);
        return `<li><span class="ingr__name">${esc(s?.name ?? '已刪除的食材')}</span>
          <input name="amt.${i}" type="number" inputmode="decimal" min="0" step="${it.kind === 'food' ? 'any' : '0.5'}" value="${it.amount}" aria-label="${esc(s?.name ?? '')}的份量（${esc(s?.unit ?? '')}）">
          <span class="ingr__unit">${esc(s?.unit ?? '')}</span>
          <button class="icon-btn" type="button" data-ingr-del="${i}" aria-label="移除${esc(s?.name ?? '')}">${icon('close', 20)}</button></li>`;
      }).join('')}</ul>` : '<p class="list-note list-note--flush">還沒有食材，從下面加入。</p>'}
      <div class="slot-add">
        <label class="field"><span>加入食材</span><select name="newitem">
          ${CATS.map((c) => `<optgroup label="${c.name}">${FOOD_LIST.filter((f) => f.cat === c.id).map((f) => `<option value="food:${f.id}">${f.name}（${f.unit}）</option>`).join('')}</optgroup>`).join('')}
          ${state.products.length ? `<optgroup label="我的商品">${state.products.map((p) => `<option value="product:${p.id}">${esc(p.name)}（${esc(p.unit)}）</option>`).join('')}</optgroup>` : ''}
        </select></label>
        <button class="btn btn--tonal" type="button" data-ingr-add>${icon('add')}加入</button>
      </div>
      <div class="calc" data-recipe-sum></div>
      <p class="form-help" aria-live="polite" data-help></p>
      <div class="sheet__actions">${R.id ? `<button class="btn btn--text" type="button" data-recipe-del="${R.id}">刪除</button>` : ''}<button class="btn" type="submit">儲存</button></div>
    </form>`;
  };
  const syncRecipe = (form) => {
    ui.recipe.name = form.name.value;
    ui.recipe.items.forEach((it, i) => { it.amount = Math.max(0, parseFloat(form[`amt.${i}`]?.value) || 0); });
  };
  const updateRecipeSum = () => {
    const form = sheet.querySelector('form[data-recipe]');
    if (!form) return;
    syncRecipe(form);
    const raw = recipeRaw(ui.recipe), ex = recipeEx(ui.recipe);
    form.querySelector('[data-recipe-sum]').innerHTML = Object.keys(raw).length
      ? CATS.filter((c) => raw[c.id]).map((c) => `<p><span>${c.name}</span><strong>${fmt(ex[c.id] || 0)} 份</strong></p>`).join('') + `<p><span>1 人份合計</span><strong>${fmt(sum(ex))} 份</strong></p>`
      : '<p>加入食材後，這裡會算出 1 人份的各類份數</p>';
  };

  /* product sheet */
  // 新增或編輯商品。可以直接填份數，也可以照包裝上的營養標示填，按「換算成份數」自動算，算完還能手動改
  const productSheet = (id = null, barcode = '') => {
    const p = id ? state.products.find((x) => x.id === id) : null;
    const L = p?.label || {};
    const num = (v) => (v ?? '') === '' ? '' : v;
    openSheet(`<form data-product="${p ? p.id : 'new'}">
      <h2 id="sheet-title">${p ? '編輯商品' : '新增商品'}</h2>
      <p class="sheet__sub">照包裝背面的營養標示填，會自動換算成份數。也可以直接填份數。</p>
      <div class="field-row"><label class="field"><span>名稱 *</span><input name="name" type="text" autocomplete="off" required maxlength="40" value="${esc(p?.name ?? '')}" placeholder="全家 雞腿便當"></label>
        <label class="field"><span>單位</span><input name="unit" type="text" maxlength="4" value="${esc(p?.unit ?? '包')}" autocomplete="off"></label></div>
      <div class="barcode-row"><label class="field"><span>條碼（選填）</span><input name="barcode" type="text" inputmode="numeric" pattern="[0-9]{8,14}" maxlength="14" autocomplete="off" value="${esc(p?.barcode ?? barcode)}" placeholder="471 開頭的 13 碼"></label>
        ${canScan ? `<button class="btn btn--tonal" type="button" data-scan="product" aria-label="用相機掃條碼">${icon('barcode')}掃描</button>` : ''}</div>

      <fieldset class="label-box">
        <legend>營養標示</legend>
        <div class="field-grid">
          <label class="field"><span>本包裝含幾份</span><input name="lservings" type="number" inputmode="decimal" min="0.5" step="0.5" value="${num(L.servings) || 1}"></label>
          <label class="field"><span>每份熱量（kcal）</span><input name="lkcal" type="number" inputmode="decimal" min="0" step="any" value="${num(L.kcal)}"></label>
          <label class="field"><span>每份蛋白質（g）</span><input name="lp" type="number" inputmode="decimal" min="0" step="any" value="${num(L.p)}"></label>
          <label class="field"><span>每份脂肪（g）</span><input name="lf" type="number" inputmode="decimal" min="0" step="any" value="${num(L.f)}"></label>
          <label class="field"><span>每份碳水化合物（g）</span><input name="lc" type="number" inputmode="decimal" min="0" step="any" value="${num(L.c)}"></label>
          <label class="field"><span>主要是</span><select name="lkind">${Object.entries(LABEL_KINDS).map(([k, v]) => `<option value="${k}" ${k === (L.kind || 'mixed') ? 'selected' : ''}>${v.split('（')[0]}</option>`).join('')}</select></label>
        </div>
        <button class="btn btn--tonal btn--wide" type="button" data-convert>換算成份數</button>
        <div class="calc" data-convert-out hidden></div>
      </fieldset>

      <h3 class="sheet__h3">1 ${esc(p?.unit ?? '包')}的份數</h3>
      <div class="field-grid">${CATS.map((c) => `<label class="field"><span>${c.short}（份）</span><input name="${c.id}" type="number" inputmode="decimal" min="0" step="0.5" placeholder="0" value="${p?.ex[c.id] ? fmt(p.ex[c.id]) : ''}"></label>`).join('')}</div>
      <input type="hidden" name="estimated" value="${p?.estimated ? '1' : ''}">
      <p class="form-help" aria-live="polite" data-help></p>
      <div class="sheet__actions">${p ? `<button class="btn btn--text" type="button" data-product-del="${p.id}">刪除</button>` : ''}<button class="btn" type="submit">${p ? '儲存' : '存到食品庫'}</button></div>
    </form>`);
    if (barcode && !p) sheet.querySelector('[name="name"]').focus();
  };
  const readLabel = (form) => {
    const v = (n) => parseFloat(form[n].value);
    return { servings: v('lservings') > 0 ? v('lservings') : 1, kcal: v('lkcal'), p: v('lp'), f: v('lf'), c: v('lc'), kind: form.lkind.value };
  };
  const convertLabel = (form) => {
    const L = readLabel(form), out = form.querySelector('[data-convert-out]');
    if ([L.p, L.f, L.c].some((x) => !(x >= 0))) { form.querySelector('[data-help]').textContent = '蛋白質、脂肪、碳水化合物三個都要填，沒有就填 0。'; [form.lp, form.lf, form.lc].find((i) => !(parseFloat(i.value) >= 0))?.focus(); return; }
    const k = L.servings;
    const { raw, ex } = labelToEx({ p: L.p * k, f: L.f * k, c: L.c * k, kind: L.kind });
    CATS.forEach((c) => { form[c.id].value = ex[c.id] ? fmt(ex[c.id]) : ''; });
    form.estimated.value = '1';
    const unit = form.unit.value.trim() || '包';
    const labelKcal = L.kcal >= 0 ? Math.round(L.kcal * k) : null, calcKcal = Math.round(exKcal(ex));
    out.hidden = false;
    out.innerHTML = `<p><span>1 ${esc(unit)}</span><strong>${exText(ex)}</strong></p>
      <p><span>精確</span><span>${Object.entries(raw).filter(([, v]) => v > 0.05).map(([c, v]) => `${CAT[c].short} ${Math.round(v * 10) / 10}`).join('，') || '－'}</span></p>
      ${labelKcal != null ? `<p><span>熱量</span><span>標示 ${labelKcal}，份數約 ${calcKcal} kcal${Math.abs(labelKcal - calcKcal) > Math.max(40, labelKcal * 0.15) ? '，差距偏大，請檢查數字' : ''}</span></p>` : ''}
      <p class="calc__note">這是估算：蔬菜沒辦法從標示判斷，含糖飲料的糖會算成全穀雜糧。可以直接改下面的份數。</p>`;
    form.querySelector('[data-help]').textContent = '';
  };

  /* ---------- writes ---------- */
  const isDuplicate = (ref, date, meal) => state.logs.some((l) => l.date === date && l.meal === meal && l.ref && l.ref.kind === ref.kind && l.ref.id === ref.id);
  const commit = (entries, ref, date, meal) => {
    checkpoint();
    let added = 0;
    // 同一次加入的幾筆共用 g，畫面上合成一張「品項」卡；nm 是品項名稱，q 是吃了多少
    const g = uid();
    entries.forEach((e) => { state.logs.push({ id: uid(), g, date, meal, cat: e.cat, s: e.s, src: e.src, ref, ...(e.nm ? { nm: e.nm } : {}), ...(e.q ? { q: e.q } : {}), ...(e.lv ? { lv: e.lv } : {}), ...(e.k != null ? { k: e.k } : {}) }); added += e.s; });
    save();
    return added;
  };
  const afterAdd = (date, meal, added) => {
    closeSheet();
    const where = (date === today() ? '' : longDate(date).split('，')[0]) + slotName(meal);
    snack(`已加入${where}，共 ${fmt(added)} 份`);
    if (date !== today()) ui.diaryDate = date;
    location.hash = date === today() ? '#home' : '#diary';
    render();
  };

  document.addEventListener('submit', async (e) => {
    const form = e.target;
    if (form.closest('#alert')) return;
    e.preventDefault();
    const help = form.querySelector('[data-help]');
    if (form.dataset.qty) {
      const [kind, id] = form.dataset.qty.split(':');
      const amount = parseFloat(form.amount.value);
      if (!(amount > 0)) { form.amount.setAttribute('aria-invalid', ''); help.textContent = '請輸入大於 0 的數量。'; form.amount.focus(); return; }
      const res = entriesFor(kind, id, amount, form.unit.value);
      if (!res.entries.length) { help.textContent = '不到 0.5 份，可以略過不記。'; return; }
      const date = form.date.value, meal = form.meal.value;
      if (isDuplicate(res.ref, date, meal)) {
        const ok = await ask('警告', `${esc(slotName(meal))}已經有「${esc(res.name)}」，還要再加入一筆嗎？`, '加入');
        if (!ok) return;
      }
      afterAdd(date, meal, commit(res.entries, res.ref, date, meal));
    }
    if (form.dataset.quick !== undefined) {
      const name = form.name.value.trim();
      if (!name) { form.name.setAttribute('aria-invalid', ''); help.textContent = '請填名稱，例如「公司便當」。'; form.name.focus(); return; }
      const entries = CATS.map((c) => ({ cat: c.id, s: half(parseFloat(form[c.id].value) || 0), src: name, nm: name, ...(FAT_LV[c.id] ? { lv: form[`lv-${c.id}`].value } : {}) })).filter((x) => x.s > 0);
      if (!entries.length) { help.textContent = '至少填一類份數。'; form[CATS[0].id].focus(); return; }
      afterAdd(form.date.value, form.meal.value, commit(entries, null, form.date.value, form.meal.value));
    }
    if (form.dataset.edit) {
      const l = state.logs.find((x) => x.id === form.dataset.edit);
      if (!l) return;
      checkpoint();
      const s = half(parseFloat(form.servings.value));
      l.meal = form.meal.value;
      setName(l, form.nm.value);
      const lv = form.querySelector('[name="lv"]:checked')?.value;
      if (lv) l.lv = lv;
      if (s <= 0) state.logs = state.logs.filter((x) => x !== l);
      else { if (l.k != null && l.s) l.k = Math.round((l.k * s) / l.s); l.s = s; } // 標示熱量跟著份數等比例調整
      save(); closeSheet(); render();
      snack(s <= 0 ? '已刪除' : `已更新為 ${fmt(s)} 份`);
    }
    if (form.dataset.editGroup) {
      const ls = groupOf(form.dataset.editGroup);
      if (!ls.length) return;
      checkpoint();
      const meal = form.meal.value;
      ls.forEach((l) => {
        const s = half(parseFloat(form[`s.${l.id}`].value));
        const lv = form.querySelector(`[name="lv.${l.id}"]:checked`)?.value;
        if (lv) l.lv = lv;
        l.meal = meal;
        setName(l, form.nm.value);
        if (l.k != null && l.s) l.k = Math.round((l.k * s) / l.s);
        l.s = s;
      });
      state.logs = state.logs.filter((l) => !(ls.includes(l) && l.s <= 0));
      save(); closeSheet(); render();
      snack(`已更新「${itemName(ls[0])}」`);
    }
    if (form.dataset.onboard !== undefined) {
      const num = (n, lo, hi) => { const v = parseFloat(form[n].value); return v >= lo && v <= hi ? v : null; };
      const bad = [['height', 100, 230], ['kg', 20, 300], ['target', 20, 300], ['water', 500, 6000]].find(([n, lo, hi]) => form[n].value && num(n, lo, hi) == null);
      if (bad) { form[bad[0]].setAttribute('aria-invalid', ''); help.textContent = `「${form[bad[0]].closest('label').firstElementChild.textContent}」的數字超出範圍。`; form[bad[0]].focus(); return; }
      state.body.height = num('height', 100, 230);
      state.body.target = num('target', 20, 300);
      if (num('water', 500, 6000)) state.waterGoal = Math.round(num('water', 500, 6000));
      const kg = num('kg', 20, 300);
      if (kg) state.weights = state.weights.filter((w) => w.date !== today()).concat({ date: today(), kg: Math.round(kg * 10) / 10 });
      finishOnboarding();
      snack('設定完成，開始記錄吧', false);
    }
    if (form.dataset.recipe) {
      syncRecipe(form);
      const R = ui.recipe, name = R.name.trim();
      if (!name) { form.name.setAttribute('aria-invalid', ''); help.textContent = '請填組合餐名稱。'; form.name.focus(); return; }
      const items = R.items.filter((it) => it.amount > 0);
      if (!items.length) { help.textContent = '至少加入一樣食材，並填份量。'; return; }
      if (R.id) Object.assign(state.recipes.find((r) => r.id === R.id), { name, items });
      else state.recipes.unshift({ id: 'r-' + uid(), name, items });
      save(); closeSheet(); render(); snack(`「${name}」已儲存`, false);
    }
    if (form.dataset.water) {
      const ml = Math.round(parseFloat(form.ml.value));
      if (!(ml >= 0) || ml > 10000) { form.ml.setAttribute('aria-invalid', ''); help.textContent = '請輸入 0 到 10000 之間的數字。'; form.ml.focus(); return; }
      if (ml) state.water[form.dataset.water] = ml; else delete state.water[form.dataset.water];
      save(); closeSheet(); render(); snack(`喝水 ${ml} ml`, false);
    }
    if (form.dataset.weight) {
      const kg = Math.round(parseFloat(form.kg.value) * 10) / 10;
      if (!(kg >= 20 && kg <= 300)) { form.kg.setAttribute('aria-invalid', ''); help.textContent = '請輸入 20 到 300 之間的體重。'; form.kg.focus(); return; }
      const date = form.dataset.weight;
      state.weights = state.weights.filter((w) => w.date !== date).concat({ date, kg });
      save(); closeSheet(); render(); snack(`已記錄 ${kg} kg`, false);
    }
    if (form.dataset.metric) {
      const [date, id] = form.dataset.metric.split('|'), m = metricDef(id);
      let v;
      let times = null;
      if (m.clock) {
        for (const [inp, label] of [[form.bed, '上床'], [form.wake, '起床']]) {
          if (!normTime(inp.value)) { inp.setAttribute('aria-invalid', ''); help.textContent = inp.value.trim() ? `${label}時間看不懂，請用 24 小時制，例如 23:30。` : `請填${label}時間。`; inp.focus(); return; }
        }
        const r = sleepSpan(form.bed.value, form.wake.value);
        if (r.bad) { form.wake.setAttribute('aria-invalid', ''); help.textContent = r.bad; form.wake.focus(); return; }
        v = r.min; times = { bed: normTime(form.bed.value), wake: normTime(form.wake.value) };
      } else if (m.kind === 'time') {
        const h = parseFloat(form.h.value) || 0, mm = parseFloat(form.m.value) || 0;
        if (!form.h.value && !form.m.value) { help.textContent = '請填時數和分鐘。'; form.h.focus(); return; }
        if (h < 0 || h > 24 || mm < 0 || mm > 59) { form.h.setAttribute('aria-invalid', ''); help.textContent = '小時 0 到 24，分鐘 0 到 59。'; form.h.focus(); return; }
        v = Math.round(h * 60 + mm);
      } else {
        v = parseFloat(form.v.value);
        if (!(v >= 0) || v > 1e6) { form.v.setAttribute('aria-invalid', ''); help.textContent = '請填 0 以上的數字。'; form.v.focus(); return; }
        v = m.kind === 'int' ? Math.round(v) : Math.round(v * 10) / 10;
      }
      const q = form.querySelector('[name="q"]:checked');
      let sc = null;
      if (m.score && form.s.value !== '') {
        sc = Math.round(parseFloat(form.s.value));
        if (!(sc >= 0 && sc <= 100)) { form.s.setAttribute('aria-invalid', ''); help.textContent = '睡眠分數是 0 到 100，可以留空。'; form.s.focus(); return; }
      }
      state.metricVals[`${date}|${id}`] = { v, ...(times || {}), ...(q ? { q: Number(q.value) } : {}), ...(sc != null ? { s: sc } : {}) };
      save(); closeSheet(); render();
      snack(`${m.name} ${fmtMetric(m, v)}${m.unit && m.kind !== 'time' ? ' ' + m.unit : ''}`, false);
    }
    if (form.dataset.metricDef) {
      const id = form.dataset.metricDef === 'new' ? null : form.dataset.metricDef;
      const name = form.name.value.trim();
      if (!name) { form.name.setAttribute('aria-invalid', ''); help.textContent = '請填名稱。'; form.name.focus(); return; }
      if (state.metrics.some((x) => x.name === name && x.id !== id)) { form.name.setAttribute('aria-invalid', ''); help.textContent = `已經有「${name}」了。`; form.name.focus(); return; }
      const old = id ? metricDef(id) : null;
      const kind = old?.builtin ? old.kind : form.kind.value, dir = form.dir.value;
      const num = (n) => { const x = parseFloat(form[n].value); return x >= 0 ? (kind === 'time' ? Math.round(x * 60) : x) : null; };
      const lo = num('lo'), hi = num('hi');
      if (dir === 'range' && lo != null && hi != null && lo > hi) { form.lo.setAttribute('aria-invalid', ''); help.textContent = '最低要小於最高。'; form.lo.focus(); return; }
      if (old && old.kind !== kind && metricSeries(id).length) {
        const ok = await ask('改數值類型', '已經記下的數字不會換算，例如原本的 7.5 會被當成 7 分鐘。確定要改嗎？', '改');
        if (!ok) return;
      }
      const data = { name, unit: form.unit.value.trim(), kind, dir, goal: dir === 'range' ? null : num('goal'), lo: dir === 'range' ? lo : null, hi: dir === 'range' ? hi : null, source: form.source.value.trim() || undefined };
      if (old) Object.assign(old, data);
      else state.metrics.push({ id: 'm-' + uid(), ...data, on: true, home: activeMetrics().filter((x) => x.home).length < MAX_HOME_METRICS });
      save(); render(); metricsManageSheet();
      snack(`「${name}」已${old ? '更新' : '加入'}`, false);
    }
    if (form.dataset.workout) {
      const date = form.dataset.workout, type = form.type.value, src = form.src.value;
      const min = Math.round(parseFloat(form.min.value));
      const bad = (inp, msg) => { inp.setAttribute('aria-invalid', ''); help.textContent = msg; inp.focus(); };
      if (!(min >= 1 && min <= 600)) return bad(form.min, '時間請填 1 到 600 分鐘。');
      let kcal, level;
      if (src === 'watch') {
        kcal = Math.round(parseFloat(form.kcal.value));
        if (!(kcal >= 0 && kcal <= 5000)) return bad(form.kcal, '請填手錶上的活動卡路里，0 到 5000。');
      } else {
        const kg = parseFloat(form.kg.value);
        if (!(kg >= 20 && kg <= 300)) return bad(form.kg, '估算需要體重，請填 20 到 300 kg。');
        level = Number(form.level.value);
        kcal = metKcal(type, level, min, kg);
      }
      const before = trainingNudge(date);
      state.workouts.push({ id: 'w-' + uid(), date, type, min, kcal, src, ...(src === 'met' ? { level } : {}) });
      save(); closeSheet(); render();
      const nudge = !before && trainingNudge(date);
      snack(`${workoutType(type).name} ${min} 分，${kcal} kcal${nudge ? `，可以改用「${nudge.name}」` : ''}`, false);
    }
    if (form.dataset.note) {
      const key = form.dataset.note, text = form.text.value.trim();
      const before = state.notes[key];
      if (!text && !ui.draft.photos.length) delete state.notes[key];
      else state.notes[key] = { text, photos: [...ui.draft.photos] };
      if (!save()) {
        if (before) state.notes[key] = before; else delete state.notes[key];
        help.textContent = '瀏覽器空間不夠，存不下這些照片。先移除幾張再試。';
        return;
      }
      closeSheet(); render();
      snack(state.notes[key] ? '已儲存照片與備註' : '已清除', false);
    }
    if (form.dataset.plan) {
      const name = form.name.value.trim();
      if (!name) { form.name.setAttribute('aria-invalid', ''); help.textContent = '請填日程名稱，例如「上班日」。'; form.name.focus(); return; }
      syncPlanDraft(form);
      const P = ui.plan;
      const blank = P.order.find((sid) => !form[`slotname.${sid}`].value.trim());
      if (blank) { help.textContent = '每一餐都要有名稱。'; form[`slotname.${blank}`].focus(); return; }
      const names = P.order.map(draftName);
      if (new Set(names).size !== names.length) { help.textContent = '有兩餐名稱一樣，請改成不同的名稱。'; return; }
      const meals = P.meals;
      if (!planTotal({ order: P.order, meals })) { help.textContent = '至少填一格份數。'; return; }
      if (fatOver({ order: P.order, meals, fat: P.fat })) { help.textContent = '低脂加高脂的豆魚蛋肉，或低脂乳品，不能超過全天的份數。'; form['fat.pLow'].focus(); return; }
      Object.entries(P.fresh).forEach(([sid, s]) => { if (P.order.includes(sid)) state.slots[sid] = { ...s }; });
      Object.entries(P.names).forEach(([sid, nm]) => { state.slots[sid].name = nm; });
      const order = [...P.order];
      const fat = P.fat;
      if (form.dataset.plan === 'new') state.plans.push({ id: 'pl-' + uid(), name, order, meals, fat });
      else { const pl = planById(form.dataset.plan); Object.assign(pl, { name, order, meals, fat }); delete pl.demo; }
      save(); closeSheet(); render();
      snack(`「${name}」已儲存`, false);
    }
    if (form.dataset.product) {
      const pid = form.dataset.product === 'new' ? null : form.dataset.product;
      const name = form.name.value.trim();
      if (!name) { form.name.setAttribute('aria-invalid', ''); help.textContent = '請填商品名稱。'; form.name.focus(); return; }
      const barcode = form.barcode.value.trim();
      if (barcode && !/^\d{8,14}$/.test(barcode)) { form.barcode.setAttribute('aria-invalid', ''); help.textContent = '條碼是 8 到 14 位數字，可以留空。'; form.barcode.focus(); return; }
      const clash = barcode && state.products.find((x) => x.barcode === barcode && x.id !== pid);
      if (clash) { form.barcode.setAttribute('aria-invalid', ''); help.textContent = `這個條碼已經綁在「${clash.name}」。`; form.barcode.focus(); return; }
      const ex = Object.fromEntries(CATS.map((c) => [c.id, half(parseFloat(form[c.id].value) || 0)]).filter(([, v]) => v > 0));
      if (!Object.keys(ex).length) { help.textContent = '至少要有一類份數。可以填營養標示後按「換算成份數」，或直接填，例如豆魚蛋肉 3 份。'; return; }
      const L = readLabel(form);
      const hasLabel = [L.p, L.f, L.c].every((x) => x >= 0);
      const data = { name, unit: form.unit.value.trim() || '份', ex, barcode: barcode || undefined, label: hasLabel ? L : undefined, estimated: !!form.estimated.value };
      if (pid) Object.assign(state.products.find((x) => x.id === pid), data);
      else state.products.unshift({ id: 'p-' + uid(), ...data });
      save(); closeSheet(); render();
      snack(`${name} 已${pid ? '更新' : '存到食品庫'}`, false);
    }
  });

  document.addEventListener('input', (e) => {
    if (e.target.id === 'q') {
      ui.query = e.target.value;
      $('#add-results').innerHTML = addResults();
    }
    if (e.target.closest('form[data-qty]')) updateCalc();
    if (e.target.closest('form[data-plan]')) updatePlanSums();
    if (e.target.closest('form[data-weight]')) updateBmi();
    if (e.target.closest('form[data-workout]')) syncWorkout(e.target.closest('form'));
    if (e.target.closest('form[data-metric-def]')) syncMetricEditor(e.target.closest('form'));
    if (e.target.closest('form[data-metric]')) {
      // 打滿 4 個數字自動補冒號：2330 → 23:30
      const t = e.target;
      if ((t.name === 'bed' || t.name === 'wake') && /^\d{4}$/.test(t.value)) t.value = `${t.value.slice(0, 2)}:${t.value.slice(2)}`;
      t.removeAttribute('aria-invalid');
      syncSleep(e.target.closest('form'));
    }
    if (e.target.closest('form[data-recipe]')) updateRecipeSum();
    if (e.target.hasAttribute('aria-invalid')) e.target.removeAttribute('aria-invalid');
  });
  // 離開時間欄就整理成 HH:MM（730 → 07:30）
  document.addEventListener('focusout', (e) => {
    const t = e.target;
    if (!t.closest?.('form[data-metric]') || (t.name !== 'bed' && t.name !== 'wake')) return;
    const n = normTime(t.value);
    if (n) t.value = n;
    syncSleep(t.form);
  });
  document.addEventListener('change', async (e) => {
    // 換單位時把數量換算過去，2 顆不會變成 2 g
    const qf = e.target.name === 'unit' && e.target.closest('form[data-qty^="food:"]');
    if (qf) {
      const f = FOODS.find((x) => x.id === qf.dataset.qty.split(':')[1]);
      const toG = { raw: 1, serv: f.per, pc: f.pc?.g || 1 };
      const prev = qf.dataset.unit || e.target.querySelector('option[selected]')?.value || 'raw';
      const g = (parseFloat(qf.amount.value) || 0) * toG[prev];
      const v = g / toG[e.target.value];
      qf.amount.value = e.target.value === 'raw' ? Math.round(v) : Math.round(v * 10) / 10;
      qf.dataset.unit = e.target.value;
      updateCalc();
    }
    if (e.target.name === 'chartview') {
      const form = e.target.closest('form[data-metric]'), m = metricDef(form.dataset.metric.split('|')[1]);
      ui.metricView = e.target.value;
      form.querySelector('[data-chart]').innerHTML = ui.metricView === 'score' ? scoreChart(m) : metricChart(m);
      return;
    }
    if (e.target.matches('[data-import-json]')) {
      const f = e.target.files?.[0];
      e.target.value = '';
      if (f) await importJson(f);
      return;
    }
    if (e.target.closest('form[data-metrics-list]')) {
      const m = metricDef(e.target.value);
      m[e.target.name] = e.target.checked;
      if (e.target.name === 'on' && e.target.checked && m.home && activeMetrics().filter((x) => x.home).length > MAX_HOME_METRICS) m.home = false;
      if (e.target.name === 'home' && e.target.checked && activeMetrics().filter((x) => x.home).length > MAX_HOME_METRICS) {
        m.home = false; e.target.checked = false;
        snack(`首頁最多放 ${MAX_HOME_METRICS} 個，先取消另一個`, false);
        return;
      }
      save(); render();
      const keep = `[name="${e.target.name}"][value="${m.id}"]`;
      metricsManageSheet();
      sheet.querySelector(keep)?.focus();
      return;
    }
    if (e.target.name === 'accent') {
      const a = ACCENTS.find((x) => x.id === e.target.value);
      document.documentElement.style.setProperty('--hue', a.hue);
      try { localStorage.setItem(ACCENT_KEY, a.id); } catch { /* ignore */ }
      return;
    }
    if (e.target.matches('[data-photo-input]')) {
      const help = sheet.querySelector('[data-help]');
      const files = Array.from(e.target.files || []).slice(0, MAX_PHOTOS - ui.draft.photos.length);
      help.textContent = files.length ? '處理照片中…' : '';
      try {
        for (const f of files) ui.draft.photos.push(await keepPhoto(await shrinkPhoto(f)));
        help.textContent = (e.target.files.length > files.length) ? `每一則最多 ${MAX_PHOTOS} 張，多的沒有加入。` : '';
      } catch { help.textContent = '有照片讀不出來，請換一張試試。'; }
      refreshPhotos();
      sheet.querySelector('.photo-add input')?.focus();
      return;
    }
    if (e.target.closest('form[data-qty]')) updateCalc();
    if (e.target.name === 'theme') {
      const v = e.target.value;
      if (v === 'system') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = v;
      try { if (v === 'system') localStorage.removeItem(THEME_KEY); else localStorage.setItem(THEME_KEY, v); } catch { /* ignore */ }
    }
  });

  let suppressClick = false;
  document.addEventListener('click', async (e) => {
    if (suppressClick) { suppressClick = false; e.preventDefault(); e.stopPropagation(); return; }
    const t = e.target.closest('button, a');
    if (!t) return;
    const d = t.dataset;
    if (d.openMealSheet !== undefined) mealSheet();
    if (t.matches('#sheet a')) closeSheet();
    if (d.addMeal) location.hash = `#add/${d.addMeal}/${d.addDate}`;
    if (d.entry) editSheet(d.entry);
    if (d.tab) {
      ui.addTab = d.tab;
      $$('.tabbar [role="tab"]').forEach((b) => { const on = b === t; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
      $('#add-results').setAttribute('aria-labelledby', t.id);
      $('#add-results').innerHTML = addResults();
    }
    if (d.pick) { const [kind, id, amount] = d.pick.split(':'); qtySheet(kind, id, amount ? parseFloat(amount) : undefined); }
    if (d.quickAdd !== undefined) quickSheet(d.quickAdd);
    if (d.newProduct !== undefined) productSheet(null, d.newProduct || '');
    if (d.editProduct) productSheet(d.editProduct);
    if (d.convert !== undefined) convertLabel(t.closest('form'));
    if (d.scan) openScanner(d.scan);
    if (d.productDel) {
      const p = state.products.find((x) => x.id === d.productDel);
      const ok = await ask('刪除商品', `刪除「${esc(p.name)}」不會影響已經記下的紀錄，用到它的組合餐會少這樣食材。`, '刪除');
      if (ok) { state.products = state.products.filter((x) => x !== p); save(); if ($('#sheet').open) closeSheet(); render(); snack(`已刪除「${p.name}」`, false); }
    }
    if (d.editStep) {
      const form = t.closest('form');
      const v = Math.max(0, half(parseFloat(form.servings.value) + parseFloat(d.editStep)));
      form.servings.value = v;
      form.querySelector('output').textContent = `${fmt(v)} 份`;
    }
    if (d.gstep) {
      const [lid, by] = d.gstep.split('|');
      const form = t.closest('form');
      const v = Math.max(0, half(parseFloat(form[`s.${lid}`].value) + parseFloat(by)));
      form[`s.${lid}`].value = v;
      form.querySelector(`[data-gout="${lid}"]`).textContent = `${fmt(v)} 份`;
    }
    if (d.deleteGroup) {
      const ls = groupOf(d.deleteGroup);
      checkpoint();
      state.logs = state.logs.filter((l) => !ls.includes(l));
      save(); closeSheet(); render(); snack(`已刪除「${itemName(ls[0])}」`);
    }
    if (d.delete) {
      checkpoint();
      state.logs = state.logs.filter((l) => l.id !== d.delete);
      save(); closeSheet(); render(); snack('已刪除一筆');
    }
    if (d.undo !== undefined && ui.undo) { state.logs = JSON.parse(ui.undo); ui.undo = null; save(); $('#snackbar').hidden = true; render(); }
    if (d.month) {
      const [y, m] = ui.calMonth.split('-').map(Number);
      const nd = new Date(y, m - 1 + parseInt(d.month, 10), 1);
      ui.calMonth = iso(nd).slice(0, 7); render();
    }
    if (d.day) { ui.diaryDate = d.day; render(); $(`[data-day="${d.day}"]`)?.focus(); }
    if (d.onboardGo) { ui.onboardStep = Math.max(0, Math.min(STEPS - 1, Number(d.onboardGo))); render(false); window.scrollTo(0, 0); $('#main').focus({ preventScroll: true }); }
    if (d.onboardDone !== undefined) finishOnboarding();
    if (d.newRecipe !== undefined) recipeEditor(null);
    if (d.editRecipe) recipeEditor(d.editRecipe);
    if (d.ingrAdd !== undefined || d.ingrDel) {
      const form = t.closest('form');
      syncRecipe(form);
      if (d.ingrDel) ui.recipe.items.splice(Number(d.ingrDel), 1);
      else {
        const [kind, id] = form.newitem.value.split(':');
        const src = sourceOf(kind, id);
        ui.recipe.items.push({ kind, id, amount: kind === 'food' ? src.per : 1 });
      }
      $('#sheet-body').innerHTML = recipeHtml();
      updateRecipeSum();
      const n = ui.recipe.items.length;
      (d.ingrDel ? sheet.querySelector('[name="newitem"]') : sheet.querySelector(`[name="amt.${n - 1}"]`))?.focus();
    }
    if (d.recipeDel) {
      const rc = state.recipes.find((r) => r.id === d.recipeDel);
      const ok = await ask('刪除組合餐', `刪除「${esc(rc.name)}」不會影響已經記下的紀錄。`, '刪除');
      if (ok) { state.recipes = state.recipes.filter((r) => r !== rc); save(); if ($('#sheet').open) closeSheet(); render(); snack(`已刪除「${rc.name}」`, false); }
    }
    if (d.waterOpen) waterSheet(d.waterOpen);
    if (d.waterAdd) {
      const [date, ml] = d.waterAdd.split('|');
      state.water[date] = waterOn(date) + Number(ml);
      save(); render();
      $(`[data-water-add="${d.waterAdd}"]`)?.focus();
      snack(`喝水 ${state.water[date]} ml`, false);
    }
    if (d.waterStep) {
      const inp = t.closest('form').ml;
      inp.value = Math.max(0, (parseFloat(inp.value) || 0) + Number(d.waterStep));
    }
    if (d.weightOpen !== undefined) weightSheet(d.weightOpen || today());
    if (d.metricOpen) { const [date, id] = d.metricOpen.split('|'); metricSheet(date, id); }
    if (d.metricsManage !== undefined) metricsManageSheet();
    if (d.mealView !== undefined) {
      state.mealView = state.mealView === 'list' ? 'cards' : 'list';
      save(); render();
      $('[data-meal-view]')?.focus();
    }
    if (d.toggleKcal !== undefined) {
      state.showKcal = !state.showKcal;
      save(); render();
      $('[data-toggle-kcal]')?.focus();
      snack(state.showKcal ? '首頁會顯示估算熱量' : '已隱藏估算熱量', false);
    }
    if (d.metricEdit !== undefined) metricEditor(d.metricEdit || null);
    if (d.metricDel) {
      const [date, id] = d.metricDel.split('|');
      delete state.metricVals[d.metricDel];
      save(); closeSheet(); render(); snack(`已刪除這天的${metricDef(id).name}`, false);
    }
    if (d.metricRemove) {
      const m = metricDef(d.metricRemove), n = metricSeries(m.id).length;
      const ok = await ask(`刪除「${esc(m.name)}」`, n ? `會一起刪掉 ${n} 天的紀錄，沒辦法復原。只是不想看到的話，可以在清單裡取消勾選。` : '這個指標還沒有紀錄。', '刪除');
      if (ok) {
        state.metrics = state.metrics.filter((x) => x !== m);
        Object.keys(state.metricVals).forEach((k) => { if (k.endsWith(`|${m.id}`)) delete state.metricVals[k]; });
        save(); render(); metricsManageSheet(); snack(`已刪除「${m.name}」`, false);
      }
    }
    if (d.workoutOpen) workoutSheet(d.workoutOpen);
    if (d.workoutNew) workoutSheet(d.workoutNew, true);
    if (d.workoutDel) {
      const w = state.workouts.find((x) => x.id === d.workoutDel);
      state.workouts = state.workouts.filter((x) => x !== w);
      save(); render(); workoutSheet(w.date);
      snack(`已刪除${workoutType(w.type).name} ${w.min} 分`, false);
    }
    if (d.weightDel) {
      state.weights = state.weights.filter((w) => w.date !== d.weightDel);
      save(); closeSheet(); render(); snack('已刪除這天的體重', false);
    }
    if (d.setHeight !== undefined) {
      const v = await ask('身高', '用來算 BMI。', '儲存', `<label class="field"><span>身高（cm）</span><input type="number" inputmode="decimal" min="100" max="230" step="0.5" value="${state.body.height ?? ''}"></label>`);
      if (v != null) { const n = parseFloat(v); state.body.height = n >= 100 && n <= 230 ? n : null; save(); render(); }
    }
    if (d.setTarget !== undefined) {
      const v = await ask('目標體重', '首頁的體重卡會顯示離目標還有多少，趨勢圖會畫出目標線。', '儲存', `<label class="field"><span>目標體重（kg）</span><input type="number" inputmode="decimal" min="20" max="300" step="0.5" value="${state.body.target ?? ''}"></label>`);
      if (v != null) { const n = parseFloat(v); state.body.target = n >= 20 && n <= 300 ? n : null; save(); render(); }
    }
    if (d.setWaterGoal !== undefined) {
      const v = await ask('每日喝水目標', '常見建議是體重（kg）乘以 30 ml，請以營養師的建議為準。', '儲存', `<label class="field"><span>目標（ml）</span><input type="number" inputmode="numeric" min="500" max="6000" step="100" value="${state.waterGoal}"></label>`);
      if (v != null) { const n = Math.round(parseFloat(v)); if (n >= 500 && n <= 6000) { state.waterGoal = n; save(); render(); } }
    }
    if (d.setDayStart !== undefined) {
      const v = await ask('一天從幾點開始算', '例如設成凌晨 3 點，半夜 2 點吃的宵夜會記在前一天。', '儲存', `<label class="field"><span>開始時間</span><select>${[0, 1, 2, 3, 4, 5].map((h) => `<option value="${h}" ${h === state.dayStart ? 'selected' : ''}>${h ? `凌晨 ${h} 點` : '午夜 0 點'}</option>`).join('')}</select></label>`);
      if (v != null) { state.dayStart = Number(v); ui.diaryDate = today(); save(); render(); }
    }
    if (d.sort !== undefined) {
      const v = await ask('卡片排序', '每一餐裡的卡片怎麼排。', '套用', `<label class="field"><span>排序方式</span><select>${Object.entries(SORTS).map(([k, l]) => `<option value="${k}" ${k === state.sort ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`);
      if (v && SORTS[v]) { state.sort = v; save(); render(); }
    }
    if (d.exportJson !== undefined) exportJson();
    if (d.exportCsv !== undefined) exportCsv();
    if (d.onboardAgain !== undefined) { ui.onboardStep = 0; location.hash = '#welcome'; }
    if (d.noteOpen) noteSheet(d.noteOpen);
    if (d.photoDel) {
      ui.draft.photos.splice(parseInt(d.photoDel, 10), 1);
      refreshPhotos();
      (sheet.querySelector('.photo__del') || sheet.querySelector('.photo-add input'))?.focus();
    }
    if (d.noteClear !== undefined) {
      const form = t.closest('form');
      ui.draft.photos = []; form.text.value = '';
      form.requestSubmit();
    }
    if (d.pickPlan) planPickSheet(d.pickPlan);
    if (d.setPlan) {
      const [date, id] = d.setPlan.split('|');
      if (id === weekPlanId(date)) delete state.dayPlan[date]; else state.dayPlan[date] = id;
      save(); closeSheet(); render();
      snack(`${date === today() ? '今天' : longDate(date).split('，')[0]}改用「${planById(id).name}」`, false);
    }
    if (d.week) weekSheet(parseInt(d.week, 10));
    if (d.setWeek) {
      const [i, id] = d.setWeek.split('|');
      state.week[i] = id;
      save(); closeSheet(); render();
      snack(`每${WEEKDAYS[i]}預設「${planById(id).name}」`, false);
    }
    if (d.slotMove || d.slotDel || d.slotAdd !== undefined) {
      const form = t.closest('form');
      syncPlanDraft(form);
      const P = ui.plan, help = form.querySelector('[data-help]');
      if (d.slotMove) {
        const [i, dir] = d.slotMove.split('|').map(Number), j = i + dir;
        [P.order[i], P.order[j]] = [P.order[j], P.order[i]];
        rerenderPlan(`[data-slot-move="${j}|${dir}"]:not(:disabled), [data-slot-move="${j}|${-dir}"]`);
      }
      if (d.slotDel) {
        const i = Number(d.slotDel), gone = draftName(P.order[i]);
        P.order.splice(i, 1);
        rerenderPlan('[name="newslot"]');
        sheet.querySelector('[data-help]').textContent = `已移除${gone}，按儲存才會生效。`;
      }
      if (d.slotAdd !== undefined) {
        const nm = form.newslot.value.trim();
        if (!nm) { help.textContent = '先輸入餐次名稱，例如「早點心」。'; form.newslot.focus(); return; }
        if (P.order.some((sid) => draftName(sid) === nm)) { help.textContent = `這個日程已經有「${nm}」。`; form.newslot.focus(); return; }
        const reuse = Object.keys(state.slots).find((sid) => state.slots[sid].name === nm && !P.order.includes(sid));
        const sid = reuse || 's-' + uid();
        if (!reuse) P.fresh[sid] = { name: nm, icon: guessIcon(nm) };
        P.order.push(sid);
        rerenderPlan(`[name="${sid}.grain"]`);
      }
    }
    if (d.editPlan) planEditor(d.editPlan);
    if (d.newPlan !== undefined) planEditor(null);
    if (d.deletePlan) {
      const p = planById(d.deletePlan);
      const ok = await ask('刪除日程', `排到「${esc(p.name)}」的日子會改用「${esc(state.plans.find((x) => x !== p).name)}」，已記的紀錄不受影響。`, '刪除');
      if (ok) {
        const fallback = state.plans.find((x) => x !== p).id;
        state.plans = state.plans.filter((x) => x !== p);
        state.week = state.week.map((w) => (w === p.id ? fallback : w));
        Object.keys(state.dayPlan).forEach((k) => { if (state.dayPlan[k] === p.id) delete state.dayPlan[k]; });
        save(); closeSheet(); render(); snack(`已刪除「${p.name}」`, false);
      }
    }
    if (d.reset !== undefined) {
      const ok = await ask('清除資料', '所有紀錄、目標和自訂商品都會重設成示範資料，兩份設計稿共用這份資料。', '清除');
      if (ok) { state = migrate(seed()); save(); ui.diaryDate = today(); ui.onboardStep = 0; location.hash = '#welcome'; render(); }
    }
  });

  // tab keyboard (arrow keys)
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.name === 'newslot') { e.preventDefault(); sheet.querySelector('[data-slot-add]')?.click(); return; }
    const tab = e.target.closest?.('.tabbar [role="tab"]');
    if (!tab) return;
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    const tabs = $$('.tabbar [role="tab"]');
    const next = tabs[(tabs.indexOf(tab) + d + tabs.length) % tabs.length];
    next.click(); next.focus();
  });

  /* ---------- long-press drag between meal rows ---------- */
  const LIFT_MS = 400, SLOP = 8;
  let press = null;
  const endPress = () => {
    if (!press) return;
    clearTimeout(press.timer);
    press.ghost?.remove();
    press.el.classList.remove('is-lifted');
    $$('.meal.is-over').forEach((s) => s.classList.remove('is-over'));
    document.documentElement.classList.remove('is-dragging');
    press = null;
  };
  const dropAt = (x, y) => document.elementFromPoint(x, y)?.closest('[data-drop]');
  document.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.icard[data-entry], .irow[data-entry]');
    if (!el || e.button > 0) return;
    press = { el, id: el.dataset.entry, x: e.clientX, y: e.clientY, lifted: false };
    press.timer = setTimeout(() => {
      if (!press) return;
      const r = el.getBoundingClientRect();
      const ghost = el.cloneNode(true);
      ghost.classList.add('drag-ghost');
      ghost.removeAttribute('data-entry');
      ghost.setAttribute('aria-hidden', 'true');
      ghost.style.setProperty('--x', `${r.left}px`);
      ghost.style.setProperty('--y', `${r.top}px`);
      ghost.style.width = `${r.width}px`;
      document.body.append(ghost);
      Object.assign(press, { lifted: true, ghost, dx: press.x - r.left, dy: press.y - r.top });
      el.classList.add('is-lifted');
      document.documentElement.classList.add('is-dragging');
      navigator.vibrate?.(10);
    }, LIFT_MS);
  });
  document.addEventListener('pointermove', (e) => {
    if (!press) return;
    if (!press.lifted) { if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > SLOP) endPress(); return; }
    press.ghost.style.setProperty('--x', `${e.clientX - press.dx}px`);
    press.ghost.style.setProperty('--y', `${e.clientY - press.dy}px`);
    const over = dropAt(e.clientX, e.clientY);
    $$('.meal.is-over').forEach((s) => { if (s !== over) s.classList.remove('is-over'); });
    if (over && !over.contains(press.el)) over.classList.add('is-over');
  });
  document.addEventListener('pointerup', (e) => {
    if (!press) return;
    const lifted = press.lifted, id = press.id;
    const over = lifted ? dropAt(e.clientX, e.clientY) : null;
    endPress();
    if (!lifted) return;
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 50);
    if (!over) return;
    const meal = over.dataset.drop.split('|')[1];
    const ls = groupOf(id);
    if (!ls.length || ls[0].meal === meal) return;
    checkpoint();
    ls.forEach((l) => { l.meal = meal; }); // 整個品項一起移
    save(); render();
    snack(`已移到${slotName(meal)}`);
  });
  document.addEventListener('pointercancel', endPress);
  document.addEventListener('touchmove', (e) => { if (press?.lifted) e.preventDefault(); }, { passive: false });
  document.addEventListener('contextmenu', (e) => { if (e.target.closest('.icard[data-entry], .irow[data-entry]')) e.preventDefault(); });

  if (!state.onboarded && !location.hash.startsWith('#welcome')) history.replaceState(null, '', '#welcome');
  // 先載入 IndexedDB 的照片（通常不到 0.1 秒），再畫第一個畫面
  loadPhotos().catch(() => {}).finally(() => { render(false); lastRoute = location.hash; });

  // 離線快取（PWA）：只在 HTTPS 或 localhost 啟用
  if ('serviceWorker' in navigator && window.isSecureContext) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();
