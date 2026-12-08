// Live mode: signs in against the Academy Assessment backend, loads the academy,
// writes every change back and polls for changes made elsewhere (coach app, AI scoring,
// other admins). js/config.js says where the backend is. Uses the workspace's
// globals (state, ui, render, VENUES, COACHES, SKILLS, …) at call time only.
(function(root){
'use strict';
const A=root.PSBApi,api=A.api;
const L={active:false,ready:false,busy:false,bundle:null,index:{},serverPlayers:new Set(),serverCoaches:new Set(),snap:null,since:null,
  configVersion:0,levelModules:{},modules:[],remap:new Map(),status:'idle',failures:0,timers:{},retryAt:0};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
const dobFromAge=age=>{const y=+A.todayIST().slice(0,4)-(+age||8);return `${y}-01-01`};
const addDaysISO=(s,n)=>{const [y,m,d]=s.split('-').map(Number),t=new Date(Date.UTC(y,m-1,d+n));return t.toISOString().slice(0,10)};
class LocalError extends Error{constructor(m){super(m);this.status=422;this.local=true}}

function enabled(){return true}

/* ---------------- screens ---------------- */
function shell(on){document.body.classList.toggle('live-auth',on)}
function showLogin(message){
  L.ready=false;stopTimers();shell(true);setStatus('signedout');
  $('nav').innerHTML='';$('portal-section').textContent='Sign in';
  $('main').innerHTML=`<div class="live-login live-signin">
    <div class="signin-photo" role="img" aria-label="A PSB coach teaching a young player the correct racket grip"></div>
    <div class="signin-content">
      <header class="signin-brand">
        <span class="signin-crop signin-logo"><img src="assets/psb-logo.png" alt="Padukone School of Badminton" width="1860" height="845"></span>
        <span class="signin-divider" aria-hidden="true"></span>
        <div class="signin-powered"><span>Powered by</span><span class="signin-crop signin-visist"><img src="assets/visist-logo-green.png" alt="VISIST.AI" width="2170" height="725"></span></div>
      </header>
      <form class="signin-form" id="psbLogin" novalidate>
        <h1>Welcome back</h1>
        <p class="signin-sub">Sign in to your PSB academy workspace.</p>
        ${message?`<p class="signin-alert" role="alert">${esc(message)}</p>`:''}
        <label class="signin-label" for="liveEmail">Email</label>
        <input class="signin-input" id="liveEmail" type="email" autocomplete="username" placeholder="you@academy.com" required>
        <label class="signin-label" for="livePassword">Password</label>
        <div class="signin-password">
          <input class="signin-input" id="livePassword" type="password" autocomplete="current-password" placeholder="Your password" required>
          <button type="button" class="signin-reveal" data-live="togglePassword" aria-controls="livePassword" aria-pressed="false">Show</button>
        </div>
        <p class="signin-alert" id="liveLoginError" role="alert" hidden></p>
        <button class="signin-submit" type="submit" id="liveLoginBtn">Sign in</button>
        <p class="signin-help">Forgot your password? Contact VISIST support to reset it.</p>
      </form>
    </div></div>`;
  setTimeout(()=>$('liveEmail')?.focus(),30);
}
function showLoading(text='Loading your academy…'){shell(true);$('main').innerHTML=`<div class="live-login"><div class="live-loading" role="status"><span class="live-spin" aria-hidden="true"></span>${esc(text)}</div></div>`}
function showLoadError(e){shell(true);$('main').innerHTML=`<div class="live-login"><div class="card live-login-card"><h1>Couldn’t load the academy</h1><p class="live-msg" role="alert">${esc(e.message||'Unknown error')}</p><div class="live-row"><button class="btn primary" data-live="retry">Try again</button><button class="btn" data-live="signout">Sign out</button></div></div></div>`}

/* ---------------- status pill ---------------- */
function installPill(){
  if($('livePill'))return;
  document.querySelector('.top .acct')?.insertAdjacentHTML('beforebegin','<button class="live-pill" id="livePill" data-live="pill" data-state="idle" aria-live="polite"><i aria-hidden="true"></i><span>Live</span></button>');
}
const LABEL={live:'Live',saving:'Saving…',offline:'Offline · retrying',error:'Not saved · Retry',loading:'Syncing…',signedout:'Signed out',idle:'Live'};
function setStatus(s,title){L.status=s;const p=$('livePill');if(!p)return;p.dataset.state=s;p.querySelector('span').textContent=LABEL[s]||s;p.title=title||({live:'Changes save automatically and updates from coaches arrive every few seconds.'}[s]||'')}

/* ---------------- load ---------------- */
async function mapLimit(list,n,fn){const out=new Array(list.length);let i=0;await Promise.all(Array.from({length:Math.min(n,list.length)},async()=>{while(i<list.length){const k=i++;out[k]=await fn(list[k])}}));return out}
function byId(x,key='id'){if(!x)return {};if(Array.isArray(x))return Object.fromEntries(x.filter(Boolean).map(v=>[String(v[key]??v.id),v]));return {...x}}
function normalizePsb(d){d=d||{};return {serverTime:d.serverTime||null,config:d.config||null,staff:byId(d.staff,'coachId'),batches:byId(d.batches),profiles:byId(d.profiles,'playerId'),attempts:byId(d.attempts),activity:Array.isArray(d.activity)?d.activity:[]}}
async function loadAll(){
  const cfg=A.config(),today=A.todayIST(),from=addDaysISO(today,-cfg.windowPastDays),to=addDaysISO(today,cfg.windowFutureDays);
  const [locations,coaches,players,modules,assessments,psb]=await Promise.all([api.locations(),api.coaches(),api.players(),api.modules().catch(()=>[]),api.assessments(from,to),api.sync()]);
  const withP=await mapLimit(assessments,6,async a=>({...a,participants:await api.participants(a._id).catch(()=>[])}));
  return {user:A.user(),locations,coaches,players,modules,assessments:withP,psb:normalizePsb(psb)};
}

/* ---------------- workspace <-> config ---------------- */
function replaceArray(arr,items){arr.splice(0,arr.length,...items)}
function replaceObject(obj,entries){for(const k of Object.keys(obj))delete obj[k];Object.assign(obj,entries)}
function applyConfig(cfg){
  if(!cfg)return;
  L.configVersion=+cfg.version||0;L.levelModules={...(cfg.levelModules||{})};
  if(cfg.plan){if(cfg.plan.days)for(const id of A.LEVEL_IDS)if(cfg.plan.days[id])PLAN.days[id]={week:+cfg.plan.days[id].week,dow:+cfg.plan.days[id].dow};
    if(cfg.plan.fifth)PLAN.fifth=cfg.plan.fifth;if(cfg.plan.notice)PLAN.notice=+cfg.plan.notice;if(cfg.plan.mode)PLAN.mode=cfg.plan.mode}
  if(cfg.rules)rules={threshold:+cfg.rules.threshold||rules.threshold,levelRule:cfg.rules.levelRule==='count'?'count':'tier'};
  const cur=cfg.curriculum;
  if(cur?.sets?.length&&cur?.lib?.length){
    replaceArray(SKILLS,cur.sets.map((s,i)=>({id:s.id,tier:s.tier,name:s.name,abbr:s.abbr,std:s.std||'',order:s.order??i,videos:(s.videos||[]).map(v=>({id:v.id,label:v.label})),...(s.custom?{custom:true}:{})})));
    replaceObject(SK,Object.fromEntries(SKILLS.map(s=>[s.id,s])));
    replaceArray(LIB,cur.lib.map(k=>({id:k.id,name:k.name,cat:k.cat})));
    replaceObject(LK,Object.fromEntries(LIB.map(k=>[k.id,k])));replaceObject(LIBN,Object.fromEntries(LIB.map(k=>[k.name,k.id])));
    replaceObject(MAP,Object.fromEntries(Object.entries(cur.map||{}).map(([k,v])=>[k,[...v]])));
  }
}
function currentConfig(){
  return {plan:{days:Object.fromEntries(A.LEVEL_IDS.map(id=>[id,{...PLAN.days[id]}])),fifth:PLAN.fifth,notice:PLAN.notice,mode:PLAN.mode},
    rules:{threshold:rules.threshold,levelRule:rules.levelRule},venueMoves:state.venueMoves||{},levelModules:{...L.levelModules},
    venueNotes:Object.fromEntries(VENUES.filter(v=>!v.placeholder&&v.sub).map(v=>[v.id,v.sub])),
    curriculum:{sets:SKILLS.map(s=>({id:s.id,tier:s.tier,name:s.name,abbr:s.abbr,std:s.std,order:s.order,videos:s.videos.map(v=>({id:v.id,label:v.label})),...(s.custom?{custom:true}:{})})),
      lib:LIB.map(k=>({id:k.id,name:k.name,cat:k.cat})),map:Object.fromEntries(Object.entries(MAP).map(([k,v])=>[k,[...v]]))}};
}
const workspaceNow=()=>({students:state.students,batches:state.batches||[],coaches:COACHES,plans:state.plans,log:state.log,config:currentConfig()});

function apply(bundle){
  L.bundle=bundle;L.modules=(bundle.modules||[]).filter(m=>m&&m.isActive!==false);
  const today=A.todayIST(),w=A.buildWorkspace(bundle,{today});
  applyConfig(bundle.psb.config);
  replaceArray(VENUES,w.venues);replaceObject(VE,Object.fromEntries(VENUES.map(v=>[v.id,v])));
  replaceArray(COACHES,w.coaches);replaceObject(CO,Object.fromEntries(COACHES.map(c=>[c.id,c])));
  const u=bundle.user||A.user();if(u?.academyName)ACADEMY.name=u.academyName;
  state={students:w.students,batches:w.batches,plans:w.plans,done:{},today,log:w.log,venueMoves:{...(w.venueMoves||{})}};
  L.index=w.index;L.serverPlayers=new Set(w.students.map(s=>s.id));L.serverCoaches=new Set((bundle.coaches||[]).map(c=>String(c._id)));L.since=bundle.psb.serverTime||L.since;
  invalidate();
  if(ui.role!=='admin'&&!CO[ui.role])ui.role='admin';
  if(ui.prof&&!S(ui.prof))ui.prof=null;
  L.snap=A.snapshot(workspaceNow());L.ready=true;shell(false);
  render();
}

/* ---------------- write path ---------------- */
function schedule(ms=400){if(!L.ready)return;clearTimeout(L.timers.flush);L.timers.flush=setTimeout(flush,ms)}
const diffNow=next=>A.diff(L.snap,next,L.serverPlayers,L.serverCoaches);
function pendingOps(){if(!L.ready||!L.snap)return [];return diffNow(A.snapshot(workspaceNow()))}
async function flush(){
  if(!L.ready||L.busy)return;if(L.retryAt>Date.now())return;
  const next=A.snapshot(workspaceNow()),ops=diffNow(next);
  if(!ops.length){if(L.status!=='live')setStatus('live');return}
  L.busy=true;setStatus('saving');
  try{
    // Creating a coach or player gives it a server id; the remaining writes are recomputed with it.
    for(const op of ops){await run(op,next);commit(op,next);if(op.type==='createCoach'||op.type==='onboard')break}
    L.failures=0;L.retryAt=0;setStatus('live');
  }catch(e){await syncFailed(e)}
  finally{L.busy=false}
  if(L.ready&&L.status==='live'&&pendingOps().length)schedule(50);
}
const tr=id=>L.remap.get(id)||id;
function commit(op,next){
  const s=L.snap;
  switch(op.type){
    case 'onboard':case 'createCoach':break;
    case 'putBatch':s.batches[op.id]=next.batches[op.id];break;
    case 'deleteBatch':delete s.batches[op.id];break;
    case 'putStaff':s.staff[op.id]=next.staff[op.id];break;
    case 'putPlayer':s.players[op.id]=next.players[op.id];break;
    case 'putConfig':s.config=next.config;break;
    case 'book':if(next.plans[op.date])s.plans[op.date]=next.plans[op.date].map(tr).sort();else delete s.plans[op.date];break;
    case 'activity':s.logCount=next.logCount;break;
  }
}
/** Add a venue (a backend location). Head coaches cover every venue, so they get it too. */
async function addVenue(name,note){
  if(!L.ready)throw new Error('Not connected yet.');
  const loc=await api.createLocation({name});
  L.bundle.locations.push(loc);
  const v={id:String(loc._id),name:A.clean(loc.name||name)||'Venue',value:loc.value||'',sub:A.clean(note)};
  if(VENUES.some(x=>x.placeholder)){rebuild();return v} // first venue: rebuild everything around it
  VENUES.push(v);VE[v.id]=v;
  for(const c of COACHES)if(c.role==='head'&&!c.venues.includes(v.id))c.venues.push(v.id);
  invalidate();render();return v;
}
function profileOf(st){return {coachId:st.coachId,venue:st.venue,batchId:st.batchId||null,joined:st.joined,note:st.note||'',notified:st.notified||[],age:st.age??null}}
function remapStudent(from,to){
  L.remap.set(from,to);const st=S(from);if(st)st.id=to;
  for(const d of Object.keys(state.plans))state.plans[d]=state.plans[d].map(x=>x===from?to:x);
  if(ui.prof===from)ui.prof=to;if(typeof sim!=='undefined'&&sim.student===from)sim.student=to;
  invalidate();
}
function remapCoach(from,to){
  const c=CO[from];if(c){c.id=to;delete CO[from];CO[to]=c}
  for(const st of state.students)if(st.coachId===from)st.coachId=to;
  for(const b of state.batches||[])if(b.coachId===from)b.coachId=to;
  if(ui.role===from)ui.role=to;
  invalidate();
}
async function run(op,next){
  const b=L.bundle;
  switch(op.type){
    case 'createCoach':{
      const c=CO[op.id];if(!c||c.placeholder)return;
      if(!c.phone?.number)throw new LocalError(`${c.name} needs a phone number before they can be added.`);
      const made=await api.createCoach({name:c.name,phone:c.phone});
      if(L.serverCoaches.has(made.id)&&made.id!==op.id){
        // That phone already belongs to a coach of this academy: keep the existing one.
        COACHES.splice(COACHES.indexOf(c),1);delete CO[op.id];
        for(const st of state.students)if(st.coachId===op.id)st.coachId=made.id;
        state.batches=(state.batches||[]).filter(x=>x.coachId!==op.id);invalidate();
        toast(`${CO[made.id]?.name||'That coach'} already uses this phone number.`);return;
      }
      L.serverCoaches.add(made.id);b.coaches.push(made);remapCoach(op.id,made.id);return;
    }
    case 'onboard':{
      const st=S(op.id);if(!st)return;
      if(!st.phone?.number)throw new LocalError(`${st.name} needs a parent phone number before they can be added.`);
      const coach=CO[st.coachId];
      if(coach&&!coach.placeholder&&!L.serverCoaches.has(coach.id))return; // coach is created first
      const made=await api.createPlayer({name:st.name,phone:st.phone,gender:st.gender||'Other',dob:st.dob||dobFromAge(st.age),
        coachId:coach&&!coach.placeholder?coach.id:null});
      const oldId=st.id,newId=made.id;
      if(!made.created&&L.serverPlayers.has(newId)){
        // Same phone as a player already in the academy: drop the duplicate that was just typed in.
        state.students=state.students.filter(x=>x!==st);for(const d of Object.keys(state.plans))state.plans[d]=state.plans[d].filter(x=>x!==oldId);
        invalidate();toast(`${S(newId)?.name||'A player'} already uses this phone number.`);return;
      }
      b.players.push({_id:newId,phone:{...st.phone},profileData:{name:A.splitName(st.name),gender:(st.gender||'').toLowerCase()},createdAt:new Date().toISOString()});
      remapStudent(oldId,newId);L.serverPlayers.add(newId);
      const prof=profileOf(st);await api.putPlayer(newId,prof);b.psb.profiles[newId]={playerId:newId,...prof};
      L.snap.players[newId]=A.snapshot({students:[st],batches:[],coaches:[],plans:{},log:[],config:null}).players[newId];
      return;
    }
    case 'putBatch':await api.putBatch(op.id,op.data);b.psb.batches[op.id]={id:op.id,...op.data};return;
    case 'deleteBatch':await api.deleteBatch(op.id);delete b.psb.batches[op.id];return;
    case 'putStaff':await api.putStaff(op.id,op.data);b.psb.staff[op.id]={coachId:op.id,...op.data};return;
    case 'putPlayer':{if(!L.serverPlayers.has(op.id))return;await api.putPlayer(op.id,op.data);b.psb.profiles[op.id]={playerId:op.id,...op.data};return}
    case 'putConfig':{
      const r=await api.putConfig({...op.data,version:L.configVersion});
      L.configVersion=+(r?.version??L.configVersion+1);b.psb.config={...op.data,version:L.configVersion};return;
    }
    case 'book':return book(op);
    case 'activity':{
      const entries=state.log.slice(0,op.count).reverse().map(e=>({date:e.date,kind:e.kind||'info',text:e.text,...(e.student&&typeof e.student==='string'?{student:tr(e.student)}:{})}));
      await api.postActivity(entries);b.psb.activity.push(...entries.map(e=>({...e,at:new Date().toISOString()})));return;
    }
  }
}
async function book(op){
  const add=op.add.map(tr),remove=op.remove.map(tr),venues=new Set();
  const venueOf=id=>S(id)?.venue;
  for(const id of [...add,...remove]){const v=venueOf(id)||Object.values(L.index).find(x=>x.date===op.date&&x.participants[id])?.venue;if(v)venues.add(v)}
  for(const venue of venues){
    const key=op.date+'|'+venue;let entry=L.index[key];
    const toAdd=add.filter(id=>venueOf(id)===venue&&!entry?.participants[id]);
    const toRemove=remove.filter(id=>entry?.participants[id]&&(venueOf(id)===venue||!venueOf(id)));
    if(toAdd.length&&!entry){
      const Lv=levelForDate(op.date,venue);if(!Lv)throw new LocalError(`${fmt(op.date)} isn’t an assessment day at ${VE[venue]?.name||'this venue'}.`);
      const moduleId=L.levelModules[Lv.id];
      if(!moduleId)throw new LocalError(`Choose the recording module for ${Lv.name} in Settings before booking.`);
      const a=await api.createAssessment({name:`PSB ${Lv.name} · ${VE[venue].name} · ${fmt(op.date,{day:'numeric',month:'short',year:'numeric'})}`,
        location:VE[venue].value||VE[venue].name,date:op.date,assessmentType:moduleId,attendanceRequired:true});
      entry=L.index[key]={id:String(a._id),date:op.date,venue,participants:{},name:a.name||'',state:'CREATED',locked:false,stage:A.dayStage(a),coachId:null,makeUpOf:null};
      L.bundle.assessments.push({...a,participants:[]});
      // The SmartAssessments app records a day only when a coach is linked to it.
      const coach=A.defaultRecordingCoach(COACHES,venue,toAdd.map(id=>S(id)?.coachId));
      if(coach){try{await api.linkRecordingCoach(entry.id,coach);entry.coachId=coach.id}catch(_){/* linked later from the day screen */}}
    }
    if(entry?.locked&&(toAdd.length||toRemove.length))
      throw new LocalError(`Attendance is closed at ${VE[venue]?.name||'this venue'} on ${fmt(op.date)}, so players can’t be added or removed there. Book absent players on the next ${levelForDate(op.date,venue)?.name||''} day.`);
    if(toAdd.length){
      const rows=toAdd.map(id=>{const st=S(id);if(!st?.phone?.number)throw new LocalError(`${st?.name||'A player'} has no phone number on the server, so they can’t be booked.`);
        return {userId:id,name:st.name,phone:st.phone.number,phoneCc:st.phone.cc||'+91',...(st.gender?{gender:st.gender}:{}),...(st.age?{age:st.age}:{})}});
      await api.addParticipants(entry.id,rows);
    }
    for(const id of toRemove){await api.removeParticipant(entry.id,entry.participants[id]);delete entry.participants[id]}
    if(toAdd.length||toRemove.length)await refreshParticipants(entry);
  }
}
async function refreshParticipants(entry){
  const list=await api.participants(entry.id),phones=new Map(state.students.filter(s=>s.phone).map(s=>[s.phone.number,s.id]));
  entry.participants={};
  for(const p of list){const sid=p.userId&&S(String(p.userId))?String(p.userId):phones.get(A.phoneKey(p.phone));if(sid)entry.participants[sid]=String(p.participantId||p._id||p.studentCode||'')}
  const a=L.bundle.assessments.find(x=>String(x._id)===entry.id);if(a)a.participants=list;
  if(list.length&&entry.state==='CREATED'){entry.state='ONBOARDED';entry.stage=A.dayStage({state:'ONBOARDED'});if(a)a.state='ONBOARDED'}
  // A PSB-created day with nobody left on it is removed, so it doesn't sit empty in the coach app.
  // Only while nothing has been recorded: CREATED (no one yet) or ONBOARDED (roster only).
  if(!list.length&&a&&/^PSB /.test(a.name||'')&&(!a.state||['CREATED','ONBOARDED'].includes(String(a.state).toUpperCase()))){
    await api.deleteAssessment(entry.id);delete L.index[entry.date+'|'+entry.venue];L.bundle.assessments=L.bundle.assessments.filter(x=>x!==a);
  }
}
async function syncFailed(e){
  if(e.status===401){toast('Your session ended. Sign in again to keep working.');A.clearSession();showLogin('Your session ended. Sign in again.');return}
  if(!e.status||e.status>=500||e.status===429){
    L.failures++;const wait=[5,15,30,60][Math.min(L.failures-1,3)]*1000;L.retryAt=Date.now()+wait;
    setStatus('offline',e.message);clearTimeout(L.timers.retry);L.timers.retry=setTimeout(()=>{L.retryAt=0;flush()},wait);return;
  }
  setStatus('error',e.message);
  toast((e.local?'':'Not saved: ')+e.message+' Showing the latest saved data.');
  await refreshAll(true);
}

/* ---------------- read path (polling) ---------------- */
function editing(){
  if(typeof ui==='undefined')return true;
  if(ui.form||ui.plannerPicker||ui.venueMove)return true;
  const a=document.activeElement;return !!(a&&a.matches?.('input:not([type=checkbox]):not([type=radio]),textarea,select')&&a.id!=='liveEmail');
}
function merge(bundle,d){
  const p=bundle.psb;let changed=false;
  if(d.config&&(+d.config.version||0)!==(+p.config?.version||0)){p.config=d.config;changed=true}
  for(const [key,idKey] of [['staff','coachId'],['batches','id'],['profiles','playerId'],['attempts','id']]){
    const m=byId(d[key],idKey);for(const [id,v] of Object.entries(m)){if(v?.deleted)delete p[key][id];else p[key][id]=v;changed=true}
  }
  for(const [key,list] of Object.entries(d.removed||{}))for(const id of list||[]){if(p[key]?.[id]){delete p[key][id];changed=true}}
  if(Array.isArray(d.activity)&&d.activity.length){const seen=new Set(p.activity.map(e=>e.id).filter(Boolean));for(const e of d.activity)if(!e.id||!seen.has(e.id)){p.activity.push(e);changed=true}}
  if(d.serverTime)p.serverTime=d.serverTime;
  return changed;
}
async function poll(){
  if(!L.ready||L.busy||editing()||pendingOps().length)return;
  try{
    const d=normalizeDelta(await api.sync(L.since));
    if(!L.ready||L.busy||pendingOps().length)return;
    const before=L.since;L.since=d.serverTime||L.since;
    if(merge(L.bundle,d)&&before)rebuild();
    if(L.status==='offline'||L.status==='loading')setStatus('live');
  }catch(e){if(e.status===401)return syncFailed(e);setStatus('offline',e.message)}
}
const normalizeDelta=d=>({...(d||{}),removed:d?.removed||{}});
async function refreshAll(force){
  if(!L.ready&&!force)return;if(!force&&(L.busy||editing()||pendingOps().length))return;
  try{const b=await loadAll();if(!force&&(L.busy||pendingOps().length))return;rebuildFrom(b);setStatus('live')}
  catch(e){if(e.status===401)return syncFailed(e);setStatus('offline',e.message)}
}
function rebuild(){rebuildFrom(L.bundle)}
function rebuildFrom(bundle){const y=root.scrollY||0;apply(bundle);root.scrollTo?.(0,y)}
function startTimers(){stopTimers();const c=A.config();L.timers.poll=setInterval(poll,c.pollMs);L.timers.full=setInterval(()=>refreshAll(false),c.fullRefreshMs)}
function stopTimers(){for(const k of ['poll','full','flush','retry']){clearInterval(L.timers[k]);clearTimeout(L.timers[k])}}

/* ---------------- boot ---------------- */
async function boot(){
  showLoading();setStatus('loading');
  try{const b=await loadAll();apply(b);setStatus('live');startTimers()}
  catch(e){if(e.status===401){A.clearSession();showLogin('Your session ended. Sign in again.')}else showLoadError(e)}
}
function start(){
  L.active=true;document.body.classList.add('is-live');installPill();
  if(!A.token())return showLogin();
  boot();
}
async function signOut(){stopTimers();L.ready=false;await api.logout();showLogin()}

document.addEventListener('submit',async e=>{
  if(e.target.id!=='psbLogin')return;e.preventDefault();e.stopPropagation();
  const email=$('liveEmail').value.trim(),password=$('livePassword').value,err=$('liveLoginError'),btn=$('liveLoginBtn');
  if(!email||!password){err.hidden=false;err.textContent='Enter your email and password.';return}
  btn.disabled=true;btn.textContent='Signing in…';err.hidden=true;
  try{await api.login(email,password);boot()}
  catch(x){err.hidden=false;err.textContent=x.status===401||x.status===400||x.status===404?'Email or password is incorrect.':x.message;btn.disabled=false;btn.textContent='Sign in'}
},true);
document.addEventListener('click',e=>{
  const t=e.target.closest?.('[data-live]');if(!t)return;
  const k=t.dataset.live;
  if(k==='togglePassword'){const input=$('livePassword'),show=input.type==='password';input.type=show?'text':'password';
    t.textContent=show?'Hide':'Show';t.setAttribute('aria-pressed',String(show));input.focus();return}
  if(k==='retry'){e.preventDefault();boot()}
  else if(k==='signout'){e.preventDefault();signOut()}
  else if(k==='pill'&&(L.status==='error'||L.status==='offline')){L.retryAt=0;L.status==='error'?refreshAll(true):flush()}
});
document.addEventListener('change',e=>{
  const t=e.target;if(!t.dataset?.liveLevel)return;
  if(typeof roleKind==='function'&&roleKind()!=='admin')return;
  if(t.value)L.levelModules[t.dataset.liveLevel]=t.value;else delete L.levelModules[t.dataset.liveLevel];
  render();toast('Recording module saved');
});

/* ---------------- workspace hooks ---------------- */
function settingsHTML(){
  if(!L.active)return '';
  const u=A.user()||{},cfg=A.config(),mods=L.modules;
  const opts=sel=>`<option value="">Not linked</option>${mods.map(m=>`<option value="${esc(m.moduleId)}" ${m.moduleId===sel?'selected':''} ${m.ready===false||m.enabled===false?'disabled':''}>${esc(m.label||m.name)}${m.scope==='academy'?' · academy':''}${m.ready===false||m.enabled===false?' (not ready)':''}</option>`).join('')}`;
  return `<div class="card set-card live-settings"><h2>Recording modules</h2><p class="muted">Each level’s assessment day is recorded with this module in the coach app.</p>
    ${A.LEVEL_IDS.map(id=>{const Lv=LV[id];return `<div class="set-row"><label for="liveMod-${id}">${esc(Lv.name)}</label><select id="liveMod-${id}" data-live-level="${id}" ${roleKind()!=='admin'?'disabled':''}>${opts(L.levelModules[id])}</select></div>`}).join('')}
    ${mods.length?'':'<p class="live-msg">No modules were returned by the server.</p>'}</div>
   <div class="card set-card live-settings"><h2>Connection</h2>
    <div class="set-row"><span>Server</span><b>${esc(cfg.apiBase||location.origin)}</b></div>
    <div class="set-row"><span>Signed in as</span><b>${esc(u.email||u.name||'')}</b></div>
    <div class="set-row"><span>Status</span><b>${esc(LABEL[L.status]||L.status)}</b></div>
    <button class="btn" data-live="signout">Sign out</button></div>`;
}
function accountHTML(){return L.active?`<div class="eyebrow">Session</div><button role="menuitem" data-live="signout"><span class="grow"><b>Sign out</b><small>${esc(A.user()?.email||'')}</small></span></button>`:''}

/* ---------------- assessment day hooks (js/psb-day.js) ---------------- */
const entryOf=(date,venue)=>L.index[date+'|'+venue]||null;
/** The day screen read a fresher copy of the assessment: keep the planner's view of it in step. */
function noteDay(date,venue,a){
  const e=entryOf(date,venue);if(!e||!a)return;
  const before=e.stage?.key;Object.assign(e,{state:A.dayState(a),locked:A.dayLocked(a),stage:A.dayStage(a),coachId:a.attendanceData?.coach?.coachId?String(a.attendanceData.coach.coachId):e.coachId});
  const b=L.bundle?.assessments.find(x=>String(x._id)===e.id);if(b)Object.assign(b,{state:a.state,attendanceSession:a.attendanceSession,attendanceData:a.attendanceData});
  if(before!==e.stage.key&&typeof render==='function')render();
}
function moduleName(id){const m=(L.bundle?.modules||[]).find(x=>x.moduleId===id);return m?(m.label||m.name):''}

root.PSBLive={enabled,start,signOut,addVenue,afterRender:()=>{if(L.ready)schedule()},settingsHTML,accountHTML,
  entry:entryOf,locked:(date,venue)=>!!entryOf(date,venue)?.locked,noteDay,moduleName,
  refresh:()=>refreshAll(true),sessionEnded:()=>syncFailed({status:401}),
  get active(){return L.active},get ready(){return L.ready},get status(){return L.status},
  _debug:{L,flush,poll,refreshAll,pendingOps}};
})(typeof globalThis!=='undefined'?globalThis:window);
