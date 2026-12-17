// 写真を大きく見る（ギャラリーとチラシ）
(function(){
  var links=[].slice.call(document.querySelectorAll('.thumbs a, a.flyer'));
  if(!links.length)return;
  var lb=document.querySelector('dialog.lb');
  if(!lb){lb=document.createElement('dialog');lb.className='lb';lb.setAttribute('aria-label','写真');
    lb.innerHTML='<button class="x" type="button" aria-label="閉じる">×</button><button class="prev" type="button" aria-label="前の写真">‹</button><figure><img alt=""><figcaption></figcaption></figure><button class="next" type="button" aria-label="次の写真">›</button>';
    document.body.appendChild(lb);}
  if(typeof lb.showModal!=='function')return; // 古いブラウザは普通に画像を開く
  var img=lb.querySelector('img'),cap=lb.querySelector('figcaption'),cur=0;
  function show(i){cur=(i+links.length)%links.length;var a=links[cur];img.src=a.getAttribute('href');img.alt=(a.querySelector('img')||{}).alt||'';cap.textContent=a.dataset.cap||'';}
  links.forEach(function(a,i){a.addEventListener('click',function(e){e.preventDefault();show(i);lb.showModal();});});
  lb.querySelector('.x').onclick=function(){lb.close();};
  lb.querySelector('.prev').onclick=function(){show(cur-1);};
  lb.querySelector('.next').onclick=function(){show(cur+1);};
  lb.addEventListener('click',function(e){if(e.target===lb)lb.close();});
  lb.addEventListener('keydown',function(e){if(e.key==='ArrowLeft')show(cur-1);if(e.key==='ArrowRight')show(cur+1);});
  var hide=links.length<2;lb.querySelector('.prev').hidden=hide;lb.querySelector('.next').hidden=hide;
})();
// いま見ている年を年タブで光らせる
(function(){
  var tabs=document.querySelectorAll('.years a');if(!tabs.length||!('IntersectionObserver' in window))return;
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){tabs.forEach(function(t){var on=t.getAttribute('href')==='#'+e.target.id;t.classList.toggle('on',on);if(on&&t.scrollIntoView)t.parentNode.scrollLeft=t.offsetLeft-t.parentNode.clientWidth/2;});}});},{rootMargin:'-45% 0px -50% 0px'});
  document.querySelectorAll('.year').forEach(function(s){io.observe(s);});
})();

// 見えてきたら、ふわっと出す
(function(){
  if(!('IntersectionObserver' in window))return;
  var els=document.querySelectorAll('.head,.live-in>*,.greet-in>*,.stats li,.miles li,.area,.fam,.teacher,.comp,.timeline li,.note,.banner');
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{rootMargin:'0px 0px -8% 0px'});
  els.forEach(function(el){
    var sib=el.parentNode?Array.prototype.indexOf.call(el.parentNode.children,el):0;
    el.style.transitionDelay=Math.min(sib,5)*90+'ms';
    el.classList.add('rv');io.observe(el);
  });
})();

/* ===== 12-15 WordPress版で決めた動き ===== */
/* 「軌跡」の帯：大会の写真8枚＋ステージの写真5枚を、6秒ごとにフェードで入れかえる */
(function(){
  var sec=document.querySelector('.history[data-bg]'); if(!sec) return;
  function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var x=a[i];a[i]=a[j];a[j]=x;}return a;}
  var a,b; try{a=JSON.parse(sec.getAttribute('data-bg'));b=JSON.parse(sec.getAttribute('data-bg2')||'[]');}catch(e){return;}
  var urls=shuffle(shuffle(a).slice(0,8).concat(shuffle(b).slice(0,5)));
  if(!urls.length) return;
  var box=document.createElement('div'); box.className='bgs'; box.setAttribute('aria-hidden','true');
  sec.insertBefore(box,sec.firstChild);
  var imgs=urls.map(function(u){var i=new Image();i.alt='';i.decoding='async';i.dataset.src=u;box.appendChild(i);return i;});
  function load(k){var i=imgs[k];if(i&&!i.getAttribute('src'))i.src=i.dataset.src;}
  load(0);load(1); imgs[0].classList.add('on');
  var n=0;
  setInterval(function(){
    if(document.hidden) return;
    var next=(n+1)%imgs.length; load(next);
    if(!imgs[next].complete||!imgs[next].naturalWidth) return;
    imgs[n].classList.remove('on'); imgs[next].classList.add('on'); n=next; load((n+1)%imgs.length);
  },6000);
})();

/* 12-16 写真の順番：ランダム。ただし同じ衣装（グループ）の写真は続けない（最後→最初も） */
window.akOrder=function(items, firstGroup){
  function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var x=a[i];a[i]=a[j];a[j]=x;}return a;}
  for(var t=0;t<300;t++){
    var rest=shuffle(items.slice()), out=[], last=firstGroup||null, ok=true;
    while(rest.length){
      var k=-1; for(var i=0;i<rest.length;i++){ if(rest[i].g!==last){k=i;break;} }
      if(k<0){ok=false;break;}
      var it=rest.splice(k,1)[0]; out.push(it); last=it.g;
    }
    var start=firstGroup||(out[0]&&out[0].g);
    if(ok && (!out.length || out[out.length-1].g!==start)) return out;
  }
  return shuffle(items.slice());
};
/* トップの写真をフェードで入れかえる（ホーム・プロフィール共通）
   ・2枚目からは開くたびにランダムな順番（ホーム）
   ・次の写真だけ先に読みこむ／準備ができてから切りかえる
   ・消えていく写真も、寄っていく動きを止めない */
(function(){
  function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var x=a[i];a[i]=a[j];a[j]=x;}return a;}
  function slideshow(sec, firstSel, cls, rnd){
    var first=sec.querySelector(firstSel); if(!first) return;
    var urls; try{urls=JSON.parse(sec.getAttribute('data-slides'));}catch(e){return;}
    if(!urls.length) return;
    if(urls[0] && typeof urls[0]==='object') urls=window.akOrder(urls, sec.getAttribute('data-first-group')).map(function(o){return o.u;});
    else if(rnd) shuffle(urls);
    var imgs=[first], at=first;
    urls.forEach(function(u){
      var i=new Image(); i.className=cls; i.alt=''; i.decoding='async'; i.dataset.src=u;
      at.parentNode.insertBefore(i, at.nextSibling); at=i; imgs.push(i);
    });
    function load(k){ var i=imgs[k]; if(i && !i.getAttribute('src') && i.dataset.src) i.src=i.dataset.src; }
    function zoom(el){ el.classList.remove('z'); void el.offsetWidth; el.classList.add('z'); }
    function show(el){ zoom(el); if(el===first) el.classList.remove('off'); else el.classList.add('on'); }
    function hide(el){ if(el===first) el.classList.add('off'); else el.classList.remove('on'); }
    zoom(first); load(1);
    var n=0, busy=false;
    setInterval(function(){
      if(document.hidden || busy) return;
      var next=(n+1)%imgs.length, el=imgs[next];
      load(next);
      if(!el.complete || !el.naturalWidth) return;
      busy=true;
      var ready = el.decode ? el.decode().catch(function(){}) : Promise.resolve();
      ready.then(function(){
        requestAnimationFrame(function(){
          show(el); hide(imgs[n]); n=next; busy=false;
          load((n+1)%imgs.length);
        });
      });
    },7000);
  }
  var hero=document.querySelector('.hero[data-slides]');
  if(hero) slideshow(hero, '.hero-bg', 'hero-bg slide', true);
  var ph=document.querySelector('.phero[data-slides]');
  if(ph) slideshow(ph, ':scope > img', 'slide', false);
})();
/* 12-16 タブレット・スマホ：お問い合わせの背景をスクロールに合わせてゆっくり動かす */
(function(){
  var mq=window.matchMedia('(hover: none), (pointer: coarse), (any-pointer: coarse), (max-width: 760px)');
  var el=document.querySelector('.contact'); if(!el) return;
  var ticking=false;
  function upd(){
    ticking=false;
    if(!mq.matches){ el.style.removeProperty('--py'); return; }
    var r=el.getBoundingClientRect(), vh=window.innerHeight;
    if(r.bottom<0||r.top>vh) return;
    var p=(r.top+r.height/2-vh/2)/(vh/2+r.height/2); // -1〜1
    p=Math.max(-1,Math.min(1,p));
    el.style.setProperty('--py',(p*r.height*0.15).toFixed(1)+'px');
  }
  function req(){ if(!ticking){ ticking=true; requestAnimationFrame(upd); } }
  window.addEventListener('scroll',req,{passive:true});
  window.addEventListener('resize',req);
  upd();
})();

/* 12-16 プロフィール：もーらな・心音天舞の写真スライド（同じ衣装が続かないランダム順） */
(function(){
  var box=document.querySelector('.kslide[data-slides]'); if(!box) return;
  var items; try{items=JSON.parse(box.getAttribute('data-slides'));}catch(e){return;}
  items=window.akOrder(items);
  var figs=items.map(function(o){
    var f=document.createElement('figure'); f.className='ks';
    var im=new Image(); im.alt=''; im.decoding='async'; im.dataset.src=o.u;
    if(o.f){ f.classList.add('tall'); f._f=o.f; } // 12-16 縦写真は余白なし・顔のアップ（f＝顔の位置x,y と拡大率）
    f.appendChild(im); box.appendChild(f); return f;
  });
  // 縦写真：枠いっぱいに広げて、顔が真ん中に来るように位置と拡大を決める
  function fit(){
    var bw=box.clientWidth, bh=box.clientHeight; if(!bw) return;
    figs.forEach(function(f){
      if(!f._f) return; var im=f.firstChild, nw=im.naturalWidth||933, nh=im.naturalHeight||1400;
      var v=Math.min(1, bh*nw/(bw*nh)); // 縦のうち見えている割合
      var fx=f._f[0], fy=f._f[1], z=f._f[2]||1;
      var p=v>=1?0.5:Math.max(0,Math.min(1,(fy-v/2)/(1-v)));
      var oy=v>=1?fy:(fy-p*(1-v))/v; // 枠の中での顔の高さ
      im.style.objectPosition=(fx*100)+'% '+(p*100)+'%';
      im.style.transformOrigin=(fx*100)+'% '+(oy*100)+'%';
      im.style.transform=z>1?'scale('+z+')':'';
    });
  }
  fit(); addEventListener('resize',fit);
  figs.forEach(function(f){ if(f._f) f.firstChild.addEventListener('load',fit); });
  function load(k){ var f=figs[k]; if(!f) return; var im=f.firstChild; if(!im.getAttribute('src')){ im.src=im.dataset.src; f.style.setProperty('--bg','url("'+o(im.dataset.src)+'")'); } }
  function o(u){ return new URL(u, location.href).href.replace(/"/g,'%22'); }
  load(0); load(1); figs[0].classList.add('on');
  var n=0, busy=false, started=false;
  function step(){
    if(document.hidden || busy) return;
    var next=(n+1)%figs.length, im=figs[next].firstChild; load(next);
    if(!im.complete || !im.naturalWidth) return;
    busy=true;
    (im.decode?im.decode().catch(function(){}):Promise.resolve()).then(function(){
      requestAnimationFrame(function(){ figs[next].classList.add('on'); figs[n].classList.remove('on'); n=next; busy=false; load((n+1)%figs.length); });
    });
  }
  // 画面に入ってから動かしはじめる
  if('IntersectionObserver' in window){
    new IntersectionObserver(function(es,ob){ if(es[0].isIntersecting && !started){ started=true; setInterval(step,5000); ob.disconnect(); } },{rootMargin:'200px'}).observe(box);
  } else { setInterval(step,5000); }
})();

/* 12-17 オープニング画面：ENTER（またはスキップ）で消す。1日1回だけ出す */
(function(){
  var op=document.getElementById('opening'); if(!op || !document.documentElement.classList.contains('op')) return;
  var done=false;
  function close(){
    if(done) return; done=true;
    try{ localStorage.setItem('akOpening', new Date().toDateString()); }catch(e){}
    op.classList.add('out');
    setTimeout(function(){ document.documentElement.classList.remove('op'); op.remove(); }, 1100);
  }
  op.querySelector('.op-enter').addEventListener('click', close);
  op.querySelector('.op-skip').addEventListener('click', close);
  document.addEventListener('keydown', function(e){ if(e.key==='Enter'||e.key==='Escape') close(); });
  setTimeout(function(){ try{ op.querySelector('.op-enter').focus({preventScroll:true}); }catch(e){} }, 3200);
})();
