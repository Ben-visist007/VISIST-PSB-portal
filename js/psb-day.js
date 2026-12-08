// Assessment day screen: the Academy Assessment Portal's assessment workflow, inside PSB.
//   Players (roster + recording coach) → Attendance → Recording → Reports
// Videos are recorded in the SmartAssessments app; this screen uses the same backend calls as
// the Assessment Portal (docs/backend-integration.md). Also serves the player profile's Videos tab.
// Uses the workspace's globals (COACHES, CO, VE, S, levelForDate, fmt, ic, toast, …) at call time only.
(function(root){
'use strict';
const A=root.PSBApi,api=A.api;
const APP={ios:'https://apps.apple.com/in/app/smartassessments/id6766214147',android:'https://play.google.com/store/apps/details?id=ai.visist.smartassessments'};
const TABS=[['players','Players'],['attendance','Attendance'],['recording','Recording'],['reports','Reports']];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
const icon=(n,s=14)=>typeof ic==='function'?ic(n,s):'';
const say=t=>typeof toast==='function'?toast(t):console.log(t);
const dl='<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2v8M4.5 6.5 8 10l3.5-3.5M3 13h10"/></svg>';
const safeUrl=u=>/^https?:\/\//i.test(String(u||''))?String(u):'';
const fmtDay=(d,o)=>typeof fmt==='function'?fmt(d,o):d;
const isPhoto=name=>/profile\s*pic/i.test(String(name||''));

const D={open:false,id:null,date:null,venue:null,tab:null,a:null,meta:null,review:null,reviewError:'',marks:{},dirty:new Set(),
  error:'',busy:'',confirm:null,ack:false,genRows:new Set(),makeUpDate:'',updated:null,tick:0,timers:{},returnFocus:null};

/* ---------------- helpers ---------------- */
const dayState=()=>A.dayState(D.a);
const closed=()=>A.attendanceClosed(D.a);
const gated=()=>!!D.meta?.attendanceSession;
const parts=()=>D.meta?.participants||[];
const present=()=>parts().filter(p=>A.captureStatus(p)!=='Absent');
function levelOf(){
  const L=typeof levelForDate==='function'?levelForDate(D.date,D.venue):null;if(L)return L;
  return (typeof LEVELS!=='undefined'?LEVELS:[]).find(l=>new RegExp('\\b'+l.name+'\\b').test(D.a?.name||''))||null;
}
function recordingCoach(){const c=D.a?.attendanceData?.coach;return c&&(c.exists||c.coachId)?c:null}
const coachChoices=()=>(typeof COACHES!=='undefined'?COACHES:[]).filter(c=>!c.placeholder&&c.phone?.number);
const studentOf=p=>typeof S==='function'&&p?.userId?S(String(p.userId)):null;
function stepDone(t){
  const s=dayState();
  if(t==='players')return parts().length>0&&!!recordingCoach();
  if(t==='attendance')return closed()||A.stateAtLeast(s,'RECORDING_IN_PROGRESS');
  if(t==='recording')return A.stateAtLeast(s,'RECORDING_COMPLETE')||(present().length>0&&present().every(p=>A.captureStatus(p)==='Complete'));
  return s==='ASSESSMENTS_COMPLETE';
}
function defaultTab(){
  const s=dayState();
  if(A.stateAtLeast(s,'RECORDING_COMPLETE'))return 'reports';
  if(closed()||s==='RECORDING_IN_PROGRESS')return 'recording';
  return parts().length&&recordingCoach()?'attendance':'players';
}
/** Upcoming days of the same level at this venue (for booking absent players). */
function nextDays(){
  const L=levelOf();if(!L||typeof levelForDate!=='function'||typeof addDays!=='function')return [];
  const out=[];let d=addDays(D.date>state.today?D.date:state.today,1);
  for(let i=0;i<150&&out.length<4;i++){if(levelForDate(d,D.venue)?.id===L.id&&!PSBLive.locked?.(d,D.venue))out.push(d);d=addDays(d,1)}
  return out;
}

/* ---------------- open / load / close ---------------- */
function host(){let h=$('psbDay');if(!h){h=document.createElement('div');h.id='psbDay';h.className='modal psb-day-modal';h.hidden=true;document.body.appendChild(h)}return h}
async function open(date,venue){
  const e=root.PSBLive?.entry(date,venue);
  if(!e){say('No players are booked at this venue on that day yet.');return}
  clearTimers();
  Object.assign(D,{open:true,id:e.id,date,venue,tab:null,a:null,meta:null,review:null,reviewError:'',marks:{},dirty:new Set(),error:'',busy:'',confirm:null,ack:false,genRows:new Set(),makeUpDate:'',updated:null,tick:0,returnFocus:document.activeElement});
  host().hidden=false;document.body.classList.add('portal-modal-open');draw();
  await load(true);
  $('psbDayTitle')?.focus();
  D.timers.poll=setInterval(poll,5000);
}
function close(){
  if(!D.open)return;flushMarks();clearTimers();D.open=false;host().hidden=true;host().innerHTML='';
  if($('modal')?.hidden!==false)document.body.classList.remove('portal-modal-open');
  try{D.returnFocus?.focus?.()}catch(_){}
}
function clearTimers(){clearInterval(D.timers.poll);clearTimeout(D.timers.marks)}
async function load(first){
  try{
    const [a,meta]=await Promise.all([api.assessment(D.id),api.participantsFull(D.id)]);
    if(!D.open)return;
    D.a=a;D.meta=meta;D.error='';
    for(const p of meta.participants){
      if(D.dirty.has(p.participantId))continue;
      const s=String(p.attendanceStatus||'').toUpperCase();D.marks[p.participantId]=s==='PRESENT'||s==='ABSENT'?s:'UNMARKED';
    }
    if(first||!D.tab)D.tab=defaultTab();
    if(A.stateAtLeast(dayState(),'RECORDING_COMPLETE')||D.tab==='reports')await loadReview();
    D.updated=new Date();root.PSBLive?.noteDay(D.date,D.venue,a);
  }catch(e){
    if(e.status===401){close();root.PSBLive?.sessionEnded();return}
    if(e.status===404){D.error='This assessment day no longer exists on the server.'}else D.error=e.message;
  }
  draw();
}
async function loadReview(){try{D.review=await api.reviewStatus(D.id);D.reviewError=''}catch(e){D.reviewError=e.message}}
function poll(){
  if(!D.open||D.busy||D.confirm)return;
  const a=document.activeElement;if(a&&host().contains(a)&&a.matches('input,select,textarea'))return;
  D.tick++;
  const generating=(D.review?.participants||[]).some(r=>r.matchReviewStatus==='generating')||D.genRows.size>0;
  if(generating||D.tick%3===0)load(false);
}

/* ---------------- drawing ---------------- */
function draw(){
  if(!D.open)return;
  const h=host(),body=h.querySelector('.day-body'),y=body?body.scrollTop:0;
  h.innerHTML=dialogHTML();
  const nb=h.querySelector('.day-body');if(nb)nb.scrollTop=y;
}
function dialogHTML(){
  const L=levelOf(),v=typeof VE!=='undefined'?VE[D.venue]:null,st=D.a?A.dayStage(D.a):null;
  const head=`<div class="dh"><div class="grow"><div class="eyebrow">Assessment day</div>
    <h2 id="psbDayTitle" tabindex="-1">${L?`<span class="lvl ${L.id}"><i></i>${esc(L.name)}</span> `:''}${esc(v?.name||'Venue')}</h2>
    <div class="muted day-sub">${esc(fmtDay(D.date,{weekday:'long',day:'numeric',month:'long',year:'numeric'}))}${D.a?` · ${esc(root.PSBLive?.moduleName(D.a.assessmentType)||D.a.assessmentType||'')}`:''}${D.meta?` · ${parts().length} ${parts().length===1?'player':'players'}`:''}</div></div>
    ${st?`<span class="day-stage s-${st.key}">${esc(st.label)}</span>`:''}
    <button class="x" data-day="close" aria-label="Close">${icon('close')||'×'}</button></div>`;
  if(D.error&&!D.a)return `<div class="dialog psb-day" role="dialog" aria-modal="true" aria-labelledby="psbDayTitle">${head}<div class="db"><p class="live-msg" role="alert">${esc(D.error)}</p><button class="btn" data-day="refresh">Try again</button></div></div>`;
  if(!D.a)return `<div class="dialog psb-day" role="dialog" aria-modal="true" aria-labelledby="psbDayTitle">${head}<div class="db"><div class="live-loading" role="status"><span class="live-spin" aria-hidden="true"></span>Loading the day…</div></div></div>`;
  const steps=`<div class="day-steps" role="tablist" aria-label="Assessment day steps">${TABS.map(([t,l],i)=>{const done=stepDone(t),on=D.tab===t;
    return `<button role="tab" aria-selected="${on}" class="day-step ${on?'on':''} ${done?'done':''}" data-day="tab" data-t="${t}"><span class="day-step-n" aria-hidden="true">${done?icon('check',12):i+1}</span>${l}</button>`}).join('')}</div>`;
  const body={players:playersHTML,attendance:attendanceHTML,recording:recordingHTML,reports:reportsHTML}[D.tab]();
  return `<div class="dialog psb-day" role="dialog" aria-modal="true" aria-labelledby="psbDayTitle">${head}${steps}
    ${D.error?`<p class="live-msg day-error" role="alert">${esc(D.error)}</p>`:''}
    <div class="db day-body" role="tabpanel">${body}</div></div>`;
}
function appCard(){
  return `<div class="day-app"><div class="grow"><b>Record with the SmartAssessments app</b>
    <p class="muted">The recording coach signs in, opens this day and records each player’s skills. Videos show up in Recording as they upload.</p></div>
    <div class="day-app-links"><a class="btn sm" href="${APP.ios}" target="_blank" rel="noopener">App Store</a><a class="btn sm" href="${APP.android}" target="_blank" rel="noopener">Google Play</a></div></div>`;
}
function playersHTML(){
  const c=recordingCoach(),choices=coachChoices(),locked=A.dayLocked(D.a),editable=!A.stateAtLeast(dayState(),'RECORDING_COMPLETE');
  const sel=c?.coachId?String(c.coachId):'';
  const coachCard=`<div class="card day-card"><div class="day-card-head"><h3>Recording coach</h3>${c?'<span class="pill ok">Linked</span>':'<span class="pill danger">Not linked</span>'}</div>
    <p class="muted">${c?`${esc(c.name||'This coach')} records this day in the app.`:'Link a coach so this day can be recorded in the app.'}</p>
    ${choices.length?`<label class="visually-hidden" for="dayCoach">Recording coach</label><select id="dayCoach" ${editable&&!D.busy?'':'disabled'}>${sel?'':'<option value="">Choose a coach</option>'}${choices.map(x=>`<option value="${esc(x.id)}" ${x.id===sel?'selected':''}>${esc(x.name)} · ${esc(x.title||'')}</option>`).join('')}</select>`
      :'<p class="live-msg">Add a coach with a mobile number in Coaches &amp; venues first.</p>'}</div>`;
  const rows=parts().map(p=>{const s=studentOf(p),coach=s&&typeof CO!=='undefined'?CO[s.coachId]:null;
    return `<tr><td><b>${esc(s?.name||p.name)}</b></td><td class="num" data-label="Phone">${esc(p.phone)}</td><td class="num" data-label="Age">${esc(p.age??s?.age??'–')}</td><td data-label="Gender">${esc(p.gender==='M'?'Male':p.gender==='F'?'Female':p.gender||s?.gender||'–')}</td><td data-label="Coach">${esc(coach?.name||'–')}</td></tr>`}).join('');
  return `${coachCard}${appCard()}
    <div class="card day-card"><div class="day-card-head"><h3>Players</h3><span class="muted">${parts().length}</span><span class="grow"></span>
      ${locked?'':`<button class="btn sm" data-day="editRoster">${icon('plus',13)}Add or remove players</button>`}</div>
      ${locked?'<p class="muted">The player list is locked because attendance is closed.</p>':''}
      ${parts().length?`<div class="day-table-wrap"><table class="day-table"><thead><tr><th>Player</th><th>Phone</th><th>Age</th><th>Gender</th><th>Coach</th></tr></thead><tbody>${rows}</tbody></table></div>`:'<div class="empty">No players booked yet.</div>'}</div>`;
}
function attendanceHTML(){
  if(!gated())return `<div class="card day-card"><h3>Attendance</h3><p class="muted">This day doesn’t use attendance: recording is open for every player.</p></div>`;
  const list=parts(),marks=list.map(p=>D.marks[p.participantId]||'UNMARKED'),pr=marks.filter(m=>m==='PRESENT').length,ab=marks.filter(m=>m==='ABSENT').length,un=marks.length-pr-ab;
  if(closed()){
    const absent=list.filter(p=>A.captureStatus(p)==='Absent'),days=nextDays();
    if(!D.makeUpDate||!days.includes(D.makeUpDate))D.makeUpDate=days[0]||'';
    const already=absent.filter(p=>{const s=studentOf(p);return s&&D.makeUpDate&&(state.plans[D.makeUpDate]||[]).includes(s.id)}).length;
    return `<div class="card day-card"><div class="day-card-head"><h3>Attendance closed</h3><span class="pill ok">Recording open</span></div>
      <div class="day-stats"><div><b class="num">${list.length-absent.length}</b><span>Present</span></div><div><b class="num">${absent.length}</b><span>Absent</span></div></div>
      ${absent.length?`<div class="day-chips">${absent.map(p=>`<span class="chip">${esc(studentOf(p)?.name||p.name)}</span>`).join('')}</div>
        <div class="day-makeup"><b>Book absent players on another ${esc(levelOf()?.name||'')} day</b>
        ${days.length?`<div class="day-makeup-row"><label class="visually-hidden" for="dayMakeUpDate">Day for absent players</label><select id="dayMakeUpDate">${days.map(d=>`<option value="${d}" ${d===D.makeUpDate?'selected':''}>${esc(fmtDay(d,{weekday:'short',day:'numeric',month:'short'}))}</option>`).join('')}</select>
          <button class="btn primary sm" data-day="bookAbsent" ${already>=absent.length||D.busy?'disabled':''}>${already>=absent.length?'All booked':'Book '+(absent.length-already)+' '+(absent.length-already===1?'player':'players')}</button></div>
          <small class="muted">They join that day’s player list at ${esc(VE[D.venue]?.name||'this venue')}.</small>`:'<p class="muted">There’s no upcoming day for this level at this venue.</p>'}</div>`:'<p class="muted">Everyone was present.</p>'}</div>`;
  }
  const rows=list.map(p=>{const m=D.marks[p.participantId]||'UNMARKED',name=esc(studentOf(p)?.name||p.name);
    return `<div class="day-att-row"><span class="grow"><b>${name}</b><small class="num">${esc(p.phone)}</small></span>
      <div class="seg" role="group" aria-label="Attendance for ${name}"><button class="${m==='PRESENT'?'on':''}" aria-pressed="${m==='PRESENT'}" data-day="mark" data-p="${esc(p.participantId)}" data-s="PRESENT">Present</button><button class="${m==='ABSENT'?'on':''}" aria-pressed="${m==='ABSENT'}" data-day="mark" data-p="${esc(p.participantId)}" data-s="ABSENT">Absent</button></div></div>`}).join('');
  const confirm=D.confirm==='close'?`<div class="banner day-confirm" role="alert"><span class="grow"><b>Close attendance?</b> ${pr} present, ${ab} absent. The player list locks and recording opens in the app.</span>
      <button class="btn primary sm" data-day="closeConfirm" ${D.busy?'disabled':''}>${D.busy==='close'?'Closing…':'Close attendance'}</button><button class="btn sm" data-day="cancel">Cancel</button></div>`:'';
  return `<div class="card day-card"><div class="day-card-head"><h3>Take attendance</h3><span class="muted">${pr} present · ${ab} absent${un?` · ${un} not marked`:''}</span><span class="grow"></span>
      ${list.length?'<button class="btn sm" data-day="allPresent">Mark all present</button>':''}</div>
      ${list.length?`<div class="day-att">${rows}</div>`:'<div class="empty">Add players first.</div>'}
      ${confirm}
      ${list.length&&!D.confirm?`<div class="day-actions"><button class="btn primary" data-day="closeAsk" ${un||!recordingCoach()?'disabled':''}>Close attendance &amp; start recording</button>
        <small class="muted">${!recordingCoach()?'Link a recording coach in Players first.':un?'Mark every player present or absent first.':'Drafts save automatically.'}</small></div>`:''}</div>`;
}
function recordingHTML(){
  const list=parts(),skills=(D.meta?.skills||[]).filter(s=>!isPhoto(s));
  const pres=present(),up=pres.reduce((n,p)=>n+(+p.reportSkillsCompleted||0),0),total=pres.reduce((n,p)=>n+(+p.reportSkillsTotal||0),0),done=pres.filter(p=>A.captureStatus(p)==='Complete').length;
  const waiting=gated()&&!closed()?`<div class="banner"><span class="grow">Recording opens in the app once attendance is closed.</span><button class="btn sm" data-day="tab" data-t="attendance">Go to attendance</button></div>`:'';
  const rows=list.map((p,i)=>{const s=A.captureStatus(p),pct=+p.reportSkillsTotal?Math.round(100*(+p.reportSkillsCompleted||0)/+p.reportSkillsTotal):0;
    const chips=skills.map(k=>{const ok=p.skillStatus?.[k]?.status==='completed';return `<span class="day-skill ${ok?'ok':''}" title="${esc(k)}: ${ok?'uploaded':'not yet'}">${ok?icon('check',10):''}${esc(k)}</span>`}).join('');
    return `<tr class="${s==='Absent'?'absent':''}"><td class="num muted day-idx">${i+1}</td><td><b>${esc(studentOf(p)?.name||p.name)}</b><div class="day-skills">${s==='Absent'?'':chips}</div></td>
      <td class="num" data-label="Videos">${s==='Absent'?'–':`${+p.reportSkillsCompleted||0}/${+p.reportSkillsTotal||0}`}</td>
      <td class="day-progress"><div class="meter day-meter"><div style="width:${s==='Absent'?0:pct}%"></div></div></td><td><span class="day-pill p-${s.toLowerCase().replace(/\s+/g,'-')}">${s}</span></td></tr>`}).join('');
  return `${waiting}<div class="card day-card"><div class="day-card-head"><h3>Mobile capture</h3><span class="grow"></span><button class="btn sm" data-day="refresh">Refresh</button></div>
    <div class="day-stats"><div><b class="num">${pres.length}</b><span>Players present</span></div><div><b class="num">${up}/${total}</b><span>Videos uploaded</span></div><div><b class="num">${done}</b><span>Complete</span></div></div>
    ${list.length?`<div class="day-table-wrap"><table class="day-table"><thead><tr><th class="day-idx">#</th><th>Player</th><th>Videos</th><th>Progress</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table></div>`:'<div class="empty">No players booked.</div>'}
    <p class="muted day-updated">Updates automatically${D.updated?` · last checked ${D.updated.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}`:''}</p></div>
    ${gated()&&!closed()?'':appCard()}`;
}
function reportsHTML(){
  const s=dayState();
  if(!A.stateAtLeast(s,'RECORDING_COMPLETE')){
    const pres=present(),full=pres.filter(p=>A.captureStatus(p)==='Complete').length,missing=pres.length-full,canRecord=!gated()||closed();
    const confirm=D.confirm==='review'?`<div class="banner day-confirm" role="alert"><span class="grow"><b>Submit for review?</b> Videos can’t be added to this day afterwards.</span>
      <button class="btn primary sm" data-day="reviewConfirm" ${D.busy?'disabled':''}>${D.busy==='review'?'Submitting…':'Submit'}</button><button class="btn sm" data-day="cancel">Cancel</button></div>`:'';
    return `<div class="card day-card"><h3>Submit for review</h3>
      <p class="muted">When recording is finished, submit the day. The AI reviews every video, then reports can be generated for each player.</p>
      <div class="day-stats"><div><b class="num">${full}</b><span>Fully recorded</span></div><div><b class="num">${missing}</b><span>Missing videos</span></div></div>
      ${!canRecord?'<p class="live-msg">Close attendance and record the players first.</p>':!full?'<p class="live-msg">At least one player needs every skill recorded.</p>':''}
      ${full&&missing?`<label class="day-ack"><input type="checkbox" id="dayAck" ${D.ack?'checked':''}> ${missing} ${missing===1?'player has':'players have'} missing videos and won’t get a full report. Submit anyway.</label>`:''}
      ${confirm}${D.confirm?'':`<div class="day-actions"><button class="btn primary" data-day="reviewAsk" ${!canRecord||!full||(missing&&!D.ack)?'disabled':''}>Submit for review</button></div>`}</div>`;
  }
  const rv=D.review,rows=rv?.participants||[];
  if(!rv)return `<div class="card day-card"><h3>Reports</h3>${D.reviewError?`<p class="live-msg" role="alert">${esc(D.reviewError)}</p><button class="btn sm" data-day="refresh">Try again</button>`:'<div class="live-loading"><span class="live-spin" aria-hidden="true"></span>Loading reports…</div>'}</div>`;
  const eligible=rows.filter(r=>r.isEligible&&!r.isAbsent),ready=rows.filter(r=>r.matchReviewStatus==='completed'&&safeUrl(r.existingReport)),todo=eligible.filter(r=>r.matchReviewStatus!=='completed'&&r.matchReviewStatus!=='generating');
  const allDone=eligible.length>0&&eligible.every(r=>r.matchReviewStatus==='completed');
  const list=rows.map(r=>{const lab=A.reportLabel(r),gen=D.genRows.has(r.participantIndex)||r.matchReviewStatus==='generating',url=safeUrl(r.existingReport);
    const name=esc(studentOf(r)?.name||r.studentName||r.studentCode);
    const act=r.isAbsent?'':`${(r.isEligible&&r.matchReviewStatus!=='completed')||r.matchReviewStatus==='failed'?`<button class="btn sm" data-day="gen" data-i="${r.participantIndex}" ${gen?'disabled':''}>${gen?'Generating…':r.matchReviewStatus==='failed'?'Retry':'Generate'}</button>`:''}
      ${url?`<a class="btn sm" href="${esc(url)}" target="_blank" rel="noopener">${dl}Download</a>`:''}`;
    return `<tr class="${r.isAbsent?'absent':''}"><td><b>${name}</b>${r.matchReviewError&&r.matchReviewStatus==='failed'?`<small class="day-row-error">${esc(r.matchReviewError)}</small>`:''}</td>
      <td class="num" data-label="Videos">${r.isAbsent?'–':`${+r.uploadedPosts||0}/${+r.expectedPosts||0}`}</td><td class="num" data-label="AI reviewed">${r.isAbsent?'–':`${+r.reviewedPosts||0}/${+r.totalPosts||0}`}</td>
      <td><span class="day-pill p-${lab.key}">${esc(lab.label)}</span></td><td class="day-row-actions">${act}</td></tr>`}).join('');
  const confirm=D.confirm==='complete'?`<div class="banner day-confirm" role="alert"><span class="grow"><b>Mark this day complete?</b></span><button class="btn primary sm" data-day="completeConfirm" ${D.busy?'disabled':''}>Mark complete</button><button class="btn sm" data-day="cancel">Cancel</button></div>`:'';
  return `${s==='ASSESSMENTS_COMPLETE'?'<div class="banner ok">This day is complete.</div>':allDone?'':'<div class="banner">The AI is reviewing the videos. A report can be generated once a player’s videos are reviewed.</div>'}
    <div class="card day-card"><div class="day-card-head"><h3>Reports</h3><span class="muted">${ready.length} of ${eligible.length||rows.filter(r=>!r.isAbsent).length} ready</span><span class="grow"></span>
      ${todo.length?`<button class="btn sm primary" data-day="genAll" ${D.busy?'disabled':''}>Generate all (${todo.length})</button>`:''}
      ${ready.length?`<button class="btn sm" data-day="zip" ${D.busy?'disabled':''}>${dl}${D.busy==='zip'?'Preparing…':'Download all'}</button>`:''}
      <button class="btn sm" data-day="refresh">Refresh</button></div>
      ${rows.length?`<div class="day-table-wrap"><table class="day-table"><thead><tr><th>Player</th><th>Videos</th><th>AI reviewed</th><th>Report</th><th><span class="visually-hidden">Actions</span></th></tr></thead><tbody>${list}</tbody></table></div>`:'<div class="empty">No players on this day.</div>'}
      ${confirm}${s!=='ASSESSMENTS_COMPLETE'&&allDone&&!D.confirm?'<div class="day-actions"><button class="btn primary" data-day="completeAsk">Mark day complete</button></div>':''}</div>`;
}

/* ---------------- actions ---------------- */
async function guarded(key,fn){
  if(D.busy)return;D.busy=key;D.error='';draw();
  try{await fn()}catch(e){if(e.status===401){close();root.PSBLive?.sessionEnded();return}D.error=e.message||'Something went wrong.'}
  finally{D.busy='';D.confirm=null;if(D.open)draw()}
}
function setMark(pid,status){
  if(closed()||!D.marks)return;D.marks[pid]=status;D.dirty.add(pid);draw();
  clearTimeout(D.timers.marks);D.timers.marks=setTimeout(flushMarks,1200);
}
async function flushMarks(){
  clearTimeout(D.timers.marks);if(!D.dirty.size||!D.id)return;
  const ids=[...D.dirty],marks=ids.map(id=>({participantId:id,status:D.marks[id]}));D.dirty.clear();
  try{await api.saveAttendanceMarks(D.id,marks)}catch(e){ids.forEach(id=>D.dirty.add(id));if(D.open){D.error='Attendance draft not saved: '+e.message;draw()}}
}
async function closeAttendance(){
  await guarded('close',async()=>{
    await flushMarks();
    const marks=parts().map(p=>({participantId:p.participantId,status:D.marks[p.participantId]}));
    try{const r=await api.closeAttendance(D.id,marks);say(`Attendance closed: ${r?.present??''} present, ${r?.absent??''} absent. Recording is open in the app.`);D.tab='recording'}
    catch(e){if(e.status===409){say('The player list or attendance changed on another device. Showing the latest.');D.tab='attendance'}else throw e}
    await load(false);
  });
}
async function linkCoach(id){
  const c=typeof CO!=='undefined'?CO[id]:null;if(!c)return;
  await guarded('coach',async()=>{await api.linkRecordingCoach(D.id,c);say(`${c.name} will record this day.`);await load(false)});
}
function editRoster(){
  const date=D.date,venue=D.venue;close();
  if(typeof ui==='undefined')return;
  ui.view='planner';ui.planDay=date;render();
  if(typeof plannerOpenPicker==='function'){plannerOpenPicker();if(ui.plannerPicker&&typeof pickerVenues==='function'&&pickerVenues(date).some(v=>v.id===venue)){ui.plannerPicker.venue=venue;renderModal()}}
}
function bookAbsent(){
  const date=D.makeUpDate;if(!date||typeof plannerBookStudent!=='function')return;
  let ok=0,skip=[];
  for(const p of parts().filter(x=>A.captureStatus(x)==='Absent')){const s=studentOf(p);if(!s)continue;
    if((state.plans[date]||[]).includes(s.id)){ok++;continue}
    if(plannerBookStudent(s.id,date))ok++;else skip.push(s.name)}
  if(typeof render==='function')render();
  say(skip.length?`Booked ${ok} for ${fmtDay(date)}. Couldn’t book ${skip.join(', ')}: check their batch and level.`:`Absent players booked for ${fmtDay(date)}.`);
  draw();
}
async function submitReview(){
  await guarded('review',async()=>{await api.requestReview(D.id);say('Submitted for review. The AI is reviewing the videos.');D.tab='reports';await load(false)});
}
async function generate(i){
  if(D.genRows.has(i))return;D.genRows.add(i);draw();
  try{await api.generateReport(D.id,i);say('Report ready.')}catch(e){if(e.status===401){close();root.PSBLive?.sessionEnded();return}say('Report not generated: '+e.message)}
  finally{D.genRows.delete(i);if(D.open){await loadReview();draw()}}
}
async function generateAll(){
  await guarded('genAll',async()=>{const r=await api.generateAllReports(D.id);say(`Generating ${r?.totalEligible??'all'} reports. This can take a few minutes.`);await loadReview()});
}
async function downloadAll(){
  await guarded('zip',async()=>{
    const rows=(D.review?.participants||[]).filter(r=>r.matchReviewStatus==='completed'&&safeUrl(r.existingReport)),files=[],used=new Set();
    for(const r of rows){
      let res;try{res=await fetch(r.existingReport)}catch(_){throw new Error('The browser couldn’t fetch the reports. Download them one at a time.')}
      if(!res.ok)throw new Error(`A report couldn’t be downloaded (${res.status}). Generate it again and retry.`);
      let base=(studentOf(r)?.name||r.studentName||r.studentCode||'player').replace(/[^\p{L}\p{N} _-]+/gu,'').trim()||'player',name=base+'.pdf',n=2;
      while(used.has(name))name=`${base} (${n++}).pdf`;used.add(name);
      files.push({name,data:new Uint8Array(await res.arrayBuffer())});
    }
    const L=levelOf(),blob=new Blob([A.storeZip(files)],{type:'application/zip'}),a=document.createElement('a');
    a.href=URL.createObjectURL(blob);a.download=`PSB ${L?.name||''} ${VE[D.venue]?.name||''} ${D.date} reports.zip`.replace(/\s+/g,' ');
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
    say(`Downloaded ${files.length} ${files.length===1?'report':'reports'}.`);
  });
}
async function complete(){
  await guarded('complete',async()=>{await api.updateAssessment(D.id,{state:'ASSESSMENTS_COMPLETE'});say('Day marked complete.');await load(false)});
}

/* ---------------- player videos (profile tab) ---------------- */
const V={student:null,posts:null,error:'',loading:false,play:null,at:0};
const AI_STATE={reviewed:'AI feedback ready',annotated:'AI reviewing',inference_in_progress:'AI reviewing',inference_queued:'Waiting for AI',validated:'Uploaded',created:'Uploaded'};
function aiLabel(s){const k=String(s||'').toLowerCase();return AI_STATE[k]||(/fail|error/.test(k)?'AI review failed':k?'Uploaded':'')}
async function loadVideos(id){
  V.loading=true;V.error='';
  try{const list=await api.playerPosts(id);if(V.student!==id)return;V.posts=list.slice().sort((a,b)=>String(b.createdAt||'').localeCompare(String(a.createdAt||'')));V.at=Date.now()}
  catch(e){if(V.student===id)V.error=e.message}
  finally{V.loading=false;if(V.student===id&&typeof ui!=='undefined'&&ui.prof?.id===id&&ui.prof.tab==='videos')renderModal()}
}
function videosHTML(st){
  if(V.student!==st.id){Object.assign(V,{student:st.id,posts:null,error:'',play:null});setTimeout(()=>loadVideos(st.id),0)}
  if(V.error)return `<div class="card"><p class="live-msg" role="alert">${esc(V.error)}</p><button class="btn sm" data-day="vidRefresh">Try again</button></div>`;
  if(!V.posts)return '<div class="live-loading" role="status"><span class="live-spin" aria-hidden="true"></span>Loading videos…</div>';
  const play=V.play&&V.posts.find(p=>String(p._id)===V.play);
  const player=play?`<div class="card vid-player"><video controls autoplay playsinline src="${esc(safeUrl(play.videoUrl))}" ${safeUrl(play.thumbnailUrl)?`poster="${esc(play.thumbnailUrl)}"`:''}></video>
    <div class="vid-player-bar"><span class="grow"><b>${esc(A.clean(play.fileName||play.type||'Video'))}</b><small class="muted">${esc(play.createdAt?fmtDay(A.istDate(play.createdAt),{day:'numeric',month:'short',year:'numeric'}):'')}</small></span>
      <button class="btn sm" data-day="vidReport" data-id="${esc(play._id)}" data-type="summary">${dl}Summary report</button><button class="btn sm" data-day="vidReport" data-id="${esc(play._id)}" data-type="detailed report">${dl}Detailed report</button>
      <button class="btn sm" data-day="vidClose">Close</button></div></div>`:'';
  const cards=V.posts.map(p=>`<button class="vid-card ${String(p._id)===V.play?'on':''}" data-day="vidPlay" data-id="${esc(p._id)}" ${safeUrl(p.videoUrl)?'':'disabled'}>
      <span class="vid-thumb">${safeUrl(p.thumbnailUrl)?`<img src="${esc(p.thumbnailUrl)}" alt="" loading="lazy">`:''}<span class="vid-play">${icon('play',16)}</span></span>
      <span class="vid-meta"><b>${esc(A.clean(p.fileName||p.type||'Video',80))}</b><small>${esc(p.createdAt?fmtDay(A.istDate(p.createdAt),{day:'numeric',month:'short',year:'numeric'}):'')}${aiLabel(p.aiFeedbackState)?' · '+esc(aiLabel(p.aiFeedbackState)):''}</small></span></button>`).join('');
  return `${player}<div class="card"><div class="day-card-head"><h3>Recorded videos</h3><span class="muted">${V.posts.length}</span><span class="grow"></span><button class="btn sm" data-day="vidRefresh" ${V.loading?'disabled':''}>Refresh</button></div>
    ${V.posts.length?`<div class="vid-grid">${cards}</div>`:'<div class="empty">No videos yet. Videos recorded in the SmartAssessments app appear here after they upload.</div>'}</div>`;
}
async function postReport(id,type){
  const w=window.open('','_blank');
  try{const url=await api.postReport(id,type);if(w)w.location=url;else location.assign(url)}
  catch(e){w?.close();say('Report not available: '+e.message)}
}

/* ---------------- planner hook ---------------- */
function dayButtonHTML(date,venue){
  const e=root.PSBLive?.entry(date,venue);if(!e||typeof roleKind!=='function'||roleKind()==='assistant')return '';
  return `<span class="day-stage s-${esc(e.stage?.key||'players')}">${esc(e.stage?.label||'')}</span><button class="btn sm primary" data-day="open" data-d="${esc(date)}" data-v="${esc(venue)}">Open day</button>`;
}

/* ---------------- events ---------------- */
document.addEventListener('click',e=>{
  const t=e.target.closest?.('[data-day]');if(!t)return;
  const k=t.dataset.day;e.preventDefault();
  switch(k){
    case 'open':open(t.dataset.d,t.dataset.v);break;
    case 'close':close();break;
    case 'tab':D.tab=t.dataset.t;D.confirm=null;if(D.tab==='reports'&&!D.review&&A.stateAtLeast(dayState(),'RECORDING_COMPLETE'))loadReview().then(draw);draw();break;
    case 'refresh':load(false);break;
    case 'editRoster':editRoster();break;
    case 'mark':setMark(t.dataset.p,t.dataset.s);break;
    case 'allPresent':for(const p of parts()){D.marks[p.participantId]='PRESENT';D.dirty.add(p.participantId)}draw();clearTimeout(D.timers.marks);D.timers.marks=setTimeout(flushMarks,1200);break;
    case 'closeAsk':D.confirm='close';draw();break;
    case 'closeConfirm':closeAttendance();break;
    case 'reviewAsk':D.confirm='review';draw();break;
    case 'reviewConfirm':submitReview();break;
    case 'completeAsk':D.confirm='complete';draw();break;
    case 'completeConfirm':complete();break;
    case 'cancel':D.confirm=null;draw();break;
    case 'bookAbsent':bookAbsent();break;
    case 'gen':generate(+t.dataset.i);break;
    case 'genAll':generateAll();break;
    case 'zip':downloadAll();break;
    case 'vidPlay':V.play=t.dataset.id;renderModal();break;
    case 'vidClose':V.play=null;renderModal();break;
    case 'vidRefresh':if(V.student){V.error='';V.posts=null;renderModal();loadVideos(V.student)}break;
    case 'vidReport':postReport(t.dataset.id,t.dataset.type);break;
  }
});
document.addEventListener('change',e=>{
  const t=e.target;if(!D.open||!host().contains(t))return;
  if(t.id==='dayCoach'&&t.value)linkCoach(t.value);
  else if(t.id==='dayAck'){D.ack=t.checked;draw()}
  else if(t.id==='dayMakeUpDate'){D.makeUpDate=t.value;draw()}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&D.open){e.stopImmediatePropagation();e.preventDefault();close()}},true);
// Clicking the dimmed backdrop closes the day, like the workspace's own dialogs.
document.addEventListener('mousedown',e=>{if(D.open&&e.target===host())close()});

root.PSBDay={open,close,dayButtonHTML,videosHTML,get isOpen(){return D.open},_debug:{D,V}};
})(typeof globalThis!=='undefined'?globalThis:window);
