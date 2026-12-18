(async()=>{
 const pause=()=>new Promise(resolve=>setTimeout(resolve,400));
 const url=new URL(location.href);
 const key='replied:'+url.pathname;
 if(localStorage.getItem(key))return;
 for(let i=0;i<25;i++){
   const title=document.querySelector('.topicDetail_head span')?.innerText.trim();
   const input=document.querySelector('.textareawrap textarea');
   const send=document.querySelector('.replyEditBtnGroup .addReply');
   if(!title||!input?.getClientRects().length||!send){await pause();continue}
   if(input.value.trim()||send.innerText.trim()!=='回复')return;
   if(!await chrome.runtime.sendMessage({type:'claim',course:url.searchParams.get('courseId'),clazz:url.searchParams.get('classId'),title}))return;
   localStorage.setItem(key,'pending');
   input.focus();
   input.value='一';
   input.dispatchEvent(new Event('input',{bubbles:true}));
   await pause();
   if(input.value!=='一'||!send.isConnected)return;
   send.click();
   for(let j=0;j<25;j++){
     await pause();
     if(document.body.innerText.includes('回复发表成功')){
       localStorage.setItem(key,'sent');
       await chrome.runtime.sendMessage({type:'result',ok:true});
       return;
     }
   }
   await chrome.runtime.sendMessage({type:'result',ok:false});
   return;
 }
})();
