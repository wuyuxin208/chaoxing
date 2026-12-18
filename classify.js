// Limit classification to the lesson body. The sidebar contains unrelated lesson names.
function moduleType(el){
 const tag=el.tagName;
 if(tag==='VIDEO')return '视频';
 if(tag==='IMG')return '图片';
 if(tag!=='IFRAME')return '练习';
 const mod=(el.getAttribute('module')||'').toLowerCase();
 const path=(el.getAttribute('src')||'').split('?')[0].toLowerCase();
 if(mod==='insertbbs'||path.includes('/modules/insertbbs/'))return '讨论';
 if(mod==='video'||path.includes('/modules/video/'))return '视频';
 if(['pdf','ppt','doc'].includes(mod)||el.classList.contains('insertdoc-online-ppt')||/\/modules\/(pdf|ppt|doc)\//.test(path))return '课件';
 if(mod==='work'||path.includes('/modules/work/'))return '练习';
 return '未知';
}
function lessonPlan(doc,images,visible,tab=""){
 const tasks=[];
 const add=(type,node)=>tasks.push({type,node});

 const set=new Set(images);
 for(const el of doc.querySelectorAll('iframe,video,img,.singleQuesId,.TiMu,.questionLi,input[type=radio]')){
   if(!visible(el)||el.closest('.ans-job-finished'))continue;
   if(el.tagName==='IMG'&&(!set.has(el)||el.closest('.singleQuesId,.TiMu,.questionLi')))continue;
   const kind=moduleType(el);
   if(['讨论','练习'].includes(kind)&&tasks.some(x=>x.type===kind))continue;
   add(kind,el);
 }
 const hasVideo=tasks.some(t=>t.type==='视频');
 if(tab==='视频学习'||hasVideo){
   const clips=tasks.filter(t=>t.type==='视频');
   return clips.concat(tasks.filter(t=>t.type!=='视频'&&(t.type!=='图片'||t.node.closest('.ans-attach-ct'))));
 }
 if(!tasks.length&&doc.body.innerText.trim()&&!doc.querySelector('.ans-job-finished'))add('正文',doc.body);
 return tasks;
}
