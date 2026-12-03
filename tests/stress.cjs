const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const dir=require('node:path').join(__dirname,'../'), events={},els={},el=k=>els[k]??={value:'',focus(){},classList:{add(){},remove(){}}};
const ctx=vm.createContext({document:{querySelector:el,addEventListener:(k,v)=>events[k]=v},crypto:require('node:crypto').webcrypto,localStorage:{getItem(){},setItem(){}},Intl,setTimeout,clearTimeout,fetch:()=>new Promise(()=>{})});
const run=s=>vm.runInContext(s,ctx);
for(const f of ['engine.js','app.js'])run(fs.readFileSync(dir+f,'utf8'));
ctx.data=JSON.parse(fs.readFileSync(dir+'history.json'));
run('history=data');
const act=async(action,extra={})=>events.click({target:{closest:()=>({dataset:{action,...extra}})}});
(async()=>{
assert.equal(run('canEnroll()'),false);
assert.equal(run('scenario(relay).gap'),3000);
assert.equal(run('scenario(relay,{deposit:4000}).gap'),0);
assert.equal(run('scenario(relay,{conversion:0}).netReceipt'),0);
assert.equal(run('review({},history).aggregate'),null);
assert.equal(run('parseProposal("Funding goal: 2000\\nFunding goal: 5000").conflicts[0]'),'goal');
await act('role');run("state.ran=true;state.options=optionsFor(relay);render()");
assert(el('#app').innerHTML.includes('$3,000 needed before payout'));
for(const [key,val] of Object.entries({decision:'Accept','decision-note':'Check the quote',backup:'2','share-option':'1','override-reason':''}))el('#'+key).value=val;
await act('publish');assert.equal(run('state.published'),null);
el('#decision').value='Request changes';el('#backup').value='1';await act('publish');assert.equal(run('state.published'),null);
el('#backup').value='2';await act('publish');await act('enroll');assert.equal(run('state.enrolled'),true);
el('#blocked-reason').value='Supplier declined';await act('unable');assert.equal(run('state.published.backup'),null);
assert.notEqual(run("state.log.find(x=>x.action==='Employee decision shared').details.backup"),null);
await act('unable');assert.equal(run('canEnroll()'),false);
run("updateProposal(sampleText(templates[1]),parseProposal(sampleText(templates[1])),'Synthetic');");
assert.equal(run('state.proposal.title'),'Paper Trail');await act('restore',{id:'legacy-active'});assert.equal(run('state.proposal.title'),'Relay One');assert.equal(run('state.onHold'),true);
run("state.onHold=false;state.revision++;");assert.equal(run('canEnroll()'),false);
for(let conversion=0;conversion<=100;conversion+=5)for(let cash=0;cash<=12000;cash+=1000){const s=run('scenario({...relay,cash:'+cash+',conversion:'+conversion+'})');assert.equal(s.gap,Math.max(0,8000-cash));assert.equal(s.funded,s.pledged>=30000)}
console.log('Workflow assertions and 273 scenario combinations passed.');
})().catch(e=>{console.error(e);process.exitCode=1})
