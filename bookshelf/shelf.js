'use strict';
const icons={
 moon:'M59 12a33 33 0 1 0 24 52A31 31 0 0 1 59 12ZM69 22l4 9 9 4-9 4-4 9-4-9-9-4 9-4Z',
 lantern:'M38 17q12-19 24 0M29 24h42v51H29zM25 24h50M25 75h50M50 32v36M40 79v9m20-9v9',
 house:'M14 47l36-30 36 30m-62-6v39h52V42M43 80V58h14v22m-22-24h5m20 0h5M67 27V19h7v14',
 wave:'M9 43q14-19 29 0t29 0 25 0M9 60q14-19 29 0t29 0 25 0M9 77q14-19 29 0t29 0 25 0M55 30a9 9 0 1 1 18 0'
};
const $=id=>document.getElementById(id);const grid=$('books');let format='All'; const motion=matchMedia('(prefers-reduced-motion: reduce)');
function node(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;return el}
function cover(book){const el=node('span','cover');el.setAttribute('aria-hidden','true');if(book.package)el.classList.add('case-cover');if(book.squareArt)el.classList.add('square-art');el.style.setProperty('--bg',book.bg);el.style.setProperty('--fg',book.fg);el.append(node('span','type',book.kind));const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('class','art');icon.setAttribute('viewBox','0 0 100 100');const path=document.createElementNS(icon.namespaceURI,'path');path.setAttribute('d',icons[book.icon]);path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');path.setAttribute('stroke-width','4');icon.append(path);el.append(icon,node('span','cover-title',book.title));if(book.cover){const img=document.createElement('img');img.src=book.cover;img.alt='';img.loading='lazy';img.addEventListener('error',()=>img.remove(),{once:true});el.append(img)}return el}

let observer;
function bookCard(book,index){
 const tile=node('div','book-slot'), button=node('button','book');
 button.type='button'; button.setAttribute('aria-haspopup','dialog');
 button.dataset.binding=book.kind==='Manga'?'right':'left';
 const binding=node('span','volume');
 binding.append(cover(book));
 const caption=node('span','caption');
 caption.append(node('strong','',book.title),node('small','',book.by));
 button.append(binding,caption);tile.append(button);
 button.addEventListener('click',()=>showBookInfo(book));
 if(observer){
  tile.classList.add('reveal-book');
  tile.style.setProperty('--delay',Math.min(index%4,3)*50+'ms');
  observer.observe(tile);
 }
 return tile;
}
function paint(){
 observer?.disconnect();observer=undefined;
 if('IntersectionObserver' in window&&!motion.matches)observer=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting){e.target.classList.add('seen');observer.unobserve(e.target)}
 },{rootMargin:'0px 0px -3% 0px'});
 if(document.documentElement.dataset.view!=='collection'){
  const finished=collection.filter(b=>b.status==='Finished reading');
  $('finished-preview-books').replaceChildren(...finished.slice(0,6).map(bookCard));
  $('finished-preview').hidden=!finished.length;
  return;
 }
 const q=$('search').value.trim().toLowerCase();
 const items=collection.filter(b=>(format==='All'||b.kind===format)&&([b.title,b.by,...(b.volumes||[])].join(' ').toLowerCase().includes(q)));
 for(const [status,id,target] of [['Currently reading','current-shelf',grid],['Finished reading','finished-reading',$('finished-books')]]){
  const books=items.filter(b=>b.status===status);
  $(id).hidden=!books.length;target.replaceChildren(...books.map(bookCard));
 }
 $('empty').hidden=!!items.length;
 $('count').textContent=items.length+' '+(items.length===1?'book':'books');
}
$('reading-count').textContent=collection.filter(b=>b.status==='Currently reading').length;
$('finished-count').textContent=collection.filter(b=>b.status==='Finished reading').length;
$('total-count').textContent=collection.length;
document.querySelectorAll('[data-kind]').forEach(button=>button.addEventListener('click',()=>{
 format=button.dataset.kind;
 document.querySelectorAll('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
 paint();
}));
$('search').addEventListener('input',paint);
motion.addEventListener('change',paint);
paint();

if(document.documentElement.dataset.theme==='paper'){
 for(const link of document.querySelectorAll('[data-collection-link],[data-home-link],.brand')){
  const url=new URL(link.href);
  url.searchParams.set('theme','paper');link.href=url.href;
 }
}
if(document.documentElement.dataset.view==='collection')document.title='The Collection | Kenyang’s Bookshelf';
const teaserPicks=['Supercommunicators','The Dawn of Yangchen','Naruto, Vol. 72']
 .map(title=>collection.find(b=>b.title===title)).filter(Boolean);
$('teaser-covers').replaceChildren(...teaserPicks.map(b=>{
 const jacket=node('span','teaser-jacket');
 jacket.append(cover(b));return jacket;
}));
