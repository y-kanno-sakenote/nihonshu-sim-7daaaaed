// 酒母の微生物生態系エンジン（生酛・速醸）
// 菌どうしを直接つなぐ係数は置かない。菌は環境（品温・糖・硝酸・亜硝酸・酸度/pH・ペプチド・アルコール）を変え、
// 各菌の増殖と死滅は環境だけで決まる。菌の入れ替わり・共存・早湧き・湧き遅れはその結果として出てくる。
// 出典：赤本『清酒製造技術』第Ⅵ章、醸造協会誌（佐藤2016 111:167、溝口2013 108:382、藤原2013 108:767、山本1989 84:118）。
// 抽出記録：sources/extract_F_kimoto.md。数値の根拠は各係数のコメントを参照。
// Node（require）でもブラウザ（<script> → window.MotoEco）でも動く。
(function () {

// ---- 乱数（種で再現できる）----
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const lerp = (a, b, u) => a + (b - a) * u;
const logU = (lo, hi, u) => Math.pow(10, lerp(Math.log10(lo), Math.log10(hi), u));
const hill = (x, k, n) => x <= 0 ? 0 : 1 / (1 + Math.pow(k / x, n));   // x が k を超えると効く
const below = (x, k, n) => 1 - hill(x, k, n);                            // x が k を超えると止まる
const q10 = (Q, T, Tref) => Math.pow(Q, (T - Tref) / 10);

// ---- 化学 ----
// 酸度→pH：佐藤2016 Fig.1 の組（酸度0.1→pH6.0、0.3→5.3、0.8→4.5、1.6→4.1、3.2→4.05）に合わせた式
const pHof = acid => 3.9 + 2.3 * Math.exp(-acid / 0.6);
// 亜硝酸の非酵素的消失（1次反応）：佐藤2016 Fig.2B、10℃の k（1/h）。pH が下がるほど桁違いに速い
const NO2K = [[3.0, 0.335], [4.0, 0.068], [4.5, 0.020], [5.0, 0.002], [5.7, 0.0002], [7.0, 0.0001]];
function nitriteDecayPerDay(pH, T) {
  let k = NO2K[NO2K.length - 1][1];
  if (pH <= NO2K[0][0]) k = NO2K[0][1];
  else for (let i = 1; i < NO2K.length; i++) if (pH <= NO2K[i][0]) {
    const [p0, k0] = NO2K[i - 1], [p1, k1] = NO2K[i];
    k = Math.exp(Math.log(k0) + (Math.log(k1) - Math.log(k0)) * (pH - p0) / (p1 - p0)); break;
  }
  // 0.3倍：糖化液の k をそのまま使うと、同じ論文の酒母モデル系（Fig.1）の実測より速く消える（酒母モデル系から読める比は0.3〜0.6）
  // 温度依存は論文に数値なし。化学反応の目安 Q10=2 を仮定
  return 0.3 * k * 24 * q10(2, T, 10);
}

// ---- 菌の図鑑 ----
// mu8：8℃での比増殖速度(1/日)、Q：増殖の温度係数Q10、Tmax：これ以上で増えない、K：到達菌数(cells/g)
const SPECIES = {
  pseudo: { name: '硝酸還元菌（Pseudomonas 型）', short: '硝酸還元菌', group: 'reducer', shape: 'rod', color: '#8fd3ff',
    mu8: 2.6, Q: 2.0, Tmax: 30, K: 1e8,
    note: '仕込水から入る。低温で硝酸を亜硝酸に変える。糖が濃い（直糖16%以上）と止まる。酸度0.5〜0.6で止まる',
    src: '赤本 Ⅵ／山本1989（7℃でも硝酸を亜硝酸に変えた株があった。凍結乾燥した菌は、ボーメが低いほうが元に戻りやすい傾向）／佐藤2016 緒言（多くの硝酸還元菌の生育限界は、麹汁培地で pH5.5）' },
  entero: { name: '硝酸還元菌（腸内細菌型）', short: '硝酸還元菌（強）', group: 'reducer', shape: 'rod', color: '#5f8cff',
    mu8: 2.0, Q: 2.5, Tmax: 40, K: 1e8, sugarTolerant: true, reducesNitrite: true, acidStop: 0.9,
    note: '濃い糖でも増え、亜硝酸をさらに分解して早く消してしまう。優勢になると、亜硝酸が強く出たのに早湧きすることがある',
    src: '赤本 Ⅵ／佐藤2016 緒言' },
  leuco: { name: '球状乳酸菌（Leuconostoc）', short: '球状乳酸菌', group: 'lab', shape: 'coccus', color: '#ffd166',
    mu8: 1.9, Q: 2.0, Tmax: 35, K: 3e8, acidLimit: 1.0, ethanolLimit: 7,
    note: '低温・少ない栄養でも先に増える。乳酸は弱く、亜硝酸を濃く加えた実験では酸度1.0（pH4.8）まで。教科書は乳酸0.5%程度までとし、数字が分かれる。酸性下で亜硝酸に弱く、桿状乳酸菌に交代する',
    src: '赤本 p.191／溝口2013（2日目10^3.5→7日目10^7.5）／佐藤2016（最高酸度1.0、pH4.8）／藤原2013（アルコール7%まで）' },
  sakei: { name: '桿状乳酸菌（Lactobacillus sakei）', short: '桿状乳酸菌', group: 'lab', shape: 'rod2', color: '#ff9f43',
    mu8: 2.6, Q: 2.0, Tmax: 37, K: 1e9, acidLimit: 7, ethanolLimit: 8, needsPeptide: true,
    note: '麹から入る。アミノ酸・ペプチドを多く要求。亜硝酸に強く、10^9まで増えて酸度を大きく上げる。アルコール8%くらいまでしか増えない',
    src: '溝口2013（10^9 近くまで・栄養要求）／佐藤2016（亜硝酸耐性、酸度3.2・pH4.1）／藤原2013（アルコール8%まで）' },
  wild: { name: '野生酵母', short: '野生酵母', group: 'yeast', shape: 'yeast', color: '#c792ea',
    mu8: 0.5, Q: 3.5, Tmax: 38, K: 3e8,
    note: '主に麹から約10^3〜10^4/g。亜硝酸・濃い糖・低温・酸が重なると、ほとんど死ぬ。この重なりが崩れると生き残り、先に湧くことがある（早湧き）',
    src: '赤本 p.191-192／醸造協会誌 93(5) 1998 p.336' },
  film: { name: '産膜酵母', short: '産膜酵母', group: 'yeast', shape: 'yeast', color: '#9aa0a6',
    mu8: 0.4, Q: 3.5, Tmax: 35, K: 5e7, ethanolLimit: 5,
    note: '原料から入る。野生酵母と同じく膨れ前に淘汰される',
    src: '赤本 Ⅵ' },
  sake: { name: '清酒酵母（添加）', short: '清酒酵母', group: 'yeast', shape: 'yeast', color: '#7ee0a8',
    mu8: 0.6, Q: 3.5, Tmax: 38, K: 3e8,
    note: '生酛は亜硝酸が消えてから15℃前後で添加して膨れを誘導。速醸は仕込みの最初に大量に加えて数で圧倒する',
    src: '赤本 Ⅵ／藤原2013（亜硝酸1ppm未満で10^6/mL添加）' },
};
const ORDER = ['pseudo', 'entero', 'leuco', 'sakei', 'wild', 'film', 'sake'];

const P = {
  nitriteRate: 4.0,       // 硝酸還元菌10^8/g が1日に硝酸を還元する割合（藤原2013：添加区は3日目にほぼ全量が亜硝酸に）
  enteroReduce: 15,      // 腸内細菌型10^8/g が1日に亜硝酸を分解する割合（赤本：過剰に生育すると急速に消す）
  acidRate: { leuco: 0.5, sakei: 0.18 },   // 乳酸菌10^8/g が1日に上げる酸度（藤原2013：酸度が1日約0.9上がる時期）
  starchPool: 32,         // 糖に変わりうるデンプン（糖%換算）。膨れ時の糖分25〜28%（赤本）より少し多い量
  kSugar: 0.11,           // 糖化の速さ（1/日 @10℃、残りのデンプンに比例）。打瀬中に13〜15%（赤本）
  kPeptide: 0.10,         // ペプチド（L. sakei の栄養）の出方（溝口2013：10日目以降に急増。酸性で麹のプロテアーゼが働く）
  yeastEtOH: 0.9,         // 酵母10^8/g が15℃で1日に上げるアルコール%
};

// ---- 品温の経過 ----
function scheduleKimoto(c) {
  // 赤本 Ⅵ（育て酛）：仕込7℃ → 酛寄せ（約36時間）→ 打瀬 6〜7℃ → 仕込後4〜6日に初暖気（1日1本、のこぎり状）
  // → 酵母添加・膨れ 15〜17℃ → 湧付き 17〜19℃ → 湧付き休み 20〜24℃（発酵熱）→ 温み取り・枯らし
  return (t, st) => {
    if (t < 1.5) return 7;
    if (t < c.firstDanki) return c.utaseT;
    const add = st.addT ?? Infinity;
    if (t < add) {
      const base = Math.min(14, c.utaseT + (t - c.firstDanki) * c.dankiRise);
      const f = (t - c.firstDanki) % 1;
      return base + (f < 0.12 ? f / 0.12 * 2.5 : 2.5 * Math.max(0, 1 - (f - 0.12) / 0.55));   // 暖気を入れて上がり、翌日には下がる
    }
    const s = t - add;
    if (s < 2) return 15 + s * 1.2;                 // 膨れ
    if (s < 3) return 18;                           // 湧付き
    if (s < 7) return 21.5;                         // 湧付き休み（発酵熱）
    return Math.max(9, 21.5 - (s - 7) * 2.5);       // 温み取り・枯らし
  };
}
function scheduleSokujo() {
  // 赤本 Ⅵ 速醸：仕込18〜20℃ → 品温は下げずに管理 → 3日目に初暖気 → 3〜5日後に膨れ（15℃前後）→ 湧付き → 枯らし
  return t => t < 1 ? 19 - t * 6 : t < 3 ? 13 : t < 6.5 ? 13 + (t - 3) * 0.6 : t < 8 ? 16 : t < 11 ? 20 : Math.max(9, 20 - (t - 11) * 2.5);
}

// ---- 蔵の条件を生成する ----
function generate(seed, type = 'kimoto', fixed = {}) {
  const u = rng(seed * 7919 + 17); for (let i = 0; i < 3; i++) u();
  const pick = (k, f) => fixed[k] ?? f();
  const c = {
    seed, type,
    // 仕込水の硝酸（NO3- ppm）。102_98：自然の酒造用水は「ほぼゼロ」が典型。藤原2013・山本1989は硝酸カリウムを足している（法定上限は酒母1Lに0.10g）
    waterNitrate: pick('waterNitrate', () => { const r = u(); return r < 0.15 ? lerp(0, 2, u()) : r < 0.6 ? lerp(5, 15, u()) : lerp(25, 40, u()); }),
    pseudo0: pick('pseudo0', () => u() < 0.12 ? logU(1, 30, u()) : logU(3e2, 1e4, u())),   // 殺菌した水だと硝酸還元菌がいないことがある（藤原2013）
    enteroShare: pick('enteroShare', () => u() < 0.15 ? lerp(0.3, 0.9, u()) : lerp(0, 0.05, u())),
    // 乳酸菌：球状は蔵の道具から、桿状は麹から。球状より約2桁少ない（柴田2019・溝口2013）。蔵を殺菌していると少ない（藤原2013）
    labScarce: pick('labScarce', () => u() < 0.08),
    leuco0: null, sakei0: null,
    wild0: pick('wild0', () => logU(1e3, 1e4, u())),                         // 赤本：約10^3〜10^4/g
    film0: pick('film0', () => logU(3e2, 5e3, u())),
    utaseT: pick('utaseT', () => u() < 0.7 ? lerp(6, 7.5, u()) : lerp(5.5, 9, u())),   // 赤本：6〜7℃が標準
    firstDanki: pick('firstDanki', () => lerp(4, 6, u())),                   // 赤本：仕込後4〜6日
    dankiRise: pick('dankiRise', () => lerp(0.6, 0.9, u())),                 // 暖気期の昇温（℃/日）
    kojiPower: pick('kojiPower', () => lerp(0.8, 1.2, u())),
    yeastDose: pick('yeastDose', () => logU(1e6, 1e7, u())),                 // 藤原2013：10^6/mL
    rescueLactic: fixed.rescueLactic ?? true,                               // 赤本：亜硝酸反応の時に酸度1.0以下なら乳酸を添加
  };
  c.leuco0 = fixed.leuco0 ?? (c.labScarce ? logU(1, 30, u()) : logU(3e2, 1e4, u()));
  c.sakei0 = fixed.sakei0 ?? (c.labScarce ? logU(0.1, 1, u()) : logU(3e0, 3e2, u()));
  return c;
}

// ---- シミュレーション ----
function simulate(c, opt = {}) {
  const kimoto = c.type === 'kimoto';
  const days = opt.days ?? (kimoto ? 28 : 16), dt = 0.01, recEvery = opt.recEvery ?? 0.25;
  const sched = kimoto ? scheduleKimoto(c) : scheduleSokujo(c);
  const N = { pseudo: c.pseudo0 * (1 - c.enteroShare), entero: c.pseudo0 * c.enteroShare, leuco: c.leuco0, sakei: c.sakei0,
              wild: c.wild0, film: c.film0, sake: 0 };
  const E = { nitrate: c.waterNitrate, nitrite: 0, acid: 0.1, sugar: 1, pool: P.starchPool, peptide: 0.35, ethanol: 0 };
  const st = { addT: null }, events = [], rec = [];
  let rescued = false, nextRec = 0, peak = { v: 0, t: 0, acid: 0 };
  if (!kimoto) {                                                     // 速醸：乳酸（汲水100Lに650〜720mL）と酵母を水麹で
    E.acid = 3.0; N.sake = c.yeastDose * 2; st.addT = 0;
    events.push({ t: 0, kind: 'add', text: '水麹に乳酸と清酒酵母を最初から入れた（速醸）。乳酸で雑菌を抑え、酵母は数で圧倒する' });
  }
  for (let t = 0; t <= days + 1e-9; t += dt) {
    const T = sched(t, st), pH = pHof(E.acid);
    // 杜氏の判断1：暖気の頃に亜硝酸が出ているのに酸度が1.0に届かない → 乳酸を足す（赤本）
    if (kimoto && c.rescueLactic && !rescued && t > c.firstDanki + 1.5 && t < 12 && E.nitrite > 3 && E.acid < 0.8) {
      rescued = true; events.push({ t, kind: 'rescue', text: `亜硝酸が出ているのに酸度${E.acid.toFixed(2)}。杜氏が乳酸を足して酸度1.0にした（赤本の処置）` }); E.acid = 1.0;
    }
    // 杜氏の判断2：亜硝酸が消え（1ppm未満）、中身が整ったら（酸度3.5以上）酵母を添加（赤本／藤原2013：添加時の乳酸約0.45%）。
    // 遅くても18日目には添加する
    const ready = E.nitrite < 1 && E.acid >= 3.5;
    if (kimoto && st.addT == null && t > 11 && (ready || t > 18)) {
      st.addT = t; N.sake = c.yeastDose;
      events.push({ t, kind: 'add', text: ready ? `亜硝酸が消えて酸も整ったので、品温を上げて清酒酵母を加えた（${fmtN(c.yeastDose)}/g）`
        : E.nitrite >= 1 ? `亜硝酸がまだ${E.nitrite.toFixed(1)}ppm残っているが、日数の限界で清酒酵母を加えた`
        : `酸度が${E.acid.toFixed(1)}と足りないまま、日数の限界で清酒酵母を加えた` });
    }
    const d = {};
    for (const k of ORDER) {
      const s = SPECIES[k];
      let g = s.mu8 * q10(s.Q, T, 8) * below(T, s.Tmax, 12), death = 0;
      if (s.group === 'reducer') {
        g *= below(E.acid, s.acidStop ?? 0.55, 6) * (s.sugarTolerant ? 1 : below(E.sugar, 16, 8)) * (E.nitrate > 0.2 ? 1 : 0.3);
        death = 1.2 * hill(E.acid, 1.0, 4) + 0.5 * hill(E.ethanol, 2, 3);
      } else if (s.group === 'lab') {
        g *= below(E.acid, s.acidLimit, 5) * below(E.ethanol, s.ethanolLimit * 0.7, 4);
        if (s.needsPeptide) g *= E.peptide / (0.3 + E.peptide);
        if (k === 'leuco') death += 1.4 * hill(E.nitrite, 3, 2) * hill(E.acid, 0.7, 4);   // 酸性下の亜硝酸に弱い（赤本・佐藤2016）
        death += 3.5 * hill(E.ethanol, s.ethanolLimit, 8);                                   // アルコールで死ぬ。湧付き休みの間に10^9→10^1〜10^3（溝口2013・藤原2013）
      } else {                                                                              // 酵母
        g *= E.sugar / (0.5 + E.sugar) * below(E.nitrite, 0.8, 3) * below(E.ethanol, s.ethanolLimit ?? 17, 6);
        const coldSweet = below(T, 10, 6) * hill(E.sugar, 15, 6);   // 赤本：低温（10℃以下）×濃い糖
        g *= 1 - 0.95 * coldSweet;                                                          // 濃い糖＋低温では増えない（赤本）
        const nit = hill(E.nitrite, 1.5, 2), sour = hill(E.acid, 0.5, 3);
        death = 6.0 * nit * (0.05 + 0.95 * coldSweet) * (0.05 + 0.95 * sour);                   // 亜硝酸×濃糖×低温×酸の相乗（赤本。論争あり：原ら1967は濃糖と酸が主因とする）
        if (s.ethanolLimit) death += 1.0 * hill(E.ethanol, s.ethanolLimit, 6);
      }
      const pool = s.group === 'yeast' ? N.wild + N.film + N.sake : s.group === 'lab' ? N.leuco + N.sakei : N.pseudo + N.entero;
      g *= Math.max(0, 1 - pool / s.K);
      d[k] = (g - death) * N[k];
    }
    // 環境の変化（菌がつくる・こわす）
    const actRed = (N.pseudo * below(E.acid, 0.7, 6) * below(E.sugar, 16, 8) + 3 * N.entero) / 1e8 * q10(2, T, 8);   // 腸内細菌型は還元力が強い（赤本）
    const reduced = Math.min(E.nitrate, P.nitriteRate * actRed * E.nitrate * dt);
    E.nitrate -= reduced;
    E.nitrite += reduced * 0.74                                                             // NO3-→NO2-（46/62）
               - (nitriteDecayPerDay(pH, T) + P.enteroReduce * N.entero / 1e8 * below(E.nitrate, 2, 4)) * E.nitrite * dt;   // 硝酸を使い切ると亜硝酸まで分解する
    E.nitrite = Math.max(0, E.nitrite);
    const labAcid = (P.acidRate.leuco * N.leuco * below(E.acid, SPECIES.leuco.acidLimit, 6)
                   + P.acidRate.sakei * N.sakei * below(E.acid, SPECIES.sakei.acidLimit, 4)) / 1e8 * q10(2, T, 8);
    const yeast = N.wild + N.film + N.sake;
    const ferm = P.yeastEtOH * yeast / 1e8 * q10(2.5, T, 15) * E.sugar / (2 + E.sugar) * below(E.ethanol, 13, 25);   // 酒母のアルコールは11〜15%（藤原2013・溝口2013）
    E.acid += (labAcid + 0.10 * ferm) * dt;                                                  // 酵母も有機酸を出す（赤本：湧付き休みに1日0.9〜1.3）
    const sac = P.kSugar * c.kojiPower * q10(2, T, 10) * E.pool * below(E.sugar, 30, 8);
    E.pool = Math.max(0, E.pool - sac * dt);
    E.sugar = Math.max(0, E.sugar + (sac - ferm * 1.6) * dt);
    E.ethanol += ferm * dt;
    E.peptide += P.kPeptide * c.kojiPower * q10(2, T, 10) * (0.3 + E.acid) * (1 - E.peptide) * dt;
    for (const k of ORDER) { N[k] = Math.max(0, N[k] + d[k] * dt); if (N[k] < 0.01) N[k] = 0; }

    if (E.nitrite > peak.v) peak = { v: E.nitrite, t, acid: E.acid };
    if (t >= nextRec - 1e-9) { rec.push({ t: Math.round(t * 100) / 100, T, pH, N: { ...N }, E: { ...E } }); nextRec += recEvery; }
  }
  const out = { c, rec, events, peak, addT: st.addT, days };
  out.tempAt = t => sched(t, st);                                                        // 描画用：任意時刻の品温
  out.dankiAt = t => kimoto && st.addT != null && t >= c.firstDanki && t < st.addT && ((t - c.firstDanki) % 1) < 0.22;  // 暖気樽が入っている時間帯
  out.verdict = judge(out);
  out.story = narrate(out);
  return out;
}
function fmtN(v) { if (v < 1) return '0'; const e = Math.floor(Math.log10(v)); return `10^${e}`; }

// ---- 判定：赤本の早湧き4パターン＋湧き遅れ（佐藤2016）----
function causesOf(o) {
  const c = o.c, R = o.rec, at = t => R.reduce((p, r) => Math.abs(r.t - t) < Math.abs(p.t - t) ? r : p), out = [];
  if (c.utaseT > 8) out.push('④打瀬の品温が高すぎた');
  if (o.peak.v < 2) out.push('②硝酸還元菌が働かず、亜硝酸がほとんど出なかった');
  const gone = R.find(r => r.t > o.peak.t && r.E.nitrite < 1);
  if (o.peak.v >= 2 && gone && gone.t < 9) out.push('①亜硝酸が早く消えすぎた' + (c.enteroShare > 0.3 ? '（亜硝酸まで分解する腸内細菌型の硝酸還元菌が優勢）' : ''));
  if (at(9).E.acid < 0.8) out.push('③乳酸菌の酸が足りなかった' + (c.labScarce ? '（蔵に乳酸菌が少なかった）' : ''));
  return out;
}
function judge(o) {
  const c = o.c, R = o.rec, at = t => R.reduce((p, r) => Math.abs(r.t - t) < Math.abs(p.t - t) ? r : p);
  const end = R[R.length - 1], add = at(o.addT ?? 0);
  const wildEnd = end.N.wild + end.N.film, yeastEnd = wildEnd + end.N.sake;
  if (c.type !== 'kimoto') return wildEnd / Math.max(1, yeastEnd) > 0.05
    ? { ok: false, label: '野生酵母が混ざった', why: '速醸の乳酸は野生酵母を抑えない。清酒酵母の数が足りなかった' }
    : { ok: true, label: '正常', why: '最初に入れた清酒酵母が数で圧倒した' };
  const wildAtAdd = add.N.wild + add.N.film;
  const wildMaxBefore = Math.max(...R.filter(r => r.t <= (o.addT ?? 0) + 2).map(r => r.N.wild + r.N.film));
  const causes = causesOf(o);
  if (wildAtAdd > 1e5 || wildMaxBefore > 1e6 || wildEnd / Math.max(1, yeastEnd) > 0.05)
    return { ok: false, label: '早湧き', why: (causes.length ? causes : ['野生酵母を淘汰しきれなかった']).join('／') };
  const late = R.find(r => r.t > o.addT && r.N.sake > 1e8);
  if (!late || late.t - o.addT > 4.5) return { ok: false, label: '湧き遅れ',
    why: '酵母を入れても増えるのが遅い' + (at(o.addT).E.nitrite >= 1 ? '（亜硝酸が残っていた）' : '（糖と酸が濃すぎた）') + (causes.length ? '／' + causes.join('／') : '') };
  if (wildAtAdd >= 100) return { ok: true, warn: true, label: '野生酵母が残った',
    why: `酵母を入れた時点で野生酵母が1gに${fmtN(wildAtAdd)}個ほど生き残った。主役は取られていないが、淘汰しきれていない` + (causes.length ? '（' + causes.join('／') + '）' : '') };
  return { ok: true, label: '正常', why: '野生酵母は酵母添加の前にほぼ淘汰され（1gに100個未満）、添加した清酒酵母が主役になった' };
}

// ---- 出来事を物語にする ----
function narrate(o) {
  const ev = [...o.events], R = o.rec, c = o.c;
  const first = fn => R.find(fn), push = (r, kind, text) => r && ev.push({ t: r.t, kind, text });
  ev.push({ t: 0, kind: 'start', text: c.type === 'kimoto'
    ? `仕込み。仕込水の硝酸 ${c.waterNitrate.toFixed(0)}ppm。麹や道具から、野生酵母と産膜酵母、2種類の乳酸菌、仕込水から硝酸還元菌が入った`
    : '仕込み。乳酸で酸度3.0の、最初から酸っぱいスタート' });
  if (c.type === 'kimoto') {
    ev.push({ t: c.firstDanki, kind: 'danki', text: '初暖気。湯を詰めた暖気樽を入れて、1日1本ずつ少しずつ温めはじめる' });
    push(first(r => r.E.nitrite > 1), 'nitrite', '硝酸還元菌が、仕込水の硝酸を亜硝酸に変えはじめた');
    push(first(r => r.N.leuco > 1e6), 'leuco', '低温に強い球状乳酸菌が先に増えてきた');
    if (o.peak.v > 1) ev.push({ t: o.peak.t, kind: 'peak', text: `亜硝酸がピーク（${o.peak.v.toFixed(1)}ppm、酸度${o.peak.acid.toFixed(2)}）。野生酵母には、亜硝酸と濃い糖と低温が重くのしかかる` });
    push(first(r => r.E.acid >= 0.55), 'acid', '酸度が0.5を超えた。硝酸還元菌はもう増えられない');
    const cross = R.find((r, i) => i > 0 && r.N.sakei > r.N.leuco && R[i - 1].N.sakei <= R[i - 1].N.leuco);
    push(cross, 'shift', '主役交代。亜硝酸に強い桿状乳酸菌が、球状乳酸菌を追い越した');
    push(first(r => r.t > o.peak.t && o.peak.v > 1 && r.E.nitrite < 1), 'nitrite0', '亜硝酸が消えた（乳酸で酸性になるほど速く消える）');
    push(first(r => r.N.wild < 1 && r.N.film < 1), 'purge', '野生酵母と産膜酵母がいなくなった');
    const atPeak = R.reduce((p, r) => Math.abs(r.t - o.peak.t) < Math.abs(p.t - o.peak.t) ? r : p), w0 = atPeak.N.wild + atPeak.N.film;
    push(R.find(r => r.t > o.peak.t && (o.addT == null || r.t < o.addT) && r.N.wild + r.N.film > Math.max(1e4, 3 * w0)), 'revive',
      o.peak.v < 2 ? '亜硝酸の守りがないまま、野生酵母が増えはじめた' : '亜硝酸の守りが切れ、生き残った野生酵母がまた増えはじめた');
    push(first(r => r.N.wild + r.N.film > 1e6 && (o.addT == null || r.t < o.addT + 2)), 'hayawaki', '野生酵母が勝手に湧きはじめた（早湧き）');
  }
  const fuk = R.find((r, i) => i >= 4 && r.E.ethanol - R[i - 4].E.ethanol > 0.8);    // 発酵の勢い（アルコールが1日0.8%以上増える）
  push(fuk, 'fukure', '酵母の発酵が勢いづき、炭酸ガスでぷくぷく膨れてきた（膨れ）');
  push(first(r => r.t > 3 && r.E.ethanol > 7.5 && (r.N.leuco + r.N.sakei) < 1e5), 'labout', 'アルコールが増えて、乳酸菌たちも退場');
  ev.push({ t: R[R.length - 1].t, kind: 'end', text: `判定：${o.verdict.label}。${o.verdict.why}` });
  return ev.sort((a, b) => a.t - b.t);
}

const API = { SPECIES, ORDER, P, generate, simulate, pHof, nitriteDecayPerDay, fmtN };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else globalThis.MotoEco = API;
})();
