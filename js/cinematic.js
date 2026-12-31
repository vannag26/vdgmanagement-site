/* V&DG Management cinematic motion & lazy media. Respects prefers-reduced-motion. */
(function(){
  var rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hdr = document.querySelector('.site-header');
  function onScrollHdr(){ if(hdr) hdr.classList.toggle('is-scrolled', window.scrollY > 14); }
  onScrollHdr();
  window.addEventListener('scroll', onScrollHdr, {passive:true});

  // Scroll reveal
  var sel = '.section .kicker, .section h2, .section .lead, .strip-text, .path, .offer, .fit, .guarantees li, .steps li, .by-design, .creds li, .faq-list details, .lead-form';
  var els = Array.prototype.slice.call(document.querySelectorAll(sel));
  if(!rm && 'IntersectionObserver' in window){
    els.forEach(function(el){
      el.classList.add('rv');
      var sibs = Array.prototype.slice.call(el.parentNode.children).filter(function(n){return n.classList.contains('rv');});
      var i = sibs.indexOf(el);
      if(i > 0) el.style.setProperty('--d', Math.min(i, 4) * 0.07 + 's');
    });
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } });
    }, {threshold:0.08, rootMargin:'0px 0px -5% 0px'});
    els.forEach(function(el){ io.observe(el); });
  }

  // Subtle parallax on desktop
  if(!rm && window.innerWidth > 760){
    var px = Array.prototype.slice.call(document.querySelectorAll('.hero > picture, .final > picture'));
    var ticking = false;
    function par(){
      px.forEach(function(p){
        var r = p.parentNode.getBoundingClientRect();
        if(r.bottom < 0 || r.top > window.innerHeight) return;
        var prog = (r.top + r.height/2 - window.innerHeight/2) / window.innerHeight;
        p.style.setProperty('--py', (prog * -34).toFixed(1) + 'px');
      });
      ticking = false;
    }
    window.addEventListener('scroll', function(){ if(!ticking){ ticking = true; requestAnimationFrame(par); } }, {passive:true});
    window.addEventListener('resize', par);
    par();
  }

  // Subtle governance-network canvas nodes on Hero and Final CTA (desktop/tablet, decorative only)
  if(!rm && window.innerWidth > 640){
    Array.prototype.slice.call(document.querySelectorAll('.hero, .final')).forEach(function(host){
      var c = document.createElement('canvas'); c.className = 'nodes'; c.setAttribute('aria-hidden','true');
      var pic = host.querySelector('picture');
      if(pic && pic.nextSibling) host.insertBefore(c, pic.nextSibling); else host.appendChild(c);
      var ctx = c.getContext('2d'); if(!ctx) return;
      var W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2), pts = [], raf = null, visible = true;
      function size(){
        var r = c.getBoundingClientRect(); W = r.width; H = r.height;
        c.width = Math.round(W*dpr); c.height = Math.round(H*dpr); ctx.setTransform(dpr,0,0,dpr,0,0);
        var n = Math.max(12, Math.min(36, Math.round(W*H/32000)));
        pts = [];
        for(var i=0;i<n;i++){
          pts.push({x:W*(0.42+Math.random()*0.58), y:Math.random()*H, vx:(Math.random()-.5)*0.16, vy:(Math.random()-.5)*0.16, r:Math.random()*1.5+0.8, hi:Math.random()<0.35});
        }
      }
      function draw(){
        ctx.clearRect(0,0,W,H);
        var D = Math.min(180, Math.max(105, W/8.5));
        for(var i=0;i<pts.length;i++){
          for(var j=i+1;j<pts.length;j++){
            var a=pts[i], b=pts[j], dx=a.x-b.x, dy=a.y-b.y, d=Math.sqrt(dx*dx+dy*dy);
            if(d < D){
              ctx.strokeStyle = 'rgba(232,206,122,'+((1-d/D)*0.34)+')';
              ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke();
            }
          }
        }
        pts.forEach(function(p){
          ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,Math.PI*2);
          ctx.fillStyle = p.hi ? 'rgba(246,229,168,.92)' : 'rgba(212,175,55,.82)';
          ctx.fill();
        });
      }
      function step(){
        pts.forEach(function(p){
          p.x += p.vx; p.y += p.vy;
          if(p.x < W*0.38 || p.x > W) p.vx *= -1;
          if(p.y < 0 || p.y > H) p.vy *= -1;
        });
        draw();
        if(visible && !document.hidden) raf = requestAnimationFrame(step);
      }
      size(); draw();
      window.addEventListener('resize', function(){ size(); draw(); });
      if('IntersectionObserver' in window){
        new IntersectionObserver(function(es){
          es.forEach(function(e){
            if(e.isIntersecting && !visible){ visible = true; raf = requestAnimationFrame(step); }
            else if(!e.isIntersecting){ visible = false; if(raf) cancelAnimationFrame(raf); }
          });
        }).observe(host);
      }
      raf = requestAnimationFrame(step);
      document.addEventListener('visibilitychange', function(){
        if(!document.hidden && visible){ if(raf) cancelAnimationFrame(raf); raf = requestAnimationFrame(step); }
      });
    });
  }

  // Lazy-load 30s explainer video on click
  var playBtn = document.getElementById('playbtn');
  var vframe = document.getElementById('vframe');
  if(playBtn && vframe){
    playBtn.addEventListener('click', function(){
      var v = document.createElement('video');
      v.controls = true; v.autoplay = true; v.playsInline = true;
      v.poster = 'media/vdg-commercial-poster.jpg';
      var s = document.createElement('source');
      s.src = 'media/vdg-commercial.mp4'; s.type = 'video/mp4';
      v.appendChild(s);
      vframe.innerHTML = '';
      vframe.appendChild(v);
      v.focus();
    });
  }

  // Lazy-load #about-video ONLY when scrolled near #about (saves ~2.2MB on initial mobile load!)
  var av = document.getElementById('about-video');
  var atog = av && av.parentNode.querySelector('.about-video-toggle');
  if(av && atog && !rm){
    var loaded = false;
    function loadAndPlay(){
      if(loaded) return;
      loaded = true;
      var s1 = document.createElement('source'); s1.src = 'media/founder-mission.webm'; s1.type = 'video/webm';
      var s2 = document.createElement('source'); s2.src = 'media/founder-mission.mp4'; s2.type = 'video/mp4';
      av.appendChild(s1); av.appendChild(s2);
      av.load();
      av.play().catch(function(){});
    }
    if('IntersectionObserver' in window){
      var vio = new IntersectionObserver(function(es){
        es.forEach(function(e){ if(e.isIntersecting){ loadAndPlay(); vio.disconnect(); } });
      }, {rootMargin:'220px 0px'});
      vio.observe(av);
    } else {
      loadAndPlay();
    }
    atog.addEventListener('click', function(){
      if(!loaded) loadAndPlay();
      if(av.paused){ av.play(); atog.firstChild.nodeValue = 'Pause'; atog.setAttribute('aria-pressed','false'); }
      else { av.pause(); atog.firstChild.nodeValue = 'Play'; atog.setAttribute('aria-pressed','true'); }
    });
  }
})();
