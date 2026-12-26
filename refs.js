/* 論文の引用を J-STAGE へのリンクにする。このファイルは data/build_refs.py が作る（手で直さない） */
(function(){
'use strict';
// [巻, 号, 始めの頁, 終わりの頁, 論文名, アドレス]
var P = [
[83, 11, 729, 733, "麹の水分活性と増殖", "https://www.jstage.jst.go.jp/article/jbrewsocjapan1988/83/11/83_11_729/_article/-char/ja"],
[84, 2, 118, 120, "山廃酒母への凍結乾燥硝酸還元菌の添加", "https://www.jstage.jst.go.jp/article/jbrewsocjapan1988/84/2/84_2_118/_article/-char/ja"],
[84, 8, 525, 528, "酒造技術面から見た生翫物語り", "https://www.jstage.jst.go.jp/article/jbrewsocjapan1988/84/8/84_8_525/_article/-char/ja"],
[84, 8, 555, 559, "清酒モロミ上槽圧力と酒質について", "https://www.jstage.jst.go.jp/article/jbrewsocjapan1988/84/8/84_8_555/_article/-char/ja"],
[85, 9, 603, 609, "島根県の吟醸造りについて", "https://www.jstage.jst.go.jp/article/jbrewsocjapan1988/85/9/85_9_603/_article/-char/ja"],
[87, 1, 51, 51, "伏見の酒造水", "https://www.jstage.jst.go.jp/article/jbrewsocjapan1988/87/1/87_1_51/_article/-char/ja"],
[88, 3, 170, 177, "酒造用白米の形状と精米効率", "https://www.jstage.jst.go.jp/article/jbrewsocjapan1988/88/3/88_3_170/_article/-char/ja"],
[89, 6, 489, 491, "偏平精米を用いた清酒醸造試験", "https://www.jstage.jst.go.jp/article/jbrewsocjapan1988/89/6/89_6_489/_article/-char/ja"],
[89, 7, 551, 551, "お答えします", "https://www.jstage.jst.go.jp/article/jbrewsocjapan1988/89/7/89_7_551/_article/-char/ja"],
[89, 11, 873, 881, "麹菌と麹", "https://www.jstage.jst.go.jp/article/jbrewsocjapan1988/89/11/89_11_873/_article/-char/ja"],
[89, 12, 954, 964, "麹菌と麹", "https://www.jstage.jst.go.jp/article/jbrewsocjapan1988/89/12/89_12_954/_article/-char/ja"],
[90, 1, 27, 31, "硬質外米処理の原理と実際", "https://www.jstage.jst.go.jp/article/jbrewsocjapan1988/90/1/90_1_27/_article/-char/ja"],
[90, 3, 179, 184, "酒母およびもろみ", "https://www.jstage.jst.go.jp/article/jbrewsocjapan1988/90/3/90_3_179/_article/-char/ja"],
[90, 9, 662, 673, "吟醸造りの諸要因と管理について (II)", "https://www.jstage.jst.go.jp/article/jbrewsocjapan1988/90/9/90_9_662/_article/-char/ja"],
[91, 11, 768, 773, "マンション地下での酒造り", "https://www.jstage.jst.go.jp/article/jbrewsocjapan1988/91/11/91_11_768/_article/-char/ja"],
[93, 2, 87, 91, "酒造りに思う", "https://www.jstage.jst.go.jp/article/jbrewsocjapan1988/93/2/93_2_87/_article/-char/ja"],
[93, 3, 184, 190, "原料処理", "https://www.jstage.jst.go.jp/article/jbrewsocjapan1988/93/3/93_3_184/_article/-char/ja"],
[93, 5, 334, 343, "酒母 (1)", "https://www.jstage.jst.go.jp/article/jbrewsocjapan1988/93/5/93_5_334/_article/-char/ja"],
[93, 9, 747, 774, "平成10年度日本醸造学会大会講演要旨集", "https://www.jstage.jst.go.jp/article/jbrewsocjapan1988/93/9/93_9_747/_article/-char/ja"],
[93, 10, 784, 787, "南部杜氏の背景と現状そしてわたしの酒造り", "https://www.jstage.jst.go.jp/article/jbrewsocjapan1988/93/10/93_10_784/_article/-char/ja"],
[94, 3, 187, 200, "麦味噌・豆味噌", "https://www.jstage.jst.go.jp/article/jbrewsocjapan1988/94/3/94_3_187/_article/-char/ja"],
[94, 12, 956, 965, "ワイン製造 (その2)", "https://www.jstage.jst.go.jp/article/jbrewsocjapan1988/94/12/94_12_956/_article/-char/ja"],
[95, 10, 729, 739, "仕込 (2)", "https://www.jstage.jst.go.jp/article/jbrewsocjapan1988/95/10/95_10_729/_article/-char/ja"],
[97, 7, 474, 480, "清酒酵母の高泡形成に関与する遺伝子AWA1", "https://www.jstage.jst.go.jp/article/jbrewsocjapan1988/97/7/97_7_474/_article/-char/ja"],
[99, 2, 134, 144, "心白を持つ胚乳変異体米の構造観察と酒造適性分析 (第1報)", "https://www.jstage.jst.go.jp/article/jbrewsocjapan1988/99/2/99_2_134/_article/-char/ja"],
[102, 10, 755, 763, "きょうかい1801号清酒酵母使用後のアンケート調査", "https://www.jstage.jst.go.jp/article/jbrewsocjapan1988/102/10/102_10_755/_article/-char/ja"],
[105, 3, 124, 138, "「生もと造り」に関する一考察", "https://www.jstage.jst.go.jp/article/jbrewsocjapan/105/3/105_3_124/_article/-char/ja"],
[105, 5, 273, 284, "酒造用白米の客観的評価法私案", "https://www.jstage.jst.go.jp/article/jbrewsocjapan/105/5/105_5_273/_article/-char/ja"],
[106, 2, 103, 111, "水浸裂傷の発生要因の検討", "https://www.jstage.jst.go.jp/article/jbrewsocjapan/106/2/106_103/_article/-char/ja"],
[107, 7, 517, 528, "清酒麹から分離したPichia angusta Y-11393の亜硝酸消失能", "https://www.jstage.jst.go.jp/article/jbrewsocjapan/107/7/107_517/_article/-char/ja"],
[108, 4, 285, 294, "清酒醪における生酸菌の酵母増殖活性に及ぼす影響", "https://www.jstage.jst.go.jp/article/jbrewsocjapan/108/4/108_285/_article/-char/ja"],
[108, 6, 382, 388, "生酛の乳酸菌叢と生酛造りの品質特性", "https://www.jstage.jst.go.jp/article/jbrewsocjapan/108/6/108_382/_article/-char/ja"],
[108, 10, 767, 777, "山廃酒母からの桿状乳酸菌の分離と特徴", "https://www.jstage.jst.go.jp/article/jbrewsocjapan/108/10/108_767/_article/-char/ja"],
[109, 1, 11, 20, "酒粕の機能特性とそれを活かした商品開発", "https://www.jstage.jst.go.jp/article/jbrewsocjapan/109/1/109_11/_article/-char/ja"],
[109, 5, 389, 396, "米麹を用いたそやし水製造における微生物の遷移と特徴", "https://www.jstage.jst.go.jp/article/jbrewsocjapan/109/5/109_389/_article/-char/ja"],
[109, 8, 550, 556, "遠心分離方式による新しい上槽システムの開発と普及", "https://www.jstage.jst.go.jp/article/jbrewsocjapan/109/8/109_550/_article/-char/ja"],
[111, 3, 167, 175, "生もと系酒母における亜硝酸の非酵素的な消失", "https://www.jstage.jst.go.jp/article/jbrewsocjapan/111/3/111_167/_article/-char/ja"],
[115, 10, 561, 569, "新型醸造用精米機での扁平精米試験について", "https://www.jstage.jst.go.jp/article/jbrewsocjapan/115/10/115_561/_article/-char/ja"],
[115, 11, 614, 622, "高圧処理が生酒品質に及ぼす影響の検討について", "https://www.jstage.jst.go.jp/article/jbrewsocjapan/115/11/115_614/_article/-char/ja"],
[115, 12, 769, 776, "上槽中における製成酒の香気成分および遊離脂肪酸の挙動", "https://www.jstage.jst.go.jp/article/jbrewsocjapan/115/12/115_769/_article/-char/ja"],
[116, 3, 134, 150, "無通風箱培養法による試験製麹技術の開発と応用", "https://www.jstage.jst.go.jp/article/jbrewsocjapan/116/3/116_134/_article/-char/ja"],
[117, 8, 580, 608, "仕込水の性質が清酒醸造に及ぼす影響", "https://www.jstage.jst.go.jp/article/jbrewsocjapan/117/8/117_580/_article/-char/ja"],
[118, 5, 340, 364, "精米条件が酒造用原料米の酒造適性変化に及ぼす影響～扁平精米条件と通常精米条件の比較～", "https://www.jstage.jst.go.jp/article/jbrewsocjapan/118/5/118_340/_article/-char/ja"]
];
var A = {"佐藤2016": 36, "溝口2013": 31, "藤原2013": 32, "山本1989": 1};
// 論文でない出典
var O = {
  '国税庁こうじ菌調査報告': ['「日本の伝統的なこうじ菌を使った酒造り」調査報告（国税庁）', 'https://www.nta.go.jp/taxes/sake/koujikin/01.htm'],
  '酒税法 第3条第7号': ['酒税法（e-Gov 法令検索）', 'https://laws.e-gov.go.jp/law/328AC0000000006']
};
var RE = /((?:日本)?醸造協会誌 )?(\d+)\((\d+)\) \d{4} p\.(\d+)(?:-\d+)?(?:・\d+(?:-\d+)?(?![\d(-]))*|(佐藤|溝口|藤原|山本)ら?(\d{4})|国税庁こうじ菌調査報告|酒税法 第3条第7号/g;
function find(m){
  if (O[m[0]]) return O[m[0]];
  if (m[5]) return paper(P[A[m[5] + m[6]]]);
  var r = P.filter(function(p){ return p[0] === +m[2] && p[1] === +m[3] && p[2] <= +m[4] && p[3] >= +m[4]; });
  return paper(r.sort(function(a, b){ return (a[3] - a[2]) - (b[3] - b[2]); })[0]);
}
function paper(p){ return p && [p[4] + '（J-STAGE）', p[5]]; }   // [題名, アドレス]
function link(root){
  var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), L = [], n;
  while ((n = w.nextNode())) if (!n.parentNode.closest('a,button,script,style')) L.push(n);
  L.forEach(function(n){
    var s = n.data, f = document.createDocumentFragment(), i = 0, m; RE.lastIndex = 0;
    while ((m = RE.exec(s))) { var p = find(m); if (!p) continue;
      var a = document.createElement('a'); a.className = 'ref'; a.href = p[1]; a.target = '_blank'; a.rel = 'noopener'; a.title = p[0]; a.textContent = m[0];
      f.append(s.slice(i, m.index), a); i = m.index + m[0].length; }
    if (i) { f.append(s.slice(i)); n.replaceWith(f); }
  });
}
document.addEventListener('DOMContentLoaded', function(){ var m = document.querySelector('main'); if (m) link(m); });
})();
