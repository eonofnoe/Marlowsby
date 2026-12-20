const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = name => fs.readFileSync(path.join(__dirname,"..",name),"utf8");
function element(textContent="") {
  const attrs = new Map(), classes = new Set(), events = new Map();
  return {
    textContent,hidden:false,inert:false,offsetLeft:0,offsetWidth:120,clientWidth:600,scrollLeft:0,
    classList:{ add:x=>classes.add(x),remove:x=>classes.delete(x),contains:x=>classes.has(x),toggle:(x,on)=>on?classes.add(x):classes.delete(x)},
    setAttribute:(k,v)=>attrs.set(k,v),getAttribute:k=>attrs.get(k),removeAttribute:k=>attrs.delete(k),
    addEventListener:(event,action)=>events.set(event,action),
    trigger:(event,data={})=>events.get(event)?.(data), focus(){this.focused=true},scrollIntoView(){this.scrolled=true},
    closest(){return null}
  };
}
test("Phase 5 carousel: city selection, wraparound, keyboard and hidden state",()=>{
  const names=["New York","Austin","Santa Fe","Miami","Honolulu"];
  const slugs=["new-york","austin","santa-fe","miami","honolulu"];
  const slides=names.map((n,i)=>Object.assign(element(),{id:"box-"+slugs[i],querySelector:()=>element(n)}));
  const buttons=names.map(()=>element());
  const slider=element(), chooser=element(), caption=element(), next=element(), previous=element(), win=element();
  slider.querySelectorAll=s=>s===".collection-slide"?slides:buttons;
  slider.querySelector=()=>chooser;
  const ids={collectionSlider:slider,slideCaption:caption,nextSlide:next,previousSlide:previous};
  const location={hash:"#box-miami"};
  const doc={getElementById:id=>ids[id],querySelectorAll:()=>[]};
  vm.runInNewContext(source("script.js"),{document:doc,window:win,location});
  const selected=i=>{
    assert.equal(slides[i].hidden,false);
    assert.equal(slides[i].inert,false);
    assert.equal(buttons[i].getAttribute("aria-current"),"true");
    slides.forEach((s,j)=>{if(j!==i){assert.equal(s.hidden,true);assert.equal(s.inert,true);}});
    buttons.forEach((b,j)=>{if(j!==i)assert.equal(b.getAttribute("aria-current"),undefined);});
    assert.match(caption.textContent,new RegExp(names[i]));
  };
  selected(3);next.trigger("click");selected(4);next.trigger("click");selected(0);previous.trigger("click");selected(4);
  buttons[1].trigger("click");selected(1);
  doc.activeElement=buttons[1];slider.trigger("keydown",{target:buttons[1],key:"End",preventDefault(){}});selected(4);assert.equal(buttons[4].focused,true);
  location.hash="#box-santa-fe";win.trigger("hashchange");selected(2);assert.equal(slides[2].scrolled,true);
});
test("Phase 5 product viewer opens, cycles, closes and restores focus",()=>{
  const dialog=element(), close=element(), previous=element(), next=element(), image=element(), title=element(), desc=element(), category=element(), counter=element(), body=element();
  dialog.querySelector=()=>close;dialog.showModal=()=>{dialog.open=true};dialog.close=()=>{dialog.open=false;dialog.trigger("close")};
  const cards=["Cookie","Chips"].map(n=>{
    const card=element(),button=element(),source=Object.assign(element(),{src:n+".webp",alt:n});
    button.hidden=true;
    const parts={".product-image":source,".product-name":element(n),".product-description":element("Description "+n),".product-category":element("Snack"),"[data-product-open]":button};
    card.querySelector=s=>parts[s];return card;
  });
  const ids={productDialog:dialog,dialogProductImage:image,dialogProductName:title,dialogProductDescription:desc,dialogProductCategory:category,dialogProductCount:counter,previousProduct:previous,nextProduct:next};
  const doc={getElementById:id=>ids[id],querySelectorAll:()=>cards,body};
  vm.runInNewContext(source("collection.js"),{document:doc});
  assert.equal(body.classList.contains("has-product-viewer"),true);
  const button=cards[0].querySelector("[data-product-open]");
  assert.equal(button.hidden,false);button.trigger("click");assert.equal(dialog.open,true);assert.equal(title.textContent,"Cookie");
  next.trigger("click");assert.equal(title.textContent,"Chips");
  next.trigger("click");assert.equal(title.textContent,"Cookie");
  close.trigger("click");assert.equal(dialog.open,false);assert.equal(button.focused,true);assert.equal(body.classList.contains("dialog-open"),false);
});
