/* shared.js — 6頁共通（道の帯・戻り先の組み立て・主役の絵・動きの小道具）
   読み込み位置：<nav class="road" id="road" data-here="…"></nav> の「直後」に <script src="shared.js"></script>（defer を付けない）。
   外に出す名前は window.Kura だけ。各頁の $ / draw / rec などとぶつからない。
   模型の式・数値・localStorage には触らない。URL のキーは読むだけで、新しいキーは作らない。 */
/* ===== のぞく型の再生枠 Kura.peek（麹・酛・醪の頁が使う。見本は moto.html）=====
   考え方：設定（例のボタン／つまみ）が決まったら模型を最初から最後まで一気に計算し、その記録を「再生」する。
   利用者が毎ステップ操作する遊び・星・得点はここに無い。
   HTML（.pk の中に canvas を1枚。時刻・再生の線・字幕・速さは枠が足す）：
     <div class="pk-ex" id="ex"><button type="button" data-p="good">うまくいく例</button><button type="button" data-p="bad1">失敗例：…</button></div>
     <div class="pk"><canvas id="cv" role="img" aria-label="…"></canvas></div>
     <ol class="pk-list" id="list"></ol>     起きたこと（押すとその時点へ飛ぶ）
     <div class="pk-end" id="end"></div>     結末の一言
   JS：
     var pk = Kura.peek({
       canvas: document.getElementById('cv'),
       unit: '日',                       // '日'→「3日目」／'時間'→「12時間目」（fmt:function(t){…} で差し替え可）
       draw: function(ctx, W, H, s, now, info){ … },     // s＝その時刻の状態。info={t,dt,still,fresh,playing}
                                                         //   still＝動かさない絵を1枚で描く時（動きを減らす設定）。fresh＝記録の差し替え・大きさの変化の直後
       interp: function(a, b, f, t){ return …; },        // 省くと記録の点をそのまま使う（段々に変わる）
       list: document.getElementById('list'), end: document.getElementById('end'),
       presets: document.getElementById('ex'), onPick: function(key){ …計算し直して pk.load(…) … },
       onReveal: function(end){ },       // 結末が出た時（任意）
       aspect: 16/11, seconds: 45        // 絵の縦横比（高さは画面の55%まで）／「ふつう」で端から端まで何秒か
     });
     pk.load({t:[0,0.1,…], s:[状態,…]}, [{t:3.4, text:'乳酸菌が増えてきた', kind:'lab'}, …],
             {kind:'ok'|'warn'|'ng', title:'うまくいった', name:'自分の酒の名前（任意）', text:'…'}, {play:true});
     pk.mark('good');  pk.seek(5);  pk.play();  pk.pause();  pk.time();  pk.redraw();
   枠が受け持つ物：再生・一時停止・シーク・速さ／左上の時刻／字幕の入れ替え／一覧の現在位置と押して飛ぶ／
     結末（最後まで再生か「先に見る」で出る）／例のボタンの aria-pressed／動きを減らす設定では自動再生せず止めた絵を描く／
     画面外・裏のタブでは止まる。見た目は shared.css の .pk〜 。 */
(function(){
  'use strict';
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : {matches:false};
  /* iOS 15 以前には roundRect が無い。無いと描画が例外で止まるので補う */
  if(window.CanvasRenderingContext2D && !CanvasRenderingContext2D.prototype.roundRect){
    CanvasRenderingContext2D.prototype.roundRect = function(x, y, w, h, r){
      r = Math.min(+r || 0, Math.abs(w)/2, Math.abs(h)/2);
      this.moveTo(x+r, y); this.arcTo(x+w, y, x+w, y+h, r); this.arcTo(x+w, y+h, x, y+h, r); this.arcTo(x, y+h, x, y, r); this.arcTo(x, y, x+w, y, r); this.closePath();
    };
  }
  /* 「動きを減らす」設定の人にも、本人が「絵を動かす」を押したら動かす（この端末に覚える）。設定を無視して勝手には動かさない */
  var forced = false; try{ forced = localStorage.getItem('kura-motion') === '1'; }catch(e){}
  function motionOK(){ return !mq.matches || forced; }
  function setMotion(on){
    forced = !!on; try{ on ? localStorage.setItem('kura-motion','1') : localStorage.removeItem('kura-motion'); }catch(e){}
    window.dispatchEvent(new Event('kura-motion'));
  }
  /* 切り替えのボタン。動きを減らす設定のときだけ見せる */
  function motionButton(b){
    var own = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : mq;   /* 毎コマ読む mq には変化の知らせが届かないので、別に持つ */
    function sync(){ b.hidden = !own.matches; b.textContent = forced ? '絵を止める' : '絵を動かす'; }
    b.addEventListener('click', function(){ setMotion(!forced); });
    window.addEventListener('kura-motion', sync); if(own.addEventListener) own.addEventListener('change', sync); sync();
  }

  /* ===== 道の帯 ===== */
  var ORDER = ['brew','kome','koji','moto','play','press','shiage'];
  var LABEL = {brew:'配合', kome:'米', koji:'麹', moto:'酛', play:'醪', press:'搾り', shiage:'仕上げ'};
  var FILE  = {brew:'brew.html', kome:'kome.html', koji:'koji.html', moto:'moto.html', play:'play.html', press:'press.html', shiage:'shiage.html'};
  /* その工程へ戻るとき URL から外すキー（＝その工程より後ろで生まれた値。古い値で次の工程が始まるのを防ぐ） */
  var DROP  = {kome:['toka','vigor','acid','amino','kend','mend','peak','mizu','how'], koji:['toka','vigor','acid','amino','kend','mend','peak','mizu','how'], moto:['vigor','acid','amino','mend','peak','mizu','how'], play:['mend','how'], press:['how']};   /* kend から後ろは mine.js の説明にある物 */

  function query(){ return new URLSearchParams(location.search); }
  function has(k){ return query().has(k); }

  /* 済みの判定は URL だけ。moto キーは brew が「酒母の型」として先に入れるので使わない（酛の済みは vigor で見る） */
  function doneMap(here){
    var q = query();
    return {brew:q.has('rice'), kome:true, koji:q.has('toka'), moto:q.has('vigor'), play:here==='press' || here==='shiage' || here==='sake', press:here==='shiage' || here==='sake', shiage:here==='sake'};   /* sake＝できあがりの頁（帯には並べない） */
  }
  function hrefTo(step){
    if(step==='index') return 'index.html';
    if(step==='brew')  return 'brew.html';            /* brew はクエリを読まない */
    var q = query(); (DROP[step]||[]).forEach(function(k){ q.delete(k); });
    var s = q.toString();
    return FILE[step] + (s ? '?'+s : '');
  }

  function render(here){
    var nav = document.getElementById('road'); if(!nav) return;
    here = here || nav.getAttribute('data-here') || 'index';
    nav.setAttribute('data-here', here);
    var ul = '<i class="ul"></i>';
    var h = '<div class="road-in">';
    h += here==='index'
      ? '<span class="pt home here" aria-current="page"><span class="lb">仕組み'+ul+'</span></span>'
      : '<a class="home" href="index.html"><span class="lb">仕組み</span></a>';
    if(here!=='log'){
      var done = doneMap(here), hi = ORDER.indexOf(here);
      h += '<ol class="pts">';
      ORDER.forEach(function(s,i){
        var lb = LABEL[s];
        if(s===here){
          h += '<li><span class="pt here" aria-current="step"><span class="lb">'+lb+ul+'</span></span></li>';
        } else if(here==='index' || s==='brew' || (done[s] && (hi<0 || i<hi))){   /* トップからは、どの工程へも行ける。hi<0 は並びに無い頁（sake） */
          h += '<li><a class="pt done" href="'+(here==='index' ? FILE[s] : hrefTo(s))+'"><span class="lb">'+lb+'</span></a></li>';
        } else {
          h += '<li><span class="pt todo" aria-disabled="true"><span class="lb">'+lb+'</span></span></li>';
        }
      });
      h += '</ol>';
    }
    h += '</div>';
    nav.innerHTML = h;
  }
  /* 頁の中で現在地を移す（いまは使う頁が無い。搾りは press.html に分けた）。赤い下線が横へ動く */
  function roadTo(step){
    if(motionOK() && document.startViewTransition){ quiet(document.startViewTransition(function(){ render(step); })); }
    else render(step);
  }
  /* 頁送りの動きが飛ばされた時（速い連打・読み直し等）に出る AbortError を握りつぶす。画面の切り替えそのものは通る */
  function quiet(vt){
    if(!vt) return;
    ['ready','finished','updateCallbackDone'].forEach(function(k){ if(vt[k] && vt[k].catch) vt[k].catch(function(){}); });
  }
  window.addEventListener('pageswap', function(e){ quiet(e.viewTransition); });
  window.addEventListener('pagereveal', function(e){ quiet(e.viewTransition); });
  /* ===== 動き：線が伸びる ===== */
  /* draw() が svg.innerHTML を書いた直後に Kura.grow(svg) を1回呼ぶ。
     実測の実線 path に class="ln" と data-k="名前" を付けておく（破線・お手本には付けない）。
     今日の点 circle に class="dot" を付けると、線が伸び切る頃に現れる。 */
  function grow(svg){
    if(!svg) return;
    var store = svg._kl || (svg._kl = {}), maxDur = 0, paths = svg.querySelectorAll('path.ln');
    for(var i=0;i<paths.length;i++){
      var p = paths[i], k = p.getAttribute('data-k') || ('p'+i), len = 0;
      try{ len = p.getTotalLength(); }catch(e){}
      var prev = store[k]; store[k] = len;
      if(!motionOK() || prev==null || len<=prev+1 || !p.animate) continue;
      var dur = Math.max(450, Math.min(900, 300+(len-prev)*6));
      p.style.strokeDasharray = len;
      var a = p.animate([{strokeDashoffset:len-prev},{strokeDashoffset:0}], {duration:dur, easing:'cubic-bezier(.2,.8,.2,1)'});
      a.onfinish = (function(pp){ return function(){ pp.style.strokeDasharray=''; }; })(p);
      if(dur>maxDur) maxDur = dur;
    }
    if(maxDur){
      var dots = svg.querySelectorAll('.dot');
      for(var j=0;j<dots.length;j++){ if(dots[j].animate) dots[j].animate([{opacity:0},{opacity:0,offset:.8},{opacity:1}], {duration:maxDur}); }
    }
  }

  /* ===== 動き：数が数え上がる ===== */
  /* Kura.count(el, 値, {digits:1, pre:'ボーメ ', post:'<small>℃</small>'})
     終点は必ず 値.toFixed(digits) そのもの。初回・同値・動きを減らす設定では即書き。連打は前の数え上げを打ち切る。 */
  function count(el, to, o){
    if(!el) return; o = o || {};
    var d = o.digits||0, pre = o.pre||'', post = o.post||'';
    function write(v){ el.innerHTML = pre + v.toFixed(d) + post; }
    var from = el._kv; el._kv = to;
    if(el._kr){ cancelAnimationFrame(el._kr); el._kr = 0; }
    if(!motionOK() || from==null || from===to){ write(to); return; }
    var t0 = performance.now(), dur = 500;
    function step(now){
      var k = Math.min(1,(now-t0)/dur); k = 1-Math.pow(1-k,3);
      if(k>=1){ write(to); el._kr = 0; return; }
      write(from+(to-from)*k); el._kr = requestAnimationFrame(step);
    }
    el._kr = requestAnimationFrame(step);
  }

  /* ===== 動き：canvas の回し方（画面外・タブが裏・動きを減らす設定で止まる） ===== */
  function loop(canvas, frame){
    var raf = 0, vis = true;
    function tick(){ raf = 0; if(!vis || document.hidden || !motionOK()) return; raf = requestAnimationFrame(tick); frame(); }
    function kick(){ if(!raf) raf = requestAnimationFrame(tick); }
    if('IntersectionObserver' in window){
      new IntersectionObserver(function(es){ vis = es[es.length-1].isIntersecting; if(vis) kick(); }).observe(canvas);
    }
    document.addEventListener('visibilitychange', kick);
    if(mq.addEventListener) mq.addEventListener('change', kick);
    window.addEventListener('kura-motion', kick);
    kick();
  }

  /* ===== 主役の絵（koji・moto・play・index が使う） =====
     絵はここに3つ：Kura.koji / Kura.moto / Kura.tank。どれも
       var pic = Kura.koji(canvas, function(){ return {…いまの状態値…}; });
     と書き、refresh() の最後で pic.draw() を呼ぶ（動きを減らす設定の人には、そこで止めた絵が描き直される）。
     粒の「数・白さ・泡の高さ」は渡された状態値だけで決まる。粒の置き場所は決め打ちの種から作るので、開くたびに同じ。
     乱数（Math.random）は使わない。動くのは粒のゆらぎと泡だけ。 */
  function seeded(seed){ var a = seed>>>0; return function(){ a = (a+0x6D2B79F5)>>>0; var t = a; t = Math.imul(t^(t>>>15), t|1); t ^= t+Math.imul(t^(t>>>7), t|61); return ((t^(t>>>14))>>>0)/4294967296; }; }
  function c01(v){ v = +v; return !(v>0) ? 0 : v>1 ? 1 : v; }
  function rgb(el, name, fb){
    var v = ''; try{ v = getComputedStyle(el).getPropertyValue(name).trim(); }catch(e){}
    if(!/^#[0-9a-f]{6}$/i.test(v)) v = fb;
    return parseInt(v.slice(1,3),16)+','+parseInt(v.slice(3,5),16)+','+parseInt(v.slice(5,7),16);
  }
  function ease(o, key, to, k){ if(o[key]==null || k>=1) o[key] = to; else o[key] += (to-o[key])*k; return o[key]; }
  function homes(seed, n, minD){            /* 0〜1 の箱の中に n 個の置き場所。minD より近い物は置き直す */
    var g = seeded(seed), out = [];
    for(var i=0;i<n;i++){
      var p, tries = 0;
      do{ p = {u:g(), v:g(), a:g(), b:g()}; tries++; }
      while(minD && tries<30 && out.some(function(o){ return Math.abs(o.u-p.u)<minD && Math.abs(o.v-p.v)<minD*1.6; }));
      out.push(p);
    }
    return out;
  }
  function scene(canvas, get, paint){
    var ctx = canvas.getContext('2d'), W = 0, H = 0, dpr = Math.min(2, window.devicePixelRatio||1), tm = 0, prev = 0, api = {t:function(){ return tm; }};
    function frame(){
      var w = canvas.clientWidth, h = canvas.clientHeight;
      if(!w || !h) return;
      if(w!==W || h!==H){ W = w; H = h; canvas.width = Math.round(w*dpr); canvas.height = Math.round(h*dpr); }
      var now = performance.now(), dt = prev ? Math.min(.05,(now-prev)/1000) : 0, live = motionOK(); prev = now;
      if(live) tm += dt;
      ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,W,H);
      paint(ctx, W, H, get()||{}, tm, live ? Math.min(1, dt*5) : 1);
    }
    api.draw = frame;
    loop(canvas, frame);
    if(window.ResizeObserver) new ResizeObserver(function(){ if(!motionOK()) frame(); }).observe(canvas);
    frame();
    return api;
  }
  function vessel(c, x0, y0, x1, y1, r){    /* 上が開いた桶の形 */
    c.beginPath(); c.moveTo(x0,y0); c.lineTo(x0,y1-r); c.quadraticCurveTo(x0,y1,x0+r,y1);
    c.lineTo(x1-r,y1); c.quadraticCurveTo(x1,y1,x1,y1-r); c.lineTo(x1,y0);
  }
  function liquid(c, x0, ys, x1, y1, r, tk){ /* 液。tk=0（冷たい・青み）〜1（温かい・橙み） */
    c.beginPath(); c.moveTo(x0,ys); c.lineTo(x0,y1-r); c.quadraticCurveTo(x0,y1,x0+r,y1);
    c.lineTo(x1-r,y1); c.quadraticCurveTo(x1,y1,x1,y1-r); c.lineTo(x1,ys); c.closePath();
    c.fillStyle = 'rgba(246,241,230,.06)'; c.fill();
    c.fillStyle = tk<.5 ? 'rgba(95,168,255,'+(.16*(1-2*tk)).toFixed(3)+')' : 'rgba(255,157,46,'+(.08*(2*tk-1)).toFixed(3)+')'; c.fill();
  }
  function cell(c, x, y, r, ang, col, a){   /* 酵母：丸に小さな芽 */
    if(a<=.01) return;
    c.fillStyle = 'rgba('+col+','+(.9*a).toFixed(2)+')';
    c.beginPath(); c.arc(x, y, r*a, 0, 6.2832); c.fill();
    c.beginPath(); c.arc(x+Math.cos(ang)*r*1.15*a, y+Math.sin(ang)*r*1.15*a, r*.5*a, 0, 6.2832); c.fill();
  }

  /* --- 麹：蒸米の粒に、白い菌が回っていく ---
     状態：growth 0〜100（白さ）／sou 真偽（真＝粒ごと白く・偽＝白い斑点）／temp ℃（34℃から熱の筋が立ち、hot で赤）
           hot 真偽（粒の縁が赤）／cloth 真偽（布）／enzyme 0〜100（金の点の数）
     pic.hop() で粒が1回ほぐれる（手入れ）。 */
  function koji(canvas, get){
    var W0 = 0, grains = [], st = {}, hopT = -9, api;
    var FOAM = rgb(canvas,'--foam','#fff7e6'), GOLD = rgb(canvas,'--gold','#f2b43a'), RED = rgb(canvas,'--red','#ff5a45'), WARN = rgb(canvas,'--warn','#ff9d2e');
    function build(W, H){
      var ry = Math.min(W/24*1.75, H*.14), rx = ry/1.75, cols = Math.max(7, Math.min(16, Math.round(W/(rx*2.6)))), g = seeded(4107);
      grains = [];
      for(var r=0;r<2;r++){ for(var i=0;i<cols-r;i++){
        var sp = [], j; for(j=0;j<6;j++) sp.push({u:(g()-.5)*1.1, v:(g()-.5)*1.3, r:.16+g()*.1});
        grains.push({x:W*(i+1+r*.5)/(cols+1), y:H*(r?.74:.47), rot:(g()-.5)*.5, ord:g(), e1:g(), e2:g(), sp:sp, rx:rx, ry:ry});
      } }
    }
    api = scene(canvas, get, function(c, W, H, s, tm, k){
      if(W!==W0){ W0 = W; build(W, H); }
      var g = ease(st,'g',c01(s.growth/100),k), sw = ease(st,'sw',s.sou===false?0:1,k), hk = ease(st,'hk',c01((s.temp-34)/8),k),
          hot = ease(st,'hot',s.hot?1:0,k), ck = ease(st,'ck',s.cloth?1:0,k), en = ease(st,'en',c01(s.enzyme/100),k), i, j, q;
      for(i=0;i<grains.length;i++){
        q = grains[i];
        var gi = c01(g*1.3-q.ord*.3), hp = (tm-hopT)/.4-i*.03, dy = (hp>0&&hp<1) ? -7*Math.sin(3.1416*hp) : 0;
        c.save(); c.translate(q.x, q.y+dy); c.rotate(q.rot);
        c.beginPath(); c.ellipse(0,0,q.rx,q.ry,0,0,6.2832);
        c.fillStyle = 'rgba(207,198,180,.2)'; c.fill();
        if(sw>.01){ c.fillStyle = 'rgba('+FOAM+','+(gi*.9*sw).toFixed(2)+')'; c.fill(); }
        if(hot>.01){ c.fillStyle = 'rgba('+RED+','+(.22*hot).toFixed(2)+')'; c.fill(); }
        c.lineWidth = 1.2; c.strokeStyle = hot>.5 ? 'rgba('+RED+',.9)' : 'rgba(246,241,230,.3)'; c.stroke();
        if(sw>.01 && gi>.05){          /* 総破精：縁から菌糸が毛羽立つ */
          c.strokeStyle = 'rgba('+FOAM+','+(gi*.6*sw).toFixed(2)+')'; c.lineWidth = 1; c.beginPath();
          for(j=0;j<16;j++){ var an = j/16*6.2832, L = 1.5+3.5*gi; c.moveTo(Math.cos(an)*q.rx, Math.sin(an)*q.ry); c.lineTo(Math.cos(an)*(q.rx+L), Math.sin(an)*(q.ry+L)); }
          c.stroke();
        }
        if(sw<.99){                    /* 突き破精：白い斑点が1つずつ増える */
          c.fillStyle = 'rgba('+FOAM+','+(.95*(1-sw)).toFixed(2)+')';
          for(j=0;j<6;j++){ var aj = c01(gi*6-j); if(aj<=0) break; c.beginPath(); c.arc(q.sp[j].u*q.rx, q.sp[j].v*q.ry, q.rx*q.sp[j].r*aj*1.6, 0, 6.2832); c.fill(); }
        }
        c.fillStyle = 'rgb('+GOLD+')';  /* 糖をつくる力：金の点 */
        if(q.e1<en){ c.beginPath(); c.arc(-q.rx*.3, -q.ry*.35, 2.2, 0, 6.2832); c.fill(); }
        if(q.e2<en){ c.beginPath(); c.arc(q.rx*.3, q.ry*.3, 2.2, 0, 6.2832); c.fill(); }
        c.restore();
      }
      if(ck>.01){                      /* 布 */
        var yb = 16+(H-24)*ck, x;
        c.beginPath(); c.moveTo(6,6); c.lineTo(W-6,6); c.lineTo(W-6,yb);
        for(x=W-6;x>6;x-=12) c.lineTo(x, yb+Math.sin(x*.05)*3);
        c.lineTo(6,yb); c.closePath();
        c.fillStyle = 'rgba(246,241,230,'+(.05+.06*ck).toFixed(3)+')'; c.fill();
        c.strokeStyle = 'rgba(246,241,230,.32)'; c.lineWidth = 1; c.stroke();
      }
      if(hk>.02){                      /* 熱の筋 */
        c.strokeStyle = 'rgba('+(hot>.5?RED:WARN)+','+(.2+.6*hk).toFixed(2)+')'; c.lineWidth = 2; c.lineCap = 'round';
        for(i=0;i<6;i++){
          var hx = W*(i+.5)/6, base = H*.29, top = base-(8+18*hk); c.beginPath();
          for(var y=base;y>=top;y-=3){ var xx = hx+Math.sin(y*.16+tm*2.4+i)*(3+2*hk); if(y===base) c.moveTo(xx,y); else c.lineTo(xx,y); }
          c.stroke();
        }
      }
    });
    api.hop = function(){ if(motionOK()) hopT = api.t(); };
    return api;
  }

  /* --- 酛：小さな桶の中で、酸に守られて酵母が増える ---
     状態：yeast 0〜100（緑の酵母の数）／acid 0〜100（金の点の数）／guard 真偽（桶の内側に金の輪＝酸の守り）
           zatsu 0〜100（赤い雑菌の数）／temp ℃（液の色。5℃＝青み〜28℃＝橙み） */
  function moto(canvas, get){
    var st = {}, al = {y:[], a:[], z:[]}, HY = homes(2203, 26, .11), HA = homes(771, 40, 0), HZ = homes(9151, 22, .08);
    var YC = rgb(canvas,'--p-green','#8ad36b'), GOLD = rgb(canvas,'--gold','#f2b43a'), ZC = rgb(canvas,'--red','#ff5a45');
    return scene(canvas, get, function(c, W, H, s, tm, k){
      var x0 = W*.07, x1 = W*.93, y0 = H*.08, y1 = H*.95, ys = H*.22, r = 20, R = Math.max(5, Math.min(W,H)*.04),
          tk = ease(st,'tk',c01((s.temp-5)/23),k), gk = ease(st,'gk',s.guard?1:0,k), sp = .5+tk,
          ny = s.yeast>=1 ? Math.max(1, Math.round(c01(s.yeast/100)*26)) : 0, na = Math.round(c01(s.acid/100)*40), nz = Math.round(c01(s.zatsu/100)*22), i, p, x, y;
      var bx = x0+R*2, bw = x1-x0-R*4, by = ys+R*2, bh = y1-ys-R*4;
      liquid(c, x0, ys, x1, y1, r, tk);
      if(gk>.01){ c.lineWidth = 3; c.strokeStyle = 'rgba('+GOLD+','+(.6*gk).toFixed(2)+')'; vessel(c, x0+6, ys+3, x1-6, y1-6, r-4); c.stroke(); }
      c.fillStyle = 'rgb('+GOLD+')';
      for(i=0;i<40;i++){ var aa = ease(al.a,i,i<na?1:0,k); if(aa<=.01) continue; p = HA[i];
        c.globalAlpha = .85*aa; c.beginPath(); c.arc(bx+bw*p.u+Math.sin(tm*sp*.8+p.a*6.28)*3, by+bh*p.v+Math.cos(tm*sp*.7+p.b*6.28)*3, 2.2, 0, 6.2832); c.fill(); }
      c.globalAlpha = 1;
      for(i=0;i<22;i++){ var az = ease(al.z,i,i<nz?1:0,k); if(az<=.01) continue; p = HZ[i];
        x = bx+bw*p.u+Math.sin(tm*sp*1.3+p.a*6.28)*5; y = by+bh*p.v+Math.cos(tm*sp*1.1+p.b*6.28)*4;
        c.save(); c.translate(x,y); c.rotate(p.a*6.28+Math.sin(tm*sp+p.b*6)*.5); c.lineCap = 'round'; c.lineWidth = R*.7*az;
        c.strokeStyle = 'rgba('+ZC+','+(.9*az).toFixed(2)+')'; c.beginPath(); c.moveTo(-R*.8,0); c.lineTo(R*.8,0); c.stroke(); c.restore(); }
      for(i=0;i<26;i++){ var ay = ease(al.y,i,i<ny?1:0,k); p = HY[i];
        cell(c, bx+bw*p.u+Math.sin(tm*sp*.9+p.a*6.28)*4, by+bh*p.v+Math.cos(tm*sp*.8+p.b*6.28)*3, R, p.a*6.28, YC, ay); }
      c.lineWidth = 2; c.strokeStyle = 'rgba(246,241,230,.45)'; vessel(c, x0, y0, x1, y1, r); c.stroke();
      c.lineWidth = 1; c.strokeStyle = 'rgba(246,241,230,.3)'; c.beginPath(); c.moveTo(x0,ys); c.lineTo(x1,ys); c.stroke();
    });
  }

  /* --- 醪：タンクの中で、米が溶けて糖になり、酵母がそれを酒に変える ---
     状態：rice 0〜1（底の米粒の数）／sugar 0〜1（金の六角の数）／yeast 0〜1（緑の酵母の数）／alc 0〜1（藤色のしずくの数）
           foam 0〜1（液面の泡の高さと、上がる泡の数・速さ）／temp ℃（液の色。5℃＝青み〜24℃＝橙み） */
  function tank(canvas, get){
    var st = {}, al = {r:[], s:[], y:[], e:[]}, HS = homes(3301, 22, .1), HY = homes(1207, 16, .12), HE = homes(8807, 22, .09), HB = homes(515, 14, 0),
        HR = homes(6011, 30, .05).sort(function(a,b){ return b.v-a.v; });
    var YC = rgb(canvas,'--p-green','#8ad36b'), GOLD = rgb(canvas,'--gold','#f2b43a'), AC = rgb(canvas,'--alc','#9a80d4'), FOAM = rgb(canvas,'--foam','#fff7e6');
    return scene(canvas, get, function(c, W, H, s, tm, k){
      var x0 = W*.07, x1 = W*.93, y0 = H*.05, y1 = H*.96, ys = H*.30, r = 20, R = Math.max(5, Math.min(W,H)*.036),
          tk = ease(st,'tk',c01((s.temp-5)/19),k), fk = ease(st,'fk',c01(s.foam),k),
          nr = Math.round(c01(s.rice)*30), ns = Math.round(c01(s.sugar)*22), ny = Math.round(c01(s.yeast)*16), ne = Math.round(c01(s.alc)*22), i, p, a, x, y;
      var bx = x0+R*2, bw = x1-x0-R*4, by = ys+R*2, bh = y1-ys-R*4;
      liquid(c, x0, ys, x1, y1, r, tk);
      c.fillStyle = 'rgb('+FOAM+')';                                   /* 米：底にたまり、溶けると上から消える */
      for(i=0;i<30;i++){ a = ease(al.r,i,i<nr?1:0,k); if(a<=.01) continue; p = HR[i];
        c.globalAlpha = .7*a; c.save(); c.translate(bx+bw*p.u, by+bh*(.62+.38*p.v)); c.rotate(p.a*3.14);
        c.beginPath(); c.ellipse(0,0,R*.55,R*1.0,0,0,6.2832); c.fill(); c.restore(); }
      c.globalAlpha = 1;
      for(i=0;i<22;i++){ a = ease(al.s,i,i<ns?1:0,k); if(a<=.01) continue; p = HS[i];   /* 糖：金の六角 */
        x = bx+bw*p.u+Math.sin(tm*.8+p.a*6.28)*4; y = by+bh*(.08+.72*p.v)+Math.cos(tm*.7+p.b*6.28)*3;
        c.fillStyle = 'rgba('+GOLD+','+(.9*a).toFixed(2)+')'; c.beginPath();
        for(var j=0;j<6;j++){ var an = j/6*6.2832+.52; if(j) c.lineTo(x+Math.cos(an)*R*.7*a, y+Math.sin(an)*R*.7*a); else c.moveTo(x+Math.cos(an)*R*.7*a, y+Math.sin(an)*R*.7*a); }
        c.closePath(); c.fill(); }
      for(i=0;i<22;i++){ a = ease(al.e,i,i<ne?1:0,k); if(a<=.01) continue; p = HE[i];   /* アルコール：藤色のしずく */
        x = bx+bw*p.u+Math.sin(tm*.6+p.a*6.28)*5; y = by+bh*(.9*p.v)+Math.cos(tm*.5+p.b*6.28)*4;
        c.fillStyle = 'rgba('+AC+','+(.85*a).toFixed(2)+')'; c.beginPath();
        c.moveTo(x, y-R*.8*a); c.quadraticCurveTo(x+R*.75*a, y+R*.2*a, x, y+R*.6*a); c.quadraticCurveTo(x-R*.75*a, y+R*.2*a, x, y-R*.8*a); c.fill(); }
      for(i=0;i<16;i++){ a = ease(al.y,i,i<ny?1:0,k); p = HY[i];                         /* 酵母 */
        cell(c, bx+bw*p.u+Math.sin(tm*.9+p.a*6.28)*4, by+bh*(.05+.6*p.v)+Math.cos(tm*.8+p.b*6.28)*3, R, p.a*6.28, YC, a); }
      var nb = Math.round(fk*14);                                       /* 上がる泡 */
      c.lineWidth = 1; c.strokeStyle = 'rgba('+FOAM+',.55)';
      for(i=0;i<nb;i++){ p = HB[i]; var ph = (p.v+tm*(.12+.4*fk)*(.6+p.a*.8))%1;
        c.beginPath(); c.arc(bx+bw*p.u+Math.sin(tm*2+p.b*6.28)*2, y1-R-(y1-R-ys)*ph, 1.5+p.b*2.5, 0, 6.2832); c.stroke(); }
      if(fk>.04){                                                       /* 液面の泡：勢いが強いほど高く積もる */
        var rb = 4+fk*7, n = Math.ceil((x1-x0)/(rb*1.5)), rows = fk>.85 ? 3 : fk>.5 ? 2 : 1, row;
        for(row=rows-1;row>=0;row--){
          c.fillStyle = 'rgba('+FOAM+','+(.9-.18*row).toFixed(2)+')';
          for(i=0;i<=n;i++){ var bob = Math.sin(tm*1.6+i*1.7+row)*1.2;
            c.beginPath(); c.arc(Math.min(x1-rb, Math.max(x0+rb, x0+(x1-x0)*(i+(row%2)*.5)/n)), ys-row*rb*1.1+bob, rb*(1-.12*row), 0, 6.2832); c.fill(); }
        }
      } else { c.lineWidth = 1; c.strokeStyle = 'rgba(246,241,230,.3)'; c.beginPath(); c.moveTo(x0,ys); c.lineTo(x1,ys); c.stroke(); }
      c.lineWidth = 2; c.strokeStyle = 'rgba(246,241,230,.45)'; vessel(c, x0, y0, x1, y1, r); c.stroke();
    });
  }

  /* --- 入門（index）の見本の絵：段を切り替えて見せる ---
     HTML： <div class="pic" id="picKoji"><div class="scene"><canvas role="img" aria-label="…"></canvas></div><div class="seg"></div></div>
     JS：   Kura.demo(document.getElementById('picKoji'), 'koji', [['はじめ',{…}],['おわり',{…}]]);
     画面に入ったら1回だけ、段を順に送る（動きを減らす設定では送らない）。押したらその段で止まる。 */
  function demo(box, kind, states){
    var cv = box.querySelector('canvas'), seg = box.querySelector('.seg'), cur = 0, timer = 0, played = false, btns = [];
    var pic = ({koji:koji, moto:moto, tank:tank})[kind](cv, function(){ return states[cur][1]; });
    function set(i){ cur = i; btns.forEach(function(b,j){ b.setAttribute('aria-pressed', j===i ? 'true' : 'false'); }); pic.draw(); }
    states.forEach(function(st, i){
      var b = document.createElement('button'); b.type = 'button'; b.textContent = st[0];
      b.addEventListener('click', function(){ clearTimeout(timer); played = true; set(i); });
      seg.appendChild(b); btns.push(b);
    });
    set(0);
    if('IntersectionObserver' in window){
      new IntersectionObserver(function(es){
        if(!es[0].isIntersecting || played || !motionOK()) return;
        played = true;
        (function next(i){ if(i>=states.length) return; timer = setTimeout(function(){ set(i); next(i+1); }, 1400); })(1);
      }, {threshold:.6}).observe(box);
    }
    return pic;
  }

  /* 頁で選んだ物を、ブラウザの「戻る」で開き直した時のために履歴へ覚える（URL は変えない）。kept() は、無ければ null */
  function keep(o){ try{ history.replaceState(Object.assign({}, history.state, {kura:o}), ''); }catch(e){} }
  function kept(){ try{ return (history.state && history.state.kura) || null; }catch(e){ return null; } }

  window.Kura = {keep:keep, kept:kept, motionOK:motionOK, motionButton:motionButton, has:has, hrefTo:hrefTo, road:render, roadTo:roadTo,
                 grow:grow, count:count, loop:loop, koji:koji, moto:moto, tank:tank, demo:demo};

  /* ===== のぞく型の再生枠（Kura.peek）＝使い方は先頭のコメント ===== */
  function peek(o){
    var cv = o.canvas, ctx = cv.getContext('2d');
    var unit = o.unit || '日', aspect = o.aspect || 16/11, seconds = o.seconds || 45;
    var fmt = o.fmt || function(t){ return Math.floor(t+1e-6)+(unit==='時間' ? '時間目' : '日目'); };
    /* 絵の箱を組む：canvas を .pk-view で包み、左上に時刻、すぐ下に再生の線（出来事の所で切れる）、その下に1段で「再生・字幕・速さ」。
       絵を押しても再生と一時停止ができる。まん中の大きな印は、はじめの1回だけ出す（止めて見る時に絵を隠さない）*/
    var view = document.createElement('div'); view.className = 'pk-view';
    cv.parentNode.insertBefore(view, cv); view.appendChild(cv);
    var lab = document.createElement('div'); lab.className = 'pk-time'; view.appendChild(lab);
    var svg = function(d){ return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'; };
    var ICON = {play:svg('M8 5v14l11-7z'), pause:svg('M6 5h4v14H6zM14 5h4v14h-4z'), again:svg('M12 5V1L7 6l5 5V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z')};
    var big = document.createElement('div'); big.className = 'pk-big'; big.innerHTML = ICON.play; view.appendChild(big);
    var line = document.createElement('div'); line.className = 'pk-line';
    line.innerHTML = '<input type="range" class="pk-seek" min="0" max="1" step="0.01" value="0" aria-label="'+(unit==='時間'?'時間':'日付')+'"><div class="pk-track"></div><span class="pk-dot"></span>';
    var bar = document.createElement('div'); bar.className = 'pk-bar';
    bar.innerHTML = '<button type="button" class="pk-play"></button><div class="pk-cap" aria-live="polite"></div><button type="button" class="pk-speed"></button>';
    view.parentNode.insertBefore(line, view.nextSibling); view.parentNode.insertBefore(bar, line.nextSibling);
    var playBtn = bar.querySelector('.pk-play'), cap = bar.querySelector('.pk-cap'), speedEl = bar.querySelector('.pk-speed'),
        seekEl = line.querySelector('.pk-seek'), track = line.querySelector('.pk-track'), dot = line.querySelector('.pk-dot'), SEG = [], fill = null, drag = null;

    var R = {t:[0], s:[null]}, EV = [], END = null, t = 0, t0 = 0, t1 = 1, playing = false, revealed = false, mul = 1;
    var W = 0, H = 0, fresh = true, raf = 0, last = 0, clk = 0, vis = true, capKey = '', curEv = '';
    var CAP_SEC = 1.5, NEAR_SEC = 0.25;   /* 字幕を重ねる窓／ほぼ同時とみなす幅（どちらも「ふつう」の速さの実時間・秒）*/

    function span(){ return Math.max(1e-6, t1 - t0); }
    function stateAt(tt){
      var a = R.t, lo = 0, hi = a.length - 1;
      if(tt <= a[0]) return o.interp ? o.interp(R.s[0], R.s[0], 0, tt) : R.s[0];
      if(tt >= a[hi]) return o.interp ? o.interp(R.s[hi], R.s[hi], 0, tt) : R.s[hi];
      while(hi - lo > 1){ var m = (lo + hi) >> 1; if(a[m] <= tt) lo = m; else hi = m; }
      if(!o.interp) return R.s[lo];
      return o.interp(R.s[lo], R.s[lo+1], (tt - a[lo]) / ((a[lo+1] - a[lo]) || 1), tt);
    }
    function resize(){
      var w = Math.round(view.clientWidth); if(!w) return;
      var h = Math.round(Math.min(w / aspect, Math.max(o.minH || 220, window.innerHeight * 0.55)));
      if(w===W && h===H) return;
      var d = Math.min(2, window.devicePixelRatio || 1);
      W = w; H = h; cv.width = W * d; cv.height = H * d; cv.style.height = H + 'px';
      ctx.setTransform(d, 0, 0, d, 0, 0); fresh = true; paint(performance.now(), 0);
    }
    function setPlaying(p){
      playing = p; face(); kick();
    }
    var faceKey = '';
    function face(){   /* 再生ボタンの印と、まん中の大きな印 */
      var k = playing ? 'pause' : t >= t1 - 1e-6 ? 'again' : 'play';
      if(k !== faceKey){ faceKey = k; playBtn.innerHTML = ICON[k]; playBtn.setAttribute('aria-label', {pause:'一時停止', again:'もう一度再生', play:'再生'}[k]); }
      big.hidden = playing || t > t0 + 1e-6;
    }
    function toggle(){ if(!playing && t >= t1 - 1e-6) t = t0; setPlaying(!playing); }
    /* 再生の線：出来事の時刻で切る（近すぎる物はまとめる）*/
    function cutTrack(){
      var p = [t0], gap = span() * .02;
      EV.forEach(function(e){ if(e.at - p[p.length-1] >= gap && t1 - e.at >= gap) p.push(e.at); }); p.push(t1);
      SEG = p.slice(0, -1);   /* 区間の始まり。見える切れ目の右はしが、その出来事の時刻とぴったり合う */
      var h = SEG.map(function(a, i){ return '<i style="left:'+(100 * (a - t0) / span()).toFixed(3)+'%;width:calc('+(100 * (p[i+1] - a) / span()).toFixed(3)+'% - '+(i < SEG.length - 1 ? 3 : 0)+'px)"></i>'; }).join('');
      track.innerHTML = '<div>'+h+'</div><div class="on">'+h+'</div>'; fill = track.lastChild;
    }
    function drawTrack(){
      fill.style.clipPath = 'inset(0 ' + (100 - 100 * (t - t0) / span()).toFixed(2) + '% 0 0)';
      dot.style.left = 'clamp(8px,' + (100 * (t - t0) / span()).toFixed(2) + '%,calc(100% - 8px))';
    }
    /* 1コマ描く。still＝動かさずに止めた絵（動きを減らす設定・シーク直後の待機）*/
    function paint(now, dt){
      if(!W || !R.s[0]) return;
      var still = !motionOK() && !playing;   /* 再生を押したら、動きを減らす設定でも絵ごと動かす */
      o.draw(ctx, W, H, stateAt(t), clk * 1000, {t:t, dt:dt, still:still, fresh:fresh, playing:playing});
      fresh = false;
      lab.innerHTML = '<b>'+fmt(t)+'</b>';
      if(document.activeElement !== seekEl) seekEl.value = t;
      drawTrack();
      // 出来事：いま以前で最後のもの（cur）。字幕には、直前の短い窓（実時間で約1.5秒）に起きた物も重ねる（新しい方から2件まで・表示は古い順）。一覧も同じ組を光らせる
      var cur = -1; for(var i=0;i<EV.length;i++){ if(EV[i].at <= t + 1e-6) cur = i; }
      var hold = o.captionHold != null ? o.captionHold : span() * 0.06;
      var win = CAP_SEC * span() / seconds * mul, grp = [];
      if(cur >= 0 && t - EV[cur].at < Math.max(hold, win)){
        for(var g=cur; g>=0 && grp.length<2; g--){ if(g!==cur && t - EV[g].at >= win) break; grp.unshift(g); }
      }
      if(!grp.length && cur >= 0) grp = [cur];      /* 次の出来事までは、最後の1件を出したままにする */
      var key = grp.join(',');
      if(key !== capKey){
        capKey = key;
        cap.innerHTML = grp.map(function(g){ return '<div>'+EV[g].text.replace(/[^。]+。?/g, '<span>$&</span>')+'</div>'; }).join('');   /* 日数は絵の左上だけに出す（字幕にも出すと、いまの日と食い違って見える）*/
        cap.classList.remove('tight'); if(cap.scrollHeight > cap.clientHeight + 1) cap.classList.add('tight');   /* 2件が重なって入りきらない時だけ、字を少し小さくする */
      }
      if(o.list && key+'|'+cur !== curEv){
        curEv = key+'|'+cur;
        var lis = o.list.children;
        for(var j=0;j<lis.length;j++){ lis[j].className = grp.indexOf(j) >= 0 ? 'now' : j <= cur ? 'past' : 'fut'; }
      }
      if(!revealed && t >= t1 - 1e-6) reveal();
    }
    function tick(now){
      raf = 0;
      if(!vis || document.hidden){ last = 0; return; }
      var dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
      if(playing || motionOK()) clk += dt;   /* 絵の時計。止めている間は進めないので、再生と停止で粒の位置が跳ばない */
      if(playing && !(drag && drag.on)){ t += dt * span() / seconds * mul; if(t >= t1){ t = t1; setPlaying(false); } }
      if(playing || motionOK()) kick(); else last = 0;   /* 予約は1つだけ。描く前に予約し、1コマの失敗で止まらないように */
      paint(now, dt);
    }
    function kick(){ if(!raf && vis && !document.hidden) raf = requestAnimationFrame(tick); }
    function seek(tt){
      t = Math.max(t0, Math.min(t1, tt));
      if(playing && t >= t1) setPlaying(false); else face();
      paint(performance.now(), 0); kick();
    }
    function reveal(){
      revealed = true; renderEnd();
      if(o.onReveal) o.onReveal(END);
    }
    function renderEnd(){
      if(!o.end) return;
      if(!END){ o.end.innerHTML = ''; return; }
      if(revealed){
        o.end.innerHTML = '<p class="pk-res '+(END.kind||'ok')+'">'+END.title+'</p>' + (END.name ? '<p class="pk-name">'+END.name+'</p>' : '') + (END.text ? '<p class="pk-why">'+END.text+'</p>' : '');
      } else {
        o.end.innerHTML = '<p class="pk-wait">最後まで再生すると結末が出ます。<button type="button" class="pk-reveal">先に見る</button></p>';
        o.end.querySelector('.pk-reveal').addEventListener('click', reveal);
      }
    }
    function buildList(){
      if(!o.list) return;
      o.list.innerHTML = EV.map(function(e, i){
        return '<li class="fut"><button type="button" data-i="'+i+'"><span class="d">'+fmt(e.t)+'</span><span>'+e.text+'</span></button></li>';
      }).join('');
      curEv = '';
    }
    if(o.list) o.list.addEventListener('click', function(ev){
      var b = ev.target.closest('button[data-i]'); if(!b) return;
      seek(EV[+b.getAttribute('data-i')].at + 1e-4);
    });
    function mark(key){
      if(!o.presets) return;
      var bs = o.presets.querySelectorAll('[data-p]');
      for(var i=0;i<bs.length;i++) bs[i].setAttribute('aria-pressed', bs[i].getAttribute('data-p')===key ? 'true' : 'false');
    }
    if(o.presets) o.presets.addEventListener('click', function(ev){
      var b = ev.target.closest('[data-p]'); if(!b) return;
      mark(b.getAttribute('data-p')); if(o.onPick) o.onPick(b.getAttribute('data-p'));
    });

    playBtn.addEventListener('click', toggle);
    view.addEventListener('click', toggle);
    seekEl.addEventListener('input', function(){ seek(+seekEl.value); });   /* キーボードと読み上げ用。指とマウスは下の線で受ける */
    /* 線を押す・なぞる。押した所の近くに切れ目があれば、その出来事の始まりへ合わせる。指は、横になぞるか離した時に動かす（縦のスクロールで飛ばないように）*/
    function at(e, snap){
      var r = track.getBoundingClientRect(), v = t0 + span() * Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), n = 10 / r.width * span(), p = v;
      if(snap) SEG.forEach(function(a){ if(Math.abs(a - p) < n){ n = Math.abs(a - p); v = a + (a > t0 ? 1e-4 : 0); } });   /* いちばん近い切れ目へ */
      seek(t1 - v < 10 / r.width * span() ? t1 : v);   /* 右端は指が届きにくいので、近ければ終わりに合わせる */
    }
    line.addEventListener('pointerdown', function(e){ if(e.button || e.ctrlKey) return; drag = {x:e.clientX, on:e.pointerType === 'mouse'}; line.setPointerCapture(e.pointerId); if(drag.on) at(e, true); });
    line.addEventListener('pointermove', function(e){ if(!drag) return; if(Math.abs(e.clientX - drag.x) > 4) drag.on = drag.go = true; if(drag.go) at(e); });
    line.addEventListener('pointerup', function(e){ if(drag && !drag.on) at(e, true); drag = null; });
    ['pointercancel', 'lostpointercapture'].forEach(function(n){ line.addEventListener(n, function(){ drag = null; }); });
    function speed(v){ mul = v; speedEl.innerHTML = '<small>速さ</small>' + v + '倍'; speedEl.setAttribute('aria-label', '再生の速さ ' + v + '倍。押すと変わる'); }
    speedEl.addEventListener('click', function(){ speed({1:2, 2:.5, .5:1}[mul]); }); speed(1);
    if('IntersectionObserver' in window){
      new IntersectionObserver(function(es){ vis = es[es.length-1].isIntersecting; if(vis) kick(); }).observe(view);
    }
    document.addEventListener('visibilitychange', function(){ if(document.hidden) last = 0; else kick(); });
    if(mq.addEventListener) mq.addEventListener('change', function(){ fresh = true; paint(performance.now(), 0); kick(); });
    if('ResizeObserver' in window) new ResizeObserver(resize).observe(view); else window.addEventListener('resize', resize);
    window.addEventListener('resize', resize);

    /* 記録を載せる。rec={t:[…], s:[…]}／events=[{t,text,kind}]／end={kind:'ok'|'warn'|'ng', title, text} */
    function load(rec, events, end, opt){
      opt = opt || {}; if(opt.seconds) seconds = opt.seconds;   /* 絵を切り替える頁（搾り）は、絵ごとに長さを変えられる */
      R = rec; END = end || null;
      t0 = R.t[0]; t1 = R.t[R.t.length - 1]; t = t0; revealed = false; fresh = true; capKey = ''; curEv = '';
      /* 時刻順に並べる（同じ時刻なら渡された順）。ほぼ同時（実時間で NEAR_SEC 未満の差）の組は、組の最初の時刻で一緒に出す（at＝出す時刻、t＝見せる時刻）*/
      var near = NEAR_SEC * span() / seconds;
      EV = (events || []).map(function(e, i){ return {t:e.t, text:e.text, kind:e.kind, i:i}; }).sort(function(a, b){ return a.t - b.t || a.i - b.i; });
      for(var k=0, at=-Infinity; k<EV.length; k++){ if(EV[k].t - at >= near) at = EV[k].t; EV[k].at = at; }
      cap.innerHTML = '';
      seekEl.min = t0; seekEl.max = t1; seekEl.step = span() / 1000; seekEl.value = t0;
      cutTrack(); buildList(); renderEnd(); resize();
      setPlaying(!!opt.play && motionOK());
      paint(performance.now(), 0);
    }
    resize();
    return {load:load, seek:seek, mark:mark, reveal:reveal,
            play:function(){ if(t >= t1 - 1e-6) t = t0; setPlaying(true); }, pause:function(){ setPlaying(false); },
            time:function(){ return t; }, revealed:function(){ return revealed; }, redraw:function(){ paint(performance.now(), 0); }};
  }
  window.Kura.peek = peek;
  render();
})();
