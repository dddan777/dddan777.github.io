(() => {
  'use strict';
  const $=(selector,root=document)=>root.querySelector(selector);
  const $$=(selector,root=document)=>Array.from(root.querySelectorAll(selector));
  const header=$('header'), menu=$('.menu'), links=$('.nav-links');
  const items=$$('a',links), guide=$$('.guide a'), sections=items.map(a=>$(a.hash));
  const progress=$('.reading span');
  const narrow=matchMedia('(max-width:790px)');
  let last=-1, scheduled=false;
  function setMenu(open){
    links.classList.toggle('open',open);
    menu.setAttribute('aria-expanded',String(open));
  }
  menu.addEventListener('click',e=>{
    const open=!links.classList.contains('open');
    setMenu(open);
    if(open && e.detail===0)items[0].focus({preventScroll:true});
  });
  document.addEventListener('click',e=>{
    if(!menu.contains(e.target)) setMenu(false);
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && links.classList.contains('open')){setMenu(false);menu.focus()}
  });
  header.addEventListener('focusout',e=>{
    if(e.relatedTarget && !header.contains(e.relatedTarget))setMenu(false);
  });
  narrow.addEventListener('change',()=>setMenu(false));
  function track(){
    scheduled=false;
    const h=header.offsetHeight, edge=h+Math.min(124,innerHeight*.17);
    const bottom=document.documentElement.scrollHeight-innerHeight;
    let current=0;
    for(let i=1;i<sections.length;i++){
      if(sections[i].getBoundingClientRect().top<=edge) current=i;
    }
    if(scrollY>=bottom-2){
      const selected=items.findIndex(link=>link.hash===location.hash);
      current=selected>0 && sections[selected].getBoundingClientRect().top>=h-12?selected:items.length-1;
    }
    progress.style.transform='scaleX('+Math.max(0,Math.min(1,scrollY/Math.max(1,bottom)))+')';
    if(current===last)return;
    last=current;
    items.forEach((a,i)=>{
      for(const el of [a,guide[i]]){
        if(i===current) el.setAttribute('aria-current','location');
        else el.removeAttribute('aria-current');
      }
      guide[i].classList.toggle('near',Math.abs(i-current)===1);
    });
    if(narrow.matches)menu.firstChild.nodeValue=items[current].textContent+' ';
    else menu.firstChild.nodeValue='Menu ';
  }
  function refresh(){if(!scheduled){scheduled=true;requestAnimationFrame(track)}}
  narrow.addEventListener('change',()=>{last=-1;refresh()});
  ['scroll','resize','load','hashchange'].forEach(event=>window.addEventListener(event,refresh,{passive:true}));
  if('ResizeObserver' in window)new ResizeObserver(refresh).observe(document.body);
  document.documentElement.classList.add('enhanced');

  // Preserve the deep links for both lists of research and their individual papers.
  const tabs=$$('.tabs a'), panels=tabs.map(a=>$(a.hash));
  $('.tabs').setAttribute('role','tablist');
  function select(n,byClick=false){
    tabs.forEach((a,i)=>{
      a.setAttribute('aria-selected',String(n===i));
      a.tabIndex=n===i?0:-1;
      panels[i].hidden=i!==n;
    });
    if(byClick){
      if(location.hash!==tabs[n].hash)history.replaceState(null,'',tabs[n].hash);
      if($('.tabs').getBoundingClientRect().top<header.offsetHeight) $('.tabs').scrollIntoView({block:'start'});
      refresh();
    }
  }
  tabs.forEach((a,i)=>{
    a.setAttribute('role','tab');
    a.setAttribute('aria-controls',panels[i].id);
    panels[i].setAttribute('role','tabpanel');
    panels[i].tabIndex=0;
    a.addEventListener('click',e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      e.preventDefault();select(i,true);
    });
    a.addEventListener('keydown',e=>{
      const k={ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1,' ':i}[e.key];
      if(k===undefined)return;
      e.preventDefault();tabs[k].focus({preventScroll:true});select(k,true);
    });
  });
  function follow(){
    const target=document.getElementById(location.hash.slice(1));
    const panel=target?.closest('.panel');
    if(!panel) return;
    select(panels.indexOf(panel));
    const destination=target===panel?$('.tabs'):target;
    requestAnimationFrame(()=>destination.scrollIntoView({block:'start'}));
  }
  select(0);follow();window.addEventListener('hashchange',follow);
  track();

  // All choices stay on this page. The plotted scores are a hypothetical example.
  const example=$('.case'), controls=$('.case-controls'), desc=$('#fig-desc');
  const descriptions=[
    desc.textContent,
    'A scored 3, 4, 6, 8 and 9. B scored 7, 6, 5, 6 and 6. Both students had access to AI during practice.',
    'On a new task without AI, A scored 5 and B scored 8. These scores are hypothetical.'
  ];
  controls.hidden=false;
  controls.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if(!button)return;
    const pick=button.dataset.pick;
    const stage=pick?2:Number(button.dataset.go);
    $('#choice-note').textContent=pick==='unsure'?'You held off on a prediction. ':pick?'You expected '+pick+' to score higher. ':'';
    example.dataset.stage=String(stage);
    $('.step',example).textContent='0'+(stage+1)+' / 03';
    desc.textContent=descriptions[stage];
    const next=$(['.reveal','.predictions button','.again'][stage],controls);
    next.focus({preventScroll:true});
    if(example.getBoundingClientRect().top<header.offsetHeight-3 || next.getBoundingClientRect().bottom>innerHeight){
      example.scrollIntoView({block:'start'});
    }
    refresh();
  });

  // The portrait can be browsed without moving the rest of the page.
  const shots=$$('.prints .print');
  const photo=k=>shots.find(el=>el.dataset.view===k);
  const portrait=$('.portrait img'), plate=$('.plate-nav');
  const portraits=[
    [portrait.getAttribute('src'),portrait.alt,'Singapore'],
    ...[['esa-melbourne','Melbourne · 2026'],['bse-talk','Barcelona · 2025']].map(([key,label])=>{
      const img=$('img',photo(key));return [img.getAttribute('src'),img.alt,label]
    })
  ];
  let frame=0;
  plate.hidden=false;
  $$('button',plate).forEach((button,i)=>button.addEventListener('click',()=>{
    frame=(frame+(i?1:-1)+portraits.length)%portraits.length;
    const [src,alt,caption]=portraits[frame];
    portrait.src=src;portrait.alt=alt;
    portrait.classList.toggle('candid',frame!==0);
    portrait.style.objectPosition=frame===2?'90% center':'';
    $('span',plate).textContent=caption;
  }));

  // Full photographs remain ordinary links on browsers without dialog support.
  const viewer=$('#viewer');
  if(typeof viewer.showModal==='function'){
    let index=0,start=null;
    function showPhoto(n){
      index=(n+shots.length)%shots.length;
      const node=shots[index],fig=node.closest('figure');
      const original=$('img',node),img=new Image();
      img.alt=original.alt;img.src=original.src;
      $('.screen',viewer).replaceChildren(img);
      $('.counter',viewer).textContent=String(index+1).padStart(2,'0')+' / '+shots.length;
      $('figcaption b',viewer).textContent=$('figcaption b',fig).textContent+' · '+$('figcaption span',fig).textContent;
      $('figcaption p',viewer).textContent=$('.full-caption',fig).textContent;
    }
    $$('a[data-view]').forEach(a=>{
      a.setAttribute('aria-haspopup','dialog');
      a.addEventListener('click',e=>{
        if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
        const i=shots.indexOf(photo(a.dataset.view));
        if(i<0)return;
        e.preventDefault();showPhoto(i);viewer.showModal();
      });
    });
    $('.view-top button',viewer).addEventListener('click',()=>viewer.close());
    $$('.paging button',viewer).forEach((b,i)=>b.addEventListener('click',()=>showPhoto(index+(i?1:-1))));
    viewer.addEventListener('keydown',e=>{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();showPhoto(index+(e.key==='ArrowLeft'?-1:1))}
    });
    const screen=$('.screen',viewer);
    screen.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
    screen.addEventListener('touchend',e=>{
      if(!start||!e.changedTouches.length)return;
      const end=e.changedTouches[0],dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;
      if(Math.abs(dx)>52 && Math.abs(dx)>Math.abs(dy)*1.6)showPhoto(index+(dx<0?1:-1));
      start=null;
    },{passive:true});
    viewer.addEventListener('close',()=>$('.screen',viewer).replaceChildren());
  }

  const dialog=document.getElementById('cite');
  const text=dialog.querySelector('code');
  const note=dialog.querySelector('[role="status"]');
  if(typeof dialog.showModal !== 'function') return;
  document.querySelectorAll('.cite').forEach(trigger=>{
    trigger.hidden=false;
    trigger.addEventListener('click',()=>{
      text.textContent=trigger.closest('article').querySelector('template').content.textContent;
      note.textContent='';
      dialog.showModal();
    });
  });
  dialog.addEventListener('click',ev=>{
    if(ev.target!==dialog) return;
    const b=dialog.getBoundingClientRect();
    if(ev.clientX<b.left||ev.clientX>b.right||ev.clientY<b.top||ev.clientY>b.bottom) dialog.close();
  });
  dialog.querySelector('.copy').addEventListener('click',async()=>{
    try{
      await navigator.clipboard.writeText(text.textContent);
      note.textContent='Copied';
    }catch{
      const r=document.createRange();
      r.selectNodeContents(text);
      const s=window.getSelection();
      s.removeAllRanges();s.addRange(r);
      note.textContent='Text selected. Use your device’s copy command.';
    }
  });
})();
