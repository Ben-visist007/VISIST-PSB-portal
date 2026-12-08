// PSB portal ↔ Academy Assessment backend (SportsIntelligence `assetmgmt`).
// HTTP client, endpoint map and pure data mappers. No DOM access here, so the
// mappers run unchanged in node tests and in the local mock backend.
// Contract: docs/backend-integration.md
(function(root){
'use strict';
const TZ='Asia/Kolkata';
const KEYS={token:'psb_auth_token',user:'psb_auth_user'};
// Only the academy admin account (role enterprise_root_owner) can run the academy-workspace APIs.
const ACADEMY_ROLE='enterprise_root_owner';
const LEVEL_IDS=['spark','scout','star','champ'];

function config(){
  const c=root.PSB_CONFIG||{};
  return {live:true,apiBase:String(c.apiBase||'').replace(/\/+$/,''),
    context:String(c.assessmentContext||'assetmgmt/academy-assessment').replace(/^\/+|\/+$/g,''),
    pollMs:Math.max(3000,+c.pollMs||15000),fullRefreshMs:Math.max(10000,+c.fullRefreshMs||60000),
    windowPastDays:+c.windowPastDays||45,windowFutureDays:+c.windowFutureDays||90};
}
function paths(){
  const a='/'+config().context,w='/assetmgmt/academy-workspace';
  return {
    login:'/assetmgmt/admin/login',logout:'/assetmgmt/admin/logout',me:'/assetmgmt/admin/me',
    locations:'/assetmgmt/locations',coaches:'/assetmgmt/academy/coaches',players:'/assetmgmt/academy/players',
    posts:'/assetmgmt/allposts',
    assessments:a,assessment:id=>`${a}/${enc(id)}`,participants:id=>`${a}/${enc(id)}/participants`,
    participant:(id,pid)=>`${a}/${enc(id)}/participants/${enc(pid)}`,modules:`${a}/modules`,
    attendanceMarks:id=>`${a}/${enc(id)}/attendance-session/marks`,attendanceClose:id=>`${a}/${enc(id)}/attendance-session/close`,
    requestReview:id=>`${a}/${enc(id)}/request-review`,
    reviewStatus:id=>`${a}/${enc(id)}/match-review/status`,reviewGenerate:id=>`${a}/${enc(id)}/match-review/generate`,
    reviewGenerateAll:id=>`${a}/${enc(id)}/match-review/generate-bulk`,postReports:id=>`/assetmgmt/post/${enc(id)}/reports`,
    wsSync:`${w}/sync`,wsConfig:`${w}/config`,wsStaff:id=>`${w}/staff/${enc(id)}`,wsBatch:id=>`${w}/batches/${enc(id)}`,
    wsPlayer:id=>`${w}/players/${enc(id)}`,wsAttempt:id=>`${w}/attempts/${enc(id)}`,wsActivity:`${w}/activity`};
}
const enc=encodeURIComponent;

/* ---------------- session ---------------- */
function store(){try{return root.localStorage||null}catch(_){return null}}
function token(){return store()?.getItem(KEYS.token)||null}
function user(){try{return JSON.parse(store()?.getItem(KEYS.user)||'null')}catch(_){return null}}
function setSession(t,u){const s=store();if(!s)return;s.setItem(KEYS.token,t);s.setItem(KEYS.user,JSON.stringify(u))}
function clearSession(){const s=store();if(!s)return;s.removeItem(KEYS.token);s.removeItem(KEYS.user)}

/* ---------------- http ---------------- */
class ApiError extends Error{constructor(status,message,body){super(message);this.name='ApiError';this.status=status;this.body=body}}
function messageOf(d){
  if(!d||typeof d!=='object')return typeof d==='string'&&d.length<200?d:'';
  const m=d.message?.MESSAGE||(typeof d.message==='string'?d.message:'')||d.error?.message||(typeof d.error==='string'?d.error:'')||d.details?.message||'';
  // RejectData reads "INVALID_GENDER. Select the student's gender": show only the sentence.
  return String(m).replace(/^[A-Z][A-Z0-9_]+\.\s+(?=\S)/,'');
}
const unwrap=d=>d&&typeof d==='object'&&!Array.isArray(d)&&'data' in d?d.data:d;
async function request(method,path,{body,query,headers:extra}={}){
  const cfg=config(),origin=root.location?.origin||'http://localhost';
  const url=new URL(cfg.apiBase+path,origin);
  if(query)for(const [k,v] of Object.entries(query))if(v!==undefined&&v!==null&&v!=='')url.searchParams.set(k,String(v));
  const headers={Accept:'application/json',...extra},t=token();
  if(t)headers.Authorization='Bearer '+t;
  if(body!==undefined)headers['Content-Type']='application/json';
  let res;
  try{res=await root.fetch(url.toString(),{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'})}
  catch(_){throw new ApiError(0,'Cannot reach the server. Check the connection.',null)}
  const text=await res.text();let data=null;
  if(text){try{data=JSON.parse(text)}catch(_){data=text}}
  if(!res.ok)throw new ApiError(res.status,messageOf(data)||`Request failed (${res.status})`,data);
  // Some assetmgmt routes answer HTTP 200 with an error code in the body.
  if(data&&typeof data==='object'&&(data.error===true||data.success===false))throw new ApiError(+data.code||400,messageOf(data)||'Request failed',data);
  return data;
}
const listOf=(d,...keys)=>{const x=unwrap(d);if(Array.isArray(x))return x;for(const k of keys)if(Array.isArray(x?.[k]))return x[k];return []};

/* ---------------- endpoints ---------------- */
const api={
  async login(email,password){
    const r=await request('POST',paths().login,{body:{email,password}});
    if(r?.code&&+r.code!==200)throw new ApiError(+r.code,messageOf(r)||'Sign-in failed',r);
    const d=r?.data;if(!d?.token?.token)throw new ApiError(500,'Sign-in failed: the server sent no session token.',r);
    if(d.role!==ACADEMY_ROLE){api.logoutWith(d.token.token);throw new ApiError(403,'This account can’t open the PSB workspace. Sign in with the academy account.',r)}
    const u={id:d._id,email:d.email?.email||email,name:personName(d)||d.email?.email||email,
      role:d.role,academyName:d.academyProfile?.academyName||'',logo:d.academyProfile?.logo||null,expiry:d.token.expiry||null};
    setSession(d.token.token,u);return u;
  },
  async logout(){try{await request('POST',paths().logout,{body:{}})}catch(_){}clearSession()},
  logoutWith(t){try{root.fetch(new URL(config().apiBase+paths().logout,root.location?.origin||'http://localhost').toString(),{method:'POST',headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},body:'{}'}).catch(()=>{})}catch(_){}},
  async locations(){return listOf(await request('GET',paths().locations),'locations')},
  async createLocation({name}){const r=unwrap(await request('POST',paths().locations,{body:{name}}));if(!r?._id)throw new ApiError(500,'The server added the venue but sent no id.',r);return r},
  async coaches(){return listOf(await request('GET',paths().coaches,{query:{limit:0}}),'coaches')},
  async players(){return listOf(await request('GET',paths().players,{query:{limit:0}}),'players')},
  /** New player under this academy. An existing player of this academy with the same phone comes back with created:false. */
  async createPlayer({name,phone,gender,dob,coachId}){
    const r=unwrap(await request('POST',paths().players,{body:{name,phone:{cc:phone.cc||'+91',number:phone.number},gender,dob,...(coachId?{coachId}:{})}}));
    const id=r?.user?._id;if(!id)throw new ApiError(500,'The server added the player but sent no id.',r);
    return {id:String(id),created:r.created!==false,coachId:r.linkedCoach?String(r.linkedCoach):null};
  },
  /** New coach under this academy (an existing coach with that phone is returned as is). */
  async createCoach({name,phone}){
    const r=unwrap(await request('POST',paths().coaches,{body:{name,phone:{cc:phone.cc||'+91',number:phone.number}}}));
    if(!r?._id)throw new ApiError(500,'The server added the coach but sent no id.',r);
    return {...r,id:String(r._id)};
  },
  async modules(){return listOf(await request('GET',paths().modules,{query:{includeSkills:0}}),'modules')},
  /** Assessments dated from..to (YYYY-MM-DD, inclusive), all pages. */
  async assessments(from,to){
    const out=[];
    for(let page=1;page<=50;page++){
      const r=unwrap(await request('GET',paths().assessments,{query:{page,limit:100,sortBy:'date',sortOrder:'asc',startDate:from,endDate:to}}));
      const list=Array.isArray(r)?r:r?.assessments||[];out.push(...list);
      const pages=r?.pagination?.totalPages??1;
      if(!list.length||page>=pages)break;
    }
    return out.filter(a=>{const d=istDate(a.date);return (!from||d>=from)&&(!to||d<=to)});
  },
  async createAssessment(input){
    const r=unwrap(await request('POST',paths().assessments,{body:input}));
    const id=r?._id||r?.id||r?.assessment?._id||r?.assessmentId;
    if(!id)throw new ApiError(500,'The server created the assessment but sent no id.',r);
    return {...(r?.assessment||r),_id:id};
  },
  async participants(id){return listOf(await request('GET',paths().participants(id)),'participants')},
  async addParticipants(id,students){
    const res={added:0,skipped:0};
    for(let i=0;i<students.length;i+=100){const r=unwrap(await request('POST',paths().participants(id),{body:{students:students.slice(i,i+100)}}));
      res.skipped+=r?.skipped??0;res.added+=r?.added??students.slice(i,i+100).length-(r?.skipped??0)}
    return res;
  },
  async deleteAssessment(id){return unwrap(await request('DELETE',paths().assessment(id)))},
  /* ---- assessment day workflow (same calls as the Academy Assessment Portal) ---- */
  async assessment(id){return unwrap(await request('GET',paths().assessment(id)))},
  async updateAssessment(id,patch){return unwrap(await request('PATCH',paths().assessment(id),{body:patch}))},
  /** Participants with the day's meta: attendanceSession, makeUpOf, makeUpAssessmentId, skills. */
  async participantsFull(id){const d=unwrap(await request('GET',paths().participants(id)));return {...(d||{}),participants:Array.isArray(d?.participants)?d.participants:[]}},
  /** The coach who records this day in the SmartAssessments app. */
  async linkRecordingCoach(id,c){return api.updateAssessment(id,{'attendanceData.coach':{name:c.name,phone:String(c.phone.number),phoneCc:c.phone.cc||'+91',exists:true,coachId:c.id}})},
  async saveAttendanceMarks(id,marks){return unwrap(await request('PUT',paths().attendanceMarks(id),{body:{marks}}))},
  /** Final: every player PRESENT or ABSENT. Locks the roster and opens recording. */
  async closeAttendance(id,marks){return unwrap(await request('POST',paths().attendanceClose(id),{body:{marks}}))},
  async requestReview(id){return unwrap(await request('POST',paths().requestReview(id),{body:{}}))},
  async reviewStatus(id){return unwrap(await request('GET',paths().reviewStatus(id)))},
  async generateReport(id,participantIndex){return unwrap(await request('POST',paths().reviewGenerate(id),{body:{participantIndex}}))},
  async generateAllReports(id){return unwrap(await request('POST',paths().reviewGenerateAll(id),{body:{}}))},
  /** Every recorded clip of one player: [{_id, videoUrl, thumbnailUrl, fileName, type, createdAt, aiFeedbackState}]. */
  async playerPosts(playerId){const r=await request('GET',paths().posts,{query:{playerId,page:1,limit:1000}});return Array.isArray(r?.posts)?r.posts:listOf(r,'posts')},
  async postReport(postId,type){const r=unwrap(await request('POST',paths().postReports(postId),{body:{type,generateType:'regenerate'}}));const url=r?.url||r?.reportUrl;if(!url)throw new ApiError(500,'The server made no report for this video.',r);return url},
  async removeParticipant(id,pid){return unwrap(await request('DELETE',paths().participant(id,pid)))},
  async sync(since){
    try{return unwrap(await request('GET',paths().wsSync,{query:{since}}))}
    catch(e){if(e.status===404)throw new ApiError(404,'This server doesn’t have the PSB workspace module yet (academy-workspace). Deploy the backend branch feature/academy-workspace-psb to it.',e.data);throw e}
  },
  async putConfig(cfg){return unwrap(await request('PUT',paths().wsConfig,{body:cfg}))},
  async putStaff(id,data){return unwrap(await request('PUT',paths().wsStaff(id),{body:data}))},
  async putBatch(id,data){return unwrap(await request('PUT',paths().wsBatch(id),{body:data}))},
  async deleteBatch(id){return unwrap(await request('DELETE',paths().wsBatch(id)))},
  async putPlayer(id,data){return unwrap(await request('PUT',paths().wsPlayer(id),{body:data}))},
  async putAttempt(id,data){return unwrap(await request('PUT',paths().wsAttempt(id),{body:data}))},
  async deleteAttempt(id){return unwrap(await request('DELETE',paths().wsAttempt(id)))},
  async postActivity(entries){return unwrap(await request('POST',paths().wsActivity,{body:{entries}}))},
};

/* ---------------- mappers ---------------- */
function istDate(x){
  if(!x)return '';
  if(typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x))return x;
  const d=new Date(x);if(isNaN(d))return '';
  return d.toLocaleDateString('en-CA',{timeZone:TZ});
}
const todayIST=(now=new Date())=>istDate(now);
// Server text is typed by people in other apps: drop characters that could open a tag or end an attribute.
const clean=(s,max=200)=>String(s??'').replace(/[<>"`]/g,'').replace(/\s+/g,' ').trim().slice(0,max);
function personName(u){
  const n=u?.profileData?.name,full=[n?.firstName,n?.lastName].filter(Boolean).join(' ').trim();
  return clean(full)||clean(u?.name)||(u?.phone?.number?'Player '+String(u.phone.number).slice(-4):'Unnamed');
}
function splitName(name){const p=String(name||'').trim().split(/\s+/).filter(Boolean);return {firstName:p[0]||'',lastName:p.slice(1).join(' ')}}
function ageFrom(dob,today){
  if(!dob)return null;let y,m,d;const s=String(dob);
  let x=s.match(/^(\d{2})-(\d{2})-(\d{4})$/);if(x)[d,m,y]=[+x[1],+x[2],+x[3]];
  else{x=s.match(/^(\d{4})-(\d{2})-(\d{2})/);if(!x)return null;[y,m,d]=[+x[1],+x[2],+x[3]]}
  const [ty,tm,td]=today.split('-').map(Number);let a=ty-y;if(tm<m||(tm===m&&td<d))a--;
  return a>=0&&a<100?a:null;
}
/** Indian mobile → {cc,number}; null when not a valid 10-digit mobile. */
function normalizePhone(raw){
  let s=String(raw||'').replace(/[\s()-]/g,'');
  if(s.startsWith('+91'))s=s.slice(3);else if(s.startsWith('0091'))s=s.slice(4);else if(/^91\d{10}$/.test(s))s=s.slice(2);else if(/^0\d{10}$/.test(s))s=s.slice(1);
  return /^[6-9]\d{9}$/.test(s)?{cc:'+91',number:s}:null;
}
const phoneKey=p=>{if(!p)return '';if(typeof p==='string')return normalizePhone(p)?.number||'';return normalizePhone(p.number)?.number||''};
const genderOf=g=>{const x=String(g||'').trim().toLowerCase();return x==='male'||x==='m'?'Male':x==='female'||x==='f'?'Female':x?'Other':null};
const coachOfPlayer=p=>p?.coach||p?.roleAssociation?.associates?.[0]||null;
/* ---------------- assessment day workflow ---------------- */
// Backend states, in order (models/assessment.js). Older records may still carry the legacy `status` names.
const DAY_STATES=['CREATED','ONBOARDED','RECORDING_IN_PROGRESS','RECORDING_COMPLETE','ASSESSMENTS_COMPLETE'];
const LEGACY_STATE={PLANNING:'CREATED',READY:'ONBOARDED',ONGOING:'RECORDING_IN_PROGRESS',UNDER_REVIEW:'RECORDING_COMPLETE',DONE:'ASSESSMENTS_COMPLETE'};
function dayState(a){const s=String(a?.state||a?.status||'CREATED').toUpperCase();return DAY_STATES.includes(s)||s==='FAILED'?s:(LEGACY_STATE[s]||'CREATED')}
const stateAtLeast=(s,min)=>DAY_STATES.indexOf(s)>=DAY_STATES.indexOf(min);
const attendanceClosed=a=>String(a?.attendanceSession?.status||'').toUpperCase()==='CLOSED';
/** Players can be added or removed only while attendance is open and nothing has been recorded. */
function dayLocked(a){return attendanceClosed(a)||stateAtLeast(dayState(a),'RECORDING_IN_PROGRESS')}
function dayStage(a){
  const s=dayState(a);
  if(s==='ASSESSMENTS_COMPLETE')return {key:'done',label:'Completed'};
  if(s==='RECORDING_COMPLETE')return {key:'reports',label:'Reports'};
  if(s==='FAILED')return {key:'failed',label:'Needs attention'};
  if(attendanceClosed(a)||s==='RECORDING_IN_PROGRESS')return {key:'recording',label:'Recording'};
  if(s==='ONBOARDED')return {key:'attendance',label:'Attendance open'};
  return {key:'players',label:'Adding players'};
}
/** Mobile capture status of one participant, as the Assessment Portal shows it. */
function captureStatus(p){
  if(p?.attendance===false||String(p?.attendanceStatus||'').toUpperCase()==='ABSENT')return 'Absent';
  const done=+p?.reportSkillsCompleted||0,total=+p?.reportSkillsTotal||0;
  return total&&done>=total?'Complete':done>0?'In progress':'Pending';
}
/** Report status of one row of match-review/status. */
function reportLabel(r){
  if(r?.isAbsent)return {key:'absent',label:'Absent'};
  const s=r?.matchReviewStatus;
  if(s==='generating')return {key:'generating',label:'Generating…'};
  if(s==='completed'&&r.existingReport)return {key:'ready',label:'Report ready'};
  if(s==='failed')return {key:'failed',label:'Failed'};
  if(r?.isEligible)return {key:'eligible',label:'Ready to generate'};
  const u=+r?.uploadedPosts||0,e=+r?.expectedPosts||0;
  if(!u)return {key:'none',label:'No videos'};
  if(u<e)return {key:'videos',label:`Awaiting videos (${u}/${e})`};
  return {key:'feedback',label:`Awaiting feedback (${+r.reviewedPosts||0}/${+r.totalPosts||u})`};
}
/** Who records a day by default: the venue's head coach, else the coach with most of the booked players. */
function defaultRecordingCoach(coaches,venue,rosterCoachIds){
  const ok=(coaches||[]).filter(c=>!c.placeholder&&c.phone?.number);
  const head=ok.find(c=>c.role==='head'&&(c.venues||[]).includes(venue));if(head)return head;
  const n={};for(const id of rosterCoachIds||[])n[id]=(n[id]||0)+1;
  return ok.filter(c=>n[c.id]).sort((a,b)=>n[b.id]-n[a.id])[0]||ok.find(c=>(c.venues||[]).includes(venue))||ok[0]||null;
}
/* Minimal ZIP writer (stored, no compression): PDFs are already compressed. */
const CRC_TABLE=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(b){let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRC_TABLE[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
function storeZip(files){
  const te=new TextEncoder(),parts=[],central=[],DOS_DATE=(46<<9)|(1<<5)|1;let off=0; // 1 Jan 2026
  for(const f of files){
    const name=te.encode(f.name),data=f.data instanceof Uint8Array?f.data:new Uint8Array(f.data),crc=crc32(data);
    const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(12,DOS_DATE,true);
    h.setUint32(14,crc,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,name.length,true);
    parts.push(new Uint8Array(h.buffer),name,data);
    const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(14,DOS_DATE,true);
    c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,name.length,true);c.setUint32(42,off,true);
    central.push(new Uint8Array(c.buffer),name);off+=30+name.length+data.length;
  }
  const size=central.reduce((n,x)=>n+x.length,0),e=new DataView(new ArrayBuffer(22));
  e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,size,true);e.setUint32(16,off,true);
  const all=[...parts,...central,new Uint8Array(e.buffer)],out=new Uint8Array(all.reduce((n,x)=>n+x.length,0));let p=0;for(const x of all){out.set(x,p);p+=x.length}
  return out;
}

function assessmentPlace(a){return String(a?.location||a?.venue||'').trim().toLowerCase()}
function matchVenue(a,venues){const s=assessmentPlace(a);if(!s)return null;return venues.find(v=>[v.id,v.name,v.value].some(x=>String(x||'').trim().toLowerCase()===s))||null}

/**
 * Backend bundle → PSB workspace data.
 * bundle: {user, locations, coaches, players, modules, assessments:[{...assessment, participants:[...]}],
 *          psb:{config, staff, batches, profiles, attempts, activity, serverTime}}
 */
function buildWorkspace(bundle,{today}){
  const psb=bundle.psb||{},staff=psb.staff||{},profiles=psb.profiles||{};
  const venues=(bundle.locations||[]).filter(l=>l&&l.isActive!==false).map(l=>({id:String(l._id),name:clean(l.name||l.value)||'Venue',value:l.value||'',sub:clean(psb.config?.venueNotes?.[l._id])}));
  if(!venues.length)venues.push({id:'no-venue',name:'Add a venue',value:'',sub:'Add your first venue in Coaches & venues',placeholder:true});
  const venueIds=new Set(venues.map(v=>v.id));
  const batches=Object.values(psb.batches||{}).filter(b=>b&&!b.deleted).map(b=>({id:String(b.id),name:clean(b.name)||'Batch',coachId:String(b.coachId),venue:String(b.venue),days:(b.days||[]).map(Number),start:b.start||'16:00',end:b.end||'17:00'}));
  const coaches=(bundle.coaches||[]).map(c=>{const s=staff[c._id]||{},own=[...new Set(batches.filter(b=>b.coachId===String(c._id)).map(b=>b.venue))];
    const role=s.role==='head'?'head':'assistant';
    return {id:String(c._id),name:personName(c),role,title:role==='head'?'Head coach':(clean(s.title)||'Coach'),
      venues:role==='head'?venues.map(v=>v.id):((s.venues||[]).filter(v=>venueIds.has(v)).length?(s.venues||[]).filter(v=>venueIds.has(v)):own.length?own:[venues[0].id]),
      batch:role==='head'?'All venues':clean(s.batch),joined:s.joined||istDate(c.createdAt)||today,phone:c.phone||null,...(c.profileData?.pic?{photo:c.profileData.pic}:{})}});
  const coachIds=new Set(coaches.map(c=>c.id));
  const attemptsBy={};
  for(const a of Object.values(psb.attempts||{}))if(a&&!a.deleted&&LEVEL_IDS.includes(a.level))(attemptsBy[a.playerId]||=[]).push({id:a.id,date:istDate(a.date),level:a.level,scores:Object.fromEntries(Object.entries(a.scores||{}).map(([k,v])=>[k,Math.max(0,Math.min(100,+v||0))])),...(a.batch?{batch:a.batch}:{}),...(a.videos?{videos:a.videos}:{}),...(a.assessmentId?{assessmentId:a.assessmentId}:{})});
  const students=[];
  for(const p of bundle.players||[]){
    const id=String(p._id),prof=profiles[id]||{},batch=batches.find(b=>b.id===prof.batchId)||null;
    let coachId=String(prof.coachId||batch?.coachId||coachOfPlayer(p)||'');
    if(!coachIds.has(coachId)){
      if(!coachIds.has('unassigned')){coaches.push({id:'unassigned',name:'Unassigned',role:'assistant',title:'Needs a coach',venues:venues.map(v=>v.id),batch:'',joined:today,placeholder:true});coachIds.add('unassigned')}
      coachId='unassigned';
    }
    const venue=venueIds.has(prof.venue)?prof.venue:batch&&venueIds.has(batch.venue)?batch.venue:(coaches.find(c=>c.id===coachId)?.venues[0]||venues[0].id);
    students.push({id,name:personName(p),age:prof.age??ageFrom(p.profileData?.dob,today)??null,coachId,venue,
      batchId:batch&&batch.coachId===coachId&&batch.venue===venue?batch.id:null,joined:prof.joined||istDate(p.createdAt)||today,
      ability:0,weak:null,attempts:(attemptsBy[id]||[]).sort((a,b)=>a.date.localeCompare(b.date)),notified:(prof.notified||[]).map(x=>clean(x,80)),note:clean(prof.note,300),
      phone:p.phone?.number?{cc:p.phone.cc||'+91',number:String(p.phone.number)}:null,gender:genderOf(p.profileData?.gender),...(p.profileData?.pic?{photo:p.profileData.pic}:{})});
  }
  // Bookings: one backend assessment per (date, venue); its participants are the PSB plan for that day.
  const plans={},index={},byPhone=new Map(students.filter(s=>s.phone).map(s=>[s.phone.number,s.id])),ids=new Set(students.map(s=>s.id));
  for(const a of bundle.assessments||[]){
    const date=istDate(a.date),v=matchVenue(a,venues);if(!date||!v)continue;
    const key=date+'|'+v.id;if(index[key]&&index[key].id!==String(a._id))continue;
    const entry=index[key]={id:String(a._id),date,venue:v.id,participants:{},name:clean(a.name),state:dayState(a),locked:dayLocked(a),
      stage:dayStage(a),coachId:a.attendanceData?.coach?.coachId?String(a.attendanceData.coach.coachId):null,makeUpOf:a.makeUpOf?String(a.makeUpOf):null};
    for(const p of a.participants||[]){
      const sid=p.userId&&ids.has(String(p.userId))?String(p.userId):byPhone.get(phoneKey(p.phone))||null;
      if(!sid)continue;entry.participants[sid]=String(p.participantId||p._id||p.studentCode||'');
      (plans[date]||=[]).includes(sid)||plans[date].push(sid);
    }
  }
  const log=(psb.activity||[]).slice().sort((a,b)=>String(b.at||b.date).localeCompare(String(a.at||a.date))).map(e=>({date:istDate(e.date||e.at),kind:e.kind||'info',text:clean(e.text,500),...(e.student?{student:e.student}:{})}));
  return {venues,coaches,students,batches,plans,index,log,venueMoves:psb.config?.venueMoves||{},config:psb.config||null};
}

/* ---------------- change detection ---------------- */
const stable=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(key=>[key,x[key]])):x);
/** Comparable snapshot of what PSB writes back. `serverPlayers` = ids the backend already knows. */
function snapshot(w){
  const players={},batches={},staff={},plans={};
  for(const s of w.students)players[s.id]=stable({coachId:s.coachId,venue:s.venue,batchId:s.batchId||null,joined:s.joined,note:s.note||'',notified:s.notified||[],age:s.age??null});
  for(const b of w.batches||[])batches[b.id]=stable({name:b.name,coachId:b.coachId,venue:b.venue,days:b.days,start:b.start,end:b.end});
  for(const c of w.coaches)if(!c.placeholder)staff[c.id]=stable({role:c.role,title:c.title||'',venues:c.venues||[],batch:c.batch||'',joined:c.joined||''});
  for(const [d,list] of Object.entries(w.plans||{}))if(list.length)plans[d]=[...list].sort();
  return {players,batches,staff,plans,config:stable(w.config||null),logCount:(w.log||[]).length};
}
/** Ordered write operations that turn `prev` into `next`. New coaches first (players, batches
 *  and staff rows point at them), then new players, then everything else. */
function diff(prev,next,serverPlayers,serverCoaches){
  const ops=[],known=id=>serverPlayers.has(id),knownCoach=id=>!serverCoaches||serverCoaches.has(id);
  for(const id of Object.keys(next.staff))if(!knownCoach(id))ops.push({type:'createCoach',id});
  for(const id of Object.keys(next.players))if(!known(id))ops.push({type:'onboard',id});
  for(const [id,v] of Object.entries(next.batches))if(prev.batches[id]!==v)ops.push({type:'putBatch',id,data:JSON.parse(v)});
  for(const id of Object.keys(prev.batches))if(!(id in next.batches))ops.push({type:'deleteBatch',id});
  for(const [id,v] of Object.entries(next.staff))if(prev.staff[id]!==v)ops.push({type:'putStaff',id,data:JSON.parse(v)});
  for(const [id,v] of Object.entries(next.players))if(known(id)&&prev.players[id]!==v)ops.push({type:'putPlayer',id,data:JSON.parse(v)});
  if(prev.config!==next.config&&next.config!=='null')ops.push({type:'putConfig',data:JSON.parse(next.config)});
  for(const date of new Set([...Object.keys(prev.plans),...Object.keys(next.plans)])){
    const a=new Set(prev.plans[date]||[]),b=new Set(next.plans[date]||[]);
    const add=[...b].filter(x=>!a.has(x)),remove=[...a].filter(x=>!b.has(x));
    if(add.length||remove.length)ops.push({type:'book',date,add,remove});
  }
  if(next.logCount>prev.logCount)ops.push({type:'activity',count:next.logCount-prev.logCount});
  return ops;
}

const PSBApi={ACADEMY_ROLE,config,paths,api,request,ApiError,token,user,setSession,clearSession,unwrap,
  istDate,todayIST,personName,genderOf,clean,splitName,ageFrom,normalizePhone,phoneKey,matchVenue,buildWorkspace,snapshot,diff,stable,LEVEL_IDS,
  DAY_STATES,dayState,stateAtLeast,attendanceClosed,dayLocked,dayStage,captureStatus,reportLabel,defaultRecordingCoach,crc32,storeZip};
root.PSBApi=PSBApi;
})(typeof globalThis!=='undefined'?globalThis:window);
