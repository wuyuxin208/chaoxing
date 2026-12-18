function practiceReady(doc){
 const text=doc.body.innerText;
 const count=Number(text.match(/题量\s*[:：]?\s*(\d+)/)?.[1]);
 const rows=[...doc.querySelectorAll('.singleQuesId')];
 return /章节测验\s*(待完成|未完成|未提交)/.test(text)&&count>0&&count===rows.length&&rows.every(q=>{
   const type=q.innerText.match(/【(判断题|单选题|多选题)】/)?.[1];
   if(!type)return false;
   const selected=new Set([...q.querySelectorAll('[aria-checked=true],li.selected,.num_option.check_answer,.num_option.checked,.num_option.selected,.num_option.active,.num_option.check_answer_dx,input:checked')].map(x=>x.closest('li')||x));
   return type==='多选题'?selected.size>0:selected.size===1;
 });
}
function practiceSubmitButton(doc,visible){
 const controls='button,a,[role=button],input[type=submit],input[type=button],[onclick]';
 const hits=new Set();
 for(const e of doc.querySelectorAll(controls+',div,span')){
   const target=e.closest(controls)||e;
   if(!visible(target)||target.closest(':disabled,[aria-disabled=true],.disabled,[hidden]'))continue;
   const label=(target.innerText||target.value||target.getAttribute('aria-label')||target.title||'').replace(/[\s\u200b]/g,'');
   if(/^(提交(答案|试卷|测验|练习)?|交卷|确认提交|立即提交)([（(]已答完[）)])?$/.test(label))hits.add(target);
 }
 const leaf=[...hits].filter(e=>![...hits].some(other=>other!==e&&e.contains(other)));
 const buttons=leaf.filter(e=>e.matches(controls));
 return buttons.length===1?buttons[0]:leaf.length===1?leaf[0]:null;
}

function practiceConfirm(doc,visible){
 const controls='#popok,button,a,[role=button],input[type=button],input[type=submit],[onclick]';
 const found=new Set();
 for(const el of doc.querySelectorAll(controls+',span,div')){
   if(!visible(el))continue;
   const label=(el.innerText||el.value||el.getAttribute('aria-label')||'').replace(/\s/g,'');
   if(!/^(提交|确定|确认|确认提交)$/.test(label))continue;
   const ok=el.closest(controls)||el;
   if(ok.closest(':disabled,[aria-disabled=true],.disabled')||!visible(ok))continue;
   let box=ok.parentElement;
   for(let i=0;i<8&&box;i++,box=box.parentElement){
     const msg=(box.innerText||'').replace(/[\s×✕]/g,'');
     if(/^(提示)?(确认|确定)提交[?？](取消(提交|确定|确认|确认提交)|(提交|确定|确认|确认提交)取消)?$/.test(msg)){
       found.add(ok);break;
     }
   }
 }
 return found.size===1?[...found][0]:null;
}
