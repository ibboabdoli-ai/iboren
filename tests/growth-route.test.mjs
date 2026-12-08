import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
const hook=registerHooks({resolve(specifier,context,next){
  if(context.parentURL?.startsWith(new URL('../app/',import.meta.url).href)){
    if(specifier==='next/server')return next('next/server.js',context);
    if(specifier.startsWith('.')&&!/\.[a-z]+$/i.test(specifier))return next(specifier+'.ts',context);
  }return next(specifier,context);
}});
const {GET,POST}=await import('../app/api/admin/growth/route.ts'); hook.deregister();
test('HTTP admin flow previews before save, checks stale revisions, hides data from non-admins even when cached',async t=>{
  const settings={NEXT_PUBLIC_SUPABASE_URL:'https://growth-fixture.example.invalid',SUPABASE_SERVICE_ROLE_KEY:'fixture-only'};
  for(const [key,value] of Object.entries(settings)){const before=process.env[key];process.env[key]=value;t.after(()=>{if(before===undefined)delete process.env[key];else process.env[key]=before;});}
  const docs=[];let writes=0,readCount=0,admin=true;
  t.mock.method(globalThis,'fetch',async(input,init={})=>{
    const url=new URL(input);assert.equal(url.hostname,'growth-fixture.example.invalid');
    if(url.pathname==='/auth/v1/user')return Response.json({id:'11111111-1111-4111-8111-111111111111',email:'fixture@example.invalid'});
    if(url.pathname.endsWith('/user_roles'))return Response.json(admin?{id:1}:null);
    if(url.pathname.endsWith('/rate_limits'))return Response.json(init.method==='GET'?null:{});
    if(url.pathname.endsWith('/growth_documents')){readCount++;return Response.json(url.searchParams.has('kind')?docs.find(d=>`eq.${d.kind}`===url.searchParams.get('kind')&&`eq.${d.key}`===url.searchParams.get('key'))??null:docs);}
    if(url.pathname.endsWith('/growth_history'))return Response.json([]);
    if(url.pathname.endsWith('/rpc/growth_funnel'))return Response.json({submittedRequests:0,uniqueContacts:0,attributedRevenue:null});
    if(url.pathname.endsWith('/rpc/save_growth_document')){writes++;const v=JSON.parse(init.body);docs.push({kind:v.p_kind,key:v.p_key,value:v.p_value,revision:1,updated_at:'2026-12-08T00:00:00Z'});return Response.json({revision:1,duplicate:false});}
    assert.fail(`Unexpected endpoint: ${url.pathname}`);
  });
  const req=(body,token='fixture')=>new Request('https://iboren.example.invalid/api/admin/growth',{method:body?'POST':'GET',headers:{...(token?{Authorization:`Bearer ${token}`} : {}),'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
  assert.equal((await GET(req(null,null))).status,401);
  const input={kind:'search',value:{scope:{engine:'google',start:'2026-11-09',end:'2026-12-06',country:'all',device:'all',searchType:'web'},csv:'Query,Clicks,Impressions,CTR,Position\nhemstädning södertälje,0,1,0%,9'}};
  const previewResponse=await POST(req(input));assert.equal(previewResponse.status,200);
  const preview=await previewResponse.json();assert.equal(writes,0);assert.equal(preview.change.value.rows.length,15);
  assert.equal((await POST(req({...input,preview:false,digest:'wrong',revision:0}))).status,409);assert.equal(writes,0);
  assert.equal((await POST(req({...input,preview:false,digest:preview.digest,revision:0}))).status,200);assert.equal(writes,1);
  assert.equal((await POST(req({...input,preview:false,digest:preview.digest,revision:0}))).status,409);
  const first=await GET(req());assert.equal(first.status,200);assert.match(first.headers.get('cache-control'),/no-store/);
  const result=await first.json();assert.equal(result.reports.length,1);assert.equal(result.platforms.length,23);assert.ok(!JSON.stringify(result).includes('fixture@example'));
  const count=readCount;assert.equal((await GET(req())).status,200);assert.equal(readCount,count);
  admin=false;assert.equal((await GET(req())).status,403);assert.equal((await POST(req(input))).status,403);assert.equal(writes,1);
  admin=true;assert.equal((await POST(req({...input,value:{...input.value,csv:'x'.repeat(400001)}}))).status,400);
});
