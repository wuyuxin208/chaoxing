(()=>{
 const practiceCourses=[];
 const discussionCourses=[];
 const courseId=new URLSearchParams(location.search).get('courseId');
 const key='cxVideo:'+new URLSearchParams(location.search).get('courseId');
 const button=document.createElement('button');
 button.type='button';
 button.style.cssText='position:fixed;bottom:24px;left:24px;z-index:2147483647;background:#115b60;color:white;border:none;border-radius:12px;padding:12px 18px;cursor:pointer;font:15px sans-serif';
 document.documentElement.append(button);
 const host='https://pan-yz.chaoxing.com';
 let generation=0;
 const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const root=()=>document.querySelector('#iframe')?.contentDocument;
 function frames(doc){
   return [...doc.querySelectorAll('iframe')].filter(visible).flatMap(f=>[f,...(f.contentDocument?frames(f.contentDocument):[])]);
 }
 async function slides(frame,id,label){
   frame.scrollIntoView({block:'center'});
   let done=false;
   const request=crypto.randomUUID();
   function receive(e){
     if(e.source===frame.contentWindow&&e.origin===host&&e.data?.kind==='cx-bottom-ok'&&e.data.request===request)done=true;
   }
   addEventListener('message',receive);
   try{
     button.textContent=label+' · 滑到底部并确认';
     for(let i=0;i<80&&!done&&generation===id;i++){
       frame.contentWindow?.postMessage({kind:'cx-bottom',request},host);
       await delay(200);
     }
     if(id===generation&&!done)throw Error(label+' 未确认到底');
   }finally{removeEventListener('message',receive)}
 }
 function playVideo(v){
   const speed=()=>{try{v.playbackRate=2}catch{}};
   speed();
   v.addEventListener('playing',speed,{once:true});
   v.play().catch(()=>{});
 }
 let active=Number(sessionStorage.getItem(key))>Date.now(), timer;
 const visible=e=>e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
 function videos(doc){
   const list=[];
   for(const el of doc.querySelectorAll('iframe,video')){
     if(!visible(el))continue;
     if(el.tagName==='VIDEO')list.push(el);
     else if(el.contentDocument)list.push(...videos(el.contentDocument));
   }
   return list;
 }
 function stop(msg){
   generation++;active=false;reviewing=false;
   clearInterval(timer);
   sessionStorage.removeItem(key);
   button.textContent=msg+' · 开始连播 1.3.11';
 }
 let reviewing=false,reviewWatcher;
 async function submitPractice(doc,source,ticket){
   const alive=()=>ticket===generation&&active&&reviewing&&root()===source;
   let submit;
   button.textContent='正在查找交卷按钮';
   for(let i=0;i<20&&alive();i++){
     submit=practiceSubmitButton(doc,visible);
     if(submit)break;
     if(i===0)[...doc.querySelectorAll('.singleQuesId')].pop()?.scrollIntoView({block:'end'});
     await delay(300);
   }
   if(!alive())return;
   if(!submit)return stop('未找到唯一可用的交卷按钮，未提交');
   const lock=key+':submitted:'+new URLSearchParams(doc.location.search).get('workId');
   // 1.3.10 stored '1' before the confirmation dialog. Only retry a fresh pending form.
   if(sessionStorage.getItem(lock)==='1'&&doc.readyState==='complete'&&practiceReady(doc)&&
      ![document,source,doc].some(d=>practiceConfirm(d,visible)))sessionStorage.removeItem(lock);
   if(sessionStorage.getItem(lock))return stop('已尝试过提交，请核对结果');
   button.textContent='正在自动提交章节练习';
   if(!alive())return;
   if(!submit.isConnected||!practiceReady(doc))return stop('答题状态已变化');
   sessionStorage.setItem(lock,'attempted');
   submit.click();
   let confirmed=false;
   for(let i=0;i<50&&alive();i++){
     await delay(400);
     if(!alive())return;
     const docs=[source,...frames(source).map(f=>f.contentDocument).filter(Boolean)];
     if(docs.some(d=>/章节测验\s*已完成/.test(d.body?.innerText||''))||
       source.querySelector('iframe[src*="/modules/work/"]')?.closest('.ans-job-finished')){
       advance();return;
     }
     if(confirmed)continue;
     const matches=[document,...docs].map(d=>practiceConfirm(d,visible)).filter(Boolean);
     if(matches.length===1&&alive()){
       confirmed=true;
       matches[0].click();
       button.textContent='等待平台确认完成';
     }
   }
   if(alive())stop('请核对提交结果，未重复提交');
 }
 function review(){
   reviewing=true;
   const source=root();
   const ticket=generation;
   const chapter=()=>[location.href,document.querySelector('[id^=dct].active')?.title].join('|');
   const initial=chapter();
   const follow=setInterval(()=>{
     if(!active||!reviewing||ticket!==generation||follow!==reviewWatcher){
       clearInterval(follow);return;
     }
     if(root()&&root()!==source&&chapter()!==initial){
       clearInterval(follow);
       clearInterval(timer);
       reviewing=false;
       retry.hidden=true;
       start();
     }
   },500);
   reviewWatcher=follow;
   clearInterval(timer);
   const seen=new WeakSet();
   let tries=0,n=0,stable=0,last=0;
   button.textContent='查找选择题 · 点击取消';
   timer=setInterval(()=>{
     if(document.hidden)return;
     let total=0,selected=0;
     const doc=root();
     try{
       if(doc){
         for(const d of [doc,...frames(doc).map(f=>f.contentDocument).filter(Boolean)]){
           if(d.readyState!=='complete')continue;
           n+=fillChoices(d,seen);
           const [count,checked]=customState(d);
           total+=count;selected+=checked;
         }
       }
     }catch{ return stop('练习页发生变化，请重试') }
     tries++;
     stable=total===last?stable+1:0;
     last=total;
     if(total)button.textContent='已识别 '+total+' 题，准备提交 · 点击取消';
     if(total&&selected===total&&stable>=1||tries>=30){
       clearInterval(timer);
       if(!total&&!n){
         reviewing='retry';
         button.textContent='未找到题目 · 点击重试';retry.hidden=false;retry.textContent='继续下一节';retry.onclick=()=>{retry.hidden=true;advance()};
         return;
       }
       const tests=[doc,...frames(doc).map(f=>f.contentDocument).filter(Boolean)].filter(d=>d.body&&practiceReady(d));
       if(tests.length===1&&practiceCourses.includes(courseId)&&
          new URLSearchParams(tests[0].location.search).get('workId')){
         submitPractice(tests[0],source,ticket).catch(()=>{if(ticket===generation)stop('请核对练习状态')});
         return;
       }
       const message=total?'识别 '+total+' 题，确认选中 '+selected+' 题':'已选 '+n+' 题';
       stop(message+' · 题型或提交条件不匹配，未交卷');
     }
   },700);
 }
 function advance(){
     const reviewingBeforeAdvance=!!reviewing;
     reviewing=false;
     const before=document.querySelector('#iframe')?.contentDocument;
     const nav=document.querySelector('#prevNextFocusNext');
     if(!visible(nav)||nav.matches(':disabled,[aria-disabled=true]'))return stop('本节已播完');
     sessionStorage.setItem(key,String(Date.now()+30000));
     clearInterval(timer);
     button.textContent='等待下一节 · 关闭连播';
     const fromReview=reviewingBeforeAdvance;
     let confirmed=false;
     nav.click();
     timer=setInterval(()=>{
       if(fromReview&&!confirmed&&document.querySelector('#mainid')?.innerText.includes('当前章节还有任务点未完成，是否去完成？')){
         const links=[...document.querySelectorAll('#mainid a')].filter(a=>visible(a)&&a.innerText.trim()==='下一节');
         if(links.length===1){confirmed=true;links[0].click();return}
       }
       if(root()&&root()!==before){clearInterval(timer);timer=setTimeout(start,100)}
       else if(Number(sessionStorage.getItem(key))<Date.now())stop('请检查下一节');
     },800);
 }
 function start(){
   const id=++generation;
   sessionStorage.removeItem(key);
   active=true;
   button.title="";
   button.textContent='正在识别章节 · 点击停止';
   prepare(id).catch(err=>{if(id===generation)stop(err.message)});
 }
 function lessonImages(d){
   return [...d.querySelectorAll('img')].filter(img=>{
     if(!visible(img)||img.closest('button,.ans-job-icon,[aria-hidden="true"]'))return false;
     const rect=img.getBoundingClientRect();
     return (rect.width>=120&&rect.height>=60)||img.naturalWidth>=240||
       (!img.naturalWidth&&/\.(png|jpe?g|webp|gif)$/i.test(img.title||img.alt));
   });
 }
 async function prepare(id){
   const check=()=>{
     if(id!==generation)throw Error('已停止');
     if(page&&page!==root())throw Error('页面已切换');
   };
   let page=null,plan=[];
   for(let i=0;i<30;i++){
     await delay(500);
     check();
     const doc=root();
     if(doc?.readyState!=='complete'||!doc.body)continue;
     if(!doc.body.innerText.trim()&&!doc.querySelector('img,iframe,video,.singleQuesId'))continue;
     const activeTab=document.querySelector('[id^=dct].active');
     const tab=(activeTab?.title||activeTab?.innerText||'').replace(/^\s*\d*\s*/,'').trim();
     if(tab==='视频学习'){
       if(![...doc.querySelectorAll('iframe,video')].some(e=>moduleType(e)==='视频'&&visible(e)))continue;
     }else await delay(1500);
     if(doc!==root())continue;
     page=doc;check();
     plan=lessonPlan(page,lessonImages(page),visible,tab);
     if(plan.length||page.querySelector('.ans-job-finished'))break;
     page=null;
   }
   if(!page)throw Error('未识别到正文，请检查页面');
   const names=[...new Set(plan.map(x=>x.type))];
   button.title='本页包含 '+names.join('、');
   button.textContent=(names.join(' / ')||'任务已完成')+' · 点击停止';
   const clips=plan.filter(t=>t.type==='视频');
   let imageNo=0;
   const imageCount=plan.filter(t=>t.type==='图片').length;
   async function show(label,seconds){
     while(seconds>0){
       check();
       button.textContent=label+' · '+seconds+' 秒 ｜ 停止';
       await delay(1000);
       if(!document.hidden)seconds--;
     }
   }
   const decks=[...page.querySelectorAll('iframe')].filter(f=>moduleType(f)==='课件');
   const unfinished=()=>[...page.querySelectorAll('.ans-job-icon,iframe[module="insertbbs"]')].some(e=>visible(e)&&!e.closest('.ans-job-finished'));
   let replied=false;
   for(const task of plan){
     check();
     const el=task.node;
     if(!el.isConnected)throw Error('内容变化，请重新识别');
     if(el.closest('.ans-job-finished'))continue;
     if(task.type==='正文'){if(!decks.length)await show('正文阅读',1);continue}
     el.scrollIntoView({block:'center'});
     if(task.type==='图片'){
       for(let n=0;n<30&&(!el.complete||!el.naturalWidth);n++){check();await delay(500)}
       if(!el.complete||!el.naturalWidth)throw Error('图片加载失败');
       await show('图片 '+(++imageNo)+'/'+imageCount+' '+(el.title||el.alt||'').slice(0,22),1);
       continue;
     }
     if(task.type==='讨论'){
       if(!discussionCourses.includes(courseId))return stop('请自行参与讨论');
       await runDiscussion(page,()=>id===generation&&root()===page,msg=>button.textContent=msg);
       replied=true;continue;
     }
     if(task.type==='练习')return practiceCourses.includes(courseId)?review():stop('请自行完成练习');
     if(task.type==='课件'){
       const label='课件 '+(decks.indexOf(el)+1)+'/'+decks.length;
       let reader;
       for(let i=0;i<60&&!reader;i++){
         check();
         const doc=el.contentDocument;
         const pan=doc?.querySelector('iframe#panView');
         if(pan?.contentWindow&&pan.getBoundingClientRect().height>0)reader=pan;
         else if(doc)reader=frames(doc).find(f=>!f.contentDocument&&f.getBoundingClientRect().height>0);
         if(!reader){
           button.textContent=label+' · 等待加载 '+Math.ceil((60-i)/2)+' 秒';
           await delay(500);
         }
       }
       if(!reader)throw Error(label+' 未找到可见阅读器');
       await slides(reader,id,label);
       check();
       continue;
     }
     const media=()=>el.tagName==='VIDEO'?[el]:el.contentDocument?videos(el.contentDocument):[];
     for(let i=0;i<25&&!media().length;i++){check();await delay(500)}
     if(!media().length)throw Error(task.type==='视频'?'视频未加载':'未知嵌入内容，请检查');
     for(const v of media()){
       check();
       if(v.ended)continue;
       playVideo(v);
       while(!v.ended){
         await delay(800);check();
         if(!v.isConnected||v.error)throw Error('视频加载中断');
         button.textContent=(v.paused?'请手动播放或检查弹窗':'视频 '+(clips.indexOf(task)+1)+'/'+clips.length+' · '+v.playbackRate+'×')+' ｜ 停止';
       }
     }
   }
   check();
   for(let i=0;i<10&&unfinished();i++){
     button.textContent='等待任务完成标记 ｜ 停止';
     await delay(1000);check();
   }
   if(unfinished()){
     const k=key+':verify:'+location.pathname+location.search.split('&')[0];
     if(replied&&!sessionStorage.getItem(k)){
       sessionStorage.setItem(k,'1');
       sessionStorage.setItem(key,String(Date.now()+30000));
       location.reload();return;
     }
     throw Error('仍有未完成任务，请核对');
   }
   advance();
 }
 const retry=document.createElement('button');
 retry.type='button';
 retry.style.cssText=button.style.cssText;
 retry.style.bottom='82px';
 retry.textContent='重新检查本页练习';
 retry.hidden=true;
 document.documentElement.append(retry);
 retry.onclick=()=>{retry.hidden=true;review()};
 new MutationObserver(()=>{
   if(reviewing==='retry')return;
   retry.hidden=reviewing!=='ready';
   retry.textContent='重新检查本页练习';
   retry.onclick=()=>{retry.hidden=true;review()};
 }).observe(button,{childList:true});
 button.onclick=()=>reviewing==='retry'?review():reviewing==='ready'?advance():active?stop('已关闭'):start();
 if(active)start();else stop('章节助手');
})();
