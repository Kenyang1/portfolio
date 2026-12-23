'use strict';
const titles=[
 ['severance','Severance','TV Shows','2022','Sci-fi mystery','An office worker discovers just how far his employer will go to separate his work and personal lives.','xEQP4VVuyrY'],
 ['avatar-live','Avatar: The Last Airbender (Live Action)','TV Shows','2024','Fantasy adventure','Aang and his friends set out to master the elements and stop the Fire Nation.','ByAn8DF8Ykk'],
 ['into-spiderverse','Spider-Man: Into the Spider-Verse','Movies','2018','Animation','Brooklyn teen Miles Morales becomes Spider-Man and meets Spider-People from other dimensions.','g4Hbz2jLxvQ'],
 ['spiderverse','Spider-Man: Across the Spider-Verse','Movies','2023','Animation','Miles Morales travels the multiverse and meets a whole team of Spider-People.','cqGjhVJWtEg'],
 ['interstellar','Interstellar','Movies','2014','Science fiction','A former pilot leaves Earth to find a future for humanity among the stars.'],
 ['naruto-original','Naruto','Anime','2002','Action adventure','Naruto Uzumaki trains as a ninja and dreams of becoming the Hokage of the Hidden Leaf Village.'],
 ['naruto','Naruto: Shippuden','Anime','2007','Action adventure','Naruto returns to the Hidden Leaf Village after training and sets out to bring his friend home.'],
 ['cowboy-bebop','Cowboy Bebop','Anime','1998','Space western','A crew of bounty hunters chases its next payday across the solar system.'],
 ['avatar','Avatar: The Last Airbender','Cartoons','2005','Fantasy adventure','A young Avatar and his friends race to restore balance to a world at war.'],
 ['korra','The Legend of Korra','Cartoons','2012','Fantasy adventure','The next Avatar heads to Republic City, where tensions between benders and nonbenders put her abilities to the test.'],
 ['seven-havens','Avatar: Seven Havens','Cartoons','2026','Fantasy adventure','Young earthbender Pavi discovers she is the new Avatar in a world reshaped by disaster.','nhdh962_ee0'],
 ['gravity-falls','Gravity Falls','Cartoons','2012','Mystery comedy','Twins spend the summer with their great-uncle in a town full of strange secrets.'],
 ['gumball','The Amazing World of Gumball','Cartoons','2011','Animated comedy','Gumball and Darwin turn ordinary days in Elmore into anything but.']
].map(([id,title,category,year,genre,description,trailer])=>({id,title,category,year,genre,description,trailer}));
titles.push(...[
 {
  "id": "mashle",
  "title": "MASHLE: Magic and Muscles",
  "category": "Anime",
  "year": "2023",
  "genre": "Fantasy comedy",
  "description": "Born without magic, Mash relies on his strength to survive at a school for magic users.",
  "status": "Watched",
  "films": [],
  "kind": "series"
 },
 {
  "id": "sakamoto-days",
  "title": "SAKAMOTO DAYS: Season 1",
  "category": "Anime",
  "year": "2025",
  "genre": "Action comedy",
  "description": "A retired hit man fights to protect the quiet family life he built after leaving the underworld.",
  "status": "Both parts watched",
  "parts": [
   "Season 1, Part 1",
   "Season 1, Part 2"
  ],
  "films": [],
  "kind": "series"
 },
 {
  "id": "sakamoto-days-s2",
  "title": "SAKAMOTO DAYS: Season 2",
  "category": "Anime",
  "year": "2027",
  "genre": "Action comedy",
  "description": "A retired assassin’s peaceful family life keeps colliding with his old profession.",
  "status": "Coming Jan. 18, 2027",
  "films": [],
  "kind": "series",
  "upcoming": true
 },
 {
  "id": "konosuba",
  "title": "KonoSuba: God’s Blessing on This Wonderful World!",
  "category": "Anime",
  "year": "2016",
  "genre": "Fantasy comedy",
  "description": "Kazuma and his deeply unreliable party try to make a living in another world.",
  "status": "Watched",
  "films": [],
  "kind": "series"
 },
 {
  "id": "slime",
  "title": "That Time I Got Reincarnated as a Slime",
  "category": "Anime",
  "year": "2018",
  "genre": "Fantasy",
  "description": "Reborn as a slime, Rimuru builds a community for monsters and unlikely allies.",
  "status": "Watched",
  "films": [],
  "kind": "series"
 },
 {
  "id": "attack-on-titan",
  "title": "Attack on Titan",
  "category": "Anime",
  "year": "2013",
  "genre": "Dark fantasy",
  "description": "Humanity fights for survival behind walls that keep out giant Titans.",
  "status": "All seasons watched",
  "films": [],
  "kind": "series"
 },
 {
  "id": "death-note",
  "title": "Death Note",
  "category": "Anime",
  "year": "2006",
  "genre": "Thriller",
  "description": "An ace student finds a notebook that can kill and draws the attention of a brilliant detective.",
  "status": "Watched",
  "films": [],
  "kind": "series"
 },
 {
  "id": "one-punch-man",
  "title": "One-Punch Man",
  "category": "Anime",
  "year": "2015",
  "genre": "Action comedy",
  "description": "A hero who can defeat any enemy in one punch struggles to find a challenge.",
  "status": "Watched",
  "films": [],
  "kind": "series"
 },
 {
  "id": "my-hero-academia",
  "title": "My Hero Academia",
  "category": "Anime",
  "year": "2016",
  "genre": "Superhero",
  "description": "A boy born without powers trains to become a hero in a world full of them.",
  "status": "All seasons watched",
  "films": [
   "Two Heroes",
   "Heroes Rising",
   "World Heroes’ Mission",
   "You’re Next"
  ],
  "kind": "series"
 },
 {
  "id": "sword-art-online",
  "title": "Sword Art Online",
  "category": "Anime",
  "year": "2012",
  "genre": "Sci-fi adventure",
  "description": "Players trapped inside a virtual game must clear it to escape.",
  "status": "All seasons watched",
  "films": [],
  "kind": "series"
 },
 {
  "id": "hunter-x-hunter",
  "title": "Hunter × Hunter (2011)",
  "category": "Anime",
  "year": "2011",
  "genre": "Adventure",
  "description": "Gon sets out to become a Hunter and find the father he never knew.",
  "status": "Watched",
  "films": [],
  "kind": "series"
 },
 {
  "id": "jujutsu-kaisen",
  "title": "Jujutsu Kaisen",
  "category": "Anime",
  "year": "2020",
  "genre": "Supernatural action",
  "description": "Yuji joins a school for sorcerers after becoming host to a powerful curse.",
  "status": "Watched",
  "films": [],
  "kind": "series"
 },
 {
  "id": "tokyo-ghoul",
  "title": "Tokyo Ghoul",
  "category": "Anime",
  "year": "2014",
  "genre": "Dark fantasy",
  "description": "A college student caught between humans and ghouls struggles to survive in both worlds.",
  "status": "Watched",
  "films": [],
  "kind": "series"
 },
 {
  "id": "your-name",
  "title": "Your Name",
  "category": "Anime",
  "year": "2016",
  "genre": "Anime film",
  "description": "Two teenagers mysteriously swap bodies and try to find each other.",
  "status": "Watched",
  "films": [],
  "kind": "film"
 },
 {
  "id": "bleach",
  "title": "Bleach",
  "category": "Anime",
  "year": "2004",
  "genre": "Supernatural action",
  "description": "Ichigo gains Soul Reaper powers and takes on the spirits threatening his town.",
  "status": "All seasons watched",
  "films": [],
  "kind": "series"
 },
 {
  "id": "blue-exorcist",
  "title": "Blue Exorcist",
  "category": "Anime",
  "year": "2011",
  "genre": "Supernatural action",
  "description": "Rin decides to become an exorcist after learning the truth about his father.",
  "status": "Watched",
  "films": [],
  "kind": "series"
 },
 {
  "id": "spirited-away",
  "title": "Spirited Away",
  "category": "Anime",
  "year": "2001",
  "genre": "Anime film",
  "description": "Chihiro must find a way to free her parents after wandering into a world of spirits.",
  "status": "Watched",
  "films": [],
  "kind": "film"
 },
 {
  "id": "chainsaw-man",
  "title": "Chainsaw Man",
  "category": "Anime",
  "year": "2022",
  "genre": "Supernatural action",
  "description": "Denji becomes a devil hunter after fusing with his chainsaw-devil companion.",
  "status": "Watched",
  "films": [
   "Chainsaw Man – The Movie: Reze Arc"
  ],
  "kind": "series"
 },
 {
  "id": "demon-slayer",
  "title": "Demon Slayer: Kimetsu no Yaiba",
  "category": "Anime",
  "year": "2019",
  "genre": "Supernatural action",
  "description": "Tanjiro becomes a demon slayer while searching for a way to save his sister.",
  "status": "Movies watched",
  "films": [
   "Mugen Train",
   "To the Swordsmith Village (theatrical recap + premiere)",
   "To the Hashira Training (theatrical recap + premiere)",
   "Infinity Castle – Part 1"
  ],
  "kind": "series"
 },
 {
  "id": "bunny-girl-senpai",
  "title": "Rascal Does Not Dream of Bunny Girl Senpai",
  "category": "Anime",
  "year": "2018",
  "genre": "Supernatural romance",
  "description": "Sakuta encounters a classmate no one else can see and investigates the strange phenomenon.",
  "status": "Watched",
  "films": [
   "Rascal Does Not Dream of a Dreaming Girl",
   "Rascal Does Not Dream of a Sister Venturing Out",
   "Rascal Does Not Dream of a Knapsack Kid",
   "Rascal Does Not Dream of a Dear Friend"
  ],
  "kind": "series"
 },
 {
  "id": "quintuplets",
  "title": "The Quintessential Quintuplets",
  "category": "Anime",
  "year": "2019",
  "genre": "Romantic comedy",
  "description": "A top student takes a tutoring job for five sisters with very different personalities.",
  "status": "All seasons watched",
  "films": [
   "The Quintessential Quintuplets Movie"
  ],
  "kind": "series"
 },
 {
  "id": "dr-stone",
  "title": "Dr. Stone",
  "category": "Anime",
  "year": "2019",
  "genre": "Sci-fi adventure",
  "description": "A science prodigy starts rebuilding civilization after humanity is mysteriously petrified.",
  "status": "All seasons watched",
  "films": [],
  "kind": "series"
 },
 {
  "id": "one-piece",
  "title": "One Piece",
  "category": "Anime",
  "year": "1999",
  "genre": "Adventure",
  "description": "Luffy and his crew sail in search of the legendary treasure known as the One Piece.",
  "status": "Watched",
  "films": [],
  "kind": "series"
 },
 {
  "id": "a-silent-voice",
  "title": "A Silent Voice",
  "category": "Anime",
  "year": "2016",
  "genre": "Anime film",
  "description": "A former bully tries to make amends with a deaf classmate he hurt years earlier.",
  "status": "Watched",
  "films": [],
  "kind": "film"
 },
 {
  "id": "rezero",
  "title": "Re:ZERO − Starting Life in Another World",
  "category": "Anime",
  "year": "2016",
  "genre": "Dark fantasy",
  "description": "Subaru is pulled into another world where dying sends him back to an earlier moment.",
  "status": "Watched",
  "films": [],
  "kind": "series"
 },
 {
  "id": "code-geass",
  "title": "Code Geass: Lelouch of the Rebellion",
  "category": "Anime",
  "year": "2006",
  "genre": "Mecha thriller",
  "description": "A young exile uses a mysterious power to lead a rebellion against an empire.",
  "status": "Watched",
  "films": [],
  "kind": "series"
 },
 {
  "id": "your-lie-in-april",
  "title": "Your Lie in April",
  "category": "Anime",
  "year": "2014",
  "genre": "Music drama",
  "description": "A free-spirited violinist helps a young pianist find his way back to music.",
  "status": "Watched",
  "films": [],
  "kind": "series"
 },
 {
  "id": "mob-psycho-100",
  "title": "Mob Psycho 100",
  "category": "Anime",
  "year": "2016",
  "genre": "Supernatural comedy",
  "description": "A shy teen with immense psychic power tries to grow up without relying on it.",
  "status": "Watched",
  "films": [],
  "kind": "series"
 },
 {
  "id": "noragami",
  "title": "Noragami",
  "category": "Anime",
  "year": "2014",
  "genre": "Supernatural action",
  "description": "A little-known god takes odd jobs while dreaming of having a shrine of his own.",
  "status": "Watched",
  "films": [],
  "kind": "series"
 },
 {
  "id": "erased",
  "title": "ERASED",
  "category": "Anime",
  "year": "2016",
  "genre": "Mystery",
  "description": "A man sent back to his childhood tries to prevent a string of disappearances.",
  "status": "Watched",
  "films": [],
  "kind": "series"
 },
 {
  "id": "akame-ga-kill",
  "title": "Akame ga Kill!",
  "category": "Anime",
  "year": "2014",
  "genre": "Dark fantasy",
  "description": "A young fighter joins a group of rebels working against a corrupt empire.",
  "status": "Watched",
  "films": [],
  "kind": "series"
 },
 {
  "id": "haikyuu",
  "title": "Haikyu!!",
  "category": "Anime",
  "year": "2014",
  "genre": "Sports",
  "description": "A determined young volleyball player joins a team alongside his former rival.",
  "status": "Watched",
  "films": [],
  "kind": "series"
 },
 {
  "id": "promised-neverland",
  "title": "The Promised Neverland",
  "category": "Anime",
  "year": "2019",
  "genre": "Thriller",
  "description": "Children at an orphanage plan an escape after discovering its true purpose.",
  "status": "Watched",
  "films": [],
  "kind": "series"
 }
]);
const $=id=>document.getElementById(id),root=document.documentElement;
// Follow the initiating input across dialog autofocus and focus restoration.
const pointerMode=()=>{root.dataset.input='pointer'};
document.addEventListener('pointerdown',pointerMode,{capture:true,passive:true});
document.addEventListener('touchstart',pointerMode,{capture:true,passive:true});
document.addEventListener('keydown',e=>{
 if(!e.metaKey&&!e.ctrlKey&&!e.altKey&&['Tab','Enter',' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))root.dataset.input='keyboard';
},true);
const icons=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const categories=['TV Shows','Movies','Anime','Cartoons'];
const motion=matchMedia('(prefers-reduced-motion: reduce)');
function recall(store,key){try{return window[store].getItem(key)}catch{return null}}
function remember(store,key,value){try{window[store].setItem(key,value)}catch{}}
let saved=new Set();try{saved=new Set(JSON.parse(recall('localStorage','kl-saved')||'[]'))}catch{}
let stopIdent=null;
let selected='All',area='home',active=null,timer,lastTrigger=null;
function setStage(stage,focus=false){
 clearTimeout(timer);
 stopIdent?.();stopIdent=null;
 root.dataset.stage=stage;
 if(stage==='intro'){timer=setTimeout(endIntro,3250);stopIdent=window.WatchlistIdent?.start($('ident-film'),endIntro);if(focus)$('skip').focus()}
 if(stage==='profile'&&focus)$('enter').focus();
 if(stage==='browse'){render();if(focus)$('browse-content').focus({preventScroll:true})}
}
function endIntro(){remember('sessionStorage','kl-intro','yes');setStage('profile',true)}
$('skip').onclick=endIntro;

motion.addEventListener('change',e=>{if(e.matches&&root.dataset.stage==='intro')endIntro()});
$('replay').onclick=()=>{if(motion.matches){setStage('profile',true);return}setStage('intro',true);window.scrollTo(0,0)};
$('enter').onclick=()=>{remember('sessionStorage','kl-profile','yes');setStage('browse',true);window.scrollTo(0,0)};
const profileToggle=$('profile-toggle'),profileMenu=$('profile-menu');
function closeProfileMenu(focus=false){
 profileMenu.hidden=true;profileToggle.setAttribute('aria-expanded','false');
 if(focus)profileToggle.focus();
}
profileToggle.onclick=()=>{
 if(!profileMenu.hidden){closeProfileMenu();return}
 profileMenu.hidden=false;profileToggle.setAttribute('aria-expanded','true');
};
document.addEventListener('click',e=>{if(!profileMenu.hidden&&!e.target.closest('.account'))closeProfileMenu()});
document.addEventListener('focusin',e=>{if(!profileMenu.hidden&&!e.target.closest('.account'))closeProfileMenu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!profileMenu.hidden){e.preventDefault();closeProfileMenu(true)}});
$('profile-again').onclick=()=>{closeProfileMenu();try{sessionStorage.removeItem('kl-profile')}catch{};setStage('profile',true);window.scrollTo(0,0)};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&root.dataset.stage==='intro')endIntro()});
function node(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e}
function posterURL(t){return '/watchlist/art/'+t.id+'.webp?v=8'}
const accent=['#965180','#417e92','#a76945','#443ca2','#786563','#84593a'];
function media(t,i){
 const b=node('button','media');b.type='button';b.setAttribute('aria-haspopup','dialog');
 const art=node('span','poster');art.style.setProperty('--tint',accent[i%accent.length]);
 const fallback=node('span','poster-word',t.title);fallback.setAttribute('aria-hidden','true');art.append(fallback);
 const img=node('img','');img.alt='';img.src=posterURL(t);img.loading='lazy';img.onerror=()=>img.remove();art.append(img);
 b.append(art,node('span','caption',t.title),node('span','subcaption',[t.year,t.genre].filter(Boolean).join(' · ')));
 if(t.status)b.append(node('span','watched-caption'+(t.upcoming?' upcoming':''),t.status));
 b.onclick=()=>openDetail(t,b);
 return b;
}
function makeRow(label,items){
 const row=node('section','row'), head=node('div','row-head'), buttons=node('div','rail-buttons'), rail=node('div','rail');
 head.append(node('h3','',label),buttons);
 for(const dir of [-1,1]){
  const b=node('button','icon glass'+(dir===-1?' previous':''));b.type='button';b.innerHTML=icons('arrow');b.setAttribute('aria-label',(dir===-1?'Scroll back through ':'Scroll forward through ')+label);
  b.onclick=()=>rail.scrollBy({left:dir*Math.round(rail.clientWidth*.82),behavior:motion.matches?'auto':'smooth'});buttons.append(b);
 }
 rail.setAttribute('aria-label',label);rail.append(...items.map(media));row.append(head,rail);
 requestAnimationFrame(()=>{if(rail.scrollWidth<=rail.clientWidth+2)buttons.hidden=true});
 return row;
}
const compact=matchMedia('(max-width: 640px)');
function placeChips(){document.querySelector(compact.matches?'.mobile-filter-slot':'.desktop-filter-slot').append($('filters'))}
compact.addEventListener('change',placeChips);placeChips();
function render(){
 const query=$('search-box').value.trim().toLowerCase();
 const match=t=>!query||[t.title,t.genre,t.category,...(t.films??[])].join(' ').toLowerCase().includes(query);
 let groups=selected==='Clips'?[['Clips',titles.filter(t=>t.trailer&&match(t))]]:selected==='All'?categories.map(c=>[c,titles.filter(t=>t.category===c&&match(t))]):
 selected==='My List'?[['My List',titles.filter(t=>saved.has(t.id)&&match(t))]]:[[selected,titles.filter(t=>(t.category===selected||(selected==='Movies'&&t.kind==='film'))&&match(t))]];
 groups=groups.filter(([,a])=>a.length);
 $('browse').dataset.view=area;
 $('catalog').querySelector('h2').textContent=area==='clips'?'Clips':area==='list'?'My List':area==='search'?'Search':'Explore';
 document.querySelector('.mobile-heading').textContent=area==='clips'?'Clips':area==='list'?'My Watchlist':area==='search'?'Search':'Home';
 $('rows').replaceChildren(...groups.map(([k,a])=>makeRow(k,a)));
 $('empty').hidden=!!groups.length;
 $('empty').textContent=selected==='My List'&&!query?'Nothing saved on this device yet. Open a title and select Save title.':'No matching titles. Try another search or filter.';
 $('count').textContent=groups.reduce((n,[,a])=>n+a.length,0)+' titles';
}
for(const c of ['All',...categories,'My List']){
 const b=node('button','glass',c==='TV Shows'?'Shows':c);b.type='button';b.dataset.filter=c;b.setAttribute('aria-pressed',String(c===selected));b.onclick=()=>{
 selected=compact.matches&&selected===c?'All':c;for(const f of $('filters').children)f.setAttribute('aria-pressed',String(f.dataset.filter===selected));render()
 };$('filters').append(b);
}
function navigate(destination){
 area=destination;
 for(const b of $('quick-nav').children){if(b.dataset.nav===area)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}
 const isCategory=categories.includes(destination);
 const choice=area==='list'?'My List':area==='clips'?'Clips':isCategory?destination:'All';
 if(isCategory)area='category';
 if(area!=='search')$('search-box').value='';
 selected=choice;
 for(const b of $('filters').children)b.setAttribute('aria-pressed',String(b.dataset.filter===choice));
 render();
 if(area==='home')window.scrollTo({top:0,behavior:motion.matches?'instant':'smooth'});
 else if(area==='search'){$('search-box').focus({preventScroll:true});$('catalog').scrollIntoView({behavior:motion.matches?'instant':'smooth'})}
 else $('catalog').scrollIntoView({behavior:motion.matches?'instant':'smooth'});
}
for(const b of $('quick-nav').children)b.addEventListener('click',()=>navigate(b.dataset.nav));
$('search-box').addEventListener('input',render);
const dialog=$('detail'),img=$('detail-image'),save=$('detail-save');
function storeSaved(){remember('localStorage','kl-saved',JSON.stringify([...saved]))}
function heroSaveText(){
 const yes=saved.has(titles[0].id),b=$('hero-save');
 b.setAttribute('aria-pressed',String(yes));b.querySelector('use').setAttribute('href',yes?'#check':'#plus');b.querySelector('span').textContent=yes?'Added':'My List';
}
$('hero-save').onclick=()=>{const id=titles[0].id;if(saved.has(id))saved.delete(id);else saved.add(id);storeSaved();heroSaveText()};
heroSaveText();
function saveText(){const yes=saved.has(active.id);save.setAttribute('aria-pressed',String(yes));save.querySelector('span').textContent=yes?'Saved':'Save title'}
function openDetail(t,trigger){
 active=t;lastTrigger=trigger;
 $('detail-title').textContent=t.title;$('detail-type').textContent=t.category;
 $('detail-meta').textContent=[t.year,t.genre].filter(Boolean).join(' · ');$('detail-description').textContent=t.description;
 const watch=$('detail-watched'),films=$('detail-films'),parts=$('detail-parts');
 watch.hidden=!t.status;watch.textContent=t.status?(t.upcoming?t.status:'✓ '+t.status):'';watch.classList.toggle('upcoming',!!t.upcoming);
 films.hidden=!(t.films?.length);films.querySelector('ul').replaceChildren(...(t.films??[]).map(name=>node('li','',name)));
 parts.hidden=!(t.parts?.length);parts.querySelector('ul').replaceChildren(...(t.parts??[]).map(name=>node('li','',name)));

 img.hidden=false;img.onerror=()=>img.hidden=true;img.src=posterURL(t);
 const trailer=$('detail-trailer');trailer.hidden=!t.trailer;
 if(t.trailer)trailer.href='https://www.youtube.com/watch?v='+t.trailer;else trailer.removeAttribute('href');
 saveText();
 dialog.classList.remove('is-closing','dragging');
 dialog.style.removeProperty('--drag');
 const rect=trigger.getBoundingClientRect();
 const clamp=n=>Math.max(-64,Math.min(64,n));
 dialog.style.setProperty('--origin-x',clamp(rect.x+rect.width/2-innerWidth/2)+'px');
 dialog.style.setProperty('--origin-y',clamp(rect.y+rect.height/2-innerHeight/2)+'px');
 dialog.showModal();
}
save.onclick=()=>{if(!active)return;if(saved.has(active.id))saved.delete(active.id);else saved.add(active.id);storeSaved();heroSaveText();saveText()};
function closeDetail(){
 if(!dialog.open||dialog.classList.contains('is-closing'))return;
 if(motion.matches){dialog.close();return}
 dialog.classList.add('is-closing');
 setTimeout(()=>{if(dialog.classList.contains('is-closing')){dialog.close();dialog.classList.remove('is-closing')}},235);
}
const grip=dialog.querySelector('.sheet-grip');
let pull=null;
grip.addEventListener('pointerdown',e=>{
 if(motion.matches||e.button!==0)return;
 pull={id:e.pointerId,origin:e.clientY};grip.setPointerCapture(e.pointerId);dialog.classList.add('dragging');
});
grip.addEventListener('pointermove',e=>{
 if(pull?.id!==e.pointerId)return;
 dialog.style.setProperty('--drag',Math.max(0,e.clientY-pull.origin)+'px');
});
function releaseSheet(e){
 if(pull?.id!==e.pointerId)return;
 const delta=e.clientY-pull.origin;pull=null;
 dialog.classList.remove('dragging');
 if(e.type==='pointerup'&&delta>76)closeDetail();
 else dialog.style.removeProperty('--drag');
}
grip.addEventListener('pointerup',releaseSheet);grip.addEventListener('pointercancel',releaseSheet);
$('close-detail').onclick=closeDetail;
dialog.addEventListener('cancel',e=>{e.preventDefault();closeDetail()});
dialog.addEventListener('click',e=>{if(e.target===dialog)closeDetail()});
dialog.addEventListener('close',()=>{lastTrigger?.focus({preventScroll:true});if(selected==='My List'&&active&&!saved.has(active.id)){render();$('quick-nav').querySelector('[data-nav=list]').focus()}});
$('hero-details').onclick=()=>openDetail(titles[0],$('hero-details'));
$('hero-title-action').onclick=()=>openDetail(titles[0],$('hero-title-action'));
$('hero-trailer').hidden=!titles[0].trailer;
$('hero-trailer').onclick=()=>{if(titles[0].trailer)window.open('https://www.youtube.com/watch?v='+titles[0].trailer,'_blank','noopener,noreferrer')};
const loadHero=new Image();loadHero.onload=()=>{$('feature-art').style.backgroundImage='url("/watchlist/art/hero.webp")'};loadHero.onerror=()=>{const alt=new Image();alt.onload=()=>{Object.assign($('feature-art').style,{backgroundImage:'url("/watchlist/art/severance.webp")',backgroundSize:'auto 125%',backgroundPosition:'right 20%',backgroundRepeat:'no-repeat'})};alt.src='/watchlist/art/severance.webp'};loadHero.src='/watchlist/art/hero.webp';
if(root.dataset.stage==='intro')setStage('intro');else setStage(root.dataset.stage);
