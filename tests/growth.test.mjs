import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { parseCsv, parseSearchImport, topTen, comparable, cleanCompany, cleanPlatform, trackingLink, prepareChange, panelState, profileCounts } from '../app/lib/growth/model.ts';
import { companyDefaults, platforms, keywordTargets } from '../app/lib/growth/catalog.ts';
import { verifyGrowthAdmin } from '../app/lib/growth/access.ts';

const scope={engine:'google',start:'2026-11-09',end:'2026-12-06',country:'all',device:'all',searchType:'web'};
// Synthetic test data only. Never imported into the application database.
const csv='Top queries,Clicks,Impressions,CTR,Position\nhemstädning södertälje,1,20,5%,9.5\nprivate.person@example.invalid,0,1,0%,1\nstorstädning stockholm,0,0,0%,\n';
test('measurement evidence stays visible without counting as a channel, public profile or verification',()=>{
  const doc = (key,status='verified',isPublic=true) => ({
    kind:'platform',key,revision:1,updated_at:'2026-12-01',
    value:{public:isPublic,status,evidence:'Synthetic evidence for '+key},
  });
  const tools = [doc('gsc'),doc('bwm')];
  const {platforms:entries} = panelState(tools);
  assert.deepEqual(profileCounts(entries),{channels:21,publicProfiles:0,verified:0});
  assert.equal(entries.length,23);
  for (const {key,value} of tools) {
    const entry=entries.find(p=>p.id===key);
    assert.equal(entry.state.public,true);
    assert.equal(entry.state.status,'verified');
    assert.equal(entry.state.evidence,value.evidence);
  }
  const mixed = panelState([...tools,doc('google'),doc('bing','pending'),doc('apple','verified',false)]);
  assert.deepEqual(profileCounts(mixed.platforms),{channels:21,publicProfiles:2,verified:1});
});
test('query imports require the exact column boundaries and a scalar engine',()=>{
  const merged='"Top queries,Clicks",Impressions,CTR,Position\nhemstädning södertälje,0,1,1';
  assert.throws(()=>parseSearchImport({scope,csv:merged}),/Google Search Console/);
  assert.throws(()=>parseSearchImport({scope:{...scope,engine:['google']},csv}),/sökfilter/);
  assert.equal(parseSearchImport({scope,csv:'\uFEFF'+csv.replace('Top queries','"Top queries"')}).rows[0].clicks,1);
});
test('CSV import retains only target queries, preserves unknowns and counts average positions honestly',()=>{
  const report=parseSearchImport({scope,csv});
  assert.equal(report.rows.length,15); assert.equal(report.exportedRows,3);
  assert.equal(report.rows[0].position,9.5);
  assert.equal(JSON.stringify(report).includes('@'),false);
  assert.deepEqual(topTen(report),{count:1,measured:1,unknown:14});
  assert.deepEqual(topTen(null),{count:null,measured:0,unknown:15});
  assert.equal(report.totals,null);
  assert.equal(report.rows.find(r=>r.query==='storstädning stockholm').position,null);
  assert.equal(report.rows.find(r=>r.query==='flyttstädning stockholm').clicks,null);
  assert.ok(comparable(report,{...report,start:'2026-10-12',end:'2026-11-08'}));
  assert.ok(!comparable(report,{...report,start:'2026-10-12',end:'2026-11-08',country:'swe'}));
  assert.ok(!comparable(report,report));
});
test('CSV rejects malformed, repeated, oversized and incorrect measurements; accepts quoted UTF8 BOM',()=>{
  assert.deepEqual(parseCsv('\uFEFFa,b\r\n"ö,ä","a""b"\r\n'),[['a','b'],['ö,ä','a"b']]);
  for(const bad of ['a,b\n"unterminated,b','a,b\n"x"oops,y','a,b\nx,y,z','x'.repeat(180001),'a,b\n'+('x,y\n'.repeat(1002))]) assert.throws(()=>parseCsv(bad));
  for(const bad of [csv+'hemstädning södertälje,1,20,5%,9.5\n',csv.replace('1,20','21,20'),csv.replace('9.5','=1+1'),csv.replace('9.5','-1')]) assert.throws(()=>parseSearchImport({scope,csv:bad}));
  assert.throws(()=>parseSearchImport({scope:{...scope,start:'2026-11-10'},csv}));
  assert.throws(()=>parseSearchImport({scope:{...scope,end:'2026-02-30'},csv}));
  const today=new Date().toISOString().slice(0,10);
  assert.throws(()=>parseSearchImport({scope:{...scope,start:new Date(Date.parse(today)-27*86400000).toISOString().slice(0,10),end:today},csv}));
});
test('28 day chart totals are weighted by impressions, not query sums; mismatched periods rejected',()=>{
  const days=Array.from({length:28},(_,i)=>new Date(Date.parse(scope.start)+i*86400000).toISOString().slice(0,10));
  const chartCsv='Date,Clicks,Impressions,CTR,Position\n'+days.map((d,i)=>`${d},${i===0?1:0},${i===0?20:10},0%,${i===0?2:10}`).join('\n');
  const report=parseSearchImport({scope,csv,chartCsv});
  assert.equal(report.totals.impressions,290); assert.equal(report.totals.clicks,1);
  assert.equal(report.totals.position,(20*2+270*10)/290);
  assert.throws(()=>parseSearchImport({scope,csv,chartCsv:chartCsv.replace(days[0],days[1])}));
  assert.throws(()=>parseSearchImport({scope,csv,chartCsv:chartCsv.replace(days[0],'2026-11-08')}));
  assert.throws(()=>parseSearchImport({scope,csv,chartCsv:chartCsv.replace('1,20,0%,2','1,20,0%,0')}));
});
test('company and platform edits exclude home addresses, secrets, external sync and unknown fields',()=>{
  assert.equal(cleanCompany({...companyDefaults,address:'Private address'}).address,undefined);
  assert.throws(()=>cleanCompany({...companyDefaults,hideHomeAddress:false}));
  assert.throws(()=>cleanCompany({...companyDefaults,website:'javascript:alert(1)'}));
  assert.throws(()=>cleanCompany({...companyDefaults,website:'https://example.com/?token=secret'}));
  const profile={status:'verified',public:true,permission:'manual access',profileUrl:'https://example.com/profile',checkedAt:'2026-12-08',evidence:'Verified in the official UI',evidenceUrl:null,nextStep:'Review later',syncEnabled:true};
  assert.equal(cleanPlatform(profile).syncEnabled,false);
  assert.throws(()=>cleanPlatform({...profile,profileUrl:null}));
  assert.throws(()=>prepareChange({kind:'platform',key:'made-up',value:profile}));
  assert.throws(()=>trackingLink('google','https://evil.invalid'));
  assert.match(trackingLink('google','/hemstadning-sodertalje'),/^https:\/\/iboren.se\/hemstadning-sodertalje\?utm_source=google/);
  assert.equal(platforms.filter(p=>p.group==='reference').length,17);
  assert.equal(new Set(platforms.map(p=>p.id)).size,platforms.length);
  assert.equal(keywordTargets.length,15);
});
test('verified auth ID and active admin role are required, not email or user metadata',async()=>{
  let observed=[];
  function client(user,role,error=null){return {auth:{getUser:async()=>({data:{user},error})},from(name){observed.push(name);const q={select(){return q;},eq(k,v){observed.push([k,v]);return q;},async maybeSingle(){return {data:role,error:null};}};return q;}};}
  assert.equal((await verifyGrowthAdmin(null,null)).status,503);
  assert.equal((await verifyGrowthAdmin(client(null,null),null)).status,401);
  assert.equal((await verifyGrowthAdmin(client({id:'customer',email:'admin@example.invalid',user_metadata:{role:'admin'}},null),'Bearer token')).status,403);
  observed=[];
  assert.deepEqual(await verifyGrowthAdmin(client({id:'verified-user'},{id:1}),'Bearer token'),{status:200,userId:'verified-user'});
  assert.ok(observed.some(v=>Array.isArray(v)&&v[0]==='user_id'&&v[1]==='verified-user'));
  assert.ok(observed.some(v=>Array.isArray(v)&&v[0]==='active'&&v[1]===true));
  assert.equal((await verifyGrowthAdmin(client({id:'verified-user'},{id:1},new Error('expired')),'Bearer token')).status,401);
});
test('database isolation, atomic revisions, audit, duplicate protection and write quota',async()=>{
  const db=await PGlite.create();
  try{
    await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
      create table user_roles(user_id uuid,active boolean,role text);
      create table public_booking_requests(customer_email text,created_at timestamptz);
      create table bookings(customer_email text,status text,created_at timestamptz);
      create table site_events(event_name text,created_at timestamptz);
      grant usage on schema public to anon,authenticated,service_role;`);
    await db.exec(await readFile(new URL('../supabase/migrations/20261208084738_growth_pilot.sql',import.meta.url),'utf8'));
    await db.exec('grant all on growth_documents,growth_history to service_role; grant all on sequence growth_history_id_seq to service_role;');
    await db.exec(await readFile(new URL('../supabase/migrations/20261208090006_growth_pilot_privileges.sql',import.meta.url),'utf8'));
    const admin='11111111-1111-4111-8111-111111111111', inactive='22222222-2222-4222-8222-222222222222',customer='33333333-3333-4333-8333-333333333333';
    await db.query('insert into user_roles values ($1,true,\'admin\'),($2,false,\'admin\'),($3,true,\'customer\')',[admin,inactive,customer]);
    for(const role of ['anon','authenticated']){
      assert.equal((await db.query("select has_table_privilege($1,'growth_documents','select') allowed",[role])).rows[0].allowed,false);
      assert.equal((await db.query("select has_function_privilege($1,'save_growth_document(uuid,text,text,jsonb,integer)','execute') allowed",[role])).rows[0].allowed,false);
      assert.equal((await db.query("select has_function_privilege($1,'growth_funnel(date,date)','execute') allowed",[role])).rows[0].allowed,false);
      await db.exec(`set role ${role}`); await assert.rejects(db.query('select * from growth_documents')); await db.exec('reset role');
    }
    const save=(actor,value,revision,key='iboren')=>db.query("select save_growth_document($1,'company',$2,$3,$4) result",[actor,key,value,revision]);
    await db.exec('set role service_role');
    await assert.rejects(save(customer,{displayName:'spoof'},0));await assert.rejects(save(inactive,{displayName:'spoof'},0));
    assert.equal((await save(admin,{displayName:'Synthetic fixture'},0)).rows[0].result.revision,1);
    assert.equal((await save(admin,{displayName:'Synthetic fixture'},0)).rows[0].result.duplicate,true);
    await assert.rejects(save(admin,{displayName:'stale'},0));
    assert.equal((await save(admin,{displayName:'Updated fixture'},1)).rows[0].result.revision,2);
    assert.equal((await db.query('select count(*)::int n from growth_history')).rows[0].n,2);
    await assert.rejects(db.query("update growth_documents set value='{}'"));
    for(let i=3;i<=20;i++) await save(admin,{version:i},i-1);
    await assert.rejects(save(admin,{version:21},20),/write_limit/);
    assert.equal((await db.query('select revision from growth_documents')).rows[0].revision,20);
    await db.exec('reset role');
    await db.exec(`insert into public_booking_requests values (' CUSTOMER@example.invalid ','2026-11-15'),('customer@example.invalid','2026-11-16');
      insert into bookings values ('customer@example.invalid','confirmed','2026-11-17');
      insert into site_events values ('booking_form_started','2026-11-15');`);
    const funnel=(await db.query("select growth_funnel('2026-11-09','2026-12-06') result")).rows[0].result;
    assert.equal(funnel.submittedRequests,2);assert.equal(funnel.uniqueContacts,1);assert.equal(funnel.cohortConfirmed,1);
    assert.equal(funnel.attributedRevenue,null);assert.equal(funnel.completedInPeriod,null);assert.ok(!JSON.stringify(funnel).includes('@'));
  }finally{await db.close();}
});
