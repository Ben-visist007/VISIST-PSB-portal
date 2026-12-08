// Local stand-in for the SportsIntelligence `assetmgmt` backend, for development and tests.
// Serves the portal in live mode plus:
//  · the existing endpoints the PSB portal reuses, in the response shapes the Academy
//    Assessment Portal frontend expects (see docs/backend-integration.md), and
//  · the /assetmgmt/academy-workspace/* module (SportsIntelligence-backend, branch
//    feature/academy-workspace-psb), with the same paths, bodies and response shapes as the real one.
// Seeded from the portal's own sample academy. In-memory: restarting resets it.
//   node tools/mock-backend.mjs [--port 4300]
// Sign in: admin@psb.test / psb-demo-2026
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const args=process.argv.slice(2),PORT=+(args[args.indexOf('--port')+1]||0)||+process.env.PORT||4300;
const ADMIN={_id:'64a000000000000000000001',email:'admin@psb.test',password:'psb-demo-2026',academyName:'Padukone School of Badminton'};

/* ---------------- seed from the sample academy ---------------- */
function sampleAcademy(){
  const node={hidden:true,inert:false,setAttribute(){},classList:{toggle(){}},insertAdjacentHTML(){}};
  const ctx=vm.createContext({console,Date,Math,Map,Set,Intl,Array,Object,String,Number,JSON,parseInt,parseFloat,isNaN,
    document:{body:node,getElementById:()=>node,querySelector:()=>node,addEventListener(){}},window:{addEventListener(){}},
    matchMedia:()=>({matches:false}),setTimeout:()=>0,requestAnimationFrame:()=>0});
  vm.runInContext(fs.readFileSync(path.join(ROOT,'js/coaching-logic.js'),'utf8'),ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT,'js/workspace.js'),'utf8').replace('\nPSBLive.start();','\n')+'\n'+fs.readFileSync(path.join(ROOT,'tests/fixtures/sample-academy.js'),'utf8')+'\nstate=seeded();',ctx);
  return JSON.parse(vm.runInContext('JSON.stringify({state,COACHES,VENUES,PLAN,rules})',ctx));
}
let seq=0x100;const oid=()=>(seq++).toString(16).padStart(24,'64b0000000000000000000');
let lastMs=0;const stamp=()=>{lastMs=Math.max(Date.now(),lastMs+1);return new Date(lastMs).toISOString()};
const split=n=>{const p=n.split(' ');return {firstName:p[0],lastName:p.slice(1).join(' ')}};

function seed(){
  const x=sampleAcademy(),now=stamp(),db={tokens:new Set(),locations:[],coaches:[],players:[],assessments:[],modules:[],posts:[],
    psb:{config:null,staff:{},batches:{},profiles:{},attempts:{},activity:[]}};
  const V={},C={},P={};
  for(const v of x.VENUES){const _id=oid();V[v.id]=_id;db.locations.push({_id,name:v.name,value:v.name.toLowerCase(),adminId:ADMIN._id,isActive:true,createdAt:now,updatedAt:now})}
  x.COACHES.forEach((c,i)=>{const _id=oid();C[c.id]=_id;db.coaches.push({_id,role:'coach',phone:{cc:'+91',number:String(9845000010+i)},parentAssociation:ADMIN._id,profileData:{name:split(c.name)},state:{state:'active_never_logged_in'},createdAt:c.joined+'T04:30:00.000Z'});
    db.psb.staff[_id]={coachId:_id,role:c.role,title:c.title,venues:c.venues.map(v=>V[v]),batch:c.batch,joined:c.joined,updatedAt:now}});
  for(const b of x.state.batches)db.psb.batches[b.id]={...b,coachId:C[b.coachId],venue:V[b.venue],updatedAt:now};
  x.state.students.forEach((s,i)=>{const _id=oid();P[s.id]=_id;
    db.players.push({_id,role:'player',phone:{cc:'+91',number:String(9900100000+i)},roleAssociation:{type:'one',associateRole:'coach',associates:[C[s.coachId]]},parentAssociation:ADMIN._id,
      profileData:{name:split(s.name),gender:i%2?'female':'male',dob:`01-01-${2026-(s.age||8)}`},state:{state:'active_never_logged_in'},createdAt:s.joined+'T04:30:00.000Z'});
    db.psb.profiles[_id]={playerId:_id,coachId:C[s.coachId],venue:V[s.venue],batchId:s.batchId,joined:s.joined,note:s.note||'',notified:s.notified||[],age:s.age,updatedAt:now};
    s.attempts.forEach((a,j)=>{const id=`att-${_id}-${j}`;db.psb.attempts[id]={id,playerId:_id,date:a.date,level:a.level,scores:a.scores,
      ...(a.batch?{batch:{...a.batch,coachId:C[a.batch.coachId]||a.batch.coachId,venue:V[a.batch.venue]||a.batch.venue}}:{}),source:'ai',updatedAt:now}})});
  const levels=['spark','scout','star','champ'],names={spark:'Spark',scout:'Scout',star:'Star',champ:'Champ'};
  db.modules.push({moduleId:'FUNDAMENTALS',name:'Fundamentals',label:'Start Strong',scope:'system',level:'beginner',isActive:true,enabled:true,ready:true,version:1,academyId:null,skillCount:6});
  db.modules.push({moduleId:'BL_1_5',name:'BL 1.5',label:'Full skill check',scope:'system',level:'intermediate',isActive:true,enabled:true,ready:true,version:1,academyId:null,skillCount:18});
  for(const l of levels)db.modules.push({moduleId:'CM_'+crypto.createHash('md5').update(l).digest('hex').slice(0,24),name:`PSB ${names[l]} collection`,label:`PSB ${names[l]} collection`,scope:'academy',level:'custom',isActive:true,enabled:true,ready:true,version:1,academyId:ADMIN._id,skillCount:4});
  db.psb.config={version:1,plan:x.PLAN,rules:x.rules,venueMoves:{},levelModules:Object.fromEntries(levels.map((l,i)=>[l,db.modules[2+i].moduleId])),curriculum:null,updatedAt:now};
  db.psb.activity=x.state.log.slice().reverse().map((e,i)=>({id:'act-'+i,date:e.date,kind:e.kind,text:e.text,at:now}));
  return db;
}
let db=seed();

/* ---------------- http helpers ---------------- */
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp'};
function send(res,status,body,headers={}){const s=JSON.stringify(body);res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store',...headers});res.end(s)}
const ok=(res,data,extra={})=>send(res,200,{success:true,error:false,code:200,message:'OK',...extra,data});
const fail=(res,status,message,extra={})=>send(res,status,{code:status,message,type:'Data error',...extra});
async function bodyOf(req){let raw='';for await(const c of req)raw+=c;if(!raw)return {};try{return JSON.parse(raw)}catch{return null}}
function serveStatic(req,res,pathname){
  if(pathname==='/js/config.js'){res.writeHead(200,{'Content-Type':TYPES['.js'],'Cache-Control':'no-store'});return res.end("window.PSB_CONFIG={apiBase:'',pollMs:"+(+process.env.PSB_POLL_MS||4000)+"};\n")}
  const file=path.resolve(ROOT,'.'+decodeURIComponent(pathname==='/'?'/index.html':pathname));
  if(!file.startsWith(ROOT+path.sep)||/[\\/](\.git|node_modules|tools|tests)[\\/]/.test(file))return fail(res,404,'Not found');
  fs.readFile(file,(err,buf)=>{if(err)return fail(res,404,'Not found');res.writeHead(200,{'Content-Type':TYPES[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(buf)});
}
const phoneNo=p=>String(p?.number??p??'').replace(/\D/g,'').slice(-10);
const istDate=x=>/^\d{4}-\d{2}-\d{2}$/.test(String(x))?x:new Date(x).toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'});

/* ---------------- routes ---------------- */
async function api(req,res,url){
  const p=url.pathname,m=req.method,ctx='/assetmgmt/academy-assessment';
  if(m==='POST'&&p==='/assetmgmt/admin/login'){
    const b=await bodyOf(req)||{};
    if(b.email!==ADMIN.email||b.password!==ADMIN.password)return send(res,401,{code:401,message:'Invalid email or password'});
    const token=crypto.randomBytes(24).toString('hex');db.tokens.add(token);
    return send(res,200,{code:200,message:'user logged in successfully',data:{_id:ADMIN._id,email:{email:ADMIN.email},role:'enterprise_root_owner',token:{token,expiry:Date.now()+864e5},
      identifier:{type:'email',id:ADMIN.email},academyProfile:{academyName:ADMIN.academyName},profileData:{name:{firstName:'PSB',lastName:'Admin'}}}});
  }
  if(p.startsWith('/__mock/'))return mockAdmin(req,res,p);
  const auth=req.headers.authorization||'',tok=auth.startsWith('Bearer ')?auth.slice(7):'';
  if(!tok)return send(res,400,{code:400,message:'authentication error',subCode:7,type:'Data error'});
  if(!db.tokens.has(tok))return send(res,401,{code:401,message:'unauthorized! invalid token. error in verifying token',type:'Data error'});
  if(m==='POST'&&p==='/assetmgmt/admin/logout'){db.tokens.delete(tok);return send(res,200,{code:200,message:'Logged out'})}
  if(m==='GET'&&p==='/assetmgmt/admin/me')return send(res,200,{code:200,data:{_id:ADMIN._id,email:{email:ADMIN.email},role:'admin'}});
  if(m==='GET'&&p==='/assetmgmt/locations')return send(res,200,{success:true,error:false,code:200,message:{MESSAGE:'OK',SUBCODE:0},data:db.locations.filter(l=>l.isActive||url.searchParams.get('includeInactive'))});
  if(m==='POST'&&p==='/assetmgmt/locations'){
    const b=await bodyOf(req)||{},name=String(b.name||'').trim();if(!name)return fail(res,400,'name is required');
    if(db.locations.some(l=>l.name.toLowerCase()===name.toLowerCase()))return fail(res,409,'A location with this name already exists');
    const now=stamp(),loc={_id:oid(),name,value:String(b.value||name).trim(),adminId:ADMIN._id,isActive:true,createdBy:ADMIN._id,createdAt:now,updatedAt:now};
    db.locations.push(loc);return send(res,200,{code:200,message:'location created successfully',data:loc});
  }
  if(m==='GET'&&p==='/assetmgmt/academy/coaches')return send(res,200,{code:200,message:'COACHES_RETRIEVED_SUCCESSFULLY',data:paged(db.coaches,url),totalCount:db.coaches.length,defaultCoachId:db.coaches[0]?._id||null});
  if(m==='GET'&&p==='/assetmgmt/academy/players')return send(res,200,{code:200,message:'PLAYERS_RETRIEVED_SUCCESSFULLY',data:paged(db.players,url),totalCount:db.players.length});
  if(m==='POST'&&p==='/assetmgmt/academy/coaches'){
    const b=await bodyOf(req)||{},num=phoneNo(b.phone),name=String(b.name||'').trim();
    if(!num)return fail(res,400,'INVALID_REQUEST. Phone number is required');if(!name)return fail(res,400,'INVALID_REQUEST. Coach name is required');
    const same=db.coaches.find(c=>phoneNo(c.phone)===num);if(same)return send(res,200,{code:200,message:'COACH_ALREADY_EXISTS',data:same});
    if(db.players.some(x=>phoneNo(x.phone)===num))return fail(res,409,'PHONE_ALREADY_REGISTERED. That phone number already belongs to a player account and cannot be added as a coach');
    const coach={_id:oid(),role:'coach',phone:{cc:b.phone?.cc||'+91',number:num},parentAssociation:ADMIN._id,profileData:{name:split(name)},state:{state:'active_never_logged_in'},createdAt:stamp()};
    db.coaches.push(coach);return send(res,200,{code:200,message:'COACH_CREATED_SUCCESSFULLY',data:coach});
  }
  if(m==='POST'&&p==='/assetmgmt/academy/players'){
    const b=await bodyOf(req)||{},num=phoneNo(b.phone),name=String(b.name||'').trim().replace(/\s+/g,' ');
    if(!name)return fail(res,400,'INVALID_REQUEST. Student name is required');
    if(name.length>50||!/^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u.test(name))return fail(res,400,'INVALID_REQUEST. Student name must be letters only (up to 50 characters)');
    if(!/^[6-9]\d{9}$/.test(num))return fail(res,400,'INVALID_PHONE. Enter a valid phone number');
    if(!['male','female','other'].includes(String(b.gender||'').toLowerCase()))return fail(res,400,"INVALID_GENDER. Select the student's gender");
    const d=String(b.dob||'').match(/^(\d{4})-(\d{2})-(\d{2})$/)||String(b.dob||'').match(/^(\d{2})-(\d{2})-(\d{4})$/);if(!d)return fail(res,400,'INVALID_DOB. Enter a valid date of birth');
    if(b.coachId&&!db.coaches.some(c=>c._id===b.coachId))return fail(res,400,'INVALID_COACH. The selected coach does not belong to this academy');
    if(db.coaches.some(c=>phoneNo(c.phone)===num))return fail(res,409,'PHONE_ALREADY_REGISTERED. That phone number already belongs to a coach account and cannot be added as a student');
    const coachId=b.coachId||db.coaches[0]?._id||null,same=db.players.find(x=>phoneNo(x.phone)===num);
    const brief=u=>({_id:u._id,role:'player',phone:u.phone,profileData:{name:u.profileData.name}});
    if(same)return send(res,200,{code:200,message:'PLAYER_ALREADY_EXISTS',data:{user:brief(same),created:false,linkedCoach:same.roleAssociation.associates[0]||null}});
    const dob=d[1].length===4?`${d[3]}-${d[2]}-${d[1]}`:d[0];
    const u={_id:oid(),role:'player',phone:{cc:b.phone?.cc||'+91',number:num},roleAssociation:{type:'one',associateRole:'coach',associates:coachId?[coachId]:[]},parentAssociation:ADMIN._id,
      profileData:{name:split(name),gender:String(b.gender).toLowerCase(),dob},state:{state:'active_never_logged_in'},createdAt:stamp()};
    db.players.push(u);return send(res,201,{code:201,message:'PLAYER_CREATED_SUCCESSFULLY',data:{user:brief(u),created:true,linkedCoach:coachId}});
  }
  if(m==='GET'&&p===ctx+'/modules')return send(res,200,{code:200,data:{academyId:ADMIN._id,total:db.modules.length,modules:db.modules}});
  if(p===ctx&&m==='GET'){
    const page=Math.max(1,+url.searchParams.get('page')||1),limit=Math.min(100,+url.searchParams.get('limit')||20);
    const from=url.searchParams.get('startDate'),to=url.searchParams.get('endDate'),asc=url.searchParams.get('sortOrder')==='asc';
    const all=db.assessments.filter(a=>(!from||a.date.slice(0,10)>=from)&&(!to||a.date.slice(0,10)<=to)).sort((a,b)=>asc?a.date.localeCompare(b.date):b.date.localeCompare(a.date));
    const list=all.slice((page-1)*limit,page*limit).map(({participants,...a})=>({...a,totalStudents:participants.length}));
    return send(res,200,{code:200,message:'Assessments fetched successfully',data:{assessments:list,pagination:{page,limit,total:all.length,totalPages:Math.ceil(all.length/limit)}}});
  }
  if(p===ctx&&m==='POST'){
    const b=await bodyOf(req);if(!b?.name||!b?.date)return fail(res,400,'name and date are required');
    if(db.assessments.some(a=>a.name===b.name&&a.date.slice(0,10)===b.date))return fail(res,400,`An assessment with this name already exists for ${b.date}. Please use a different name or date.`);
    if(b.assessmentType&&!db.modules.some(x=>x.moduleId===b.assessmentType))return fail(res,400,'Unknown module',{details:{code:'TEMPLATE_NOT_FOUND'}});
    const a={_id:oid(),name:b.name||b.sheetName||'Assessment',location:b.location,date:b.date+'T00:00:00.000Z',assessmentType:b.assessmentType||null,attendanceRequired:!!b.attendanceRequired,state:'CREATED',status:'PLANNING',createdBy:ADMIN._id,createdAt:stamp(),participants:[],
      ...(b.attendanceRequired?{attendanceSession:{status:'OPEN'}}:{}),attendanceData:{coach:{exists:false}}};
    db.assessments.push(a);const {participants,...out}=a;return send(res,201,{code:201,message:'Assessment created successfully',data:{...out,participants:[]}});
  }
  let r=p.match(new RegExp('^'+ctx+'/([0-9a-f]{24})/participants(?:/([^/]+))?$'));
  if(r){
    const a=db.assessments.find(x=>x._id===r[1]);if(!a)return fail(res,404,'Assessment not found');
    if(m==='GET'&&!r[2])return send(res,200,{code:200,message:'Participants retrieved',data:{assessmentId:a._id,assessmentType:a.assessmentType,totalParticipants:a.participants.length,
      presentParticipants:a.participants.filter(x=>x.attendance!==false).length,attendanceSession:a.attendanceSession||null,makeUpOf:null,makeUpAssessmentId:null,skills:SKILLS,participants:a.participants.map(participantView)}});
    if(closedDay(a)&&(m==='POST'||m==='DELETE'))return fail(res,409,'attendance is closed, students can no longer be added or removed',{subCode:6106});
    if(m==='POST'&&!r[2]){const b=await bodyOf(req);if(!Array.isArray(b?.students)||b.students.length>100)return fail(res,400,'students must be an array of at most 100');
      let added=0,skipped=0;const made=[];for(const s of b.students){if(!s.phone||a.participants.some(x=>(s.userId&&x.userId===s.userId)||phoneNo(x.phone)===phoneNo(s.phone))){skipped++;continue}
        a.participants.push({participantId:oid(),userId:s.userId||null,studentCode:'STU'+String(a.participants.length+1).padStart(3,'0'),name:s.name,phone:phoneNo(s.phone),phoneCc:s.phoneCc||'+91',gender:s.gender?String(s.gender)[0].toUpperCase():null,age:s.age??null,attendance:true,attendanceStatus:'UNMARKED',uploads:{},reviewed:false,report:null});made.push(a.participants.at(-1));added++}
      if(added&&a.state==='CREATED')a.state='ONBOARDED';
      return send(res,200,{code:200,message:'Participants added successfully',data:{added,skipped,participants:made.map(x=>({participantId:x.participantId,studentCode:x.studentCode,name:x.name,phone:x.phone,userId:x.userId,isNew:true})),totalParticipants:a.participants.length}});}
    if(m==='DELETE'&&r[2]){const i=a.participants.findIndex(x=>x.participantId===r[2]);if(i<0)return fail(res,404,'Participant not found');
      if(Object.keys(a.participants[i].uploads||{}).length)return fail(res,409,'This player already has recordings in this assessment');
      const [gone]=a.participants.splice(i,1);return send(res,200,{code:200,message:'Participant removed',data:{removedParticipantId:gone.participantId,removedName:gone.name,totalParticipants:a.participants.length}})}
  }
  r=p.match(new RegExp('^'+ctx+'/([0-9a-f]{24})/(attendance-session/marks|attendance-session/close|request-review|match-review/status|match-review/generate|match-review/generate-bulk)$'));
  if(r){const a=db.assessments.find(x=>x._id===r[1]);if(!a)return fail(res,404,'Assessment not found');return dayAction(req,res,a,r[2],m)}
  if(m==='GET'&&p==='/assetmgmt/allposts'){const pid=url.searchParams.get('playerId');return send(res,200,{success:true,posts:db.posts.filter(x=>x.playerId===pid),totalPosts:db.posts.filter(x=>x.playerId===pid).length})}
  r=p.match(/^\/assetmgmt\/post\/([^/]+)\/reports$/);
  if(r&&m==='POST'){if(!db.posts.some(x=>x._id===r[1]))return fail(res,404,'Post not found');return send(res,200,{code:200,message:'Report generated',data:{url:`http://127.0.0.1:${PORT}/__mock/file/${r[1]}.pdf`}})}
  r=p.match(new RegExp('^'+ctx+'/([0-9a-f]{24})$'));
  if(r&&m==='PATCH'){const a=db.assessments.find(x=>x._id===r[1]);if(!a)return fail(res,404,'Assessment not found');const b=await bodyOf(req)||{};
    if(b['attendanceData.coach'])a.attendanceData={...(a.attendanceData||{}),coach:b['attendanceData.coach']};
    if(b.state){if(b.state==='ASSESSMENTS_COMPLETE'&&a.state!=='RECORDING_COMPLETE')return fail(res,400,'Cannot move to '+b.state+' from '+a.state);a.state=b.state}
    if(b.name)a.name=b.name;return send(res,200,{code:200,message:'Assessment updated',data:a})}
  if(r&&m==='GET'){const a=db.assessments.find(x=>x._id===r[1]);return a?send(res,200,{code:200,message:'Assessment fetched successfully',data:a}):fail(res,404,'Assessment not found')}
  if(r&&m==='DELETE'){const i=db.assessments.findIndex(x=>x._id===r[1]);if(i<0)return fail(res,404,'Assessment not found');db.assessments.splice(i,1);return send(res,200,{code:200,message:'Assessment deleted successfully',data:{id:r[1]}})}
  if(p.startsWith(WS+'/'))return workspace(req,res,url);
  return fail(res,404,'Not found');
}

const WS='/assetmgmt/academy-workspace';
const paged=(list,url)=>{const limit=url.searchParams.has('limit')?+url.searchParams.get('limit'):10,page=Math.max(1,+url.searchParams.get('page')||1);return limit===0?list:list.slice((page-1)*limit,page*limit)};
async function workspace(req,res,url){
  const p=url.pathname,m=req.method,P=db.psb;
  if(m==='GET'&&p===WS+'/sync'){
    const since=url.searchParams.get('since'),serverTime=stamp(),newer=x=>!since||String(x.updatedAt||x.at)>since;
    const pick=o=>Object.values(o).filter(newer);
    return send(res,200,{code:200,message:'Academy workspace',data:{serverTime,full:!since,config:!since||newer(P.config)?P.config:null,staff:pick(P.staff),batches:pick(P.batches),profiles:pick(P.profiles),attempts:pick(P.attempts),activity:P.activity.filter(newer)}});
  }
  if(m==='PUT'&&p===WS+'/config'){
    const b=await bodyOf(req);if(!b||typeof b!=='object')return fail(res,400,'Invalid JSON');
    if(+b.version!==+P.config.version)return fail(res,409,'Settings were changed on another device.',{data:{version:P.config.version}});
    const {version,...rest}=b;P.config={...P.config,...rest,version:P.config.version+1,updatedAt:stamp()};return ok(res,{version:P.config.version});
  }
  let r=p.match(/^\/assetmgmt\/academy-workspace\/(staff|batches|players|attempts)\/([^/]+)$/);
  if(r){
    const id=decodeURIComponent(r[2]);
    if(r[1]==='staff'&&m==='PUT'){if(!db.coaches.some(c=>c._id===id))return fail(res,404,'Coach not found');const b=await bodyOf(req);
      if(!['head','assistant'].includes(b?.role))return fail(res,400,'role must be head or assistant');P.staff[id]={coachId:id,...b,updatedAt:stamp()};return ok(res,P.staff[id])}
    if(r[1]==='batches'&&m==='PUT'){const b=await bodyOf(req);
      if(!db.coaches.some(c=>c._id===b?.coachId)||!db.locations.some(l=>l._id===b?.venue))return fail(res,400,'Unknown coach or venue');
      if(!/^\d\d:\d\d$/.test(b.start)||!/^\d\d:\d\d$/.test(b.end)||b.start>=b.end||!Array.isArray(b.days)||!b.days.length)return fail(res,400,'Invalid batch timing');
      P.batches[id]={id,...b,updatedAt:stamp()};return ok(res,P.batches[id])}
    if(r[1]==='batches'&&m==='DELETE'){if(!P.batches[id])return fail(res,404,'Batch not found');P.batches[id]={id,deleted:true,updatedAt:stamp()};return ok(res,{deleted:true})}
    if(r[1]==='attempts'&&m==='PUT')return addAttempt(res,{...(await bodyOf(req)),id,source:'coach'});
    if(r[1]==='players'&&m==='PUT'){if(!db.players.some(x=>x._id===id))return fail(res,404,'Player not found');const b=await bodyOf(req);
      if(b?.coachId&&!db.coaches.some(c=>c._id===b.coachId))return fail(res,400,'Unknown coach');if(b?.venue&&!db.locations.some(l=>l._id===b.venue))return fail(res,400,'Unknown venue');
      P.profiles[id]={playerId:id,...b,updatedAt:stamp()};return ok(res,P.profiles[id])}
  }
  if(m==='POST'&&p===WS+'/activity'){const b=await bodyOf(req);if(!Array.isArray(b?.entries))return fail(res,400,'entries required');
    const at=stamp();const out=b.entries.slice(0,50).map((e,i)=>({id:'act-'+crypto.randomUUID(),date:String(e.date||'').slice(0,10),kind:e.kind||'info',text:String(e.text||'').slice(0,500),...(e.student?{student:e.student}:{}),at}));P.activity.push(...out);return ok(res,{added:out.length})}
  return fail(res,404,'Not found');
}
/* ---------------- assessment day workflow ---------------- */
const SKILLS=['Profile Picture','Forehand Grip','Backhand Grip','Ready Stance','Split Step'],REPORT_SKILLS=SKILLS.slice(1);
const closedDay=a=>a.attendanceSession?.status==='CLOSED';
function participantView(x){
  const skillStatus=Object.fromEntries(SKILLS.map(k=>[k,x.uploads[k]?{status:'completed',postId:x.uploads[k]}:{status:'pending'}]));
  const done=REPORT_SKILLS.filter(k=>x.uploads[k]).length;
  const {uploads,reviewed,report,...rest}=x;
  return {...rest,completedSkills:Object.keys(x.uploads).length,totalSkills:SKILLS.length,reportSkillsCompleted:done,reportSkillsTotal:REPORT_SKILLS.length,skillStatus,matchReviewStatus:x.report?.status||null};
}
async function dayAction(req,res,a,action,m){
  const absent=x=>x.attendance===false;
  if(action==='attendance-session/marks'&&m==='PUT'){if(closedDay(a))return fail(res,409,'attendance is already closed',{subCode:6102});const b=await bodyOf(req)||{};
    for(const k of b.marks||[]){const x=a.participants.find(y=>y.participantId===k.participantId);if(x){x.attendanceStatus=k.status;x.attendance=k.status!=='ABSENT'}}
    return send(res,200,{code:200,message:'Marks saved',data:{modified:(b.marks||[]).length}})}
  if(action==='attendance-session/close'&&m==='POST'){if(closedDay(a))return fail(res,409,'attendance is already closed',{subCode:6102});const b=await bodyOf(req)||{},marks=b.marks||[];
    const missing=a.participants.filter(x=>!marks.some(k=>k.participantId===x.participantId)).map(x=>x.participantId);
    if(missing.length||marks.some(k=>!['PRESENT','ABSENT'].includes(k.status)))return send(res,409,{code:409,message:'every student must be marked present or absent',subCode:6103,data:{missingParticipantIds:missing,unknownParticipantIds:[],unmarkedParticipantIds:[]}});
    for(const k of marks){const x=a.participants.find(y=>y.participantId===k.participantId);x.attendanceStatus=k.status;x.attendance=k.status==='PRESENT'}
    a.attendanceSession={status:'CLOSED',closedAt:stamp(),closedBy:ADMIN._id};if(a.state==='ONBOARDED')a.state='RECORDING_IN_PROGRESS';
    const gone=a.participants.filter(absent);
    return send(res,200,{code:200,message:'Attendance closed',data:{assessmentId:a._id,attendanceSession:a.attendanceSession,state:a.state,total:a.participants.length,present:a.participants.length-gone.length,absent:gone.length,absentees:gone.map(x=>({participantId:x.participantId,name:x.name})),makeUpAssessmentId:null}})}
  if(action==='request-review'&&m==='POST'){if(['RECORDING_COMPLETE','ASSESSMENTS_COMPLETE'].includes(a.state))return fail(res,409,'Assessment is already in '+a.state+' state');
    a.state='RECORDING_COMPLETE';return send(res,200,{code:200,message:'Review requested',data:{assessmentId:a._id,state:a.state}})}
  const row=(x,i)=>{const up=REPORT_SKILLS.filter(k=>x.uploads[k]).length,posts=Object.values(x.uploads);
    return {participantIndex:i,studentCode:x.studentCode,studentName:x.name,userId:x.userId,posts:posts.map(id=>({postId:id,aiFeedbackState:x.reviewed?'reviewed':'inference_queued'})),totalPosts:posts.length,
      reviewedPosts:x.reviewed?posts.length:0,expectedPosts:REPORT_SKILLS.length,uploadedPosts:up,isEligible:!absent(x)&&up===REPORT_SKILLS.length&&x.reviewed,isAbsent:absent(x),
      existingReport:x.report?.url||null,matchReviewStatus:x.report?.status||null,matchReviewError:x.report?.error||null}};
  if(action==='match-review/status'&&m==='GET'){const rows=a.participants.map(row);
    return send(res,200,{code:200,message:'Review status',data:{participants:rows,summary:{totalParticipants:rows.length,totalEligible:rows.filter(r=>r.isEligible).length,totalGenerated:rows.filter(r=>r.matchReviewStatus==='completed').length}}})}
  if(action==='match-review/generate'&&m==='POST'){const b=await bodyOf(req)||{},x=a.participants[b.participantIndex];if(!x)return fail(res,400,'participantIndex is required');
    if(!row(x,b.participantIndex).isEligible)return fail(res,400,'Only '+REPORT_SKILLS.filter(k=>x.uploads[k]).length+' of '+REPORT_SKILLS.length+' videos are ready for this student');
    x.report={status:'completed',url:`http://127.0.0.1:${PORT}/__mock/file/${a._id}-${x.studentCode}.pdf`};return send(res,200,{code:200,message:'Report generated',data:{reportUrl:x.report.url}})}
  if(action==='match-review/generate-bulk'&&m==='POST'){const todo=a.participants.filter((x,i)=>row(x,i).isEligible&&x.report?.status!=='completed');
    for(const x of todo)x.report={status:'completed',url:`http://127.0.0.1:${PORT}/__mock/file/${a._id}-${x.studentCode}.pdf`};
    return send(res,200,{code:200,message:'Bulk generation started',data:{status:'started',totalEligible:todo.length}})}
  return fail(res,404,'Not found');
}
function addAttempt(res,b){
  if(!db.players.some(x=>x._id===b?.playerId)||!['spark','scout','star','champ'].includes(b?.level)||!/^\d{4}-\d{2}-\d{2}$/.test(b?.date||''))return fail(res,400,'playerId, level and date are required');
  const id=b.id||'att-'+crypto.randomUUID();db.psb.attempts[id]={id,playerId:b.playerId,date:b.date,level:b.level,scores:b.scores||{},source:b.source||'ai',...(b.assessmentId?{assessmentId:b.assessmentId}:{}),updatedAt:stamp()};
  return ok(res,db.psb.attempts[id]);
}
// Test hooks: inspect the store, simulate AI scoring or another device's edit, reset.
async function mockAdmin(req,res,p){
  if(p==='/__mock/state')return send(res,200,{assessments:db.assessments,players:db.players,coaches:db.coaches,locations:db.locations,psb:db.psb});
  if(p==='/__mock/reset'&&req.method==='POST'){db=seed();return send(res,200,{ok:true})}
  if(p==='/__mock/attempt'&&req.method==='POST')return addAttempt(res,await bodyOf(req));
  if(p==='/__mock/profile'&&req.method==='POST'){const b=await bodyOf(req);const prof=db.psb.profiles[b.playerId];if(!prof)return fail(res,404,'Player not found');Object.assign(prof,b.patch||{},{updatedAt:stamp()});return send(res,200,prof)}
  if(p==='/__mock/fail'&&req.method==='POST'){const b=await bodyOf(req);failNext=b;return send(res,200,{ok:true})}
  // SmartAssessments app uploads `count` skills (default all) for one participant (refused before attendance closes, like the real gate).
  if(p==='/__mock/upload'&&req.method==='POST'){const b=await bodyOf(req)||{},a=db.assessments.find(x=>x._id===b.assessmentId),x=a?.participants.find(y=>y.userId===b.userId);
    if(!x)return fail(res,404,'Participant not found');if(a.attendanceSession&&!closedDay(a))return fail(res,409,'attendance is not closed yet');if(x.attendance===false)return fail(res,409,'student is absent');
    for(const k of SKILLS.slice(0,(b.count??REPORT_SKILLS.length)+1)){if(x.uploads[k])continue;const id=oid();x.uploads[k]=id;
      db.posts.push({_id:id,playerId:x.userId,fileName:k,type:'video',videoUrl:`http://127.0.0.1:${PORT}/__mock/file/${id}.mp4`,thumbnailUrl:null,createdAt:stamp(),aiFeedbackState:'inference_queued'})}
    return send(res,200,{ok:true,uploaded:Object.keys(x.uploads).length})}
  if(p==='/__mock/review'&&req.method==='POST'){const b=await bodyOf(req)||{},a=db.assessments.find(x=>x._id===b.assessmentId);if(!a)return fail(res,404,'Assessment not found');
    for(const x of a.participants){x.reviewed=true;for(const id of Object.values(x.uploads)){const post=db.posts.find(q=>q._id===id);if(post)post.aiFeedbackState='reviewed'}}return send(res,200,{ok:true})}
  if(p.startsWith('/__mock/file/')){const pdf=p.endsWith('.pdf');res.writeHead(200,{'Content-Type':pdf?'application/pdf':'video/mp4','Access-Control-Allow-Origin':'*'});return res.end(pdf?'%PDF-1.4\n% mock report '+p+'\n%%EOF\n':'')}
  return fail(res,404,'Not found');
}
let failNext=null;

const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://127.0.0.1');
    if(url.pathname.startsWith('/assetmgmt/')||url.pathname.startsWith('/__mock/')){
      if(failNext&&url.pathname.startsWith(failNext.prefix||'/assetmgmt/')&&req.method!=='GET'){const f=failNext;if(!--f.times)failNext=null;return fail(res,f.status||503,f.message||'Service unavailable')}
      return await api(req,res,url);
    }
    if(req.method!=='GET'&&req.method!=='HEAD')return fail(res,405,'Method not allowed');
    serveStatic(req,res,url.pathname);
  }catch(e){console.error(e);fail(res,500,'Internal error')}
});
server.listen(PORT,'127.0.0.1',()=>console.log(`PSB mock backend on http://127.0.0.1:${PORT}  (sign in: ${ADMIN.email} / ${ADMIN.password})`));
