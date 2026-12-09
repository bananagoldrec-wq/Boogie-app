// Testa a sincronização da agenda de Rafa Pinta entre dois "aparelhos"
// (contextos separados = acessos anônimos diferentes): A marca um
// compromisso, B recebe e edita, A recebe a edição e apaga, e um terceiro
// aparelho novo confere que a agenda ficou como estava. Apaga no começo
// qualquer sobra de teste ("TESTE sync"). Precisa do Playwright.
// Uso: node rafapinta/tools/teste-sincronizacao.js [url]
const { chromium } = require('playwright');
const URL_APP = process.argv[2] || 'https://bananagoldrec-wq.github.io/Boogie-app/rafapinta/';
const t0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a);

async function device(browser, name) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('dialog', (d) => d.accept());
  page.on('pageerror', (e) => log(name, 'PAGEERROR', String(e)));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') log(name, 'console', m.type(), m.text().slice(0, 200)); });
  await page.goto(URL_APP, { waitUntil: 'load' });
  await page.fill('#login-password', 'rafapinta');
  await page.click('#login-form button[type=submit]');
  await page.waitForSelector('#sync-dot.is-cloud', { state: 'attached', timeout: 30000 });
  await page.click('.tab[data-tab=calendario]');
  const uid = await page.evaluate(() => new Promise((res) => {
    const r = indexedDB.open('firebaseLocalStorageDb');
    r.onsuccess = () => {
      try {
        const tx = r.result.transaction('firebaseLocalStorage', 'readonly');
        const q = tx.objectStore('firebaseLocalStorage').getAll();
        q.onsuccess = () => res((q.result.find((x) => x.value && x.value.uid) || {}).value?.uid || '?');
        q.onerror = () => res('?');
      } catch (e) { res('?'); }
    };
    r.onerror = () => res('?');
  }));
  log(name, 'conectado na nuvem, uid', uid.slice(0, 8) + '…', 'anônimo');
  return { ctx, page, uid };
}


async function closePanel(page) {
  // o salvar/apagar reabre o dia quando a nuvem confirma: fecha até ficar
  // fechado por 2 s seguidos
  let calm = 0;
  for (let i = 0; i < 40 && calm < 2000; i++) {
    const hidden = await page.evaluate(() => document.getElementById('day-panel').hidden);
    if (hidden) calm += 250; else { calm = 0; await page.keyboard.press('Escape'); }
    await page.waitForTimeout(250);
  }
  if (calm < 2000) throw new Error('painel não fechou');
}
async function deleteTests(page, name) {
  for (let i = 0; i < 10; i++) {
    const row = await page.$('#upcoming .item[data-kind=ev]:has-text("TESTE sync") [data-act=open]');
    if (!row) return;
    await row.click();
    await page.click('#e-delete');
    await closePanel(page);
    log(name, 'apagou um compromisso de teste');
  }
}

const state = (page) => page.evaluate(() => {
  const raw = JSON.parse(localStorage.getItem('rafapinta_local_v1') || '{}');
  const st = raw.stored || {};
  return {
    events: Object.values(st.events || {}).map((e) => e.titulo),
    tracks: Object.keys(st.tracks || {}).length,
    milestones: Object.keys(st.milestones || {}).length,
    upcoming: document.getElementById('upcoming').innerText.trim().slice(0, 80),
    chips: document.querySelectorAll('#cal-grid .cal-chip').length,
  };
});

const waitText = async (page, text, present, ms = 20000) => {
  const start = Date.now();
  await page.waitForFunction(([t, p]) => document.getElementById('upcoming').innerText.includes(t) === p, [text, present], { timeout: ms });
  return Date.now() - start;
};

(async () => {
  const browser = await chromium.launch();
  const A = await device(browser, 'A');
  const B = await device(browser, 'B');
  log('contas diferentes:', A.uid !== B.uid && A.uid !== '?');
  await deleteTests(A.page, 'A');
  await B.page.waitForTimeout(2500);
  log('A no início:', JSON.stringify(await state(A.page)));
  log('B no início:', JSON.stringify(await state(B.page)));

  // A marca um compromisso daqui a 2 dias
  const day = await A.page.evaluate(() => {
    const d = new Date(); d.setDate(d.getDate() + 2);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  if (!(await A.page.$(`#cal-grid [data-day="${day}"]`))) await A.page.click('#next-month');
  await A.page.click(`#cal-grid [data-day="${day}"]`);
  await A.page.fill('#e-titulo', 'TESTE sync (criado em A)');
  await A.page.fill('#e-hora', '15:00');
  await A.page.click('#e-save');
  log('A criou o compromisso em', day);
  await closePanel(A.page);
  log('B recebeu em', await waitText(B.page, 'TESTE sync (criado em A)', true), 'ms');

  // B edita
  await B.page.click('#upcoming .item[data-kind=ev] [data-act=open]');
  await B.page.fill('#e-titulo', 'TESTE sync (editado em B)');
  await B.page.click('#e-save');
  await closePanel(B.page);
  log('B editou');
  log('A recebeu a edição em', await waitText(A.page, 'TESTE sync (editado em B)', true), 'ms');

  // A apaga (limpa o teste)
  await A.page.click('#upcoming .item[data-kind=ev] [data-act=open]');
  await A.page.click('#e-delete');
  await closePanel(A.page);
  log('A apagou');
  log('B viu sumir em', await waitText(B.page, 'TESTE sync', false), 'ms');

  // um terceiro aparelho, do zero, confere que a agenda ficou vazia
  await new Promise((r) => setTimeout(r, 1500));
  const C = await device(browser, 'C (novo)');
  await new Promise((r) => setTimeout(r, 1500));
  log('C no fim:', JSON.stringify(await state(C.page)));
  log('A no fim:', JSON.stringify(await state(A.page)));
  log('B no fim:', JSON.stringify(await state(B.page)));
  await browser.close();
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
