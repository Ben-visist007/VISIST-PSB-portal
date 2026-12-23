// Active workspace: reference award engine with approved batch, eligibility and coaching workflows.

/* ---------------- Curriculum config (names from the PSB "Reward based assessment system" sheet) ----------------
   A column is the stage a kid is in. Its 4 skill badges carry the name of the badge they unlock:
   4 "Scout" skills in the Spark column = Scout badge, 4 "Star" skills = Star, 4 "Champ" skills = Champ, finishing the Champ column completes all 16 (no extra badge). */
const STAGES=[
  {id:'spark',name:'Spark',sub:''},
  {id:'scout',name:'Scout',sub:''},
  {id:'star',name:'Star',sub:''},
  {id:'champ',name:'Champ',sub:''},
  {id:'champ',name:'All 16',sub:'',final:true}];
const LEVELS=[
  {id:'spark',name:'Spark',week:1,award:'Scout',who:'Just picked up the racket: grip, footwork basics, and how not to hit anyone on the serve.',focus:['Fun oriented','Less duration','High engagement']},
  {id:'scout',name:'Scout',week:2,award:'Star',who:'Solid fundamentals, improving consistently, starting to understand technique and court dimensions.',focus:['Fun oriented','Higher frequency','Moderate attention','Corrections start']},
  {id:'star',name:'Star',week:3,award:'Champ',who:'Strong technique, competitive in learning, has a go-to shot or two that threatens most younger players.',focus:['Goal oriented','Higher training volume','Attention to detail','Corrections priority']},
  {id:'champ',name:'Champ',week:4,award:'All 16',who:'Rally hungry, counting points, knows the rules and competes with a personalised stroke.',focus:['½-court game oriented','Higher intensity & volume','Corrections priority with an element of speed']}].map((l,i)=>({...l,idx:i}));
const SKILLS=[
  ['grip','spark','Grip Scout','Gr','Perfect grip demonstrations',[['fh','Forehand Grip (FG)'],['bh','Backhand Grip (BG)']]],
  ['airtoss','spark','Airtoss Scout','AT','Min 10 FH & 10 BH air tosses with right grip',[['fh','Forehand AirToss (FA)'],['bh','Backhand AirToss (BA)']]],
  ['keeplift','spark','Keep & Lift Scout','KL','Perfect one-step underarm stroke with fair accuracy & leg alignment',[['ofk','One-Step Forehand Keep (OFK)'],['obk','One-Step Backhand Keep (OBK)'],['ofl','One-Step Forehand Lift (OFL)'],['obl','One-Step Backhand Lift (OBL)']]],
  ['lowserve','spark','Low Serve Scout','LS','No-fault accurate BH low serves',[['bh','Backhand Serve (BS)']]],
  ['gripchange','scout','Grip Change Star','GC','Min 10 alternate air tosses with quick grip change',[['alt','10 alternate air tosses'],['speed','Quick grip change']]],
  ['forecourt','scout','Fore-Court Star','FC','Half-court movement, keeps & lift with fair accuracy, technique & leg alignment',[['move','Half-court movement'],['keep','Keeps'],['lift','Lifts']]],
  ['hawkeye','scout','Hawk Eye Star','HE','Ball catch from an underarm throw, catch back with the opposite hand without a bounce, 10 times',[['tc','Throwing & Catching (TC)']]],
  ['highserve','scout','High Serve Star','HS','No-fault, clean FH high serves',[['fh','Forehand high serves'],['clean','No-fault check']]],
  ['drive','star','Drive Champ','Dr','Lateral movement + FH & BH drives with fair technique, flat returns & alignment',[['fh','Forehand drives'],['bh','Backhand drives']]],
  ['overhead','star','Overhead Champ','OH','Standing hand-fed clear, drop & smash with body-weight transfer and arm extension',[['clear','Clear'],['drop','Drop'],['smash','Smash (SM)']]],
  ['shadow','star','Shadow Champ','Sh','Double-leg hops, split jumps, high knees & shuffle over the agility ladder',[['sj','Split Jumps (SJ)'],['stj','Stationary Jumping (STJ)'],['ladder','High knees & shuffle (ladder)']]],
  ['fhfront','star','Forehand Front Serve Champ','FS','FH low serves, 3 variations along the service line',[['v1','Variation 1'],['v2','Variation 2'],['v3','Variation 3']]],
  ['netking','champ','Netking Champ','NK','12 strokes, one-step single-shuttle rally with coach',[['rally','12-stroke net rally']]],
  ['rearcourt','champ','Rear-Court Champ','RC','½-court positioning under the shuttle; clear, drop & smash with fore-court follow-up',[['clear','Clear + follow-up'],['drop','Drop + follow-up'],['smash','Smash (SM) + follow-up']]],
  ['consistency','champ','Consistency Champ','Co','20 basic strokes, single shuttle in half court with a coach',[['rally','20-stroke half-court rally']]],
  ['bhflick','champ','Backhand Flick Serve Champ','BF','BH high serves, 3 variations along the back lobby',[['v1','Variation 1'],['v2','Variation 2'],['v3','Variation 3']]],
].map(([id,tier,name,abbr,std,v],i)=>({id,tier,name,abbr,std,order:i,videos:v.map(([k,label])=>({id:id+'.'+k,label}))}));

/* ---------------- skill library (100+ skills) → skill sets (16) → badges (4 columns) ---------------- */
const LIB_RAW={
  'Grip':['Forehand grip','Backhand grip','Panhandle grip','Bevel grip','Thumb grip','Grip change FH→BH','Grip change BH→FH','Finger power squeeze'],
  'Footwork':['Ready stance','Split step','Chasse step','Cross-over step','Front lunge','Lunge recovery','Scissor jump','Round-the-head footwork','Side shuffle','Two-step to net','Three-step to rear','Return to base','Pivot turn','Heel-first landing','Knee alignment on lunge','Centre-court recovery'],
  'Serve':['BH low serve','FH low serve','FH high serve','BH flick serve','FH flick serve','Drive serve','Serve stance','Service-line accuracy','No-fault serve legality','Serve variation (3 targets)','Shuttle drop & release','Serve follow-through'],
  'Net play':['Net keep','Underarm lift','Net kill','Net tumble','Net push','Net brush','Racket up at net','Spinning net shot','Cross-court net shot','Net interception','One-step net reach','Net rally consistency'],
  'Overhead':['FH clear','BH clear','Round-the-head clear','FH drop','Slice drop','Reverse slice','FH smash','Jump smash','Stick smash','Body-weight transfer','Arm extension at contact','Contact above head','Overhead follow-through','Sideways turn'],
  'Mid-court':['FH drive','BH drive','Flat return','Push to mid-court','Block return','Lateral movement for drives','Drive rally','Wrist snap on drive','Short-swing preparation','Body-smash return'],
  'Defence':['FH smash defence','BH smash defence','Lift from defence','Block to net','Low ready position','Counter-drive','Clear from defence','Recovery after defence'],
  'Hand–eye':['Air toss FH','Air toss BH','Alternate air toss','Underarm throw & catch','Opposite-hand catch','Shuttle tap-up count','Racket balance','Reaction catch','Tracking focus','Wall rally'],
  'Fitness':['Double-leg hops','Split jumps','High knees (ladder)','Ladder shuffle','Shadow 6-corner','Skipping','Core plank','Shuttle run','Lateral bounds','Reaction sprint','Single-leg balance','Flexibility routine'],
  'Game sense':['Rules knowledge','Score counting','Court lines awareness','Half-court positioning','Rally building','Shot selection','Base position','Doubles rotation basics','Sportsmanship','Point strategy'],
  'Consistency':['12-stroke net rally','20-stroke half-court rally','Clear–clear rally','Drop–lift rally','Drive rally ×20','Serve–return rally']};
const LIB=[];Object.entries(LIB_RAW).forEach(([cat,names])=>names.forEach(name=>LIB.push({id:'k'+LIB.length,name,cat})));
const LIBN=Object.fromEntries(LIB.map(k=>[k.name,k.id])),LK=Object.fromEntries(LIB.map(k=>[k.id,k]));
const CATS=Object.keys(LIB_RAW);
const MAP={};
Object.entries({
  grip:['Forehand grip','Backhand grip','Panhandle grip','Thumb grip'],
  airtoss:['Air toss FH','Air toss BH','Forehand grip','Backhand grip','Shuttle tap-up count'],
  keeplift:['Net keep','Underarm lift','One-step net reach','Knee alignment on lunge','Ready stance'],
  lowserve:['BH low serve','Serve stance','Shuttle drop & release','No-fault serve legality','Service-line accuracy'],
  gripchange:['Alternate air toss','Grip change FH→BH','Grip change BH→FH','Finger power squeeze'],
  forecourt:['Two-step to net','Front lunge','Lunge recovery','Net keep','Underarm lift','Centre-court recovery'],
  hawkeye:['Underarm throw & catch','Opposite-hand catch','Tracking focus','Reaction catch'],
  highserve:['FH high serve','Serve stance','Serve follow-through','No-fault serve legality'],
  drive:['FH drive','BH drive','Flat return','Lateral movement for drives','Short-swing preparation'],
  overhead:['FH clear','FH drop','FH smash','Body-weight transfer','Arm extension at contact','Contact above head'],
  shadow:['Double-leg hops','Split jumps','High knees (ladder)','Ladder shuffle'],
  fhfront:['FH low serve','Serve variation (3 targets)','Service-line accuracy','Shuttle drop & release'],
  netking:['12-stroke net rally','Net push','Racket up at net','One-step net reach'],
  rearcourt:['Half-court positioning','Three-step to rear','FH clear','FH drop','FH smash','Return to base'],
  consistency:['20-stroke half-court rally','Rally building','Base position'],
  bhflick:['BH flick serve','Serve variation (3 targets)','Serve stance','No-fault serve legality']
}).forEach(([set,names])=>{MAP[set]=names.map(n=>{if(!LIBN[n])console.error('missing skill',n);return LIBN[n]})});
/* ---------------- VISIST skill sheet (backend assetmgmt/config/skills.yaml) ----------------
   The skills the SmartAssessments app can film and score, matched to each PSB badge video.
   Codes and names are the catalog's `code` and `display_name`, the same ones the Academy Assessment Portal shows.
   VISIST_OFF lists skills the catalog marks `enabled: false`: they exist but can't be put in an assessment yet.
   A video with no entry is not in the VISIST skill sheet yet; VISIST_GAPS marks videos only partly covered.
   Each badge's assessment videos (SKILLS above) are its enabled VISIST skills, labelled "Name (CODE)". Parts VISIST
   can't film yet, or only has switched-off skills for, keep PSB's own video until the skill is enabled. */
const VISIST_SKILLS={FG:'Forehand Grip',BG:'Backhand Grip',FA:'Forehand AirToss',BA:'Backhand AirToss',BS:'Backhand Serve',OFK:'One-Step Forehand Keep',OBK:'One-Step Backhand Keep',OFL:'One-Step Forehand Lift',OBL:'One-Step Backhand Lift',MFK:'Moving Forehand Keep',MBK:'Moving Backhand Keep',MFL:'Moving Forehand Lift',MBL:'Moving Backhand Lift',TC:'Throwing & Catching',FLS:'Forehand Long Serve',FD:'Forehand Drive',BD:'Backhand Drive',SM:'Smash',SJ:'Split Jumps',HK:'High Knees',STJ:'Stationary Jumping'};
const VISIST_MAP={'grip.fh':['FG'],'grip.bh':['BG'],'airtoss.fh':['FA'],'airtoss.bh':['BA'],'keeplift.ofk':['OFK'],'keeplift.obk':['OBK'],'keeplift.ofl':['OFL'],'keeplift.obl':['OBL'],'lowserve.bh':['BS'],
  'gripchange.alt':['FA','BA'],'forecourt.move':['MFK','MBK','MFL','MBL'],'forecourt.keep':['MFK','MBK'],'forecourt.lift':['MFL','MBL'],'hawkeye.tc':['TC'],'highserve.fh':['FLS'],'highserve.clean':['FLS'],
  'drive.fh':['FD'],'drive.bh':['BD'],'overhead.smash':['SM'],'shadow.sj':['SJ'],'shadow.stj':['STJ'],'shadow.ladder':['HK'],'rearcourt.smash':['SM']};
const VISIST_OFF=new Set(['MFK','MBK','MFL','MBL','FD','BD','FLS']);
const VISIST_GAPS={'gripchange.alt':'no alternating air toss yet','shadow.ladder':'no ladder shuffle yet'};
const visistOf=videoId=>(VISIST_MAP[videoId]||[]).filter(c=>VISIST_SKILLS[c]);
const visistOn=videoId=>visistOf(videoId).filter(c=>!VISIST_OFF.has(c));
function visistCoverage(sk){const v=sk.videos||[],on=v.filter(x=>visistOn(x.id).length);
  if(!on.length)return v.some(x=>visistOf(x.id).length)?'off':'none';
  return on.length===v.length&&!v.some(x=>VISIST_GAPS[x.id])?'full':'part'}
const visistCode=c=>`<span class="visist-code"><b>${c}</b> ${portalEscape(VISIST_SKILLS[c])}</span>`;
/* Every drill card shows its VISIST skills and how much of the badge they cover. Only enabled skills are listed;
   switched-off ones count as not covered yet. */
const VISIST_COVER={full:'Fully covered',part:'Partly covered',none:'Not covered yet'};
const visistLevel=sk=>{const c=visistCoverage(sk);return c==='off'?'none':c};
function visistLineHTML(sk){const codes=[...new Set((sk.videos||[]).flatMap(v=>visistOn(v.id)))],cov=visistLevel(sk);
  return `<details class="visist-detail"><summary class="coaching-drill-line visist-line" title="Show which parts VISIST covers"><span class="visist-badge ${codes.length?'':'muted'}">VISIST</span><span class="grow">${codes.map(visistCode).join('')}</span><span class="visist-cov ${cov}">${VISIST_COVER[cov]}${ic('chev',11)}</span></summary>${visistBreakdownHTML(sk)}</details>`}
/** Per assessment video: the VISIST skill that covers it, a partial match, or not covered yet. */
function visistBreakdownHTML(sk){return `<ul class="visist-breakdown" aria-label="VISIST coverage by video">${(sk.videos||[]).map(v=>{const on=visistOn(v.id),st=!on.length?'none':VISIST_GAPS[v.id]?'part':'full';
  return `<li class="${st}"><span class="vb-mark" aria-hidden="true">${st==='full'?'✓':st==='part'?'◐':'–'}</span><span class="grow"><b>${portalEscape(v.label)}</b>${st==='none'||on.every(c=>v.label.includes(`(${c})`))?'':`<small>${on.map(c=>c+' '+portalEscape(VISIST_SKILLS[c])).join(' · ')}</small>`}</span><span class="vb-state">${st==='full'?'Covered':st==='part'?'Partly covered':'Not covered yet'}</span></li>`}).join('')}</ul>`}
/** "VISIST" badge on curriculum cards and the badge detail: only on badges with at least one enabled, matching skill. */
function visistBadgeHTML(sk){return visistLevel(sk)!=='none'?`<span class="visist-badge" title="Assessed with VISIST skills">${ic('check',11)}VISIST</span>`:''}
function visistVideoHTML(videoId){const codes=visistOn(videoId);return codes.length?`<small class="visist-video">VISIST: ${codes.map(c=>c+' '+portalEscape(VISIST_SKILLS[c])).join(' · ')}</small>`:''}

/* ---------------- skills a player still needs (F-01) ----------------
   On an assessment day a player runs only the skills not yet earned at that level, in curriculum order.
   ui.neededOnly switches every list between "needed only" and the full collection. */
const neededSkills=(st,levelId)=>skillsOf(levelId).filter(sk=>!ev(st).sk[sk.id]?.earned);
function skillsToRunHTML(st,levelId){const all=skillsOf(levelId),need=new Set(neededSkills(st,levelId).map(sk=>sk.id)),list=ui.neededOnly?all.filter(sk=>need.has(sk.id)):all;
  if(!list.length)return '<span class="skills-run-none">No skills left at this level</span>';let n=0;
  return `<span class="skills-run" role="list" aria-label="Skills to run, in order">${list.map(sk=>need.has(sk.id)?`<span role="listitem"><span class="run-n">${++n}</span>${portalEscape(sk.name)}</span>`:`<span role="listitem" class="earned">${ic('check',11)}${portalEscape(sk.name)}<small>earned</small></span>`).join('')}</span>`}
function neededToggleHTML(attr='data-act'){return `<span class="needed-toggle" role="group" aria-label="Skills to show"><button type="button" ${attr}="neededOnly" data-v="1" aria-pressed="${!!ui.neededOnly}">Needed only</button><button type="button" ${attr}="neededOnly" data-v="0" aria-pressed="${!ui.neededOnly}">All skills</button></span>`}

const setsUsing=kid=>SKILLS.filter(s=>(MAP[s.id]||[]).includes(kid));
const stageOf=lvl=>STAGES[lvl+1];
const awardTxt=L=>L.idx===3?'all 16 skills':`the ${L.award} badge`;
const SK=Object.fromEntries(SKILLS.map(s=>[s.id,s]));
const LV=Object.fromEntries(LEVELS.map((l,i)=>[l.id,{...l,idx:i}]));
const skillsOf=t=>SKILLS.filter(s=>s.tier===t);
const videosOf=t=>skillsOf(t).flatMap(s=>s.videos);

/* ---------------- dates ---------------- */
const D=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(Date.UTC(y,m-1,d))};
const iso=dt=>dt.toISOString().slice(0,10);
const addDays=(s,n)=>{const t=D(s);t.setUTCDate(t.getUTCDate()+n);return iso(t)};
const fmt=(s,o={weekday:'short',day:'numeric',month:'short'})=>D(s).toLocaleDateString('en-GB',{...o,timeZone:'UTC'});
/* planner settings: which week + weekday each level is assessed, what happens on a 5th week, notice period, who adds students */
const PLAN={days:{spark:{week:1,dow:5},scout:{week:2,dow:5},star:{week:3,dow:5},champ:{week:4,dow:5}},fifth:'makeup',notice:15,mode:'recommend'};
const DOWS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],ORD=['1st','2nd','3rd','4th'];
const dayLabel=id=>{const x=PLAN.days[id];return `${ORD[x.week-1]} ${DOWS[x.dow]}`};
const baseLevelForDate=s=>{const t=D(s),w=Math.ceil(t.getUTCDate()/7),dw=t.getUTCDay();const L=LEVELS.find(L=>PLAN.days[L.id].week===w&&PLAN.days[L.id].dow===dw);return L?LV[L.id]:null};
/* Venue exceptions keep the academy-wide rule but let one venue run its assessment on another date:
   state.venueMoves[originalDate][venueId] = newDate. Without a venue, a date counts when any venue assesses on it. */
const venueMoves=()=>(state&&state.venueMoves)||{};
function venueMoveSource(date,venue){for(const [from,moves] of Object.entries(venueMoves()))if(moves[venue]===date)return from;return null}
const levelForDate=(s,venue)=>{const base=baseLevelForDate(s),moves=venueMoves();
  if(venue){if(base&&!moves[s]?.[venue])return base;const from=venueMoveSource(s,venue);return from?baseLevelForDate(from):null}
  if(base&&VENUES.some(v=>!moves[s]?.[v.id]))return base;
  for(const v of VENUES){const from=venueMoveSource(s,v.id);if(from)return baseLevelForDate(from)}
  return null};
const venuesOnDate=date=>VENUES.filter(v=>levelForDate(date,v.id));
function venueScopeHTML(date){const on=venuesOnDate(date);if(on.length>=VENUES.length)return '';const away=VENUES.filter(v=>!on.includes(v)).map(v=>v.name).join(', ');return `<span class="venue-scope" title="Not assessed here: ${portalEscape(away)}">${ic('pin',11)}${on.length===1?portalEscape(on[0].name)+' only':on.length+' of '+VENUES.length+' venues'}</span>`}
function nextVenueDay(idx,from,venue){let s=from;for(let i=0;i<150;i++){const l=levelForDate(s,venue);if(l&&l.idx===idx)return s;s=addDays(s,1)}return null}
function moveVenueDate(from,venue,to){
 if(roleKind()==='assistant')return {ok:false,error:'Only the academy account or a head coach can move assessment dates.'};
 const L=baseLevelForDate(from);
 if(!L||!VE[venue]||from<state.today)return {ok:false,error:'Choose an upcoming academy assessment day.'};
 if(typeof to!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(to)||isNaN(D(to))||iso(D(to))!==to)return {ok:false,error:'Choose a valid date.'};
 if(to<state.today)return {ok:false,error:'Choose today or a later date.'};
 const current=venueMoves()[from]?.[venue]||from;
 if(current===to)return {ok:false,error:'That is already the assessment date for this venue.'};
 if(state.students.some(st=>st.venue===venue&&st.attempts.some(a=>a.date===current&&a.level===L.id)))return {ok:false,error:'Assessments are already recorded at '+VE[venue].name+' for this day.'};
 if(to!==from){const here=levelForDate(to,venue);if(here)return {ok:false,error:VE[venue].name+' already has a '+here.name+' assessment on '+fmt(to)+'.'};
  const other=VENUES.filter(v=>v.id!==venue).map(v=>levelForDate(to,v.id)).find(x=>x&&x.id!==L.id);if(other)return {ok:false,error:fmt(to)+' is already a '+other.name+' assessment day at another venue.'};}
 const pending=(state.plans[current]||[]).filter(id=>{const st=S(id);return st&&st.venue===venue&&!st.attempts.some(a=>a.date===current&&a.level===L.id)});
 if(pending.length)state.plans[current]=state.plans[current].filter(id=>!pending.includes(id));
 const moves=(state.venueMoves||={});moves[from]||={};
 if(to===from)delete moves[from][venue];else moves[from][venue]=to;
 if(!Object.keys(moves[from]).length)delete moves[from];
 if(pending.length)state.plans[to]=[...new Set([...(state.plans[to]||[]),...pending])];
 state.log.unshift({date:state.today,kind:'info',text:`${L.name} assessment at ${VE[venue].name} ${to===from?'restored to':'moved from '+fmt(from)+' to'} ${fmt(to)}.`});
 return {ok:true,level:L,carried:pending.length};
}
const planClash=()=>{const seen={},out=[];LEVELS.forEach(L=>{const k=PLAN.days[L.id].week+'-'+PLAN.days[L.id].dow;if(seen[k])out.push([seen[k],L.name]);else seen[k]=L.name});return out};
function assessmentDays(from,n){const out=[];let s=from;for(let i=0;i<400&&out.length<n;i++){if(levelForDate(s))out.push(s);s=addDays(s,1)}return out}
function nextDayFor(idx,from){let s=from;for(let i=0;i<120;i++){const l=levelForDate(s);if(l&&l.idx===idx)return s;s=addDays(s,1)}return null}
const monthKey=s=>s.slice(0,7);

/* ---------------- RNG ---------------- */
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

/* ---------------- state ---------------- */
let rules={threshold:70,levelRule:'tier'};
let state, ui={neededOnly:true,mapSel:'grip',libQ:'',libCat:'all',libFree:false,view:'overview',role:'admin',filter:'all',q:'',planDay:null,absent:new Set(),prof:null,form:null,more:new Set(),curSel:null,layout:'list',group:'venue',venueF:'all',coachF:'all',sort:'progress'};
const VENUES=[
  {id:'mal',name:'Malleshwaram',sub:'Main centre · 4 courts'},
  {id:'ind',name:'Indiranagar',sub:'2 courts'},
  {id:'wf',name:'Whitefield',sub:'Weekend centre · 3 courts'}];
const VE=Object.fromEntries(VENUES.map(v=>[v.id,v]));
const ACADEMY={name:'PSB Academy',title:'Academy account',desc:'Owner · billing, curriculum and every venue'};
const COACHES=[
  {id:'hc',name:'Kiran Rao',role:'head',title:'Head coach',venues:['mal','ind','wf'],batch:'All venues',joined:'2019-06-03'},
  {id:'c1',name:'Divya Shetty',role:'assistant',title:'Coach',venues:['mal','ind'],batch:'Mon · Wed · Fri, 4–5 pm',joined:'2022-04-11'},
  {id:'c2',name:'Rahul Menon',role:'assistant',title:'Coach',venues:['ind'],batch:'Tue · Thu · Sat, 5–6 pm',joined:'2023-08-01'},
  {id:'c3',name:'Meera Iyer',role:'assistant',title:'Coach',venues:['wf','mal'],batch:'Sat · Sun, 8–9 am',joined:'2025-01-06'}];
const CO=Object.fromEntries(COACHES.map(c=>[c.id,c]));
const coachList=()=>COACHES.filter(c=>c.role==='assistant');
const roleKind=()=>ui.role==='admin'?'admin':CO[ui.role]?.role==='head'?'head':'assistant';
const me=()=>ui.role==='admin'?{name:ACADEMY.name,title:ACADEMY.title}:CO[ui.role];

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

/* ---------------- badge engine (pure) ---------------- */
function levelMet(i,sk){
  if(rules.levelRule==='count')return SKILLS.filter(s=>sk[s.id].earned).length>=4*(i+1);
  return LEVELS.slice(0,i+1).every(L=>skillsOf(L.id).every(s=>sk[s.id].earned))}
function evaluate(st){
  const T=rules.threshold,best={},sk={},lv={},timeline=[];
  SKILLS.forEach(s=>sk[s.id]={earned:null,tries:0,streak:0,lastPass:null,history:[]});
  const atts=[...st.attempts].sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);
  for(const a of atts){
    for(const s of skillsOf(a.level)){
      s.videos.forEach(v=>{best[v.id]=Math.max(best[v.id]??0,a.scores[v.id]??0)});
      const passNow=s.videos.every(v=>(a.scores[v.id]??0)>=T),o=sk[s.id];
      o.tries++;o.history.push({date:a.date,scores:s.videos.map(v=>a.scores[v.id]),passNow});o.lastPass=passNow;
      if(!o.earned){if(s.videos.every(v=>best[v.id]>=T)){o.earned=a.date;o.streak=0;timeline.push({date:a.date,kind:'skill',id:s.id})}else o.streak++}}
    LEVELS.forEach((L,i)=>{if(!lv[L.id]&&levelMet(i,sk)){lv[L.id]=a.date;timeline.push({date:a.date,kind:'level',id:L.id})}})}
  let level=-1;LEVELS.forEach((L,i)=>{if(lv[L.id])level=i});
  const earnedCount=SKILLS.filter(s=>sk[s.id].earned).length;
  const working=LEVELS.findIndex(L=>skillsOf(L.id).some(s=>!sk[s.id].earned));
  const attention=SKILLS.filter(s=>!sk[s.id].earned&&sk[s.id].streak>=2);
  return {best,sk,lv,level,earnedCount,working,attention,timeline,lastDate:atts.length?atts[atts.length-1].date:null}}
let cache=new Map();
const ev=st=>{if(!cache.has(st.id))cache.set(st.id,evaluate(st));return cache.get(st.id)};
const invalidate=()=>{cache=new Map()};
const S=id=>state.students.find(s=>s.id===id);
const unNotified=st=>ev(st).timeline.filter(t=>!st.notified.includes(t.kind+':'+t.id));
function assessmentEligibility(st,collection){return AcademyLogic.assessmentEligibility(ev(st),collection,LEVELS,SKILLS)}
function assessmentOptions(st){return LEVELS.map(L=>({L,...assessmentEligibility(st,L.id)})).filter(x=>x.eligible)}
function bookedDay(st){return Object.keys(state.plans).filter(d=>d>=state.today&&levelForDate(d,st.venue)&&state.plans[d].includes(st.id)&&!plannerCompleted(st,d)&&assessmentEligibility(st,levelForDate(d,st.venue).id).eligible&&batchForStudent(st)).sort()[0]||null}
function nextAssessment(st){const opts=assessmentOptions(st);if(!opts.length)return null;const b=bookedDay(st);if(b)return {date:b,level:levelForDate(b),booked:true};const L=opts[0].L;return {date:nextVenueDay(L.idx,state.today,st.venue),level:LV[L.id],booked:false}}
function visible(){const k=roleKind();return state.students.filter(s=>k!=='assistant'||s.coachId===ui.role)}

/* ---------------- batch sessions and coaching guidance ---------------- */
function withBatches(academy){
 const bases={c1:{days:[1,3,5],hour:16},c2:{days:[2,4,6],hour:17},c3:{days:[6,0],hour:8}};
 academy.batches=coachList().flatMap(c=>c.venues.map((venue,i)=>{const x=bases[c.id]||{days:[1,3,5],hour:16};return {id:'batch-'+c.id+'-'+venue,name:VE[venue].name+' · '+c.name.split(' ')[0],coachId:c.id,venue,days:[...x.days],start:String(x.hour+i).padStart(2,'0')+':00',end:String(x.hour+i+1).padStart(2,'0')+':00'}}));
 for(const st of academy.students)st.batchId=academy.batches.find(b=>b.coachId===st.coachId&&b.venue===st.venue)?.id||null;
 return academy;
}
function timeText(t){const [h,m]=t.split(':').map(Number);return (h%12||12)+(m?':'+String(m).padStart(2,'0'):'')+(h<12?' am':' pm')}
function batchTiming(b){return b?b.days.map(d=>DOWS[d].slice(0,3)).join(' · ')+' · '+timeText(b.start)+'–'+timeText(b.end):'Batch assignment needed'}
function batchForStudent(st){return (state.batches||[]).find(b=>b.id===st.batchId&&b.coachId===st.coachId&&b.venue===st.venue)||null}
function visibleBatches(){return (state.batches||[]).filter(b=>roleKind()!=='assistant'||b.coachId===ui.role).sort((a,b)=>a.start.localeCompare(b.start)||a.name.localeCompare(b.name))}
function batchCaption(b){return b?VE[b.venue].name+' · '+CO[b.coachId].name+' · '+batchTiming(b):'Batch assignment needed'}
function assessmentSlot(st,date){const past=st.attempts.find(a=>a.date===date&&a.level===levelForDate(date)?.id);return past?.batch||batchForStudent(st)}
function splitByBatch(students,date){const groups=new Map();for(const st of students){const batch=date?assessmentSlot(st,date):batchForStudent(st),key=batch?[batch.id,batch.coachId,batch.venue,batch.start,batch.end,...batch.days].join('|'):'unassigned';if(!groups.has(key))groups.set(key,{key,batch,students:[]});groups.get(key).students.push(st)}return [...groups.values()].sort((a,b)=>(a.batch?.start||'99').localeCompare(b.batch?.start||'99')||(a.batch?.id||'').localeCompare(b.batch?.id||''))}
function assignStudentBatch(id,batchId){if(roleKind()==='assistant')return false;const st=S(id),b=(state.batches||[]).find(x=>x.id===batchId);if(!st||!b)return false;st.batchId=b.id;st.coachId=b.coachId;st.venue=b.venue;return true}
function mappedDrills(sk){const names=(MAP[sk.id]||[]).map(id=>LK[id]?.name).filter(Boolean);return names.length?names:sk.videos.map(v=>v.label)}
/* Today's skill only: its badge icon, cover image and demo clips. Future curriculum stays hidden from coaches. */
function skillMediaHTML(sk){const full={sk:{[sk.id]:{earned:1}},best:{}},clip=v=>portalEscape(sk.name+' · '+v.label);
 return `<div class="skill-media" data-skill-media="${sk.id}" style="--c:var(--t-${sk.tier})"><button class="skill-media-cover" data-act="playVid" data-l="${clip(sk.videos[0])}" aria-label="Play ${portalEscape(sk.name)} demo video"><img class="skill-media-image" src="assets/badminton-training.jpg" alt="" decoding="async" loading="lazy"><span class="skill-media-badge">${badgeSVG(sk,full)}</span><span class="skill-media-play">${ic('play',18)}</span></button><div class="skill-media-clips"><span class="visually-hidden">Demo videos · ${portalEscape(sk.name)}</span>${sk.videos.map(v=>`<button class="skill-clip" data-act="playVid" data-l="${clip(v)}">${ic('play',11)}<span>${portalEscape(v.label)}</span></button>`).join('')}</div></div>`}
/* Secondary (physical) drills per badge, shown in random order under each group's primary drills.
   SAMPLE values until PSB shares the badge skills sheet (column I): replace the lists below and set SECONDARY_SAMPLE=false. */
const SECONDARY_SAMPLE=true;
const SECONDARY_DRILLS={grip:['Skipping','Single-leg balance','Flexibility routine'],airtoss:['Skipping','Reaction sprint','Single-leg balance'],keeplift:['Lateral bounds','Core plank','Shuttle run'],lowserve:['Single-leg balance','Core plank','Flexibility routine'],gripchange:['Reaction sprint','Skipping','Double-leg hops'],forecourt:['Shuttle run','Lateral bounds','Split jumps'],hawkeye:['Reaction sprint','Ladder shuffle','Skipping'],highserve:['Core plank','Double-leg hops','Flexibility routine'],drive:['Lateral bounds','Ladder shuffle','Reaction sprint'],overhead:['Core plank','Double-leg hops','Split jumps'],shadow:['Shadow 6-corner','High knees (ladder)','Ladder shuffle'],fhfront:['Single-leg balance','Core plank','Flexibility routine'],netking:['Shuttle run','Reaction sprint','Lateral bounds'],rearcourt:['Shadow 6-corner','Split jumps','Shuttle run'],consistency:['Shuttle run','Skipping','Core plank'],bhflick:['Core plank','Lateral bounds','Single-leg balance']};
/** Same order all day for a batch and group, a new order the next session. */
function seededShuffle(list,seed){let h=2166136261;for(const c of seed)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;const a=[...list];for(let i=a.length-1;i>0;i--){h=(Math.imul(h,1103515245)+12345)>>>0;const j=h%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function secondaryDrillsHTML(targets,seed){const names=seededShuffle([...new Set(targets.flatMap(sk=>SECONDARY_DRILLS[sk.id]||[]))],seed);if(!names.length)return '';return `<section class="secondary-drills" aria-label="Secondary drills"><div class="secondary-head"><span class="dl-ic" aria-hidden="true">${ic('pulse',14)}</span><b>Secondary drills</b><span class="secondary-sub">Physical · random order</span>${SECONDARY_SAMPLE?`<span class="tab-tag" title="Sample drills until PSB's badge skills sheet (column I) is loaded">Sample</span>`:''}</div><ol class="secondary-list">${names.map(n=>`<li>${portalEscape(n)}</li>`).join('')}</ol></section>`}
function drillTargetHTML(sk,players=[]){return `<section class="coaching-drill" data-drill-badge="${sk.id}">${skillMediaHTML(sk)}<span class="visually-hidden">Drill · ${portalEscape(sk.name)}</span><p class="coaching-drill-line" title="Drill"><span class="dl-ic" aria-hidden="true">${ic('whistle',14)}</span><span class="coaching-drill-name">${mappedDrills(sk).map(portalEscape).join(' · ')}</span></p><span class="visually-hidden">Teaching target</span><p class="coaching-drill-line" title="Teaching target"><span class="dl-ic" aria-hidden="true">${ic('target',14)}</span><span class="day-badge-standard">${portalEscape(sk.std)}</span></p>${visistLineHTML(sk)}${players.length?`<small class="muted drill-who">${ic('user',12)}${players.map(st=>portalEscape(st.name.split(' ')[0])).join(', ')}</small>`:''}</section>`}
function batchManagerHTML(){return `<section class="card batch-manager"><div class="ch"><div class="grow"><h2>Training Batches ${tip('Assign players to a coach, venue and time slot. Sample schedules can be edited.')}</h2></div><button class="btn" data-act="addBatch">${ic('plus',14)}Add batch</button></div><div class="batch-manager-list">${visibleBatches().map(b=>`<div class="batch-manager-row"><div class="grow"><b>${portalEscape(b.name)}</b><small>${portalEscape(batchTiming(b))}</small></div><span class="pill">${state.students.filter(st=>st.batchId===b.id).length} players</span><button class="btn sm" data-act="editBatch" data-id="${b.id}">Edit</button></div>`).join('')}</div></section>`}
function batchFormHTML(){const b=(state.batches||[]).find(x=>x.id===ui.form.id),used=b&&state.students.some(st=>st.batchId===b.id);return `<div class="dialog batch-dialog" role="dialog" aria-modal="true" aria-label="${b?'Edit':'Add'} batch"><div class="dh"><div class="grow"><h2>${b?'Edit':'Add'} training batch</h2><p class="muted">Set the coach, venue and actual session time.</p></div><button class="x" data-act="closeForm" aria-label="Close">${ic('close')}</button></div><div class="db form"><div class="field"><label for="bName">Batch name</label><input id="bName" value="${portalEscape(b?.name||'')}" placeholder="e.g. Evening group"></div><div class="row2"><div class="field"><label for="bCoach">Coach</label><select id="bCoach" ${used?'disabled':''}>${coachList().map(c=>`<option value="${c.id}" ${c.id===b?.coachId?'selected':''}>${portalEscape(c.name)}</option>`).join('')}</select></div><div class="field"><label for="bVenue">Venue</label><select id="bVenue" ${used?'disabled':''}>${VENUES.map(v=>`<option value="${v.id}" ${v.id===b?.venue?'selected':''}>${v.name}</option>`).join('')}</select></div></div><div class="row2"><div class="field"><label for="bStart">Start time</label><input id="bStart" type="time" value="${b?.start||'16:00'}"></div><div class="field"><label for="bEnd">End time</label><input id="bEnd" type="time" value="${b?.end||'17:00'}"></div></div><fieldset class="batch-days"><legend>Training days</legend>${DOWS.map((d,i)=>`<label><input type="checkbox" name="bDay" value="${i}" ${(b?.days||[1,3,5]).includes(i)?'checked':''}>${d.slice(0,3)}</label>`).join('')}</fieldset>${used?'<p class="note">Move assigned players before changing this batch’s coach or venue.</p>':''}<div id="batchFormError" class="form-error" role="alert"></div><div class="ch"><span class="grow"></span><button class="btn" data-act="closeForm">Cancel</button><button class="btn primary" data-act="saveBatch">Save batch</button></div></div></div>`}
function saveBatch(values,id=null){
 if(roleKind()==='assistant')return {ok:false,error:'Only academy accounts and head coaches can manage batches.'};
 const old=(state.batches||[]).find(b=>b.id===id),name=String(values.name||'').trim(),days=[...new Set(Array.isArray(values.days)?values.days:[])].sort(),start=values.start,end=values.end,c=CO[values.coachId];
 if(!name||!c||c.role!=='assistant'||!c.venues.includes(values.venue)||!VE[values.venue])return {ok:false,error:'Choose a name, coach and a venue assigned to that coach.'};
 if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(start)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(end)||start>=end||!days.length||days.some(d=>!Number.isInteger(d)||d<0||d>6))return {ok:false,error:'Select training days and a valid start/end time.'};
 if(old&&state.students.some(st=>st.batchId===id)&&(old.coachId!==c.id||old.venue!==values.venue))return {ok:false,error:'Move assigned players before changing coach or venue.'};
 if((state.batches||[]).some(b=>b.id!==id&&b.coachId===c.id&&b.days.some(d=>days.includes(d))&&start<b.end&&end>b.start))return {ok:false,error:'This coach already has a batch during that time.'};
 const batch={id:old?.id||'batch-'+Date.now(),name,coachId:c.id,venue:values.venue,days,start,end};if(old)Object.assign(old,batch);else state.batches.push(batch);return {ok:true,batch};
}
function syncPlayerBatches(){const select=document.getElementById('fPlayerBatch');if(!select)return;const coach=document.getElementById('fCoach').value,venue=document.getElementById('fVenue').value,list=visibleBatches().filter(b=>b.coachId===coach&&b.venue===venue);select.innerHTML=list.length?list.map(b=>`<option value="${b.id}">${portalEscape(b.name+' · '+batchTiming(b))}</option>`).join(''):'<option value="">No batch — ask the academy to add one</option>';document.getElementById('playerBatchHint').textContent=list.length?'The player joins this time-slot roster.':'A valid batch is required before assessment booking.'}

/* ---------------- svg ---------------- */
const HEX='50,5 91,28 91,72 50,95 9,72 9,28';
const HEXO='50,3 92,27 92,73 50,97 8,73 8,27',HEXI='50,10.5 85.3,30.7 85.3,69.3 50,89.5 14.7,69.3 14.7,30.7',HEXR='50,15.2 81.1,33 81.1,67 50,84.8 18.9,67 18.9,33';
const METAL={spark:['#f7cfa6','#c2703a','#6e3412'],scout:['#ffffff','#b7c2cf','#5f6c7d'],star:['#fff2b0','#e2ad2a','#865900'],champ:['#c3cdff','#5163c9','#1f286b']};
function svgDefs(){
  const g=Object.entries(METAL).map(([t,[L,M,K]])=>`<linearGradient id="rim-${t}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${L}"/><stop offset=".32" stop-color="${M}"/><stop offset=".52" stop-color="${K}"/><stop offset=".72" stop-color="${M}"/><stop offset="1" stop-color="${L}"/></linearGradient>
   <radialGradient id="face-${t}" cx=".36" cy=".28" r=".9"><stop offset="0" stop-color="${L}"/><stop offset=".42" stop-color="${M}"/><stop offset="1" stop-color="${K}"/></radialGradient>
   <linearGradient id="rib-${t}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${M}"/><stop offset="1" stop-color="${K}"/></linearGradient>`).join('');
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${g}
   <linearGradient id="gloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
   <linearGradient id="rim-off" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--line)"/><stop offset=".5" style="stop-color:var(--subtle)"/><stop offset="1" style="stop-color:var(--line)"/></linearGradient></defs></svg>`}
const GLYPH={
  racket:'<g transform="rotate(-38 50 47)"><ellipse cx="50" cy="35" rx="11" ry="14" stroke-width="4"/><path d="M44 30h12M43 36h14M45 42h10M50 22v26M45 25v20M55 25v20" stroke-width="1.4" opacity=".75"/><path d="M50 49v20" stroke-width="5.5"/></g>',
  shuttle:'<g transform="rotate(28 50 47)"><path d="M38 24h24l-7 27H45z" fill="currentColor" fill-opacity=".22" stroke-width="3" stroke-linejoin="round"/><path d="M46 24l2 27M54 24l-2 27M38 34h24" stroke-width="1.8"/><circle cx="50" cy="60" r="8.5" fill="currentColor" stroke="none"/></g>',
  grip:'<rect x="42" y="20" width="16" height="52" rx="7" stroke-width="4"/><path d="M42 33l16-7M42 43l16-7M42 53l16-7M42 63l16-7" stroke-width="2.4"/>',
  eye:'<path d="M24 47q26-26 52 0q-26 26-52 0z" stroke-width="4" stroke-linejoin="round"/><circle cx="50" cy="47" r="9" fill="currentColor" stroke="none"/><circle cx="46.5" cy="43.5" r="2.6" fill="rgba(0,0,0,.35)" stroke="none"/>',
  bolt:'<path d="M56 20 35 52h14l-4 25 22-34H53z" fill="currentColor" stroke="none"/>',
  arrows:'<path d="M27 47h46M27 47l9-9M27 47l9 9M73 47l-9-9M73 47l-9 9" stroke-width="5" stroke-linejoin="round"/><circle cx="50" cy="47" r="4.5" fill="currentColor" stroke="none"/>',
  net:'<path d="M26 32h48v22H26z" stroke-width="3.2"/><path d="M26 43h48M38 32v22M50 32v22M62 32v22" stroke-width="1.8"/><path d="M26 30v40M74 30v40" stroke-width="4.5"/>',
  loop:'<path d="M33 47c0-8 7-12 13-6l8 12c6 6 13 2 13-6s-7-12-13-6l-8 12c-6 6-13 2-13-6z" stroke-width="5" stroke-linejoin="round"/>'};
const GL={grip:'grip',airtoss:'racket',keeplift:'racket',lowserve:'shuttle',gripchange:'grip',forecourt:'arrows',hawkeye:'eye',highserve:'shuttle',drive:'racket',overhead:'bolt',shadow:'arrows',fhfront:'shuttle',netking:'net',rearcourt:'racket',consistency:'loop',bhflick:'shuttle'};
const glyph=(id,col,dy=0)=>`<g transform="translate(50 ${45+dy}) scale(.74) translate(-50 -47)" fill="none" stroke="currentColor" stroke-linecap="round" style="color:${col}">${GLYPH[GL[id]]||GLYPH.racket}</g>`;
function badgeSVG(s,e,{pop=false}={}){
  const o=e?e.sk[s.id]:null,earned=!!(o&&o.earned),T=rules.threshold,t=s.tier;
  const passed=e?s.videos.filter(v=>(e.best[v.id]??0)>=T).length:0,n=s.videos.length;
  const pips=s.videos.map((v,i)=>`<circle cx="${50+(i-(n-1)/2)*9}" cy="83" r="2.9" fill="${i<passed?(earned?'#fff':`url(#face-${t})`):'var(--line)'}"/>`).join('');
  const rib=`<path d="M25 76h50l-5 7 5 7H25l5-7z" fill="${earned?`url(#rib-${t})`:'var(--surface)'}" stroke="${earned?'rgba(0,0,0,.18)':'var(--line)'}" stroke-width="1.2"/>`;
  if(earned)return `<svg viewBox="0 0 100 100" class="bdg on ${pop?'pop':''}" role="img" aria-label="${portalEscape(s.name)} badge earned">
    <polygon points="${HEXO}" fill="url(#rim-${t})"/><polygon points="${HEXI}" fill="url(#face-${t})"/>
    <polygon points="${HEXR}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.4"/>
    ${glyph(s.id,'rgba(0,0,0,.32)',1.8)}${glyph(s.id,'#fff')}
    <path d="M50 10.5 85.3 30.7V40Q50 51 14.7 40V30.7Z" fill="url(#gloss)"/>${rib}${pips}</svg>`;
  return `<svg viewBox="0 0 100 100" class="bdg" role="img" aria-label="${portalEscape(s.name)} badge not earned, ${passed} of ${n} videos passed">
    <polygon points="${HEXO}" fill="url(#rim-off)" opacity=".5"/><polygon points="${HEXI}" fill="var(--surface-2)"/>
    ${passed?`<polygon points="${HEXI}" fill="none" stroke="url(#rim-${t})" stroke-width="3"/>`:''}
    <g opacity="${passed?.75:.45}">${glyph(s.id,passed?`var(--t-${t})`:'var(--subtle)')}</g>${rib}${pips}</svg>`}
function emblem(L,got){const t=L.id;
  const star='M50 47l4.6 9.4 10.4 1.5-7.5 7.3 1.8 10.3L50 70.6l-9.3 4.9 1.8-10.3-7.5-7.3 10.4-1.5z';
  return `<svg viewBox="0 0 100 110" class="em" aria-hidden="true">
   <path d="M27 2h19l9 38H37z" fill="${got?`url(#rib-${t})`:'var(--line)'}"/><path d="M54 2h19L63 40H45z" fill="${got?`url(#face-${t})`:'var(--sunk)'}"/>
   <path d="M36 2h4l8 36h-4zM60 2h4l-8 36h-4z" fill="#fff" opacity="${got?.35:.5}"/>
   ${got?'<ellipse cx="50" cy="104" rx="26" ry="3.5" fill="#000" opacity=".15"/>':''}
   <circle cx="50" cy="66" r="34" fill="${got?`url(#rim-${t})`:'url(#rim-off)'}" opacity="${got?1:.55}"/>
   <circle cx="50" cy="66" r="27" fill="${got?`url(#face-${t})`:'var(--surface-2)'}"/>
   <circle cx="50" cy="66" r="23" fill="none" stroke="${got?'#fff':'var(--line)'}" stroke-opacity=".5" stroke-width="1.3" stroke-dasharray="1.5 2.6"/>
   ${got?`<path d="${star}" transform="translate(0 6.6)" fill="rgba(0,0,0,.3)"/>`:''}
   <path d="${star}" transform="translate(0 5)" fill="${got?'#fff':'var(--line)'}"/>
   ${got?'<path d="M25 60a25 25 0 0 1 50 0q-25 9-50 0z" fill="url(#gloss)"/>':''}</svg>`}
const IC={pulse:'<path d="M1.5 8.5h3l2-4.5 3 8 2-3.5h3"/>',back:'<path d="M13 8H3M7 4L3 8l4 4"/>',send:'<path d="M3 8h10M9 4l4 4-4 4"/>',target:'<circle cx="8" cy="8" r="6"/><circle cx="8" cy="8" r="3"/><circle cx="8" cy="8" r=".6" fill="currentColor"/>',trash:'<path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5M7 7v4M9 7v4"/>',bell:'<path d="M4 11V7a4 4 0 0 1 8 0v4l1.5 1.5h-11zM6.5 14a1.6 1.6 0 0 0 3 0"/>',chat:'<path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z"/>',print:'<path d="M4.5 6V2.5h7V6M4.5 11.5h-2v-5h11v5h-2M4.5 9.5h7v4h-7z"/>',plus:'<path d="M8 3v10M3 8h10"/>',search:'<circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5 14 14"/>',
  rows:'<path d="M2 4h12M2 8h12M2 12h12"/>',cards:'<rect x="2" y="2" width="5" height="5" rx="1.2"/><rect x="9" y="2" width="5" height="5" rx="1.2"/><rect x="2" y="9" width="5" height="5" rx="1.2"/><rect x="9" y="9" width="5" height="5" rx="1.2"/>',
  cal:'<rect x="2" y="3" width="12" height="11" rx="1.6"/><path d="M2 6.5h12M5 1.5v3M11 1.5v3"/>',share:'<path d="M10.2 4.6 5.8 7.2M5.8 8.8l4.4 2.6"/><circle cx="12" cy="3.6" r="1.9"/><circle cx="4" cy="8" r="1.9"/><circle cx="12" cy="12.4" r="1.9"/>',
  alert:'<path d="M8 2.2 14.5 13.5h-13z"/><path d="M8 6.5v3M8 11.6v.1"/>',chev:'<path d="M4 6l4 4 4-4"/>',close:'<path d="M4 4l8 8M12 4l-8 8"/>',
  pin:'<path d="M8 14.5s4.8-4.4 4.8-8.1a4.8 4.8 0 0 0-9.6 0c0 3.7 4.8 8.1 4.8 8.1z"/><circle cx="8" cy="6.4" r="1.7"/>',
  whistle:'<circle cx="6" cy="9.5" r="3.6"/><path d="M8.6 7 14 4.5V8l-4.2 1.4"/>',
  user:'<circle cx="8" cy="5.5" r="2.8"/><path d="M2.5 14c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5"/>',check:'<path d="M3 8.5 6.5 12 13 4.5"/>',
  clock:'<circle cx="8" cy="8" r="6"/><path d="M8 4.8V8l2.2 1.5"/>',play:'<path d="M5 3.2v9.6L12.6 8z" fill="currentColor"/>',building:'<path d="M2.5 14V3.5l6-1.5v12M8.5 6l5 1.5V14M1.5 14h13M5 6v.1M5 9v.1M11 10v.1"/>',up:'<path d="M2 12l4-4 3 3 5-6M10.5 5H14v3.5"/>'};
const ic=(n,s=14)=>`<svg width="${s}" height="${s}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
const lvlChip=i=>{const g=stageOf(i);return `<span class="lvl ${g.id}"><i></i>${g.name}</span>`};
const initials=n=>portalEscape(n.split(' ').map(x=>x[0]).join('').slice(0,2));
/* Student face: the captured photo when present, initials otherwise. */
const validPhoto=v=>typeof v==='string'&&(/^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/.test(v)||/^assets\/[\w/-]+\.(png|jpe?g|webp)$/.test(v));
const face=st=>validPhoto(st.photo)?`<img class="face-photo" src="${st.photo}" alt="" decoding="async">`:initials(st.name);
function readPhoto(file){return new Promise((resolve,reject)=>{if(!/^image\/(png|jpe?g|webp)$/.test(file.type))return reject(Error('Choose a JPG, PNG or WebP photo.'));const reader=new FileReader();reader.onerror=()=>reject(Error('The photo could not be read.'));
  reader.onload=()=>{const img=new Image();img.onerror=()=>reject(Error('The photo could not be read.'));img.onload=()=>{const size=192,c=document.createElement('canvas'),side=Math.min(img.width,img.height);c.width=c.height=size;c.getContext('2d').drawImage(img,(img.width-side)/2,(img.height-side)/2,side,side,0,0,size,size);resolve(c.toDataURL('image/jpeg',.85))};img.src=reader.result};reader.readAsDataURL(file)})}
/* Accumulated skill badges shown next to a student's name. */
function miniBadges(st,limit=16){const e=ev(st),earned=SKILLS.filter(s=>e.sk[s.id]?.earned).sort((a,b)=>LV[a.tier].idx-LV[b.tier].idx||a.order-b.order);
  if(!earned.length)return `<span class="mini-badges none">No skill badges yet</span>`;
  return `<span class="mini-badges" role="img" aria-label="${earned.length} of ${SKILLS.length} skill badges: ${portalEscape(earned.map(s=>s.name).join(', '))}">${earned.slice(0,limit).map(s=>`<span class="mini-badge" title="${portalEscape(s.name)}">${badgeSVG(s,e)}</span>`).join('')}${earned.length>limit?`<span class="mini-more">+${earned.length-limit}</span>`:''}</span>`}
/* Time at the current level. LONG_AT_LEVEL_DAYS is a placeholder until PSB confirms what counts as stuck. */
const LONG_AT_LEVEL_DAYS=90;
function timeAtLevel(st){const e=ev(st),since=e.level>=0?e.lv[LEVELS[e.level].id]:st.joined,days=Math.max(0,Math.round((D(state.today)-D(since))/864e5));
  const label=days<14?days+(days===1?' day':' days'):days<63?Math.round(days/7)+' weeks':Math.round(days/30.4)+' months';
  return {since,days,label,long:days>=LONG_AT_LEVEL_DAYS&&e.working>=0}}
function strip(e){return `<div class="strip" aria-label="${e.earnedCount} of 16 badges">${LEVELS.map(L=>`<span>${skillsOf(L.id).map(s=>{
  const o=e.sk[s.id],p=s.videos.some(v=>(e.best[v.id]??0)>=rules.threshold);return `<i style="--c:var(--t-${L.id})" class="${o.earned?'on':p?'half':''}" title="${portalEscape(s.name)}"></i>`}).join('')}</span>`).join('')}</div>`}
const ICON={
  overview:'<path d="M2 2h5v6H2zM9 2h5v3H9zM9 7h5v7H9zM2 10h5v4H2z"/>',
  students:'<circle cx="6" cy="5" r="2.6"/><path d="M1.5 14c0-2.8 2-4.5 4.5-4.5s4.5 1.7 4.5 4.5z"/><circle cx="11.5" cy="5.5" r="2"/><path d="M11 9.6c2 0 3.6 1.4 3.6 4.4h-3c0-1.8-.3-3.2-1.4-4.2z"/>',
  planner:'<path d="M2 3h12v11H2zM2 6h12" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M5 1v3M11 1v3" stroke="currentColor" stroke-width="1.6"/><rect x="4" y="8" width="3" height="2.5"/>',
  dayplan:'<circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 4.5V8l2.5 1.6" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  team:'<circle cx="8" cy="4.6" r="2.5"/><path d="M3.6 13.5c0-2.7 2-4.4 4.4-4.4s4.4 1.7 4.4 4.4z"/><circle cx="2.9" cy="7.2" r="1.6"/><circle cx="13.1" cy="7.2" r="1.6"/>',
  venues:'<path d="M8 14.5s4.8-4.4 4.8-8.1a4.8 4.8 0 0 0-9.6 0c0 3.7 4.8 8.1 4.8 8.1z"/><circle cx="8" cy="6.4" r="1.7" fill="#fff"/>',
  mapping:'<circle cx="3" cy="3.5" r="1.6"/><circle cx="3" cy="8" r="1.6"/><circle cx="3" cy="12.5" r="1.6"/><rect x="7" y="5.5" width="3.5" height="5" rx="1"/><path d="M13 6.5l2 1.5-2 1.5z"/><path d="M4.5 3.5 7 7M4.5 8H7M4.5 12.5 7 9" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M10.5 8h2.5" stroke="currentColor" stroke-width="1.4"/>',
  settings:'<path d="M8 5.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6zm6 3.6V7.2l-1.7-.4a4.6 4.6 0 0 0-.5-1.2l.9-1.5-1.1-1.1-1.5.9a4.6 4.6 0 0 0-1.2-.5L8.8 1.7H7.2l-.4 1.7a4.6 4.6 0 0 0-1.2.5l-1.5-.9L3 4.1l.9 1.5a4.6 4.6 0 0 0-.5 1.2l-1.7.4v1.6l1.7.4c.1.4.3.8.5 1.2l-.9 1.5 1.1 1.1 1.5-.9c.4.2.8.4 1.2.5l.4 1.7h1.6l.4-1.7c.4-.1.8-.3 1.2-.5l1.5.9 1.1-1.1-.9-1.5c.2-.4.4-.8.5-1.2z" fill-rule="evenodd"/>',
  curriculum:'<path d="M2 3c2-1 4-1 6 .5C10 2 12 2 14 3v10c-2-1-4-1-6 .5C6 12 4 12 2 13z" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 3.5v10" stroke="currentColor" stroke-width="1.5"/>'};

/* Overview calendar: venues taking part, assigned students per venue and venue-specific moves. */
const venueShort=v=>v.id.toUpperCase();
function calendarVenueHTML(date){const roster=plannerRoster(date),on=venuesOnDate(date),away=VENUES.filter(v=>venueMoves()[date]?.[v.id]);
  const chips=on.map(v=>{const n=roster.filter(st=>st.venue===v.id).length,from=venueMoveSource(date,v.id);return `<span class="cal-venue ${n?'':'empty'} ${from?'moved-in':''}" title="${portalEscape(v.name)}: ${n} assigned${from?' · moved from '+fmt(from):''}">${portalEscape(venueShort(v))}${n?` <b class="num">${n}</b>`:''}${from?' ↩':''}</span>`}).join('');
  return `<div class="cal-venues">${chips}${away.map(v=>`<span class="cal-venue moved" title="${portalEscape(v.name)} moved to ${fmt(venueMoves()[date][v.id])}">${portalEscape(venueShort(v))} → ${fmt(venueMoves()[date][v.id],{day:'numeric',month:'short'})}</span>`).join('')}</div>`}

/* ---------------- nav ---------------- */
function navItems(){const k=roleKind();
  if(k==='admin')return [['overview','Academy Dashboard'],['students','Players'],['team','Coaches'],['venues','Venues'],['planner','Assessment Planner'],['curriculum','Curriculum'],['mapping','Skill Mapping'],['settings','Settings']];
  if(k==='head')return [['overview','Academy Dashboard'],['students','Players'],['team','Coaches'],['venues','Venues'],['planner','Assessment Planner']];
  return [['students','My Players'],['dayplan','Day Plan'],['planner','Assessment Planner']]}
function renderNav(){
  const items=navItems();if(!items.some(i=>i[0]===ui.view))ui.view=items[0][0];
  const att=visible().filter(s=>ev(s).attention.length).length;
  document.getElementById('nav').innerHTML=`<div class="eyebrow">${roleKind()==='assistant'?'Coach':roleKind()==='head'?'Head coach':'Academy account'}</div>`+
   items.map(([id,l])=>`<button class="nav ${ui.view===id?'on':''}" data-act="view" data-v="${id}"><svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">${ICON[id]}</svg>${l}${id==='students'&&att?`<span class="pill danger num">${att}</span>`:''}</button>`).join('');
  document.getElementById('clock').innerHTML=ic('cal',15)+'<span>Today · '+fmt(state.today,{weekday:'short',day:'numeric',month:'short',year:'numeric'})+'</span>';
}

/* ---------------- views ---------------- */
/* ---------------- Phase 3: progression, badge pace, branches and coaches ---------------- */
const BADGE_TARGET_PER_MONTH=2,PROGRESSION_MONTHS=3;
/* Explanations live behind a small (i) instead of sentences on the page. */
const tip=text=>`<span class="info-tip" tabindex="0" role="note" aria-label="${portalEscape(text)}" data-tip="${portalEscape(text)}">i</span>`;
function recentMonths(n=4){const out=[];let [y,m]=state.today.split('-').map(Number);for(let i=0;i<n;i++){out.unshift(y+'-'+String(m).padStart(2,'0'));m--;if(!m){m=12;y--}}return out}
const skillAwards=(students,month)=>students.reduce((a,s)=>a+ev(s).timeline.filter(t=>t.kind==='skill'&&monthKey(t.date)===month).length,0);
/* PSB target: two skill badges a month. First 30 days are warm-ups and students with all 16 are not judged. */
function badgePace(st){const e=ev(st),days=(D(state.today)-D(st.joined))/864e5,from=addDays(state.today,-30),n=e.timeline.filter(t=>t.kind==='skill'&&t.date>from&&t.date<=state.today).length;
  return {n,complete:e.working<0,settling:days<30,behind:e.working>=0&&days>=30&&n<BADGE_TARGET_PER_MONTH}}
function monthChange(st){const [prev,cur]=recentMonths(2),a=skillAwards([st],cur),b=skillAwards([st],prev);return {cur:a,prev:b,diff:a-b,prevLabel:fmt(prev+'-01',{month:'short'})}}
const studentMetaHTML=s=>`<span class="attn-meta">${ic('pin',11)}${portalEscape(VE[s.venue]?.name||'')}<span aria-hidden="true">·</span>${ic('whistle',11)}${portalEscape(CO[s.coachId]?.name||'')}</span>`;
const coachFace=c=>validPhoto(c?.photo)?`<img class="face-photo" src="${c.photo}" alt="" decoding="async">`:initials(c?.name||'');
function samePeriodPrev(){const prevMk=recentMonths(2)[0],day=D(state.today).getUTCDate(),last=prevMk+'-'+String(day).padStart(2,'0');return {prevMk,last,label:'1–'+day+' '+fmt(prevMk+'-01',{month:'short'})}}
function countUpTo(list,kind,mk,last){return list.reduce((a,s)=>a+ev(s).timeline.filter(t=>t.kind===kind&&monthKey(t.date)===mk&&t.date<=last).length,0)}
function trendHTML(diff,label){return `<span class="trend ${diff>0?'up':diff<0?'down':'flat'}">${diff>0?'▲ +':diff<0?'▼ ':'■ '}${diff} vs ${label}</span>`}

function levelUpChartHTML(list){
 const months=recentMonths(PROGRESSION_MONTHS),rows=months.map(m=>{const by=LEVELS.map(L=>list.filter(s=>monthKey(ev(s).lv[L.id]||'')===m).length);return {m,by,total:by.reduce((a,b)=>a+b,0)}}),max=Math.max(4,...rows.map(r=>r.total)),cur=rows.at(-1),prev=rows.at(-2);
 return `<section class="card overview-levelups"><div class="ch"><div class="grow"><h2>Level-ups Each Month ${tip('Students who earned a level badge each month. Select a month to see who.')}</h2></div>${(pp=>trendHTML(cur.total-list.filter(s=>{const d=ev(s).lv;return LEVELS.some(L=>d[L.id]&&monthKey(d[L.id])===pp.prevMk&&d[L.id]<=pp.last)}).reduce((a,s)=>a+LEVELS.filter(L=>{const d=ev(s).lv[L.id];return d&&monthKey(d)===pp.prevMk&&d<=pp.last}).length,0),pp.label))(samePeriodPrev())}</div>
  <div class="levelup-chart">${rows.map(r=>`<button class="levelup-col" data-act="insight" data-kind="level" data-month="${r.m}" aria-label="${fmt(r.m+'-01',{month:'long'})}: ${r.total} level-ups"><span class="levelup-total num">${r.total}</span><span class="levelup-stack" style="height:${Math.max(4,r.total/max*120)}px">${r.by.map((n,i)=>n?`<i style="flex:${n};background:var(--t-${i===3?'ace':STAGES[i+1].id})" title="${n} × ${i===3?'All 16':LEVELS[i].award} badge"></i>`:'').join('')}</span><small>${fmt(r.m+'-01',{month:'short'})}${r.m===monthKey(state.today)?' (so far)':''}</small></button>`).join('')}</div>
  <div class="legend">${LEVELS.map((L,i)=>`<span><i style="background:var(--t-${i===3?'ace':STAGES[i+1].id})"></i>${i===3?'All 16':L.award}</span>`).join('')}</div></section>`}

function paceCardHTML(list){
 const rows=list.map(s=>({s,p:badgePace(s)})),judged=rows.filter(r=>!r.p.complete&&!r.p.settling),behind=judged.filter(r=>r.p.behind).sort((a,b)=>a.p.n-b.p.n||a.s.name.localeCompare(b.s.name)),on=judged.length-behind.length;
 return `<section class="card overview-pace"><div class="ch"><div class="grow"><div class="section-kicker">Target ${BADGE_TARGET_PER_MONTH} / month</div><h2>Badge Pace ${tip('Skill badges in the last 30 days against PSB’s target of '+BADGE_TARGET_PER_MONTH+' a month. Students in their first 30 days or with all 16 badges are not judged.')}</h2></div></div>
  <div class="pace-split"><div><b class="num">${on}</b><small>on pace</small></div><div class="behind"><b class="num">${behind.length}</b><small>below target</small></div><div><b class="num">${rows.length-judged.length}</b><small>not judged</small></div></div>
  <div class="pace-bar" role="img" aria-label="${on} on pace, ${behind.length} behind pace"><span class="on" style="flex:${on||.0001}"></span><span class="off" style="flex:${behind.length||.0001}"></span></div>
  ${behind.length?`<div class="face-strip">${behind.slice(0,12).map(({s,p})=>`<button class="face-chip" data-act="prof" data-id="${s.id}" title="${portalEscape(s.name)} · ${p.n} in 30 days" aria-label="${portalEscape(s.name)}, ${p.n} badges in 30 days"><span class="av">${face(s)}</span><b class="num">${p.n}</b></button>`).join('')}${behind.length>12?`<span class="face-more">+${behind.length-12}</span>`:''}</div><button class="text-action pace-all" data-act="overviewPlayers" data-f="pace">See all ${behind.length} <span aria-hidden="true">↗</span></button>`:'<p class="overview-clear">Every judged student is on pace.</p>'}
  </section>`}

function attentionVenueHTML(att){const counts=VENUES.map(v=>({v,n:att.filter(s=>s.venue===v.id).length})).filter(x=>x.n).sort((a,b)=>b.n-a.n);
 return counts.length?`<div class="attention-venues" aria-label="Needs attention by venue">${counts.map(({v,n},i)=>`<button class="attention-venue ${i===0&&n>1?'top':''}" data-act="overviewPlayers" data-f="attention" data-venue="${v.id}">${ic('pin',11)}${portalEscape(v.name)} <b class="num">${n}</b><span class="go-arrow" aria-hidden="true">↗</span></button>`).join('')}</div>`:''}

function badgeStatusHTML(all){
 const v=ui.statusVenue&&VE[ui.statusVenue]?ui.statusVenue:'all',list=v==='all'?all:all.filter(s=>s.venue===v),evs=list.map(ev),venues=VENUES.filter(x=>all.some(s=>s.venue===x.id)),dv=v==='all'?'':v;
 return `<section class="card overview-badge-status"><div class="ch"><div class="grow"><h2>Current Badge Status</h2></div>${venues.length>1?`<label class="sel status-venue">${ic('pin',13)}<select id="statusVenue" aria-label="Venue for badge status"><option value="all">All venues</option>${venues.map(x=>`<option value="${x.id}" ${v===x.id?'selected':''}>${portalEscape(x.name)}</option>`).join('')}</select></label>`:''}<span class="status-context">Current recorded status · ${list.length} students${v==='all'?'':' · '+portalEscape(VE[v].name)}</span></div><div class="badge-status-matrix">${LEVELS.map(L=>`<section class="badge-status-collection" style="--c:var(--t-${L.id})"><header><b>${L.name}</b><span>${skillsOf(L.id).length} skills</span></header>${skillsOf(L.id).map(sk=>{const n=evs.filter(e=>e.sk[sk.id].earned).length,p=list.length?Math.round(n/list.length*100):0;return `<div class="badge-status-cell" data-status-badge="${sk.id}" title="${n} of ${list.length} students"><div class="badge-status-label"><button class="hbar-name" data-act="insight" data-kind="badge" data-s="${sk.id}" data-venue="${dv}">${portalEscape(sk.name)}</button><b class="num">${p}%</b></div><button class="track hbar-track" data-act="insight" data-kind="badge" data-s="${sk.id}" data-venue="${dv}" aria-label="${portalEscape(sk.name)}: ${n} of ${list.length} players"><span style="width:${p}%;background:var(--c)"></span></button></div>`}).join('')||'<p class="muted">No skill sets in this collection.</p>'}</section>`).join('')}</div></section>`}

/* Coach profile: assessment-platform data only (no attendance or payroll). Badges count for the coach currently assigned to each student. */
const coachStudents=c=>c.role==='head'?state.students:state.students.filter(s=>s.coachId===c.id);
function tenureText(from){const months=Math.max(0,Math.round((D(state.today)-D(from))/(864e5*30.4))),y=Math.floor(months/12),m=months%12;return y?`${y} yr${m?' '+m+' mo':''}`:`${m} mo`}
function coachProfileHTML(){
 const c=CO[ui.coachProf],kids=coachStudents(c),months=recentMonths(PROGRESSION_MONTHS),per=months.map(m=>skillAwards(kids,m)),max=Math.max(4,...per),total=kids.reduce((a,s)=>a+ev(s).timeline.filter(t=>t.kind==='skill').length,0),levelUps=kids.reduce((a,s)=>a+ev(s).timeline.filter(t=>t.kind==='level').length,0),behind=kids.filter(s=>badgePace(s).behind),att=kids.filter(s=>ev(s).attention.length),batches=(state.batches||[]).filter(b=>b.coachId===c.id);
 const done=per.slice(0,-1),avg=kids.length&&done.length?done.reduce((a,b)=>a+b,0)/done.length/kids.length:0,canPhoto=roleKind()!=='assistant'||ui.role===c.id;
 const photo=canPhoto?`<label class="av profile-photo coach-photo" title="${validPhoto(c.photo)?'Change photo':'Add photo'}">${coachFace(c)}<span class="photo-edit" aria-hidden="true">${ic('plus',11)}</span><input type="file" accept="image/png,image/jpeg,image/webp" data-photo-coach="${c.id}" class="visually-hidden" aria-label="${validPhoto(c.photo)?'Change':'Add'} photo for ${portalEscape(c.name)}"></label>`:`<span class="av coach-photo">${coachFace(c)}</span>`;
 return `<div class="dialog coach-profile" role="dialog" aria-modal="true" aria-labelledby="coach-profile-title"><div class="dh">${photo}<div class="grow"><div class="eyebrow">${portalEscape(c.title)}</div><h2 id="coach-profile-title">${portalEscape(c.name)}</h2><p class="muted">${c.joined?`Joined ${fmt(c.joined,{month:'short',year:'numeric'})} · ${tenureText(c.joined)} with the academy`:'Joining date not recorded'}</p><div class="vchips">${c.venues.map(v=>`<span class="pill">${ic('pin',11)}${portalEscape(VE[v]?.name||'')}</span>`).join('')}</div></div><button class="x" data-act="closeCoach" aria-label="Close coach profile">${ic('close')}</button></div>
 <div class="db"><div class="coach-stats"><div><b class="num">${kids.length}</b><small>${c.role==='head'?'players overseen':'players'}</small></div><div><b class="num">${total}</b><small>skill badges earned</small></div><div><b class="num">${levelUps}</b><small>level-ups</small></div><div class="${avg<BADGE_TARGET_PER_MONTH?'below':''}"><b class="num">${avg.toFixed(1)}</b><small>badges per player a month · target ${BADGE_TARGET_PER_MONTH}</small></div></div>
  <section class="coach-months"><h3>Badges by month ${tip('Skill badges earned by '+(c.role==='head'?'all':'their')+' players. Credited to the coach currently assigned to each player.')}</h3><div class="coach-month-bars">${months.map((m,i)=>`<button class="coach-month" data-act="insight" data-kind="skill" ${c.role==='head'?'':`data-coach="${c.id}"`} data-month="${m}" aria-label="${fmt(m+'-01',{month:'long'})}: ${per[i]} badges"><span class="num">${per[i]}</span><i style="height:${Math.max(3,per[i]/max*90)}px"></i><small>${fmt(m+'-01',{month:'short'})}${i===months.length-1?' (so far)':''}</small></button>`).join('')}</div></section>
  <div class="coach-flags"><button class="coach-flag ${behind.length?'warn':''}" data-act="coachPlayers" data-id="${c.id}" data-f="pace"><b class="num">${behind.length}</b><span>behind badge pace</span></button><button class="coach-flag ${att.length?'danger':''}" data-act="coachPlayers" data-id="${c.id}" data-f="attention"><b class="num">${att.length}</b><span>need attention</span></button></div>
  ${batches.length?`<section><h3>Training batches</h3><div class="list">${batches.map(b=>`<div class="li"><div class="grow"><b>${portalEscape(b.name)}</b><small>${portalEscape(batchTiming(b))}</small></div><span class="pill">${state.students.filter(s=>s.batchId===b.id).length} players</span></div>`).join('')}</div></section>`:''}
  </div>
  <footer class="dialog-footer"><button class="btn" data-act="coachPlayers" data-id="${c.id}" data-f="all">View players</button><button class="btn primary" data-act="closeCoach">Close</button></footer></div>`}

/* ---------------- Phase 4: badge board and report card ---------------- */
function trophyShelfHTML(st,e){return `<div class="pboard trophy-shelf">${LEVELS.map((L,i)=>{const got=skillsOf(L.id).filter(s=>e.sk[s.id].earned).length;return `<div class="pcol ${got===4?'complete':''}" style="--c:var(--t-${L.id})">
  <div class="pch"><span class="shelf-level"><span class="lvl ${L.id}"><i></i>${L.name}</span></span><span class="num ${got===4?'done':''}">${got===4?ic('check',12):''}${got}/4</span></div>
  <div class="shelf-row">${skillsOf(L.id).map(s=>`<button class="pbd ${e.sk[s.id].earned?'earned':'locked'} ${s.id===ui.prof.sel?'on':''}" data-act="selSkill" data-s="${s.id}">${badgeSVG(s,e)}<span>${portalEscape(s.name)}</span></button>`).join('')}</div>
  <div class="shelf-plank" aria-hidden="true"></div>${got===4?`<div class="shelf-award">${i===3?'All 16 complete':L.award+' badge earned'}</div>`:''}</div>`}).join('')}</div>`}

function reportCardHTML(st,e,n){
 const since=addDays(state.today,-91),term=e.timeline.filter(t=>t.date>since),skills=term.filter(t=>t.kind==='skill'),levels=term.filter(t=>t.kind==='level'),t=timeAtLevel(st),p=badgePace(st),coach=CO[st.coachId];
 return `<div class="report-wrap"><div class="report-actions"><span class="pill info">Preview</span><span class="grow"></span><button class="btn primary sm" data-act="printReport">${ic('share',13)}Print / save PDF</button></div>
 <article class="report-card" aria-label="Report card for ${portalEscape(st.name)}"><header class="report-head"><img src="assets/psb-logo.png" alt="Padukone School of Badminton" class="report-logo"><div class="grow"><div class="eyebrow">Term report · ${fmt(since,{month:'short',year:'numeric'})} – ${fmt(state.today,{month:'short',year:'numeric'})}</div><h2>${portalEscape(st.name)}</h2><p>Age ${st.age} · ${portalEscape(VE[st.venue]?.name||'')} · Coach ${portalEscape(coach?.name||'')}</p></div><span class="report-photo av">${face(st)}</span></header>
  <section class="report-hero"><div class="report-emblem">${emblem(stageOf(e.level),true)}</div><div><div class="eyebrow">Current level</div><b class="report-level">${stageOf(e.level).name}</b><p>${e.earnedCount} of 16 skill badges${e.working>=0?` · ${t.label} at this level`:''}</p></div><div class="report-kpis"><div><b class="num">${skills.length}</b><small>badges this term</small></div><div><b class="num">${levels.length}</b><small>level-ups</small></div><div><b class="num">${p.complete?'—':p.n}</b><small>badges in 30 days</small></div></div></section>
  <section><h3>Badges earned this term</h3>${skills.length?`<div class="report-badges">${skills.map(x=>`<div class="report-badge">${badgeSVG(SK[x.id],e)}<b>${portalEscape(SK[x.id].name)}</b><small>${fmt(x.date,{day:'numeric',month:'short'})}</small></div>`).join('')}</div>`:'<p class="muted">No new badges this term yet.</p>'}</section>
  <section><h3>Progress through the pathway</h3><div class="report-progress">${LEVELS.map(L=>{const got=skillsOf(L.id).filter(s=>e.sk[s.id].earned).length;return `<div style="--c:var(--t-${L.id})"><span>${L.name}</span><div class="prog"><div style="width:${got/4*100}%"></div></div><b class="num">${got}/4</b></div>`}).join('')}</div></section>
  <section class="report-foot"><div><h3>Next assessment</h3><p>${n?fmt(n.date,{weekday:'long',day:'numeric',month:'long'})+' · '+n.level.name+' collection':'All 16 skills complete'}</p></div><div class="grow"><h3><label for="reportNote">Coach’s note</label></h3><textarea id="reportNote" data-report-note="${st.id}" rows="3" maxlength="400" placeholder="A short note for the family">${portalEscape(st.reportNote||'')}</textarea></div></section>
 </article></div>`}

/* ---------------- Phase 5 mock-ups: themes, notifications and the PSB agent ---------------- */
const THEMES={classic:{name:'Classic PSB',names:null},space:{name:'Space explorer',names:['Launch','Orbit','Galaxy','Supernova','Universe']},jungle:{name:'Jungle quest',names:['Seedling','Explorer','Ranger','Jungle king','Legend']},ocean:{name:'Ocean voyage',names:['Splash','Diver','Captain','Admiral','Ocean legend']}};
function themeName(st,stage){const th=THEMES[st.theme]||THEMES.classic;return th.names?th.names[STAGES.indexOf(stage)]||stage.name:stage.name}

function alertsFor(){const out=[],list=visible();
 for(const d of Object.keys(state.plans).filter(d=>d<=state.today&&d>=addDays(state.today,-14)).sort()){const L=levelForDate(d);if(!L)continue;for(const v of VENUES){const r=plannerRoster(d).filter(s=>s.venue===v.id),pending=r.filter(s=>!plannerCompleted(s,d));if(!pending.length)continue;const who=[...new Set(pending.map(s=>CO[s.coachId]?.name.split(' ')[0]))].join(', ');out.push({tone:'danger',title:`${v.name}: ${r.length-pending.length} of ${r.length} recorded`,text:`${L.name}, ${fmt(d)} · ${who} pending`,act:'plan',d})}}
 const next=assessmentDays(state.today,1)[0];if(next){const r=plannerRoster(next),on=venuesOnDate(next);out.push({tone:r.length?'info':'warn',title:`Next: ${levelForDate(next).name} assessment, ${fmt(next)}`,text:(r.length?`${r.length} students assigned`:'No students assigned yet')+(on.length<VENUES.length?' · '+on.map(v=>v.name).join(', ')+' only':''),act:'plan',d:next})}
 for(const [from,moves] of Object.entries(venueMoves()))for(const [v,to] of Object.entries(moves))if(to>=state.today)out.push({tone:'info',title:`${VE[v].name} moved`,text:`${baseLevelForDate(from)?.name||''} assessment ${fmt(from)} → ${fmt(to)}`,act:'plan',d:to});
 const att=list.filter(s=>ev(s).attention.length).length;if(att)out.push({tone:'danger',title:`${att} ${att===1?'student needs':'students need'} attention`,text:'Failed the same skill twice in a row',act:'overviewPlayers',f:'attention'});
 const slow=list.filter(s=>badgePace(s).behind).length;if(slow)out.push({tone:'warn',title:`${slow} behind badge pace`,text:`Fewer than ${BADGE_TARGET_PER_MONTH} badges in 30 days`,act:'overviewPlayers',f:'pace'});
 const nob=list.filter(s=>!batchForStudent(s)).length;if(nob)out.push({tone:'warn',title:`${nob} without a training batch`,text:'Assign a batch before booking assessments',act:'overviewPlayers',f:'all'});
 return out}
const notifSeen=new Set();const notifKey=x=>x.title+'|'+x.text;
const notifCta=x=>x.act==='plan'?'Plan':x.f==='attention'?'View':x.f==='pace'?'View':'Open';
function renderNotif(){const btn=document.getElementById('notifBtn'),menu=document.getElementById('notifMenu');if(!btn?.querySelector||!menu)return;const items=alertsFor(),urgent=items.filter(x=>x.tone!=='info'&&!notifSeen.has(notifKey(x))).length;
 btn.querySelector('.notif-count').textContent=urgent||'';btn.querySelector('.notif-count').hidden=!urgent;btn.setAttribute('aria-label',`Alerts${urgent?', '+urgent+' need action':''}`);
 menu.innerHTML=`<div class="notif-head"><b>Alerts</b>${urgent?'<button class="text-action" data-act="notifReadAll">Mark all read</button>':'<span class="pill info">Preview</span>'}</div>${items.length?items.map(x=>`<button class="notif-item ${x.tone} ${notifSeen.has(notifKey(x))?'seen':''}" data-act="${x.act}" data-notif="${portalEscape(notifKey(x))}" ${x.d?`data-d="${x.d}"`:''} ${x.f?`data-f="${x.f}"`:''} role="menuitem"><span class="notif-dot" aria-hidden="true"></span><span class="grow"><b>${portalEscape(x.title)}</b><small>${portalEscape(x.text)}</small></span><span class="notif-go">${notifCta(x)} ›</span></button>`).join(''):'<p class="muted notif-empty">Nothing needs attention.</p>'}`}
function setNotif(open){const m=document.getElementById('notifMenu');if(!m)return;m.hidden=!open;document.getElementById('notifBtn').setAttribute('aria-expanded',String(open))}

/* PSB agent: a rule-based preview of the conversational interface. It answers a few questions and hands over to the full screens. */
const agentKey='visist-psb-agent-start';
let agent={open:false,log:[],pending:null,follow:null};
function agentSuggestions(){const k=roleKind(),next=assessmentDays(state.today,1)[0],L=next?levelForDate(next):LEVELS[0],ctx=[];
 const p=ui.prof&&S(ui.prof.id);if(p)ctx.push(`How is ${p.name.split(' ')[0]} doing?`);
 if(ui.view==='planner'&&ui.planDay&&levelForDate(ui.planDay))ctx.push(`Who is ready for ${levelForDate(ui.planDay).name}?`);
 if(k==='assistant')ctx.push('What should I teach today?');else ctx.push('How is each venue doing?');
 return [...new Set([...ctx,'Who needs attention?',`Who is ready for ${L.name}?`,'Who is behind badge pace?','Who earned badges this month?','When is the next assessment?'])].slice(0,5)}
function agentFindStudents(t){const list=visible(),full=list.filter(s=>t.includes(s.name.toLowerCase()));if(full.length)return full;
 return list.filter(s=>new RegExp('\\b'+s.name.split(' ')[0].toLowerCase().replace(/[^a-z]/g,'')+'\\b').test(t))}
function agentFollowups(kind,x){const first=coachList()[0]?.name.split(' ')[0];
 const m={attention:['Who is behind badge pace?','How is each venue doing?'],pace:['Who needs attention?','Who earned badges this month?'],ready:['When is the next assessment?','Who needs attention?'],
  student:['Who needs attention?','When is the next assessment?'],venue:['Who needs attention?',roleKind()==='assistant'?'What should I teach today?':`How is ${first} doing?`],coach:['How is each venue doing?','Who is behind badge pace?'],
  teach:['Who needs attention?','Who is behind badge pace?'],earned:['Who is behind badge pace?','Who needs attention?'],schedule:[`Who is ready for ${levelForDate(assessmentDays(state.today,1)[0])?.name||'Spark'}?`,'Who needs attention?']};
 return (m[kind]||agentSuggestions()).filter(q=>roleKind()!=='assistant'||!/each venue|How is \w+ doing/.test(q)||/teach/.test(q)).slice(0,3)}
function agentFacts(list){const mk=monthKey(state.today);return `<div class="agent-facts"><span title="Players">${ic('user',12)}<b class="num">${list.length}</b></span><span title="Skill badges this month">${ic('check',12)}<b class="num">${skillAwards(list,mk)}</b> in ${fmt(state.today,{month:'short'})}</span><span class="${list.some(s=>ev(s).attention.length)?'bad':''}" title="Need attention">${ic('alert',12)}<b class="num">${list.filter(s=>ev(s).attention.length).length}</b></span><span title="Behind badge pace">${ic('clock',12)}<b class="num">${list.filter(s=>badgePace(s).behind).length}</b></span></div>`}
function agentStudentCard(s){const e=ev(s),n=nextAssessment(s),p=badgePace(s),canBook=n&&!n.booked&&batchForStudent(s)&&assessmentEligibility(s,n.level.id).eligible;
 return `<div class="agent-card"><button class="agent-person" data-act="prof" data-id="${s.id}"><span class="av">${face(s)}</span><span class="grow"><b>${portalEscape(s.name)}</b><small>${portalEscape(VE[s.venue].name)} · ${portalEscape(CO[s.coachId].name.split(' ')[0])}</small></span>${lvlChip(e.level)}</button>
  <div class="agent-facts"><span><b class="num">${e.earnedCount}/16</b>&nbsp;badges</span><span>${n?`${ic('cal',12)}${portalEscape(n.level.name)} · ${fmt(n.date,{day:'numeric',month:'short'})}${n.booked?' ✓':''}`:'All 16 earned'}</span>${e.attention.length?`<span class="bad">${ic('alert',12)}${portalEscape(e.attention.map(a=>a.name).join(', '))}</span>`:''}${p.behind?`<span class="warn">${ic('clock',12)}${p.n} in 30 days</span>`:''}</div>
  <div class="agent-actions">${canBook?`<button class="btn primary sm" data-act="book" data-id="${s.id}" data-d="${n.date}">Add to ${portalEscape(n.level.name)} day</button>`:''}<button class="btn sm" data-act="prof" data-id="${s.id}">Open profile</button></div></div>`}
function agentParse(q){const t=q.toLowerCase(),level=LEVELS.find(L=>t.includes(L.id)),venue=VENUES.find(v=>t.includes(v.name.toLowerCase())),coach=coachList().find(c=>t.includes(c.name.split(' ')[0].toLowerCase())),students=agentFindStudents(t);
 if(/attention|struggl|stuck|failing|fail/.test(t))return {kind:'attention',venue,coach};
 if(/pace|behind|slow/.test(t))return {kind:'pace',venue,coach};
 if(level&&/ready|eligible|due|who can|assess|add/.test(t)&&!students.length)return {kind:'ready',level,venue,coach};
 if(/teach|drill|practi|session|day plan/.test(t))return {kind:'teach'};
 if(/earned|new badge|this month|got badge/.test(t))return {kind:'earned',venue,coach};
 if(coach&&!students.length&&/how|doing|summary|group|players/.test(t))return {kind:'coach',coach};
 if(students.length)return {kind:'student',students};
 if(/next|upcoming|schedule|when/.test(t))return {kind:'schedule',venue};
 if((venue||/venues|each venue|branch|centre/.test(t))&&/how|doing|summary|compare|overview|venue/.test(t))return {kind:'venue',venue};
 return {kind:'unknown',venue,level}}
function agentPeople(list,why){return `<div class="agent-people">${list.slice(0,8).map(s=>`<button class="agent-person" data-act="prof" data-id="${s.id}"><span class="av">${face(s)}</span><span class="grow"><b>${portalEscape(s.name)}</b><small>${portalEscape(why(s))}</small></span></button>`).join('')}${list.length>8?`<small class="muted">and ${list.length-8} more</small>`:''}</div>`}
function agentAnswer(q){
 const x=agentParse(q),scope=s=>(!x.venue||s.venue===x.venue.id)&&(!x.coach||s.coachId===x.coach.id),where=(x.venue?' in '+x.venue.name:'')+(x.coach?' with '+x.coach.name:'');agent.pending=null;
 if(x.kind==='attention'){const list=visible().filter(s=>scope(s)&&ev(s).attention.length);return list.length?`<p><b>${list.length}</b> ${list.length===1?'student needs':'students need'} attention${portalEscape(where)}.</p>${agentPeople(list,s=>ev(s).attention.map(a=>a.name+' ×'+ev(s).sk[a.id].streak).join(', '))}<button class="btn sm" data-act="agentOpen" data-v="students" data-f="attention" data-venue="${x.venue?.id||''}">Open in Players</button>`:`<p>Nobody needs attention${portalEscape(where)} right now.</p>`}
 if(x.kind==='pace'){const list=visible().filter(s=>scope(s)&&badgePace(s).behind);return list.length?`<p><b>${list.length}</b> behind PSB’s ${BADGE_TARGET_PER_MONTH}-badges-a-month pace${portalEscape(where)}.</p>${agentPeople(list,s=>badgePace(s).n+' badges in 30 days')}<button class="btn sm" data-act="agentOpen" data-v="students" data-f="pace" data-venue="${x.venue?.id||''}">Open in Players</button>`:`<p>Everyone${portalEscape(where)} is on pace.</p>`}
 if(x.kind==='ready'){const L=x.level,date=assessmentDays(state.today,12).find(d=>levelForDate(d)?.id===L.id&&(!x.venue||levelForDate(d,x.venue.id)));if(!date)return `<p>I couldn’t find an upcoming ${L.name} assessment${portalEscape(where)}.</p>`;
  const booked=new Set(state.plans[date]||[]),list=visible().filter(s=>scope(s)&&!booked.has(s.id)&&levelForDate(date,s.venue)&&batchForStudent(s)&&assessmentEligibility(s,L.id).eligible&&assessmentEligibility(s,L.id).kind!=='plus-one');
  if(!list.length)return `<p>Everyone ready for ${L.name}${portalEscape(where)} is already on ${fmt(date)}.</p><button class="btn sm" data-act="plan" data-d="${date}">Open planner</button>`;
  agent.pending={date,ids:list.map(s=>s.id)};
  return `<p><b>${list.length}</b> ${list.length===1?'student is':'students are'} due for the ${L.name} collection${portalEscape(where)}. Next ${L.name} day: <b>${fmt(date)}</b>.</p>${agentPeople(list,s=>stageOf(ev(s).level).name+' · '+(n=>n+(n===1?' skill':' skills')+' to clear')(skillsOf(L.id).filter(k=>!ev(s).sk[k.id].earned).length))}<div class="agent-actions"><button class="btn primary sm" data-act="agentAddAll">Add all ${list.length} to ${fmt(date)}</button><button class="btn sm" data-act="plan" data-d="${date}">Open planner</button></div>`}
 if(x.kind==='student'){const list=x.students.slice(0,3);return `${list.map(agentStudentCard).join('')}${x.students.length>3?`<small class="muted">and ${x.students.length-3} more with that name</small>`:''}`}
 if(x.kind==='coach'){const kids=visible().filter(s=>s.coachId===x.coach.id),att=kids.filter(s=>ev(s).attention.length);return `<p><b>${portalEscape(x.coach.name)}</b> · ${portalEscape(x.coach.venues.map(v=>VE[v].name).join(', '))}</p>${agentFacts(kids)}${att.length?agentPeople(att.slice(0,3),s=>ev(s).attention.map(a=>a.name).join(', ')):''}<div class="agent-actions"><button class="btn sm" data-act="coachPlayers" data-id="${x.coach.id}">Open their players</button>${roleKind()==='assistant'?'':`<button class="btn sm" data-act="coachProf" data-id="${x.coach.id}">Coach profile</button>`}</div>`}
 if(x.kind==='venue'){const vs=(x.venue?[x.venue]:VENUES).filter(v=>visible().some(s=>s.venue===v.id));return `<div class="agent-venues">${vs.map(v=>{const kids=visible().filter(s=>s.venue===v.id);return `<button class="agent-venue" data-act="venueGo" data-v="${v.id}"><b>${ic('pin',12)}${portalEscape(v.name)}</b>${agentFacts(kids)}</button>`}).join('')}</div>`}
 if(x.kind==='teach'){if(roleKind()!=='assistant')return `<p>Day plans belong to each coach. Open one:</p><div class="agent-actions">${coachList().map(c=>`<button class="btn sm" data-act="asRole" data-id="${c.id}">${portalEscape(c.name.split(' ')[0])}’s day plan</button>`).join('')}</div>`;
  const b=visibleBatches().find(b=>b.id===ui.dayBatch)||visibleBatches()[0];if(!b)return '<p>No training batch is assigned to you yet.</p>';const {groups}=dayBadgeGroups(visible().filter(s=>batchForStudent(s)?.id===b.id&&!ui.absent.has(s.id)));
  return `<p><b>${portalEscape(b.name)}</b> · ${portalEscape(batchTiming(b))}</p><div class="agent-people">${groups.map((g,i)=>`<div class="agent-person static"><span class="agent-group-no num">${i+1}</span><span class="grow"><b>${portalEscape(g.kind==='guided-rotation'?'Guided practice rotation':g.kind==='continued-practice'?'Continued practice':g.badge?.name||'Skill practice')}</b><small>${g.kids.map(s=>portalEscape(s.name.split(' ')[0])).join(', ')}</small></span></div>`).join('')}</div><button class="btn sm" data-act="agentOpen" data-v="dayplan">Open day plan</button>`}
 if(x.kind==='earned'){const mk=monthKey(state.today),list=visible().filter(s=>scope(s)).map(s=>({s,n:skillAwards([s],mk)})).filter(r=>r.n).sort((a,b)=>b.n-a.n);return list.length?`<p><b>${list.length}</b> ${list.length===1?'player':'players'} earned skill badges in ${fmt(state.today,{month:'long'})}${portalEscape(where)}.</p>${agentPeople(list.map(r=>r.s),s=>(n=>n+(n===1?' badge':' badges'))(list.find(r=>r.s===s).n))}`:`<p>No skill badges yet this month${portalEscape(where)}.</p>`}
 if(x.kind==='schedule'){const days=assessmentDays(state.today,12).filter(d=>!x.venue||levelForDate(d,x.venue.id)).slice(0,3);return `<p>Upcoming assessments${portalEscape(where)}:</p><div class="agent-people">${days.map(d=>`<button class="agent-person" data-act="plan" data-d="${d}"><span class="lvl ${levelForDate(d).id}"><i></i>${levelForDate(d).name}</span><span class="grow"><b>${fmt(d,{weekday:'long',day:'numeric',month:'short'})}</b><small>${plannerRoster(d).length} assigned${venuesOnDate(d).length<VENUES.length?' · '+portalEscape(venuesOnDate(d).map(v=>v.name).join(', '))+' only':''}</small></span></button>`).join('')}</div>`}
 return `<p>I can’t answer that yet. These screens should help:</p><div class="agent-actions"><button class="btn sm" data-act="agentOpen" data-v="students" data-f="all" data-venue="${x.venue?.id||''}">Players${x.venue?' · '+portalEscape(x.venue.name):''}</button><button class="btn sm" data-act="agentOpen" data-v="planner">Assessment Planner</button>${roleKind()==='assistant'?`<button class="btn sm" data-act="agentOpen" data-v="dayplan">Day Plan</button>`:`<button class="btn sm" data-act="agentOpen" data-v="overview">Academy Dashboard</button>`}</div>`}
function agentStartPref(){try{return sessionStorage.getItem(agentKey)==='1'}catch(_){return false}}
function renderAgent(){const el=document.getElementById('agent'),fab=document.getElementById('agentFab');if(!el)return;el.hidden=!agent.open;fab?.setAttribute('aria-expanded',String(agent.open));if(!agent.open)return;
 el.innerHTML=`<div class="agent-head"><span class="agent-mark" aria-hidden="true">${ic('chat',16)}</span><div class="grow"><b>Ask PSB</b><span class="tab-tag">Preview</span></div>${agent.log.length?`<button class="icon-btn" data-act="agentClear" aria-label="Start a new conversation" title="New conversation">${ic('plus',15)}</button>`:''}<button class="icon-btn" data-act="agentClose" aria-label="Close Ask PSB" title="Close">${ic('close',15)}</button></div>
 <div class="agent-log" id="agentLog">${agent.log.length?agent.log.map(m=>`<div class="agent-msg ${m.who}">${m.html}</div>`).join(''):`<div class="agent-msg bot"><p><b>${roleKind()==='admin'?'What would you like to know?':'Hi '+portalEscape(me().name.split(' ')[0])+', what would you like to know?'}</b></p><p class="muted">Ask about a player, coach, venue or assessment day.</p></div>`}</div>
 <div class="agent-suggest ${agent.log.length?'':'is-start'}">${(agent.log.length?agent.follow||agentSuggestions().slice(0,3):agentSuggestions()).map(s=>`<button class="picker-chip" data-act="agentAsk" data-q="${portalEscape(s)}">${portalEscape(s)}</button>`).join('')}</div>
 <form class="agent-form" id="agentForm"><input id="agentInput" type="text" placeholder="${portalEscape(agentSuggestions()[0])}" autocomplete="off" aria-label="Ask PSB"><button class="btn primary" type="submit" aria-label="Send">${ic('send',15)}</button></form>
 <label class="agent-pref"><input type="checkbox" id="agentStart" ${agentStartPref()?'checked':''}> Start with the assistant next time</label>`;
 const log=document.getElementById('agentLog');log.scrollTop=log.scrollHeight}
function agentAsk(q){q=String(q||'').trim().slice(0,200);if(!q)return;const html=agentAnswer(q);agent.follow=agentFollowups(agentParse(q).kind);agent.log.push({who:'me',html:`<p>${portalEscape(q)}</p>`},{who:'bot',html});renderAgent();document.getElementById('agentInput')?.focus()}
function setAgent(open){agent.open=open;renderAgent();if(open)document.getElementById('agentInput')?.focus();else document.getElementById('agentFab')?.focus()}

function vOverview(){
  const list=visible(),k=roleKind(),mk=monthKey(state.today);
  const evs=list.map(ev),dist=[-1,0,1,2,3].map(i=>evs.filter(e=>e.level===i).length);
  const monthSkill=evs.reduce((a,e)=>a+e.timeline.filter(t=>t.kind==='skill'&&monthKey(t.date)===mk).length,0);
  const monthLevel=evs.reduce((a,e)=>a+e.timeline.filter(t=>t.kind==='level'&&monthKey(t.date)===mk).length,0);
  const att=list.filter(s=>ev(s).attention.length);
  const months=['2026-09','2026-10','2026-11'].concat(mk>'2026-11'?[mk]:[]);
  const assist=coachList();
  const byVenue=ui.chartGroup==='venue',groupsOf=byVenue?VENUES.map(v=>({c:v,attr:`data-venue="${v.id}"`,label:v.name,kids:state.students.filter(s=>s.venue===v.id)})):assist.map(c=>({c,attr:`data-coach="${c.id}"`,label:c.name.split(' ')[0],kids:state.students.filter(s=>s.coachId===c.id)}));
  const per=groupsOf.map(g=>({...g,m:months.map(m=>skillAwards(g.kids,m)),n:g.kids.length}));
  const pp=samePeriodPrev(),prevLabel=pp.label,prevSkill=countUpTo(list,'skill',pp.prevMk,pp.last),prevLevel=countUpTo(list,'level',pp.prevMk,pp.last);
  const maxPer=Math.max(1,...per.flatMap(p=>p.m)),chartMax=Math.max(5,Math.ceil(maxPer/5)*5);
  const upcoming=assessmentDays(state.today,4),idx=[0,1,2,3].concat(dist[4]?[4]:[]),total=Math.max(1,list.length);
  const monthLabel=fmt(state.today,{month:'long'});
  return `<div class="wrap overview-workspace overview-refined">
   <div class="head overview-heading"><div class="grow"><h1>Academy Dashboard</h1></div></div>
   <section class="overview-kpis" aria-label="Academy summary">
    <button class="kpi-card kpi-players" data-act="overviewPlayers" data-f="all"><span class="kpi-head"><span class="kpi-ic">${ic('user',17)}</span><span class="kpi-title">Players</span><span class="go-arrow" aria-hidden="true">↗</span></span><b class="kpi-v num">${list.length}</b><span class="kpi-sub">Active players</span></button>
    <button class="kpi-card kpi-skill" data-act="insight" data-kind="skill"><span class="kpi-head"><span class="kpi-ic">${ic('check',17)}</span><span class="kpi-title">Skill Badges Earned</span><span class="go-arrow" aria-hidden="true">↗</span></span><b class="kpi-v num">${monthSkill}</b><span class="kpi-sub">In ${monthLabel}${trendHTML(monthSkill-prevSkill,prevLabel)}</span></button>
    <button class="kpi-card kpi-level" data-act="insight" data-kind="level"><span class="kpi-head"><span class="kpi-ic">${ic('up',17)}</span><span class="kpi-title">Level-ups</span><span class="go-arrow" aria-hidden="true">↗</span></span><b class="kpi-v num">${monthLevel}</b><span class="kpi-sub">In ${monthLabel}${trendHTML(monthLevel-prevLevel,prevLabel)}</span></button>
    <button class="kpi-card kpi-attn" data-act="overviewPlayers" data-f="attention"><span class="kpi-head"><span class="kpi-ic">${ic('alert',17)}</span><span class="kpi-title">Need Attention</span><span class="go-arrow" aria-hidden="true">↗</span></span><b class="kpi-v num">${att.length}</b><span class="kpi-sub">Coaching priority</span></button>
   </section>
   <section class="card overview-levels"><div class="ch"><h2 class="grow">Where Players Stand</h2><span class="muted num">${list.length} players</span></div>
    <div class="dstats" style="grid-template-columns:repeat(${idx.length},minmax(0,1fr))">${idx.map(i=>{const g=STAGES[i],p=Math.round(dist[i]/total*100);return `<button class="dcard ${dist[i]?'':'zero'}" data-act="overviewPlayers" data-f="${i-1}" style="--c:var(--t-${g.id})" aria-label="View ${dist[i]} ${g.name} players"><span class="level-art lvl-shape"><span class="lvl ${g.id} icon-only" style="${i===4?'--lc:var(--t-ace)':''}"><i ${i===4?'style="background:var(--t-ace)"':''}></i></span></span><span class="level-copy"><strong>${portalEscape(g.name)}</strong><small>${dist[i]} ${dist[i]===1?'student':'students'} · ${p}%</small></span><span class="go-arrow" aria-hidden="true">↗</span></button>`}).join('')}</div>
   </section>
   <div class="grid overview-command-grid">
    <section class="card overview-coach"><div class="ch"><div class="grow"><h2>Skill Badges Earned by ${byVenue?'Venue':'Coach'} ${tip('Monthly skill badges earned by the students '+(byVenue?'at each venue':'of each coach')+'. Select a bar to see the awards.')}</h2></div><div class="seg chart-group" role="group" aria-label="Compare by"><button class="${byVenue?'':'on'}" data-act="chartGroup" data-g="coach" aria-pressed="${!byVenue}">By coach</button><button class="${byVenue?'on':''}" data-act="chartGroup" data-g="venue" aria-pressed="${byVenue}">By venue</button></div></div><p class="chart-period">${fmt(months[0]+'-01',{month:'short',year:'numeric'})} – ${fmt(months.at(-1)+'-01',{month:'short',year:'numeric'})} · monthly awards</p>
     <div class="coach-plot"><div class="coach-yaxis num" aria-hidden="true"><span>${chartMax}</span><span>${chartMax/2}</span><span>0</span></div><div class="coach-plot-body"><div class="coach-guides" aria-hidden="true"><i></i><i></i><i></i></div><div class="cols">${per.map(p=>`<div class="grp"><div class="bars">${p.m.map((v,i)=>`<button class="bar" data-act="insight" data-kind="skill" ${p.attr} data-month="${months[i]}" aria-label="${portalEscape(p.c.name)}, ${fmt(months[i]+'-01',{month:'short'})}: ${v} skill badges" style="height:${Math.max(3,v/chartMax*112)}px;background:color-mix(in srgb,var(--brand) ${Math.round(100*(.4+.6*(i+1)/p.m.length))}%,#fff)" title="${fmt(months[i]+'-01',{month:'short'})}: ${v}"><span class="num">${v}</span></button>`).join('')}</div><small><b>${portalEscape(p.label)}</b><span>${p.n} students</span></small></div>`).join('')}</div></div></div>
     <div class="legend">${months.map((m,i)=>`<span><i style="background:color-mix(in srgb,var(--brand) ${Math.round(100*(.4+.6*(i+1)/months.length))}%,#fff)"></i>${fmt(m+'-01',{month:'short'})}</span>`).join('')}</div>
    </section>
    <section class="card overview-attention"><div class="ch"><div class="grow"><h2>Needs Attention ${tip('Failed the same skill at two or more assessments in a row.')}</h2></div><span class="attention-count num">${att.length}</span></div>${attentionVenueHTML(att)}${att.length?`<div class="attention-list">${att.slice(0,5).map(st=>{const e=ev(st);return `<button class="attention-student" data-act="prof" data-id="${st.id}"><span class="av">${face(st)}</span><span class="grow"><b>${portalEscape(st.name)}</b>${attnSkillsHTML(st,e)}${studentMetaHTML(st)}</span><span class="row-arrow" aria-hidden="true">›</span></button>`}).join('')}</div>${att.length>5?`<button class="text-action pace-all attn-all" data-act="overviewPlayers" data-f="attention">See all ${att.length} <span aria-hidden="true">↗</span></button>`:''}`:'<p class="overview-clear">No students need extra support right now.</p>'}</section>
    <section class="card overview-calendar"><div class="ch"><div class="grow"><h2>Next Assessment Days</h2></div></div><div class="list">${upcoming.map((d,i)=>{const L=levelForDate(d),n=plannerRoster(d).length;return `<div class="li ${i===0?'next-assessment':''}"><span class="assessment-date"><b>${D(d).getUTCDate()}</b><small>${fmt(d,{month:'short'})}</small></span><div class="grow"><span class="lvl ${L.id}"><i></i>${L.name}</span><small class="cal-count ${n?'':'is-zero'}" title="${n} assigned">${n?ic('user',11)+n+' assigned':'Not planned yet'}</small>${calendarVenueHTML(d)}</div><button class="btn sm" data-act="plan" data-d="${d}" aria-label="Plan ${L.name} assessment on ${fmt(d)}">Plan <span aria-hidden="true">↗</span></button></div>`}).join('')}</div></section>
   </div>
   <div class="grid overview-progress-grid">${levelUpChartHTML(list)}${paceCardHTML(list)}</div>
   ${badgeStatusHTML(list)}
  </div>`;
}

const pct=e=>Math.round(e.earnedCount/16*100);
const avRing=(s,e)=>`<div class="pav" style="--c:var(--t-${stageOf(e.level).id});--p:${pct(e)}"><span>${face(s)}</span></div>`;
function playerFlags(s,e){const u=unNotified(s).length;return `${e.attention.length?`<span class="flag danger" title="Needs attention: ${portalEscape(e.attention.map(x=>x.name).join(', '))}">${ic('alert',13)}</span>`:''}${false&&u?`<span class="flag info" title="${u} new ${u>1?'badges':'badge'} to share">${ic('share',13)}</span>`:''}${badgePace(s).behind?`<span class="flag pace" title="Behind pace: ${badgePace(s).n} ${badgePace(s).n===1?'badge':'badges'} in 30 days (target ${BADGE_TARGET_PER_MONTH})">${ic('alert',13)}</span>`:''}${timeAtLevel(s).long?`<span class="flag warn" title="${timeAtLevel(s).label} at ${stageOf(e.level).name}: longer than usual">${ic('clock',13)}</span>`:!s.attempts.length?`<span class="flag mute" title="Not assessed yet">${ic('clock',13)}</span>`:''}`}
function monthChangeHTML(s){const c=monthChange(s);if(!c.cur)return '';return `<span class="meta-chip month-change trend ${c.diff>0?'up':c.diff<0?'down':'flat'}" title="${c.cur} skill ${c.cur===1?'badge':'badges'} this month · ${c.prev} in ${c.prevLabel}">${c.diff>0?'▲':c.diff<0?'▼':'■'} ${c.cur}</span>`}
const shortSpan=d=>d<14?d+'d':d<60?Math.round(d/7)+'w':Math.round(d/30.4)+'mo';
function attnSkillsHTML(st,e){return `<span class="attn-skills">${e.attention.map(x=>`<span class="attn-skill" title="${portalEscape(x.name)}: failed ${e.sk[x.id].streak}× in a row">${badgeSVG(x,{sk:{[x.id]:{earned:1}},best:{}})}<b class="num">×${e.sk[x.id].streak}</b></span>`).join('')}</span>`}
function nextTxt(n){return n?`${fmt(n.date,{day:'numeric',month:'short'})} · ${n.level.name}${n.booked?' · booked':''}`:'All 16 earned'}
function coachCell(s,k){
  if(k==='head')return `<select data-coach="${s.id}" aria-label="Coach for ${portalEscape(s.name)}">${coachList().map(c=>`<option value="${c.id}" ${c.id===s.coachId?'selected':''}>${portalEscape(c.name)}</option>`).join('')}</select>`;
  const c=CO[s.coachId];return `<span class="coach-tag" title="Coach: ${portalEscape(c.name)}"><span class="av coach-mini">${coachFace(c)}</span><span class="cell-main">${portalEscape(c.name.split(' ')[0])}</span></span>`}
function playerRow(s,k,noCoach=k==='assistant'){const e=ev(s),n=nextAssessment(s),W=e.working>=0?LEVELS[e.working]:null,g=stageOf(e.level),nx=W?STAGES[W.idx+1]:g;
  const got=W?skillsOf(W.id).filter(x=>e.sk[x.id].earned).length:4;
  return `<div class="prow" data-act="prof" data-id="${s.id}" tabindex="0" role="button" aria-label="Open ${portalEscape(s.name)}">
   <div class="who" title="Age ${s.age} · ${portalEscape(VE[s.venue].name)}">${avRing(s,e)}<div style="min-width:0"><b>${portalEscape(s.name)}</b></div></div>
   ${noCoach?'':`<div class="c-coach" title="${portalEscape(batchCaption(batchForStudent(s))||CO[s.coachId].batch)}">${coachCell(s,k)}</div>`}
   <div class="c-prog" style="--c:var(--t-${nx.id})"><div class="prog-line">${lvlChip(e.level)}<div class="bar levels" title="${LEVELS.map(L=>L.name+' '+skillsOf(L.id).filter(x=>e.sk[x.id].earned).length+'/4').join(' · ')}">${LEVELS.map(L=>`<i style="--lc:var(--t-${L.id})"><u style="width:${skillsOf(L.id).filter(x=>e.sk[x.id].earned).length/4*100}%"></u></i>`).join('')}</div><b class="num">${e.earnedCount}<span class="subtle">/16</span></b></div>
    <span class="row-meta">${W?`<span class="meta-chip time-at-level ${timeAtLevel(s).long?'long':''}" title="${timeAtLevel(s).label} at ${g.name}${timeAtLevel(s).long?' · longer than usual':''}">${ic('clock',11)}${shortSpan(timeAtLevel(s).days)}</span>`:''}${monthChangeHTML(s)}</span></div>
   <div class="c-next" title="${n?portalEscape(n.level.name+' assessment'+(n.booked?' · booked':' · likely')):'All 16 earned'}">${n?`<span class="lvl ${n.level.id} icon-only"><i></i></span><span class="cell-main">${fmt(n.date,{day:'numeric',month:'short'})}</span>${n.booked?`<span class="booked-tick" aria-label="booked">${ic('check',12)}</span>`:''}`:'<span class="cell-main">—</span>'}</div>
   <div class="flags">${playerFlags(s,e)}</div></div>`}
function playerCard(s,k){const e=ev(s),n=nextAssessment(s),g=stageOf(e.level),W=e.working>=0?LEVELS[e.working]:null;
  const got=W?skillsOf(W.id).filter(x=>e.sk[x.id].earned).length:4,nx=W?STAGES[W.idx+1]:g;
  return `<article class="pc" style="--c:var(--t-${g.id});--cs:var(--t-${g.id}-soft)" data-act="prof" data-id="${s.id}" tabindex="0" role="button" aria-label="Open ${portalEscape(s.name)}">
   <div class="pc-top">${avRing(s,e)}<div class="grow"><b>${portalEscape(s.name)}</b><small>Age ${s.age} · ${VE[s.venue].name} · ${portalEscape(CO[s.coachId].name.split(' ')[0])}</small></div>${emblem(g,true)}</div>
   <div class="pc-stage"><span class="s">${g.name}</span><span class="num">${e.earnedCount}<i>/16</i></span></div>${W?`<div class="cell-sub time-at-level ${timeAtLevel(s).long?'long':''}">${ic('clock',11)}${timeAtLevel(s).label} at ${g.name}</div>`:''}
   <div style="--c:var(--t-${nx.id})"><div class="cell-sub" style="margin:0 0 4px">${W?`${got}/4 toward <b style="color:var(--fg)">${awardTxt(W)}</b>`:'All 16 skills done'}</div><div class="prog"><div style="width:${got/4*100}%"></div></div></div>
   <div class="pc-badges">${LEVELS.map(L=>`<div>${skillsOf(L.id).map(x=>badgeSVG(x,e)).join('')}</div>`).join('')}</div>
   <div class="pc-foot">${ic('cal',13)}<span>${n?`Next <b>${nextTxt(n)}</b>`:'<b>All 16 earned</b>'}</span><span class="grow"></span><span class="flags">${playerFlags(s,e)}</span></div></article>`}
function vStudents(){
  const k=roleKind(),all=visible();
  let list=all.filter(s=>s.name.toLowerCase().includes(ui.q.toLowerCase()));
  if(ui.venueF!=='all')list=list.filter(s=>s.venue===ui.venueF);
  if(k!=='assistant'&&ui.coachF!=='all')list=list.filter(s=>s.coachId===ui.coachF);
  const f=ui.filter;
  if(f==='attention')list=list.filter(s=>ev(s).attention.length);
  else if(f==='pace')list=list.filter(s=>badgePace(s).behind);
  else if(f==='share')list=list.filter(s=>unNotified(s).length);
  else if(f!=='all')list=list.filter(s=>ev(s).level===Number(f));
  const sorters={progress:(a,b)=>ev(b).earnedCount-ev(a).earnedCount||a.name.localeCompare(b.name),name:(a,b)=>a.name.localeCompare(b.name),coach:(a,b)=>CO[a.coachId].name.localeCompare(CO[b.coachId].name)||a.name.localeCompare(b.name),
    next:(a,b)=>(nextAssessment(a)?.date||'9')<(nextAssessment(b)?.date||'9')?-1:(nextAssessment(a)?.date||'9')>(nextAssessment(b)?.date||'9')?1:a.name.localeCompare(b.name)};
  list.sort(sorters[ui.sort]||sorters.progress);if(ui.sortRev)list.reverse();
  const share=all.filter(s=>unNotified(s).length),att=all.filter(s=>ev(s).attention.length),M=me();
  const myVenues=k==='assistant'?CO[ui.role].venues:VENUES.map(v=>v.id);
  const group=k==='assistant'&&ui.group==='coach'?'venue':ui.group,noCoach=k==='assistant'||(group==='coach'&&k!=='head');
  let groups;
  if(group==='venue')groups=VENUES.filter(v=>myVenues.includes(v.id)).map(v=>({key:v.id,title:v.name,sub:v.sub,icon:'pin',items:list.filter(s=>s.venue===v.id),
    meta:`${[...new Set(all.filter(s=>s.venue===v.id).map(s=>CO[s.coachId].name.split(' ')[0]))].join(', ')}`}));
  else if(group==='coach')groups=coachList().map(c=>({key:c.id,title:c.name,sub:c.batch,icon:'whistle',items:list.filter(s=>s.coachId===c.id),meta:c.venues.map(v=>VE[v].name).join(' · ')}));
  else groups=[{key:'all',title:null,items:list}];
  groups=groups.filter(g=>g.items.length);
  const pageSig=JSON.stringify([ui.role,ui.q,ui.venueF,ui.coachF,f,ui.sort,!!ui.sortRev,group]);
  if(ui.reveal){const i=groups.flatMap(g=>g.items).findIndex(s=>s.id===ui.reveal);if(i>=0){ui.pages||={};ui.pageSig||={};ui.full||={};ui.pageSig.players=pageSig;ui.pages.players=Math.floor(i/PAGE_SIZE)}ui.reveal=null}
  const paged=pagedGroups('players',groups,g=>g.items,pageSig);
  const sortHead=(key,label)=>{const on=ui.sort===key,desc=(key==='progress')!==!!ui.sortRev;return `<button class="sort-h ${on?'on':''}" data-act="sortCol" data-s="${key}" aria-pressed="${on}" aria-label="Sort by ${label}${on?(desc?', descending':', ascending'):''}">${label}<span aria-hidden="true">${on?(desc?'▼':'▲'):'↕'}</span></button>`};
  const tiles=[...STAGES.slice(0,4).map((g,i)=>({f:String(i-1),label:g.name,n:all.filter(s=>ev(s).level===i-1).length,html:`<span class="ic"><span class="lvl ${g.id} icon-only"><i></i></span></span>`,c:`var(--t-${g.id})`,cs:`var(--t-${g.id}-soft)`})),
    {f:'pace',label:'Behind pace',n:all.filter(s=>badgePace(s).behind).length,html:`<span class="ic">${ic('clock',16)}</span>`,c:'var(--warn)',cs:'var(--warn-soft)'},
    {f:'attention',label:'Need attention',n:att.length,html:`<span class="ic">${ic('alert',16)}</span>`,c:'var(--danger)',cs:'var(--danger-soft)'}];
  const body=p=>ui.layout==='cards'?`<div class="pgrid">${p.map(s=>playerCard(s,k)).join('')}</div>`
    :`<div class="plist ${noCoach?'no-coach':''}"><div class="plist-h">${sortHead('name','Player')}${noCoach?'':sortHead('coach','Coach')}${sortHead('progress','Badge progress')}${sortHead('next','Next assessment')}<span style="text-align:right">Flags</span></div>${p.map(s=>playerRow(s,k,noCoach)).join('')}</div>`;
  return `<div class="wrap">
  <div class="head"><div class="grow">${backLinkHTML()}<h1>${k==='assistant'?'My Players':'Players'} ${tip(k==='assistant'?'Only the players assigned to you, across your venues.':k==='head'?'Every player at every venue. Reassign a player to another coach from the list.':'Every player at every venue. Coaches record badges; the academy view is read-only.')}</h1></div>
   <button class="btn primary" data-act="addPlayer">${ic('plus')}Add player</button></div>
  <div class="stages">${tiles.map(t=>`<button class="stg ${f===t.f?'on':''}" style="--c:${t.c};--cs:${t.cs}" data-act="filter" data-f="${f===t.f?'all':t.f}" aria-pressed="${f===t.f}">${t.html}<div class="t"><b class="num">${t.n}</b><small>${t.label}</small></div></button>`).join('')}</div>
  <div class="toolbar">
   <label class="sbox">${ic('search',15)}<input id="q" type="search" placeholder="Search players" value="${ui.q.replace(/"/g,'&quot;')}" aria-label="Search players"></label>
   <button class="btn tb-toggle" data-act="toggleFilters" aria-expanded="${!!ui.filtersOpen}">${ic('rows',14)}Filters${ui.venueF!=='all'||ui.coachF!=='all'?' ·&nbsp;on':''}</button>
   <div class="tb-more ${ui.filtersOpen?'open':''}">
   ${myVenues.length>1?`<label class="sel">${ic('pin',13)}<select id="pVenue" aria-label="Venue"><option value="all">All venues</option>${VENUES.filter(v=>myVenues.includes(v.id)).map(v=>`<option value="${v.id}" ${ui.venueF===v.id?'selected':''}>${v.name}</option>`).join('')}</select></label>`:''}
   ${k!=='assistant'?`<label class="sel">${ic('whistle',13)}<select id="pCoach" aria-label="Coach"><option value="all">All coaches</option>${coachList().map(c=>`<option value="${c.id}" ${ui.coachF===c.id?'selected':''}>${portalEscape(c.name)}</option>`).join('')}</select></label>`:''}
   <span class="grow"></span>
   <div class="seg" role="group" aria-label="Group by">${[['venue','By venue'],...(k!=='assistant'?[['coach','By coach']]:[]),['none','No groups']].map(([v,l])=>`<button class="${group===v?'on':''}" data-act="group" data-g="${v}">${l}</button>`).join('')}</div>
   <label class="sel"><select id="pSort" aria-label="Sort"><option value="progress" ${ui.sort==='progress'?'selected':''}>Most badges</option><option value="name" ${ui.sort==='name'?'selected':''}>Name A–Z</option><option value="next" ${ui.sort==='next'?'selected':''}>Next assessment</option>${k!=='assistant'?`<option value="coach" ${ui.sort==='coach'?'selected':''}>Coach A–Z</option>`:''}</select></label>
   <div class="seg" role="group" aria-label="Layout"><button class="${ui.layout==='list'?'on':''}" data-act="layout" data-l="list" aria-label="List">${ic('rows')}</button><button class="${ui.layout==='cards'?'on':''}" data-act="layout" data-l="cards" aria-label="Cards">${ic('cards')}</button></div>
  </div></div>
  <div class="roster-feedback"><span><b>${list.length}</b> of ${all.length} players</span>${[
    f!=='all'?{act:'filter" data-f="all',label:f==='attention'?'Needs attention':f==='pace'?'Behind pace':f==='share'?'Badges to share':stageOf(Number(f)).name}:null,
    ui.venueF!=='all'&&VE[ui.venueF]?{act:'clearVenue',label:VE[ui.venueF].name}:null,
    k!=='assistant'&&ui.coachF!=='all'&&CO[ui.coachF]?{act:'clearCoach',label:CO[ui.coachF].name}:null,
    ui.q?{act:'clearQ',label:'“'+ui.q+'”'}:null].filter(Boolean).map(c=>`<button class="filter-chip" data-act="${c.act}" aria-label="Remove filter: ${portalEscape(c.label)}">${portalEscape(c.label)}${ic('close',11)}</button>`).join('')}${ui.q||ui.venueF!=='all'||ui.coachF!=='all'||f!=='all'?'<button class="text-action" data-act="resetFilters">Clear filters '+ic('close',12)+'</button>':''}</div>
  <div data-pager-anchor="players"></div>${groups.length?paged.groups.map(({g,rows})=>`${g.title?`<div class="grp-h"><span class="grp-ic">${ic(g.icon,15)}</span><div><h2>${portalEscape(g.title)}</h2><div class="muted" style="font-size:12px">${portalEscape(g.sub)}${portalEscape(g.meta?' · '+g.meta:'')}</div></div><span class="ln"></span><span class="pill num">${g.items.length} ${g.items.length>1?'players':'player'}</span></div>`:''}${body(rows)}`).join('')+pagerHTML(paged.pg)
   :`<div class="empty roster-empty">${ic('search',22)}<b>No players match these filters</b><button class="btn sm" data-act="resetFilters">Clear filters</button></div>`}
  </div>`}

function teamHelpers(){const mk=monthKey(state.today),mon=fmt(state.today,{month:'short'});
  const teamStats=x=>`<div class="person-stats"><div><b class="num">${x.n}</b><small>${ic('user',12)}Players</small></div><div><b class="num">${x.m}</b><small>${ic('check',12)}Badges in ${mon}</small></div><div class="${x.att?'is-att':''}"><b class="num">${x.att}</b><small>${ic('alert',12)}Need Attention</small></div></div>`;
  const stat=ids=>{const kids=state.students.filter(ids);return {n:kids.length,m:kids.reduce((a,s)=>a+ev(s).timeline.filter(t=>t.kind==='skill'&&monthKey(t.date)===mk).length,0),att:kids.filter(s=>ev(s).attention.length).length}};
  return {teamStats,stat}}
function vTeam(){
  const k=roleKind(),{teamStats,stat}=teamHelpers();
  const card=c=>{const x=c.role==='head'?stat(()=>true):stat(s=>s.coachId===c.id),bs=(state.batches||[]).filter(b=>b.coachId===c.id).sort((a,b)=>a.venue.localeCompare(b.venue)||a.start.localeCompare(b.start));
    return `<article class="card person-card">
     <div class="person-head"><button class="av k-${c.role} coach-face person-photo" data-act="coachProf" data-id="${c.id}" aria-label="Open ${portalEscape(c.name)}’s profile">${coachFace(c)}</button>
      <div class="grow"><span class="role-tag k-${c.role}">${c.role==='head'?'Head Coach':'Coach'}</span><h3><button class="coach-name" data-act="coachProf" data-id="${c.id}">${portalEscape(c.name)}</button></h3>${c.joined?`<small class="muted">With PSB since ${fmt(c.joined,{month:'short',year:'numeric'})} · ${tenureText(c.joined)}</small>`:''}</div>
      ${ui.role===c.id?'<span class="pill ok">You</span>':`<button class="btn sm" data-act="asRole" data-id="${c.id}">View as</button>`}</div>
     <dl class="person-facts"><div><dt>${ic('pin',13)}Venues</dt><dd>${c.venues.map(v=>portalEscape(VE[v].name)).join(' · ')}</dd></div>
      <div><dt>${ic('clock',13)}Batches</dt><dd>${c.role==='head'?'Oversees every batch':bs.length?bs.map(b=>`<span>${portalEscape(VE[b.venue].name)} · ${portalEscape(batchTiming(b))}</span>`).join(''):'No batch yet'}</dd></div></dl>
     ${teamStats(x)}<button class="text-action coach-open" data-act="coachProf" data-id="${c.id}">Coach profile ›</button></article>`};
  const heads=COACHES.filter(c=>c.role==='head'),coaches=coachList();
  return `<div class="wrap">
  <div class="head"><div class="grow"><h1>Coaches ${tip('The academy account owns the academy and its rules. A head coach oversees every venue and assigns players. A coach sees only their own players and runs the day plan.')}</h1></div>
   <button class="btn primary" data-act="addCoach">${ic('plus')}Add ${k==='admin'?'coach or head coach':'coach'}</button></div>
  <div class="card tc"><div class="top"><div class="av k-admin">PSB</div><div class="grow"><h3>${ACADEMY.name}</h3><div class="muted" style="font-size:12px">${ACADEMY.title} · ${ACADEMY.desc}</div></div>
   ${ui.role==='admin'?'<span class="pill ok">You</span>':''}</div>
   <div class="stats" style="grid-template-columns:repeat(4,1fr)"><div><b class="num">${state.students.length}</b><small>players</small></div><div><b class="num">${COACHES.length}</b><small>coaches</small></div><div><b class="num">${VENUES.length}</b><small>venues</small></div><div><b class="num">${stat(()=>true).m}</b><small>badges in ${fmt(state.today,{month:'short'})}</small></div></div></div>
  <div class="grp-h"><span class="grp-ic">${ic('user',15)}</span><h2>Head Coach${heads.length>1?'es':''}</h2><span class="ln"></span></div>
  <div class="tgrid people-grid">${heads.map(card).join('')}</div>
  <div class="grp-h"><span class="grp-ic">${ic('whistle',15)}</span><h2>Coaches</h2><span class="ln"></span></div>
  <div class="tgrid people-grid">${coaches.map(card).join('')}</div>
  </div>`}

function vVenues(){
  const {teamStats,stat}=teamHelpers();
  return `<div class="wrap">
  <div class="head"><div class="grow"><h1>Venues ${tip('Each venue, the coaches who train there and its training batches.')}</h1></div></div>
    <div class="tgrid people-grid">${VENUES.map(v=>{const x=stat(s=>s.venue===v.id),cs=COACHES.filter(c=>c.venues.includes(v.id)),bs=(state.batches||[]).filter(b=>b.venue===v.id).sort((a,b)=>a.start.localeCompare(b.start));
     return `<article class="card venue-card"><div class="venue-cover ${validPhoto(v.photo)?'has-photo':''}" ${validPhoto(v.photo)?`style="background-image:url('${v.photo}')"`:''}><span class="venue-ic">${ic('building',22)}</span><div class="grow"><h3>${portalEscape(v.name)}</h3><small>${portalEscape(v.sub)}</small></div><button class="btn sm" data-act="venueGo" data-v="${v.id}">Players</button></div>
      <div class="venue-body"><div class="venue-section"><span class="eyebrow">Coaches</span><div class="venue-coaches">${cs.map(c=>`<button class="venue-coach" data-act="coachProf" data-id="${c.id}"><span class="av k-${c.role}">${coachFace(c)}</span><span><b>${portalEscape(c.name)}</b><small>${c.role==='head'?'Head Coach':'Coach'}</small></span></button>`).join('')}</div></div>
       <div class="venue-section"><span class="eyebrow">Batches</span>${bs.length?`<ul class="venue-batches">${bs.map(b=>`<li><b>${portalEscape(CO[b.coachId].name.split(' ')[0])}</b><span>${portalEscape(batchTiming(b))}</span></li>`).join('')}</ul>`:'<p class="muted">No batch yet</p>'}</div>
       ${teamStats(x)}</div></article>`}).join('')}</div>
  ${batchManagerHTML()}
  </div>`}

function formHTML(){const F=ui.form,k=roleKind();if(F.type==='batch')return batchFormHTML();
  if(F.type==='player'){const coaches=coachList().filter(c=>k!=='assistant'||c.id===ui.role);const vs=k==='assistant'?CO[ui.role].venues:VENUES.map(v=>v.id);
    return `<div class="dialog" role="dialog" aria-modal="true" aria-label="Add player" style="max-width:520px">
     <div class="dh"><div class="grow"><h2>Add player</h2><div class="muted" style="font-size:13px;margin-top:2px">Starts at Spark with the Beginner badge and 0 skill badges.</div></div><button class="x" data-act="closeForm" aria-label="Close">${ic('close')}</button></div>
     <div class="db form">
      <div class="photo-field"><span class="av photo-preview" id="fPhotoPreview" aria-hidden="true">${validPhoto(F.photo)?`<img class="face-photo" src="${F.photo}" alt="">`:ic('user',20)}</span><div class="field grow"><label for="fName">Player name</label><input id="fName" type="text" placeholder="e.g. Neel Varma" autocomplete="off"></div><label class="btn sm photo-upload">${ic('plus',13)}Photo<input id="fPhoto" type="file" accept="image/png,image/jpeg,image/webp" class="visually-hidden"></label></div>
      <div class="row2"><div class="field"><label for="fAge">Age</label><input id="fAge" type="number" min="4" max="18" value="8"></div>
       <div class="field"><label for="fPhone">Parent's WhatsApp</label><input id="fPhone" type="text" placeholder="Optional" autocomplete="off"></div></div>
      <div class="row2"><div class="field"><label for="fVenue">Venue</label><select id="fVenue">${vs.map(v=>`<option value="${v}">${VE[v].name}</option>`).join('')}</select></div>
       <div class="field"><label for="fCoach">Coach</label><select id="fCoach" ${k==='assistant'?'disabled':''}>${coaches.map(c=>`<option value="${c.id}">${portalEscape(c.name)}</option>`).join('')}</select></div></div>
      <div class="field"><label for="fPlayerBatch">Training batch</label><select id="fPlayerBatch">${visibleBatches().filter(b=>b.coachId===coaches[0]?.id&&b.venue===vs[0]).map(b=>`<option value="${b.id}">${portalEscape(b.name+' · '+batchTiming(b))}</option>`).join('')}</select><small id="playerBatchHint" class="muted">The player joins this time-slot roster.</small></div>
      <div class="note">Their first assessment is the next Spark day (${dayLabel('spark')}): <b>${fmt(nextDayFor(0,state.today))}</b>.</div>
      <div class="ch"><span class="grow"></span><button class="btn" data-act="closeForm">Cancel</button><button class="btn primary" data-act="saveForm">${ic('check')}Add player</button></div></div></div>`}
  return `<div class="dialog" role="dialog" aria-modal="true" aria-label="Add coach" style="max-width:520px">
   <div class="dh"><div class="grow"><h2>Add ${k==='admin'?'coach or head coach':'coach'}</h2><div class="muted" style="font-size:13px;margin-top:2px">They get their own login and see only what their role allows.</div></div><button class="x" data-act="closeForm" aria-label="Close">${ic('close')}</button></div>
   <div class="db form">
    <div class="photo-field"><span class="av photo-preview" id="fPhotoPreview" aria-hidden="true">${validPhoto(F.photo)?`<img class="face-photo" src="${F.photo}" alt="">`:ic('user',20)}</span><div class="field grow"><label for="fName">Name</label><input id="fName" type="text" placeholder="e.g. Sana Khan" autocomplete="off"></div><label class="btn sm photo-upload">${ic('plus',13)}Photo<input id="fPhoto" type="file" accept="image/png,image/jpeg,image/webp" class="visually-hidden"></label></div>
    <div class="field"><label>Role</label><div class="radio" id="fRole">
     <label class="on"><input type="radio" name="frole" value="assistant" checked><span><b>Coach</b><br><span class="muted">Sees only their players, runs the day plan, books assessments, shares badges.</span></span></label>
     ${k==='admin'?`<label><input type="radio" name="frole" value="head"><span><b>Head coach</b><br><span class="muted">Sees every venue, assigns players to coaches, plans assessment days.</span></span></label>`:''}</div></div>
    <div class="field"><label>Venues</label><div class="vchips">${VENUES.map((v,i)=>`<label class="pill" style="cursor:pointer"><input type="checkbox" name="fven" value="${v.id}" ${i===0?'checked':''} style="accent-color:var(--brand)">${v.name}</label>`).join('')}</div></div>
    <div class="field"><label for="fBatch">First batch name</label><input id="fBatch" type="text" placeholder="e.g. Evening group" autocomplete="off"></div>
    <div class="row2"><div class="field"><label for="fBatchStart">First batch starts</label><input id="fBatchStart" type="time" value="16:00"></div><div class="field"><label for="fBatchEnd">First batch ends</label><input id="fBatchEnd" type="time" value="17:00"></div></div><p class="note">The first batch uses Mon · Wed · Fri at the first selected venue. Other batches can be added in Venues.</p>
    <div class="ch"><span class="grow"></span><button class="btn" data-act="closeForm">Cancel</button><button class="btn primary" data-act="saveForm">${ic('check')}Add</button></div></div></div>`}

function recommend(d){const L=levelForDate(d),rec=[],stretch=[];if(!L)return {L,rec,stretch};for(const st of visible()){const option=assessmentEligibility(st,L.id);if(!option.eligible||!batchForStudent(st)||!levelForDate(d,st.venue))continue;const row={s:st,missing:skillsOf(L.id).filter(sk=>!ev(st).sk[sk.id].earned)};(option.kind==='plus-one'?stretch:rec).push(row)}return {L,rec,stretch}}
function plannerDateIsScheduled(date){return typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&!isNaN(D(date))&&iso(D(date))===date&&!!levelForDate(date)}
function plannerCompleted(student,date){const L=levelForDate(date);return !!L&&student.attempts.some(a=>a.date===date&&a.level===L.id)}
function plannerRoster(date){const L=levelForDate(date),ids=new Set(state.plans[date]||[]);return visible().filter(st=>ids.has(st.id)&&(plannerCompleted(st,date)||(L&&levelForDate(date,st.venue)&&assessmentEligibility(st,L.id).eligible&&batchForStudent(st)))).sort((a,b)=>a.name.localeCompare(b.name))}
function plannerDates(){return [...new Set([...assessmentDays(state.today,8),...Object.values(venueMoves()).flatMap(Object.values).filter(d=>d>=state.today),...Object.keys(state.plans).filter(d=>plannerDateIsScheduled(d)&&plannerRoster(d).length)])].sort()}
function plannerStatus(date){const list=plannerRoster(date);return list.length&&list.every(st=>plannerCompleted(st,date))?'Completed':'Not completed'}
function plannerSaveAssignments(date,selected){
 if(!plannerDateIsScheduled(date)||!Array.isArray(selected))return false;const L=levelForDate(date),allowed=new Set(visible().map(st=>st.id)),old=state.plans[date]||[];
 if(selected.some(id=>!allowed.has(id)||(!plannerCompleted(S(id),date)&&(!levelForDate(date,S(id).venue)||!assessmentEligibility(S(id),L.id).eligible||!batchForStudent(S(id))))))return false;
 const preserved=old.filter(id=>!allowed.has(id)||(S(id)&&plannerCompleted(S(id),date)));state.plans[date]=[...new Set([...preserved,...selected])];return true;
}
function plannerBookStudent(id,date){const st=S(id);if(!st||!visible().some(x=>x.id===id)||!plannerDateIsScheduled(date)||!levelForDate(date,st.venue)||!assessmentEligibility(st,levelForDate(date).id).eligible||!batchForStudent(st))return false;return plannerSaveAssignments(date,[...new Set([...plannerRoster(date).filter(x=>!plannerCompleted(x,date)).map(x=>x.id),id])])}
function plannerRemoveStudent(date,id){if(!visible().some(st=>st.id===id)||!plannerDateIsScheduled(date)||plannerCompleted(S(id),date))return false;state.plans[date]=(state.plans[date]||[]).filter(x=>x!==id);return true}
function newPickerState(date){const venues=pickerVenues(date);return {date,ids:new Set(plannerRoster(date).map(st=>st.id)),query:'',venue:venues.length===1?venues[0].id:'all',coach:roleKind()==='assistant'?ui.role:'all',batch:'all'}}
function plannerOpenPicker(){if(!plannerDateIsScheduled(ui.planDay))return;ui.plannerPicker=newPickerState(ui.planDay);renderModal();document.getElementById('plannerStudentSearch')?.focus()}
/* Venue → coach → batch → students. Students belong to one venue, coaches can work at several. */
function pickerVenues(date){const own=roleKind()==='assistant'?CO[ui.role].venues:VENUES.map(v=>v.id);return venuesOnDate(date).filter(v=>own.includes(v.id))}
function pickerBatches(p){const venues=pickerVenues(p.date).map(v=>v.id);return visibleBatches().filter(b=>venues.includes(b.venue)&&(p.venue==='all'||b.venue===p.venue)&&(p.coach==='all'||b.coachId===p.coach))}
function pickerCoaches(p){const venues=pickerVenues(p.date).map(v=>v.id);return [...new Set(visibleBatches().filter(b=>venues.includes(b.venue)&&(p.venue==='all'||b.venue===p.venue)).map(b=>b.coachId))].map(id=>CO[id]).filter(Boolean)}
function pickerCandidates(p){const L=levelForDate(p.date),batches=new Set(pickerBatches(p).filter(b=>p.batch==='all'||b.id===p.batch).map(b=>b.id));
 return visible().filter(st=>batches.has(st.batchId)&&levelForDate(p.date,st.venue)&&((plannerCompleted(st,p.date)&&(state.plans[p.date]||[]).includes(st.id))||(assessmentEligibility(st,L.id).eligible&&batchForStudent(st)))).filter(st=>st.name.toLowerCase().includes(p.query.toLowerCase())).sort((a,b)=>a.name.localeCompare(b.name))}
function pickerRecommended(p){const L=levelForDate(p.date);return pickerCandidates(p).filter(st=>!plannerCompleted(st,p.date)&&assessmentEligibility(st,L.id).kind!=='plus-one')}
function pickerStepHTML(n,title,step,current,options,allLabel){return `<div class="picker-step" data-picker-step="${step}"><span class="picker-step-no">${n}</span><div class="grow"><span class="picker-step-title">${title}</span><div class="picker-chips" role="group" aria-label="${title}">${allLabel?`<button class="picker-chip ${current==='all'?'on':''}" data-act="pickerStep" data-step="${step}" data-v="all" aria-pressed="${current==='all'}">${allLabel}</button>`:''}${options.map(o=>`<button class="picker-chip ${current===o.id?'on':''}" data-act="pickerStep" data-step="${step}" data-v="${o.id}" aria-pressed="${current===o.id}">${portalEscape(o.label)}${o.count!=null?`<small>${o.count}</small>`:''}</button>`).join('')}</div></div></div>`}
function plannerPickerHTML(){
 const p=ui.plannerPicker,L=levelForDate(p.date),k=roleKind(),list=pickerCandidates(p),rec=pickerRecommended(p),venues=pickerVenues(p.date),coaches=pickerCoaches(p),batches=pickerBatches(p);
 const eligibleAt=filter=>visible().filter(st=>filter(st)&&levelForDate(p.date,st.venue)&&batchForStudent(st)&&assessmentEligibility(st,L.id).eligible).length;
 const steps=pickerStepHTML(1,'Venue','venue',p.venue,venues.map(v=>({id:v.id,label:v.name,count:eligibleAt(st=>st.venue===v.id)})),venues.length>1?'All venues':null)
  +(p.venue==='all'?`<p class="picker-step-hint">${ic('pin',12)}Choose a venue to narrow by coach and batch.</p>`:(k==='assistant'?'':pickerStepHTML(2,'Coach','coach',p.coach,coaches.map(c=>({id:c.id,label:c.name,count:eligibleAt(st=>st.coachId===c.id&&(p.venue==='all'||st.venue===p.venue))})),coaches.length>1?'All coaches':null))
  +pickerStepHTML(k==='assistant'?2:3,'Batch','batch',p.batch,batches.map(b=>({id:b.id,label:(p.venue==='all'?VE[b.venue].name+' · ':'')+(p.coach==='all'&&k!=='assistant'?CO[b.coachId].name.split(' ')[0]+' · ':'')+batchTiming(b),count:eligibleAt(st=>st.batchId===b.id)})),batches.length>1?'All batches':null));
 const scope=venueScopeHTML(p.date);
 return `<div class="dialog planner-picker" role="dialog" aria-modal="true" aria-labelledby="planner-picker-title"><div class="dh"><div class="grow"><div class="eyebrow">${L.name} assessment · ${fmt(p.date)} ${scope}</div><h2 id="planner-picker-title">Add students</h2><p class="muted">Venue first, then coach and batch. Current and plus-one collections only; every player attempts all ${skillsOf(L.id).length} skills.</p><p class="picker-collection-skills">${skillsOf(L.id).map(sk=>portalEscape(sk.name)).join(' · ')}</p></div><button class="x" data-act="closePlannerPicker" aria-label="Cancel adding students">${ic('close')}</button></div><div class="db"><div class="picker-steps">${steps}</div><div class="planner-picker-filters"><label class="planner-search"><span>Search students</span><input id="plannerStudentSearch" type="search" value="${portalEscape(p.query)}" placeholder="Search by name" autocomplete="off"></label><button class="btn picker-recommend" data-act="pickerSelectRecommended" ${rec.length?'':'disabled'}>${ic('check',14)}Select recommended <span class="num">(${rec.length})</span></button></div><div class="planner-picker-list">${list.length?splitByBatch(list,p.date).map(group=>`<section class="planner-slot"><h3>${portalEscape(batchCaption(group.batch))}</h3>${group.students.map(st=>{const complete=plannerCompleted(st,p.date),on=p.ids.has(st.id),option=assessmentEligibility(st,L.id),t=timeAtLevel(st);return `<label class="planner-picker-row"><input type="checkbox" data-planner-student="${st.id}" ${on?'checked':''} ${complete&&on?'disabled':''}><span class="av">${face(st)}</span><span class="grow"><b>${portalEscape(st.name)}</b><small>${stageOf(ev(st).level).name}${ev(st).working>=0?' · '+t.label+' at this level':''} · ${ev(st).earnedCount}/16 badges</small>${miniBadges(st)}</span><span class="pill ${complete?'ok':option.kind==='plus-one'?'info':''}">${complete?'Completed':option.kind==='plus-one'?'Plus-one':'Recommended'}</span></label>`}).join('')}</section>`).join(''):'<p class="empty">No eligible students match. Cleared collections and venues without this assessment are excluded.</p>'}</div></div><footer class="dialog-footer"><span id="plannerPickerCount" class="muted">${p.ids.size} selected</span><div class="planner-picker-actions"><button class="btn" data-act="closePlannerPicker">Cancel</button><button class="btn primary" data-act="savePlannerStudents">Save students</button></div></footer></div>`;
}
function plannerRowHTML(st,date,L){const complete=plannerCompleted(st,date),option=assessmentEligibility(st,L.id);return `<div class="planner-assigned-row" data-planner-assigned="${st.id}"><button class="planner-student" data-act="prof" data-id="${st.id}"><span class="av">${face(st)}</span><span><b>${portalEscape(st.name)}</b><small>${L.name} assessment · ${complete?'all '+skillsOf(L.id).length+' skills':neededSkills(st,L.id).length+' of '+skillsOf(L.id).length+' skills needed'}${!complete&&option.kind==='plus-one'?' · Plus-one':''}</small>${miniBadges(st)}${complete?'':skillsToRunHTML(st,L.id)}</span></button><span class="pill ${complete?'ok':'pending'}">${complete?'Completed':'Not completed'}</span>${complete?`<button class="btn sm" data-act="plannerHistory" data-id="${st.id}">View history</button>`:`<button class="planner-remove" data-act="removePlannerStudent" data-id="${st.id}" aria-label="Remove ${portalEscape(st.name)} from this assessment">${ic('close',15)}</button>`}</div>`}
/* Venues on the selected day, with per-venue date moves for the academy account and head coach. */
function plannerVenueHTML(date,L){
 const k=roleKind(),can=k!=='assistant',own=k==='assistant'?CO[ui.role].venues:VENUES.map(v=>v.id),base=baseLevelForDate(date),roster=plannerRoster(date),edit=ui.venueMove;
 const rows=VENUES.filter(v=>own.includes(v.id)).map(v=>{
  const active=!!levelForDate(date,v.id),movedIn=active&&!(base&&!venueMoves()[date]?.[v.id])?venueMoveSource(date,v.id):null,movedTo=base&&venueMoves()[date]?.[v.id];
  if(!active&&!movedTo)return '';
  const from=movedIn||date,editing=edit&&edit.from===from&&edit.venue===v.id&&edit.on===date,n=roster.filter(st=>st.venue===v.id).length;
  const status=movedTo?`<span class="venue-move-note">${ic('cal',12)}Moved to <button class="text-action" data-act="plan" data-d="${movedTo}">${fmt(movedTo)}</button></span>`:movedIn?`<span class="venue-move-note">Moved from ${fmt(movedIn)}</span>`:`<span class="muted">${n} ${n===1?'student':'students'}</span>`;
  const actions=!can?'':editing?'':movedTo?`<button class="btn sm" data-act="venueMoveUndo" data-from="${date}" data-v="${v.id}">Undo move</button>`:`<button class="btn sm" data-act="venueMoveOpen" data-from="${from}" data-v="${v.id}">${movedIn?'Change date':'Move date'}</button>${movedIn?`<button class="btn sm" data-act="venueMoveUndo" data-from="${movedIn}" data-v="${v.id}">Undo move</button>`:''}`;
  const form=editing?`<div class="venue-move-form"><label for="venueMoveDate">New ${L.name} date for ${portalEscape(v.name)}</label><div class="venue-move-inputs"><input id="venueMoveDate" type="date" min="${state.today}" value="${portalEscape(edit.value||'')}"><button class="btn primary sm" data-act="venueMoveSave">Save date</button><button class="btn sm" data-act="venueMoveCancel">Cancel</button></div><p class="form-error" id="venueMoveError" role="alert">${portalEscape(edit.error||'')}</p><small class="muted">Only ${portalEscape(v.name)} moves. Students already assigned here move with it.</small></div>`:'';
  return `<div class="venue-day-row ${movedTo?'moved-away':''}" data-venue-day="${v.id}"><span class="venue-day-name">${ic('pin',13)}<b>${portalEscape(v.name)}</b></span>${status}<span class="grow"></span>${actions}${form}</div>`}).join('');
 return rows?`<div class="planner-venues"><div class="planner-venues-head"><span>Venues on this day</span>${can?tip('Move one venue without changing the academy schedule'):''}</div>${rows}</div>`:'';
}
function vPlanner(){
 const days=plannerDates(),upcoming=assessmentDays(state.today,1)[0];if(!ui.planDay||!days.includes(ui.planDay))ui.planDay=upcoming;const d=ui.planDay,L=levelForDate(d),all=plannerRoster(d),filter=ui.plannerBatch||'all',list=all.filter(st=>filter==='all'||assessmentSlot(st,d)?.id===filter),status=list.length&&list.every(st=>plannerCompleted(st,d))?'Completed':'Not completed';
 return `<div class="wrap portal-planner simple-planner"><div class="head"><div class="grow">${backLinkHTML()}<h1>Assessment Planner ${tip('Choose a date and assign current or plus-one collections. Each collection includes all '+skillsOf(L.id).length+' skills.')}</h1></div>${roleKind()==='admin'?`<button class="btn" data-act="view" data-v="settings">${ic('cal',14)}Edit assessment days</button>`:''}</div><div class="split planner-layout"><div class="days" aria-label="Assessment dates">${days.map(date=>{const level=levelForDate(date),roster=plannerRoster(date);return `<button class="day ${date===d?'on':''}" data-act="plan" data-d="${date}" aria-pressed="${date===d}"><span class="date"><small>${fmt(date,{month:'short'})}</small><b>${D(date).getUTCDate()}</b></span><span class="grow"><span class="lvl ${level.id}"><i></i>${level.name}<span class="lvl-word"> assessment</span></span><span class="planner-date-meta">${roster.length?roster.length+' '+(roster.length===1?'student':'students')+' · '+plannerStatus(date):'Not planned yet'}</span>${venueScopeHTML(date)}</span></button>`}).join('')}</div><section class="card planner-assignment"><header class="planner-assignment-head"><div><div class="eyebrow">${fmt(d,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</div><h2>${L.name} Assessment</h2><p>${all.length} ${all.length===1?'student':'students'} assigned</p></div><button class="btn primary" data-act="addPlannerStudents">${ic('plus',15)}Add students</button></header>${plannerVenueHTML(d,L)}<div class="planner-assessment-skills"><div class="pas-head"><span>${ui.neededOnly?'Each player runs only the skills they still need':'Full collection · '+skillsOf(L.id).length+' skills'}</span>${neededToggleHTML()}</div><p>${skillsOf(L.id).map(sk=>portalEscape(sk.name)).join(' · ')}</p></div><div class="planner-slot-filter"><label>Batch / time slot<select id="plannerBatch"><option value="all">${roleKind()==='assistant'?'All my batches':'All batches'}</option>${visibleBatches().map(b=>`<option value="${b.id}" ${filter===b.id?'selected':''}>${portalEscape(batchCaption(b))}</option>`).join('')}</select></label></div>${list.length?`<div class="planner-roster-heading"><h3>Assigned students by time slot</h3><span class="pill ${status==='Completed'?'ok':''}">${status}</span></div><div class="planner-assigned-list" data-pager-anchor="planner">${(P=>P.groups.map(({g:group,rows})=>`<section class="planner-slot" data-planner-slot="${portalEscape(group.key)}"><h3>${portalEscape(group.batch?.name||'Batch assignment needed')}</h3><p>${portalEscape(batchCaption(group.batch))}</p>${rows.map(st=>plannerRowHTML(st,d,L)).join('')}</section>`).join('')+pagerHTML(P.pg))(pagedGroups('planner',splitByBatch(list,d),g=>g.students,d+'|'+filter+'|'+ui.role))}</div>`:`<div class="planner-empty"><span>${ic('user',28)}</span><h3>No students assigned</h3><p>Add eligible students to this ${L.name} assessment. Their batch timing stays visible here.</p></div>`}</section></div></div>`;
}
function dayBadgeGroups(students){const raw=AcademyLogic.trainingGroups(students,SKILLS,new Map(students.map(st=>[st.id,ev(st)])),{maxGroups:3,collections:LEVELS});return {groups:raw.groups.map(g=>({...g,badge:g.badgeId?SK[g.badgeId]:null,kids:g.studentIds.map(S).filter(Boolean),failed:g.supportStudentIds.map(S).filter(Boolean)})),complete:raw.complete.map(S).filter(Boolean)}}
function dayGroupHTML(g,i,counts={}){const targets=[...new Set(Object.values(g.targetByStudent))].map(id=>SK[id]).filter(Boolean),title=g.kind==='guided-rotation'?'Guided practice rotation':g.kind==='continued-practice'?'Continued practice':g.badge?.name||'Skill practice';return `<section class="card day-badge-group ${i===0?'day-badge-group-priority':''}" data-day-badge="${g.badge?.id||g.kind}" data-day-kind="${g.kind}"><header class="day-badge-header">${g.badge?`<button class="day-badge-art" data-act="badgeDetail" data-s="${g.badge.id}" aria-label="View ${portalEscape(g.badge.name)} skill">${badgeSVG(g.badge,null)}</button>`:`<span class="day-group-icon">${ic('whistle',26)}</span>`}<div class="day-badge-heading"><div class="day-badge-kicker">Group ${i+1}${g.kind==='support'?'<span class="day-badge-support">Focused support</span>':i===0?'<span class="day-badge-priority">Suggested focus</span>':''}</div><h2>${g.badge?`<button class="badge-title-link" data-act="badgeDetail" data-s="${g.badge.id}">${portalEscape(title)}</button>`:portalEscape(title)} ${tip(g.reason)}</h2></div><span class="day-badge-count"><strong>${g.kids.length}</strong><span>${g.kids.length===1?'player':'players'}</span></span></header><div class="day-group-drills">${targets.map(sk=>drillTargetHTML(sk,g.kind==='guided-rotation'?g.kids.filter(st=>g.targetByStudent[st.id]===sk.id):[])).join('')}${secondaryDrillsHTML(targets,state.today+'|'+(ui.dayBatch||'')+'|'+i)}</div><div class="day-badge-roster" aria-label="Players">${g.kids.map(st=>`<button class="kid ${g.failed.includes(st)?'f':''}" data-act="prof" data-id="${st.id}" data-day-student="${st.id}"><span class="day-player-avatar">${face(st)}</span><span class="day-player-details"><strong>${portalEscape(st.name)}</strong><small>${stageOf(ev(st).level).name}${g.failed.includes(st)?' · needs support':''}</small></span>${drillCountHTML(st,SK[g.targetByStudent[st.id]],counts)}<span class="day-player-arrow" aria-hidden="true">›</span></button>`).join('')}</div></section>`}
/* ---------------- post-session checklist (F-04) and drill counts (F-03) ----------------
   One session per batch per day: state.sessions[date_batch].drills[badgeId] = {executed, rating, players}.
   A drill counts towards a player's total once it is ticked as executed with that player present. */
function dayContext(){
 const batches=visibleBatches();if(!batches.some(b=>b.id===ui.dayBatch))ui.dayBatch=batches.find(b=>visible().some(st=>st.batchId===b.id))?.id||batches[0]?.id||null;
 const batch=batches.find(b=>b.id===ui.dayBatch),mine=batch?visible().filter(st=>batchForStudent(st)?.id===batch.id):[],present=mine.filter(st=>!ui.absent.has(st.id)),{groups,complete}=dayBadgeGroups(present);
 const drills=new Map();for(const g of groups)for(const st of g.kids){const b=g.targetByStudent[st.id];if(!SK[b])continue;if(!drills.has(b))drills.set(b,[]);drills.get(b).push(st.id)}
 return {batches,batch,mine,present,groups,complete,drills};
}
const sessionKey=batch=>batch?`${state.today}_${batch.id}`:null;
/** Times each player has done each drill: executed drills of every session they were in. */
function drillCounts(sessions){const out={};for(const s of Object.values(sessions||{}))for(const [b,d] of Object.entries(s.drills||{}))if(d.executed)for(const p of d.players||[])(out[p]||(out[p]={}))[b]=(out[p][b]||0)+1;return out}
const sessionOf=batch=>batch?(state.sessions||{})[sessionKey(batch)]||null:null;
function drillCountHTML(st,sk,counts){if(!sk)return '';const n=counts[st.id]?.[sk.id]||0;return `<span class="drill-count ${n?'':'first'}" title="${n?`${portalEscape(st.name)} has done the ${portalEscape(sk.name)} drill ${n} ${n===1?'time':'times'}`:'First time on this drill'}">${n?`<b class="num">${n}×</b>`:'New'}</span>`}
/** Keep the players saved for each drill in step with who is present and which group they're in. */
function updateSession(ctx,badge,change){
 if(!ctx.batch)return;state.sessions||(state.sessions={});const id=sessionKey(ctx.batch);
 const s=state.sessions[id]||(state.sessions[id]={date:state.today,batchId:ctx.batch.id,drills:{}});
 if(badge){const d=s.drills[badge]||(s.drills[badge]={executed:false,rating:null,players:[]});change(d)}
 for(const [b,d] of Object.entries(s.drills))d.players=[...(ctx.drills.get(b)||d.players)].sort();
}
function checklistHTML(ctx){
 if(!ctx.batch||!ctx.drills.size)return '';const s=sessionOf(ctx.batch),done=[...ctx.drills.keys()].filter(b=>s?.drills[b]?.executed).length;
 const stars=[1,2,3,4,5];
 return `<section class="card session-check" aria-labelledby="session-check-title"><div class="ch"><h3 class="grow" id="session-check-title">After the session ${tip('Tick each drill the group ran, then rate how it went from 1 to 5 stars. Executed drills add to each present player’s drill count.')}</h3><span class="muted num">${done}/${ctx.drills.size} executed</span></div>
  <div class="check-rows">${[...ctx.drills].map(([b,ids])=>{const sk=SK[b],d=s?.drills[b]||{},on=!!d.executed;return `<div class="check-row ${on?'done':''}" data-session-drill="${b}"><label class="check-exec"><input type="checkbox" data-act="drillDone" data-s="${b}" ${on?'checked':''}><span><b>${portalEscape(sk.name)}</b><small>${ids.length} ${ids.length===1?'player':'players'}</small></span></label><span class="check-rate check-stars" role="group" aria-label="How did ${portalEscape(sk.name)} go? ${d.rating?d.rating+' of 5 stars':'Not rated'}">${stars.map(v=>`<button type="button" class="${d.rating>=v?'on':''}" data-act="drillRate" data-s="${b}" data-v="${v}" aria-pressed="${d.rating===v}" aria-label="${v} ${v===1?'star':'stars'}" title="${v} ${v===1?'star':'stars'}" ${on?'':'disabled'}>★</button>`).join('')}<span class="star-value num" aria-hidden="true">${d.rating?d.rating+'/5':''}</span></span></div>`}).join('')}</div></section>`;
}
function vDayPlan(){
 const ctx=dayContext(),coach=CO[ui.role],unassigned=visible().filter(st=>!batchForStudent(st)),{batches,batch,mine,present,groups,complete}=ctx,counts=drillCounts(state.sessions);
 return `<div class="wrap day-plan-workspace"><div class="head"><div class="grow"><h1>Day Plan ${tip('Up to three teaching groups per batch, built from the skills players still need.')}</h1></div></div><div class="card day-session-picker"><label for="dayBatch">Training batch / time slot</label><select id="dayBatch">${batches.map(b=>`<option value="${b.id}" ${b.id===ui.dayBatch?'selected':''}>${portalEscape(b.name+' · '+batchTiming(b))}</option>`).join('')}</select>${batch?'':'<p>No training batches assigned. Ask the academy to create one.</p>'}</div>${unassigned.length?`<div class="banner">${unassigned.length} ${unassigned.length===1?'player needs':'players need'} a valid batch assignment before joining a session.</div>`:''}<div class="card"><div class="ch"><h3 class="grow">Who's here today?</h3><span class="muted num">${present.length}/${mine.length} present ${tip('Tap a name to mark them absent.')}</span></div><div class="att">${mine.map(st=>`<button class="${ui.absent.has(st.id)?'off':''}" data-act="absent" data-id="${st.id}" aria-pressed="${!ui.absent.has(st.id)}"><span class="av">${face(st)}</span>${portalEscape(st.name.split(' ')[0])}</button>`).join('')}</div></div>${groups.length?`<div class="groups day-badge-groups">${groups.map((g,i)=>dayGroupHTML(g,i,counts)).join('')}</div>`:''}${checklistHTML(ctx)}${complete.length?`<p class="day-badge-complete muted">${ic('check',13)} ${portalEscape(complete.map(st=>st.name.split(' ')[0]).join(', '))}: all ${SKILLS.length} badges · practising with the groups</p>`:''}${!present.length?'<div class="empty">Nobody marked present in this batch.</div>':''}</div>`;
}

const QUESTIONS=[
  ['Coach-awarded skill badges','The sheet says a coach can award a skill badge when they see a kid perform it (“prodigy” badge). The workshop said only AI-scored videos change badges. Which wins?'],
  ['Pass mark','What score counts as a pass? Is it per video, or 4 of 5 aspects per skill?'],
  ['Coach override','Can a head coach ever override an AI result? If so, it needs a reason and an audit log.'],
  ['Day-zero placement','How is a transfer student placed? Here they take the Spark and Scout tests in their first week.'],
  ['Last column','The Star and Champ columns both use “Champ” skill names. Here finishing the last column simply completes all 16. Should it earn anything?'],
  ['Single-video skills','Netking and Consistency are one continuous rally. Is one video enough, or should it be split?'],
  ['Family view','When do parents get the badge app (phase 2), and does sharing stay manual?'],
  ['Video split','Badge names and standards come from the PSB sheet; how each skill splits into 1–3 videos is a placeholder.']];
const more=(id,label)=>`<button class="more" data-act="more" data-id="${id}" aria-expanded="${ui.more.has(id)}">${ui.more.has(id)?'Show less':label||'Show more'}${ic('chev',12)}</button>`;
/* Badge criteria text, built from the current rules so it follows Settings. */
function levelCriteria(L){const i=L.idx,n=skillsOf(L.id).length;
 if(rules.levelRule==='count')return i===3?`All ${SKILLS.length} skill badges complete the pathway`:`Any ${n*(i+1)} skill badges earn the ${L.award} badge`;
 return i===3?`All ${n} ${L.name} skill badges and every earlier collection complete the pathway`:`All ${n} ${L.name} skill badges${i?' and every earlier collection':''} earn the ${L.award} badge`}
const skillCriteria=sk=>`Pass: ${sk.videos.length===1?'the video scores':'every video scores'} ${rules.threshold}+`;
function badgeCriteriaHTML(){return `<section class="card badge-criteria" aria-labelledby="criteria-title"><div class="ch"><span class="grp-ic">${ic('check',17)}</span><div class="grow"><h2 id="criteria-title">Badge Criteria</h2><p class="muted">What a player needs to earn each badge.</p></div></div><div class="curriculum-rule-grid"><div><span class="rule-no">01</span><h3>Skill Badge</h3><p>Every assessment video for the skill scores <b>${rules.threshold}+</b>. The best score per video counts, across attempts.</p></div><div><span class="rule-no">02</span><h3>Level Badge</h3><p>Everyone starts at Spark. ${rules.levelRule==='tier'?'Earn all 4 skill badges of a collection, plus every earlier collection, to unlock the next level badge.':'Any 4 / 8 / 12 / 16 skill badges, from any collection, unlock Scout / Star / Champ / the full pathway.'}</p></div><div><span class="rule-no">03</span><h3>Awarded Automatically</h3><p>Badges are awarded as soon as the criteria are met. Coaches share them with families; they cannot award or remove one.</p></div></div><p class="note"><b>Needs Attention:</b> failed the same skill at 2 assessments in a row.</p></section>`}
function vCurriculum(){
  const full={sk:Object.fromEntries(SKILLS.map(s=>[s.id,{earned:1}])),best:{}},kids=visible(),reach=sk=>{const n=kids.filter(s=>ev(s).sk[sk.id].earned).length,p=kids.length?Math.round(n/kids.length*100):0;return {n,p,band:!n?'none':p>=50?'high':'mid'}};
  return `<div class="wrap portal-curriculum">
   <div class="head"><div class="grow"><h1>Curriculum ${tip('Four levels. '+SKILLS.length+' skill badges. Open a skill to see what to teach and what each assessment measures.')}</h1></div><span class="curriculum-count">${SKILLS.length}<small>skill badges</small></span></div>
   <div class="curriculum-journey" aria-label="Four official levels">${LEVELS.map((L,i)=>`<a href="#collection-${L.id}" class="journey-stop" style="--c:var(--t-${L.id})"><span class="journey-number">0${i+1}</span>${emblem(STAGES[i],true)}<span><b>${L.name}</b><small>${skillsOf(L.id).length} skill badges</small></span><span class="journey-arrow" aria-hidden="true">↗</span></a>`).join('')}</div>
   ${badgeCriteriaHTML()}
   <div class="curriculum-collections">${LEVELS.map((L,i)=>`<section class="curriculum-collection" id="collection-${L.id}" style="--c:var(--t-${L.id});--cs:var(--t-${L.id}-soft)"><header class="collection-head"><span class="collection-photo" aria-hidden="true"></span><div class="collection-title"><span class="collection-index">0${i+1}</span><div><div class="eyebrow">${i===3?'Complete the pathway':'Build toward '+L.award}</div><h2>${L.name} Collection ${tip(L.who)}</h2></div></div><p class="collection-criteria">${ic('check',13)}${levelCriteria(L)}</p></header><div class="curriculum-skills">${skillsOf(L.id).map(sk=>`<button class="curriculum-skill" data-reach="${reach(sk).band}" style="--reach:${reach(sk).p}%;--rs:${(.62+.5*reach(sk).p/100).toFixed(2)}" data-act="curSel" data-s="${sk.id}" aria-haspopup="dialog"><div class="curriculum-art">${badgeSVG(sk,full)}<span class="skill-number">${String(sk.order+1).padStart(2,'0')}</span></div><div class="curriculum-skill-copy"><h3>${portalEscape(sk.name)}</h3><span class="skill-criteria">${skillCriteria(sk)}</span><span class="curriculum-reach" title="${reach(sk).n} of ${kids.length} students earned this badge"><span class="curriculum-reach-bar" aria-hidden="true"><i></i></span><b class="num">${reach(sk).p}%</b></span><span class="skill-open" aria-label="${sk.videos.length} ${sk.videos.length===1?'video':'videos'}">${ic('play',12)}<span><b class="num">${sk.videos.length}</b> ${sk.videos.length===1?'video':'videos'}</span>${visistBadgeHTML(sk)}</span></div></button>`).join('')||'<p class="empty">No skill sets in this collection.</p>'}</div></section>`).join('')}</div>

  </div>`;
}


function vMapping(){
  const sel=SK[ui.mapSel]||SKILLS[0];ui.mapSel=sel.id;
  const mine=MAP[sel.id]||(MAP[sel.id]=[]);
  const used=new Set(Object.values(MAP).flat()),q=ui.libQ.toLowerCase();
  const lib=LIB.filter(k=>(ui.libCat==='all'||k.cat===ui.libCat)&&(!ui.libFree||!used.has(k.id))&&k.name.toLowerCase().includes(q));
  const free=LIB.length-used.size,full={sk:Object.fromEntries(SKILLS.map(s=>[s.id,{earned:1}])),best:{}};
  const colOf=L=>skillsOf(L.id);
  return `<div class="wrap">
  <div class="head"><div class="grow"><h1>Skill Mapping ${tip('Pick skills from the library, put them into skill sets, then group 4 skill sets into each badge. In this mock-up, moving a skill set replays students’ badges; in the real product an awarded badge is never taken away.')}</h1></div></div>
  <div class="flow">
   <div><b class="num">${LIB.length}</b><span>Skills</span><small>${free} not used yet</small></div><i>${ic('chev',16)}</i>
   <div><b class="num">${SKILLS.length}</b><span>Skill sets</span><small>= skill badges</small></div><i>${ic('chev',16)}</i>
   <div><b class="num">${LEVELS.length}</b><span>Badges</span><small>4 sets each</small></div></div>

  <div class="bcols">${LEVELS.map(L=>{const sets=colOf(L);return `<div class="bcol" data-drop="col" data-col="${L.id}" style="--c:var(--t-${L.id})">
    <div class="bch">${emblem(STAGES[L.idx],true)}<div class="grow"><b>${L.name}</b><small class="${sets.length===4?'':'warn'}">${sets.length} skill sets${sets.length===4?'':' · needs 4'}</small></div></div>
    ${sets.map(st=>`<button class="setrow ${st.id===sel.id?'on':''}" draggable="true" data-drag="set" data-id="${st.id}" data-drop="set" data-act="mapSel" data-s="${st.id}">
      <span class="sh">${badgeSVG(st,full)}</span><span class="grow"><b>${portalEscape(st.name)}</b><small>${(MAP[st.id]||[]).length} skills</small></span><span class="grip" aria-hidden="true">⋮⋮</span></button>`).join('')}
    <button class="addset" data-act="newSet" data-col="${L.id}">${ic('plus',13)}New skill set</button></div>`}).join('')}</div>

  <div class="mapgrid">
   <div class="card mdetail" style="--c:var(--t-${sel.tier})" data-drop="set" data-id="${sel.id}">
    <div class="mdh"><div class="mh">${badgeSVG(sel,full)}</div><div class="grow">
      <div class="mname-row"><input class="mname" id="mapName" value="${sel.name.replace(/"/g,'&quot;')}" aria-label="Skill set name">${sel.custom?`<button class="icon-btn danger" data-act="delSet" data-s="${sel.id}" aria-label="Remove skill set ${portalEscape(sel.name)}" title="Remove skill set">${ic('trash',15)}</button>`:`<span class="icon-btn locked" title="Official PSB badge: it can be renamed or moved, not removed" aria-hidden="true">${ic('trash',15)}</span>`}</div>
      <div class="mmeta"><label class="sel">Badge <select id="mapCol">${LEVELS.map(L=>`<option value="${L.id}" ${L.id===sel.tier?'selected':''}>${L.name}</option>`).join('')}</select></label><span class="pill num">${mine.length} skills</span><span class="pill num">${sel.videos.length} ${sel.videos.length>1?'videos':'video'}</span></div></div></div>
    <div class="mstd"><small>Standard</small>${sel.std}</div>
    <div class="mskills">${mine.length?mine.map(id=>{const k=LK[id];return `<span class="mchip" draggable="true" data-drag="skill" data-id="${id}"><i class="cdot" data-cat="${CATS.indexOf(k.cat)}"></i>${portalEscape(k.name)}<small>${k.cat}</small><button data-act="unmap" data-k="${id}" aria-label="Remove ${portalEscape(k.name)}">${ic('close',11)}</button></span>`}).join(''):''}
     <div class="mdrop">${ic('plus',14)}Drag or tap + to add skills</div></div>
   </div>
   <div class="card mlib">
    <div class="ch"><h2 class="grow">Skill Library</h2><span class="pill num">${lib.length} of ${LIB.length}</span></div>
    <label class="sbox" style="max-width:none">${ic('search',15)}<input id="libQ" type="search" placeholder="Search ${LIB.length} skills" value="${ui.libQ.replace(/"/g,'&quot;')}" aria-label="Search skills"></label>
    <div class="catrow">${['all',...CATS].map(c=>`<button class="chip ${ui.libCat===c?'on':''}" data-act="libCat" data-c="${c}">${c==='all'?'All':c}</button>`).join('')}</div>
    <label class="tog"><input type="checkbox" id="libFree" ${ui.libFree?'checked':''}>Unused only</label>
    <div class="liblist" id="libList">${lib.map(k=>{const inSel=mine.includes(k.id),n=setsUsing(k.id).length;return `<div class="lrow ${inSel?'in':''}" draggable="true" data-drag="skill" data-id="${k.id}">
      <i class="cdot" data-cat="${CATS.indexOf(k.cat)}" title="${portalEscape(k.cat)}"></i><span class="grow"><b>${portalEscape(k.name)}</b></span>${n?`<span class="lcount num" title="In ${n} ${n>1?'skill sets':'skill set'}">${n}</span>`:''}
      <button class="lrem" data-act="delSkill" data-k="${k.id}" ${n?'disabled':''} aria-label="Delete ${portalEscape(k.name)} from the library" title="${n?'Used in '+n+(n>1?' skill sets':' skill set')+': remove it from them first':'Delete from library'}">${ic('trash',13)}</button><button class="ladd" data-act="${inSel?'unmap':'map'}" data-k="${k.id}" aria-label="${inSel?'Remove from':'Add to'} ${portalEscape(sel.name)}">${ic(inSel?'check':'plus',14)}</button></div>`}).join('')||'<div class="empty">No skills match.</div>'}</div>
    <div class="newsk"><input id="newSkill" type="text" placeholder="New skill name" autocomplete="off"><select id="newCat" aria-label="Category">${CATS.map(c=>`<option>${c}</option>`).join('')}</select><button class="btn sm" data-act="newSkill">${ic('plus',13)}Add</button></div>
   </div></div>
  </div>`}


function vSettings(){
  const clash=planClash(),up=assessmentDays(state.today,4);
  const opt=(arr,v,f)=>arr.map((x,i)=>`<option value="${f?f(i):i}" ${String(f?f(i):i)===String(v)?'selected':''}>${x}</option>`).join('');
  return `<div class="wrap">
  <div class="head"><div class="grow"><h1>Settings ${tip('Academy-wide settings. Changes apply to every venue straight away.')}</h1></div></div>
  <div class="card set-card">
   <div class="ch"><span class="grp-ic" style="width:36px;height:36px">${ic('cal',18)}</span><div class="grow"><h2>Planner Settings ${tip('Assessment dates are set by the academy. Coaches assign students to these dates.')}</h2></div></div>
   <div class="set-sec"><h3>Assessment day per level ${tip("Every month has a fixed day per level. That day tests the 4 skills of the level's column.")}</h3>
    <div class="set-rows">${LEVELS.map(L=>{const x=PLAN.days[L.id],nx=nextDayFor(L.idx,state.today);return `<div class="set-row" style="--c:var(--t-${L.id})">
      <div class="set-l">${emblem(STAGES[L.idx],true)}<div><b>${L.name}</b></div></div>
      <label class="sel"><select data-plan="week" data-l="${L.id}" aria-label="${L.name} week of month">${opt(ORD.map(o=>o+' week'),x.week,i=>i+1)}</select></label>
      <label class="sel"><select data-plan="dow" data-l="${L.id}" aria-label="${L.name} weekday">${opt(DOWS,x.dow)}</select></label>
      <div class="set-next"><small>Next</small><b>${nx?fmt(nx):'—'}</b></div></div>`}).join('')}</div>
    ${clash.length?`<div class="banner" style="margin-top:10px">${ic('alert',16)}<span><b>Two levels share a day:</b> ${clash.map(c=>c.join(' & ')).join(', ')}. Only the first one will be scheduled.</span></div>`:''}</div>
   <div class="set-sec"><h3>5th week of the month</h3>
    <div class="radio">${[['makeup','Make-up day','Catch-up and drills'],['off','No session','Nothing planned']].map(([v,t,d])=>`<label class="${PLAN.fifth===v?'on':''}"><input type="radio" name="fifth" value="${v}" ${PLAN.fifth===v?'checked':''}><span><b>${t}</b><br><span class="muted">${d}</span></span></label>`).join('')}</div></div>
   <div class="set-sec" style="border-bottom:0;padding-bottom:0"><h3>Parent notice</h3>
    <div class="set-inline"><label class="sel">Notify parents <input type="number" id="pNotice" min="1" max="30" value="${PLAN.notice}" aria-label="Days before the assessment"> days before the assessment</label></div></div>
  </div></div>`}

/* ---------------- profile modal ---------------- */
function openProfile(id,tab='badges',sel=null){if(!visible().some(st=>st.id===id))return false;ui.prof={id,tab,sel};renderModal();return true}
function renderModalContent(){
  const m=document.getElementById('modal');
  if(ui.plannerPicker){m.innerHTML=plannerPickerHTML();m.hidden=false;return}
  if(ui.skill){m.innerHTML=portalSkillHTML();m.hidden=false;return}
  if(ui.insight){m.innerHTML=portalInsightHTML();m.hidden=false;return}
  if(ui.coachProf&&CO[ui.coachProf]){m.innerHTML=coachProfileHTML();m.hidden=false;return}
  if(ui.results){m.innerHTML=resultsHTML();m.hidden=false;return}
  if(ui.form){m.innerHTML=formHTML();m.hidden=false;return}
  if(!ui.prof){m.hidden=true;m.innerHTML='';return}
  const st=S(ui.prof.id);if(!st){ui.prof=null;return renderModal()}
  const e=ev(st),n=nextAssessment(st),u=unNotified(st),k=roleKind(),tab=ui.prof.tab;
  const sel=ui.prof.sel?SK[ui.prof.sel]:(LEVELS[e.working]?skillsOf(LEVELS[e.working].id).find(s=>!e.sk[s.id].earned):SKILLS[15]);
  let body='';
  if(tab==='badges'){
    const o=e.sk[sel.id];
    body=`${trophyShelfHTML(st,e)}
    ${ui.prof.sel?`<div class="card pdet"><div class="ch"><div style="width:44px">${badgeSVG(sel,e)}</div><div class="grow"><h3>${portalEscape(sel.name)}</h3><div class="muted" style="font-size:12px">${LV[sel.tier].name} column · ${sel.std}</div></div>${o.earned?'<span class="pill ok">Earned</span>':o.streak>=2?'<span class="pill danger">Needs attention</span>':''}</div>
      ${vidTiles(sel,e,o)}
      <div class="vids">${sel.videos.map(v=>{const b=e.best[v.id];return `<div class="vid"><div class="lab"><span>${v.label}</span><b class="num" style="color:${b==null?'var(--subtle)':b>=rules.threshold?'var(--brand)':'var(--danger)'}">${b==null?'not recorded':b}</b></div><div class="meter"><div style="width:${b||0}%;background:${b>=rules.threshold?'var(--brand)':'var(--danger)'}"></div><span class="th" style="left:${rules.threshold}%"></span></div></div>`}).join('')}</div>
      <p class="muted" style="font-size:12px;margin:10px 0 4px">Best AI score per video · line = pass mark ${rules.threshold}</p>
      ${o.history.length?`<div class="list">${o.history.slice().reverse().map(h=>`<div class="li"><div class="grow"><b>${fmt(h.date)}</b><small class="num">${h.scores.join(' · ')}</small></div>${h.passNow?'<span class="pill ok">pass</span>':'<span class="pill danger">fail</span>'}</div>`).join('')}</div>`:`<div class="empty" style="padding:12px">Not assessed yet. Next ${LV[sel.tier].name} day: ${fmt(nextVenueDay(LV[sel.tier].idx,state.today,st.venue))}</div>`}
     </div>`:'<p class="muted" style="margin:0;font-size:13px;text-align:center">Tap a badge to see its videos and AI scores.</p>'}`}
  else if(tab==='history'){
    const items=[...e.timeline].reverse();
    body=`<div class="grid g2"><div class="card"><h3>Badge timeline</h3>${items.length?`<div class="list">${items.map(t=>{const lab=t.kind==='skill'?SK[t.id].name+' skill badge':(LV[t.id].idx===3?'All 16 skills complete':LV[t.id].award+' badge'),c=t.kind==='skill'?SK[t.id].tier:STAGES[LV[t.id].idx+1].id,sent=st.notified.includes(t.kind+':'+t.id);
      return `<div class="li"><span class="dot" style="background:var(--t-${c})"></span><div class="grow"><b>${lab}</b><small>${fmt(t.date)} · awarded by AI scoring</small></div>${sent?'<span class="pill">shared</span>':'<span class="pill info">not shared</span>'}</div>`}).join('')}</div>`:'<div class="empty">No badges yet.</div>'}</div>
     <div class="card"><h3>Assessments attended</h3>${st.attempts.length?`<div class="alist">${[...st.attempts].sort((a,b)=>a.date<b.date?1:-1).map(a=>attRow(st,a)).join('')}</div>`:'<div class="empty">No assessments yet.</div>'}</div></div>`}
  else if(tab==='report')body=reportCardHTML(st,e,n);
  else body=parentPreview(st,e,n);
  m.innerHTML=`<div class="dialog" role="dialog" aria-modal="true" aria-label="${portalEscape(st.name)}">${profileBackHTML()?`<div class="profile-back-row">${profileBackHTML()}</div>`:''}
   <div class="dh"><label class="av profile-photo" style="width:46px;height:46px;font-size:16px" title="${validPhoto(st.photo)?'Change photo':'Add photo'}">${face(st)}<span class="photo-edit" aria-hidden="true">${ic('plus',11)}</span><input type="file" accept="image/png,image/jpeg,image/webp" data-photo-student="${st.id}" class="visually-hidden" aria-label="${validPhoto(st.photo)?'Change':'Add'} photo for ${portalEscape(st.name)}"></label>
    <div class="grow"><h2>${portalEscape(st.name)}</h2><div class="muted" style="font-size:13px;margin-top:2px" title="Joined ${fmt(st.joined,{day:'numeric',month:'short',year:'numeric'})}${portalEscape(st.note?' · '+st.note:'')}">Age ${st.age} · ${VE[st.venue]?.name||''} · ${portalEscape(CO[st.coachId].name)}</div>${e.working<0?'':`<div class="time-at-level ${timeAtLevel(st).long?'long':''}">${ic('clock',12)}${timeAtLevel(st).label} at ${stageOf(e.level).name}${timeAtLevel(st).long?' · longer than usual':''}</div>`}</div>
    ${lvlChip(e.level)}<button class="x" data-act="close" aria-label="Close">${ic('close')}</button></div>
   <div class="db" style="padding-bottom:0">
    <div class="ch">
     <div class="grow" style="display:flex;gap:18px;flex-wrap:wrap"><div><div class="eyebrow">Badges</div><b class="num" style="font-family:var(--font-head);font-size:20px">${e.earnedCount}<span class="subtle" style="font-size:14px">/16</span></b></div>
      <div><div class="eyebrow">Next assessment</div><b>${n?fmt(n.date,{weekday:'short',day:'numeric',month:'short'})+' · '+n.level.name+(n.booked?' (booked)':' (likely)'):'All done'}</b></div></div>

     ${u.length&&k!=='admin'?`<button class="btn primary" data-act="notify" data-id="${st.id}">Share ${u.length} new ${u.length>1?'badges':'badge'} with family</button>`:''}
    </div>
    ${e.attention.length?`<div class="banner"><b>Needs attention:</b>&nbsp;failed ${portalEscape(e.attention.map(x=>x.name+' '+e.sk[x.id].streak+'×').join(', '))} in a row after the drill cycle.</div>`:''}
    </div>
   <div class="tabs profile-tabs" role="tablist" aria-label="Player sections" style="margin-top:14px">${[['badges','Badge Board'],['history','History'],['report','Report Card'],['parent','Family View']].map(([t,l])=>`<button class="tab ${tab===t?'on':''}" role="tab" id="ptab-${t}" aria-selected="${tab===t}" aria-controls="profile-tabpanel" tabindex="${tab===t?0:-1}" data-act="ptab" data-t="${t}">${l}${t==='parent'?' <span class="tab-tag">Preview</span>':''}</button>`).join('')}</div>
   <div class="db profile-tab-body" role="tabpanel" id="profile-tabpanel" aria-labelledby="ptab-${tab}">${body}</div>
   <div class="db profile-plan">
    <div class="profile-batch"><b>Training batch</b>${k==='assistant'?`<p>${portalEscape(batchCaption(batchForStudent(st)))}</p>`:`<select data-student-batch="${st.id}" aria-label="Training batch for ${portalEscape(st.name)}"><option value="">Assign a batch</option>${visibleBatches().map(b=>`<option value="${b.id}" ${st.batchId===b.id?'selected':''}>${portalEscape(batchCaption(b))}</option>`).join('')}</select>`}</div>
    <section class="profile-assessment-options" aria-label="Book an assessment">${batchForStudent(st)&&assessmentOptions(st).length?`<div class="pao-head"><b>Skills to run</b>${neededToggleHTML()}</div>`:''}${batchForStudent(st)?assessmentOptions(st).map(option=>{const date=nextVenueDay(option.L.idx,state.today,st.venue),booked=(state.plans[date]||[]).includes(st.id);return `<div class="profile-assessment-option" title="All ${option.skillIds.length} skills: ${option.skillIds.map(id=>portalEscape(SK[id].name)).join(' · ')} · ${portalEscape(batchTiming(batchForStudent(st)))}"><span class="grow"><span class="pao-line"><span class="lvl ${option.L.id}"><i></i>${option.L.name}</span>${option.kind==='plus-one'?'<span class="tab-tag">Plus-one</span>':''}<b>${fmt(date,{weekday:'short',day:'numeric',month:'short'})}</b></span>${skillsToRunHTML(st,option.L.id)}</span><button class="btn sm" data-act="book" data-id="${st.id}" data-d="${date}" ${booked?'disabled':''}>${booked?'Added':'Add to '+option.L.name+' day'}</button></div>`}).join('')||'<p class="muted">All assessment collections are cleared.</p>':'<p class="muted">Assign a valid training batch before booking assessments.</p>'}</section>
   </div></div>`;
  m.hidden=false}
function parentPreview(st,e,n){
  const L=e.working>=0?LEVELS[e.working]:null,miss=L?skillsOf(L.id).filter(s=>!e.sk[s.id].earned).length:0,last=e.timeline.filter(t=>t.kind==='skill').slice(-1)[0];
  return `<div class="grid g2" style="align-items:center"><div class="phone"><div class="scr">
   <div class="eyebrow">PSB Academy</div><h2>${portalEscape(st.name.split(' ')[0])}'s ${st.theme&&THEMES[st.theme]?portalEscape(THEMES[st.theme].name.toLowerCase()):'journey'}</h2>
   <div style="display:flex;gap:10px;align-items:center"><div style="width:54px">${emblem(stageOf(e.level),true)}</div><div><b style="font-family:var(--font-head)">${portalEscape(themeName(st,stageOf(e.level)))}${st.theme&&THEMES[st.theme]?` <small class="muted">(${stageOf(e.level).name})</small>`:''}</b><div class="muted" style="font-size:12px">${e.earnedCount} of 16 badges</div></div></div>
   ${last?`<div class="banner ok" style="font-size:12px"><b>New:</b>&nbsp;${SK[last.id].name} badge on ${fmt(last.date,{day:'numeric',month:'short'})}</div>`:''}
   <div class="mini">${SKILLS.map(s=>badgeSVG(s,e)).join('')}</div>
   ${L?`<div class="note"><b>${miss} more ${miss>1?'badges':'badge'}</b> for ${awardTxt(L)}. Next ${L.name} day: <b>${fmt(nextVenueDay(L.idx,state.today,st.venue))}</b></div>`:''}
  </div></div>
  <div><section class="theme-picker" aria-label="Theme chosen by the student"><div class="eyebrow">Theme <span class="pill info">Preview</span> ${tip('Chosen by the child. Coaches and reports keep the official names.')}</div><div class="theme-chips">${Object.entries(THEMES).map(([id,t])=>`<button class="picker-chip theme-chip ${(st.theme||'classic')===id?'on':''}" data-act="setTheme" data-id="${st.id}" data-t="${id}" aria-pressed="${(st.theme||'classic')===id}"><span class="theme-swatch" data-theme="${id}" aria-hidden="true"></span>${portalEscape(t.name)}</button>`).join('')}</div></section><h3>Family view, phase 2</h3><p class="muted">The workshop agreed this comes after the academy portal. The same badge data feeds it: the badge wall, the newest badge, and the next assessment date sent ${PLAN.notice} days ahead. When a coach taps “Share”, this is what the family would receive.</p></div></div>`}

function thumb(i,score,label,dur,small){const T=rules.threshold;
  const tag=small?'span':'button';
  return `<${tag} class="vtile ${small?'sm':''}" ${small?'aria-hidden="true"':`data-act="playVid" data-l="${label}" aria-label="Play ${label}"`}>
   <svg class="court" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="160" height="90" fill="#0f3b29"/><rect width="160" height="90" fill="url(#gloss)" opacity=".15"/>
    <path d="M30 88 50 22h60l20 66zM40 55h80M80 22v66M45 40h70M36 72h88" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1"/><path d="M47 33h66" stroke="#fff" stroke-opacity=".55" stroke-width="1.6"/>
    <circle cx="${62+(i%3)*14}" cy="${58-(i%3)*6}" r="5" fill="#fff" fill-opacity=".18"/></svg>
   <span class="vplay"><svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><path d="M5 3v10l8-5z"/></svg></span>
   ${small?'':`<span class="vdur num">${dur}</span>`}${score!=null?`<span class="vscore num ${score>=T?'p':'f'}">AI ${score}</span>`:''}</${tag}>`}
function attRow(st,a){const vs=videosOf(a.level),T=rules.threshold,p=vs.filter(v=>a.scores[v.id]>=T).length,key=a.date+'|'+a.level,open=ui.prof.att===key;
  const dur=i=>`0:${String(18+((i*13+a.date.charCodeAt(9))%34)).padStart(2,'0')}`;
  return `<div class="arow ${open?'open':''}">
   <button class="ahead" data-act="attOpen" data-k="${key}" aria-expanded="${open}">
    <span class="astack">${thumb(0,null,'',dur(0),true)}<span class="acount num">${vs.length}</span></span>
    <span class="grow"><span class="lvl ${a.level}" style="margin-bottom:3px"><i></i>${LV[a.level].name} assessment</span><b>${fmt(a.date)}</b>${a.batch?`<small>${portalEscape(batchCaption(a.batch))}</small>`:''}<small class="num">${vs.length} videos · ${p} at pass mark</small></span>
    <span class="achev">${ic('chev',14)}</span></button>
   ${open?`<div class="avids">${skillsOf(a.level).map(sk=>`<div class="askill"><div class="ask-h"><b>${portalEscape(sk.name)}</b>${sk.videos.every(v=>a.scores[v.id]>=T)?'<span class="pill ok">pass</span>':'<span class="pill danger">not yet</span>'}</div>
     <div class="vgrid">${sk.videos.map((v,i)=>`<div class="vcell">${thumb(i,a.scores[v.id],v.label,dur(i))}<small>${v.label}</small></div>`).join('')}</div></div>`).join('')}</div>`:''}</div>`}
function vidTiles(sk,e,o){const last=o.history.length?o.history[o.history.length-1].date:null,T=rules.threshold;
  return `<div class="vgrid" style="--c:var(--t-${sk.tier})">${sk.videos.map((v,i)=>{const b=e.best[v.id],has=b!=null,dur=`0:${String(18+((i*13+sk.order*7)%34)).padStart(2,'0')}`;
   return has?`<button class="vtile" data-act="playVid" data-l="${v.label}" aria-label="Play ${v.label}">
     <svg class="court" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="vg${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f5a3f"/><stop offset="1" stop-color="#0d2a1e"/></linearGradient></defs><rect width="160" height="90" fill="url(#vg${i})"/>
      <path d="M30 88 50 22h60l20 66zM40 55h80M80 22v66M45 40h70M36 72h88" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1"/><path d="M47 33h66" stroke="#fff" stroke-opacity=".55" stroke-width="1.6"/>
      <circle cx="${62+i*14}" cy="${58-i*6}" r="5" fill="#fff" fill-opacity=".18"/><path d="M${60+i*14} ${46-i*6}v-12" stroke="#fff" stroke-opacity=".18" stroke-width="3" stroke-linecap="round"/></svg>
     <span class="vplay"><svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M5 3v10l8-5z"/></svg></span>
     <span class="vtag">Video ${i+1}</span><span class="vdur num">${dur}</span>
     <span class="vscore num ${b>=T?'p':'f'}">AI ${b}</span></button>`
    :`<div class="vtile empty-v"><span class="vcam">${ic('cal',16)}</span><span>Not recorded yet</span><span class="vtag">Video ${i+1}</span></div>`}).join('')}</div>
   <div class="vcap">${last?`Latest recording ${fmt(last,{day:'numeric',month:'short'})} · tap to play`:'Recorded on the next '+LV[sk.tier].name+' day'}</div>`}
/* ---------------- results modal ---------------- */
function resultsHTML(){
  const R=ui.results;
  const ups=R.rows.reduce((a,r)=>a+r.levels.length,0),nb=R.rows.reduce((a,r)=>a+r.newSkills.length,0),nv=R.levels.reduce((a,l)=>a+videosOf(l).length,0);
  return `<div class="dialog" role="dialog" aria-modal="true" aria-label="Assessment results">
   <div class="dh">${R.levels.map(l=>`<span class="lvl ${l}"><i></i>${LV[l].name}</span>`).join('')}<div class="grow"><h2>AI scoring complete · ${fmt(R.date,{weekday:'long',day:'numeric',month:'long'})}</h2><div class="muted" style="font-size:13px;margin-top:2px">${R.students} ${R.students>1?'students':'student'} · ${nv} videos each · ${nb} new skill ${nb===1?'badge':'badges'}${ups?` · ${ups} level-up${ups>1?'s':''}`:''}</div></div><button class="x" data-act="closeRes" aria-label="Close">×</button></div>
   <div class="db"><div class="res">${R.rows.map((r,ri)=>{const st=S(r.id),e=ev(st),L=LV[r.level];return `<div class="rs">
    <div class="who"><div class="av">${initials(st.name)}</div><div><b>${portalEscape(st.name)}</b><small>${R.levels.length>1?L.name+' test · ':''}${e.earnedCount}/16 badges${r.newSkills.length?` · <span style="color:var(--brand);font-weight:700">+${r.newSkills.length}</span>`:''}</small></div></div>
    <div class="sk">${skillsOf(L.id).map((s,si)=>{const isNew=r.newSkills.includes(s.id),had=r.had.includes(s.id),sc=s.videos.map(v=>r.scores[v.id]),pass=sc.every(x=>x>=rules.threshold);
      return `<div class="rsk"><div class="${isNew?'shine':''}" style="animation-delay:${.15*si+.1*ri}s">${badgeSVG(s,e,{pop:isNew})}</div><b>${portalEscape(s.name)}</b><small class="num ${isNew?'new':''}">${isNew?'New badge':had?'Already earned':pass?'Passed':'Not yet'} · ${sc.join('/')}</small></div>`}).join('')}</div>
    ${r.levels.map(id=>{const A=STAGES[LV[id].idx+1];return `<div class="lvup" style="--c:var(--t-${A.id});--cs:var(--t-${A.id}-soft)">${emblem(A,true)}<div><b>${portalEscape(st.name.split(' ')[0])} ${A.final?'completed all 16 skills':'earned the '+A.name+' badge'}</b><div class="muted" style="font-size:12px">All 4 ${LV[id].name} column skills done · awarded automatically</div></div></div>`}).join('')}
   </div>`}).join('')}</div>
   <div class="ch"><span class="muted grow" style="font-size:12px">Badges are already on each profile. Sharing with families is a separate step.</span><button class="btn" data-act="closeRes">Done</button>${roleKind()!=='admin'?`<button class="btn primary" data-act="notifyRes">Share new badges with families</button>`:''}</div></div></div>`}

function runSession(date,levelIds,ids,manual){
  if(!Array.isArray(levelIds))levelIds=[levelIds];
  const fail=message=>{toast(message);return false},scoped=new Set(visible().map(st=>st.id));
  if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||isNaN(D(date))||iso(D(date))!==date||!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length||!levelIds.length||new Set(levelIds).size!==levelIds.length)return fail('Choose a valid assessment collection, date and students.');
  for(const id of ids){const st=S(id);if(!st||!scoped.has(id)||!batchForStudent(st))return fail('Each student must be in your scope and have a valid training batch.');for(const lid of levelIds){if(!assessmentEligibility(st,lid).eligible)return fail('Only uncleared current or plus-one collections can be assessed.');if(manual&&videosOf(lid).some(v=>!Number.isFinite(manual[id]?.[v.id])||manual[id][v.id]<0||manual[id][v.id]>100))return fail('Every activity in the full collection needs a score from 0 to 100.');}}
  const before=new Map(ids.map(id=>[id,ev(S(id))]));
  const scoresBy={};
  ids.forEach(id=>{const st=S(id);levelIds.forEach(lid=>{const sc=manual?.[id]||genScores(st,lid,date,Math.random);scoresBy[id+'|'+lid]=sc;st.attempts.push({date,level:lid,scores:sc,batch:{...batchForStudent(st),days:[...batchForStudent(st).days]}})})});
  if(date>state.today)state.today=date;
  if(levelForDate(date)&&levelIds.includes(levelForDate(date).id))state.done[date]=true;
  invalidate();
  const rows=ids.flatMap(id=>{const b=before.get(id),a=ev(S(id));
    return levelIds.map((lid,li)=>({id,level:lid,scores:scoresBy[id+'|'+lid],newSkills:skillsOf(lid).filter(s=>!b.sk[s.id].earned&&a.sk[s.id].earned).map(s=>s.id),
      had:skillsOf(lid).filter(s=>b.sk[s.id].earned).map(s=>s.id),levels:li===levelIds.length-1?LEVELS.filter(L=>!b.lv[L.id]&&a.lv[L.id]).map(L=>L.id):[]}))});
  const nb=rows.reduce((x,r)=>x+r.newSkills.length,0),ups=rows.flatMap(r=>r.levels.map(l=>S(r.id).name.split(' ')[0]+' → '+LV[l].award));
  const names=levelIds.map(l=>LV[l].name).join(' + ');
  state.log.unshift({date,kind:levelIds[0],text:`${names} assessment recorded for ${ids.length} ${ids.length>1?'students':'student'}: ${nb} new skill ${nb===1?'badge':'badges'}${ups.length?'; level-ups: '+ups.join(', '):''}.`});
  ui.results={date,levels:levelIds,students:ids.length,rows};ui.prof=null;
  render();if(ups.length)confetti();return true}

/* ---------------- simulator ---------------- */
let sim={tab:'run',student:null,level:'spark',date:null,scores:null};
function simDates(levelId){const L=LV[levelId];const out=[{v:state.today,l:'Today, off-cycle (placement)'}];
  let s=state.today;for(let i=0;i<3;i++){s=nextDayFor(L.idx,i?addDays(s,1):s);out.push({v:s,l:fmt(s)+' · '+L.name+' day'})}return out}
function renderSim(){
  const el=document.getElementById('sim');if(el.hidden)return;
  const list=visible();
  if(!sim.student||!list.some(st=>st.id===sim.student))sim.student=list[0]?.id||null;
  const st=sim.student?S(sim.student):null;
  const options=st&&batchForStudent(st)?assessmentOptions(st):[];if(!options.some(option=>option.L.id===sim.level)){sim.level=options[0]?.L.id||null;sim.scores=null;sim.date=null}
  if(st&&sim.level&&!sim.scores)sim.scores=genScores(st,sim.level,sim.date||state.today,Math.random);
  const dates=sim.level?simDates(sim.level):[];if(!sim.date||!dates.some(d=>d.v===sim.date))sim.date=dates[0]?.v||null;
  let body='';
  if(sim.tab==='run'){const e=st?ev(st):null;
    body=st?`<p class="muted" style="margin:0">Assessment data is the only event that changes a badge. Current and plus-one collections include all four skills; cleared collections cannot be repeated.</p>
     <div class="row2"><div class="field"><label for="simStu">Student</label><select id="simStu">${list.map(s=>`<option value="${s.id}" ${s.id===st.id?'selected':''}>${portalEscape(s.name)}</option>`).join('')}</select></div>
      <div class="field"><label for="simLvl">Assessment</label><select id="simLvl">${options.map(option=>`<option value="${option.L.id}" ${option.L.id===sim.level?'selected':''}>${option.L.name}${option.kind==='plus-one'?' · Plus-one':''} · all ${option.skillIds.length} skills</option>`).join('')}</select></div></div>
     ${!options.length?'<div class="empty">No eligible assessment collections. Cleared collections cannot be repeated; a valid training batch is required.</div>':`<div class="field"><label for="simDate">Date</label><select id="simDate">${dates.map(d=>`<option value="${d.v}" ${d.v===sim.date?'selected':''}>${d.l}</option>`).join('')}</select></div>
     <div class="note">${portalEscape(st.name.split(' ')[0])}: ${lvlChip(e.level)} · ${e.earnedCount}/16 badges${sim.level&&assessmentEligibility(st,sim.level).kind==='plus-one'?' · Plus-one · full collection':''}</div>
     <div><div class="ch" style="margin-bottom:8px"><h3 class="grow">AI scores · pass mark ${rules.threshold}</h3><button class="btn sm" data-act="reroll">Re-roll</button><button class="btn sm" data-act="allpass">All pass</button></div>
     <div class="vids">${skillsOf(sim.level).map(s=>`<div><div class="eyebrow" style="margin:4px 0">${portalEscape(s.name)}${e.sk[s.id].earned?' · already earned':''}</div>${s.videos.map(v=>{const x=sim.scores[v.id];return `<div class="slider"><span>${v.label}</span><input type="range" min="0" max="100" value="${x}" data-score="${v.id}" aria-label="${v.label} score"><b class="num ${x>=rules.threshold?'p':'f'}" id="sv-${v.id.replace('.','-')}">${x}</b></div>`}).join('')}</div>`).join('')}</div></div>
     <button class="btn primary" data-act="submitSim">Submit to AI scoring</button>`}`:'<div class="empty">No students. Onboard one first.</div>'}
  else if(sim.tab==='onboard'){
    const coaches=coachList().filter(c=>roleKind()!=='assistant'||c.id===ui.role);
    body=`<p class="muted" style="margin:0">A new student starts with 0 badges. A transfer can take placement tests straight away.</p>
     <div class="field"><label for="obName">Name</label><input id="obName" type="text" value="Neel Varma" autocomplete="off"></div>
     <div class="row2"><div class="field"><label for="obAge">Age</label><input id="obAge" type="number" min="4" max="18" value="8"></div>
      <div class="field"><label for="obCoach">Coach</label><select id="obCoach">${coaches.map(c=>`<option value="${c.id}">${portalEscape(c.name)}</option>`).join('')}</select></div></div>
     <div class="field"><label for="obSkill">Prior skill (hidden from coach, drives simulated AI scores)</label><select id="obSkill"><option value="62">Beginner</option><option value="76" selected>Some coaching</option><option value="92">Strong transfer</option></select></div>
     <div class="radio" id="obPlace"><label class="on"><input type="radio" name="place" value="none" checked><span><b>Start at Spark</b><br><span class="muted">Waits for the next Spark day.</span></span></label>
      <label><input type="radio" name="place" value="placement"><span><b>Placement today</b><br><span class="muted">Records Spark and Scout tests now; whatever they pass becomes their starting point.</span></span></label></div>
     <button class="btn primary" data-act="onboard">Onboard student</button>`}
  else if(sim.tab==='rules'){
    body=`<div class="field"><label for="thr">Pass mark per video: <b class="num" id="thrV">${rules.threshold}</b></label><input id="thr" type="range" min="50" max="90" step="1" value="${rules.threshold}" style="accent-color:var(--brand)"></div>
     <div class="field"><label>Level badge rule</label><div class="radio">
      <label class="${rules.levelRule==='tier'?'on':''}"><input type="radio" name="lr" value="tier" ${rules.levelRule==='tier'?'checked':''}><span><b>Complete the column</b> (PSB sheet + workshop)<br><span class="muted">All 4 skills of a column and every column before it. A Spark kid who passes a Star skill keeps that skill badge but doesn't get Star until Scout is done.</span></span></label>
      <label class="${rules.levelRule==='count'?'on':''}"><input type="radio" name="lr" value="count" ${rules.levelRule==='count'?'checked':''}><span><b>Count badges</b> (Arun's note)<br><span class="muted">Any 4 skill badges = Scout, 8 = Star, 12 = Champ, 16 = all done.</span></span></label></div></div>
     <p class="note">Changing a rule replays every student's history, so you can compare the two. In the real product a badge already awarded would never be taken away.</p>
     <div class="field"><label>Scenario</label><div class="row2"><button class="btn" data-act="scenario" data-s="seed">Seeded academy</button><button class="btn" data-act="scenario" data-s="dry">4-athlete dry run</button></div></div>`}
  else body=`<div class="list log">${state.log.map(l=>`<div class="li"><span class="dot" style="background:${LV[l.kind]?`var(--t-${l.kind})`:'var(--subtle)'}"></span><div class="grow">${portalEscape(l.text)}<small>${fmt(l.date)}</small></div></div>`).join('')}</div>`;
  el.innerHTML=`<div class="sh"><div class="grow"><h2>Event Simulator</h2><div class="muted" style="font-size:12px">Feed events in and watch badges change</div></div><button class="x" data-act="closeSim" aria-label="Close simulator">${ic('close')}</button></div>
   <div class="tabs">${[['run','Assessment result'],['onboard','Onboard'],['rules','Rules'],['log','Event log']].map(([t,l])=>`<button class="tab ${sim.tab===t?'on':''}" data-act="stab" data-t="${t}">${l}</button>`).join('')}</div>
   <div class="sb">${body}</div>`}

/* ---------------- render ---------------- */
/* Navigation memory: a "back" link after jumping from one screen to another, and browser Back support. */
function markBack(){if(ui.view)ui.backTo={view:ui.view,scroll:typeof scrollY==='number'?scrollY:0}}
/* Pagination with a Full View option (Dec review #6). sig: when the list's filters change, go back to page 1. */
const PAGE_SIZE=10;
function pageOf(key,list,sig){ui.pages||={};ui.full||={};ui.pageSig||={};
 if(sig!==undefined&&ui.pageSig[key]!==sig){ui.pageSig[key]=sig;ui.pages[key]=0}
 const total=list.length;if(ui.full[key]||total<=PAGE_SIZE)return {key,rows:list,page:0,pages:1,total,full:!!ui.full[key]};
 const pages=Math.ceil(total/PAGE_SIZE),page=Math.min(Math.max(0,ui.pages[key]||0),pages-1);ui.pages[key]=page;
 return {key,rows:list.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE),page,pages,total,full:false}}
function pagedGroups(key,groups,itemsOf,sig){const pg=pageOf(key,groups.flatMap(itemsOf),sig),on=new Set(pg.rows);return {pg,groups:groups.map(g=>({g,rows:itemsOf(g).filter(x=>on.has(x))})).filter(x=>x.rows.length)}}
function pagerHTML(pg,inModal=false){if(pg.total<=PAGE_SIZE)return '';const m=inModal?' data-m="1"':'',k=pg.key;
 if(pg.full)return `<nav class="pager" aria-label="Pages"><span class="pager-info">Showing all <b class="num">${pg.total}</b></span><button class="btn sm pager-mode" data-act="fullView" data-k="${k}"${m}>${ic('rows',13)}Paged View</button></nav>`;
 const from=pg.page*PAGE_SIZE+1,to=Math.min(pg.total,from+PAGE_SIZE-1),nums=[];
 for(let i=0;i<pg.pages;i++){if(i===0||i===pg.pages-1||Math.abs(i-pg.page)<=1)nums.push(i);else if(nums[nums.length-1]!=='…')nums.push('…')}
 return `<nav class="pager" aria-label="Pages"><span class="pager-info">Showing <b class="num">${from}–${to}</b> of <b class="num">${pg.total}</b></span><div class="pager-btns"><button class="pager-btn" data-act="page" data-k="${k}" data-p="${pg.page-1}"${m} ${pg.page===0?'disabled':''} aria-label="Previous page">‹</button>${nums.map(i=>i==='…'?'<span class="pager-gap" aria-hidden="true">…</span>':`<button class="pager-btn ${i===pg.page?'on':''}" data-act="page" data-k="${k}" data-p="${i}"${m} ${i===pg.page?'aria-current="page"':''} aria-label="Page ${i+1}">${i+1}</button>`).join('')}<button class="pager-btn" data-act="page" data-k="${k}" data-p="${pg.page+1}"${m} ${pg.page>=pg.pages-1?'disabled':''} aria-label="Next page">›</button></div><button class="btn sm pager-mode" data-act="fullView" data-k="${k}"${m}>${ic('cards',13)}Full View</button></nav>`}
function backLinkHTML(){const b=ui.backTo;if(!b||b.view===ui.view)return '';const label=navItems().find(i=>i[0]===b.view)?.[1];return label?`<button class="back-link" data-act="goBack">${ic('back',14)}Back to ${portalEscape(label)}</button>`:''}
let navLast=null,navPopping=false;
function portalSyncHistory(){if(typeof history==='undefined'||!history.replaceState)return;const snap={view:ui.view,filter:ui.filter,venueF:ui.venueF,coachF:ui.coachF,planDay:ui.planDay||null,backTo:ui.backTo||null};
 try{if(navPopping||!navLast||navLast.view===snap.view)history.replaceState({...snap,scroll:history.state?.scroll||0},'');else{history.replaceState({...navLast,scroll:scrollY},'');history.pushState(snap,'')}}catch(_){}
 navPopping=false;navLast=snap}
window.addEventListener('popstate',e=>{const s=e.state;if(!s||!s.view||!navItems().some(i=>i[0]===s.view))return;navPopping=true;
 Object.assign(ui,{view:s.view,filter:s.filter??'all',venueF:s.venueF??'all',coachF:s.coachF??'all',planDay:s.planDay??ui.planDay,backTo:s.backTo||null,prof:null,insight:null,skill:null,coachProf:null,plannerPicker:null,form:null});
 render();requestAnimationFrame(()=>scrollTo(0,s.scroll||0))});
function render(){
  renderNav();renderAcct();
  const v={overview:vOverview,students:vStudents,team:vTeam,venues:vVenues,planner:vPlanner,dayplan:vDayPlan,curriculum:vCurriculum,mapping:vMapping,settings:vSettings}[ui.view];
  const main=document.getElementById('main'),ae=document.activeElement,fid=ae&&ae.id&&/INPUT/.test(ae.tagName)&&ae.type!=='checkbox'?ae.id:null,fpos=fid?ae.selectionStart:0;
  const ll=document.getElementById('libList'),lsc=ll?ll.scrollTop:0;
  main.innerHTML=v();
  if(fid){const el=document.getElementById(fid);if(el){el.focus();try{el.setSelectionRange(fpos,fpos)}catch(_){}}}
  const ll2=document.getElementById('libList');if(ll2)ll2.scrollTop=lsc;
  renderModal();renderSim();portalDecorate();renderNotif();portalSyncHistory()}
let undoAction=null;
function toast(t,undo){const el=document.createElement('div');el.textContent=t;if(undo){undoAction=undo;const b=document.createElement('button');b.className='toast-undo';b.dataset.act='undo';b.textContent='Undo';el.append(' ',b)}document.getElementById('toast').appendChild(el);setTimeout(()=>el.remove(),undo?6000:2600)}
function removeSkillSet(id){const i=SKILLS.findIndex(s=>s.id===id),st=SKILLS[i];if(!st||!st.custom)return false;const skills=MAP[id]||[];SKILLS.splice(i,1);delete SK[id];delete MAP[id];if(ui.mapSel===id)ui.mapSel=(SKILLS.find(s=>s.tier===st.tier)||SKILLS[0]).id;invalidate();
 return ()=>{SKILLS.splice(i,0,st);SK[id]=st;MAP[id]=skills;ui.mapSel=id;invalidate()}}
function removeLibrarySkill(kid){const i=LIB.findIndex(k=>k.id===kid),k=LIB[i];if(!k||setsUsing(kid).length)return false;LIB.splice(i,1);delete LK[kid];delete LIBN[k.name];
 return ()=>{LIB.splice(i,0,k);LK[kid]=k;LIBN[k.name]=kid}}
function notify(st){const u=unNotified(st);u.forEach(t=>st.notified.push(t.kind+':'+t.id));if(u.length)state.log.unshift({date:state.today,kind:'info',text:`Shared ${u.length} ${u.length>1?'badges':'badge'} with ${st.name}'s family (WhatsApp, simulated).`});return u.length}

function renderAcct(){const k=roleKind(),M=me();
  document.getElementById('acctBtn').innerHTML=`<span class="av k-${k}">${k==='admin'?'PSB':coachFace(M)}</span><span class="t"><b>${portalEscape(M.name)}</b><small>${M.title} · <u>Switch view</u></small></span>${ic('chev',13)}`;
  const item=(id,name,sub,kind)=>`<button role="menuitem" class="${ui.role===id?'on':''}" data-act="asRole" data-id="${id}"><span class="av k-${kind}">${kind==='admin'?'PSB':coachFace(CO[id])}</span><span class="grow"><b>${portalEscape(name)}</b><small>${portalEscape(sub)}</small></span>${ui.role===id?`<span class="ck">${ic('check')}</span>`:''}</button>`;
  document.getElementById('acctMenu').innerHTML=`<div class="eyebrow">Academy account</div>${item('admin',ACADEMY.name,ACADEMY.desc,'admin')}
   <div class="eyebrow">Head coach</div>${COACHES.filter(c=>c.role==='head').map(c=>item(c.id,c.name,'All venues · assigns players','head')).join('')}
   <div class="eyebrow">Coaches</div>${coachList().map(c=>item(c.id,c.name,c.venues.map(v=>VE[v].name).join(' · '),'assistant')).join('')}`}
function setAcctMenu(open){const m=document.getElementById('acctMenu');m.hidden=!open;document.getElementById('acctBtn').setAttribute('aria-expanded',open)}
function setSim(open){const el=document.getElementById('sim');el.hidden=!open;document.getElementById('simBtn').setAttribute('aria-pressed',open);if(open)renderSim()}

document.addEventListener('click',e=>{
  if(!e.target.closest('.acct'))setAcctMenu(false);
  if(!e.target.closest('.notif'))setNotif(false);
  if(e.target.id==='modal'){portalCloseModal();return}
  const a=e.target.closest('[data-act]');if(!a)return;const d=a.dataset;if(d.notif){notifSeen.add(d.notif);renderNotif()}
  switch(d.act){
    case 'view':ui.view=d.v;ui.backTo=null;render();scrollTo(0,0);break;
    case 'goBack':{const b=ui.backTo;if(!b)break;ui.backTo=null;ui.view=b.view;render();requestAnimationFrame(()=>scrollTo(0,b.scroll||0));break}
    case 'clearVenue':ui.venueF='all';render();break;
    case 'clearCoach':ui.coachF='all';render();break;
    case 'clearQ':ui.q='';render();break;
    case 'filter':ui.filter=d.f;render();break;
    case 'prof':{if(e.target.closest('select'))return;const from=!document.getElementById('modal').hidden&&ui.insight?{kind:'insight',insight:ui.insight}:!document.getElementById('modal').hidden&&ui.coachProf?{kind:'coach',id:ui.coachProf}:null;ui.insight=null;ui.coachProf=null;if(openProfile(d.id)&&from)ui.prof.from=from;else if(ui.prof)ui.prof.from=null;renderModal();break}
    case 'close':ui.prof=null;renderModal();break;
    case 'ptab':swapProfileTab(d.t);break;
    case 'sortCol':if(ui.sort===d.s)ui.sortRev=!ui.sortRev;else{ui.sort=d.s;ui.sortRev=false}render();break;
    case 'insightSort':if(ui.insight){ui.insight={...ui.insight,sort:d.s};swapModalParts(['.insight-dialog>.db'])?.querySelector(`[data-act="insightSort"][data-s="${d.s}"]`)?.focus()}break;
    case 'page':case 'fullView':{ui.pages||={};ui.full||={};if(d.act==='page')ui.pages[d.k]=Number(d.p)||0;else{ui.full[d.k]=!ui.full[d.k];ui.pages[d.k]=0}
     if(d.m){const dlg=swapModalParts(['.insight-dialog>.db']);if(dlg){dlg.scrollTop=0;dlg.querySelector('.db').scrollTop=0}}else{render();const top=document.querySelector(`[data-pager-anchor="${d.k}"]`);if(top&&top.getBoundingClientRect().top<0)top.scrollIntoView({block:'start'})}
     document.querySelector(`${d.m?'#modal ':''}.pager [data-act="${d.act}"]${d.act==='page'?'[aria-current="page"]':''}`)?.focus({preventScroll:true});break}
    case 'profBack':{const f=ui.prof?.from;ui.prof=null;if(f?.kind==='insight')ui.insight=f.insight;else if(f?.kind==='coach'&&CO[f.id])ui.coachProf=f.id;renderModal();break}
    case 'attOpen':ui.prof.att=ui.prof.att===d.k?null:d.k;renderModal();break;
    case 'selSkill':ui.prof.sel=d.s;portalOpenSkill(d.s,ui.prof.id);break;
    case 'book':{if(plannerBookStudent(d.id,d.d)){toast(`Added full collection to ${levelForDate(d.d).name} day, ${fmt(d.d)}`);render()}else toast('This collection is cleared, outside plus-one eligibility, or has no valid batch.');break}
    case 'notify':{const n=notify(S(d.id));toast(`Shared ${n} ${n>1?'badges':'badge'} with the family`);render();break}
    case 'notifyAll':{let n=0;visible().forEach(s=>n+=notify(s));toast(`Shared ${n} badges with families`);render();break}
    case 'notifyRes':{let n=0;ui.results.rows.forEach(r=>n+=notify(S(r.id)));ui.results=null;toast(n?`Shared ${n} new badges with families`:'No new badges to share');render();break}
    case 'closeRes':ui.results=null;render();break;
    case 'plan':setNotif(false);if(ui.view!=='planner')markBack();ui.view='planner';ui.planDay=d.d;ui.prof=null;ui.venueMove=null;render();break;
    case 'pickerStep':{const p=ui.plannerPicker;if(!p||!['venue','coach','batch'].includes(d.step))break;if(d.step==='coach'&&roleKind()==='assistant')break;p[d.step]=d.v;if(d.step==='venue'){p.coach=roleKind()==='assistant'?ui.role:'all';p.batch='all'}if(d.step==='coach')p.batch='all';
      if(p.coach!=='all'&&!pickerCoaches(p).some(c=>c.id===p.coach))p.coach='all';if(p.batch!=='all'&&!pickerBatches(p).some(b=>b.id===p.batch))p.batch='all';renderModal();document.querySelector(`#modal [data-act="pickerStep"][data-step="${d.step}"][data-v="${d.v}"]`)?.focus();break}
    case 'pickerSelectRecommended':{const p=ui.plannerPicker;if(!p)break;const rec=pickerRecommended(p);rec.forEach(st=>p.ids.add(st.id));renderModal();toast(`${rec.length} recommended ${rec.length===1?'student':'students'} selected`);break}
    case 'venueMoveOpen':if(roleKind()!=='assistant'){ui.venueMove={from:d.from,venue:d.v,on:ui.planDay,value:venueMoves()[d.from]?.[d.v]||'',error:''};render();document.getElementById('venueMoveDate')?.focus()}break;
    case 'venueMoveCancel':ui.venueMove=null;render();break;
    case 'venueMoveSave':{const m=ui.venueMove;if(!m)break;const value=document.getElementById('venueMoveDate')?.value||'',r=moveVenueDate(m.from,m.venue,value);if(r.ok){ui.venueMove=null;render();toast(`${r.level.name} at ${VE[m.venue].name} moved to ${fmt(value)}${r.carried?` · ${r.carried} ${r.carried===1?'student':'students'} moved with it`:''}`)}else{m.value=value;m.error=r.error;render();document.getElementById('venueMoveDate')?.focus()}break}
    case 'venueMoveUndo':{const r=moveVenueDate(d.from,d.v,d.from);if(r.ok){ui.venueMove=null;ui.planDay=d.from;render();toast(`${VE[d.v].name} is back on ${fmt(d.from)}`)}else toast(r.error);break}
    case 'addAll':{const r=recommend(ui.planDay).rec.map(x=>x.s.id);if(plannerSaveAssignments(ui.planDay,[...plannerRoster(ui.planDay).map(st=>st.id),...r]))render();break}
    case 'addPlannerStudents':plannerOpenPicker();break;
    case 'closePlannerPicker':ui.plannerPicker=null;renderModal();break;
    case 'savePlannerStudents':{const p=ui.plannerPicker;if(p&&plannerSaveAssignments(p.date,[...p.ids])){ui.plannerPicker=null;render();toast('Assessment students saved')}else toast('Eligibility changed. Reopen Add students to review the collection.');break}
    case 'removePlannerStudent':if(plannerRemoveStudent(ui.planDay,d.id)){render();toast('Student removed from assessment')}break;
    case 'plannerHistory':openProfile(d.id,'history');break;
    case 'runPlan':{const day=ui.planDay;runSession(day,levelForDate(day).id,state.plans[day]);break}
    case 'notifReadAll':alertsFor().forEach(x=>notifSeen.add(notifKey(x)));renderNotif();break;
    case 'toggleFilters':ui.filtersOpen=!ui.filtersOpen;render();break;
    case 'absent':{ui.absent.has(d.id)?ui.absent.delete(d.id):ui.absent.add(d.id);const ctx=dayContext();if(sessionOf(ctx.batch))updateSession(ctx);render();break}
    case 'openSim':setSim(document.getElementById('sim').hidden);break;
    case 'closeSim':setSim(false);break;
    case 'drillDone':{const ctx=dayContext();if(!ctx.drills.has(d.s))break;updateSession(ctx,d.s,x=>{x.executed=a.checked;if(!x.executed)x.rating=null});render();break}
    case 'drillRate':{const ctx=dayContext(),v=Number(d.v);if(!ctx.drills.has(d.s)||!(Number.isInteger(v)&&v>=1&&v<=5))break;updateSession(ctx,d.s,x=>{if(x.executed)x.rating=x.rating===v?null:v});render();break}
    case 'neededOnly':ui.neededOnly=d.v==='1';render();break;
    case 'acctMenu':setAcctMenu(document.getElementById('acctMenu').hidden);break;
    case 'asRole':ui.backTo=null;ui.coachProf=null;agent.log=[];agent.pending=null;ui.statusVenue=null;ui.dayBatch=null;ui.plannerBatch='all';ui.plannerPicker=null;ui.venueMove=null;portalRememberRole(d.id);ui.skill=null;ui.insight=null;ui.role=d.id;ui.filter='all';ui.coachF='all';ui.venueF='all';ui.absent=new Set();ui.prof=null;ui.form=null;sim.student=null;sim.scores=null;setAcctMenu(false);
      if(roleKind()==='assistant'&&ui.group==='coach')ui.group='venue';render();toast('Now viewing as '+me().name);break;
    case 'group':ui.group=d.g;render();break;
    case 'curSel':portalOpenSkill(d.s);break;
    case 'badgeDetail':portalOpenSkill(d.s);break;
    case 'closeSkill':ui.skill=null;renderModal();break;
    case 'closeInsight':ui.insight=null;renderModal();break;
    case 'insight':ui.insight={kind:d.kind,coach:d.coach,venue:d.venue||null,month:d.month||monthKey(state.today),skill:d.s};renderModal();break;
    case 'overviewPlayers':setNotif(false);if(ui.view!=='students')markBack();ui.view='students';ui.filter=d.f||'all';ui.q='';ui.venueF=d.venue&&VE[d.venue]?d.venue:'all';ui.coachF='all';render();scrollTo(0,0);break;
    case 'chartGroup':ui.chartGroup=d.g==='venue'?'venue':'coach';render();document.querySelector(`[data-act="chartGroup"][data-g="${ui.chartGroup}"]`)?.focus();break;
    case 'coachProf':if(CO[d.id]){ui.coachProf=d.id;renderModal()}break;
    case 'closeCoach':ui.coachProf=null;renderModal();break;
    case 'coachPlayers':{const c=CO[d.id];ui.coachProf=null;if(ui.view!=='students')markBack();ui.view='students';ui.filter=['pace','attention'].includes(d.f)?d.f:'all';ui.q='';ui.venueF='all';ui.coachF=c&&c.role!=='head'&&roleKind()!=='assistant'?c.id:'all';render();scrollTo(0,0);break}
    case 'notifMenu':{const m=document.getElementById('notifMenu');if(m.hidden)renderNotif();setNotif(m.hidden);if(!m.hidden)m.querySelector('button')?.focus();break}
    case 'setTheme':{const st=S(d.id);if(st&&THEMES[d.t]){st.theme=d.t==='classic'?undefined:d.t;renderModal();document.querySelector(`#modal [data-act="setTheme"][data-t="${d.t}"]`)?.focus()}break}
    case 'printReport':document.body.classList.add('print-report');window.print();setTimeout(()=>document.body.classList.remove('print-report'),500);break;
    case 'agentToggle':setAgent(!agent.open);break;
    case 'agentClose':setAgent(false);break;
    case 'agentClear':agent.log=[];agent.pending=null;agent.follow=null;renderAgent();document.getElementById('agentInput')?.focus();break;
    case 'agentAsk':agentAsk(d.q);break;
    case 'agentAddAll':{const p=agent.pending;if(!p)break;const ids=p.ids.filter(id=>visible().some(s=>s.id===id));if(plannerSaveAssignments(p.date,[...(state.plans[p.date]||[]),...ids])){agent.pending=null;agent.log.push({who:'bot',html:`<p>Done. ${ids.length} ${ids.length===1?'student':'students'} added to the ${levelForDate(p.date).name} assessment on <b>${fmt(p.date)}</b>.</p><button class="btn sm" data-act="plan" data-d="${p.date}">Review in planner</button>`});render();renderAgent();toast(`${ids.length} added to ${fmt(p.date)}`)}else toast('Eligibility changed. Open the planner to review.');break}
    case 'agentOpen':{const v=['students','planner','overview','dayplan'].includes(d.v)?d.v:'students';if(v==='overview'&&roleKind()==='assistant')break;ui.view=v;if(v==='students'){ui.filter=d.f||'all';ui.q='';ui.coachF='all';ui.venueF=d.venue&&VE[d.venue]?d.venue:'all'}render();scrollTo(0,0);break}
    case 'resetFilters':ui.filter='all';ui.q='';ui.venueF='all';ui.coachF='all';render();break;
    case 'playVid':toast(`Sample clip · ${d.l} (the real recording plays here)`);break;
    case 'mapSel':ui.mapSel=d.s;render();break;
    case 'delSet':{const name=SK[d.s]?.name,undo=removeSkillSet(d.s);if(undo){render();toast(`${name} removed`,()=>{undo();render()})}break}
    case 'delSkill':{const name=LK[d.k]?.name,undo=removeLibrarySkill(d.k);if(undo){render();toast(`${name} deleted from the library`,()=>{undo();render()})}break}
    case 'undo':if(undoAction){const u=undoAction;undoAction=null;u();a.closest('#toast > div')?.remove()}break;
    case 'map':{const m=MAP[ui.mapSel]||(MAP[ui.mapSel]=[]);if(!m.includes(d.k))m.push(d.k);render();toast(`${LK[d.k].name} → ${SK[ui.mapSel].name}`);break}
    case 'unmap':{const m=MAP[ui.mapSel]||[];const i=m.indexOf(d.k);if(i>=0)m.splice(i,1);render();break}
    case 'libCat':ui.libCat=d.c;render();break;
    case 'newSkill':{const n=document.getElementById('newSkill').value.trim();if(!n){document.getElementById('newSkill').focus();break}
      const k={id:'k'+LIB.length,name:n,cat:document.getElementById('newCat').value};LIB.push(k);LK[k.id]=k;LIBN[n]=k.id;(MAP[ui.mapSel]=MAP[ui.mapSel]||[]).push(k.id);
      ui.libQ='';render();toast(`New skill “${n}” added to ${SK[ui.mapSel].name}`);break}
    case 'newSet':{const L=LV[d.col],id='set'+Date.now();
      const st={id,custom:true,tier:d.col,name:'New '+L.name+' skill set',abbr:'NS',std:'Standard to be agreed with PSB',order:SKILLS.length,videos:[{id:id+'.v1',label:'Video 1'}]};
      SKILLS.push(st);SK[id]=st;MAP[id]=[];ui.mapSel=id;invalidate();render();toast('New skill set added. Add skills from the library.');break}
    case 'more':ui.more.has(d.id)?ui.more.delete(d.id):ui.more.add(d.id);render();break;
    case 'layout':ui.layout=d.l;render();break;
    case 'venueGo':if(ui.view!=='students')markBack();ui.view='students';ui.venueF=d.v;ui.group='coach';ui.filter='all';render();scrollTo(0,0);break;
    case 'addBatch':if(roleKind()!=='assistant'){ui.form={type:'batch'};renderModal()}break;
    case 'editBatch':if(roleKind()!=='assistant'&&(state.batches||[]).some(b=>b.id===d.id)){ui.form={type:'batch',id:d.id};renderModal()}break;
    case 'saveBatch':{if(roleKind()==='assistant')break;const result=saveBatch({name:document.getElementById('bName').value,coachId:document.getElementById('bCoach').value,venue:document.getElementById('bVenue').value,start:document.getElementById('bStart').value,end:document.getElementById('bEnd').value,days:[...document.querySelectorAll('[name=bDay]:checked')].map(el=>+el.value)},ui.form?.id);if(result.ok){ui.form=null;render();toast('Training batch saved')}else document.getElementById('batchFormError').textContent=result.error;break}
    case 'addPlayer':ui.form={type:'player'};renderModal();setTimeout(()=>document.getElementById('fName')?.focus(),30);break;
    case 'addCoach':ui.form={type:'coach'};renderModal();setTimeout(()=>document.getElementById('fName')?.focus(),30);break;
    case 'closeForm':ui.form=null;renderModal();break;
    case 'saveForm':{const name=document.getElementById('fName').value.trim();if(!name){document.getElementById('fName').focus();toast('Enter a name first');break}
      if(ui.form.type==='player'){const selectedBatch=(state.batches||[]).find(b=>b.id===document.getElementById('fPlayerBatch').value);if(!selectedBatch||selectedBatch.coachId!==document.getElementById('fCoach').value||selectedBatch.venue!==document.getElementById('fVenue').value||(roleKind()==='assistant'&&selectedBatch.coachId!==ui.role)){toast('Choose a valid training batch for this coach and venue.');break}const coachId=document.getElementById('fCoach').value,venue=document.getElementById('fVenue').value,age=+document.getElementById('fAge').value||8;
        const st={id:'n'+Date.now(),name,age,coachId,venue,batchId:selectedBatch.id,joined:state.today,ability:70+Math.round(Math.random()*12),weak:null,attempts:[],notified:[],note:'New this week',...(validPhoto(ui.form.photo)?{photo:ui.form.photo}:{})};
        state.students.push(st);ui.reveal=st.id;invalidate();state.log.unshift({date:state.today,kind:'info',text:`Added ${name} at ${VE[venue].name} under ${CO[coachId].name}: starts at Spark, 0 skill badges.`});
        ui.form=null;ui.filter='all';ui.q='';render();toast(`${name} added · starts at Spark`)}
      else{const role=document.querySelector('input[name=frole]:checked').value,venues=[...document.querySelectorAll('input[name=fven]:checked')].map(x=>x.value);
        const batchStart=document.getElementById('fBatchStart').value,batchEnd=document.getElementById('fBatchEnd').value;if(role==='assistant'&&(!batchStart||!batchEnd||batchStart>=batchEnd)){toast('Choose a valid batch start and end time.');break}
        const c={id:'c'+Date.now(),name,role,title:role==='head'?'Head coach':'Coach',venues:role==='head'?VENUES.map(v=>v.id):(venues.length?venues:['mal']),batch:role==='head'?'All venues':(document.getElementById('fBatch').value.trim()||'Batch to be set'),joined:state.today,...(validPhoto(ui.form.photo)?{photo:ui.form.photo}:{})};
        COACHES.push(c);CO[c.id]=c;if(c.role==='assistant')state.batches.push({id:'batch-'+c.id+'-'+c.venues[0],name:document.getElementById('fBatch').value.trim()||'First training batch',coachId:c.id,venue:c.venues[0],days:[1,3,5],start:batchStart,end:batchEnd});state.log.unshift({date:state.today,kind:'info',text:`Added ${c.title.toLowerCase()} ${name}.`});
        ui.form=null;render();toast(`${name} added as ${c.title.toLowerCase()}`)}
      break}
    case 'stab':sim.tab=d.t;renderSim();break;
    case 'reroll':sim.scores=null;renderSim();break;
    case 'allpass':Object.keys(sim.scores).forEach(k=>sim.scores[k]=Math.max(sim.scores[k],rules.threshold+4));renderSim();break;
    case 'submitSim':{const st=S(sim.student);if(!st||!sim.level||!sim.scores)break;runSession(sim.date,sim.level,[st.id],{[st.id]:{...sim.scores}});sim.scores=null;renderSim();break}
    case 'onboard':{
      const name=document.getElementById('obName').value.trim()||'New student',age=+document.getElementById('obAge').value||8,coachId=document.getElementById('obCoach').value,ability=+document.getElementById('obSkill').value;
      if(!CO[coachId]||CO[coachId].role!=='assistant'||(roleKind()==='assistant'&&coachId!==ui.role)){toast('Choose a coach within your assigned scope.');break}
      const place=document.querySelector('input[name=place]:checked').value;
      const firstBatch=(state.batches||[]).find(b=>b.coachId===coachId);if(!firstBatch){toast('Create a training batch for this coach before onboarding.');break}
      const st={id:'n'+Date.now(),name,age,coachId,venue:firstBatch.venue,batchId:firstBatch.id,joined:state.today,ability:ability+Math.round(Math.random()*6-3),weak:null,attempts:[],notified:[],note:place==='placement'?'Placement tests on joining':''};
      state.students.push(st);invalidate();state.log.unshift({date:state.today,kind:'info',text:`Onboarded ${name} under ${CO[coachId].name}: 0 badges, starts at Spark.`});
      if(place==='placement'){runSession(state.today,['spark','scout'],[st.id]);toast(`${name} placed with ${ev(st).earnedCount} badges from placement tests`)}
      else{toast(`${name} onboarded with 0 badges`);sim.student=st.id;sim.scores=null;render()}
      break}
    case 'scenario':state=d.s==='dry'?dryRun():seeded();sim.level='spark';sim.date=null;invalidate();ui.prof=null;ui.results=null;ui.planDay=null;ui.dayBatch=null;ui.plannerBatch='all';ui.absent=new Set();sim.student=null;sim.scores=null;
      if(d.s==='dry'){ui.role='c1';ui.view='students'}
      toast(d.s==='dry'?'Dry run loaded: 4 athletes at 0 badges':'Seeded academy loaded');render();break;
  }});
document.addEventListener('change',e=>{const t=e.target;
  if(t.id==='fPhoto'||t.dataset.photoStudent){const file=t.files?.[0];if(!file)return;readPhoto(file).then(url=>{if(t.id==='fPhoto'){if(!ui.form)return;ui.form.photo=url;const prev=document.getElementById('fPhotoPreview');if(prev)prev.innerHTML=`<img class="face-photo" src="${url}" alt="">`}else{const st=S(t.dataset.photoStudent);if(!st||!visible().some(x=>x.id===st.id))return;st.photo=url;render();toast('Photo updated')}}).catch(err=>toast(err.message));return}
  if(t.dataset.photoCoach){const file=t.files?.[0],c=CO[t.dataset.photoCoach];if(!file||!c||(roleKind()==='assistant'&&ui.role!==c.id))return;readPhoto(file).then(url=>{c.photo=url;render();toast(`Photo updated for ${c.name}`)}).catch(()=>toast('Choose a PNG, JPEG or WebP image.'));return}
  if(t.id==='statusVenue'){ui.statusVenue=t.value==='all'?null:t.value;render();document.getElementById('statusVenue')?.focus();return}
  if(t.id==='agentStart'){try{sessionStorage.setItem(agentKey,t.checked?'1':'0')}catch(_){}toast(t.checked?'The PSB agent will open first':'The full portal opens first');return}
  if(t.id==='dayBatch'){ui.dayBatch=t.value;render();document.getElementById('dayBatch')?.focus();return}
  if(t.id==='plannerBatch'){ui.plannerBatch=t.value;render();document.getElementById('plannerBatch')?.focus();return}
  if(t.id==='pickerBatch'&&ui.plannerPicker){ui.plannerPicker.batch=t.value;renderModal();document.getElementById('pickerBatch')?.focus();return}
  if(t.id==='fCoach'||t.id==='fVenue'){syncPlayerBatches();return}
  if(t.dataset.studentBatch){if(assignStudentBatch(t.dataset.studentBatch,t.value)){render();toast('Player batch updated')}return}
  if(t.dataset.plannerStudent){const p=ui.plannerPicker;if(!p||!visible().some(st=>st.id===t.dataset.plannerStudent))return;if(!plannerCompleted(S(t.dataset.plannerStudent),p.date)&&(!levelForDate(p.date,S(t.dataset.plannerStudent).venue)||!assessmentEligibility(S(t.dataset.plannerStudent),levelForDate(p.date).id).eligible||!batchForStudent(S(t.dataset.plannerStudent))))return;if(plannerCompleted(S(t.dataset.plannerStudent),p.date)&&(state.plans[p.date]||[]).includes(t.dataset.plannerStudent))return;t.checked?p.ids.add(t.dataset.plannerStudent):p.ids.delete(t.dataset.plannerStudent);document.getElementById('plannerPickerCount').textContent=p.ids.size+' selected';return}
  if(t.dataset.plan){if(roleKind()!=='admin')return;PLAN.days[t.dataset.l][t.dataset.plan]=+t.value;ui.planDay=null;render();toast(`${LV[t.dataset.l].name} day is now the ${dayLabel(t.dataset.l)}`);return}
  if(t.name==='fifth'){if(roleKind()!=='admin')return;PLAN.fifth=t.value;render();toast('5th week setting saved');return}
  if(t.name==='pmode')return;
  if(t.id==='pNotice'){if(roleKind()!=='admin')return;PLAN.notice=Math.max(1,Math.min(30,+t.value||15));render();toast(`Parents notified ${PLAN.notice} days ahead`);return}
  if(t.id==='libFree'){ui.libFree=t.checked;render();return}
  if(t.id==='mapName'){const v=t.value.trim();if(v){SK[ui.mapSel].name=v;render();toast('Skill set renamed')}return}
  if(t.id==='mapCol'){moveSet(ui.mapSel,t.value);return}
  if(t.id==='pVenue'){ui.venueF=t.value;render();return}
  if(t.id==='pCoach'){ui.coachF=t.value;render();return}
  if(t.id==='pSort'){ui.sort=t.value;ui.sortRev=false;render();return}
  if(t.name==='frole'){document.querySelectorAll('#fRole label').forEach(l=>l.classList.toggle('on',l.contains(document.querySelector('input[name=frole]:checked'))));return}
  if(t.dataset.coach){const st=S(t.dataset.coach),batch=(state.batches||[]).find(b=>b.coachId===t.value&&b.venue===st.venue);if(!batch||!assignStudentBatch(st.id,batch.id)){toast('This coach needs a training batch at the player’s venue.');render();return}toast(`${st.name} assigned to ${CO[t.value].name}`);render();return}
  if(t.dataset.pick)return;
  if(t.id==='simStu'){sim.student=t.value;sim.scores=null;renderSim()}
  if(t.id==='simLvl'){sim.level=t.value;sim.scores=null;sim.date=null;renderSim()}
  if(t.id==='simDate'){sim.date=t.value}
  if(t.name==='lr'){rules.levelRule=t.value;invalidate();toast('Level rule changed: every badge replayed');render()}
  if(t.name==='place'){document.querySelectorAll('#obPlace label').forEach(l=>l.classList.toggle('on',l.contains(document.querySelector('input[name=place]:checked'))))}
  if(t.id==='thr'){rules.threshold=+t.value;invalidate();toast(`Pass mark set to ${rules.threshold}: badges replayed`);render()}});
document.addEventListener('input',e=>{const t=e.target;
  if(t.dataset.reportNote){const st=S(t.dataset.reportNote);if(st)st.reportNote=t.value.slice(0,400);return}
  if(t.id==='plannerStudentSearch'&&ui.plannerPicker){const pos=t.selectionStart;ui.plannerPicker.query=t.value;renderModal();const search=document.getElementById('plannerStudentSearch');search.focus();try{search.setSelectionRange(pos,pos)}catch(_){}return}
  if(t.id==='libQ'){ui.libQ=t.value;render();return}
  if(t.id==='q'){ui.q=t.value;render()}
  if(t.dataset.score){const x=+t.value;sim.scores[t.dataset.score]=x;const b=document.getElementById('sv-'+t.dataset.score.replace('.','-'));b.textContent=x;b.className='num '+(x>=rules.threshold?'p':'f')}
  if(t.id==='thr'){document.getElementById('thrV').textContent=t.value}});
document.addEventListener('submit',e=>{if(e.target.id==='agentForm'){e.preventDefault();const i=document.getElementById('agentInput');agentAsk(i.value);}});
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.matches&&e.target.matches('[role=button][data-act=prof]')){openProfile(e.target.dataset.id);return}
  const tabEl=e.target.closest?.('.profile-tabs [role="tab"]');
  if(tabEl&&['ArrowRight','ArrowLeft','Home','End'].includes(e.key)){const tabs=[...tabEl.parentNode.querySelectorAll('[role="tab"]')],i=tabs.indexOf(tabEl),j=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;e.preventDefault();swapProfileTab(tabs[j].dataset.t);return}
  if(e.key==='Escape'){setAcctMenu(false);const notifOpen=!document.getElementById('notifMenu')?.hidden;setNotif(false);if(ui.plannerPicker||ui.skill||ui.insight||ui.coachProf||ui.results||ui.prof||ui.form){portalCloseModal()}else if(notifOpen)document.getElementById('notifBtn')?.focus();else if(agent.open)setAgent(false);else setSim(false)}});


function moveSet(id,col){const st=SK[id];if(!st||st.tier===col)return;st.tier=col;invalidate();render();toast(`${st.name} moved to the ${LV[col].name} badge · badges replayed`)}
let drag=null;
document.addEventListener('dragstart',e=>{const el=e.target.closest&&e.target.closest('[data-drag]');if(!el)return;drag={type:el.dataset.drag,id:el.dataset.id};e.dataTransfer.effectAllowed='move';try{e.dataTransfer.setData('text/plain',drag.id)}catch(_){}el.classList.add('dragging')});
document.addEventListener('dragend',e=>{document.querySelectorAll('.dragging,.over').forEach(x=>x.classList.remove('dragging','over'));drag=null});
const dropTarget=e=>{if(!drag)return null;const el=e.target.closest&&e.target.closest('[data-drop]');if(!el)return null;
  if(drag.type==='skill'){const s=e.target.closest('[data-drop=set]');return s}
  return e.target.closest('[data-drop=col]')};
document.addEventListener('dragover',e=>{const t=dropTarget(e);document.querySelectorAll('.over').forEach(x=>x!==t&&x.classList.remove('over'));if(t){e.preventDefault();t.classList.add('over')}});
document.addEventListener('drop',e=>{const t=dropTarget(e);if(!t)return;e.preventDefault();t.classList.remove('over');
  if(drag.type==='skill'){const sid=t.dataset.id||t.dataset.s,m=MAP[sid]||(MAP[sid]=[]);if(!m.includes(drag.id)){m.push(drag.id);toast(`${LK[drag.id].name} → ${SK[sid].name}`)}ui.mapSel=sid;render()}
  else moveSet(drag.id,t.dataset.col);drag=null});

/* ---------------- confetti ---------------- */
function confetti(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const c=document.getElementById('confetti');c.hidden=false;c.width=innerWidth*devicePixelRatio;c.height=innerHeight*devicePixelRatio;
  const x=c.getContext('2d'),cs=getComputedStyle(document.documentElement),cols=['--t-spark','--t-scout','--t-star','--t-champ','--brand'].map(v=>cs.getPropertyValue(v).trim());
  const P=Array.from({length:140},()=>({x:c.width/2+(Math.random()-.5)*c.width*.3,y:c.height*.35,vx:(Math.random()-.5)*16*devicePixelRatio,vy:(-Math.random()*14-4)*devicePixelRatio,r:Math.random()*6+3,c:cols[Math.floor(Math.random()*cols.length)],a:Math.random()*6}));
  let f=0;(function tick(){x.clearRect(0,0,c.width,c.height);P.forEach(p=>{p.vy+=.45*devicePixelRatio;p.x+=p.vx;p.y+=p.vy;p.a+=.15;x.save();x.translate(p.x,p.y);x.rotate(p.a);x.fillStyle=p.c;x.fillRect(-p.r,-p.r/2,p.r*2*devicePixelRatio/1.4,p.r*devicePixelRatio/1.4);x.restore()});
    if(++f<110)requestAnimationFrame(tick);else{x.clearRect(0,0,c.width,c.height);c.hidden=true}})()}


/* Presentation interactions: official skill detail, scoped analytics and accessible overlays. */
let portalModalFocus=null,portalModalKey=null;
function portalOpenSkill(id,student=null){if(!SK[id])return;ui.skill={id,student};renderModal()}
function portalSkillHTML(){
 const sk=SK[ui.skill.id],L=LV[sk.tier],st=ui.skill.student?S(ui.skill.student):null,e=st?ev(st):null,o=e?.sk[sk.id],full={sk:{[sk.id]:{earned:1}},best:{}};
 return `<div class="dialog skill-dialog" role="dialog" aria-modal="true" aria-labelledby="skill-dialog-title"><button class="x skill-dialog-close" data-act="closeSkill" aria-label="${st?'Back to player profile':'Close skill details'}">${ic(st?'chev':'close',18)}</button><div class="skill-detail-hero" style="--c:var(--t-${L.id});--cs:var(--t-${L.id}-soft)"><div class="skill-detail-art">${badgeSVG(sk,e||full)}</div><div class="skill-detail-heading"><div class="eyebrow">Skill badge ${String(sk.order+1).padStart(2,'0')} · ${L.name} collection</div><h2 id="skill-dialog-title">${portalEscape(sk.name)}</h2><p>${st?portalEscape(st.name)+' · ':''}${o?.earned?'Badge earned':st?'In progress':L.idx===3?'Complete the pathway':'Build toward '+L.award}</p><span class="pill">${sk.videos.length} ${sk.videos.length===1?'assessment video':'assessment videos'}</span>${visistBadgeHTML(sk)}</div></div><div class="skill-detail-content">${!st&&roleKind()!=='assistant'?`<section class="skill-detail-media"><div class="eyebrow">Skill icon and demonstration clips</div>${skillMediaHTML(sk)}</section>`:''}<section class="skill-mapped-drills"><div class="eyebrow">Coaching drills</div><p>${mappedDrills(sk).map(portalEscape).join(' · ')}</p></section><section class="skill-standard"><div class="eyebrow">The teaching standard</div><h3>${portalEscape(sk.std)}</h3></section><section><div class="ch"><div class="grow"><h3>${st?'Best AI score per video':'Badge Criteria'}</h3><p class="muted">${st?'Your strongest score from every attempt counts.':'Every video below must score '+rules.threshold+'+. Record them in this order.'}</p></div><span class="threshold-pill">${rules.threshold}+<small>per video</small></span></div><ol class="skill-video-list">${sk.videos.map((v,i)=>{const score=e?.best[v.id];return `<li><span class="video-index">${i+1}</span><div class="grow"><b>${portalEscape(v.label)}</b>${visistVideoHTML(v.id)}<small>${!st?'Required for this badge':score==null?'Not recorded':score>=rules.threshold?'Pass mark reached':'Below pass mark'}</small>${st?`<div class="meter"><div style="width:${score||0}%;background:${score>=rules.threshold?'var(--brand)':'var(--danger)'}"></div><span class="th" style="left:${rules.threshold}%"></span></div>`:''}</div><span class="${score!=null?(score>=rules.threshold?'score-pass':'score-fail'):'video-required'}">${score??(st?'—':'Required')}</span></li>`}).join('')}</ol></section>${st&&o?.history.length?`<section><h3>Assessment attempts</h3><div class="list">${o.history.slice().reverse().map(h=>`<div class="li"><b class="grow">${fmt(h.date)}</b><span class="num">${h.scores.join(' · ')}</span><span class="pill ${h.passNow?'ok':'danger'}">${h.passNow?'Passed':'Not yet'}</span></div>`).join('')}</div></section>`:''}<div class="skill-award-note">${ic('check',20)}<div><b>Clear the assessment. Earn the badge.</b><p>Every video must reach ${rules.threshold}+. The best score per video counts across attempts. ${rules.levelRule==='tier'?'Complete this collection and every earlier collection to progress.':'Level badges follow the current count rule.'} Badges are awarded automatically.</p></div></div></div><footer class="dialog-footer"><span class="muted">${L.name} · official skill standard</span><button class="btn primary" data-act="closeSkill">${st?'Back to player profile':'Done'}</button></footer></div>`;
}
const insightTitle=q=>q.kind==='badge'?SK[q.skill].name:q.kind==='level'?'Level-ups':'Skill Badges Earned';
/* Where a player profile was opened from, so the profile can lead back to it (Dec review #7). */
function profileBackHTML(){const f=ui.prof?.from;if(!f)return '';
 const label=f.kind==='insight'?insightTitle(f.insight):f.kind==='coach'&&CO[f.id]?CO[f.id].name+'’s profile':'';
 return label?`<button class="back-link profile-back" data-act="profBack">${ic('back',14)}Back to ${portalEscape(label)}</button>`:''}
/* Re-render the open dialog but keep its node, swapping in only the parts named, so it does not flash or lose its place. */
function swapModalParts(sels){const m=document.getElementById('modal'),old=m.querySelector('.dialog');if(!old||sels.some(x=>!old.querySelector(x))){renderModal();return null}
 renderModalContent();const fresh=m.querySelector('.dialog'),parts=sels.map(x=>fresh?.querySelector(x));m.replaceChildren(old);
 sels.forEach((x,i)=>{if(parts[i])old.querySelector(x).replaceWith(parts[i])});return old}
function swapProfileTab(t){const m=document.getElementById('modal'),old=m.querySelector('.dialog');if(!ui.prof)return;ui.prof.tab=t;
 if(!old||!old.querySelector('.profile-tab-body')){renderModal();return}
 renderModalContent();const fresh=m.querySelector('.dialog'),body=fresh?.querySelector('.profile-tab-body'),tabs=fresh?.querySelector('.profile-tabs');
 m.replaceChildren(old);if(body&&tabs){old.querySelector('.profile-tab-body').replaceWith(body);old.querySelector('.profile-tabs').replaceWith(tabs)}
 old.querySelector(`.profile-tabs [data-t="${t}"]`)?.focus({preventScroll:true})}
function portalInsightHTML(){
 const q=ui.insight,list=visible().filter(s=>(!q.coach||s.coachId===q.coach)&&(!q.venue||s.venue===q.venue)),rows=[];
 if(q.kind==='badge'){for(const st of list){const e=ev(st),o=e.sk[q.skill];rows.push({st,label:o.earned?'Badge earned':o.history.length?'Still practising':'Not assessed yet',date:o.earned?e.timeline.find(t=>t.kind==='skill'&&t.id===q.skill)?.date:null,earned:o.earned})}}
 else for(const st of list)for(const t of ev(st).timeline.filter(t=>t.kind===q.kind&&monthKey(t.date)===q.month))rows.push({st,label:t.kind==='skill'?SK[t.id].name:LV[t.id].idx===3?'All 16 skills complete':LV[t.id].award+' badge',date:t.date});
 rows.sort(q.sort==='name'?(a,b)=>a.st.name.localeCompare(b.st.name)||(b.date||'').localeCompare(a.date||''):(a,b)=>(b.date||'').localeCompare(a.date||'')||a.st.name.localeCompare(b.st.name));
 const pg=pageOf('insight',rows,JSON.stringify(q));
 const title=insightTitle(q);
 return `<div class="dialog insight-dialog" role="dialog" aria-modal="true" aria-labelledby="insight-title"><div class="dh"><div class="grow"><div class="eyebrow">${q.kind==='badge'?'Badge progression':fmt(q.month+'-01',{month:'long',year:'numeric'})}${q.coach?' · '+portalEscape(CO[q.coach].name):''}${q.venue&&VE[q.venue]?' · '+portalEscape(VE[q.venue].name):''}</div><h2 id="insight-title">${portalEscape(title)}</h2><p class="muted">${q.kind==='badge'?rows.filter(r=>r.earned).length+' of '+list.length+' players have earned this badge.':rows.length+' awards across '+new Set(rows.map(r=>r.st.id)).size+' players.'}</p></div><button class="x" data-act="closeInsight" aria-label="Close records">${ic('close')}</button></div><div class="db">${rows.length>1?`<div class="insight-tools"><span class="muted">Sort</span><div class="seg" role="group" aria-label="Sort records"><button class="${q.sort!=='name'?'on':''}" data-act="insightSort" data-s="date" aria-pressed="${q.sort!=='name'}">${q.kind==='badge'?'Recently earned':'Newest'}</button><button class="${q.sort==='name'?'on':''}" data-act="insightSort" data-s="name" aria-pressed="${q.sort==='name'}">Name A–Z</button></div></div>`:''}<div class="insight-list">${rows.length?pg.rows.map(r=>`<button class="insight-row" data-act="prof" data-id="${r.st.id}"><span class="av">${face(r.st)}</span><span class="grow"><b>${portalEscape(r.st.name)}</b><small>${portalEscape(r.label)}</small></span><span class="insight-date">${r.date?fmt(r.date,{day:'numeric',month:'short'}):''}</span><span aria-hidden="true">›</span></button>`).join(''):'<div class="empty">No awards in this period.</div>'}</div>${pagerHTML(pg,true)}</div><footer class="dialog-footer"><span class="muted">Select a player to view their history.</span><button class="btn" data-act="closeInsight">Close</button></footer></div>`;
}
function portalCloseModal(){
 if(ui.plannerPicker)ui.plannerPicker=null;
 else if(ui.skill)ui.skill=null;
 else if(ui.insight)ui.insight=null;
 else if(ui.coachProf)ui.coachProf=null;
 else{ui.results=null;ui.prof=null;ui.form=null;}
 renderModal();
}
function renderModal(){
 const m=document.getElementById('modal'),wasOpen=!m.hidden,active=document.activeElement;
 if(!wasOpen&&active){portalModalFocus={node:active,id:active.id,act:active.dataset?.act,data:{...active.dataset}};}
 renderModalContent();
 const open=!m.hidden,shell=document.querySelector('.portal-shell'),simEl=document.getElementById('sim');
 if(shell)shell.inert=open;if(simEl)simEl.inert=open;
 document.body.classList.toggle('portal-modal-open',open);
 if(open){const key=ui.plannerPicker?'planner-picker':ui.skill?'skill:'+ui.skill.id:ui.insight?'insight:'+ui.insight.kind:ui.coachProf?'coach:'+ui.coachProf:ui.results?'results':ui.form?'form:'+ui.form.type:'profile:'+ui.prof?.id;
  if(key!==portalModalKey||!m.contains(document.activeElement)){const returning=portalModalKey?.startsWith('skill:')&&key.startsWith('profile:');const target=returning?[...m.querySelectorAll('[data-act=selSkill]')].find(el=>el.dataset.s===ui.prof?.sel):m.querySelector('.x,button,input,select,[tabindex="0"]');if(target)target.focus({preventScroll:true});}portalModalKey=key;
 }else if(wasOpen){portalModalKey=null;let target=portalModalFocus?.node;
  if(!target?.isConnected&&portalModalFocus?.id)target=document.getElementById(portalModalFocus.id);
  if(!target?.isConnected&&portalModalFocus?.act)target=[...document.querySelectorAll('[data-act]')].find(el=>Object.entries(portalModalFocus.data).every(([k,v])=>el.dataset[k]===v));
  if(target?.isConnected)target.focus({preventScroll:true});portalModalFocus=null;
 }
}
document.addEventListener('keydown',event=>{
 const m=document.getElementById('modal');if(m.hidden||event.key!=='Tab')return;
 const items=[...m.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),a[href],[tabindex="0"]')].filter(el=>el.getClientRects().length),first=items[0],last=items.at(-1);
 if(!first)return;if(event.shiftKey&&(document.activeElement===first||!m.contains(document.activeElement))){event.preventDefault();last.focus()}else if(!event.shiftKey&&(document.activeElement===last||!m.contains(document.activeElement))){event.preventDefault();first.focus()}
});

/* VISIST visual adapter only. Workspace behaviour above follows the supplied HTML. */
function portalEscape(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function portalInstallArtwork(){
 const nativeBadge=badgeSVG,nativeEmblem=emblem;
 const paths={"0":"assets/skill-badges/01-grip.png","1":"assets/skill-badges/02-airtoss.png","2":"assets/skill-badges/03-keep-lift.png","3":"assets/skill-badges/04-low-serve.png","4":"assets/skill-badges/05-grip-change.png","5":"assets/skill-badges/06-fore-court.png","6":"assets/skill-badges/07-hawk-eye.png","7":"assets/skill-badges/08-high-serve.png","8":"assets/skill-badges/09-drive.png","9":"assets/skill-badges/10-overhead.png","10":"assets/skill-badges/11-shadow.png","11":"assets/skill-badges/12-forehand-front-serve.png","12":"assets/skill-badges/13-netking.png","13":"assets/skill-badges/14-rear-court.png","14":"assets/skill-badges/15-consistency.png","15":"assets/skill-badges/16-backhand-flick.png"};
 badgeSVG=function(skill,e,options={}){const path=paths[String(skill.order)];if(!path)return nativeBadge(skill,e,options);const o=e?.sk[skill.id],earned=!!o?.earned,passed=e?skill.videos.filter(v=>(e.best[v.id]??0)>=rules.threshold).length:0;return `<img class="bdg ${earned?'on':''} ${options.pop?'pop':''}" src="${path}" alt="${portalEscape(skill.name)} badge ${earned?'earned':`not earned, ${passed} of ${skill.videos.length} videos passed`}" width="100" height="100" decoding="async">`;};
 emblem=function(level,got){const path={spark:'Spark.png',scout:'Scout.png',star:'Star.png',champ:'Champ.png'}[level.id];if(!path)return nativeEmblem(level,got);return `<img class="em ${got?'earned':'locked'}" src="${path}" alt="${portalEscape(level.name)}${level.final?' skills complete':' level'}" width="100" height="110" decoding="async">`;};
}
function portalDecorate(){
 document.getElementById('portal-section').textContent=({overview:'Academy Dashboard',students:roleKind()==='assistant'?'My Players':'Players',team:'Coaches',venues:'Venues',planner:'Assessment Planner',dayplan:'Day Plan',curriculum:'Curriculum',mapping:'Skill Mapping',settings:'Settings'}[ui.view]||'Workspace');
}
// Keep the selected workspace account through refresh in this browser tab.
const portalRoleKey='visist-psb-account-role';
function portalRememberRole(role){
 if(role!=='admin'&&!CO[role])return;
 try{sessionStorage.setItem(portalRoleKey,role)}catch(_){}
}
function portalRestoreRole(){
 try{const role=sessionStorage.getItem(portalRoleKey);ui.role=role==='admin'||CO[role]?role:'admin'}catch(_){}
}
function portalSetNavigation(open){const mobile=matchMedia('(max-width:760px)').matches;document.body.classList.toggle('portal-nav-open',mobile&&open);const side=document.getElementById('portal-sidebar');side.inert=mobile&&!open;document.querySelector('.portal-backdrop').hidden=!(mobile&&open);document.getElementById('portal-menu').setAttribute('aria-expanded',String(mobile&&open));}
document.addEventListener('click',event=>{if(event.target.closest('[data-portal-menu]'))portalSetNavigation(!document.body.classList.contains('portal-nav-open'));if(event.target.closest('[data-portal-dismiss],#nav button[data-act=view]'))portalSetNavigation(false);});
document.addEventListener('keydown',event=>{if(event.key==='Escape')portalSetNavigation(false);});
window.addEventListener('resize',()=>portalSetNavigation(false));
portalSetNavigation(false);

document.body.insertAdjacentHTML('afterbegin',svgDefs());
portalInstallArtwork();
function portalInstallPreviewChrome(){
 document.querySelector('.acct')?.insertAdjacentHTML('beforebegin',`<div class="notif"><button class="notif-btn" id="notifBtn" data-act="notifMenu" aria-haspopup="menu" aria-expanded="false" aria-controls="notifMenu" aria-label="Alerts">${ic('bell',17)}<span class="notif-count num" hidden></span></button><div class="notif-menu" id="notifMenu" role="menu" hidden></div></div>`);
 document.body.insertAdjacentHTML('beforeend',`<button class="agent-fab" id="agentFab" data-act="agentToggle" aria-expanded="false" aria-controls="agent">${ic('chat',18)}<span>Ask PSB</span></button><aside class="agent-panel" id="agent" aria-label="Ask PSB" hidden></aside>`);
}
portalInstallPreviewChrome();
window.addEventListener('scroll',()=>document.getElementById('agentFab')?.classList.toggle('is-compact',scrollY>160),{passive:true});
portalRestoreRole();
state=seeded();render();
if(agentStartPref())setAgent(true);
