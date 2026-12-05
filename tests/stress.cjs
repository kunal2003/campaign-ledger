const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const dir=require('node:path').join(__dirname,'../'), events={},els={},el=k=>els[k]??={value:'',focus(){},classList:{add(){},remove(){}}};
const ctx=vm.createContext({document:{querySelector:el,addEventListener:(k,v)=>events[k]=v},crypto:require('node:crypto').webcrypto,localStorage:{getItem(){},setItem(){}},Intl,setTimeout,clearTimeout,fetch:async(path)=>({ok:true,json:async()=>path==='history.json'?ctx.data:{role:null}})});
const run=s=>vm.runInContext(s,ctx);
for(const f of ['engine.js','live-reference.js','intelligence.js','app.js'])run(fs.readFileSync(dir+f,'utf8'));
ctx.data=JSON.parse(fs.readFileSync(dir+'history.json'));
run(`history=data;
let mockWorkspace={};
call=async (path,body)=>{
  const payload=JSON.parse(body);
  if(path==='/api/workspace')mockWorkspace=payload.state;
  if(path==='/api/funding-model')return data;
  if(path==='/api/login')return {role:payload.role,state:mockWorkspace};
  return {};
};`);
const act=async(action,extra={})=>events.click({target:{closest:()=>({dataset:{action,...extra}})}});
(async()=>{
assert.equal(run('canEnroll()'),false);
assert.equal(run('scenario(relay).gap'),3000);
assert.equal(run('scenario(relay,{deposit:4000}).gap'),0);
assert.equal(run('scenario(relay,{conversion:0}).netReceipt'),0);
assert.equal(run('review({},history).aggregate'),null);
assert.equal(run('parseProposal("Funding goal: 2000\\nFunding goal: 5000").conflicts[0]'),'goal');
assert.equal((el('#app').innerHTML.match(/class="launch-card"/g)||[]).length,3);
await act('live-role');assert.equal(run('page'),'live-list');await act('switch');
await act('creator-role');assert.equal(run('page'),'intake');
assert(el('#app').innerHTML.includes('340,074'));
await run('advanceProposal()');assert.equal(run('chapter'),0);
for(const chapter of run('chapters')){
  assert(chapter[2].length<=2);
  for(const key of chapter[2])el('#answer-'+key).value=String(key==='launchDate'?'2026-04-01':key==='tiers'?'Hero only':key==='subcategory'?'Hardware':key==='country'?'US':key==='currency'?'USD':run('intakeMetrics')[key]?'2':key==='idea'?'Energy monitor':key==='tested'?100:key==='committed'?6:run('relay')[key]);
  await events.submit({target:{id:'guided-proposal'},preventDefault(){}});
}
assert.equal(run('forecast(draftValues()).method'),'US launch forecast · 2026 evaluation');assert(el('#app').innerHTML.includes('At your observed reservation rate'));await act('submit-reviewed');assert.equal(run('page'),'proposal');assert.equal(run('state.log[0].actor'),run('people.creator'));
const submitted=run('state.caseId');
await act('publish');assert.equal(run('state.published'),null);
await act('switch');assert.equal(run('role'),null);
await act('role');assert.equal(run('role'),'employee');
assert.equal(run('state.caseId'),submitted);assert.equal(run('page'),'board');assert(el('#app').innerHTML.includes('Review proposal'));await act('open-review',{id:submitted});
run('history=data');
await act('tab',{tab:'Analysis'});run("state.ran=true;state.options=optionsFor(relay);render()");
assert(el('#app').innerHTML.includes('$3,000 needed before payout'));
for(const [key,val] of Object.entries({decision:'Accept','decision-note':'Check the quote',backup:'2','share-option':'1','override-reason':''}))el('#'+key).value=val;
await act('set-outcome',{outcome:'Accept'});await act('publish');assert.equal(run('state.published'),null);
await act('tab',{tab:'Scenarios'});await act('pick-plan',{index:'1'});await act('compose');assert.equal(run('currentTab'),'Recommendation');assert(el('#app').innerHTML.includes('Renegotiate the deposit'));
el('#decision').value='Request changes';el('#backup').value='1';await act('publish');assert.equal(run('state.published'),null);
el('#backup').value='2';await act('publish');await act('switch');await act('creator-role');await act('enroll');assert.equal(run('state.enrolled'),true);
el('#blocked-reason').value='Supplier declined';await act('unable');assert.equal(run('state.published.backup'),null);
assert.notEqual(run("state.log.find(x=>x.action==='Employee decision shared').details.backup"),null);
await act('unable');assert.equal(run('canEnroll()'),false);
await act('switch');await run("enterSession({role:'employee',state:mockWorkspace})");
run("updateProposal(sampleText(templates[1]),parseProposal(sampleText(templates[1])),'Synthetic');");
assert.equal(run('state.proposal.title'),'Paper Trail');await act('restore',{id:submitted});assert.equal(run('state.proposal.title'),'Relay One');assert.equal(run('state.onHold'),true);
run("state.onHold=false;state.revision++;");assert.equal(run('canEnroll()'),false);
for(let conversion=0;conversion<=100;conversion+=5)for(let cash=0;cash<=12000;cash+=1000){const s=run('scenario({...relay,cash:'+cash+',conversion:'+conversion+'})');assert.equal(s.gap,Math.max(0,8000-cash));assert.equal(s.funded,s.pledged>=30000)}
run("state.status='Accepted';page='board';render()");await act('launch-case',{id:submitted});
assert.equal(run('page'),'live');
el('#pledges').valueAsNumber=1125;el('#backers').valueAsNumber=15;el('#live-note').value='Creator update';
await events.submit({target:{id:'campaign-update'},preventDefault(){}});
await act('nav',{page:'board'});assert(el('#app').innerHTML.includes('$1,125 pledged'));
const known=require('../ml/recent-check.json');
ctx.known=known;
assert(Math.abs(run('forecast(known,null).p')-known.expected)<1e-6);
assert.equal(run("tierMix('A | 10 | 5 | 40')"),null);
assert.equal(run("tierMix('A | 10 | 5 | 40\\nB | 20 | 8 | 60').length"),2);
console.log('Workflow assertions and 273 scenario combinations passed.');
})().catch(e=>{console.error(e);process.exitCode=1})
