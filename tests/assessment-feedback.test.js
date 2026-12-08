// PSB feedback items F-01 to F-04: needed skills, VISIST skill sheet, drill counts and the post-session checklist.
// On this branch the portal has no backend, so the checklist lives in the browser session only.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const coaching=fs.readFileSync(new URL('../js/coaching-logic.js',import.meta.url),'utf8');
const active=fs.readFileSync(new URL('../js/workspace.js',import.meta.url),'utf8');
function load(){const node={hidden:true,inert:false,setAttribute(){},classList:{toggle(){}},insertAdjacentHTML(){}};const c=vm.createContext({console,Date,Math,Map,Set,Intl,Array,Object,String,Number,JSON,parseInt,parseFloat,isNaN,document:{body:node,getElementById:()=>node,querySelector:()=>node,addEventListener(){}},window:{addEventListener(){}},matchMedia:()=>({matches:false}),setTimeout:()=>0,requestAnimationFrame:()=>0});vm.runInContext(coaching,c);vm.runInContext(active.replace('state=seeded();render();','state=seeded();state.sessions={};'),c);return c}
const run=(c,code)=>vm.runInContext(code,c);
const read=(c,expr)=>JSON.parse(run(c,'JSON.stringify('+expr+')'));

test('F-01: needed skills leave out earned badges and keep curriculum order',()=>{
  const c=load();
  run(c,"var st=state.students[0];st.attempts=[{date:'2026-01-02',level:'spark',scores:Object.fromEntries(videosOf('spark').map(v=>[v.id,v.id.startsWith('grip.')||v.id.startsWith('lowserve.')?95:10]))}];invalidate();");
  assert.deepEqual(read(c,"neededSkills(st,'spark').map(s=>s.id)"),['airtoss','keeplift']);
  run(c,'ui.neededOnly=true');let html=run(c,"skillsToRunHTML(st,'spark')");
  assert.match(html,/Airtoss Scout/);assert.doesNotMatch(html,/Grip Scout/);assert.match(html,/run-n">2</);
  run(c,'ui.neededOnly=false');html=run(c,"skillsToRunHTML(st,'spark')");
  assert.match(html,/Grip Scout<small>earned/);assert.match(html,/Low Serve Scout<small>earned/);
});

test('F-01: the switch changes the planner, the profile and the day list together',()=>{
  const c=load();run(c,"ui.role='admin'");
  for(const v of ['0','1']){run(c,`ui.neededOnly=${v==='1'}`);assert.match(run(c,'neededToggleHTML()'),new RegExp(`data-v="${v}" aria-pressed="true"`))}
  assert.match(run(c,"neededToggleHTML('data-day')"),/data-day="neededOnly"/);
});

test('F-02: badges show only the enabled VISIST skills that match them',()=>{
  const c=load();
  const cov=read(c,"Object.fromEntries(SKILLS.map(s=>[s.id,visistCoverage(s)]))");
  const n=k=>Object.values(cov).filter(x=>x===k).length;
  assert.deepEqual([n('full'),n('part'),n('off'),n('none')],[5,4,3,4]);
  assert.equal(cov.grip,'full');assert.equal(cov.shadow,'part');assert.equal(cov.netking,'none');
  // Skills the VISIST catalog has switched off (enabled:false) don't count as coverage.
  assert.equal(cov.drive,'off');assert.equal(cov.forecourt,'off');assert.equal(cov.highserve,'off');
  // Every drill card carries a coverage tag; switched-off skills are hidden and count as not covered yet.
  assert.match(run(c,"drillTargetHTML(SK.grip)"),/visist-cov full">Fully covered/);
  assert.match(run(c,"drillTargetHTML(SK.overhead)"),/visist-cov part">Partly covered/);
  // Clicking the tag lists each video: covered by which VISIST skill, or not covered yet.
  const oh=run(c,"visistBreakdownHTML(SK.overhead)");
  assert.match(oh,/<li class="none">.*?<b>Clear<\/b><\/span><span class="vb-state">Not covered yet/);assert.match(oh,/<li class="full">.*?<b>Smash \(SM\)<\/b><\/span><span class="vb-state">Covered/);
  assert.match(run(c,"visistBreakdownHTML(SK.gripchange)"),/<li class="part">.*?FA Forehand AirToss · BA Backhand AirToss<\/small><\/span><span class="vb-state">Partly covered/);
  assert.match(run(c,"drillTargetHTML(SK.grip)"),/<details class="visist-detail"><summary/);
  for(const id of ['drive','netking','forecourt']){const h=run(c,`drillTargetHTML(SK.${id})`);assert.match(h,/visist-cov none">Not covered yet/,id);assert.doesNotMatch(h,/FD|MFK|not enabled|Not in the VISIST/,id)}
  assert.equal(run(c,"visistVideoHTML('drive.fh')"),'');assert.equal(run(c,"visistVideoHTML('netking.rally')"),'');
  assert.match(run(c,"drillTargetHTML(SK.shadow)"),/<b>HK<\/b> High Knees/);assert.match(run(c,"drillTargetHTML(SK.shadow)"),/Partly covered/);
  assert.deepEqual(read(c,"visistOf('keeplift.ofk')"),['OFK']);
  for(const code of read(c,'Object.values(VISIST_MAP).flat()'))assert.ok(read(c,`!!VISIST_SKILLS[${JSON.stringify(code)}]`),code);
  assert.match(run(c,"drillTargetHTML(SK.grip)"),/FG<\/b> Forehand Grip/);
});

test('badge videos are the enabled VISIST skills; parts VISIST cannot film keep the PSB video',()=>{
  const c=load(),vids=id=>read(c,`SK.${id}.videos.map(v=>v.label)`);
  assert.deepEqual(vids('grip'),['Forehand Grip (FG)','Backhand Grip (BG)']);
  assert.deepEqual(vids('keeplift'),['One-Step Forehand Keep (OFK)','One-Step Backhand Keep (OBK)','One-Step Forehand Lift (OFL)','One-Step Backhand Lift (OBL)']);
  assert.deepEqual(vids('lowserve'),['Backhand Serve (BS)']);assert.deepEqual(vids('hawkeye'),['Throwing & Catching (TC)']);
  assert.deepEqual(vids('drive'),['Forehand drives','Backhand drives'],'switched-off VISIST skills keep the PSB videos');
  // Every labelled code is an enabled VISIST skill, and every enabled mapped video carries its code.
  for(const [id,label,codes] of read(c,"SKILLS.flatMap(s=>s.videos.map(v=>[v.id,v.label,visistOn(v.id)]))")){
    const m=label.match(/\(([A-Z]+)\)/);if(m){assert.ok(codes.includes(m[1]),id+' '+label)}
  }
  // Sample players are scored on the new videos.
  const ids=read(c,"Object.keys(state.students.flatMap(st=>st.attempts).find(a=>a.level==='spark').scores)");
  assert.ok(ids.includes('keeplift.ofk')&&!ids.includes('keeplift.keep'),ids.join());
});

test('F-03/F-04: ticking a drill records the present group and counts it for each player',()=>{
  const c=load();run(c,"ui.role='c1';ui.view='dayplan';var ctx=dayContext();var [badge,ids]=[...ctx.drills][0];");
  assert.ok(read(c,'ctx.drills.size')>0);
  let html=run(c,'vDayPlan()');assert.match(html,/After the session/);assert.match(html,/0\/\d+ executed/);assert.match(html,/class="drill-count first"/);
  run(c,"updateSession(ctx,badge,d=>{d.executed=true})");
  const s=read(c,'state.sessions[sessionKey(ctx.batch)]');
  assert.equal(s.date,read(c,'state.today'));assert.deepEqual(s.drills[read(c,'badge')].players,read(c,'[...ids].sort()'));
  assert.equal(read(c,'drillCounts(state.sessions)[ids[0]][badge]'),1);
  html=run(c,'vDayPlan()');assert.match(html,/1\/\d+ executed/);assert.match(html,/<b class="num">1×<\/b>/);
  run(c,"updateSession(ctx,badge,d=>{d.rating='negative'})");assert.equal(read(c,'state.sessions[sessionKey(ctx.batch)].drills[badge].rating'),'negative');
  // A player marked absent afterwards is taken off the session, so they are not counted.
  run(c,"ui.absent.add(ids[0]);updateSession(dayContext())");
  assert.ok(!read(c,'state.sessions[sessionKey(ctx.batch)].drills[badge].players').includes(read(c,'ids[0]')));
  // Unticking clears the rating and the count.
  run(c,"updateSession(dayContext(),badge,d=>{d.executed=false;d.rating=null})");assert.deepEqual(read(c,'drillCounts(state.sessions)'),{});
});
