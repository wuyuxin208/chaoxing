function customState(doc){
 const rows=[...doc.querySelectorAll('.singleQuesId')].filter(q=>q.getClientRects().length);
 const selected=rows.filter(q=>q.querySelector('input:checked,[aria-checked="true"],li.selected,.num_option.check_answer,.num_option.checked,.num_option.selected,.num_option.active,.num_option.check_answer_dx'));
 return [rows.length,selected.length];
}
function fillChoices(doc,attemptedQuestions){
 for(const q of doc.querySelectorAll('.singleQuesId')){
   if(attemptedQuestions.has(q)||! /【(判断题|单选题|多选题)】/.test(q.innerText))continue;
   const options=[...q.querySelectorAll('.Zy_ulTop li label .num_option')];
   if(options.length<2||options.length>10||options.some(x=>!x.getClientRects().length||
     !/^num_option choice[0-9]+$/.test(x.className.trim())||
     x.closest('li').matches('.active,.selected,.checked,[aria-checked=true]')))continue;
   attemptedQuestions.add(q);
   options[Math.floor(Math.random()*options.length)].closest('li').click();
 }
 const groups=new Map();
 for(const x of doc.querySelectorAll('input[type=radio],input[type=checkbox]')){
   const box=x.closest('.questionLi,.question-item,.TiMu,.question-item-wrap,.singleQuesId,.ans-cc-quiz-question,fieldset,[role=radiogroup]');
   if(!box&&!x.name)continue;
   const key=box||x.name;
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(x);
 }
 let count=0;
 for(const items of groups.values()){
   if(items.length<2||items.length>10||items.some(x=>x.checked||x.matches(':disabled')||x.type!==items[0].type))continue;
   if(!items.every(x=>x.getClientRects().length||x.labels?.[0]?.getClientRects().length))continue;
   if(items[0].type==='checkbox'&&!items[0].closest('.questionLi,.question-item,.TiMu,.singleQuesId,.ans-cc-quiz-question'))continue;
   const x=items[Math.floor(Math.random()*items.length)];
   x.click();
   if(x.checked)count++;
 }
 return count;
}
