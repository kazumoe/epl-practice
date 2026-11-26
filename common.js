// e+型 練習サイト共通の道具（通信は一切しない。状態はこの端末のブラウザの中だけに保存）
// 画面の部品の名前（uji.id・vsekisyuSentaku0・GB1101_LOGIN など）は、本物のスマホの画面（2026/11/22〜24 の記録）にそろえてある。
// 見た目・名前は架空の「れんしゅうチケット」。本物のサイトとは関係ない
window.EP = (() => {
  const K = (k) => 'eppractice:' + k;
  const get = (k, d) => { try { const v = localStorage.getItem(K(k)); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(K(k), JSON.stringify(v)); } catch (e) {} };
  const del = (k) => { try { localStorage.removeItem(K(k)); } catch (e) {} };

  const DEFAULT = {
    delaySec: 30,          // 開始ボタンから発売までの秒数
    show: 'band',          // 'band'＝サンプルバンド（ふつうの公演）／'fes'＝サンプルフェス（アリーナVIP・一般は完売、注釈付き一般指定席を追加で売る）
    form: 'normal',        // fes の受付の出方：'add'＝①完売の受付に席種が足される（公演ページは「予定枚数終了」のまま）／'new'＝②注釈付きの新しい受付ができる／'other'＝③別の公演ページで売る（公式サイトのリンクからだけ行ける）
    layout: 'sp',          // 'sp'＝席種を選ぶと画面が読み直されて枚数の欄が出る（スマホ）／'pc'＝最初から枚数の欄がある
    seats: 'two',          // band のとき：'two'＝アリーナ立見・スタンド指定席／'one'＝ALL STANDING だけ（最初から選ばれている）
    stock: 'plenty',       // 'plenty'＝たっぷり／'only1'＝各席1枚だけ（2枚は取れず1枚なら取れる）／'soldout'＝完売→戻る／'failFirst'＝最初の1回だけ取れない／'flash'＝瞬殺（発売から数秒で売り切れ→戻る）
    soldAfterSec: 15,      // 'flash' のとき、発売から何秒で売り切れるか
    restockSec: 60,        // 'soldout'・'flash' のとき、発売から何秒で席が戻るか（本物は確認画面で止まった席が5分ほどで戻る）
    maxCount: 4,           // 1回の申込みで選べる枚数（本物：2枚まで・4枚までなど）
    receive: 'smart',      // 受取方法：'smart'＝スマチケだけ／'store'＝ファミリーマート・セブン-イレブン店頭発券だけ／'both'＝両方
    preAccess: false,      // 発売前でも公演ページの「次へ」が押せて、申込み画面まで行ける（先にログインする練習）
    busyRate: 0,           // 公演ページを開いたとき「混雑のお知らせ」になる確率（%）
    loadMin: 300,          // 画面を移るときの待ち時間（ミリ秒）。本物は 0.3〜3秒ほど
    loadMax: 1800,
    idleMin: 15,           // ログイン済みの申込み画面で、この分数を過ぎてから押すと中断される（本物は約9分でも大丈夫だった）
    reloadError: true,     // ログイン後の画面で再読み込み・戻るをすると「画面遷移エラー」（本物と同じ）
    agreeModal: false,     // 公演ページの「次へ」のあとに同意の小窓（☑ 各種注意事項に同意します → 小窓の「次へ」）が出る
    startAt: 0,
  };
  const cfg = () => Object.assign({}, DEFAULT, get('cfg', {}));
  const launched = () => { const c = cfg(); return !!c.startAt && Date.now() >= c.startAt; };
  const isFes = () => cfg().show === 'fes';

  // 練習公演の興行コード（案内板の EVENTS と対応）。サンプルフェスは 999991（1枚だけ・「注釈」を先に）
  const KG = () => (isFes() ? '999991' : '999990');

  // 席種。fixed0＝いつも×（完売した席種）
  const SEATS = {
    two: [{ cd: '0312/999/03', name: 'アリーナ立見', price: '16,500' }, { cd: '0912/999/01', name: 'スタンド指定席', price: '16,500' }],
    one: [{ cd: '0101/999/01', name: 'ＡＬＬ ＳＴＡＮＤＩＮＧ', price: '5,000' }],
    fesOld: [{ cd: '0301/999/01', name: 'アリーナＶＩＰ指定席', price: '14,000', fixed0: true }, { cd: '0302/999/01', name: '一般指定席', price: '11,000', fixed0: true }],
    fesNote: [{ cd: '0303/999/01', name: '注釈付き一般指定席', price: '9,900' }],
  };
  // 受付（uk）ごとの席種。fes の 'add' は発売後に注釈付きが足される。'new' は注釈付きの受付（uk='new'）だけ注釈付き
  // 'other'（③）は別の公演ページ（detail.html?p=other）の受付（uk='other'）だけ注釈付き。もとの公演ページ・受付には足されない
  const seats = (uk) => {
    const c = cfg();
    if (c.show !== 'fes') return SEATS[c.seats] || SEATS.two;
    if (c.form === 'new' || c.form === 'other') return uk === 'new' || uk === 'other' ? SEATS.fesNote : SEATS.fesOld;
    return launched() ? SEATS.fesOld.concat(SEATS.fesNote) : SEATS.fesOld;
  };
  const allSeats = () => (isFes() ? SEATS.fesOld.concat(SEATS.fesNote) : SEATS[cfg().seats] || SEATS.two);
  const seatOf = (cd) => allSeats().find((x) => x.cd === cd);

  // 申込みの状態（ログイン済みか、支払・受取が決まっているか、押さえている席など）
  const state = () => Object.assign({ cart: {}, loggedIn: false, payReady: false, pay: null, hold: null, failedOnce: false, cntShown: false, orderAt: 0, uk: 'main' }, get('st', {}));
  const save = (s) => set('st', s);

  // 在庫（発売のときに作る）
  const initStock = () => {
    const c = cfg();
    const n = { plenty: 99, only1: 1, soldout: 0, failFirst: 99, flash: 6 }[c.stock] ?? 99;
    const stock = {};
    allSeats().forEach((x) => { stock[x.cd] = x.fixed0 ? 0 : n; });
    set('stock', stock); del('restocked'); del('flashed');
  };
  const stockOf = (cd) => {
    const c = cfg();
    const stock = get('stock', {});
    const t = Date.now();
    const target = allSeats().filter((x) => !x.fixed0)[0];
    // 瞬殺：発売から soldAfterSec 秒でほかの人に取られて0に
    if (c.stock === 'flash' && launched() && !get('flashed', false) && t >= c.startAt + c.soldAfterSec * 1000) {
      allSeats().forEach((x) => { stock[x.cd] = 0; }); set('stock', stock); set('flashed', true);
    }
    // 完売・瞬殺 → しばらくすると、手放された席が戻ってくる（本物の「完売後30分は諦めない」）
    if ((c.stock === 'soldout' || c.stock === 'flash') && launched() && !get('restocked', false) && t >= c.startAt + c.restockSec * 1000) {
      stock[target.cd] = 2; set('stock', stock); set('restocked', true);
    }
    const s = seatOf(cd);
    if (s && s.fixed0) return 0;
    return Number(stock[cd] || 0);
  };
  const takeStock = (cd, n) => { const s = get('stock', {}); s[cd] = Math.max(0, Number(s[cd] || 0) - n); set('stock', s); };
  const giveStock = (cd, n) => { const s = get('stock', {}); s[cd] = Number(s[cd] || 0) + n; set('stock', s); };
  const mark3 = (n) => (n >= 5 ? '○' : n >= 1 ? '△' : '×');

  // 時間の記録（完了画面で一覧にする）
  // 同じ操作を続けて押したとき（読み込み待ちの間の連打）は1回だけ数える
  const mark = (name) => { const m = get('marks', []); const l = m[m.length - 1]; if (l && l.name === name && Date.now() - l.t < 5000) return; m.push({ name, t: Date.now() }); set('marks', m); };
  const flowStart = () => { if (!get('flowStart', 0)) { set('flowStart', Date.now()); mark('受付中の公演ページを開いた'); } };

  const chance = (pct) => Math.random() * 100 < Number(pct || 0);
  const rand = (a, b) => a + Math.random() * (b - a);
  // 画面を移る（本物と同じく、サーバーの返事を待つ時間がある）
  let going = false;
  const go = (url) => {
    if (going) return; // 読み込み待ちの間にもう一度押しても、送るのは1回だけ
    going = true;
    const c = cfg();
    const bar = document.createElement('div');
    bar.className = 'ep-loading'; bar.textContent = '読み込み中…';
    document.body.appendChild(bar);
    setTimeout(() => { location.href = url; }, rand(Number(c.loadMin), Number(c.loadMax)));
  };
  window.addEventListener('pageshow', () => { going = false; document.querySelectorAll('.ep-loading').forEach((e) => e.remove()); });

  const pad = (n) => String(n).padStart(2, '0');
  const W = ['日', '月', '火', '水', '木', '金', '土'];
  // 本物の「受付期間:2026/7/18(土)10:00～」と同じ書き方（練習では秒まで）
  const fmtStart = (ms) => { const d = new Date(ms); return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}(${W[d.getDay()]})${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };
  const isoLocal = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };

  const reset = () => { ['st', 'marks', 'flowStart', 'stock', 'restocked', 'flashed'].forEach(del); };

  // 練習の公式サイト（official.html）の「注釈付き一般指定席」のリンク。発売から officialLag 秒たつと入る（本番の公式サイトの更新の遅れ）
  // ①足される型・②新しい受付型は公演ページ（detail.html）、③別ページ型は別の公演ページ（detail.html?p=other）。まだ入っていなければ null
  // ※ sos26-chushaku（e+で待つ見張り）は、この計算を localStorage から同じように行う（eppractice:cfg・eppractice:officialLag）
  const officialLink = () => {
    const c = cfg();
    if (!c.startAt || Date.now() < c.startAt + Number(get('officialLag', 5)) * 1000) return null;
    return c.form === 'other' ? 'detail.html?p=other' : 'detail.html';
  };

  // 練習の受付開始を案内板に教える（本物で EVENTS の start に書くのと同じ役目。公演ページに出ない形の練習用）
  (() => {
    const c = cfg();
    if (!c.startAt || !document.head) return;
    const m = document.createElement('meta');
    m.name = 'eg-practice-start'; m.content = isoLocal(c.startAt);
    document.head.appendChild(m);
  })();
  // 興行コードの欄を、練習公演に合わせる（各ページの最後で呼ぶ）
  const fixKg = () => document.querySelectorAll('input[name="kgCd"]').forEach((i) => { i.value = KG(); });

  // 本物と同じく、ログイン後の画面で 再読み込み・戻る をすると「画面遷移エラー」（ログインは切れる）
  const guardReload = () => {
    const c = cfg();
    if (!c.reloadError) return false;
    const st = state();
    let nav = '';
    try { nav = (performance.getEntriesByType('navigation')[0] || {}).type || ''; } catch (e) { /* 何もしない */ }
    if (st.loggedIn && (nav === 'reload' || nav === 'back_forward')) {
      if (st.hold) { giveStock(st.hold.cd, st.hold.count); st.hold = null; }
      st.loggedIn = false; st.payReady = false; save(st);
      mark('画面遷移エラー（再読み込み・戻る）');
      location.replace('seni_error.html');
      return true;
    }
    return false;
  };

  // 個人情報を残さないため、ページを離れるとき・「戻る」で表示し直したときに入力欄を空にする
  const wipe = () => document.querySelectorAll('input[type=text], input[type=email], input[type=password]').forEach((i) => { i.value = ''; });
  window.addEventListener('pagehide', wipe);
  window.addEventListener('pageshow', (e) => { if (e.persisted) wipe(); });

  return { get, set, del, KG, cfg, launched, isFes, seats, allSeats, seatOf, state, save, initStock, stockOf, takeStock, giveStock, mark3, mark, flowStart, chance, rand, go, fmtStart, isoLocal, reset, pad, fixKg, guardReload, officialLink };
})();
