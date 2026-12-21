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
  const dialog=element(), close=element(), previous=element(), next=element(), image=element(), title=element(), desc=element(), category=element(), inspiration=element(), counter=element(), body=element();
  dialog.querySelector=()=>close;dialog.showModal=()=>{dialog.open=true};dialog.close=()=>{dialog.open=false;dialog.trigger("close")};
  const cards=["Cookie","Chips"].map(n=>{
    const card=element(),button=element(),source=Object.assign(element(),{src:n+".webp",alt:n});
    button.hidden=true;
    const parts={".product-image":source,".product-name":element(n),".product-description":element("Description "+n),".product-category":element("Snack"),"[data-product-open]":button};
    card.getAttribute=k=>k==="data-inspiration"?"Inspired by "+n+".":null;
    card.querySelector=s=>parts[s];return card;
  });
  const ids={productDialog:dialog,dialogProductImage:image,dialogProductName:title,dialogProductDescription:desc,dialogProductCategory:category,dialogProductInspiration:inspiration,dialogProductCount:counter,previousProduct:previous,nextProduct:next};
  const doc={getElementById:id=>ids[id],querySelectorAll:()=>cards,body};
  vm.runInNewContext(source("collection.js"),{document:doc});
  assert.equal(body.classList.contains("has-product-viewer"),true);
  const button=cards[0].querySelector("[data-product-open]");
  assert.equal(button.hidden,false);button.trigger("click");assert.equal(dialog.open,true);assert.equal(title.textContent,"Cookie");assert.equal(inspiration.textContent,"Inspired by Cookie.");
  next.trigger("click");assert.equal(title.textContent,"Chips");assert.equal(inspiration.textContent,"Inspired by Chips.");
  next.trigger("click");assert.equal(title.textContent,"Cookie");
  close.trigger("click");assert.equal(dialog.open,false);assert.equal(button.focused,true);assert.equal(body.classList.contains("dialog-open"),false);
});

test("Phase 5.3 revision keeps static city narratives, inspiration and simulated checkout copy",()=>{
  const catalog=JSON.parse(source("data/collections.json"));
  assert.equal(catalog.collections.length,5);
  for(const city of catalog.collections){
    assert.ok(city.story && city.story.length>30);
    assert.equal(city.products.length,[5,6,5,5,5].find((count,index)=>["new-york","austin","santa-fe","miami","honolulu"][index]===city.slug));
    for(const product of city.products){
      assert.ok(product.inspiration,"Missing inspiration for "+product.name);
    }
    const html=fs.readFileSync(path.join(__dirname,"..","collections",city.slug+".html"),"utf8");
    assert.match(html,/data-inspiration=/);
    assert.match(html,/dialog-inspiration/);
    assert.match(html,/id="dialogProductInspiration"/);
    assert.match(html,/product-dialog-layout[\s\S]*?dialog-close/);
    assert.match(html,/id="previousProduct"/);
    assert.match(html,/id="nextProduct"/);
    const inspirations=[...html.matchAll(/data-inspiration="([^"]+)"/g)].map(match=>match[1].replace(/&amp;/g,"&").replace(/&apos;/g,"'"));
    assert.equal(inspirations.length,city.products.length,"Each "+city.name+" product has rendered inspiration DOM data");
    for(const product of city.products){
      assert.ok(inspirations.some(text=>text.length>0));
    }
    assert.match(html,/Try membership demo/);
  }
  const home=source("index.html");
  assert.match(home,/America, one box at a time/);
  assert.match(home,/Discover regional snacks/);
  assert.match(home,/Explore New York/);
  assert.match(home,/Explore a membership/);
  assert.match(home,/Illustrative monthly pricing/);
  const collectionStyles=source("collections.css");
  assert.match(collectionStyles,/grid-template-columns:minmax\(0,\s*\.95fr\) minmax\(0,\s*1\.05fr\)/);
  assert.match(collectionStyles,/\.dialog-close\{[^}]*grid-column:2[^}]*grid-row:1/);
  assert.match(collectionStyles,/\.dialog-image\{[^}]*grid-column:1[^}]*grid-row:1/);
  assert.match(collectionStyles,/\.dialog-copy\{[^}]*grid-column:2[^}]*grid-row:1/);
  assert.match(collectionStyles,/@media\(max-width:600px\)[\s\S]*\.dialog-close\{grid-column:1;grid-row:1\}/);
  const checkout=source("checkout.html");
  assert.match(checkout,/No payment or personal information is collected/);
  assert.match(checkout,/Complete demo/);
  assert.match(checkout,/Demo complete/);
  assert.match(checkout,/Illustrative monthly price/);
  assert.match(checkout,/Amount charged/);
  assert.match(checkout,/\$0\.00/);
});
