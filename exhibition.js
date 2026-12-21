/* Marlowby exhibition: native links as fallback, no autoplay or scroll hijacking. */
(function(){
  'use strict';
  const wrap = (value,count)=>((value%count)+count)%count;
  const slot = (index,current,count)=>wrap(index-current+Math.floor(count/2),count)-Math.floor(count/2);
  function swipeDirection(dx,dy){
    return Math.abs(dx)>=42 && Math.abs(dx)>Math.abs(dy)*1.25 ? (dx<0?1:-1):0;
  }
  if(typeof module==='object'&&module.exports) module.exports={wrap,slot,swipeDirection};
  if(typeof document==='undefined')return;
  const exhibit=document.querySelector('.exhibit'), root=document.getElementById('cityExhibition');
  if(!root || !exhibit)return;
  const cards=[...root.querySelectorAll('[data-city]')], selectors=[...root.querySelectorAll('[data-select-city]')],photos=[...root.querySelectorAll('[data-photo]')],stage=root.querySelector('.exhibit-stage');
  const byId=id=>document.getElementById(id);
  const prev=byId('exhibitPrev'),next=byId('exhibitNext'),status=byId('exhibitStatus');
  let current=0,gesture=null,suppressClickUntil=0;
  const hashIndex=()=>cards.findIndex(card=>'#'+card.id===location.hash);
  function show(index,announce=true){
    current=wrap(index,cards.length);
    const active=cards[current], data=active.dataset;
    exhibit.dataset.theme=data.city;
    cards.forEach((card,i)=>{
      const offset=slot(i,current,cards.length);
      card.dataset.slot=String(offset);
      card.tabIndex=offset===0?0:-1;
      card.setAttribute('aria-label',offset===0?'Explore '+card.dataset.name+' collection':'Preview '+card.dataset.name);
      if(Math.abs(offset)>1) card.setAttribute('aria-hidden','true');
      else card.removeAttribute('aria-hidden');
    });
    selectors.forEach((link,i)=>i===current?link.setAttribute('aria-current','true'):link.removeAttribute('aria-current'));
    photos.forEach(photo=>photo.classList.toggle('active',photo.dataset.photo===data.city));
    byId('exhibitCity').textContent=data.name;
    byId('exhibitRegion').textContent=data.region;
    byId('exhibitDescription').textContent=data.description;
    const cta=byId('exhibitLink');
    const ctaLabel=byId('exhibitCtaLabel');
    if(ctaLabel) ctaLabel.textContent='Explore '+data.name;
    else if(cta.firstChild) cta.firstChild.textContent='Explore '+data.name+' ';
    byId('exhibitCount').textContent=data.count+' regional snacks';
    byId('exhibitLink').href=active.href;
    byId('exhibitCredit').href='photo-credits.html#'+data.city;
    byId('exhibitCredit').textContent=data.credit+' · Photo credit';
    if(announce) status.textContent=data.name+' — '+(current+1)+' of '+cards.length;
    const chosen=selectors[current];
    if(chosen && chosen.parentElement.scrollWidth>chosen.parentElement.clientWidth){
      const selector=chosen.parentElement;
      selector.scrollLeft=chosen.offsetLeft-(selector.clientWidth-chosen.offsetWidth)/2;
    }
  }
  root.classList.add('is-enhanced');
  prev.hidden=next.hidden=byId('exhibitGesture').hidden=false;
  prev.addEventListener('click',()=>show(current-1));
  next.addEventListener('click',()=>show(current+1));
  function modified(e){return e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0;}
  selectors.forEach((link,i)=>link.addEventListener('click',e=>{if(modified(e))return;e.preventDefault();show(i);}));
  cards.forEach((card,i)=>card.addEventListener('click',e=>{
    if(modified(e))return;
    if(performance.now()<suppressClickUntil){e.preventDefault();return;}
    if(i!==current){e.preventDefault();show(i);}
  }));
  root.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    if(!selectors.includes(e.target)&&!cards.includes(e.target)&&![prev,next].includes(e.target))return;
    e.preventDefault();
    const wasCard=cards.includes(e.target),wasSelector=selectors.includes(e.target);
    show(e.key==='Home'?0:e.key==='End'?cards.length-1:current+(e.key==='ArrowRight'?1:-1));
    if(wasCard)cards[current].focus({preventScroll:true});
    if(wasSelector)selectors[current].focus({preventScroll:true});
  });
  stage.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || (e.pointerType==='mouse'&&e.button!==0))return;
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY,drag:false}; 
  });
  stage.addEventListener('pointermove',e=>{
    if(!gesture||e.pointerId!==gesture.id)return;
    const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
    if(!gesture.drag&&Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.25){
      gesture.drag=true;stage.setPointerCapture(e.pointerId);stage.classList.add('is-dragging');
    }
    if(gesture.drag)stage.style.setProperty('--drag',Math.max(-95,Math.min(95,dx))+'px');
  });
  function finish(e,cancel=false){
    if(!gesture||e.pointerId!==gesture.id)return;
    const dir=cancel?0:swipeDirection(e.clientX-gesture.x,e.clientY-gesture.y);
    if(gesture.drag||dir)suppressClickUntil=performance.now()+400;
    gesture=null;stage.classList.remove('is-dragging');stage.style.removeProperty('--drag');
    if(dir)show(current+dir);
  }
  stage.addEventListener('pointerup',e=>finish(e));
  stage.addEventListener('pointercancel',e=>finish(e,true));
  stage.addEventListener('lostpointercapture',e=>finish(e,true));
  stage.addEventListener('dragstart',e=>e.preventDefault());
  show(Math.max(0,hashIndex()),false);
  window.addEventListener('hashchange',()=>{const i=hashIndex();if(i>=0)show(i);});
})();
