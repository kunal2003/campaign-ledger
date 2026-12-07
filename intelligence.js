// Campaign checkpoints are cumulative. A later report for the same day corrects it.
function trajectory(p,points,sample=false,advanced=true){
  const last=points.at(-1);
  if(!last||!p.goal||!p.duration)return '';
  const prev=points.at(-2)||{day:0,pledged:0};
  const pace=(last.pledged-prev.pledged)/(last.day-prev.day);
  const end=Math.max(0,last.pledged+pace*(p.duration-last.day));
  const ceiling=Math.max(p.goal,end,...points.map(v=>v.pledged))*1.12;
  const x=day=>10+day/p.duration*480;
  const y=value=>160-value/ceiling*150;
  const line=[{day:0,pledged:0},...points].map(v=>x(v.day)+','+y(v.pledged)).join(' ');
  const plot='<svg viewBox="0 0 500 175" role="img" aria-label="Funding history and projection through day '+p.duration+'"><path d="M10 '+y(p.goal)+' H490" stroke="#d6ae75" stroke-dasharray="2 5"/><polygon points="10,160 '+line+' '+x(last.day)+',160" fill="#7bd1aa" opacity=".12"/><polyline points="'+line+'" fill="none" stroke="#95e2bc" stroke-width="3"/><line x1="'+x(last.day)+'" y1="'+y(last.pledged)+'" x2="490" y2="'+y(end)+'" stroke="#95e2bc" stroke-width="2" stroke-dasharray="7 5"/><circle cx="'+x(last.day)+'" cy="'+y(last.pledged)+'" r="5" fill="#ffda9b"/></svg>';
  return (advanced?allocationDesk(p,end,last.day,sample||page==='replay',last):'')+'<section class="trajectory"><div><small>'+ (sample?'SIMULATED CAMPAIGN':'FUNDING OUTLOOK')+' · DAY '+last.day+'</small><h2>'+escapeHTML(p.title)+'</h2><strong>'+money(last.pledged)+'</strong><p>pledged of '+money(p.goal)+' · '+percent(last.pledged/p.goal)+'</p>'+(sample?actions('replay-live','Explore campaign ↗','class="chart-link"'):'')+'</div><figure><figcaption>Funding trajectory <span>Goal '+money(p.goal)+'</span></figcaption>'+plot+'<footer><span>Day 0</span><span>Day '+p.duration+'</span></footer><p>Solid: observed &nbsp; · &nbsp; Dashed: projected '+money(end)+'</p></figure></section>';
}
function checkpointBrief(p, points, employee) {
  const now = points.at(-1);
  if (!now || !(p.goal > 0 && p.duration >= now.day)) return '';
  const prior = points.at(-2) || {day: 0, pledged: 0};
  const daysLeft = p.duration - now.day;
  const gap = Math.max(0, p.goal - now.pledged);
  const pace = (now.pledged - prior.pledged) / (now.day - prior.day);
  const signals = now.signals || {};
  const known = Number.isFinite;
  const margin = [p.price, p.cost, p.fee].every(known)
    ? p.price * (1 - p.fee / 100) - p.cost : null;
  const cpa = known(signals.spend) && signals.acquired > 0
    ? signals.spend / signals.acquired : null;
  const required = daysLeft ? gap / daysLeft : null;
  let headline, advice;
  if (!daysLeft) {
    headline = gap ? 'The campaign closed below goal.' : 'The campaign reached its goal.';
    advice = gap ? 'Review the final shortfall and record what changed before planning a relaunch.' : 'Reconcile collected funds and confirm fulfillment commitments.';
  } else if (known(p.capacity) && now.backers >= p.capacity) {
    headline = 'Delivery capacity comes first.';
    advice = 'Confirm additional capacity before asking for more orders.';
  } else if (known(cpa) && known(margin) && cpa > margin) {
    headline = 'Paid ads are buying pledges at a loss.';
    advice = 'Each tagged backer cost '+money(cpa)+' to acquire. Each reward contributes '+money(margin)+' before advertising if funded. Hold additional spend until acquisition cost falls or contribution improves.';
  } else if (required > pace) {
    headline = 'The campaign needs a faster funding pace.';
    advice = 'Closing the gap requires '+money(required)+'/day. The latest interval delivered '+money(pace)+'/day. Compare a limited outreach trial against continuing at that pace.';
  } else {
    headline = gap ? 'Recent pledges are keeping pace.' : 'Funding has crossed the goal.';
    advice = 'Confirm reward capacity and contribution before expanding promotion.';
  }
  const basis = 'Day '+now.day+' · '+headline+' '+advice;
  const next = page==='replay' || !daysLeft ? '' : '<button type="button" class="brief-draft" data-brief="'+escapeHTML(basis)+'">'+(employee?'Draft guidance':'Discuss this finding')+' ↗</button>';
  const stat = (label,value) => '<div><small>'+label+'</small><strong>'+value+'</strong></div>';
  return '<section class="checkpoint-brief"><header><span>Campaign decision</span><span>'+ (page==='replay'?'Synthetic replay':'Recorded checkpoint')+' / Day '+now.day+'</span></header><h2>'+headline+'</h2><p>'+escapeHTML(advice)+'</p><div class="brief-stats">'+stat('Still needed',money(gap))+stat('Latest daily pace',money(pace))+stat('Days left',daysLeft)+'</div><details><summary>Inspect the evidence</summary><p>From day '+prior.day+' to day '+now.day+', pledges moved from '+money(prior.pledged)+' to '+money(now.pledged)+'. Tagged acquisition cost divides reported spend by attributed backers. Reward contribution deducts fees and variable cost from the average pledge.</p><p>Checkpoint source: '+escapeHTML(now.note || 'Source unspecified')+'.</p></details>'+next+'</section>';
}
document.addEventListener('click', event => {
  const button = event.target.closest?.('[data-brief]');
  if (!button || !button.dataset.brief) return;
  const form = q('#intel-message');
  if (!form) return;
  const input = form.elements.message;
  if (!input.value.trim()) input.value = button.dataset.brief;
  if (role==='creator') form.elements.kind.value='Creator alternative';
  input.focus();
  form.scrollIntoView({block:'center',behavior:'smooth'});
});
function intelligencePanel(id, record, employee, sourceLog=state.log) {
  const p = record.proposal;
  const events = sourceLog.filter(e => e.caseId === id);
  const byDay = new Map();
  for (const event of events.slice().reverse()) {
    if (event.action === 'Campaign progress recorded' && Number.isInteger(event.details.day))
      byDay.set(event.details.day, event.details);
  }
  const points = [...byDay.values()].sort((a,b) => a.day-b.day);
  const advanced=page==='replay'?supportScreen(p).eligible:record.enrolled&&offersIntelligence(record);
  if(!advanced)return supportPolicyPanel(p,employee)+(points.length?trajectory(p,points,false,false):note('Add a dated checkpoint to see funding progress.'));
  const last = points.at(-1);
  const earlier = points.at(-2) || {day:0,pledged:0};
  let outlook = 'Employee action required: enter a dated campaign checkpoint.';
  let evidence = 'A launch confirmation and a checkpoint are required to calculate an outlook.';
  let finding = 'Confirm launch progress with the reviewer.';
  let platform = 'Platform earnings require a settlement statement and service costs.';
  let graphic = '';
  if (last && p.goal > 0 && p.duration >= last.day) {
    const remaining = p.duration-last.day;
    const pace = (last.pledged-earlier.pledged)/(last.day-earlier.day);
    const finish = Math.max(0,last.pledged+remaining*pace);
    const required = remaining ? Math.max(0,p.goal-last.pledged)/remaining : 0;
    outlook = 'Day '+last.day+' of '+p.duration+' · '+money(last.pledged)+' pledged. At the most recent pace, the final total would be '+money(finish)+'.';
    const ratio=last.pledged/p.goal;
    const group=liveGroups[Math.min(2,Math.floor(3*last.day/p.duration))+'-'+[.2,.5,1].filter(n=>ratio>=n).length];
    evidence='Recent pace '+money(pace)+'/day from day '+earlier.day+' to '+last.day+'. Required pace '+money(required)+'/day. Source: '+last.note+'.';
    if (group && p.country?.toUpperCase()==='US' && p.currency==='USD' && remaining) evidence+=' Among resolved US/USD projects at similar funding progress and campaign stage, '+group.funded+' of '+group.resolved+' funded ('+percent(group.funded/group.resolved)+'). The archive followed '+group.total+' projects in this group. Missing outcomes can bias this comparison.';
    finding=last.backers>p.capacity && p.capacity!=null?'Creator action: confirm delivery capacity before taking more orders.':finish<p.goal?'Creator action: test whether unused audience reach can cover the projected '+money(p.goal-finish)+' gap.':'Employee action: verify reward costs and capacity before expanding outreach.';
    platform='Illustrative platform fee at an assumed 5% of collected pledges: '+money(finish>=p.goal?finish*.05:0)+'. Collection, service revenue and operating cost require reconciliation before reporting profit.';
    graphic='<div class="backer-scale">'+points.map(s=>'<div><span>Day '+s.day+'</span><i><b style="width:'+Math.min(100,100*s.pledged/p.goal)+'%"></b></i><strong>'+percent(s.pledged/p.goal)+'</strong></div>').join('')+'</div>';
  }
  const receipts=events.filter(e=>['Employee guidance','Creator alternative','Creator accepted guidance','Creator declined guidance'].includes(e.action));
  const guidance = receipts.filter(e=>e.action==='Employee guidance' && e.id);
  const target = employee || !guidance.length ? '' : '<label>Recommendation<select name="replyTo"><option value="">Independent proposal</option>'+guidance.map(e=>'<option value="'+escapeHTML(e.id)+'">'+escapeHTML(e.details.message.slice(0,95))+'</option>').join('')+'</select></label>';
  const history = receipts.map(e=>{
    const original = guidance.find(item=>item.id===e.details.replyTo);
    return '<article class="advice-entry"><small>'+escapeHTML(e.action)+' · '+escapeHTML(e.time?.slice(0,10))+'</small>'+
      (original?'<blockquote>'+escapeHTML(original.details.message)+'</blockquote>':'')+
      '<p>'+escapeHTML(e.details.message)+'</p></article>';
  }).join('');
  return checkpointBrief(p,points,employee)+(points.length?trajectory(p,points):'')+'<section class="plan-instrument"><small>'+ (employee?'EMPLOYEE INTELLIGENCE':'YOUR KAIROS INTELLIGENCE')+'</small><h2>'+escapeHTML(p.title)+'</h2>'+note(outlook)+graphic+'<p class="plan-verdict">'+escapeHTML(finding)+'</p></section>'+
    signalDashboard(last?.signals,p,last?.day,points.filter(point=>point.day<last?.day&&point.signals).at(-1)?.signals)+panel('Test your own outreach plan','<form id="intel-scenario" data-price="'+(p.price??'')+'" data-cost="'+(p.cost??'')+'" data-fee="'+(p.fee??'')+'" data-available="'+(Number.isFinite(p.capacity)&&last?p.capacity-last.backers:'')+'"><div class="form-row"><label>Additional people reachable<input name="reach" required type="number" min="0" step="1"></label><label>Expected response (%)<input name="rate" required type="number" min="0" max="100" step=".1"></label><label>Extra spend (USD)<input name="spend" required type="number" min="0" step=".01"></label></div><button>Evaluate my plan</button><p id="intel-result" aria-live="polite"></p></form>')+
    panel('Ask about this campaign', '<label for="intel-question">Ask about funding, evidence, next steps or platform earnings</label><input id="intel-question" maxlength="250"><button type="button" id="intel-answer">Ask</button><p id="intel-reply" aria-live="polite"></p><details><summary>See calculations and sources</summary>'+note(evidence)+note(platform)+'</details>')+
    (page==='replay'?'' : panel(employee?'Send guidance to the creator':'Respond to your reviewer','<form id="intel-message">'+target+'<label>Response<select name="kind">'+(employee?'<option>Employee guidance</option>':(guidance.length?['Creator alternative','Creator accepted guidance','Creator declined guidance']:['Creator alternative']).map(x=>'<option>'+x+'</option>').join(''))+'</select></label><label>Your reason or proposed next step<textarea name="message" required maxlength="1200"></textarea></label><button>Share with '+(employee?'creator':'employee')+'</button></form>'+history))+
    '<template id="intel-facts">'+escapeHTML(JSON.stringify({outlook,evidence,finding,platform}))+'</template>';
}
document.addEventListener('click', event=>{
  if(event.target.id!=='intel-answer')return;
  const question=q('#intel-question').value.toLowerCase();
  const facts=JSON.parse(q('#intel-facts').content.textContent);
  const key=/cost|fee|earn|profit/.test(question)?'platform':/why|evidence|chance|source|rate/.test(question)?'evidence':/do|action|next|recommend/.test(question)?'finding':/fund|finish|pledge|outlook/.test(question)?'outlook':null;
  q('#intel-reply').textContent=key?facts[key]:'I can explain the funding outlook, evidence, next action or platform earnings. Share a different question with your reviewer below.';
});
document.addEventListener('submit',async event=>{
  if(event.target.id==='intel-scenario'){
    event.preventDefault();
    const form=event.target, inputs=form.elements, assumptions=form.dataset;
    if ([assumptions.price, assumptions.cost, assumptions.fee].some(value=>value==='' || !Number.isFinite(Number(value)))) {
      q('#intel-result').textContent='Confirm average pledge, reward cost and fees before estimating contribution.';
      return;
    }
    const orders=Math.floor(inputs.reach.valueAsNumber*inputs.rate.valueAsNumber/100);
    const pledges=orders*Number(assumptions.price);
    const surplus=pledges*(1-Number(assumptions.fee)/100)-orders*Number(assumptions.cost)-inputs.spend.valueAsNumber;
    const capacity=assumptions.available===''?' Confirm remaining capacity.':orders>Number(assumptions.available)?' Exceeds remaining stated capacity.':' Fits remaining stated capacity.';
    const result=orders+' additional orders, '+money(pledges)+' additional pledges and '+money(surplus)+' additional contribution if the campaign funds.'+capacity+' Assumes these people would otherwise make no pledge.';
    q('#intel-result').textContent=result;
    const draft=q('#intel-message textarea');
    if(draft&&!draft.value)draft.value='Reach '+inputs.reach.value+' at '+inputs.rate.value+'% response with '+money(inputs.spend.valueAsNumber)+' spend. '+result;
    return;
  }
  if(event.target.id!=='intel-message')return;
  event.preventDefault();
  if(working)return;
  const form=event.target;
  const message=form.elements.message.value.trim();
  if(!message)return;
  const id=role==='employee'&&page==='live'?liveId:state.caseId;
  working=true;
  try{
    await writes;
    const replyTo=form.elements.replyTo?.value || null;
    const kind=form.elements.kind.value;
    if(role==='creator' && kind!=='Creator alternative' && !replyTo){
      toast('Choose the recommendation you are responding to.');
      form.elements.replyTo?.focus();
      return;
    }
    const payload={id,kind,message,replyTo};
    const result=await call('/api/intelligence',JSON.stringify(payload),'application/json');
    state.log.unshift(result.event);
    render();
  }catch(error){toast('Message could not be saved: '+error.message);}
  finally{working=false;}
});

function campaignLibrary(){
  const demos=templates.map((item,i)=>{
    const checkpoint=replayCheckpoints(i)[1];
    const description=demoTrajectories[i].description;
    return actions('replay-live','<small>'+escapeHTML(item.category)+' / Simulated</small><strong>'+escapeHTML(item.title)+'</strong><p>'+escapeHTML(description)+'</p><p>Day '+checkpoint.day+' · '+money(checkpoint.pledged)+' of '+money(item.goal)+' · '+percent(checkpoint.pledged/item.goal)+'</p><b>Open replay ↗</b>','class="case-tile" data-example="'+i+'"');
  }).join('');
  return panel('Simulated live campaigns','<div class="case-shelf">'+demos+'</div>')+
    panel('Historical campaign','<details class="metric-file"><summary>Pebble Time <small>Completed Kickstarter campaign · Technology</small></summary><section><h4>Published outcome</h4><dl><div><dt>Funding goal</dt><dd>$500,000</dd></div><div><dt>Final pledges</dt><dd>$20,338,986</dd></div><div><dt>Backers</dt><dd>78,471</dd></div><div><dt>Average pledge</dt><dd>$259.19</dd></div></dl><p>Average pledge divides final pledges by backers. Private fulfillment costs and ad spend are unknown.</p><a href="https://www.kickstarter.com/projects/getpebble/pebble-time-awesome-smartwatch-no-compromises/" target="_blank" rel="noopener noreferrer">View Kickstarter’s campaign record ↗</a></section></details>');
}
let replayStep=0, replayIndex=0;
const demoTrajectories=[
  {description:'Hardware launch with a deposit gap and costly ads.'},
  {description:'Tabletop game gaining momentum through playtest communities.', backers:[80,125,310,520], visits:580, spend:65, questions:1},
  {description:'Art print run nearing its production limit.', backers:[32,55,210,220], visits:310, spend:25, questions:3},
  {description:'Birdwatching book lifted by a newsletter feature.', backers:[78,102,255,340], visits:420, spend:35, questions:1},
  {description:'Cold brew launch losing momentum as acquisition costs rise.', backers:[72,88,105,130], visits:660, spend:290, questions:8},
  {description:'Foldable desk lamp on pace to fund, with room for another batch.', backers:[95,155,242,355], visits:720, spend:180, questions:2},
  {description:'Coastal documentary stalls before a partner screening.', backers:[48,61,98,325], visits:470, spend:85, questions:4},
  {description:'Seed exchange kits reach the goal with limited stock left.', backers:[96,173,186,190], visits:580, spend:40, questions:3},
  {description:'A $200 neighborhood zine uses standard funding progress tools.',backers:[5,11,18,23],visits:75,spend:0,questions:0}
];
function replayCheckpoints(index){
  if(index===0){
  return [{day:7,pledged:10200,backers:102,signals:{...sampleSignals,impressions:7000,clicks:105,spend:84}},{day:10,pledged:12000,backers:120,signals:sampleSignals},{day:17,pledged:18400,backers:184,signals:{...sampleSignals,orders:10,dollars:1000,questions:2,latency:95,attributed:400,acquired:4,middleOrders:2}},{day:30,pledged:28400,backers:284,signals:{...sampleSignals,orders:8,dollars:800,questions:0,latency:74,attributed:300,acquired:3,middleOrders:1}}];
  }
  const proposal=templates[index];
  const demo=demoTrajectories[index];
  return demo.backers.map((backers,i)=>{
    const orders=Math.round((backers-(demo.backers[i-1]??0))/7);
    const acquired=Math.floor(orders/3);
    return {
      day:[7,10,17,30][i],backers,pledged:backers*proposal.price,
      signals:{visits:demo.visits,starts:orders*2+5,orders,dollars:orders*proposal.price,
        spend:demo.spend,attributed:acquired*proposal.price,acquired,
        questions:Math.max(0,demo.questions-i)}
    };
  });
}
function replayCampaign(){
  const proposal=templates[replayIndex];
  const days=replayCheckpoints(replayIndex);
  const events=days.slice(0,replayStep+2).reverse().map(details=>({caseId:'replay',action:'Campaign progress recorded',details:{...details,note:'Synthetic classroom checkpoint'}}));
  return header(proposal.title,'Campaign replay · synthetic observations',actions('nav','Back to Live campaigns','class="secondary" data-page="live-list"'))+
    intelligencePanel('replay',{proposal},true,events)+(replayStep<2?actions('replay-next','Reveal day '+days[replayStep+2].day,'class="journey-cta"'):note(days.at(-1).pledged>=proposal.goal?'Replay complete. The campaign reached its funding goal.':'Campaign closed below its goal. Modeled platform funding fee: $0.'));
}

const signalFields = {
  visits:'Unique visitors', starts:'Unique checkout starters', orders:'New backers', dollars:'New pledges ($)',
  plays:'Video starts', finishes:'Video completions', retained:'Viewers still watching at 15 seconds',
  impressions:'Ad impressions', clicks:'Ad clicks', spend:'Ad spend ($)', attributed:'Tagged pledges ($)', acquired:'Tagged backers',
  followers:'Tracked followers', converted:'Backers from those followers', addons:'Backers choosing add-ons', upgrades:'Tier upgrades',
  middleClicks:'Middle tier visitors', middleOrders:'Middle tier backers', comments:'Unique backers commenting', audience:'Backers eligible to comment',
  questions:'Unanswered shipping questions', latency:'Median first reply (minutes)'
};
function signalForm(){
  return '<details><summary>Add campaign analytics for the 24 hours ending at this checkpoint</summary><p>Use the same reporting window across sources. Leave unavailable measurements blank.</p><div class="bench-fields">'+Object.entries(signalFields).map(([key,label])=>'<label>'+label+'<input name="signal-'+key+'" type="number" min="0" step="'+(['spend','attributed','dollars','latency'].includes(key)?'.01':'1')+'"></label>').join('')+'</div></details>';
}
const sampleSignals={visits:520,starts:18,orders:6,dollars:600,plays:240,retained:110,finishes:54,impressions:8000,clicks:80,spend:100,attributed:200,acquired:2,followers:200,converted:8,addons:1,upgrades:2,middleClicks:36,middleOrders:0,comments:4,audience:120,questions:5,latency:182};
function signalDashboard(s,p,day,previous){
  if(!s||!Object.keys(s).length)return panel('Campaign diagnostics',note('Add a 24-hour analytics window with the next checkpoint to investigate checkout, ads, rewards and backer questions.'));
  const divide=(a,b)=>Number.isFinite(a)&&b>0?a/b:null;
  const show=(x,format)=>x==null?'Awaiting data':format(x);
  const mult=n=>n.toFixed(2)+'×';
  const roas=divide(s.attributed,s.spend);
  const margin=Number.isFinite(p.cost)&&Number.isFinite(p.fee)&&p.price>0?1-p.cost/p.price-p.fee/100:null;
  const floor=divide(1,margin);
  const abandoned=divide(s.orders,s.starts);
  const item=(name,value,calc)=>'<div><small>'+name+'</small><strong>'+value+'</strong><span>'+calc+'</span></div>';
  const count=k=>s[k]??'—';
  const rate=(label,a,b)=>item(label,show(divide(s[a],s[b]),percent),count(a)+' / '+count(b));
  const groups=[
    ['Conversion funnel',rate('Visitor to backer','orders','visits')+item('Checkout abandonment',show(abandoned,n=>percent(1-n)),count('orders')+' completed / '+count('starts')+' starters')+rate('Video completion','finishes','plays')+rate('Still watching at 15s','retained','plays')],
    ['Paid acquisition',item('Return on ad spend',show(roas,mult),money(s.attributed)+' tagged / '+money(s.spend)+' spent')+item('Break-even return',show(floor,mult),'From planned reward costs and fees')+item('Cost per backer',show(divide(s.spend,s.acquired),money),count('acquired')+' attributed backers')+rate('Click-through','clicks','impressions')+item('Cost per click',show(divide(s.spend,s.clicks),money),count('clicks')+' clicks')],
    ['Funding momentum',item('24-hour pledges',money(s.dollars),count('orders')+' new backers')+rate('Follower conversion','converted','followers')+rate('Comment participation','comments','audience')],
    ['Reward performance',item('Average pledge',show(divide(s.dollars,s.orders),money),'New pledges / new backers')+rate('Middle tier conversion','middleOrders','middleClicks')+rate('Add-on attachment','addons','orders')+item('Tier upgrades',count('upgrades'),'During this window')],
    ['Backer questions',item('Shipping objections',count('questions'),'Unanswered · creator tagged')+item('Median first reply',s.latency==null?'Awaiting data':s.latency+' min','From answered threads')]
  ];
  const next=[];
  if(roas!=null&&floor!=null&&roas<floor)next.push('Review ad spend before scaling. Tagged pledges returned '+mult(roas)+' against a modeled break-even of '+mult(floor)+'. Confirm attribution and the reward mix before pausing the ad.');
  if(s.questions>0&&abandoned!=null&&abandoned<1)next.push('Check shipping friction. '+s.questions+' unanswered shipping questions coincide with incomplete checkouts. Draft an FAQ with verified destinations, prices and delivery dates. Compare completion after publication.');
  if(s.middleClicks>0&&s.middleOrders===0)next.push('Inspect the middle reward. '+s.middleClicks+' visitors selected it and none pledged. Check availability and shipping, then test a clearer description.');
  if(previous){
    const priorCTR=divide(previous.clicks,previous.impressions), priorCPC=divide(previous.spend,previous.clicks);
    const ctr=divide(s.clicks,s.impressions), cpc=divide(s.spend,s.clicks);
    if([priorCTR,priorCPC,ctr,cpc].every(Number.isFinite)&&ctr<priorCTR&&cpc>priorCPC)next.push('Test another ad creative. Click-through fell from '+percent(priorCTR)+' to '+percent(ctr)+' while cost per click rose from '+money(priorCPC)+' to '+money(cpc)+'. Check targeting and placement changes before attributing this to fatigue.');
  }
  if(s.plays>0&&s.retained!=null&&s.retained/s.plays<.5)next.push('Test an earlier product demonstration. Fewer than half of measured video starters remained at 15 seconds. Compare retention on the next cut.');
  return '<section class="diagnostics"><h2>Campaign diagnostics</h2>'+note('24 hours ending day '+day+' · inspect a measure to see its inputs')+groups.map(([title,items],i)=>'<details '+(i===0?'open':'')+'><summary>'+title+'</summary><div class="signals">'+items+'</div></details>').join('')+'</section>'+panel('Recommended next actions',next.length?'<ol>'+next.map(x=>'<li>'+escapeHTML(x)+'</li>').join('')+'</ol>':note('Verify the latest inputs and compare another reporting window before changing spend.'));
}

function activeDiagnostics(records){
  const candidates=records.filter(([id,r])=>isLive(id)&&r.enrolled&&offersIntelligence(r)).flatMap(([id,r])=>updatesFor(id).filter(e=>e.details.signals&&Object.keys(e.details.signals).length).map(e=>({p:r.proposal,e})));
  candidates.sort((a,b)=>String(b.e.time).localeCompare(String(a.e.time)));
  const latest=candidates[0];
  if(latest)return panel(escapeHTML(latest.p.title),signalDashboard(latest.e.details.signals,latest.p,latest.e.details.day));
  return '';
}

// Keep assumptions attached to the displayed campaign, including when a reviewer switches cases.
function allocationDesk(p, baseline, day, sample, last){
  if(day>=p.duration)return panel('Campaign closed',note('Reconcile collected pledges, fees and fulfillment costs before reporting realized earnings.'));
  if(!(p.price>0)||!['cost','fixed','fee','capacity'].every(k=>Number.isFinite(p[k])))
    return panel('Acquisition review',note('Confirm average pledge, unit cost, fees, fixed costs and delivery capacity to compare spending decisions.'));
  const tagged=last?.signals;
  const observed=tagged?.acquired>0&&tagged.spend>0?tagged.spend/tagged.acquired:null;
  const a={baseline,current:last.pledged,days:p.duration-day,price:p.price,cost:p.cost,fixed:p.fixed,fee:p.fee,goal:p.goal,capacity:p.capacity,deposit:p.deposit,cash:p.cash,observed};
  const cpa=Math.max(.01,Number((observed||p.price*.5).toFixed(2)));
  const budget=Math.min(1e7,Math.max(100,Math.ceil(Math.max(0,p.goal-baseline)/p.price*cpa/100)*100));
  return '<section class="capital" data-original-budget="'+budget+'" data-original-cpa="'+cpa+'" data-assumptions="'+escapeHTML(JSON.stringify(a))+'"><header><div><small>'+(sample?'SIMULATED CAMPAIGN':'CAMPAIGN REVIEW')+' / DAY '+day+'</small><h2>'+escapeHTML(p.title)+'</h2></div><span>Investor playground</span></header><div class="capital-body"><aside><h3>Fund the next push?</h3><p>Test whether additional backers can cover the funding gap and the cost of delivery.</p><label>Proposed ad budget (USD)<input data-budget type="number" min="0" max="10000000" step="any" value="'+budget+'"></label><label>Cost per additional backer (USD)<input data-cpa type="number" min=".01" max="1000000" step="any" value="'+cpa+'"></label><small>'+ (observed?'Starting CPA uses tagged spend divided by attributed backers.':'Starting CPA is illustrative. Enter a measured acquisition cost.')+'</small>'+experimentControls(a,budget,cpa)+'<button type="button" class="zero-budget">Compare zero spend</button><button type="button" data-lab="reset">Reset assumptions</button></aside><div class="capital-result" aria-live="polite">'+allocationResult(a,budget,cpa)+'</div></div><div class="experiment-shelf"><button type="button" data-lab="pin">Pin this experiment</button><div data-pins></div></div><details><summary>Inspect starting assumptions</summary>'+note('Base finish '+money(baseline)+' at recent pace. Every additional paid backer is assumed incremental at an average pledge of '+money(p.price)+'. Variable cost '+money(p.cost)+' per reward, fees '+p.fee+'%, listed fixed costs '+money(p.fixed)+', capacity '+p.capacity+' rewards. Platform fee assumes 5% of funded and collected pledges. Refunds, failed collections and service costs require reconciliation. In a failed campaign only incremental ad spend at risk is shown; sunk costs are unknown.')+'</details></section>';
}
function allocationResult(a,budget,cpa){
  if(!Number.isFinite(budget)||budget<0||budget>1e7||!(cpa>=.01&&cpa<=1e6))return note('Enter a valid budget and a positive acquisition cost.');
  const unit=a.price*(1-a.fee/100)-a.cost;
  const needed=Math.max(0,Math.ceil((a.goal-a.baseline)/a.price));
  const calc=cost=>allocationCase(a,budget,cost);
  const base=calc(cpa);
  const blocked=base.orders>a.capacity;
  const verdict=!base.funded?'Funding gap remains':blocked?'Delivery capacity exceeded':base.net<0?'Funded at a loss':'Positive modeled surplus';
  const cells=[['Pledges at close',base.gross],['Creator '+(base.funded?'surplus':'ad spend at risk'),base.funded?base.net:budget],['Gross platform fee',base.funded?base.gross*.05:0]];
  const flows=base.funded?[['Reward costs',base.costs],['Fees',base.fees],['Fixed costs',a.fixed],['Ad spend',budget],['Surplus',Math.max(0,base.net)]]:[];
  const bridge=flows.length?'<div class="proceeds"><span>Where the funded dollars go</span><div>'+flows.map(([label,n],i)=>'<i class="flow-'+i+'" style="flex:'+n+'"></i>').join('')+'</div><ul>'+flows.map(([label,n],i)=>'<li><i class="flow-'+i+'"></i>'+label+' '+money(n)+'</li>').join('')+'</ul></div>':'';
  return '<small>SPENDING DECISION</small><h3>'+verdict+'</h3><p>'+base.additional+' incremental backers at this budget. '+needed+' needed to close the baseline gap.'+(base.orders>a.capacity?' Confirm '+(base.orders-a.capacity)+' more delivery slots.':'')+'</p><dl>'+cells.map(([label,n])=>'<div><dt>'+label+'</dt><dd>'+money(n)+'</dd></div>').join('')+'</dl>'+bridge+experimentCharts(a,budget,cpa,base)+
    '<h4>Acquisition cost sensitivity</h4><div class="stress-grid">'+[.75,1,1.5].map((f,i)=>{const s=calc(cpa*f);return '<div><span>'+['Lower cost','Your case','Higher cost'][i]+'</span><strong>'+money(cpa*f)+'/backer</strong><small>'+ (s.funded?'Funds':'Misses goal')+' · '+money(s.net)+(s.funded?' surplus':' ad result')+'</small></div>';}).join('')+'</div><p class="capital-note">Each extra pledge contributes '+money(unit)+' before advertising and fixed costs.'+(Number.isFinite(a.cash)&&Number.isFinite(a.deposit)&&a.deposit>a.cash?' The submitted plan also needs '+money(a.deposit-a.cash)+' before payout.':'')+'</p>';
}

function allocationCase(a,budget,cpa){
  const additional=Math.floor(budget/cpa);
  const gross=a.baseline+additional*a.price;
  const orders=Math.ceil(a.baseline/(a.originalPrice||a.price))+additional;
  const funded=gross>=a.goal;
  const costs=orders*a.cost, fees=gross*a.fee/100;
  const net=funded?gross-costs-fees-a.fixed-budget:-budget;
  return {gross,orders,funded,costs,fees,additional,net};
}
function experimentControls(a,budget,cpa){
  const pace=(a.baseline-a.current)/a.days;
  const knobs=[
    ['budget','Ad budget',budget,0,Math.max(budget*3,5000),1],
    ['cpa','Cost per backer',cpa,.01,Math.max(cpa*3,100),.01],
    ['pace','Organic pledges per day ($)',pace,Math.min(0,pace),Math.max(300,pace*3),.01],
    ['price','Average incremental pledge ($)',a.price,.01,Math.max(1,a.price*3),.01],
    ['cost','Cost per reward ($)',a.cost,0,Math.max(1,a.cost*3),.01],
    ['fixed','Fixed costs ($)',a.fixed,0,Math.max(100,a.fixed*3),1],
    ['fee','Combined fees (%)',a.fee,0,100,.1],
    ['capacity','Delivery capacity (orders)',a.capacity,0,Math.max(100,a.capacity*3),1]
  ];
  return '<div class="lab-knobs">'+knobs.map(([key,label,v,min,max,step])=>'<label>'+label+'<output>'+Number(v.toFixed(2))+'</output><input type="range" data-knob="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'"></label>').join('')+'</div>';
}
function experimentCharts(a,budget,cpa,r){
  const total=r.costs+r.fees+a.fixed+budget;
  let offset=0;
  const colors=['#288274','#d5ac74','#5c638d','#cf694c'];
  const parts=[['Fulfillment',r.costs],['Fees',r.fees],['Fixed',a.fixed],['Marketing',budget]];
  const legend=parts.map(([name,n],i)=>'<li><i style="background:'+colors[i]+'"></i>'+name+' <b>'+money(n)+'</b> · '+percent(total?n/total:0)+'</li>').join('');
  const slices=parts.map(([,n],i)=>{const start=offset;offset+=total?n/total*100:0;return colors[i]+' '+start+'% '+offset+'%';});
  const rows=[.5,1,1.5].map(scale=>{const spend=Math.min(1e7,Math.round((budget||1000)*scale));return '<tr><th>'+money(spend)+'</th>'+[.65,1,1.35].map(mult=>{
    const cost=Math.max(.01,Number((cpa*mult).toFixed(2))),v=allocationCase(a,spend,cost);
    return '<td><button type="button" data-trial="'+spend+','+cost+'" class="'+(v.funded&&v.net>=0?'win':'loss')+'">'+money(v.net)+'<small>'+(v.funded?'Funded':'Goal missed')+'</small></button></td>';
  }).join('')+'</tr>';}).join('');
  return '<div class="mix-chart"><div class="cost-ring" style="background:'+(total?'conic-gradient('+slices.join(',')+')':'#ccc')+'"><b>Cost mix</b></div><div><h4>Costs if funded</h4><ul>'+legend+'</ul></div></div>'+
    '<h4>Try a different budget and acquisition cost</h4><p>Select a cell to load it. Each shows creator surplus if funded, or ad spend lost if funding falls short.</p><div class="table-wrap"><table class="trial-map"><thead><tr><th>Spend / CPA</th>'+[.65,1,1.35].map(n=>'<th>'+money(cpa*n)+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table></div>'+
    '<details><summary>Inspect formulas for this experiment</summary><dl class="lab-math">'+[
      ['Baseline at close','max(0, current pledges + daily organic pace × remaining days) = '+money(a.baseline)],
      ['Paid backers','floor('+money(budget)+' ÷ '+money(cpa)+') = '+r.additional],
      ['Final pledges',money(a.baseline)+' + '+r.additional+' × '+money(a.price)+' = '+money(r.gross)],
      ['Orders','Baseline orders at the submitted average pledge + incremental paid backers = '+r.orders],
      ['Creator surplus if funded','Pledges − reward costs − fees − fixed costs − marketing = '+money(r.gross-r.costs-r.fees-a.fixed-budget)],
      ['Platform fee','5% × funded collections, assuming full collection = '+money(r.funded?r.gross*.05:0)],
      ['Cost mix','Each listed cost ÷ total modeled costs of '+money(total)],
      ['Delivery headroom','Capacity − orders = '+(a.capacity-r.orders)]
    ].map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl></details>';
}
function editAllocation(target,action){
  const desk=target.closest('.capital');
  const original=JSON.parse(desk.dataset.assumptions);
  const budget=desk.querySelector('[data-budget]'),cpa=desk.querySelector('[data-cpa]');
  const knobs=[...desk.querySelectorAll('[data-knob]')];
  if(action==='reset'){
    for(const k of knobs)k.value=k.defaultValue;
    budget.value=desk.dataset.originalBudget;cpa.value=desk.dataset.originalCpa;
  }else if(target.dataset.trial){
    [budget.value,cpa.value]=target.dataset.trial.split(',');
  }else if(target.classList.contains('zero-budget')){
    if(budget.value!=='0'){budget.dataset.restore=budget.value;budget.value=0;}
    else budget.value=budget.dataset.restore||desk.dataset.originalBudget;
  }else if(target.dataset.knob==='budget')budget.value=target.value;
  else if(target.dataset.knob==='cpa')cpa.value=target.value;
  const a={...original,originalPrice:original.price};
  const assumptions=[];
  for(const k of knobs){
    const key=k.dataset.knob;
    if(key==='budget'||key==='cpa'){
      const value=key==='budget'?budget.valueAsNumber:cpa.valueAsNumber;
      if(Number.isFinite(value)){k.max=Math.max(+k.max,value);k.value=value;}
    }else if(key==='pace')a.baseline=Math.max(0,a.current+k.valueAsNumber*a.days);
    else a[key]=k.valueAsNumber;
    k.previousElementSibling.value=k.value;
    assumptions.push(k.parentNode.firstChild.textContent+' '+k.value);
  }
  desk.querySelector('.zero-budget').textContent=budget.value==='0'?'Restore proposed budget':'Compare zero spend';
  const spend=budget.valueAsNumber,cost=cpa.valueAsNumber;
  desk.querySelector('.capital-result').innerHTML=allocationResult(a,spend,cost);
  if(action==='pin'&&spend>=0&&spend<=1e7&&cost>=.01&&cost<=1e6){
    const r=allocationCase(a,spend,cost);
    const pins=desk.querySelector('[data-pins]');
    pins.insertAdjacentHTML('beforeend','<details><summary>Trial '+(pins.children.length+1)+' · '+money(r.gross)+' pledged · '+money(r.net)+' creator result</summary>'+note(assumptions.join(' · '))+'</details>');
  }
}
document.addEventListener('input',e=>{if(e.target.matches?.('[data-budget],[data-cpa],[data-knob]'))editAllocation(e.target);});
document.addEventListener('click',e=>{
  const control=e.target.closest?.('[data-lab],[data-trial],.zero-budget');
  if(control?.matches?.('[data-lab],[data-trial],.zero-budget'))editAllocation(control,control.dataset.lab);
});
