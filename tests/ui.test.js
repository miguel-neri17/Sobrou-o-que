// Testes de comportamento e medidas em um navegador real (Edge, Chrome ou Chromium). Uso: npm run test:ui
const puppeteer = require('puppeteer-core');
const path = require('path');
const { pathToFileURL } = require('url');
const { acharNavegador } = require('../scripts/browser');
const SITE = pathToFileURL(path.resolve(__dirname, '..', 'index.html')).href;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails++; };

function dados(renda) {
  const now = new Date(), key = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
  const items = [
    { id: 'a1', d: 3, cat: 'alimentacao', desc: 'Mercado', v: 220 },
    { id: 'a2', d: 5, cat: 'alimentacao', desc: 'Lanche', v: 85 },
    { id: 'a3', d: 6, cat: 'transporte', desc: 'Passe do ônibus', v: 120 },
    { id: 'a4', d: 9, cat: 'lazer', desc: 'Cinema com a turma', v: 160 },
    { id: 'a5', d: 10, cat: 'assinaturas', desc: 'Assinatura de música', v: 21.9 },
    { id: 'a6', d: 11, cat: 'estudos', desc: 'Livro de cálculo', v: 70 },
    { id: 'a7', d: 12, cat: 'outros', desc: 'Presente', v: 45 },
  ];
  const weeks = [[0, 2, 1.5, 0, 2, 1, 0, 0], [0, 1, 2, 2, 1.5, 0, 3, 0], [0, 0, 1, 1, 1, 0, 0, 0], [1, 2, 2, 3, 2, 1, 0, 0]];
  return JSON.stringify({ meta: 10, months: { [key]: { renda, items, weeks, nota: null, grades: [] } } });
}

async function abrir(browser, w, h, renda) {
  const ctx = await browser.createBrowserContext(); // contexto limpo: sem contas de cenários anteriores
  const page = await ctx.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: w < 700, hasTouch: w < 700 });
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(SITE, { waitUntil: 'networkidle2' });
  await page.evaluate(() => { location.hash = '#cadastro'; }); await sleep(200);
  await page.type('#cUser', 'ana'); await page.type('#cPass', 'segredo1'); await page.type('#cPass2', 'segredo1');
  await page.click('#cForm .go');
  await page.waitForFunction(() => location.hash === '#inicio', { timeout: 15000 });
  await page.evaluate((j) => localStorage.setItem('sobrou-v2-ana', j), dados(renda));
  return { page, errs };
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: acharNavegador(),
    headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'],
  });

  // ---------- celular, com animações ligadas ----------
  let { page, errs } = await abrir(browser, 390, 844, 1800);
  await page.reload({ waitUntil: 'networkidle2' });
  await sleep(150);
  const meio = await page.$eval('#saldo', (e) => e.textContent);
  await sleep(1500);
  const fim = await page.$eval('#saldo', (e) => e.textContent.replace(/\s/g, ' '));
  ok(fim === 'R$1.078,10', 'a contagem termina exatamente no valor: "' + fim + '" (durante: "' + meio + '")');
  ok(await page.$eval('#hero', (e) => !e.classList.contains('is-neg')) && /Sobrou em/.test(await page.$eval('#saldoLbl', (e) => e.textContent)), 'estado normal: "Sobrou em ..."');
  const linha = await page.$eval('#saldo', (e) => ({ h: e.getBoundingClientRect().height, fs: parseFloat(getComputedStyle(e).fontSize) }));
  ok(linha.h < linha.fs * 1.5, 'o valor cabe em uma linha (altura ' + Math.round(linha.h) + 'px, fonte ' + linha.fs + 'px)');
  ok(await page.$eval('.mark-q', (e) => e.getBoundingClientRect().width > 0) && await page.$eval('.mark-x', (e) => e.getBoundingClientRect().width === 0), 'aparece o "?" e não o "!"');
  const segs = await page.$$eval('#inBar .rbar i', (l) => l.map((e) => e.className));
  ok(segs.length === 7 && segs[segs.length - 1] === 'c-sobra', 'barra da renda: 6 categorias + trecho "sobra" por último (' + segs.join(',') + ')');
  ok(await page.$eval('#inBar .rbar', (e) => e.getAttribute('role') === 'img' && /Sobrou 59,9%/.test(e.getAttribute('aria-label'))), 'barra tem texto alternativo com a divisão');

  // abas e menu
  ok(await page.$eval('.tabs', (e) => getComputedStyle(e).display !== 'none') && await page.$eval('.screen:not([hidden]) .topnav', (e) => getComputedStyle(e).display === 'none'), 'celular: abas visíveis, links do topo escondidos');
  const tb = await page.$eval('.tabs', (e) => { const r = e.getBoundingClientRect(); return { bottom: r.bottom, vh: innerHeight, pos: getComputedStyle(e).position }; });
  ok(tb.pos === 'fixed' && Math.abs(tb.bottom - tb.vh) < 1, 'abas fixas no rodapé da tela');
  await page.click('.tabs a[data-nav="financas"]'); await sleep(300);
  ok(await page.evaluate(() => location.hash) === '#financas' && await page.$eval('.tabs a[data-nav="financas"]', (e) => e.getAttribute('aria-current') === 'page') && await page.$eval('.tabs a[data-nav="inicio"]', (e) => !e.hasAttribute('aria-current')), 'tocar na aba troca de tela e marca a aba atual');
  ok(await page.$eval('.tabs a', (e) => e.getBoundingClientRect().height >= 44), 'alvo de toque das abas tem pelo menos 44px');

  const telas = ['#inicio', '#financas', '#estudos', '#investimentos'];
  for (const t of telas) {
    await page.evaluate((x) => { location.hash = x; }, t); await sleep(300);
    const sw = await page.evaluate(() => ({ s: document.documentElement.scrollWidth, w: innerWidth }));
    ok(sw.s <= sw.w, 'sem rolagem lateral em ' + t + ' (' + sw.s + ' <= ' + sw.w + ')');
  }

  await page.evaluate(() => { location.hash = '#inicio'; }); await sleep(300);
  await page.click('.screen:not([hidden]) .menubtn'); await sleep(400);
  ok(await page.evaluate(() => document.body.classList.contains('menu-open')) && await page.$eval('.screen:not([hidden]) .menubtn', (e) => e.getAttribute('aria-expanded') === 'true'), 'botão de menu abre o menu lateral');
  ok(await page.evaluate(() => document.activeElement && document.activeElement.id) === 'menuClose', 'o foco vai para o botão Fechar');
  await page.click('#menuClose'); await sleep(400);
  ok(await page.evaluate(() => !document.body.classList.contains('menu-open')), 'Fechar fecha o menu');
  await page.click('.screen:not([hidden]) .menubtn'); await sleep(300); await page.keyboard.press('Escape'); await sleep(300);
  ok(await page.evaluate(() => !document.body.classList.contains('menu-open')), 'Esc fecha o menu');

  // ocultar valores
  await page.click('#hideBtn'); await sleep(200);
  ok((await page.$eval('#saldo', (e) => e.textContent)).includes('••••'), 'ocultar valores esconde o saldo');
  await page.click('#hideBtn'); await sleep(200);

  // meta de estudos
  await page.evaluate(() => { location.hash = '#estudos'; }); await sleep(300);
  const goals = await page.$$eval('#eCols .col', (l) => l.map((e) => ({ goal: e.classList.contains('goal'), low: e.classList.contains('low') })));
  ok(goals.every((g) => g.goal) && goals.filter((g) => g.low).length === 3, 'gráfico de estudo: 4 marcas de meta, 3 semanas abaixo da meta');
  const g1 = await page.$eval('#eCols .col .t', (e) => { const a = getComputedStyle(e, '::after'); return { top: a.borderTopStyle, w: a.borderTopWidth }; });
  ok(g1.top === 'dashed', 'a marca da meta é tracejada');
  ok(await page.$eval('#eDias .col', (e) => !e.classList.contains('goal')), 'gráfico por dia não tem marca de meta');
  ok(errs.length === 0, 'sem erros no console (celular) ' + JSON.stringify(errs));
  await page.close();

  // ---------- estado "faltou" ----------
  ({ page, errs } = await abrir(browser, 390, 844, 400));
  await page.reload({ waitUntil: 'networkidle2' }); await sleep(1500);
  ok(await page.$eval('#hero', (e) => e.classList.contains('is-neg')), 'gastos acima da renda: estado "faltou"');
  ok(/Faltou em/.test(await page.$eval('#saldoLbl', (e) => e.textContent)) && (await page.$eval('#saldo', (e) => e.textContent.replace(/\s/g, ' '))) === 'R$321,90', 'mostra "Faltou em ..." com R$ 321,90');
  ok(await page.$eval('.mark-x', (e) => e.getBoundingClientRect().width > 0) && await page.$eval('.mark-q', (e) => e.getBoundingClientRect().width === 0), 'troca o "?" pelo "!"');
  ok(await page.$$eval('#inBar .rbar i.c-sobra', (l) => l.length) === 0, 'sem trecho "Sobrou" quando não sobrou');
  ok(await page.$eval('#inBar .rleg li.is-warn', (e) => /Lazer/.test(e.textContent)), 'lazer acima de 20% da renda fica sinalizado');
  await page.close();

  // ---------- celular, números grandes ----------
  ({ page, errs } = await abrir(browser, 360, 740, 987654.32));
  await page.reload({ waitUntil: 'networkidle2' }); await sleep(1500);
  const big = await page.$eval('#saldo', (e) => { const r = e.getBoundingClientRect(); return { h: r.height, fs: parseFloat(getComputedStyle(e).fontSize), t: e.textContent.replace(/\s/g, ' '), right: r.right, vw: innerWidth }; });
  ok(big.h < big.fs * 1.5 && big.right <= big.vw, 'valor grande (' + big.t + ') cabe em 360px: fonte reduzida para ' + big.fs + 'px');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'sem rolagem lateral com valor grande');
  await page.close();

  // ---------- desktop ----------
  ({ page, errs } = await abrir(browser, 1280, 800, 1800));
  await page.reload({ waitUntil: 'networkidle2' }); await sleep(1500);
  ok(await page.$eval('.tabs', (e) => getComputedStyle(e).display === 'none') && await page.$eval('.screen:not([hidden]) .topnav', (e) => getComputedStyle(e).display === 'flex'), 'desktop: abas escondidas, links no topo');
  await page.click('.screen:not([hidden]) .topnav a[data-nav="estudos"]'); await sleep(300);
  ok(await page.evaluate(() => location.hash) === '#estudos' && await page.$eval('.screen:not([hidden]) .topnav a[data-nav="estudos"]', (e) => e.getAttribute('aria-current') === 'page'), 'desktop: link do topo navega e marca a seção atual');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'desktop sem rolagem lateral');
  await page.evaluate(() => { document.querySelector('#sairSide').click(); }); await sleep(400);
  ok(await page.evaluate(() => location.hash) === '#entrar' && await page.$eval('.tabs', (e) => getComputedStyle(e).display === 'none'), 'sair volta ao login sem mostrar abas');
  ok(await page.$eval('.screen:not([hidden]) .lg-brand', (e) => e.getBoundingClientRect().width > 400), 'login no desktop: painel verde ocupa uma coluna');
  ok(errs.length === 0, 'sem erros no console (desktop) ' + JSON.stringify(errs));
  await page.close();

  // ---------- login no celular ----------
  page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await page.goto(SITE, { waitUntil: 'networkidle2' }); await sleep(300);
  ok(await page.evaluate(() => location.hash) === '#entrar' && await page.$eval('.tabs', (e) => getComputedStyle(e).display === 'none'), 'celular, sem login: tela de entrada, sem abas');
  ok(await page.$eval('.screen:not([hidden]) .lg-brand', (e) => e.getBoundingClientRect().width >= 389 && e.getBoundingClientRect().height < 160), 'login no celular: faixa verde no topo');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'login sem rolagem lateral');
  ok(await page.$eval('#demoBtn', (e) => getComputedStyle(e).paddingTop === '0px'), 'o botão de exemplo não herda o espaçamento do parágrafo "Ainda não tem conta" (ambos têm a classe alt)');
  await page.close();

  // ---------- movimento: um desvanecer único na entrada das telas ----------
  ({ page, errs } = await abrir(browser, 390, 844, 1800));
  await page.evaluate(() => { location.hash = '#financas'; }); await sleep(30);
  const ent = await page.evaluate(() => {
    const s = document.querySelector('.screen:not([hidden])');
    return { tela: getComputedStyle(s).animationName, dur: getComputedStyle(s).animationDuration, cartao: getComputedStyle(s.querySelector('.card')).animationName };
  });
  ok(ent.tela === 'fade' && ent.dur === '0.15s' && ent.cartao === 'none', 'a tela entra com UM desvanecer de 150 ms, e os cartões não têm animação própria (' + ent.tela + ' ' + ent.dur + ', cartão: ' + ent.cartao + ')');

  // ---------- toque: alvos de 44 px nos botões pequenos, mínimo de 24 px nos links soltos e na caixa de marcar ----------
  await page.evaluate(() => { location.hash = '#estudos'; }); await sleep(300);
  const alvos = await page.evaluate(() => {
    const m = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return Math.round(Math.min(r.width, r.height)); };
    return { mais: m('#mMais'), mes: m('#estudos [data-step="1"]'), link: m('#estudos .card .link, #inicio .card .link') };
  });
  ok(alvos.mais >= 44 && alvos.mes >= 44, 'celular: botões "+" e de mês têm pelo menos 44 px de toque (' + alvos.mais + ' e ' + alvos.mes + ')');
  await page.evaluate(() => { location.hash = '#inicio'; }); await sleep(300);
  const link = await page.$eval('#inicio .card .link', (e) => Math.round(e.getBoundingClientRect().height));
  ok(link >= 24, 'celular: links soltos têm pelo menos 24 px de altura (WCAG 2.5.8): ' + link + ' px');
  await page.evaluate(() => { location.hash = '#financas'; }); await sleep(300);
  const chk = await page.$eval('#gFixo', (e) => { const r = e.getBoundingClientRect(); return Math.round(Math.min(r.width, r.height)); });
  ok(chk >= 24, 'caixa de marcar "Repetir todo mês" tem pelo menos 24 px: ' + chk + ' px');
  ok(errs.length === 0, 'sem erros no console (movimento e toque) ' + JSON.stringify(errs));
  await page.close();

  // ---------- Finanças no celular: cada lançamento do exemplo é uma linha compacta (até 90 px) ----------
  // (antes do PR 2 cada lançamento empilhava valor e botões embaixo da descrição e a tela chegava a 6.082 px; medir por linha, e
  // não a tela inteira, não depende de quantos lançamentos o exemplo tem)
  for (const largura of [390, 320]) {
    const ctxF = await browser.createBrowserContext();
    const pF = await ctxF.newPage();
    await pF.setViewport({ width: largura, height: 800, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await pF.goto(SITE, { waitUntil: 'networkidle2' });
    await pF.click('#demoBtn');
    await pF.waitForFunction(() => location.hash === '#inicio');
    await pF.evaluate(() => { location.hash = '#financas'; }); await sleep(500);
    // mede a tela (#financas), e não a página: a faixa de exemplo só existe na conta de exemplo
    const m = await pF.evaluate(() => ({ h: Math.round(document.querySelector('#financas').getBoundingClientRect().height), lateral: document.documentElement.scrollWidth > document.documentElement.clientWidth, linhas: document.querySelectorAll('#fList tr').length, maxLinha: Math.round(Math.max(...Array.from(document.querySelectorAll('#fList tr')).map((e) => e.getBoundingClientRect().height))) }));
    if (largura === 390) ok(m.linhas >= 20 && m.maxLinha <= 90, 'Finanças no celular: ' + m.linhas + ' lançamentos, a linha mais alta tem ' + m.maxLinha + ' px (limite: 90) e a tela inteira ' + m.h + ' px');
    ok(!m.lateral, 'Finanças a ' + largura + ' px sem rolagem lateral');
    await ctxF.close();
  }

  // ---------- diálogo do extrato no Chrome real: o foco não escapa nem com muitos Tab ----------
  {
    const fs = require('fs'), os = require('os');
    const hoje = new Date(), dd = '05/' + String(hoje.getMonth() + 1).padStart(2, '0') + '/' + hoje.getFullYear();
    const arq = path.join(os.tmpdir(), 'sobrou-ui-extrato.csv');
    fs.writeFileSync(arq, 'Data;Descrição;Valor\n' + dd + ';Mercado;-12,50\n', 'utf8');
    ({ page, errs } = await abrir(browser, 1280, 800, 1800));
    await (await page.$('#extFile')).uploadFile(arq);
    await page.waitForSelector('#extPanel:not([hidden])', { timeout: 5000 });
    const dentro = () => page.evaluate(() => !!(document.activeElement && document.activeElement.closest('#extPanel')));
    let escapou = 0;
    for (let i = 0; i < 14; i++) { await page.keyboard.press('Tab'); if (!(await dentro())) escapou++; }
    for (let i = 0; i < 8; i++) { await page.keyboard.down('Shift'); await page.keyboard.press('Tab'); await page.keyboard.up('Shift'); if (!(await dentro())) escapou++; }
    ok(escapou === 0, 'diálogo do extrato: em 22 Tab e Shift+Tab o foco nunca saiu dele (saiu ' + escapou + ' vezes)');
    ok(await page.evaluate(() => document.querySelector('main').inert === true && document.querySelector('.tabs').inert === true), 'diálogo aberto: o conteúdo e as abas estão realmente inertes no navegador');
    await page.keyboard.press('Escape'); await sleep(100);
    const depois = await page.evaluate(() => ({ fechado: document.querySelector('#extPanel').hidden, inerte: document.querySelector('main').inert, ativo: document.activeElement.tagName }));
    ok(depois.fechado && !depois.inerte && depois.ativo === 'H1', 'Esc fecha, libera a página e o foco cai no título da tela (' + JSON.stringify(depois) + ')');
    await page.close();
  }

  // ---------- prévia do extrato com categoria: no celular cada linha é um cartão, sem rolagem lateral nem seletor cortado ----------
  for (const larg of [390, 320]) {
    const fs = require('fs'), os = require('os');
    const hoje = new Date(), mm = String(hoje.getMonth() + 1).padStart(2, '0'), yy = hoje.getFullYear();
    const arq = path.join(os.tmpdir(), 'sobrou-ui-categorias.csv');
    fs.writeFileSync(arq, 'Data;Descrição;Valor\n' + ['COMPRA NO DEBITO IFOOD *RESTAURANTE 1234;-34,90', 'UBER *TRIP HELP.UBER.COM;-18,40', 'PIX ENVIADO FULANO DA SILVA;-50,00'].map((l, i) => '0' + (i + 2) + '/' + mm + '/' + yy + ';' + l).join('\n') + '\n', 'utf8');
    const ctxE = await browser.createBrowserContext();
    const pE = await ctxE.newPage();
    await pE.setViewport({ width: larg, height: 800, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await pE.goto(SITE, { waitUntil: 'networkidle2' });
    await pE.click('#demoBtn'); await pE.waitForFunction(() => location.hash === '#inicio');
    await (await pE.$('#extFile')).uploadFile(arq);
    await pE.waitForSelector('#extPanel:not([hidden]) .ext-cat', { timeout: 5000 });
    const m = await pE.evaluate(() => {
      const tw = document.querySelector('.ext .tw').getBoundingClientRect();
      const sels = Array.from(document.querySelectorAll('.ext-cat')).map((s) => s.getBoundingClientRect());
      return { lateral: document.documentElement.scrollWidth > document.documentElement.clientWidth || document.querySelector('.ext .tw').scrollWidth > document.querySelector('.ext .tw').clientWidth,
        cortado: sels.some((r) => r.left < tw.left - 1 || r.right > tw.right + 1), pequeno: sels.some((r) => r.height < 44), n: sels.length,
        cabecalho: getComputedStyle(document.querySelector('.ext .dtab thead')).display };
    });
    ok(!m.lateral && !m.cortado && !m.pequeno && m.n === 3 && m.cabecalho === 'none', 'extrato a ' + larg + ' px: cartões sem rolagem lateral, seletores inteiros e com 44 px de altura (' + JSON.stringify(m) + ')');
    await ctxE.close();
  }

  // ---------- exportar com senha no Chrome real (WebCrypto de verdade): cifra, recusa senha errada e abre com a certa ----------
  {
    const fs = require('fs'), os = require('os');
    const ctxS = await browser.createBrowserContext();
    const pS = await ctxS.newPage();
    const errosS = [];
    pS.on('pageerror', (e) => errosS.push(e.message));
    pS.on('dialog', (dg) => dg.accept());
    await pS.setViewport({ width: 1280, height: 800 });
    await pS.goto(SITE, { waitUntil: 'networkidle2' });
    await pS.click('#demoBtn'); await pS.waitForFunction(() => location.hash === '#inicio');
    const SENHA = 'sênha-forte-ção';
    await pS.evaluate((s) => { window.URL.createObjectURL = (b) => { window.__arq = b; return 'blob:x'; }; document.querySelector('#arqSenha').value = s; document.querySelector('#expBtn').click(); }, SENHA);
    await pS.waitForFunction(() => window.__arq, { timeout: 15000 });
    const txt = await pS.evaluate(() => window.__arq.text());
    const j = JSON.parse(txt);
    ok(j.cifrado && j.cifrado.alg === 'AES-GCM' && !txt.includes('Alimentação') && !txt.includes('"months"'), 'Chrome: o arquivo exportado com senha é cifrado e não mostra nada legível dos dados');
    const arq = path.join(os.tmpdir(), 'sobrou-ui-protegido.json');
    fs.writeFileSync(arq, txt, 'utf8');
    const importa = async (senha) => {
      await pS.evaluate((s) => { document.querySelector('#dMsg').textContent = ''; document.querySelector('#arqSenha').value = s; }, senha);
      await (await pS.$('#impFile')).uploadFile(arq);
      await pS.waitForFunction(() => document.querySelector('#dMsg').textContent !== '', { timeout: 15000 });
      return pS.evaluate(() => document.querySelector('#dMsg').textContent);
    };
    const errada = await importa('senha-errada-1');
    ok(errada.includes('Senha incorreta'), 'Chrome: senha errada é recusada (' + errada + ')');
    const certa = await importa(SENHA);
    ok(certa.includes('Dados importados') && (await pS.evaluate(() => document.querySelector('#arqSenha').value)) === '', 'Chrome: a senha certa abre o arquivo e o campo é limpo (' + certa + ')');
    ok(errosS.length === 0, 'Chrome: sem erros de JavaScript ao proteger e abrir o arquivo ' + JSON.stringify(errosS));
    await ctxS.close();
  }

  // ---------- PWA: depois da primeira visita, o app abre SEM internet (service worker, por http: ele não existe em file://) ----------
  {
    const http = require('http'), fs = require('fs');
    const raiz = path.resolve(__dirname, '..');
    const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'application/javascript', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
    const srv = http.createServer((rq, rs) => {
      const f = path.join(raiz, decodeURIComponent(rq.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
      if (!f.startsWith(raiz) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { rs.writeHead(404); rs.end(); return; }
      rs.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(rs);
    });
    await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const url = 'http://127.0.0.1:' + srv.address().port + '/';
    const ctxP = await browser.createBrowserContext();
    const pP = await ctxP.newPage();
    const falhas = [], errosP = [];
    pP.on('pageerror', (e) => errosP.push(e.message));
    pP.on('requestfailed', (r) => falhas.push(r.url().split('/').pop()));
    await pP.setViewport({ width: 390, height: 844 });
    await pP.goto(url, { waitUntil: 'networkidle2' });
    const sw = await pP.evaluate(async () => { const r = await navigator.serviceWorker.ready; return { ativo: !!r.active, guardados: (await (await caches.open('sobrou-v1')).keys()).length, tipo: (await fetch('manifest.webmanifest')).headers.get('content-type') }; });
    ok(sw.ativo && sw.guardados >= 24, 'service worker ativo e com os arquivos do app guardados (' + sw.guardados + ' arquivos)');
    ok(/manifest\+json|application\/json/.test(sw.tipo), 'o manifesto é servido com o tipo certo (' + sw.tipo + ')');
    await pP.setOfflineMode(true);
    falhas.length = 0;
    await pP.reload({ waitUntil: 'load' });
    ok(await pP.evaluate(() => !!document.querySelector('#demoBtn') && getComputedStyle(document.querySelector('.lg-name')).fontFamily.includes('Chonburi')), 'SEM internet, recarregar a página mostra o app com o estilo e as fontes');
    await pP.click('#demoBtn'); await pP.waitForFunction(() => location.hash === '#inicio', { timeout: 10000 });
    await pP.evaluate(() => { location.hash = '#analise'; }); await pP.waitForSelector('#anRows tr', { timeout: 10000 });
    ok(await pP.evaluate(() => document.querySelectorAll('#anChart svg rect').length > 0), 'SEM internet, entrar com o exemplo e abrir a Análise funciona');
    ok(falhas.length === 0 && errosP.length === 0, 'SEM internet: nenhuma requisição falhou e nenhum erro de JavaScript (' + JSON.stringify(falhas.concat(errosP)) + ')');
    await pP.setOfflineMode(false);
    await ctxP.close(); srv.close();
  }

  // ---------- computador: Estudos e Análise em colunas, e empilhados no celular ----------
  for (const [larg, lado] of [[1280, true], [390, false]]) {
    const ctxC = await browser.createBrowserContext();
    const pC = await ctxC.newPage();
    await pC.setViewport({ width: larg, height: 900, deviceScaleFactor: 1, isMobile: larg < 700, hasTouch: larg < 700 });
    await pC.goto(SITE, { waitUntil: 'networkidle2' });
    await pC.click('#demoBtn'); await pC.waitForFunction(() => location.hash === '#inicio');
    await pC.evaluate(() => { location.hash = '#estudos'; }); await sleep(400);
    const est = await pC.evaluate(() => { const r = (s) => document.querySelector(s).closest('.card').getBoundingClientRect(); const a = r('#eCols'), b = r('#eDias'); return { mesmaLinha: Math.abs(a.top - b.top) < 3, larguraA: Math.round(a.width) }; });
    ok(est.mesmaLinha === lado, 'Estudos a ' + larg + ' px: os dois gráficos de barras ' + (lado ? 'ficam lado a lado' : 'ficam empilhados') + ' (largura de um: ' + est.larguraA + ' px)');
    await pC.evaluate(() => { location.hash = '#analise'; }); await sleep(500);
    const an = await pC.evaluate(() => { const g = document.querySelector('#anChart svg').getBoundingClientRect(), t = document.querySelector('#anRows').closest('table').getBoundingClientRect(); return { lado: Math.abs(g.top - t.top) < 40 && t.left > g.right - 4, lateral: document.documentElement.scrollWidth > document.documentElement.clientWidth }; });
    ok(an.lado === lado && !an.lateral, 'Análise a ' + larg + ' px: gráfico de saldo e tabela ' + (lado ? 'lado a lado' : 'empilhados') + ', sem rolagem lateral');
    await ctxC.close();
  }

  // ---------- botão desabilitado parece desabilitado ----------
  ({ page, errs } = await abrir(browser, 390, 844, 1800));
  const des = await page.evaluate(() => { const b = document.querySelector('#extOk'); b.disabled = true; const s = getComputedStyle(b); return { op: parseFloat(s.opacity), cursor: s.cursor }; });
  ok(des.op < 1 && des.cursor !== 'pointer', 'botão desabilitado fica esmaecido e sem mãozinha (opacidade ' + des.op + ', cursor ' + des.cursor + ')');
  await page.close();

  // ---------- privacidade: nada sai do navegador, nem as fontes ----------
  {
    const ctxP = await browser.createBrowserContext();
    const pP = await ctxP.newPage();
    await pP.setViewport({ width: 390, height: 844 });
    const externas = [];
    pP.on('request', (rq) => { const u = rq.url(); if (!/^(file:|data:|blob:|about:)/.test(u)) externas.push(u); });
    await pP.goto(SITE, { waitUntil: 'networkidle2' });
    await pP.click('#demoBtn'); await pP.waitForFunction(() => location.hash === '#inicio');
    for (const t of ['financas', 'estudos', 'investimentos', 'analise', 'inicio']) { await pP.evaluate((x) => { location.hash = '#' + x; }, t); await sleep(250); }
    ok(externas.length === 0, 'privacidade: durante o uso o navegador não faz nenhum pedido a servidores de fora (' + externas.length + ' pedidos' + (externas.length ? ': ' + externas.slice(0, 3).join(' | ') : '') + ')');
    const fontes = await pP.evaluate(async () => {
      await document.fonts.ready;
      const a = await document.fonts.load('15px "IBM Plex Sans"'), b = await document.fonts.load('28px Chonburi');
      return { plex: a.length > 0, chonburi: b.length > 0, carregadas: Array.from(document.fonts).filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '')) };
    });
    ok(fontes.plex && fontes.chonburi, 'as duas fontes carregam do próprio projeto (' + JSON.stringify(fontes.carregadas) + ')');
    await ctxP.close();
  }

  // ---------- tema: sistema, claro e escuro ----------
  {
    const CLARO = 'rgb(247, 231, 206)', ESCURO = 'rgb(16, 44, 38)';
    const ctxT = await browser.createBrowserContext();
    const pT = await ctxT.newPage();
    await pT.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await pT.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);
    await pT.goto(SITE, { waitUntil: 'networkidle2' });
    await pT.click('#demoBtn'); await pT.waitForFunction(() => location.hash === '#inicio');
    const cor = () => pT.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const attr = () => pT.evaluate(() => document.documentElement.getAttribute('data-theme'));
    const escolher = async (valor) => {
      await pT.waitForSelector('.screen:not([hidden]) .menubtn', { timeout: 10000 }); // após recarregar, a tela demora a reaparecer (CI é mais lento)
      await pT.evaluate(() => { document.querySelector('.screen:not([hidden]) .menubtn').click(); }); await sleep(350);
      await pT.click('input[name="tema"][value="' + valor + '"] + span'); await sleep(120);
      await pT.evaluate(() => { document.querySelector('#menuClose').click(); }); await sleep(300);
    };
    ok(await cor() === CLARO, 'sistema claro: o app aparece claro');
    await escolher('escuro');
    ok(await cor() === ESCURO && await attr() === 'dark', 'Escuro: o app fica escuro mesmo com o sistema claro');
    await pT.reload({ waitUntil: 'networkidle2' }); await sleep(200);
    ok(await cor() === ESCURO, 'a escolha é lembrada ao recarregar a página');
    await pT.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]);
    await escolher('claro');
    ok(await cor() === CLARO && await attr() === 'light', 'Claro: o app fica claro mesmo com o sistema escuro');
    await escolher('sistema');
    ok(await cor() === ESCURO && await attr() === null, 'Sistema: volta a seguir o sistema (escuro, neste caso) e remove o atributo');
    ok(await pT.evaluate(() => document.querySelector('input[name="tema"]:checked').value) === 'sistema', 'o seletor mostra a opção escolhida');
    await ctxT.close();
  }

  // ---------- navegador antigo (sem color-mix): as alternativas de cor sólida preservam a informação ----------
  // Simula o que Safari < 16.2, Chrome < 111 e Firefox < 113 fazem: descartam toda declaração que usa color-mix().
  {
    // 1) a condição @supports (color: color-mix(...)) vira FALSA, como num navegador antigo; 2) toda declaração com color-mix() é descartada
    const css = require('fs').readFileSync(path.resolve(__dirname, '..', 'style.css'), 'utf8')
      .replace(/@supports\s*\(\s*color\s*:\s*color-mix\([^)]*\)\s*\)/g, '@supports (not (display:block))')
      .replace(/[a-z-]+\s*:[^;{}]*color-mix\([^;{}]*;?/gi, '');
    const ctxO = await browser.createBrowserContext();
    const pO = await ctxO.newPage();
    await pO.setViewport({ width: 390, height: 844 });
    await pO.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }, { name: 'prefers-reduced-motion', value: 'reduce' }]);
    await pO.goto(SITE, { waitUntil: 'networkidle2' });
    await pO.evaluate(() => Array.from(document.styleSheets).filter((s) => s.href && /style\.css$/.test(s.href)).forEach((s) => { s.disabled = true; }));
    await pO.addStyleTag({ content: css });
    ok(!/color-mix/.test(css.replace(/\/\*[\s\S]*?\*\//g, '')), '(preparo) a folha de estilo simulada não tem nenhum color-mix (fora de comentários)');
    await pO.click('#demoBtn'); await pO.waitForFunction(() => location.hash === '#inicio');
    await pO.waitForSelector('.rbar i.c-outros', { timeout: 10000 });
    const outros = await pO.$eval('.rbar i.c-outros',(e) => getComputedStyle(e).backgroundColor);
    ok(outros === 'rgb(156, 143, 126)', 'sem color-mix, "Outros" continua com o cinza quente próprio (' + outros + ')');
    await pO.evaluate(() => { location.hash = '#estudos'; }); await pO.waitForSelector('#mMais', { visible: true, timeout: 10000 });
    for (let i = 0; i < 6; i++) await pO.click('#mMais');
    await sleep(300);
    const barras = await pO.evaluate(() => ({ baixa: getComputedStyle(document.querySelector('.col.low .t i')).backgroundColor, ok: (document.querySelector('.col:not(.low) .t i') ? getComputedStyle(document.querySelector('.col:not(.low) .t i')).backgroundColor : 'nenhuma bateu a meta') }));
    ok(barras.baixa === 'rgb(103, 127, 117)' && barras.baixa !== barras.ok, 'sem color-mix, a barra abaixo da meta continua DIFERENTE da que bateu a meta (' + barras.baixa + ')');
    await pO.evaluate(() => { location.hash = '#financas'; }); await pO.waitForSelector('#gDesc', { visible: true, timeout: 10000 });
    await pO.focus('#gDesc');
    const anel = await pO.$eval('#gDesc', (e) => getComputedStyle(e).boxShadow);
    ok(anel !== 'none', 'sem color-mix, o campo em foco ainda mostra um anel (' + anel.slice(0, 40) + ')');
    await pO.evaluate(() => { const d = JSON.parse(localStorage.getItem('sobrou-v2-@exemplo')); d.budget = { lazer: 50 }; localStorage.setItem('sobrou-v2-@exemplo', JSON.stringify(d)); });
    await pO.reload({ waitUntil: 'networkidle2' });
    await pO.evaluate(() => Array.from(document.styleSheets).filter((s) => s.href && /style\.css$/.test(s.href)).forEach((s) => { s.disabled = true; }));
    await pO.addStyleTag({ content: css });
    await pO.waitForFunction(() => location.hash === '#financas'); await pO.evaluate(() => { location.hash = '#inicio'; }); await sleep(400);
    await pO.waitForFunction(() => { const e = document.querySelector('#inTips'); return e && e.closest('.tip') && e.closest('.tip').classList.contains('is-warn'); }, { timeout: 10000 }).catch(() => {}); // se nunca aparecer, o ok() abaixo falha com a mensagem certa
    const aviso = await pO.$eval('#inTips',(e) => { const t = e.closest('.tip'); return { warn: t.classList.contains('is-warn'), borda: getComputedStyle(t).borderTopColor }; });
    ok(aviso.warn && aviso.borda === 'rgb(194, 59, 59)', 'sem color-mix, o cartão de aviso ainda se destaca pela borda (' + aviso.borda + ')');
    await ctxO.close();
  }

  // ---------- "reduzir movimento": nada anima ----------
  ({ page, errs } = await abrir(browser, 390, 844, 1800));
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.evaluate(() => { location.hash = '#financas'; }); await sleep(80);
  const red = await page.evaluate(() => {
    const maior = (d) => Math.max(...d.split(',').map((x) => parseFloat(x)));
    const s = document.querySelector('.screen:not([hidden])');
    return {
      tela: getComputedStyle(s).animationName,
      botao: maior(getComputedStyle(document.querySelector('#financas .btn')).transitionDuration),
      gaveta: maior(getComputedStyle(document.querySelector('.side')).transitionDuration),
      pelicula: maior(getComputedStyle(document.querySelector('.scrim')).transitionDuration),
    };
  });
  ok(red.tela === 'none' && red.botao < 0.001 && red.gaveta < 0.001 && red.pelicula < 0.001, '"reduzir movimento": a tela não anima e botão, gaveta e película têm transição praticamente zero (' + JSON.stringify(red) + ')');
  await page.close();

  await browser.close();
  console.log(fails ? '\n' + fails + ' FALHA(S)' : '\nTUDO OK');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('ERRO NO TESTE', e); process.exit(2); });
