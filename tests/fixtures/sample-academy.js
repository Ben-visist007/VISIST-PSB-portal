// Sample academy for unit tests and the local mock backend (tools/mock-backend.mjs) ONLY.
// The portal never loads this file. Run it in the same context right after js/workspace.js,
// which starts with no venues or coaches, then call seeded() or dryRun().
VENUES.push(...[
  {id:'mal',name:'Malleshwaram',sub:'Main centre · 4 courts'},
  {id:'ind',name:'Indiranagar',sub:'2 courts'},
  {id:'wf',name:'Whitefield',sub:'Weekend centre · 3 courts'}]);
Object.assign(VE,Object.fromEntries(VENUES.map(v=>[v.id,v])));
COACHES.push(...[
  {id:'hc',name:'Kiran Rao',role:'head',title:'Head coach',venues:['mal','ind','wf'],batch:'All venues',joined:'2019-06-03'},
  {id:'c1',name:'Divya Shetty',role:'assistant',title:'Coach',venues:['mal','ind'],batch:'Mon · Wed · Fri, 4–5 pm',joined:'2022-04-11'},
  {id:'c2',name:'Rahul Menon',role:'assistant',title:'Coach',venues:['ind'],batch:'Tue · Thu · Sat, 5–6 pm',joined:'2023-08-01'},
  {id:'c3',name:'Meera Iyer',role:'assistant',title:'Coach',venues:['wf','mal'],batch:'Sat · Sun, 8–9 am',joined:'2025-01-06'}]);
Object.assign(CO,Object.fromEntries(COACHES.map(c=>[c.id,c])));

function genScores(st,levelId,date,r){
  const out={},weeks=Math.max(0,(D(date)-D(st.joined))/6048e5),ti=LV[levelId].idx;
  for(const s of skillsOf(levelId))for(const v of s.videos){
    const base=st.ability-9*ti+Math.min(14,weeks*1.3)-(st.weak===s.id?17:0)+(r()*22-11);
    out[v.id]=clamp(Math.round(base),18,99)}
  return out}

const NAMES=['Aarav Kumar','Diya Nair','Vihaan Rao','Anika Sharma','Kabir Singh','Myra Reddy','Arjun Pillai','Ira Joshi','Reyansh Gowda','Saanvi Hegde','Ishaan Bhat','Tara Menon','Advik Das','Kiara Shah','Rohan Kulkarni','Navya Prasad','Dev Malhotra','Aditi Rao'];
function seeded(){
  const r=mulberry(20261117);
  const joins=['2026-08-24','2026-09-07','2026-09-28','2026-10-12','2026-11-02'];
  const students=NAMES.map((name,i)=>({id:'s'+i,name,age:6+Math.floor(r()*7),coachId:['c1','c2','c3'][i%3],
    joined:joins[Math.floor(r()*joins.length)],ability:Math.round(63+r()*24),weak:r()<.55?SKILLS[Math.floor(r()*8)].id:null,attempts:[],notified:[],note:''}));
  students.forEach((st,i)=>{const v=CO[st.coachId].venues;st.venue=v[Math.floor(i/3)%v.length]});
  // story students
  Object.assign(students[0],{joined:'2026-10-26',ability:90,weak:null,transfer:true,note:'Joined from another academy — fast-tracked with placement tests'});
  Object.assign(students[3],{joined:'2026-08-24',ability:70,weak:'airtoss',note:''});
  Object.assign(students[6],{joined:'2026-08-24',ability:86,weak:null});
  Object.assign(students[13],{joined:'2026-11-16',ability:66,weak:null,note:'New this week — no assessment yet'});
  const s={students,plans:{},done:{},today:'2026-11-17',log:[]};
  const past=[];for(let x='2026-08-28';x<'2026-11-17';x=addDays(x,1))if(levelForDate(x))past.push(x);
  for(const st of students){
    for(const day of past){if(day<st.joined)continue;
      const L=levelForDate(day),e=evaluate(st),w=e.working;if(w<0)continue;
      const attend=st.transfer?L.idx<=1:((L.idx===w&&r()<.88)||(L.idx===w+1&&st.ability>80&&r()<.5));
      if(attend){st.attempts.push({date:day,level:L.id,scores:genScores(st,L.id,day,r)});s.done[day]=true}}}
  for(const st of students){const e=evaluate(st);st.notified=e.timeline.filter(t=>t.date<'2026-11-13').map(t=>t.kind+':'+t.id)}
  s.log.push({date:'2026-11-17',kind:'info',text:'Loaded seeded academy: 18 students, assessment history from Aug 28 to Nov 13.'});
  return withTestingStudents(withBatches(s))}
function dryRun(){
  const base=[['Aarav Kumar',8,84,null],['Diya Nair',7,72,'airtoss'],['Kabir Singh',9,63,'grip'],['Myra Reddy',6,77,null]];
  const students=base.map(([name,age,ability,weak],i)=>({id:'d'+i,name,age,coachId:'c1',venue:'mal',joined:'2026-11-17',ability,weak,attempts:[],notified:[],note:''}));
  return withBatches({students,plans:{},done:{},today:'2026-11-17',log:[{date:'2026-11-17',kind:'info',text:'Dry run: 4 new athletes onboarded under Divya Shetty, all at 0 badges.'}]})}

// Additional fictional learners exercise eligibility, shared teaching gaps and batch sizes.
function withTestingStudents(academy){
  const names=['Neel Varma','Riya Iyer','Karthik Bhat','Megha Kulkarni','Samarth Rao','Nandini Shah','Ishita Desai','Ayaan Patel','Pranav Shetty','Tanvi Joshi','Vedant Nair','Avni Menon',
    'Shreya Patil','Dhruv Jain','Ananya Reddy','Vihaan Deshmukh','Sia Kapoor','Ritvik Hegde','Anvi Bansal','Yuvan Kumar','Mira Rao','Rohan Sethi','Aisha Mathew','Devika Pillai',
    'Arnav Prasad','Sahana Pai','Vivaan Shah','Tanishka Rao','Nikhil Gowda','Reva Nair','Ishan Kulkarni','Pari Mehta','Manav Iyer','Kavya Shetty','Rudra Joshi','Aditi Nayak'];
  const notes=['New starter','Practising a remaining foundation skill','Ready for current and plus-one assessments','Developing Champ skills','Final collection in progress','Needs focused support after repeated assessments','All skill badges complete'];
  ['c1','c2','c3'].forEach((coachId,coachIndex)=>{
    const batches=academy.batches.filter(batch=>batch.coachId===coachId);
    for(let index=0;index<12;index++){
      const batch=batches[index%batches.length],variant=index%7,foundations=skillsOf('spark');
      const st={id:'test-'+coachId+'-'+String(index+1).padStart(2,'0'),name:names[coachIndex*12+index],age:6+(index+coachIndex)%8,
        coachId,venue:batch.venue,batchId:batch.id,joined:variant===0?'2026-11-16':'2026-08-03',ability:[70,76,83,85,88,82,93][variant],
        weak:variant===5?'shadow':variant===1?foundations[(index+coachIndex)%Math.max(1,foundations.length)]?.id||null:null,attempts:[],notified:[],note:notes[variant],sample:true};
      const attempt=(level,date,failed=[])=>({date,level,scores:Object.fromEntries(videosOf(level).map(video=>[video.id,failed.includes(video.id.split('.')[0])?45:92])),batch:{...batch,days:[...batch.days]}});
      if(variant===1)st.attempts.push(attempt('spark','2026-11-06',[st.weak]));
      if(variant>=2)st.attempts.push(attempt('spark','2026-08-07'));
      if(variant>=3)st.attempts.push(attempt('scout','2026-08-14'));
      if(variant===3)st.attempts.push(attempt('star','2026-10-16',['drive']));
      if(variant===4||variant===6)st.attempts.push(attempt('star','2026-08-21'));
      if(variant===4)st.attempts.push(attempt('champ','2026-10-23',['rearcourt','bhflick']));
      if(variant===5)for(const date of ['2026-08-21','2026-09-18','2026-10-16'])st.attempts.push(attempt('star',date,['shadow']));
      if(variant===6)st.attempts.push(attempt('champ','2026-08-28'));
      st.notified=evaluate(st).timeline.filter(item=>item.date<'2026-11-13').map(item=>item.kind+':'+item.id);
      academy.students.push(st);
    }
  });
  academy.log.unshift({date:academy.today,kind:'fixture',text:'Added 36 fictional test players across all coaches and training batches.'});
  return academy;
}

function withBatches(academy){
 const bases={c1:{days:[1,3,5],hour:16},c2:{days:[2,4,6],hour:17},c3:{days:[6,0],hour:8}};
 academy.batches=coachList().flatMap(c=>c.venues.map((venue,i)=>{const x=bases[c.id]||{days:[1,3,5],hour:16};return {id:'batch-'+c.id+'-'+venue,name:VE[venue].name+' · '+c.name.split(' ')[0],coachId:c.id,venue,days:[...x.days],start:String(x.hour+i).padStart(2,'0')+':00',end:String(x.hour+i+1).padStart(2,'0')+':00'}}));
 for(const st of academy.students)st.batchId=academy.batches.find(b=>b.coachId===st.coachId&&b.venue===st.venue)?.id||null;
 return academy;
}

/* ---------------- RNG ---------------- */
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
