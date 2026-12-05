(() => {
'use strict';
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const STORE_KEY = 'modo_workspace_v2';

const THEME_KEY = 'modo_appearance_v1';
let currentTheme = 'light';
try { currentTheme = localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'; } catch (_) {}
function applyTheme(theme) {
  currentTheme = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = currentTheme;
  const button = $('#themeToggle');
  if (!button) return;
  const dark = currentTheme === 'dark';
  const headerLogo = $('.topbar .logo img');
  if (headerLogo) headerLogo.src = dark ? '/assets/modo-logo-white-4k.svg' : '/assets/modo-logo-4k.svg';
  button.innerHTML = dark
    ? '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.5"></circle><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"></path></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 15.1A8.3 8.3 0 0 1 8.9 3.8 8.4 8.4 0 1 0 20.2 15.1Z"></path></svg>';
  button.setAttribute('aria-pressed', String(dark));
  button.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  button.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? '#211a24' : '#F6C4B4');
}

const defaults = {profile:{name:'',budget:''},wishlist:[],offers:[],products:[],subscriptions:[],groups:[],money:{income:'',fixed:'',flexible:'',planned:''},dealWatches:[],searchHistory:[]};
const escapeHtml = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = v => new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'}).format(Number(v)||0);
const makeId = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'm'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const validUrl = value => { try { const u = new URL(String(value || '')); return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : ''; } catch (_) { return ''; } };
function load(){
  try{
    const old = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    const next = Object.assign({}, defaults, old);
    next.profile = Object.assign({}, defaults.profile, old.profile || {});
    next.money = Object.assign({}, defaults.money, old.money || {});
    next.wishlist = Array.isArray(old.wishlist) ? old.wishlist : [];
    next.offers = Array.isArray(old.offers) ? old.offers : [];
    next.products = Array.isArray(old.products) ? old.products : (Array.isArray(old.passports) ? old.passports : []);
    next.subscriptions = Array.isArray(old.subscriptions) ? old.subscriptions : [];
    next.groups = Array.isArray(old.groups) ? old.groups : [];
    next.dealWatches = Array.isArray(old.dealWatches) ? old.dealWatches : (Array.isArray(old.targets) ? old.targets : []);
    next.searchHistory = Array.isArray(old.searchHistory) ? old.searchHistory : [];
    return next;
  }catch(_){return JSON.parse(JSON.stringify(defaults));}
}
let state = load();
let currentPage = 'home';
let carouselIndex = 0;
const root = $('#appRoot');
function save(){try{localStorage.setItem(STORE_KEY, JSON.stringify(state));return true;}catch(_){toast('Could not save in this browser.');return false;}}
function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2500);}
const icon = {
 tag:'<svg viewBox="0 0 32 32"><path d="M5 16V6h10l12 12-9 9L5 16Z"></path><circle cx="11" cy="11" r="1.5"></circle></svg>',
 trend:'<svg viewBox="0 0 32 32"><path d="m5 23 8-8 5 4 9-11"></path><path d="M20 8h7v7"></path></svg>',
 card:'<svg viewBox="0 0 32 32"><rect x="4" y="6" width="24" height="20" rx="3"></rect><path d="M4 13h24"></path></svg>',
 box:'<svg viewBox="0 0 32 32"><path d="m16 3 12 6v14l-12 6-12-6V9l12-6Z"></path><path d="m4 9 12 6 12-6M16 15v14M10 6l12 6"></path></svg>',
 people:'<svg viewBox="0 0 32 32"><circle cx="12" cy="10" r="5"></circle><path d="M3 27v-3a9 9 0 0 1 18 0v3M21 6a5 5 0 0 1 0 9M24 19a7 7 0 0 1 5 7"></path></svg>'
};
function button(label,page,kind){return '<button class="button '+(kind||'button-dark')+'" data-page="'+page+'">'+label+'</button>';}
function retailerGroup(duplicate){
 const alt=name=>duplicate?' alt=""':' alt="'+name+'"';
 const hidden=duplicate?' aria-hidden="true"':'';
 return '<div class="brand-group"'+hidden+'>'+
  '<span class="retailer amazon"><img loading="lazy" src="/assets/retailer-amazon.svg" onerror="this.onerror=null;this.src=&#39;/assets/fallback-retailer-amazon.svg&#39;"'+alt('Amazon')+'></span>'+
  '<span class="retailer mediamarkt"><img loading="lazy" src="/assets/retailer-mediamarkt.svg" onerror="this.onerror=null;this.src=&#39;/assets/fallback-retailer-mediamarkt.svg&#39;"'+alt('MediaMarkt')+'></span>'+
  '<span class="retailer saturn"><img loading="lazy" src="/assets/retailer-saturn.svg" onerror="this.onerror=null;this.src=&#39;/assets/fallback-retailer-saturn.svg&#39;"'+alt('Saturn')+'></span>'+
  '<span class="retailer otto"><img loading="lazy" src="/assets/retailer-otto.svg" onerror="this.onerror=null;this.src=&#39;/assets/fallback-retailer-otto.svg&#39;"'+alt('OTTO')+'></span>'+
  '<span class="retailer ebay"><img loading="lazy" src="/assets/retailer-ebay.svg" onerror="this.onerror=null;this.src=&#39;/assets/fallback-retailer-ebay.svg&#39;"'+alt('eBay')+'></span>'+
  '<span class="retailer zalando"><img loading="lazy" src="/assets/retailer-zalando.svg" onerror="this.onerror=null;this.src=&#39;/assets/fallback-retailer-zalando.svg&#39;"'+alt('Zalando')+'></span>'+
  '<span class="retailer ikea"><span class="ikea-mark"><img loading="lazy" src="/assets/retailer-ikea.svg" onerror="this.onerror=null;this.src=&#39;/assets/fallback-retailer-ikea.svg&#39;"'+alt('IKEA')+'></span></span>'+
 '</div>';
}
function brandTicker(){return '<div class="brand-strip" role="region" aria-label="Popular retailers"><div class="brand-track">'+retailerGroup(false)+retailerGroup(true)+'</div></div>';}
function homePage(){
 return '<section class="hero"><div class="hero-inner"><div class="hero-copy"><span class="pill">Smarter shopping, all in one place</span><h1>Find it.<br>Compare it.<br>Get it smarter.</h1><p>Compare prices, track deals, manage your purchases and keep everything you own in one app.</p><div class="hero-buttons"><button class="button button-dark" data-action="account">Get started for free <span class="button-arrow">→</span></button><button class="button button-outline" data-action="how"><span>▶</span> See how it works</button></div><div class="hero-benefits"><span class="benefit">'+icon.tag+'Better prices</span><span class="benefit">'+icon.trend+'Track deals</span><span class="benefit">'+icon.box+'Manage &amp; own</span></div></div><div class="hero-art" aria-label="MODO product collection and app preview"><div class="hero-green-shape"></div><div class="hero-products-grid"><article class="hero-product-card"><img loading="eager" src="/assets/product-headphones-cutout.webp" onerror="this.onerror=null;this.src=&#39;/assets/fallback-headphones.svg&#39;" alt="Sony over-ear headphones"><div><span class="hero-product-brand">SONY</span><strong>Wireless headphones</strong></div></article><article class="hero-product-card"><img loading="eager" src="/assets/product-espresso-cutout.webp" onerror="this.onerror=null;this.src=&#39;/assets/fallback-espresso.svg&#39;" alt="De’Longhi espresso machine"><div><span class="hero-product-brand">De’Longhi</span><strong>Espresso machine</strong></div></article><article class="hero-product-card"><img loading="eager" src="/assets/product-sneakers-cutout.webp" onerror="this.onerror=null;this.src=&#39;/assets/fallback-sneakers.svg&#39;" alt="White Adidas Stan Smith sneakers"><div><span class="hero-product-brand">adidas</span><strong>Stan Smith</strong></div></article><article class="hero-product-card"><img loading="eager" src="/assets/product-laptop-cutout.webp" onerror="this.onerror=null;this.src=&#39;/assets/fallback-laptop.svg&#39;" alt="Dell XPS laptop"><div><span class="hero-product-brand">DELL</span><strong>XPS laptop</strong></div></article></div><div class="hero-discount-tag"><strong>−18%</strong></div><div class="hero-phone"><div class="phone-screen"><div class="phone-status"><span>9:41</span><span>● ▰ ▮</span></div><div class="phone-notch"></div><div class="phone-top"><img class="modo-logo-inapp" src="/assets/modo-logo-4k.svg" alt="MODO"><span class="phone-user">●</span></div><h3>Good morning,<br>Omar</h3><div class="phone-saved"><span>You’ve saved</span><strong>€286.40</strong><small>this month</small><em>↑12%</em></div><div class="phone-row"><b>↘　Price drop</b><span>Coffee machine · €449 <small>−18%</small></span><i>›</i></div><div class="phone-row"><b>▣　Return window</b><span>Headphones · 3 days left</span><i>›</i></div><div class="phone-row"><b>▤　Subscription</b><span>Netflix · €13.99/month</span><i>›</i></div><div class="phone-nav"><span>⌂<small>Home</small></span><span>⌕<small>Shop</small></span><b>＋</b><span>◷<small>Money</small></span><span>▢<small>Owned</small></span></div></div></div></div></div><div class="scroll-cue"></div></section>'+
 '<section class="feature-section" id="features"><div class="section-heading"><h2>Everything for<br>smarter shopping</h2><button class="button button-outline" data-page="shop">Explore all features <span class="button-arrow">→</span></button></div><div class="feature-grid">'+
 featureCard('tag','Compare prices','Find the best offer across top stores.','pink','compare')+
 featureCard('trend','Track deals','Get notified when prices drop.','purple','deals')+
 featureCard('card','Manage money','Budgets, subscriptions and spending in one place.','lime','money')+
 featureCard('box','Your products','Warranties, returns and everything you own.','cream','owned')+
 featureCard('people','Shop together','Shared lists, ideas and group shopping.','rose','groups')+
 '</div>'+brandTicker()+'</section>'+
 '<section class="companion-feature" aria-labelledby="companion-feature-title"><div class="companion-feature__media"><img class="companion-feature__image" src="/assets/lifestyle-person-2k.avif" alt="Shopper wearing a black hoodie and holding a pink smartphone" loading="lazy"></div><div class="companion-feature__content"><span class="companion-feature__eyebrow">Your shopping companion</span><h2 id="companion-feature-title">More control<br>over your<br>purchases.</h2><ul class="companion-feature__benefits"><li><span aria-hidden="true">✓</span>Keep track of warranties and returns</li><li><span aria-hidden="true">✓</span>Get reminders before important dates</li><li><span aria-hidden="true">✓</span>See how much you’re really saving</li></ul><button class="button button-dark companion-feature__button" data-action="account">Create your free account <span class="button-arrow">→</span></button></div></section>'+
 '<section class="savings"><div class="savings-copy"><h2>Real savings<br>on real products.</h2><p>See what others are tracking and save on the things you actually want.</p></div><div class="savings-showcase"><button class="carousel-arrow" data-action="slide-prev" aria-label="Previous products">‹</button><div class="savings-products"><article class="savings-product-card"><span class="savings-badge">−18%</span><img loading="lazy" src="/assets/product-espresso-cutout.webp" onerror="this.onerror=null;this.src=&#39;/assets/fallback-espresso.svg&#39;" alt="De’Longhi espresso machine"><p>Espresso machine</p></article><article class="savings-product-card"><span class="savings-badge">−24%</span><img loading="lazy" src="/assets/product-headphones-cutout.webp" onerror="this.onerror=null;this.src=&#39;/assets/fallback-headphones.svg&#39;" alt="Sony headphones"><p>Wireless headphones</p></article><article class="savings-product-card"><span class="savings-badge">−15%</span><img loading="lazy" src="/assets/product-sneakers-cutout.webp" onerror="this.onerror=null;this.src=&#39;/assets/fallback-sneakers.svg&#39;" alt="White Adidas shoes"><p>White sneakers</p></article><article class="savings-product-card"><span class="savings-badge">−20%</span><img loading="lazy" src="/assets/product-laptop-cutout.webp" onerror="this.onerror=null;this.src=&#39;/assets/fallback-laptop.svg&#39;" alt="Silver Dell laptop"><p>Lightweight laptop</p></article></div><button class="carousel-arrow" data-action="slide-next" aria-label="Next products">›</button><div class="dots"><i class="'+(carouselIndex===0?'active':'')+'"></i><i class="'+(carouselIndex===1?'active':'')+'"></i><i class="'+(carouselIndex===2?'active':'')+'"></i></div></div></section>'+
 '<section class="app-banner"><div class="app-banner-copy"><h2>Take MODO<br>with you.</h2><p>Shop, track and manage on the go.</p></div><div class="app-banner-phone" aria-label="MODO mobile app price drop notification"><div class="app-banner-phone-screen"><div class="app-banner-phone-status">9:41 <span>● ▰ ▮</span></div><div class="app-banner-phone-brand"><img class="modo-logo-inapp" src="/assets/modo-logo-4k.svg" alt="MODO"></div><div class="app-banner-phone-notice"><b>MODO · Just now</b><strong>Price drop: Coffee machine</strong><span>Now €449 <small>was €499</small></span></div></div></div><div class="store-buttons"><button class="store-badge" data-action="app-info"><svg class="store-icon apple-mark" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.05 20.28c-.98.95-2.05.8-3.08.45-1.09-.36-2.09-.35-3.24 0-1.42.48-2.17.34-3.03-.45C2.53 14.56 3.27 5.2 9.18 4.83c1.4.07 2.38.78 3.2.83 1.22-.24 2.4-.97 3.71-.88 1.58.13 2.77.75 3.57 1.86-3.26 1.96-2.49 6.26.5 7.46-.6 1.62-1.37 3.23-3.11 6.18ZM12.03 4.68c-.15-2.4 1.78-4.39 4.02-4.58.31 2.77-2.52 4.85-4.02 4.58Z"/></svg><span><small>Download on the</small><b>App Store</b></span></button><button class="store-badge google" data-action="app-info"><svg class="store-icon play-mark" viewBox="0 0 24 24" aria-hidden="true"><path fill="#34A853" d="M2.4 1.4 13.2 12 2.4 22.6c-.3-.4-.4-.8-.4-1.3V2.7c0-.5.1-.9.4-1.3Z"/><path fill="#4285F4" d="m2.4 1.4 13.2 7.3L13.2 12 2.4 1.4Z"/><path fill="#FBBC04" d="m13.2 12 2.4 3.3L2.4 22.6 13.2 12Z"/><path fill="#EA4335" d="m15.6 8.7 5.4 3c.8.4.8 1.2 0 1.6l-5.4 3-2.4-4.3 2.4-3.3Z"/></svg><span><small>GET IT ON</small><b>Google Play</b></span></button></div></section>';
}
function featureCard(iconName,title,desc,color,page){return '<button class="feature-card '+color+'" data-page="'+page+'"><span class="feature-icon">'+icon[iconName]+'</span><strong>'+title+'</strong><p>'+desc+'</p><span class="round-arrow">→</span></button>';}
function pageHead(kicker,title,desc,action){return '<div class="page-head"><div><span class="eyebrow">'+kicker+'</span><h1>'+title+'</h1><p>'+desc+'</p></div>'+(action||'')+'</div>';}
function empty(text){return '<div class="empty-state">'+text+'</div>';}
function rowCard(title,description,meta,actions){return '<article class="data-card"><div><h3>'+escapeHtml(title)+'</h3><p>'+escapeHtml(description||'')+'</p><span class="meta">'+escapeHtml(meta||'')+'</span></div><div class="card-actions">'+(actions||'')+'</div></article>';}
function shopPage(){
 const recent=state.searchHistory.slice(0,4).map(q=>'<button class="tab" data-search="'+escapeHtml(q)+'">'+escapeHtml(q)+'</button>').join('');
 return '<div class="inner-page">'+pageHead('SHOP SMARTER','Find it. Compare it.','Search products, paste a product link or compare offers you have found.')+
 '<div class="panel"><h2>What are you looking for?</h2><form data-form="search" class="form-grid"><div class="field full"><label>Product or product link</label><input name="query" required placeholder="e.g. De’Longhi espresso machine"></div><div class="form-actions"><button class="button button-dark" type="submit">Search products →</button><span class="form-note">Opens shopping results from external retailers</span></div></form>'+(recent?'<div style="margin-top:18px"><p class="form-note">Recent searches</p><div class="tabs">'+recent+'</div></div>':'')+'</div>'+
 '<div class="workspace-grid" style="margin-top:18px"><div class="panel"><h2>Explore categories</h2><div class="tabs"><button class="tab" data-search="Coffee machines">Coffee machines</button><button class="tab" data-search="Headphones">Headphones</button><button class="tab" data-search="Vacuum cleaners">Vacuum cleaners</button><button class="tab" data-search="Sneakers">Sneakers</button><button class="tab" data-search="Laptops">Laptops</button></div><p>Start with a category, then compare the offers you find.</p><button class="button button-outline" data-page="compare">Compare prices manually →</button></div><div class="panel"><h2>Your wishlist</h2><p>'+state.wishlist.length+' saved item'+(state.wishlist.length===1?'':'s')+' ready for later.</p><button class="button button-dark" data-action="wishlist-add">Save an idea →</button><button class="text-button" data-page="compare">Open price comparison</button></div></div></div>';
}
function comparePage(){
 const rows=state.offers.slice().sort((a,b)=>(Number(a.price)+Number(a.delivery||0))-(Number(b.price)+Number(b.delivery||0)));
 const list=rows.map(o=>rowCard(o.product||o.title||'Untitled offer',(o.shop||'Shop not set')+' · '+(o.condition||'Condition not set'),money(Number(o.price)+Number(o.delivery||0))+' total · '+(o.delivery?money(o.delivery)+' delivery':'Delivery not added'),'<button class="text-button" data-action="remove" data-kind="offers" data-id="'+o.id+'">Remove</button>')).join('');
 return '<div class="inner-page">'+pageHead('PRICE CHECK','Compare the real price.','Add the offers you find. MODO adds delivery so you can compare the total, not just the headline price.',button('Go to Shop →','shop','button-outline'))+
 '<div class="workspace-grid"><div class="panel"><h2>Add an offer</h2><form data-form="offer" class="form-grid"><div class="field full"><label>Product name</label><input name="product" required placeholder="Coffee machine, headphones…"></div><div class="field"><label>Shop / seller</label><input name="shop" placeholder="Retailer"></div><div class="field"><label>Product price (€)</label><input name="price" type="number" min="0" step=".01" required placeholder="0.00"></div><div class="field"><label>Delivery (€)</label><input name="delivery" type="number" min="0" step=".01" placeholder="0.00"></div><div class="field"><label>Condition</label><select name="condition"><option>New</option><option>Used</option><option>Refurbished</option></select></div><div class="field"><label>Returns (days)</label><input name="returns" type="number" min="0" placeholder="30"></div><div class="field"><label>Offer link</label><input name="url" type="url" placeholder="https://…"></div><div class="form-actions"><button class="button button-dark" type="submit">Add offer →</button></div></form></div><div class="panel"><h2>Your comparison</h2><div class="stat-row"><div class="stat"><span>Offers saved</span><strong>'+rows.length+'</strong></div><div class="stat"><span>Best total</span><strong>'+ (rows.length?money(Number(rows[0].price)+Number(rows[0].delivery||0)):'—')+'</strong></div><div class="stat"><span>Saved items</span><strong>'+state.wishlist.length+'</strong></div></div><p class="form-note">Enter matching products and check the same condition and delivery options.</p></div></div><div class="panel" style="margin-top:18px"><h2>Saved offers</h2><div class="card-list">'+(list||empty('Your comparison is empty. Add your first offer to start comparing.'))+'</div></div></div>';
}
function moneyPage(){
 const m=state.money||{};const available=Number(m.income||0)-Number(m.fixed||0)-Number(m.flexible||0)-Number(m.planned||0);
 const subs=state.subscriptions.map(s=>rowCard(s.name||'Subscription',s.cycle||'Monthly',money(s.amount)+' per '+(s.cycle||'month'),'<button class="text-button" data-action="remove" data-kind="subscriptions" data-id="'+s.id+'">Remove</button>')).join('');
 return '<div class="inner-page">'+pageHead('MONEY','Feel good about your money.','A simple space for your monthly plan, recurring costs and shopping budget.')+
 '<div class="workspace-grid"><div class="panel"><h2>Monthly budget</h2><div class="stat-row"><div class="stat"><span>Income</span><strong>'+money(m.income)+'</strong></div><div class="stat"><span>Planned costs</span><strong>'+money(Number(m.fixed||0)+Number(m.flexible||0)+Number(m.planned||0))+'</strong></div><div class="stat"><span>Left over</span><strong>'+money(available)+'</strong></div></div><form data-form="budget" class="form-grid"><div class="field"><label>Monthly income (€)</label><input name="income" type="number" min="0" step=".01" value="'+escapeHtml(m.income)+'"></div><div class="field"><label>Fixed costs / rent (€)</label><input name="fixed" type="number" min="0" step=".01" value="'+escapeHtml(m.fixed)+'"></div><div class="field"><label>Flexible spending (€)</label><input name="flexible" type="number" min="0" step=".01" value="'+escapeHtml(m.flexible)+'"></div><div class="field"><label>Planned shopping (€)</label><input name="planned" type="number" min="0" step=".01" value="'+escapeHtml(m.planned)+'"></div><div class="form-actions"><button class="button button-dark" type="submit">Save budget →</button></div></form></div><div class="panel"><h2>Subscriptions</h2><p>Keep an eye on recurring services and what they cost.</p><form data-form="subscription" class="form-grid"><div class="field full"><label>Subscription name</label><input name="name" required placeholder="e.g. Netflix"></div><div class="field"><label>Amount (€)</label><input name="amount" type="number" min="0" step=".01" required></div><div class="field"><label>Billing cycle</label><select name="cycle"><option>Monthly</option><option>Yearly</option><option>Weekly</option></select></div><div class="form-actions"><button class="button button-dark" type="submit">Add subscription</button></div></form></div></div><div class="panel" style="margin-top:18px"><h2>Your recurring costs</h2><div class="card-list">'+(subs||empty('No subscriptions saved yet.'))+'</div></div></div>';
}
function ownedPage(){
 const products=state.products.map(p=>rowCard(p.name||p.product||'My product',(p.brand||'')+' '+(p.model||''),p.warranty?'Warranty until '+p.warranty:'Warranty date not added','<button class="text-button" data-action="remove" data-kind="products" data-id="'+p.id+'">Remove</button>')).join('');
 return '<div class="inner-page">'+pageHead('WHAT YOU OWN','Everything you own, in one place.','Keep warranty dates, manuals, repair notes and useful product details together.')+
 '<div class="workspace-grid"><div class="panel"><h2>Add a product</h2><form data-form="product" class="form-grid"><div class="field full"><label>Product name</label><input name="name" required placeholder="e.g. Espresso machine"></div><div class="field"><label>Brand</label><input name="brand" placeholder="Brand"></div><div class="field"><label>Model</label><input name="model" placeholder="Model number"></div><div class="field"><label>Warranty end date</label><input name="warranty" type="date"></div><div class="field"><label>Serial number (optional)</label><input name="serial" placeholder="Serial number"></div><div class="field full"><label>Manual link</label><input name="manual" type="url" placeholder="https://…"></div><div class="field"><label>Repair guide link</label><input name="repair" type="url" placeholder="https://…"></div><div class="field"><label>Compatible parts link</label><input name="parts" type="url" placeholder="https://…"></div><div class="form-actions"><button class="button button-dark" type="submit">Save to my products →</button></div></form></div><div class="panel"><h2>Product passport</h2><p>Keep the original manual, warranty end date and repair information next to each product. Add links from the manufacturer or retailer.</p><div class="stat-row"><div class="stat"><span>Products</span><strong>'+state.products.length+'</strong></div><div class="stat"><span>With warranty dates</span><strong>'+state.products.filter(p=>p.warranty).length+'</strong></div><div class="stat"><span>Saved manuals</span><strong>'+state.products.filter(p=>p.manual).length+'</strong></div></div></div></div><div class="panel" style="margin-top:18px"><h2>Your products</h2><div class="card-list">'+(products||empty('Your collection is waiting. Add the things you own above.'))+'</div></div></div>';
}
function dealsPage(){
 const deals=state.dealWatches.map(d=>rowCard(d.product||d.name||'Tracked product',(d.shop||'')+' · Target '+money(d.target||d.targetPrice),d.current?'Current price '+money(d.current):'Current price not entered','<button class="text-button" data-action="remove" data-kind="dealWatches" data-id="'+d.id+'">Remove</button>')).join('');
 return '<div class="inner-page">'+pageHead('DEALS & PRICE TRACKING','Never lose sight of a good deal.','Save a product, enter the price you see and set the price you would be happy to pay.')+
 '<div class="workspace-grid"><div class="panel"><h2>Track a price</h2><form data-form="deal" class="form-grid"><div class="field full"><label>Product name</label><input name="product" required placeholder="e.g. Wireless headphones"></div><div class="field"><label>Retailer</label><input name="shop" placeholder="Shop name"></div><div class="field"><label>Current price (€)</label><input name="current" type="number" min="0" step=".01" placeholder="0.00"></div><div class="field"><label>Target price (€)</label><input name="target" type="number" min="0" step=".01" required placeholder="0.00"></div><div class="field"><label>Product link</label><input name="url" type="url" placeholder="https://…"></div><div class="form-actions"><button class="button button-dark" type="submit">Start tracking →</button><span class="form-note">Manual tracking in this prototype</span></div></form></div><div class="panel"><h2>Deal tip</h2><p>Check delivery, seller reputation, returns and warranty before deciding that a lower price is the better deal.</p><button class="button button-outline" data-page="compare">Compare saved offers →</button></div></div><div class="panel" style="margin-top:18px"><h2>Your tracked prices</h2><div class="card-list">'+(deals||empty('No tracked prices yet. Add a product and your target price.'))+'</div></div></div>';
}
function groupsPage(){
 const groups=state.groups.map(g=>rowCard(g.name||'Shopping list',(g.items||'').replace(/\n/g,', '),g.budget?'Budget '+money(g.budget):'Shared shopping idea','<button class="text-button" data-action="remove" data-kind="groups" data-id="'+g.id+'">Remove</button>')).join('');
 return '<div class="inner-page">'+pageHead('SHOP TOGETHER','Make a list. Make a plan.','Create shared shopping ideas, set a budget and keep everything together.')+'<div class="workspace-grid"><div class="panel"><h2>Create a shopping list</h2><form data-form="group" class="form-grid"><div class="field full"><label>List name</label><input name="name" required placeholder="Apartment essentials"></div><div class="field"><label>Budget (€)</label><input name="budget" type="number" min="0" step=".01" placeholder="0.00"></div><div class="field full"><label>Items</label><textarea name="items" placeholder="Coffee machine\nVacuum cleaner\nHeadphones"></textarea></div><div class="form-actions"><button class="button button-dark" type="submit">Save shopping list →</button></div></form></div><div class="panel"><h2>Shopping together</h2><p>Lists are saved in this browser for now. Sharing and live collaboration need an account and backend connection.</p></div></div><div class="panel" style="margin-top:18px"><h2>Your lists</h2><div class="card-list">'+(groups||empty('No shopping lists yet. Create your first list above.'))+'</div></div></div>';
}
function render(){
 let html = currentPage==='home'?homePage():currentPage==='shop'?shopPage():currentPage==='compare'?comparePage():currentPage==='money'?moneyPage():currentPage==='owned'?ownedPage():currentPage==='deals'?dealsPage():groupsPage();
 root.innerHTML=html;
 $$('.main-nav [data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===currentPage));
 const name=state.profile.name||'O';
 $('#profileButton').textContent=name.trim().charAt(0).toUpperCase()||'O';
 $('#year').textContent=new Date().getFullYear();
}
function navigate(page){
 currentPage=page||'home';
 $('#mainNav').classList.remove('open');
 $('#menuToggle').setAttribute('aria-expanded','false');
 render();
 window.scrollTo({top:0,behavior:'smooth'});
}
function performSearch(query){
 const q=String(query||'').trim();if(!q)return;
 state.searchHistory=[q].concat(state.searchHistory.filter(x=>x.toLowerCase()!==q.toLowerCase())).slice(0,8);save();
 if(/^https?:\/\//i.test(q)){window.open(q,'_blank','noopener');}
 else{window.open('https://www.google.com/search?tbm=shop&q='+encodeURIComponent(q),'_blank','noopener');}
 toast('Shopping search opened in a new tab.');
}
function openAccount(){
 $('#profileName').value=state.profile.name||'';
 $('#profileBudget').value=state.profile.budget||'';
 $('#accountModal').hidden=false;
}
function closeAccount(){$('#accountModal').hidden=true;}
document.addEventListener('click',e=>{
 const page=e.target.closest('[data-page]');
 if(page){e.preventDefault();navigate(page.dataset.page);return;}
 const search=e.target.closest('[data-search]');
 if(search){performSearch(search.dataset.search);return;}
 const action=e.target.closest('[data-action]');
 if(!action)return;
 const a=action.dataset.action;
 if(a==='account'||a==='wishlist-add'){openAccount();return;}
 if(a==='how'){$('#features').scrollIntoView({behavior:'smooth'});return;}
 if(a==='app-info'){toast('The MODO mobile app is not published yet.');return;}
 if(a==='slide-next'||a==='slide-prev'){
  const strip=$('.savings-products');
  if(strip){
    if(a==='slide-next' && strip.firstElementChild) strip.appendChild(strip.firstElementChild);
    if(a==='slide-prev' && strip.lastElementChild) strip.insertBefore(strip.lastElementChild,strip.firstElementChild);
  }
  carouselIndex=(carouselIndex+(a==='slide-next'?1:2))%3;
  const dots=$$('.dots i');
  dots.forEach((d,i)=>d.classList.toggle('active',i===carouselIndex));
  return;
}
 if(a==='remove'){const kind=action.dataset.kind,id=action.dataset.id;if(Array.isArray(state[kind]))state[kind]=state[kind].filter(x=>String(x.id)!==String(id));save();render();toast('Removed.');return;}
});
$('#globalSearchForm').addEventListener('submit',e=>{e.preventDefault();performSearch($('#globalSearch').value);});
document.addEventListener('submit',e=>{
 const form=e.target.closest('form[data-form]');if(!form)return;
 e.preventDefault();const d=Object.fromEntries(new FormData(form).entries());const type=form.dataset.form;
 if(type==='search'){performSearch(d.query);return;}
 if(type==='profile'){state.profile.name=d.name||'';state.profile.budget=d.budget||'';save();closeAccount();render();toast('Your details are saved on this device.');return;}
 if(type==='budget'){state.money={income:d.income||'',fixed:d.fixed||'',flexible:d.flexible||'',planned:d.planned||''};save();render();toast('Monthly budget saved.');return;}
 if(type==='offer'){state.offers.unshift({id:makeId(),product:d.product,shop:d.shop,price:d.price,delivery:d.delivery,condition:d.condition,returns:d.returns,url:validUrl(d.url)});save();render();toast('Offer added to your comparison.');return;}
 if(type==='deal'){state.dealWatches.unshift({id:makeId(),product:d.product,shop:d.shop,current:d.current,target:d.target,url:validUrl(d.url)});save();render();toast('Price target saved.');return;}
 if(type==='product'){state.products.unshift({id:makeId(),name:d.name,brand:d.brand,model:d.model,warranty:d.warranty,serial:d.serial,manual:validUrl(d.manual),repair:validUrl(d.repair),parts:validUrl(d.parts)});save();render();toast('Product added to your collection.');return;}
 if(type==='subscription'){state.subscriptions.unshift({id:makeId(),name:d.name,amount:d.amount,cycle:d.cycle});save();render();toast('Subscription added.');return;}
 if(type==='group'){state.groups.unshift({id:makeId(),name:d.name,budget:d.budget,items:d.items});save();render();toast('Shopping list saved.');return;}
});
$('#notificationButton').addEventListener('click',()=>{
 const panel=$('#notificationPanel');panel.hidden=!panel.hidden;
 if(!panel.hidden){panel.innerHTML='<h3>Notifications</h3><div class="notice">'+(state.dealWatches.length?'You are manually tracking '+state.dealWatches.length+' price target(s).':'No price drops to show yet. Add products in Deals.')+'</div><div class="notice">'+(state.products.length?'Your product collection has '+state.products.length+' saved item(s).':'Add your first product in Owned to keep its warranty and manual close.')+'</div><div class="notice">Live alerts will be available when price feeds and notifications are connected.</div>';}
});
$('#profileButton').addEventListener('click',openAccount);
$('#closeModal').addEventListener('click',closeAccount);
$('#accountModal').addEventListener('click',e=>{if(e.target.id==='accountModal')closeAccount();});
$('#menuToggle').addEventListener('click',()=>{const nav=$('#mainNav');nav.classList.toggle('open');$('#menuToggle').setAttribute('aria-expanded',String(nav.classList.contains('open')));});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeAccount();$('#notificationPanel').hidden=true;$('#mainNav').classList.remove('open');}});
$('#themeToggle').addEventListener('click',()=>{
  const next = currentTheme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem(THEME_KEY, next); } catch (_) {}
  applyTheme(next);
});
applyTheme(currentTheme);
render();
})();