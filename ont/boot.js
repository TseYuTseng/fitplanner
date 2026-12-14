/* 在畫面出現前套用主題與強調色，避免閃一下。
   放在獨立檔案，是因為安全規則（Content-Security-Policy）不允許頁面裡直接寫程式。 */
document.documentElement.classList.add('js');
try {
  const t = localStorage.getItem('fitplanner-ont-theme');
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
  const h = { green: 150, teal: 195, blue: 255, orange: 55, rose: 10 }[localStorage.getItem('fitplanner-ont-accent')];
  if (h) document.documentElement.style.setProperty('--hue', h);
} catch { /* 讀不到設定就用預設 */ }
