// Batch-scoped coach grouping: common missing skills, maximum three groups and drill targets.
(async()=>{
 const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],results=[];
 const assert=(name,ok)=>{results.push({name,passed:!!ok});if(!ok)throw Error(name)},click=s=>{const e=$(s);if(!e)throw Error('Missing '+s);e.click()},role=id=>{click('#acctBtn');click('#acctMenu [data-id="'+id+'"]')},members=()=>all('[data-day-student]').map(e=>e.dataset.dayStudent),set=(s,v)=>{const e=$(s);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))};
 try{
  state=dryRun();state.students=state.students.slice(0,3);state.students.forEach((st,i)=>st.attempts=[{date:state.today,level:'spark',scores:Object.fromEntries(videosOf('spark').map(v=>[v.id,i===0||!v.id.startsWith(i===1?'airtoss.':'keeplift.')?95:0]))}]);invalidate();role('c1');click('#nav [data-v="dayplan"]');
  assert('Mixed displayed levels share one common missing skill',ev(S('d0')).level!==ev(S('d1')).level&&all('.day-badge-group').length===1&&$('.day-badge-group').dataset.dayBadge==='gripchange'&&members().length===3);
  assert('The common target is unassessed for every grouped player',members().every(id=>!ev(S(id)).sk.gripchange.earned&&!ev(S(id)).sk.gripchange.history.length));
  assert('Grouping never exceeds three and lists each learner once',all('.day-badge-group').length<=3&&new Set(members()).size===members().length);
  assert('Coach sees the drill and its teaching target',$('.coaching-drill-name').textContent.includes('Alternate air toss')&&$('.day-badge-standard').textContent===SK.gripchange.std);
  assert('Original badge artwork is retained',$('.day-badge-art img').src.includes('05-grip-change.png'));
  click('[data-act="absent"][data-id="d1"]');assert('Absent learners leave only the selected batch groups',!members().includes('d1')&&members().length===2);click('[data-act="absent"][data-id="d1"]');assert('Returning learner rejoins the shared focus',members().length===3);
  click('[data-day-student="d0"]');assert('Player row opens its preserved profile',$('#modal h2').textContent==='Aarav Kumar');click('#modal [data-act="close"]');
  role('admin');const added=saveBatch({name:'Later practice',coachId:'c1',venue:'mal',days:[1,3,5],start:'18:00',end:'19:00'});assert('A real second time slot can be added',added.ok);assert('Student batch assignment is explicit',assignStudentBatch('d2',added.batch.id));role('c1');click('#nav [data-v="dayplan"]');
  assert('Default slot excludes the later-batch learner',members().length===2&&!members().includes('d2'));
  set('#dayBatch',added.batch.id);assert('Switching slots changes the presence roster and groups',members().join(',')==='d2'&&all('[data-act="absent"]').length===1&&$('#main').textContent.includes('6 pm–7 pm'));
  assert('Single-player actual session is not fabricated into a larger group',all('.day-badge-group').length===1&&members().length===1);
  const st=S('d2');st.attempts=LEVELS.map(L=>({date:state.today,level:L.id,scores:Object.fromEntries(videosOf(L.id).map(v=>[v.id,95]))}));invalidate();render();assert('Completed learners retain continued practice within the three-group cap',all('.day-badge-group').length<=3&&members().join(',')==='d2'&&!!$('.day-badge-complete')&&all('[data-day-kind="continued-practice"]').length===1);
  click('[data-act="absent"][data-id="d2"]');assert('Empty selected session shows no invented groups',members().length===0&&all('.day-badge-group').length===0&&$('#main').textContent.includes('Nobody marked present'));
  return {passed:results.length,failed:0,results};
 }catch(error){return {passed:results.filter(r=>r.passed).length,failed:1,error:error.message,results};}
})();
