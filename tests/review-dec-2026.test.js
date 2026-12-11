// December design review: naming, Coaches / Venues split, dashboard cards, badge criteria, way back to lists, pagination.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const coaching=fs.readFileSync(new URL('../js/coaching-logic.js',import.meta.url),'utf8');
const active=fs.readFileSync(new URL('../js/workspace.js',import.meta.url),'utf8');
function load(){const node={hidden:true,inert:false,setAttribute(){},classList:{toggle(){}},insertAdjacentHTML(){}};const c=vm.createContext({console,Date,Math,Map,Set,Intl,Array,Object,String,Number,JSON,parseInt,parseFloat,isNaN,document:{body:node,getElementById:()=>node,querySelector:()=>node,addEventListener(){}},window:{addEventListener(){}},matchMedia:()=>({matches:false}),setTimeout:()=>0,requestAnimationFrame:()=>0});vm.runInContext(coaching,c);vm.runInContext(active.replace('state=seeded();render();','state=seeded();state.sessions={};'),c);return c}
const run=(c,code)=>vm.runInContext(code,c);
const read=(c,expr)=>JSON.parse(run(c,'JSON.stringify('+expr+')'));
const text=html=>html.replace(/<svg[\s\S]*?<\/svg>/g,' ').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');

test('#5: menu names are in title case and Coaches and Venues are separate pages',()=>{
  const c=load();
  run(c,"ui.role='admin'");assert.deepEqual(read(c,'navItems().map(i=>i[1])'),['Academy Dashboard','Players','Coaches','Venues','Assessment Planner','Curriculum','Skill Mapping','Settings']);
  run(c,"ui.role='hc'");assert.deepEqual(read(c,'navItems().map(i=>i[1])'),['Academy Dashboard','Players','Coaches','Venues','Assessment Planner']);
  run(c,"ui.role='c1'");assert.deepEqual(read(c,'navItems().map(i=>i[1])'),['My Players','Day Plan','Assessment Planner']);
  run(c,"ui.role='admin'");
  const coaches=run(c,'vTeam()'),venues=run(c,'vVenues()');
  assert.match(coaches,/<h1>Coaches /);assert.doesNotMatch(coaches,/class="venue-card"|Training Batches/);
  assert.match(venues,/<h1>Venues /);assert.equal((venues.match(/class="card venue-card"/g)||[]).length,3);assert.match(venues,/Training Batches/);
  run(c,"ui.view='overview';markBack();ui.view='students'");assert.match(run(c,'vStudents()'),/Back to Academy Dashboard/);
});

test('#3: dashboard shows four coloured summary cards with clear names and numbers',()=>{
  const c=load();run(c,"ui.role='admin'");const html=run(c,'vOverview()');
  for(const k of ['players','skill','level','attn'])assert.match(html,new RegExp(`class="kpi-card kpi-${k}"`));
  assert.deepEqual([...html.matchAll(/class="kpi-title">([^<]+)</g)].map(m=>m[1]),['Players','Skill Badges Earned','Level-ups','Need Attention']);
  assert.match(html,/class="kpi-v num">54</);assert.doesNotMatch(html,/Academy roster|Active students/);
});

test('#9: the top-bar date carries an icon and the full date',()=>{
  const c=load();assert.match(active,/getElementById\('clock'\)\.innerHTML=ic\('cal',15\)\+'<span>Today · '/);
});

test('#10: Curriculum shows badge criteria that follow the current rules',()=>{
  const c=load();run(c,"ui.role='admin'");let html=run(c,'vCurriculum()');
  assert.match(html,/<h1>Curriculum /);assert.match(html,/Badge Criteria/);assert.doesNotMatch(html,/<details class="card curriculum-rules"/);
  assert.match(text(html),/All 4 Spark skill badges earn the Scout badge/);
  assert.match(text(html),/All 4 Scout skill badges and every earlier collection earn the Star badge/);
  assert.match(text(html),/Pass: every video scores 70\+/);
  run(c,"rules.threshold=75;rules.levelRule='count'");html=run(c,'vCurriculum()');
  assert.match(text(html),/Any 8 skill badges earn the Star badge/);assert.match(text(html),/scores 75\+/);
  run(c,"rules.threshold=70;rules.levelRule='tier';ui.skill={id:'overhead'}");
  assert.match(run(c,'portalSkillHTML()'),/Badge Criteria/);
});

test('#7: a player opened from a dashboard list leads back to that list',()=>{
  const c=load();run(c,"ui.role='admin';ui.insight={kind:'skill',month:'2026-11'}");
  run(c,"ui.prof={id:state.students[0].id,tab:'badges',sel:null,from:{kind:'insight',insight:ui.insight}};ui.insight=null");
  assert.equal(run(c,'profileBackHTML()').includes('Back to Skill Badges Earned'),true);
  run(c,"ui.prof.from={kind:'coach',id:'c1'}");assert.match(run(c,'profileBackHTML()'),/Back to Divya Shetty’s profile/);
  run(c,"ui.prof.from=null");assert.equal(run(c,'profileBackHTML()'),'');
});

test('#6: shared pager shows 10 rows, offers Full View and returns to page 1 when filters change',()=>{
  const c=load();const rows=Array.from({length:23},(_,i)=>i);
  run(c,'var R='+JSON.stringify(rows));
  let pg=read(c,"pageOf('t',R,'a')");assert.deepEqual(pg.rows,rows.slice(0,10));assert.equal(pg.pages,3);
  run(c,"ui.pages.t=2");pg=read(c,"pageOf('t',R,'a')");assert.deepEqual(pg.rows,[20,21,22]);
  assert.match(run(c,"pagerHTML(pageOf('t',R,'a'))"),/Showing <b class="num">21–23<\/b> of <b class="num">23<\/b>/);
  pg=read(c,"pageOf('t',R,'b')");assert.equal(pg.page,0,'a new filter goes back to page 1');
  run(c,"ui.full.t=true");pg=read(c,"pageOf('t',R,'b')");assert.equal(pg.rows.length,23);assert.match(run(c,"pagerHTML(pageOf('t',R,'b'))"),/Paged View/);
  assert.equal(run(c,"pagerHTML(pageOf('short',[1,2,3]))"),'','no pager for short lists');
});

test('#6: players list pages and sorts by column',()=>{
  const c=load();run(c,"ui.role='admin';ui.view='students';ui.group='none'");
  let html=run(c,'vStudents()');assert.equal((html.match(/class="prow"/g)||[]).length,10);assert.match(html,/Showing <b class="num">1–10<\/b> of <b class="num">54<\/b>/);
  assert.match(html,/data-act="sortCol" data-s="name"/);
  run(c,"ui.sort='name';ui.sortRev=false");const asc=[...run(c,'vStudents()').matchAll(/aria-label="Open ([^"]+)"/g)].map(m=>m[1]);
  run(c,"ui.sortRev=true");const desc=[...run(c,'vStudents()').matchAll(/aria-label="Open ([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(asc,[...asc].sort((a,b)=>a.localeCompare(b)));assert.notDeepEqual(asc,desc);
  run(c,"ui.full={players:true}");assert.equal((run(c,'vStudents()').match(/class="prow"/g)||[]).length,54);
});

test('#6: dashboard drill-down lists page and sort by name',()=>{
  const c=load();run(c,"ui.role='admin';ui.insight={kind:'skill',month:'2026-11'}");
  let html=run(c,'portalInsightHTML()');assert.equal((html.match(/class="insight-row"/g)||[]).length,10);assert.match(html,/data-act="insightSort" data-s="name"/);
  run(c,"ui.insight={...ui.insight,sort:'name'}");const names=[...run(c,'portalInsightHTML()').matchAll(/class="insight-row"[^>]*>[\s\S]*?<b>([^<]+)<\/b>/g)].map(m=>m[1]);
  assert.deepEqual(names,[...names].sort((a,b)=>a.localeCompare(b)));
});

test('#13: coach and venue cards show photo or initials, details and labelled numbers',()=>{
  const c=load();run(c,"ui.role='admin'");const coaches=run(c,'vTeam()'),venues=run(c,'vVenues()');
  assert.equal((coaches.match(/class="av k-(head|assistant) coach-face person-photo"/g)||[]).length,4);
  assert.match(text(coaches),/Venues Malleshwaram · Indiranagar/);assert.match(text(coaches),/Need Attention/);
  assert.match(venues,/class="venue-coach"/);assert.match(text(venues),/Batches/);
  run(c,"CO.c1.photo='assets/coaches/divya.jpg'");assert.match(run(c,'vTeam()'),/src="assets\/coaches\/divya.jpg"/);
  assert.equal(run(c,"validPhoto('assets/x.jpg\" onerror=\"x')"),false);
});
