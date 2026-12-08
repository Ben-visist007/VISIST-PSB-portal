// Live mode end to end against tools/mock-backend.mjs: sign-in, load, every write path,
// remote updates arriving by polling, offline retry, server rejection and sign-out.
// Run: node tests/browser-live.js   (needs Playwright; set PLAYWRIGHT_PATH if not resolvable)
const {spawn}=require('node:child_process');
const path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const PORT=4310+Math.floor(Math.random()*50),BASE=`http://127.0.0.1:${PORT}`;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const jpost=(p,b)=>fetch(BASE+p,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b||{})}).then(r=>r.json());
const mock=()=>fetch(BASE+'/__mock/state').then(r=>r.json());
async function until(fn,ms=8000){const end=Date.now()+ms;let v;while(Date.now()<end){v=await fn();if(v)return v;await sleep(150)}return v}

(async()=>{
  const srv=spawn(process.execPath,[path.join(__dirname,'../tools/mock-backend.mjs'),'--port',String(PORT)],{env:{...process.env,PSB_POLL_MS:'1500'},stdio:['ignore','pipe','inherit']});
  await new Promise(r=>srv.stdout.once('data',r));
  const browser=await chromium.launch(),page=await browser.newPage({viewport:{width:1360,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message+' @ '+res.length+' '+(e.stack||'').split('\n').slice(0,6).join(' | ')));
  const res=[];const ok=(name,cond,info)=>{res.push([name,!!cond]);if(!cond)console.log('  ✗',name,info??'')};
  try{
    await page.goto(BASE+'/');
    await page.waitForSelector('#psbLogin');
    ok('no demo simulator in the portal',!(await page.$('#simBtn'))&&!(await page.$('#sim')));
    await page.fill('#liveEmail','admin@psb.test');await page.fill('#livePassword','wrong');await page.click('#liveLoginBtn');
    await page.waitForSelector('#liveLoginError:not([hidden])');
    ok('wrong password is rejected',/incorrect/i.test(await page.textContent('#liveLoginError')));
    await page.fill('#livePassword','psb-demo-2026');await page.click('#liveLoginBtn');
    await page.waitForFunction(()=>window.PSBLive?.ready,null,{timeout:10000});
    const db=await mock();
    const loaded=await page.evaluate(()=>({n:state.students.length,venues:VENUES.map(v=>v.name),coaches:COACHES.length,attempts:state.students.reduce((a,s)=>a+s.attempts.length,0),today:state.today,academy:ACADEMY.name}));
    ok('players load from the backend',loaded.n===db.players.length,loaded);
    ok('venues load from locations',loaded.venues.join()===db.locations.map(l=>l.name).join());
    ok('coaches load',loaded.coaches===db.coaches.length);
    ok('assessment history loads',loaded.attempts===Object.keys(db.psb.attempts).length);
    ok('academy name from the session',loaded.academy==='Padukone School of Badminton');
    ok('today is the real date',/^\d{4}-\d{2}-\d{2}$/.test(loaded.today)&&loaded.today!=='2026-11-17');
    ok('status badge hidden while connected',!(await page.isVisible('#livePill')));
    const html=await page.textContent('#main');ok('overview renders',html.length>200);

    // No raw server ids leak into any screen, for any role.
    const leaks=await page.evaluate(()=>{const out=[];const roles=['admin',...COACHES.map(c=>c.id)];
      for(const role of roles){ui.role=role;for(const view of ['overview','students','team','planner','dayplan','curriculum','mapping','settings']){ui.view=view;try{render()}catch(e){out.push(role+'/'+view+': '+e.message);continue}
        const t=document.getElementById('main').innerText;if(/[0-9a-f]{24}/i.test(t))out.push(role+'/'+view)}}
      ui.role='admin';const st=state.students[0];ui.view='students';render();openProfile(st.id);if(/[0-9a-f]{24}/i.test(document.getElementById('modal').innerText))out.push('profile');ui.prof=null;renderModal();
      ui.coachProf=COACHES[1].id;render();if(/[0-9a-f]{24}/i.test(document.body.innerText))out.push('coach profile');ui.coachProf=null;ui.view='overview';render();return out});
    ok('no server ids shown on any screen or role',!leaks.length,leaks);

    // Session survives a reload.
    await page.reload();await page.waitForFunction(()=>window.PSBLive?.ready,null,{timeout:10000});
    ok('session persists across reload',!(await page.$('#psbLogin')));

    // Add player → POST /academy/players + workspace profile.
    await page.evaluate(()=>{ui.view='students';render()});
    await page.click('[data-act="addPlayer"]');await page.waitForSelector('#fName');
    ok('live form asks for date of birth and gender',await page.isVisible('#fDob')&&await page.isVisible('#fGender')&&!(await page.$('#fAge')));
    const dob9=await page.evaluate(()=>{const [y,m,d]=state.today.split('-');return `${+y-9}-${m}-01`});
    await page.fill('#fName','Test Live Player');await page.fill('#fDob',dob9);await page.selectOption('#fGender','Female');
    await page.click('[data-act="saveForm"]');
    ok('phone is required in live mode',await page.isVisible('#fName'));
    await page.fill('#fPhone','+91 98765 43210');await page.click('[data-act="saveForm"]');
    const created=await until(async()=>{const d=await mock();const p=d.players.find(x=>x.phone.number==='9876543210');return p&&d.psb.profiles[p._id]?p:null});
    ok('new player is created on the server with gender and date of birth',created&&created.profileData.name.firstName==='Test'&&created.profileData.gender==='female'&&created.profileData.dob===dob9.split('-').reverse().join('-'));// stored DD-MM-YYYY like the real backend
    const localId=await until(()=>page.evaluate(()=>state.students.find(s=>s.name==='Test Live Player')?.id));
    ok('local id is replaced by the server id',created&&localId===created._id,localId);
    ok('player profile stored with age',created&&(await mock()).psb.profiles[created._id].age===9);


    // Add a venue → POST /locations; head coaches cover it; its details are saved with the settings.
    await page.evaluate(()=>{ui.view='team';render()});
    await page.click('[data-act="addVenue"]');await page.waitForSelector('#fVenueNote');
    await page.fill('#fName','Jayanagar Test');await page.fill('#fVenueNote','Test centre · 2 courts');await page.click('#fVenueSave');
    const venue=await until(async()=>(await mock()).locations.find(l=>l.name==='Jayanagar Test'));
    ok('venue created on the server',venue);
    ok('new venue shows in the portal with its details',venue&&await until(()=>page.evaluate(id=>VE[id]?.sub==='Test centre · 2 courts'&&COACHES.filter(c=>c.role==='head').every(c=>c.venues.includes(id)),venue._id)));
    ok('venue details saved with the settings',venue&&await until(async()=>(await mock()).psb.config?.venueNotes?.[venue._id]==='Test centre · 2 courts'));
    // Add coach → POST /academy/coaches, then staff row and first batch under the server id.
    await page.evaluate(()=>{ui.view='team';render()});
    await page.click('[data-act="addCoach"]');await page.waitForSelector('#fName');
    await page.fill('#fName','Sana Khan');await page.fill('#fBatch','Sunrise group');await page.click('[data-act="saveForm"]');
    ok('coach phone is required in live mode',await page.isVisible('#fPhone'));
    await page.fill('#fPhone','98450 77777');await page.click('[data-act="saveForm"]');
    const coach=await until(async()=>{const d=await mock();const c=d.coaches.find(x=>x.phone.number==='9845077777');return c&&d.psb.staff[c._id]&&Object.values(d.psb.batches).some(b=>b.coachId===c._id)?c:null});
    ok('new coach is created on the server with staff role and first batch',coach&&coach.profileData.name.firstName==='Sana');
    ok('local coach id is replaced by the server id',coach&&await page.evaluate(id=>!!CO[id]&&!COACHES.some(c=>/^c\d{6,}/.test(c.id)),coach._id));

    // Reassign a coach → PSB player profile.
    const move=await page.evaluate(()=>{const st=state.students.find(s=>s.attempts.length);const b=state.batches.find(b=>b.coachId!==st.coachId&&b.venue===st.venue)||state.batches.find(b=>b.coachId!==st.coachId);assignStudentBatch(st.id,b.id);render();return {id:st.id,coach:b.coachId,batch:b.id}});
    ok('coach reassignment saved',await until(async()=>(await mock()).psb.profiles[move.id]?.batchId===move.batch&&(await mock()).psb.profiles[move.id].coachId===move.coach));

    // Edit a batch.
    const bid=await page.evaluate(()=>{const b=state.batches[0];b.end=b.end==='18:30'?'18:45':'18:30';render();return {id:b.id,end:b.end}});
    ok('batch edit saved',await until(async()=>(await mock()).psb.batches[bid.id]?.end===bid.end));

    // Settings → config (versioned).
    const v0=(await mock()).psb.config.version;
    await page.evaluate(()=>{ui.view='settings';render()});
    await page.fill('#pNotice','9');await page.press('#pNotice','Tab');
    ok('settings saved with a new version',await until(async()=>{const c=(await mock()).psb.config;return c.plan.notice===9&&c.version===v0+1}));
    ok('curriculum stored on first settings save',(await mock()).psb.config.curriculum?.sets?.length===16);
    const mods=await page.$$eval('[data-live-level]',s=>s.length);ok('recording modules are linkable per level',mods===4);

    // Book → assessment + participants; remove → participant deleted.
    const booking=await page.evaluate(()=>{for(const d of assessmentDays(state.today,8)){const L=levelForDate(d);const st=state.students.find(s=>s.phone&&levelForDate(d,s.venue)&&assessmentEligibility(s,levelForDate(d,s.venue).id).eligible&&!(state.plans[d]||[]).includes(s.id));if(st){(state.plans[d]||=[]).push(st.id);render();return {date:d,id:st.id,venue:st.venue,level:L.id}}}return null});
    ok('found a bookable player',booking);
    const asm=await until(async()=>{const d=await mock();return d.assessments.find(a=>a.date.startsWith(booking.date)&&a.participants.some(p=>p.userId===booking.id))});
    ok('booking creates the backend assessment with the participant',asm);
    ok('assessment uses the linked recording module',asm&&asm.assessmentType===(await mock()).psb.config.levelModules[booking.level]&&asm.attendanceRequired===true);
    await page.evaluate(b=>{state.plans[b.date]=state.plans[b.date].filter(x=>x!==b.id);render()},booking);
    ok('removing a booking deletes the participant',await until(async()=>{const a=(await mock()).assessments.find(x=>x._id===asm._id);return !a||!a.participants.some(p=>p.userId===booking.id)}));
    ok('an emptied PSB assessment day is removed from the backend',await until(async()=>!(await mock()).assessments.some(x=>x._id===asm._id)));
    await page.evaluate(b=>{(state.plans[b.date]||=[]).push(b.id);render()},booking);
    ok('booking again recreates the day',await until(async()=>(await mock()).assessments.some(a=>a.date.startsWith(booking.date)&&a.participants.some(p=>p.userId===booking.id))));

    // Assessment day: the Assessment Portal workflow inside PSB (Players → Attendance → Recording → Reports).
    const second=await page.evaluate(b=>{const L=levelForDate(b.date,b.venue);const st=state.students.find(s=>s.id!==b.id&&s.venue===b.venue&&s.phone&&batchForStudent(s)&&assessmentEligibility(s,L.id).eligible&&!(state.plans[b.date]||[]).includes(s.id));
      if(!st)return null;state.plans[b.date].push(st.id);render();return st.id},booking);
    const day=await until(async()=>{const d=await mock();const a=d.assessments.find(x=>x.date.startsWith(booking.date)&&x.participants.some(p=>p.userId===booking.id));return a&&(!second||a.participants.some(p=>p.userId===second))?a:null});
    ok('a recording coach is linked when the day is created',day?.attendanceData?.coach?.exists===true&&!!day.attendanceData.coach.coachId,day?.attendanceData);
    await page.evaluate(b=>{ui.view='planner';ui.planDay=b.date;render()},booking);
    const openBtn=`[data-day="open"][data-d="${booking.date}"][data-v="${booking.venue}"]`;
    ok('the planner offers Open day for the venue',await until(()=>page.$(openBtn)));
    await page.click(openBtn);await page.waitForSelector('#psbDay .day-steps');
    ok('the day opens on Attendance once players and a coach are in',await page.textContent('#psbDay [role=tab][aria-selected=true]').then(t=>/Attendance/.test(t)));
    await page.click('#psbDay [data-day="tab"][data-t="players"]');
    ok('Players lists the roster and the linked recording coach',await page.$$eval('#psbDay .day-table tbody tr',r=>r.length)===day.participants.length&&await page.$eval('#dayCoach',(s,id)=>s.value===id,day.attendanceData.coach.coachId));
    const otherCoach=await page.$$eval('#dayCoach option',(o,id)=>o.map(x=>x.value).find(v=>v&&v!==id)||null,day.attendanceData.coach.coachId);
    if(otherCoach){await page.selectOption('#dayCoach',otherCoach);ok('changing the recording coach saves it',await until(async()=>(await mock()).assessments.find(a=>a._id===day._id)?.attendanceData.coach.coachId===otherCoach))}
    await page.click('#psbDay [data-day="tab"][data-t="attendance"]');
    ok('closing attendance waits until everyone is marked',await page.$eval('#psbDay [data-day="closeAsk"]',b=>b.disabled));
    const pid=id=>day.participants.find(p=>p.userId===id).participantId;
    await page.click(`#psbDay [data-day="mark"][data-p="${pid(booking.id)}"][data-s="PRESENT"]`);
    if(second)await page.click(`#psbDay [data-day="mark"][data-p="${pid(second)}"][data-s="ABSENT"]`);
    ok('attendance drafts save automatically',await until(async()=>(await mock()).assessments.find(a=>a._id===day._id).participants.find(p=>p.userId===booking.id).attendanceStatus==='PRESENT',5000));
    await page.click('#psbDay [data-day="closeAsk"]');await page.click('#psbDay [data-day="closeConfirm"]');
    ok('closing attendance starts recording',await until(async()=>{const a=(await mock()).assessments.find(x=>x._id===day._id);return a.attendanceSession.status==='CLOSED'&&a.state==='RECORDING_IN_PROGRESS'}));
    ok('the day moves to Recording',await until(()=>page.textContent('#psbDay [role=tab][aria-selected=true]').then(t=>/Recording/.test(t))));
    ok('the planner keeps a closed venue’s player list',await page.evaluate(b=>!plannerRemoveStudent(b.date,b.id)&&state.plans[b.date].includes(b.id),booking));
    if(second){
      await page.click('#psbDay [data-day="tab"][data-t="attendance"]');await page.waitForSelector('#psbDay [data-day="bookAbsent"]');
      const next=await page.$eval('#dayMakeUpDate',s=>s.value);await page.click('#psbDay [data-day="bookAbsent"]');
      ok('absent players can be booked on the next day of the level',await until(async()=>(await mock()).assessments.some(a=>a.date.startsWith(next)&&a.participants.some(p=>p.userId===second))),next);
      await page.click('#psbDay [data-day="tab"][data-t="recording"]');
    }
    await jpost('/__mock/upload',{assessmentId:day._id,userId:booking.id,count:2});
    await page.click('#psbDay [data-day="refresh"]');
    ok('Recording shows partial uploads from the app',await until(()=>page.$$eval('#psbDay .day-table tbody tr',r=>r.some(x=>/2\/4/.test(x.textContent)&&/In progress/.test(x.textContent)))));
    await jpost('/__mock/upload',{assessmentId:day._id,userId:booking.id});
    await page.click('#psbDay [data-day="refresh"]');
    ok('Recording shows a player complete',await until(()=>page.$$eval('#psbDay .day-table tbody tr',r=>r.some(x=>/4\/4/.test(x.textContent)&&/Complete/.test(x.textContent)))));
    await page.click('#psbDay [data-day="tab"][data-t="reports"]');
    ok('absent players don’t block submitting',!(await page.$eval('#psbDay [data-day="reviewAsk"]',b=>b.disabled))&&!(await page.$('#dayAck')));
    await page.click('#psbDay [data-day="reviewAsk"]');await page.click('#psbDay [data-day="reviewConfirm"]');
    ok('Submit for review moves the day to reports',await until(async()=>(await mock()).assessments.find(x=>x._id===day._id).state==='RECORDING_COMPLETE'));
    ok('reports wait for the AI review',await until(()=>page.$$eval('#psbDay .day-pill',p=>p.some(x=>/Awaiting feedback/.test(x.textContent)))));
    await jpost('/__mock/review',{assessmentId:day._id});
    await page.click('#psbDay [data-day="refresh"]');
    await page.waitForSelector('#psbDay [data-day="gen"]');await page.click('#psbDay [data-day="gen"]');
    ok('a report is generated and downloadable',await until(()=>page.$$eval('#psbDay .day-table a',a=>a.some(x=>/Download/.test(x.textContent)&&/\.pdf$/.test(x.href)))));
    const [zip]=await Promise.all([page.waitForEvent('download'),page.click('#psbDay [data-day="zip"]')]);
    const zipPath=await zip.path(),zipBytes=require('node:fs').readFileSync(zipPath);
    ok('Download all builds a ZIP of the reports',zipBytes.slice(0,2).toString()==='PK'&&zipBytes.includes('%PDF'),zip.suggestedFilename());
    await page.click('#psbDay [data-day="completeAsk"]');await page.click('#psbDay [data-day="completeConfirm"]');
    ok('the day can be marked complete',await until(async()=>(await mock()).assessments.find(x=>x._id===day._id).state==='ASSESSMENTS_COMPLETE'));
    await page.keyboard.press('Escape');
    ok('Escape closes the day',await until(()=>page.evaluate(()=>document.getElementById('psbDay').hidden)));
    await page.evaluate(()=>PSBLive.refresh());
    ok('the planner shows the day’s stage',await until(()=>page.$eval(openBtn,b=>/Completed/.test(b.previousElementSibling?.textContent||''))));
    // Player videos in the profile.
    await page.evaluate(id=>{openProfile(id);ui.prof.tab='videos';renderModal()},booking.id);
    ok('the profile lists the player’s recorded videos',await until(()=>page.$$eval('#modal .vid-card',c=>c.length===5)));
    await page.click('#modal .vid-card');
    ok('a recorded video plays in the profile',await until(()=>page.$('#modal .vid-player video')));
    await page.evaluate(()=>{ui.prof=null;renderModal()});

    // Activity log entries are posted.
    const n0=(await mock()).psb.activity.length;
    await page.evaluate(()=>{state.log.unshift({date:state.today,kind:'info',text:'Live test entry'});render()});
    ok('activity entries are posted',await until(async()=>(await mock()).psb.activity.length===n0+1&&(await mock()).psb.activity.some(e=>e.text==='Live test entry')));

    // Remote changes arrive by polling: AI result + edit on another device.
    const target=await page.evaluate(()=>{const s=state.students.find(s=>s.attempts.length===0&&s.batchId);return {id:s.id,before:ev(s).earnedCount}});
    const vids=await page.evaluate(()=>videosOf('spark').map(v=>v.id));
    await jpost('/__mock/attempt',{playerId:target.id,level:'spark',date:await page.evaluate(()=>state.today),scores:Object.fromEntries(vids.map(v=>[v,95]))});
    ok('AI result from the server appears without reload',await until(()=>page.evaluate(id=>ev(S(id)).earnedCount===4,target.id),10000));
    await jpost('/__mock/profile',{playerId:target.id,patch:{note:'Changed on another device'}});
    ok('edits from another device appear',await until(()=>page.evaluate(id=>S(id).note==='Changed on another device',target.id),10000));

    // Offline: writes retry and land once the server is back.
    await jpost('/__mock/fail',{prefix:'/assetmgmt/academy-workspace/batches',status:503,times:1});
    const bid2=await page.evaluate(()=>{const b=state.batches[1];b.name='Retry batch';render();return b.id});
    ok('server outage shows offline status',await until(()=>page.evaluate(()=>PSBLive.status==='offline'),4000));
    ok('status badge appears during an outage',await page.isVisible('#livePill')&&/Offline/.test(await page.textContent('#livePill')));
    ok('write retries after an outage',await until(async()=>(await mock()).psb.batches[bid2]?.name==='Retry batch',12000));
    ok('status returns to Live',await until(()=>page.evaluate(()=>PSBLive.status==='live'),8000));
    ok('status badge hides again once saved',await until(async()=>!(await page.isVisible('#livePill')),3000));

    // Rejection: server says no → user told, local change rolled back.
    await jpost('/__mock/fail',{prefix:'/assetmgmt/academy-workspace/players',status:400,message:'Player is locked',times:1});
    const rej=await page.evaluate(()=>{const s=state.students[2];const old=s.note;s.note='Should roll back';render();return {id:s.id,old}});
    ok('rejected change is rolled back to the server copy',await until(()=>page.evaluate(r=>S(r.id).note===r.old,rej),8000));
    ok('rejection is explained',await until(()=>page.evaluate(()=>[...document.querySelectorAll('#toast div')].some(d=>/Player is locked/.test(d.textContent)))));

    // Settings conflict → reload latest.
    const c=(await mock()).psb.config;
    await fetch(BASE+'/__mock/state');// no-op, keeps order
    await page.evaluate(()=>PSBLive._debug.L.configVersion--);
    await page.evaluate(()=>{PLAN.notice=11;render()});
    ok('settings conflict reloads the latest version',await until(()=>page.evaluate(v=>PSBLive._debug.L.configVersion===v&&PLAN.notice===9,c.version),8000));

    // Mobile layout still fits.
    await page.setViewportSize({width:390,height:844});await page.evaluate(()=>{ui.view='overview';render()});
    const over=await page.evaluate(()=>({w:document.documentElement.scrollWidth,iw:innerWidth,wide:[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,5).map(e=>e.tagName+'.'+e.className+' '+Math.round(e.getBoundingClientRect().right))}));
    ok('no horizontal overflow on mobile',over.w<=over.iw+1,over);
    await page.setViewportSize({width:1360,height:900});

    // Sign out.
    await page.evaluate(()=>{ui.view='settings';render()});await page.click('.live-settings [data-live="signout"]');
    await page.waitForSelector('#psbLogin');
    ok('sign out returns to the login screen',!(await page.evaluate(()=>localStorage.getItem('psb_auth_token'))));
    ok('no page errors',!errors.length,errors);
  }catch(e){console.error(e);res.push(['run',false])}
  finally{await browser.close();srv.kill()}
  const failed=res.filter(r=>!r[1]);
  console.log(failed.length?`live: ${failed.length} of ${res.length} failed`:`live: all ${res.length} passed`);
  process.exit(failed.length?1:0);
})();
