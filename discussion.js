async function runDiscussion(doc,alive,status){
 const cards=[...doc.querySelectorAll('iframe[module="insertbbs"]')];
 if(!cards.length)return false;
 const finished=f=>!!f.closest('.ans-job-finished');
 const args=new URLSearchParams(location.search);
 const course=args.get('courseId'),clazz=args.get('clazzid');
 for(const f of cards){
   if(!alive())throw Error('已停止');
   if(finished(f))continue;
   let target;
   for(let n=0;n<20&&alive()&&!target;n++){
     const outer=f.contentDocument;
     target=outer?.querySelector('.cardRightTit')||outer?.querySelector('iframe')?.contentDocument?.querySelector('.cardRightTit');
     if(!target)await new Promise(r=>setTimeout(r,500));
   }
   const title=target?.innerText.split('\n').map(t=>t.trim()).find(Boolean);
   if(!title||!course||!clazz)throw Error('请检查讨论入口');
   const key=['cxReply',course,clazz,title].join(':');
   if(sessionStorage.getItem(key))throw Error('已尝试回复，请核对任务点');
   status('等待讨论回复 · 点击停止');
   await chrome.runtime.sendMessage({type:'arm',course,clazz,title});
   if(!alive())return false;
   sessionStorage.setItem(key,'pending');
   await new Promise((resolve,reject)=>{
     const end=Date.now()+46000;
     const listener=m=>{if(m.type==='discussion')finish(m.ok)};
     const timer=setInterval(()=>{if(!alive()||Date.now()>end)finish(false)},500);
     function finish(ok){
       clearInterval(timer);
       chrome.runtime.onMessage.removeListener(listener);
       chrome.runtime.sendMessage({type:'cancel'});
       if(ok)resolve();else reject(Error('请核对话题，未自动重发'));
     }
     chrome.runtime.onMessage.addListener(listener);
     target.click();
   });
   sessionStorage.setItem(key,'sent');
 }
 return true;
}
