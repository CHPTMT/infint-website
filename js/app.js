/*
  Infint site logic. A small router: each page is a function in V
  that returns HTML, and wireView() attaches the page's event handlers.
  Routes: /  /work  /rates  /book  /contact  /about  /socials  (old #/ links still work)
  Content (photos, rates, copy) lives in js/content.js, not here.
  Motion rules are in DESIGN.md.
*/

const S = { filter:"all", lb:{list:[],i:0,label:""}, booking:{}, timers:[], booted:false };
document.documentElement.classList.add("js");
if("scrollRestoration" in history) history.scrollRestoration="manual";

/* Helpers */
const $  = (s,r=document)=>r.querySelector(s);
const $$ = (s,r=document)=>[...r.querySelectorAll(s)];
const esc = s => String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const photo = id => PHOTOS.find(p=>p.id===id);
const money = n => CONFIG.rates.currency + Number(n).toLocaleString("en-ZA");
const num = n => Number(n).toLocaleString("en-ZA");
/* A starting price: "From R1 200" (en-ZA groups thousands with a space) */
const fromPrice = n => `<span class="from">From </span>${money(n)}`;
const minOf = list => Math.min(...list.map(i=>i.price));
const pad2 = n => String(n).padStart(2,"0");
const pad3 = n => String(n).padStart(3,"0");
const thumbPath = id => "assets/thumbs/"+id+".jpg";
const fullPath  = id => "assets/photos/"+id+".jpg";
const RM = matchMedia("(prefers-reduced-motion: reduce)");
const FINE = matchMedia("(hover: hover) and (pointer: fine)");
function toast(msg,bad){const t=$("#toast");t.textContent=msg;t.classList.toggle("bad",!!bad);
  t.classList.add("show");clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove("show"),3600);}
function waLink(text){return "https://wa.me/"+CONFIG.contact.whatsapp+(text?"?text="+encodeURIComponent(text):"");}
function mailtoLink(subject,body,to){return "mailto:"+(to||CONFIG.contact.email)+"?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(body);}
const catName = key => (CATEGORIES.find(c=>c.key===key)||{}).name||"";

/* Image files: thumbs are 720 px and full photos 2000 px on the LONG side (a portrait thumb is only about 480 px wide).
   assets/hero holds 2600 px copies of the photos shown biggest (tools/resize-hero.ps1).
   srcset must state each file's real width, or the browser picks a file that is too small and the photo looks soft. */
const xlPath = id => "assets/hero/"+id+".jpg";
const widthAt = (p,long) => Math.round(long*Math.min(p.r,1));
const srcsetOf = (id,xl) => { const p=photo(id)||{r:.667};
  return `${thumbPath(id)} ${widthAt(p,720)}w, ${fullPath(id)} ${widthAt(p,2000)}w${xl?`, ${xlPath(id)} ${widthAt(p,2600)}w`:""}`; };
/* WebP copies of every photo (tools/make-webp.js), by long side: 360, 720, 1200 and 2000 px, plus 2600 px for the photos in assets/hero.
   Browsers that can show WebP use them; the JPEGs above stay as the fallback. */
const webpPath = (id,long) => "assets/w/"+long+"/"+id+".webp";
const webpSetOf = (id,xl) => { const p=photo(id)||{r:.667};
  return [360,720,1200,2000,...(xl?[2600]:[])].map(l=>`${webpPath(id,l)} ${widthAt(p,l)}w`).join(", "); };
/* eager: load at once instead of when scrolled near; high: download before other images (the main photo of a page) */
function pic(id,{sizes="(max-width:700px) 50vw, 25vw",eager=false,high=false,cls="",alt,xl=false}={}){
  const p=photo(id)||{r:.667,alt:""};
  return `<picture><source type="image/webp" srcset="${webpSetOf(id,xl)}" sizes="${sizes}"><img ${cls?`class="${cls}"`:""} src="${thumbPath(id)}" srcset="${srcsetOf(id,xl)}" sizes="${sizes}"
    width="720" height="${Math.round(720/p.r)}" ${eager?"":'loading="lazy"'} ${high?'fetchpriority="high"':""} decoding="async" alt="${esc(alt??(p.alt||"Infint photograph"))}"></picture>`;
}

const ICON = {
  instagram:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none"/></svg>',
  tiktok:'<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M14.5 2h2.8c.2 1.7 1.3 3.2 3.2 3.7v2.9c-1.4 0-2.7-.4-3.8-1.2v6.9c0 3.2-2.6 5.7-5.8 5.7A5.7 5.7 0 0 1 5.2 14.3a5.7 5.7 0 0 1 7.6-5.4v3.1a2.6 2.6 0 1 0 1.7 2.5V2Z"/></svg>',
  youtube:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10.5 9.3v5.4l4.6-2.7-4.6-2.7Z" fill="currentColor" stroke="none"/></svg>',
  link:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9.5 14.5 14.5 9.5"/><path d="M11 6.5 12.6 4.9a3.6 3.6 0 0 1 5.1 5.1L16.1 11.6"/><path d="M13 17.5 11.4 19.1a3.6 3.6 0 0 1-5.1-5.1l1.6-1.6"/></svg>',
  whatsapp:'<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2Zm0 18.2a8.1 8.1 0 0 1-4.2-1.2l-.3-.2-3.1.8.8-3-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.6-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1s-.7.8-.9 1c-.2.2-.3.2-.6.1a6.7 6.7 0 0 1-2-1.2 7.4 7.4 0 0 1-1.4-1.7c-.1-.2 0-.4.1-.5l.4-.4.2-.4v-.4c-.1-.1-.6-1.5-.8-2-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3.9 2.6 1.1 2.8.1.2 2 3 4.8 4.2.7.3 1.2.5 1.6.6.7.2 1.3.2 1.8.1.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>',
  mail:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg>',
  phone:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 5.5 5.5l1.5-2 4 1.5v3c0 1-1 1.5-1.8 1.4A16.5 16.5 0 0 1 5.1 5.3c-.1-.8.4-1.8 1.4-1.8Z"/></svg>',
  pin:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  out:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M9 7h8v8"/></svg>',
  go:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
};
const ARR = '<span class="arr" aria-hidden="true"></span>';
function iconLink(key,url,label,newTab){
  return `<a href="${esc(url)}" ${newTab?'target="_blank" rel="noopener"':""}><span aria-hidden="true" style="display:inline-flex;flex:none">${ICON[key]||""}</span><span>${esc(label)}</span></a>`;
}

/* Shared building blocks */
function pageHead(title,sub,extra=""){
  return `<section class="page-head glow" style="--gx:78%;--gy:10%"><div class="gridlines" aria-hidden="true"></div><div class="wrap">
    <h1 class="display rv">${title}</h1>
    ${sub?`<p class="lede rv" style="--d:.08s">${esc(sub)}</p>`:""}${extra}
  </div></section>`;
}
/* Photo grid. The tiles are sorted into real columns by layoutMasonry() (CSS multi-column made
   the first photo of a column vanish on iPhones). The lift moves .tile-in, never the observed .tile. */
/* eager: how many photos at the top load at once and show without the fade-in (the Work page, where they are the first thing on screen) */
function tileGrid(ids,{eager=0}={}){
  return `<div class="masonry">${ids.filter(photo).map((id,i)=>{
    const p=photo(id);
    /* The name starts with the category shown on the photo, so it matches what is on screen */
    return `<figure class="tile${i<eager?"":" rv"}" data-id="${id}" data-i="${i}" data-r="${p.r}" tabindex="0" role="button" aria-label="${esc(catName(p.cat))}. Open photo: ${esc(p.alt||"Infint photograph")}">
      <div class="tile-in"${p.c?` style="background:${p.c}"`:""}>${pic(id,{eager:i<eager,high:i<Math.min(4,eager),sizes:"(max-width:700px) 50vw, (max-width:1100px) 33vw, (max-width:1279px) 25vw, (max-width:1799px) 20vw, 17vw"})}
      <figcaption class="cap">${esc(catName(p.cat))}</figcaption></div></figure>`;}).join("")}</div>`;
}
const MASONRY_COLS = w => w>=1800?6:w>=1280?5:w>1100?4:w>700?3:2;
function layoutMasonry(){
  $$(".masonry").forEach(m=>{
    const n=MASONRY_COLS(innerWidth);
    if(Number(m.dataset.cols)===n) return;
    const tiles=$$(".tile",m).sort((a,b)=>a.dataset.i-b.dataset.i);
    const cols=Array.from({length:n},()=>{const c=document.createElement("div");c.className="mcol";return c;});
    const h=new Array(n).fill(0);
    /* Each photo goes to the shortest column, so the order reads left to right */
    tiles.forEach(t=>{const k=h.indexOf(Math.min(...h)); cols[k].appendChild(t); h[k]+=1/(Number(t.dataset.r)||.667)+.06;});
    m.replaceChildren(...cols); m.dataset.cols=n;
  });
}
let masonryT;
addEventListener("resize",()=>{clearTimeout(masonryT);masonryT=setTimeout(layoutMasonry,120);});
function ctaBlock(){
  return `<section class="section pt0"><div class="wrap"><div class="cta rv">
    <h2>Let's put your date in the diary.</h2>
    <div><p>Tell me what you are shooting and when. You will get a written quote and a hold on the date within 24 hours.</p>
    <div class="actions">
      <a class="btn inky magnetic" href="/book">Start a booking ${ARR}</a>
      <a class="btn ghost" href="${waLink("Hi Tshedza, I'd like to book a shoot.")}" target="_blank" rel="noopener">WhatsApp</a>
    </div></div></div></div></section>`;
}
/* Profile screenshots live in assets/socials (tools/make-socials.js); w is each file's width at 1000 px tall */
const SOCIALS = [
  {key:"instagram",plat:"Instagram",handle:"@infint_co",w:541,url:()=>CONFIG.social.instagram},
  {key:"tiktok",plat:"TikTok",handle:"@infint_co",w:546,url:()=>CONFIG.social.tiktok},
  {key:"youtube",plat:"YouTube",handle:"@tshedza_tt, Infint Co",w:541,url:()=>CONFIG.social.youtube}
];
function socialCards(){
  return `<div class="phones">${SOCIALS.map((s,i)=>{const go=`href="${esc(s.url())}" target="_blank" rel="noopener"`;
    return `<div class="phone-card rv" style="--d:${i*.08}s">
      <a class="phone" ${go} aria-label="${s.plat} profile, ${esc(s.handle)} (opens in a new tab)"><span class="screen"><picture>
        <source type="image/webp" srcset="assets/socials/${s.key}.webp">
        <img src="assets/socials/${s.key}.png" width="${s.w}" height="1000" loading="lazy" decoding="async" alt="The ${s.plat} profile ${esc(s.handle)}">
      </picture></span></a>
      <span class="plat"><span aria-hidden="true" style="display:inline-flex">${ICON[s.key]}</span>${s.plat}</span>
      <span class="handle">${esc(s.handle)}</span>
      <a class="btn ghost sm" ${go}>Open ${s.plat} ${ARR}</a>
    </div>`;}).join("")}</div>`;
}

/* "Everything" view: take one photo from each category in turn so the wall reads as a mix. */
function mixed(){
  const lists=CATEGORIES.map(c=>PHOTOS.filter(p=>p.cat===c.key).map(p=>p.id));
  const out=[]; for(let i=0;out.length<PHOTOS.length&&i<PHOTOS.length;i++) lists.forEach(l=>{if(l[i])out.push(l[i]);});
  PHOTOS.forEach(p=>{if(!out.includes(p.id))out.push(p.id);});
  return out;
}

/* Hero and strip photos: chosen once per page load, so they change between visits but not while browsing */
const shuffle = list => { const a=[...list]; for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; };
const PICK = (()=>{
  const slides=HOME.slides.map(s=>({word:s.word,id:shuffle(s.pool.filter(photo))[0]})).filter(s=>s.id);
  const used=new Set(slides.map(s=>s.id));
  /* Round robin over the categories in one shuffled order: neighbours always differ. 12 per row is not a multiple of 7,
     so the join where each strip loops back to its start differs too. */
  const cats=shuffle(Object.keys(HOME.strips));
  const pools=Object.fromEntries(cats.map(k=>[k,shuffle(HOME.strips[k].filter(id=>photo(id)&&!used.has(id)))]));
  const seq=[];
  for(let round=0;seq.length<36&&round<30;round++) cats.forEach(k=>{const id=pools[k][round]; if(id&&seq.length<36) seq.push(id);});
  return {slides, strips:[seq.slice(0,12),seq.slice(12,24),seq.slice(24,36)]};
})();

/* Pages */
const V = {};

/* Seasons (CONFIG.seasons in content.js): a banner on the home page and a "Now" tag on the menu link while a season's dates are on. Dates are South African time. */
function activeSeason(d=new Date()){
  const parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Johannesburg",month:"2-digit",day:"2-digit"}).formatToParts(d);
  const md=Number(parts.find(p=>p.type==="month").value)*100+Number(parts.find(p=>p.type==="day").value);
  return (CONFIG.seasons||[]).find(s=>s.windows.some(([a,b])=>md>=a&&md<=b))||null;
}
function seasonBanner(){
  const s=activeSeason(); if(!s) return "";
  const r=CONFIG.rates;
  return `<section class="season-banner" aria-label="${esc(s.label)}"><div class="wrap wide">
    <a class="season-in rv" href="${esc(s.path)}">
      <span class="season-text"><span class="label">${esc(s.label)}</span><strong>${esc(s.headline)}</strong><span class="season-sub">${esc(s.sub)} From ${money(minOf(r.grads.items))}.</span></span>
      <span class="season-thumbs" aria-hidden="true">${s.photos.map(id=>`<span>${pic(id,{sizes:"120px",alt:""})}</span>`).join("")}</span>
      <span class="btn magnetic">${esc(s.cta)} ${ARR}</span>
    </a></div></section>`;
}
V.home = () => {
  const r=CONFIG.rates, sl=PICK.slides;
  return `
  <section class="hero" style="--slide:6.5s">
    <div class="hero-photo" id="hero-photo">
      ${sl.map((s,i)=>{const p=photo(s.id), set=srcsetOf(s.id,true), wset=webpSetOf(s.id,true), on=i===0, sz='sizes="(max-width:960px) 100vw, 56vw"';
        /* The first photo matches the preload in index.html; the others get their files when their turn comes (wireHero) */
        return `<div class="slide ${on?"on":""}" data-word="${esc(s.word)}"><picture>
          <source type="image/webp" ${on?`srcset="${wset}"`:`data-srcset="${wset}"`} ${sz}>
          <img ${on?`src="${thumbPath(s.id)}" srcset="${set}" fetchpriority="high"`:`data-src="${thumbPath(s.id)}" data-srcset="${set}"`}
            ${sz} width="720" height="${Math.round(720/p.r)}" decoding="async" alt="${esc(p.alt||"Infint photograph")}"></picture></div>`;}).join("")}
      <div class="hero-dots" role="group" aria-label="Choose a photo">${sl.map((s,i)=>`<button type="button" class="${i===0?"on":""}" data-go="${i}" aria-label="Show ${esc(s.word)} photo"></button>`).join("")}</div>
      <div class="hero-word" aria-hidden="true">
        <span class="mega" id="hero-word"><span>${esc(sl[0].word)}</span></span>
        <span class="hero-count" id="hero-count"><b>01</b> / ${pad2(sl.length)}</span>
      </div>
    </div>
    <div class="hero-panel">
      <div class="mesh" aria-hidden="true"><i></i><i></i><i></i></div>
      <div class="gridlines" aria-hidden="true"></div>
      <div class="hero-meta label"><span>Photography</span><span>${esc(CONFIG.brand.city)}, ZA</span></div>
      <div>
        <h1>Your day, shot properly.</h1>
        <p class="lede">${esc(CONFIG.brand.intro)}</p>
        <div class="actions">
          <a class="btn magnetic" href="/book">Book a shoot ${ARR}</a>
          <a class="btn magnetic" href="/contact">General enquiry</a>
          <a class="btn ghost" href="/work">See the work</a>
        </div>
      </div>
      <div class="specs">
        <div><span class="mega">JHB</span><span class="label">Home base</span></div>
        <div><span class="mega">${CATEGORIES.length}</span><span class="label">Kinds of work</span></div>
        <div><span class="mega">24<sup>H</sup></span><span class="label">To a written quote</span></div>
      </div>
    </div>
  </section>

  ${seasonBanner()}

  <section class="marquee" aria-label="A moving strip of recent photos">
    ${PICK.strips.map((row,ri)=>{const ok=row;
      /* Strip photos are 150 px tall on phones, 17vw in between and 280 px on wide screens */
      const wide=id=>{const r=photo(id).r; return `(max-width:882px) ${Math.round(150*r)}px, (max-width:1647px) ${Math.round(17*r)}vw, ${Math.round(280*r)}px`;};
      const cell=(id,dup)=>`<a href="/work?f=${photo(id).cat}" ${dup?'tabindex="-1" aria-hidden="true"':""}>${pic(id,{sizes:wide(id),alt:dup?"":undefined})}</a>`;
      return `<div class="mq-track ${ri%2?"rev":""}">${ok.map(id=>cell(id,0)).join("")}${ok.map(id=>cell(id,1)).join("")}</div>`;}).join("")}
  </section>

  <section class="band" aria-label="What I shoot">
    <p class="vh">Your day, shot properly. Portraits, events, prom, sport, fashion.</p>
    <div class="band-row a" aria-hidden="true"><div class="band-track">${Array(4).fill("<span>Your day, shot properly</span>").join("")}</div></div>
    <div class="band-row b" aria-hidden="true"><div class="band-track">${Array(4).fill("<span>Portraits Events Prom Sport Fashion</span>").join("")}</div></div>
  </section>

  <section class="section"><div class="wrap wide">
    <div class="head-row">
      <h2 class="h2 rv">Seven kinds of work.</h2>
      <p class="lede rv" style="--d:.08s">Done the same way every time: a shot list ahead of time, a fast-moving shoot, and delivery on the day I said I would.</p>
    </div>
    <div class="cats">
      ${CATEGORIES.map((c,i)=>`<a class="cat rv" style="--d:${(i%5)*.06}s" href="/work?f=${c.key}">
        ${pic(c.cover,{alt:"",sizes:i===0?(photo(c.cover).r>1?"(max-width:1200px) 100vw, 65vw":"(max-width:1200px) 100vw, 40vw")
        :(photo(c.cover).r>1?"(max-width:700px) 80vw, (max-width:1200px) 55vw, 36vw":"(max-width:700px) 50vw, (max-width:1200px) 34vw, 22vw")})}
        <span class="meta"><span><h3>${esc(c.name)}</h3><p>${esc(c.blurb)}</p></span></span>
      </a>`).join("")}
    </div>
  </div></section>

  <section class="section pt0"><div class="wrap wide">
    <div class="head-row">
      <h2 class="h2 rv">Recent frames.</h2>
      <a class="link rv" href="/work">Full portfolio ${ICON.go}</a>
    </div>
    ${tileGrid(HOME.featured)}
  </div></section>

  <section class="feature">
    <div class="feature-photo">
      ${pic(HOME.ratesPhoto,{sizes:"(max-width:900px) 100vw, 50vw",cls:"px",alt:"",xl:true})}
      <div class="over"><span class="label">Short shoots</span><span class="mega">${fromPrice(minOf(r.short.items))}</span></div>
    </div>
    <div class="feature-body glow">
      <div class="gridlines" aria-hidden="true"></div>
      <h2 class="h2 rv">Clear prices, before you book.</h2>
      <p class="lede rv">Every price includes editing and delivery by download link. Prices hold for the ${esc(r.updated)} season.</p>
      <div class="pricelist rv">
        <a href="/rates?s=short"><span><strong>Short shoots</strong><small>Portraits, headshots, prom</small></span><span class="mega">${fromPrice(minOf(r.short.items))}</span><span class="go">${ICON.go}</span></a>
        <a href="/rates?s=day"><span><strong>Full day rates</strong><small>${parseInt(r.day.items[0].hours)} to ${esc(r.day.items[r.day.items.length-1].hours)} of coverage</small></span><span class="mega">${fromPrice(minOf(r.day.items))}</span><span class="go">${ICON.go}</span></a>
      </div>
      <div class="rv"><a class="btn ghost" href="/rates">See all rates ${ARR}</a></div>
    </div>
  </section>

  <section class="section"><div class="wrap">
    <div class="head-row"><h2 class="h2 rv">How a booking works.</h2></div>
    <ol class="steps-row" style="list-style:none;margin:0;padding:0">
      ${CONFIG.howItWorks.map(([t,d],i)=>`<li class="step rv" style="--d:${i*.08}s">
        <span class="mega" aria-hidden="true">${pad2(i+1)}</span><h3 class="h3">${esc(t)}</h3><p>${esc(d)}</p></li>`).join("")}
    </ol>
  </div></section>

  <section class="section pt0"><div class="wrap">
    <div class="head-row">
      <h2 class="h2 anyb rv">Follow along.</h2>
      <a class="link rv" href="/socials">All socials ${ICON.go}</a>
    </div>
    ${socialCards()}
  </div></section>
  ${ctaBlock()}`;
};

V.work = (q) => {
  const cat = CATEGORIES.find(c=>c.key===q.f);
  S.filter = cat ? cat.key : "all";
  /* Categories are chosen from the menu; this button opens it */
  const folio = `<p class="rv" style="--d:.12s;margin:26px 0 0"><a class="btn ghost" href="${esc(CONFIG.portfolioUrl)}" target="_blank" rel="noopener">Infint Portfolio ${ARR}</a></p>`;
  const pick = folio+`<p class="rv" style="--d:.14s;margin:22px 0 0"><button type="button" class="link" data-open-menu>${cat?"Other categories":"Choose a category"} ${ICON.go}</button></p>`;
  return `
  ${cat ? pageHead(esc(cat.name)+".",cat.blurb,pick)
        : pageHead("The work.","Events, portraits, proms, match days, fashion and the small details in between. All from real shoots.",pick)}
  <section class="work-grid pt0"><div class="wrap wide" id="work-grid">${workGrid(S.filter)}</div></section>
  ${ctaBlock()}`;
};
function workGrid(f){
  return tileGrid(f==="all" ? mixed() : PHOTOS.filter(p=>p.cat===f).map(p=>p.id),{eager:6});
}

V.rates = () => {
  const r=CONFIG.rates;
  const travel=r.addons.find(a=>/travel/i.test(a.name));
  const price = n => `<span class="cur">${esc(r.currency)}</span>${num(n)}`;
  return `
  ${pageHead(`Rates for ${esc(r.updated)}.`,"Everything below includes editing and delivery by download link. Prices hold for the "+r.updated+" season.")}

  <section class="section pt0" id="grads"><div class="wrap">
    <div class="head-row">
      <div class="rv"><h2 class="h2">${esc(r.grads.title)}</h2><p class="mega startp">${fromPrice(minOf(r.grads.items))}</p></div>
      <p class="lede rv" style="--d:.08s">${esc(r.grads.note)}</p>
    </div>
    <div class="pkgs">
      ${r.grads.items.map((p,i)=>`<div class="pkg rv ${p.feature?"featured":""}" style="--d:${i*.08}s">
        <div class="top"><span class="name">${esc(p.name)}</span>${p.feature?'<span class="badge">Most booked</span>':`<span class="label">${esc(p.dur)}</span>`}</div>
        <div class="mega">${price(p.price)}</div>
        <div class="sub">${p.feature?esc(p.dur)+", ":""}${esc(p.images)}</div>
        <ul>${p.includes.map(i=>`<li><span>${esc(i)}</span></li>`).join("")}</ul>
        <a class="btn ${p.feature?"magnetic":"ghost"}" href="/book?service=graduation&pkg=${encodeURIComponent(p.name)}">Book ${esc(p.name)} ${ARR}</a>
      </div>`).join("")}
    </div>
  </div></section>

  <section class="section pt0"><div class="wrap grid g2" style="align-items:start">
    <div class="panel rv" id="short">
      <h2>${esc(r.short.title)}</h2>
      <p class="mega startp">${fromPrice(minOf(r.short.items))}</p>
      <p class="lede">${esc(r.short.note)}</p>
      <div class="ratelist">${r.short.items.map(i=>`<div class="row"><span class="k">${esc(i.dur)}</span><span class="d">${esc(i.images)}</span><span class="mega">${money(i.price)}</span></div>`).join("")}</div>
      <div class="form-actions"><a class="btn ghost" href="/book?service=portrait">Book a short shoot ${ARR}</a></div>
    </div>
    <div class="panel rv" id="day" style="--d:.08s">
      <h2>${esc(r.day.title)}</h2>
      <p class="mega startp">${fromPrice(minOf(r.day.items))}</p>
      <p class="lede">${esc(r.day.note)}</p>
      <div class="ratelist">${r.day.items.map(i=>`<div class="row one"><span class="k">${esc(i.hours)}</span><span class="mega">${money(i.price)}</span></div>`).join("")}
        <div class="row"><span class="k">Each additional hour</span><span class="d">Maximum ${r.day.overtimeMax} hours on any single day</span><span class="mega">${money(r.day.overtime)}</span></div></div>
      <div class="form-actions"><a class="btn ghost" href="/book?service=event">Book a day ${ARR}</a></div>
    </div>
  </div></section>

  <section class="section pt0" id="addons"><div class="wrap">
    <div class="head-row"><h2 class="h2 rv">Add-ons.</h2></div>
    <div class="addons">
      ${r.addons.map((a,i)=>`<div class="addon rv" style="--d:${(i%3)*.06}s">
        <span><strong>${esc(a.name)}</strong><p>${esc(a.note)}</p></span>
        <span class="pr"><span class="mega">${money(a.price)}</span><small>${esc(a.unit)}</small></span>
      </div>`).join("")}
    </div>
  </div></section>

  <section class="section pt0" id="estimate"><div class="wrap">
    <div class="estimator glow rv">
      <div class="gridlines" aria-hidden="true"></div>
      <div>
        <h2>Estimate a day rate.</h2>
        <p class="lede" style="margin-top:14px;font-size:1rem">Rough working figure for events, weddings and corporate days. The written quote is what counts.</p>
        <div class="fields">
          <div class="field" style="margin:0"><label for="q-hours">Hours of coverage</label>
            <select class="input" id="q-hours">${r.day.items.map(i=>`<option value="${i.price}">${esc(i.hours)}</option>`).join("")}</select></div>
          <div class="grid g2">
            <div class="field" style="margin:0"><label for="q-km">Travel (km, one way)</label>
              <input class="input" id="q-km" type="number" min="0" inputmode="numeric" value="0"></div>
            <div class="field" style="margin:0"><label for="q-2nd">Second shooter</label>
              <select class="input" id="q-2nd"><option value="0">No</option><option value="${r.addons[0].price}">Yes</option></select></div>
          </div>
        </div>
      </div>
      <div class="out" aria-live="polite">
        <span class="label">Working estimate</span>
        <span class="mega" id="q-out"></span>
        <p class="hint">Travel is free within 15 km of Braamfontein, then ${money(travel?travel.price:0)} per kilometre.</p>
        <a class="btn magnetic" style="margin-top:20px" href="/book?service=event">Book this day ${ARR}</a>
      </div>
    </div>
  </div></section>
  ${ctaBlock()}`;
};

const BOOK_STEPS = ["The shoot","Your details","Review and send"];
/* Start times every 15 minutes, 05:00 to 23:00, in the same "HH:MM" form the time box used to send */
/* Package field: a list of the graduation packages with the price under it, or free text for other shoots */
const gradPkg = name => CONFIG.rates.grads.items.find(p=>p.name===name);
const pkgPrice = p => p ? `${money(p.price)} for ${p.dur}, ${p.images}.` : "";
function pkgField(b){
  const label=`<label for="b-pkg">Package (if you know it)</label>`;
  if(b.service!=="graduation") return `${label}
            <input class="input" id="b-pkg" name="pkg" placeholder="e.g. The Signature" value="${esc(b.pkg||"")}">`;
  const cur=gradPkg(b.pkg);
  return `${label}
            <select class="input" id="b-pkg" name="pkg" aria-describedby="b-pkg-price"><option value="">Not sure yet</option>${CONFIG.rates.grads.items.map(p=>`<option value="${esc(p.name)}" ${cur===p?"selected":""}>${esc(p.name)}</option>`).join("")}</select>
            <p class="hint" id="b-pkg-price" ${cur?"":"hidden"}>${esc(pkgPrice(cur))}</p>`;
}
function wirePkg(){
  const s=$("#b-pkg"); if(s.tagName!=="SELECT") return;
  s.addEventListener("change",()=>{const p=gradPkg(s.value), h=$("#b-pkg-price"); h.textContent=pkgPrice(p); h.hidden=!p; S.booking.pkg=s.value;});
}
const START_TIMES =Array.from({length:73},(_,i)=>{const m=300+i*15;return String(m/60|0).padStart(2,"0")+":"+String(m%60).padStart(2,"0");});
V.book = (q,o={}) => {
  const b=S.booking;
  /* A link like /book?service=event picks the shoot type on arrival; later step changes keep what the visitor chose. */
  if(!o.keepScroll && q.service){ if(b.service!==q.service){b.service=q.service;b.step=1;} if(q.pkg)b.pkg=q.pkg; }
  const step=b.step||1;
  const opts=(list,cur)=>list.map(h=>`<option ${cur===h?"selected":""}>${h}</option>`).join("");
  const svc=CONFIG.services.find(s=>s.slug===b.service);
  return `
  <section class="split-page">
    <div class="split-photo">
      ${pic(PAGE_PHOTOS.book[step-1]||PAGE_PHOTOS.book[0],{sizes:"(max-width:960px) 100vw, 45vw",eager:true,high:true,alt:""})}
      <div class="over" aria-hidden="true">
        <span class="mega">${pad2(step)}<small>/03</small></span>
        <div class="h3">${esc(BOOK_STEPS[step-1])}</div>
      </div>
    </div>
    <div class="split-body glow"><div class="gridlines" aria-hidden="true"></div><div class="inner">
      <h1>Book a shoot.</h1>
      <p class="lede">This is a booking request, not a confirmed booking. I check my diary and either approve or decline it based on availability, and I reply promptly. No payment here.</p>
      <div class="stepper" id="stepper">
        ${BOOK_STEPS.map((t,i)=>`<div class="${step===i+1?"on":step>i+1?"done":""}"><b>${pad2(i+1)}</b>${esc(t)}</div>`).join("")}
      </div>
      <form id="bookform" novalidate>
      <div data-step="1" style="${step===1?"":"display:none"}">
        <div class="field"><label for="b-service">What are we shooting <span class="req">*</span></label>
          <select class="input" id="b-service" name="service" required aria-describedby="b-service-blurb e-service">
            <option value="" disabled ${svc?"":"selected"}>Choose the type of shoot</option>
            ${CONFIG.services.map(s=>`<option value="${s.slug}" ${svc===s?"selected":""}>${esc(s.name)}</option>`).join("")}</select>
          <p class="hint" id="b-service-blurb" ${svc?"":"hidden"}>${svc?esc(svc.blurb):""}</p>
          <div class="err" id="e-service">Choose the type of shoot.</div></div>
        <div class="grid g2">
          <div class="field"><label for="b-date">Date <span class="req">*</span></label>
            <input class="input" id="b-date" type="date" name="date" min="${new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10)}" value="${esc(b.date||"")}"><div class="err" id="e-date">Pick a date from today onwards.</div></div>
          <div class="field"><label for="b-time">Start time</label>
            <select class="input" id="b-time" name="time"><option value="">Not sure yet</option>${START_TIMES.map(t=>`<option ${b.time===t?"selected":""}>${t}</option>`).join("")}</select></div>
        </div>
        <div class="grid g2">
          <div class="field"><label for="b-hours">Hours of coverage</label>
            <select class="input" id="b-hours" name="hours">${opts(["Under 1 hour","1 to 2 hours","3 hours","4 hours","5 hours","6 hours","7 hours","8 hours","More than 8 hours","Not sure yet"],b.hours)}</select></div>
          <div class="field" id="f-pkg">${pkgField(b)}</div>
        </div>
        <div class="field"><label for="b-location">Location or venue <span class="req">*</span></label>
          <input class="input" id="b-location" name="location" placeholder="Campus, venue name, suburb" value="${esc(b.location||"")}">
          <div class="err" id="e-location">Where are we shooting?</div></div>
        <div class="field"><label for="b-notes">Anything I should know</label>
          <textarea class="input" id="b-notes" name="notes" placeholder="Shot list, family members joining, timings, references, budget">${esc(b.notes||"")}</textarea></div>
        <div class="form-actions"><button type="button" class="btn magnetic" data-go="2">Continue ${ARR}</button></div>
      </div>

      <div data-step="2" style="${step===2?"":"display:none"}">
        <div class="grid g2">
          <div class="field"><label for="b-name">Full name <span class="req">*</span></label>
            <input class="input" id="b-name" name="name" autocomplete="name" value="${esc(b.name||"")}"><div class="err" id="e-name">I need a name for the agreement.</div></div>
          <div class="field"><label for="b-phone">Mobile number <span class="req">*</span></label>
            <input class="input" id="b-phone" name="phone" type="tel" autocomplete="tel" placeholder="+27" value="${esc(b.phone||"")}"><div class="err" id="e-phone">A reachable number, please, at least 9 digits.</div></div>
        </div>
        <div class="grid g2">
          <div class="field"><label for="b-email">Email <span class="req">*</span></label>
            <input class="input" id="b-email" name="email" type="email" autocomplete="email" value="${esc(b.email||"")}"><div class="err" id="e-email">Check the email address.</div></div>
          <div class="field"><label for="b-handle">Instagram or TikTok handle</label>
            <input class="input" id="b-handle" name="handle" placeholder="@" value="${esc(b.handle||"")}"></div>
        </div>
        <div class="grid g2">
          <div class="field"><label for="b-billing">Billing name for the invoice</label>
            <input class="input" id="b-billing" name="billing" placeholder="Person or company" value="${esc(b.billing||"")}">
            <p class="hint">Only needed if the invoice goes to someone other than you.</p></div>
          <div class="field"><label for="b-source">How did you hear about Infint</label>
            <select class="input" id="b-source" name="source">${opts(["Instagram","TikTok","A friend","Saw you at a shoot","Google","Other"],b.source)}</select></div>
        </div>
        <div class="hp" aria-hidden="true"><label>Leave this empty<input name="company" tabindex="-1" autocomplete="off"></label></div>
        <div class="notice">Your details are used to prepare a quote and, if you go ahead, a booking agreement. They are not shared with anyone else.</div>
        <div class="form-actions"><button type="button" class="btn ghost" data-go="1">Back</button>
          <button type="button" class="btn magnetic" data-go="3">Review ${ARR}</button></div>
      </div>

      <div data-step="3" style="${step===3?"":"display:none"}">
        <div id="review"></div>
        <div class="notice" style="margin:24px 0 0">This is a request. Your date is only booked once I approve it. I get your details by email, check my availability and reply promptly to approve or decline.</div>
        <div class="notice" style="margin:12px 0 0">${esc(CONFIG.booking.terms)}</div>
        <div class="form-actions"><button type="button" class="btn ghost" data-go="2">Back</button>
          <button type="submit" class="btn magnetic" id="sendbtn">Send booking request ${ARR}</button>
          <a class="btn ghost" id="wabtn" target="_blank" rel="noopener" href="${waLink("Hi Tshedza, I'd like to book a shoot.")}">Send on WhatsApp instead</a>
          <a class="btn ghost" id="mailbtn" href="mailto:${esc(CONFIG.contact.bookings)}">Send by email instead</a></div>
      </div>
      </form>
      <div id="booked" style="display:none"></div>
    </div></div>
  </section>`;
};

V.contact = () => {
  const c=CONFIG.contact, so=CONFIG.social;
  const row=(icon,k,v,href,newTab)=>`<a href="${esc(href)}" ${newTab?'target="_blank" rel="noopener"':""}><span class="k">${ICON[icon]}${esc(k)}</span><span class="v">${esc(v)}</span><span class="go" aria-hidden="true">${ICON.out}</span></a>`;
  return `
  <section class="split-page">
    <div class="split-photo">
      ${pic(PAGE_PHOTOS.contact,{sizes:"(max-width:960px) 100vw, 45vw",eager:true,high:true,alt:""})}
      <div class="over" aria-hidden="true"><span class="mega">Say hi.</span></div>
    </div>
    <div class="split-body glow"><div class="gridlines" aria-hidden="true"></div><div class="inner">
      <h1>Get in touch.</h1>
      <p class="lede">Message, call or email. For a booking, the booking form gets you a quote fastest because it has everything I need.</p>
      <div class="contact-list">
        ${row("whatsapp","WhatsApp",c.phone,waLink("Hi Tshedza,"),1)}
        ${row("phone","Phone",c.phone,"tel:"+c.phone.replace(/\s/g,""))}
        ${row("mail","Email",c.email,"mailto:"+c.email)}
        ${row("mail","Direct email",c.direct,"mailto:"+c.direct)}
        ${row("instagram","Instagram","@infint_co",so.instagram,1)}
        ${row("tiktok","TikTok","@infint_co",so.tiktok,1)}
        ${row("youtube","YouTube","@tshedza_tt",so.youtube,1)}
        ${row("link","Everything else","linktr.ee/tshedzatt",so.linktree,1)}
        <div class="static"><span class="k">${ICON.pin}Based in</span><span class="v">${esc(CONFIG.brand.city)}, shooting Gauteng and beyond</span><span></span></div>
      </div>
      <div class="form-actions">
        <a class="btn magnetic" href="/book">Booking enquiry ${ARR}</a>
        <a class="btn ghost" href="${waLink("Hi Tshedza,")}" target="_blank" rel="noopener">WhatsApp</a>
      </div>
      <div class="form-card">
        <h2>Send a message.</h2>
        <form id="contactform">
          <div class="grid g2">
            <div class="field"><label for="cf-name">Name <span class="req">*</span></label><input class="input" id="cf-name" name="name" autocomplete="name" required></div>
            <div class="field"><label for="cf-contact">Email or number <span class="req">*</span></label><input class="input" id="cf-contact" name="contact" required></div>
          </div>
          <div class="field"><label for="cf-message">Message <span class="req">*</span></label><textarea class="input" id="cf-message" name="message" required></textarea></div>
          <div class="hp" aria-hidden="true"><label>Leave this empty<input name="company" tabindex="-1" autocomplete="off"></label></div>
          <div class="form-actions">
            <button class="btn magnetic" type="submit">Send message ${ARR}</button>
            <a class="btn ghost" id="cf-mailto" href="mailto:${esc(c.email)}">Open in email instead</a>
          </div>
        </form>
        <p class="hint" id="cf-note" style="margin-top:14px"></p>
      </div>
    </div></div>
  </section>`;
};

V.about = () => `
  ${pageHead(`Behind the camera.`,"")}
  <section class="section pt0"><div class="wrap">
    <div class="about-block rv">
      <div class="about-copy">
        <div class="who"><img src="assets/brand/infint-wordmark-ink-transparent.png" width="867" height="165" alt="Infint"></div>
        <p>${esc(CONFIG.brand.intro)}</p>
        <p>Infint is run by ${esc(CONFIG.brand.owner)} out of ${esc(CONFIG.brand.city)}. What started with graduation shoots grew into events, sport, fashion and brand work, same approach every time: show up prepared, move at a good pace, and get the photos back before the day is old news.</p>
        <div class="tagcloud">${CONFIG.aboutTags.map(t=>`<span class="tag">${esc(t)}</span>`).join("")}</div>
      </div>
      <div class="about-photo"><img src="assets/photos/about-tshedza.jpg?v=2" width="1200" height="1500" alt="Tshedza Tshiololi, Infint" loading="lazy"></div>
    </div>
  </div></section>

  <section class="section pt0"><div class="wrap">
    <div class="about-me">
      <h2 class="h2 rv">People first.</h2>
      <div class="rv" style="--d:.08s">${CONFIG.aboutMe.map(p=>`<p>${esc(p)}</p>`).join("")}</div>
    </div>
  </div></section>

  <section class="section pt0"><div class="wrap">
    <div class="head-row"><h2 class="h2 rv">Before your shoot.</h2></div>
    <div class="prep">
      ${CONFIG.prep.map((p,i)=>`<div class="rv" style="--d:${i*.07}s"><h3 class="h3">${esc(p.t)}</h3><p>${esc(p.d)}</p></div>`).join("")}
    </div>
  </div></section>

  <section class="section pt0"><div class="wrap">
    <div class="faq-wrap">
      <div class="side"><h2 class="h2 rv">Questions<span class="amber">.</span></h2>
        <p class="lede rv">Anything not covered here, ask on <a class="link" href="${waLink("Hi Tshedza, I have a question.")}" target="_blank" rel="noopener">WhatsApp</a> or by <a class="link" href="mailto:${esc(CONFIG.contact.email)}">email</a>.</p></div>
      <div id="faq">
        ${CONFIG.faq.map((f,i)=>`<div class="acc"><button type="button" aria-expanded="false" aria-controls="faq-${i}" id="faq-b-${i}">${esc(f.q)}<span class="pm" aria-hidden="true"></span></button>
          <div class="body" id="faq-${i}" role="region" aria-labelledby="faq-b-${i}"><div><p>${esc(f.a)}</p></div></div></div>`).join("")}
      </div>
    </div>
  </div></section>
  ${ctaBlock()}`;

V.socials = () => `
  ${pageHead(`Follow the work.`,"Find Infint on Instagram and TikTok, and Tshedza on YouTube.")}
  <section class="section pt0"><div class="wrap">
    ${socialCards()}
    <div class="linkrow rv"><p><strong>Everything in one place.</strong> All of the links above, plus anything new, on Linktree.</p>
      <a class="btn ghost" href="${esc(CONFIG.social.linktree)}" target="_blank" rel="noopener">linktr.ee/tshedzatt ${ARR}</a></div>
  </div></section>
  ${ctaBlock()}`;

/* Router */
/* Graduation page: packages come from CONFIG.rates.grads, so a price change in content.js shows here and on /rates */
const GRAD_REEL = ["grad-01","portrait-31","grad-05","grad-02","grad-06","portrait-06","grad-03","grad-08","grad-07","portrait-27","grad-04","grad-09","portrait-01","grad-10","detail-23","grad-11"];
/* The wall shows every graduation photo: the reel ones first, then the rest in the order they were added */
/* Fixed shuffle (the same on every visit), so photos from one shoot are spread through the wall instead of sitting together */
const GRAD_PHOTOS = (()=>{const a=[...new Set([...GRAD_REEL, ...Array.from({length:89},(_,i)=>"grad-"+(i+12))])]; let s=20261122; const rnd=()=>{s=(s+0x6D2B79F5)|0; let t=Math.imul(s^(s>>>15),1|s); t=(t+Math.imul(t^(t>>>7),61|t))^t; return ((t^(t>>>14))>>>0)/4294967296;}; for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1)); [a[i],a[j]]=[a[j],a[i]];} return a;})();
/* Photos with two or more people (or a parent on their own) are left out: those people did not agree to be on the site. The files stay in assets, they just are not shown. */
const GRAD_HIDE = new Set(["grad-07","grad-14","grad-19","grad-32","grad-57","grad-58","grad-59","grad-60","grad-61","grad-62","grad-64","grad-65","grad-66","grad-67","grad-68","grad-69","grad-70","grad-71","grad-72","grad-73","grad-74","grad-76","grad-77","grad-78","grad-79","grad-84","grad-89","grad-90","grad-92","grad-94","grad-96"]);
const gradOK = id => !GRAD_HIDE.has(id);
const GRAD_NAMES = ["Aphiwe","Thinasonke","Thulisile","Mihle","Sivuyisiwe","Tetelo","Vhuthu","Asange","Siphesihle","Nosisa","Thembani","Tshedza"];
/* The graduation page. With home=true it is also the home page while graduation season is on (see activeSeason), with the other kinds of work added at the bottom. */
const gradPage = (home=false) => {
  const r=CONFIG.rates, g=r.grads;
  const price = n => `<span class="cur">${esc(r.currency)}</span>${num(n)}`;
  const addon = re => r.addons.find(a=>re.test(a.name));
  const rush=addon(/rush/i), extra=addon(/extra/i), travel=addon(/travel/i);
  const steps=[
    ["Pick a package","Choose the one that fits your day and send the booking form with your date and campus."],
    ["Secure the date","A 50% booking fee holds your slot. The balance is due on or before the shoot day."],
    ["Shoot day","Meet me on campus or at a location of your choice. I direct the poses, you bring the gown."],
    ["Get your photos","Your edited photos arrive by download link within five working days."]
  ];
  return `
  <section class="page-head grad-hero"><div class="wrap">
    <h1 class="display rv">Graduation shoots.</h1>
    <p class="lede rv" style="--d:.08s">Book yours now!</p>
    <a class="btn ghost rv" style="--d:.16s" href="${home?"/":"/graduation"}?s=packages">See packages and prices ${ARR}</a>
  </div></section>
  <section class="grad-reel" aria-label="Graduation photos">
    ${[0,1,2].map(row=>{
      const ids=(row===1?[...GRAD_REEL].reverse():row===2?[...GRAD_REEL.slice(5),...GRAD_REEL.slice(0,5)]:GRAD_REEL).filter(photo).filter(gradOK);
      const set=hidden=>`<div class="reel-set"${hidden?' aria-hidden="true"':""}>${ids.map(id=>`<div class="reel-item" style="aspect-ratio:${photo(id).r}">${pic(id,{sizes:"40vw",alt:hidden?"":undefined})}</div>`).join("")}</div>`;
      return `<div class="reel-row ${row===1?"rev":""} r${row}"><div class="reel-track">${set(false)}${set(true)}</div></div>`;}).join("")}
  </section>
  <section class="section" id="wall"><div class="wrap">
    <div class="head-row"><h2 class="h2 rv">Recent graduates.</h2><p class="lede rv" style="--d:.08s">Tap any photo to see it larger.</p></div>
    ${tileGrid(GRAD_PHOTOS.filter(gradOK),{eager:4})}
  </div></section>

  <section class="section pt0" id="packages"><div class="wrap">
    <div class="head-row">
      <div class="rv"><h2 class="h2">${esc(g.title)}</h2><p class="mega startp">${fromPrice(minOf(g.items))}</p></div>
      <p class="lede rv" style="--d:.08s">${esc(g.note)}</p>
    </div>
    <div class="pkgs">
      ${g.items.map((p,i)=>`<div class="pkg rv ${p.feature?"featured":""}" style="--d:${i*.08}s">
        <div class="top"><span class="name">${esc(p.name)}</span>${p.feature?'<span class="badge">Most booked</span>':`<span class="label">${esc(p.dur)}</span>`}</div>
        <div class="mega">${price(p.price)}</div>
        <div class="sub">${p.feature?esc(p.dur)+", ":""}${esc(p.images)}</div>
        <ul>${p.includes.map(i=>`<li><span>${esc(i)}</span></li>`).join("")}</ul>
        <a class="btn ${p.feature?"magnetic":"ghost"}" href="/book?service=graduation&pkg=${encodeURIComponent(p.name)}">Book ${esc(p.name)} ${ARR}</a>
      </div>`).join("")}
    </div>
  </div></section>

  <section class="section pt0" id="how"><div class="wrap">
    <div class="head-row"><h2 class="h2 rv">How it works.</h2></div>
    <div class="addons">
      ${steps.map((s,i)=>`<div class="addon rv" style="--d:${(i%2)*.06}s">
        <span><strong>${i+1}. ${esc(s[0])}</strong><p>${esc(s[1])}</p></span>
      </div>`).join("")}
    </div>
  </div></section>

  <section class="section pt0" id="know"><div class="wrap">
    <div class="head-row"><h2 class="h2 rv">Good to know.</h2></div>
    <div class="addons">
      <div class="addon rv"><span><strong>Book early</strong><p>Graduation weeks fill up. Book two to three weeks ahead to get the slot you want.</p></span></div>
      <div class="addon rv" style="--d:.06s"><span><strong>Changing the date</strong><p>Booking fees are non-refundable but transferable once, up to 14 days before the shoot.</p></span></div>
      ${rush?`<div class="addon rv"><span><strong>${esc(rush.name)}</strong><p>${esc(rush.note)}</p></span><span class="pr"><span class="mega">${money(rush.price)}</span><small>${esc(rush.unit)}</small></span></div>`:""}
      ${extra?`<div class="addon rv" style="--d:.06s"><span><strong>${esc(extra.name)}</strong><p>${esc(extra.note)}</p></span><span class="pr"><span class="mega">${money(extra.price)}</span><small>${esc(extra.unit)}</small></span></div>`:""}
      ${travel?`<div class="addon rv"><span><strong>${esc(travel.name)}</strong><p>${esc(travel.note)}</p></span><span class="pr"><span class="mega">${money(travel.price)}</span><small>${esc(travel.unit)}</small></span></div>`:""}
    </div>
  </div></section>

  <section class="section pt0" id="photos"><div class="wrap">
    <div class="head-row"><h2 class="h2 rv">Honourable mentions.</h2><p class="lede rv" style="--d:.08s">Some of my favourite graduation shoots.</p></div>
    <ul class="grad-names">${GRAD_NAMES.map((n,i)=>`<li class="rv" style="--d:${(i%6)*.05}s">${esc(n)}</li>`).join("")}</ul>
  </div></section>

  ${ctaBlock()}
  ${home?`<section class="section pt0"><div class="wrap wide">
    <div class="head-row"><h2 class="h2 rv">Everything else I shoot.</h2>
      <p class="lede rv" style="--d:.08s">Portraits, events, sport, fashion and more.</p></div>
    <div class="cats">
      ${CATEGORIES.map((c,i)=>`<a class="cat rv" style="--d:${(i%5)*.06}s" href="/work?f=${c.key}">
        ${pic(c.cover,{alt:"",sizes:"(max-width:700px) 50vw, (max-width:1200px) 34vw, 22vw"})}
        <span class="meta"><span><h3>${esc(c.name)}</h3><p>${esc(c.blurb)}</p></span></span>
      </a>`).join("")}
    </div></div></section>`:""}`;
};
V.graduation = () => gradPage(false);


/* Seasonal promotion: a window on top of the home page while a season is on. The X closes it. The Book button goes to the booking form. A click anywhere else in the window (or its photos) goes to the graduation page. A click outside it, or Esc, closes it. Once closed it stays closed for the rest of the visit. */
function showSeasonPromo(){
  const s=activeSeason(); if(!s||s.key!=="graduation") return;
  const KEY="promo-closed-"+s.key;
  try{ if(sessionStorage.getItem(KEY)) return; }catch(e){}
  if($("#promo-modal")) return;
  const g=CONFIG.rates.grads;
  const grid=["grad-01","grad-06","grad-03","grad-26","grad-42","grad-86","grad-02","grad-10","grad-11","grad-25","grad-98","grad-44"].filter(photo).filter(gradOK);
  const pool=[...grid,...GRAD_PHOTOS.filter(photo).filter(gradOK).filter(id=>!grid.includes(id))].slice(0,45); const cols=[0,1,2].map(k=>pool.filter((_,i)=>i%3===k));
  const strip=GRAD_PHOTOS.filter(photo).filter(gradOK).filter(id=>!grid.includes(id)).slice(0,24);
  const ticker=["Book yours now","Edited photos in five working days",`From ${money(minOf(g.items))}`,"On campus or where you choose"];
  const tk=ticker.map(t=>`<span>${esc(t)}</span>`).join("");
  const steps=["Pick a package","Pay the 50% booking fee","Shoot day","Photos in five working days"];
  const wrap=document.createElement("div");
  wrap.id="promo-modal"; wrap.className="promo-modal"; wrap.setAttribute("role","dialog"); wrap.setAttribute("aria-modal","true"); wrap.setAttribute("aria-label",s.label);
  wrap.innerHTML=`<div class="pm-panel">
    <button type="button" class="pm-x" aria-label="Close">${'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>'}</button>
    <div class="pm-body">
      <div class="pm-text">
        <span class="pm-tag">${esc(s.label)}</span>
        <h2>Book your graduation shoot.</h2>
        <p>Book yours now! Edited photos in five working days, on campus or wherever you choose.</p>
        <div class="pm-price"><span class="label">Packages from</span><span class="mega">${money(minOf(g.items))}</span></div>
        <div class="actions">
          <a class="btn magnetic" data-book href="/book?service=graduation">Book my shoot ${ARR}</a>
          <a class="btn ghost" href="/graduation">See all the photos</a>
        </div>
      </div>
      <div class="pm-cols" aria-hidden="true">${cols.map((ids,ci)=>`<div class="pm-col${ci===1?" down":""}"><div class="pm-col-track">${[0,1].map(()=>`<div class="pm-col-set">${ids.map(id=>`<div class="pm-ph" style="aspect-ratio:${photo(id).r}">${pic(id,{sizes:"(max-width:760px) 30vw, 16vw",alt:""})}</div>`).join("")}</div>`).join("")}</div></div>`).join("")}</div>
    </div>
    <div class="pm-more">
      <h3>Pick your package</h3>
      <div class="pm-pkgs">${g.items.map(p=>`<div class="pm-pkg${p.feature?" feat":""}">
        ${p.feature?'<span class="pm-badge">Most booked</span>':""}
        <strong>${esc(p.name)}</strong>
        <span class="mega">${money(p.price)}</span>
        <span class="pm-sub">${esc(p.dur)}, ${esc(p.images)}</span>
      </div>`).join("")}</div>
      <h3>How it works</h3>
      <ol class="pm-steps">${steps.map(t=>`<li>${esc(t)}</li>`).join("")}</ol>
      <p class="pm-note">Book two to three weeks ahead. A 50% booking fee secures your date, and the balance is due on or before the shoot day.</p>
    </div>
    <div class="pm-strip" aria-hidden="true"><div class="reel-track">${[0,1].map(h=>`<div class="reel-set">${strip.map(id=>`<div class="reel-item" style="aspect-ratio:${photo(id).r}">${pic(id,{sizes:"110px",alt:""})}</div>`).join("")}</div>`).join("")}</div></div>
    <div class="pm-ticker" aria-hidden="true"><div class="pt-track">${tk}${tk}${tk}${tk}</div></div>
  </div>`;
  const prevFocus=document.activeElement;
  const close=()=>{
    try{ sessionStorage.setItem(KEY,"1"); }catch(e){}
    wrap.classList.add("out"); document.body.classList.remove("promo-open"); document.removeEventListener("keydown",onKey);
    setTimeout(()=>wrap.remove(),260);
    if(prevFocus&&prevFocus.focus) try{prevFocus.focus({preventScroll:true});}catch(e){}
  };
  const toGrad=()=>{ const a=document.createElement("a"); a.href="/graduation"; document.body.appendChild(a); a.click(); a.remove(); };
  const onKey=e=>{ if(e.key==="Escape") close(); };
  wrap.addEventListener("click",e=>{
    if(e.target.closest(".pm-x")||e.target===wrap){ close(); return; }
    if(e.target.closest("a[href]")){ close(); return; }   /* the link goes where it points */
    close(); toGrad();                                      /* anywhere else in the window */
  });
  setTimeout(()=>{ if(location.pathname!=="/"&&location.pathname!=="") return; document.addEventListener("keydown",onKey); document.body.appendChild(wrap); document.body.classList.add("promo-open"); const p=wrap.querySelector(".pm-panel"); if(p){ p.setAttribute("tabindex","-1"); p.style.outline="none"; p.focus({preventScroll:true}); } },700);
}

const TITLES = {work:"Work",rates:"Rates",graduation:"Graduation",book:"Book a shoot",contact:"Contact",about:"About",socials:"Socials"};
/* Old links (#/work?f=event) are swapped for the path (/work?f=event) without a reload */
function fromHash(){
  if(!location.hash.startsWith("#/")) return false;
  history.replaceState(null,"",location.hash.slice(1)); return true;
}
function parseRoute(){
  const parts=location.pathname.split("/").filter(Boolean);
  const q={}; new URLSearchParams(location.search).forEach((v,k)=>q[k]=v);
  return {route:parts[0]||"home",q};
}
function paint(opts={}){
  const {route,q}=parseRoute();
  const page = V[route] ? route : "home";
  /* An unknown path or a trailing slash shows the right page under its proper address */
  const path = page==="home" ? "/" : "/"+page;
  if(location.pathname!==path) history.replaceState(null,"",path+location.search);
  S.timers.forEach(t=>clearInterval(t)); S.timers=[];
  const app=$("#app");
  app.innerHTML=V[page](q,opts);
  const token=S.paintId=(S.paintId||0)+1;
  document.title = TITLES[page] ? TITLES[page]+" · Infint" : "Infint";
  $("#canon").href = "https://infint.co.za"+path+(page==="work"&&q.f?"?f="+encodeURIComponent(q.f):"");
  markNav(page);
  setMenu(false);
  if(opts.keepScroll){ const st=$("#stepper"); if(st) window.scrollTo(0,Math.max(0,st.getBoundingClientRect().top+scrollY-120)); }
  else if(q.s && document.getElementById(q.s)){
    /* Jump to a section (/rates?s=day). Checked again shortly after, in case the page transition moved the scroll. */
    const go=()=>{ if(token!==S.paintId) return; const el=document.getElementById(q.s); if(!el) return;
      const y=Math.max(0,Math.round(el.getBoundingClientRect().top+scrollY-90)); if(Math.abs(scrollY-y)>4) window.scrollTo(0,y); };
    go(); requestAnimationFrame(go); setTimeout(go,400);
  }
  else window.scrollTo(0,0);
  wireView(page,q);
  observeReveal();
  onScroll();
  preloadPhotos(token);
}
/* Fetch every photo on the page soon after it appears, a few at a time from the top, so nothing pops in while scrolling.
   Skipped when the visitor has Data Saver on. */
function preloadPhotos(token){
  if(navigator.connection&&navigator.connection.saveData) return;
  const go=()=>{
    if(token!==S.paintId) return;
    const left=$$("img[loading=lazy]");
    left.slice(0,8).forEach(i=>{i.loading="eager";});
    if(left.length>8) setTimeout(go,350);
  };
  document.readyState==="complete"?setTimeout(go,300):addEventListener("load",()=>setTimeout(go,300),{once:true});
}
/* A skipped transition (a second click before the first finishes) is harmless, so its promise rejections are ignored. */
function viewTransition(fn){ const vt=document.startViewTransition(fn); [vt.ready,vt.finished,vt.updateCallbackDone].forEach(p=>p&&p.catch(()=>{})); }
function render(opts={}){
  /* Route changes cross-fade with the View Transitions API where the browser has it. */
  if(S.booted && document.startViewTransition && !RM.matches){ viewTransition(()=>paint(opts)); }
  else { paint(opts); if(S.booted && !RM.matches){const app=$("#app");app.classList.remove("page-in");void app.offsetWidth;app.classList.add("page-in");} }
  S.booted=true;
}
/* Links to pages on this site change the page without a reload. New tabs, modified clicks, files and /api links are left alone. */
document.addEventListener("click",e=>{
  const a=e.target.closest&&e.target.closest("a[href]");
  if(!a||e.defaultPrevented||a.target||a.hasAttribute("download")||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey) return;
  const url=new URL(a.href,location.href);
  if(url.origin!==location.origin||url.pathname.startsWith("/api/")||/\.[a-z0-9]+$/i.test(url.pathname)) return;
  e.preventDefault();
  /* Picking the page you are already on just closes the menu */
  if(url.pathname+url.search===location.pathname+location.search){ setMenu(false); return; }
  history.pushState(null,"",url.pathname+url.search);
  render();
});
window.addEventListener("popstate",()=>render());
window.addEventListener("hashchange",()=>{ if(fromHash()) render(); });

/* Reveal on scroll. Items that enter together are staggered; classes are removed afterwards so hover transitions stay quick. */
let revealIO;
function observeReveal(){
  const els=$$(".rv,.step");
  if(!("IntersectionObserver" in window)){els.forEach(e=>e.classList.add("in"));return;}
  if(revealIO) revealIO.disconnect();
  revealIO=new IntersectionObserver(es=>{
    let n=0;
    es.filter(e=>e.isIntersecting).forEach(e=>{
      const el=e.target; revealIO.unobserve(el);
      if(el.classList.contains("tile")){ el.style.setProperty("--d",Math.min(n++,10)*.05+"s"); }
      el.classList.add("in");
      if(el.classList.contains("rv")) setTimeout(()=>{el.classList.remove("rv","in");el.style.removeProperty("--d");},1300+(parseFloat(getComputedStyle(el).getPropertyValue("--d"))||0)*1000);
    });
  },{threshold:.08,rootMargin:"0px 0px -6% 0px"});
  els.forEach(e=>revealIO.observe(e));
}

/* Touch screens have no hover: lift the photo that sits in the middle of the screen. */
let liftIO;
function observeLift(){
  if(FINE.matches || !("IntersectionObserver" in window)) return;
  if(liftIO) liftIO.disconnect();
  liftIO=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle("lift",e.isIntersecting)),{rootMargin:"-46% 0px -46% 0px"});
  $$(".tile").forEach(t=>liftIO.observe(t));
}

/* Header turns solid once you scroll; large photos drift slightly against the scroll on desktop. */
let ticking=false;
function onScroll(){
  $("#hdr").classList.toggle("solid",scrollY>30);
  if(RM.matches||!FINE.matches||innerWidth<900) return;
  const vh=innerHeight;
  $$(".px").forEach(img=>{
    const box=img.parentElement.getBoundingClientRect();
    if(box.bottom<0||box.top>vh) return;
    const p=((box.top+box.height/2)-vh/2)/(vh/2+box.height/2);
    img.style.transform=`translate3d(0,${(p*box.height*.06).toFixed(1)}px,0)`;
  });
}
addEventListener("scroll",()=>{ if(!ticking){ticking=true;requestAnimationFrame(()=>{onScroll();ticking=false;});} },{passive:true});

/* Magnetic buttons: the button leans toward the pointer by a few pixels. */
let magEl=null;
document.addEventListener("pointermove",e=>{
  if(!FINE.matches||RM.matches) return;
  const el=e.target.closest&&e.target.closest(".magnetic");
  if(magEl&&magEl!==el){magEl.style.setProperty("--mx","0px");magEl.style.setProperty("--my","0px");}
  magEl=el; if(!el) return;
  const r=el.getBoundingClientRect();
  const dx=(e.clientX-(r.left+r.width/2))/(r.width/2), dy=(e.clientY-(r.top+r.height/2))/(r.height/2);
  el.style.setProperty("--mx",(dx*6).toFixed(1)+"px"); el.style.setProperty("--my",(dy*4).toFixed(1)+"px");
},{passive:true});

function wireTiles(){
  layoutMasonry();
  const tiles=$$(".tile").sort((a,b)=>a.dataset.i-b.dataset.i);
  const list=tiles.map(t=>t.dataset.id);
  tiles.forEach(t=>{
    const open=()=>openLB(list,Number(t.dataset.i));
    t.addEventListener("click",open);
    t.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();open();}});
  });
  observeLift();
}
function wireView(page,q){
  wireTiles(page);
  if(page==="home"){ wireHero(); showSeasonPromo(); } else { const m=$("#promo-modal"); if(m){ m.remove(); document.body.classList.remove("promo-open"); } }
  $$("[data-open-menu]").forEach(b=>b.addEventListener("click",()=>setMenu(true)));
  if(page==="rates") wireEstimator();
  if(page==="book") wireBooking();
  if(page==="contact") wireContactForm();
  if(page==="about") wireFaq();
}

/* Home hero slideshow */
function wireHero(){
  const slides=$$("#hero-photo .slide"), dots=$$(".hero-dots button");
  if(slides.length<2) return;
  let i=0;
  const load=s=>{const img=s.querySelector("img"), src=s.querySelector("source");
    if(src&&src.dataset.srcset){src.srcset=src.dataset.srcset;delete src.dataset.srcset;}
    if(img.dataset.src){img.srcset=img.dataset.srcset;img.src=img.dataset.src;delete img.dataset.src;delete img.dataset.srcset;}};
  const show=n=>{
    i=(n+slides.length)%slides.length;
    load(slides[i]); load(slides[(i+1)%slides.length]);
    slides.forEach((s,k)=>s.classList.toggle("on",k===i));
    dots.forEach((d,k)=>{d.classList.remove("on");if(k===i){void d.offsetWidth;d.classList.add("on");}});
    $("#hero-word").innerHTML=`<span>${esc(slides[i].dataset.word)}</span>`;
    $("#hero-count").innerHTML=`<b>${pad2(i+1)}</b> / ${pad2(slides.length)}`;
  };
  const start=()=>{S.timers.forEach(t=>clearInterval(t));S.timers=[setInterval(()=>{if(!document.hidden)show(i+1);},6500)];};
  dots.forEach((d,k)=>d.addEventListener("click",()=>{show(k);start();}));
  /* The next photo downloads after the page has finished loading, so it does not slow the first one */
  const later=()=>setTimeout(()=>load(slides[1]),1500);
  document.readyState==="complete"?later():addEventListener("load",later,{once:true});
  if(!RM.matches) start();
}

/* Lightbox */
function openLB(list,i){
  S.lb={list,i,from:document.activeElement};
  const lb=$("#lb"); lb.hidden=false; document.body.style.overflow="hidden";
  requestAnimationFrame(()=>lb.classList.add("open"));
  paintLB(); $("#lb-close").focus();
}
function paintLB(){
  const {list,i}=S.lb, id=list[i]; if(!id)return;
  const img=$("#lb-img"); img.classList.remove("ready");
  img.onload=()=>img.classList.add("ready");
  img.src=webpPath(id,2000); img.alt=(photo(id)||{}).alt||"Infint photograph";
  if(img.complete) img.classList.add("ready");
  $("#lb-title").textContent=catName((photo(id)||{}).cat);
  [list[(i+1)%list.length],list[(i-1+list.length)%list.length]].forEach(n=>{const p=new Image();p.src=webpPath(n,2000);});
}
function closeLB(){
  const lb=$("#lb"); lb.classList.remove("open"); document.body.style.overflow="";
  setTimeout(()=>{if(!lb.classList.contains("open"))lb.hidden=true;},300);
  if(S.lb.from&&S.lb.from.focus) S.lb.from.focus({preventScroll:true});
}
function stepLB(d){const n=S.lb.list.length;if(!n)return;S.lb.i=(S.lb.i+d+n)%n;paintLB();}

/* Rates estimator */
function wireEstimator(){
  const out=$("#q-out"), hrs=$("#q-hours"), km=$("#q-km"), sh=$("#q-2nd");
  const travel=CONFIG.rates.addons.find(a=>/travel/i.test(a.name));
  const calc=()=>{
    const extraKm=Math.max(0,(Number(km.value)||0)-15);
    const total=(Number(hrs.value)||0)+extraKm*(travel?travel.price:0)+(Number(sh.value)||0);
    out.innerHTML=`<span class="cur">${esc(CONFIG.rates.currency)}</span>${num(total)}`;
    out.classList.remove("bump"); void out.offsetWidth; out.classList.add("bump");
  };
  [hrs,km,sh].forEach(el=>el.addEventListener("input",calc)); calc();
}

/* FAQ accordion */
function wireFaq(){
  $$(".acc button").forEach(b=>b.addEventListener("click",()=>{
    const acc=b.parentElement, open=acc.classList.contains("open");
    $$(".acc").forEach(a=>{a.classList.remove("open");a.querySelector("button").setAttribute("aria-expanded","false");});
    if(!open){acc.classList.add("open");b.setAttribute("aria-expanded","true");}
  }));
}

/* Sending forms. Returns the server's reply; ok is true only when the server confirms the email went out. */
async function postEnquiry(payload){
  try{
    const res=await fetch(CONFIG.forms.endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
    const data=await res.json().catch(()=>({}));
    return {...data, ok:res.ok && data.ok===true};
  }catch(e){ return {ok:false}; }
}

/* Booking form */
function bookingLines(){
  const b=S.booking, svc=CONFIG.services.find(s=>s.slug===b.service);
  return [
    ["Shoot",svc?svc.name:(b.service||"-")],["Package",b.pkg],["Date",(b.date||"-")+(b.time?" at "+b.time:"")],
    ["Coverage",b.hours],["Location",b.location],["Notes",b.notes],
    ["Name",b.name],["Phone",b.phone],["Email",b.email],["Handle",b.handle],["Billing name",b.billing],["Heard about Infint",b.source]
  ].map(([k,v])=>[k,v||"-"]);
}
const bookingText = () => bookingLines().map(([k,v])=>k+": "+v).join("\n");
function bookingSubject(){
  const svc=CONFIG.services.find(s=>s.slug===S.booking.service);
  return "Booking enquiry: "+(svc?svc.name:"Infint")+(S.booking.date?", "+S.booking.date:"");
}
function wireBooking(){
  const b=S.booking;
  $("#b-service").addEventListener("change",e=>{
    b.service=e.target.value;
    const svc=CONFIG.services.find(s=>s.slug===b.service), blurb=$("#b-service-blurb");
    blurb.textContent=svc?svc.blurb:""; blurb.hidden=!svc;
    $("#e-service").classList.remove("show");
    const wasGrad=$("#b-pkg").tagName==="SELECT";
    if(wasGrad!==(b.service==="graduation")){ b.pkg=wasGrad?"":$("#b-pkg").value; $("#f-pkg").innerHTML=pkgField(b); wirePkg(); }
  });
  wirePkg();
  $$("#bookform [data-go]").forEach(btn=>btn.addEventListener("click",()=>{
    const step=b.step||1; saveStep();
    const target=Number(btn.dataset.go);
    if(target>step && !validateStep(step)) return;
    b.step=target; render({keepScroll:true});
  }));
  $("#bookform").addEventListener("submit",e=>{e.preventDefault();sendBooking();});
  const wa=$("#wabtn"); if(wa) wa.href=waLink("Hi Tshedza, I'd like to book a shoot.\n\n"+bookingText());
  const ma=$("#mailbtn"); if(ma) ma.href=mailtoLink(bookingSubject(),"Hi Tshedza,\n\nI'd like to book a shoot. Details below.\n\n"+bookingText(),CONFIG.contact.bookings);
  if((b.step||1)===3) $("#review").innerHTML=`<div class="review">${bookingLines().map(([k,v])=>`<div class="r"><span>${esc(k)}</span><span>${esc(v)}</span></div>`).join("")}</div>`;
}
function saveStep(){ for(const [k,v] of new FormData($("#bookform")).entries()) S.booking[k]=v; }
/* Same rules as validateBooking in functions/_shared/booking.js */
const BOOKING_CHECKS = {
  service: v => CONFIG.services.some(s=>s.slug===v),
  date: v => /^\d{4}-\d{2}-\d{2}$/.test(v||"") && v >= new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10),
  location: v => !!(v||"").trim(),
  name: v => !!(v||"").trim(),
  phone: v => /^\+?[\d\s()]{9,20}$/.test((v||"").trim()) && (v||"").replace(/\D/g,"").length>=9,
  email: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((v||"").trim())
};
const STEP_FIELDS = {1:["service","date","location"], 2:["name","phone","email"]};
function validateStep(step){
  let ok=true, first=null;
  (STEP_FIELDS[step]||[]).forEach(k=>{
    const bad=!BOOKING_CHECKS[k](S.booking[k]);
    $("#e-"+k)?.classList.toggle("show",bad);
    if(bad){ok=false; first=first||$(`#bookform [name="${k}"]`);}
  });
  if(first) first.focus();
  return ok;
}
async function sendBooking(){
  const btn=$("#sendbtn"); btn.disabled=true; btn.textContent="Sending…";
  const b=S.booking;
  const fields=["service","pkg","date","time","hours","location","notes","name","phone","email","handle","billing","source","company"];
  const reply=await postEnquiry({kind:"booking",...Object.fromEntries(fields.map(k=>[k,b[k]||""]))});
  if(reply.ok){
    const svc=CONFIG.services.find(s=>s.slug===b.service);
    const day=new Date(b.date+"T00:00").toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long"});
    $("#bookform").style.display="none"; $("#stepper").style.display="none";
    $$(".split-body h1, .split-body h1 + .lede").forEach(e=>e.style.display="none");
    const done=$("#booked"); done.style.display="block";
    done.innerHTML=`<p class="label booked-k">Request sent</p>
      <h1 class="booked-h">Thanks, ${esc((b.name||"").split(/\s+/)[0])}. Your request is in.</h1>
      <p class="lede">This is a request, not a confirmed booking yet. I'll check my availability for your ${esc(svc?svc.name:"")} shoot on ${esc(day)} and reply promptly, usually within ${CONFIG.booking.replyHours} hours, to approve or decline it.
      ${reply.acknowledged?`A copy of your details is on its way to <strong>${esc(b.email)}</strong>. If it isn't in your inbox in a few minutes, check spam.`:""}</p>
      <div class="review">${bookingLines().filter(([,v])=>v!=="-").map(([k,v])=>`<div class="r"><span>${esc(k)}</span><span>${esc(v)}</span></div>`).join("")}</div>
      <div class="notice" style="margin:24px 0 0">Nothing to pay yet. I'll send payment details only once I've confirmed I'm available.</div>
      <div class="form-actions"><a class="btn magnetic" href="/work">See my work ${ARR}</a><a class="btn ghost" href="/">Back to home</a></div>`;
    S.booking={}; window.scrollTo(0,0);
  }else if(reply.fields&&reply.fields.length){
    const first=reply.fields.map(k=>Object.keys(STEP_FIELDS).find(s=>STEP_FIELDS[s].includes(k))).filter(Boolean).sort()[0];
    b.step=Number(first)||1; render({keepScroll:true});
    reply.fields.forEach(k=>$("#e-"+k)?.classList.add("show"));
    toast("Please check the highlighted details.",1);
  }else{
    toast("That didn't go through. Use WhatsApp or email next to it, your details are already filled in.",1);
    btn.disabled=false; btn.innerHTML="Try again "+ARR;
  }
}

/* Contact form */
function wireContactForm(){
  const form=$("#contactform"), mailBtn=$("#cf-mailto");
  const body=f=>["Hi Tshedza,","","Name: "+(f.name||""),"Contact: "+(f.contact||""),"",(f.message||"")].join("\n");
  const sync=()=>{mailBtn.href=mailtoLink("General enquiry: Infint",body(Object.fromEntries(new FormData(form).entries())));};
  sync(); form.addEventListener("input",sync);
  form.addEventListener("submit",async e=>{
    e.preventDefault();
    const f=Object.fromEntries(new FormData(form).entries()), btn=form.querySelector("button[type=submit]");
    btn.disabled=true; btn.textContent="Sending…";
    const {ok:sent}=await postEnquiry({kind:"contact",subject:"New message: Infint site",name:f.name,email:/@/.test(f.contact)?f.contact:"",phone:/@/.test(f.contact)?"":f.contact,message:body(f),company:f.company||""});
    if(sent){
      form.reset(); form.style.display="none";
      $("#cf-note").textContent="Message sent. I'll get back to you shortly.";
    }else{
      $("#cf-note").innerHTML=`That didn't go through. Use <a class="link" href="${waLink(body(f))}" target="_blank" rel="noopener">WhatsApp</a> or the email button above instead, your message is already filled in.`;
      btn.disabled=false; btn.innerHTML="Try again "+ARR;
    }
  });
}

/* Global wiring */
/* Menu: Work, then every category, then the other pages */
function paintNav(){
  const link=(href,name)=>`<li><a href="${href}">${esc(name)}</a></li>`;
  $("#nav-cats").innerHTML=`<li class="nav-h label" aria-hidden="true">Work</li>`+link("/work","Everything")+CATEGORIES.map(c=>link("/work?f="+c.key,c.name)).join("");
  const season=activeSeason();
  if(season){ const a=$(`.nav-l[href="${season.path}"]`); if(a&&!a.querySelector(".nav-tag")) a.insertAdjacentHTML("beforeend",' <span class="nav-tag">Now</span>'); }
}
function markNav(page){
  const set=(a,on)=>{a.classList.toggle("active",on); on?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current");};
  $$(".nav-l").forEach(a=>set(a,a.getAttribute("href")==="/"+page));
  $$("#nav-cats a").forEach(a=>set(a,page==="work"&&a.getAttribute("href")===(S.filter==="all"?"/work":"/work?f="+S.filter)));
}
function setMenu(open){
  $("#nav").classList.toggle("open",open);
  $("#burger").setAttribute("aria-expanded",String(open));
  document.body.classList.toggle("menu-open",open);
}
$("#burger").addEventListener("click",()=>setMenu(!$("#nav").classList.contains("open")));
/* Picking the page you are already on just closes the menu */
/* "Skip to content" moves focus to the page without the router treating #app as a page */
$(".skip").addEventListener("click",e=>{e.preventDefault();$("#app").focus();});
$("#totop").addEventListener("click",()=>window.scrollTo({top:0,behavior:RM.matches?"auto":"smooth"}));
$("#lb-close").addEventListener("click",closeLB);
$("#lb").addEventListener("click",e=>{ if(e.target.id==="lb")closeLB(); });
$("#lb-prev").addEventListener("click",()=>stepLB(-1));
$("#lb-next").addEventListener("click",()=>stepLB(1));
let swipeX=null;
$("#lb").addEventListener("pointerdown",e=>{swipeX=e.clientX;});
$("#lb").addEventListener("pointerup",e=>{ if(swipeX===null)return; const dx=e.clientX-swipeX; swipeX=null; if(Math.abs(dx)>50) stepLB(dx<0?1:-1); });
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&$("#nav").classList.contains("open")) setMenu(false);
  if($("#lb").hidden)return;
  if(e.key==="Escape")closeLB();
  if(e.key==="ArrowLeft")stepLB(-1);
  if(e.key==="ArrowRight")stepLB(1);
});

function paintFooter(){
  $("#yr").textContent=new Date().getFullYear();
  $("#footer-folio").href=CONFIG.portfolioUrl;
  $("#footer-social").innerHTML=`
    <li>${iconLink("instagram",CONFIG.social.instagram,"Instagram (@infint_co)",1)}</li>
    <li>${iconLink("tiktok",CONFIG.social.tiktok,"TikTok (@infint_co)",1)}</li>
    <li>${iconLink("youtube",CONFIG.social.youtube,"YouTube (@tshedza_tt)",1)}</li>
    <li>${iconLink("link",CONFIG.social.linktree,"Linktree",1)}</li>`;
  $("#footer-contact").innerHTML=`
    <li>${iconLink("whatsapp",waLink("Hi Tshedza,"),CONFIG.contact.phone,1)}</li>
    <li>${iconLink("phone","tel:"+CONFIG.contact.phone.replace(/\s/g,""),"Call "+CONFIG.contact.phone)}</li>
    <li>${iconLink("mail","mailto:"+CONFIG.contact.email,CONFIG.contact.email)}</li>
    <li>${iconLink("mail","mailto:"+CONFIG.contact.direct,CONFIG.contact.direct)}</li>`;
}

paintNav();
paintFooter();
fromHash();
render();

/* Marquee hover: only the hovered row eases down; the others keep moving */
(function(){
  const fine=matchMedia('(hover:hover) and (pointer:fine)');
  let cur=null;
  function ramp(tr,to){
    const an=tr.getAnimations()[0]; if(!an) return;
    cancelAnimationFrame(tr._r);
    const step=()=>{
      const d=to-an.playbackRate;
      if(Math.abs(d)<0.01){an.playbackRate=to;return;}
      an.playbackRate+=d*0.07;
      tr._r=requestAnimationFrame(step);
    };
    step();
  }
  document.addEventListener('mouseover',e=>{
    if(!fine.matches||!e.target.closest) return;
    const row=e.target.closest('.mq-track');
    if(row===cur) return;
    if(cur) ramp(cur,1);
    cur=row;
    if(row) ramp(row,0.12);
  });
})();