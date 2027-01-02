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
  /* 搜尋用的別名：大家常打的名字 → 手冊上的項目。手冊沒有的食物（例如燕麥、水餃）不硬對，請使用者照標示新增 */
  const ALIAS = {
    rice: '白飯 白米飯 米飯 糙米飯 五穀飯 十穀飯', sweetpotato: '番薯 蕃薯 甘藷', potato: '洋芋', toast: '土司 麵包', bun: '漢堡包', wontonwrap: '雲吞皮',
    glassnoodle: '粉絲', tapioca: '珍珠', yangchun: '麵 麵條', guanmiao: '麵 麵條', oilnoodle: '麵 麵條', udon: '麵 麵條', pasta: '麵 義麵', misua: '麵線',
    fish: '魚 魚肉 白肉魚 鮭魚 鯛魚 鱸魚 鮪魚 鱈魚 虱目魚 吳郭魚', shrimp: '蝦子 鮮蝦 白蝦', clam: '蛤蜊 蛤蠣', squid: '墨魚',
    porkloin: '豬肉 豬里肌 里肌肉', porkham: '豬肉 豬肉片', mince: '豬肉 絞肉 豬絞肉', chicken: '雞肉 雞胸 雞胸肉', chickenleg: '雞肉 雞腿 雞腿肉', beefslice: '牛肉 牛肉片',
    soymilk: '豆漿 無糖豆漿', tofuskin: '豆皮 豆包', egg: '蛋 全蛋 水煮蛋 白煮蛋', tofu: '豆腐 板豆腐', softtofu: '盒裝豆腐', dougan: '豆干 豆乾',
    greens: '青菜 蔬菜 燙青菜 葉菜', broccoli: '花椰菜 綠花椰菜 西蘭花', carrot: '胡蘿蔔', radish: '白蘿蔔', shiitake: '香菇', gourd: '蒲瓜 瓠瓜', sprout: '豆芽菜', bellpepper: '彩椒', zucchini: '節瓜', yzucchini: '節瓜', spleaf: '番薯葉',
    guava: '番石榴', orange: '柳橙', ponkan: '橘子', cherrytomato: '聖女番茄', watermelon: '西瓜',
    milk: '牛奶 鮮奶 鮮乳 全脂鮮奶 全脂鮮乳', lowmilk: '牛奶 鮮奶 鮮乳 低脂鮮奶 低脂鮮乳', cheeseslice: '起士 乳酪 芝士', cheese: '起士 乳酪 芝士', yogurt: '優格', drinkyogurt: '優酪乳',
    oil: '油 食用油 橄欖油 沙拉油 葵花油 苦茶油 麻油 香油', mayo: '美乃滋', almond: '杏仁', cashew: '堅果', walnut: '堅果 核桃',
  };
  FOODS.forEach((f) => { f.aka = (ALIAS[f.id] || '').split(' ').filter(Boolean); });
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
  const okFat = (v) => typeof v === 'number' && v >= 3 && v <= 70; // 體脂率 %，超出這個範圍就當填錯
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
  // 肌群狀態的六個部位，和動作庫的細分肌群
  const PARTS = { 胸: ['胸部'], 背: ['背闊肌', '中背', '下背', '斜方肌'], 肩: ['肩部'], 手臂: ['二頭', '三頭', '前臂'], 腿臀: ['股四頭', '腿後側', '臀部', '小腿', '大腿內側', '臀外側'], 核心: ['腹部'] };
  const okPart = (v) => v === 'no' || Object.hasOwn(PARTS, v) || Object.values(PARTS).some((l) => l.includes(v));
  // 訓練資料只留格式正確的欄位（備份檔也會經過這裡）
  const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
  /* 從 Garmin 匯入、自己不會填的細項。state.watch[日期]：st 深睡、REM、淺睡、醒著（分鐘）；nap 白天小睡（分鐘）；im 中等、激烈運動（分鐘）；hv 平常的 HRV 範圍。
     運動的 hr：k 是 HIIT、有氧或重訓；avg、max 平均和最高心率；z 在五段心率各待幾分鐘 */
  const okNums = (a, n, lo, hi) => Array.isArray(a) && a.length === n && a.every((v) => typeof v === 'number' && v >= lo && v <= hi);
  const cleanWatch = (o) => ({ ...(okNums(o?.st, 4, 0, 1440) ? { st: [...o.st] } : {}), ...(okNums([o?.nap], 1, 1, 1440) ? { nap: o.nap } : {}), ...(okNums(o?.im, 2, 0, 1440) ? { im: [...o.im] } : {}), ...(okNums(o?.hv, 2, 1, 400) && o.hv[0] < o.hv[1] ? { hv: [...o.hv] } : {}) });
  const cleanHr = (h) => (h && ['hiit', 'cardio', 'lift'].includes(h.k) && okNums([h.avg], 1, 30, 230) && okNums(h.z, 5, 0, 1440) ? { k: h.k, avg: h.avg, ...(okNums([h.max], 1, 30, 210) ? { max: h.max } : {}), z: [...h.z] } : null); // 手錶偶爾會誤判，超過 210 的不收
  const cleanTraining = (s) => {
    const okId = (v) => typeof v === 'string' && /^[\w-]{1,40}$/.test(v);
    const okDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
    const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : null);
    const str = (v, n, or) => (typeof v === 'string' && v.trim() ? v.slice(0, n) : or);
    const list = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);
    const repsOk = (v) => (typeof v === 'string' && /^\d{1,3}(～\d{1,3})?$/.test(v) ? v : '10');
    s.moves = list(s.moves).filter((m) => okId(m.id)).map((m) => ({ id: m.id, name: str(m.name, 20, '動作'), ...(m.k === 'sec' || m.k === 'min' ? { k: m.k } : {}), ...(typeof m.p === 'string' && okPart(m.p) ? { p: m.p } : {}), ...(num(m.rest, 0, 999) != null ? { rest: Math.round(num(m.rest, 0, 999)) } : {}), ...(typeof m.note === 'string' && m.note.trim() ? { note: m.note.trim().slice(0, 60) } : {}), ...(num(m.bar, 0, 100) != null ? { bar: num(m.bar, 0, 100) } : {}) })); // bar：槓重；p：自己取名的動作練哪裡；rest：這個動作休息幾秒；note：備註
    const known = new Set(s.moves.map((m) => m.id));
    const extra = (y) => Object.fromEntries(['sp', 'inc', 'lv'].map((k) => [k, num(y[k], 0, 99)]).filter(([, v]) => v)); // 有氧的速度、坡度、阻力
    const rir = (y) => (Number.isInteger(y.rir) && y.rir >= 0 && y.rir <= 4 && !y.w ? { rir: y.rir } : {}); // 做完還能再做幾下，4 是 4 下以上
    const items = (v) => list(v).filter((i) => known.has(i.m));
    s.routines = list(s.routines).filter((x) => okId(x.id)).map((x) => ({ id: x.id, name: str(x.name, 12, '課表'), ...(x.demo ? { demo: true } : {}),
      items: items(x.items).map((i) => ({ m: i.m, sets: Math.round(num(i.sets, 1, 20) ?? 3), reps: repsOk(i.reps), kg: num(i.kg, 0, 999), ...(i.fix ? { fix: true } : {}) })) })).filter((x) => x.items.length);
    s.sessions = list(s.sessions).filter((x) => okId(x.id) && okDate(x.date)).map((x) => ({ id: x.id, date: x.date, rid: okId(x.rid) ? x.rid : null, name: str(x.name, 20, '訓練'), turn: !!x.turn,
      items: items(x.items).map((i) => ({ m: i.m, sets: list(i.sets).slice(0, 40).map((y) => ({ kg: num(y.kg, 0, 999) ?? 0, reps: num(y.reps, 1, 999) ?? 1, ...extra(y), ...rir(y), ...(y.w ? { w: true } : {}) })) })).filter((i) => i.sets.some((y) => !y.w)) })).filter((x) => x.items.length); // w：熱身組
    const t = s.training;
    s.training = t && typeof t === 'object' && okDate(t.date) && num(t.start, 0, 9e15) != null ? { rid: okId(t.rid) ? t.rid : null, name: str(t.name, 12, '訓練'), date: t.date, start: t.start, open: num(t.open, -1, 99) ?? -1,
      items: items(t.items).map((i) => ({ m: i.m, reps: repsOk(i.reps), ...(i.skip ? { skip: true } : {}), sets: list(i.sets).slice(0, 40).map((y) => ({ kg: num(y.kg, 0, 999), reps: num(y.reps, 1, 999) ?? 10, ...extra(y), ...rir(y), ...(y.w ? { w: true } : {}), done: !!y.done })) })).filter((i) => i.sets.some((y) => !y.w)) } : null;
    if (s.training && !s.training.items.length) s.training = null;
    // 倒數計時：步驟要對得到今天的組，不然就不接著跑
    const c = s.training && t.clock;
    if (c && typeof c === 'object') {
      const steps = list(c.steps).slice(0, 900).map((x) => ({ t: ['ready', 'work', 'rest'].includes(x.t) ? x.t : 'rest', s: Math.round(num(x.s, 1, 999) ?? 1), ...(x.t === 'work' ? { i: x.i, j: x.j } : {}) }));
      const at = num(c.at, 0, steps.length - 1), end = num(c.end, 0, 9e15), left = num(c.left, 0, 999000);
      if (steps.length && Number.isInteger(at) && (end != null || left != null) && steps.every((x) => x.t !== 'work' || s.training.items[x.i]?.sets[x.j])) s.training.clock = { kind: c.kind === 'run' ? 'run' : 'rest', steps, at, end: end ?? 0, left, ...(c.over && c.kind !== 'run' ? { over: true } : {}) };
    }
    const r = s.rests && typeof s.rests === 'object' ? s.rests : {};
    s.rests = { lift: Math.round(num(r.lift, 0, 999) ?? 90), sec: Math.round(num(r.sec, 0, 999) ?? 45), hiit: Math.round(num(r.hiit, 0, 999) ?? 15) }; // 休息秒數：組間、棒式、間歇
    const plates = Array.isArray(s.gym?.plates) ? PLATES.filter((v) => s.gym.plates.includes(v)) : PLATES;
    s.gym = { plates: plates.length ? plates : [...PLATES] }; // 健身房有哪幾種槓片
    s.askRir = s.askRir === true;
    s.gskip = (Array.isArray(s.gskip) ? s.gskip : []).filter((x) => /^\d{1,20}$/.test(x)).map(String); // 刪掉過的 Garmin 活動
    s.workouts.forEach((w) => { if ('g' in w && !/^\d{1,20}$/.test(w.g)) delete w.g; if ('hr' in w) { const h = cleanHr(w.hr); if (h) w.hr = h; else delete w.hr; } });
    s.watch = Object.fromEntries(Object.entries(s.watch && typeof s.watch === 'object' ? s.watch : {}).filter(([d]) => okDate(d)).map(([d, o]) => [d, cleanWatch(o)]).filter(([, o]) => Object.keys(o).length)); // 手錶才有的每日細項
    s.hrz = okNums(s.hrz, 5, 30, 240) && s.hrz.every((v, i) => !i || v > s.hrz[i - 1]) ? [...s.hrz] : null; // 手錶設定的五段心率，各段從幾下開始
    const u = s.tune; // 份數建議：at 哪天改的、改了哪幾個日程；skip 哪天說先不改
    s.tune = u && typeof u === 'object' && okDate(u.skip) ? { skip: u.skip } : u && okDate(u.at) && [1, -1].includes(u.dir) && ['grain', 'fat'].includes(u.cat) ? { at: u.at, dir: u.dir, cat: u.cat, set: list(u.set).filter((x) => typeof x.p === 'string' && typeof x.m === 'string').map((x) => ({ p: x.p, m: x.m })) } : null;
    s.nextRid = s.routines.some((x) => x.id === s.nextRid) ? s.nextRid : null;
    s.workouts.forEach((w) => { if (typeof w.kcal !== 'number' || !Number.isFinite(w.kcal)) { w.kcal = null; w.src = 'none'; delete w.level; } }); // 沒填消耗
    const sids = new Set(s.sessions.map((x) => x.id));
    s.workouts.forEach((w) => { if (w.sid != null && !sids.has(w.sid)) delete w.sid; });
  };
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
    s.okDays = Object.fromEntries(Object.keys(s.okDays || {}).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).map((d) => [d, true])); // 吃得少但確定記完的日子
    s.notes ||= {}; // "date|meal" 或 "date|day" → { text, photos: [照片編號，圖片在 IndexedDB] }
    s.water ||= {}; // date → ml
    s.waterGoal ??= 2000;
    s.weights ||= []; // [{ date, kg, fat? }]，一天一筆；fat 是體脂率 %
    s.weights.forEach((w) => { if ('fat' in w && !okFat(w.fat)) delete w.fat; });
    s.metrics ||= SEED_METRICS.map((m) => ({ ...m })); // 每日指標的定義
    s.metricVals ||= {}; // "date|metricId" → { v, q?, s?, g? }；時間類存分鐘，s 是手錶的睡眠分數 0–100，g 是從 Garmin 匯入
    // 之後新增的內建指標補進舊資料，放在它在內建清單裡的前一項後面
    SEED_METRICS.forEach((seed, i) => {
      if (s.metrics.some((m) => m.id === seed.id)) return;
      const after = s.metrics.findIndex((m) => m.id === SEED_METRICS[i - 1]?.id);
      s.metrics.splice(after + 1, 0, { ...seed });
    });
    s.metrics.forEach((m) => { if (m.id === 'sleep' && m.builtin) { m.score ??= true; m.clock ??= true; } }); // clock: 填上床、起床時間，自動算時長
    s.workouts ||= []; // [{ id, date, type, min, kcal, src: 'watch' | 'met' | 'none', level }]，kcal 是活動消耗（不含基礎代謝），沒填是 null
    cleanTraining(s);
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

  const ui = { diaryDate: today(), calMonth: today().slice(0, 7), addTab: null, addCat: null, query: '', undo: null };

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
  // 過完的日子吃不到目標的一半，多半是忘了記，先不算進平均。使用者說「那天就吃這些」就照算
  const lowDay = (date) => { const g = dailyTotal(date), e = sum(eaten(date)); return date < today() && e > 0 && e < g / 2; };
  const missDay = (date) => lowDay(date) && !state.okDays[date];
  const mealTarget = (date, meal) => planMeal(planFor(date), meal);
  const mealCats = (p, meal) => CATS.filter((c) => p.meals[meal]?.[c.id]).map((c) => `${c.short} ${fmt(p.meals[meal][c.id])}`).join('，') || '沒有安排';
  const planTitle = (p) => `${esc(p.name)}${p.demo ? ' <span class="badge">示範</span>' : ''}`;
  const planSummary = (p) => `每日 ${fmt(planTotal(p))} 份，` + planSlots(p).map((m) => `${m.name} ${fmt(planMeal(p, m.id))}`).join('，');
  // 今天每一類還剩幾份：新增食物時一直看得到（驗收條件「剩餘份數隨時可見」）
  const remainOf = (date) => { const tg = dayTargets(date), e = eaten(date); return Object.fromEntries(CATS.map((c) => [c.id, tg[c.id] - e[c.id]])); };
  const leftText = (n) => (n >= 0 ? `剩 ${fmt(n)}` : `超 ${fmt(-n)}`);
  // meal 有給而且這一餐有安排份數，就多一列「這餐」
  const remainLine = (date, meal) => {
    const day = remainOf(date), plan = planFor(date), dayName = date === today() ? '今天' : shortDate(date);
    const rows = [[dayName, day]];
    if (meal && planMeal(plan, meal)) {
      const had = (c) => state.logs.reduce((n, l) => (l.date === date && l.meal === meal && l.cat === c ? n + l.s : n), 0);
      rows.unshift(['這餐', Object.fromEntries(CATS.map((c) => [c.id, (plan.meals[meal][c.id] || 0) - had(c.id)]))]);
    }
    return `<table class="remain"><caption>這餐和今天還可以吃幾份</caption>
      <thead><tr><td>還可吃</td>${CATS.map((c) => `<th scope="col" data-cat="${c.id}">${c.short.slice(0, 2)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(([name, r]) => `<tr><th scope="row">${name}</th>${CATS.map((c) => `<td ${r[c.id] < 0 ? 'data-over' : ''}>${r[c.id] < 0 ? `超${fmt(-r[c.id])}` : fmt(r[c.id])}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  };
  const mealEaten = (date, meal) => state.logs.filter((l) => l.date === date && l.meal === meal).reduce((a, l) => a + l.s, 0);

  /* ---------- body: weight, water ---------- */
  const sortedWeights = () => [...state.weights].sort((a, b) => a.date.localeCompare(b.date));
  const latestWeight = () => sortedWeights().at(-1);
  const weightOn = (date) => state.weights.find((w) => w.date === date);
  const bmiOf = (kg) => (state.body.height ? Math.round((kg / (state.body.height / 100) ** 2) * 10) / 10 : null);
  const wText = (w) => `${w.kg} kg${w.fat != null ? `，${w.fat}%` : ''}`; // 體重和體脂率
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
  const burnedOn = (date) => workoutsOn(date).reduce((a, w) => a + (w.kcal ?? 0), 0);
  // 有運動但都沒填消耗：不要顯示成 0
  const burnText = (date) => (workoutsOn(date).some((w) => w.kcal != null) ? burnedOn(date) : '－');
  const srcText = (w) => (w.src === 'watch' ? '手錶' : w.src === 'none' ? '沒填消耗' : `估算，${LEVELS[w.level]}`);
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
    const hasFat = state.weights.some((w) => w.fat != null);
    const extra = [[], ['日期', '喝水 ml', '體重 kg', ...(hasFat ? ['體脂率 %'] : []), ...mets.map((m) => `${m.name}${m.kind === 'time' ? ' 時:分' : m.unit ? ' ' + m.unit : ''}`), ...(mets.some((m) => m.clock) ? ['上床時間', '起床時間'] : []), ...(mets.some((m) => m.score) ? ['睡眠分數'] : []), ...(mets.some((m) => m.quality) ? ['睡眠品質'] : []), '當天備註']];
    const days = [...new Set([...Object.keys(state.water), ...state.weights.map((w) => w.date), ...Object.keys(state.metricVals).map((k) => k.split('|')[0]), ...Object.keys(state.notes).filter((k) => k.endsWith('|day')).map((k) => k.split('|')[0])])].sort();
    days.forEach((d) => extra.push([d, state.water[d] || '', weightOn(d)?.kg ?? '', ...(hasFat ? [weightOn(d)?.fat ?? ''] : []),
      ...mets.map((m) => { const o = metricOn(d, m.id); return o ? (m.kind === 'time' ? hm(o.v) : o.v) : ''; }),
      ...(mets.some((m) => m.clock) ? (() => { const o = mets.filter((m) => m.clock).map((m) => metricOn(d, m.id)).find((x) => x?.bed); return [o?.bed ?? '', o?.wake ?? '']; })() : []),
      ...(mets.some((m) => m.score) ? [mets.filter((m) => m.score).map((m) => metricOn(d, m.id)?.s).find((x) => x != null) ?? ''] : []),
      ...(mets.some((m) => m.quality) ? [mets.filter((m) => m.quality).map((m) => metricOn(d, m.id)?.q).filter((q) => q != null).map((q) => QUALITY[q]).join('') ] : []),
      state.notes[`${d}|day`]?.text || '']));
    const wk = [...state.workouts].sort((a, b) => a.date.localeCompare(b.date));
    if (wk.length) extra.push([], ['日期', '運動', '分鐘', '活動消耗 kcal', '來源'], ...wk.map((w) => [w.date, workoutType(w.type).name, w.min, w.kcal ?? '', w.src === 'watch' ? '手錶' : w.src === 'none' ? '' : `MET 估算（${LEVELS[w.level]}）`]));
    if (state.sessions.length) extra.push([], ['日期', '課表', '動作', '第幾組', '重量 kg', '次數', '秒數', '分鐘', '速度 km/h', '坡度 %', '阻力 段', '熱身', '還能再做幾下'], ...sessionsDesc().reverse().flatMap((x) => x.items.flatMap((i) => i.sets.map((y, k) => [x.date, x.rid ? x.name : '補記', moveName(i.m), y.w ? '' : setNo(i.sets, k), moveMode(i.m) === 'min' ? '' : y.kg, ...['', 'sec', 'min'].map((x) => (moveMode(i.m) === x ? y.reps : '')), y.sp ?? '', y.inc ?? '', y.lv ?? '', y.w ? '是' : '', y.rir == null ? '' : rirName(y.rir)]))));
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
    ui.plan = null; ui.diaryDate = today(); render();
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
    drawAdd();
    $('#add-results').querySelector('button')?.focus();
  };

  /* ---------- snackbar with undo ---------- */
  let snackTimer;
  const snack = (text, undoable = true) => {
    ui.undoWeights = null; ui.undoGarmin = null; // 只有匯入那一則可以復原匯入
    $('#snackbar-text').textContent = text;
    $('[data-undo]').hidden = !undoable;
    $('#snackbar').hidden = false;
    clearTimeout(snackTimer);
    snackTimer = setTimeout(() => { $('#snackbar').hidden = true; ui.undo = null; ui.undoWeights = null; ui.undoGarmin = null; }, 5000);
  };
  const checkpoint = () => { ui.undo = JSON.stringify(state.logs); ui.undoWater = null; };

  /* ---------- rings ---------- */
  const R = 82, C = 2 * Math.PI * R, ARC = C * 0.75;
  const bigRing = (p) => `<svg viewBox="0 0 180 180" aria-hidden="true">
      <circle class="ring__track" cx="90" cy="90" r="${R}" stroke-dasharray="${ARC} ${C}" transform="rotate(135 90 90)"/>
      <circle class="ring__bar" cx="90" cy="90" r="${R}" stroke-dasharray="${ARC} ${C}" stroke-dashoffset="${ARC * (1 - Math.min(p, 1))}" transform="rotate(135 90 90)"/>
    </svg>`;
  // 六大類一條一類，首頁和日記共用
  const sixBars = (date) => { const tg = dayTargets(date), t = eaten(date); return `<ul class="six" aria-label="六大類，已吃和目標">${CATS.map((c) => { const e = t[c.id], g = tg[c.id] || 0; return `<li data-cat="${c.id}" ${e > g ? 'data-over' : ''}><i aria-hidden="true"><i style="--p: ${g ? Math.min(1, e / g) : e ? 1 : 0}"></i></i><span>${c.short.slice(0, 2)}</span><b>${fmt(e)}/${fmt(g)}</b></li>`; }).join('')}</ul>`; };
  const dashboard = (date) => {
    const plan = planFor(date);
    const chip = `<button class="chip" type="button" data-pick-plan="${date}" aria-label="${date === today() ? '今天' : longDate(date)}的日程：${esc(plan.name)}${state.dayPlan[date] ? '（單日更換）' : ''}，點一下更換">${icon('event', 18)}<span>${esc(plan.name)}</span>${icon('down', 18)}</button>`;
    if (!dailyTotal(date)) {
      return `<section class="empty-card"><div class="dash__top">${chip}</div><h2>「${esc(plan.name)}」還沒有份數</h2><p>照營養師開的飲食計畫，填好每一餐各類幾份，才算得出還剩多少。</p><button class="btn" type="button" data-edit-plan="${plan.id}">填寫這個日程</button></section>`;
    }
    const tg = dayTargets(date);
    const t = eaten(date), had = sum(t), goal = dailyTotal(date), left = goal - had, over = left < 0;
    // 下一餐先補哪一類：差最多份的。都夠了就說超過最多的
    const gap = CATS.map((c) => [c.short, (tg[c.id] || 0) - t[c.id]]).sort((a, b) => b[1] - a[1]), [most, least] = [gap[0], gap.at(-1)];
    const need = most[1] > 0 ? `<p>還差最多<b>${most[0]} ${fmt(most[1])} <small>份</small></b></p>` : least[1] < 0 ? `<p>超過最多<b>${least[0]} ${fmt(-least[1])} <small>份</small></b></p>` : '<p>六大類<b>都剛好</b></p>';
    return `<section class="dash" ${over ? 'data-over' : ''} aria-label="${date === today() ? '今日' : longDate(date)}份數總覽">
      <div class="dash__top">${chip}<a class="icon-btn" href="#profile/plans" aria-label="日程與課表">${icon('info', 22)}</a></div>
      <div class="dash__row">
        <div class="ring">${bigRing(goal ? had / goal : 0)}
          <div class="ring__center"><b>${fmt(Math.abs(left))}</b><span>${over ? '份超過' : '份可吃'}</span></div>
        </div>
        <div class="dash__txt"><p>已吃<b>${fmt(had)} <small>/ ${fmt(goal)} 份</small></b></p>${need}</div>
      </div>
      ${sixBars(date)}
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
    if (!rows.length && !noteOf(`${date}|${m.id}`)) return `<section class="meal meal--none" data-drop="${date}|${m.id}" aria-label="${m.name}">
      <button class="irow irow--none" type="button" data-add-meal="${m.id}" data-add-date="${date}" aria-label="新增到${m.name}，${goal ? `目標 ${fmt(goal)} 份` : '不安排'}">${icon(m.icon, 24)}<span class="irow__name">${m.name}</span><span class="meal__goal">${goalText}</span>${icon('add', 22)}</button>
      ${againRow(date, m.id)}
    </section>`;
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
      ${rows.length ? '' : againRow(date, m.id)}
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
    // 首頁看 7 天平均，不會被一天的起伏嚇到；日記看那一天量的
    const avg = all ? null : weekKgs(1)[0];
    return `<div class="quick ${all ? '' : 'quick--home'}">
      ${workoutCard(date, !all)}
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
          <b>${avg != null ? r1(avg) : kg ?? (last ? last.kg : '－')}<small> kg</small></b>
          <span class="qcard__sub">${avg != null ? `7 天平均，${kg != null ? '今天' : mdOf(last.date)} ${kg ?? last.kg}` : wSub}</span>
        </button>
      </section>
      ${metricCards(date, all)}
    </div>`;
  };
  // 首頁只放勾了「顯示在首頁」的前 4 個，日記放全部打開的
  const metricCards = (date, all) => {
    const list = all ? activeMetrics() : homeMetrics();
    if (!activeMetrics().length) return ''; // 還沒打開任何指標時，入口只在「個人」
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
  // 照課表練的顯示課表名稱和組數，其他顯示運動名稱
  const workoutText = (w) => { const s = w.sid && sessionById(w.sid); return s ? `${esc(s.name)} ${sessionSets(s)} 組 ${w.min} 分` : `${workoutType(w.type).name} ${w.min} 分`; };
  const workoutCard = (date, home) => {
    const ws = workoutsOn(date); // 首頁還沒運動時只留一行
    if (home && !ws.length) return `<button class="qrow" type="button" data-workout-new="${date}">${icon('workout', 20)}<span>運動<small>今天還沒記</small></span><span class="qrow__add">${icon('add', 18)}記錄</span></button>`;
    const kcal = burnText(date), day = date === today() ? '今天' : shortDate(date);
    const sub = ws.length ? ws.map(workoutText).join('，') : '有手錶就填手錶的活動卡路里';
    const nudge = trainingNudge(date);
    return `<section class="qcard qcard--wide" aria-labelledby="qx-${date}">
        <button class="qcard__main" type="button" ${ws.length === 1 && ws[0].sid ? `data-session-open="${ws[0].sid}"` : `data-workout-open="${date}"`}>
          <span class="qcard__head" id="qx-${date}">${icon('workout', 20)}運動</span>
          <b>${ws.length ? kcal : '－'}<small> kcal 活動消耗</small></b>
          <span class="qcard__sub">${sub}</span>
        </button>
        <button class="qcard__add" type="button" data-workout-new="${date}" aria-label="${day}新增運動">${icon('add', 18)}記錄</button>
        ${nudge ? `<p class="qcard__nudge">運動量比較大，要改用「${esc(nudge.name)}」的份數嗎？<button class="btn btn--tonal btn--sm" type="button" data-set-plan="${date}|${nudge.id}">改用${esc(nudge.name)}</button></p>` : ''}
      </section>`;
  };

  // 熱量來源：手錶數字或估算。運動表單和完成訓練共用
  const kcalFields = (date) => {
    const last = [...state.workouts].reverse().find((w) => w.src !== 'none'), src = last?.src || 'watch', kg = weightOn(date)?.kg ?? latestWeight()?.kg ?? '';
    return `<fieldset class="seg" aria-label="熱量從哪裡來">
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
      </div>`;
  };
  // 讀表單的時間和熱量，填錯就顯示原因並回傳 null。完成訓練時可以不填消耗：有體重就估算，沒有就留空
  const readWorkout = (form, type, date) => {
    const help = form.querySelector('[data-help]'), min = Math.round(parseFloat(form.min.value));
    const bad = (inp, msg) => { inp.setAttribute('aria-invalid', ''); help.textContent = msg; inp.focus(); return null; };
    if (!(min >= 1 && min <= 600)) return bad(form.min, '時間請填 1 到 600 分鐘。');
    const kg0 = weightOn(date)?.kg ?? latestWeight()?.kg;
    const finish = form.dataset.finish !== undefined, shut = finish && !form.querySelector('.fmore').open;
    const blank = finish && (shut || (form.src.value === 'watch' ? !form.kcal.value : !form.kg.value)), guess = blank && kg0;
    if (blank && !guess) return { min, kcal: null, src: 'none' }; // 消耗可以不填
    if (form.src.value === 'watch' && !guess) {
      const kcal = Math.round(parseFloat(form.kcal.value));
      if (!(kcal >= 0 && kcal <= 5000)) return bad(form.kcal, '請填手錶上的活動卡路里，0 到 5000。沒有手錶就選估算。');
      return { min, kcal, src: 'watch' };
    }
    const kg = guess ? kg0 : parseFloat(form.kg.value);
    if (!(kg >= 20 && kg <= 300)) return bad(form.kg, '估算需要體重，請填 20 到 300 kg。');
    const level = Number(form.level.value);
    return { min, kcal: metKcal(type, level, min, kg), src: 'met', level };
  };

  // 當天的運動清單＋新增表單
  const workoutSheet = (date, focusNew = false) => {
    const ws = workoutsOn(date), last = [...state.workouts].reverse()[0], type = last?.type || 'lift';
    openSheet(`<form data-workout="${date}">
      <h2 id="sheet-title">運動</h2>
      <p class="sheet__sub">${longDate(date)}。只記錄，不會加回份數目標；訓練日的份數由營養師排在日程裡。</p>
      ${ws.length ? `<ul class="wlist wlist--x">${ws.map((w) => `<li><span>${workoutText(w)}<small>${srcText(w)}</small></span><b>${w.kcal == null ? '－' : `${w.kcal} kcal`}</b>
          ${w.sid ? `<button class="icon-btn" type="button" data-session-open="${w.sid}" aria-label="看${esc(sessionById(w.sid).name)}的明細">${icon('right', 20)}</button>` : `<button class="icon-btn" type="button" data-workout-del="${w.id}" aria-label="刪除${workoutType(w.type).name} ${w.min} 分">${icon('close', 20)}</button>`}</li>`).join('')}
          <li class="wlist__total"><span>合計</span><b>${burnText(date)} kcal</b><span></span></li></ul>` : ''}
      <h3 class="sheet__h3">${ws.length ? '再加一筆' : '新增一筆'}</h3>
      <div class="field-row">
        <label class="field"><span>運動</span><select name="type">${WORKOUTS.map((w) => `<option value="${w.id}" ${w.id === type ? 'selected' : ''}>${w.name}</option>`).join('')}</select></label>
        <label class="field"><span>時間（分鐘）</span><input name="min" type="number" inputmode="numeric" min="1" max="600" step="1" required value="${last?.min ?? ''}" placeholder="60"></label>
      </div>
      ${kcalFields(date)}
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

  /* 圖表可以滑動查看：svg 上的 data-tip 放每一點的 [x, y, 日期, 數字, 補充]，手指或滑鼠移到附近就顯示。
     事件處理在檔案後面的 chart tips */
  const tipDay = (d) => (d === today() ? '今天' : `${d.slice(0, 4) === today().slice(0, 4) ? '' : `${Number(d.slice(0, 4))} 年 `}${longDate(d).split('，')[0]}`);
  const tipAttr = (pts, bottom) => `data-tip="${esc(JSON.stringify(pts.map(([x, y, ...t]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10, ...t])))}" data-tip-b="${bottom}" tabindex="0"`;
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
      <svg viewBox="0 0 ${W} ${H}" ${tipAttr(ws.map((w) => [x(w.date), y(w.v), tipDay(w.date), `${fmtV(w.v)}${u}`]), H - B)} role="img" aria-label="${name}趨勢：${shortDate(first.date)} ${fmtV(first.v)}${u}，到 ${shortDate(last.date)} ${fmtV(last.v)}${u}${targets.map((t) => `，${t.label}`).join('')}">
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
      <button class="btn btn--text btn--wide" type="button" data-garmin>${icon('upload', 20)}匯入 Garmin 資料</button>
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
    openSheet(`<form data-weight="${date}" novalidate>
      <h2 id="sheet-title">體重</h2><p class="sheet__sub">${longDate(date)}${state.body.target ? `，目標 ${state.body.target} kg` : ''}</p>
      <label class="field"><span>體重（kg）</span><input name="kg" type="number" inputmode="decimal" min="20" max="300" step="0.1" value="${cur}" required></label>
      <label class="field"><span>體脂率（%，選填）</span><input name="fat" type="number" inputmode="decimal" min="3" max="70" step="0.1" value="${weightOn(date)?.fat ?? ''}"></label>
      <p class="list-note list-note--flush" data-bmi>${state.body.height ? '' : '到「個人」的「身高與目標」填身高，就會算出 BMI。'}</p>
      <p class="form-help" aria-live="polite" data-help></p>
      <div class="sheet__actions">${weightOn(date) ? `<button class="btn btn--text" type="button" data-weight-del="${date}">刪除這天</button>` : ''}<button class="btn" type="submit">儲存</button></div>
      ${weightChart()}
      ${recent.length ? `<h3 class="sheet__h3">最近紀錄</h3><ul class="wlist">${recent.map((w) => `<li><span>${longDate(w.date).split('，')[0]}</span><b>${wText(w)}</b></li>`).join('')}</ul>` : ''}
      <label class="btn btn--text wimp">${icon('upload', 20)}匯入體重 CSV<input class="visually-hidden" type="file" accept=".csv,.tsv,.txt,text/csv,text/plain,text/comma-separated-values,application/vnd.ms-excel" data-import-weights></label>
    </form>`);
    sheet.querySelector('[name="kg"]').select(); // 直接打就蓋掉上次的數字
    updateBmi();
  };
  /* 匯入體重 CSV（例如 OMRON 體重計 App 匯出的檔案）。
     只讀日期、體重和體脂率，其他欄位略過；檔案只在這支手機裡讀，不會上傳。
     同一天量很多次取最早的一次；同一天已經有體重而且數字不同，先問要留哪個。 */
  const readText = async (file) => {
    const buf = await file.arrayBuffer(), b = new Uint8Array(buf);
    if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(buf);
    if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(buf);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { return new TextDecoder('big5').decode(buf); } // 舊版 Excel 存的中文 CSV
  };
  const csvRows = (text) => {
    const first = text.split(/\r?\n/).find((l) => /體重|weight/i.test(l)) || '';
    const sep = ['\t', ',', ';'].map((c) => [first.split(c).length, c]).sort((a, b) => b[0] - a[0])[0][1];
    const rows = [];
    let row = [], cell = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) { if (c !== '"') cell += c; else if (text[i + 1] === '"') { cell += c; i++; } else quoted = false; }
      else if (c === '"' && !cell.trim()) { cell = ''; quoted = true; }
      else if (c === sep) { row.push(cell.trim()); cell = ''; }
      else if (c === '\n' || c === '\r') { row.push(cell.trim()); cell = ''; if (row.some(Boolean)) rows.push(row); row = []; }
      else cell += c;
    }
    row.push(cell.trim());
    if (row.some(Boolean)) rows.push(row);
    return rows;
  };
  // 只收「年在前面」的日期：06/07/2026 分不出是六月還是七月，不猜
  const readWhen = (t) => {
    const m = /^(\d{4})\s*[/.\-年]\s*(\d{1,2})\s*[/.\-月]\s*(\d{1,2})\s*日?(?:[T\s]*(上午|下午|AM|PM)?\s*(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?)?/i.exec(t || '');
    if (!m) return null;
    const [y, mo, d] = [m[1], m[2], m[3]].map(Number), half12 = (m[4] || m[7] || '').toUpperCase();
    let h = m[5] == null ? 12 : Number(m[5]); // 沒寫時間就當中午，不會被「一天從幾點開始」推到前一天
    if (half12 && m[5] != null) h = (h % 12) + (/下午|PM/.test(half12) ? 12 : 0);
    const at = new Date(y, mo - 1, d, h, Number(m[6] || 0));
    return at.getFullYear() === y && at.getMonth() === mo - 1 && at.getDate() === d && h < 24 ? at : null;
  };
  const readWeights = (text) => {
    const rows = csvRows(text), isDate = (c) => /日期|時間|date|time/i.test(c) && !/時區|zone/i.test(c), isKg = (c) => /^(體重|body ?weight|weight)/i.test(c);
    const at = rows.findIndex((r) => r.some(isDate) && r.some(isKg));
    if (at < 0) return null;
    const head = rows[at], di = head.findIndex(isDate), ki = head.findIndex(isKg);
    const fi = head.findIndex((c) => /^(體脂|body ?fat)/i.test(c) && /[%％率]/.test(c) && !/量|kg|公斤/i.test(c)); // 「體脂肪量(kg)」不是體脂率
    const rate = /lb|磅|pound/i.test(head[ki]) ? 0.45359237 : /斤/.test(head[ki]) && !/公斤/.test(head[ki]) ? 0.6 : 1;
    const days = new Map(); // 日期 → { at, kg, fat? }，留最早的一次
    let bad = 0, more = 0;
    rows.slice(at + 1).forEach((r) => {
      const when = readWhen(r[di]), kg = Math.round(parseFloat((r[ki] || '').replace(',', '.')) * rate * 10) / 10;
      const date = when && iso(new Date(when.getTime() - (state.dayStart || 0) * 3600e3));
      if (!date || date > today() || !(kg >= 20 && kg <= 300)) { bad++; return; }
      const cur = days.get(date), fat = fi < 0 ? NaN : Math.round(parseFloat((r[fi] || '').replace(',', '.')) * 10) / 10;
      if (cur) more++;
      if (!cur || when < cur.at) days.set(date, { at: when, kg, ...(okFat(fat) ? { fat } : {}) });
    });
    return { days: [...days].map(([date, { at: _, ...x }]) => ({ date, ...x })).sort((a, b) => b.date.localeCompare(a.date)), bad, more };
  };
  const importWeights = async (file) => {
    const got = await readText(file).then(readWeights).catch(() => null);
    if (!got) return snack('這個檔案找不到「日期」和「體重」欄位，沒有匯入', false);
    if (!got.days.length) return snack('檔案裡沒有讀得懂的體重，沒有匯入', false);
    // add 新的一天、fill 體重一樣只差體脂率、diff 數字不同
    const old = (x) => weightOn(x.date), add = [], fill = [], diff = [];
    let same = 0;
    got.days.forEach((x) => {
      const o = old(x);
      if (!o) add.push(x);
      else if (o.kg !== x.kg || (o.fat != null && x.fat != null && o.fat !== x.fat)) diff.push({ ...o, ...x });
      else if (o.fat == null && x.fat != null) fill.push(x);
      else same++;
    });
    if (!add.length && !fill.length && !diff.length) return snack(`${same} 天的體重都已經有了，沒有新的要匯入`, false);
    ui.wimp = { add, fill, diff };
    const day = (d) => (d.slice(0, 4) === today().slice(0, 4) ? '' : `${Number(d.slice(0, 4))} 年 `) + longDate(d).split('，')[0];
    const list = (l, row) => `<ul class="wlist">${l.slice(0, 7).map(row).join('')}${l.length > 7 ? `<li><span>還有 ${l.length - 7} 天</span></li>` : ''}</ul>`;
    const notes = [got.more ? `同一天量了好幾次，取最早的一次（略過 ${got.more} 筆）。` : '', got.bad ? `有 ${got.bad} 行的日期或體重看不懂，沒有列入。` : ''].filter(Boolean);
    openSheet(`<form data-weight-import>
      <h2 id="sheet-title">匯入體重</h2><p class="sheet__sub">${day(got.days.at(-1).date)}${got.days.length > 1 ? ` 到 ${day(got.days[0].date)}` : ''}，共 ${got.days.length} 天</p>
      <div class="calc">${add.length || !fill.length ? `<p><span>新增</span><strong>${add.length} 天</strong></p>` : ''}${fill.length ? `<p><span>補上體脂率</span><strong>${fill.length} 天</strong></p>` : ''}${diff.length ? `<p><span>和現有的不同</span><strong>${diff.length} 天</strong></p>` : ''}${same ? `<p><span>已經有，數字一樣</span><strong>${same} 天</strong></p>` : ''}</div>
      ${notes.map((t) => `<p class="list-note list-note--flush">${t}</p>`).join('')}
      ${diff.length ? `<h3 class="sheet__h3">數字不同的 ${diff.length} 天</h3>
      <fieldset class="seg" aria-label="數字不同時要用哪個"><label><input type="radio" name="keep" value="mine" checked><span>保留現有的</span></label><label><input type="radio" name="keep" value="file"><span>改用檔案的</span></label></fieldset>
      ${list(diff, (x) => `<li><span>${day(x.date)}</span><b class="wdiff"><span>現有 ${wText(old(x))}</span><span>檔案 ${wText(x)}</span></b></li>`)}` : ''}
      ${add.length ? `<h3 class="sheet__h3">新增的 ${add.length} 天</h3>${list(add, (x) => `<li><span>${day(x.date)}</span><b>${wText(x)}</b></li>`)}` : ''}
      ${fill.length ? `<h3 class="sheet__h3">補上體脂率的 ${fill.length} 天</h3>${list(fill, (x) => `<li><span>${day(x.date)}</span><b>${wText(x)}</b></li>`)}` : ''}
      <div class="sheet__actions"><button class="btn btn--text" type="button" data-sheet-close>取消</button><button class="btn" type="submit" data-wimp-go></button></div>
    </form>`, true);
    syncWeightImport();
  };
  const syncWeightImport = () => {
    const form = sheet.querySelector('form[data-weight-import]'), b = form.querySelector('[data-wimp-go]');
    const n = ui.wimp.add.length + ui.wimp.fill.length + (form.keep?.value === 'file' ? ui.wimp.diff.length : 0);
    b.textContent = n ? `匯入 ${n} 天` : '沒有要匯入的'; b.disabled = !n;
  };
  /* 匯入 Garmin 整包匯出（zip）：只讀每日統計（步數、動態消耗、靜止心率、運動強度）、睡眠、HRV、運動、心率區間這五種檔，其他的連解壓縮都不做；檔案只在這支手機裡讀，不會上傳。
     g 是「從 Garmin 匯入」的記號：下次匯入只會更新有記號的，自己填的不會被蓋掉；改過一次的那天就算自己填的。
     一天的指標 g: 1，運動 g: 活動編號（同一次不會加兩遍）。state.gskip 是刪掉過的活動編號。 */
  const G_FILES = [['day', /(^|\/)UDSFile_[^/]*\.json$/i], ['sleep', /(^|\/)[^/]*sleepData\.json$/i], ['act', /(^|\/)[^/]*summarizedActivities\.json$/i],
    ['health', /(^|\/)[^/]*healthStatusData\.json$/i], ['zone', /(^|\/)[^/]*heartRateZones\.json$/i]];
  const G_MAX = 80e6; // 單一檔解開後的上限
  const gKind = (name) => G_FILES.find(([, re]) => re.test(name))?.[0];
  const unzipGarmin = async (file) => {
    const view = async (a, b) => new DataView(await file.slice(a, b).arrayBuffer());
    const from = Math.max(0, file.size - 65557), tail = await view(from, file.size);
    let e = tail.byteLength - 22;
    while (e >= 0 && tail.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('zip');
    const count = tail.getUint16(e + 10, true), size = tail.getUint32(e + 12, true), at = tail.getUint32(e + 16, true);
    const dir = await view(at, at + size), out = [];
    for (let p = 0, i = 0; i < count && p + 46 <= dir.byteLength && dir.getUint32(p, true) === 0x02014b50; i++) {
      const len = dir.getUint16(p + 28, true), name = new TextDecoder().decode(new Uint8Array(dir.buffer, p + 46, len)), kind = gKind(name);
      const how = dir.getUint16(p + 10, true), packed = dir.getUint32(p + 20, true), full = dir.getUint32(p + 24, true), start = dir.getUint32(p + 42, true);
      p += 46 + len + dir.getUint16(p + 30, true) + dir.getUint16(p + 32, true);
      if (!kind || full > G_MAX || ![0, 8].includes(how)) continue;
      const h = await view(start, start + 30), a = start + 30 + h.getUint16(26, true) + h.getUint16(28, true), raw = file.slice(a, a + packed);
      out.push([kind, await new Response(how ? raw.stream().pipeThrough(new DecompressionStream('deflate-raw')) : raw).json()]);
    }
    return out;
  };
  const G_TYPES = [[/strength/, 'lift'], [/hiit|cardio|elliptical|stair|aerobic|rowing|jump/, 'hiit'], [/running|treadmill/, 'run'], [/walking|hiking/, 'walk'], [/cycling|biking|ride/, 'bike'], [/swim/, 'swim'], [/yoga|pilates|stretch|breath/, 'yoga'], [/ball|tennis|badminton|soccer|pickle|racquet|squash/, 'ball']];
  const gDate = (v) => (/^\d{4}-\d{2}-\d{2}/.test(v || '') ? v.slice(0, 10) : null);
  const gMs = (v) => Date.parse(`${String(v).slice(0, 19)}Z`); // Garmin 的時間字串沒寫時區
  const readGarmin = (parts) => {
    const rows = (k) => parts.filter((p) => p[0] === k).flatMap((p) => [p[1]].flat()).filter((x) => x && typeof x === 'object');
    const steps = new Map(), active = new Map(), sleep = new Map(), rhr = new Map(), hrv = new Map(), watch = new Map(), naps = new Map(), shift = new Map(), acts = new Map(), open = new Set(), ok = (d) => d && d <= today();
    let tiny = 0;
    const more = (d, o) => watch.set(d, { ...watch.get(d), ...o });
    rows('day').forEach((x) => {
      const d = gDate(x.calendarDate), v = Math.round(x.totalSteps), z = gMs(x.wellnessStartTimeLocal) - gMs(x.wellnessStartTimeGmt);
      if (!ok(d)) return;
      if (Number.isFinite(z)) shift.set(d, z); // 那天手錶的時區，出國也不會算錯
      const rest = Math.round(x.restingHeartRate), hard = [x.moderateIntensityMinutes, x.vigorousIntensityMinutes];
      if (rest >= 25 && rest <= 150) rhr.set(d, { v: rest, g: 1 });
      if (okNums(hard, 2, 0, 1440)) more(d, { im: hard });
      const kcal = Math.round(x.activeKilocalories); // 整天的動態消耗，這個檔的單位就是 kcal
      if (kcal > 0 && kcal < 2e4) active.set(d, { v: kcal, g: 1 });
      if (v > 0 && v < 2e5) steps.set(d, { v, g: 1 });
      if (!steps.has(d) && !active.has(d)) return;
      if (gMs(x.wellnessEndTimeLocal) - gMs(x.wellnessStartTimeLocal) < 23 * 3600e3) open.add(d); else open.delete(d);
    });
    const clock = (v, d) => { // 手錶上看到的時:分
      const ms = gMs(v);
      if (!Number.isFinite(ms)) return null;
      return new Date(ms + (shift.get(d) ?? -new Date(ms).getTimezoneOffset() * 60e3)).toISOString().slice(11, 16);
    };
    rows('sleep').forEach((x) => {
      (Array.isArray(x.napList) ? x.napList : []).forEach((n) => { if (ok(gDate(n?.calendarDate)) && n.napTimeSec > 0) naps.set(`${gDate(n.calendarDate)}|${n.napStartTimestampGMT}`, n.napTimeSec / 60); });
      const d = gDate(x.calendarDate), v = Math.round(((x.deepSleepSeconds || 0) + (x.lightSleepSeconds || 0) + (x.remSleepSeconds || 0)) / 60);
      if (!ok(d) || !(v > 0 && v <= 1440)) return;
      const bed = clock(x.sleepStartTimestampGMT, d), wake = clock(x.sleepEndTimestampGMT, d), s = Math.round(x.sleepScores?.overallScore);
      sleep.set(d, { v, ...(bed && wake ? { bed, wake } : {}), ...(s >= 0 && s <= 100 ? { s } : {}), g: 1 });
      more(d, { st: [x.deepSleepSeconds, x.remSleepSeconds, x.lightSleepSeconds, x.awakeSleepSeconds].map((n) => Math.round((n || 0) / 60)) });
    });
    naps.forEach((min, k) => { const d = k.split('|')[0]; more(d, { nap: (watch.get(d)?.nap || 0) + Math.round(min) }); });
    rows('health').forEach((x) => {
      const d = gDate(x.calendarDate), m = (Array.isArray(x.metrics) ? x.metrics : []).find((y) => y?.type === 'HRV'), v = Math.round(m?.value);
      if (!ok(d) || !(v > 0 && v <= 300)) return;
      hrv.set(d, { v, g: 1 });
      if (m.baselineLowerLimit > 0) more(d, { hv: [m.baselineLowerLimit, m.baselineUpperLimit].map(Math.round) });
    });
    const zs = rows('zone'), zone = zs.find((x) => x.sport === 'DEFAULT') || zs[0], hrz = zone ? [1, 2, 3, 4, 5].map((n) => zone[`zone${n}Floor`]) : null;
    rows('act').flatMap((x) => x.summarizedActivitiesExport || [x]).forEach((x) => {
      const id = String(x.activityId ?? ''), min = x.duration / 60e3;
      if (!/^\d{1,20}$/.test(id) || !Number.isFinite(x.startTimeLocal) || !(min > 0)) return;
      const d = new Date(x.startTimeLocal - (state.dayStart || 0) * 3600e3).toISOString().slice(0, 10);
      if (!ok(d)) return;
      if (min < 2) { tiny++; return; } // 多半是按錯
      // 匯出檔的運動熱量是千焦（手錶寫 133 kcal，檔案裡是 557）。從基礎代謝看得出單位：人一分鐘約 1 到 2 kcal，不會超過 2.5
      const all = x.calories, base = x.bmrCalories || 0, unit = base / min > 2.5 ? 4.19 : 1, kcal = Math.round((all - base) / unit);
      const t = String(x.activityType || '').toLowerCase();
      const type = G_TYPES.find(([re]) => re.test(t))?.[1] || 'other', zt = [0, 1, 2, 3, 4, 5, 6].map((n) => (x[`hrTimeInZone_${n}`] || 0) / 60e3);
      const hr = type === 'yoga' ? null : cleanHr({ k: /hiit/.test(t) ? 'hiit' : type === 'lift' ? 'lift' : 'cardio', avg: Math.round(x.avgHr), max: Math.round(x.maxHr), z: [zt[0] + zt[1], zt[2], zt[3], zt[4], zt[5] + zt[6]].map(r1) });
      acts.set(id, { date: d, type, min: Math.min(600, Math.round(min)), ...(base > 0 && kcal >= 0 && kcal <= 5000 ? { kcal, src: 'watch' } : { kcal: null, src: 'none' }), ...(hr && hr.z.some((v) => v) ? { hr } : {}), g: id });
    });
    return { steps, active, sleep, rhr, hrv, watch: new Map([...watch].map(([d, o]) => [d, cleanWatch(o)])), hrz, acts: [...acts.values()].sort((a, b) => a.date.localeCompare(b.date)), open: [...open].sort(), tiny };
  };
  const garminSheet = () => openSheet(`<div>
      <h2 id="sheet-title">匯入 Garmin 資料</h2>
      <p class="sheet__sub">一次補齊手錶的步數、動態消耗、睡眠、心率和運動。</p>
      <ol class="gsteps"><li>用電腦或手機登入 Garmin 帳號，在「資料管理」申請匯出資料。</li><li>等 Garmin 寄信給你，從信裡下載壓縮檔，檔名最後是 .zip。</li><li>不用解壓縮，在下面直接選那個檔。</li></ol>
      <label class="btn btn--wide gpick">${icon('upload', 20)}選壓縮檔<input class="visually-hidden" type="file" multiple accept=".zip,.json,application/zip,application/x-zip-compressed,application/json" data-import-garmin></label>
      <p class="list-note list-note--flush">檔案只在這個裝置裡讀，不會上傳。匯入前會先讓你看有哪些。你自己填過的數字不會被改掉。</p>
      <p class="form-help" aria-live="polite" data-help></p>
      ${garminCount() ? `<div class="sheet__actions"><button class="btn btn--text" type="button" data-garmin-clear>移除之前匯入的</button></div>` : ''}
    </div>`, true);
  const G_METRICS = [['steps', '步數'], ['active', '動態消耗'], ['sleep', '睡眠'], ['rhr', '靜止心率'], ['hrv', '心率變異 HRV']];
  const garminCount = () => Object.values(state.metricVals).filter((o) => o.g).length + state.workouts.filter((w) => w.g).length + Object.keys(state.watch).length;
  const HIIT_MAX = 120; // 間歇不會練超過兩小時，多半是忘了按結束
  const importGarmin = async (files) => {
    const help = sheet.querySelector('[data-help]'), say = (t) => { if (help?.isConnected) help.textContent = t; else snack(t, false); };
    if (files.every((f) => /\.fit$/i.test(f.name))) return say('這是單獨一個 .fit 檔，裡面只有一小段資料。請選 Garmin 寄給你的整包 .zip。');
    if (!('DecompressionStream' in window)) return say('這個瀏覽器太舊，打不開壓縮檔。iPhone 要更新到 iOS 16.4 以上。');
    say('讀取中…');
    const parts = [];
    try {
      for (const f of files) {
        if (/\.json$/i.test(f.name)) { if (gKind(f.name)) parts.push([gKind(f.name), JSON.parse(await f.text())]); } else parts.push(...await unzipGarmin(f));
      }
    } catch { return say('這個檔案打不開，可能沒有下載完整，或不是 .zip。沒有匯入任何東西。'); }
    const got = readGarmin(parts);
    if (G_METRICS.every(([id]) => !got[id].size) && !got.acts.length) return say('這個檔案裡找不到 Garmin 的步數、睡眠或運動。請選 Garmin 寄給你的整包 .zip。');
    const plan = { put: {}, acts: [], maybe: [], watch: {}, hr: {}, hrz: okNums(got.hrz, 5, 30, 240) ? got.hrz : null }, sum = {};
    G_METRICS.forEach(([id]) => {
      const m = got[id];
      const c = sum[id] = { add: 0, upd: 0, mine: 0, all: m.size };
      m.forEach((o, d) => {
        const old = metricOn(d, id);
        if (old && !old.g) c.mine++;
        else if (!old) { c.add++; plan.put[`${d}|${id}`] = o; }
        else if (['v', 'bed', 'wake', 's'].some((k) => old[k] !== o[k])) { c.upd++; plan.put[`${d}|${id}`] = { ...o, ...(old.q != null ? { q: old.q } : {}) }; }
      });
    });
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const more = { add: 0, upd: 0, all: got.watch.size };
    got.watch.forEach((o, d) => {
      const old = state.watch[d];
      if (Object.keys(o).every((id) => same(old?.[id], o[id]))) return;
      more[old ? 'upd' : 'add']++; plan.watch[d] = { ...old, ...o };
    });
    got.acts.forEach((a) => { const w = state.workouts.find((x) => x.g === a.g); if (w && a.hr && !same(w.hr, a.hr)) plan.hr[a.g] = a.hr; }); // 以前匯入的運動，補上心率
    const fix = Object.keys(plan.hr).length;
    const have = new Set(state.workouts.map((w) => w.g).filter(Boolean)), gone = new Set(state.gskip);
    got.acts.forEach((a) => {
      if (have.has(a.g)) return;
      const mine = workoutsOn(a.date).filter((w) => !w.g);
      if (gone.has(a.g)) plan.maybe.push({ ...a, why: '之前刪掉過' });
      else if (mine.length) plan.maybe.push({ ...a, why: `App 裡有：${mine.map(workoutText).join('、')}` });
      else if (a.hr?.k === 'hiit' && a.min > HIIT_MAX) plan.maybe.push({ ...a, why: `長達 ${dur(a.min)}，可能忘了按結束` });
      else plan.acts.push(a);
    });
    ui.gimp = plan;
    const day = (d) => (d.slice(0, 4) === today().slice(0, 4) ? '' : `${Number(d.slice(0, 4))} 年 `) + longDate(d).split('，')[0];
    const dates = [...G_METRICS.flatMap(([id]) => [...got[id].keys()]), ...got.acts.map((a) => a.date)].sort();
    const line = (name, c) => (c.all ? `<p><span>${name}</span><strong>${[c.add ? `新增 ${c.add} 天` : '', c.upd ? `更新 ${c.upd} 天` : ''].filter(Boolean).join('，') || '沒有新的'}</strong></p>` : '');
    const mine = G_METRICS.filter(([id]) => sum[id].mine).map(([id, name]) => `${name} ${sum[id].mine} 天`), openDay = got.open.filter((d) => plan.put[`${d}|steps`] || plan.put[`${d}|active`]);
    const notes = [
      mine.length ? `你自己填過的會保留：${mine.join('、')}。` : '',
      openDay.length ? `${openDay.slice(0, 3).map(day).join('、')}${openDay.length > 3 ? `等 ${openDay.length} 天` : ''}還沒過完一整天，下次匯入會更新。` : '',
      got.tiny ? `有 ${got.tiny} 次運動不到 2 分鐘，可能是按錯，沒有列入。` : '',
      plan.acts.length || plan.maybe.length ? '運動熱量只算活動消耗，不含基礎代謝。' : '',
    ].filter(Boolean);
    const act = (a) => `${workoutType(a.type).name} ${a.min} 分`, burn = (a) => (a.kcal == null ? '－' : `${a.kcal} kcal`);
    const recent = [...plan.acts].reverse();
    openSheet(`<form data-garmin-import>
      <h2 id="sheet-title">匯入 Garmin 資料</h2><p class="sheet__sub">${day(dates[0])} 到 ${day(dates.at(-1))}</p>
      <div class="calc">${G_METRICS.map(([id, name]) => line(name, sum[id])).join('')}${line('睡眠階段、小睡、運動強度', more)}${got.acts.length ? `<p><span>運動</span><strong>${[plan.acts.length ? `新增 ${plan.acts.length} 次` : '', fix ? `${fix} 次補上心率` : ''].filter(Boolean).join('，') || '沒有新的'}</strong></p>` : ''}</div>
      ${notes.map((t) => `<p class="list-note list-note--flush">${t}</p>`).join('')}
      ${plan.maybe.length ? `<h3 class="sheet__h3">要不要加這 ${plan.maybe.length} 次運動</h3><p class="list-note list-note--flush">這幾次不確定要不要算，所以先不加。要加的再勾。</p>
      <div class="gmaybe">${plan.maybe.map((a, i) => `<label class="tcheck"><input type="checkbox" name="act" value="${i}"><span>${day(a.date)}，${act(a)}，${burn(a)}<small>${a.why}</small></span></label>`).join('')}</div>` : ''}
      ${recent.length ? `<h3 class="sheet__h3">新增的運動</h3><ul class="wlist wlist--fat">${recent.slice(0, 5).map((a) => `<li><span>${day(a.date)}<small>${act(a)}</small></span><b>${burn(a)}</b></li>`).join('')}${recent.length > 5 ? `<li><span>還有 ${recent.length - 5} 次</span></li>` : ''}</ul>` : ''}
      <div class="sheet__actions"><button class="btn btn--text" type="button" data-sheet-close>取消</button><button class="btn" type="submit" data-gimp-go></button></div>
    </form>`, true);
    syncGarmin();
  };
  const gimpDays = () => Object.keys(ui.gimp.put).length + Object.keys(ui.gimp.watch).length;
  const syncGarmin = () => {
    const form = sheet.querySelector('form[data-garmin-import]'), b = form.querySelector('[data-gimp-go]');
    const n = gimpDays() + ui.gimp.acts.length + Object.keys(ui.gimp.hr).length + form.querySelectorAll('[name="act"]:checked').length;
    b.textContent = n ? '匯入' : '沒有要匯入的'; b.disabled = !n;
  };
  const garminKeep = () => JSON.stringify({ metricVals: state.metricVals, workouts: state.workouts, metrics: state.metrics, gskip: state.gskip, watch: state.watch, hrz: state.hrz });
  const applyGarmin = (form) => {
    const before = garminKeep(), { put, acts, maybe, watch, hr, hrz } = ui.gimp, picked = [...form.querySelectorAll('[name="act"]:checked')].map((e) => maybe[e.value]).map(({ why: _, ...a }) => a);
    const add = [...acts, ...picked], n = gimpDays(), fix = Object.keys(hr).length;
    if (!n && !add.length && !fix) return;
    Object.assign(state.metricVals, put); Object.assign(state.watch, watch); if (hrz) state.hrz = [...hrz];
    state.workouts.forEach((w) => { if (w.g && hr[w.g]) w.hr = hr[w.g]; });
    state.workouts = [...add.map((a) => ({ id: 'w-' + uid(), ...a })), ...state.workouts]; // 放前面：「上次記的運動」仍是自己記的那筆
    state.gskip = state.gskip.filter((id) => !picked.some((a) => a.g === id));
    G_METRICS.forEach(([id]) => { // 沒打開的指標看不到，匯入就順便打開
      const m = metricDef(id);
      if (!m || m.on || !Object.keys(put).some((k) => k.endsWith(`|${id}`))) return;
      m.on = true;
      if (m.home && activeMetrics().filter((x) => x.home).length > MAX_HOME_METRICS) m.home = false;
    });
    if (!save()) { Object.assign(state, JSON.parse(before)); return snack('瀏覽器空間不夠，沒有匯入', false); }
    ui.gimp = null; closeSheet(); render();
    snack(`已匯入 ${[n ? `${n} 筆每日數值` : '', add.length ? `${add.length} 次運動` : '', fix ? `${fix} 次運動的心率` : ''].filter(Boolean).join('、')}`); ui.undoGarmin = before;
  };
  const clearGarmin = async () => {
    const n = garminCount();
    if (!await ask('移除之前匯入的 Garmin 資料', `會刪掉 ${n} 筆從 Garmin 匯入的步數、動態消耗、睡眠、心率和運動。你自己填的會留著。`, '移除')) return;
    const before = garminKeep();
    Object.keys(state.metricVals).forEach((k) => { if (state.metricVals[k].g) delete state.metricVals[k]; });
    state.workouts = state.workouts.filter((w) => !w.g); state.gskip = []; state.watch = {}; state.hrz = null;
    save(); closeSheet(); render(); snack(`已移除 ${n} 筆 Garmin 資料`); ui.undoGarmin = before;
  };
  const updateBmi = () => {
    const form = sheet.querySelector('form[data-weight]');
    if (!form || !state.body.height) return;
    const b = bmiOf(parseFloat(form.kg.value));
    form.querySelector('[data-bmi]').textContent = b ? `BMI ${b}（身高 ${state.body.height} cm）` : '';
  };

  /* ---------- training ----------
     moves：動作（改名不影響紀錄）；routines：課表，照順序輪流；sessions：練完的紀錄；training：正在練的那一次。
     nextRid 是輪到哪一張：練完輪到的那張才往下走，臨時換別張不影響輪替，所以不會漏掉。
     練完會在 workouts 加一筆重量訓練（sid 指向 session），日記和熱量沿用原本的運動紀錄。 */
  const TEMPLATE = [
    { name: '推', items: [['臥推', 4, '8～10'], ['上斜啞鈴臥推', 3, '10～12'], ['肩推', 3, '8～10'], ['側平舉', 3, '12～15'], ['三頭下壓', 3, '10～12']] },
    { name: '拉', items: [['滑輪下拉', 4, '8～10'], ['坐姿划船', 3, '10～12'], ['單臂啞鈴划船', 3, '10～12'], ['臉拉', 3, '12～15'], ['啞鈴彎舉', 3, '10～12'], ['錘式彎舉', 2, '10～12']] },
    { name: '腿', items: [['深蹲', 4, '8～10'], ['羅馬尼亞硬舉', 3, '8～10'], ['腿推', 3, '10～12'], ['腿後勾', 3, '10～12'], ['提踵', 3, '12～15']] },
  ];
  // 「加動作」清單：部位 → 自由重量、滑輪、器械、徒手。名稱和範本一致，紀錄才會接在一起
  const EQUIP = ['自由重量', '滑輪', '器械', '徒手', '壺鈴', '彈力帶', '其他'];
  const MUSCLES = ['胸部', '背闊肌', '中背', '下背', '肩部', '斜方肌', '頸部', '二頭', '三頭', '前臂', '股四頭', '腿後側', '臀部', '小腿', '大腿內側', '臀外側', '腹部'];
  const COMMON_MOVES = [
    ['胸', '臥推 上斜臥推 下斜臥推 啞鈴臥推 上斜啞鈴臥推 飛鳥', '繩索夾胸', '機械推胸 蝴蝶機夾胸 史密斯臥推', '伏地挺身 雙槓撐體'],
    ['背', '硬舉 槓鈴划船 啞鈴划船 單臂啞鈴划船 T槓划船', '滑輪下拉 反手滑輪下拉 坐姿划船 直臂下拉 臉拉', '機械下拉 機械划船 輔助引體向上', '引體向上 反手引體向上 背部伸展'],
    ['肩', '肩推 啞鈴肩推 阿諾肩推 側平舉 前平舉 反向飛鳥 直立划船 聳肩', '滑輪側平舉', '機械肩推 機械側平舉 蝴蝶機反向飛鳥', ''],
    ['手臂', '槓鈴彎舉 W槓彎舉 啞鈴彎舉 錘式彎舉 牧師椅彎舉 窄握臥推 仰臥三頭伸展 過頭三頭伸展 腕彎舉', '滑輪彎舉 三頭下壓 繩索三頭下壓', '機械彎舉 機械三頭伸展 輔助雙槓撐體', '板凳撐體'],
    ['腿臀', '深蹲 前蹲舉 高腳杯深蹲 羅馬尼亞硬舉 相撲硬舉 保加利亞分腿蹲 弓箭步 登階 臀推 提踵', '滑輪後踢腿', '腿推 哈克深蹲 史密斯深蹲 腿伸展 腿後勾 坐姿腿後勾 腿外展 腿內收 機械臀推 坐姿提踵 機械站姿提踵', '徒手深蹲 臀橋'],
    ['核心', '俄羅斯轉體 健腹輪', '滑輪捲腹', '', '捲腹 抬腿 懸吊抬腿 死蟲 棒式 側棒式'],
    ['有氧', '', '', '跑步機 坡度快走 飛輪 臥式健身車 橢圓機 划船機 登階機', '跳繩'],
    ['間歇', '壺鈴擺盪 戰繩', '', '', '波比跳 登山者 開合跳 高抬腿 深蹲跳 衝刺跑'],
  ];
  // 記法：空白是重量和次數，sec 記秒數，min 記分鐘
  const SEC_MOVES = '棒式 側棒式 戰繩 波比跳 登山者 開合跳 高抬腿 深蹲跳 衝刺跑'.split(' ');
  const GROUPS = [...COMMON_MOVES.map(([g]) => g), '爆發', '伸展'];
  // 名稱 → { g 部位, e 器材, k 記法, c 常見動作, mu 肌群, find 搜尋用的字 }。常見的在前，完整動作庫（moves.js）在後
  const CATALOG = new Map(COMMON_MOVES.flatMap(([g, ...eq]) => eq.flatMap((l, e) => l.split(' ').filter(Boolean).map((n) => [n, { g, e: n === '壺鈴擺盪' ? 4 : n === '戰繩' ? 6 : e, k: g === '有氧' ? 'min' : SEC_MOVES.includes(n) ? 'sec' : '', c: true, mu: '', en: '' }]))));
  (window.FP_MOVES || '').split('\n').filter(Boolean).forEach((line) => {
    const [n, g, e, k, mu, en, h = ''] = line.split('|'), x = CATALOG.get(n), fw = { d: '啞鈴', b: '槓鈴' }[e[1]] ?? '';
    const hp = [...new Set(h.split(',').filter(Boolean).map((i) => Object.keys(PARTS).find((p) => PARTS[p].includes(MUSCLES[i]))).filter(Boolean))]; // 幫忙出力的其他部位
    if (x) Object.assign(x, { mu: MUSCLES[mu], en, fw, hp }); else CATALOG.set(n, { g: GROUPS[g], e: Number(e[0]), fw, k: { s: 'sec', m: 'min' }[k] ?? '', mu: MUSCLES[mu], en, hp });
  });
  // 動作庫沒有的常見動作，補上主要肌群
  Object.entries({ 機械下拉: '背闊肌', 輔助引體向上: '背闊肌', 機械側平舉: '肩部', 輔助雙槓撐體: '三頭', 保加利亞分腿蹲: '股四頭', 機械臀推: '臀部', 抬腿: '腹部' }).forEach(([n, mu]) => { CATALOG.get(n).mu ||= mu; });
  // 幫忙出力的部位，照動作幾乎一樣的那個
  Object.entries({ 機械下拉: '滑輪下拉', 輔助引體向上: '引體向上', 機械側平舉: '側平舉', 保加利亞分腿蹲: '弓箭步', 機械臀推: '臀推' }).forEach(([n, like]) => { CATALOG.get(n).hp ??= CATALOG.get(like).hp; });
  CATALOG.get('輔助雙槓撐體').hp ??= ['胸', '肩']; // 這裡主要算三頭
  CATALOG.forEach((x, n) => { x.find = `${n} ${x.g === '腿臀' ? '腿' : x.g} ${x.mu} ${EQUIP[x.e]} ${x.fw ?? ''} ${x.en}`.toLowerCase(); });
  // 同一個動作的其他說法，搜尋時換成清單裡的字
  const MOVE_WORDS = [[/硬拉/g, '硬舉'], [/平板(支[撐撑]|[撐撑]|式)/g, '棒式'], [/臥舉|仰臥推舉/g, '臥推'], [/啞鈴夾胸|飛鳥夾胸/g, '飛鳥'], [/股四頭肌/g, '股四頭'], [/二頭肌/g, '二頭'], [/三頭肌/g, '三頭'], [/俯臥[撐撑]|掌上壓/g, '伏地挺身'], [/引體上升/g, '引體向上'], [/槓鈴深蹲/g, '深蹲'], [/臀橋推/g, '臀推']];
  const MODES = { '': { unit: '下', what: '次數', sets: 3, reps: '10' }, sec: { unit: '秒', what: '秒數', sets: 3, reps: '30' }, min: { unit: '分', what: '分鐘', sets: 1, reps: '20' } };
  // 有氧可以另外填的欄位：名稱、單位、上限、加減一格多少
  const EXTRA = { sp: ['速度', 'km/h', 60, 0.5], inc: ['坡度', '%', 40, 1], lv: ['阻力', '段', 99, 1] };
  const LEVEL_MOVES = '飛輪 臥式健身車 橢圓機 划船機 登階機 階梯機 風扇車'.split(' ');
  const extrasOf = (m) => { const n = moveName(m); return n === '跳繩' || /泳|踢水|水|空拳|負重|越野|健行/.test(n) ? [] : LEVEL_MOVES.includes(n) ? ['lv'] : n === '跑步機' || n === '坡度快走' ? ['sp', 'inc'] : ['sp']; };
  const cardioText = (x) => Object.keys(EXTRA).filter((k) => x[k]).map((k) => (k === 'sp' ? `${x.sp} km/h` : `${EXTRA[k][0]} ${x[k]}${k === 'inc' ? '%' : ' 段'}`)).join('，');
  const moveMode = (id) => state.moves.find((m) => m.id === id)?.k ?? '';
  const modeOfName = (name, k = '') => { const m = state.moves.find((x) => x.name === name); return m ? m.k ?? '' : CATALOG.get(name)?.k ?? k; };
  const amount = (x, m) => `${x.reps} ${MODES[moveMode(m)].unit}`;
  const KG_STEP = 2.5, MAX_SETS = 20;
  const moveName = (id) => state.moves.find((m) => m.id === id)?.name ?? '動作';
  const moveId = (name, k = '') => {
    const hit = state.moves.find((m) => m.name === name), mode = CATALOG.get(name)?.k ?? k;
    if (hit) return hit.id;
    const id = 'mv-' + uid();
    state.moves.push({ id, name, ...(mode ? { k: mode } : {}) });
    return id;
  };
  const routineById = (id) => state.routines.find((r) => r.id === id);
  const nextRoutine = () => routineById(state.nextRid) || state.routines[0];
  const afterRoutine = (id) => { const i = state.routines.findIndex((r) => r.id === id); return state.routines[(i + 1) % state.routines.length]?.id ?? null; };
  const routineSets = (r) => r.items.reduce((a, i) => a + i.sets, 0);
  const routineTitle = (r) => `${esc(r.name)}${r.demo ? ' <span class="badge">示範</span>' : ''}`;
  const sessionById = (id) => state.sessions.find((s) => s.id === id);
  // 熱身組（w）不算進組數、總量和個人最佳；workSets 只留正式組，setNo 是第幾個正式組
  const workSets = (l) => l.filter((x) => !x.w), setNo = (l, j) => workSets(l.slice(0, j + 1)).length;
  const setLabel = (l, j) => (l[j].w ? '熱身' : `第 ${setNo(l, j)} 組`);
  const sessionSets = (s) => s.items.reduce((a, i) => a + workSets(i.sets).length, 0);
  const sessionsDesc = () => state.sessions.map((s, i) => ({ s, i })).sort((a, b) => b.s.date.localeCompare(a.s.date) || b.i - a.i).map((x) => x.s);
  const topKg = (sets) => Math.max(...sets.map((x) => x.kg ?? 0));
  // 用來比較的數字：重量取最重，秒數取最久，有氧取合計分鐘
  const topOf = (m, sets) => (moveMode(m) === 'min' ? sets.reduce((a, x) => a + x.reps, 0) : moveMode(m) === 'sec' ? Math.max(...sets.map((x) => x.reps)) : topKg(sets));
  const topText = (m, v) => (moveMode(m) ? `${v} ${MODES[moveMode(m)].unit}` : kgText(v));
  // 一個動作的過去紀錄，新的在前
  const historyOf = (m) => sessionsDesc().flatMap((s) => s.items.filter((i) => i.m === m && workSets(i.sets).length).map((i) => { const sets = workSets(i.sets); return { sid: s.id, date: s.date, rid: s.rid, name: s.name, sets, warm: i.sets.filter((x) => x.w), top: topOf(m, sets) }; }));
  // 這個動作在哪幾張課表練過（只算還在的課表），最近練的在前
  const ridsOf = (h) => [...new Set(h.map((x) => x.rid))].filter((id) => routineById(id));
  // 重日和量日分開看：同一個動作在好幾張課表都有，就只拿同一張課表的紀錄；那張還沒練過才借用別張的
  const scoped = (m, rid) => {
    const h = historyOf(m), ids = ridsOf(h), own = h.filter((x) => x.rid === rid);
    return ids.every((id) => id === rid) || !own.length ? h : own;
  };
  // 借用別張課表的紀錄時，要寫出是哪一張
  const fromOther = (x, rid) => !!x && !!rid && x.rid !== rid && !!routineById(x.rid);
  const kgText = (kg) => (kg == null ? '重量未填' : kg ? `${kg} kg` : '自體重');
  // 同重量的組合在一起：40 kg 12、12 下，42.5 kg 10 下
  const setsText = (sets, m) => {
    const k = moveMode(m);
    if (k === 'min') return sets.map((x) => `${x.reps} 分${cardioText(x) ? `（${cardioText(x)}）` : ''}`).join('，');
    const runs = [];
    sets.forEach((x) => { const r = runs.at(-1); if (r && r.kg === x.kg) r.reps.push(x.reps); else runs.push({ kg: x.kg, reps: [x.reps] }); });
    return runs.map((r) => `${k && !r.kg ? '' : `${kgText(r.kg)} `}${r.reps.join('、')} ${MODES[k].unit}`).join('，');
  };
  // 保留次數（RIR）：做完這組還能再做幾下
  const rirName = (v) => (v === 4 ? '4 以上' : String(v));
  const rirText = (sets) => (sets.length > 1 && sets[0].rir != null && sets.every((x) => x.rir === sets[0].rir) ? `每組都還能再做 ${rirName(sets[0].rir)} 下` : sets.some((x) => x.rir != null) ? `還能再做 ${sets.map((x) => (x.rir == null ? '－' : x.rir === 4 ? '4+' : x.rir)).join('、')} 下` : '');
  // 上次每一組都做到目標次數，而且都還有 2 下以上的力氣，就提醒可以加重。輔助器材數字越小越重，不提醒
  const canAdd = (it, last) => !moveMode(it.m) && loadKind(it.m) !== 'help' && !!last && !doneOf(it) && last.sets.every((x) => x.kg > 0 && x.rir >= 2 && x.reps >= Number(it.reps.split('～').at(-1))) && workSets(it.sets).some((x) => x.kg === last.top);
  // 槓片：只有兩邊都要放片的槓鈴動作才算
  const hasBar = (m) => { const n = moveName(m), c = CATALOG.get(n); return !moveMode(m) && !/地雷管|槓片|T槓|滾輪|單臂長槓|捲槓|雙槓|史密斯/.test(n) && (c ? c.fw === '槓鈴' : /槓鈴|W槓/.test(n)); };
  const barOf = (m) => state.moves.find((x) => x.id === m)?.bar ?? (/W槓|曲槓/.test(moveName(m)) ? 10 : 20);
  // 用最少片湊出這個重量。湊不出來就給最接近的上下兩個重量。內部以 1/8 kg 為單位，免得小數誤差
  const plateFit = (kg, bar) => {
    const want = ((kg - bar) / 2) * 8, P = state.gym.plates.map((p) => p * 8), top = Math.floor(want) + Math.max(...P), best = [[]];
    for (let v = 1; v <= top; v += 1) { let b = null; for (const p of P) { const q = best[v - p]; if (q && (!b || q.length + 1 < b.length)) b = [p / 8, ...q]; } best[v] = b; }
    if (Number.isInteger(want) && best[want]) return { list: best[want].sort((a, b) => b - a), lo: kg };
    let lo = Math.floor(want), hi = lo + 1;
    while (!best[lo]) lo -= 1;
    while (hi < top && !best[hi]) hi += 1;
    return { list: null, lo: tidyKg(bar + lo / 4), hi: tidyKg(bar + hi / 4) };
  };
  const platesText = (m, kg, bar = barOf(m)) => {
    if (!Number.isFinite(kg) || kg > 999) return '填重量，就會算每邊放哪幾片';
    if (kg < bar) return `比空槓（${bar} kg）還輕`;
    if (kg === bar) return `只用空槓，${bar} kg`;
    const f = plateFit(kg, bar);
    return f.list ? `每邊 ${[...new Set(f.list)].map((p) => { const n = f.list.filter((x) => x === p).length; return n > 1 ? `${p}×${n}` : p; }).join('＋')}` : `湊不出 ${kg} kg，最接近是 ${f.lo} 或 ${f.hi} kg`;
  };
  const pruneMoves = () => {
    const used = new Set([...state.routines, ...state.sessions, ...(state.training ? [state.training] : [])].flatMap((x) => x.items.map((i) => i.m)));
    state.moves = state.moves.filter((m) => used.has(m.id));
  };
  // 帶入上次每一組的重量和次數；課表裡改過重量（fix）就用新的；沒練過用課表填的重量和次數下限
  const planSets = ({ m, sets, reps, kg, fix }, rid) => {
    const last = scoped(m, rid)[0], warm = last && !fix && !fromOther(last, rid) ? last.warm.map((x) => ({ kg: x.kg, reps: x.reps, w: true, done: false })) : []; // 熱身也照上次
    return [...warm, ...Array.from({ length: sets }, (_, i) => {
      const p = last && (last.sets[i] || last.sets.at(-1));
      return { ...(p ? Object.fromEntries(Object.keys(EXTRA).filter((k) => p[k]).map((k) => [k, p[k]])) : {}), kg: p && !fix ? p.kg : kg ?? (moveMode(m) ? 0 : null), reps: p ? p.reps : parseInt(reps, 10) || 10, done: false };
    })];
  };
  const doneOf = (it) => it.sets.filter((x) => x.done && !x.w).length, workOf = (it) => workSets(it.sets).length;
  const trainCount = (T) => T.items.reduce((a, it) => ({ done: a.done + doneOf(it), all: a.all + (it.skip ? doneOf(it) : workOf(it)) }), { done: 0, all: 0 });
  const trainMin = (T) => Math.max(0, Math.floor((Date.now() - T.start) / 60000));
  const isFinished = (it) => it.skip || (workOf(it) > 0 && doneOf(it) === workOf(it));

  const beginTraining = (r) => {
    state.training = { rid: r.id, name: r.name, date: today(), start: Date.now(), open: 0, items: r.items.map((i) => ({ m: i.m, reps: i.reps, sets: planSets(i, r.id) })) };
    save();
    if (location.hash === '#train') { render(false); window.scrollTo(0, 0); } else location.hash = '#train';
  };
  const startTraining = (rid) => { const r = routineById(rid); if (r) beginTraining(r); };
  // 今天排的不是訓練日：訓練卡上放一行可以換，不擋住開始；換過就可以改回來
  const planRow = () => {
    const date = today(), cur = planFor(date), base = planById(weekPlanId(date)), alt = state.plans.find(isTrainingPlan);
    const row = (text, to, label) => `<p class="tcard__plan"><span>${text}</span><button class="btn btn--text" type="button" data-set-plan="${date}|${to.id}">${label}</button></p>`;
    if (!isTrainingPlan(cur)) return alt && planTotal(alt) ? row(`今天是${esc(cur.name)}，${fmt(planTotal(cur))} 份`, alt, `改用${esc(alt.name)} ${fmt(planTotal(alt))} 份`) : '';
    return state.dayPlan[date] && base && base !== cur ? row(`今天已改用${esc(cur.name)}，${fmt(planTotal(cur))} 份`, base, `改回${esc(base.name)}`) : '';
  };

  // 首頁「下次訓練」的動作清單，平常收起來，點開才看。重量和按「開始」後帶入的一樣
  const nextMoves = (r) => {
    const n = r.items.length, all = !!ui.movesOpen;
    const load = (i) => {
      const k = moveMode(i.m), kg = Math.max(...workSets(planSets(i, r.id)).map((x) => x.kg ?? -1));
      if (k) return `，<b>${esc(i.reps)} ${MODES[k].unit}</b>`;
      return kg < 0 ? '' : `，<b>${kgText(kg)}</b>`;
    };
    return `<button class="btn btn--text tlist__more" type="button" data-next-moves aria-expanded="${all}">${all ? '收起動作' : `看 ${n} 個動作`}${icon(all ? 'up' : 'down', 18)}</button>
      ${all ? `<ol class="tlist">${r.items.map((i) => `<li><span>${esc(moveName(i.m))}</span><span>${i.sets} 組${load(i)}</span></li>`).join('')}</ol>` : ''}`;
  };
  // 哪裡最久沒練，點了看全部部位
  const muscleHint = () => {
    if (!state.sessions.length) return '';
    const rows = muscleRows(), top = rows.filter((r) => r.n === rows[0].n), names = top.map((r) => r.name).join('、');
    if (top.length === rows.length && top[0].n === Infinity) return `<a class="mhint" href="#muscles"><span>肌群狀態</span>${icon('right', 20)}</a>`;
    return `<a class="mhint" href="#muscles"><span>${top[0].n === Infinity ? `${top.some((r) => r.h.length) ? '沒有直接練' : '還沒練過'}：<b>${names}</b>` : `最久沒練：<b>${names}</b>，${agoText(top[0].n)}`}</span>${icon('right', 20)}</a>`;
  };
  const trainCard = () => {
    const T = state.training;
    const card = (head, name, sub, btn, bar = '') => `<section class="tcard" aria-label="訓練"><div class="tcard__txt"><span class="qcard__head">${icon('workout', 20)}${head}</span><b>${name}</b><span class="tcard__sub">${sub}</span></div>${btn}${bar}</section>`;
    if (T) {
      const n = trainCount(T);
      return card('訓練進行中', esc(T.name), `${T.date === today() ? '' : `${shortDate(T.date)} 開始，`}做完 ${n.done} / ${n.all} 組，進度已保留`, '<a class="btn" href="#train">繼續</a>', `<span class="bar" aria-hidden="true"><span style="--p: ${n.all ? n.done / n.all : 0}"></span></span>${planRow()}`);
    }
    if (!state.routines.length) return `<button class="qcard qcard--wide qcard--ghost" type="button" data-routine-setup>${icon('add', 20)}<span>建立訓練課表</span></button>`;
    const nx = nextRoutine(), did = sessionsDesc().find((s) => s.date === today() && s.rid);
    if (did) {
      const min = state.workouts.find((w) => w.sid === did.id)?.min;
      return card('今天練完了', esc(did.name), `${sessionSets(did)} 組${min ? `，${min} 分` : ''}。下次輪到「${esc(nx.name)}」`, `<button class="btn btn--tonal" type="button" data-session-open="${did.id}">看明細</button>`, muscleHint());
    }
    return card('下次訓練', esc(nx.name), `${routineSets(nx)} 組${routineLast(nx)}`, `<button class="btn" type="button" data-train-start="${nx.id}">開始</button>`, planRow() + nextMoves(nx) + muscleHint());
  };
  const routineLast = (r) => { const s = sessionsDesc().find((x) => x.rid === r.id); return s ? `，上次 ${shortDate(s.date)}` : '，還沒練過'; };

  /* ---------- 倒數計時 ----------
     clock 存在 training 裡：steps 是準備、動作、休息的順序，at 是第幾步，end 是這一步結束的時刻，
     left 是暫停時剩下的毫秒（沒暫停是 null）。用時刻算，畫面卡住或重新整理也不會慢掉。
     kind：run 是整頁的倒數，rest 是組間休息，數完變成 over（等你做下一組） */
  let audio = null, wake = null, clockTimer = 0, lastBeep = '';
  const unlockAudio = () => { // iPhone 要在手指點下去的當下才能開聲音
    try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state !== 'running') audio.resume(); } catch { audio = null; }
  };
  const beep = (hz, sec = 0.12, wait = 0) => {
    if (!audio || audio.state !== 'running') return;
    const o = audio.createOscillator(), g = audio.createGain(), t0 = audio.currentTime + wait;
    o.frequency.value = hz; o.connect(g); g.connect(audio.destination);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.5, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + sec);
    o.start(t0); o.stop(t0 + sec + 0.02);
  };
  const clockOf = () => state.training?.clock ?? null;
  const clockLeft = (c) => Math.max(0, c.left ?? c.end - Date.now());
  const mmss = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  const spanText = (sec) => [sec >= 60 ? `${Math.floor(sec / 60)} 分` : '', sec % 60 || sec < 60 ? `${sec % 60} 秒` : ''].filter(Boolean).join(' ');
  // 計時中不讓螢幕自動關掉；不支援的手機就照一般設定
  const syncClock = () => {
    const c = clockOf(), on = !!c && c.left == null && !c.over;
    if (on && !clockTimer) clockTimer = setInterval(tickClock, 200);
    if (!on) { clearInterval(clockTimer); clockTimer = 0; }
    if (on && !wake && document.visibilityState === 'visible' && navigator.wakeLock) {
      wake = navigator.wakeLock.request('screen').then((w) => { w.addEventListener('release', () => { wake = null; }); return w; }).catch(() => { wake = null; });
    }
    if (!on && wake) { wake.then((w) => w?.release()); wake = null; }
  };
  const startClock = (kind, steps) => {
    unlockAudio(); lastBeep = '';
    state.training.clock = { kind, steps, at: 0, end: Date.now() + steps[0].s * 1000, left: null };
    syncClock();
  };
  const restSteps = (s) => [{ t: 'rest', s }];
  // 每個動作休息多久可以分開設；沒設過就用預設
  const restOf = (m) => state.moves.find((x) => x.id === m)?.rest ?? state.rests.lift;
  const restName = (s) => (!s ? '不計時' : s === 90 ? '1 分半' : s === 150 ? '2 分半' : spanText(s));
  const stopRest = () => { if (clockOf()?.kind === 'rest') { delete state.training.clock; syncClock(); } };
  // 打勾後開始組間休息；熱身、全部做完或關掉就不計
  const restAfterSet = (i, j) => {
    const T = state.training, n = trainCount(T), it = T.items[i], sec = restOf(it.m);
    stopRest();
    if (it.sets[j]?.w || moveMode(it.m) === 'min' || !sec || n.done >= n.all) return;
    startClock('rest', restSteps(sec));
  };
  // 休息完要做哪一組：打開的那個動作優先。熱身沒做就先熱身，正式組開始後不再回頭
  const nextSet = () => {
    const T = state.training, todo = T.items.map((_, k) => k).filter((k) => !isFinished(T.items[k])), i = todo.includes(T.open) ? T.open : todo[0];
    if (i == null) return null;
    const it = T.items[i], j = it.sets.findIndex((x) => !x.done && (!x.w || !doneOf(it)));
    return j < 0 ? null : { i, j };
  };
  const endClock = (msg) => { delete state.training.clock; syncClock(); save(); if (location.hash === '#train') render(); if (msg) snack(msg, false); };
  const markWork = (st, reps) => { const x = state.training.items[st.i]?.sets[st.j]; if (x) { x.reps = reps; x.kg ??= 0; x.done = true; } };
  // 換到下一步。late 是超過的毫秒：離開畫面太久就停在下一步等你，不會把沒做的組打勾
  const nextStep = (late = 0) => {
    const T = state.training, c = T.clock, was = c.steps[c.at];
    if (c.at + 1 >= c.steps.length) {
      if (late < 2000) { beep(880, 0.18); beep(1175, 0.4, 0.2); navigator.vibrate?.([80, 60, 160]); }
      if (c.kind === 'rest') { c.over = true; syncClock(); save(); return paintBar(); }
      const n = c.steps.filter((x) => x.t === 'work' && T.items[x.i]?.sets[x.j]?.done).length;
      if (was.i != null) openNextMove(was.i);
      return endClock(`倒數完成，${n} 組已打勾`);
    }
    c.at += 1;
    const st = c.steps[c.at];
    if (late > 2000) { c.left = st.s * 1000; c.away = true; } else c.end = Date.now() - late + st.s * 1000;
    if (st.t === 'work') beep(1047, 0.4); else beep(523, 0.3);
    navigator.vibrate?.(st.t === 'work' ? 120 : 60);
    save(); syncClock(); paintClock();
  };
  const tickClock = () => {
    const c = clockOf();
    if (!c || c.left != null || c.over) return syncClock();
    const st = c.steps[c.at];
    if (c.end - Date.now() > st.s * 1000) c.end = Date.now() + st.s * 1000; // 手機時間被往回調
    const left = c.end - Date.now();
    if (left <= 0) { if (st.t === 'work') markWork(st, st.s); return nextStep(-left); }
    const sec = Math.ceil(left / 1000), key = `${c.at}|${sec}`;
    if (sec <= 3 && key !== lastBeep) { lastBeep = key; beep(784, 0.1); }
    paintClock();
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && clockOf()) { tickClock(); syncClock(); } });
  ['pointerup', 'click'].forEach((k) => document.addEventListener(k, () => { if (clockOf()) unlockAudio(); })); // 重新整理後，點一下畫面聲音就回來；iPhone 要放開手指才算點
  const PHASE = { ready: '準備', work: '動作', rest: '休息' };
  const clockParts = (c) => {
    const T = state.training, st = c.steps[c.at], ms = clockLeft(c), name = (x) => moveName(T.items[x.i].m);
    const work = c.steps.filter((x) => x.t === 'work'), no = c.steps.slice(0, c.at + 1).filter((x) => x.t === 'work').length;
    const next = c.steps.slice(c.at + 1).find((x) => x.t === 'work'), total = Math.ceil((ms + c.steps.slice(c.at + 1).reduce((a, x) => a + x.s * 1000, 0)) / 1000);
    return { t: st.t, left: mmss(Math.ceil(ms / 1000)), p: Math.min(1, ms / (st.s * 1000)), phase: `${PHASE[st.t]}${c.left != null ? '，暫停中' : ''}`,
      name: st.t === 'work' ? name(st) : next ? `接下來：${name(next)}` : '', no: `第 ${st.t === 'work' ? no : no + 1} / ${work.length} 組，全部還有 ${mmss(total)}`,
      after: c.left != null && c.away ? '你剛剛離開了畫面，準備好再按繼續。' : st.t !== 'work' ? '' : next ? `下一個：${name(next)}` : '最後一組',
      pause: c.left != null ? '繼續' : '暫停', skip: st.t === 'work' ? '提早結束' : st.t === 'rest' ? '跳過休息' : '直接開始' };
  };
  const paintClock = () => {
    const c = clockOf(), box = $('.cd, .rest');
    if (!c || !box) return;
    if (c.kind === 'rest') { const el = $('[data-cd="left"]'); if (el) { el.textContent = mmss(Math.ceil(clockLeft(c) / 1000)); box.style.setProperty('--p', Math.min(1, clockLeft(c) / (c.steps[0].s * 1000))); } return; }
    const v = clockParts(c);
    box.dataset.phase = v.t; box.style.setProperty('--p', v.p);
    ['left', 'phase', 'name', 'no', 'after', 'pause', 'skip'].forEach((k) => { const el = $(`[data-cd="${k}"]`); if (el && el.textContent !== v[k]) el.textContent = v[k]; });
  };
  const pageClock = (c) => {
    const v = clockParts(c);
    return `<section class="cd" data-phase="${v.t}" style="--p: ${v.p}" aria-label="倒數計時">
        <p class="cd__no" data-cd="no">${v.no}</p>
        <div aria-live="polite"><p class="cd__phase" data-cd="phase">${v.phase}</p><h2 class="cd__name" data-cd="name">${esc(v.name)}</h2></div>
        <div class="cd__ring"><svg viewBox="0 0 200 200" aria-hidden="true"><circle class="cd__track" cx="100" cy="100" r="92"/><circle class="cd__bar" cx="100" cy="100" r="92" pathLength="1" transform="rotate(-90 100 100)"/></svg><b data-cd="left" role="timer">${v.left}</b></div>
        <p class="cd__after" data-cd="after">${esc(v.after)}</p></section>
      <div class="tbar"><div class="tbar__in cd__acts"><button class="btn btn--text" type="button" data-clock="stop">結束計時</button><button class="btn btn--tonal" type="button" data-clock="skip" data-cd="skip">${v.skip}</button><button class="btn" type="button" data-clock="pause" data-cd="pause">${v.pause}</button></div></div>`;
  };
  // 底部那一塊：平常是「完成訓練」，休息時換成倒數和下一組
  const nextText = ({ i, j }) => { const T = state.training, it = T.items[i], x = it.sets[j], k = moveMode(it.m); return `${i === T.open ? '' : `${esc(moveName(it.m))} `}${setLabel(it.sets, j)}，${x.kg ? `${x.kg} kg ` : x.kg == null && !k ? '重量未填 ' : ''}${amount(x, it.m)}${x.kg && hasBar(it.m) && plateFit(x.kg, barOf(it.m)).list?.length ? `，${platesText(it.m, x.kg)}` : ''}`; };
  // 打開「每組做完都問我」時，休息的那塊上面多一排：剛做完的那組還能再做幾下
  const askRirFor = (i, j) => { const it = state.training.items[i], x = it.sets[j]; ui.rirAsk = state.askRir && !moveMode(it.m) && !x.w && x.rir == null ? { i, j, at: state.training.start } : null; };
  const rirAsk = () => {
    const T = state.training, q = ui.rirAsk, x = q && q.at === T.start && T.items[q.i]?.sets[q.j];
    return x && x.done && !x.w && x.rir == null ? `<div class="rirq" role="group" aria-label="剛做完的那組還能再做幾下"><p>${esc(moveName(T.items[q.i].m))}${setLabel(T.items[q.i].sets, q.j)}，還能再做幾下？</p><div>${[0, 1, 2, 3, 4].map((v) => `<button type="button" data-rir="${q.i}|${q.j}|${v}" aria-label="還能再做 ${rirName(v)} 下">${v === 4 ? '4+' : v}</button>`).join('')}</div></div>` : '';
  };
  const trainBar = () => {
    const T = state.training, n = trainCount(T), c = T.clock, nx = c && nextSet();
    if (!nx) return `<div class="tbar"><div class="tbar__in">${rirAsk()}<button class="btn btn--wide ${n.all && n.done === n.all ? '' : 'btn--tonal'}" type="button" data-train-finish>完成訓練</button></div></div>`;
    const name = setLabel(T.items[nx.i].sets, nx.j), [head, ...rest] = nextText(nx).split('，');
    if (c.over) return `<div class="tbar tbar--rest"><div class="tbar__in rest">${rirAsk()}<div class="rest__top"><p class="rest__over" role="status"><b>休息結束，換${head}</b><span>${rest.join('，')}</span></p><button class="icon-btn" type="button" data-clock="skip" aria-label="收起">${icon('close')}</button></div>
        <div class="rest__acts"><button class="btn rest__btn" type="button" data-clock="again">再休 30 秒</button><button class="btn" type="button" data-set-ok="${nx.i}|${nx.j}">${icon('check', 20)}完成${name}</button></div></div></div>`;
    return `<div class="tbar tbar--rest"><div class="tbar__in rest" style="--p: ${Math.min(1, clockLeft(c) / (c.steps[0].s * 1000))}">${rirAsk()}<div class="rest__top"><p class="rest__time">休息中<b data-cd="left" role="timer">${mmss(Math.ceil(clockLeft(c) / 1000))}</b></p>
        <button class="btn rest__btn" type="button" data-clock="-15" aria-label="休息少 15 秒">−15 秒</button><button class="btn rest__btn" type="button" data-clock="15" aria-label="休息多 15 秒">+15 秒</button><button class="btn rest__btn" type="button" data-clock="skip">跳過</button></div>
        <span class="rest__bar" aria-hidden="true"><span></span></span><p class="rest__next">接著 <b>${nextText(nx)}</b></p></div></div>`;
  };
  // 只換底部和框起來的那一組，不重畫整頁
  const paintBar = (focus) => {
    const bar = $('#main .tbar'), T = state.training;
    if (!bar || !T || T.clock?.kind === 'run') return;
    bar.outerHTML = trainBar();
    const nx = T.clock && nextSet();
    $$('#main .set.is-next').forEach((e) => e.classList.remove('is-next'));
    if (nx) $(`#main .set [data-set-ok="${nx.i}|${nx.j}"]`)?.closest('.set').classList.add('is-next');
    if (focus) $(focus)?.focus({ preventScroll: true });
  };
  const clockAct = (a) => {
    const c = clockOf();
    if (!c) return;
    const st = c.steps[c.at];
    if (a === 'stop') return endClock('已結束計時，做完的組會保留');
    if (a === 'pause') {
      if (c.left != null) { c.end = Date.now() + c.left; c.left = null; delete c.away; } else c.left = clockLeft(c);
      save(); syncClock(); return paintClock();
    }
    if (a === 'skip') {
      if (c.kind === 'rest') { stopRest(); save(); return paintBar('[data-train-finish]'); }
      if (st.t === 'work') { const did = Math.round(st.s - clockLeft(c) / 1000); if (did >= 1) markWork(st, did); } // 記實際做了幾秒
      c.left = null; delete c.away;
      return nextStep();
    }
    if (a === 'again') { startClock('rest', restSteps(30)); save(); return paintBar('[data-clock="skip"]'); }
    c.end += Number(a) * 1000;
    if (c.end <= Date.now()) return clockAct('skip');
    st.s = Math.max(1, Math.min(999, st.s + Number(a)));
    save(); paintClock();
  };
  const isHiit = (m) => CATALOG.get(moveName(m))?.g === '間歇';
  // 設定倒數：間歇動作預設一起輪流做，棒式只做自己
  const intervalSheet = (i) => {
    const T = state.training, it = T.items[i], hiit = isHiit(it.m), left = it.sets.filter((x) => !x.done);
    const can = T.items.map((x, k) => k).filter((k) => moveMode(T.items[k].m) === 'sec' && !isFinished(T.items[k]));
    openSheet(`<form data-interval="${hiit ? 'hiit' : 'sec'}" novalidate><h2 id="sheet-title">倒數計時</h2><p class="sheet__sub">時間到會響，做完的組自動打勾。開始前有 10 秒準備。</p>
      ${can.length > 1 ? `<h3 class="sheet__h3">輪流做這些動作</h3>${can.map((k) => `<label class="tcheck tcheck--row"><input type="checkbox" name="mv" value="${k}" ${k === i || (hiit && isHiit(T.items[k].m)) ? 'checked' : ''}>${esc(moveName(T.items[k].m))}</label>`).join('')}` : `<input type="hidden" name="mv" value="${i}">`}
      ${hiit ? `<h3 class="sheet__h3">常用設定</h3><div class="chips">${[[20, 10, 8], [30, 30, 8], [40, 20, 5]].map(([w, r, n]) => `<button class="chip" type="button" data-iv-set="${w}|${r}|${n}">做 ${w} 休 ${r}，${n} 輪</button>`).join('')}</div>` : ''}
      ${numStep('work', '每次做幾秒', left[0]?.reps ?? 30, 5, 'inputmode="numeric"')}${numStep('pause', '中間休息幾秒', state.rests[hiit ? 'hiit' : 'sec'], 5, 'inputmode="numeric"')}${numStep('rounds', '每個動作做幾輪', left.length || 3, 1, 'inputmode="numeric"')}
      <p class="form-help form-help--plain" aria-live="polite" data-help></p>
      <div class="sheet__actions sheet__actions--split"><button class="btn btn--text" type="button" data-sheet-close>取消</button><button class="btn" type="submit">開始</button></div></form>`, true);
    intervalTotal(sheet.querySelector('form'));
  };
  const intervalRead = (form) => {
    const n = (k) => (form[k].value === '' ? NaN : Number(form[k].value));
    return { ks: [...form.querySelectorAll('[name="mv"]')].filter((x) => x.type === 'hidden' || x.checked).map((x) => Number(x.value)), work: n('work'), pause: n('pause'), rounds: n('rounds') };
  };
  const intervalSteps = ({ ks, work, pause, rounds }, from = () => 0) => {
    const steps = [{ t: 'ready', s: 10 }];
    for (let r = 0; r < rounds; r += 1) ks.forEach((i) => { if (r || i !== ks[0]) { if (pause) steps.push({ t: 'rest', s: pause }); } steps.push({ t: 'work', s: work, i, j: from(i) + r }); });
    return steps;
  };
  const intervalBad = (v) => {
    const T = state.training, whole = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
    if (!v.ks.length) return ['mv', '至少選一個動作。'];
    if (!whole(v.work, 1, 999)) return ['work', '每次做幾秒請填 1 到 999 的整數。'];
    if (!whole(v.pause, 0, 999)) return ['pause', '休息請填 0 到 999 的整數，不休息填 0。'];
    const room = Math.min(...v.ks.map((i) => MAX_SETS - doneOf(T.items[i])));
    return whole(v.rounds, 1, room) ? null : ['rounds', room > 0 ? `輪數請填 1 到 ${room} 的整數。` : `一個動作最多 ${MAX_SETS} 組，已經做滿了。`];
  };
  const intervalTotal = (form) => {
    const v = intervalRead(form), bad = intervalBad(v), steps = bad ? [] : intervalSteps(v);
    form.querySelector('[data-help]').textContent = bad ? bad[1] : `共 ${v.ks.length * v.rounds} 組，連準備 ${spanText(steps.reduce((a, x) => a + x.s, 0))}。`;
    form.querySelectorAll('[aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid'));
  };
  const startInterval = (form) => {
    const T = state.training, v = intervalRead(form), bad = intervalBad(v);
    if (bad) { form.querySelector('[data-help]').textContent = bad[1]; const f = form.querySelector(`[name="${bad[0]}"]`); f.setAttribute('aria-invalid', ''); f.focus(); return; }
    const from = new Map();
    v.ks.forEach((i) => { // 已經打勾的組不動，剩下的換成這次設定的輪數和秒數
      const it = T.items[i], done = it.sets.filter((x) => x.done), like = it.sets.find((x) => !x.done) || done.at(-1);
      from.set(i, done.length);
      it.sets = [...done, ...Array.from({ length: v.rounds }, () => ({ ...like, reps: v.work, done: false }))];
    });
    state.rests[form.dataset.interval] = v.pause;
    startClock('run', intervalSteps(v, (i) => from.get(i)));
    save(); closeSheet(); render(false); window.scrollTo(0, 0); $('[data-clock="pause"]')?.focus({ preventScroll: true });
  };
  const REST_SET = [0, 60, 90, 120, 150, 180, 240, 300];
  const restSheet = (m) => { const now = restOf(m); openSheet(`<h2 id="sheet-title">${esc(moveName(m))}的休息時間</h2><p class="sheet__sub">做完一組會自動開始倒數，時間到會響。下次練這個動作也照這個。</p>
      <div class="ropts" role="group" aria-label="休息多久">${[...new Set([...REST_SET, now])].sort((a, b) => a - b).map((v) => `<button type="button" data-rest-set="${m}|${v}" aria-pressed="${now === v}">${restName(v)}</button>`).join('')}</div>
      <div class="sheet__actions"><button class="btn btn--tonal" type="button" data-sheet-close>關閉</button></div>`, true); };
  const moveNote = (m) => state.moves.find((x) => x.id === m)?.note ?? '';
  const moreSheet = (i) => {
    const it = state.training.items[i], row = (ic, t, s, attr) => `<li><button type="button" ${attr}>${icon(ic)}<span>${t}<small>${s}</small></span>${icon('right', 20)}</button></li>`;
    openSheet(`<h2 id="sheet-title">${esc(moveName(it.m))}</h2><ul class="mrows">
      ${row('chart', '過去紀錄', moveMode(it.m) ? '每次練了多久' : '每次的重量和次數', `data-lift-open="${it.m}"`)}
      ${row('edit', '備註', moveNote(it.m) ? esc(moveNote(it.m)) : '例如握距、座椅高度，下次練會顯示', `data-note-move="${it.m}"`)}
      ${row('close', '今天跳過', '課表不會變', `data-ex-skip="${i}"`)}</ul>
      <div class="sheet__actions"><button class="btn btn--tonal" type="button" data-sheet-close>關閉</button></div>`, true);
  };
  const moveNoteSheet = (m) => openSheet(`<form data-mnote="${m}"><h2 id="sheet-title">${esc(moveName(m))}的備註</h2><p class="sheet__sub">每次練這個動作都會顯示。清空再儲存就會刪掉。</p>
      <label class="field"><span>備註</span><input name="text" type="text" maxlength="60" autocomplete="off" enterkeyhint="done" value="${esc(moveNote(m))}" placeholder="例如：座椅第 3 格"></label>
      <div class="sheet__actions sheet__actions--split"><button class="btn btn--text" type="button" data-sheet-close>取消</button><button class="btn" type="submit">儲存</button></div></form>`, true);
  // 加一組熱身：第一組約正式組的六成，之後每次補上一半的差距；都可以再改
  const addWarm = (it) => {
    const warm = it.sets.filter((x) => x.w), kg = workSets(it.sets)[0]?.kg, l = warm.at(-1), step = (v) => Math.round(v / KG_STEP) * KG_STEP;
    it.sets.splice(warm.length, 0, { kg: kg == null ? null : l ? step(((l.kg ?? 0) + kg) / 2) : step(kg * 0.6), reps: l ? Math.max(1, l.reps - 2) : 5, w: true, done: false });
  };

  // 一次排好熱身：槓鈴從空槓開始，其他動作兩組。都比正式組輕，重複的不列
  const warmPlan = (it) => {
    const kg = workSets(it.sets)[0]?.kg, bar = hasBar(it.m);
    if (!kg || moveMode(it.m) || loadKind(it.m) || it.sets.some((x) => x.w)) return [];
    const b = barOf(it.m), fit = (v) => { const q = Math.round(v / KG_STEP) * KG_STEP; return bar ? (q <= b ? b : plateFit(q, b).lo) : q; };
    const l = bar ? [[b, 10], [fit(kg * 0.5), 5], [fit(kg * 0.7), 3], [fit(kg * 0.85), 2]] : [[fit(kg * 0.5), 8], [fit(kg * 0.75), 3]];
    return l.filter(([v], i) => v > 0 && v < kg && l.findIndex((x) => x[0] === v) === i).map(([v, reps]) => ({ kg: v, reps, w: true, done: false }));
  };
  const warmSheet = (i, l) => {
    const it = state.training.items[i], bar = hasBar(it.m);
    openSheet(`<h2 id="sheet-title">${esc(moveName(it.m))}的熱身</h2><p class="sheet__sub">照正式組 ${workSets(it.sets)[0].kg} kg 排的，越後面越重、次數越少。加進去後每組都可以改。</p>
      <ul class="wlist wlist--x">${l.map((x, k) => `<li><span>熱身 ${k + 1}${bar ? `<small>${platesText(it.m, x.kg)}</small>` : ''}</span><b>${x.kg} kg，${x.reps} 下</b></li>`).join('')}</ul>
      <div class="sheet__actions sheet__actions--split"><button class="btn btn--text" type="button" data-warm-one="${i}">只加一組</button><button class="btn" type="button" data-warm-all="${i}">${icon('add')}加這 ${l.length} 組</button></div>`, true);
  };

  /* #train：正在練 */
  const pageTrain = () => {
    const T = state.training, n = trainCount(T);
    topbar(`<a class="icon-btn" href="#home" aria-label="返回首頁">${icon('back')}</a><h1>${esc(T.name)}</h1><button class="btn btn--text" type="button" data-train-swap>換課表</button>`);
    document.title = `FitPlanner 訓練，${T.name}`;
    syncClock();
    if (T.clock?.kind === 'run') { $('#topbar').querySelector('[data-train-swap]').remove(); return pageClock(T.clock); }
    const minCell = (x, i, j, m) => { const ks = extrasOf(m); return ks.length || cardioText(x) ? `<button class="set__val" type="button" data-set-edit="${i}|${j}" aria-label="第 ${j + 1} 組${cardioText(x) || `${EXTRA[ks[0]][0]}未填`}，點一下修改"><small>${cardioText(x) || `填${EXTRA[ks[0]][0]}`}</small></button>` : '<span></span>'; };
    // 和上次不一樣才在組名下面寫上次的數字；上次組數比較少就寫沒做，第一次練的動作不顯示
    const wasText = (p, m) => (!p ? '上次沒做' : `上次 <i>${!moveMode(m) && p.kg ? `${p.kg}×${p.reps}` : `${p.kg ? `${p.kg} kg ` : ''}${amount(p, m)}`}</i>`);
    const nx = T.clock ? nextSet() : null;
    const setRow = (x, i, j, m, last) => { const sets = T.items[i].sets, name = setLabel(sets, j), p = last?.sets[setNo(sets, j) - 1], was = last && !x.w && !(x.done && x.rir != null) && !(p && p.kg === x.kg && p.reps === x.reps);
      return `<li class="set ${x.w ? 'set--warm' : ''} ${x.done ? 'is-done' : ''} ${nx && nx.i === i && nx.j === j ? 'is-next' : ''}"><span class="set__n">${name}${was ? `<small>${wasText(p, m)}</small>` : ''}${x.done && x.rir != null ? `<small>還能 ${x.rir === 4 ? '4+' : x.rir} 下</small>` : ''}</span>
        ${moveMode(m) === 'min' ? minCell(x, i, j, m) : `<button class="set__val" type="button" data-set-edit="${i}|${j}" aria-label="${name}重量，${kgText(x.kg)}，點一下修改">${x.kg ? `${x.kg} <small>kg</small>` : `<small>${x.kg == null ? '填重量' : '自體重'}</small>`}</button>`}
        <button class="set__val" type="button" data-set-edit="${i}|${j}" aria-label="${name}${MODES[moveMode(m)].what}，${amount(x, m)}，點一下修改">${x.reps} <small>${MODES[moveMode(m)].unit}</small></button>
        <button class="set__ok" type="button" data-set-ok="${i}|${j}" aria-pressed="${x.done}" aria-label="${name}完成">${icon('check', 22)}</button></li>`; };
    // 熱身都做完就收成一行，點一下再打開
    const setList = (it, i, last) => {
      const warm = it.sets.filter((x) => x.w), fold = warm.length && warm.every((x) => x.done) && ui.warmOpen !== `${T.start}|${i}`;
      return `<ol class="sets">${fold ? `<li class="set set--fold is-done"><span class="set__n">熱身</span><span class="set__sum">${warm.map((x) => `${x.kg ? `${x.kg}×` : ''}${x.reps}`).join('，')}${warm.some((x) => x.kg) ? ' kg' : ' 下'}</span><button class="set__ok" type="button" data-warm-open="${i}" aria-expanded="false" aria-label="熱身 ${warm.length} 組做完了，點一下展開">${icon('check', 22)}</button></li>` : ''}
        ${it.sets.map((x, j) => (x.w && fold ? '' : `${warm.length && j === warm.length ? '<li class="sets__line" aria-hidden="true"></li>' : ''}${setRow(x, i, j, it.m, last)}`)).join('')}</ol>`;
    };
    const lastLine = (it, last) => {
      const k = moveMode(it.m), text = last ? `上次 ${shortDate(last.date)}${fromOther(last, T.rid) ? `（${esc(last.name)}）` : ''}：<b>${setsText(last.sets, it.m)}</b>${rirText(last.sets) ? `，${rirText(last.sets)}` : ''}` : '第一次練';
      return `<div class="ex__last"><span>${text}</span>${k === 'min' ? '' : `<button class="rchip" type="button" data-rest-open="${it.m}" aria-label="${esc(moveName(it.m))}組間${restOf(it.m) ? '休息 ' : ''}${restName(restOf(it.m))}，點一下修改">${icon('clock', 18)}${restOf(it.m) ? `休息 ${restName(restOf(it.m))}` : '不計時'}</button>`}</div>
        ${moveNote(it.m) ? `<button class="ex__note" type="button" data-note-move="${it.m}" aria-label="備註：${esc(moveNote(it.m))}，點一下修改">${icon('edit', 18)}<span>${esc(moveNote(it.m))}</span></button>` : ''}${canAdd(it, last) ? '<p class="ex__tip">上次每組都還有 2 下以上的力氣，今天可以試著加一點重量。</p>' : ''}`;
    };
    const row = (it, i) => {
      const open = T.open === i, fin = isFinished(it), dn = doneOf(it), last = scoped(it.m, T.rid)[0], k = moveMode(it.m);
      const was = it.sets.filter((x) => x.done && !x.w);
      const sub = it.skip ? '今天跳過' : fin ? setsText(was, it.m) : `目標 ${esc(it.reps)} ${MODES[k].unit}${last && !open ? `，上次 ${topText(it.m, last.top)}` : ''}`;
      const act = (attr, t, off) => `<button class="btn btn--text" type="button" ${attr} ${off ? 'disabled' : ''}>${t}</button>`;
      return `<li class="ex ${fin ? 'is-done' : ''}"><button class="ex__head" type="button" data-ex-open="${i}" aria-expanded="${open}">
          <span><span class="ex__name">${esc(moveName(it.m))}</span><span class="ex__sub">${sub}</span></span>
          <span class="ex__count">${dn} / ${it.skip ? dn : workOf(it)} 組</span>${icon(open ? 'up' : fin && !it.skip ? 'check' : 'down', 22)}</button>
        ${open ? `${it.skip ? '' : lastLine(it, last) + setList(it, i, last)}
          ${k === 'sec' && !fin ? `<div class="ex__cd"><button class="btn btn--tonal btn--wide" type="button" data-interval-open="${i}">${icon('clock', 20)}倒數計時</button></div>` : ''}
          <div class="ex__acts">${it.skip ? act(`data-lift-open="${it.m}"`, '過去紀錄') + act(`data-ex-skip="${i}"`, '還是要練') : `${k ? '' : act(`data-warm-add="${i}"`, '加熱身', it.sets.length - workOf(it) >= 6)}${act(`data-set-add="${i}"`, '加一組', workOf(it) >= MAX_SETS)}${act(`data-move-swap="${i}"`, '換動作')}${act(`data-ex-more="${i}"`, '更多')}`}</div>` : ''}</li>`;
    };
    return `<div class="tprog"><p><b>${n.done} / ${n.all} 組</b><span data-elapsed>${elapsedText(T)}</span></p><span class="bar" aria-hidden="true"><span style="--p: ${n.all ? n.done / n.all : 0}"></span></span></div>
      <ol class="exs">${T.items.map(row).join('')}</ol>
      <div class="exs"><button class="irow irow--add" type="button" data-move-add>${icon('add', 20)}<span>加一個動作</span></button></div>
      ${trainBar()}`;
  };
  const elapsedText = (T) => { const m = trainMin(T); return m > 240 ? `${shortDate(T.date)}開始` : `已練 ${m} 分`; };
  setInterval(() => { const el = document.querySelector('[data-elapsed]'); if (el && state.training) el.textContent = elapsedText(state.training); }, 20000);

  const numStep = (name, label, val, step, extra = '') => `<label class="tlab" for="ns-${name}">${label}</label><div class="stepper"><button class="icon-btn" type="button" data-num-step="${name}|${-step}" aria-label="${label}減 ${step}">${icon('minus')}</button>
      <input id="ns-${name}" name="${name}" type="number" step="any" min="0" max="999" value="${val ?? ''}" ${extra}><button class="icon-btn" type="button" data-num-step="${name}|${step}" aria-label="${label}加 ${step}">${icon('add')}</button></div>`;
  // 重量下面那一行：每邊放哪幾片；點開可以改槓重、勾健身房有的槓片，改了馬上存
  const platesBox = (m, kg) => (hasBar(m) ? `<details class="fmore plates" data-plates="${m}"><summary><span><b data-plates-out aria-live="polite">${platesText(m, kg ?? NaN)}</b><small data-plates-bar>槓 ${barOf(m)} kg，重量含槓</small></span>${icon('down', 20)}</summary>
      ${numStep('bar', '槓重（kg）', barOf(m), KG_STEP, 'inputmode="decimal"')}<p class="tlab">健身房有這些槓片（kg）</p><div class="chips rpick plates__pick">${PLATES.map((p) => `<label class="chip"><input class="visually-hidden" type="checkbox" name="plate" value="${p}" ${state.gym.plates.includes(p) ? 'checked' : ''}>${p}</label>`).join('')}</div></details>` : '');
  const syncPlates = (form, changed = '') => {
    const box = form.querySelector('[data-plates]');
    if (!box) return;
    const m = box.dataset.plates, bar = parseFloat(form.bar.value), own = [...form.querySelectorAll('[name="plate"]:checked')].map((x) => Number(x.value));
    if (changed === 'bar' && bar >= 0 && bar <= 100) { state.moves.find((x) => x.id === m).bar = tidyKg(bar); save(); }
    if (changed === 'plate') { if (!own.length) { form.querySelector('[data-help]').textContent = '至少要勾一種槓片。'; form.querySelectorAll('[name="plate"]').forEach((x) => { x.checked = state.gym.plates.includes(Number(x.value)); }); } else { state.gym.plates = own; save(); } }
    box.querySelector('[data-plates-out]').textContent = platesText(m, parseFloat(form.kg.value));
    box.querySelector('[data-plates-bar]').textContent = `槓 ${barOf(m)} kg，重量含槓`;
  };
  const setSheet = (i, j) => {
    const it = state.training.items[i], x = it.sets[j], p = x.w ? null : scoped(it.m, state.training.rid)[0]?.sets[setNo(it.sets, j) - 1];
    const k = moveMode(it.m), rest = !k && it.sets.some((y, n) => n !== j && !y.done && !y.w);
    const extras = k === 'min' ? Object.keys(EXTRA).filter((e) => extrasOf(it.m).includes(e) || x[e]) : [];
    openSheet(`<form data-set="${i}|${j}" novalidate><h2 id="sheet-title">${esc(moveName(it.m))}，${setLabel(it.sets, j)}</h2>
      <p class="sheet__sub">${p ? `上次 ${setsText([p], it.m)}。` : ''}點數字可以直接輸入${k === 'min' ? `${extras.length ? `，${extras.map((e) => EXTRA[e][0]).join('和')}可以不填` : ''}` : k ? '，沒有加重就填 0' : '，自體重動作填 0'}。</p>
      ${k ? '' : `<fieldset class="seg" aria-label="這一組是">${[['', '正式組'], ['1', '熱身']].map(([v, n]) => `<label><input type="radio" name="warm" value="${v}" ${!!v === !!x.w ? 'checked' : ''}><span>${n}</span></label>`).join('')}</fieldset><p class="list-note list-note--flush" data-warm-hint ${x.w ? '' : 'hidden'}>熱身不算進組數、總量和個人最佳，做完也不會倒數。</p>`}
      ${k ? '' : numStep('kg', '重量（kg）', x.kg, KG_STEP, 'inputmode="decimal" placeholder="0"') + platesBox(it.m, x.kg)}${numStep('reps', k === 'min' ? '時間（分鐘）' : k ? '時間（秒）' : '次數（下）', x.reps, k === 'sec' ? 5 : 1, 'inputmode="numeric"')}${k === 'sec' ? numStep('kg', '加重（kg）', x.kg, KG_STEP, 'inputmode="decimal" placeholder="0"') : ''}${extras.map((e) => numStep(e, `${EXTRA[e][0]}（${EXTRA[e][1]}）`, x[e], EXTRA[e][3], 'inputmode="decimal" placeholder="可不填"')).join('')}
      ${k ? '' : `<div data-rir-box ${x.w ? 'hidden' : ''}><p class="tlab" id="rir-lab">做完還能再做幾下（可不填）</p><fieldset class="seg seg--rir" aria-labelledby="rir-lab">${['', 0, 1, 2, 3, 4].map((v) => `<label><input type="radio" name="rir" value="${v}" ${v === (x.rir ?? '') ? 'checked' : ''}><span>${v === '' ? '不填' : v === 4 ? '4+' : v}</span></label>`).join('')}</fieldset><label class="tcheck"><input type="checkbox" name="askrir" ${state.askRir ? 'checked' : ''}>每組做完都問我</label></div>`}
      ${rest ? `<label class="tcheck" ${x.w ? 'hidden' : ''}><input type="checkbox" name="rest" ${it.sets.every((y) => y.w || y.kg == null) ? 'checked' : ''}>其他沒做的組也用這個重量</label>` : ''}
      <p class="form-help" aria-live="polite" data-help></p>
      <div class="sheet__actions sheet__actions--split"><button class="btn btn--text" type="button" data-set-del="${i}|${j}">刪除這組</button><button class="btn" type="submit">${icon('check')}${x.done ? '儲存' : '儲存並打勾'}</button></div></form>`, true);
  };
  // 改了重量就自動勾「其他組也用」。各組原本重量不同（例如金字塔組）或自己動過勾選，就不代勞
  const linkRest = (form) => {
    const [i, j] = form.dataset.set.split('|').map(Number), it = state.training.items[i], x = it.sets[j], box = form.rest;
    if (!box || box.dataset.touched || x.kg == null || !it.sets.every((y, k) => k === j || y.w || y.done || y.kg === x.kg)) return;
    const kg = parseFloat(form.kg.value);
    if (form.warm.value) return;
    box.checked = Number.isFinite(kg) && kg !== x.kg;
  };
  // 打勾後，這個動作做完就自動打開下一個還沒做的
  const openNextMove = (i) => {
    const T = state.training;
    if (!isFinished(T.items[i])) return;
    const rest = T.items.map((it, k) => k).filter((k) => !isFinished(T.items[k]));
    T.open = rest.find((k) => k > i) ?? rest[0] ?? -1;
  };
  const movePicker = (mode, i) => {
    const T = state.training, old = mode === 'swap' ? moveName(T.items[i].m) : null;
    ui.pick = { for: 'train', g: CATALOG.get(old)?.g ?? '', e: '', k: '' }; // 換動作先看同一個部位
    openSheet(`<form data-move="${mode}|${i ?? ''}"><h2 id="sheet-title">${old ? `把「${esc(old)}」換成` : '加一個動作'}</h2>
      <p class="sheet__sub">只影響今天，課表不會變。${old ? '已經打勾的組會保留。' : ''}</p>
      ${pickInput('確定')}</form>`, true);
  };
  const applyMove = (form, m) => {
    const T = state.training, [mode, idx] = form.dataset.move.split('|');
    if (T.items.some((x) => x.m === m)) { form.querySelector('[data-help]').textContent = '今天已經有這個動作。'; return; }
    const i = Number(idx), old = mode === 'swap' ? T.items[i] : null;
    const k = moveMode(m), like = old && moveMode(old.m) === k, reps = like ? old.reps : defaultsFor(moveName(m)).reps, left = !like ? defaultsFor(moveName(m)).sets : old ? workSets(old.sets).filter((x) => !x.done).length || workOf(old) : 3;
    const fresh = { m, reps, sets: planSets({ m, sets: left, reps }, T.rid) };
    if (!old) { T.items.push(fresh); T.open = T.items.length - 1; }
    else if (doneOf(old)) { old.sets = old.sets.filter((x) => x.done); T.items.splice(i + 1, 0, fresh); T.open = i + 1; }
    else { T.items[i] = fresh; T.open = i; }
    save(); closeSheet(); render();
  };
  const routineRow = (r, attrs, trail, badge = '') => `<li><button class="tile" type="button" ${attrs}><span class="tile__lead">${esc(r.name.slice(0, 1))}</span><span class="tile__txt"><span class="tile__title">${esc(r.name)}${badge}</span><span class="tile__sub">${r.items.length} 個動作，${routineSets(r)} 組${routineLast(r)}</span></span><span class="tile__trail">${trail}</span></button></li>`;
  // 直接選一張開始練；選的不是輪到的那張，輪替順序不變
  const pickSheet = () => {
    const nx = nextRoutine();
    if (!nx) return setupSheet();
    openSheet(`<h2 id="sheet-title">要練哪一張？</h2><p class="sheet__sub">點一下就開始。${state.routines.length > 1 ? `選別張不影響輪替，「${esc(nx.name)}」下次還是會輪到。` : ''}</p>
      <ul class="list">${state.routines.map((r) => routineRow(r, `data-train-start="${r.id}"`, icon('right'), r === nx ? ' <span class="badge">輪到這張</span>' : '')).join('')}</ul>`, true);
  };
  const swapSheet = () => {
    const T = state.training;
    openSheet(`<h2 id="sheet-title">換課表</h2><p class="sheet__sub">臨時換一張不影響輪替，原本輪到的下次還是會出現。</p>
      <ul class="list">${state.routines.map((r) => routineRow(r, `data-train-to="${r.id}" aria-pressed="${r.id === T.rid}"`, r.id === T.rid ? icon('check') : '')).join('')}</ul>
      <div class="sheet__actions"><button class="btn btn--text" type="button" data-train-drop>放棄這次訓練</button></div>`, true);
  };
  const dropTraining = async () => {
    const n = trainCount(state.training).done;
    if (!await ask('放棄這次訓練？', n ? `已經打勾的 ${n} 組不會記錄，沒辦法復原。` : '還沒有打勾的組，不會留下紀錄。', '放棄', '', '繼續練')) return;
    state.training = null; pruneMoves(); save(); syncClock(); closeSheet(); goHome();
  };
  // 這次破了個人最佳的動作：比所有課表以前的最重（棒式看最久）。第一次練、有氧和輔助器材不算
  const newBests = (T) => T.items.flatMap((it) => {
    const sets = it.sets.filter((x) => x.done && !x.w), k = moveMode(it.m), h = historyOf(it.m);
    if (!sets.length || !h.length || k === 'min' || loadKind(it.m) === 'help') return [];
    const v = topOf(it.m, sets), old = h.reduce((a, x) => (x.top >= a.top ? x : a)); // 一樣重取最早那次
    return v > old.top ? [`<li><b>${esc(moveName(it.m))}新最佳 ${topText(it.m, v)}</b><small>之前 ${topText(it.m, old.top)}，${shortDate(old.date)}</small></li>`] : [];
  });
  const bestLines = (T) => { const l = newBests(T); return l.length ? `<div class="pr">${icon('flag')}<ul>${l.join('')}</ul></div>` : ''; };
  // 回首頁。已經在首頁（例如按了手機的返回）就要自己重畫，不然畫面還是舊的
  const goHome = () => { if (location.hash === '#home') render(); else location.hash = '#home'; };
  const finishSheet = () => {
    const T = state.training, n = trainCount(T), min = trainMin(T);
    if (!n.done) return dropTraining();
    const next = T.rid === nextRoutine()?.id ? routineById(afterRoutine(T.rid)) : nextRoutine();
    openSheet(`<form data-finish novalidate><h2 id="sheet-title">練完了：${esc(T.name)}</h2>
      <p class="sheet__sub">${n.done} 組${next ? `。下次輪到「${esc(next.name)}」` : ''}。${n.all > n.done ? `還有 ${n.all - n.done} 組沒打勾，不會記錄。` : ''}</p>
      ${bestLines(T)}
      <input type="hidden" name="type" value="lift">
      <label class="field"><span>時間（分鐘）</span><input name="min" type="number" inputmode="numeric" min="1" max="600" step="1" value="${min >= 1 && min <= 240 ? min : ''}" placeholder="60"></label>
      <details class="fmore"><summary><span>加上活動消耗<small>${latestWeight() ? '不填就用體重估算' : '可不填'}</small></span>${icon('down', 20)}</summary>
      ${kcalFields(T.date)}
      <p class="list-note list-note--flush">會記到${T.date === today() ? '今天' : shortDate(T.date)}的「運動」。只記錄，不會加回份數目標。</p></details>
      <p class="form-help" aria-live="polite" data-help></p>
      <div class="sheet__actions sheet__actions--split"><button class="btn btn--text" type="button" data-sheet-close>繼續練</button><button class="btn" type="submit">${icon('check')}完成並記錄</button></div></form>`, true);
    syncWorkout(sheet.querySelector('form'));
  };
  const finishTraining = (form) => {
    const T = state.training, w = readWorkout(form, 'lift', T.date);
    if (!w) return;
    const before = JSON.stringify(state), items = [];
    T.items.forEach((it) => {
      const sets = it.sets.filter((x) => x.done).map(({ done, ...x }) => ({ ...x, kg: x.kg ?? 0 }));
      if (!workSets(sets).length) return;
      const same = items.find((x) => x.m === it.m);
      if (same) same.sets = [...same.sets, ...sets].sort((a, b) => !!b.w - !!a.w); else items.push({ m: it.m, sets });
    });
    const sid = 'ss-' + uid(), turn = T.rid === nextRoutine()?.id;
    state.sessions.push({ id: sid, date: T.date, rid: T.rid, name: T.name, turn, items });
    state.workouts.push({ id: 'w-' + uid(), date: T.date, type: 'lift', ...w, sid });
    routineById(T.rid)?.items.forEach((it) => { const did = items.find((x) => x.m === it.m); if (did) { if (moveMode(it.m) !== 'min') it.kg = topKg(workSets(did.sets)); delete it.fix; } });
    if (turn) state.nextRid = afterRoutine(T.rid);
    state.training = null;
    pruneMoves();
    if (!save()) { state = JSON.parse(before); form.querySelector('[data-help]').textContent = '瀏覽器空間不夠，存不下來。進度還在，先匯出備份再試。'; return; }
    syncClock(); closeSheet(); goHome();
    snack(`${T.name} ${sessionSets(sessionById(sid))} 組，${w.min} 分${w.kcal == null ? '' : `，${w.kcal} kcal`}`, false);
  };

  /* 練完的明細、編輯、補記 */
  const sessMin = (s) => state.workouts.find((w) => w.sid === s.id)?.min;
  const sessText = (s) => `${sessionSets(s)} 組${sessMin(s) ? `，${sessMin(s)} 分` : s.rid ? '' : '，補記'}`;
  // 每次訓練：照日期排，按月分開；很多的話先列最近的
  const SESS_PAGE = 40;
  const sessionList = () => {
    const all = sessionsDesc(), l = all.slice(0, ui.sessMore || SESS_PAGE), months = [...new Set(l.map((x) => x.date.slice(0, 7)))];
    return months.map((k) => `<h2 class="list-head">${Number(k.slice(0, 4))} 年 ${Number(k.slice(5))} 月，${all.filter((x) => x.date.startsWith(k)).length} 次</h2><ul class="irows">${l.filter((x) => x.date.startsWith(k)).map((x) => { const d = parse(x.date), min = sessMin(x);
      return `<li><button class="irow irow--kg" type="button" data-session-open="${x.id}"><span class="irow__txt"><span class="irow__name">${esc(x.name)}</span><span class="irow__sub">${d.getMonth() + 1}/${d.getDate()} 週${'日一二三四五六'[d.getDay()]}</span></span><span class="irow__num"><span><b>${sessionSets(x)}</b> 組</span><small>${min ? `${min} 分` : x.rid ? '' : '補記'}</small></span>${icon('right', 20)}</button></li>`; }).join('')}</ul>`).join('')
      + (all.length > l.length ? `<button class="btn btn--text sess__more" type="button" data-sess-more>看更早的 ${all.length - l.length} 次${icon('down', 18)}</button>` : '');
  };
  const sessionSheet = (sid) => {
    const s = sessionById(sid), w = state.workouts.find((x) => x.sid === sid);
    openSheet(`<h2 id="sheet-title">${esc(s.name)}</h2><p class="sheet__sub">${longDate(s.date)}${w ? `，${w.min} 分${w.kcal == null ? '' : `，${w.kcal} kcal`}` : ''}</p>
      <ul class="wlist">${s.items.map((i) => `<li><span>${esc(moveName(i.m))}<small class="wlist__ex">${workSets(i.sets).length} 組${rirText(workSets(i.sets)) ? `，${rirText(workSets(i.sets))}` : ''}${i.sets.some((x) => x.w) ? `，熱身 ${setsText(i.sets.filter((x) => x.w), i.m)}` : ''}</small></span><b>${setsText(workSets(i.sets), i.m)}</b></li>`).join('')}</ul>
      <div class="sheet__actions sheet__actions--split"><button class="btn btn--text" type="button" data-session-del="${sid}">${icon('trash')}刪除</button><button class="btn btn--tonal" type="button" data-session-edit="${sid}">${icon('edit')}編輯</button></div>`, true);
  };
  const removeSession = (sid) => {
    const s = sessionById(sid);
    if (s.turn && sessionsDesc().find((x) => x.rid) === s && routineById(s.rid)) state.nextRid = s.rid; // 刪掉最近一次，輪替退回那一張
    state.sessions = state.sessions.filter((x) => x !== s);
    state.workouts = state.workouts.filter((w) => w.sid !== sid);
    pruneMoves();
  };
  const deleteSession = async (sid) => {
    const s = sessionById(sid);
    if (!await ask('刪除這次訓練？', `${shortDate(s.date)}「${esc(s.name)}」每一組的重量，還有這筆運動消耗都會刪掉，沒辦法復原。`, '刪除')) return;
    removeSession(sid); save(); closeSheet(); render(); snack('已刪除這次訓練', false);
  };
  // only：只編輯一個動作（從過去紀錄進來）；sid 空白是補記
  const sessionEditor = (sid, only = null) => {
    const s = sid ? sessionById(sid) : null, w = s && !only && state.workouts.find((x) => x.sid === sid);
    const last = only && !s ? historyOf(only)[0] : null;
    ui.sess = s ? { sid, only, date: s.date, solo: !s.rid, w: w ? { min: w.min, kcal: w.kcal } : null, items: JSON.parse(JSON.stringify(only ? s.items.filter((i) => i.m === only) : s.items)) }
      : { sid: null, only, date: '', solo: true, w: null, items: [{ m: only, sets: (last?.sets ?? Array.from({ length: MODES[moveMode(only)].sets }, () => ({}))).map(({ done, ...x }) => ({ ...x, kg: x.kg ?? (moveMode(only) ? 0 : null), reps: x.reps ?? null })) }] };
    openSheet(sessionEditorHtml(), true);
  };
  const sessionEditorHtml = () => {
    const S = ui.sess;
    return `<form data-session novalidate><h2 id="sheet-title">${S.sid ? '編輯紀錄' : '補記以前的紀錄'}</h2><p class="sheet__sub">${S.only ? esc(moveName(S.only)) : esc(sessionById(S.sid).name)}${S.solo ? '' : `，${longDate(S.date)}`}。${S.items.every((it) => moveMode(it.m) === 'min') ? (S.items.some((it) => extrasOf(it.m).length) ? `${[...new Set(S.items.flatMap((it) => extrasOf(it.m)))].map((e) => EXTRA[e][0]).join('和')}可以不填。` : '填練了幾分鐘。') : '自體重動作的重量填 0。'}</p>
      ${S.solo ? `<label class="field"><span>日期</span><input name="date" type="date" max="${today()}" value="${S.date}"></label>` : ''}
      ${S.w ? `<div class="field-row field-row--even"><label class="field"><span>時間（分鐘）</span><input name="min" type="number" inputmode="numeric" value="${S.w.min}"></label><label class="field"><span>活動卡路里</span><input name="kcal" type="number" inputmode="numeric" value="${S.w.kcal ?? ''}" placeholder="可不填"></label></div>` : ''}
      ${S.items.map((it, i) => `<fieldset class="sfix"><legend class="${S.only ? 'visually-hidden' : ''}">${esc(moveName(it.m))}</legend>
        <ol class="sets">${it.sets.map((x, j) => `<li class="set"><span class="set__n">${setLabel(it.sets, j)}</span>
          ${(moveMode(it.m) === 'min' ? ['reps', ...Object.keys(EXTRA).filter((e) => extrasOf(it.m).includes(e) || x[e])] : ['kg', 'reps']).map((f, n) => { const [what, unit] = EXTRA[f] || (f === 'kg' ? ['重量', 'kg'] : [MODES[moveMode(it.m)].what, MODES[moveMode(it.m)].unit]); return `<label class="set__in ${n > 1 ? 'set__in--more' : ''}"><input name="${f}.${i}.${j}" type="number" step="any" inputmode="${f === 'reps' ? 'numeric' : 'decimal'}" value="${x[f] ?? ''}" aria-label="${setLabel(it.sets, j)}${what}，${unit}"><small>${unit}</small></label>`; }).join('')}
          <button class="icon-btn" type="button" data-sess-del="${i}|${j}" aria-label="刪除${setLabel(it.sets, j)}">${icon('close', 20)}</button></li>`).join('')}</ol>
        <button class="btn btn--text" type="button" data-sess-add="${i}" ${it.sets.length >= MAX_SETS ? 'disabled' : ''}>${icon('add')}加一組</button></fieldset>`).join('')}
      <p class="form-help" aria-live="polite" data-help></p>
      <div class="sheet__actions sheet__actions--split">${S.only && S.sid ? `<button class="btn btn--text" type="button" data-lift-del>刪除這筆</button>` : '<button class="btn btn--text" type="button" data-sheet-close>取消</button>'}<button class="btn" type="submit">儲存</button></div></form>`;
  };
  const syncSession = (form) => {
    const S = ui.sess, val = (n) => { const v = parseFloat(form[n].value); return Number.isFinite(v) ? v : null; };
    if (S.solo) S.date = form.date.value;
    if (S.w) S.w = { min: val('min'), kcal: val('kcal') };
    S.items.forEach((it, i) => it.sets.forEach((x, j) => { ['kg', 'reps', ...Object.keys(EXTRA)].forEach((f) => { if (form[`${f}.${i}.${j}`]) x[f] = val(`${f}.${i}.${j}`); }); }));
  };
  const goodKg = (v) => v != null && v >= 0 && v <= 999, goodReps = (v) => Number.isInteger(v) && v >= 1 && v <= 999;
  const tidyKg = (v) => Math.round(v * 100) / 100;
  const saveSession = (form) => {
    syncSession(form);
    const S = ui.sess, help = form.querySelector('[data-help]');
    const bad = (n, msg) => { form[n].setAttribute('aria-invalid', ''); help.textContent = msg; form[n].focus(); };
    if (S.solo && !(S.date && S.date <= today())) return bad('date', '請選日期，不能是未來。');
    if (S.w && !(S.w.min >= 1 && S.w.min <= 600)) return bad('min', '時間請填 1 到 600 分鐘。');
    if (S.w && S.w.kcal != null && !(S.w.kcal >= 0 && S.w.kcal <= 5000)) return bad('kcal', '活動卡路里請填 0 到 5000。');
    for (const [i, it] of S.items.entries()) for (const [j, x] of it.sets.entries()) {
      if (!goodKg(x.kg)) return bad(`kg.${i}.${j}`, '每一組都要填重量，0 到 999 kg。');
      if (!goodReps(x.reps)) return bad(`reps.${i}.${j}`, `每一組都要填${MODES[moveMode(it.m)].what}，1 到 999 的整數。`);
      for (const [f, [what, , hi]] of Object.entries(EXTRA)) { if (x[f] && !(x[f] > 0 && x[f] <= hi)) return bad(`${f}.${i}.${j}`, `${what}請填 0 到 ${hi}，可以留空。`); if (!x[f]) delete x[f]; }
      x.kg = tidyKg(x.kg);
    }
    const items = S.items.filter((it) => workSets(it.sets).length);
    if (!items.length) { help.textContent = '至少留一組正式組。整筆不要的話，請用刪除。'; return; }
    let s = S.sid && sessionById(S.sid);
    if (!s) { s = { id: 'ss-' + uid(), date: S.date, rid: null, name: moveName(S.only), turn: false, items: [] }; state.sessions.push(s); }
    s.date = S.date;
    s.items = S.only ? (s.items.some((i) => i.m === S.only) ? s.items.map((i) => (i.m === S.only ? items[0] : i)) : items) : items;
    if (S.w) {
      const w = state.workouts.find((x) => x.sid === s.id);
      w.min = Math.round(S.w.min);
      if (S.w.kcal == null) { w.kcal = null; w.src = 'none'; delete w.level; } else if (Math.round(S.w.kcal) !== w.kcal) { w.kcal = Math.round(S.w.kcal); w.src = 'watch'; delete w.level; }
    }
    save(); render();
    if (S.only) backToLift(S.only); else sessionSheet(s.id);
    snack('已儲存紀錄', false);
  };
  const deleteLift = async () => {
    const S = ui.sess, s = sessionById(S.sid), alone = s.items.length === 1;
    if (!await ask('刪除這筆紀錄？', `${shortDate(s.date)} 的「${esc(moveName(S.only))}」會刪掉，沒辦法復原。${alone && s.rid ? '這次訓練只有這個動作，運動紀錄也會一起刪掉。' : ''}`, '刪除')) return;
    if (alone) removeSession(s.id); else s.items = s.items.filter((i) => i.m !== S.only);
    save(); render();
    backToLift(S.only);
    snack('已刪除這筆紀錄', false);
  };

  /* 過去的重量：單一動作與全部動作 */
  const liftSheet = (m) => {
    const h = historyOf(m), best = h.length ? Math.max(...h.map((x) => x.top)) : 0;
    const mine = state.training ? scoped(m, state.training.rid) : h, s = [...mine].reverse().map((x) => ({ date: x.date, v: x.top })), vals = s.map((x) => x.v);
    openSheet(`<h2 id="sheet-title">${esc(moveName(m))}</h2><p class="sheet__sub">${h.length ? `過去 ${h.length} 次${best ? `，${moveMode(m) ? '最久' : '最重'} ${topText(m, best)}` : ''}` : '還沒有紀錄。練完會自動記在這裡，也可以先補記以前的。'}</p>
      ${mine.length < h.length ? `<p class="sheet__sub">圖只畫「${esc(state.training.name)}」的，清單是全部。</p>` : ''}${best ? lineChart(s, { name: moveName(m), unit: moveMode(m) ? MODES[moveMode(m)].unit : 'kg', pad: 1, step: niceStep(Math.max(...vals) - Math.min(...vals), 5) }) : ''}
      ${h.length ? `<ul class="wlist wlist--x">${h.map((x) => `<li><span>${longDate(x.date).split('，')[0]}${x.date.slice(0, 4) === today().slice(0, 4) ? '' : `，${x.date.slice(0, 4)}`}<small>${mine.length < h.length ? `${esc(x.name)}，` : ''}${x.sets.length} 組，${!moveMode(m) && x.sets.every((y) => y.kg === x.top) ? `${x.sets.map((y) => y.reps).join('、')} 下` : setsText(x.sets, m)}</small></span><b class="past__kg">${topText(m, x.top)}</b>
        <button class="icon-btn" type="button" data-lift-edit="${x.sid}|${m}" aria-label="編輯 ${longDate(x.date).split('，')[0]} 的紀錄">${icon('edit', 20)}</button></li>`).join('')}</ul>` : ''}
      <div class="sheet__actions sheet__actions--split"><button class="btn btn--text" type="button" data-lift-new="${m}">${icon('add')}補記以前的</button><button class="btn btn--tonal" type="button" data-sheet-close>關閉</button></div>`, true);
  };
  const pageLifts = () => {
    topbar(`<a class="icon-btn" href="#profile" aria-label="返回個人">${icon('back')}</a><h1>重量紀錄</h1>`);
    document.title = 'FitPlanner 重量紀錄';
    const r = routineById(ui.liftTab) || nextRoutine(), inRoutine = new Set(state.routines.flatMap((x) => x.items.map((i) => i.m)));
    const view = state.sessions.length ? `<fieldset class="seg seg--page" aria-label="怎麼看">${[['moves', '動作'], ['sess', '每次訓練']].map(([v, n]) => `<label><input type="radio" name="liftsview" value="${v}" ${(ui.liftsView || 'moves') === v ? 'checked' : ''}><span>${n}</span></label>`).join('')}</fieldset>` : '';
    if (view && ui.liftsView === 'sess') return view + sessionList();
    const row = (m, rid) => {
      const h = rid ? scoped(m, rid) : historyOf(m), a = h[0], z = h.at(-1), lent = fromOther(a, rid) && ridsOf(h).every((id) => id !== rid), d = a ? tidyKg(a.top - z.top) : 0;
      const sets = a ? (moveMode(m) ? setsText(a.sets, m) : `${a.sets.map((x) => x.reps).join('、')} 下`) : '';
      return `<li><button class="irow irow--kg" type="button" data-lift-open="${m}" ${rid ? `data-lift-from="${rid}"` : ''}><span class="irow__txt"><span class="irow__name">${esc(moveName(m))}</span><span class="irow__sub">${a ? (lent ? `這張還沒練過，上次是${esc(a.name)}` : `上次 ${shortDate(a.date)}，${sets}`) : '還沒有紀錄'}</span></span>
        <span class="irow__num">${a ? `<span>${a.top ? `<b>${a.top}</b> ${moveMode(m) ? MODES[moveMode(m)].unit : 'kg'}` : '自體重'}</span><small>${lent ? shortDate(a.date) : h.length < 2 ? '第一次' : d ? `比 ${shortDate(z.date)} ${d > 0 ? '多' : '少'} ${Math.abs(d)} ${moveMode(m) ? MODES[moveMode(m)].unit : 'kg'}` : `和 ${shortDate(z.date)} 一樣`}</small>` : ''}</span>${icon('right', 20)}</button></li>`;
    };
    const old = state.moves.filter((m) => !inRoutine.has(m.id) && historyOf(m.id).length);
    const split = r && r.items.some((i) => ridsOf(historyOf(i.m)).length > 1); // 有動作在好幾張課表都練過，才需要說只和自己比
    const pick = state.routines.length > 4 ? `<div class="lift-pick"><label class="field"><span>課表</span><select name="lifttab">${state.routines.map((x) => `<option value="${x.id}" ${x === r ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label></div>`
      : `<fieldset class="chips rpick" aria-label="課表">${state.routines.map((x) => `<label class="chip"><input class="visually-hidden" type="radio" name="lifttab" value="${x.id}" ${x === r ? 'checked' : ''}>${esc(x.name)}</label>`).join('')}</fieldset>`;
    return `${view}${r ? `${pick}<h2 class="list-head">${split ? `${esc(r.name)}的動作，只和${esc(r.name)}比` : '課表裡的動作'}</h2><ul class="irows">${r.items.map((i) => row(i.m, r.id)).join('')}</ul>` : ''}
      ${old.length ? `<h2 class="list-head">以前練過的動作</h2><p class="list-note">不在課表裡的動作，紀錄還是會留著。</p><ul class="irows">${old.map((m) => row(m.id)).join('')}</ul>` : ''}
      ${!r && !old.length ? `<div class="state">${icon('workout', 40)}<h2>還沒有重量紀錄</h2><p>先建立課表，練完就會記在這裡。</p><button class="btn" type="button" data-routine-setup>建立訓練課表</button></div>` : ''}`;
  };

  /* 動作紀錄（#lift/動作）：估算 1RM、最重、訓練總量，全部由練完的紀錄算出來 */
  const r1 = (n) => Math.round(n * 10) / 10, bigNum = (n) => Math.round(n).toLocaleString('zh-TW');
  // Epley：重量 ×（1 + 次數 ÷ 30）。做 1 下就是那個重量；超過 10 下越來越不準，不估
  const RM_MAX = 10, epley = (kg, n) => (!(kg > 0) || n > RM_MAX ? null : n === 1 ? kg : kg * (1 + n / 30));
  // 近 7 天（含今天）的平均體重；沒量就用最近一次
  const bodyKg = () => {
    const l = state.weights.filter((w) => daysAgo(w.date) < 7 && w.date <= today()), z = latestWeight();
    return l.length ? { kg: l.reduce((a, w) => a + w.kg, 0) / l.length, from: '近 7 天平均' } : z ? { kg: z.kg, from: `${shortDate(z.date)} 量的` } : null;
  };
  // 不能估 1RM 的動作：'help' 輔助器材（重量越重越輕鬆）、'body' 還要加上自己的體重
  const loadKind = (m) => { const n = moveName(m); return n.includes('輔助') ? 'help' : CATALOG.get(n)?.e === 3 || /引體向上|撐體|伏地挺身|負重/.test(n) ? 'body' : ''; };
  const LIFT_STATS = { rm: '估算 1RM', kg: '最重', vol: '訓練總量' };
  const liftData = (m, h = historyOf(m)) => {
    const kind = loadKind(m), mode = moveMode(m), rows = [...h].reverse().map((x) => { // 舊的在前
      const est = kind || mode ? [] : x.sets.map((y) => ({ ...y, rm: epley(y.kg, y.reps) })).filter((y) => y.rm).sort((a, b) => b.rm - a.rm);
      return { ...x, kg: x.top, rm: est[0]?.rm ?? null, rmSet: est[0], reps: x.sets.reduce((a, y) => a + y.reps, 0), most: Math.max(...x.sets.map((y) => y.reps)), vol: x.sets.reduce((a, y) => a + (y.kg || 0) * y.reps, 0) };
    });
    const loaded = !mode && rows.some((x) => x.top > 0);
    return { kind, mode, rows, loaded, has: { rm: loaded && rows.some((x) => x.rm), kg: loaded, vol: loaded && kind !== 'help' } };
  };
  const ticksOf = (lo, hi, min) => { const s = niceStep(hi - lo, min), a = Math.max(0, Math.floor(lo / s) * s), b = Math.max(a + s, Math.ceil(hi / s) * s); return Array.from({ length: Math.round((b - a) / s) + 1 }, (_, i) => tidyKg(a + i * s)); };
  const SW = 366, SH = 178, SL = 42, ST = 22, SB = 26; // 圖的寬高和四邊留白
  const statGrid = (ticks, y, f = String) => ticks.map((v) => `<line class="wchart__grid" x1="${SL}" x2="${SW}" y1="${y(v)}" y2="${y(v)}"/><text class="wchart__lab" x="${SL - 8}" y="${y(v) + 4}" text-anchor="end">${f(v)}</text>`).join('');
  const statLine = (pts, name, unit) => {
    const ticks = ticksOf(Math.min(...pts.map((p) => p.v)), Math.max(...pts.map((p) => p.v)), 4), lo = ticks[0], hi = ticks.at(-1), z = pts.at(-1), t0 = parse(pts[0].date), span = parse(z.date) - t0 || 1;
    const y = (v) => ST + ((hi - v) / (hi - lo)) * (SH - ST - SB), x = (p) => SL + 14 + ((parse(p.date) - t0) / span) * (SW - SL - 36);
    const mid = pts.slice(1, -1).find((p) => { const c = x(p); return c - x(pts[0]) > 90 && x(z) - c > 90; });
    return `<svg class="stat__svg" viewBox="0 0 ${SW} ${SH}" ${tipAttr(pts.map((p) => [x(p), y(p.v), tipDay(p.date), `${r1(p.v)} ${unit}`]), SH - SB)} role="img" aria-label="${name}，${shortDate(pts[0].date)} ${r1(pts[0].v)} ${unit}，到 ${shortDate(z.date)} ${r1(z.v)} ${unit}">${statGrid(ticks, y)}
      <polyline class="wchart__line" points="${pts.map((p) => `${x(p).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ')}"/>${pts.map((p) => `<circle class="wchart__dot" cx="${x(p).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="${pts.length > 12 && p !== z ? 3 : 5}"/>`).join('')}
      <text class="stat__val" x="${x(z)}" y="${y(z.v) - 11}" text-anchor="middle">${r1(z.v)}</text>${[pts[0], mid, z].filter(Boolean).map((p) => `<text class="wchart__lab" x="${x(p)}" y="${SH - 6}" text-anchor="middle">${shortDate(p.date)}</text>`).join('')}</svg>`;
  };
  // 好幾張課表各畫一條線，各自和自己比：實線、虛線、點線，點的樣子也不同
  const statLines = (groups, name, unit, num = r1) => {
    const all = groups.flatMap((g) => g.pts.map((p) => ({ ...p, g: g.name }))).sort((a, b) => a.date.localeCompare(b.date)), vs = all.map((p) => p.v);
    const ticks = ticksOf(Math.min(...vs), Math.max(...vs), 4), lo = ticks[0], hi = ticks.at(-1), z = all.at(-1), t0 = parse(all[0].date), span = parse(z.date) - t0 || 1;
    const y = (v) => ST + ((hi - v) / (hi - lo)) * (SH - ST - SB), x = (p) => SL + 14 + ((parse(p.date) - t0) / span) * (SW - SL - 36);
    return `<svg class="stat__svg" viewBox="0 0 ${SW} ${SH}" ${tipAttr(all.map((p) => [x(p), y(p.v), tipDay(p.date), `${num(p.v)} ${unit}`, p.g]), SH - SB)} role="img" aria-label="${name}，${groups.map((g) => `${esc(g.name)} ${shortDate(g.pts[0].date)} ${num(g.pts[0].v)} ${unit}，到 ${shortDate(g.pts.at(-1).date)} ${num(g.pts.at(-1).v)} ${unit}`).join('；')}">${statGrid(ticks, y, num === r1 ? String : num)}
      ${groups.map((g, i) => `<polyline class="wchart__line gline--${i}" points="${g.pts.map((p) => `${x(p).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ')}"/>${g.pts.map((p) => `<circle class="wchart__dot gdot--${i}" cx="${x(p).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="4"/>`).join('')}`).join('')}
      ${[all[0], ...(z.date === all[0].date ? [] : [z])].map((p) => `<text class="wchart__lab" x="${x(p)}" y="${SH - 6}" text-anchor="middle">${shortDate(p.date)}</text>`).join('')}</svg>`;
  };
  const statCol = (x, w, top, base, cls = 'stat__bar') => { const r = Math.min(4, w / 2, Math.max(0, base - top) / 2); return `<path class="${cls}" d="M${x} ${base}V${top + r}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}V${base}z"/>`; };
  const statBars = (pts, name, unit) => {
    const ticks = ticksOf(0, Math.max(...pts.map((p) => p.v)), 4), hi = ticks.at(-1), w = (SW - SL) / pts.length, z = pts.at(-1), y = (v) => ST + (1 - v / hi) * (SH - ST - SB);
    const best = pts.reduce((a, p) => (p.v > a.v ? p : a)), at = (p) => pts.indexOf(p);
    // 最高的那根和最後一根標數字；兩根相鄰又差不多高會疊在一起，就只標最後一根
    const show = [z, ...(best !== z && (at(z) - at(best) > 1 || y(z.v) - y(best.v) > 14) ? [best] : [])];
    return `<svg class="stat__svg" viewBox="0 0 ${SW} ${SH}" ${tipAttr(pts.map((p, i) => [SL + w * (i + 0.5), y(p.v), tipDay(p.date), `${bigNum(p.v)} ${unit}`]), SH - SB)} role="img" aria-label="每次的${name}：${pts.map((p) => `${shortDate(p.date)} ${bigNum(p.v)} ${unit}`).join('，')}">${statGrid(ticks, y, bigNum)}
      ${pts.map((p, i) => { const c = SL + w * (i + 0.5); return `${statCol(c - 11, 22, y(p.v), y(0))}${show.includes(p) ? `<text class="stat__val" x="${c}" y="${y(p.v) - 7}" text-anchor="middle">${bigNum(p.v)}</text>` : ''}<text class="wchart__lab" x="${c}" y="${SH - 6}" text-anchor="middle">${shortDate(p.date)}</text>`; }).join('')}</svg>`;
  };
  const statCard = (title, big, sub, body = '') => `<section class="stat"><h2>${title}</h2>${big ? `<p class="stat__big">${big}</p>` : ''}${sub ? `<p class="stat__sub">${sub}</p>` : ''}${body}</section>`;
  const statRef = (t) => `<p class="stat__ref">${t}</p>`;
  const than = (a, b, unit, f = r1) => { const d = f === r1 ? r1(r1(a) - r1(b)) : Math.round(a) - Math.round(b); return d ? `${d > 0 ? '多' : '少'} ${f === r1 ? Math.abs(d) : bigNum(Math.abs(d))} ${unit}` : '一樣'; };
  const vs = (z, a, unit, f) => { const t = than(z.v, a.v, unit, f); return t === '一樣' ? `和 ${shortDate(a.date)} 一樣` : `比 ${shortDate(a.date)} ${t}`; };
  const pageLift = (m, from) => {
    const [href, label] = from === 'muscles' ? ['#muscles', '肌群狀態'] : from === 'muscles-profile' ? ['#muscles/profile', '肌群狀態'] : ['#lifts', '重量紀錄'], known = state.moves.some((x) => x.id === m);
    // 同一個動作在兩張以上的課表練過，就可以分開看；選「全部」時各畫一條線
    const hist = known ? historyOf(m) : [], ids = ridsOf(hist), split = ids.length > 1, rid = split ? (ui.liftRid === 'all' || ids.includes(ui.liftRid) ? ui.liftRid : ids[0]) : 'all';
    const D = known ? liftData(m, rid === 'all' ? hist : hist.filter((x) => x.rid === rid)) : { rows: [], has: {} }, { rows, has } = D, z = rows.at(-1);
    topbar(`<a class="icon-btn" href="${href}" aria-label="返回${label}">${icon('back')}</a><h1 class="lift__h">${known ? esc(moveName(m)) : '找不到這個動作'}</h1>${D.loaded ? `<button class="icon-btn" type="button" data-lift-info="${m}" aria-label="怎麼算的">${icon('info')}</button>` : ''}`);
    document.title = `FitPlanner ${known ? moveName(m) : '重量紀錄'}`;
    if (!known) return `<div class="state">${icon('workout', 40)}<h2>找不到這個動作</h2><p>紀錄可能已經刪掉了。</p><a class="btn" href="#lifts">看其他動作</a></div>`;
    const past = `<button class="btn btn--text" type="button" data-lift-new="${m}">${icon('add', 20)}補記以前的</button>`;
    if (!z) return `<div class="state">${icon('workout', 40)}<h2>還沒有紀錄</h2><p>練完會自動記在這裡，也可以先補記以前的。</p>${past}</div>`;
    const stat = has[ui.liftStat] ? ui.liftStat : has.rm ? 'rm' : 'kg', unit = D.mode ? MODES[D.mode].unit : D.loaded ? 'kg' : '下';
    // 自體重看單組最多幾下，秒數看最久，有氧看合計幾分鐘
    const name = D.loaded ? LIFT_STATS[stat] : D.mode === 'min' ? '時間' : D.mode ? '最久' : '單組最多', val = (x) => (D.loaded ? x[stat] : D.mode ? x.top : x.most);
    const all = rows.map((x) => ({ ...x, v: val(x) })).filter((x) => x.v != null), pts = all.slice(stat === 'vol' && D.loaded ? -7 : -20), c = pts.at(-1), prev = pts.at(-2), vol = D.loaded && stat === 'vol', num = vol ? bigNum : r1;
    const why = !D.loaded || has.rm ? '' : D.kind === 'help' ? '輔助器材的重量越重越輕鬆，所以不算 1RM 和訓練總量。' : D.kind === 'body' ? '這個動作還要加上自己的體重，所以不估 1RM。' : `每組都超過 ${RM_MAX} 下，估出來的 1RM 不準，所以不顯示。`;
    const sub = D.loaded && stat === 'rm' ? `最多能舉一下的重量${pts.length > 1 ? `，${vs(c, pts[0], unit)}` : ''}` : vol ? `重量 × 次數，每組加起來${prev ? `，${vs(c, prev, unit, bigNum)}` : ''}` : pts.length > 1 ? vs(c, pts[0], unit) : `${shortDate(c.date)} 第一次記錄`;
    const body = bodyKg(), ratio = D.loaded && stat === 'rm' && CATALOG.get(moveName(m))?.fw === '槓鈴' && body;
    const chart = pts.length > 1 ? (vol ? statBars : statLine)(pts, name, unit) : `<p class="stat__sub">再練一次，這裡就會出現變化圖。</p>`;
    const note = c.sid !== z.sid ? statRef(`${shortDate(z.date)} 那次每組都超過 ${RM_MAX} 下，所以沒有估。`) : '';
    const extra = ratio ? `<p class="stat__ratio"><span>和體重比</span><b>${(c.v / ratio.kg).toFixed(2)} 倍</b><small>體重用${ratio.from} ${r1(ratio.kg)} kg</small></p>`
      : vol ? statRef(`${prev && c.v < prev.v && c.kg > prev.kg && c.reps < prev.reps ? `${shortDate(c.date)} 重量變重、次數變少，所以總量比較低，不代表退步。` : ''}只適合和同一個動作自己比。`) : '';
    const best = (k) => rows.filter((x) => x[k] != null).reduce((a, x) => (x[k] > a[k] ? x : a)), li = (n, s, v) => `<li><span>${n}<small>${s}</small></span><b>${v}</b></li>`;
    const ridPick = !split ? '' : ids.length > 2 ? `<div class="lift-pick lift-pick--rid"><label class="field"><span>課表</span><select name="liftrid">${[...ids.map((id) => [id, routineById(id).name]), ['all', '全部']].map(([id, n]) => `<option value="${id}" ${id === rid ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label></div>`
      : `<fieldset class="seg seg--page" aria-label="課表">${[...ids.map((id) => [id, routineById(id).name]), ['all', '全部']].map(([id, n]) => `<label><input type="radio" name="liftrid" value="${id}" ${id === rid ? 'checked' : ''}><span>${esc(n)}</span></label>`).join('')}</fieldset>`;
    const multi = () => {
      const g = ids.slice(0, 3).map((id) => ({ name: routineById(id).name, pts: all.filter((x) => x.rid === id).slice(-20) })).filter((x) => x.pts.length);
      if (g.length < 2) return null;
      const line = (x) => { const a = x.pts[0], b = x.pts.at(-1); return x.pts.length > 1 ? vs(b, a, unit, num) : '只有一次'; };
      return statCard(name, '', `各自和自己比${ids.length > 3 ? '，只畫最近練的 3 張課表' : ''}`, `<ul class="gkey">${g.map((x, i) => `<li><svg width="28" height="12" aria-hidden="true"><line class="wchart__line gline--${i}" x1="0" x2="28" y1="6" y2="6"/><circle class="wchart__dot gdot--${i}" cx="14" cy="6" r="4"/></svg><span>${esc(x.name)}</span><b>${D.loaded && stat === 'rm' ? '約 ' : ''}${num(x.pts.at(-1).v)} ${unit}<small>${line(x)}</small></b></li>`).join('')}</ul>${statLines(g, name, unit, num)}`);
    };
    // 幾下最重：所有課表一起算。做過的寫日期，沒做過的用估算 1RM 推；要加體重的、單關節的只列做過的
    const repTable = () => {
      const A = liftData(m), cat = CATALOG.get(moveName(m)), est = A.has.rm && !(cat && !cat.hp?.length), done = new Map();
      A.rows.forEach((x) => x.sets.forEach((y) => { const o = done.get(y.reps); if (y.kg > 0 && (!o || y.kg > o.kg)) done.set(y.reps, { kg: y.kg, date: x.date, reps: y.reps }); }));
      if (!done.size) return '';
      const rm = est ? Math.max(...A.rows.map((x) => x.rm ?? 0)) : 0, top = (n) => [...done.values()].filter((o) => o.reps >= n).reduce((a, o) => (!a || o.kg > a.kg ? o : a), null);
      // 列太多時，次數比較少、重量又沒比較重的就不列
      let reps = est ? [1, 2, 3, 4, 5, 8, 10] : [...done.keys()].sort((a, b) => a - b);
      if (!est && reps.length > 8) reps = reps.filter((n) => top(n).reps === n).slice(0, 8);
      const rows = reps.map((n) => { const o = done.has(n) && top(n); return o ? li(`${n} 下`, `${shortDate(o.date)} ${o.reps === n ? '做到' : `做了 ${o.reps} 下`}`, `${o.kg} kg`) : `<li class="is-est"><span>${n} 下<small>推算，還沒做過</small></span><b>約 ${r1(n === 1 ? rm : rm / (1 + n / 30))} kg</b></li>`; });
      const why = est ? '推算的不算個人最佳，只用來抓下次要放多重。' : A.kind === 'body' ? '這個動作還要加上自己的體重，所以只列做過的，不推算。' : A.has.rm ? '單關節的動作推算不準，所以只列做過的。' : '只列做過的次數。';
      return `<h2 class="list-head">幾下最重</h2><ul class="wlist wlist--x lift__list lift__best">${rows.join('')}</ul><p class="list-note lift__why">${split ? '所有課表一起算。' : ''}${why}</p>`;
    };
    const bests = () => { const a = has.rm && best('rm'), b = best('kg'), v = has.vol && best('vol'); return `<h2 class="list-head">個人最佳</h2><ul class="wlist wlist--x lift__list lift__best">${a ? li('估算 1RM', `${shortDate(a.date)}，${a.rmSet.kg} kg 做 ${a.rmSet.reps} 下`, `約 ${r1(a.rm)} kg`) : ''}${li('最重', `${shortDate(b.date)}，做了 ${Math.max(...b.sets.filter((y) => y.kg === b.kg).map((y) => y.reps))} 下`, `${b.kg} kg`)}${v ? li('單次總量', `${shortDate(v.date)}，${v.sets.length} 組`, `${bigNum(v.vol)} kg`) : ''}</ul>`; };
    const right = (x) => (!D.loaded ? (D.mode ? topText(m, x.top) : `${x.most} 下`) : stat === 'rm' ? (x.rm ? `約 ${r1(x.rm)} kg` : '沒有估') : vol ? `${bigNum(x.vol)} kg` : kgText(x.kg));
    return `${ridPick}${D.loaded ? `<div class="chips lift__pick" role="group" aria-label="看哪個數值">${Object.entries(LIFT_STATS).map(([k, t]) => `<button class="chip" type="button" data-lift-stat="${k}" aria-pressed="${k === stat}" ${has[k] ? '' : 'disabled'}>${t}</button>`).join('')}</div>${why ? `<p class="list-note lift__why">${why}</p>` : ''}` : ''}
      ${(rid === 'all' && split && multi()) || statCard(name, `${D.loaded && stat === 'rm' ? '約 ' : ''}${num(c.v)}<small> ${unit}</small>`, sub, chart + note + extra)}
      ${D.loaded && D.kind !== 'help' ? bests() + repTable() : ''}
      <div class="head-row"><h2 class="list-head">每次紀錄</h2>${past}</div>
      <ul class="wlist wlist--x lift__list">${[...rows].reverse().map((x) => `<li><span>${longDate(x.date).split('，')[0]}${x.date.slice(0, 4) === today().slice(0, 4) ? '' : `，${x.date.slice(0, 4)}`}<small>${rid === 'all' && split ? `${x.rid && routineById(x.rid) ? esc(x.name) : '補記'}，` : ''}${setsText(x.sets, m)}</small></span><b>${right(x)}</b><button class="icon-btn" type="button" data-lift-edit="${x.sid}|${m}" aria-label="編輯 ${longDate(x.date).split('，')[0]} 的紀錄">${icon('edit', 20)}</button></li>`).join('')}</ul>`;
  };
  const liftInfo = (m) => {
    const x = liftData(m).rows.filter((y) => y.rm).at(-1), s = x?.rmSet ?? { kg: 60, reps: 8, rm: epley(60, 8) };
    openSheet(`<h2 id="sheet-title">估算 1RM 怎麼算？</h2><p class="sheet__sub">1RM 是最多能舉一下的重量。這裡是推算，不用真的去試。</p>
      <p class="lift__form">重量 ×（1 + 次數 ÷ 30）</p><p class="sheet__sub">${s.reps === 1 ? `做 1 下就直接用那個重量：${s.kg} kg` : `${x ? '' : '例如 '}${s.kg} ×（1 + ${s.reps} ÷ 30）= 約 ${r1(s.rm)} kg`}</p>
      <h3 class="sheet__h3">看的時候要知道</h3><ul class="minfo">
      <li>每次取估出來最高的那一組。</li>
      <li>超過 ${RM_MAX} 下就不估，因為會越來越不準。</li>
      <li>還能多做好幾下就停的話，會估得偏低。</li>
      <li>不同動作的準確度不同，看自己的變化就好。</li>
      <li>「和體重比」只有槓鈴動作才會顯示。</li>
      <li>訓練總量是重量 × 次數，每一組加起來。</li></ul>
      <div class="sheet__actions"><button class="btn btn--tonal" type="button" data-sheet-close>知道了</button></div>`, true);
  };
  // 訓練中用卡片看，不離開訓練畫面；其他地方開整頁
  const openLift = (m) => {
    const r = route();
    if (r.name === 'train') return liftSheet(m);
    closeSheet(); location.hash = `#lift/${m}${r.name === 'muscles' ? (r.a === 'profile' ? '/muscles-profile' : '/muscles') : ''}`;
  };
  // 改完或刪掉一筆之後，回到原本看紀錄的地方
  const backToLift = (m) => {
    if (route().name !== 'lift') return state.moves.some((x) => x.id === m) ? liftSheet(m) : closeSheet();
    closeSheet();
    if (!state.moves.some((x) => x.id === m)) location.hash = liftBack();
  };
  const liftBack = () => ({ muscles: '#muscles', 'muscles-profile': '#muscles/profile' })[route().b] ?? '#lifts';

  /* 身體數值（#body）：每週體重變化、BMI */
  const BMI_BANDS = [['過輕', 16, 18.5], ['正常', 18.5, 24], ['過重', 24, 27], ['肥胖', 27, 32]]; // 國健署成人標準；16 和 32 只是圖的兩端
  const bmiBand = (v) => BMI_BANDS.find(([, , hi]) => v < hi) || BMI_BANDS.at(-1);
  // 每 7 天一段的平均，[0] 是最近 7 天，沒量的是 null
  const weekKgs = (n = 8) => Array.from({ length: n }, (_, i) => { const l = state.weights.filter((w) => w.date <= today() && Math.floor(daysAgo(w.date) / 7) === i); return l.length ? l.reduce((a, w) => a + w.kg, 0) / l.length : null; });
  const pageBody = () => {
    topbar(`<a class="icon-btn" href="#profile" aria-label="返回個人">${icon('back')}</a><h1>身體數值</h1><button class="icon-btn" type="button" data-body-info aria-label="怎麼算的">${icon('info')}</button>`);
    document.title = 'FitPlanner 身體數值';
    const W = weekKgs(), k = [4, 3, 2, 1].find((i) => W[i] != null), now = bodyKg(), addKg = `<button class="btn btn--tonal" type="button" data-weight-open>${icon('add', 20)}記體重</button>`;
    let rateCard;
    if (W[0] == null || !k) rateCard = statCard('每週體重變化', '還看不出來', W[0] == null ? '最近 7 天沒有量體重。' : '這週和前幾週都量過，才能比較。', `<div class="stat__act">${addKg}</div>`);
    else {
      const rate = ((W[0] - W[k]) / W[k] / k) * 100, flat = Math.abs(rate) < 0.05, kg = Math.abs(W[0] - W[k]) / k;
      const p = W.slice(0, -1).map((v, i) => (v != null && W[i + 1] != null ? ((v - W[i + 1]) / W[i + 1]) * 100 : null)).reverse(), had = p.filter((v) => v != null);
      const top = Math.max(0.5, ...had), low = Math.min(-0.5, ...had), step = top - low > 6 ? 2 : top - low > 3 ? 1 : 0.5, hi = Math.ceil(top / step) * step, lo = Math.min(-1, Math.floor(low / step) * step);
      const PH = 150, y = (v) => 14 + ((hi - v) / (hi - lo)) * (PH - 14 - SB), w = (SW - SL) / 7, ticks = Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, i) => lo + i * step), sg = (v) => (v > 0 ? `+${v}` : String(v).replace('-', '−'));
      const from = (i) => { const d = parse(today()); d.setDate(d.getDate() - (6 - i) * 7 - 6); return `${d.getMonth() + 1}/${d.getDate()}`; }; // 那一段的第一天
      const chart = `<svg class="stat__svg" viewBox="0 0 ${SW} ${PH}" ${tipAttr(p.map((v, i) => [SL + w * (i + 0.5), y(v ?? 0), `${from(i)} 起那週`, v == null ? '沒有資料' : `${sg(r1(v))}%`, ...(v == null ? [] : [`平均 ${r1(W[6 - i])} kg`])]), PH - SB)} role="img" aria-label="近 7 週，每週和前一週比的百分比：${p.map((v, i) => `${from(i)} 起 ${v == null ? '沒有資料' : `${sg(r1(v))}%`}`).join('，')}">${ticks.map((v) => `${v ? `<line class="wchart__grid" x1="${SL}" x2="${SW}" y1="${y(v)}" y2="${y(v)}"/>` : ''}<text class="wchart__lab" x="${SL - 6}" y="${y(v) + 4}" text-anchor="end">${sg(v)}</text>`).join('')}
        ${p.map((v, i) => { const c = SL + w * (i + 0.5); return `${v == null ? '' : `<rect class="stat__bar" x="${c - 11}" y="${Math.min(y(0), y(v))}" width="22" height="${Math.max(1, Math.abs(y(v) - y(0)))}" rx="2"/>`}${i % 2 ? '' : `<text class="wchart__lab" x="${c}" y="${PH - 6}" text-anchor="middle">${from(i)}</text>`}`; }).join('')}<line class="stat__zero" x1="${SL}" x2="${SW}" y1="${y(0)}" y2="${y(0)}"/></svg>`;
      const gain = state.body.target && state.body.target > W[0];
      rateCard = statCard('每週體重變化', flat ? '幾乎沒變' : `每週${rate < 0 ? '少' : '多'} ${Math.abs(rate).toFixed(1)}<small> %</small>`, flat ? `近 ${k} 週平均` : `近 ${k} 週平均，大約每週 ${kg < 0.1 ? kg.toFixed(2) : r1(kg)} kg`,
        `${had.length ? chart : ''}${statRef(`${had.length ? '數字是和前一週比的百分比，沒量的那週會空著。' : ''}${gain ? '' : '參考：減重時，研究多建議每週少 0.5～1%，比較能保住肌肉。'}`)}`);
    }
    let bmiCard;
    if (!state.body.height || !now) bmiCard = statCard('BMI', '還不能算', `還缺${[!state.body.height && '身高', !now && '體重'].filter(Boolean).join('和')}。`, `<div class="stat__act">${state.body.height ? '' : `<button class="btn btn--tonal" type="button" data-set-height>${icon('ruler', 20)}填身高</button>`}${now ? '' : addKg}</div>`);
    else {
      const v = bmiOf(now.kg), band = bmiBand(v), x = (n) => Math.min(0.99, Math.max(0.01, (n - 16) / 16));
      bmiCard = statCard('BMI', `${v}<small> ${band[0]}範圍</small>`, `身高 ${state.body.height} cm，${now.from} ${r1(now.kg)} kg`,
        `<div class="bmi" style="--x: ${x(v)}" aria-hidden="true"><span class="bmi__bar">${BMI_BANDS.map((b) => `<i class="${b === band ? 'is-on' : ''}" style="flex-grow: ${b[2] - b[1]}">${b[0]}</i>`).join('')}</span><em></em><span class="bmi__ax">${[18.5, 24, 27].map((n) => `<small style="--x: ${x(n)}">${n}</small>`).join('')}</span></div>${statRef('BMI 分不出肌肉和脂肪，有在重訓的人可能會偏高。範圍是國健署的成人標準。')}`);
    }
    return rateCard + bmiCard + fatCard();
  };
  // 每 7 天一段：有量體脂率的那幾天，體脂率、脂肪和脂肪以外的平均
  const weekFats = (n = 8) => Array.from({ length: n }, (_, i) => {
    const l = state.weights.filter((w) => w.fat != null && w.date <= today() && Math.floor(daysAgo(w.date) / 7) === i), avg = (f) => l.reduce((a, w) => a + f(w), 0) / l.length;
    return l.length ? { fat: avg((w) => w.fat), kg: avg((w) => (w.kg * w.fat) / 100), lean: avg((w) => w.kg * (1 - w.fat / 100)) } : null;
  });
  const fatCard = () => {
    const F = weekFats(), last = sortedWeights().filter((w) => w.fat != null && w.date <= today()).at(-1);
    if (!last) return statCard('體脂率', '還沒有紀錄', '體重計有量的話，記體重時可以一起填。', `<div class="stat__act"><button class="btn btn--tonal" type="button" data-weight-open>${icon('add', 20)}記體重和體脂率</button></div>`);
    const now = F[0] || { fat: last.fat, kg: (last.kg * last.fat) / 100, lean: last.kg * (1 - last.fat / 100) }, k = F[0] && [4, 3, 2, 1].find((i) => F[i]), was = k && F[k];
    const row = (name, key) => `<li><span>${name}${was ? `<small>${than(now[key], was[key], 'kg') === '一樣' ? `和 ${k} 週前一樣` : `比 ${k} 週前${than(now[key], was[key], 'kg')}`}</small>` : ''}</span><b>約 ${r1(now[key])} kg</b></li>`;
    const t = was && than(now.fat, was.fat, '個百分點');
    return statCard('體脂率', `${r1(now.fat)}<small> %</small>`, `${F[0] ? '近 7 天平均' : `${shortDate(last.date)} 量的`}${was ? `，${t === '一樣' ? `和 ${k} 週前一樣` : `比 ${k} 週前${t}`}` : ''}`,
      `<ul class="wlist wlist--fat">${row('脂肪', 'kg')}${row('脂肪以外', 'lean')}</ul>${statRef('脂肪以外包含肌肉、水分和骨頭，不等於肌肉。體脂率是體重計估的，喝水和運動都會影響，看幾週的變化比較準。')}<div class="stat__act"><a class="btn btn--text" href="#trends/weight">${icon('chart', 20)}看趨勢圖</a></div>`);
  };
  const bodyInfo = () => openSheet(`<h2 id="sheet-title">怎麼算的</h2><ul class="minfo">
      <li>體重每天會上下跳，所以用每 7 天的平均來比。最近 7 天包含今天。</li>
      <li>每週體重變化是最近 7 天和 4 週前比，再平均到每一週。資料不到 4 週，就用有的週數。</li>
      <li>BMI 是體重（公斤）÷ 身高（公尺）÷ 身高（公尺）。</li>
      <li>BMI 的範圍只適用 18 歲以上，懷孕時也不適用。</li>
      <li>脂肪是體重 × 體脂率，脂肪以外是體重減掉脂肪，都用同一天量的來算，再取 7 天平均。</li></ul>
      <div class="sheet__actions"><button class="btn btn--tonal" type="button" data-sheet-close>知道了</button></div>`, true);

  /* 肌群狀態（#muscles）：每個部位多久沒練、最近 7 天做了幾組。全部由練完的紀錄算出來，不猜恢復程度。
     天數只看主要練的部位；組數把幫忙出力的部位算半組，和「趨勢」一樣。有氧、間歇、伸展不算 */
  const daysAgo = (d) => Math.max(0, Math.round((parse(today()) - parse(d)) / 864e5));
  // 幫忙出力過、但沒有當主要部位練，不能說沒練過
  const rowAgo = (r) => (r.n === Infinity && r.h.length ? '沒有直接練' : agoText(r.n));
  const agoText = (n) => (n === Infinity ? '還沒練過' : n === 0 ? '今天' : n === 1 ? '昨天' : `${n} 天前`);
  // 回傳細分肌群、部位、'no'（不算）或 null（自己取名，還沒選）
  const muscleOf = (id) => {
    const m = state.moves.find((x) => x.id === id), c = m && CATALOG.get(m.name);
    if (c) return ['有氧', '間歇', '伸展'].includes(c.g) ? 'no' : okPart(c.mu) ? c.mu : c.g in PARTS ? c.g : 'no';
    return m?.p ?? (m?.k === 'min' ? 'no' : null);
  };
  const inPart = (name, mu) => mu === name || PARTS[name].includes(mu);
  // 有算進來的每一筆：{ m 動作, mu 主要練的肌群, hp 幫忙出力的部位, n 幾天前, date, sets }，新的在前
  const trained = () => sessionsDesc().flatMap((x) => x.items.map((i) => ({ m: i.m, mu: muscleOf(i.m), hp: CATALOG.get(moveName(i.m))?.hp ?? [], n: daysAgo(x.date), date: x.date, sets: workSets(i.sets) })).filter((x) => x.sets.length));
  const setsOf = (l) => l.filter((x) => x.n < 7).reduce((a, x) => a + x.sets.length, 0);
  const muscleRows = (all = trained()) => Object.keys(PARTS).map((name) => { const l = all.filter((x) => inPart(name, x.mu)); const h = all.filter((x) => x.mu !== 'no' && x.mu && x.hp.includes(name)); return { name, l, h, n: l[0]?.n ?? Infinity, sets: setsOf(l), all: setsOf(l) + setsOf(h) / 2 }; }).sort((a, b) => (a.n === b.n ? 0 : b.n - a.n));
  // 不在動作庫裡、有練過的動作
  const ownMoves = () => state.moves.filter((m) => !CATALOG.has(m.name) && m.k !== 'min' && historyOf(m.id).length);
  const needPart = () => ownMoves().filter((m) => !m.p);
  const pageMuscles = (from) => {
    const back = from === 'profile' ? '#profile' : '#home', empty = !state.sessions.length;
    topbar(`<a class="icon-btn" href="${back}" aria-label="返回${from === 'profile' ? '個人' : '首頁'}">${icon('back')}</a><h1>肌群狀態</h1>${empty ? '' : `<button class="icon-btn" type="button" data-muscle-info aria-label="怎麼算的">${icon('info')}</button>`}`);
    document.title = 'FitPlanner 肌群狀態';
    if (empty) return `<div class="state">${icon('workout', 40)}<h2>還沒有訓練紀錄</h2><p>練完一次，這裡就會顯示每個部位多久沒練。</p>${state.training ? '<a class="btn" href="#train">繼續訓練</a>' : '<button class="btn" type="button" data-train-pick>開始訓練</button>'}</div>`;
    const rows = muscleRows(), week = [6, 5, 4, 3, 2, 1, 0], days = new Set(state.sessions.map((x) => daysAgo(x.date)).filter((n) => n < 7));
    const wd = (k) => { const d = parse(today()); d.setDate(d.getDate() - k); return '日一二三四五六'[d.getDay()]; };
    const own = ownMoves(), left = needPart().length;
    return `<dl class="mstats">${[['上次訓練', agoText(daysAgo(sessionsDesc()[0].date))], ['7 天內練了', `${days.size}<small> 天</small>`], ['7 天內做了', `${rows.reduce((a, r) => a + r.sets, 0)}<small> 組</small>`]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
      <div class="mhead"><h2>最久沒練在前</h2><span class="wk wk--head" aria-hidden="true">${week.map((k) => `<i>${k ? wd(k) : '今'}</i>`).join('')}</span></div>
      <ul class="irows">${rows.map((r) => `<li><button class="irow mrow" type="button" data-muscle="${r.name}" aria-label="${r.name}，${rowAgo(r)}，最近 7 天 ${r1(r.all)} 組"><span class="irow__txt"><span class="irow__name">${r.name}</span><span class="mrow__ago">${rowAgo(r)}</span></span><span class="wk" aria-hidden="true">${week.map((k) => `<i ${r.l.some((x) => x.n === k) ? 'class="on"' : ''}></i>`).join('')}</span><span class="mrow__sets"><b>${r1(r.all)}</b> 組</span>${icon('right', 20)}</button></li>`).join('')}</ul>
      <p class="list-note mnote">方格是最近 7 天，有顏色代表那天練過。幫忙出力的部位，1 組算半組。</p>
      ${own.length ? `<ul class="irows"><li><button class="irow irow--add mfix" type="button" data-part-open>${icon('info', 20)}<span class="irow__txt"><span class="irow__name">${left ? `${left} 個動作還沒選部位` : `${own.length} 個自己取名的動作`}</span><span class="irow__sub">${left ? '選好才會算進來' : '可以改練的部位'}</span></span>${icon('right', 20)}</button></li></ul>` : ''}`;
  };
  const muscleInfo = () => openSheet(`<h2 id="sheet-title">怎麼算的</h2><ul class="minfo">
      <li>天數和組數都來自你練完的紀錄。7 天內包含今天。</li>
      <li>主要練的部位，1 組算 1 組。幫忙出力的部位，1 組算半組。例如臥推 4 組：胸 4 組，肩和手臂各 2 組。</li>
      <li>天數和方格只看主要練的部位。只幫忙出力過的，會寫「沒有直接練」。</li>
      <li>自己取名的動作，只算你選的那個部位。</li>
      <li>有氧、間歇和伸展不算。</li>
      <li>這裡只看多久沒練，不判斷肌肉恢復了沒。</li></ul>
      <div class="sheet__actions"><button class="btn btn--tonal" type="button" data-sheet-close>關閉</button></div>`, true);
  const muscleSheet = (name) => {
    const r = muscleRows().find((x) => x.name === name), seen = new Set(), last = r.l.filter((x) => !seen.has(x.m) && seen.add(x.m));
    const subs = PARTS[name].map((mu) => [mu, r.l.filter((x) => x.mu === mu)]), whole = r.l.filter((x) => x.mu === name);
    if (whole.length) subs.push(['沒有細分', whole]);
    openSheet(`<h2 id="sheet-title">${name}</h2><p class="sheet__sub">${r.l.length ? `${agoText(r.n)}練過，最近 7 天 ${r1(r.all)} 組` : r.all ? `沒有直接練，最近 7 天 ${r1(r.all)} 組` : rowAgo(r)}</p>${r.all > r.sets ? `<p class="sheet__sub">主要練 ${r.sets} 組，幫忙出力算 ${r1(r.all - r.sets)} 組</p>` : ''}
      ${PARTS[name].length > 1 && r.l.length ? `<h3 class="sheet__h3">細分</h3><ul class="wlist">${subs.map(([mu, l]) => `<li><span>${mu}</span><b>${l.length ? `${agoText(l[0].n)}，${setsOf(l)} 組` : '還沒練過'}</b></li>`).join('')}</ul>` : ''}
      ${last.length ? `<h3 class="sheet__h3">練過的動作</h3><ul class="wlist wlist--x">${last.map((x) => `<li><span>${esc(moveName(x.m))}<small>${shortDate(x.date)}，${x.sets.length} 組</small></span><b>${topText(x.m, topOf(x.m, x.sets))}</b><button class="icon-btn" type="button" data-lift-open="${x.m}" aria-label="${esc(moveName(x.m))}的過去紀錄">${icon('right', 20)}</button></li>`).join('')}</ul>` : ''}
      <div class="sheet__actions sheet__actions--split"><button class="btn ${r.sets ? 'btn--text' : 'btn--tonal'}" type="button" data-muscle-add="${name}">${icon('add')}加${name}動作到課表</button><button class="btn btn--text" type="button" data-sheet-close>關閉</button></div>`, true);
  };
  // 加動作到課表：只有一張就直接開，好幾張先選
  const muscleAdd = (name, rid) => {
    if (!rid && state.routines.length > 1) return openSheet(`<h2 id="sheet-title">加到哪一張？</h2><p class="sheet__sub">選好課表，再挑${name}的動作。</p>
      <ul class="list">${state.routines.map((r) => routineRow(r, `data-muscle-add="${name}|${r.id}"`, icon('right'))).join('')}</ul>`, true);
    routineEditor(rid || state.routines[0]?.id); openMovePick(name);
  };
  const partSheet = (m) => openSheet(`<form data-part="${m.id}" novalidate><h2 id="sheet-title">「${esc(m.name)}」練哪裡？</h2><p class="sheet__sub">這是你自己取名的動作。選一次就好，以前的紀錄也會一起算。</p>
      <fieldset class="chips mparts" aria-label="部位">${Object.keys(PARTS).map((p) => `<label class="chip"><input type="radio" name="mpart" value="${p}" ${m.p && inPart(p, m.p) ? 'checked' : ''}><span>${p}</span></label>`).join('')}</fieldset>
      <p class="form-help" aria-live="polite" data-help></p>
      <div class="sheet__actions sheet__actions--split"><button class="btn btn--text" type="button" data-part-no="${m.id}">不算進來</button><button class="btn" type="submit">儲存</button></div></form>`, true);
  const partList = () => openSheet(`<h2 id="sheet-title">自己取名的動作</h2><p class="sheet__sub">點一個動作，改它練的部位。</p>
      <ul class="list">${ownMoves().map((m) => `<li><button class="tile tile--compact" type="button" data-part-open="${m.id}"><span class="tile__lead">${esc(m.name.slice(0, 1))}</span><span class="tile__txt"><span class="tile__title">${esc(m.name)}</span></span><span class="tile__trail">${m.p === 'no' ? '不算進來' : m.p || '還沒選'}</span></button></li>`).join('')}</ul>
      <div class="sheet__actions"><button class="btn btn--tonal" type="button" data-sheet-close>關閉</button></div>`, true);
  const openPart = (id) => { const own = ownMoves(), m = own.find((x) => x.id === id) || needPart()[0] || (own.length === 1 ? own[0] : null); if (m) partSheet(m); else partList(); };
  // 存好一個就接著問下一個還沒選的
  const setPart = (id, p) => {
    const m = state.moves.find((x) => x.id === id);
    m.p = p; save(); render();
    const next = needPart()[0];
    if (next) partSheet(next); else closeSheet();
    snack(p === 'no' ? `「${m.name}」不算進肌群狀態` : `「${m.name}」算在${p}`, false);
  };

  /* 趨勢（#trends/飲食、訓練、體重、手錶、習慣）：全部由已經記下的資料算出來。今天還沒過完，不算進平均 */
  const TR_TABS = { food: '飲食', train: '訓練', weight: '體重', watch: '手錶', habit: '習慣' };
  const tr = { off: { food: 0, train: 0, weight: 0, watch: 0, habit: 0 }, food: 7, kg: 28, watch: 28, hab: 28, night: null, hrk: 'hiit', hrw: null, kind: 'eat', span: 4, pick: null, cat: null };
  const agoIso = (k) => { const d = parse(today()); d.setDate(d.getDate() - k); return iso(d); };
  const mdOf = (s) => { const d = parse(s); return `${d.getMonth() + 1}/${d.getDate()}`; };
  const wdOf = (s) => (s === today() ? '今' : '日一二三四五六'[parse(s).getDay()]);
  const meanOf = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const trRange = (text, older, opts = '') => { const off = tr.off[trTab()];
    return `<div class="trange"><button class="icon-btn" type="button" data-tr-off="1" aria-label="前一段" ${older ? '' : 'disabled'}>${icon('left', 22)}</button><b aria-live="polite">${text}</b><button class="icon-btn" type="button" data-tr-off="-1" aria-label="後一段" ${off ? '' : 'disabled'}>${icon('right', 22)}</button>${opts}</div>`; };
  const trSwitch = (key, opts) => `<span class="trange__sw">${opts.map(([v, t]) => `<button class="chip" type="button" data-tr-set="${key}|${v}" aria-pressed="${tr[key] === v}">${t}</button>`).join('')}</span>`;
  const trKey = (items) => `<ul class="tkey">${items.map(([c, t]) => `<li><i class="${c}"></i>${t}</li>`).join('')}</ul>`;
  const trTab = () => { const a = route().a; return Object.hasOwn(TR_TABS, a) ? a : 'food'; };
  const oldest = (dates) => (dates.length ? daysAgo(dates.reduce((a, b) => (b < a ? b : a))) : -1);
  const trEmpty = (title, text, act) => `<div class="state">${icon('chart', 40)}<h2>${title}</h2><p>${text}</p>${act}</div>`;
  const pageTrends = () => {
    const tab = trTab();
    topbar(`<a class="icon-btn" href="#diary" aria-label="返回日記">${icon('back')}</a><h1>趨勢</h1>`);
    document.title = `FitPlanner 趨勢：${TR_TABS[tab]}`;
    return `<fieldset class="seg seg--page" aria-label="看哪一種">${Object.entries(TR_TABS).map(([id, t]) => `<label><input type="radio" name="trtab" value="${id}" ${id === tab ? 'checked' : ''}><span>${t}</span></label>`).join('')}</fieldset>${{ food: trFood, train: trTrain, weight: trWeight, watch: trWatch, habit: trHabit }[tab]()}`;
  };

  /* 飲食：1 週看每一天，4 週看每一週的平均 */
  const trFood = () => {
    if (!state.logs.length) return trEmpty('還沒有飲食紀錄', '記下第一餐，這裡就會開始畫圖。', `<a class="btn" href="#add/${defaultMeal(today())}/${today()}">記一餐</a>`);
    const len = tr.food, week = len === 7, k0 = tr.off.food * len, logged = new Set(state.logs.map((l) => l.date));
    const days = Array.from({ length: len }, (_, i) => { const k = k0 + len - 1 - i, date = agoIso(k); return { k, date, has: logged.has(date), miss: missDay(date), e: eaten(date), g: dayTargets(date) }; });
    const full = days.filter((x) => x.has && x.k && !x.miss), past = days.filter((x) => x.k).length, missed = days.filter((x) => x.miss).length;
    const mean = (l, key) => Object.fromEntries(CATS.map((c) => [c.id, meanOf(l.map((x) => x[key][c.id]))]));
    // 圖上的一格：1 週是一天，4 週是一週的平均
    const slots = week ? days.map((x) => ({ ...x, part: !x.k, lab: wdOf(x.date), e: x.has ? x.e : null }))
      : [0, 1, 2, 3].map((i) => { const l = days.slice(i * 7, i * 7 + 7), done = l.filter((x) => x.has && x.k && !x.miss), use = done.length ? done : l.filter((x) => x.has && !x.miss); return { i, date: l[0].date, to: l[6].date, n: use.length, part: !done.length, none: l.some((x) => x.miss) ? '沒記完' : '沒記', lab: mdOf(l[0].date), e: use.length ? mean(use, 'e') : null, g: use.length ? mean(use, 'g') : mean(l, 'g') }; });
    const range = trRange(`${mdOf(days[0].date)}～${mdOf(days.at(-1).date)}`, oldest([...logged]) > days[0].k, trSwitch('food', [[7, '1 週'], [28, '4 週']]));
    const none = days.every((x) => !x.has);
    if (none) return range + statCard('每天份數', '沒有紀錄', '這段時間沒有記飲食。');

    const pick = week ? days.find((x) => x.date === tr.pick) || full.at(-1) || days.at(-1) : null;
    const ticks = ticksOf(0, Math.max(...slots.flatMap((x) => [sum(x.g), x.e ? sum(x.e) : 0])), 4), H = 190, w = (SW - SL) / slots.length, y = (v) => ST + (1 - v / ticks.at(-1)) * (H - ST - SB), mid = (i) => SL + w * (i + 0.5);
    const say = (x) => `${x.e ? `${x.n ? '平均' : ''}吃了 ${r1(sum(x.e))} 份${x.miss ? '，可能沒記完' : ''}` : x.none === '沒記完' ? '可能沒記完' : '沒有記錄'}，目標 ${r1(sum(x.g))} 份`;
    const chart = `<div class="tplot"><svg class="stat__svg" viewBox="0 0 ${SW} ${H}" aria-hidden="true">${statGrid(ticks, y)}
      ${slots.map((x, i) => { const c = mid(i), v = x.e ? sum(x.e) : 0, on = pick && x.date === pick.date, gy = y(sum(x.g)), vy = gy < y(v) && gy > y(v) - 24 ? gy : y(v); /* 數字會壓到目標線時，移到線的上面 */ return `${v ? statCol(c - 11, 22, y(v), y(0), x.miss ? 'tmiss' : x.part ? 'tbar-part' : 'stat__bar') : `<text class="wchart__lab" x="${c}" y="${y(0) - 8}" text-anchor="middle">${x.e ? '0' : x.none || '沒記'}</text>`}${sum(x.g) ? `<line class="tgoal" x1="${c - 17}" x2="${c + 17}" y1="${y(sum(x.g))}" y2="${y(sum(x.g))}"/>` : ''}${x.miss ? `<text class="wchart__lab" x="${c}" y="${y(v) - 7}" text-anchor="middle">沒記完</text>` : v && (on || !week) ? `<text class="stat__val" x="${c}" y="${vy - 7}" text-anchor="middle">${r1(v)}</text>` : ''}<text class="wchart__lab ${on ? 'tlab-on' : ''}" x="${c}" y="${H - 6}" text-anchor="middle">${x.lab}</text>`; }).join('')}</svg>
      <div class="tplot__hit" style="--l: ${SL / SW}">${slots.map((x) => (week ? `<button type="button" data-tr-pick="${x.date}" aria-pressed="${x.date === pick.date}" aria-label="${longDate(x.date)}，${say(x)}"></button>` : `<button type="button" data-tr-week="${x.i}" aria-label="${mdOf(x.date)}到 ${mdOf(x.to)}，${say(x)}，看這一週"></button>`)).join('')}</div></div>`;
    const met = full.filter((x) => { const g = sum(x.g); return g && Math.abs(sum(x.e) - g) <= g * 0.1; }).length;
    const diff = pick && r1(sum(pick.e) - sum(pick.g));
    // 可能沒記完的那天：補記，或確認就吃這些
    const meals = pick?.miss && [...new Set(state.logs.filter((l) => l.date === pick.date).map((l) => slot(l.meal).name))];
    const fix = pick?.miss && `<div class="tmissed"><p><b>${mdOf(pick.date)}，星期${wdOf(pick.date)}，可能沒記完</b><small>${meals.length < 3 ? `只記了${meals.map(esc).join('、')} ` : '只有 '}${r1(sum(pick.e))} 份，目標 ${r1(sum(pick.g))} 份</small></p><div><button class="btn btn--tonal" type="button" data-tr-day="${pick.date}">補記那天</button><button class="btn btn--text" type="button" data-tr-ok="${pick.date}">那天就吃這些</button></div></div>`;
    const undo = pick && lowDay(pick.date) && state.okDays[pick.date] ? `<button class="btn btn--text tundo" type="button" data-tr-ok="${pick.date}">改回可能沒記完</button>` : '';
    const row = !pick ? '' : fix || `<button class="tpick" type="button" data-tr-day="${pick.date}"><span><b>${mdOf(pick.date)}，${pick.k ? `星期${wdOf(pick.date)}` : '今天'}</b><small>${pick.has ? `吃了 ${r1(sum(pick.e))} 份，目標 ${r1(sum(pick.g))} 份` : '沒有記錄，點這裡補記'}</small></span><span>${!pick.has ? '' : pick.k ? (diff ? `${diff > 0 ? '多' : '少'} ${Math.abs(diff)} 份` : '剛好') : diff > 0 ? `多 ${diff} 份` : `還有 ${Math.abs(diff)} 份`}</span>${icon('right', 20)}</button>${undo}`;
    const dayCard = statCard(week ? '每天份數' : '每週平均份數', full.length ? `平均 ${r1(meanOf(full.map((x) => sum(x.e))))}<small> 份</small>` : '還沒有平均', full.length ? `目標平均 ${r1(meanOf(full.map((x) => sum(x.g))))} 份，${full.length} 天裡達標 ${met} 天` : missed ? '可能沒記完的日子不算進平均。' : '今天過完，才會算進平均。',
      `${chart}${trKey([['k-bar', week ? '吃了' : '那週每天平均'], ...(slots.some((x) => x.part && x.e) ? [['k-part', '今天（還沒過完）']] : []), ['k-goal', week ? '當天目標' : '目標'], ...(week && missed ? [['k-miss', '可能沒記完，不算進平均']] : [])])}${row}${week ? '' : statRef('點一根長條，看那一週的每一天。')}`)
      + `<p class="list-note tnote">平均只算${missed ? '記滿' : '有記錄'}的日子：${k0 ? '這' : '前'} ${past} 天裡${missed ? `記滿 ${full.length} 天，${missed} 天可能沒記完（吃不到目標的一半）` : `記了 ${full.length} 天`}。總份數在目標 ±10% 內算達標。</p>`;
    if (!full.length) return range + dayCard;

    const cat = CATS.map((c) => { const e = meanOf(full.map((x) => x.e[c.id])), g = meanOf(full.map((x) => x.g[c.id])); return { ...c, e, g, low: full.filter((x) => x.e[c.id] < x.g[c.id] - 0.01).length }; });
    const short = cat.filter((c) => c.g && c.e < c.g - 0.01).sort((a, b) => a.e / a.g - b.e / b.g), worst = short[0], open = tr.cat ?? worst?.id, SC = 1.6;
    const sub = (c) => { const m = Math.max(...slots.flatMap((x) => [x.g[c.id], x.e?.[c.id] ?? 0])) || 1, h = 64, yy = (v) => 8 + (1 - v / m) * (h - 8), sw = 334 / slots.length;
      return `<svg class="stat__svg tsub" viewBox="0 0 334 86" ${tipAttr(slots.map((x, i) => [sw * (i + 0.5), yy(x.e?.[c.id] ?? 0), week ? tipDay(x.date) : `${mdOf(x.date)} 起那週`, x.e ? `${r1(x.e[c.id])} 份${x.miss ? '（沒記完）' : ''}` : x.none || '沒記', ...(x.g[c.id] ? [`目標 ${r1(x.g[c.id])} 份`] : [])]), h)} role="img" aria-label="${c.name}：${slots.map((x) => `${week ? longDate(x.date) : `${mdOf(x.date)} 起`} ${x.e ? `${r1(x.e[c.id])} 份` : '沒記'}`).join('，')}"><line class="wchart__grid" x1="0" x2="334" y1="${h}" y2="${h}"/>${slots.map((x, i) => { const cx = sw * (i + 0.5); return `${x.e?.[c.id] ? statCol(cx - 9, 18, yy(x.e[c.id]), h, x.miss ? 'tmiss' : `tcat tcat--${c.id} ${x.part ? 'tcat--part' : ''}`) : ''}${x.g[c.id] ? `<line class="tgoal" x1="${cx - 14}" x2="${cx + 14}" y1="${yy(x.g[c.id])}" y2="${yy(x.g[c.id])}"/>` : ''}<text class="wchart__lab" x="${cx}" y="82" text-anchor="middle">${x.lab}${x.e ? '' : ` ${x.none || '沒記'}`}</text>`; }).join('')}</svg>`; };
    const catCard = statCard('六大類平均', worst ? `最不夠：${worst.name}` : '六大類都吃到目標', worst ? `${full.length} 天裡有 ${worst.low} 天沒吃到目標` : `${full.length} 天平均`,
      `<ul class="tcats">${cat.map((c) => { const on = c.id === open; return `<li><button type="button" data-tr-cat="${c.id}" aria-expanded="${on}"><span>${c.name}</span><span class="tcats__v"><b>${r1(c.e)}</b>${c.g ? ` / ${r1(c.g)} 份` : ' 份，沒有目標'}</span>${icon(on ? 'up' : 'down', 20)}</button><span class="tmeter" aria-hidden="true"><i class="tcat--${c.id}" style="--w: ${c.g ? Math.min(c.e / c.g, SC) / SC : c.e ? 1 : 0}"></i>${c.g ? `<em style="--x: ${1 / SC}"></em>` : ''}</span>${on ? sub(c) : ''}</li>`; }).join('')}</ul>${trKey([['k-goal k-goal--v', '直線是目標，超過就是吃多了']])}`);
    return range + dayCard + catCard;
  };

  /* 訓練：星期一開始算一週。主要練的 1 組算 1 組，幫忙出力的 1 組算半組 */
  const trTrain = () => {
    if (!state.sessions.length) return trEmpty('還沒有訓練紀錄', '練完一次，這裡就會開始畫圖。', state.training ? '<a class="btn" href="#train">繼續訓練</a>' : '<button class="btn" type="button" data-train-pick>開始訓練</button>');
    const names = Object.keys(PARTS), mon = (parse(today()).getDay() + 6) % 7, weekOf = (n) => (n <= mon ? 0 : Math.ceil((n - mon) / 7)), all = trained().map((x) => ({ ...x, w: weekOf(x.n) }));
    const tally = (from, to) => { const o = Object.fromEntries(names.map((p) => [p, [0, 0]])); // 第 from 到 to 週前，每個部位的 [主要, 幫忙]
      all.forEach((x) => { if (x.w < from || x.w > to) return; const main = names.find((p) => inPart(p, x.mu)); if (!main) return; o[main][0] += x.sets.length; x.hp.forEach((p) => { o[p][1] += x.sets.length / 2; }); });
      return o; };
    const base = tr.off.train * 8, first = weekOf(oldest(state.sessions.map((x) => x.date))), startOf = (w) => mdOf(agoIso(mon + w * 7)), endOf = (w) => mdOf(agoIso(w ? mon + w * 7 - 6 : 0)), tot = (v) => v[0] + v[1];
    const ws = Array.from({ length: 8 }, (_, i) => base + 7 - i), weeks = ws.map((w) => tally(w, w)), done = ws.map((w, i) => [w, i]).filter(([w]) => w && w <= first).map(([, i]) => i); // 過完的、開始練之後的週
    const parts = names.map((p) => { const v = weeks.map((o) => o[p]); return { p, v, avg: done.length ? meanOf(done.map((i) => tot(v[i]))) : null }; }), top = Math.max(1, ...parts.flatMap((x) => x.v.map(tot)));
    const lowest = Math.min(...parts.map((x) => r1(x.avg))), least = parts.filter((x) => r1(x.avg) === lowest), PW = 208, ps = PW / 8, hh = (v) => (v / top) * 53, last = base ? startOf(base) : '本週';
    const bar = (v, i) => { const x = ps * i + 5, m = hh(v[0]), h = hh(v[1]), g = m && h ? 2 : 0; return `${m ? (h ? `<rect class="stat__bar" x="${x}" y="${57 - m}" width="16" height="${m}"/>` : statCol(x, 16, 57 - m, 57)) : ''}${h > g ? statCol(x, 16, 57 - m - h, 57 - m - g, 'tbar-part') : ''}`; };
    const setKey = trKey([['k-bar', '主要練，1 組算 1 組'], ['k-part', '幫忙出力，1 組算半組']]), left = needPart().length;
    const partCard = statCard('每週各部位組數', done.length ? `最少：${least.length === names.length ? '都一樣' : least.map((x) => x.p).join('、')}` : `本週 ${all.filter((x) => !x.w && names.some((p) => inPart(p, x.mu))).reduce((a, x) => a + x.sets.length, 0)}<small> 組</small>`,
      done.length ? `${base ? '這' : '前'} ${done.length} 週平均每週 ${lowest} 組${base ? '' : '，本週還沒過完，不算進平均'}` : '過完一整週，才會算平均。',
      `<ul class="tparts">${parts.map((x) => `<li><span><b>${x.p}</b>${x.avg == null ? '' : `<small>平均 ${r1(x.avg)} 組</small>`}</span><svg viewBox="0 0 ${PW} 58" ${tipAttr(x.v.map((v, i) => [ps * i + 13, 57 - hh(tot(v)), ws[i] ? `${startOf(ws[i])}～${endOf(ws[i])}` : '本週', `${r1(tot(v))} 組`, ...(v[1] ? [`主要 ${r1(v[0])}，幫忙 ${r1(v[1])}`] : [])]), 57)} role="img" aria-label="${x.p}每週的組數：${x.v.map((v, i) => `${ws[i] ? `${startOf(ws[i])} 起` : '本週'} ${r1(tot(v))}`).join('、')}"><line class="wchart__grid" x1="0" x2="${PW}" y1="57" y2="57"/>${x.v.map(bar).join('')}</svg><span class="tparts__v"><b>${r1(tot(x.v[7]))}</b> 組</span></li>`).join('')}
        <li class="tparts__ax" aria-hidden="true"><span></span><span class="tparts__wk"><i>${startOf(base + 7)}</i><i>${startOf(base + 4)}</i><i>${last}</i></span><span class="tparts__v">${last}</span></li></ul>${setKey}${statRef('參考：有研究建議每個部位每週至少 10 組，請對照深色的組數。每個人不同，不是及格線。')}`) // Schoenfeld 等人 2016，doi:10.1080/02640414.2016.1210197
      + (left ? `<ul class="irows tfix"><li><button class="irow irow--add mfix" type="button" data-part-open>${icon('info', 20)}<span class="irow__txt"><span class="irow__name">${left} 個動作還沒選部位</span><span class="irow__sub">選好才會算進來</span></span>${icon('right', 20)}</button></li></ul>` : '');

    const SPANS = [[4, '4 週'], [13, '3 個月'], [52, '1 年']], n = tr.span, word = SPANS.find(([v]) => v === n)[1];
    const share = (f, t) => { const o = tally(f, t), v = names.map((p) => tot(o[p])), s = v.reduce((a, b) => a + b, 0); return s ? v.map((x) => Math.round((x / s) * 100)) : null; };
    const now = share(base, base + n - 1), old = share(base + n, base + 2 * n - 1), most = now && Math.max(...now), scale = Math.max(...(now || [1]), ...(old || []));
    const chips = `<div class="chips tpickers">${SPANS.map(([v, t]) => `<button class="chip" type="button" data-tr-set="span|${v}" aria-pressed="${n === v}">${t}</button>`).join('')}</div>`;
    const distCard = statCard('肌群分布', now ? `最多：${names.filter((_, i) => now[i] === most).join('、')}<small> ${most}%</small>` : '沒有紀錄', now ? '每個部位佔全部組數的比例' : `這 ${word}沒有算得進來的訓練。`,
      `${chips}${now ? `<ul class="tdist">${names.map((p, i) => { const a = now[i], b = old?.[i], d = a - b; return `<li><span class="tdist__n">${p}</span><span class="tdist__bars"><span><i style="--w: ${a / scale}"></i><b>${a}%</b></span>${old ? `<span class="is-old"><i style="--w: ${b / scale}"></i><small>${b}%</small></span>` : ''}</span><span class="tdist__d">${!old ? '' : d ? `${d > 0 ? '多' : '少'} ${Math.abs(d)}%` : '一樣'}</span></li>`; }).join('')}</ul>${trKey([['k-bar', `這 ${word}（${startOf(base + n - 1)}～${endOf(base)}）`], ...(old ? [['k-old', `前 ${word}（${startOf(base + 2 * n - 1)}～${endOf(base + n)}）`]] : [])])}` : ''}`)
      + `<p class="list-note tnote">${now && !old ? `前 ${word}沒有紀錄，還不能比。` : ''}組數的算法和上面那張一樣，幫忙出力的算半組。只看怎麼分配，不代表這樣好或不好。</p>`;
    return trRange(`${startOf(base + 7)}～${endOf(base)}`, first > base + 7, '<span class="trange__n">8 週</span>') + partCard + distCard;
  };

  /* 體重：點是每天量的，粗線是那天往前 7 天的平均 */
  // 每天量的點加上 7 天平均線，體重和體脂率共用
  const trDaily = (pts, k0, { name, unit, say, tgt, diff = unit }) => {
    const len = pts.length, line = pts.filter((p) => p.t != null), dots = pts.filter((p) => p.v != null), gap = unit === '%' ? '' : ' ';
    const a = line[0], z = line.at(-1), lastDot = dots.at(-1), vals = [...line.map((p) => p.t), ...dots.map((p) => p.v)], lo = Math.min(...vals), hi = Math.max(...vals);
    const showT = tgt && Math.max(hi, tgt) - Math.min(lo, tgt) <= Math.max(6, (hi - lo) * 2.5); // 目標太遠就不畫，不然線會被壓扁
    const ticks = ticksOf(showT ? Math.min(lo, tgt) : lo, showT ? Math.max(hi, tgt) : hi, 4), H = 214, b = ticks[0], u = ticks.at(-1), x = (k) => SL + 8 + ((k0 + len - 1 - k) / (len - 1)) * (SW - SL - 18), y = (v) => 14 + ((u - v) / (u - b)) * (H - 14 - SB);
    const runs = pts.reduce((l, p) => { if (p.t == null) l.push([]); else l.at(-1).push(p); return l; }, [[]]).filter((l) => l.length > 1), third = Math.round((len - 1) / 3);
    const chart = `<svg class="stat__svg" viewBox="0 0 ${SW} ${H}" ${tipAttr(dots.map((p) => [x(p.k), y(p.v), tipDay(agoIso(p.k)), `${r1(p.v)}${gap}${unit}`, `7 天平均 ${r1(p.t)}${gap}${unit}`]), H - SB)} role="img" aria-label="${name} 7 天平均，${mdOf(agoIso(a.k))} ${r1(a.t)} ${say}，到 ${mdOf(agoIso(z.k))} ${r1(z.t)} ${say}${showT ? `，目標 ${tgt} ${say}` : ''}">${statGrid(ticks, y)}
      ${showT ? `<line class="tgoal tgoal--dash" x1="${SL}" x2="${SW}" y1="${y(tgt)}" y2="${y(tgt)}"/>` : ''}${dots.map((p) => `<circle class="tdot" cx="${x(p.k).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="${len > 28 ? 3 : 4}"/>`).join('')}
      ${runs.map((l) => `<polyline class="tline" points="${l.map((p) => `${x(p.k).toFixed(1)},${y(p.t).toFixed(1)}`).join(' ')}"/>`).join('')}<circle class="tend" cx="${x(z.k)}" cy="${y(z.t)}" r="5"/>
      ${showT ? `<text class="wchart__lab" x="${SW}" y="${y(tgt) - 7}" text-anchor="end">目標 ${tgt} ${unit}</text>` : ''}${[len - 1, len - 1 - third, third, 0].map((k, i) => `<text class="wchart__lab" x="${x(k0 + k)}" y="${H - 6}" text-anchor="${['start', 'middle', 'middle', 'end'][i]}">${k0 + k ? mdOf(agoIso(k0 + k)) : '今天'}</text>`).join('')}</svg>`;
    const t = than(z.t, a.t, diff), seen = `${lastDot.k ? `${mdOf(agoIso(lastDot.k))} ` : '今天'}量到 ${r1(lastDot.v)}${gap}${unit}`;
    return statCard(`${name}趨勢`, `${r1(z.t)}<small> ${unit}</small>`, a === z || dots.length < 2 ? `${seen}，量兩天以上才能比較` : `${t === '一樣' ? `和 ${mdOf(agoIso(a.k))} 一樣` : `比 ${mdOf(agoIso(a.k))} ${t}`}，${seen}`, chart + trKey([['k-line', '7 天平均'], ['k-dot', '每天量的']]) + `<p class="stat__hint">手指在圖上滑動，可以看每天的數字</p>`);
  };
  // 上面體重（7 天平均）、下面份數，同一個日期上下對齊。兩個單位不同，所以分兩張畫，不疊在一起
  const trBoth = (pts, k0) => {
    const len = pts.length, size = len > 28 ? 7 : 1, n = len / size, step = (SW - SL) / len, sw = step * size, logged = new Set(state.logs.map((l) => l.date));
    const days = pts.map((p) => { const date = agoIso(p.k), has = logged.has(date); return { k: p.k, date, t: p.t, has, miss: has && missDay(date), e: has ? sum(eaten(date)) : 0, g: dailyTotal(date) }; });
    const full = days.filter((x) => x.has && x.k && !x.miss), line = pts.filter((p) => p.t != null);
    if (!full.length || line.length < 2) return '';
    const a = line[0], z = line.at(-1), word = len > 28 ? '12 週' : '4 週', x = (i) => SL + step * (i + 0.5);
    const T1 = ticksOf(Math.min(...line.map((p) => p.t)), Math.max(...line.map((p) => p.t)), 2), H1 = 112, y1 = (v) => 10 + ((T1.at(-1) - v) / (T1.at(-1) - T1[0])) * (H1 - 20);
    const runs = days.reduce((l, d, i) => { if (d.t == null) l.push([]); else l.at(-1).push(`${x(i).toFixed(1)},${y1(d.t).toFixed(1)}`); return l; }, [[]]).filter((l) => l.length > 1);
    // 下面那張的一格：4 週是一天，12 週是一週的平均
    const slots = Array.from({ length: n }, (_, i) => { const l = days.slice(i * size, (i + 1) * size); if (size === 1) return l[0]; const f = l.filter((d) => d.has && d.k && !d.miss); return { k: l[0].k, date: l[0].date, t: l.at(-1).t, has: !!f.length, miss: false, full: true, e: f.length ? meanOf(f.map((d) => d.e)) : 0, g: meanOf(l.map((d) => d.g)) }; });
    const T2 = ticksOf(0, Math.max(1, ...slots.flatMap((d) => [d.e, d.g])), 2), H2 = 126, y2 = (v) => 8 + (1 - v / T2.at(-1)) * (H2 - 8 - SB), c = (i) => SL + sw * (i + 0.5), bw = Math.min(20, sw * 0.66);
    const name = (d) => (size === 1 ? tipDay(d.date) : `${mdOf(d.date)} 起那週`), ate = (d) => (d.has ? `${size === 1 ? '' : '平均 '}${r1(d.e)} 份${d.miss ? '（沒記完）' : ''}` : '沒記飲食'), kgOf = (d) => (d.t == null ? '沒有量體重' : `體重平均 ${r1(d.t)} kg`);
    const tip = (f, b) => tipAttr(slots.map((d, i) => [c(i), f(d), name(d), ate(d), kgOf(d)]), b), marks = [0, Math.round((n - 1) / 3), Math.round(((n - 1) * 2) / 3), n - 1];
    return statCard('份數和體重', `平均 ${r1(meanOf(full.map((d) => d.e)))}<small> 份</small>`, `${k0 ? '那' : '這'} ${word}體重${than(z.t, a.t, 'kg').replace(/^一樣$/, '沒變')}`,
      `<p class="stat__cap">體重（7 天平均，kg）</p><svg class="stat__svg" viewBox="0 0 ${SW} ${H1}" ${tip((d) => (d.t == null ? H1 - 10 : y1(d.t)), H1 - 10)} role="img" aria-label="體重 7 天平均，從 ${r1(a.t)} 公斤到 ${r1(z.t)} 公斤">${statGrid(T1, y1)}${runs.map((l) => `<polyline class="tline" points="${l.join(' ')}"/>`).join('')}</svg>
      <p class="stat__cap">${size === 1 ? '每天份數' : '每週平均份數'}</p><svg class="stat__svg" viewBox="0 0 ${SW} ${H2}" ${tip((d) => y2(d.e), H2 - SB)} role="img" aria-label="${size === 1 ? '每天' : '每週平均'}份數，平均 ${r1(meanOf(full.map((d) => d.e)))} 份">${statGrid(T2, y2)}${slots.map((d, i) => `${d.e ? statCol(c(i) - bw / 2, bw, y2(d.e), y2(0), d.miss ? 'tmiss' : !d.full && !d.k ? 'tbar-part' : 'stat__bar') : ''}${d.g ? `<line class="tgoal" x1="${c(i) - sw / 2}" x2="${c(i) + sw / 2}" y1="${y2(d.g)}" y2="${y2(d.g)}"/>` : ''}`).join('')}${marks.map((i) => `<text class="wchart__lab" x="${i === n - 1 ? SW : c(i)}" y="${H2 - 6}" text-anchor="${i === n - 1 ? 'end' : 'middle'}">${slots[i].k ? mdOf(slots[i].date) : '今天'}</text>`).join('')}</svg>
      ${trKey([['k-goal', '目標份數'], ...(size === 1 && days.some((d) => d.miss) ? [['k-miss', '可能沒記完，不算進平均']] : [])])}`)
      + '<p class="list-note tnote">兩張圖的日期上下對齊。體重也會受水分和鹽影響，看幾週的方向比看一天準。</p>';
  };
  /* 份數建議：比最近三個 7 天平均。連續兩週沒照目標走才建議加減 1 份，按了才改
     減重：衛福部建議每週 0.5～1 kg 為原則；兩週都少不到 0.25% 算沒動，都超過 1% 算太快
     增重：每週 0.25～0.5%（Iraki 2019）；兩週都多不到 0.1% 算沒動，都超過 0.5% 算太快
     不知道性別，所以 1500 kcal（男性下限）以下就不再減，改請營養師看 */
  const TUNE_MIN = 1500, TUNE_WAIT = 14;
  const tunePlans = () => [...new Set(state.week)].map(planById).filter((p) => p && planTotal(p));
  const tuneOf = () => {
    const T = state.body.target, u = state.tune;
    if (!T || !state.weights.length || !tunePlans().length) return null;
    if (u?.at && daysAgo(u.at) < TUNE_WAIT) return { done: u };
    if (u?.skip && daysAgo(u.skip) < 7) return { skip: u.skip };
    const W = weekKgs(3), got = [0, 1, 2].map((i) => state.weights.filter((w) => w.date <= today() && Math.floor(daysAgo(w.date) / 7) === i).length);
    if (got.some((n) => n < 3)) return { wait: '連續 3 週、每週至少量 3 天體重，這裡會告訴你份數要不要調整。' };
    if (Math.abs(T - W[0]) <= 0.5) return { ok: '已經在目標附近，份數先不用改。' };
    const lose = T < W[0], d = [W[1] - W[2], W[0] - W[1]], p = [d[0] / W[2], d[1] / W[1]].map((v) => v * 100 * (lose ? -1 : 1)), slow = p.every((v) => v < (lose ? 0.25 : 0.1)), fast = p.every((v) => v > (lose ? 1 : 0.5));
    const say = (v) => (r1(v) ? `${v < 0 ? '少' : '多'} ${Math.abs(r1(v))} kg` : '沒變'), two = `前一週${say(d[0])}，最近一週${say(d[1])}`;
    if (!slow && !fast) return { ok: `${two}，照現在的份數吃就好。` };
    const dir = slow === lose ? -1 : 1, why = `${two}，${slow ? `${lose ? '減' : '增'}重沒有在動` : `${lose ? '減' : '增'}得太快`}。`;
    const logged = new Set(state.logs.map((l) => l.date)), full = Array.from({ length: 14 }, (_, i) => agoIso(i + 1)).filter((x) => logged.has(x) && !missDay(x) && dailyTotal(x));
    if (full.length < 10) return { wait: `${why}最近 14 天只有 ${full.length} 天記完飲食，記滿 10 天再看要不要改份數。` };
    const ate = meanOf(full.map((x) => sum(eaten(x)))), goal = meanOf(full.map((x) => dailyTotal(x)));
    if (dir < 0 ? ate > goal * 1.1 : ate < goal * 0.9) return { eat: `${why}不過平均每天吃 ${r1(ate)} 份，目標是 ${r1(goal)} 份。先照目標吃兩週，再看要不要改。` };
    if (dir < 0 && (tunePlans().some((x) => planKcal(x) - KCAL.grain < TUNE_MIN) || bmiOf(T) < 18.5 && bmiOf(T) != null)) return { ask: `${why}但份數已經不多，或目標體重偏輕，不適合自己再減。請先問營養師。` };
    return { dir, why };
  };
  // 從這一類最多的那一餐加減 1 份；有哪個日程減不了就不能選這一類
  const tuneSet = (cat, dir) => {
    const l = tunePlans().map((p) => { const ids = p.order.filter(hasSlot), n = (m) => p.meals[m]?.[cat] || 0, m = ids.reduce((a, b) => (n(b) > n(a) ? b : a), ids[0]); return { p, m, from: n(m) }; });
    return l.every((x) => x.from + dir >= 0) ? l : null;
  };
  const tuneWord = (u) => `每天${u.dir < 0 ? '少' : '多'} 1 份${CAT[u.cat].name}`;
  const trTune = () => {
    const t = tuneOf();
    if (!t) return '';
    const act = (b) => `<div class="stat__act">${b}</div>`;
    if (t.done) return statCard('份數建議', '', `${mdOf(t.done.at)} 已改成${tuneWord(t.done)}。體重要兩週才看得出變化，之後再幫你看。`, act('<button class="btn btn--tonal" type="button" data-tune-undo>改回原本的份數</button>'));
    if (t.dir) return statCard('份數建議', `每天${t.dir < 0 ? '少' : '多'} 1 份`, t.why, act('<button class="btn" type="button" data-tune-open>看要改哪裡</button><button class="btn btn--text" type="button" data-tune-skip>這週先不改</button>'));
    return statCard('份數建議', t.ok ? '先不用改' : '', t.skip ? `${mdOf(t.skip)} 選了先不改，過一週再看。` : t.ok || t.wait || t.eat || t.ask);
  };
  const tuneSheet = () => {
    const t = tuneOf();
    if (!t?.dir) return;
    const opts = ['grain', 'fat'].map((c) => [c, tuneSet(c, t.dir)]), first = opts.find(([, l]) => l)?.[0];
    if (!first) { openSheet(`<h2 id="sheet-title">沒有可以減的份數</h2><p class="sheet__sub">日程裡的全穀雜糧和油脂都不到 1 份，請先問營養師。</p><div class="sheet__actions"><button class="btn btn--tonal" type="button" data-sheet-close>關閉</button></div>`, true); return; }
    openSheet(`<form data-tune="${t.dir}"><h2 id="sheet-title">每天${t.dir < 0 ? '少' : '多'} 1 份</h2><p class="sheet__sub">${t.why}</p>
      <p class="tune__ask">${icon('info', 22)}<span>份數如果是營養師開的，先問過營養師再改。有慢性病、懷孕或正在吃藥也一樣。</span></p>
      <p class="tlab" id="tune-lab">${t.dir < 0 ? '減' : '加'}哪一類</p><fieldset class="seg seg--lv" aria-labelledby="tune-lab">${opts.map(([c, l]) => `<label><input type="radio" name="cat" value="${c}" ${c === first ? 'checked' : ''} ${l ? '' : 'disabled'}><span>${CAT[c].name}<small>${l ? `1 份約 ${KCAL[c]} kcal` : '不到 1 份'}</small></span></label>`).join('')}</fieldset>
      <div data-tune-out aria-live="polite">${tuneRows(first, t.dir)}</div>
      <div class="sheet__actions sheet__actions--split"><button class="btn btn--text" type="button" data-sheet-close>取消</button><button class="btn" type="submit">改成這樣</button></div></form>`, true);
  };
  const tuneRows = (cat, dir) => `<ul class="wlist wlist--x">${tuneSet(cat, dir).map((x) => `<li><span>${esc(x.p.name)}<small>${esc(slotName(x.m))} ${CAT[cat].short} ${fmt(x.from)} → ${fmt(x.from + dir)} 份</small></span><b>每天 ${fmt(planTotal(x.p))} → ${fmt(planTotal(x.p) + dir)} 份</b></li>`).join('')}</ul>`;
  const tuneApply = (l, cat, by) => { if (!planDirty()) ui.plan = null; l.forEach(({ p, m }) => { const M = (p.meals[m] ||= {}); M[cat] = Math.max(0, (M[cat] || 0) + by); }); };
  const tuneClick = (d) => {
    if (d.tuneOpen !== undefined) tuneSheet();
    if (d.tuneSkip !== undefined) { state.tune = { skip: today() }; save(); render(); snack('好，過一週再看', false); }
    if (d.tuneUndo !== undefined && state.tune?.at) {
      const u = state.tune;
      tuneApply(u.set.map((x) => ({ p: planById(x.p), m: x.m })).filter((x) => x.p), u.cat, -u.dir);
      state.tune = { skip: today() }; save(); render(); snack('已改回原本的份數', false);
    }
  };
  const trWeight = () => {
    const kgs = new Map(state.weights.filter((w) => w.date <= today()).map((w) => [daysAgo(w.date), w.kg])), addKg = `<button class="btn btn--tonal" type="button" data-weight-open>${icon('add', 20)}記體重</button>`;
    if (!kgs.size) return trEmpty('還沒有體重紀錄', '量兩天以上，這裡就會畫出趨勢。', addKg);
    const len = tr.kg, n = len / 7, k0 = tr.off.weight * len, tgt = state.body.target, W = weekKgs((tr.off.weight + 1) * n + 1), far = Math.max(...kgs.keys());
    const ptsOf = (map) => Array.from({ length: len }, (_, i) => { const k = k0 + len - 1 - i, near = [0, 1, 2, 3, 4, 5, 6].map((j) => map.get(k + j)).filter((v) => v != null); return { k, v: map.get(k), t: near.length ? meanOf(near) : null }; }), pts = ptsOf(kgs);
    const range = trRange(`${mdOf(agoIso(k0 + len - 1))}～${mdOf(agoIso(k0))}`, far > k0 + len - 1, trSwitch('kg', [[28, '4 週'], [84, '12 週']])), dots = pts.filter((p) => p.v != null);
    const card = dots.length ? trDaily(pts, k0, { name: '體重', unit: 'kg', say: '公斤', tgt }) : statCard('體重趨勢', '沒有量', '這段時間沒有量體重。', k0 ? '' : `<div class="stat__act">${addKg}</div>`);
    const fats = new Map(state.weights.filter((w) => w.fat != null && w.date <= today()).map((w) => [daysAgo(w.date), w.fat])), fpts = ptsOf(fats);
    const fat = !fats.size ? '' : fpts.some((p) => p.v != null) ? trDaily(fpts, k0, { name: '體脂率', unit: '%', say: '%', diff: '個百分點' }) : statCard('體脂率趨勢', '沒有量', '這段時間沒有量體脂率。');
    const rows = Array.from({ length: n }, (_, i) => { const w = k0 / 7 + i, k = w * 7, m = W[w], p = W[w + 1], got = [0, 1, 2, 3, 4, 5, 6].filter((j) => kgs.has(k + j)).length; return `<li><span>${mdOf(agoIso(k + 6))}～${mdOf(agoIso(k))}<small>${got ? `量了 ${got} 天` : '沒有量'}</small></span><b>${m == null ? '－' : `${r1(m)} kg`}</b><span class="tweeks__d">${m == null || p == null ? '' : than(m, p, '').trim()}</span></li>`; }).slice(0, Math.max(1, Math.floor(far / 7) - k0 / 7 + 1)); // 還沒開始量的那幾週不列
    return `${range}${card}${k0 ? '' : trTune()}${dots.length ? trBoth(pts, k0) : ''}${fat}<h2 class="list-head">每 7 天平均體重</h2><ul class="tweeks">${rows.join('')}</ul><p class="list-note tnote">右邊的數字是和前 7 天比，單位是 kg。</p>${k0 ? '' : trGoal()}`;
  };
  /* 目標進度：近 8 週，每根長條是那週平均離目標還有多少 */
  const trGoal = () => {
    const T = state.body.target, W = weekKgs(), cur = bodyKg();
    if (!T) return statCard('目標進度', '還沒填目標體重', '填了就會顯示離目標還有多少。', `<div class="stat__act"><button class="btn btn--tonal" type="button" data-set-target>${icon('flag', 20)}填目標體重</button></div>`);
    const s = W.findLastIndex((v) => v != null), from = s < 0 ? cur.kg : W[s], dir = T < from ? -1 : 1, leftOf = (v) => Math.max(0, r1((T - v) * dir)), now = W[0] ?? cur.kg, left = leftOf(now), date = (i) => mdOf(agoIso(i * 7 + 6)); // 往目標的方向還差多少，過了就是 0
    const head = `目標 ${T} kg，${W[0] == null ? cur.from : '近 7 天平均'} ${r1(now)} kg`, big = left ? `還差 ${left}<small> kg</small>` : '到目標了';
    if (s < 1) return statCard('目標進度', big, head, statRef('再量一週，這裡就會出現每週的變化。'));
    const moved = r1(now - from), way = Math.abs(T - from), prog = way < 0.05 ? 1 : Math.min(1, Math.max(0, ((now - from) * dir) / way)), L = W.map((v) => (v == null ? null : leftOf(v))).reverse();
    const ticks = ticksOf(0, Math.max(1, ...L.filter((v) => v != null)), 2), H = 190, w = (SW - SL) / 8, y = (v) => ST + (1 - v / ticks.at(-1)) * (H - ST - SB);
    const chart = `<svg class="stat__svg" viewBox="0 0 ${SW} ${H}" ${tipAttr(L.map((v, i) => [SL + w * (i + 0.5), y(v ?? 0), `${date(7 - i)} 起那週`, v == null ? '沒有量' : v ? `還差 ${v} kg` : '到目標了', ...(v == null ? [] : [`平均 ${r1(W[7 - i])} kg`])]), H - SB)} role="img" aria-label="每週離目標的公斤數：${L.map((v, i) => `${date(7 - i)} 起 ${v == null ? '沒有量' : `${v} 公斤`}`).join('，')}">${statGrid(ticks, y)}
      ${L.map((v, i) => { const c = SL + w * (i + 0.5); return `${v ? statCol(c - 11, 22, y(v), y(0)) : ''}${v != null && (i === 7 || i === 7 - s) ? `<text class="stat__val" x="${c}" y="${y(v) - 7}" text-anchor="middle">${v}</text>` : ''}${i % 2 ? '' : `<text class="wchart__lab" x="${c}" y="${H - 6}" text-anchor="middle">${date(7 - i)}</text>`}`; }).join('')}<line class="tgoal" x1="${SL}" x2="${SW}" y1="${y(0)}" y2="${y(0)}"/></svg>`;
    return statCard('目標進度', big, head, `<span class="tmeter tmeter--goal" aria-hidden="true"><i style="--w: ${prog}"></i></span><p class="tgoalrow"><span>${date(s)} 起那週<b>${r1(from)} kg</b></span><span>${moved ? `已經${moved < 0 ? '少' : '多'}了` : '到現在'}<b>${moved ? `${Math.abs(moved)} kg` : '沒變'}</b></span><span>目標<b>${T} kg</b></span></p>`)
      + statCard('每週離目標還有幾公斤', '', '', chart + trKey([['k-bar', '那週平均離目標多少'], ['k-goal', '到達目標']]))
      + `<p class="list-note tnote">用每 7 天的平均算，不會預估哪一天到。目標體重是你或營養師填的，可以在「個人」的「身高與目標」修改。</p>`;
  };

  /* 手錶：4 週看每一天，12 週和全部看每週平均（星期一開始）。資料是每日指標加上 Garmin 匯入的細項（state.watch、運動的 hr）。
     今天的步數和消耗還沒過完，畫出來但不算進平均 */
  const dayAdd = (s, k) => { const d = parse(s); d.setDate(d.getDate() + k); return iso(d); };
  const monOf = (s) => dayAdd(s, -((parse(s).getDay() + 6) % 7));
  const dayWd = (s) => (s === today() ? '今天' : `${mdOf(s)}（${'日一二三四五六'[parse(s).getDay()]}）`);
  const wVal = (d, id) => (metricDef(id)?.on ? metricOn(d, id) : null);
  const WK = { steps: '步數', active: '動態消耗', sleep: '睡眠', rhr: '靜止心率', hrv: 'HRV' };
  const WZ = ['熱身', '輕鬆', '有點喘', '很喘', '接近極限'], HR_KIND = { hiit: 'HIIT', cardio: '有氧', lift: '重訓' }, HARD_GOAL = 150;
  // 睡眠階段要和那晚的時數對得上：自己改過或刪掉那晚，就不畫手錶的階段
  const stOf = (d) => { const o = wVal(d, 'sleep'), st = state.watch[d]?.st; return o && st && Math.abs(st[0] + st[1] + st[2] - o.v) <= 2 ? st : null; };
  const share = (a) => { const t = a.reduce((x, y) => x + y, 0) || 1, raw = a.map((v) => (v / t) * 100), out = raw.map(Math.floor); // 四捨五入後加起來剛好 100
    raw.map((v, i) => [v - out[i], i]).sort((x, y) => y[0] - x[0]).slice(0, 100 - out.reduce((x, y) => x + y, 0)).forEach(([, i]) => out[i]++); return out; };
  const bigDur = (v) => { const m = Math.round(v), h = Math.floor(m / 60); return `${h ? `${h}<small> 小時 </small>` : ''}${m % 60 || !h ? `${m % 60}<small> 分</small>` : ''}`; };
  const sleepLo = () => { const m = metricDef('sleep'); return (m?.dir === 'range' ? m.lo : m?.dir === 'up' ? m.goal : null) ?? 420; };
  // 每格一個標籤的座標：labels 是下面的日期，超過 7 格只標 4 個
  const wPlot = (labels, H, ticks, f = String) => {
    const n = labels.length, w = (SW - SL) / n, lo = ticks[0], hi = ticks.at(-1), x = (i) => r1(SL + w * (i + 0.5)), y = (v) => r1(14 + ((hi - v) / (hi - lo)) * (H - 14 - SB));
    const at = n <= 7 ? labels.map((_, i) => i) : [...new Set([0, Math.round((n - 1) / 3), Math.round(((n - 1) * 2) / 3), n - 1])];
    const ax = at.map((i) => { const end = n > 7 && i === n - 1; return `<text class="wchart__lab" x="${end ? SW : x(i)}" y="${H - 6}" text-anchor="${end ? 'end' : 'middle'}">${labels[i]}</text>`; }).join('');
    return { x, y, w, bw: r1(Math.min(16, w * 0.68)), svg: (tips, label, body, attr = '') => `<svg class="stat__svg" viewBox="0 0 ${SW} ${H}" ${tipAttr(tips, H - SB)} role="img" aria-label="${esc(label.replace(/<[^>]*>/g, ''))}" ${attr}>${statGrid(ticks, y, f)}${body}${ax}</svg>` };
  };
  const wStack = (p, i, parts) => { let b = 0; return parts.map(([v, c]) => { if (v <= 0) return ''; const y0 = p.y(b), y1 = p.y(b + v); b += v; return `<rect class="${c}" x="${r1(p.x(i) - p.bw / 2)}" y="${y1}" width="${p.bw}" height="${r1(Math.max(1, y0 - y1 - 1.5))}" rx="1.5"/>`; }).join(''); };
  const wCol = (p, i, v, cls) => (v > 0 ? statCol(r1(p.x(i) - p.bw / 2), p.bw, p.y(v), p.y(0), cls) : '');
  const wGoal = (p, v) => (v ? `<line class="tgoal" x1="${SL}" x2="${SW}" y1="${p.y(v)}" y2="${p.y(v)}"/>` : '');
  const hourTicks = (max) => { const n = Math.max(2, Math.ceil(max / 120)) * 120, s = n > 600 ? 180 : 120; return Array.from({ length: Math.ceil(n / s) + 1 }, (_, i) => i * s); };
  const wHint = (t) => `<p class="stat__hint">${t}</p>`;
  // S.groups 是圖上的每一格：一天或一週。把每天的值收進格子，沒資料的格子是 null
  const wSlots = (S, f) => S.groups.map((l) => { const all = l.map(f).filter(Boolean); return all.length ? { d: l[0], all, name: S.week ? `${mdOf(l[0])} 起那週` : dayWd(l[0]) } : null; });
  const avgOf = (o, k = 'v') => meanOf(o.all.map((x) => x[k]));
  const wTips = (slots, f) => slots.map((o, i) => o && f(o, i)).filter(Boolean);

  const wNight = () => {
    const nights = [...new Set(Object.keys(state.metricVals).filter((k) => k.endsWith('|sleep')).map((k) => k.split('|')[0]))].filter((d) => wVal(d, 'sleep')).sort();
    if (!nights.length) return '';
    const d = nights.includes(tr.night) ? tr.night : nights.at(-1), i = nights.indexOf(d), last = i === nights.length - 1, o = wVal(d, 'sleep'), st = stOf(d), nap = state.watch[d]?.nap, lo = sleepLo();
    const go = (k, to, t, ic) => `<button class="icon-btn" type="button" data-tr-night="${to || ''}" data-night-go="${k}" aria-label="${t}" ${to ? '' : 'disabled'}>${icon(ic, 22)}</button>`, pc = st && share(st);
    return `<section class="stat wnight"><div class="wnight__head"><h2 aria-live="polite">${last ? (d === today() ? '昨晚' : `最近一晚，${dayWd(d)}起床`) : `${dayWd(d)}起床`}</h2><span>${go('prev', nights[i - 1], '前一晚', 'left')}${go('next', nights[i + 1], '後一晚', 'right')}</span></div>
      <p class="stat__big">${bigDur(o.v)}</p><p class="stat__sub">${[o.bed && o.wake ? `${o.bed}～${o.wake}` : '', o.s != null ? `睡眠分數 ${o.s}` : ''].filter(Boolean).join('，')}${o.bed || o.s != null ? '。' : ''}${o.v < lo ? `比 ${dur(lo)}少 ${dur(lo - o.v)}` : `有睡滿 ${dur(lo)}`}</p>
      ${st ? `<div class="wbar" aria-hidden="true">${st.map((v, k) => (v ? `<i class="w${k + 1}" style="--f: ${v}"></i>` : '')).join('')}</div>
      <ul class="wrows">${st.map((v, k) => `<li><i class="w${k + 1}"></i><span>${['深睡', 'REM（做夢期）', '淺睡', '醒著'][k]}</span><b>${dur(v)}</b><small>${pc[k]}%</small></li>`).join('')}</ul>` : ''}
      ${nap ? `<p class="wnap"><span>白天小睡</span><b>${dur(nap)}</b></p>${wHint('小睡分開列，不算進晚上的時數')}` : ''}</section>`;
  };
  const wSleep = (S) => {
    const R0 = 1080, rel = (t) => (toMin(t) - R0 + 1440) % 1440, at = (v) => { const m = Math.round(v + R0) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; }; // 從晚上 6 點算起，跨過午夜也能平均
    const slots = wSlots(S, (d) => { const o = wVal(d, 'sleep'); if (!o) return null; if (!o.bed || !o.wake) return { v: o.v }; const b = rel(o.bed), e = rel(o.wake); return { v: o.v, s: o.s, b, e: e < b ? e + 1440 : e }; });
    const all = slots.flatMap((o) => o?.all || []), lo = sleepLo();
    if (!all.length) return '';
    const timed = all.filter((o) => o.b != null), mine = (o) => o.all.filter((x) => x.b != null), bad = all.filter((o) => o.v < lo).length, cls = (o) => (avgOf(o) < lo ? 'tbar-part' : 'stat__bar'), pre = S.week ? '平均 ' : '';
    const big = `平均 ${bigDur(meanOf(all.map((o) => o.v)))}`, sub = `${timed.length ? `通常 ${at(meanOf(timed.map((o) => o.b)))} 睡、${at(meanOf(timed.map((o) => o.e)))} 起。` : ''}${all.length} 晚裡有 ${bad} 晚睡不到 ${dur(lo)}`;
    let chart;
    if (timed.length) {
      const ends = slots.filter((o) => o && mine(o).length).map((o) => [meanOf(mine(o).map((x) => x.b)), meanOf(mine(o).map((x) => x.e))]), a = Math.floor(Math.min(...ends.map((x) => x[0])) / 120) * 120, z = Math.ceil(Math.max(...ends.map((x) => x[1])) / 120) * 120, step = z - a > 900 ? 240 : 120;
      const ticks = Array.from({ length: Math.ceil((z - a) / step) + 1 }, (_, i) => -a - i * step).reverse(), p = wPlot(S.labels, 236, ticks, (v) => `${at(-v).slice(0, 2)} 時`), y = (v) => p.y(-v); // 軸往下是越晚
      chart = p.svg(wTips(slots, (o, i) => { const m = mine(o), s = m.filter((x) => x.s != null); return [p.x(i), m.length ? y(meanOf(m.map((x) => x.b))) : 236 - SB, o.name, `${pre}${dur(avgOf(o))}`, ...(m.length ? [`${at(meanOf(m.map((x) => x.b)))}～${at(meanOf(m.map((x) => x.e)))}${s.length ? `，分數 ${Math.round(meanOf(s.map((x) => x.s)))}` : ''}`] : [])]; }), `睡眠時間，${big}，${sub}`,
        slots.map((o, i) => { if (!o || !mine(o).length) return ''; const b = y(meanOf(mine(o).map((x) => x.b))), e = y(meanOf(mine(o).map((x) => x.e))); return `<rect class="${cls(o)}" x="${r1(p.x(i) - p.bw / 2)}" y="${b}" width="${p.bw}" height="${r1(Math.max(2, e - b))}" rx="${Math.min(4, p.bw / 2)}"/>`; }).join(''));
    } else {
      const p = wPlot(S.labels, 206, hourTicks(Math.max(...slots.map((o) => (o ? avgOf(o) : 0)))), (v) => v / 60);
      chart = `<p class="stat__cap">每晚睡幾小時</p>${p.svg(wTips(slots, (o, i) => [p.x(i), p.y(avgOf(o)), o.name, `${pre}${dur(avgOf(o))}`]), `睡眠時間，${big}，${sub}`, slots.map((o, i) => (o ? wCol(p, i, avgOf(o), cls(o)) : '')).join(''))}`;
    }
    return statCard('睡眠時間', big, sub, `${chart}${trKey([['k-bar', `睡滿 ${dur(lo)}`], ['k-part', `不到 ${dur(lo)}`]])}${wHint(`${S.week ? '每根是一週的平均。' : timed.length ? '上緣是睡著，下緣是起床。' : ''}手指在圖上滑動，可以看${S.week ? '每週' : '每天'}的數字`)}`);
  };
  const wStages = (S) => {
    const slots = wSlots(S, (d) => { const st = stOf(d); return st && { st, nap: state.watch[d].nap || 0 }; }), all = slots.flatMap((o) => o?.all || []);
    if (!all.length) return '';
    const mean = (l, k) => meanOf(l.map((o) => o.st[k])), tot = [0, 1, 2].map((k) => mean(all, k)), pc = share(tot), hasNap = all.some((o) => o.nap), v = slots.map((o) => o && { st: [0, 1, 2].map((k) => mean(o.all, k)), nap: meanOf(o.all.map((x) => x.nap)) });
    const sum3 = (o) => o.st[0] + o.st[1] + o.st[2], p = wPlot(S.labels, 226, hourTicks(Math.max(...v.map((o) => (o ? sum3(o) + o.nap : 0)))), (t) => t / 60), pre = S.week ? '平均' : '', big = `深睡平均 ${bigDur(tot[0])}`, sub = `佔 ${pc[0]}%。REM 佔 ${pc[1]}%，淺睡佔 ${pc[2]}%`;
    return statCard('睡眠階段', big, sub, `<p class="stat__cap">${S.week ? '每晚平均睡幾小時' : '每晚睡幾小時'}</p>${p.svg(wTips(slots, (o, i) => [p.x(i), p.y(sum3(v[i])), o.name, `${pre}深睡 ${dur(v[i].st[0])}`, `REM ${dur(v[i].st[1])}，淺睡 ${dur(v[i].st[2])}`, ...(v[i].nap >= 1 ? [`小睡 ${dur(v[i].nap)}`] : [])]), `睡眠階段，${big}，${sub}`, v.map((o, i) => (o ? wStack(p, i, [[o.st[0], 'wz w1'], [o.st[1], 'wz w2'], [o.st[2], 'wz w3'], [o.nap >= 1 ? o.nap : 0, 'wz-nap']]) : '')).join(''))}${trKey([['wk w1', '深睡'], ['wk w2', 'REM（做夢期）'], ['wk w3', '淺睡'], ...(hasNap ? [['k-miss', '白天小睡']] : [])])}${wHint('階段是手錶推估的，看長期變化就好，不用追求某個數字')}`);
  };
  const wWeekday = (S) => {
    const of = (id) => S.ds.filter((d) => id === 'sleep' || d !== today()).map((d) => [(parse(d).getDay() + 6) % 7, wVal(d, id)?.v]).filter((x) => x[1] != null), sl = of('sleep'), st = of('steps');
    const by = (l) => Array.from({ length: 7 }, (_, k) => { const a = l.filter((x) => x[0] === k).map((x) => x[1]); return a.length ? meanOf(a) : null; }), A = by(sl), B = by(st), full = (a) => a.every((v) => v != null), N = '一二三四五六日';
    if (!full(A) && !full(B)) return ''; // 星期一到日都要有資料才比
    const plot = (a, f, name) => { const H = 150, w = (SW - 8) / 7, hi = Math.max(...a) || 1, y = (v) => r1(24 + (1 - v / hi) * (H - 24 - SB)); return `<svg class="stat__svg" viewBox="0 0 ${SW} ${H}" role="img" aria-label="${name}：${a.map((v, i) => `星期${N[i]} ${f(v)}`).join('，')}"><line class="wchart__grid" x1="0" x2="${SW}" y1="${y(0)}" y2="${y(0)}"/>${a.map((v, i) => { const c = r1(4 + w * (i + 0.5)); return `${statCol(c - 13, 26, y(v), y(0), i > 4 ? 'stat__bar' : 'tbar-part')}<text class="wchart__lab" x="${c}" y="${y(v) - 7}" text-anchor="middle">${f(v)}</text><text class="wchart__lab" x="${c}" y="${H - 6}" text-anchor="middle">${N[i]}</text>`; }).join('')}</svg>`; };
    const part = (l, we) => meanOf(l.filter((x) => x[0] > 4 === we).map((x) => x[1])), use = full(A) ? sl : st, we = part(use, true), wd = part(use, false), t = full(A) ? dur : (v) => `${bigNum(v)} 步`, df = Math.round(full(A) ? Math.abs(Math.round(we) - Math.round(wd)) : Math.abs(we - wd));
    const top = B.indexOf(Math.max(...B)), low = B.indexOf(Math.min(...B));
    return statCard('星期幾的差別', df ? `週末${we > wd ? '多' : '少'}${full(A) ? `睡 ${bigDur(df)}` : `走 ${bigNum(df)}<small> 步</small>`}` : '平日和週末一樣', `平日平均 ${t(wd)}，週末 ${t(we)}`,
      `${full(A) ? `<p class="stat__cap">平均睡眠（小時，算在起床那天）</p>${plot(A, (v) => (v / 60).toFixed(1), '平均睡眠小時')}` : ''}${full(B) ? `<p class="stat__cap">平均步數，星期${N[top]}最多、星期${N[low]}最少</p>${plot(B, bigNum, '平均步數')}` : ''}${trKey([['k-part', '平日'], ['k-bar', '週末']])}`);
  };
  // 一定以整週來看：4 週時是這段時間碰到的每一週
  const wHard = (S) => {
    const now = monOf(today()), starts = [...new Set(S.ds.map(monOf))], A = starts.map((m) => { const l = Array.from({ length: 7 }, (_, i) => state.watch[dayAdd(m, i)]?.im).filter(Boolean); if (!l.length) return null; const mod = l.reduce((a, x) => a + x[0], 0), vig = l.reduce((a, x) => a + x[1], 0); return { m, mod, vig, t: mod + vig * 2 }; });
    const has = A.filter(Boolean), cur = has.find((o) => o.m === now), full = has.filter((o) => o.m !== now), ok = full.filter((o) => o.t >= HARD_GOAL).length;
    if (!has.length) return '';
    const p = wPlot(starts.map(mdOf), 206, ticksOf(0, Math.max(HARD_GOAL, ...has.map((o) => o.t)), 4)), big = cur ? `這週 ${cur.t}<small> / ${HARD_GOAL} 分鐘</small>` : `平均 ${Math.round(meanOf(full.map((o) => o.t)))}<small> 分鐘</small>`, sub = full.length ? `${cur ? '前 ' : ''}${full.length} 週裡有 ${ok} 週達到目標` : '這週過完，才會算有沒有達標';
    return statCard('每週運動強度', big, sub, `${p.svg(A.map((o, i) => o && [p.x(i), p.y(o.t), `${mdOf(o.m)} 起那週`, `${o.t} 分鐘`, `中等 ${o.mod}，激烈 ${o.vig}×2`]).filter(Boolean), `每週運動強度，${big}，${sub}`, A.map((o, i) => (o ? wCol(p, i, o.t, o.t >= HARD_GOAL ? 'stat__bar' : 'tbar-part') : '')).join('') + wGoal(p, HARD_GOAL))}${trKey([['k-bar', '達標'], ['k-part', '沒達標'], ['k-goal', `目標 ${HARD_GOAL} 分鐘`]])}${wHint('激烈運動 1 分鐘算 2 分鐘。手錶看心率自動算，不用自己記')}`);
  };
  const wSteps = (S) => {
    const m = metricDef('steps'), goal = m?.dir === 'up' ? m.goal : null, slots = wSlots(S, (d) => { const o = wVal(d, 'steps'); return o && { d, v: o.v }; }), done = slots.flatMap((o) => o?.all || []).filter((o) => o.d !== today());
    if (!done.length) return '';
    // 有過完的日子就用過完的算，只剩今天才用今天
    const val = (o) => { const a = o.all.filter((x) => x.d !== today()); return meanOf((a.length ? a : o.all).map((x) => x.v)); }, have = slots.filter((o) => o && o.all.some((x) => x.d !== today())), best = have.reduce((a, o) => (val(o) > val(a) ? o : a)), pre = S.week ? '平均 ' : '';
    const p = wPlot(S.labels, 196, ticksOf(0, Math.max(goal || 0, ...slots.map((o) => (o ? val(o) : 0))), 4), bigNum), big = `平均 ${bigNum(meanOf(done.map((o) => o.v)))}<small> 步</small>`, hit = (a) => a.filter((o) => o.v >= goal).length, sub = `${goal ? `${done.length} 天裡有 ${hit(done)} 天走到 ${bigNum(goal)} 步。` : ''}${best.name}最多，${pre}${bigNum(val(best))} 步`;
    return statCard(S.week ? '每週步數' : '每天步數', big, sub, `${p.svg(wTips(slots, (o, i) => [p.x(i), p.y(val(o)), o.name, `${pre}${bigNum(val(o))} 步`, ...(goal && S.week ? [`${hit(o.all)} 天走到目標`] : o.d === today() ? ['還沒過完，不算進平均'] : [])]), `步數，${big}，${sub}`, slots.map((o, i) => (o ? wCol(p, i, val(o), !goal || val(o) >= goal ? 'stat__bar' : 'tbar-part') : '')).join('') + wGoal(p, goal))}${goal ? trKey([['k-bar', '達標'], ['k-part', '沒達標'], ['k-goal', `目標 ${bigNum(goal)} 步`]]) : ''}`);
  };
  const wActive = (S) => {
    const slots = wSlots(S, (d) => { const o = wVal(d, 'active'); return o && (d !== today() || !S.week) ? { d, v: o.v, m: Math.min(o.v, burnedOn(d)) } : null; }), done = slots.flatMap((o) => o?.all || []).filter((o) => o.d !== today());
    if (!done.length) return '';
    const tot = (k) => done.reduce((a, o) => a + o[k], 0), n = done.filter((o) => o.m).length, p = wPlot(S.labels, 206, ticksOf(0, Math.max(...slots.map((o) => (o ? avgOf(o) : 0))), 4), bigNum), pre = S.week ? '平均 ' : '';
    const big = `平均 ${bigNum(meanOf(done.map((o) => o.v)))}<small> kcal</small>`, sub = n ? `運動 ${n} 天，佔全部的 ${Math.round((tot('m') / tot('v')) * 100)}%，其他是走路和日常活動` : '這段時間沒有記運動，都是走路和日常活動';
    return statCard(S.week ? '每週動態消耗' : '動態消耗', big, sub, `${p.svg(wTips(slots, (o, i) => { const v = avgOf(o), m = avgOf(o, 'm'); return [p.x(i), p.y(v), o.name, `${pre}${bigNum(v)} kcal`, m ? `運動 ${bigNum(m)}，日常 ${bigNum(v - m)}` : '沒有運動', ...(o.d === today() && !S.week ? ['還沒過完，不算進平均'] : [])]; }), `動態消耗，${big}，${sub}`, slots.map((o, i) => { if (!o) return ''; const v = avgOf(o), m = avgOf(o, 'm'); return wStack(p, i, [[m, 'stat__bar'], [v - m, 'tbar-part']]); }).join(''))}${trKey([['k-bar', '運動'], ['k-part', '走路和日常活動']])}${wHint('不含基礎代謝。只是記錄，不會加回能吃的份數')}`);
  };
  const wLine = (S, id, title, unit, step, band, sub, extra = '') => {
    const slots = wSlots(S, (d) => { const o = wVal(d, id), h = band && state.watch[d]?.hv; return o && { v: o.v, ...(h ? { lo: h[0], hi: h[1] } : {}) }; }), all = slots.flatMap((o) => o?.all || []);
    if (!all.length) return '';
    const run = (d) => meanOf(Array.from({ length: 7 }, (_, i) => wVal(dayAdd(d, -i), id)?.v).filter((v) => v != null)), v = slots.map((o) => { if (!o) return null; const h = o.all.filter((x) => x.hi); return { raw: avgOf(o), line: S.week ? avgOf(o) : run(o.d), ...(h.length ? { lo: meanOf(h.map((x) => x.lo)), hi: meanOf(h.map((x) => x.hi)) } : {}) }; });
    const nums = v.filter(Boolean).flatMap((o) => [o.raw, o.line, ...(o.hi ? [o.lo, o.hi] : [])]), a = Math.floor((Math.min(...nums) - 1) / step) * step, n = Math.ceil((Math.max(...nums) + 1 - a) / step), gap = n > 5 ? Math.ceil(n / 5) * step : step, p = wPlot(S.labels, 186, Array.from({ length: Math.ceil((n * step) / gap) + 1 }, (_, i) => a + i * gap));
    const pts = v.map((o, i) => o && [p.x(i), p.y(o.line)]).filter(Boolean), b = v.map((o, i) => (o?.hi ? [p.x(i), p.y(o.hi), p.y(o.lo)] : null)).filter(Boolean), big = `平均 ${Math.round(meanOf(all.map((o) => o.v)))}<small> ${unit}</small>`;
    return statCard(title, big, sub, `${p.svg(wTips(slots, (o, i) => [p.x(i), p.y(v[i].raw), o.name, `${S.week ? '平均 ' : ''}${Math.round(v[i].raw)} ${unit}`, ...(v[i].hi ? [`平常 ${Math.round(v[i].lo)}～${Math.round(v[i].hi)}`] : S.week ? [] : [`7 天平均 ${Math.round(v[i].line)}`])]), `${title}，${big}，${sub}`,
      `${b.length > 1 ? `<path class="wband" d="M${b.map((q) => `${q[0]} ${q[1]}`).join('L')}L${[...b].reverse().map((q) => `${q[0]} ${q[2]}`).join('L')}Z"/>` : ''}${S.week ? '' : v.map((o, i) => (o ? `<circle class="tdot" cx="${p.x(i)}" cy="${p.y(o.raw)}" r="4"/>` : '')).join('')}<path class="tline" d="M${pts.map((q) => q.join(' ')).join('L')}"/>${S.week || pts.length === 1 ? pts.map((q) => `<circle class="wchart__dot" cx="${q[0]}" cy="${q[1]}" r="${pts.length > 30 ? 2.5 : 4.5}"/>`).join('') : ''}`)}${trKey([...(S.week ? [['k-line', '每週平均']] : [['k-dot', '每天'], ['k-line', '7 天平均']]), ...(b.length > 1 ? [['k-band', '你平常的範圍']] : [])])}${extra}`);
  };
  const wRest = (S) => {
    const r = S.ds.map((d) => wVal(d, 'rhr')?.v).filter((v) => v != null), a = r.slice(-7), b = r.slice(0, -7), df = b.length >= 7 ? Math.round(meanOf(a) - meanOf(b)) : 0;
    const h = S.ds.map((d) => [wVal(d, 'hrv')?.v, state.watch[d]?.hv]).filter((x) => x[0] != null && x[1]), low = h.filter(([v, hv]) => v < hv[0]).length;
    return wLine(S, 'rhr', '靜止心率', '次/分', 2, false, b.length >= 7 ? `${tr.off.watch ? '最後' : '最近'} 7 天平均 ${Math.round(meanOf(a))}，${df ? `比之前${df > 0 ? '高' : '低'} ${Math.abs(df)}` : '和之前差不多'}` : '記錄兩週以上，才比得出變化')
      + wLine(S, 'hrv', '心率變異 HRV', 'ms', 5, true, h.length ? `${h.length} 晚裡有 ${low} 晚低於你平常的範圍` : '手錶還在算你平常的範圍', wHint('看每週平均就好，不用因為一天高低就改訓練'));
  };
  const zoneSum = (w) => w.hr.z.reduce((a, v) => a + v, 0);
  const wHeart = (S) => {
    const inside = new Set(S.ds), all = state.workouts.filter((w) => w.hr && inside.has(w.date)), kinds = Object.keys(HR_KIND).filter((k) => all.some((w) => w.hr.k === k && zoneSum(w) <= HIIT_MAX));
    if (!kinds.length) return '';
    const kind = kinds.includes(tr.hrk) ? tr.hrk : kinds[0], own = all.filter((w) => w.hr.k === kind), l = own.filter((w) => zoneSum(w) <= HIIT_MAX).sort((a, b) => a.date.localeCompare(b.date)), cut = own.length - l.length, name = HR_KIND[kind];
    const pick = l.find((w) => w.id === tr.hrw) || l.at(-1), at = l.indexOf(pick), p = wPlot(l.map((w) => mdOf(w.date)), 206, ticksOf(0, Math.max(...l.map(zoneSum)), 4), (v) => `${v} 分`), any = l.filter((w) => w.hr.z[3] + w.hr.z[4] >= 1).length;
    const long = (t) => { const s = Math.round(t * 60); return s >= 60 ? `${Math.floor(s / 60)} 分${s % 60 ? ` ${s % 60} 秒` : ''}` : s ? `${s} 秒` : '0 分'; }, Z = state.hrz, most = Math.max(...pick.hr.z) || 1, range = (k) => (!Z ? '' : k === 4 ? `${Z[4]} 以上` : k ? `${Z[k]}～${Z[k + 1] - 1}` : `${Z[1] - 1} 以下`);
    const big = `平均 ${Math.round(meanOf(l.map((w) => w.hr.avg)))}<small> 次/分</small>`, sub = `這段時間 ${l.length} 次${name}，有 ${any} 次到「很喘」1 分鐘以上`.replace('次HIIT', '次 HIIT');
    return `<section class="stat"><h2>運動心率</h2>${kinds.length > 1 ? `<div class="chips tpickers whr__pick">${kinds.map((k) => `<button class="chip" type="button" data-tr-set="hrk|${k}" aria-pressed="${k === kind}">${HR_KIND[k]}</button>`).join('')}</div>` : ''}<p class="stat__big">${big}</p><p class="stat__sub">${sub}</p>
      ${p.svg(l.map((w, i) => [p.x(i), p.y(zoneSum(w)), dayWd(w.date), `平均 ${w.hr.avg} 次/分`, ...(w.hr.max ? [`最高 ${w.hr.max}`] : [])]), `運動心率，${big}，${sub}。按 Enter 看那一次的詳細心率`, `<rect class="wsel" x="${r1(p.x(at) - Math.min(p.w, 24) / 2)}" y="6" width="${r1(Math.min(p.w, 24))}" height="${206 - SB - 6}" rx="4"/>${l.map((w, i) => { const z = w.hr.z; return wStack(p, i, [[z[3] + z[4], 'wz w1'], [z[2], 'wz w2'], [z[0] + z[1], 'wz w3']]); }).join('')}`, `data-hr-pick="${l.map((w) => w.id).join(' ')}"`)}
      ${trKey([['wk w1', '很喘以上'], ['wk w2', '有點喘'], ['wk w3', '輕鬆']])}${wHint(`點一根長條，下面會換成那一次${cut ? `。有 ${cut} 次的心率紀錄超過 2 小時，可能忘了按結束，沒有算進來` : ''}`)}
      <div class="whr"><h3 aria-live="polite">${dayWd(pick.date)}，${name} ${pick.min} 分鐘</h3><div class="whr__two"><p class="stat__big">${pick.hr.avg}<small> 平均</small></p>${pick.hr.max ? `<p class="stat__big">${pick.hr.max}<small> 最高</small></p>` : ''}</div>
        <ul class="wzones">${[4, 3, 2, 1, 0].map((k) => `<li><span>${WZ[k]} <small>${range(k)}</small></span><b>${long(pick.hr.z[k])}</b><em aria-hidden="true"><i style="--f: ${r1(pick.hr.z[k] / most * 100) / 100}"></i></em></li>`).join('')}</ul>
        ${wHint(`${Z ? '分段用你手錶裡的設定。' : ''}${pick.hr.max ? '' : '這次的最高心率可能是手錶誤判，沒有列出來。'}`)}</div></section>`;
  };
  const trWatch = () => {
    const now = today(), ids = Object.keys(WK).filter((id) => metricDef(id)?.on), days = [...new Set([...Object.keys(state.metricVals).filter((k) => ids.includes(k.split('|')[1])).map((k) => k.split('|')[0]), ...Object.keys(state.watch), ...state.workouts.filter((w) => w.hr).map((w) => w.date)])].filter((d) => d <= now).sort();
    if (!days.length) return trEmpty('還沒有手錶資料', '匯入 Garmin 的資料，這裡就會畫出睡眠、步數和心率。也可以在「每日指標」自己填。', '<button class="btn" type="button" data-garmin>匯入 Garmin 資料</button>');
    const n = tr.watch, off = tr.off.watch; let groups = [];
    if (n === 28) groups = Array.from({ length: 28 }, (_, i) => [dayAdd(now, -(off * 28 + 27 - i))]);
    else { const last = dayAdd(monOf(now), -84 * off); for (let m = n ? dayAdd(last, -77) : monOf(days[0]); m <= last; m = dayAdd(m, 7)) groups.push(Array.from({ length: 7 }, (_, i) => dayAdd(m, i)).filter((d) => d <= now)); }
    const S = { groups, ds: groups.flat(), week: n !== 28, labels: groups.map((l) => (l[0] === now ? '今天' : mdOf(l[0]))) }, from = !n && days[0] > S.ds[0] ? days[0] : S.ds[0];
    const cards = [wSleep, wStages, wWeekday, wHard, wSteps, wActive, wRest, wHeart].map((f) => f(S)).join('');
    const mine = Object.entries(state.metricVals).filter(([, o]) => o.g).map(([k]) => k.split('|')[0]).sort(), old = mine.length && !Object.keys(state.watch).length;
    const more = `<div class="wmore"><p>${old ? '再匯入一次 Garmin 資料，會多出睡眠階段、運動強度和心率。' : mine.length ? `Garmin 資料匯入到 ${mdOf(mine.at(-1))}。` : '有 Garmin 手錶的話，可以一次匯入。'}</p><button class="btn btn--tonal" type="button" data-garmin>${old ? '再匯入一次' : mine.length ? '匯入新的資料' : '匯入 Garmin 資料'}</button></div>`;
    return trRange(`${mdOf(from)}～${mdOf(S.ds.at(-1))}`, n && days[0] < S.ds[0], trSwitch('watch', [[28, '4 週'], [12, '12 週'], [0, '全部']])) + (old ? more : '') + wNight() + (cards || statCard('這段時間', '沒有手錶資料', '按上面的箭頭，看別段時間。')) + (old ? '' : more);
  };

  /* 習慣：最近 4 週（星期一開始）或一整個月，哪幾天有記。運動包含練完的課表和手動記的運動 */
  const TR_KINDS = { eat: ['飲食', () => state.logs], kg: ['體重', () => state.weights], move: ['運動', () => [...state.sessions, ...state.workouts]] };
  const trHabit = () => {
    const T = parse(today()), off = tr.off.habit, month = !tr.hab, mon = (T.getDay() + 6) % 7, first = month ? new Date(T.getFullYear(), T.getMonth() - off, 1) : parse(agoIso(mon + 21 + off * 28));
    const days = Object.fromEntries(Object.entries(TR_KINDS).map(([id, [, get]]) => [id, new Set(get().map((x) => x.date))])), on = days[tr.kind], word = TR_KINDS[tr.kind][0];
    const from = (d, n) => Array.from({ length: n }, (_, i) => iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() + i))), sizeOf = (d) => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    const all = from(first, month ? sizeOf(first) : 28), past = all.filter((s) => s <= today()), upto = past.length, same = upto < all.length ? '同期' : '';
    const pf = month ? new Date(first.getFullYear(), first.getMonth() - 1, 1) : new Date(first.getFullYear(), first.getMonth(), first.getDate() - 28), before = from(pf, month ? (same ? Math.min(upto, sizeOf(pf)) : sizeOf(pf)) : upto), prevName = month ? `${pf.getMonth() + 1} 月` : '前 4 週';
    const count = (set, l) => l.filter((s) => set.has(s)).length, far = oldest(Object.values(days).flatMap((s) => [...s]));
    let run = 0, best = 0; past.forEach((s) => { run = on.has(s) ? run + 1 : 0; best = Math.max(best, run); });
    const cells = all.map((s, i) => { const d = parse(s).getDate(), lab = !month && (!i || d === 1) ? mdOf(s) : d, has = on.has(s); return s > today() ? `<li class="is-next"><span>${lab}</span></li>` : `<li class="${has ? 'is-on' : ''} ${s === today() ? 'is-now' : ''}"><button type="button" data-tr-open="${s}" aria-label="${longDate(s)}，${has ? `有記${word}` : `沒記${word}，點了可以補記`}">${lab}</button></li>`; });
    const name = month ? (off ? `${first.getMonth() + 1} 月` : '這個月') : off ? '這 4 週' : '最近 4 週';
    return trRange(month ? `${first.getFullYear()} 年 ${first.getMonth() + 1} 月` : `${mdOf(all[0])}～${mdOf(past.at(-1))}`, far > daysAgo(all[0]), trSwitch('hab', [[28, '4 週'], [0, '月']])) + `<section class="stat"><div class="chips tpickers">${Object.entries(TR_KINDS).map(([id, [t]]) => `<button class="chip" type="button" data-tr-set="kind|${id}" aria-pressed="${id === tr.kind}">${t}</button>`).join('')}</div>
        <p class="stat__big">記了 ${count(on, past)}<small> 天</small></p><p class="stat__sub">${off ? (month ? '這個月' : '這 4 週') : `${name}到今天`} ${upto} 天${best > 1 ? `，最長連續 ${best} 天` : ''}</p>
        <ol class="tcal">${'一二三四五六日'.split('').map((d) => `<li class="tcal__wd" aria-hidden="true">${d}</li>`).join('')}${'<li aria-hidden="true"></li>'.repeat((first.getDay() + 6) % 7)}${cells.join('')}</ol>${trKey([['k-bar k-round', '有記'], ['k-off k-round', '沒記，點了可以補記']])}</section>
      <h2 class="list-head">${name}</h2><ul class="tweeks tweeks--2">${Object.entries(TR_KINDS).map(([id, [t]]) => { const c = count(days[id], past), p = count(days[id], before), d = c - p; return `<li><span>${t}<small>${!p ? `${prevName}${same}沒有記` : d ? `比${month ? ' ' : ''}${prevName}${same}${d > 0 ? '多' : '少'} ${Math.abs(d)} 天` : `和${month ? ' ' : ''}${prevName}${same}一樣`}</small></span><b>${c} 天</b></li>`; }).join('')}</ul>
      <p class="list-note tnote">運動包含練完的課表和自己記的運動。</p>`;
  };
  const trendsClick = (d) => {
    const again = (sel) => { render(); ($(`${sel}:not(:disabled)`) || $('[name="trtab"]:checked'))?.focus({ preventScroll: true }); };
    const diary = (date) => { ui.diaryDate = date; ui.calMonth = date.slice(0, 7); location.hash = '#diary'; };
    if (d.trOff) { tr.off[trTab()] = Math.max(0, tr.off[trTab()] + Number(d.trOff)); tr.pick = tr.cat = null; again(`[data-tr-off="${d.trOff}"]`); }
    if (d.trSet) { const [key, v] = d.trSet.split('|'); tr[key] = key === 'kind' || key === 'hrk' ? v : Number(v); if (key === 'hrk') tr.hrw = null; if (['food', 'kg', 'watch', 'hab'].includes(key)) tr.off[trTab()] = 0; again(`[data-tr-set="${d.trSet}"]`); }
    if (d.trNight) { tr.night = d.trNight; again(`[data-night-go="${d.nightGo}"]`); }
    if (d.trPick) { tr.pick = d.trPick; again(`[data-tr-pick="${d.trPick}"]`); }
    if (d.trWeek) { tr.off.food = tr.off.food * 4 + 3 - Number(d.trWeek); tr.food = 7; tr.pick = null; again('[data-tr-set="food|7"]'); }
    if (d.trCat) { const open = $(`[data-tr-cat="${d.trCat}"]`)?.getAttribute('aria-expanded') === 'true'; tr.cat = open ? '' : d.trCat; again(`[data-tr-cat="${d.trCat}"]`); }
    if (d.trOk) { const ok = !state.okDays[d.trOk]; if (ok) state.okDays[d.trOk] = true; else delete state.okDays[d.trOk]; save(); tr.pick = d.trOk; again(`[data-tr-ok="${d.trOk}"]`); snack(`${mdOf(d.trOk)} ${ok ? '會算進平均' : '不算進平均'}`, false); }
    if (d.trDay) diary(d.trDay);
    if (d.trOpen) { if (tr.kind === 'eat') diary(d.trOpen); else if (tr.kind === 'kg') weightSheet(d.trOpen); else workoutSheet(d.trOpen); }
  };

  /* 課表：清單、順序、編輯 */
  const routineSection = () => `<div class="head-row"><h2 class="list-head">我的課表</h2>${state.routines.length > 1 ? '<button class="btn btn--text" type="button" data-routine-order>調整順序</button>' : ''}</div>
      <p class="list-note">照順序輪流。哪天沒練，下次就接著練同一張。</p>
      <ul class="list">${state.routines.map((r) => `<li><button class="tile" type="button" data-routine-edit="${r.id}"><span class="tile__lead">${esc(r.name.slice(0, 1))}</span>
          <span class="tile__txt"><span class="tile__title">${routineTitle(r)}${r === nextRoutine() ? ' <span class="badge">下次練</span>' : ''}</span><span class="tile__sub">${r.items.length} 個動作，${routineSets(r)} 組${routineLast(r)}</span></span><span class="tile__trail">${icon('right')}</span></button></li>`).join('')}
        <li><button class="tile" type="button" ${state.routines.length ? 'data-routine-new' : 'data-routine-setup'}><span class="tile__lead">${icon('add', 22)}</span><span class="tile__txt"><span class="tile__title">${state.routines.length ? '新增課表' : '建立訓練課表'}</span><span class="tile__sub">${state.routines.length ? '張數不限，會排在最後一張後面' : '用三分化範本，或自己建'}</span></span><span></span></button></li></ul>`;
  const setupSheet = () => openSheet(`<h2 id="sheet-title">建立訓練課表</h2><p class="sheet__sub">課表會照順序輪流，不綁星期幾。之後都可以在「個人」修改。</p><ul class="list">
      <li><button class="tile" type="button" data-routine-template><span class="tile__lead">三</span><span class="tile__txt"><span class="tile__title">推／拉／腿</span><span class="tile__sub">三分化範本，每張 5～6 個動作，可以改</span></span><span class="tile__trail">${icon('right')}</span></button></li>
      <li><button class="tile" type="button" data-routine-new><span class="tile__lead">${icon('add', 22)}</span><span class="tile__txt"><span class="tile__title">自己建</span><span class="tile__sub">從一張空白課表開始</span></span><span class="tile__trail">${icon('right')}</span></button></li></ul>`, true);
  const orderSheet = () => openSheet(`<h2 id="sheet-title">調整順序</h2><p class="sheet__sub">練完一張就輪到下一張，最後一張練完回到第一張。</p>
      <ul class="mlist">${state.routines.map((r, i) => `<li><span class="mlist__on"><b>${esc(r.name)}</b></span><button class="icon-btn" type="button" data-routine-move="${i}|-1" aria-label="${esc(r.name)}往前移" ${i ? '' : 'disabled'}>${icon('up')}</button><button class="icon-btn" type="button" data-routine-move="${i}|1" aria-label="${esc(r.name)}往後移" ${i < state.routines.length - 1 ? '' : 'disabled'}>${icon('down')}</button></li>`).join('')}</ul>
      <div class="sheet__actions"><button class="btn" type="button" data-sheet-close>完成</button></div>`, true);
  // 編輯中的內容放在 ui.rt，按儲存才寫進資料。open 是展開的那一行，一次只開一個
  const routineEditor = (id) => {
    const r = id && routineById(id);
    ui.rt = r ? { id, name: r.name, open: -1, items: r.items.map((i) => ({ ...i, name: moveName(i.m), kg0: i.kg ?? null })) } : { id: null, name: '', open: -1, items: [] };
    ui.rt0 = routineDraft();
    openSheet(routineEditorHtml(), !!r);
  };
  // 複製成新課表：帶同樣的動作、組數和現在的重量，按儲存才會新增
  const copyRoutine = () => {
    const P = ui.rt, base = (P.name || '課表').slice(0, 9).trim(), used = new Set(state.routines.map((r) => r.name));
    let n = 2; while (used.has(`${base} ${n}`)) n += 1;
    const items = P.items.map((it) => { const last = usesLast(it) ? lastTop(it) : null, kg = last ?? it.kg ?? null; return { ...it, kg, kg0: kg, ...(kg != null ? { fix: true } : {}) }; });
    ui.rt = { id: null, from: P.name, name: `${base} ${n}`, open: -1, items };
    ui.rt0 = ''; // 還沒儲存，點外面關掉會先問
    openSheet(routineEditorHtml(), true); sheet.scrollTop = 0;
  };
  // 練過的動作會帶入上次的重量，除非這裡改過；行上就寫實際會用的那個
  const lastTop = (it) => { const m = state.moves.find((x) => x.name === it.name)?.id ?? it.m; return m && moveMode(m) !== 'min' ? scoped(m, ui.rt.id)[0]?.sets[0]?.kg ?? null : null; };
  const usesLast = (it) => lastTop(it) != null && !it.fix && (it.kg ?? null) === (it.kg0 ?? null);
  const rowText = (it) => {
    const k = itemMode(it), kg = usesLast(it) && (!k || lastTop(it)) ? `，上次 ${kgText(lastTop(it))}` : it.kg == null ? (k ? '' : '，重量之後填') : k && !it.kg ? '' : `，${k ? '加重 ' : ''}${kgText(it.kg)}`;
    return `${esc(it.sets || '？')} 組，${esc(normReps(it.reps, k) || it.reps || '？')} ${MODES[k].unit}${k === 'min' ? '' : kg}`;
  };
  const routineEditorHtml = () => {
    const P = ui.rt, n = P.items.length;
    const cell = (label, name, v, attrs) => `<label class="pcell pcell--plain"><span>${label}</span><input name="${name}" value="${esc(v ?? '')}" autocomplete="off" ${attrs}></label>`;
    const body = (it, i) => { const k = itemMode(it); return `<div class="erow__body"><div class="pslot__grid">${cell('組數', `sets.${i}`, it.sets, 'type="number" inputmode="numeric"')}${cell(MODES[k].what, `reps.${i}`, it.reps, `type="text" maxlength="9" placeholder="${k ? MODES[k].reps : '8～10'}"`)}${k === 'min' ? '' : cell(k ? '加重 kg' : '重量 kg', `kg.${i}`, it.kg, `type="number" step="any" inputmode="decimal" placeholder="${k ? '可不填' : '之後填'}"`)}</div>${usesLast(it) && (!k || lastTop(it)) ? `<p class="erow__note">上次練 ${kgText(lastTop(it))}。重量不改，下次就沿用上次的。</p>` : ''}
          <div class="ex__acts"><button class="btn btn--text" type="button" data-rt-swap="${i}">換動作</button><button class="btn btn--text" type="button" data-rt-move="${i}|-1" ${i ? '' : 'disabled'}>往前移</button><button class="btn btn--text" type="button" data-rt-move="${i}|1" ${i < n - 1 ? '' : 'disabled'}>往後移</button><button class="btn btn--text" type="button" data-rt-del="${i}" aria-label="刪除${esc(it.name)}">刪除</button></div></div>`; };
    return `<form data-routine novalidate><h2 id="sheet-title">${P.id ? '編輯課表' : '新增課表'}</h2>
      <label class="field"><span>名稱 *</span><input name="name" type="text" autocomplete="off" maxlength="12" enterkeyhint="done" value="${esc(P.name)}" placeholder="例如：拉、胸背"></label>
      ${n ? `<p class="erow__sum">${P.from ? `從「${esc(P.from)}」複製，` : ''}${n} 個動作，${P.items.reduce((t, x) => t + (Number(x.sets) || 0), 0)} 組。${P.from ? '改名稱、組數和重量，再按儲存。' : '點一行可以修改。'}</p>
      <ol class="erows">${P.items.map((it, i) => { const open = i === P.open; return `<li class="erow ${open ? 'is-open' : ''}"><button class="erow__head" type="button" data-rt-open="${i}" aria-expanded="${open}"><span class="erow__n">${i + 1}</span><span class="erow__txt"><span class="irow__name">${esc(it.name)}</span><span class="erow__sub">${rowText(it)}</span></span>${icon(open ? 'up' : 'down', 20)}</button>${open ? body(it, i) : ''}</li>`; }).join('')}</ol>` : '<p class="erow__sum">還沒有動作，按「加動作」從清單選。</p>'}
      <p class="form-help" aria-live="polite" data-help></p>
      ${P.id ? `<button class="btn btn--text sheet__copy" type="button" data-routine-copy>${icon('add', 20)}複製成新課表</button><button class="btn btn--text sheet__del" type="button" data-routine-del="${P.id}">${icon('trash', 20)}刪除這張課表</button>` : ''}
      <div class="sheet__actions sheet__actions--split"><button class="btn btn--tonal" type="button" data-rt-add>${icon('add')}加動作</button><button class="btn" type="submit">儲存</button></div></form>`;
  };
  const itemMode = (it) => modeOfName(it.name, it.k);
  const syncRoutine = (form) => {
    ui.rt.name = form.name.value.trim();
    const i = ui.rt.open, it = ui.rt.items[i]; // 只有展開的那一行有欄位
    if (!it || !form[`sets.${i}`]) return;
    const kg = parseFloat(form[`kg.${i}`]?.value);
    Object.assign(it, { sets: form[`sets.${i}`].value, reps: form[`reps.${i}`].value.trim(), kg: Number.isFinite(kg) ? kg : null });
  };
  // 比對用：編輯中的內容有沒有和打開時不一樣
  const routineDraft = () => JSON.stringify([ui.rt.name, ui.rt.items.map((i) => [i.name, String(i.sets), i.reps, i.kg ?? null])]);
  // 選動作的清單，課表（可選好幾個）和訓練中（選一個）共用。ui.pick：{ for, g 部位, e 器材, k 自己打的動作怎麼記 }
  const pickState = (nm) => (ui.pick.for === 'train' ? (state.training.items.some((i) => moveName(i.m) === nm) ? 'old' : '') : ui.rtNew.has(nm) ? 'new' : ui.rt.items.some((i) => i.name === nm) ? 'old' : '');
  const pickBar = (label, key, opts) => `<div class="pickbar pickbar--${key}" role="group" aria-label="${label}"><span class="pickbar__t">${label}</span>${opts.map(([v, t]) => `<button class="chip" type="button" data-pick-${key}="${v}" aria-pressed="${String(ui.pick[key]) === String(v)}">${t}</button>`).join('')}</div>`;
  const moveWords = (q) => MOVE_WORDS.reduce((a, [from, to]) => a.replace(from, to), q);
  // 按「加入」時：打的是清單裡的動作（或它的別名）就用那個；像「啞鈴 胸」這種條件不拿來當名稱
  const typedMove = (form) => {
    const q = form.rtq.value.trim(), known = (n) => state.moves.some((m) => m.name === n) || CATALOG.has(n);
    const name = known(q) ? q : known(moveWords(q)) ? moveWords(q) : q;
    const say = (msg) => { form.querySelector('[data-help]').textContent = msg; form.rtq.focus(); return null; };
    if (!name) return say('請先打動作名稱，或點下面的動作。');
    if (!known(name) && /\s/.test(name) && form.querySelector('[data-pick-move]')) return say('請點下面的動作加入。');
    return name;
  };
  const PICK_MAX = 80; // 搜尋一次最多列幾個
  const pickChips = (q = '') => {
    const P = ui.pick, mine = state.moves.map((m) => m.name), info = (n) => CATALOG.get(n), known = [...CATALOG.keys()].filter((n) => !mine.includes(n));
    const added = P.for === 'train' ? [] : [...ui.rtNew].filter((n) => !mine.includes(n) && !info(n));
    const block = ([g, l]) => (l.length ? `<h3 class="sheet__h3">${g}</h3><div class="chips">${l.map((n) => { const p = pickState(n); return `<button class="chip" type="button" data-pick-move="${esc(n)}" aria-pressed="${!!p}" ${p === 'old' ? 'disabled' : ''}>${p ? icon('check') : ''}${esc(n)}</button>`; }).join('')}</div>` : '');
    if (q) { // 有打字就搜尋全部：每個詞都要符合，名稱、部位、肌群、器材、英文都算
      const words = moveWords(q).toLowerCase().split(/\s+/).filter(Boolean), all = words.join('');
      const hit = (n) => words.every((w) => (info(n)?.find ?? n.toLowerCase()).includes(w)) || (n.length > 1 && (!info(n) || info(n).c) && all.includes(n.toLowerCase()));
      const score = (n) => (n === all ? 0 : words.every((w) => n.toLowerCase().includes(w)) ? 1 : 2);
      const sort = (l) => l.filter(hit).sort((a, b) => score(a) - score(b));
      const more = sort(known.filter((n) => !info(n).c)), over = more.length - PICK_MAX;
      return [['之前用過', sort([...added, ...mine])], ['常見動作', sort(known.filter((n) => info(n).c))], ['更多動作', more.slice(0, PICK_MAX)]].map(block).join('')
        + (over > 0 ? `<p class="list-note list-note--flush">還有 ${over} 個，多打幾個字會更準，例如「啞鈴 胸」。</p>` : '')
        + (mine.includes(q) || info(q) ? '' : `<h3 class="sheet__h3">新增「${esc(q)}」，要記什麼？</h3><fieldset class="seg" aria-label="要記什麼">${[['', '重量和次數'], ['sec', '秒數'], ['min', '分鐘']].map(([v, t]) => `<label><input type="radio" name="rtk" value="${v}" ${P.k === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}</fieldset>`);
    }
    const on = P.g || P.e !== '', fit = (n) => (!P.g || info(n)?.g === P.g) && (P.e === '' || info(n)?.e === Number(P.e));
    const list = known.filter(fit), more = on ? list.filter((n) => !info(n).c) : [];
    // 選了部位就照肌群分，只選器材就照部位分
    const key = P.g && !['有氧', '間歇'].includes(P.g) ? 'mu' : 'g', heads = [...new Set(more.map((n) => info(n)[key]))];
    const common = GROUPS.map((g) => [on ? `常見${P.g ? '動作' : `的${g}`}` : g, list.filter((n) => info(n).c && info(n).g === g)]);
    const body = [['之前用過', [...added, ...mine].filter(fit)], ...common, ...heads.map((h) => [heads.length === 1 ? '更多動作' : ['爆發', '伸展'].includes(P.g) ? h : `更多${h}`, more.filter((n) => info(n)[key] === h)])].map(block).join('');
    return `${pickBar('部位', 'g', [['', '全部'], ...GROUPS.map((g) => [g, g])])}${pickBar('器材', 'e', [['', '全部'], ...EQUIP.map((t, i) => [i, t])])}
      <p class="list-note list-note--flush">${on ? (list.length + mine.filter(fit).length ? `共 ${list.length + mine.filter(fit).length} 個動作` : '這個部位沒有這種器材的動作，換一個條件看看，或自己打名稱。') : `這裡先列常見的。選部位、器材，或直接搜尋，可以找到全部 ${CATALOG.size} 個動作。`}</p>${body}`;
  };
  const pickInput = (ok) => `<div class="slot-add"><label class="field"><span>找動作，或自己打</span><input name="rtq" type="text" autocomplete="off" maxlength="20" enterkeyhint="done" placeholder="例如：啞鈴 胸"></label><button class="btn btn--tonal" type="submit">${ok}</button></div>
      <p class="form-help" aria-live="polite" data-help></p>
      <div id="rt-chips">${pickChips()}</div>`;
  const pickCount = () => (ui.rtNew.size ? `已加 ${ui.rtNew.size} 個` : '還沒加');
  const openMovePick = (g = '') => {
    ui.rtNew = new Set(); ui.pick = { for: 'routine', g, e: '', k: '' };
    $('#sheet-body').innerHTML = `<form data-rt-pick-form novalidate><h2 id="sheet-title" tabindex="-1">加動作</h2><p class="sheet__sub">點一下就加入，再點一次取消。組數和重量等一下再改。</p>
      ${pickInput('加入')}
      <div class="sheet__actions sheet__actions--split"><span class="pick-count" aria-live="polite" id="rt-count">${pickCount()}</span><button class="btn" type="button" data-rt-pick-done>完成</button></div></form>`;
    sheet.scrollTop = 0; $('#sheet-title').focus();
  };
  // 把課表裡的一個動作換掉。點清單的是不同動作，帶入它自己的組數和重量；
  // 自己打的可能只是改名稱，所以留著原本的數字，儲存時再問
  const openRoutineSwap = (i) => {
    const it = ui.rt.items[i];
    ui.rtNew = new Set(); ui.pick = { for: 'routine', swap: i, g: CATALOG.get(it.name)?.g ?? '', e: '', k: itemMode(it) };
    $('#sheet-body').innerHTML = `<form data-rt-pick-form novalidate><h2 id="sheet-title" tabindex="-1">把「${esc(it.name)}」換成</h2><p class="sheet__sub">點一個動作。只想改名稱，就在下面打新的名稱。</p>
      ${pickInput('確定')}
      <div class="sheet__actions"><button class="btn btn--text" type="button" data-rt-pick-done>取消</button></div></form>`;
    sheet.scrollTop = 0; $('#sheet-title').focus();
  };
  const swapRoutineMove = (name, typed) => {
    const i = ui.pick.swap, old = ui.rt.items[i], keep = typed && !state.moves.some((m) => m.name === name), k = typed ? ui.pick.k : '';
    const d = defaultsFor(name, k), same = modeOfName(name, k) === itemMode(old);
    ui.rt.items[i] = keep && same ? { ...old, name, k } : { name, k, sets: same ? old.sets : d.sets, reps: same ? old.reps : d.reps, kg: d.kg, kg0: d.kg };
    closeMovePick();
  };
  const closeMovePick = () => {
    const at = ui.pick.swap;
    if (at != null) { redrawRoutine(`[data-rt-swap="${at}"]`); sheet.querySelectorAll('.erow')[at]?.scrollIntoView({ block: 'center' }); return; }
    const first = ui.rt.items.findIndex((i) => ui.rtNew.has(i.name));
    redrawRoutine('[data-rt-add]');
    if (first >= 0) sheet.querySelectorAll('.erow')[first]?.scrollIntoView({ block: 'center' });
  };
  // 帶入這個動作在別張課表或範本裡的組數和次數，沒有就用這種記法的預設
  const defaultsFor = (name, k = '') => {
    const m = state.moves.find((x) => x.name === name)?.id, used = m && state.routines.flatMap((r) => r.items).find((i) => i.m === m), tpl = TEMPLATE.flatMap((r) => r.items).find(([n]) => n === name), base = MODES[modeOfName(name, k)];
    return { sets: used?.sets ?? tpl?.[1] ?? base.sets, reps: used?.reps ?? tpl?.[2] ?? base.reps, kg: used?.kg ?? null };
  };
  const addPicked = (name, k = '') => {
    const d = defaultsFor(name, k);
    ui.rt.items.push({ name, k, ...d, kg0: d.kg });
    ui.rtNew.add(name);
  };
  const dropPicked = (name) => {
    ui.rt.items = ui.rt.items.filter((i) => i.name !== name); ui.rtNew.delete(name);
  };
  const redrawPick = (q) => { $('#rt-chips').innerHTML = pickChips(q); if ($('#rt-count')) $('#rt-count').textContent = pickCount(); };
  const redrawRoutine = (focus) => { const y = sheet.scrollTop; $('#sheet-body').innerHTML = routineEditorHtml(); sheet.scrollTop = y; sheet.querySelector(focus)?.focus(); };
  // 8-10、8~10、8 到 10 都整理成 8～10；秒、分照動作的記法
  const normReps = (s, k = '') => { const m = String(s).replace(k === 'sec' ? /\s*秒$/ : k === 'min' ? /\s*分鐘?$/ : /$^/, '').match(/^(\d{1,3})(?:\s*(?:[-–—~～]|到|至|\s)\s*(\d{1,3}))?\s*下?$/); if (!m || !+m[1] || (m[2] && +m[2] < +m[1])) return null; return m[2] && m[2] !== m[1] ? `${+m[1]}～${+m[2]}` : String(+m[1]); };
  const saveRoutine = async (form) => {
    syncRoutine(form);
    const P = ui.rt, say = (msg) => { sheet.querySelector('[data-help]').textContent = msg; };
    // 有問題的那一行先展開，才看得到要改哪一格
    const bad = (n, msg, i = P.open) => {
      const q = `form[data-routine] [name="${n}"]`;
      if (i !== P.open) { P.open = i; redrawRoutine(q); }
      const el = sheet.querySelector(q);
      el.setAttribute('aria-invalid', ''); say(msg); el.focus();
    };
    if (!P.name) return bad('name', '請填課表名稱，例如「拉」。');
    if (state.routines.some((r) => r.id !== P.id && r.name === P.name)) return bad('name', '已經有同名的課表，請換一個名稱。');
    if (!P.items.length) { say('請先加一個動作。'); sheet.querySelector('[data-rt-add]').focus(); return; }
    const items = [];
    for (const [i, it] of P.items.entries()) {
      const sets = Number(it.sets), mode = itemMode(it), reps = normReps(it.reps, mode);
      if (!(Number.isInteger(sets) && sets >= 1 && sets <= MAX_SETS)) return bad(`sets.${i}`, `組數請填 1 到 ${MAX_SETS}。`, i);
      if (!reps) return bad(`reps.${i}`, mode ? `${MODES[mode].what}請填數字，例如 ${MODES[mode].reps}。` : '次數請填數字，例如 10 或 8～10。', i);
      if (it.kg != null && !goodKg(it.kg)) return bad(`kg.${i}`, '重量請填 0 到 999 kg，可以留空。', i);
      items.push({ it, sets, reps, kg: it.kg == null ? null : tidyKg(it.kg) });
    }
    // 改了名稱又有紀錄：問是改名還是換動作，免得兩個動作的重量混在一起
    const out = [], rename = [];
    for (const { it, sets, reps, kg } of items) {
      const known = state.moves.find((m) => m.name === it.name);
      let m = known?.id;
      if (!m && it.m && historyOf(it.m).length && modeOfName(it.name, it.k) === moveMode(it.m)) {
        const same = await ask(`「${esc(moveName(it.m))}」改成「${esc(it.name)}」`, '如果只是改名稱，過去的重量紀錄會跟著走；如果是不同的動作，會分開記錄。', '只是改名稱', '', '不同的動作');
        if (same) { m = it.m; rename.push([m, it.name]); }
      }
      out.push({ m, name: it.name, k: it.k, sets, reps, kg, fix: kg != null && kg !== it.kg0 && !!m && historyOf(m).length > 0 || (it.fix && kg === it.kg0) });
    }
    // 改名後動作庫找不到，先記住原本練哪裡
    rename.forEach(([m, nm]) => { const x = state.moves.find((y) => y.id === m), p = muscleOf(m); x.name = nm; if (p) x.p = p; });
    const list = out.map(({ m, name, k, fix, ...x }) => ({ m: m ?? moveId(name, k), ...x, ...(fix ? { fix: true } : {}) }));
    if (P.id) { const r = routineById(P.id); Object.assign(r, { name: P.name, items: list }); delete r.demo; }
    else state.routines.push({ id: 'rt-' + uid(), name: P.name, items: list });
    pruneMoves(); save(); closeSheet(); render();
    snack(`「${P.name}」已儲存${state.training && state.training.rid === P.id ? '，正在練的這次不受影響' : ''}`, false);
  };

  const trainClick = async (d, t) => {
    const T = state.training, two = (s) => s.split('|').map(Number);
    if (d.sheetClose !== undefined) closeSheet();
    if (d.routineSetup !== undefined) setupSheet();
    if (d.routineTemplate !== undefined) {
      TEMPLATE.forEach((r) => state.routines.push({ id: 'rt-' + uid(), name: r.name, demo: true, items: r.items.map(([n, sets, reps]) => ({ m: moveId(n), sets, reps, kg: null })) }));
      state.nextRid = state.routines[0].id;
      save(); closeSheet(); render(); snack('已建立推、拉、腿三張課表，可以在「個人」的「日程與課表」修改', false);
    }
    if (d.routineNew !== undefined) routineEditor(null);
    if (d.routineEdit) routineEditor(d.routineEdit);
    if (d.routineCopy !== undefined) { syncRoutine(t.closest('form')); copyRoutine(); }
    if (d.routineOrder !== undefined) orderSheet();
    if (d.routineMove) {
      const [i, by] = two(d.routineMove), a = state.routines;
      state.nextRid = nextRoutine().id;
      [a[i], a[i + by]] = [a[i + by], a[i]];
      save(); render(); orderSheet();
      sheet.querySelector(`[data-routine-move="${i + by}|${by}"]:not(:disabled), [data-routine-move="${i + by}|${-by}"]`)?.focus();
    }
    if (d.routineDel) {
      const r = routineById(d.routineDel);
      if (await ask('刪除課表', `刪除「${esc(r.name)}」不會影響已經練過的重量紀錄。`, '刪除')) {
        if (nextRoutine() === r) state.nextRid = afterRoutine(r.id);
        state.routines = state.routines.filter((x) => x !== r);
        pruneMoves(); save(); closeSheet(); render(); snack(`已刪除「${r.name}」`, false);
      }
    }
    if (d.rtOpen || d.rtSwap || d.rtMove || d.rtDel || d.rtAdd !== undefined) {
      syncRoutine(t.closest('form'));
      const P = ui.rt, a = P.items;
      if (d.rtOpen) { const i = Number(d.rtOpen); P.open = P.open === i ? -1 : i; redrawRoutine(`[data-rt-open="${i}"]`); }
      else if (d.rtSwap) openRoutineSwap(Number(d.rtSwap));
      else if (d.rtMove) { const [i, by] = two(d.rtMove); [a[i], a[i + by]] = [a[i + by], a[i]]; P.open = i + by; redrawRoutine(`[data-rt-move="${i + by}|${by}"]:not(:disabled), [data-rt-move="${i + by}|${-by}"]:not(:disabled)`); }
      else if (d.rtDel) { const i = Number(d.rtDel), [gone] = a.splice(i, 1); P.open = -1; redrawRoutine(a.length ? `[data-rt-open="${Math.min(i, a.length - 1)}"]` : '[data-rt-add]'); sheet.querySelector('[data-help]').textContent = `已刪除「${gone.name}」，按儲存才會生效。`; }
      else openMovePick();
    }
    if (d.pickG !== undefined || d.pickE !== undefined) {
      const key = d.pickG !== undefined ? 'g' : 'e', v = d.pickG ?? d.pickE;
      ui.pick[key] = v; redrawPick('');
      sheet.querySelector(`[data-pick-${key}="${v}"]`)?.focus({ preventScroll: true });
    }
    if (d.pickMove && ui.pick.for === 'train') return applyMove(t.closest('form'), moveId(d.pickMove));
    if (d.pickMove && ui.pick.swap != null) return swapRoutineMove(d.pickMove);
    if (d.pickMove) {
      if (ui.rtNew.has(d.pickMove)) dropPicked(d.pickMove); else addPicked(d.pickMove);
      const y = sheet.scrollTop;
      redrawPick(t.closest('form').rtq.value.trim()); sheet.scrollTop = y;
      sheet.querySelector(`[data-pick-move="${CSS.escape(d.pickMove)}"]`)?.focus({ preventScroll: true });
    }
    if (d.rtPickDone !== undefined) closeMovePick();
    if (d.nextMoves !== undefined) { ui.movesOpen = !ui.movesOpen; render(); $('[data-next-moves]')?.focus({ preventScroll: true }); }
    if (d.trainPick !== undefined) pickSheet();
    if (d.muscleInfo !== undefined) muscleInfo();
    if (d.muscle) muscleSheet(d.muscle);
    if (d.muscleAdd) muscleAdd(...d.muscleAdd.split('|'));
    if (d.partOpen !== undefined) openPart(d.partOpen);
    if (d.partNo) setPart(d.partNo, 'no');
    if (d.trainStart) { closeSheet(); startTraining(d.trainStart); }
    if (d.sessionOpen) sessionSheet(d.sessionOpen);
    if (d.sessionEdit) sessionEditor(d.sessionEdit);
    if (d.sessionDel) await deleteSession(d.sessionDel);
    if (d.sessMore !== undefined) { const n = ui.sessMore || SESS_PAGE; ui.sessMore = n + SESS_PAGE; render(); $$('#main .irow--kg')[n]?.focus({ preventScroll: true }); }
    if (d.liftOpen) { if (d.liftFrom) ui.liftRid = d.liftFrom; openLift(d.liftOpen); }
    if (d.liftStat) { ui.liftStat = d.liftStat; render(); $(`[data-lift-stat="${d.liftStat}"]`)?.focus({ preventScroll: true }); }
    if (d.liftInfo) liftInfo(d.liftInfo);
    if (d.bodyInfo !== undefined) bodyInfo();
    trendsClick(d);
    tuneClick(d);
    if (d.liftNew) sessionEditor(null, d.liftNew);
    if (d.liftEdit) { const [sid, m] = d.liftEdit.split('|'); sessionEditor(sid, m); }
    if (d.liftDel !== undefined) await deleteLift();
    if (d.sessAdd || d.sessDel) {
      syncSession(t.closest('form'));
      const y = sheet.scrollTop;
      if (d.sessAdd) { const s = ui.sess.items[d.sessAdd].sets; s.push({ ...(s.at(-1) || { kg: null, reps: null }) }); delete s.at(-1).rir; }
      else { const [i, j] = two(d.sessDel); ui.sess.items[i].sets.splice(j, 1); }
      $('#sheet-body').innerHTML = sessionEditorHtml(); sheet.scrollTop = y;
      sheet.querySelector(`[data-sess-add="${d.sessAdd ?? d.sessDel.split('|')[0]}"]`)?.focus();
    }
    if (d.numStep) {
      const [name, by] = d.numStep.split('|'), inp = t.closest('form')[name];
      inp.value = tidyKg(Math.min(999, Math.max(name === 'reps' ? 1 : 0, (parseFloat(inp.value) || 0) + Number(by))));
      inp.removeAttribute('aria-invalid');
      if (inp.form.dataset.set) { linkRest(inp.form); syncPlates(inp.form, name); }
      if (inp.form.dataset.interval) intervalTotal(inp.form);
    }
    if (!T) return;
    const redraw = (focus) => { save(); render(); $(focus)?.focus({ preventScroll: true }); };
    if (d.exOpen) { const i = Number(d.exOpen); T.open = T.open === i ? -1 : i; redraw(`[data-ex-open="${i}"]`); }
    if (d.setOk) {
      const [i, j] = two(d.setOk), x = T.items[i].sets[j];
      if (!x.done && x.kg == null) { setSheet(i, j); return; } // 第一次練，先填重量
      x.done = !x.done;
      if (x.done) { navigator.vibrate?.(20); openNextMove(i); restAfterSet(i, j); askRirFor(i, j); } else ui.rirAsk = null;
      redraw(T.open === i ? `[data-set-ok="${i}|${j}"]` : T.open >= 0 ? `[data-ex-open="${T.open}"]` : '[data-train-finish]');
    }
    if (d.setEdit) setSheet(...two(d.setEdit));
    if (d.clock) clockAct(d.clock);
    if (d.intervalOpen) intervalSheet(Number(d.intervalOpen));
    if (d.ivSet) { const f = t.closest('form'); [f.work.value, f.pause.value, f.rounds.value] = d.ivSet.split('|'); intervalTotal(f); }
    if (d.restOpen) restSheet(d.restOpen);
    if (d.restSet) { const [m, v] = d.restSet.split('|'); state.moves.find((x) => x.id === m).rest = Number(v); if (!Number(v)) stopRest(); save(); closeSheet(); render(); $(`[data-rest-open="${m}"]`)?.focus({ preventScroll: true }); }
    if (d.exMore) moreSheet(Number(d.exMore));
    if (d.noteMove) moveNoteSheet(d.noteMove);
    if (d.warmOpen) { ui.warmOpen = `${T.start}|${d.warmOpen}`; redraw(`[data-set-ok="${d.warmOpen}|0"]`); }
    if (d.warmAdd || d.warmOne || d.warmAll) {
      const i = Number(d.warmAdd || d.warmOne || d.warmAll), it = T.items[i], l = d.warmOne ? [] : warmPlan(it);
      if (d.warmAdd && l.length > 1) return warmSheet(i, l);
      closeSheet();
      if (d.warmAll) it.sets.unshift(...l); else addWarm(it);
      redraw(`[data-set-edit="${i}|${d.warmAll ? 0 : it.sets.length - workOf(it) - 1}"]`);
    }
    if (d.rir) { const [i, j, v] = d.rir.split('|').map(Number), x = T.items[i]?.sets[j]; if (x) x.rir = v; ui.rirAsk = null; redraw(T.clock ? '[data-clock="skip"]' : '[data-train-finish]'); }
    if (d.setAdd) { const s = T.items[d.setAdd].sets, l = s.at(-1); s.push({ ...(l || { kg: null, reps: 10 }), done: false }); delete s.at(-1).rir; redraw(`[data-set-add="${d.setAdd}"]`); }
    if (d.setDel) {
      const [i, j] = two(d.setDel), it = T.items[i];
      it.sets.splice(j, 1);
      const gone = !workOf(it);
      if (gone) { T.items.splice(i, 1); T.open = -1; stopRest(); }
      save(); closeSheet(); render(); snack(!gone ? '已刪除一組' : `已從今天移除「${moveName(it.m)}」`, false);
    }
    if (d.exSkip) { closeSheet(); const i = Number(d.exSkip), it = T.items[i]; if (it.skip) delete it.skip; else { it.skip = true; openNextMove(i); } redraw(`[data-ex-open="${i}"]`); }
    if (d.moveSwap) movePicker('swap', Number(d.moveSwap));
    if (d.moveAdd !== undefined) movePicker('add');
    if (d.trainSwap !== undefined) swapSheet();
    if (d.trainDrop !== undefined) await dropTraining();
    if (d.trainTo) {
      if (d.trainTo === T.rid) return closeSheet();
      const n = trainCount(T).done;
      if (n && !await ask('換成別張課表？', `已經打勾的 ${n} 組不會記錄。`, '換課表', '', '繼續練')) return;
      closeSheet(); beginTraining(routineById(d.trainTo));
    }
    if (d.trainFinish !== undefined) await finishSheet();
  };
  const trainSubmit = async (form) => {
    const help = form.querySelector('[data-help]');
    if (form.dataset.routine !== undefined) await saveRoutine(form);
    if (form.dataset.rtPickForm !== undefined) {
      const name = typedMove(form);
      if (!name) return;
      if (pickState(name)) { help.textContent = `「${name}」已經在這張課表裡。`; return; }
      if (ui.pick.swap != null) return swapRoutineMove(name, true);
      addPicked(name, ui.pick.k); ui.pick.k = ''; form.rtq.value = ''; redrawPick(''); help.textContent = `已加入「${name}」。`;
    }
    if (form.dataset.tune) {
      const dir = Number(form.dataset.tune), cat = form.cat.value, l = tuneSet(cat, dir);
      if (!l) return;
      tuneApply(l, cat, dir);
      state.tune = { at: today(), dir, cat, set: l.map((x) => ({ p: x.p.id, m: x.m })) };
      save(); closeSheet(); render(); snack(`已改成${tuneWord(state.tune)}`, false);
      return;
    }
    if (form.dataset.part) { if (form.mpart.value) setPart(form.dataset.part, form.mpart.value); else help.textContent = '請先選一個部位。'; return; }
    if (form.dataset.mnote) { const m = state.moves.find((x) => x.id === form.dataset.mnote), v = form.text.value.trim(); if (v) m.note = v; else delete m.note; save(); closeSheet(); render(); }
    if (form.dataset.session !== undefined) saveSession(form);
    if (form.dataset.finish !== undefined) finishTraining(form);
    if (form.dataset.move) {
      const name = typedMove(form);
      if (!name) return;
      applyMove(form, moveId(name, ui.pick.k));
    }
    if (form.dataset.interval) startInterval(form);
    if (form.dataset.set) {
      const [i, j] = form.dataset.set.split('|').map(Number), it = state.training.items[i], x = it.sets[j];
      const k = moveMode(it.m), kg = k && !form.kg?.value ? 0 : parseFloat(form.kg.value), reps = parseFloat(form.reps.value);
      const bad = (inp, msg) => { inp.setAttribute('aria-invalid', ''); help.textContent = msg; inp.focus(); };
      if (!goodKg(Number.isFinite(kg) ? kg : null)) return bad(form.kg, '請填重量，0 到 999 kg。自體重動作填 0。');
      if (!goodReps(reps)) return bad(form.reps, `${MODES[k].what}請填 1 到 999 的整數。`);
      for (const [f, [what, , hi]] of Object.entries(EXTRA)) { if (!form[f]) continue; const v = parseFloat(form[f].value) || 0; if (v < 0 || v > hi) return bad(form[f], `${what}請填 0 到 ${hi}，可以留空。`); if (v) x[f] = tidyKg(v); else delete x[f]; }
      const fresh = !x.done, warm = !!form.warm?.value;
      if (warm && !x.w && workOf(it) === 1) { help.textContent = '至少要留一組正式組，先按「加一組」再改。'; return; }
      Object.assign(x, { kg: tidyKg(kg), reps, done: true });
      if (warm !== !!x.w) { // 熱身排在正式組前面
        it.sets.splice(j, 1);
        if (warm) x.w = true; else delete x.w;
        it.sets.splice(it.sets.filter((y) => y.w).length, 0, x);
      }
      if (form.rest?.checked && !warm) it.sets.forEach((y) => { if (!y.done && !y.w) y.kg = x.kg; });
      openNextMove(i);
      if (form.rir) { if (form.rir.value === '' || warm) delete x.rir; else x.rir = Number(form.rir.value); state.askRir = form.askrir.checked; }
      if (fresh) { restAfterSet(i, it.sets.indexOf(x)); askRirFor(i, it.sets.indexOf(x)); }
      save(); closeSheet(); render();
    }
  };

  /* ---------- pages ---------- */
  const topbar = (html) => { $('#topbar').innerHTML = html; };
  const brandBar = () => topbar(`<div class="brand"><svg class="brand__mark" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12" stroke-width="4" stroke-dasharray="56 76" stroke-linecap="round" transform="rotate(135 16 16)"/></svg></div>
    <h1>FitPlanner</h1>
    <a class="icon-btn" href="#profile" aria-label="設定">${icon('settings')}</a>`);

  // 本週（星期一開始）：飲食、訓練、體重各一句，點了看趨勢。全部都還沒記過就不顯示
  const weekCard = () => {
    if (!state.logs.length && !state.sessions.length && !state.weights.length) return '';
    const T = today(), mon = (parse(T).getDay() + 6) % 7, from = agoIso(mon), days = Array.from({ length: mon }, (_, i) => agoIso(i + 1)), logged = new Set(state.logs.map((l) => l.date));
    const miss = days.filter(missDay).length, full = days.filter((d) => logged.has(d) && !missDay(d)), any = miss || full.length || logged.has(T);
    const low = CATS.map((c) => { const e = full.reduce((a, d) => a + eaten(d)[c.id], 0), g = full.reduce((a, d) => a + (dayTargets(d)[c.id] || 0), 0); return { n: c.short.slice(0, 2), g, p: g ? e / g : 1 }; }).sort((a, b) => a.p - b.p);
    const eat = !any ? ['還沒記', '點這裡記'] : !full.length ? (miss ? ['記滿 0 天', `${miss} 天沒記完`] : ['今天有記', '過完才會算']) : [`記滿 ${full.length} 天`, !low.some((c) => c.g) ? '沒有目標' : low[0].p < 0.995 ? `${low[0].n}最不夠` : '都吃到目標'];
    const inWeek = (a, b) => state.sessions.filter((x) => daysAgo(x.date) >= a && daysAgo(x.date) <= b), now = inWeek(0, mon), prev = inWeek(mon + 1, mon + 7).length;
    const train = now.length ? [`練了 ${now.length} 次`, `共 ${now.reduce((a, x) => a + sessionSets(x), 0)} 組`] : ['還沒練', prev ? `上週 ${prev} 次` : '上週沒練'];
    const [w, p] = weekKgs(2), last = latestWeight(), kg = w == null ? ['還沒量', last ? `上次 ${mdOf(last.date)}` : '點這裡記'] : [p == null ? `${r1(w)} kg` : than(w, p, 'kg'), p == null ? '7 天平均' : `平均 ${r1(w)}`];
    const cell = (ic, name, [big, small], to, say = '') => `<li><${to[0] === '#' ? `a href="${to}"` : `button type="button" ${to}`}><span class="wkc__k">${icon(ic, 18)}${name}</span><b>${big}</b><small>${say ? `<span class="visually-hidden">${say}</span>` : ''}${small}</small></${to[0] === '#' ? 'a' : 'button'}></li>`;
    return `<section class="wkc" aria-labelledby="wkc-h"><p class="wkc__h"><b id="wkc-h">本週</b><span>${mon ? `${mdOf(from)}～今天` : '今天開始'}</span></p><ul>${cell('diary', '飲食', eat, any ? '#trends/food' : `#add/${defaultMeal(T)}/${T}`)}${cell('workout', '訓練', train, '#trends/train')}${cell('scale', '體重', kg, last ? '#trends/weight' : 'data-weight-open', w != null && p != null ? '和前 7 天比，最近 7 天' : '')}</ul>${tuneOf()?.dir ? `<button class="mhint wkc__tune" type="button" data-tune-open><span>份數建議：<b>每天${tuneOf().dir < 0 ? '少' : '多'} 1 份</b></span>${icon('right', 20)}</button>` : ''}</section>`;
  };
  const pageHome = () => {
    brandBar();
    document.title = 'FitPlanner 首頁';
    const T = today(), any = state.logs.some((l) => l.date === T);
    // 訓練卡放圓環下面，不用捲到底才能開始；動作清單和「換一張」在「＋」裡
    return dashboard(T) + `<div class="quick">${trainCard()}</div>` + weekCard() + mealRows(T)
      + (any ? '<p class="hint">點卡片可修改份數，長按可拖到別的餐次</p>' : '') + quickCards(T);
  };

  // 日記的月曆平常只顯示一週。按箭頭換週時記在 ui.calDay，改選別天就回到那天的那一週
  const calDay = () => (ui.calDay && ui.calFor === ui.diaryDate ? ui.calDay : ui.diaryDate);
  const weekOf = (date) => { const a = parse(date); a.setDate(a.getDate() - (a.getDay() + 6) % 7); return Array.from({ length: 7 }, (_, i) => { const d = new Date(a); d.setDate(a.getDate() + i); return d; }); };
  const setCalDay = (date) => { ui.calDay = date > today() ? today() : date; ui.calFor = ui.diaryDate; };
  // 日記的一天總覽：沒有圓環，比首頁矮
  const daySum = (date) => {
    const had = sum(eaten(date)), goal = dailyTotal(date), left = goal - had;
    return `<section class="dsum" ${left < 0 ? 'data-over' : ''} aria-label="${date === today() ? '今日' : longDate(date)}份數總覽">
      <p class="dsum__top"><b>${fmt(had)}</b><span>/ ${fmt(goal)} 份</span><em>${left < 0 ? `超過 ${fmt(-left)} 份` : left ? `還可吃 ${fmt(left)} 份` : '剛好吃完'}</em></p>
      ${sixBars(date)}
      ${state.showKcal ? `<p class="dash__kcal"><span>估算熱量</span><b>約 ${Math.round(dayKcal(date)).toLocaleString('zh-TW')}<small> / ${Math.round(planKcal(planFor(date))).toLocaleString('zh-TW')} kcal</small></b></p>` : ''}
    </section>`;
  };
  const pageDiary = () => {
    topbar(`<span class="tile__lead" aria-hidden="true">${icon('diary', 22)}</span><h1>日記</h1><a class="chip" href="#trends/food">${icon('chart', 18)}<span>趨勢</span></a>`);
    document.title = 'FitPlanner 日記';
    const trainDays = new Set(state.sessions.map((x) => x.date));
    const t0 = today(), sel = ui.diaryDate, full = !!ui.calOpen;
    const cell = (d, mo) => {
      const s = iso(d), had = sum(eaten(s)), goal = dailyTotal(s), has = state.logs.some((l) => l.date === s), met = has && goal && Math.abs(had - goal) <= goal * 0.1;
      return `<td><button class="day ${has && trainDays.has(s) ? 'day--both' : ''} ${mo != null && d.getMonth() !== mo - 1 ? 'is-out' : ''} ${s === t0 ? 'is-today' : ''}" type="button" data-day="${s}" aria-pressed="${s === sel}" ${s > t0 ? 'disabled' : ''} aria-label="${longDate(s)}${has ? (met ? '，達標' : '，有紀錄未達標') : ''}${trainDays.has(s) ? '，有訓練' : ''}">${d.getDate()}${trainDays.has(s) ? '<span class="day__bar" aria-hidden="true"></span>' : ''}${has ? `<span class="day__mark ${met ? 'met' : 'off'}" aria-hidden="true"></span>` : ''}</button></td>`;
    };
    const week = weekOf(calDay());
    const [y, mo] = (full ? ui.calMonth : calDay()).split('-').map(Number);
    const rows = [];
    if (full) {
      const d = weekOf(`${y}-${String(mo).padStart(2, '0')}-01`)[0];
      do { rows.push(Array.from({ length: 7 }, () => { const c = cell(d, mo); d.setDate(d.getDate() + 1); return c; })); } while (d.getMonth() === mo - 1);
    } else rows.push(week.map((d) => cell(d)));
    const nextDisabled = full ? ui.calMonth >= t0.slice(0, 7) : iso(week[6]) >= t0;
    const has = state.logs.some((l) => l.date === sel), unit = full ? '個月' : '一週', step = full ? 'data-month' : 'data-cal-week';
    return `<section class="cal" aria-label="${full ? '月曆' : '這一週'}">
        <div class="cal__head">
          <button class="icon-btn" type="button" ${step}="-1" aria-label="上${unit}">${icon('left')}</button>
          <h2>${y} 年 ${mo} 月</h2>
          <button class="icon-btn" type="button" ${step}="1" aria-label="下${unit}" ${nextDisabled ? 'disabled' : ''}>${icon('right')}</button>
        </div>
        <table><thead><tr>${'一二三四五六日'.split('').map((d) => `<th scope="col">${d}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.join('')}</tr>`).join('')}</tbody></table>
        <button class="btn btn--text cal__more" type="button" data-cal-open aria-expanded="${full}">${full ? '只看一週' : '展開整個月'}${icon(full ? 'up' : 'down', 18)}</button>
      </section>
      ${full ? '<div class="legend"><span><i class="met"></i>總份數在目標 ±10% 內</span><span><i class="off"></i>有紀錄</span><span><i class="bar3"></i>有訓練</span></div>' : ''}
      <div class="day-head"><h2 class="day-title">${sel === t0 ? '今天' : `${shortDate(sel)} 週${WEEKDAYS[parse(sel).getDay()].slice(-1)}`}<button class="day-plan" type="button" data-pick-plan="${sel}" aria-label="這天的日程：${esc(planFor(sel).name)}${state.dayPlan[sel] ? '（單日更換）' : ''}，點一下更換"><span>${esc(planFor(sel).name)}</span>${icon('down', 18)}</button></h2>
        <span class="day-head__tools"><button class="chip" type="button" data-meal-view aria-label="顯示方式：${VIEWS[state.mealView]}，點一下換成${VIEWS[state.mealView === 'list' ? 'cards' : 'list']}">${icon(state.mealView === 'list' ? 'list' : 'grid', 18)}<span>${VIEWS[state.mealView]}</span></button>
        <button class="chip" type="button" data-sort aria-label="排序：${SORTS[state.sort]}，點一下更換">${icon('sort', 18)}<span>順序</span></button></span></div>
      ${dailyTotal(sel) ? daySum(sel) : dashboard(sel)}
      ${state.sessions.filter((x) => x.date === sel).map((x) => `<button class="irow irow--sess" type="button" data-session-open="${x.id}">${icon('workout')}<span class="irow__txt"><span class="irow__name">${esc(x.name)}</span><span class="irow__sub">${sessText(x)}</span></span>${icon('right', 20)}</button>`).join('')}
      ${has ? '' : '<p class="hint">這天沒有紀錄，點餐次可以補記到這一天。</p>'}
      ${mealRows(sel)}
      <div class="quick-gap">${quickCards(sel, true)}</div>
      <div class="day-memo">${memo(`${sel}|day`, sel === t0 ? '今天' : '這天', '寫下這天的狀況：運動、睡眠、外食、身體感覺')}</div>`;
  };

  const pageLibrary = () => {
    topbar(`<span class="tile__lead" aria-hidden="true">${icon('library', 22)}</span><h1>食品庫</h1>
      <button class="icon-btn" type="button" data-new-product aria-label="新增商品">${icon('add')}</button>`);
    document.title = 'FitPlanner 食品庫';
    return `<h2 class="list-head">我的組合餐</h2>
      <p class="list-note">點名稱可以修改或刪除，點「＋」記到今天。</p>
      <ul class="list">${state.recipes.map((rc) => `<li class="split"><button class="tile" type="button" data-edit-recipe="${rc.id}" aria-label="編輯${esc(rc.name)}">
        <span class="tile__lead">${icon('recipe', 22)}</span>
        <span class="tile__txt"><span class="tile__title">${esc(rc.name)}</span><span class="tile__sub">${exText(recipeEx(rc))}</span></span>
        </button><button class="icon-btn" type="button" data-pick="recipe:${rc.id}" aria-label="記錄${esc(rc.name)}">${icon('add-circle')}</button></li>`).join('')}
        <li><button class="tile" type="button" data-new-recipe><span class="tile__lead">${icon('add', 22)}</span><span class="tile__txt"><span class="tile__title">新增組合餐</span><span class="tile__sub">例如自備便當：白飯、雞胸、青菜、油</span></span><span></span></button></li></ul>
      <h2 class="list-head">我的商品</h2>
      <ul class="list">${state.products.map((p) => `<li class="split"><button class="tile" type="button" data-edit-product="${p.id}" aria-label="編輯${esc(p.name)}">
        <span class="tile__lead">${esc(p.name.slice(0, 1))}</span>
        <span class="tile__txt"><span class="tile__title">${esc(p.name)}</span><span class="tile__sub">${productSub(p)}</span></span>
        </button><button class="icon-btn" type="button" data-pick="product:${p.id}" aria-label="記錄${esc(p.name)}">${icon('add-circle')}</button></li>`).join('')}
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

  // 個人：第一層只放入口，設定收進 #profile/plans、body、look、data、about
  const linkTile = (ic, title, sub, href) => `<li><a class="tile" href="${href}"><span class="tile__lead">${icon(ic, 22)}</span><span class="tile__txt"><span class="tile__title">${title}</span><span class="tile__sub">${sub}</span></span><span class="tile__trail">${icon('right')}</span></a></li>`;
  const pageProfile = (part) => {
    const sub = { plans: ['日程與課表', partPlans], body: ['身高與目標', partBody], look: ['外觀與時間', partLook], data: ['資料備份', partData], about: ['關於', partAbout] }[part];
    if (sub) {
      topbar(`<a class="icon-btn" href="#profile" aria-label="返回個人">${icon('back')}</a><h1>${sub[0]}</h1>`);
      document.title = `FitPlanner ${sub[0]}`;
      return sub[1]();
    }
    topbar(`<span class="tile__lead" aria-hidden="true">${icon('person', 22)}</span><h1>個人</h1>`);
    document.title = 'FitPlanner 個人';
    const w = latestWeight();
    return `<h2 class="list-head">常看的</h2>
      <ul class="list">
        ${setTile('scale', '體重', w ? `最近 ${w.kg} kg，${shortDate(w.date)}，共 ${state.weights.length} 筆` : '還沒有紀錄', icon('right'), 'data-weight-open')}
        ${linkTile('clock', '重量紀錄', '每個動作的重量、1RM 和總量', '#lifts')}
        ${linkTile('table', '身體數值', '每週體重變化、BMI、體脂率', '#body')}
        ${linkTile('workout', '肌群狀態', '看哪個部位最久沒練', '#muscles/profile')}
      </ul>
      <h2 class="list-head">設定</h2>
      <ul class="list">
        ${linkTile('event', '日程與課表', '日程範本、每週預設、訓練課表', '#profile/plans')}
        ${linkTile('flag', '身高與目標', '身高、目標體重、喝水、每日指標、熱量', '#profile/body')}
        ${linkTile('settings', '外觀與時間', '主題、強調色、一天從幾點算', '#profile/look')}
        ${linkTile('download', '資料備份', '匯出、還原、匯入體重', '#profile/data')}
        ${linkTile('info', '關於', '代換標準、使用引導', '#profile/about')}
      </ul>`;
  };
  const partPlans = () => {
    const used = (id) => state.week.filter((w) => w === id).length;
    return `<h2 class="list-head">每週預設</h2>
      <div class="wkdays">${[1, 2, 3, 4, 5, 6, 0].map((i) => { const n = planById(state.week[i])?.name ?? state.plans[0].name; return `<button type="button" data-week="${i}" aria-label="${WEEKDAYS[i]}：${esc(n)}，點一下更換"><span>${WEEKDAYS[i].slice(-1)}</span><b>${esc(n.length > 2 ? n.replace(/日$/, '') : n)}</b></button>`; }).join('')}</div>
      <h2 class="list-head">日程範本</h2>
      <ul class="list">${state.plans.map((p) => `<li><button class="tile" type="button" data-edit-plan="${p.id}">
        <span class="tile__lead">${esc(p.name.slice(0, 1))}</span>
        <span class="tile__txt"><span class="tile__title">${planTitle(p)}</span><span class="tile__sub">每日 ${fmt(planTotal(p))} 份</span></span>
        <span class="tile__trail">${used(p.id) ? `每週 ${used(p.id)} 天` : '未排入'}</span></button></li>`).join('')}
        <li><button class="tile" type="button" data-new-plan><span class="tile__lead">${icon('add', 22)}</span><span class="tile__txt"><span class="tile__title">新增日程範本</span><span class="tile__sub">從今天的日程複製一份再改</span></span><span></span></button></li></ul>
      ${routineSection()}`;
  };
  const partBody = () => `<ul class="list">
        ${setTile('ruler', '身高', '算 BMI 用', state.body.height ? `${state.body.height} cm` : '未填', 'data-set-height')}
        ${setTile('flag', '目標體重', '營養師或自己設定的目標', state.body.target ? `${state.body.target} kg` : '未填', 'data-set-target')}
        ${setTile('water', '每日喝水目標', '首頁的喝水進度依這個計算', `${state.waterGoal} ml`, 'data-set-water-goal')}
        ${setTile('watch', '每日指標', activeMetrics().length ? activeMetrics().map((m) => m.name).join('、') : '睡眠、步數等手錶數值，可以自訂', `${activeMetrics().length} 個`, 'data-metrics-manage')}
        ${setTile('info', '顯示估算熱量', '依食物代換表從份數換算，只是約略值', state.showKcal ? '開' : '關', `data-toggle-kcal aria-pressed="${state.showKcal}"`)}
      </ul>`;
  const partLook = () => {
    const theme = document.documentElement.dataset.theme || 'system', accent = currentAccent();
    return `<h2 class="list-head">外觀</h2>
      <fieldset class="segbtn"><legend>主題</legend>
        <input type="radio" name="theme" id="th-system" value="system" ${theme === 'system' ? 'checked' : ''}><label for="th-system">跟隨系統</label>
        <input type="radio" name="theme" id="th-light" value="light" ${theme === 'light' ? 'checked' : ''}><label for="th-light">淺色</label>
        <input type="radio" name="theme" id="th-dark" value="dark" ${theme === 'dark' ? 'checked' : ''}><label for="th-dark">深色</label>
      </fieldset>
      <fieldset class="swatches"><legend>強調色</legend>
        ${ACCENTS.map((a) => `<input type="radio" name="accent" id="ac-${a.id}" value="${a.id}" ${a.id === accent ? 'checked' : ''}><label for="ac-${a.id}" style="--h: ${a.hue}"><span class="swatch" aria-hidden="true"></span>${a.name}</label>`).join('')}
      </fieldset>
      <h2 class="list-head">時間</h2>
      <ul class="list">${setTile('clock', '一天從幾點開始算', '在這之前記的東西算前一天，適合吃宵夜或輪班', state.dayStart ? `凌晨 ${state.dayStart} 點` : '午夜 0 點', 'data-set-day-start')}</ul>`;
  };
  const partData = () => `<p class="list-note">紀錄只存在這個瀏覽器。換手機、清除瀏覽器資料之前，先匯出備份。</p>
      <ul class="list">
        ${setTile('download', '匯出備份', '全部資料存成一個 JSON 檔，含照片', '', 'data-export-json')}
        ${setTile('table', '匯出紀錄表', '每一筆紀錄存成 CSV，可以用 Excel 開，給營養師看', '', 'data-export-csv')}
        ${setTile('watch', '匯入 Garmin 資料', '手錶的步數、動態消耗、睡眠、心率和運動', '', 'data-garmin')}
        <li><label class="tile"><span class="tile__lead">${icon('scale', 22)}</span><span class="tile__txt"><span class="tile__title">匯入體重 CSV</span><span class="tile__sub">體重計 App 匯出的檔案，體脂率也會一起讀</span></span><span></span>
          <input class="visually-hidden" type="file" accept=".csv,.tsv,.txt,text/csv,text/plain,text/comma-separated-values,application/vnd.ms-excel" data-import-weights></label></li>
        <li><label class="tile"><span class="tile__lead">${icon('upload', 22)}</span><span class="tile__txt"><span class="tile__title">從備份還原</span><span class="tile__sub">選之前匯出的 JSON 檔，會取代目前的資料</span></span><span></span>
          <input class="visually-hidden" type="file" accept="application/json,.json" data-import-json></label></li>
        ${setTile('close', '清除並重設示範資料', '目前的紀錄、日程、照片都會不見', '', 'data-reset')}
      </ul>`;
  const partAbout = () => `<ul class="list">
        ${linkTile('library', '代換標準', `依${FOOD_SOURCE}`, '#library')}
        ${setTile('back', '重新看一次使用引導', '', '', 'data-onboard-again')}
      </ul>`;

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
    const tabs = [['recent', '最近'], ['foods', '代換食材'], ['recipes', '組合餐'], ['products', '我的商品']];
    ui.addTab ||= recentItems().length ? 'recent' : 'foods'; // 記過東西就先開「最近」
    const got = groupLogs(state.logs.filter((l) => l.date === date && l.meal === meal));
    const back = date === today() ? 'home' : 'diary';
    const bar = `<div class="tbar"><div class="tbar__in added"><p><b>${got.length ? `已記 ${got.length} 樣` : '這餐還沒記'}</b><small id="add-names">${got.length ? esc(got.map((g) => itemName(g.logs[0])).join('、')) : '點食物就可以加入'}</small><small id="add-left" hidden>${leftLine(date, meal)}</small></p>${got.length ? `<a class="btn" href="#${back}">完成</a>` : ''}</div></div>`;
    return `<div class="addtop"><div class="search"><label class="search__field"><span class="visually-hidden">搜尋食品或輸入條碼</span>${icon('search')}<input id="q" type="search" autocomplete="off" placeholder="搜尋白飯、便當，或輸入條碼" value="${esc(ui.query)}"></label>
        ${canScan ? `<button class="icon-btn" type="button" data-scan="search" aria-label="用相機掃條碼">${icon('barcode')}</button>` : ''}</div></div>
      <div class="tabbar" role="tablist" aria-label="食品來源">${tabs.map(([id, label]) => `<button type="button" role="tab" id="tab-${id}" aria-controls="add-results" aria-selected="${ui.addTab === id}" tabindex="${ui.addTab === id ? 0 : -1}" data-tab="${id}">${label}</button>`).join('')}</div>
      <div id="add-results" role="tabpanel" aria-labelledby="tab-${ui.addTab}">${addResults()}</div>${bar}`;
  };
  // 還可吃的表格捲出畫面後，底部那條改寫還可吃幾份，挑食物時一直看得到
  const leftLine = (date, meal) => {
    const plan = planFor(date), own = meal && planMeal(plan, meal), day = remainOf(date);
    const had = (c) => state.logs.reduce((n, l) => (l.date === date && l.meal === meal && l.cat === c ? n + l.s : n), 0);
    const left = CATS.map((c) => [c.short.slice(0, 2), own ? (plan.meals[meal][c.id] || 0) - had(c.id) : day[c.id]]).filter(([, n]) => n > 0);
    const who = own ? '這餐' : date === today() ? '今天' : '這天';
    return left.length ? `${who}還可吃 ${left.map(([n, v]) => `${n} ${fmt(v)}`).join('、')}` : `${who}的份數都吃到了`;
  };
  const fitAddBar = () => {
    const el = $('#add-left');
    if (!el) return;
    const table = $('#add-results .remain'), gone = !table || table.getBoundingClientRect().bottom < $('.addtop').getBoundingClientRect().bottom;
    el.hidden = !gone; $('#add-names').hidden = gone;
  };
  window.addEventListener('scroll', fitAddBar, { passive: true });
  // 換類別、換分頁或打字後清單會變短：捲到一半時回到清單開頭，免得看到空白
  const drawAdd = () => {
    const box = $('#add-results');
    box.innerHTML = addResults();
    const head = box.querySelector('.results-head, .state'), under = (box.querySelector('.catbar') || $('.addtop')).getBoundingClientRect().bottom;
    const up = head ? head.getBoundingClientRect().top - under : 0;
    if (up < 0) window.scrollBy(0, up);
    fitAddBar();
  };
  // 這筆紀錄當時填的單位和數字。舊紀錄沒存 u、n，就從「2 顆」這種文字看出來
  const usedUnit = (l) => {
    const r = l.ref, f = r?.kind === 'food' && sourceOf('food', r.id);
    if (!f) return { u: 'raw', n: Number(r?.amount) || 1 };
    if (r.u === 'serv' || (r.u === 'pc' && f.pc)) return { u: r.u, n: Number(r.n) || 1 };
    const old = f.pc && !r.u && String(l.q || '').endsWith(` ${f.pc.name}`) ? parseFloat(l.q) : 0;
    return old > 0 ? { u: 'pc', n: old } : { u: 'raw', n: Number(r.amount) || f.per };
  };
  const recentItems = () => {
    const seen = new Set(), out = [];
    for (let i = state.logs.length - 1; i >= 0 && out.length < 10; i--) {
      const r = state.logs[i].ref;
      if (!r) continue;
      const src = sourceOf(r.kind, r.id);
      if (!src) continue;
      const nm = (r.kind === 'food' && state.logs[i].nm) || src.name;
      const k = `${r.kind}:${r.id}:${r.amount}:${nm}`;
      if (seen.has(k)) continue;
      seen.add(k); out.push({ r, src, nm, u: usedUnit(state.logs[i]) });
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
    // 越小越前面：名稱或別名完全相同 → 名稱開頭 → 名稱包含 → 別名包含 → 類別名稱（至少兩個字，免得打「蛋」列出整個豆魚蛋肉類）
    const rank = (name, aka = [], cat) => (!q ? 0 : name === q || aka.includes(q) ? 0 : name.startsWith(q) ? 1 : name.includes(q) ? 2 : aka.some((a) => a.includes(q)) ? 3 : cat && q.length > 1 && CAT[cat].name.includes(q) ? 4 : 9);
    const match = (...a) => rank(...a) < 9;
    const from = (label) => (q ? `${label}，` : '');
    const src = {
      foods: () => FOOD_LIST.filter((f) => match(f.name, f.aka, f.cat) && (q || !ui.addCat || f.cat === ui.addCat)).map((f) => ({ r: rank(f.name, f.aka, f.cat), key: `food:${f.id}`, nm: q && f.name !== q && f.aka.includes(q) ? q : '', lead: `<span class="tile__lead tile__lead--sq" data-cat="${f.cat}">${CAT[f.cat].short.slice(0, 2)}</span>`, title: f.name, sub: `${q && !f.name.includes(q) && f.aka.some((a) => a.includes(q)) ? `「${esc(f.aka.find((a) => a.includes(q)))}」算這項，` : from('代換食材')}${foodSub(f)}，${CAT[f.cat].short}` })),
      recipes: () => state.recipes.filter((rc) => match(rc.name)).map((rc) => ({ r: rank(rc.name), key: `recipe:${rc.id}`, lead: `<span class="tile__lead">${icon('recipe', 22)}</span>`, title: esc(rc.name), sub: `${from('組合餐')}1 人份：${exText(recipeEx(rc))}` })),
      products: () => state.products.filter((p) => match(p.name) || (p.barcode && p.barcode.includes(q))).map((p) => ({ r: rank(p.name), key: `product:${p.id}`, lead: `<span class="tile__lead">${esc(p.name.slice(0, 1))}</span>`, title: esc(p.name), sub: `${from('我的商品')}${productSub(p)}` })),
      recent: () => recentItems().map(({ r, src: s, nm, u }) => ({ key: `${r.kind}:${r.id}:${u.n}:${u.u}`, nm: nm !== s.name ? nm : '', lead: r.kind === 'food' ? `<span class="tile__lead tile__lead--sq" data-cat="${s.cat}">${CAT[s.cat].short.slice(0, 2)}</span>` : r.kind === 'recipe' ? `<span class="tile__lead">${icon('recipe', 22)}</span>` : `<span class="tile__lead">${esc(s.name.slice(0, 1))}</span>`, title: esc(nm), sub: `上次 ${r.kind !== 'food' ? `${u.n} ${esc(s.unit || '人份')}` : u.u === 'pc' ? `${u.n} ${s.pc.name}` : u.u === 'serv' ? `${u.n} 份` : `${u.n} ${s.unit}`}` })),
    };
    // 有關鍵字就搜全部來源（不管停在哪個分頁），免得自己存過的商品搜不到又重建一次
    const items = q ? [...src.foods(), ...src.recipes(), ...src.products()].sort((a, b) => a.r - b.r) : src[ui.addTab]();
    if (!items.length && ui.addTab === 'recipes' && !q) return `${remainLine(route().b || today(), route().a)}<div class="state">${icon('recipe', 40)}<h2>還沒有組合餐</h2><p>把常吃的便當、早餐組合存起來，之後一次記完。</p><button class="btn btn--tonal" type="button" data-new-recipe>${icon('add')}新增組合餐</button></div>`;
    if (!items.length) {
      if (ui.addTab === 'recent' && !q) return `${remainLine(route().b || today(), route().a)}<div class="state">${icon('diary', 40)}<h2>還沒有最近新增</h2><p>從代換食材或我的商品記過的東西，會出現在這裡。</p></div>`;
      return `<div class="state">${icon('search', 40)}<h2>找不到「${esc(q)}」</h2><p>知道幾份就直接填；包裝上有營養標示，可以存成商品，下次直接選。</p>
        <div class="state__acts"><button class="btn" type="button" data-quick-add="${esc(q)}">${icon('add')}直接填份數</button><button class="btn btn--text" type="button" data-new-product>用營養標示新增</button></div></div>`;
    }
    const foods = !q && ui.addTab === 'foods';
    const chips = foods ? `<div class="catbar" role="group" aria-label="篩選類別">${[['', '全部'], ...CATS.map((c) => [c.id, c.short.slice(0, 2)])].map(([id, label]) => `<button class="chip" type="button" data-cat-filter="${id}" aria-pressed="${(ui.addCat || '') === id}">${label}</button>`).join('')}</div>` : '';
    const r = route(), day = r.b || today(), favs = !q && ui.addTab === 'recent' ? favRows(day, hasSlot(r.a) ? r.a : defaultMeal(day)) : '';
    return `${chips}${q ? '' : remainLine(day, r.a)}${favs ? `<h2 class="results-head">常吃的，點一下就記</h2><ul class="list">${favs}</ul>` : ''}<h2 class="results-head">${q ? `搜尋結果（全部來源，${items.length} 項）` : ui.addTab === 'recent' ? '最近新增' : foods && ui.addCat ? `${CAT[ui.addCat].name}，${items.length} 項` : '全部'}</h2>
      <ul class="list">${items.map((it) => `<li><button class="tile" type="button" data-pick="${esc(it.key)}" ${it.nm ? `data-pick-name="${esc(it.nm)}"` : ''}>${it.lead}<span class="tile__txt"><span class="tile__title">${it.title}</span><span class="tile__sub">${it.sub}</span></span><span class="tile__trail">${icon('add-circle')}</span></button></li>`).join('')}</ul>`;
  };

  /* ---------- router ---------- */
  const route = () => {
    const [name, a, b] = (location.hash || '#home').slice(1).split('/');
    return { name: ['home', 'diary', 'library', 'profile', 'add', 'welcome', 'train', 'lifts', 'lift', 'muscles', 'body', 'trends', 'plan'].includes(name) ? name : 'home', a, b };
  };
  const render = (keepScroll = true) => {
    const r = route();
    if (r.name === 'plan' && r.a !== 'new' && !planById(r.a)) { Object.assign(r, { name: 'profile', a: 'plans' }); ui.plan = null; history.replaceState(null, '', '#profile/plans'); }
    if (r.name === 'train' && !state.training) { r.name = 'home'; history.replaceState(null, '', '#home'); }
    const y = window.scrollY;
    let html = '';
    if (r.name === 'home') html = pageHome();
    if (r.name === 'diary') html = pageDiary();
    if (r.name === 'library') html = pageLibrary();
    if (r.name === 'profile') html = pageProfile(r.a);
    if (r.name === 'add') html = pageAdd(hasSlot(r.a) ? r.a : defaultMeal(r.b || today()), r.b || today());
    if (r.name === 'welcome') html = pageWelcome();
    if (r.name === 'train') html = pageTrain();
    if (r.name === 'lifts') html = pageLifts();
    if (r.name === 'lift') html = pageLift(r.a, r.b);
    if (r.name === 'plan') html = pagePlan(r.a);
    if (r.name === 'body') html = pageBody();
    if (r.name === 'trends') html = pageTrends();
    if (r.name === 'muscles') html = pageMuscles(r.a);
    $('#main').innerHTML = html;
    document.body.classList.toggle('is-onboarding', r.name === 'welcome');
    document.body.classList.toggle('is-training', r.name === 'train');
    document.body.classList.toggle('is-adding', r.name === 'add');
    document.body.classList.toggle('is-planning', r.name === 'plan');
    if (r.name === 'plan') updatePlanSums();
    const navName = r.name === 'trends' ? 'diary' : ['lifts', 'body', 'plan'].includes(r.name) || (r.name === 'lift' && r.b !== 'muscles') ? 'profile' : r.name === 'lift' ? 'home' : r.name === 'muscles' ? (r.a === 'profile' ? 'profile' : 'home') : r.name === 'add' ? ((r.b && r.b !== today()) ? 'diary' : 'home') : r.name;
    $$('.navbar a').forEach((n) => { if (n.dataset.nav === navName) n.setAttribute('aria-current', 'page'); else n.removeAttribute('aria-current'); });
    if (keepScroll) window.scrollTo(0, y);
    fitAddBar();
  };
  let lastRoute = '';
  window.addEventListener('hashchange', () => {
    const now = location.hash;
    if (now !== '#train' && sheet.querySelector('form[data-finish], form[data-set], form[data-move], form[data-interval]')) closeSheet(); // 按手機的返回時，訓練用的卡片一起關
    if (!now.startsWith('#add')) { ui.query = ''; ui.addTab = null; ui.addCat = null; }
    render(false);
    window.scrollTo(0, 0);
    if (lastRoute && now !== lastRoute) $('#main').focus({ preventScroll: true });
    if (lastRoute.startsWith('#plan/') && !now.startsWith('#plan/') && planDirty()) snack(`「${ui.plan.name || '日程'}」還沒儲存，再點進去可以接著改`, false);
    lastRoute = now;
  });

  /* ---------- sheets and dialogs ---------- */
  const sheet = $('#sheet');
  let sheetReturn = null;
  // titleFocus：只是要按按鈕（改份數）的表單，焦點放標題，手機不會一打開就跳鍵盤
  const openSheet = (html, titleFocus = false) => {
    if (!sheet.open) sheetReturn = document.activeElement; // 從一張卡片換到另一張時，關閉後仍回到最初按的按鈕
    $('#sheet-body').innerHTML = html;
    if (!sheet.open) sheet.showModal();
    const title = sheet.querySelector('#sheet-title');
    if (titleFocus && title) { title.tabIndex = -1; title.focus(); return; }
    const f = sheet.querySelector('input, select, button.tile, .btn');
    f?.focus();
  };
  const closeSheet = () => { if (sheet.open) sheet.close(); };
  sheet.addEventListener('close', () => { sheetReturn?.isConnected && sheetReturn.focus(); });
  // 點卡片外面或按 Esc：課表改到一半先問，免得白改
  const leaveSheet = async () => {
    if (sheet.querySelector('form[data-rt-pick-form]')) return closeMovePick(); // 選動作時點外面，回到課表
    const form = sheet.querySelector('form[data-routine]');
    if (form) {
      syncRoutine(form);
      if (routineDraft() !== ui.rt0 && !await ask('放棄這次修改？', '課表改過的內容還沒儲存。', '放棄修改', '', '繼續編輯')) return;
    }
    closeSheet();
  };
  sheet.addEventListener('click', (e) => { if (e.target === sheet) leaveSheet(); });
  sheet.addEventListener('cancel', (e) => { if (e.target === sheet && sheet.querySelector('form[data-routine], form[data-rt-pick-form]')) { e.preventDefault(); leaveSheet(); } });

  /* iPhone 的鍵盤會直接蓋在畫面上，不會把頁面縮短，貼在底部的卡片就被擋住。
     用 visualViewport 算出鍵盤高度（--kb）和剩下看得到的高度（--vvh），卡片往上移、最高不超過看得到的範圍。 */
  const vv = window.visualViewport;
  if (vv) {
    const probe = document.createElement('i'); // 量「畫面底部」在哪裡，不受卡片進場動畫影響
    probe.className = 'kb-probe';
    probe.setAttribute('aria-hidden', 'true');
    document.body.append(probe);
    let last = 0;
    const fitKeyboard = () => {
      if (vv.scale > 1.05) return; // 使用者自己放大畫面時不動
      const gap = probe.getBoundingClientRect().bottom - (vv.offsetTop + vv.height);
      const kb = gap > 80 ? Math.round(gap) : 0; // 80 以下是瀏覽器工具列，不是鍵盤
      const root = document.documentElement;
      root.style.setProperty('--kb', `${kb}px`);
      root.style.setProperty('--vvh', `${Math.round(vv.height)}px`);
      root.classList.toggle('is-kb', kb > 0);
      if (kb && Math.abs(kb - last) > 40 && sheet.open && sheet.contains(document.activeElement) && sheet.scrollHeight > sheet.clientHeight + 1) document.activeElement.scrollIntoView({ block: 'center' });
      last = kb;
    };
    vv.addEventListener('resize', fitKeyboard);
    vv.addEventListener('scroll', fitKeyboard);
  }

  $('#scanner').addEventListener('close', stopScan);
  const alertDlg = $('#alert');
  const ask = (title, body, okLabel, extra = '', cancelLabel = '取消') => new Promise((resolve) => {
    $('#alert-body').innerHTML = `<h2 id="alert-title">${title}</h2>${body ? `<p>${body}</p>` : ''}${extra}
      <div class="sheet__actions"><button class="btn btn--text" value="cancel" type="submit">${cancelLabel}</button><button class="btn btn--text" value="ok" type="submit">${okLabel}</button></div>`;
    alertDlg.returnValue = '';
    alertDlg.showModal();
    const inp = alertDlg.querySelector('input');
    // 打完按 Enter（手機鍵盤的「前往」）等於按確定；不攔的話瀏覽器會按到第一顆「取消」
    if (inp) { inp.focus(); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); alertDlg.querySelector('[value="ok"]').click(); } }); }
    alertDlg.addEventListener('close', () => resolve(alertDlg.returnValue === 'ok' ? (alertDlg.querySelector('input, select')?.value ?? true) : null), { once: true });
  });

  /* meal picker (FAB) */
  // 「＋」最上面：練到一半就繼續，今天還沒練就開始輪到的那張
  const fastTrain = () => {
    const T = state.training, row = (tag, name, sub) => `<${tag}>${icon('workout', 22)}<span class="fasttrain__txt"><span>${name}</span><small>${sub}</small></span>${icon('right', 20)}`;
    if (T) { const n = trainCount(T); return `${row('a class="fastlog__btn fasttrain" href="#train"', `繼續訓練：${esc(T.name)}`, `做完 ${n.done} / ${n.all} 組`)}</a>`; }
    const nx = nextRoutine();
    if (!nx) return '';
    if (state.sessions.some((s) => s.date === today() && s.rid)) return `${row('button class="fastlog__btn fasttrain fasttrain--more" type="button" data-train-pick', '再練一張', '今天已經練完一張，要再練就從這裡選')}</button>`;
    const start = `${row(`button class="fastlog__btn fasttrain" type="button" data-train-start="${nx.id}"`, `開始訓練：${esc(nx.name)}`, `${nx.items.length} 個動作，${routineSets(nx)} 組${routineLast(nx)}`)}</button>`;
    return state.routines.length > 1 ? `<div class="fastpair">${start}<button class="fastlog__btn" type="button" data-train-pick>換一張</button></div>` : start;
  };
  // 常吃的：自己存的排前面，再來是 30 天內記過 2 次以上的組合餐、商品和自己填份數的外食。單一食材不列
  const FAV_MAX = 4;
  const favList = () => {
    const from = agoIso(29), seen = new Map();
    groupLogs(state.logs.filter((l) => l.date >= from && l.date <= today() && l.ref?.kind !== 'food')).forEach((g) => {
      const l = g.logs[0], nm = l.nm || l.src;
      if (l.ref ? !sourceOf(l.ref.kind, l.ref.id) : !nm) return;
      const key = l.ref ? `${l.ref.kind}:${l.ref.id}` : `name:${nm}`, x = seen.get(key) || { key, n: 0 };
      if (!x.at || l.date >= x.at) Object.assign(x, { at: l.date, log: l.id, amount: l.ref?.amount ?? 1, name: l.ref ? sourceOf(l.ref.kind, l.ref.id).name : nm });
      x.n += 1; seen.set(key, x);
    });
    state.products.filter((p) => p.fav).forEach((p) => { const k = `product:${p.id}`; seen.set(k, { key: k, n: 0, at: '', amount: 1, name: p.name, ...seen.get(k), fav: true }); });
    const own = new Set(state.products.map((p) => p.name)); // 已經存成商品的，不再列一次同名的外食
    return [...seen.values()].filter((x) => (x.fav || x.n > 1) && !(x.key.startsWith('name:') && own.has(x.name))).sort((a, b) => !!b.fav - !!a.fav || b.n - a.n || b.at.localeCompare(a.at)).slice(0, FAV_MAX);
  };
  // 一筆常吃的要記什麼：商品和組合餐照現在的份數算，外食照上次填的份數
  const favEntries = (x) => {
    const [kind, id] = x.key.split(':');
    if (kind !== 'name') return entriesFor(kind, id, x.amount, 'raw');
    return { ref: null, name: x.name, entries: groupOf(x.log).map((l) => ({ cat: l.cat, s: l.s, src: l.src, nm: x.name, ...(l.q ? { q: l.q } : {}), ...(l.lv ? { lv: l.lv } : {}), ...(l.k != null ? { k: l.k } : {}) })) };
  };
  const favRows = (date, meal) => favList().map((x) => ({ x, ex: favEntries(x).entries })).filter((y) => y.ex.length).map(({ x, ex }) => `<li><button class="tile" type="button" data-fav="${esc(x.key)}" data-fav-to="${date}|${meal}" aria-label="把${esc(x.name)}記到${esc(slotName(meal))}"><span class="tile__lead">${x.key.startsWith('recipe') ? icon('recipe', 22) : esc(x.name.slice(0, 1))}</span>
      <span class="tile__txt"><span class="tile__title">${esc(x.name)}</span><span class="tile__sub">${ex.map((e) => `${CAT[e.cat].short} ${fmt(e.s)}`).join('，')} 份</span></span><span class="tile__trail">${icon('add-circle')}</span></button></li>`).join('');
  const favAdd = async (key, to) => {
    const x = favList().find((y) => y.key === key), [date, meal] = to.split('|');
    if (!x) return;
    const res = favEntries(x), has = res.ref ? isDuplicate(res.ref, date, meal) : state.logs.some((l) => l.date === date && l.meal === meal && !l.ref && (l.nm || l.src) === x.name);
    if (has && !await ask('警告', `${esc(slotName(meal))}已經有「${esc(x.name)}」，還要再加入一筆嗎？`, '加入')) return;
    afterAdd(date, meal, commit(res.entries, res.ref, date, meal));
  };
  const favBlock = () => { const meal = defaultMeal(), rows = favRows(today(), meal); return rows ? `<h3 class="sheet__h3">常吃的，點一下就記到${esc(slotName(meal))}</h3><ul class="list">${rows}</ul>` : ''; };
  const mealSheet = () => openSheet(`<h2 id="sheet-title">新增紀錄</h2><p class="sheet__sub">今天，${longDate(today()).split('，')[1]}，${esc(planFor(today()).name)}</p>
    ${fastTrain()}
    <div class="fastlog" role="group" aria-label="喝水、體重、運動">
      ${[250, 500].map((ml) => `<button class="fastlog__btn" type="button" data-water-add="${today()}|${ml}">${icon('water', 22)}<span>喝水</span><small>+${ml} ml</small></button>`).join('')}
      <button class="fastlog__btn" type="button" data-weight-open="${today()}">${icon('scale', 22)}<span>體重</span><small>${weightOn(today()) ? `${weightOn(today()).kg} kg` : '今天未記'}</small></button>
      <button class="fastlog__btn" type="button" data-workout-new="${today()}">${icon('workout', 22)}<span>運動</span><small>${workoutsOn(today()).length ? `${burnText(today())} kcal` : '今天未記'}</small></button>
    </div>
    ${favBlock()}
    <h3 class="sheet__h3">吃的，選一餐</h3>
    <ul class="list">${slotsFor(today()).map((m) => `<li><a class="tile" href="#add/${m.id}/${today()}">
      <span class="tile__lead">${icon(m.icon, 22)}</span>
      <span class="tile__txt"><span class="tile__title">${m.name}</span><span class="tile__sub">${mealCats(planFor(today()), m.id)}</span></span>
      <span class="tile__trail">${fmt(mealEaten(today(), m.id))} / ${fmt(mealTarget(today(), m.id))} 份</span></a></li>`).join('')}</ul>`);

  /* quantity sheet (meal detail) */
  // 游標停在數量並選取原本的數字，打字就蓋掉；餐次從新增頁進來時已經選過，就不再問
  const qtySheet = (kind, id, amount, unit, nm = '') => {
    const r = route();
    const fixed = r.name === 'add' && hasSlot(r.a) ? r.a : null;
    const date = r.name === 'add' ? (r.b || today()) : today();
    const src = sourceOf(kind, id);
    if (!src) return;
    let head, units, u = 'raw', n = amount ?? 1;
    if (kind === 'food') {
      const f = src;
      if (amount == null) { // 沒指定就用這樣食物上次填的單位和數字
        const last = state.logs.findLast((l) => l.ref?.kind === 'food' && l.ref.id === id);
        ({ u, n } = last ? usedUnit(last) : f.pc ? { u: 'pc', n: 1 } : { u: 'raw', n: f.per });
      } else u = unit === 'serv' || (unit === 'pc' && f.pc) ? unit : 'raw';
      head = `<h2 id="sheet-title">${esc(nm || f.name)}</h2><p class="sheet__sub">${nm ? `用「${f.name}」換算，` : ''}${CAT[f.cat].name}${f.lv ? `（${lvOf(f.cat, f.lv).name}）` : ''}，1 份 ${f.note ? `${f.note} ` : ''}${f.per} ${f.unit}，約 ${catKcal(f.cat, f.lv)} kcal</p>`;
      const opts = [...(f.pc ? [['pc', f.pc.name, `${f.pc.g} ${f.unit}`]] : []), ['raw', f.unit, f.unit === 'g' ? '公克' : '毫升'], ['serv', '份', `${f.per} ${f.unit}`]];
      units = `<fieldset class="seg seg--lv" aria-label="單位">${opts.map(([v, label, sub]) => `<label><input type="radio" name="unit" value="${v}" ${v === u ? 'checked' : ''}><span>${label}<small>${sub}</small></span></label>`).join('')}</fieldset>`;
    } else {
      head = `<h2 id="sheet-title">${esc(src.name)}</h2><p class="sheet__sub">1 ${esc(src.unit || '人份')}：${exText(kind === 'recipe' ? recipeEx(src) : src.ex)}${kind === 'recipe' ? `。${esc(recipeText(src))}` : ''}</p>`;
      units = '<input type="hidden" name="unit" value="raw">';
    }
    openSheet(`<form data-qty="${kind}:${src.id}" data-unit="${u}">
      ${head}
      <label class="field"><span>數量（<span data-unit-name>${esc(unitName(src, u))}</span>）</span><input name="amount" type="number" inputmode="decimal" min="0" step="${kind === 'food' ? 'any' : '0.5'}" value="${n}" required></label>
      ${units}
      ${fixed ? `<input type="hidden" name="meal" value="${fixed}">` : mealSelect(null, date)}
      <div class="calc" data-calc></div>
      <p class="form-help" aria-live="polite" data-help></p>
      <button class="btn btn--wide" type="submit">${icon('add')}加入${fixed ? slotName(fixed) : ''}</button>
      <input type="hidden" name="date" value="${date}"><input type="hidden" name="nm" value="${esc(nm)}">
    </form>`);
    sheet.querySelector('[name="amount"]').select();
    updateCalc();
  };
  const unitName = (src, u) => (u === 'pc' ? src.pc.name : u === 'serv' ? '份' : src.unit || '人份');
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
      const q = unit === 'pc' ? `${Math.round(amount * 100) / 100} ${f.pc.name}` : `${Math.round(grams)} ${f.unit}`;
      return { ref: { kind, id, amount: Math.round(grams), u: unit, n: amount }, entries: s > 0 ? [{ cat: f.cat, s, src: `${f.name} ${q}`, nm: f.name, q, ...(f.lv ? { lv: f.lv } : {}) }] : [], name: f.name, raw: grams / f.per };
    }
    const p = sourceOf(kind, id);
    const ex = kind === 'recipe' ? recipeEx(p) : p.ex;
    const u = p.unit || '人份';
    // 有營養標示的商品、組合餐：每類的熱量另外算好存進 k，不用份數 × 標準熱量
    const kc = kind === 'recipe' ? recipeKcalByCat(p) : productKcal(p) != null ? splitKcal(p.ex, productKcal(p)) : null;
    return { ref: { kind, id, amount }, entries: Object.entries(ex).map(([cat, s]) => ({ cat, s: half(s * amount), src: `${p.name} ${amount} ${u}`, nm: p.name, q: `${amount} ${u}`, ...(kc?.[cat] != null ? { k: Math.round(kc[cat] * amount) } : p.lv?.[cat] ? { lv: p.lv[cat] } : {}) })).filter((e) => e.s > 0), name: p.name };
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
      <label class="tcheck"><input type="checkbox" name="fav">存成常吃的，下次按「＋」點一下就記</label>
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
      <div class="sheet__actions"><a class="btn btn--text" href="#profile/plans">編輯日程範本</a></div>`);
  };
  const weekSheet = (i) => openSheet(`<h2 id="sheet-title">每${WEEKDAYS[i]}</h2><p class="sheet__sub">之後每${WEEKDAYS[i]}都先套用這個日程，單日仍可以臨時換。</p>
    <ul class="list">${state.plans.map((p) => planTile(p, `data-set-week="${i}|${p.id}"`, p.id === state.week[i], false)).join('')}</ul>`);
  /* 編輯日程：整頁 #plan/<id> 或 #plan/new。一餐一列，一次展開一餐。
     改的內容放在 ui.plan，按儲存才寫進資料；用手勢離開時先留著，再打開可以接著改 */
  const planOpen = (key) => {
    if (!location.hash.startsWith('#plan/')) ui.planBack = location.hash || '#home';
    location.hash = `#plan/${key}`;
  };
  const planDraftKey = (P = ui.plan) => JSON.stringify([P.name, P.order, P.order.map((sid) => CATS.map((c) => P.meals[sid]?.[c.id] || 0)), P.names, P.fresh, ['pLow', 'pHigh', 'dLow'].map((k) => P.fat[k] || 0)]);
  const planDirty = () => !!ui.plan && planDraftKey() !== ui.plan.was;
  const planStart = (key) => {
    const src = key === 'new' ? { name: '新日程', order: [...planFor(today()).order], meals: planFor(today()).meals } : planById(key);
    const P = { key, name: src.name, order: src.order.filter(hasSlot), meals: JSON.parse(JSON.stringify(src.meals)), names: {}, fresh: {}, fat: { ...(src.fat || {}) }, fatOpen: false };
    P.open = planTotal(P) ? null : P.order[0]; // 還沒填過就先打開第一餐
    P.was = planDraftKey(P);
    ui.plan = P;
  };
  const planLeave = () => { ui.plan = null; location.hash = ui.planBack || '#profile/plans'; render(false); };
  const draftName = (sid) => ui.plan.names[sid] ?? ui.plan.fresh[sid]?.name ?? slotName(sid);
  const draftIcon = (sid) => ui.plan.fresh[sid]?.icon ?? slot(sid).icon;
  const pagePlan = (key) => {
    if (ui.plan?.key !== key) planStart(key);
    const P = ui.plan, n = P.order.length, title = key === 'new' ? '新增日程' : '編輯日程';
    topbar(`<button class="icon-btn" type="button" data-plan-back aria-label="返回">${icon('back')}</button><h1>${title}</h1>${n > 1 ? '<button class="btn btn--text btn--sm" type="button" data-slot-order>調整順序</button>' : ''}`);
    document.title = `FitPlanner ${title}`;
    return `<form class="plan" data-plan="${key}" novalidate>
      <label class="field"><span>名稱 *</span><input name="name" type="text" autocomplete="off" enterkeyhint="done" maxlength="12" value="${esc(P.name)}"></label>
      <ol class="pslots">${P.order.map((sid) => {
        const on = P.open === sid, nm = esc(draftName(sid));
        return `<li class="pslot"><button class="pslot__head" type="button" data-slot-open="${sid}" aria-expanded="${on}">${icon(draftIcon(sid), 22)}<span class="pslot__txt"><b>${nm}</b>${on ? '' : `<small>${mealCats(P, sid)}</small>`}</span><span class="pslot__sum" data-col="${sid}"></span>${icon(on ? 'up' : 'down', 20)}</button>
        ${on ? `<div class="pslot__grid">${CATS.map((c) => {
          const v = P.meals[sid]?.[c.id] || 0;
          return `<label class="pcell" data-cat="${c.id}"><span>${c.short}</span><input name="${sid}.${c.id}" type="number" inputmode="decimal" min="0" step="0.5" value="${v ? fmt(v) : ''}" placeholder="0" aria-label="${nm}，${c.name}份數"></label>`;
        }).join('')}</div>
        <div class="pslot__acts"><button class="btn btn--text" type="button" data-slot-name="${sid}">改名稱</button><button class="btn btn--text" type="button" data-slot-del="${sid}" ${n <= 1 ? 'disabled' : ''}>移除這餐</button></div>` : ''}</li>`;
      }).join('')}</ol>
      <ul class="list plan__more">
        ${n < MAX_SLOTS ? setTile('add', '新增餐次', '例如早點心、訓練後、宵夜', '', 'data-slot-add') : ''}
        ${setTile('info', '脂肪等級', '算熱量用，選填', icon(P.fatOpen ? 'up' : 'down'), `data-plan-fat aria-expanded="${P.fatOpen}"`)}
      </ul>
      ${P.fatOpen ? `<div class="pfat"><p class="list-note list-note--flush">營養師有指定的話再填，沒填的豆魚蛋肉算中脂、乳品算全脂。</p>
        <div class="field-grid field-grid--3">${[['pLow', '低脂豆魚蛋肉'], ['pHigh', '高脂豆魚蛋肉'], ['dLow', '低脂乳品']].map(([k, l]) => `<label class="field"><span>${l}</span><input name="fat.${k}" type="number" inputmode="decimal" min="0" step="0.5" placeholder="0" value="${P.fat[k] ? fmt(P.fat[k]) : ''}"></label>`).join('')}</div>
        <p class="ptotal"><span>全天約</span><span data-kcal></span></p></div>` : ''}
      ${key !== 'new' && state.plans.length > 1 ? `<button class="btn btn--text sheet__del" type="button" data-delete-plan="${key}">${icon('trash', 20)}刪除這個日程</button>` : ''}
      <div class="tbar"><div class="tbar__in"><p class="form-help" role="alert" data-help></p><div class="plan__bar"><p><small>全天</small><b data-all></b></p><button class="btn" type="submit">儲存</button></div></div></div>
    </form>`;
  };
  const slotOrderSheet = () => openSheet(`<h2 id="sheet-title">調整順序</h2><p class="sheet__sub">首頁和日記會照這個順序列出餐次。按「儲存」才會生效。</p>
      <ul class="mlist">${ui.plan.order.map((sid, i, a) => `<li><span class="mlist__on"><b>${esc(draftName(sid))}</b></span><button class="icon-btn" type="button" data-slot-move="${i}|-1" aria-label="${esc(draftName(sid))}往前移" ${i ? '' : 'disabled'}>${icon('up')}</button><button class="icon-btn" type="button" data-slot-move="${i}|1" aria-label="${esc(draftName(sid))}往後移" ${i < a.length - 1 ? '' : 'disabled'}>${icon('down')}</button></li>`).join('')}</ul>
      <div class="sheet__actions"><button class="btn" type="button" data-sheet-close>完成</button></div>`, true);
  // 畫面上只有展開的那一餐有欄位，其他餐的份數留在 ui.plan
  const syncPlanDraft = (form) => {
    const P = ui.plan, sid = P.open;
    P.name = form.name.value;
    if (sid && form[`${sid}.${CATS[0].id}`]) P.meals[sid] = Object.fromEntries(CATS.map((c) => [c.id, Math.max(0, half(parseFloat(form[`${sid}.${c.id}`].value) || 0))]).filter(([, v]) => v > 0));
    if (form['fat.pLow']) P.fat = Object.fromEntries(['pLow', 'pHigh', 'dLow'].map((k) => [k, Math.max(0, half(parseFloat(form[`fat.${k}`].value) || 0))]).filter(([, v]) => v > 0));
  };
  const rerenderPlan = (focusSel) => { render(); $(focusSel)?.focus({ preventScroll: true }); };
  const planHelp = (msg) => { $('form[data-plan] [data-help]').textContent = msg; };
  const updatePlanSums = () => {
    const form = $('form[data-plan]'), P = ui.plan;
    if (!form || !P) return;
    P.order.forEach((sid) => { form.querySelector(`[data-col="${sid}"]`).textContent = `${fmt(planMeal(P, sid))} 份`; });
    form.querySelector('[data-all]').textContent = `${fmt(planTotal(P))} 份`;
    const k = form.querySelector('[data-kcal]');
    if (k) k.textContent = `${Math.round(planKcal(P)).toLocaleString('zh-TW')} kcal${fatOver(P) ? '（低脂、高脂份數超過總份數）' : ''}`;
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
      ${R.id ? `<button class="btn btn--text sheet__del" type="button" data-recipe-del="${R.id}">${icon('trash', 20)}刪除這個組合餐</button>` : ''}
      <div class="sheet__actions"><button class="btn" type="submit">儲存</button></div>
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
      <label class="tcheck"><input type="checkbox" name="fav" ${p?.fav ? 'checked' : ''}>放在「＋」的常吃，點一下就記</label>
      <p class="form-help" aria-live="polite" data-help></p>
      ${p ? `<button class="btn btn--text sheet__del" type="button" data-product-del="${p.id}">${icon('trash', 20)}刪除這個商品</button>` : ''}
      <div class="sheet__actions"><button class="btn" type="submit">${p ? '儲存' : '存到食品庫'}</button></div>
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
    const r = route();
    if (r.name === 'add' && r.a === meal && (r.b || today()) === date) { // 留在新增頁，接著記下一樣
      const typed = !!ui.query;
      ui.query = '';
      render(false); window.scrollTo(0, 0);
      (typed ? $('#q') : $('#main')).focus({ preventScroll: true });
      return;
    }
    location.hash = date === today() ? '#home' : '#diary';
    render();
  };
  /* 和昨天一樣：複製這一餐最近一次的紀錄（往前找 14 天） */
  const lastSame = (date, meal) => {
    let best = '';
    const lo = parse(date); lo.setDate(lo.getDate() - 14);
    const min = iso(lo);
    state.logs.forEach((l) => { if (l.meal === meal && l.date < date && l.date >= min && l.date > best) best = l.date; });
    return best ? { date: best, logs: state.logs.filter((l) => l.date === best && l.meal === meal) } : null;
  };
  const againRow = (date, meal) => {
    const p = lastSame(date, meal);
    if (!p) return '';
    const y = parse(date); y.setDate(y.getDate() - 1);
    const when = p.date === iso(y) ? (date === today() ? '昨天' : '前一天') : ` ${shortDate(p.date)} `, gs = groupLogs(p.logs);
    return `<button class="irow irow--add irow--again" type="button" data-again="${date}|${meal}">${icon('clock', 20)}<span class="again__txt"><b>和${when}一樣</b><small>${esc(gs.map((g) => itemName(g.logs[0])).join('、'))}</small></span><span class="again__s">${fmt(sum(Object.fromEntries(p.logs.map((l, i) => [i, l.s]))))} 份</span></button>`;
  };
  const copyMeal = (date, meal) => {
    const p = lastSame(date, meal);
    if (!p) return;
    checkpoint();
    const gs = new Map();
    p.logs.forEach((l) => {
      const k = groupKey(l);
      if (!gs.has(k)) gs.set(k, uid());
      state.logs.push({ ...l, id: uid(), g: gs.get(k), date });
    });
    save(); render();
    snack(`${slotName(meal)}已加入 ${gs.size} 樣`);
  };

  document.addEventListener('submit', async (e) => {
    const form = e.target;
    if (form.closest('#alert')) return;
    e.preventDefault();
    const help = form.querySelector('[data-help]');
    await trainSubmit(form);
    if (form.dataset.qty) {
      const [kind, id] = form.dataset.qty.split(':');
      const amount = parseFloat(form.amount.value);
      if (!(amount > 0)) { form.amount.setAttribute('aria-invalid', ''); help.textContent = '請輸入大於 0 的數量。'; form.amount.focus(); return; }
      const res = entriesFor(kind, id, amount, form.unit.value);
      if (!res.entries.length) { help.textContent = '不到 0.5 份，可以略過不記。'; return; }
      const nm = form.nm.value;
      if (nm) { res.entries.forEach((x) => { x.nm = nm; }); res.name = nm; }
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
      let ref = null;
      if (form.fav.checked) {
        if (state.products.some((p) => p.name === name)) { form.name.setAttribute('aria-invalid', ''); help.textContent = `我的商品已經有「${name}」，換個名稱或取消勾選。`; form.name.focus(); return; }
        const lv = Object.fromEntries(entries.filter((x) => x.lv).map((x) => [x.cat, x.lv])), p = { id: 'p-' + uid(), name, unit: '份', ex: Object.fromEntries(entries.map((x) => [x.cat, x.s])), fav: true, ...(Object.keys(lv).length ? { lv } : {}) };
        state.products.unshift(p); ref = { kind: 'product', id: p.id, amount: 1 };
        entries.forEach((x) => { x.q = '1 份'; });
      }
      afterAdd(form.date.value, form.meal.value, commit(entries, ref, form.date.value, form.meal.value));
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
      if (kg) state.weights = state.weights.filter((w) => w.date !== today()).concat({ ...weightOn(today()), date: today(), kg: Math.round(kg * 10) / 10 });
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
    if (form.dataset.garminImport !== undefined) return applyGarmin(form);
    if (form.dataset.weightImport !== undefined) {
      const put = [...ui.wimp.add, ...ui.wimp.fill, ...(form.keep?.value === 'file' ? ui.wimp.diff : [])], days = new Set(put.map((x) => x.date)), before = state.weights;
      if (!put.length) return;
      state.weights = before.filter((w) => !days.has(w.date)).concat(put);
      if (!save()) { state.weights = before; return snack('瀏覽器空間不夠，沒有匯入', false); }
      ui.wimp = null; closeSheet(); render();
      snack(`已匯入 ${put.length} 天的體重`); ui.undoWeights = before;
      return;
    }
    if (form.dataset.weight) {
      const kg = Math.round(parseFloat(form.kg.value) * 10) / 10;
      if (!(kg >= 20 && kg <= 300)) { form.kg.setAttribute('aria-invalid', ''); help.textContent = '請輸入 20 到 300 之間的體重。'; form.kg.focus(); return; }
      const date = form.dataset.weight, fat = form.fat.value.trim() ? Math.round(parseFloat(form.fat.value) * 10) / 10 : null;
      if (fat != null && !okFat(fat)) { form.fat.setAttribute('aria-invalid', ''); help.textContent = '體脂率請輸入 3 到 70 之間的數字，沒有量就留空。'; form.fat.focus(); return; }
      const w = { date, kg, ...(fat != null ? { fat } : {}) };
      state.weights = state.weights.filter((x) => x.date !== date).concat(w);
      save(); closeSheet(); render(); snack(`已記錄 ${wText(w)}`, false);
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
      const date = form.dataset.workout, type = form.type.value, w = readWorkout(form, type, date);
      if (!w) return;
      const before = trainingNudge(date), { min, kcal } = w;
      state.workouts.push({ id: 'w-' + uid(), date, type, ...w });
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
      const names = P.order.map(draftName);
      if (new Set(names).size !== names.length) { help.textContent = '有兩餐名稱一樣，請改成不同的名稱。'; return; }
      const meals = Object.fromEntries(P.order.map((sid) => [sid, P.meals[sid] || {}]));
      if (!planTotal({ order: P.order, meals })) { help.textContent = '至少填一格份數。'; return; }
      if (fatOver({ order: P.order, meals, fat: P.fat })) { help.textContent = '低脂加高脂的豆魚蛋肉，或低脂乳品，不能超過全天的份數。'; if (!P.fatOpen) { P.fatOpen = true; const msg = help.textContent; rerenderPlan('[name="fat.pLow"]'); planHelp(msg); } else form['fat.pLow'].focus(); return; }
      Object.entries(P.fresh).forEach(([sid, s]) => { if (P.order.includes(sid)) state.slots[sid] = { ...s }; });
      Object.entries(P.names).forEach(([sid, nm]) => { state.slots[sid].name = nm; });
      const order = [...P.order];
      const fat = P.fat;
      if (form.dataset.plan === 'new') state.plans.push({ id: 'pl-' + uid(), name, order, meals, fat });
      else { const pl = planById(form.dataset.plan); Object.assign(pl, { name, order, meals, fat }); delete pl.demo; }
      save(); planLeave();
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
      const data = { name, unit: form.unit.value.trim() || '份', ex, barcode: barcode || undefined, label: hasLabel ? L : undefined, estimated: !!form.estimated.value, fav: form.fav.checked || undefined };
      if (pid) Object.assign(state.products.find((x) => x.id === pid), data);
      else state.products.unshift({ id: 'p-' + uid(), ...data });
      save(); closeSheet(); render();
      snack(`${name} 已${pid ? '更新' : '存到食品庫'}`, false);
    }
  });

  document.addEventListener('input', (e) => {
    if (e.target.id === 'q') {
      ui.query = e.target.value;
      drawAdd();
    }
    if (e.target.closest('form[data-qty]')) updateCalc();
    if (e.target.name === 'rtk') ui.pick.k = e.target.value;
    if (e.target.name === 'rtq') { $('#rt-chips').innerHTML = pickChips(e.target.value.trim()); e.target.form.querySelector('[data-help]').textContent = ''; }
    if (e.target.closest('form[data-interval]')) intervalTotal(e.target.form);
    if (e.target.closest('form[data-set]')) { syncPlates(e.target.form, e.target.name); if (e.target.name === 'rest') e.target.dataset.touched = '1'; else if (e.target.name === 'warm') { const f = e.target.form, on = !!f.warm.value; f.querySelector('[data-warm-hint]').hidden = !on; f.querySelector('[data-rir-box]').hidden = on; if (f.rest) { f.rest.closest('label').hidden = on; if (on) f.rest.checked = false; } } else if (e.target.name === 'kg') linkRest(e.target.form); }
    if (e.target.closest('form[data-tune]')) e.target.form.querySelector('[data-tune-out]').innerHTML = tuneRows(e.target.form.cat.value, Number(e.target.form.dataset.tune));
    if (e.target.closest('form[data-plan]')) { syncPlanDraft(e.target.form); updatePlanSums(); }
    if (e.target.closest('form[data-weight]')) updateBmi();
    if (e.target.closest('form[data-workout], form[data-finish]')) syncWorkout(e.target.closest('form'));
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
    if (e.target.name === 'trtab') { history.replaceState(null, '', `#trends/${e.target.value}`); render(); return $('[name="trtab"]:checked').focus({ preventScroll: true }); }
    // 換單位時把數量換算過去，2 顆不會變成 2 g
    const qf = e.target.name === 'unit' && e.target.closest('form[data-qty^="food:"]');
    if (qf) {
      const f = FOODS.find((x) => x.id === qf.dataset.qty.split(':')[1]);
      const toG = { raw: 1, serv: f.per, pc: f.pc?.g || 1 };
      const prev = qf.dataset.unit || 'raw';
      const g = (parseFloat(qf.amount.value) || 0) * toG[prev];
      const v = g / toG[e.target.value];
      qf.amount.value = e.target.value === 'raw' ? Math.round(v) : Math.round(v * 10) / 10;
      qf.dataset.unit = e.target.value;
      qf.querySelector('[data-unit-name]').textContent = unitName(f, e.target.value);
      qf.amount.focus(); qf.amount.select();
      updateCalc();
    }
    if (e.target.name === 'chartview') {
      const form = e.target.closest('form[data-metric]'), m = metricDef(form.dataset.metric.split('|')[1]);
      ui.metricView = e.target.value;
      form.querySelector('[data-chart]').innerHTML = ui.metricView === 'score' ? scoreChart(m) : metricChart(m);
      return;
    }
    if (e.target.matches('[data-import-weights]')) {
      const f = e.target.files?.[0];
      e.target.value = '';
      if (f) await importWeights(f);
      return;
    }
    if (e.target.closest('form[data-weight-import]')) return syncWeightImport();
    if (e.target.matches('[data-import-garmin]')) {
      const fs = Array.from(e.target.files || []);
      e.target.value = '';
      if (fs.length) await importGarmin(fs);
      return;
    }
    if (e.target.closest('form[data-garmin-import]')) return syncGarmin();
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
    if (e.target.name === 'liftsview') { ui.liftsView = e.target.value; render(); window.scrollTo(0, 0); $(`[name="liftsview"][value="${ui.liftsView}"]`)?.focus({ preventScroll: true }); return; }
    if (e.target.name === 'liftrid') { ui.liftRid = e.target.value; render(); $(`[name="liftrid"][value="${CSS.escape(ui.liftRid)}"]`)?.focus({ preventScroll: true }); return; }
    if (e.target.name === 'lifttab') { ui.liftTab = e.target.value; render(); $(`[name="lifttab"][value="${ui.liftTab}"]`)?.focus(); return; }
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
    await trainClick(d, t);
    if (d.openMealSheet !== undefined) mealSheet();
    if (d.fav) await favAdd(d.fav, d.favTo);
    if (t.matches('#sheet a')) closeSheet();
    if (d.addMeal) location.hash = `#add/${d.addMeal}/${d.addDate}`;
    if (d.again) copyMeal(...d.again.split('|'));
    if (d.entry) editSheet(d.entry);
    if (d.tab) {
      ui.addTab = d.tab;
      $$('.tabbar [role="tab"]').forEach((b) => { const on = b === t; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
      $('#add-results').setAttribute('aria-labelledby', t.id);
      drawAdd();
    }
    if (d.catFilter !== undefined) {
      ui.addCat = d.catFilter || null;
      drawAdd();
      $(`[data-cat-filter="${d.catFilter}"]`)?.focus();
    }
    if (d.pick) { const [kind, id, amount, unit] = d.pick.split(':'); qtySheet(kind, id, amount ? parseFloat(amount) : undefined, unit, d.pickName); }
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
    if (d.undo !== undefined && ui.undoGarmin) {
      Object.assign(state, JSON.parse(ui.undoGarmin)); ui.undoGarmin = null; save(); $('#snackbar').hidden = true; render();
    } else if (d.undo !== undefined && ui.undoWeights) {
      state.weights = ui.undoWeights; ui.undoWeights = null; save(); $('#snackbar').hidden = true; render();
    } else if (d.undo !== undefined && ui.undoWater) {
      const { date, ml } = ui.undoWater;
      if (ml) state.water[date] = ml; else delete state.water[date];
      ui.undoWater = null; save(); $('#snackbar').hidden = true; render();
    } else if (d.undo !== undefined && ui.undo) { state.logs = JSON.parse(ui.undo); ui.undo = null; save(); $('#snackbar').hidden = true; render(); }
    if (d.month) {
      const [y, m] = ui.calMonth.split('-').map(Number);
      const nd = new Date(y, m - 1 + parseInt(d.month, 10), 1);
      ui.calMonth = iso(nd).slice(0, 7); render();
    }
    if (d.calWeek) { const a = parse(calDay()); a.setDate(a.getDate() + 7 * Number(d.calWeek)); setCalDay(iso(a)); render(); ($(`[data-cal-week="${d.calWeek}"]:not(:disabled)`) || $('[data-cal-week="-1"]'))?.focus(); }
    if (d.calOpen !== undefined) {
      if (ui.calOpen) { if (ui.diaryDate.slice(0, 7) === ui.calMonth) ui.calDay = null; else setCalDay(`${ui.calMonth}-01`); } else ui.calMonth = calDay().slice(0, 7);
      ui.calOpen = !ui.calOpen; render(); $('[data-cal-open]')?.focus({ preventScroll: true });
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
      const fromSheet = sheet.open;
      ui.undo = null; ui.undoWater = { date, ml: waterOn(date) };
      state.water[date] = waterOn(date) + Number(ml);
      save(); if (fromSheet) closeSheet(); render();
      if (!fromSheet) $(`[data-water-add="${d.waterAdd}"]`)?.focus();
      snack(`喝水加 ${ml} ml，今天共 ${state.water[date]} ml`.replace('今天', date === today() ? '今天' : '這天'));
    }
    if (d.waterStep) {
      const inp = t.closest('form').ml;
      inp.value = Math.max(0, (parseFloat(inp.value) || 0) + Number(d.waterStep));
    }
    if (d.weightOpen !== undefined) weightSheet(d.weightOpen || today());
    if (d.metricOpen) { const [date, id] = d.metricOpen.split('|'); metricSheet(date, id); }
    if (d.metricsManage !== undefined) metricsManageSheet();
    if (d.garmin !== undefined) garminSheet();
    if (d.garminClear !== undefined) await clearGarmin();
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
      if (w.g) state.gskip.push(w.g); // 下次匯入先問，不會自己又跑回來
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
    if (d.planBack !== undefined && (!planDirty() || await ask('放棄這次修改？', '日程改過的內容還沒儲存。', '放棄修改', '', '繼續編輯'))) planLeave();
    if (d.slotOpen) {
      const P = ui.plan, on = P.open === d.slotOpen;
      P.open = on ? null : d.slotOpen;
      rerenderPlan(`[data-slot-open="${d.slotOpen}"]`);
      // 上面那一餐收起來後，剛展開的這餐可能跑到標題後面
      const top = $(`[data-slot-open="${d.slotOpen}"]`).getBoundingClientRect().top - $('#topbar').getBoundingClientRect().bottom - 8;
      if (!on && top < 0) window.scrollBy(0, top);
    }
    if (d.planFat !== undefined) { ui.plan.fatOpen = !ui.plan.fatOpen; rerenderPlan('[data-plan-fat]'); }
    if (d.slotOrder !== undefined) slotOrderSheet();
    if (d.slotMove) {
      const P = ui.plan, [i, dir] = d.slotMove.split('|').map(Number), j = i + dir;
      [P.order[i], P.order[j]] = [P.order[j], P.order[i]];
      render(); slotOrderSheet();
      sheet.querySelector(`[data-slot-move="${j}|${dir}"]:not(:disabled), [data-slot-move="${j}|${-dir}"]`)?.focus();
    }
    if (d.slotDel) {
      const P = ui.plan, gone = draftName(d.slotDel);
      P.order = P.order.filter((sid) => sid !== d.slotDel);
      delete P.meals[d.slotDel]; delete P.names[d.slotDel]; delete P.fresh[d.slotDel]; P.open = null;
      rerenderPlan('[data-slot-add]'); planHelp(`已移除${gone}，按儲存才會生效。`);
    }
    if (d.slotName || d.slotAdd !== undefined) {
      const P = ui.plan, sid = d.slotName, unused = Object.entries(state.slots).filter(([x]) => !P.order.includes(x)).map(([, x]) => x.name);
      const field = `<label class="field"><span>餐次名稱</span><input type="text" autocomplete="off" maxlength="8" value="${sid ? esc(draftName(sid)) : ''}" ${sid ? '' : 'list="slot-names" placeholder="例如：早點心"'}></label>${sid ? '' : `<datalist id="slot-names">${unused.map((x) => `<option value="${esc(x)}"></option>`).join('')}</datalist>`}`;
      const v = sid ? await ask('改餐次名稱', '會套用到所有日程和過去的紀錄。只想在這個日程用別的名稱，就移除再新增一餐。', '套用', field) : await ask('新增餐次', '例如早點心、訓練後、宵夜。', '加入', field);
      if (v == null || !ui.plan) return;
      const nm = v.trim();
      if (!nm) return planHelp('餐次要有名稱，例如「早點心」。');
      if (P.order.some((x) => x !== sid && draftName(x) === nm)) return planHelp(`這個日程已經有「${nm}」。`);
      if (sid) {
        if (P.fresh[sid]) P.fresh[sid].name = nm; else if (nm !== slotName(sid)) P.names[sid] = nm; else delete P.names[sid];
        rerenderPlan(`[data-slot-name="${sid}"]`);
      } else {
        const id = Object.keys(state.slots).find((x) => state.slots[x].name === nm && !P.order.includes(x)) || 's-' + uid();
        if (!state.slots[id]) P.fresh[id] = { name: nm, icon: guessIcon(nm) };
        P.order.push(id); P.meals[id] = {}; P.open = id;
        rerenderPlan(`[name="${id}.${CATS[0].id}"]`);
        $(`[data-slot-open="${id}"]`).scrollIntoView({ block: 'center' });
      }
    }
    if (d.editPlan) planOpen(d.editPlan);
    if (d.newPlan !== undefined) planOpen('new');
    if (d.deletePlan) {
      const p = planById(d.deletePlan);
      const ok = await ask('刪除日程', `排到「${esc(p.name)}」的日子會改用「${esc(state.plans.find((x) => x !== p).name)}」，已記的紀錄不受影響。`, '刪除');
      if (ok) {
        const fallback = state.plans.find((x) => x !== p).id;
        state.plans = state.plans.filter((x) => x !== p);
        state.week = state.week.map((w) => (w === p.id ? fallback : w));
        Object.keys(state.dayPlan).forEach((k) => { if (state.dayPlan[k] === p.id) delete state.dayPlan[k]; });
        save(); planLeave(); snack(`已刪除「${p.name}」`, false);
      }
    }
    if (d.reset !== undefined) {
      const ok = await ask('清除資料', '所有紀錄、目標和自訂商品都會重設成示範資料，兩份設計稿共用這份資料。', '清除');
      if (ok) { state = migrate(seed()); ui.plan = null; save(); ui.diaryDate = today(); ui.onboardStep = 0; location.hash = '#welcome'; render(); }
    }
  });

  // tab keyboard (arrow keys)
  // 課表的組數、次數、重量：點進去就選取，直接打就蓋掉
  document.addEventListener('focusin', (e) => { const el = e.target; if (el.matches?.('form[data-routine] .pslot__grid input')) requestAnimationFrame(() => { if (document.activeElement === el) el.select(); }); });
  document.addEventListener('keydown', (e) => {
    // 課表裡按 Enter 跳到下一格，不直接儲存；選字中的 Enter 交給輸入法
    if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229 && e.target.matches?.('form[data-routine] input')) {
      e.preventDefault();
      const all = [...e.target.form.querySelectorAll('input')], next = all[all.indexOf(e.target) + 1];
      if (next) next.focus(); else e.target.blur();
      return;
    }
    const tab = e.target.closest?.('.tabbar [role="tab"]');
    if (!tab) return;
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    const tabs = $$('.tabbar [role="tab"]');
    const next = tabs[(tabs.indexOf(tab) + d + tabs.length) % tabs.length];
    next.click(); next.focus();
  });

  /* ---------- chart tips：滑過或點圖表，顯示那一點的日期和數字 ---------- */
  const TIP = 'svg[data-tip]';
  let tipOn = null; // { svg, pts, i }
  const pickHr = (svg) => { const id = svg.dataset.hrPick?.split(' ')[tipOn?.i]; if (id) { tr.hrw = id; render(); return true; } return false; }; // 運動心率：選那一次
  const hideTip = () => { tipOn?.svg.querySelector('.ctip')?.remove(); tipOn = null; };
  const showTip = (svg, i, say = false) => {
    if (tipOn?.svg !== svg || !svg.querySelector('.ctip')) { hideTip(); tipOn = { svg, pts: JSON.parse(svg.dataset.tip), i: -1 }; }
    const pt = tipOn.pts[i];
    if (!pt || tipOn.i === i) return;
    tipOn.i = i;
    svg.querySelector('.ctip')?.remove();
    const [x, y, ...lines] = pt, W = svg.viewBox.baseVal.width, small = svg.viewBox.baseVal.height < 100;
    const el = (name, attrs, text) => { const n = document.createElementNS('http://www.w3.org/2000/svg', name); Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); if (text != null) n.textContent = text; return n; };
    const g = el('g', { class: 'ctip', 'aria-hidden': 'true' }), box = el('g', {}), h = 16 + lines.length * 17;
    const texts = lines.map((t, k) => el('text', { class: k === 1 ? 'ctip__v' : 'ctip__t', x: 10, y: 20 + k * 17 }, t));
    const rect = el('rect', { class: 'ctip__box', width: 1, height: h, rx: 8 });
    box.append(rect, ...texts);
    g.append(el('line', { class: 'ctip__line', x1: x, x2: x, y1: small ? 0 : 4, y2: svg.dataset.tipB }), el('circle', { class: 'ctip__dot', cx: x, cy: y, r: 5 }), box);
    svg.append(g);
    // 放在線的旁邊，不蓋住那一點；靠右半邊就放左邊。小圖放在圖的上方
    const w = Math.ceil(Math.max(...texts.map((t) => t.getComputedTextLength()))) + 20, left = Math.min(W - w, Math.max(0, x > W / 2 ? x - w - 10 : x + 10));
    rect.setAttribute('width', w);
    box.setAttribute('transform', `translate(${left} ${small ? -h - 4 : -10})`);
    if (say) { // 用鍵盤選的時候念出來；卡片打開時，外面的內容不會被念，所以放在同一層
      const host = svg.closest('dialog') || document.body;
      let live = host.querySelector(':scope > [data-tip-say]');
      if (!live) { live = document.createElement('p'); live.className = 'visually-hidden'; live.dataset.tipSay = ''; live.setAttribute('aria-live', 'polite'); host.append(live); }
      live.textContent = lines.join('，');
    }
  };
  const tipAt = (svg, clientX) => {
    const r = svg.getBoundingClientRect(), x = ((clientX - r.left) / r.width) * svg.viewBox.baseVal.width, pts = tipOn?.svg === svg ? tipOn.pts : JSON.parse(svg.dataset.tip);
    showTip(svg, pts.reduce((b, p, i) => (Math.abs(p[0] - x) < Math.abs(pts[b][0] - x) ? i : b), 0));
  };
  document.addEventListener('pointerdown', (e) => { const svg = e.target.closest?.(TIP); if (svg) tipAt(svg, e.clientX); else hideTip(); });
  // 觸控時事件會一直送到一開始按的那張圖；上下滑是捲頁，由瀏覽器接手（CSS 的 touch-action）
  document.addEventListener('pointermove', (e) => {
    const svg = e.target.closest?.(TIP);
    if (svg) tipAt(svg, e.clientX);
    else if (e.pointerType === 'mouse' && tipOn && document.activeElement !== tipOn.svg) hideTip();
  });
  document.addEventListener('pointercancel', hideTip); // 變成捲頁了
  document.addEventListener('click', (e) => { const svg = e.target.closest?.('[data-hr-pick]'); if (svg && tipOn?.svg === svg) pickHr(svg); });
  document.addEventListener('focusin', (e) => { if (e.target.matches?.(TIP) && tipOn?.svg !== e.target) showTip(e.target, JSON.parse(e.target.dataset.tip).length - 1, true); });
  document.addEventListener('focusout', (e) => { if (e.target.matches?.(TIP)) hideTip(); });
  document.addEventListener('keydown', (e) => {
    if (!e.target.matches?.(TIP)) return;
    if (e.key === 'Enter' && pickHr(e.target)) { const svg = $('[data-hr-pick]'); svg?.focus({ preventScroll: true }); return; }
    const n = JSON.parse(e.target.dataset.tip).length, i = tipOn?.svg === e.target ? tipOn.i : n - 1;
    const to = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: n - 1 }[e.key];
    if (to == null) return;
    e.preventDefault();
    showTip(e.target, Math.min(n - 1, Math.max(0, to)), true);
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

  syncClock(); // 重新整理後接著倒數
  // 離線快取（PWA）：只在 HTTPS 或 localhost 啟用
  if ('serviceWorker' in navigator && window.isSecureContext) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();
