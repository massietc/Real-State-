'use strict';
(() => {
  const $ = (s, p=document) => p.querySelector(s), $$ = (s, p=document) => [...p.querySelectorAll(s)];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  document.documentElement.classList.add('js');
  const reveal = $$('.reveal');
  if ('IntersectionObserver' in window && !reduced.matches) {const observer = new IntersectionObserver(entries => entries.forEach(e => {if(e.isIntersecting){e.target.classList.add('visible');observer.unobserve(e.target);}}),{threshold:.08}); reveal.forEach(el=>observer.observe(el));} else reveal.forEach(el=>el.classList.add('visible'));
  const menu = $('#menuToggle'), nav = $('#siteNav');
  menu.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')==='true';menu.setAttribute('aria-expanded',String(!open));menu.setAttribute('aria-label',open?'Open navigation':'Close navigation');nav.classList.toggle('open',!open);});
  $$('#siteNav a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Open navigation');}));
  // Mobile browsers can reject autoplay or suspend media when the hero leaves the screen.
  const video=$('#heroVideo'), motion=$('#motionToggle'), fallback=$('#heroMotionFallback'), hero=$('.hero');
  const mobile=window.matchMedia('(max-width: 760px)').matches;
  const mediaBase=mobile?'assets/roofing-hero-mobile-v2':'assets/roofing-hero-v2';
  video.defaultMuted=true; video.muted=true; video.playsInline=true; video.loop=true; video.autoplay=true;
  video.setAttribute('muted',''); video.setAttribute('playsinline',''); video.setAttribute('webkit-playsinline','');
  if(mobile){video.poster=mediaBase+'-poster.webp';video.src=mediaBase+'.mp4';}
  let userPaused=false, inView=true, fallbackActive=false, pending=false, attemptId=0;
  const eligible=()=>inView&&!userPaused&&!document.hidden&&!reduced.matches;
  const playing=()=>!video.paused&&!video.ended&&video.readyState>=2;
  function updateMotion(){
    const moving=eligible()&&(fallbackActive||playing());
    motion.innerHTML=moving?'Ⅱ <span>Pause motion</span>':'▶︎ <span>Play motion</span>';
    motion.setAttribute('aria-label',moving?'Pause background motion':'Play background motion');
    motion.hidden=reduced.matches;
  }
  function hideFallback(){
    fallbackActive=false; fallback.hidden=true; fallback.removeAttribute('src'); video.classList.remove('is-fallback');
  }
  function showFallback(){
    if(!eligible()||playing())return;
    if(!fallbackActive){fallbackActive=true;fallback.src=mediaBase+'-motion.webp';fallback.hidden=false;video.classList.add('is-fallback');}
    updateMotion();
  }
  function stopMotion(){
    ++attemptId;pending=false;hideFallback();video.pause();updateMotion();
  }
  function startMotion(force=false){
    if(!eligible()){updateMotion();return;}
    if(playing()){hideFallback();updateMotion();return;}
    if(pending||(fallbackActive&&!force))return;
    const id=++attemptId;pending=true;video.muted=true;
    const timeout=setTimeout(()=>{if(attemptId===id&&eligible()&&!playing()){pending=false;showFallback();}},1400);
    let result;
    try{result=video.play();}catch(err){clearTimeout(timeout);pending=false;showFallback();return;}
    Promise.resolve(result).then(()=>{
      clearTimeout(timeout);if(id!==attemptId)return;pending=false;
      if(!eligible()){stopMotion();return;}
      if(playing())hideFallback();else showFallback();updateMotion();
    }).catch(()=>{
      clearTimeout(timeout);if(id!==attemptId)return;pending=false;showFallback();updateMotion();
    });
  }
  video.addEventListener('playing',()=>{if(!eligible()){stopMotion();return;}hideFallback();updateMotion();});
  video.addEventListener('pause',()=>{if(eligible()&&!pending)showFallback();updateMotion();});
  video.addEventListener('error',()=>{pending=false;showFallback();updateMotion();});
  video.addEventListener('canplay',()=>startMotion());
  fallback.addEventListener('error',()=>{if(fallbackActive){hideFallback();updateMotion();}});
  motion.addEventListener('click',()=>{
    if(eligible()&&(fallbackActive||playing())){userPaused=true;stopMotion();}
    else{userPaused=false;startMotion(true);}
  });
  if('IntersectionObserver' in window){
    const heroWatch=new IntersectionObserver(entries=>{
      const visible=entries[0].isIntersecting&&entries[0].intersectionRatio>=.08;
      if(visible===inView)return;inView=visible;
      if(inView)startMotion();else stopMotion();
    },{threshold:[0,.08]});heroWatch.observe(hero);
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMotion();else startMotion();});
  window.addEventListener('pageshow',()=>startMotion());
  const preferenceChanged=()=>{if(reduced.matches)stopMotion();else startMotion(true);};
  if(reduced.addEventListener)reduced.addEventListener('change',preferenceChanged);else reduced.addListener(preferenceChanged);
  document.addEventListener('pointerdown',e=>{if(fallbackActive&&eligible()&&!motion.contains(e.target))startMotion(true);},{passive:true});
  preferenceChanged();
  // Projects
  $$('.filter').forEach(btn=>btn.addEventListener('click',()=>{const filter=btn.dataset.filter;$$('.filter').forEach(b=>{b.classList.toggle('active',b===btn);b.setAttribute('aria-pressed',String(b===btn));});$$('.project').forEach(p=>{p.hidden=filter!=='all'&&p.dataset.category!==filter;if(!p.hidden)p.classList.add('visible');});}));
  // ZIP check is deliberately a concept, not a service availability guarantee.
  $('#zipForm').addEventListener('submit',e=>{e.preventDefault();const zip=$('#zipCheck').value.trim();if(!/^\d{5}$/.test(zip))return;const southern=/^(90[0-9]|91[0-9]|92[0-8]|930|931)/.test(zip);$('#zipResult').textContent=southern?'This ZIP is in the broader Southern California region. Confirm coverage with your contractor.':'This ZIP is outside the featured region. Ask your contractor about coverage.';});
  // Estimate wizard: no backend, no storage, no network request.
  const dialog=$('#estimateDialog'), form=$('#estimateForm'), pages=$$('.form-step',form), back=$('#prevStep'), next=$('#nextStep'), submit=$('#submitEstimate'), actions=$('#formActions');let step=0,lastTrigger=null;
  const showStep=(n,focus=true)=>{step=n;pages.forEach((p,i)=>{p.hidden=i!==n;$$('input,select,textarea',p).forEach(el=>el.disabled=i!==n);});back.hidden=n===0||n===3;next.hidden=n>=2;submit.hidden=n!==2;actions.hidden=n===3;$('#stepLabel').textContent=n===3?'PREVIEW COMPLETE':`STEP ${n+1} OF 3`;$('#progressBar').style.width=`${Math.min(100,(n+1)/3*100)}%`;if(focus){const head=$('h2',pages[n]);head.setAttribute('tabindex','-1');head.focus({preventScroll:true});}dialog.scrollTop=0;};
  const openEstimate=(trigger)=>{if(dialog.open)return;lastTrigger=trigger;form.reset();const service=trigger.dataset.service||'';$$('input[name="service"]',form).forEach(r=>r.checked=r.value===service||(service==='Roof repair'&&r.value==='Roof repair'));const currentZip=$('#zipCheck').value;if(/^\d{5}$/.test(currentZip))form.elements.zip.value=currentZip;showStep(0,false);dialog.showModal();showStep(0);};
  $$('[data-estimate]').forEach(btn=>btn.addEventListener('click',()=>openEstimate(btn)));
  const closeEstimate=()=>dialog.close();$('#closeEstimate').addEventListener('click',closeEstimate);$('#doneEstimate').addEventListener('click',closeEstimate);dialog.addEventListener('close',()=>{form.reset();$('#requestSummary').replaceChildren();lastTrigger?.focus({preventScroll:true});});dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
  const validateStep=()=>{const bad=$$('input,select,textarea',pages[step]).find(el=>!el.checkValidity());if(bad){if(bad.type==='radio'){const choice=$('input[type=radio]',pages[step]);choice.focus();choice.reportValidity();}else bad.reportValidity();return false;}return true;};
  next.addEventListener('click',()=>{if(validateStep())showStep(step+1);});back.addEventListener('click',()=>showStep(step-1));
  form.addEventListener('submit',e=>{e.preventDefault();if(step<2){if(validateStep())showStep(step+1);return;}if(step!==2||!validateStep())return;const summary=$('#requestSummary');summary.replaceChildren();const rows=[['Service',$('input[name=service]:checked',form)?.value||'Not specified'],['ZIP code',form.elements.zip.value],['Property',form.elements.property.value],['Timing',form.elements.timing.value],['Contact',form.elements.name.value]];rows.forEach(([label,value])=>{const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value;row.append(dt,dd);summary.append(row);});showStep(3);});
  // A small dependency-free 3D rendering engine: perspective projection, rotating solid faces,
  // painter-depth ordering, roof texture and an exploded view of the assembly.
  const canvas=$('#roofCanvas'), ctx=canvas.getContext('2d');
  if(!ctx)return;
  const palettes={shingle:{label:'01 / SHINGLE',description:'An architectural profile with layered texture, well suited to many pitched-roof homes. Final suitability depends on inspection.',top:'#52615d',other:'#3a4944',stroke:'#263a33',accent:'#85918b'},tile:{label:'02 / CLAY TILE',description:'A warm, traditional profile with pronounced texture. Structural support, slope and underlayment must be evaluated.',top:'#b97650',other:'#915035',stroke:'#713d2b',accent:'#d49a6c'},metal:{label:'03 / METAL',description:'A sleek, linear finish with raised seams. A qualified contractor can determine compatible materials and installation details.',top:'#778785',other:'#536562',stroke:'#334b45',accent:'#a4b4ac'}};
  let material='shingle',yaw=-.66,tilt=.42,auto=true,explode=false,layerOffset=0,drag=null,lastTime=0,modelVisible=true;
  const v=(x,y,z)=>({x,y,z}),lerp=(a,b,t)=>v(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t),mix=(p,q,s,t)=>lerp(lerp(p[0],p[1],s),lerp(p[3],p[2],s),t);
  let W,H,DPR;
  const resize=()=>{const r=canvas.getBoundingClientRect();DPR=Math.min(devicePixelRatio||1,2);W=r.width;H=r.height;canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);ctx.setTransform(DPR,0,0,DPR,0,0);draw();};
  function project(p){const c=Math.cos(yaw),s=Math.sin(yaw),x=p.x*c-p.z*s, z=p.x*s+p.z*c;const ct=Math.cos(tilt),st=Math.sin(tilt),y=p.y-1.05;const yy=y*ct-z*st, zz=y*st+z*ct;const scale=Math.min(W/8.5,H/5.6)*8.5/(8.5-zz);return {x:W*.5+x*scale,y:H*.55-yy*scale,d:zz};}
  function poly(points,fill,stroke,weight=1){const ps=points.map(project);ctx.beginPath();ps.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=weight;ctx.stroke();}}
  function line(a,b,color,weight=1){const p=project(a),q=project(b);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.stroke();}
  function draw(){if(!W||!H)return;ctx.clearRect(0,0,W,H);const faces=[];const face=(p,f,stroke='#24392e',texture=null)=>faces.push({p,f,stroke,texture,d:p.reduce((n,v)=>n+project(v).d,0)/p.length});
    const box=(x1,x2,y1,y2,z1,z2,colors)=>{const a=v(x1,y1,z1),b=v(x2,y1,z1),c=v(x2,y1,z2),d=v(x1,y1,z2),A=v(x1,y2,z1),B=v(x2,y2,z1),C=v(x2,y2,z2),D=v(x1,y2,z2);face([a,b,B,A],colors[0]);face([b,c,C,B],colors[1]);face([c,d,D,C],colors[0]);face([d,a,A,D],colors[1]);face([A,B,C,D],colors[2]);};
    // Ground platform and construction grid.
    const ground=[v(-3.6,-.12,-2.9),v(3.6,-.12,-2.9),v(3.6,-.12,2.9),v(-3.6,-.12,2.9)];poly(ground,'#314b3d99','#68816d66');
    for(let i=-3;i<=3;i+=.5)line(v(i,-.11,-2.8),v(i,-.11,2.8),'#9cb6a026',.6);for(let i=-2.5;i<=2.5;i+=.5)line(v(-3.5,-.11,i),v(3.5,-.11,i),'#9cb6a026',.6);
    poly([v(-2.5,-.105,-1.95),v(2.65,-.105,-1.95),v(2.65,-.105,1.95),v(-2.5,-.105,1.95)],'#102c2270');
    box(-2.48,2.48,-.05,.15,-1.73,1.73,['#778b74','#617763','#8d9e86']);
    const y0=.15,y1=1.85,x1=-2.26,x2=2.26,z1=-1.48,z2=1.48,peak=2.95;
    const wall=(pts,color,details)=>face(pts,color,'#6c7665',details);
    const window=(p,s0,s1,t0,t1,door=false)=>{const a=mix(p,null,s0,t0),b=mix(p,null,s1,t0),c=mix(p,null,s1,t1),d=mix(p,null,s0,t1);poly([a,b,c,d],door?'#6e6550':'#547c76','#d3d7bd',2);if(!door){line(lerp(a,b,.5),lerp(d,c,.5),'#e4e6d3',1);line(lerp(a,d,.55),lerp(b,c,.55),'#d8e0d0',1);}};
    const front=[v(x1,y0,z2),v(x2,y0,z2),v(x2,y1,z2),v(x1,y1,z2)],backp=[v(x2,y0,z1),v(x1,y0,z1),v(x1,y1,z1),v(x2,y1,z1)],right=[v(x2,y0,z2),v(x2,y0,z1),v(x2,y1,z1),v(x2,y1,z2)],left=[v(x1,y0,z1),v(x1,y0,z2),v(x1,y1,z2),v(x1,y1,z1)];
    wall(front,'#dfd9c3',()=>{window(front,.08,.29,.31,.78);window(front,.4,.58,0,.84,true);window(front,.69,.92,.31,.78);});wall(backp,'#b7bba4',()=>{window(backp,.14,.39,.28,.77);window(backp,.6,.85,.28,.77);});wall(right,'#c5c5ae',()=>{window(right,.2,.77,.3,.8);});wall(left,'#b1b7a0',()=>{window(left,.21,.75,.30,.77);});
    face([v(x1,y1,z1),v(x1,y1,z2),v(x1,peak,0)],'#d8d4bd','#6c7665');face([v(x2,y1,z2),v(x2,y1,z1),v(x2,peak,0)],'#c4c5ad','#6c7665');
    // Roof sheathing layer then selectable material set on top, matching both slopes.
    const eave=1.77,ridge=3.0,xl=-2.52,xr=2.52,zl=-1.76,zr=1.76;
    function roofPlanes(offset,thickness,colors,tex){const L=v(xl,ridge+offset,0),R=v(xr,ridge+offset,0),F1=v(xl,eave+offset,zr),F2=v(xr,eave+offset,zr),B1=v(xl,eave+offset,zl),B2=v(xr,eave+offset,zl);const front=[F1,F2,R,L],back=[B2,B1,L,R];const lower=p=>v(p.x,p.y-thickness,p.z);face([F1,F2,lower(F2),lower(F1)],colors[2]);face([B2,B1,lower(B1),lower(B2)],colors[2]);face([F1,L,lower(L),lower(F1)],colors[2]);face([L,B1,lower(B1),lower(L)],colors[2]);face([F2,R,lower(R),lower(F2)],colors[2]);face([R,B2,lower(B2),lower(R)],colors[2]);face(front,colors[0],colors[2],tex?()=>texture(front):null);face(back,colors[1],colors[2],tex?()=>texture(back):null);}
    if(layerOffset>.02){roofPlanes(layerOffset*.26,.09,['#bd9d71','#a4865f','#776240'],false);roofPlanes(layerOffset*.55,.07,['#788c7c','#4f6b59','#344f40'],false);}
    const m=palettes[material];roofPlanes(.10+layerOffset,.12,[m.top,m.other,m.stroke],true);
    function texture(p){const m=palettes[material];if(material==='metal'){for(let i=0;i<=18;i++){const t=i/18;line(mix(p,null,t,0),mix(p,null,t,1),m.stroke,1.7);if(t<.99)line(mix(p,null,t+.009,0),mix(p,null,t+.009,1),m.accent,.8);}}else if(material==='tile'){for(let i=0;i<=23;i++){const t=i/23;line(mix(p,null,t,0),mix(p,null,t,1),m.stroke,2);if(i<23)line(mix(p,null,t+.018,0),mix(p,null,t+.018,1),m.accent,1);}for(let j=1;j<8;j++)line(mix(p,null,0,j/8),mix(p,null,1,j/8),m.stroke,.8);}else {for(let j=1;j<10;j++){const t=j/10;line(mix(p,null,0,t),mix(p,null,1,t),m.stroke,1);for(let i=0;i<12;i++){const s=(i+(j%2)*.5)/12;line(mix(p,null,s,t),mix(p,null,s,Math.min(1,t+.10)),m.stroke,.6);}}}}
    faces.sort((a,b)=>a.d-b.d).forEach(f=>{poly(f.p,f.f,f.stroke,.85);if(f.texture)f.texture();});
    // Subtle directional dimension markers stay grounded in the scene.
    line(v(-2.5,-.08,2.12),v(2.5,-.08,2.12),'#b0c8afaa',.8);line(v(-2.5,-.08,1.98),v(-2.5,-.08,2.28),'#b0c8afaa',.8);line(v(2.5,-.08,1.98),v(2.5,-.08,2.28),'#b0c8afaa',.8);
  }
  function animate(t){const dt=Math.min(50,t-lastTime||16);lastTime=t;if(modelVisible){if(auto&&!reduced.matches)yaw+=dt*.00012;const target=explode?1.25:0;layerOffset+= (target-layerOffset)*Math.min(1,dt*.006);if(Math.abs(target-layerOffset)<.006)layerOffset=target;draw();}requestAnimationFrame(animate);}
  new ResizeObserver(resize).observe(canvas);new IntersectionObserver(es=>{modelVisible=es[0].isIntersecting;if(modelVisible)draw();}).observe(canvas);resize();requestAnimationFrame(animate);
  $$('.material').forEach(btn=>btn.addEventListener('click',()=>{material=btn.dataset.material;$$('.material').forEach(b=>{b.classList.toggle('active',b===btn);b.setAttribute('aria-pressed',String(b===btn));});$('#modelLabel').textContent=palettes[material].label;$('#materialDescription').textContent=palettes[material].description;draw();}));
  canvas.addEventListener('pointerdown',e=>{auto=false;drag={x:e.clientX,y:e.clientY,yaw,tilt};canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(drag){yaw=drag.yaw+(e.clientX-drag.x)*.009;tilt=Math.max(.21,Math.min(.73,drag.tilt+(e.clientY-drag.y)*.003));draw();}});const endDrag=()=>drag=null;canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag);canvas.addEventListener('lostpointercapture',endDrag);canvas.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();auto=false;if(e.key==='ArrowLeft')yaw-=.15;if(e.key==='ArrowRight')yaw+=.15;if(e.key==='ArrowUp')tilt=Math.min(.73,tilt+.06);if(e.key==='ArrowDown')tilt=Math.max(.21,tilt-.06);draw();}});
  $('#resetModel').addEventListener('click',()=>{yaw=-.66;tilt=.42;auto=!reduced.matches;draw();});$('#explodeModel').addEventListener('click',e=>{explode=!explode;e.currentTarget.setAttribute('aria-pressed',String(explode));e.currentTarget.textContent=explode?'▱ Hide layers':'▱ Show layers';if(reduced.matches){layerOffset=explode?1.25:0;draw();}});
})();
