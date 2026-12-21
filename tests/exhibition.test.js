const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const {wrap,slot,swipeDirection}=require('../exhibition.js');
test('five-city cyclic layout retains exactly one centre and two adjacent boxes',()=>{
 for(let n=0;n<5;n++){
  assert.deepEqual(Array.from({length:5},(_,i)=>slot(i,n,5)).sort((a,b)=>a-b),[-2,-1,0,1,2]);
  assert.equal(slot(n,n,5),0);
 }
 assert.equal(wrap(-1,5),4);assert.equal(wrap(5,5),0);
});
test('drag threshold distinguishes horizontal swipes from taps and page scrolling',()=>{
 assert.equal(swipeDirection(-60,8),1);
 assert.equal(swipeDirection(60,8),-1);
 assert.equal(swipeDirection(18,0),0);
 assert.equal(swipeDirection(60,90),0);
 assert.equal(swipeDirection(42,45),0);
});
function node(dataset={}){
 const events={},attrs={},classes=new Set();
 return {dataset,style:{setProperty(){},removeProperty(){}},hidden:true,tabIndex:0,
  classList:{add:c=>classes.add(c),remove:c=>classes.delete(c),toggle:(c,v)=>v?classes.add(c):classes.delete(c),contains:c=>classes.has(c)},
  setAttribute:(k,v)=>attrs[k]=v,getAttribute:k=>attrs[k],removeAttribute:k=>delete attrs[k],
  addEventListener:(k,f)=>events[k]=f,fire:(k,p={})=>events[k]?.(p),focus(){this.focused=true},setPointerCapture(){},parentElement:{scrollWidth:100,clientWidth:200}};
}
test('exhibition controls, links, themes, deep links, swipe and focus all stay synchronized',()=>{
 const names=['New York','Austin','Santa Fe','Miami','Honolulu'],cities=['new-york','austin','santa-fe','miami','honolulu'];
 const cards=cities.map((city,i)=>Object.assign(node({city,name:names[i],region:city,count:i===1?'6':'5',description:'description '+city,credit:'location '+city}),{id:'box-'+city,href:'collections/'+city+'.html'}));
 const links=cities.map(city=>node({selectCity:city})),photos=cities.map(city=>node({photo:city}));
 const exhibit=node({theme:'new-york'}),root=node(),stage=node(),win=node();
 root.querySelectorAll=s=>s==='[data-city]'?cards:s==='[data-select-city]'?links:photos;
 root.querySelector=()=>stage;
 const ids=Object.fromEntries(['exhibitPrev','exhibitNext','exhibitStatus','exhibitGesture','exhibitCity','exhibitRegion','exhibitDescription','exhibitCount','exhibitLink','exhibitCtaLabel','exhibitCredit'].map(k=>[k,node()]));
 ids.cityExhibition=root;
 const location={hash:'#box-miami'},doc={querySelector:()=>exhibit,getElementById:id=>ids[id]};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../exhibition.js'),'utf8'),{document:doc,window:win,location,performance:{now:()=>1000}});
 function current(i){
    assert.equal(exhibit.dataset.theme,cities[i]);assert.equal(ids.exhibitCity.textContent,names[i]);assert.equal(ids.exhibitLink.href,cards[i].href);assert.equal(ids.exhibitCtaLabel.textContent,'Explore '+names[i]);assert.equal(cards[i].dataset.slot,'0');assert.equal(links[i].getAttribute('aria-current'),'true');assert.equal(photos[i].classList.contains('active'),true);assert.equal(cards.filter(c=>c.tabIndex===0).length,1);
 }
 current(3);ids.exhibitNext.fire('click');current(4);ids.exhibitNext.fire('click');current(0);
 links[2].fire('click',{button:0,preventDefault(){}});current(2);
 root.fire('keydown',{key:'Home',target:links[2],preventDefault(){}});current(0);assert.equal(links[0].focused,true);
 stage.fire('pointerdown',{pointerId:1,isPrimary:true,pointerType:'touch',clientX:180,clientY:50});
 stage.fire('pointermove',{pointerId:1,clientX:80,clientY:52});
 stage.fire('pointerup',{pointerId:1,clientX:80,clientY:52});current(1);
 assert.equal(ids.exhibitCount.textContent,'6 regional snacks');
 location.hash='#box-honolulu';win.fire('hashchange');current(4);
});
