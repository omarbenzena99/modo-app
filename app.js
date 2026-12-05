(() => {
'use strict';

const STORE_KEY = 'modo_workspace_v2';
const THEME_KEY = 'modo_appearance_v1';
const $ = (selector, root) => (root || document).querySelector(selector);
const $$ = (selector, root) => Array.from((root || document).querySelectorAll(selector));
const root = $('#appRoot');
const euro = value => new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'}).format(Number(value)||0);
const shortDate = value => value ? new Date(value + 'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}) : '';
const today = () => new Date().toISOString().slice(0,10);
const id = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2,8);
const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const safeUrl = value => { try { const u=new URL(String(value||'')); return (u.protocol==='https:'||u.protocol==='http:')?u.href:''; } catch (_) { return ''; } };
const googleSearch = query => 'https://www.google.com/search?q='+encodeURIComponent(query);
const mapsSearch = query => 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(query);
const defaults = {
  profile:{name:'',shoeSize:'',clothingSize:'',brands:'',budget:'',categories:'',notes:''},
  wishlist:[], offers:[], targets:[], basketStores:[],
  money:{income:'',fixed:'',flexible:'',planned:''},
  returns:[], subscriptions:[], products:[], reminders:[], groups:[]
};

function loadState(){
  try{
    const old=JSON.parse(localStorage.getItem(STORE_KEY)||'{}');
    const migrated=Object.assign({},defaults,old);
    migrated.profile=Object.assign({},defaults.profile,old.profile||{});
    migrated.money=Object.assign({},defaults.money,old.money||{});
    migrated.wishlist=Array.isArray(old.wishlist)?old.wishlist:[];
    migrated.products=Array.isArray(old.products)?old.products:(Array.isArray(old.passports)?old.passports:[]);
    migrated.offers=(Array.isArray(old.offers)?old.offers:[]).map(item=>Object.assign({},item,{delivery:item.delivery==null?item.shipping:item.delivery}));
    ['targets','basketStores','returns','subscriptions','reminders','groups'].forEach(key=>{migrated[key]=Array.isArray(old[key])?old[key]:[];});
    return migrated;
  }catch(_){return structuredClone(defaults);}
}
let state=loadState();
let view='home';
let activeTool='';
let discoverQuery='';
let offerFilter='All';
let negotiatorDraft='';

function saveState(){
  try{localStorage.setItem(STORE_KEY,JSON.stringify(state));return true;}
  catch(_){toast('MODO could not save. Browser storage may be full.');return false;}
}
function toast(message){
  const node=$('#toast');if(!node)return;
  node.textContent=message;node.classList.add('show');
  clearTimeout(toast.timer);toast.timer=setTimeout(()=>node.classList.remove('show'),2500);
}
function setTheme(theme,save){
  const next=theme==='dark'?'dark':'light';
  document.documentElement.dataset.theme=next;
  document.documentElement.style.colorScheme=next;
  const toggle=$('#themeToggle');
  if(toggle){
    toggle.classList.toggle('is-dark',next==='dark');
    toggle.setAttribute('aria-pressed',String(next==='dark'));
    toggle.setAttribute('aria-label',next==='dark'?'Switch to light mode':'Switch to dark mode');
  }
  const meta=$('meta[name="theme-color"]');
  if(meta)meta.content=next==='dark'?'#141319':'#FBF8F6';
  if(save){try{localStorage.setItem(THEME_KEY,next);}catch(_){}}
}
function initTheme(){
  let pref='light';try{const stored=localStorage.getItem(THEME_KEY);if(stored==='light'||stored==='dark')pref=stored;}catch(_){}
  setTheme(pref,false);
}

function button(label,go,kind){
  return '<button class="button '+(kind||'button-light')+'" type="button" data-go="'+esc(go)+'">'+label+'</button>';
}
function pageIntro(kicker,title,description,action){
  return '<div class="page-intro"><div><div class="eyebrow">'+esc(kicker)+'</div><h1>'+title+'</h1><p>'+description+'</p></div>'+(action?'<div class="page-intro-action">'+action+'</div>':'')+'</div>';
}
function field(label,name,placeholder,type,value,opts){
  opts=opts||{};type=type||'text';
  const full=opts.full?' full':'';
  const required=opts.required?' required':'';
  const min=opts.min!=null?' min="'+esc(opts.min)+'"':'';
  const step=opts.step!=null?' step="'+esc(opts.step)+'"':'';
  const max=opts.max!=null?' max="'+esc(opts.max)+'"':'';
  const input='<input id="'+esc(name)+'" name="'+esc(name)+'" type="'+type+'" value="'+esc(value==null?'':value)+'" placeholder="'+esc(placeholder||'')+'"'+required+min+step+max+'>';
  if(type==='textarea')return '<div class="field'+full+'"><label for="'+esc(name)+'">'+esc(label)+'</label><textarea id="'+esc(name)+'" name="'+esc(name)+'" placeholder="'+esc(placeholder||'')+'"'+required+'>'+esc(value||'')+'</textarea></div>';
  return '<div class="field'+full+'"><label for="'+esc(name)+'">'+esc(label)+'</label>'+input+'</div>';
}
function selectField(label,name,options,value){
  return '<div class="field"><label for="'+esc(name)+'">'+esc(label)+'</label><select id="'+esc(name)+'" name="'+esc(name)+'">'+options.map(o=>'<option value="'+esc(o[0])+'" '+(o[0]===value?'selected':'')+'>'+esc(o[1])+'</option>').join('')+'</select></div>';
}
function submit(label){return '<div class="form-actions"><button class="button button-dark" type="submit">'+esc(label)+' <span aria-hidden="true">↗</span></button></div>';}
function empty(title,description){
  return '<div class="empty-state"><strong>'+esc(title)+'</strong>'+esc(description)+'</div>';
}
function removeButton(kind,itemId){
  return '<button class="icon-button" type="button" aria-label="Remove item" title="Remove" data-action="remove" data-kind="'+esc(kind)+'" data-id="'+esc(itemId)+'">×</button>';
}
function dataLink(url,label){
  const good=safeUrl(url);return good?'<a class="data-link" href="'+esc(good)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>':'';
}
function stat(label,value,note){
  return '<div class="metric"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong><small>'+esc(note||'')+'</small></div>';
}

function homePage(){
  const name=state.profile.name?esc(state.profile.name):'';
  return '<div class="page-wrap">'+
    '<section class="hero">'+
      '<div class="hero-copy">'+
        '<div class="eyebrow"><span class="eyebrow-dot"></span> A smarter way to shop and own</div>'+
        '<h1>Find the right thing.<br><em>Keep it longer.</em></h1>'+
        '<p>Discover products, compare the real cost, save what you love and keep everything you own in one easy place.</p>'+
        '<form class="hero-search" id="heroSearchForm"><span class="search-glyph" aria-hidden="true">⌕</span><input id="heroSearchInput" name="query" type="search" placeholder="What are you looking for today?" autocomplete="off" required><button type="submit">Find it <span aria-hidden="true">↗</span></button></form>'+
        '<div class="hero-chips"><button type="button" data-search="coffee machines">Coffee machines</button><button type="button" data-search="vacuum cleaners">Vacuum cleaners</button><button type="button" data-search="headphones">Headphones</button><button type="button" data-search="running shoes">Running shoes</button></div>'+
      '</div>'+
      '<div class="hero-art" aria-label="Illustration of everyday products">'+
        '<div class="art-sun"></div><div class="art-loop"></div>'+
        '<div class="art-label"><strong>Everyday, made easier.</strong>One space for your things.</div>'+
        '<div class="art-note"><strong>Little details matter</strong><span>Price · warranty · repair</span></div>'+
        '<svg class="product-illustration coffee" viewBox="0 0 300 330" role="img" aria-label="Illustrated coffee machine"><defs><linearGradient id="coffeeBody" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#F8F3EF"/><stop offset="1" stop-color="#D6C9C7"/></linearGradient><linearGradient id="coffeeGlass" x1="0" x2="1"><stop stop-color="#6D7776"/><stop offset="1" stop-color="#2E4241"/></linearGradient></defs><ellipse cx="153" cy="301" rx="100" ry="15" fill="#6F7770" opacity=".16"/><path d="M84 33Q84 22 96 22H210Q222 22 222 34V267H84Z" fill="url(#coffeeBody)" stroke="#BCAFAF" stroke-width="3"/><path d="M108 45H198V112H108Z" rx="7" fill="#333B3D"/><path d="M122 59H184V97H122Z" fill="#475957"/><circle cx="153" cy="78" r="13" fill="#F2E6DC"/><path d="M106 131H200V146H106Z" fill="#AEB1AA"/><path d="M128 145H178V178H128Z" fill="#D5C6BD"/><path d="M101 188H205V241H101Z" fill="#E8E0D9"/><path d="M115 189H191V223H115Z" fill="url(#coffeeGlass)" opacity=".93"/><path d="M95 264H211L222 285H83Z" fill="#9E9992"/><path d="M135 244H172V269H135Z" fill="#6F7774"/><circle cx="108" cy="123" r="5" fill="#D96F91"/><circle cx="190" cy="123" r="5" fill="#78BDB6"/></svg>'+
        '<svg class="product-illustration shoe" viewBox="0 0 310 180" role="img" aria-label="Illustrated sneaker"><defs><linearGradient id="shoeTop" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#F3D9D4"/><stop offset="1" stop-color="#DCAAB1"/></linearGradient></defs><ellipse cx="155" cy="153" rx="139" ry="9" fill="#71817C" opacity=".16"/><path d="M35 105Q70 98 99 40Q112 22 130 40L167 77Q193 102 239 112Q264 117 276 135L268 149H31Q19 130 35 105Z" fill="url(#shoeTop)" stroke="#BA8F97" stroke-width="4"/><path d="M37 118Q110 135 183 118Q230 116 274 137L269 151H29Z" fill="#F9F4F0" stroke="#BBAEB1" stroke-width="3"/><path d="M114 53L169 105M100 68L155 117M92 80L143 126" stroke="#F8F1EB" stroke-width="7" stroke-linecap="round"/><path d="M184 111Q211 126 237 128" stroke="#A76B7D" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="72" cy="116" r="5" fill="#78BDB6"/></svg>'+
        '<svg class="product-illustration audio" viewBox="0 0 220 250" role="img" aria-label="Illustrated headphones"><path d="M39 125V95Q39 29 109 29T180 95V125" fill="none" stroke="#4F5958" stroke-width="22" stroke-linecap="round"/><path d="M39 111Q22 110 22 130V177Q22 197 44 197H59V109Z" fill="#E4A1B3" stroke="#B86F89" stroke-width="4"/><path d="M181 111Q198 110 198 130V177Q198 197 176 197H161V109Z" fill="#E4A1B3" stroke="#B86F89" stroke-width="4"/><path d="M39 125V177M181 125V177" stroke="#F4D6DE" stroke-width="5"/><path d="M59 144H161" stroke="#FFFFFF" stroke-width="2" opacity=".55"/></svg>'+
        '<div class="art-bottom-note"><strong>More than a purchase.</strong><span>Keep the useful details close.</span></div>'+
      '</div>'+
    '</section>'+

    '<section class="home-categories"><div class="section-heading"><div><div class="eyebrow">Start somewhere</div><h2>What are you shopping for?</h2><p>Jump into a category and open the shops you already trust.</p></div><button class="text-link" type="button" data-go="discover">Explore discovery ↗</button></div>'+
      '<div class="category-grid">'+
        categoryCard('☕','Coffee machines','Brewing, grinding and more','pink','coffee machines')+
        categoryCard('⌁','Home appliances','The everyday essentials','teal','home appliances')+
        categoryCard('◉','Audio & tech','Headphones, speakers and tech','lilac','headphones and speakers')+
        categoryCard('✳','Fashion & sport','Shoes, clothing and gear','peach','running shoes and clothing')+
      '</div>'+
    '</section>'+

    '<section class="home-feature-section"><div class="section-heading"><div><div class="eyebrow">One connected space</div><h2>Shopping is only the beginning.</h2><p>Keep the whole story of a product, from first search to long-term ownership.</p></div></div>'+
      '<div class="feature-grid">'+
        '<article class="feature-card pink"><span class="feature-number">01 / BEFORE YOU BUY</span><div><h3>Make a better choice.</h3><p>Collect offers, compare delivery and warranty details, and save the products you want to come back to.</p><button type="button" data-go="compare">Compare your options ↗</button></div></article>'+
        '<article class="feature-card teal"><span class="feature-number">02 / WHILE YOU OWN IT</span><div><h3>Keep the details handy.</h3><p>Store manuals, serial numbers, warranty dates and useful product notes in your own collection.</p><button type="button" data-go="my">Open your collection ↗</button></div></article>'+
        '<article class="feature-card peach"><span class="feature-number">03 / MAKE IT LAST</span><div><h3>Look after what you own.</h3><p>Keep repair links, compatible part notes, service contacts and reminders together.</p><button type="button" data-go="tools" data-tool="reminders">Explore ownership tools ↗</button></div></article>'+
      '</div>'+
    '</section>'+

    '<section class="home-how"><div><div class="eyebrow">Simple by design</div><h2>Less tab-hopping.<br>More clarity.</h2><p>MODO brings your shopping notes and product details together. You stay in control of the choices and the information you save.</p></div><div class="how-steps"><div class="how-step"><span>STEP 01</span><strong>Discover</strong><small>Search for a product and jump to familiar shops.</small></div><div class="how-step"><span>STEP 02</span><strong>Decide</strong><small>Compare the details that matter to you.</small></div><div class="how-step"><span>STEP 03</span><strong>Keep</strong><small>Save your choice and look after it over time.</small></div></div></section>'+
    '<p class="home-disclaimer">MODO is your personal organiser. Shop links open external websites; prices and product details are not automatically verified or updated.</p>'+
  '</div>';
}
function categoryCard(icon,title,desc,tone,query){
  return '<button class="category-card" type="button" data-search="'+esc(query)+'"><span class="category-icon '+tone+'">'+icon+'</span><span><strong>'+esc(title)+'</strong><small>'+esc(desc)+'</small></span></button>';
}

function discoverPage(){
  const q=discoverQuery;
  const encoded=encodeURIComponent(q);
  const links=[
    ['G','Google Shopping','Compare listings across different retailers','https://www.google.com/search?tbm=shop&q='+encoded],
    ['i','idealo','Compare offers, prices and product versions','https://www.idealo.de/preisvergleich/MainSearchProductCategory.html?q='+encoded],
    ['A','Amazon Germany','Browse the German product catalogue','https://www.amazon.de/s?k='+encoded],
    ['e','eBay Germany','Browse new and pre-owned listings','https://www.ebay.de/sch/i.html?_nkw='+encoded],
    ['G','Geizhals','Useful for electronics and technology comparisons','https://geizhals.de/?fs='+encoded]
  ];
  const resultBlock=q?'<div class="panel" style="margin-top:17px"><div class="panel-head"><div><h2>Search shops for “'+esc(q)+'”</h2><p>Choose where to continue. MODO does not read the retailer catalogue.</p></div><span class="badge">5 destinations</span></div><div class="search-results">'+links.map(item=>'<a class="search-provider" href="'+esc(item[3])+'" target="_blank" rel="noopener noreferrer"><span class="provider-icon">'+item[0]+'</span><span class="provider-copy"><strong>'+item[1]+'</strong><small>'+item[2]+'</small></span><span class="provider-arrow">↗</span></a>').join('')+'</div><div class="form-actions"><button class="button button-pink button-small" type="button" data-action="save-search" data-query="'+esc(q)+'">♡ Save to wishlist</button></div></div>':empty('Start with a product idea','Enter a product name, model or category above to open shopping searches.');
  return '<div class="page-wrap">'+pageIntro('DISCOVER','Find your next favourite thing.','Search across familiar shopping destinations, then bring the options you like back to MODO.')+
    '<section class="panel"><form id="discoverSearchForm"><div class="form-grid">'+field('What are you looking for?','query','Try a brand, model or product category','search',q,{full:true,required:true})+'</div>'+submit('Search shops')+'</form><p class="form-hint">Examples: “De’Longhi Dedica”, “Dyson V12”, “Sony WH-1000XM”.</p></section>'+
    resultBlock+
    '<div class="notice teal" style="margin-top:17px">Search links take you to external retailers and comparison sites. MODO does not claim to fetch live stock, verify sellers or confirm prices.</div>'+
  '</div>';
}

function comparePage(){
  const rows=state.offers.filter(item=>offerFilter==='All'||item.condition===offerFilter).slice().sort((a,b)=>(Number(a.price)+Number(a.delivery||0))-(Number(b.price)+Number(b.delivery||0)));
  const totalCount=state.offers.length;
  const content=rows.length?'<div class="list-stack">'+rows.map((item,index)=>{
    const total=Number(item.price)+Number(item.delivery||0);
    const metadata=[item.seller,item.condition,item.returnDays!==''&&item.returnDays!=null?item.returnDays+' day returns':'',item.warrantyMonths?item.warrantyMonths+' month warranty':''].filter(Boolean).join(' · ');
    return '<article class="list-card"><div class="list-card-main"><div class="list-card-title">'+esc(item.product)+'</div><div class="list-card-meta">'+esc(metadata)+'<br>'+euro(item.price)+' item + '+euro(item.delivery||0)+' delivery</div>'+(item.notes?'<div class="caption">'+esc(item.notes)+'</div>':'')+dataLink(item.url,'Open offer')+'</div><div class="list-card-actions"><div class="compare-total">'+euro(total)+'</div>'+removeButton('offers',item.id)+'</div></article>';
  }).join('')+'</div>':empty('No offers saved yet','Add an offer from a shop you are browsing. MODO will compare the total using the details you enter.');
  return '<div class="page-wrap">'+pageIntro('COMPARE','See the whole picture.','Compare the full cost of offers you have found, including delivery, condition, return terms and warranty.')+
    '<div class="notice teal" style="margin-bottom:17px">You enter the offer details. MODO calculates the total but does not independently verify the seller, advertised price or stock.</div>'+
    '<div class="page-grid"><section class="panel"><div class="panel-head"><div><h2>Add an offer</h2><p>Save an offer from any shop.</p></div></div>'+
      '<form data-form="offer"><div class="form-grid">'+
        field('Product','product','Product name or model','text','',{required:true})+
        field('Shop / seller','seller','Where you found it','text','',{required:true})+
        field('Item price (€)','price','0.00','number','',{required:true,min:0,step:'0.01'})+
        field('Delivery (€)','delivery','0.00','number','0',{min:0,step:'0.01'})+
        selectField('Condition','condition',[['New','New'],['Refurbished','Refurbished'],['Open-box','Open-box'],['Used','Used']],'New')+
        field('Return period (days)','returnDays','e.g. 30','number','',{min:0,step:1})+
        field('Warranty (months)','warrantyMonths','e.g. 24','number','',{min:0,step:1})+
        field('Offer URL','url','https://…','url','',{full:true})+
        field('Notes','notes','Delivery estimate, seller details, extras…','textarea','',{full:true})+
      '</div>'+submit('Add to comparison')+'</form>'+
    '</section><section class="panel"><div class="panel-head"><div><h2>Your offers</h2><p>'+totalCount+' saved offer'+(totalCount===1?'':'s')+'</p></div></div>'+
      '<div class="page-toolbar"><div class="filter-row">'+['All','New','Refurbished','Open-box','Used'].map(value=>'<button class="filter-chip '+(offerFilter===value?'is-active':'')+'" type="button" data-offer-filter="'+value+'">'+value+'</button>').join('')+'</div></div>'+
      content+
    '</section></div></div>';
}

function wishlistPage(){
  const rows=state.wishlist.length?'<div class="list-stack">'+state.wishlist.map(item=>'<article class="list-card"><div class="list-card-main"><div class="list-card-title">'+esc(item.product)+'</div><div class="list-card-meta">'+esc([item.brand,item.target!==''&&item.target!=null?'Target '+euro(item.target):'',item.created?'Saved '+shortDate(item.created):''].filter(Boolean).join(' · '))+'</div>'+(item.notes?'<div class="caption">'+esc(item.notes)+'</div>':'')+dataLink(item.url,'Open saved product')+'</div><div class="list-card-actions"><select class="inline-select" data-wishlist-status="'+esc(item.id)+'"><option '+(item.status==='Considering'?'selected':'')+'>Considering</option><option '+(item.status==='Shortlisted'?'selected':'')+'>Shortlisted</option><option '+(item.status==='Purchased'?'selected':'')+'>Purchased</option><option '+(item.status==='Not buying'?'selected':'')+'>Not buying</option></select><button class="button button-light button-small" type="button" data-action="wishlist-compare" data-id="'+esc(item.id)+'">Compare ↗</button>'+removeButton('wishlist',item.id)+'</div></article>').join('')+'</div>':empty('Your wishlist is waiting.','Save something from Discovery or add an idea here.');
  return '<div class="page-wrap">'+pageIntro('YOUR SHORTLIST','Keep the good ideas.','Products you are considering, with your own notes and target prices.')+
    '<div class="page-grid"><section class="panel"><div class="panel-head"><div><h2>Save an idea</h2><p>Add a product to your shortlist.</p></div></div><form data-form="wishlist"><div class="form-grid">'+
      field('Product','product','What caught your eye?','text','',{required:true})+
      field('Brand / model','brand','Optional','text','')+
      field('Target price (€)','target','What you would like to pay','number','',{min:0,step:'0.01'})+
      field('Product link','url','https://…','url','',{full:true})+
      field('Notes','notes','Colour, size, features or why you saved it…','textarea','',{full:true})+
    '</div>'+submit('Save to wishlist')+'</form></section><section class="panel"><div class="panel-head"><div><h2>Saved ideas</h2><p>'+state.wishlist.length+' item'+(state.wishlist.length===1?'':'s')+'</p></div></div>'+rows+'</section></div></div>';
}

function productCard(item){
  const warranty=item.warranty?'<span class="badge">'+(new Date(item.warranty+'T23:59:59')<new Date()?'Warranty date passed':'Warranty · '+shortDate(item.warranty))+'</span>':'';
  const q=encodeURIComponent([item.product,item.model].filter(Boolean).join(' '));
  const links=[
    item.manual?dataLink(item.manual,'Manual'):dataLink(googleSearch('official manufacturer manual '+item.product+' '+(item.model||'')),'Find manual'),
    item.repairGuide?dataLink(item.repairGuide,'Repair guide'):dataLink(googleSearch(item.product+' repair guide '+(item.model||'')),'Repair help'),
    item.sparePartsUrl?dataLink(item.sparePartsUrl,'Spare parts'):dataLink(googleSearch(item.product+' compatible spare parts '+(item.model||'')),'Find parts'),
    dataLink(mapsSearch(item.product+' repair service '+(item.repairArea||'')),'Local repair')
  ].join('');
  return '<article class="list-card"><div class="list-card-main"><div class="list-card-title">'+esc(item.product)+(item.model?' · '+esc(item.model):'')+'</div><div class="list-card-meta">'+esc([item.serial?'Serial '+item.serial:'',item.warranty?'Warranty until '+shortDate(item.warranty):''].filter(Boolean).join(' · ')||'Product record')+'</div>'+warranty+'<div class="product-links">'+links+'</div>'+(item.compatibleParts?'<div class="caption">Compatibility notes: '+esc(item.compatibleParts)+'</div>':'')+(item.repairSymptoms?'<div class="caption">Issue / symptoms: '+esc(item.repairSymptoms)+'</div>':'')+(item.repairArea?'<div class="caption">Repair area: '+esc(item.repairArea)+'</div>':'')+(item.serviceName?'<div class="caption">Repair contact: '+esc(item.serviceName)+(item.servicePhone?' · '+esc(item.servicePhone):'')+'</div>':'')+(item.notes?'<div class="caption">'+esc(item.notes)+'</div>':'')+'</div><div class="list-card-actions">'+removeButton('products',item.id)+'</div></article>';
}
function myPage(){
 const initials=(state.profile.name||'M').trim().slice(0,1).toUpperCase();
 const products=state.products.length?'<div class="list-stack">'+state.products.map(productCard).join('')+'</div>':empty('Your product collection is empty.','Register products you own to keep their manuals, warranty, repair and parts information together.');
 return '<div class="page-wrap">'+pageIntro('MY MODO','Your things, all together.','A personal space for the products you own and the details you do not want to lose.')+
   '<div class="profile-layout"><aside class="profile-intro"><div class="profile-avatar">'+esc(initials)+'</div><h2>'+(state.profile.name?esc(state.profile.name):'Your personal space')+'</h2><p>Keep your preferences, sizes and product-care information close. This workspace is stored in this browser.</p><div style="margin-top:19px">'+button('Open your tools','tools','button-dark')+'</div></aside>'+
   '<section class="panel"><div class="panel-head"><div><h2>Your preferences</h2><p>Save details that make future shopping easier.</p></div></div><form data-form="profile"><div class="form-grid">'+
     field('Name','name','What should MODO call you?','text',state.profile.name)+
     field('Shoe size','shoeSize','e.g. EU 43','text',state.profile.shoeSize)+
     field('Clothing size','clothingSize','Optional','text',state.profile.clothingSize)+
     field('Shopping budget (€)','budget','Optional','number',state.profile.budget,{min:0,step:'0.01'})+
     field('Favourite brands','brands','Brands you usually look at','text',state.profile.brands,{full:true})+
     field('Interests','categories','Categories you shop most','text',state.profile.categories,{full:true})+
     field('More preferences','notes','Fit, materials, colours, features…','textarea',state.profile.notes,{full:true})+
   '</div>'+submit('Save preferences')+'</form></section></div>'+
   '<section class="panel" style="margin-top:19px"><div class="panel-head"><div><h2>Your product collection</h2><p>'+state.products.length+' saved product'+(state.products.length===1?'':'s')+'</p></div></div>'+
    '<form data-form="product"><div class="form-grid">'+
      field('Product name','product','e.g. Espresso machine','text','',{required:true})+
      field('Brand / model','model','Model name','text','')+
      field('Serial number','serial','Optional','text','')+
      field('Warranty end date','warranty','','date','')+
      field('Official manual URL','manual','https://…','url','',{full:true})+
      field('Repair guide URL','repairGuide','Manufacturer or trusted instructions','url','',{full:true})+
      field('Spare parts URL','sparePartsUrl','Parts catalogue or store','url','',{full:true})+
      field('Compatible part numbers / notes','compatibleParts','Add confirmed part numbers or notes','textarea','',{full:true})+
      field('Issue / symptoms','repairSymptoms','Describe a fault or maintenance needed','textarea','',{full:true})+
      field('Repair area','repairArea','City or postcode','text','')+
      field('Repair service','serviceName','Local repair shop','text','')+
      field('Repair phone','servicePhone','Optional','tel','')+
      field('Repair website','serviceUrl','https://…','url','')+
      field('Product notes','notes','Receipt location, care details, history…','textarea','',{full:true})+
    '</div>'+submit('Add to my collection')+'</form>'+
    '<div style="margin-top:23px"><div class="panel-head"><div><h2>Products you own</h2><p>Open product-specific resources or find a local repair option.</p></div></div>'+products+'</div>'+
   '</section>'+
   '<section class="panel" style="margin-top:19px"><div class="panel-head"><div><h2>Workspace backup</h2><p>Download a copy of your MODO data or restore a previous backup.</p></div></div><div class="list-card"><div class="list-card-main"><div class="list-card-title">Export your MODO data</div><div class="list-card-meta">Create a JSON backup you can keep somewhere safe.</div></div><button class="button button-light button-small" type="button" data-action="export">Export data ↓</button></div><div class="list-card" style="margin-top:9px"><div class="list-card-main"><div class="list-card-title">Import a previous backup</div><div class="list-card-meta">Importing replaces data in this browser.</div></div><button class="button button-light button-small" type="button" data-action="import">Choose backup ↑</button></div></section>'+
 '</div>';
}

const toolCatalog=[
  ['budget','€','Budget planner','See how much room is left after your regular costs.'],
  ['basket','▤','Basket comparison','Compare shop baskets, delivery and minimum order amounts.'],
  ['pricewatch','↘','Price watch','Save a target and compare it with a price you checked.'],
  ['returns','↩','Returns & refunds','Keep return deadlines, references and refund status together.'],
  ['subscriptions','⟳','Subscriptions','Track recurring payments and renewal dates.'],
  ['reminders','◷','Shopping reminders','Remember warranty dates, filters, gifts and things to replace.'],
  ['negotiator','✳','Offer message writer','Work out an offer and draft a polite message to a seller.'],
  ['groups','♧','Shared shopping list','Prepare a shopping list with a budget and copy it to share.'],
  ['memory','♡','Personal memory','Manage the sizes and preferences MODO stores locally.']
];
function toolsPage(){
  return '<div class="page-wrap">'+pageIntro('YOUR TOOLKIT','A little help with the details.','Practical tools for planning, comparing and looking after what you buy.')+
    '<div class="tools-grid">'+toolCatalog.map(t=>'<button class="tool-card" type="button" data-tool="'+t[0]+'"><span class="tool-icon">'+t[1]+'</span><h3>'+t[2]+'</h3><p>'+t[3]+'</p><span>Open tool ↗</span></button>').join('')+'</div>'+
    '<section class="panel" style="margin-top:19px"><div class="panel-head"><div><h2>Make your workspace portable</h2><p>Your information stays in this browser unless you export it.</p></div></div><div class="list-card"><div class="list-card-main"><div class="list-card-title">Export or import a backup</div><div class="list-card-meta">Manage your saved preferences, wishlist, offers and product information.</div></div><button class="button button-light button-small" type="button" data-action="export">Export ↓</button><button class="button button-light button-small" type="button" data-action="import">Import ↑</button></div></section>'+
  '</div>';
}

function toolPage(){
  const back='<button class="tool-detail-back" type="button" data-go="tools">← All tools</button>';
  if(activeTool==='budget'){
    const m=state.money,remaining=Number(m.income||0)-Number(m.fixed||0)-Number(m.flexible||0)-Number(m.planned||0);
    const income=Number(m.income||0),used=income>0?Math.min(100,Math.max(0,((income-remaining)/income)*100)):0;
    return '<div class="page-wrap">'+back+pageIntro('MONEY','Plan the month, not just the purchase.','A simple view of the money you have coming in and what you have already planned.')+
      '<div class="page-grid"><section class="panel"><div class="panel-head"><div><h2>Your monthly plan</h2><p>Use your own figures. Nothing connects to your bank.</p></div></div><form data-form="money"><div class="form-grid">'+
      field('Monthly income (€)','income','0.00','number',m.income,{min:0,step:'0.01'})+
      field('Fixed costs (€)','fixed','Rent, bills, transport…','number',m.fixed,{min:0,step:'0.01'})+
      field('Flexible spending (€)','flexible','Food, travel, everyday costs…','number',m.flexible,{min:0,step:'0.01'})+
      field('Planned shopping (€)','planned','Purchases you have in mind','number',m.planned,{min:0,step:'0.01'})+
      '</div>'+submit('Update monthly plan')+'</form></section>'+
      '<section class="panel"><div class="panel-head"><div><h2>Your remaining amount</h2><p>Calculated from the amounts you entered.</p></div></div>'+
      '<div class="calculator-summary"><span class="caption">Left after planned costs</span><br><strong>'+euro(remaining)+'</strong><small>Monthly income minus fixed costs, flexible spending and planned shopping.</small><div class="progress-track"><div class="progress-bar" style="width:'+used+'%"></div></div><small>'+Math.round(used)+'% of your income is allocated.</small></div>'+
      '<div class="notice" style="margin-top:13px">'+(remaining<0?'Your planned costs are higher than your monthly income. Review the numbers before adding more spending.':'This is a planning estimate, not a live bank balance.')+'</div></section></div></div>';
  }
  if(activeTool==='pricewatch'){
    const rows=state.targets.length?'<div class="list-stack">'+state.targets.map(item=>{
      const current=Number(item.current||0),target=Number(item.target||0),hit=current>0&&current<=target;
      const diff=current>0&&target>0?Math.abs((current-target)/target*100):0;
      return '<article class="list-card"><div class="list-card-main"><div class="list-card-title">'+esc(item.product)+'</div><div class="list-card-meta">Target '+euro(target)+(current>0?' · Checked price '+euro(current):' · No checked price added')+(item.source?' · '+esc(item.source):'')+'</div>'+(current>0?'<span class="badge '+(hit?'good':'warn')+'">'+(hit?'At or below your target':'About '+diff.toFixed(0)+'% above target')+'</span>':'')+'</div><div class="list-card-actions">'+removeButton('targets',item.id)+'</div></article>';
    }).join('')+'</div>':empty('No price targets yet.','Add the price you would like to pay and optionally the latest price you checked.');
    return '<div class="page-wrap">'+back+pageIntro('SHOPPING TOOL','Know the number you are waiting for.','Save a target price and enter a price when you check it. MODO does not monitor shops in the background.')+
      '<div class="page-grid"><section class="panel"><div class="panel-head"><div><h2>Add a price target</h2><p>A manual price check record.</p></div></div><form data-form="target"><div class="form-grid">'+
      field('Product','product','Product name or model','text','',{required:true})+
      field('Target price (€)','target','Your target','number','',{required:true,min:0,step:'0.01'})+
      field('Latest checked price (€)','current','Optional','number','',{min:0,step:'0.01'})+
      field('Where did you check?','source','Shop or website','text','')+
      '</div>'+submit('Save target')+'</form></section><section class="panel"><div class="panel-head"><div><h2>Your targets</h2><p>'+state.targets.length+' saved</p></div></div>'+rows+'</section></div></div>';
  }
  if(activeTool==='basket'){
    const totalFor=x=>Number(x.subtotal||0)+Number(x.delivery||0);
    const sorted=state.basketStores.slice().sort((a,b)=>totalFor(a)-totalFor(b));
    const cheapest=sorted.length?sorted[0]:null;
    const rows=sorted.length?'<div class="list-stack">'+sorted.map((x,i)=>'<article class="list-card"><div class="list-card-main"><div class="list-card-title">'+esc(x.store)+(i===0? ' <span class="badge good">Lowest total</span>':'')+'</div><div class="list-card-meta">Basket '+euro(x.subtotal)+' + delivery '+euro(x.delivery||0)+(x.minimum?' · Free delivery from '+euro(x.minimum):'')+'</div>'+(x.notes?'<div class="caption">'+esc(x.notes)+'</div>':'')+'</div><div class="list-card-actions"><strong>'+euro(totalFor(x))+'</strong>'+removeButton('basketStores',x.id)+'</div></article>').join('')+'</div>':empty('No baskets compared yet.','Enter a shop and the basket/delivery total to compare the options.');
    return '<div class="page-wrap">'+back+pageIntro('SHOPPING TOOL','Compare the basket, not just the item.','Add the totals you have checked at different shops to see which basket comes out lower.')+
      '<div class="page-grid"><section class="panel"><div class="panel-head"><div><h2>Add a shop basket</h2><p>Enter the amounts you see at checkout.</p></div></div><form data-form="basket"><div class="form-grid">'+
      field('Shop','store','Shop name','text','',{required:true})+
      field('Basket subtotal (€)','subtotal','0.00','number','',{required:true,min:0,step:'0.01'})+
      field('Delivery (€)','delivery','0.00','number','0',{min:0,step:'0.01'})+
      field('Free delivery from (€)','minimum','Optional','number','',{min:0,step:'0.01'})+
      field('Notes','notes','Coupons, minimum order, excluded items…','textarea','',{full:true})+
      '</div>'+submit('Add basket')+'</form></section><section class="panel"><div class="panel-head"><div><h2>Basket comparison</h2><p>'+sorted.length+' saved shop'+(sorted.length===1?'':'s')+'</p></div></div>'+(cheapest?'<div class="notice teal" style="margin-bottom:13px">Lowest entered total: <strong>'+esc(cheapest.store)+'</strong> at '+euro(totalFor(cheapest))+'.</div>':'')+rows+'</section></div></div>';
  }
  if(activeTool==='returns'){
    const rows=state.returns.length?'<div class="list-stack">'+state.returns.map(x=>{
      const days=x.deadline?Math.ceil((new Date(x.deadline+'T23:59:59')-new Date())/86400000):null;
      const status=x.status||'Open';
      return '<article class="list-card"><div class="list-card-main"><div class="list-card-title">'+esc(x.item)+' · '+esc(x.retailer)+'</div><div class="list-card-meta">'+(x.deadline?'Deadline '+shortDate(x.deadline):'No deadline saved')+(x.reference?' · Ref '+esc(x.reference):'')+'</div><span class="badge '+(status==='Refunded'?'good':days!=null&&days<0?'bad':'warn')+'">'+(status==='Refunded'?'Refunded':days!=null&&days<0?'Deadline passed':status==='Open'&&days!=null?days+' days left':status)+'</span></div><div class="list-card-actions"><select class="inline-select" data-status-kind="returns" data-id="'+esc(x.id)+'"><option '+(status==='Open'?'selected':'')+'>Open</option><option '+(status==='Sent'?'selected':'')+'>Sent</option><option '+(status==='Refunded'?'selected':'')+'>Refunded</option><option '+(status==='Closed'?'selected':'')+'>Closed</option></select>'+removeButton('returns',x.id)+'</div></article>';
    }).join('')+'</div>':empty('No returns to track.','Add a return and save its deadline and reference so you can find them again.');
    return '<div class="page-wrap">'+back+pageIntro('AFTER PURCHASE','Keep returns from slipping through.','Store return deadlines, parcel references and the refund status in one place.')+
      '<div class="page-grid"><section class="panel"><div class="panel-head"><div><h2>Add a return</h2><p>Keep track of the process.</p></div></div><form data-form="return"><div class="form-grid">'+field('Item','item','What are you returning?','text','',{required:true})+field('Retailer','retailer','Shop name','text','',{required:true})+field('Return deadline','deadline','','date','')+field('Order / tracking reference','reference','Optional','text','')+'</div>'+submit('Save return')+'</form></section><section class="panel"><div class="panel-head"><div><h2>Return tracker</h2><p>'+state.returns.length+' saved returns</p></div></div>'+rows+'</section></div></div>';
  }
  if(activeTool==='subscriptions'){
    const monthly=x=>{const amount=Number(x.price||0);return x.frequency==='Yearly'?amount/12:x.frequency==='Weekly'?amount*52/12:amount;};
    const total=state.subscriptions.filter(x=>x.status!=='Cancelled').reduce((sum,x)=>sum+monthly(x),0);
    const rows=state.subscriptions.length?'<div class="list-stack">'+state.subscriptions.map(x=>'<article class="list-card"><div class="list-card-main"><div class="list-card-title">'+esc(x.name)+'</div><div class="list-card-meta">'+euro(x.price)+' / '+esc(x.frequency.toLowerCase())+(x.renewal?' · Renews '+shortDate(x.renewal):'')+'</div><span class="badge '+(x.status==='Cancelled'?'bad':'good')+'">'+esc(x.status||'Active')+'</span></div><div class="list-card-actions">'+(x.status!=='Cancelled'?'<button class="button button-light button-small" type="button" data-action="cancel-local-sub" data-id="'+esc(x.id)+'">Mark cancelled</button>':'')+removeButton('subscriptions',x.id)+'</div></article>').join('')+'</div>':empty('No subscriptions saved.','Add recurring payments so you can see an estimated monthly total.');
    return '<div class="page-wrap">'+back+pageIntro('MONEY TOOL','See what keeps renewing.','Track your recurring subscriptions and compare their monthly equivalent. Marking one cancelled here does not cancel it with the provider.')+
      '<div class="metrics-grid">'+stat('Estimated monthly total',euro(total),'Active subscriptions only')+stat('Active subscriptions',String(state.subscriptions.filter(x=>x.status!=='Cancelled').length),'Saved in this browser')+stat('Yearly equivalent',euro(total*12),'Estimate based on the entered frequency')+'</div>'+
      '<div class="page-grid"><section class="panel"><div class="panel-head"><div><h2>Add a subscription</h2><p>Save the recurring cost and renewal date.</p></div></div><form data-form="subscription"><div class="form-grid">'+field('Subscription name','name','Service name','text','',{required:true})+field('Price (€)','price','0.00','number','',{required:true,min:0,step:'0.01'})+selectField('Frequency','frequency',[['Monthly','Monthly'],['Yearly','Yearly'],['Weekly','Weekly']],'Monthly')+field('Next renewal','renewal','','date','')+'</div>'+submit('Add subscription')+'</form></section><section class="panel"><div class="panel-head"><div><h2>Your subscriptions</h2><p>'+state.subscriptions.length+' saved</p></div></div>'+rows+'</section></div></div>';
  }
  if(activeTool==='reminders'){
    const rows=state.reminders.length?'<div class="list-stack">'+state.reminders.map(x=>{
      const days=x.date?Math.ceil((new Date(x.date+'T23:59:59')-new Date())/86400000):null;
      return '<article class="list-card"><div class="list-card-main"><div class="list-card-title">'+esc(x.title)+'</div><div class="list-card-meta">'+(x.date?shortDate(x.date):'No date')+(x.repeat?' · '+esc(x.repeat):'')+'</div>'+(x.notes?'<div class="caption">'+esc(x.notes)+'</div>':'')+'<span class="badge '+(x.done?'good':days!=null&&days<0?'bad':'warn')+'">'+(x.done?'Completed':days!=null&&days<0?'Past due':days===0?'Due today':days===1?'Due tomorrow':'Upcoming')+'</span></div><div class="list-card-actions">'+(!x.done?'<button class="button button-light button-small" type="button" data-action="complete-reminder" data-id="'+esc(x.id)+'">Done ✓</button>':'')+removeButton('reminders',x.id)+'</div></article>';
    }).join('')+'</div>':empty('Nothing on your reminder list.','Save a date for a replacement, filter change, warranty, gift or upcoming purchase.');
    return '<div class="page-wrap">'+back+pageIntro('PLANNING TOOL','Remember it before you need it.','A lightweight reminder list for planned purchases, warranty dates and everyday product care.')+
      '<div class="page-grid"><section class="panel"><div class="panel-head"><div><h2>Add a reminder</h2><p>Choose a date and a useful note.</p></div></div><form data-form="reminder"><div class="form-grid">'+field('Reminder','title','What do you need to remember?','text','',{required:true})+field('Date','date','','date','')+selectField('Repeat','repeat',[['Never','Never'],['Monthly','Monthly'],['Yearly','Yearly']],'Never')+field('Notes','notes','Optional details…','textarea','',{full:true})+'</div>'+submit('Save reminder')+'</form></section><section class="panel"><div class="panel-head"><div><h2>Your reminders</h2><p>'+state.reminders.filter(x=>!x.done).length+' outstanding</p></div></div>'+rows+'</section></div></div>';
  }
  if(activeTool==='negotiator'){
    return '<div class="page-wrap">'+back+pageIntro('SHOPPING TOOL','Make an offer with confidence.','Work out a number that suits you and prepare a friendly message. You choose whether and where to send it.')+
      '<div class="page-grid"><section class="panel"><div class="panel-head"><div><h2>Offer details</h2><p>Calculate a proposed price.</p></div></div><form data-form="negotiator"><div class="form-grid">'+field('Item','item','What are you interested in?','text','',{required:true})+field('Seller name','seller','Optional','text','')+field('Listed price (€)','listed','0.00','number','',{required:true,min:0,step:'0.01'})+field('Your offer (€)','offer','0.00','number','',{required:true,min:0,step:'0.01'})+field('Reason','reason','e.g. I can collect today…','textarea','',{full:true})+'</div>'+submit('Create message')+'</form></section><section class="panel"><div class="panel-head"><div><h2>Your message</h2><p>Review and edit before sending.</p></div></div>'+(negotiatorDraft?'<div class="notice" style="white-space:pre-wrap">'+esc(negotiatorDraft)+'</div><div class="form-actions"><button class="button button-dark" type="button" data-action="copy-negotiation">Copy message ↗</button></div>':empty('Your draft will appear here.','Enter an item and your offer to prepare a message.'))+'</section></div></div>';
  }
  if(activeTool==='groups'){
    const rows=state.groups.length?'<div class="list-stack">'+state.groups.map(x=>'<article class="list-card"><div class="list-card-main"><div class="list-card-title">'+esc(x.name)+'</div><div class="list-card-meta">'+(x.budget?'Budget '+euro(x.budget)+' · ':'')+esc(x.items||'No items added')+'</div></div><div class="list-card-actions"><button class="button button-light button-small" type="button" data-action="copy-group" data-id="'+esc(x.id)+'">Copy list ↗</button>'+removeButton('groups',x.id)+'</div></article>').join('')+'</div>':empty('No shopping lists yet.','Create a list, add items and copy it to share with someone.');
    return '<div class="page-wrap">'+back+pageIntro('PLANNING TOOL','Make the list before the trip.','Prepare a shared shopping list with a budget and copy it into a message to send to others.')+
      '<div class="page-grid"><section class="panel"><div class="panel-head"><div><h2>Create a list</h2><p>One list, one budget, one place to start.</p></div></div><form data-form="group"><div class="form-grid">'+field('List name','name','e.g. New kitchen setup','text','',{required:true})+field('Budget (€)','budget','Optional','number','',{min:0,step:'0.01'})+field('Items','items','One or more items…','textarea','',{full:true})+'</div>'+submit('Save list')+'</form></section><section class="panel"><div class="panel-head"><div><h2>Your lists</h2><p>'+state.groups.length+' saved</p></div></div>'+rows+'</section></div></div>';
  }
  if(activeTool==='memory'){
    const p=state.profile;
    return '<div class="page-wrap">'+back+pageIntro('PERSONAL MEMORY','Remember what matters to you.','Save your sizes, favourite brands and shopping preferences for quick reference. You can edit or remove them whenever you like.')+
      '<section class="panel"><form data-form="profile"><div class="form-grid">'+field('Name','name','Your name','text',p.name)+field('Shoe size','shoeSize','e.g. EU 43','text',p.shoeSize)+field('Clothing size','clothingSize','Optional','text',p.clothingSize)+field('Typical budget (€)','budget','Optional','number',p.budget,{min:0,step:'0.01'})+field('Favourite brands','brands','Brands you usually look at','text',p.brands,{full:true})+field('Interests','categories','What you shop for most','text',p.categories,{full:true})+field('Notes','notes','Fit, materials, colour, important requirements…','textarea',p.notes,{full:true})+'</div>'+submit('Save preferences')+'</form></section>'+
      '<div class="notice teal" style="margin-top:15px">This is a private browser note, not a synced account profile. MODO uses it only to display your saved preferences inside this workspace.</div></div>';
  }
  return '<div class="page-wrap">'+back+empty('Tool not found','Return to the tools overview and choose a tool.')+'</div>';
}

function render(){
  const pages={home:homePage,discover:discoverPage,compare:comparePage,wishlist:wishlistPage,my:myPage,tools:toolsPage};
  root.innerHTML=pages[view]?pages[view]():view==='tool'?toolPage():homePage();
  $$('.main-nav [data-go]').forEach(node=>{
    const active=(view===node.dataset.go)||(view==='tool'&&node.dataset.go==='tools')||(view==='my'&&node.dataset.go==='my');
    node.classList.toggle('is-active',active);
    if(active)node.setAttribute('aria-current','page');else node.removeAttribute('aria-current');
  });
  const year=$('#footerYear');if(year)year.textContent=String(new Date().getFullYear());
  $('#mainNav')?.classList.remove('is-open');
  $('#mobileMenuButton')?.setAttribute('aria-expanded','false');
}

function go(next,tool){
  if(next==='tools'&&tool){view='tool';activeTool=tool;}
  else{view=next||'home';if(view!=='tool')activeTool='';}
  render();
  window.scrollTo({top:0,behavior:'smooth'});
  root.focus({preventScroll:true});
}

function submitSearch(query){
  const q=String(query||'').trim();if(!q)return;
  discoverQuery=q;go('discover');
}

function handleForm(form){
  const values=Object.fromEntries(new FormData(form).entries());
  const kind=form.dataset.form;
  if(kind==='offer'){
    const url=values.url?safeUrl(values.url):'';
    if(values.url&&!url){toast('Please enter a valid http or https offer link.');return;}
    state.offers.unshift({id:id(),product:values.product.trim(),seller:values.seller.trim(),price:Number(values.price),delivery:Number(values.delivery||0),condition:values.condition,returnDays:values.returnDays===''?'':Number(values.returnDays),warrantyMonths:values.warrantyMonths===''?'':Number(values.warrantyMonths),url,notes:values.notes});
    saveState();render();toast('Offer added to your comparison.');return;
  }
  if(kind==='wishlist'){
    const url=values.url?safeUrl(values.url):'';
    if(values.url&&!url){toast('Please enter a valid product link.');return;}
    const product=values.product.trim();
    if(state.wishlist.some(x=>x.product.toLowerCase()===product.toLowerCase()&&x.status!=='Not buying')){toast('That product is already on your wishlist.');return;}
    state.wishlist.unshift({id:id(),product,brand:values.brand,target:values.target===''?'':Number(values.target),url,notes:values.notes,status:'Considering',created:today()});
    saveState();render();toast('Saved to your wishlist.');return;
  }
  if(kind==='product'){
    const urls=['manual','repairGuide','sparePartsUrl','serviceUrl'];
    for(const key of urls){if(values[key]&&!safeUrl(values[key])){toast('Please use a valid http or https URL for '+key+'.');return;}}
    state.products.unshift({id:id(),product:values.product.trim(),model:values.model,serial:values.serial,warranty:values.warranty,manual:safeUrl(values.manual),repairGuide:safeUrl(values.repairGuide),sparePartsUrl:safeUrl(values.sparePartsUrl),compatibleParts:values.compatibleParts,repairSymptoms:values.repairSymptoms,repairArea:values.repairArea,serviceName:values.serviceName,servicePhone:values.servicePhone,serviceUrl:safeUrl(values.serviceUrl),notes:values.notes});
    saveState();render();toast('Product added to your collection.');return;
  }
  if(kind==='profile'){
    state.profile={name:values.name,shoeSize:values.shoeSize,clothingSize:values.clothingSize,budget:values.budget,brands:values.brands,categories:values.categories,notes:values.notes};
    saveState();render();toast('Your preferences are saved.');return;
  }
  if(kind==='target'){
    state.targets.unshift({id:id(),product:values.product.trim(),target:Number(values.target),current:values.current===''?'':Number(values.current),source:values.source});
    saveState();render();toast('Price target saved.');return;
  }
  if(kind==='basket'){
    state.basketStores.unshift({id:id(),store:values.store.trim(),subtotal:Number(values.subtotal),delivery:Number(values.delivery||0),minimum:Number(values.minimum||0),notes:values.notes});
    saveState();render();toast('Basket added to the comparison.');return;
  }
  if(kind==='money'){
    state.money={income:values.income,fixed:values.fixed,flexible:values.flexible,planned:values.planned};
    saveState();render();toast('Monthly plan updated.');return;
  }
  if(kind==='return'){
    state.returns.unshift({id:id(),item:values.item.trim(),retailer:values.retailer.trim(),deadline:values.deadline,status:'Open',reference:values.reference});
    saveState();render();toast('Return added to your tracker.');return;
  }
  if(kind==='subscription'){
    state.subscriptions.unshift({id:id(),name:values.name.trim(),price:Number(values.price),frequency:values.frequency,renewal:values.renewal,status:'Active'});
    saveState();render();toast('Subscription saved.');return;
  }
  if(kind==='reminder'){
    state.reminders.unshift({id:id(),title:values.title.trim(),date:values.date,repeat:values.repeat,notes:values.notes,done:false});
    saveState();render();toast('Reminder saved.');return;
  }
  if(kind==='negotiator'){
    const listed=Number(values.listed),offer=Number(values.offer);
    const greeting=values.seller.trim()?'Hi '+values.seller.trim()+',':'Hi,';
    const reason=values.reason.trim()?(' '+values.reason.trim()):'';
    const difference=listed>0?Math.max(0,Math.round((1-offer/listed)*100)):0;
    negotiatorDraft=greeting+'\n\nI’m interested in the '+values.item.trim()+'. Would you consider '+euro(offer)+' for it?'+reason+'\n\nThanks!';
    saveState();render();toast(difference>0?'Draft ready — '+difference+'% below the listed price.':'Your draft is ready.');return;
  }
  if(kind==='group'){
    state.groups.unshift({id:id(),name:values.name.trim(),budget:values.budget,items:values.items});
    saveState();render();toast('Shopping list saved.');return;
  }
}

function handleAction(button){
  const action=button.dataset.action;
  const itemId=button.dataset.id;
  const kind=button.dataset.kind;
  if(action==='remove'){
    if(!Array.isArray(state[kind]))return;
    if(!window.confirm('Remove this item from your MODO workspace?'))return;
    state[kind]=state[kind].filter(item=>item.id!==itemId);
    saveState();render();toast('Item removed.');return;
  }
  if(action==='save-search'){
    const query=button.dataset.query||'';
    if(!state.wishlist.some(item=>item.product.toLowerCase()===query.toLowerCase()&&item.status!=='Not buying')){
      state.wishlist.unshift({id:id(),product:query,brand:'',target:'',url:'',notes:'Saved from Discovery',status:'Considering',created:today()});
      saveState();toast('Search saved to your wishlist.');
    }else toast('Already saved to your wishlist.');
    return;
  }
  if(action==='wishlist-compare'){
    const item=state.wishlist.find(x=>x.id===itemId);if(!item)return;
    go('compare');
    requestAnimationFrame(()=>{const input=$('[name="product"]');if(input)input.value=item.product;});
    return;
  }
  if(action==='export'){exportData();return;}
  if(action==='import'){$('#importFile')?.click();return;}
  if(action==='complete-reminder'){
    const item=state.reminders.find(x=>x.id===itemId);if(item){item.done=true;saveState();render();toast('Reminder completed.');}return;
  }
  if(action==='cancel-local-sub'){
    const item=state.subscriptions.find(x=>x.id===itemId);if(item){item.status='Cancelled';saveState();render();toast('Marked cancelled in MODO. Remember to cancel with the provider too.');}return;
  }
  if(action==='copy-negotiation'){copyText(negotiatorDraft,'Message copied.');return;}
  if(action==='copy-group'){
    const item=state.groups.find(x=>x.id===itemId);
    if(item)copyText(item.name+(item.budget?'\nBudget: '+euro(item.budget):'')+'\n'+(item.items||''),'List copied.');
    return;
  }
}

function copyText(value,message){
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(value).then(()=>toast(message)).catch(()=>fallbackCopy(value,message));
  }else fallbackCopy(value,message);
}
function fallbackCopy(value,message){
  const node=document.createElement('textarea');node.value=value;node.style.position='fixed';node.style.opacity='0';document.body.appendChild(node);node.select();
  try{document.execCommand('copy');toast(message);}catch(_){toast('Copy is not available in this browser.');}
  node.remove();
}
function exportData(){
  const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob);const a=document.createElement('a');
  a.href=url;a.download='modo-backup-'+today()+'.json';document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
  toast('MODO backup downloaded.');
}
function importData(file){
  if(!file)return;const reader=new FileReader();
  reader.onload=()=>{
    try{
      const data=JSON.parse(String(reader.result||''));
      const arrays=['wishlist','offers','targets','basketStores','returns','subscriptions','products','reminders','groups'];
      if(!data||typeof data!=='object'||arrays.some(k=>!Array.isArray(data[k]|| (k==='products'?data.passports:undefined))))throw new Error('Invalid backup');
      if(!window.confirm('Replace the MODO data currently saved in this browser?'))return;
      state=Object.assign({},defaults,data,{profile:Object.assign({},defaults.profile,data.profile||{}),money:Object.assign({},defaults.money,data.money||{}),products:data.products||data.passports||[]});
      saveState();go('my');toast('MODO backup imported.');
    }catch(_){toast('This file is not a valid MODO backup.');}
  };
  reader.readAsText(file);
}

// Delegated interactions keep page navigation and forms simple.
document.addEventListener('click',event=>{
  const goButton=event.target.closest('[data-go]');
  if(goButton){
    event.preventDefault();
    go(goButton.dataset.go,goButton.dataset.tool);
    return;
  }
  const searchButton=event.target.closest('[data-search]');
  if(searchButton){submitSearch(searchButton.dataset.search);return;}
  const toolButton=event.target.closest('[data-tool]');
  if(toolButton){go('tools',toolButton.dataset.tool);return;}
  const actionButton=event.target.closest('[data-action]');
  if(actionButton){handleAction(actionButton);return;}
  const filter=event.target.closest('[data-offer-filter]');
  if(filter){offerFilter=filter.dataset.offerFilter;render();return;}
});
document.addEventListener('submit',event=>{
  if(event.target.id==='heroSearchForm'){
    event.preventDefault();submitSearch(new FormData(event.target).get('query'));return;
  }
  if(event.target.id==='discoverSearchForm'){
    event.preventDefault();discoverQuery=String(new FormData(event.target).get('query')||'').trim();render();return;
  }
  if(event.target.matches('form[data-form]')){
    event.preventDefault();handleForm(event.target);
  }
});
document.addEventListener('change',event=>{
  const status=event.target.closest('[data-status-kind="returns"]');
  if(status){
    const item=state.returns.find(x=>x.id===status.dataset.id);if(item){item.status=status.value;saveState();render();toast('Return status updated.');}
    return;
  }
  const wish=event.target.closest('[data-wishlist-status]');
  if(wish){
    const item=state.wishlist.find(x=>x.id===wish.dataset.wishlistStatus);if(item){item.status=wish.value;saveState();toast('Wishlist status updated.');}
    return;
  }
  if(event.target.id==='importFile'){importData(event.target.files&&event.target.files[0]);event.target.value='';}
});
$('#themeToggle')?.addEventListener('click',()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark',true));
$('#mobileMenuButton')?.addEventListener('click',()=>{
  const nav=$('#mainNav');const open=!nav.classList.contains('is-open');nav.classList.toggle('is-open',open);
  $('#mobileMenuButton').setAttribute('aria-expanded',String(open));
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'){$('#mainNav')?.classList.remove('is-open');$('#mobileMenuButton')?.setAttribute('aria-expanded','false');}
});

initTheme();
render();
})();