(()=>{
 const origin='https://mooc1.chaoxing.com';
 if(top===window)return;
 window.addEventListener('message',e=>{
   if(e.source!==top||e.origin!==origin||e.data?.kind!=='cx-bottom')return;
   const pages=[...document.querySelectorAll('li[id^=anchor]')];
   if(e.data.kind==='cx-bottom'){
     const last=pages.at(-1);
     if(!last||!last.getClientRects().length)return;
     last.scrollIntoView({block:'end'});
     let box=last.parentElement;
     while(box&&box!==document.scrollingElement&&
       (box.scrollHeight<=box.clientHeight+1||!/(auto|scroll)/.test(getComputedStyle(box).overflowY)))box=box.parentElement;
     box=box||document.scrollingElement;
     if(!box||!box.clientHeight)return;
     box.scrollTo({top:box.scrollHeight,behavior:'instant'});
     setTimeout(()=>{
       const gap=box.scrollHeight-box.clientHeight-box.scrollTop;
       const rect=last.getBoundingClientRect();
       const img=last.querySelector("img");
       if(img&&(!img.complete||!img.naturalWidth))return;
       if(Math.abs(gap)<=2&&rect.bottom<=innerHeight+2&&rect.bottom>0&&
          document.querySelectorAll('li[id^=anchor]').length===pages.length)
         top.postMessage({kind:'cx-bottom-ok',request:e.data.request,total:pages.length},origin);
     },100);
     return;
   }
 });
})();
