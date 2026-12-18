chrome.runtime.onMessage.addListener((m,s,reply)=>{
 const id=s.tab?.id;
 if(!id)return;
 if(s.url.startsWith('https://mooc1.chaoxing.com/mycourse/studentstudy')){
   if(m.type==='arm'){
     chrome.storage.session.set({['cx'+id]:{...m,until:Date.now()+45000}}).then(()=>reply(true));
     return true;
   }
   if(m.type==='cancel')chrome.storage.session.remove('cx'+id);
 }
 if(!s.url.startsWith('https://groupweb.chaoxing.com/course/topic/v3/bbs/'))return;
 const parent=s.tab.openerTabId;
 if(!parent)return;
 const k='cx'+parent;
 (async()=>{
   const a=(await chrome.storage.session.get(k))[k];
   if(!a||a.until<Date.now())return false;
   if(m.type==='claim'&&!a.child&&a.course===m.course&&a.clazz===m.clazz&&m.title===a.title){
     await chrome.storage.session.set({[k]:{...a,child:id}});
     return true;
   }
   if(m.type==='result'&&a.child===id){
     await chrome.storage.session.remove(k);
     await chrome.tabs.sendMessage(parent,{type:'discussion',ok:m.ok});
     if(m.ok)await chrome.tabs.remove(id);
   }
   return false;
 })().then(reply,()=>reply(false));
 return true;
});
