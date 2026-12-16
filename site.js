(() => {
  'use strict';
  const tablist = document.querySelector('.tabs');
  const tabs = Array.from(tablist.querySelectorAll('a'));
  const panels = tabs.map(tab => document.querySelector(tab.hash));
  tablist.setAttribute('role','tablist');
  tabs.forEach((tab,i) => {
    tab.setAttribute('role','tab');
    tab.setAttribute('aria-controls',panels[i].id);
    panels[i].setAttribute('role','tabpanel');
    panels[i].tabIndex = 0;
    tab.addEventListener('click', e => {
      if(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      select(i,true);
    });
    tab.addEventListener('keydown', e => {
      const j={ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1,' ':i}[e.key];
      if(j === undefined) return;
      e.preventDefault();
      tabs[j].focus({preventScroll:true});
      select(j,true);
    });
  });
  function select(i,remember=false){
    tabs.forEach((tab,j) => {
      tab.setAttribute('aria-selected', String(i===j));
      tab.tabIndex = i===j ? 0 : -1;
      panels[j].hidden = i!==j;
    });
    if(remember){
      if(location.hash!==tabs[i].hash) history.replaceState(null,'',tabs[i].hash);
      document.getElementById('research').scrollIntoView({block:'start'});
      refresh();
    }
  }
  function followFragment(){
    const target = document.getElementById(location.hash.slice(1));
    const container=target?.closest('.panel');
    if(!container) return;
    select(panels.indexOf(container));
    const anchor = target===container ? document.getElementById('research') : target;
    requestAnimationFrame(()=>anchor.scrollIntoView({block:'start'}));
  }
  select(0);
  document.documentElement.classList.add('enhanced');
  followFragment();
  window.addEventListener('hashchange', followFragment);

  const nav = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
  const sections=nav.map(a=>document.querySelector(a.hash));
  const header=document.querySelector('header');
  let next=false;
  function track(){
    next=false;
    const edge=header.offsetHeight+Math.min(130,innerHeight*.16);
    let current=0;
    for(let i=1;i<sections.length;i++){
      if(sections[i].getBoundingClientRect().top<=edge) current=i;
    }
    if(Math.ceil(scrollY + innerHeight)>=document.documentElement.scrollHeight-1){
      const selected=nav.findIndex(link=>link.hash===location.hash);
      current=selected>0 && sections[selected].getBoundingClientRect().top>=header.offsetHeight-12 ? selected : sections.length-1;
    }
    nav.forEach((link,i)=>{
      if(i===current) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  }
  function refresh(){
    if(!next){next=true;requestAnimationFrame(track)}
  }
  ['scroll','resize','load','hashchange'].forEach(name=>window.addEventListener(name,refresh,{passive:true}));
  track();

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
