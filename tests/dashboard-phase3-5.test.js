// 3 Dec review, phases 3–5: branch comparison, pace, progression, coach profiles, visual boards and preview features.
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

test('the coach chart can compare venues and the drill-down respects the venue',()=>{
 const c=load();run(c,"ui.role='admin'");
 assert.match(run(c,'vOverview()'),/data-coach="c1"/);
 run(c,"ui.chartGroup='venue'");const html=run(c,'vOverview()');
 assert.match(html,/data-venue="wf" data-month=/);assert.doesNotMatch(html,/class="bar"[^>]*data-coach=/);
 run(c,"ui.insight={kind:'skill',venue:'wf',month:'2026-11'}");const ins=run(c,'portalInsightHTML()');
 const ids=[...ins.matchAll(/data-act="prof" data-id="([^"]+)"/g)].map(m=>m[1]);
 assert(ids.length>0);assert(read(c,`${JSON.stringify(ids)}.every(id=>S(id).venue==='wf')`));
});

test('needs attention shows each student’s venue and coach and a per-venue summary',()=>{
 const c=load();run(c,"ui.role='admin'");const html=run(c,'vOverview()');
 assert.match(html,/class="attention-venues"/);assert.match(html,/class="attn-meta"/);
});

test('badge status can be filtered by venue',()=>{
 const c=load();run(c,"ui.role='admin';ui.statusVenue='ind'");const html=run(c,'vOverview()');
 const n=read(c,"visible().filter(s=>s.venue==='ind').length");
 assert.match(html,new RegExp(`Current recorded status · ${n} students · Indiranagar`));
 assert.match(html,/data-kind="badge" data-s="[^"]+" data-venue="ind"/);
});

test('badge pace measures two badges in 30 days and skips newcomers and completers',()=>{
 const c=load();
 assert.equal(read(c,'BADGE_TARGET_PER_MONTH'),2);
 const newbie=read(c,"badgePace(state.students.find(s=>s.joined==='2026-11-16'))");assert.equal(newbie.settling,true);assert.equal(newbie.behind,false);
 const done=read(c,"badgePace(state.students.find(s=>ev(s).earnedCount===16))");assert.equal(done.complete,true);assert.equal(done.behind,false);
 assert(read(c,'state.students.some(s=>badgePace(s).behind)'),'sample data includes students behind pace');
 assert(read(c,'state.students.filter(s=>badgePace(s).behind).every(s=>badgePace(s).n<2)'));
 run(c,"ui.role='admin';ui.view='students';ui.filter='pace'");const html=run(c,'vStudents()');
 assert.match(html,/class="filter-chip" data-act="filter" data-f="all" aria-label="Remove filter: Behind pace"/);
});

test('month-on-month change and level-up chart use recent months',()=>{
 const c=load();
 assert.deepEqual(read(c,'recentMonths(4)'),['2026-08','2026-09','2026-10','2026-11']);
 const s=read(c,"(()=>{const st=state.students.find(s=>monthChange(s).cur>0);const m=monthChange(st);return {m,cur:skillAwards([st],'2026-11'),prev:skillAwards([st],'2026-10')}})()");
 assert.equal(s.m.diff,s.cur-s.prev);
 run(c,"ui.role='admin'");const html=run(c,'vOverview()');
 assert.equal((html.match(/class="levelup-col"/g)||[]).length,3);assert.match(html,/Badge pace/);assert.match(html,/class="face-strip"/);
});

test('coach profile shows joining date, venues, batches and monthly awards',()=>{
 const c=load();run(c,"ui.role='admin';ui.coachProf='c1'");const html=run(c,'coachProfileHTML()');
 assert.match(html,/Joined Apr 2022/);assert.match(html,/Malleshwaram/);assert.match(html,/Training batches/);
 assert.equal((html.match(/class="coach-month"/g)||[]).length,3);
 assert.doesNotMatch(html,/attendance rate|salary|payroll:/i);
 assert.match(run(c,'vTeam()'),/data-act="coachProf" data-id="c2"/);
 assert.equal(read(c,"coachFace({name:'Asha Rao',photo:'javascript:x'})"),'AR');
});

test('profile uses a trophy shelf and offers a printable report card',()=>{
 const c=load();run(c,"ui.role='admin'");const st=run(c,"state.students.find(s=>ev(s).earnedCount>=5).id");
 const shelf=run(c,`(()=>{ui.prof={id:'${st}',tab:'badges'};return trophyShelfHTML(S('${st}'),ev(S('${st}')))})()`);
 assert.match(shelf,/trophy-shelf/);assert.match(shelf,/pbd earned/);assert.match(shelf,/pbd locked/);
 const report=run(c,`reportCardHTML(S('${st}'),ev(S('${st}')),nextAssessment(S('${st}')))`);
 assert.match(report,/data-act="printReport"/);assert.match(report,/Badges earned this term/);assert.match(report,/data-report-note=/);
});

test('curriculum shows reach and skill media only to academy and head coach accounts',()=>{
 const c=load();run(c,"ui.role='admin'");const cur=run(c,'vCurriculum()');
 assert.match(cur,/class="curriculum-skill" data-reach="(high|mid|none)"/);assert.match(cur,/--rs:[0-9.]+/);assert.doesNotMatch(cur,/curriculum-skill-copy"><h3>[^<]*<\/h3><p>/,'the standard text moves into the skill dialog');
 run(c,"ui.skill={id:SKILLS[0].id,student:null}");assert.match(run(c,'portalSkillHTML()'),/data-skill-media=/);
 run(c,"ui.role='c1'");assert.doesNotMatch(run(c,'portalSkillHTML()'),/data-skill-media=/);
});

test('themes rename levels for the child only',()=>{
 const c=load();const id=run(c,'state.students[0].id');
 assert.equal(read(c,`themeName(S('${id}'),STAGES[0])`),'Spark');
 run(c,`S('${id}').theme='space'`);assert.equal(read(c,`themeName(S('${id}'),STAGES[0])`),'Launch');
 assert.match(run(c,`reportCardHTML(S('${id}'),ev(S('${id}')),nextAssessment(S('${id}')))`),/report-level">(Spark|Scout|Star|Champ|All 16)</,'reports keep official names');
});

test('alerts list red flags and the agent answers with scoped, actionable lists',()=>{
 const c=load();run(c,"ui.role='admin'");
 const alerts=read(c,'alertsFor()');assert(alerts.some(a=>/need attention|needs attention/.test(a.title)));assert(alerts.some(a=>/^Next:/.test(a.title)));
 const att=run(c,"agentAnswer('Who needs attention in Whitefield?')");
 const ids=[...att.matchAll(/data-act="prof" data-id="([^"]+)"/g)].map(m=>m[1]);
 assert(read(c,`${JSON.stringify(ids)}.every(id=>S(id).venue==='wf'&&ev(S(id)).attention.length)`));
 const ready=run(c,"agentAnswer('Who is ready for Star?')");assert.match(ready,/data-act="agentAddAll"|already on/);
 const pending=read(c,'agent.pending');
 if(pending){assert(read(c,`agent.pending.ids.every(id=>assessmentEligibility(S(id),'star').kind!=='plus-one')`));assert.equal(read(c,'levelForDate(agent.pending.date).id'),'star')}
 assert.match(run(c,"agentAnswer('make me a sandwich')"),/data-act="agentOpen"/,'falls back to the full screens');
 run(c,"ui.role='c1'");const mine=run(c,"agentAnswer('Who is behind pace?')");
 const own=[...mine.matchAll(/data-act="prof" data-id="([^"]+)"/g)].map(m=>m[1]);assert(read(c,`${JSON.stringify(own)}.every(id=>S(id).coachId==='c1')`));
});

test('phase 6: screens carry fewer words and keep details in tooltips',()=>{
 const c=load();run(c,"ui.role='admin';ui.view='students'");
 const html=run(c,'vStudents()'),rows=(html.match(/class="prow"/g)||[]).length;
 const words=html.replace(/<svg[\s\S]*?<\/svg>/g,' ').replace(/<[^>]+>/g,' ').split(/\s+/).filter(w=>/[A-Za-z]/.test(w)).length;
 assert(words/rows<12,`player rows average ${words/rows} words`);
 assert.doesNotMatch(html,/toward|Select a player/);assert.match(html,/title="Age \d+ · /,'age and venue stay available on hover');
 const ov=run(c,'vOverview()');assert.doesNotMatch(ov,/overview-help|chart-hint/);assert.match(ov,/class="info-tip"/);assert.match(ov,/class="attn-skill"/);
 run(c,"S(state.students[0].id)");
 const al=read(c,"(()=>{const st=visible().find(s=>s.venue==='mal'&&batchForStudent(s)&&assessmentEligibility(s,levelForDate('2026-11-13').id).eligible&&!plannerCompleted(s,'2026-11-13'));state.plans['2026-11-13']=[st.id];return alertsFor().filter(a=>a.d==='2026-11-13')})()");
 assert(al.some(a=>/^Malleshwaram: 0 of 1 recorded/.test(a.title)&&/pending/.test(a.text)),JSON.stringify(al));
});

test('Ask PSB answers about a player, a coach, venues, today’s teaching and this month’s badges',()=>{
 const c=load();run(c,"ui.role='admin'");
 const name=run(c,"visible().find(s=>ev(s).earnedCount>=4&&ev(s).earnedCount<16).name"),id=run(c,`visible().find(s=>s.name===${JSON.stringify(name)}).id`);
 const card=run(c,`agentAnswer('How is ${name.split(' ')[0]} doing?')`);
 assert.match(card,new RegExp(`data-act="prof" data-id="${id}"`));assert.match(card,/\/16<\/b>&nbsp;badges/);
 const coach=run(c,"agentAnswer('How is Rahul doing?')");assert.match(coach,/data-act="coachPlayers" data-id="c2"/);
 const venues=run(c,"agentAnswer('How is each venue doing?')");assert.equal((venues.match(/data-act="venueGo"/g)||[]).length,3);
 assert.match(run(c,"agentAnswer('What should I teach today?')"),/data-act="asRole"/,'academy is sent to a coach’s day plan');
 run(c,"ui.role='c1'");assert.match(run(c,"agentAnswer('What should I teach today?')"),/data-act="agentOpen" data-v="dayplan"/);
 const earned=run(c,"agentAnswer('Who earned badges this month?')"),ids=[...earned.matchAll(/data-act="prof" data-id="([^"]+)"/g)].map(m=>m[1]);
 assert(ids.length>0&&read(c,`${JSON.stringify(ids)}.every(id=>S(id).coachId==='c1')`));
 assert.equal(read(c,"agentParse('make me a sandwich').kind"),'unknown');
 assert(read(c,'agentFollowups("attention").length')>0);
 run(c,"ui.role='admin';ui.view='students';ui.prof={id:state.students[0].id,tab:'badges'}");assert.match(read(c,'agentSuggestions()[0]'),/^How is \w+ doing\?$/);
});

test('jumping from the overview offers a way back and shows the applied filter as a removable chip',()=>{
 const c=load();run(c,"ui.role='admin';ui.view='overview';markBack();ui.view='students';ui.filter='attention';ui.venueF='ind'");
 const html=run(c,'vStudents()');assert.match(html,/data-act="goBack">[\s\S]*Back to overview/);
 assert.match(html,/aria-label="Remove filter: Needs attention"/);assert.match(html,/data-act="clearVenue" aria-label="Remove filter: Indiranagar"/);assert.match(html,/data-act="resetFilters"/);
 run(c,"ui.backTo=null");assert.doesNotMatch(run(c,'vStudents()'),/data-act="goBack"/);
 run(c,"ui.view='overview'");const ov=run(c,'vOverview()');
 assert.doesNotMatch(ov,/Skill badges earned <span aria-hidden="true">↗/,'pop-up metrics carry no jump arrow');assert.match(ov,/class="go-arrow"/);
});
