/* mine.js — 「醸してみる」の自分の一本（配合の計算・あなたの酒の帯・造りの変え先の畳み・小さな絵）。window.Mine だけを外に出す。
   読み込み位置：shared.js の直後（ehon.js があればその後）。配合から来た時（rice と polish がそろった URL）だけ Mine.ok が真になり、帯と畳みが出る。
   URL のキー：brew が付ける rice/polish/haze/moto/yeast/temp/fin と、各工程が「配合とちがう時・うまくいかなかった時だけ」足す
     cut＝磨き方（原形か扁平を選んだ時）／mizu＝仕込みの水（軟水か硬水を選んだ時）／aim＝めざした麹の型（できた型とちがう時）／haze0＝配合で選んだ麹の型（めざす型を変えた時）／kend＝麹の結末／moto0＝配合で選んだ酛／fin0＝配合で選んだ仕上げ方／peak＝醪のいちばん高い温度／mend＝醪の結末／how＝搾り方。 */
(function(){
'use strict';
const own = (o, k) => Object.hasOwn(o, k) ? o[k] : undefined;
/* ===== 選べる物。fx＝味わいの4項目への足し引き（50 から始める。すべて見立ての値）。c＝「なぜこの味」に出す呼び名 ===== */
const T = {
  rice: {
    yamada:  {n:'山田錦',   c:'山田錦',   fx:{aroma:8, body:6}},
    gohyaku: {n:'五百万石', c:'五百万石', fx:{aroma:4, body:-12, acid:-6, sweet:-2}},
    miyama:  {n:'美山錦',   c:'美山錦',   fx:{aroma:6, body:-8, acid:2}},
    omachi:  {n:'雄町',     c:'雄町',     fx:{aroma:-4, body:18, acid:6, sweet:4}}},
  polish: {
    daiginjo:{n:'純米大吟醸', pct:50, c:'よく磨いた米',       fx:{aroma:18, body:-12, acid:-8}},
    ginjo:   {n:'純米吟醸',   pct:60, c:'60%まで磨いた米',    fx:{aroma:6, sweet:2}},
    junmai:  {n:'純米酒',     pct:70, c:'あまり磨かない米',   fx:{aroma:-6, body:18, acid:6, sweet:6}}},
  cut: {   // 磨き方（米の頁で選ぶ。球状は URL に付けない）。扁平は、同じ精米歩合で比べた1つの試験で「味がきれいで軽快な傾向」（醸協 89(6) 1994 p.491）。精米歩合1段分より小さく動かす。原形は味を比べた資料が無いので動かさない
    gen: {n:'原形', c:'原形に磨いた米', fx:{}},
    hen: {n:'扁平', c:'扁平に磨いた米', fx:{body:-6}}},
  mizu: {   // 仕込みの水（醪の頁で選ぶ。中くらいは URL に付けない）。甘辛は教科書と試験で向きが逆なので、味は動かさない
    nan: {n:'軟水', c:'軟水', fx:{}},
    kou: {n:'硬水', c:'硬水', fx:{}}},
  haze: {
    tsuki: {n:'突き破精', c:'突き破精の麹', fx:{body:-8, aroma:6, sweet:-4}},
    sou:   {n:'総破精',   c:'総破精の麹',   fx:{body:12, sweet:8, aroma:-4}}},
  moto: {
    sokujo: {n:'速醸', c:'速醸の酛', fx:{aroma:4, body:-6, acid:-10}},
    kimoto: {n:'生酛', c:'生酛',     fx:{aroma:-4, body:14, acid:20, sweet:-4}}},
  yeast: {
    kaori: {n:'華やか系', c:'華やか系の酵母', fx:{aroma:22, body:-4, sweet:6}},
    odaya: {n:'穏やか系', c:'穏やか系の酵母', fx:{aroma:-12, body:6}}},
  temp: {
    low:  {n:'低温', c:'低い温度の発酵', fx:{aroma:16, body:-8, acid:-4}},
    high: {n:'高温', c:'高めの温度の発酵', fx:{aroma:-10, body:16, acid:8, sweet:-6}}},
  fin: {
    stable: {n:'火入れして加水', c:'火入れと加水', fx:{aroma:-4, body:-4}},
    nama:   {n:'無濾過・生・原酒', c:'搾ったままに近い仕上げ', fx:{aroma:8, body:12, acid:6, sweet:4}}}
};
const KEYS = ['rice', 'polish', 'cut', 'mizu', 'haze', 'moto', 'yeast', 'temp', 'fin'], AX = ['aroma', 'body', 'sweet', 'acid'];
const AXN = {aroma:'香り', body:'コク', sweet:'甘み', acid:'酸味'};
const PEAK = {low:12, high:16.5};   // 配合の温度 → 醪の頁の「いちばん高い温度」（play.html と同じ）

const pick = (k, r) => own(T[k], r[k] == null ? '' : r[k]);
/* 味わい4項目 6〜98 */
function meters(r){
  const m = {aroma:50, body:50, sweet:50, acid:50};
  KEYS.forEach(k => { const o = pick(k, r); if(o) for(const a in o.fx) m[a] += o.fx[a]; });
  AX.forEach(a => { m[a] = Math.max(6, Math.min(98, m[a])); });
  return m;
}
const taste = m => m.sweet >= 62 && m.acid < 56 ? '甘口' : m.sweet <= 46 || m.acid >= 64 ? '辛口' : '中口';
/* 向かう方向。label＝狙いの札、word＝できた酒の言い方 */
function bucket(r){
  const m = meters(r);
  if(r.moto === 'kimoto') return m.body >= 55 ? 'kimoto' : 'kimotoL';
  return r.fin === 'nama' && m.aroma > 58 ? 'nama' : m.aroma > 66 ? 'kaori' : m.body > 64 ? 'koku' : taste(m) === '辛口' ? 'dry' : 'bal';
}
const LABEL = {kaori:'華やか・繊細', koku:'芳醇・コク', kimoto:'複雑・力強い', kimotoL:'複雑・軽やか', nama:'フレッシュ', dry:'辛口・キレ', bal:'バランス'};
const WORD = {kaori:'香りの華やかな酒', koku:'コクのある酒', kimoto:'コクのある複雑な味の酒', kimotoL:'軽やかで複雑な味の酒', nama:'香りのよい、いきいきした酒', dry:'キレのよい辛口の酒', bal:'まとまりのよい酒'};
/* 酒の名前（並びは配合の頁と同じ） */
const words = r => [r.moto === 'kimoto' ? '生酛' : '', (pick('rice', r) || {}).n, (pick('polish', r) || {}).n, r.fin === 'nama' ? '無濾過生原酒' : ''].filter(Boolean);
const nameHTML = r => words(r).map(w => '<span style="white-space:nowrap">' + w + '</span>').join(' ');
/* なぜこの味か（1項目1行・2行まで）。狙いとちがう酒になった時は、いちばんずれた項目を、変わった工程の名前で先に言う。
   あとは 50 から離れた項目を、同じ向きに効いた物の大きい順に2つまで */
const HI = {aroma:'香りが高い', body:'コクがある', sweet:'甘みがある', acid:'酸味がきいている'}, LO = {aroma:'香りが控えめな', body:'軽い味な', sweet:'甘みが控えめな', acid:'酸味がおだやかな'};
const fx = (k, q, a) => { const o = pick(k, q); return o && o.fx[a] || 0; };
const by = (r, a, s, f) => KEYS.map(k => [pick(k, r), f(k) * s]).filter(x => x[0] && x[1] > 0).sort((x, y) => y[1] - x[1]).slice(0, 2).map(x => x[0].c).join('と');
/* p の酒とくらべて、いちばん差のある項目と、そのわけ。差が小さい時は空 */
function gap(r, p, than){
  const m = meters(r), g = meters(p), d = AX.map(a => [a, m[a] - g[a]]).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]))[0];
  if(Math.abs(d[1]) < 8) return {axis:'', text:''};
  const w = by(r, d[0], Math.sign(d[1]), k => fx(k, r, d[0]) - fx(k, p, d[0]));
  return {axis:d[0], text:than + 'より' + AXN[d[0]] + 'が' + (d[0] === 'aroma' ? (d[1] > 0 ? '高い' : w ? '控えめな' : '控えめ') : (d[1] > 0 ? '強い' : '弱い')) + (w ? 'のは、' + w + 'から。' : '。')};
}
function why(r, p, said){   // said＝もう言った項目（前の一本とくらべた所）。同じ項目を二度は言わない
  const m = meters(r), d = p ? gap(r, p, 'はじめの配合') : {axis:'', text:''}, out = d.text && d.axis !== said ? [d.text] : [];
  AX.map(a => [a, m[a] - 50]).filter(x => Math.abs(x[1]) >= 14 && x[0] !== d.axis && x[0] !== said).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])).slice(0, 2 - out.length)
    .forEach(([a, v]) => out.push((a === 'aroma' && v > 0 && v < 20 ? '香りが高めな' : (v > 0 ? HI : LO)[a]) + 'のは、' + by(r, a, Math.sign(v), k => fx(k, r, a)) + 'から。'));
  if(r.cut === 'hen' && m.body !== meters(Object.assign({}, r, {cut:''})).body && !out.some(t => t.includes(T.cut.hen.c))) out.push('扁平に磨いた分、味が少し軽くなった。');
  return out.length || said ? out : ['とくに強く出る所のない、おだやかな組み合わせ。'];
}

/* ===== URL から読む ===== */
function read(q){
const u = new URLSearchParams(q), g = k => { const v = u.get(k); return v && own(T[k] || {}, v) ? v : ''; };
const now = {}; KEYS.forEach(k => { now[k] = g(k); });                       // いまの一本（途中で変えた物は、変えた後）
const plan = Object.assign({}, now);                                          // はじめの配合
const aim = own(T.haze, u.get('aim') || '') ? u.get('aim') : now.haze;            // 麹の頁でめざした型
plan.cut = plan.mizu = '';                                                                // 配合では磨き方を決めていない＝球状
plan.haze = own(T.haze, u.get('haze0') || '') ? u.get('haze0') : aim;
if(own(T.moto, u.get('moto0') || '')) plan.moto = u.get('moto0');
if(own(T.fin, u.get('fin0') || '')) plan.fin = u.get('fin0');
const pk0 = parseFloat(u.get('peak')), peak = isFinite(pk0) && pk0 >= 7 && pk0 <= 22 ? pk0 : null;
if(peak != null && now.temp) now.temp = peak < 14.25 ? 'low' : 'high';        // 醪の頁で温度を変えた時は、近いほうで見る
return {u, now, plan, aim, peak, ok:!!(now.rice && now.polish)};
}
const {u, now, plan, aim, peak, ok} = read(location.search);
/* ===== 前の一本：できあがりの頁を開いた時に、この端末へ覚える（新しいほうから20本）。
   前に造った酒を「戻る」や読み直しで開いた時は、増やさずに、その酒より1つ古い物とくらべる。仕上げの頁から来た時だけ、同じ配合でも新しい1本と数える ===== */
function last(){
  try{
    const K = 'kura-ippon', q = location.search; let a = [];
    try{ a = JSON.parse(localStorage.getItem(K)); }catch(e){}                // 壊れた記録は、空からやり直す
    a = Array.isArray(a) ? a.filter(x => typeof x === 'string') : [];
    const nav = performance.getEntriesByType('navigation')[0], made = nav && nav.type === 'navigate' && /\/shiage(\.html)?(\?|$)/.test(document.referrer);
    let i = a.indexOf(q);
    if(i < 0 || i > 0 && made){ a.unshift(q); i = 0; }
    localStorage.setItem(K, JSON.stringify(a.slice(0, 20)));
    const p = a[i + 1] ? read(a[i + 1]) : null; return p && p.ok ? p : null;
  }catch(e){ return null; }
}

/* ===== あなたの酒の帯（道の帯のすぐ下） ===== */
let bar = null;
function say(text, r){
  if(!ok || !document.getElementById('road')) return;
  if(!bar){ bar = document.createElement('div'); bar.className = 'mine'; bar.innerHTML = '<div class="mine-in"><span class="mine-l">あなたの酒</span><b class="mine-n"></b><span class="mine-s"></span></div>'; document.getElementById('road').after(bar); }
  bar.querySelector('.mine-n').innerHTML = nameHTML(Object.assign({}, now, r)); bar.querySelector('.mine-s').textContent = text;
}
/* ===== 選び直しと失敗例を「造りを変えてみる」に畳む =====
   els＝畳む部品（元の場所から動かす。押した時の働きはそのまま）。戻り値 f(変えたか) で「配合どおりに戻す」を出し入れする */
const up = () => { const p = document.querySelector('.look-pic'); if(p && p.getBoundingClientRect().top < -40) p.scrollIntoView({behavior: Kura.motionOK() ? 'smooth' : 'auto', block:'start'}); };   // 選んだら、絵の見える所まで戻す（全工程の頁で共通）
document.addEventListener('click', e => { if(e.target.closest('.look-side .pick button')) up(); });
document.addEventListener('change', e => { if(e.target.closest('.look-side .pick')) up(); });
function fold(els, hint, reset){
  if(!ok) return function(){};
  const d = document.createElement('details'); d.className = 'others';
  d.innerHTML = '<summary>造りを変えてみる<small>' + hint + '</small></summary><div class="others-in"><p>選ぶと、あなたの酒も変わる。</p></div>';
  const box = d.querySelector('.others-in'), b = document.createElement('button');
  els.forEach(e => box.append(e)); b.type = 'button'; b.className = 'others-back'; b.textContent = '配合どおりに戻す'; b.hidden = true; box.append(b);
  document.querySelector('.look-side .pk-end').before(d);   // 選ぶ欄は、どれも絵の下の1か所に集める
  b.addEventListener('click', () => { reset(); d.querySelector('summary').focus({preventScroll:true}); up(); });
  return changed => { b.hidden = !changed; };
}
/* 次の頁への住所：いまの住所に足し引きする（null は外す） */
function href(file, o){
  const p = new URLSearchParams(location.search); for(const k in o) o[k] == null ? p.delete(k) : p.set(k, o[k]);
  return file + '?' + p.toString();
}

/* ===== 味わいの4本の棒。goal を渡すと、くらべる相手を印で重ねる（name＝その呼び名。from＝棒を相手の長さから動かす） ===== */
function bars(el, m, goal, name, from){
  const diff = goal && AX.some(a => Math.round(m[a]) !== Math.round(goal[a]));
  el.innerHTML = AX.map(a => '<div class="meter"><div class="lbl">' + AXN[a] + '</div><div class="track"><i' + (from ? ' style="width:' + Math.round(goal[a]) + '%"' : '') + ' data-w="' + Math.round(m[a]) + '"></i>' + (diff ? '<s style="left:' + Math.round(goal[a]) + '%"></s>' : '') + '</div></div>').join('') + (diff ? '<p class="meter-key"><s></s><span>' + (name || 'はじめの配合') + '</span></p>' : '');
  requestAnimationFrame(() => setTimeout(() => el.querySelectorAll('i').forEach(i => { i.style.width = i.dataset.w + '%'; }), from ? 700 : 120));
}

/* ===== 絵（部品は ehon.js） ===== */
/* 瓶の形。中心 x=0・底 y=0、高さ 340。首の太さ 20・胴の太さ 78（どれも半分の幅） */
const bottle = c => Ehon.bottle(c);
const SAKE = {stable:'#fdf8e4', nama:'#f4e4a6'};   // 無濾過は淡い黄色が残る（『日本酒の基』製法 p.86）
/* 配合の問いの小さな絵。-60〜60 の枠に描く。
   米の心白：山田錦＝線状で小さめ・五百万石＝大きい・雄町＝大粒で眼状（『日本酒の基』原料 p.23・29-30）。美山錦は形の資料が無いので、ふつうの大きさ */
function art(key, v, b, c){
  const {K, TAU} = Ehon, P = '#e79ab0';
  if(key === 'rice'){ const [a, h, x, y] = {yamada:[45, 29, 21, 4.5], gohyaku:[43, 28, 21, 14], miyama:[41, 26, 15, 8], omachi:[51, 34, 25, 17]}[v];
    c.rotate(-.22); b.shape(() => c.ellipse(0, 0, a, h, 0, 0, TAU), '#e8d6a6'); c.fillStyle = K.white; c.beginPath(); c.ellipse(2, 1, x, y, 0, 0, TAU); c.fill(); }
  else if(key === 'polish'){ const d = Math.cbrt(T.polish[v].pct / 100); c.rotate(-.22);
    c.fillStyle = K.bran; c.beginPath(); c.ellipse(0, 0, 55, 37, 0, 0, TAU); c.fill(); c.fillStyle = K.white; c.beginPath(); c.ellipse(0, 0, 55 * d, 37 * d, 0, 0, TAU); c.fill(); b.line(() => c.ellipse(0, 0, 55 * d, 37 * d, 0, 0, TAU), 4); }   // 茶色＝けずる所。大きさの比は、残る割合の立方根
  else if(key === 'haze'){ if(v === 'sou') b.koji(0, 0, -.12, 36, 23, 1, 0, 14, 9, 4);
    else { c.rotate(-.12); b.rice(46, 31, '#e8d6a6'); [[-30, -20, 9], [20, -26, 9], [2, 29, 9]].forEach(([x, y, r]) => { c.strokeStyle = K.white; c.lineWidth = 9; c.beginPath(); c.moveTo(x, y); c.lineTo(x * .22, y * .22); c.stroke(); b.moko(x, y, r + 2, 0, 3.5); }); } }   // 突き破精：表面はまばらで、中へ食い込む
  else if(key === 'moto'){ const kim = v === 'kimoto';
    c.save(); c.beginPath(); c.rect(-38, -14, 76, 52); c.clip(); c.fillStyle = K.air; c.fillRect(-38, -14, 76, 52); if(!kim) b.wave(-38, 38, 0, 2, 0, 40, '#cfe0dc'); c.restore();
    if(kim){ [[-22, 26, .2], [4, 28, -.2], [25, 24, .3], [-8, 12, -.1], [16, 10, .1]].forEach(([x, y, r]) => b.at(x, y, 1, r, () => b.rice(12, 7.5))); b.at(4, -12, 1, .32, () => { b.shape(() => c.rect(-3.5, -46, 7, 52), K.wood, 3.5); b.shape(() => c.roundRect(-14, 4, 28, 12, 3), K.wood, 3.5); }); }
    else { b.at(-14, 22, 1, 0, () => b.yeast(11)); b.at(17, 20, 1, .5, () => b.yeast(11)); b.at(0, -30, .8, 0, () => b.shape(() => { c.moveTo(0, -26); c.bezierCurveTo(6, -14, 17, -4, 17, 8); c.arc(0, 8, 17, 0, Math.PI); c.bezierCurveTo(-17, -4, -6, -14, 0, -26); c.closePath(); }, K.sugar)); }
    b.shape(() => { c.rect(-48, -18, 10, 62); c.rect(38, -18, 10, 62); c.rect(-48, 38, 96, 9); }, K.wood, 3.5); }
  else if(key === 'yeast'){ (v === 'kaori' ? [-34, -4, 26] : [-2]).forEach((x, i) => b.curl(x, v === 'kaori' ? -18 + (i % 2) * -4 : -20, v === 'kaori' ? 32 : 18, i * 1.7, P, 5)); b.at(-3, 18, 1, 0, () => b.yeast(v === 'kaori' ? 27 : 27)); }
  else if(key === 'temp'){ const h = v === 'high'; Ehon.thermo(c, b, -22, -50, 46, h ? .72 : .2, h ? 1 : 0, '', 1); (h ? [[22, 34, 12], [40, 8, 9], [16, -4, 11], [36, -30, 13]] : [[24, 32, 9], [32, 0, 6]]).forEach(([x, y, r]) => b.at(x, y, 1, 0, () => b.bub(r))); }
  else if(key === 'fin'){ const n = v === 'nama', z = n ? .31 : .27; c.save(); c.translate(0, n ? 53 : 42); c.scale(z, z); b.shape(() => { bottle(c); c.closePath(); }, SAKE[n ? 'nama' : 'stable'], 4 / z); c.restore();
    if(!n){ c.globalAlpha = .7; c.fillStyle = K.water; c.fillRect(-42, 6, 84, 38); c.globalAlpha = 1; b.line(() => { c.moveTo(-42, 6); c.lineTo(42, 6); }, 3.5); b.line(() => b.pot(-42, 42, -4, 48, 10), 4); [-34, 34].forEach((x, i) => b.curl(x, -14, 26, i * 2, K.warm, 4.5)); } }
}
function icon(cv, key, v){ cv.width = cv.height = 132; const c = cv.getContext('2d'); c.scale(1.1, 1.1); c.translate(58, 58); c.lineCap = c.lineJoin = 'round'; art(key, v, Ehon.brush(c, false, .7), c); }

window.Mine = {ok, now, plan, aim, peak, u, last, gap, own, T, KEYS, PEAK, meters, taste, bucket, LABEL, WORD, words, nameHTML, why, say, fold, href, bars, bottle, SAKE, icon};
})();
