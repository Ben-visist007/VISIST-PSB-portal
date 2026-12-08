// Backend ↔ PSB mapping and change detection (js/psb-api.js), no browser needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const ctx=vm.createContext({console,Date,URL,JSON,Intl,TextEncoder,Uint8Array,Uint32Array,DataView,ArrayBuffer});
vm.runInContext(fs.readFileSync(new URL('../js/psb-api.js',import.meta.url),'utf8'),ctx);
const A=ctx.PSBApi;
const plain=x=>JSON.parse(JSON.stringify(x));

test('dates are read in India time, whatever the server stores',()=>{
  assert.equal(A.istDate('2026-12-12'),'2026-12-12');
  assert.equal(A.istDate('2026-12-12T00:00:00.000Z'),'2026-12-12');
  assert.equal(A.istDate('2026-12-11T18:30:00.000Z'),'2026-12-12');// IST midnight stored as UTC
  assert.equal(A.istDate(''),'');assert.equal(A.istDate('nonsense'),'');
});

test('phone numbers normalise to the backend shape',()=>{
  assert.deepEqual(plain(A.normalizePhone('+91 98765 43210')),{cc:'+91',number:'9876543210'});
  assert.deepEqual(plain(A.normalizePhone('09876543210')),{cc:'+91',number:'9876543210'});
  assert.equal(A.normalizePhone('12345'),null);assert.equal(A.normalizePhone('5876543210'),null);
  assert.equal(A.phoneKey({cc:'+91',number:'98765 43210'}),'9876543210');
});

test('names and ages come from either profile shape',()=>{
  assert.equal(A.personName({profileData:{name:{firstName:'Diya',lastName:'Nair'}}}),'Diya Nair');
  assert.equal(A.personName({name:'Kabir Singh'}),'Kabir Singh');
  assert.equal(A.personName({phone:{number:'9876543210'}}),'Player 3210');
  assert.equal(A.ageFrom('15-06-2017','2026-12-07'),9);// DD-MM-YYYY as the portal sends it
  assert.equal(A.ageFrom('2017-12-08','2026-12-07'),8);
  assert.equal(A.ageFrom(null,'2026-12-07'),null);
});

const bundle=()=>({
  locations:[{_id:'L1',name:'Malleshwaram',value:'malleshwaram',isActive:true},{_id:'L2',name:'Closed',isActive:false}],
  coaches:[{_id:'C1',profileData:{name:{firstName:'Divya',lastName:'Shetty'}},phone:{cc:'+91',number:'9845000011'},createdAt:'2022-04-11T04:30:00Z'}],
  players:[
    {_id:'P1',profileData:{name:{firstName:'Aarav',lastName:'Kumar'},dob:'01-01-2018'},phone:{cc:'+91',number:'9900100000'},coach:'C1',createdAt:'2026-09-01T04:30:00Z'},
    {_id:'P2',name:'No Coach',phone:{cc:'+91',number:'9900100001'},coach:'GONE'}],
  assessments:[{_id:'A1',location:'malleshwaram',date:'2026-12-11T18:30:00.000Z',participants:[{participantId:'x1',userId:'P1'},{participantId:'x2',phone:'9900100001'},{participantId:'x3',phone:'1111111111'}]}],
  psb:{config:{version:3,venueMoves:{'2026-12-04':{L1:'2026-12-05'}}},staff:{C1:{role:'assistant',venues:['L1'],joined:'2022-04-11'}},
    batches:{B1:{id:'B1',name:'Evening',coachId:'C1',venue:'L1',days:[1,3,5],start:'16:00',end:'17:00'},B2:{id:'B2',deleted:true}},
    profiles:{P1:{playerId:'P1',batchId:'B1',note:'Keen',notified:['skill:grip'],age:8}},
    attempts:{T1:{id:'T1',playerId:'P1',date:'2026-11-06',level:'spark',scores:{'grip.fh':90}},T2:{id:'T2',playerId:'P1',date:'2026-10-01',level:'bogus'}},
    activity:[{id:'e1',date:'2026-12-01',text:'Older',at:'2026-12-01T01:00:00Z'},{id:'e2',date:'2026-12-02',text:'Newer',at:'2026-12-02T01:00:00Z'}]}});

test('the backend bundle maps onto the PSB workspace',()=>{
  const w=plain(A.buildWorkspace(bundle(),{today:'2026-12-07'}));
  assert.deepEqual(w.venues.map(v=>v.id),['L1'],'inactive venues are hidden');
  assert.equal(w.batches.length,1,'deleted batches are dropped');
  const p1=w.students.find(s=>s.id==='P1');
  assert.equal(p1.name,'Aarav Kumar');assert.equal(p1.coachId,'C1');assert.equal(p1.venue,'L1');assert.equal(p1.batchId,'B1');
  assert.equal(p1.age,8,'PSB profile age wins over dob');assert.equal(p1.joined,'2026-09-01');assert.equal(p1.note,'Keen');
  assert.equal(p1.attempts.length,1,'unknown levels are ignored');assert.deepEqual(p1.phone,{cc:'+91',number:'9900100000'});
  const p2=w.students.find(s=>s.id==='P2');
  assert.equal(p2.coachId,'unassigned','players whose coach is missing are grouped, not dropped');
  assert(w.coaches.some(c=>c.id==='unassigned'&&c.placeholder));
  assert.deepEqual(w.plans,{'2026-12-12':['P1','P2']},'participants match by user id, then phone');
  assert.equal(w.index['2026-12-12|L1'].participants.P2,'x2');
  assert.deepEqual(w.log.map(e=>e.text),['Newer','Older']);
  assert.deepEqual(w.venueMoves,{'2026-12-04':{L1:'2026-12-05'}});
});

test('text typed in other apps cannot inject markup',()=>{
  const b=bundle();b.locations[0].name='Mall<img src=x onerror=alert(1)>"';b.coaches[0].profileData.name.firstName='<b>Divya</b>';
  b.psb.profiles.P1.note='"><script>x</script>';b.psb.activity[0].text='<svg onload=x>';b.psb.attempts.T1.scores['grip.fh']='999';
  const w=plain(A.buildWorkspace(b,{today:'2026-12-07'})),all=JSON.stringify(w);
  assert.doesNotMatch(all,/[<>]/);assert.equal(w.venues[0].name,'Mallimg src=x onerror=alert(1)');
  assert.equal(w.students[0].attempts[0].scores['grip.fh'],100,'scores are clamped to 0–100');
});

test('an academy with no venues still renders',()=>{
  const b=bundle();b.locations=[];
  const w=A.buildWorkspace(b,{today:'2026-12-07'});
  assert.equal(w.venues.length,1);assert(w.venues[0].placeholder);
});

test('change detection produces ordered, minimal writes',()=>{
  const base={students:[{id:'P1',coachId:'C1',venue:'L1',batchId:'B1',joined:'2026-09-01',note:'',notified:[],age:8}],
    batches:[{id:'B1',name:'Evening',coachId:'C1',venue:'L1',days:[1],start:'16:00',end:'17:00'}],
    coaches:[{id:'C1',role:'assistant',title:'Coach',venues:['L1'],batch:'',joined:''},{id:'unassigned',placeholder:true}],
    plans:{'2026-12-12':['P1']},log:[{text:'a'}],config:{plan:{notice:15}}};
  const prev=A.snapshot(base),known=new Set(['P1']);
  assert.equal(A.diff(prev,A.snapshot(base),known).length,0,'no change, no writes');
  const next=structuredClone(base);
  next.students[0].note='Moved';next.students.push({id:'n1',coachId:'C1',venue:'L1',batchId:'B1',joined:'2026-12-07'});
  next.batches[0].end='17:30';next.batches.push({id:'B9',name:'New',coachId:'C1',venue:'L1',days:[2],start:'08:00',end:'09:00'});
  next.plans['2026-12-12']=['n1'];next.plans['2026-12-19']=['P1'];
  next.log.unshift({text:'b'},{text:'c'});next.config.plan.notice=9;
  const ops=plain(A.diff(prev,A.snapshot(next),known));
  assert.deepEqual(ops.map(o=>o.type),['onboard','putBatch','putBatch','putPlayer','putConfig','book','book','activity']);
  assert.equal(ops[0].id,'n1');
  assert.deepEqual(ops.find(o=>o.type==='book'&&o.date==='2026-12-12'),{type:'book',date:'2026-12-12',add:['n1'],remove:['P1']});
  assert.equal(ops.at(-1).count,2);
  assert(!ops.some(o=>o.type==='putStaff'),'placeholder coaches are never written');
  const gone=structuredClone(base);gone.batches=[];
  assert.deepEqual(plain(A.diff(prev,A.snapshot(gone),known)),[{type:'deleteBatch',id:'B1'}]);
});

test('requests carry the session token and unwrap error messages',async()=>{
  const calls=[];
  ctx.localStorage={_:{psb_auth_token:'tok'},getItem(k){return this._[k]??null},setItem(k,v){this._[k]=v},removeItem(k){delete this._[k]}};
  ctx.location={origin:'http://portal.test'};ctx.PSB_CONFIG={live:true,apiBase:'https://api.test/'};
  ctx.fetch=async(url,init)=>{calls.push({url,init});
    if(url.includes('/locations'))return {ok:true,status:200,text:async()=>JSON.stringify({success:true,data:[{_id:'L1'}]})};
    return {ok:false,status:409,statusText:'Conflict',text:async()=>JSON.stringify({message:{MESSAGE:'Settings were changed on another device.'}})}};
  const list=await A.api.locations();
  assert.equal(list.length,1);
  assert.equal(calls[0].url,'https://api.test/assetmgmt/locations');
  assert.equal(calls[0].init.headers.Authorization,'Bearer tok');
  await assert.rejects(A.api.putConfig({version:1}),e=>e.status===409&&/another device/.test(e.message));
  ctx.fetch=async()=>{throw new TypeError('Failed to fetch')};
  await assert.rejects(A.api.locations(),e=>e.status===0);
});

test('backend error codes are stripped from messages, and only academy admins may sign in',async()=>{
  const calls=[];
  ctx.fetch=async(url,init)=>{calls.push({url,init});
    if(url.endsWith('/admin/login'))return {ok:true,status:200,text:async()=>JSON.stringify({code:200,data:{_id:'S1',role:'superadmin',token:{token:'t2',expiry:1}}})};
    if(url.endsWith('/admin/logout'))return {ok:true,status:200,text:async()=>'{}'};
    return {ok:false,status:400,text:async()=>JSON.stringify({code:400,message:"INVALID_GENDER. Select the student's gender",type:'Data error'})}};
  await assert.rejects(A.api.login('sa@x.test','pw'),e=>e.status===403&&/PSB workspace/.test(e.message));
  assert.equal(ctx.localStorage.getItem('psb_auth_token'),'tok','a refused account never replaces the session');
  await new Promise(r=>setTimeout(r,0));
  assert(calls.some(c=>c.url.endsWith('/admin/logout')&&c.init.headers.Authorization==='Bearer t2'),'the refused session is closed on the server');
  await assert.rejects(A.api.createPlayer({name:'A B',phone:{cc:'+91',number:'9876543210'},dob:'2018-01-01'}),e=>e.message==="Select the student's gender");
});

test('players and coaches are created through the academy endpoints',async()=>{
  const calls=[];
  ctx.fetch=async(url,init)=>{calls.push({url,body:JSON.parse(init.body||'null')});
    if(url.endsWith('/academy/players'))return {ok:true,status:201,text:async()=>JSON.stringify({code:201,data:{user:{_id:'P9'},created:true,linkedCoach:'C1'}})};
    return {ok:true,status:200,text:async()=>JSON.stringify({code:200,message:'COACH_ALREADY_EXISTS',data:{_id:'C1',phone:{cc:'+91',number:'9845000011'}}})}};
  assert.deepEqual(plain(await A.api.createPlayer({name:'Neel Varma',phone:{cc:'+91',number:'9876543210'},gender:'Male',dob:'2018-01-01',coachId:'C1'})),{id:'P9',created:true,coachId:'C1'});
  assert.deepEqual(calls[0].body,{name:'Neel Varma',phone:{cc:'+91',number:'9876543210'},gender:'Male',dob:'2018-01-01',coachId:'C1'});
  assert.equal((await A.api.createCoach({name:'Divya Shetty',phone:{number:'9845000011'}})).id,'C1');
  assert.equal(calls[1].url,'https://api.test/assetmgmt/academy/coaches');
});

test('new coaches are written before anything that points at them',()=>{
  const base={students:[],batches:[],coaches:[{id:'C1',role:'assistant',venues:['L1']}],plans:{},log:[],config:null};
  const prev=A.snapshot(base),next=structuredClone(base);
  next.coaches.push({id:'c9',role:'assistant',venues:['L1']});next.batches.push({id:'B9',name:'New',coachId:'c9',venue:'L1',days:[1],start:'08:00',end:'09:00'});
  next.students.push({id:'n1',coachId:'c9',venue:'L1',batchId:'B9',joined:'2026-12-07'});
  const ops=plain(A.diff(prev,A.snapshot(next),new Set(),new Set(['C1'])));
  assert.deepEqual(ops.map(o=>o.type),['createCoach','onboard','putBatch','putStaff']);
  assert.equal(ops[0].id,'c9');
});

test('assessment day state, lock and stage follow the backend workflow',()=>{
  assert.equal(A.dayState({state:'onboarded'}),'ONBOARDED');
  assert.equal(A.dayState({status:'UNDER_REVIEW'}),'RECORDING_COMPLETE');// legacy status name
  assert.equal(A.dayState({}),'CREATED');
  assert.equal(A.dayLocked({state:'ONBOARDED',attendanceSession:{status:'OPEN'}}),false);
  assert.equal(A.dayLocked({state:'ONBOARDED',attendanceSession:{status:'CLOSED'}}),true);
  assert.equal(A.dayLocked({state:'RECORDING_IN_PROGRESS'}),true);
  assert.deepEqual(['CREATED','ONBOARDED','RECORDING_IN_PROGRESS','RECORDING_COMPLETE','ASSESSMENTS_COMPLETE'].map(state=>A.dayStage({state}).key),
    ['players','attendance','recording','reports','done']);
  assert.equal(A.dayStage({state:'ONBOARDED',attendanceSession:{status:'CLOSED'}}).key,'recording');
});

test('capture and report labels match the Assessment Portal',()=>{
  assert.equal(A.captureStatus({attendance:false}),'Absent');
  assert.equal(A.captureStatus({attendanceStatus:'ABSENT'}),'Absent');
  assert.equal(A.captureStatus({reportSkillsCompleted:4,reportSkillsTotal:4}),'Complete');
  assert.equal(A.captureStatus({reportSkillsCompleted:1,reportSkillsTotal:4}),'In progress');
  assert.equal(A.captureStatus({reportSkillsCompleted:0,reportSkillsTotal:4}),'Pending');
  const L=r=>A.reportLabel(r).label;
  assert.equal(L({isAbsent:true}),'Absent');
  assert.equal(L({uploadedPosts:0,expectedPosts:4}),'No videos');
  assert.equal(L({uploadedPosts:2,expectedPosts:4}),'Awaiting videos (2/4)');
  assert.equal(L({uploadedPosts:4,expectedPosts:4,reviewedPosts:1,totalPosts:5}),'Awaiting feedback (1/5)');
  assert.equal(L({isEligible:true}),'Ready to generate');
  assert.equal(L({matchReviewStatus:'completed',existingReport:'https://x/r.pdf'}),'Report ready');
  assert.equal(L({matchReviewStatus:'failed'}),'Failed');
});

test('the default recording coach is the venue head coach, else the coach of most booked players',()=>{
  const ph={cc:'+91',number:'9845000001'};
  const coaches=[{id:'h',role:'head',venues:['V1'],phone:ph},{id:'a',role:'assistant',venues:['V2'],phone:ph},{id:'b',role:'assistant',venues:['V2'],phone:ph},{id:'n',role:'assistant',venues:['V2']}];
  assert.equal(A.defaultRecordingCoach(coaches,'V1',['a']).id,'h');
  assert.equal(A.defaultRecordingCoach(coaches,'V2',['a','b','b']).id,'b');
  assert.equal(A.defaultRecordingCoach(coaches,'V2',['n']).id,'a');// coaches without a mobile can't record
  assert.equal(A.defaultRecordingCoach([],'V1',[]),null);
});

test('Download all builds a valid ZIP',()=>{
  assert.equal(A.crc32(new TextEncoder().encode('123456789')),0xCBF43926);// standard check value
  const zip=A.storeZip([{name:'Aarav.pdf',data:new TextEncoder().encode('%PDF-1.4 a')},{name:'Diya.pdf',data:new TextEncoder().encode('%PDF-1.4 bb')}]);
  const v=new DataView(zip.buffer);
  assert.equal(v.getUint32(0,true),0x04034b50);// first local header
  const end=zip.length-22;assert.equal(v.getUint32(end,true),0x06054b50);
  assert.equal(v.getUint16(end+10,true),2);// two entries
  const cd=v.getUint32(end+16,true);assert.equal(v.getUint32(cd,true),0x02014b50);
  assert.equal(new TextDecoder().decode(zip.slice(cd+46,cd+46+9)),'Aarav.pdf');
});
