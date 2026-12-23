'use strict';

// Cover details built for Kenyang’s catalog.
const deskData = {
 'The Shadow of Kyoshi': {
  summary:'Now recognized as the Avatar, Kyoshi must keep the Four Nations at peace. When a danger from the Spirit World appears, she and Rangi turn to some unlikely allies.',
  year:2020,pages:352,genre:'Fantasy',
  source:'https://www.abramsbooks.com/product/avatar-the-last-airbender-the-shadow-of-kyoshi-chronicles-of-the-avatar-book-2_9781419735059/'
 }
};
const featureBook=collection.find(b=>b.title==='The Shadow of Kyoshi'&&b.status==='Currently reading')||collection.find(b=>b.status==='Currently reading');
const infoDialog=$('book-info');
const infoSheet=infoDialog.querySelector('.info-sheet');
const metadata=b=>deskData[b.title]||{};
const description=b=>metadata(b).summary||b.note||b.edition||'';
function fillMeta(el,b){
 const {genre,year,pages}=metadata(b);
 const values=[['Genre',genre||b.kind],year?['Published',year]:['Reading status',b.status],...(pages?[['Pages',pages]]:[])];
 el.replaceChildren(...values.map(([label,value])=>{
  const group=node('div');group.append(node('dt','',label),node('dd','',String(value)));return group;
 }));
}
function showBookInfo(book){
 $('info-cover').replaceChildren(cover(book));
 $('info-cover').querySelector('img')?.setAttribute('loading','eager');
 $('info-cover').dataset.binding=book.kind==='Manga'?'right':'left';
 $('info-status').textContent=book.status;
 $('info-title').textContent=book.title;
 $('info-credit').textContent='by '+book.by;
 $('info-summary').textContent=description(book);
 fillMeta($('info-meta'),book);
 const source=$('info-source'), url=metadata(book).source;
 source.hidden=!url;
 if(url)source.href=url;else source.removeAttribute('href');
 infoDialog.showModal();
 // Land on the sheet rather than lighting up the close button on a tap.
 if(document.activeElement!==infoSheet)infoSheet.focus({preventScroll:true});
 infoDialog.scrollTop=0;
}
$('close-info').onclick=()=>infoDialog.close();
infoDialog.addEventListener('click',e=>{
 if(e.target===infoDialog&&!e.composedPath().includes(infoDialog.querySelector('.info-sheet')))infoDialog.close();
});
if(featureBook){
 const d=metadata(featureBook);
 $('nightstand-title').textContent=featureBook.title;
 $('nightstand-credit').textContent=featureBook.by+(d.pages?' · '+d.pages+' pages':'');
 const button=$('nightstand-cover');
 button.replaceChildren(cover(featureBook));
 button.querySelector('img')?.setAttribute('loading','eager');
 button.setAttribute('aria-label','View details for '+featureBook.title);
 button.onclick=()=>showBookInfo(featureBook);
}else{
 $('nightstand-cover').closest('aside').hidden=true;
}
