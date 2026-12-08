// Live mode end to end against a REAL SportsIntelligence `assetmgmt` server (with the
// academy-workspace module). Drives the portal in a browser and checks every write
// through the backend's own APIs. Use a local or staging server, never production:
// it adds a coach, a player, assessments and settings to the academy it signs in to.
//
//   PSB_API_BASE=http://127.0.0.1:4501 PSB_EMAIL=… PSB_PASSWORD=… \
//   [PSB_OTHER_EMAIL=… PSB_OTHER_PASSWORD=…]   (a non-academy account, to check it is refused)
//   node tests/browser-real.cjs
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const API=String(process.env.PSB_API_BASE||'').replace(/\/+$/,''),EMAIL=process.env.PSB_EMAIL,PASSWORD=process.env.PSB_PASSWORD;
if(!API||!EMAIL||!PASSWORD){console.error('Set PSB_API_BASE, PSB_EMAIL and PSB_PASSWORD.');process.exit(2)}
const ROOT=path.resolve(__dirname,'..'),TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg'};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,ms=12000){const end=Date.now()+ms;let v;while(Date.now()<end){try{v=await fn()}catch(_){v=null}if(v)return v;await sleep(250)}return v}

// The backend, called directly (same token the portal uses).
let TOKEN='';
async function call(method,p,body){
  const r=await fetch(API+p,{method,headers:{'Content-Type':'application/json',Authorization:'Bearer '+TOKEN},body:body===undefined?undefined:JSON.stringify(body)});
  const j=await r.json().catch(()=>null);if(!r.ok)throw new Error(`${method} ${p} → ${r.status} ${j?.message||''}`);return j?.data;
}
const sync=()=>call('GET','/assetmgmt/academy-workspace/sync');
const players=()=>call('GET','/assetmgmt/academy/players?limit=0');
const coaches=()=>call('GET','/assetmgmt/academy/coaches?limit=0');

(async()=>{
  // Serve the portal with live mode pointed at the backend.
  const srv=http.createServer((req,res)=>{
    const u=new URL(req.url,'http://x');
    if(u.pathname==='/js/config.js'){res.writeHead(200,{'Content-Type':'text/javascript'});return res.end(`window.PSB_CONFIG={apiBase:${JSON.stringify(API)},pollMs:3000};`)}
    const f=path.resolve(ROOT,'.'+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname)));
    if(!f.startsWith(ROOT+path.sep)||/[\\/](\.git|node_modules|tools|tests)[\\/]/.test(f)){res.writeHead(404);return res.end()}
    fs.readFile(f,(e,b)=>{if(e){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});res.end(b)});
  });
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));const BASE=`http://127.0.0.1:${srv.address().port}`;
  const browser=await chromium.launch(),page=await browser.newPage({viewport:{width:1360,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const res=[];const ok=(name,cond,info)=>{res.push([name,!!cond]);console.log(cond?'  ✓':'  ✗',name,cond?'':(info===undefined?'':JSON.stringify(info)))};
  const run=Date.now().toString().slice(-6),coachPhone='98'+run+'11',playerPhone='97'+run+'22';
  try{
    await page.goto(BASE+'/');await page.waitForSelector('#psbLogin');
    if(process.env.PSB_OTHER_EMAIL){
      await page.fill('#liveEmail',process.env.PSB_OTHER_EMAIL);await page.fill('#livePassword',process.env.PSB_OTHER_PASSWORD||'');await page.click('#liveLoginBtn');
      await page.waitForSelector('#liveLoginError:not([hidden])');
      ok('a non-academy account is refused',/PSB workspace/i.test(await page.textContent('#liveLoginError'))&&!(await page.evaluate(()=>localStorage.getItem('psb_auth_token'))));
    }
    await page.fill('#liveEmail',EMAIL);await page.fill('#livePassword','not-the-password');await page.click('#liveLoginBtn');
    await page.waitForSelector('#liveLoginError:not([hidden])');
    ok('wrong password is rejected',/incorrect/i.test(await page.textContent('#liveLoginError')));
    await page.fill('#livePassword',PASSWORD);await page.click('#liveLoginBtn');
    await page.waitForFunction(()=>window.PSBLive?.ready,null,{timeout:20000});
    TOKEN=await page.evaluate(()=>localStorage.getItem('psb_auth_token'));
    const [P0,C0,L0]=await Promise.all([players(),coaches(),call('GET','/assetmgmt/locations')]);
    const loaded=await page.evaluate(()=>({n:state.students.length,venues:VENUES.filter(v=>!v.placeholder).map(v=>v.id).sort(),coaches:COACHES.filter(c=>!c.placeholder).map(c=>c.id).sort()}));
    ok('every player loads',loaded.n===P0.length,{ui:loaded.n,api:P0.length});
    ok('active venues load',loaded.venues.join()===L0.filter(l=>l.isActive!==false).map(l=>l._id).sort().join());
    ok('every coach loads',loaded.coaches.join()===C0.map(c=>c._id).sort().join());
    ok('status badge hidden while connected',await until(()=>page.evaluate(()=>PSBLive.status==='live'))&&!(await page.isVisible('#livePill')));


    // Add a venue → POST /locations; head coaches cover it; its details are saved with the settings.
    await page.evaluate(()=>{ui.view='team';render()});
    await page.click('[data-act="addVenue"]');await page.waitForSelector('#fVenueNote');
    await page.fill('#fName','Venue '+run);await page.fill('#fVenueNote','Test centre · 2 courts');await page.click('#fVenueSave');
    const venue=await until(async()=>(await call('GET','/assetmgmt/locations')).find(l=>l.name==='Venue '+run));
    ok('venue created on the server',venue);
    ok('new venue shows in the portal with its details',venue&&await until(()=>page.evaluate(id=>VE[id]?.sub==='Test centre · 2 courts'&&COACHES.filter(c=>c.role==='head').every(c=>c.venues.includes(id)),venue._id)));
    ok('venue details saved with the settings',venue&&await until(async()=>(await sync()).config?.venueNotes?.[venue._id]==='Test centre · 2 courts'));
    // Add a coach with a first batch.
    await page.evaluate(()=>{ui.view='team';render()});
    await page.click('[data-act="addCoach"]');await page.waitForSelector('#fName');
    await page.fill('#fName','Real Test Coach');await page.fill('#fPhone',coachPhone);await page.fill('#fBatch','Real test batch');
    await page.click('[data-act="saveForm"]');
    const coach=await until(async()=>{const c=(await coaches()).find(x=>x.phone?.number===coachPhone);if(!c)return null;const s=await sync();
      const staff=s.staff.find(x=>x.coachId===c._id),batch=s.batches.find(b=>b.coachId===c._id);return staff&&batch?{c,staff,batch}:null},20000);
    ok('coach created on the server, with staff row and first batch',coach,'not found');
    ok('portal switched to the server coach id',coach&&await until(()=>page.evaluate(id=>!!CO[id],coach.c._id)));

    // Add a player under that coach and batch.
    await page.evaluate(()=>{ui.view='students';render()});
    await page.click('[data-act="addPlayer"]');await page.waitForSelector('#fDob');
    const dob=await page.evaluate(()=>{const [y,m]=state.today.split('-');return `${+y-8}-${m}-01`});
    await page.fill('#fName','Real Test Player');await page.fill('#fDob',dob);await page.selectOption('#fGender','Male');await page.fill('#fPhone',playerPhone);
    if(coach){await page.selectOption('#fVenue',coach.batch.venue);await page.selectOption('#fCoach',coach.c._id);await page.selectOption('#fPlayerBatch',coach.batch.id)}
    await page.click('[data-act="saveForm"]');
    const player=await until(async()=>{const p=(await players()).find(x=>x.phone?.number===playerPhone);if(!p)return null;const prof=(await sync()).profiles.find(x=>x.playerId===p._id);return prof?{p,prof}:null},20000);
    ok('player created on the server',player&&player.p.profileData.gender==='male'&&player.p.profileData.dob===dob.split('-').reverse().join('-'),player?.p?.profileData);
    ok('player linked to the chosen coach',player&&player.p.roleAssociation?.associates?.map(String).includes(coach?.c._id));
    ok('workspace profile stored with batch and age',player&&player.prof.batchId===coach?.batch.id&&player.prof.age===8,player?.prof);

    // Settings: link recording modules, change the notice period.
    await page.evaluate(()=>{ui.view='settings';render()});
    const mods=await page.$$eval('[data-live-level] option:not([value=""]):not([disabled])',o=>o.map(x=>x.value));
    ok('recording modules come from the server',mods.length>0);
    for(const lv of ['spark','scout','star','champ'])if(mods[0])await page.selectOption(`[data-live-level="${lv}"]`,mods[0]);
    const v0=(await sync()).config?.version||0;
    const notice=await page.evaluate(()=>+document.getElementById('pNotice').value===10?11:10);await page.fill('#pNotice',String(notice));await page.press('#pNotice','Tab');
    const cfg=await until(async()=>{const c=(await sync()).config;return c&&c.version>v0&&c.plan?.notice===notice&&c.levelModules?.spark===mods[0]?c:null});
    ok('settings saved with a new version',cfg,'not saved');
    ok('curriculum saved with settings',cfg?.curriculum?.sets?.length>0);

    // Book the new player onto their next assessment day.
    const booking=await page.evaluate(id=>{const st=S(id);if(!st)return null;for(const d of assessmentDays(state.today,10)){const L=levelForDate(d,st.venue);if(L&&assessmentEligibility(st,L.id).eligible&&!PSBLive.locked(d,st.venue)&&!(state.plans[d]||[]).includes(id)){(state.plans[d]||=[]).push(id);render();return {date:d,level:L.id}}}return null},player?.p._id);
    ok('found an assessment day for the player',booking);
    const findAsm=async()=>{if(!booking)return null;const list=(await call('GET',`/assetmgmt/academy-assessment?startDate=${booking.date}&endDate=${booking.date}&limit=100`)).assessments;
      for(const a of list){const ps=(await call('GET',`/assetmgmt/academy-assessment/${a._id}/participants`)).participants;if(ps.some(p=>String(p.userId)===player.p._id))return a}return null};
    const asm=await until(findAsm,20000);
    ok('booking creates the assessment with the player',asm,asm?'':await page.evaluate(()=>({status:PSBLive.status,ops:PSBLive._debug.pendingOps().map(o=>o.type+':'+(o.date||o.id||'')),busy:PSBLive._debug.L.busy,retry:PSBLive._debug.L.retryAt-Date.now(),toasts:[...document.querySelectorAll('#toast div')].map(d=>d.textContent)})));
    ok('assessment uses the linked module and attendance',asm&&asm.assessmentType===mods[0]);
    await page.evaluate(b=>{state.plans[b.date]=state.plans[b.date].filter(x=>x!==b.id);render()},{...booking,id:player?.p._id});
    ok('removing the only booking removes the PSB assessment',await until(async()=>!(await findAsm())&&!(await call('GET',`/assetmgmt/academy-assessment?startDate=${booking.date}&endDate=${booking.date}&limit=100`)).assessments.some(a=>a._id===asm?._id),20000));

    // Assessment day workflow on the real backend: coach link, attendance, recording gate, review gate.
    // (Uploads need the SmartAssessments app and S3, so recording itself isn't simulated here.)
    if(booking){
      await page.evaluate(b=>{(state.plans[b.date]||=[]).push(b.id);render()},{...booking,id:player?.p._id});
      const day=await until(findAsm,20000);
      const full=day&&await call('GET','/assetmgmt/academy-assessment/'+day._id);
      ok('the booked day gets a recording coach',full?.attendanceData?.coach?.exists===true&&!!full.attendanceData.coach.coachId,full?.attendanceData?.coach);
      const venue=await page.evaluate(id=>S(id)?.venue,player?.p._id);
      if(day){
      await page.evaluate(b=>{ui.view='planner';ui.planDay=b.date;render()},booking);
      const btn=`[data-day="open"][data-d="${booking.date}"][data-v="${venue}"]`;
      await until(()=>page.$(btn),20000);await page.click(btn);await page.waitForSelector('#psbDay .day-steps',{timeout:20000});
      const parts=day?(await call('GET','/assetmgmt/academy-assessment/'+day._id+'/participants')).participants:[];
      for(const p of parts)await page.click(`#psbDay [data-day="mark"][data-p="${p.participantId}"][data-s="PRESENT"]`);
      await page.click('#psbDay [data-day="closeAsk"]');await page.click('#psbDay [data-day="closeConfirm"]');
      ok('closing attendance in PSB opens recording on the server',await until(async()=>{const a=await call('GET','/assetmgmt/academy-assessment/'+day._id);return a.attendanceSession?.status==='CLOSED'&&a.state==='RECORDING_IN_PROGRESS'},20000));
      ok('Recording lists the players waiting for videos',await until(()=>page.$$eval('#psbDay .day-table tbody tr',r=>r.length>0&&r.every(x=>/Pending/.test(x.textContent))),20000));
      await page.click('#psbDay [data-day="tab"][data-t="reports"]');
      ok('Submit for review waits for a fully recorded player',await page.$eval('#psbDay [data-day="reviewAsk"]',b=>b.disabled));
      await page.keyboard.press('Escape');
      ok('a closed day keeps its player list',await page.evaluate(b=>!plannerRemoveStudent(b.date,b.id),{...booking,id:player?.p._id}));
    }
    }

    // Activity is stored.
    await page.evaluate(t=>{state.log.unshift({date:state.today,kind:'info',text:t});render()},'Real test '+run);
    ok('activity entries are posted',await until(async()=>(await sync()).activity.some(e=>e.text==='Real test '+run)));

    // A result recorded elsewhere arrives by polling.
    const today=await page.evaluate(()=>state.today),vids=await page.evaluate(()=>videosOf('spark').map(v=>v.id));
    await call('PUT','/assetmgmt/academy-workspace/attempts/realtest-'+run,{playerId:player?.p._id,level:'spark',date:today,scores:Object.fromEntries(vids.map(v=>[v,95]))});
    ok('a result saved on the server appears without reload',await until(()=>page.evaluate(id=>S(id)&&ev(S(id)).earnedCount===4,player?.p._id),20000));
    await call('PUT','/assetmgmt/academy-workspace/players/'+player?.p._id,{...player.prof,note:'Edited elsewhere'});
    ok('an edit from another device appears',await until(()=>page.evaluate(id=>S(id)?.note==='Edited elsewhere',player?.p._id),20000));

    // Two devices: a stale settings write is refused and the portal reloads.
    await call('PUT','/assetmgmt/academy-workspace/config',{...(await sync()).config,version:(await sync()).config.version,plan:{...(await sync()).config.plan,notice:12}});
    await page.evaluate(()=>{PLAN.notice=11;render()});
    ok('a stale settings write reloads the latest settings',await until(()=>page.evaluate(()=>PLAN.notice===12),20000));

    // Sign out.
    await page.evaluate(()=>{ui.view='settings';render()});await page.click('.live-settings [data-live="signout"]');await page.waitForSelector('#psbLogin');
    ok('sign out clears the session',!(await page.evaluate(()=>localStorage.getItem('psb_auth_token'))));
    ok('no page errors',!errors.length,errors);
  }catch(e){console.error(e);res.push(['run',false])}
  finally{await browser.close();srv.close()}
  const failed=res.filter(r=>!r[1]);
  console.log(failed.length?`real backend: ${failed.length} of ${res.length} failed`:`real backend: all ${res.length} passed`);
  process.exit(failed.length?1:0);
})();
