// Venue-specific assessment dates, venue-first student selection, accumulated badges and time at level.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const coaching=fs.readFileSync(new URL('../js/coaching-logic.js',import.meta.url),'utf8');
// The portal itself always boots into sign-in; tests run its code on the sample academy instead.
const active=fs.readFileSync(new URL('../js/workspace.js',import.meta.url),'utf8').replace('\nPSBLive.start();','\n')+'\n'+fs.readFileSync(new URL('./fixtures/sample-academy.js',import.meta.url),'utf8')+'\nstate=seeded();render();';
function load(){const node={hidden:true,inert:false,setAttribute(){},classList:{toggle(){}},insertAdjacentHTML(){}};const context=vm.createContext({console,Date,Math,Map,Set,Intl,Array,Object,String,Number,JSON,parseInt,parseFloat,isNaN,document:{body:node,getElementById:()=>node,querySelector:()=>node,addEventListener(){}},window:{addEventListener(){}},matchMedia:()=>({matches:false}),setTimeout:()=>0,requestAnimationFrame:()=>0});vm.runInContext(coaching,context);vm.runInContext(active.replace('state=seeded();render();','state=seeded();'),context);return context;}
const run=(c,code)=>vm.runInContext(code,c);
const read=(c,code)=>JSON.parse(run(c,'JSON.stringify('+code+')'));
// 2026-11-20 is the third Friday (Star); 2026-11-27 the fourth (Champ).
const STAR='2026-11-20',CHAMP='2026-11-27';
function withStarStudent(c,venue){return run(c,`(()=>{const st=visible().find(s=>s.venue==='${venue}'&&batchForStudent(s)&&assessmentEligibility(s,'star').eligible);return st.id})()`);}

test('a venue can move its assessment without changing other venues or the academy rule',()=>{
 const c=load();run(c,"ui.role='admin'");
 const r=read(c,`moveVenueDate('${STAR}','mal','2026-11-21')`);assert.equal(r.ok,true);
 assert.equal(read(c,`levelForDate('${STAR}','mal')`),null);
 assert.equal(read(c,`levelForDate('${STAR}','ind').id`),'star');
 assert.equal(read(c,`levelForDate('2026-11-21','mal').id`),'star');
 assert.equal(read(c,`levelForDate('2026-11-21','ind')`),null);
 assert.equal(read(c,`levelForDate('2026-11-21').id`),'star','a moved-in date is an assessment day for the planner');
 assert.equal(read(c,`baseLevelForDate('${STAR}').id`),'star','the academy-wide rule is unchanged');
 assert(read(c,'plannerDates()').includes('2026-11-21'));
 assert.deepEqual(read(c,"venuesOnDate('2026-11-21').map(v=>v.id)"),['mal']);
});

test('assigned students move with their venue and return on undo',()=>{
 const c=load();run(c,"ui.role='admin'");const mal=withStarStudent(c,'mal'),ind=withStarStudent(c,'ind');
 assert.equal(read(c,`plannerSaveAssignments('${STAR}',['${mal}','${ind}'])`),true);
 const r=read(c,`moveVenueDate('${STAR}','mal','2026-11-21')`);assert.equal(r.carried,1);
 assert.deepEqual(read(c,`state.plans['${STAR}']`),[ind]);assert.deepEqual(read(c,"state.plans['2026-11-21']"),[mal]);
 assert.equal(read(c,`nextAssessment(S('${mal}')).date`),'2026-11-21');assert.equal(read(c,`nextAssessment(S('${ind}')).date`),STAR);
 assert.equal(read(c,`moveVenueDate('${STAR}','mal','${STAR}').ok`),true);
 assert.deepEqual(read(c,`state.plans['${STAR}'].sort()`),[ind,mal].sort());assert.deepEqual(read(c,'state.venueMoves'),{});
});

test('venue-only dates reject students from other venues',()=>{
 const c=load();run(c,"ui.role='admin'");run(c,`moveVenueDate('${STAR}','mal','2026-11-21')`);
 const mal=withStarStudent(c,'mal'),ind=withStarStudent(c,'ind');
 assert.equal(read(c,`plannerSaveAssignments('2026-11-21',['${ind}'])`),false);
 assert.equal(read(c,`plannerSaveAssignments('${STAR}',['${mal}'])`),false);
 assert.equal(read(c,`plannerSaveAssignments('2026-11-21',['${mal}'])`),true);
 assert.equal(read(c,`plannerBookStudent('${ind}','2026-11-21')`),false);
});

test('moves are limited to academy and head coach accounts and reject clashes, past and recorded days',()=>{
 const c=load();
 run(c,"ui.role='c1'");assert.equal(read(c,`moveVenueDate('${STAR}','mal','2026-11-21').ok`),false);
 run(c,"ui.role='hc'");assert.equal(read(c,`moveVenueDate('${STAR}','mal','2026-11-21').ok`),true);
 run(c,"ui.role='admin'");
 assert.equal(read(c,`moveVenueDate('${STAR}','ind','${CHAMP}').ok`),false,'cannot land on another level’s day');
 assert.equal(read(c,`moveVenueDate('${STAR}','ind','2026-11-01').ok`),false,'cannot move into the past');
 assert.equal(read(c,`moveVenueDate('2026-11-13','ind','2026-11-21').ok`),false,'cannot move a past assessment day');
 assert.equal(read(c,`moveVenueDate('${STAR}','ind','2026-11-31').ok`),false,'invalid dates are rejected');
 run(c,`moveVenueDate('${STAR}','ind','2026-11-22')`);
 assert.equal(read(c,`moveVenueDate('${CHAMP}','wf','2026-11-22').ok`),false,'a date already used by another level at another venue is rejected');
 const recorded=withStarStudent(c,'wf');run(c,`S('${recorded}').attempts.push({date:'${STAR}',level:'star',scores:{}})`);
 assert.equal(read(c,`moveVenueDate('${STAR}','wf','2026-11-23').ok`),false,'a day with recorded results cannot move');
});

test('add students starts from the venue and narrows by coach and batch',()=>{
 const c=load();run(c,`ui.role='admin';ui.planDay='${STAR}';ui.plannerPicker=newPickerState(ui.planDay)`);
 assert.equal(read(c,'ui.plannerPicker.venue'),'all');
 run(c,"ui.plannerPicker.venue='wf'");
 assert(read(c,'pickerCandidates(ui.plannerPicker).every(s=>s.venue===\'wf\')'));
 assert(read(c,"pickerCoaches(ui.plannerPicker).every(c=>c.venues.includes('wf'))"));
 const batch=read(c,'pickerBatches(ui.plannerPicker)[0].id');run(c,`ui.plannerPicker.batch='${batch}'`);
 assert(read(c,`pickerCandidates(ui.plannerPicker).every(s=>s.batchId==='${batch}')`));
 assert(read(c,"pickerRecommended(ui.plannerPicker).every(s=>assessmentEligibility(s,'star').kind!=='plus-one')"));
 const html=run(c,'plannerPickerHTML()');assert(html.includes('data-picker-step="venue"')&&html.includes('data-picker-step="batch"')&&html.includes('pickerSelectRecommended'));
 run(c,`moveVenueDate('${STAR}','wf','2026-11-21');ui.planDay='2026-11-21';ui.plannerPicker=newPickerState(ui.planDay)`);
 assert.equal(read(c,'ui.plannerPicker.venue'),'wf','a single-venue day preselects its venue');
 run(c,`ui.role='c1';ui.planDay='${STAR}';ui.plannerPicker=newPickerState(ui.planDay)`);
 assert.equal(read(c,'ui.plannerPicker.coach'),'c1');assert(read(c,"pickerVenues(ui.planDay).every(v=>CO.c1.venues.includes(v.id))"));
});

test('accumulated badges and time at level describe each student',()=>{
 const c=load();
 const none=read(c,"miniBadges(state.students.find(s=>!s.attempts.length))");assert.match(none,/No skill badges yet/);
 const done=run(c,"state.students.find(s=>ev(s).earnedCount===16).id");
 assert.equal((run(c,`miniBadges(S('${done}'))`).match(/class="mini-badge"/g)||[]).length,16);
 assert.match(run(c,`miniBadges(S('${done}'),8)`),/\+8/);
 const t=read(c,"timeAtLevel(state.students.find(s=>s.joined==='2026-11-16'&&!s.attempts.length))");assert.equal(t.days,1);assert.equal(t.long,false);
 assert(read(c,'state.students.some(s=>timeAtLevel(s).long)'),'sample data includes students at a level for 90+ days');
 assert.equal(read(c,`timeAtLevel(S('${done}')).long`),false,'students with every badge are never flagged');
 assert.equal(read(c,"validPhoto('javascript:alert(1)')"),false);assert.equal(read(c,"validPhoto('data:image/jpeg;base64,AAAA')"),true);
});

test('day plan shows the target skill’s icon and demo clips only',()=>{
 const c=load();run(c,"ui.role='c1';ui.view='dayplan'");const html=run(c,'vDayPlan()');
 assert(html.includes('data-skill-media='));assert(html.includes('data-act="playVid"'));
 const shown=new Set([...html.matchAll(/data-skill-media="([^"]+)"/g)].map(m=>m[1])),targets=new Set([...html.matchAll(/data-drill-badge="([^"]+)"/g)].map(m=>m[1]));
 assert.deepEqual([...shown].sort(),[...targets].sort());
});
