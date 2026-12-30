'use strict';
const one=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const chapters=all('.chapter'),links=all('nav a'),rail=one('.rail'),menu=one('#index'),viewer=one('#viewer'),stage=one('#stage');
const motion=matchMedia('(prefers-reduced-motion:no-preference)');
const photos=all('.chapter .photo');
const ticks=chapters.map(()=>one('.rail i').appendChild(document.createElement('u')));
const banners=all('.banner');
const floats=all('.float'),figures=all('figure');
let frame=-1, active=-2, queued=false, finger;
function update(){
  queued=false;
  const h=innerHeight, y=scrollY;
  const m=chapters.findLastIndex(el=>el.getBoundingClientRect().top<h*.42);
  rail.hidden=m<0||one('footer').getBoundingClientRect().top<h*.7;
  if(active!==m){
    active=m;
    if(m>=0)rail.setAttribute('aria-label',chapters[m].querySelector('h2').firstChild.textContent+'. Усі місяці');
    one('.rail span').textContent=String(m+1).padStart(2,'0');
    ticks.forEach((t,i)=>{
      t.className=i<m?'past':i===m?'now':'';
      if(i===m) links[i].setAttribute('aria-current','location');
      else links[i].removeAttribute('aria-current');
    });
  }
  if(y<h*1.4)floats.forEach((f,i)=>f.style.setProperty('--move',motion.matches?(-y*[.17,.09,.14,.13,.2,.07][i])+'px':'0px'));
  for(const b of banners){
    const r=b.getBoundingClientRect();
    if(r.bottom>0&&r.top<h)b.style.setProperty('--scale',motion.matches?1+.105*Math.max(0,r.top/h):1);
  }
  if(innerWidth>850) for(const fig of figures){
    let rect=fig.getBoundingClientRect();
    one('li a[href="#'+fig.id+'"]').parentElement.classList.toggle('active',rect.top<h*.48&&rect.bottom>=h*.48);
  }
}
function schedule(){if(!queued){queued=true;requestAnimationFrame(update)}}
addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);motion.addEventListener('change',schedule);
update();
if('IntersectionObserver' in window){
  const reveal=new IntersectionObserver(entries=>{
    for(const e of entries) if(e.isIntersecting){
      e.target.classList.remove('pending');e.target.classList.add('seen');reveal.unobserve(e.target);
    }
  },{rootMargin:'60px'});
  for(const el of [...photos,...all('.drawing')]){
    if(el.getBoundingClientRect().top>innerHeight&&el.matches('a'))el.classList.add('pending');
    reveal.observe(el);
  }
}
function openIndex(){changeMode(false);menu.showModal();(links[active]||links[0]).focus()}
one('#open').onclick=rail.onclick=openIndex;
one('#sources').onclick=()=>one('#about').showModal();
for(const dlg of all('dialog')){
  dlg.querySelector('.close').onclick=()=>dlg.close();
  dlg.addEventListener('click',e=>{
    if(e.target!==dlg)return;
    const r=dlg.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close();
  });
}
links.forEach((a,i)=>a.onclick=()=>{
  menu.close();chapters[i].focus({preventScroll:true});
});
function show(i){
  frame=(i+photos.length)%photos.length;
  const p=photos[frame],img=new Image();
  one('#locate').href='#'+p.closest('figure').id;
  img.alt=p.querySelector('img').alt;
  img.onerror=()=>{if(stage.contains(img))stage.textContent='Кадр недоступний'};
  img.src=p.href;
  stage.replaceChildren(img);
  one('#counter').textContent=String(frame+1).padStart(2,'0')+' / '+photos.length;
  const info=one('#info');
  info.textContent=p.dataset.caption;
  if(p.dataset.credit)info.appendChild(document.createElement('small')).textContent=p.dataset.credit;
}
for(const a of all('.photo')){
  const img=a.querySelector('img');
  img.onerror=()=>{a.classList.add('failed');a.setAttribute('aria-label','Кадр недоступний. '+a.dataset.caption)};
  if(img.complete&&!img.naturalWidth)img.onerror();
  a.onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey)return;
    e.preventDefault();
    const i=photos.findIndex(p=>p.href===a.href);
    if(i<0)return;
    a.focus({preventScroll:true});viewer.showModal();show(i);
  };
}
one('#prev').onclick=()=>show(frame-1);one('#next').onclick=()=>show(frame+1);
viewer.onkeydown=e=>{
  if(e.key==='ArrowRight')show(frame+1);
  if(e.key==='ArrowLeft')show(frame-1);
};
viewer.onclose=()=>{stage.replaceChildren();finger=null};
stage.ontouchstart=e=>{finger=e.touches.length===1?e.touches[0]:null};
stage.ontouchcancel=()=>finger=null;
stage.ontouchend=e=>{
  if(!finger||visualViewport?.scale>1)return;
  const dx=finger.clientX-e.changedTouches[0].clientX,dy=finger.clientY-e.changedTouches[0].clientY;
  if(Math.abs(dx)>42&&Math.abs(dx)>1.5*Math.abs(dy))show(frame+Math.sign(dx));
  finger=null;
};

const cover=one('.cover');
cover.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||!motion.matches)return;
  const x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5;
  floats.forEach((el,i)=>{
    const depth=[-24,30,14,22,-30,-17][i];
    el.style.marginLeft=x*depth+'px';el.style.marginTop=y*depth+'px';
  });
});
cover.addEventListener('pointerleave',()=>floats.forEach(el=>el.style.margin='0'));
const grid=one('#tiles'), calendar=one('#calendar'), gridButton=one('#grid');
function changeMode(isGrid){
  menu.scrollTop=0;
  grid.hidden=!isGrid;
  one('nav').hidden=isGrid;
  gridButton.setAttribute('aria-pressed',isGrid);
  calendar.setAttribute('aria-pressed',!isGrid);
  if(!isGrid||grid.childElementCount)return;
  for(const chapter of chapters){
    const group=chapter.querySelectorAll('.photo');
    if(!group.length)continue;
    const title=document.createElement('strong');
    title.textContent=chapter.querySelector('h2').firstChild.textContent;
    grid.append(title);
    for(const anchor of group){
      const link=document.createElement('a'),thumb=new Image();
      link.href=anchor.href;
      thumb.loading='lazy';
      thumb.alt=anchor.querySelector('img').alt;
      thumb.src=anchor.querySelector('img').src;
      link.append(thumb);
      link.onclick=event=>{
        if(event.metaKey||event.ctrlKey)return;
        event.preventDefault();link.focus({preventScroll:true});
        viewer.showModal();show(photos.indexOf(anchor));
      };
      grid.append(link);
    }
  }
}
calendar.onclick=()=>changeMode(false);
gridButton.onclick=()=>changeMode(true);
one('#locate').onclick=()=>{
  viewer.close();
  if(menu.open)menu.close();
  const target=photos[frame];
  // Measure the final position, without the reveal offset on unseen photos.
  target.style.transition='none';
  target.classList.remove('pending');
  target.focus({preventScroll:true});
  const rect=target.getBoundingClientRect();
  const delta=rect.top+(rect.height-innerHeight)/2;
  const near=Math.abs(delta)<innerHeight*1.5;
  target.style.removeProperty("transition");
  window.scrollTo({top:scrollY+delta,behavior:near&&motion.matches?'smooth':'instant'});
  return false;
};
