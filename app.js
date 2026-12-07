const q = s=>document.querySelector(s);
const escapeHTML = x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = x=>x==null?'—':cash(x);
const percent = x=>x==null?'—':pct(x);
const fieldName = key=>fields[key][0];
const fmt = (key,value)=>fields[key][1]==='money'?money(value):fields[key][1]==='percent'?value+'%':String(value);
const revisionKeys=['deposit','price','conversion','fee','cash','goal','cost','capacity','leads','fixed'];
const specialists = [
  {key:'mira', name:'Mira Chen', field:'Campaign finance', focus:'Cash before payout, reward margins and supplier terms.'},
  {key:'theo', name:'Theo Morgan', field:'Audience growth', focus:'Launch demand, acquisition costs and funding pace.'},
  {key:'ines', name:'Inés Rivera', field:'Fulfillment strategy', focus:'Production capacity, delivery commitments and reward volume.'}
];
let specialist = specialists.find(person=>typeof sessionStorage!=='undefined' && person.key===sessionStorage.getItem('ledger-specialist')) || specialists[0];
let choosingDesk = '';
const people={get employee(){return specialist.name},creator:'Campaign owner'};
const reviewerPortraits = {"mira": "data:image/jpeg;base64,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", "theo": "data:image/jpeg;base64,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", "ines": "data:image/jpeg;base64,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"};
function portrait(person){
  return '<img class="desk-face" src="'+reviewerPortraits[person.key]+'" width="48" height="48" alt="">';
}
function byline(person,label){
  return '<div class="reviewer-byline">'+portrait(person)+'<div><small>'+label+'</small><strong>'+person.name+'</strong><span>'+person.field+'</span></div></div>';
}
function teamDirectory(){
  return '<main class="ledger-home"><div class="folio"><header class="folio-head"><b><i></i> Kairos</b>'+actions('close-directory','← All workspaces','class="desk-back"')+'</header><h1>The review <em>desk</em></h1><p class="directory-intro">Choose a specialist to open '+(choosingDesk==='live-role'?'live campaigns':'the campaign board')+'.</p><div class="team-directory">'+specialists.map(person=>actions('choose-specialist',portrait(person)+'<small>'+person.field+'</small><strong>'+person.name+'</strong><p>'+person.focus+'</p><span class="desk-enter">Open desk ↗</span>','class="person-card" data-key="'+person.key+'"')).join('')+'</div></div></main>';
}
function focusLine(p){
  const has=(...v)=>v.every(Number.isFinite);
  if(specialist.key==='mira'){
    if(!has(p.cash,p.deposit))return 'Request cash and deposit figures';
    const gap=p.deposit-p.cash;
    return gap>0?money(gap)+' deposit gap':'Available cash covers deposit';
  }
  if(specialist.key==='theo'){
    if(!has(p.leads,p.conversion,p.price,p.goal)||p.price<=0)return 'Request audience and pledge estimates';
    return Math.floor(p.leads*p.conversion/100)+' estimated launch backers / '+Math.ceil(p.goal/p.price)+' needed';
  }
  if(!has(p.capacity,p.goal,p.price)||p.price<=0)return 'Confirm reward capacity and price';
  return Math.ceil(p.goal/p.price)+' rewards needed / '+p.capacity+' deliverable';
}
const initial={
  text:sampleText(relay),proposal:relay,source:'Synthetic case · GridSignal',evidence:parseProposal(sampleText(relay)).evidence,
  conflicts:[],revision:1,status:'Ready for review',log:[],ran:false,options:[],published:null,chosen:null
};
let state={...initial,caseId:'demo-relay',log:[]};
let savedReviewWorkspace=null;
const defaultWeights=weights.map(row=>row[1]);
let workspaceVersion = 0;
let workspaceBlocked = false;
let writes=Promise.resolve(), writeFailed=false;
const sessionChannel=typeof BroadcastChannel==='function'?new BroadcastChannel('campaign-ledger-session'):null;
let role=null,page='review',history=null,historyError='',selected=0,revealed=false,filter='',currentTab='Analysis';
let pending=null,runProgress=null,working=false,toastTimer=null;
state.caseId ||= 'legacy-active';
function canEnroll(){return offersIntelligence(state);}
function canRevise(){
  return state.published?.decision==='Request changes'&&state.published.revision===state.revision&&!state.onHold&&
    (state.enrolled||!supportScreen(state.proposal).eligible);
}
function supportPolicyPanel(p, employee=false){
  const result=supportScreen(p), fmtFee=n=>'$'+n.toFixed(2);
  const status=result.eligible?'Eligible for reviewer consideration':result.feeAtGoal===null?'Eligibility pending':'Standard campaign tools';
  const summary=result.eligible?'An advisor invitation can follow reviewer approval and creator consent.':
    result.feeAtGoal===null?'Confirm a valid U.S. funding goal in USD before assessing advisor eligibility.':
    'This goal is below the pilot threshold for advisor support. Proposal review, revisions and progress tracking are available.';
  return panel('Campaign Intelligence eligibility',tag(status,result.eligible?'lime':'')+note(summary)+
    (employee||result.feeAtGoal!==null?'<details class="metric-file"><summary>See the cost calculation</summary>'+
      (result.feeAtGoal===null?'':note('At the stated goal: '+fmtFee(result.feeAtGoal)+' in platform fees if funded. Under the pilot scenario: '+fmtFee(result.incrementalFee)+' in modeled incremental fees.'))+
      note('Pilot assumptions: 5% platform fee × 5 percentage points of assumed funding lift × stated goal. Advisor time costs $48 per case, giving a '+money(result.minimumGoal)+' screening threshold. This screens marginal cost only. Actual lift has yet to be measured.')+'</details>':''));
}
function save(action, event){
  if(savedReviewWorkspace)return;
  let stored=state;
  if(role==='employee'&&primaryCase&&state.caseId!==primaryCase&&state.archive?.[primaryCase]){
    const {archive,log,weights,...reviewed}=state;
    const records={...archive,[state.caseId]:reviewed};
    delete records[primaryCase];
    stored={...archive[primaryCase],archive:records,log,weights};
  }
  const body=JSON.stringify({role,action,event,state:stored});
  writes=writes.then(()=>call('/api/workspace',body,'application/json')).catch(error=>{
    writeFailed=true;
    toast(error.message);
  });
}
function log(action,details={}) {
  const event={time:new Date().toISOString(),actor:people[role]||'System',revision:state.revision,action,caseId:state.caseId,details:JSON.parse(JSON.stringify(details))};
  state.log.unshift(event);
  save(action,event);
}
function toast(message) {
  q('#toast').textContent=message;q('#toast').classList.add('visible');clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>q('#toast').classList.remove('visible'),3600);
}
const tag=(label,style='')=>'<span class="tag '+style+'">'+escapeHTML(label)+'</span>';
const note=text=>'<p class="muted">'+escapeHTML(text)+'</p>';
const icon=(symbol)=>'<span class="icon" aria-hidden="true">'+symbol+'</span>';
const actions = (name, title, extra='')=>'<button type="button" data-action="'+name+'" '+extra+'>'+title+'</button>';
const header=(title,sub,control='')=>'<header class="page-head"><div><h1>'+title+'</h1><p>'+sub+'</p></div>'+control+'</header>';
const panel=(title,body)=>'<section class="panel"><h2>'+title+'</h2>'+body+'</section>';
function shell(inner) {
  const reviewer=specialists.find(person=>person.key===state.published?.reviewerKey);
  const nav=role==='employee'?[['board','Campaign board','◈'],['live-list','Live campaigns','◉'],['history','Historical data','▥'],['log','Activity log','≡']]:
    [['intake','New proposal','＋'],['proposal','Submission status','▤'],...(state.enrolled&&canEnroll()?[['support','Kairos Intelligence','↗']]:[]),['log','Activity log','≡']];
  return '<div class="shell"><aside class="sidebar"><div class="brand"><span class="folio-stamp" aria-hidden="true"></span><div>Kairos<small>Campaign intelligence for Kickstarter</small></div></div><nav>'+
    nav.map(([id,name,glyph])=>actions('nav',icon(glyph)+name,'data-page="'+id+'" class="nav '+(page===id?'active':'')+'"'+(page===id?' aria-current="page"':''))).join('')+
    (role==='creator'?actions('reset-demo','Reset demo case','class="nav"'):'')+
    '</nav><div class="sidebar-footer">'+(role==='employee'?portrait(specialist):'<span class="folio-stamp"></span>')+'<div>'+people[role]+'<small>'+(role==='employee'?specialist.field:'Creator studio')+'</small></div></div>'+
    actions('switch','Sign out','class="switch"')+'</aside><main class="workspace"><div class="desk-mast"><span class="folio-stamp"></span><b>Kairos</b>'+(role==='employee'?byline(specialist,'On this desk'):reviewer && ['proposal','support'].includes(page)?byline(reviewer,'Your reviewer'):'<span>Creator studio</span>')+'</div>'+inner+'</main></div>';
}
const chapters=[
  ['Your idea','A name makes your idea easier to share.',['title','idea']],
  ['Your audience','Your idea has a name. Now picture the person who will back it.',['category','market']],
  ['Launch timing','You’ve described who this is for. Give them a launch window.',['month','duration']],
  ['The funding target','Your launch window is in place. Let’s put numbers behind the idea.',['goal','price']],
  ['Making the reward','Now we can work out how much each reward contributes.',['cost','fee']],
  ['Cash before launch','You’ve mapped each reward. Let’s look at the bills that come first.',['fixed','cash']],
  ['Supplier terms','The budget is taking shape. A supplier detail can make the timing clearer.',['deposit','quote']],
  ['Reaching backers','You’ve mapped production costs. Now think about your first backers.',['leads','conversion']],
  ['Demand test','Use an actual test at the proposed reward price. Enter zero for both counts if you have not run one.',['tested','committed']],
  ['Testing demand','Your audience estimate is in. Tell us what you’ve actually observed.',['traction','capacity']],
  ['Your prototype','One last detail helps the reviewer understand how far you’ve come.',['prototype']]
];
const prompts={
  tested:'How many distinct people saw a concrete offer at this price?',committed:'How many of those people reserved or preordered?',title:'What name should a backer see on launch day?',idea:'Who experiences the problem, what happens today, and what will your first backers actually receive?',
  category:'Which category fits your idea?',market:'Name the closest alternative, its price and one reason your buyer would switch.',
  month:'When would you like to launch?',duration:'How many days will the campaign run?',
  goal:'How much do you need to raise (USD)?',price:'About how much do you expect to receive per backer on average (USD)?',
  cost:'About how much will each reward cost to make and deliver on average (USD)?',fee:'What percentage of pledges have you budgeted for fees?',
  fixed:'What one-time costs must funding cover, excluding the per-reward costs already entered (USD)?',cash:'How much cash is available before payout (USD)?',
  deposit:'How much does your supplier require before payout (USD)?',quote:'Who supplied the estimate, when is payment due, and which terms are still unconfirmed?',
  leads:'How many unique prospects can you contact on launch day, after removing duplicates?',conversion:'What percentage do you expect will pledge?',
  traction:'Which channel produced those prospects, when did you count them, and how did you estimate pledge conversion?',capacity:'How many rewards can you deliver?',
  prototype:'What has a user actually tried, what happened, and what milestone still stands between you and delivery?'
};
const intakeMetrics={"subcategory": ["Choose the closest subcategory.", "subcategory"], "launchDate": ["What date do you plan to launch?", "date"], "country": ["Creator country (two-letter code, for example US)?", "text"], "city": ["Which city is the project based in?", "text"], "currency": ["Which currency are the figures in this proposal expressed in?", ["USD"]], "created": ["How many campaigns have you previously launched?", "integer"], "backed": ["How many campaigns have you previously backed?", "integer"], "delivered": ["How many earlier campaigns have you fulfilled?", "integer"], "followers": ["What is your total following across platforms, including overlaps?", "integer"], "adPre": ["Pre-launch advertising budget (USD)?", "number"], "adLive": ["Advertising budget during funding (USD)?", "number"], "stage": ["How far has development progressed?", ["Concept", "Working prototype", "Pre-production sample", "Ready for production", "Not applicable"]], "partner": ["Have you secured a fulfillment partner?", ["Yes", "No", "Not applicable", "Unknown"]], "delivery": ["How many months after funding until delivery?", "integer"], "videoSeconds": ["Pitch video length in seconds (0 for no video)?", "integer"], "images": ["How many high-resolution campaign images or GIFs are ready?", "integer"], "shipping": ["How will backers pay for shipping?", ["Included in pledge", "Charged after funding", "Digital only"]], "discount": ["Early-bird discount percentage (0 for none)?", "percent"], "tiers": ["What are the prices, costs and expected mix of your rewards?", "tiers"], "subtitle": ["What is your one-sentence campaign subtitle?", "text"], "risks": ["What could delay delivery, how would you know, and what would you do?", "text"]};
const subcategories={"Film & Video": ["Action", "Animation", "Comedy", "Documentary", "Drama", "Experimental", "Family", "Fantasy", "Festivals", "Film & Video", "Horror", "Movie Theaters", "Music Videos", "Narrative Film", "Romance", "Science Fiction", "Shorts", "Television", "Thrillers", "Webseries"], "Music": ["Blues", "Chiptune", "Classical Music", "Country & Folk", "Electronic Music", "Faith", "Hip-Hop", "Indie Rock", "Jazz", "Kids", "Latin", "Metal", "Music", "Pop", "Punk", "R&B", "Rock", "World Music"], "Food": ["Bacon", "Community Gardens", "Cookbooks", "Drinks", "Events", "Farmer's Markets", "Farms", "Food", "Food Trucks", "Restaurants", "Small Batch", "Spaces", "Vegan"], "Design": ["Architecture", "Civic Design", "Design", "Graphic Design", "Interactive Design", "Product Design", "Typography"], "Crafts": ["Candles", "Crafts", "Crochet", "DIY", "Embroidery", "Glass", "Knitting", "Letterpress", "Pottery", "Printing", "Quilts", "Stationery", "Taxidermy", "Weaving", "Woodworking"], "Comics": ["Anthologies", "Comic Books", "Comics", "Events", "Graphic Novels", "Webcomics"], "Publishing": ["Academic", "Anthologies", "Art Books", "Calendars", "Children's Books", "Fiction", "Literary Journals", "Nonfiction", "Periodicals", "Poetry", "Publishing", "Radio & Podcasts", "Translations", "Young Adult", "Zines"], "Fashion": ["Accessories", "Apparel", "Childrenswear", "Couture", "Fashion", "Footwear", "Jewelry", "Pet Fashion", "Ready-to-wear"], "Theater": ["Experimental", "Festivals", "Immersive", "Musical", "Plays", "Spaces", "Theater"], "Art": ["Art", "Ceramics", "Conceptual Art", "Digital Art", "Illustration", "Installations", "Mixed Media", "Painting", "Performance Art", "Public Art", "Sculpture", "Textiles", "Video Art"], "Photography": ["Animals", "Fine Art", "Nature", "People", "Photobooks", "Photography", "Places"], "Games": ["Games", "Gaming Hardware", "Live Games", "Mobile Games", "Playing Cards", "Puzzles", "Tabletop Games", "Video Games"], "Dance": ["Dance", "Performances", "Residencies", "Spaces", "Workshops"], "Technology": ["3D Printing", "Apps", "Camera Equipment", "DIY Electronics", "Fabrication Tools", "Flight", "Gadgets", "Hardware", "Makerspaces", "Robots", "Software", "Sound", "Space Exploration", "Technology", "Wearables", "Web"], "Journalism": ["Audio", "Journalism", "Photo", "Print", "Video", "Web"]};
chapters.push(["Campaign classification", "Use the figures available before launch.", ["subcategory", "country"]]);
chapters.push(["Project location", "Use the figures available before launch.", ["city", "currency"]]);
chapters.push(["Delivery history", "Use the figures available before launch.", ["created", "delivered"]]);
chapters.push(["Community reach", "Use the figures available before launch.", ["backed", "followers"]]);
chapters.push(["Advertising plan", "Use the figures available before launch.", ["adPre", "adLive"]]);
chapters.push(["Production readiness", "Use the figures available before launch.", ["stage", "partner"]]);
chapters.push(["Delivery and pitch", "Use the figures available before launch.", ["delivery", "videoSeconds"]]);
chapters.push(["Campaign assets", "Use the figures available before launch.", ["images", "shipping"]]);
chapters.push(["Reward mix", "Use the figures available before launch.", ["discount", "tiers"]]);
chapters.push(["Campaign narrative", "Use the figures available before launch.", ["subtitle", "risks"]]);
chapters.find(c=>c[2].includes('month'))[2]=['launchDate','duration'];
Object.assign(prompts,Object.fromEntries(Object.entries(intakeMetrics).map(([k,v])=>[k,v[0]])));
Object.assign(prompts,{
  title:'What is your project called?',idea:'What would you like to make?',
  category:'Which broad topic fits your project?',subcategory:'How would you describe your type of project?',
  market:'What similar project would your audience recognize?',
  duration:'How long should people have to pledge?',quote:'Do you have a written cost estimate?',
  leads:'How many people can you reach directly?',conversion:'Out of every 100 people you reach, how many do you think will pledge?',
  traction:'What makes you expect that many people will pledge?',
  prototype:'What have you made so far?',tested:'How many people have seen your offer at this price?',
  committed:'How many of them reserved it?',risks:'What is the biggest thing that could delay your project?',
  fixed:'How much will the project cost before making individual rewards (USD)?',
  fee:'How much of each $100 pledge do you expect to spend on fees (USD)?'
});
const categories=['Art','Comics','Crafts','Dance','Design','Fashion','Film & Video','Food','Games','Journalism','Music','Photography','Publishing','Technology','Theater'];
let chapter=0, answers={};
function rememberDraft(){
  if(typeof sessionStorage!=='undefined')sessionStorage.setItem('creator-draft',JSON.stringify({answers,chapter,version:2}));
}
function restoreDraft(){
  try{
    const draft=JSON.parse(sessionStorage.getItem('creator-draft'));
    if(draft?.version===2&&draft?.answers&&Number.isInteger(draft.chapter)&&draft.chapter>=0&&draft.chapter<=chapters.length){
      answers=draft.answers;chapter=draft.chapter;
      if (answers.title==='Relay One' && answers.quote===relay.quote && answers.market===relay.market) {
        answers.title=relay.title;
        rememberDraft();
      }
    }
  }catch{}
}
function resetJourney(){if(typeof sessionStorage!=='undefined')sessionStorage.removeItem('creator-draft');chapter=0;answers={};}
function question(key){
  const value=escapeHTML(answers[key]??(key==='duration'?'30':''));
  const attrs=' id="answer-'+key+'" data-answer="'+key+'" required';
  let control;
  if(key==='category'||key==='subcategory'){
    const choices=key==='category'?categories:(subcategories[answers.category]||[]);
    control='<input'+attrs+' list="choices-'+key+'" maxlength="100" value="'+value+'" placeholder="Choose or type your own"><datalist id="choices-'+key+'">'+choices.map(n=>'<option value="'+escapeHTML(n)+'"></option>').join('')+'</datalist>';
  }else if(intakeMetrics[key]){
    const kind=intakeMetrics[key][1];
    const options=key==='subcategory'?subcategories[answers.category]||[]:kind;
    if(Array.isArray(options))control='<select'+attrs+'><option value="">Choose one</option>'+options.map(n=>'<option '+(answers[key]===n?'selected':'')+'>'+escapeHTML(n)+'</option>').join('')+'</select>';
    else if(kind==='tiers'){
      const rows=(answers.tiers||'Main reward | '+(answers.price||'')+' | '+(answers.cost||'')+' | 100').split('\n');
      control='<input type="hidden" id="answer-tiers" value="'+escapeHTML(rows.join('\n'))+'"><div id="tier-editor">'+rows.map(tierRow).join('')+'</div>'+actions('add-tier','Add reward tier','class="secondary"');
    }
    else if(kind==='date')control='<input type="date"'+attrs+' value="'+value+'">';
    else if(kind==='text')control='<textarea'+attrs+' maxlength="'+(key==='subtitle'?135:1200)+'">'+value+'</textarea>';
    else control='<input'+attrs+' placeholder="Enter a number or Unknown" value="'+value+'">';
  }else   if(key==='category'||key==='month'){
    const choices=key==='category'?categories:['January','February','March','April','May','June','July','August','September','October','November','December'];
    control='<select'+attrs+'><option value="">Choose one</option>'+choices.map((name,i)=>{
      const code=key==='month'?String(i+1):name;
      return '<option value="'+escapeHTML(code)+'" '+(answers[key]===code?'selected':'')+'>'+escapeHTML(name)+'</option>';
    }).join('')+'</select>';
  }else if(key==='idea'||fields[key]?.[1]==='text'){
    control=key==='title'?'<input'+attrs+' maxlength="60" value="'+value+'">':'<textarea'+attrs+' maxlength="1200" rows="3">'+value+'</textarea>';
  }else{
    const kind=fields[key]?.[1]||'number';
    const min=key==='duration'?1:['goal','price'].includes(key)?0.01:0;
    control='<input'+attrs+' type="number" min="'+min+'" max="'+(key==='duration'?60:kind==='percent'?100:1000000000)+'" step="'+(kind==='number'?1:0.01)+'" value="'+value+'">';
  }
  const help={duration:'Kickstarter asks you to pick a deadline, up to 60 days. You can reach your goal earlier. We filled in 30 days as a starting point.',category:'For example, Music for an album or Games for a board game. You can also type “Unsure”.',subcategory:'Choose a suggestion or use your own words. A custom label may limit the historical comparison. You can still submit.',idea:'An album, a garden, a game or something entirely different. A sentence is enough.',quote:'“No estimate yet” is a complete answer.',market:'A name is enough. “Unsure” is fine.',traction:'For example, a past sale, a small test, or “just my estimate”.',prototype:'For example, a sketch, a rehearsal recording, a sample or “still an idea”.',tiers:'For each reward, enter its price, cost to make and deliver, and the share of orders you expect. Shares must add to 100%. The analysis calculates the average pledge and cost from this mix.'};
  const hint=help[key]?'<small>'+escapeHTML(help[key])+'</small>':'';
  return '<div class="journey-field"><label for="answer-'+key+'">'+prompts[key]+'</label>'+hint+control+'</div>';
}
function proposalJourney(){
  if(chapter===chapters.length)return preflight();
  const [title,feedback,keys]=chapters[chapter];
  const last=chapter===chapters.length-1;
  return '<div class="intake-studio"><section class="journey-sheet"><header><small>YOUR PROPOSAL · STEP '+(chapter+1)+' OF '+chapters.length+'</small><progress aria-label="Proposal steps completed" value="'+chapter+'" max="'+chapters.length+'"></progress><h1 tabindex="-1" id="chapter-title">'+title+'</h1><p>'+feedback+'</p></header><form id="guided-proposal">'+keys.map(question).join('')+(chapter===0&&!answers.title&&!answers.idea?actions('demo-analysis','Try launch analysis with a sample campaign →','class="secondary"'):'')+
    '<p role="alert" id="journey-error"></p><footer>'+(chapter?actions('previous-step','← Back','class="secondary"'):'')+'<button class="journey-cta" type="submit">'+(last?'Run launch analysis':'Continue')+' <span aria-hidden="true">'+(last?'↗':'→')+'</span></button></footer></form></section>'+modelPanel(draftValues())+'</div>';
}
function tierRow(line){
  const values=line.split('|').map(s=>s.trim());
  return '<fieldset class="form-row">'+['Reward name','Price USD','Cost USD incl. shipping','Share of orders %'].map((label,i)=>'<label>'+label+'<input data-tier-cell required '+(i?'type="number" min="0" step=".01"':'maxlength="80"')+' value="'+escapeHTML(values[i]||'')+'"></label>').join('')+actions('remove-tier','Remove tier','class="secondary"')+'</fieldset>';
}
function syncTiers(){
  const editor=q('#tier-editor');
  if(!editor)return;
  answers.tiers=Array.from(editor.children,row=>Array.from(row.querySelectorAll('input'),input=>input.value).join(' | ')).join('\n');
  q('#answer-tiers').value=answers.tiers;rememberDraft();
}
function tierMix(raw){
  if(!raw||raw.trim().toLowerCase()==='hero only')return [];
  const tiers=raw.trim().split(/\n/).map(line=>line.split('|').map(x=>x.trim()));
  if(tiers.some(t=>t.length!==4||!t[0]||t.slice(1).some(x=>x===''||!Number.isFinite(Number(x))||Number(x)<0)||Number(t[1])<=0)||Math.abs(tiers.reduce((a,t)=>a+Number(t[3]),0)-100)>.001)return null;
  return tiers.map(([name,price,cost,share])=>({name,price:+price,cost:+cost,share:+share}));
}
async function advanceProposal(){
  if(role!=='creator'||page!=='intake'||working||chapter<0)return;
  for(const key of chapters[chapter][2]){
    const input=q('#answer-'+key);
    answers[key]=input.value.trim();
    const kind=intakeMetrics[key]?.[1],v=answers[key],n=Number(v);
    if((['number','integer','percent'].includes(kind)&&v.toLowerCase()!=='unknown'&&(!Number.isFinite(n)||n<0||(kind==='integer'&&!Number.isInteger(n))||(kind==='percent'&&n>100)))||(key==='tiers'&&!tierMix(v))){
      q('#journey-error').textContent='Check the format and values for this answer.';input.focus();return;
    }
    if(key==='launchDate')answers.month=String(Number(v.slice(5,7)));
    if(!answers[key]||(fields[key]&&normalize(key,answers[key])===null)){
      q('#journey-error').textContent='Please answer “'+prompts[key]+'” before continuing.';
      input.focus();return;
    }
  }
  if(chapters[chapter][2].includes('committed')&&Number(answers.committed)>Number(answers.tested)){
    q('#journey-error').textContent='Reservations cannot exceed the number of people who saw the offer.';return;
  }
  chapter++;rememberDraft();render();q('#chapter-title')?.focus();

}
function draftValues(){
  return {...Object.fromEntries(['country','currency','subcategory','launchDate'].filter(k=>answers[k]).map(k=>[k,answers[k]])),...Object.fromEntries(Object.keys(fields).filter(key=>answers[key]!==undefined)
    .map(key=>[key,normalize(key,answers[key])])),tiers:answers.tiers?tierMix(answers.tiers)||[]:[]};
}
function projectInputs(p){
  const tiers=p.tiers?.length?p.tiers:[];
  if(!tiers.length||p.rewardMixAverage)return p;
  const total=tiers.reduce((sum,t)=>sum+t.share,0);
  if(Math.abs(total-100)>.001)return p;
  return {...p,price:tiers.reduce((sum,t)=>sum+t.price*t.share/100,0),
    cost:tiers.reduce((sum,t)=>sum+t.cost*t.share/100,0)};
}
function modelPanel(p){
  const prediction=forecast(p),projection=projectInputs(p),result=scenario(projection);
  const detail='A tree model ranks historical US campaigns using broad category, funding goal, goal compared with that category, campaign duration, launch month and weekday. Business plan figures are checked separately in the calculator. They do not change this funding estimate.';
  return '<aside class="model-readout" id="creator-model"><div><small>HISTORICAL FUNDING ESTIMATE · US</small><h2>'+(prediction?percent(prediction.p):'Estimate unavailable')+'</h2>'+note(prediction?'An experimental estimate for campaigns with these launch settings. Check the test results before relying on this percentage.':'This estimate requires a supported US category, USD figures, a launch month, a positive goal and a duration of 1–60 days.')+
    '<details><summary>How the estimate is made and tested</summary>'+note(detail)+note(modelEvidence())+'</details></div><div><small>YOUR BUSINESS PLAN</small><h2>' + (result.needed===null?'Backer target':result.needed+' backers needed')+'</h2>'+
    note(result.needed===null?'Your goal and average pledge determine how many pledges you need.':'Using the expected reward mix, the average pledge is '+money(projection.price)+'. This many backers would cover the '+money(p.goal)+' goal.')+'</div></aside>';
}
function demandLab(p){
  const rate=p.conversion??0;
  return panel('Try a different turnout','<label for="demand-rate">How many out of 100 people pledge?</label><input id="demand-rate" type="range" min="0" max="100" step=".1" value="'+rate+'"><div id="demand-chart" aria-live="polite">'+demandChart(p,rate)+'</div>');
}
function demandChart(p,rate){
  const s=scenario(projectInputs(p),{conversion:rate});
  return '<strong>'+rate+' out of 100 · '+(s.backers??'—')+' backers</strong>'+fundingMeter(s,p.goal)+note('Projected pledges '+money(s.pledged)+' · Funding goal '+money(p.goal));
}
function demoAnswers(){
  const extras={subcategory:'Hardware',launchDate:'2027-04-01',country:'US',city:'Boston',currency:'USD',created:0,backed:2,delivered:0,followers:6000,adPre:300,adLive:500,stage:'Working prototype',partner:'Yes',delivery:6,videoSeconds:75,images:6,shipping:'Included in pledge',discount:0,tiers:'Main reward | 100 | 55 | 100',subtitle:'Measure energy use at home',risks:'Supplier lead time',idea:'A home energy monitor for renters.',tested:100,committed:6};
  return Object.fromEntries(Object.entries({...relay,...extras}).map(([k,v])=>[k,String(v)]));
}
function preflight(submitted=null){
  const raw=submitted||draftValues(),p=projectInputs(raw),s=scenario(p);
  const source=submitted||answers;
  const tested=Number(source.tested),committed=Number(source.committed);
  const rate=tested?100*committed/tested:null;
  const challenge=scenario(p,{conversion:rate??p.conversion*.8});
  const items=[
    s.gap>0?'Ask the supplier for a revised deposit or document '+money(s.gap)+' in additional cash before payout.':'Available cash covers the stated deposit.',
    s.unit<=0?'Each reward leaves zero or less after variable costs. Revisit the reward price or supplier cost.':s.breakEven+' rewards cover listed fixed costs at '+money(s.unit)+' contribution each.',
    s.capacityGap>0?'Confirm capacity for '+s.capacityGap+' additional rewards.':'Projected orders fit the stated supplier capacity.',
    rate===null?'Run a small reservation test at the proposed reward price to check the conversion assumption.':committed+' of '+tested+' prospects reserved ('+percent(rate/100)+'). Check whether that group represents your launch audience.'
  ];
  const tiers=p.tiers||[];
  const hasTierMix=tiers.length>0;
  return header('Your launch analysis',escapeHTML(p.title)+(p.title===relay.title?' · '+(source.idea===demoAnswers().idea?'Classroom example':'Campaign projection'):''))+modelPanel(p)+demandLab(p)+panel(hasTierMix?'Your expected reward mix':'Your reward economics',note((hasTierMix?tiers.length+' tiers · ':'')+'Average pledge '+money(p.price)+' · average cost '+money(p.cost)+' · '+s.needed+' backers to fund · '+(s.breakEven??'unavailable')+' to break even. Reachable contacts: '+p.leads+'.')+(hasTierMix?note('The initial budget weights each tier by its expected share of orders. Authorized revisions update the planning averages.'):'')) +panel('Can the plan survive weaker demand?',
    '<div class="table-wrap"><table><thead><tr><th>Demand assumption</th><th>Backers</th><th>Pledges</th><th>After listed costs*</th></tr></thead><tbody>'+
    [[s,'Your estimate · '+p.conversion+'%'],[challenge,rate===null?'Stress test · 20% lower conversion':'At your observed reservation rate']].map(([r,label])=>'<tr><th>'+label+'</th><td>'+r.backers+'</td><td>'+money(r.pledged)+'</td><td>'+money(r.contribution)+'</td></tr>').join('')+'</tbody></table></div>'+note('*Calculated when projected pledges reach the goal. Reservations are an indicator of demand.'))+
    panel('What to resolve before launch','<ul>'+items.map(item=>'<li>'+escapeHTML(item)+'</li>').join('')+'</ul>')+
    (submitted?'':panel('Send this version to the review team',note(answers.idea)+'<details><summary>Check or edit your answers</summary>'+chapters.map(([name,,keys],index)=>'<p><strong>'+name+'</strong> '+actions('edit-chapter','Edit','data-index="'+index+'"')+'</p>'+keys.map(k=>note(prompts[k]+' '+answers[k])).join('')).join('')+'</details><p id="journey-error" role="alert"></p>'+actions('submit-reviewed','Submit for employee review','class="journey-cta"')));
}
async function submitReviewed(){
  if(chapter!==chapters.length||page!=='intake')return;
  const entered=draftValues(), values=projectInputs(entered), evidence={};
  if(values.tiers?.length){
    values.creatorEnteredAverage={price:entered.price,cost:entered.cost};
    values.rewardMixAverage={price:values.price,cost:values.cost};
  }
  values.fundingEstimate=forecast(values);values.observedAt=new Date().toISOString();values.idea=answers.idea;values.tested=Number(answers.tested);values.committed=Number(answers.committed);
  for(const key of Object.keys(values))if(prompts[key])evidence[key]=prompts[key]+' '+answers[key];
  for(const k of Object.keys(intakeMetrics)){const raw=answers[k];values[k]=k==='tiers'?tierMix(raw):['integer','number','percent'].includes(intakeMetrics[k][1])?(raw.toLowerCase()==='unknown'?null:Number(raw)):raw;evidence[k]=prompts[k]+' '+raw;}
  if(values.tiers?.length){
    evidence.price='Creator estimate '+money(entered.price)+'; calculated reward-mix average '+money(values.price)+'.';
    evidence.cost='Creator estimate '+money(entered.cost)+'; calculated reward-mix average '+money(values.cost)+'.';
  }
  const text=Object.values(evidence).join('\n');
  const previous=JSON.stringify(state);
  working=true;
  try{
    await writes;
    writeFailed=false;
    updateProposal(text,{values,evidence},'Creator questionnaire');
    await writes;
    if(writeFailed){state=JSON.parse(previous);q('#journey-error').textContent='Your answers are here. Please try sending again.';return;}
    resetJourney();page='proposal';render();toast('Your proposal is in. You can follow its review here.');
  }finally{working=false;}
}

function openWorkspace(nextRole, landing){
  role=nextRole;
  if(role==='employee'){
    page=landing==='live-list'?'live-list':'board';
    primaryCase=state.caseId;
    currentTab=state.ran?'Analysis':'Proposal';
  }else{
    const submitted=state.log.some(e=>e.caseId===state.caseId&&e.action==='Proposal submitted');
    page=state.published||submitted?'proposal':'intake';
  }
  render();
}
function roles(){
  if(choosingDesk)return teamDirectory();

  const card=(action,title,detail,shape)=>actions(action,
    '<span aria-hidden="true" class="engraving '+shape+'">'+Array.from({length:18},(_,i)=>'<i style="--i:'+i+'"></i>').join('')+'</span><strong>'+title+'</strong><small>'+detail+'</small><span class="door-arrow" aria-hidden="true">↗</span>',
    'class="launch-card"');
  return '<main class="ledger-home"><div class="folio"><header class="folio-head"><b><i aria-hidden="true"></i> Kairos</b><span>Campaign intelligence for Kickstarter</span></header><h1><em>Kairos</em></h1><nav class="doors" aria-label="Choose a workspace">'+
    card('creator-role','Creator','Prepare a proposal and follow its progress.','fold')+
    card('directory','Review studio','Choose a specialist and examine a proposal.','orbit')+
    card('live-directory','Live campaigns','Track pledges and act on funding gaps.','wave')+'</nav></div></main>';
}
function clearSession(){
  savedReviewWorkspace=null;
  role=null;desk=null;state={...initial,log:[]};history=null;pending=null;resetJourney();
  render();
}
sessionChannel?.addEventListener('message',()=>{if(role)clearSession();});
async function enterSession(session, landing){
  state={...initial,caseId:'demo-relay',log:[],...session.state};
  weights.forEach((row,i)=>row[1]=state.weights?.[i]??defaultWeights[i]);
  history=null;
  writeFailed=false;
  workspaceVersion=session.version ?? 0;
  workspaceBlocked=false;
  if(session.role==='creator')restoreDraft();
  if(session.role==='employee'){
    try{
      const response=await fetch('/api/history');
      if(!response.ok)throw Error();
      history=await response.json();
    }catch{historyError='Historical data is unavailable. Sign in again to retry.';}
  }
  openWorkspace(session.role, landing);
}
document.addEventListener('submit',async event=>{
  if(event.target.id==='campaign-update'){
    event.preventDefault();
    if(role!=='employee'||page!=='live'||!isLive(liveId))return;
    const pledged=q('#pledges').valueAsNumber,backers=q('#backers').valueAsNumber,note=q('#live-note').value.trim();
    if(!Number.isFinite(pledged)||pledged<0||!Number.isSafeInteger(backers)||backers<0||!note)return;
    const hour48=q('#hour48')?.value;
    const day=Number(q('#checkpoint-day')?.value||1);
    const signals={};
    for(const key of Object.keys(signalFields)){
      const value=event.target.elements?.namedItem('signal-'+key)?.value;
      if(value)signals[key]=Number(value);
    }
    for(const [part,total] of [['orders','starts'],['orders','visits'],['starts','visits'],['finishes','plays'],['retained','plays'],['converted','followers'],['addons','orders'],['middleOrders','middleClicks'],['comments','audience']]){
      if(signals[part]>signals[total]){toast(signalFields[part]+' cannot exceed '+signalFields[total]+'.');return;}
    }
    logForCase(liveId,'Campaign progress recorded',{day,signals,pledged,backers,note,hour48:hour48?Number(hour48):null});render();return;
  }
  if(event.target.id==='guided-proposal'){event.preventDefault();await advanceProposal();}
});
let primaryCase=null, liveId=null;
function allCases(){return {...state.archive,...(state.caseId?{[state.caseId]:state}:{})};}
function updatesFor(id){return state.log.filter(e=>e.caseId===id&&e.action==='Campaign progress recorded');}
function isLive(id){return state.log.some(e=>e.caseId===id&&e.action==='Campaign launch confirmed');}
function caseAction(action,title,id){
  return actions(action,title,'class="secondary" data-id="'+escapeHTML(id)+'"');
}
let checkingBoard=false;
async function refreshBoard(manual=false){
  if(checkingBoard||role!=='employee'||!['board','live-list'].includes(page))return;
  checkingBoard=true;
  try{
    await writes;
    if(writeFailed)throw Error();
    const priorWrites=writes, priorVersion=workspaceVersion;
    const session=await (await fetch('/api/session')).json();
    if(priorWrites!==writes || priorVersion!==workspaceVersion || workspaceBlocked)return;
    if(role!=='employee'||!['board','live-list'].includes(page))return;
    if(session.role!=='employee'){clearSession();return;}
    workspaceVersion=session.version;
    const next={...initial,caseId:'demo-relay',log:[],...session.state};
    if(JSON.stringify(next)!==JSON.stringify(state)){state=next;primaryCase=state.caseId;render();}
    if(manual)toast('Board refreshed');
  }catch{if(manual)toast('Could not refresh the board. Try again.');}
  finally{checkingBoard=false;}
}
if(typeof window!=='undefined')window.setInterval(()=>{if(!document.hidden)refreshBoard();},15000);
function campaignBoard(){
  const records=[...(state.caseId?[[state.caseId,state]]:[]),...Object.entries(state.archive||{}).filter(([id])=>id!==state.caseId).reverse()];
  const rows=(live)=>records.filter(([id])=>isLive(id)===live).map(([id,r])=>{
    const last=updatesFor(id)[0];
    const info=live?(last?money(last.details.pledged)+' pledged · '+last.details.backers+' backers':'Awaiting first progress update'):r.status;
    return '<article class="board-row"><div><strong>'+escapeHTML(r.proposal.title||'Untitled campaign')+'</strong><small>'+escapeHTML(r.proposal.category||'Category pending')+' · '+money(r.proposal.goal)+' goal</small><small class="desk-reading">'+escapeHTML(focusLine(r.proposal))+'</small></div><span>'+escapeHTML(info)+'</span><div>'+
      caseAction(live?'open-live':'open-review',live?'Continue campaign':r.ran?'Continue review':'Review proposal',id)+
      (!live&&r.status==='Accepted'?caseAction('launch-case','Confirm campaign has launched',id):'')+'</div></article>';
  }).join('');
  if(page==='live-list'){
    const active=rows(true);
    return header('Live campaigns','Track funding, find where backers drop off and review the next action.')+
      panel('Your active campaigns',active?active+activeDiagnostics(records):note('Accepted proposals appear here after a reviewer confirms launch on the campaign board.')+actions('nav','Open campaign board →','class="secondary" data-page="board"'))+
      campaignLibrary();
  }
  return header('Campaign board',specialist.focus,actions('refresh-board','Refresh board','class="secondary"'))+
    panel('Proposal reviews',rows(false)||note('New creator submissions will appear here.'))+
    panel('Demo proposal queue',note('Synthetic proposals for practice. Decisions stay in this session.')+
      templates.slice(1).map((proposal,index)=>'<article class="board-row"><div><strong>'+escapeHTML(proposal.title)+'</strong><small>'+escapeHTML(proposal.category)+' · '+money(proposal.goal)+' goal</small><small class="desk-reading">'+escapeHTML(focusLine(proposal))+'</small></div>'+tag('Demo proposal')+'<div>'+caseAction('demo-review','Review proposal',String(index+1))+'</div></article>').join(''))+
    panel('Live campaigns',rows(true)||note('After an accepted campaign launches, confirm its launch on the board to start tracking pledges and backers.')+actions('nav','Explore Live campaigns →','data-page="live-list" class="secondary"'));
}
function liveCampaign(){
  const r=allCases()[liveId],updates=updatesFor(liveId);
  if(!r)return campaignBoard();
  const advanced=r.enrolled&&offersIntelligence(r);
  return header(escapeHTML(r.proposal.title),'Live campaign · employee-reported progress',actions('nav','Back to Live campaigns','data-page="live-list" class="secondary"'))+
    intelligencePanel(liveId,r,true)+panel('Funding progress',updates.length?fundingMeter({pledged:updates[0].details.pledged},r.proposal.goal):note('Awaiting the first update.'))+
    panel('Record an update','<form id="campaign-update"><label>Campaign day<input id="checkpoint-day" type="number" required min="1" max="'+r.proposal.duration+'" step="1"></label><label for="pledges">Total pledged so far (USD)</label><input id="pledges" required type="number" min="0" step=".01"><label for="backers">Total backers so far</label><input id="backers" required type="number" min="0" step="1"><label for="hour48">Optional verified cumulative pledges at hour 48 (USD)</label><input id="hour48" type="number" min="0" step=".01"><label for="live-note">Update or source</label><input id="live-note" maxlength="500" required>'+(advanced?signalForm():'')+'<button class="primary">Record progress</button></form>')+
    panel('Update history',updates.map(e=>'<p><strong>'+money(e.details.pledged)+' · '+e.details.backers+' backers</strong> '+escapeHTML(e.details.note)+(e.details.hour48!=null?' · At hour 48: '+percent(e.details.hour48/r.proposal.goal)+' of goal':'')+'<small>'+escapeHTML(new Date(e.time).toLocaleString())+'</small></p>').join('')||note('Recorded updates appear here with a timestamp.'));
}
function logForCase(id,action,details){
  const record=allCases()[id];
  const event={time:new Date().toISOString(),actor:people.employee,revision:record.revision,action,caseId:id,details};
  state.log.unshift(event);save(action,event);
}
const sources=[['goal','category','duration','month'],['cash','deposit'],['price','cost','fee','fixed','goal'],['leads','conversion','traction'],['market'],['capacity','prototype','quote']];
const rules=['Calibrated US archive forecast using category, goal, relative goal, duration, month and weekday.','Available cash divided by the supplier deposit, capped at 100%.','Backers needed for the goal divided by backers needed to break even, capped at 100%.','Expected conversion divided by required conversion, capped at 100%, with a discount for missing or explicitly unmeasured traction.','A supplied market narrative earns 60% under this draft rubric. Independent market verification is still required.','Capacity divided by expected orders, capped at 100%, discounted when the quote or prototype evidence is missing.'];
function proof(i,r,w){
  return '<p>'+escapeHTML(rules[i])+'</p><p>'+ (r.points[i]==null?'Insufficient inputs':(100*r.points[i]).toFixed(2)+' / 100 × '+w+' points = '+(r.points[i]*w).toFixed(2)+' points')+'</p><details><summary>Inspect source evidence</summary>'+sources[i].map(k=>note(fieldName(k)+' · '+(state.evidence[k]||'Missing'))).join('')+(i===0?actions('nav','Inspect historical model results','data-page="history"'):'')+'</details>';
}
function metricTable(r) {
  return '<div class="table-wrap"><table><thead><tr><th>Category</th><th>Weight</th><th>Score</th><th>Weighted points</th></tr></thead><tbody>'+
    weights.map(([name,w],i)=>'<tr><th scope="row"><details><summary>'+name+'</summary><p>'+escapeHTML(r.details[i])+'</p>'+proof(i,r,w)+'</details></th><td>'+w+'%</td><td>'+ (r.points[i]===null?'—':Math.round(r.points[i]*100)+' / 100')+'</td><td>'+(r.points[i]===null?'—':(r.points[i]*w).toFixed(1))+'</td></tr>').join('')+
    '</tbody></table></div><p class="fine">Prototype rubric weights total 100%. Evidence covers '+r.coverage+'% of the rubric. The total is a draft review aid, not a campaign success probability or an automatic approval rule. Weights and scoring rules are assumptions.</p>';
}
function creatorMetrics(p){
  const sections = [
    ['Launch details', {subcategory:'Category detail', launchDate:'Launch date', country:'Country', city:'City', currency:'Currency'}],
    ['Reach and experience', {created:'Campaigns created', backed:'Campaigns backed', delivered:'Campaigns delivered', followers:'Social following', adPre:'Prelaunch ad budget', adLive:'Live ad budget'}],
    ['Product and fulfillment', {stage:'Development stage', partner:'Fulfillment partner', delivery:'Delivery window', videoSeconds:'Pitch video', images:'Product images', shipping:'Shipping plan', discount:'Early discount'}],
    ['Campaign story', {subtitle:'Subtitle', risks:'Disclosed risks'}]
  ];
  function display(key){
    const v=p[key];
    if(v==null || v==='')return 'Not provided';
    if(['adPre','adLive'].includes(key))return money(v);
    if(key==='discount')return v+'%';
    if(key==='delivery')return v+' months';
    if(key==='videoSeconds')return v===0?'No video':v+' seconds';
    return typeof v==='number'?v.toLocaleString():String(v);
  }
  return '<details class="metric-file"><summary>Creator-reported metrics</summary>'+sections.map(([name,labels])=>
    '<section><h4>'+name+'</h4><dl>'+Object.entries(labels).map(([key,label])=>'<div><dt>'+label+'</dt><dd>'+escapeHTML(display(key))+'</dd></div>').join('')+'</dl></section>').join('')+'</details>';
}
function structuredEvidence(p){
  if(!p.launchDate)return '';
  const tiers=p.tiers?.length?p.tiers:[{name:'Main reward',price:p.price,cost:p.cost,share:100}];
  const average=tiers.reduce((sum,t)=>sum+t.price*t.share/100,0);
  const required=average>0?Math.ceil(p.goal/average):null;
  const share=required?Math.min(1,p.leads/required):null;
  return panel('Reward plan and audience coverage',note(tiers.length+' tiers · entry '+money(Math.min(...tiers.map(t=>t.price)))+' · highest '+money(Math.max(...tiers.map(t=>t.price)))+' · expected average pledge '+money(average))+
    note(required+' backers needed at this mix. Even if every listed contact pledged once, that audience could cover '+percent(share)+' of the required backers.')+
    note('Shipping: '+p.shipping+'. Planned delivery: '+(p.delivery??'unknown')+' months.'))+
    panel('Readiness and supporting claims',note(p.stage+' · fulfillment partner: '+p.partner)+note(p.risks)+
      creatorMetrics(p));
}
function proposalEvidence() {
  return '<dl class="evidence">'+Object.entries(fields).map(([key,[label]])=>'<div><dt>'+escapeHTML(label)+'</dt><dd><b>'+escapeHTML(missing(state.proposal[key])?'Missing or unresolved':fmt(key,state.proposal[key]))+'</b><small>'+escapeHTML(state.evidence[key]||'No source cited')+'</small></dd></div>').join('')+
    '</dl><details class="full-source"><summary>Read submitted proposal</summary><pre>'+escapeHTML(state.text)+'</pre></details>';
}
function optionsFor(p) {
  const s=scenario(p);
  const original={name:'Launch as submitted',changes:{},why:'Uses the assumptions in the current proposal.'};
  const options=[original];
  if(s.gap>0) options.push({name:'Renegotiate the deposit',changes:{deposit:p.cash},why:'Ask the supplier to cap the deposit at available cash. Requires a revised quote.'});
  if(s.unit!==null&&s.breakEven!==null&&s.needed!==null&&s.breakEven>s.needed&&p.fee<100) {
    const viable=Math.ceil((p.cost+p.fixed/s.needed)/(1-p.fee/100));
    options.push({name:'Raise the average pledge',changes:{price:viable},why:'Illustrative average pledge needed to cover costs at the planned backer count. Update reward tiers and test demand at the new mix.'});
  }
  const priceChange=options.find(o=>o.changes.price);
  if(s.gap>0&&priceChange){
    options.push({name:'Renegotiate and reprice',changes:{deposit:p.cash,price:priceChange.changes.price},
      why:'Test both terms together. Obtain a written deposit agreement and verify demand at the revised price.'});
  }
  if(p.tested>0&&Number.isFinite(p.committed)){
    options.push({name:'Use observed reservation demand',changes:{conversion:100*p.committed/p.tested},
      why:p.committed+' of '+p.tested+' people reserved at the proposed price. This assumes the same rate among reachable prospects.'});
  }
  if(s.funded===false&&s.requiredConversion!==null&&s.requiredConversion<=1) options.push({name:'Validate demand before launch',changes:{conversion:Math.ceil(s.requiredConversion*1000)/10},why:'Test whether real conversion meets the funding target. The rate shown is a target, pending evidence.'});

  return options;
}
function recommendation(r) {
  const s=r.s;
  if(r.coverage<100||state.conflicts.length||r.missingEvidence.length) return 'Request missing or conflicting evidence';
  if(s.gap>0||s.capacityGap>0||s.funded===false||s.contribution<0||s.unit<=0) return 'Request changes';
  return 'Ready for employee review';
}
function scenarioBrief(option, proposal, result) {
  const inputs={...proposal,...option.changes};
  const value=(key, record=inputs)=>missing(record[key])?'Unknown':fmt(key,record[key]);
  const base=scenario(proposal);
  const benchmarks=recentModel.cases.filter(c=>c.category?.toLowerCase()===inputs.category?.toLowerCase()&&c.goal>0&&inputs.goal>0)
    .sort((a,b)=>Math.abs(Math.log(a.goal/inputs.goal))-Math.abs(Math.log(b.goal/inputs.goal))).slice(0,3);
  const proof={deposit:'A dated supplier quote confirming the deposit and payment schedule.',price:'A demand test at the proposed reward price, including visitors and purchase commitments.',conversion:'A dated audience test showing how many people were reached and how many committed.',cash:'Confirmation that the cash will be available before the supplier payment.',capacity:'Written supplier capacity and delivery dates.',cost:'An itemized supplier quote.',leads:'A count of unique reachable contacts.',fixed:'An itemized fixed-cost budget.',goal:'A budget showing which obligations this funding goal covers.'};
  const keys=Object.keys(option.changes);
  const rows=['leads','conversion','price','goal','deposit','cash','cost','fee','fixed','capacity'].filter(key=>!missing(inputs[key])||!missing(proposal[key])).map(key=>
    '<tr class="'+(inputs[key]!==proposal[key]?'revised-input':'')+'"><th>'+escapeHTML(fieldName(key))+'</th><td>'+escapeHTML(value(key,proposal))+'</td><td>'+escapeHTML(value(key))+'</td></tr>').join('');
  return '<details class="scenario-proof"><summary>Plan evidence <small>Assumptions, comparisons and supporting proof</small></summary><h4>Submitted → proposed</h4><table><thead><tr><th>Input</th><th>Submitted</th><th>Scenario</th></tr></thead><tbody>'+rows+'</tbody></table><h4>How the numbers work</h4>'+
    note(value('leads')+' reachable contacts × '+value('conversion')+' conversion gives '+(result.backers??'unknown')+' whole backers. At '+value('price')+' each, projected pledges are '+money(result.pledged)+'.')+
    note('Deposit less available cash leaves '+money(result.gap)+' to cover before payout. The submitted gap was '+money(base.gap)+'.')+
    note('Each reward leaves '+money(result.unit)+' after fees and variable cost. Fixed costs are '+value('fixed')+'. Break-even volume: '+(result.breakEven??'unavailable')+' rewards.')+
    (benchmarks.length?'<h4>Recent campaigns with similar goals</h4>'+note('Closest goals in this category from the available 2026 test examples.')+'<ul>'+benchmarks.map(c=>'<li>'+escapeHTML(c.title)+' · '+money(c.goal)+' · '+(c.funded?'funded':'fell short')+'</li>').join('')+'</ul>':'')+
    '<h4>Evidence to collect</h4>'+note(keys.length?keys.map(k=>proof[k]||'Verify the revised input against the proposal.').join(' '):'Confirm projected demand, supplier terms and the cost budget before committing to launch.')+'</details>';
}
function fundingMeter(result, goal) {
  if(result.pledged===null||!(goal>0)) return note('Goal coverage unavailable until projected pledges and a positive goal are known.');
  const ratio=result.pledged/goal*100;
  const label=ratio.toLocaleString(undefined,{maximumFractionDigits:2})+'% of funding goal';
  return '<div class="funding-label"><strong>'+label+'</strong><small>'+money(result.pledged)+' / '+money(goal)+'</small></div><div class="bar" aria-hidden="true"><span style="width:'+Math.min(100,ratio)+'%"></span></div>';
}
function compareCards(opts, proposal=state.proposal) {
  if(!opts.length) return note('Run the review to calculate options.');
  const results=opts.map(o=>scenario(proposal,o.changes));
  return '<div class="scenario-grid">'+opts.map((o,i)=>{
    const s=results[i];
    const issues=[s.gap>0?'Cash gap remains':null,s.funded===false?'Below funding goal':null,s.contribution<0?'Costs exceed proceeds':null,s.capacityGap>0?'Capacity exceeded':null].filter(Boolean);
    const incomplete=[s.gap,s.funded,s.unit,s.capacityGap].some(v=>v===null)||(s.funded&&s.contribution===null);
    return '<article class="scenario">'+tag(incomplete?'Evidence incomplete':issues.length?issues.join(' · '):'Meets modeled constraints',issues.length?'warn':'')+'<h3>'+escapeHTML(o.name)+'</h3>'+note(o.why)+
      fundingMeter(s,o.changes.goal??proposal.goal)+
      '<dl class="scenario-kpis"><div><dt>Projected pledges</dt><dd>'+money(s.pledged)+'</dd></div><div><dt>Cash gap</dt><dd>'+money(s.gap)+'</dd></div><div><dt>After listed costs</dt><dd>'+money(s.contribution)+'</dd></div><div><dt>Over capacity</dt><dd>'+(s.capacityGap??'—')+'</dd></div></dl>'+
      scenarioBrief(o,proposal,s)+(o.human?tag('Human recommended · AI reviewed')+'<details><summary>View request and trade-offs</summary>'+note(o.request)+note(o.pros)+note(o.cons)+'</details>':'')+'</article>';
  }).join('')+'</div><p class="fine">Each projection uses the displayed assumptions. A missed funding goal yields zero campaign receipts. “After listed costs” appears for funded scenarios.</p>';
}
function brief(r,p){
  const gap=r.s.gap;
  const finding=gap>0?cash(gap)+' needed before payout':recommendation(r);
  const missingKeys=Object.keys(fields).filter(k=>missing(p[k])).map(fieldName);
  const reason=gap>0?'The supplier requires '+cash(p.deposit)+' upfront. The proposal lists '+cash(p.cash)+' in available cash.':
    missingKeys.length?'Evidence to request: '+missingKeys.join(', '):r.s.contribution<0?'Projected rewards leave a deficit of '+cash(-r.s.contribution)+' after listed costs.':r.s.funded===false?'Projected pledges are below the funding goal.':r.s.capacityGap>0?'Expected orders exceed supplier capacity.':'Inspect the assumptions and evidence before recording a decision.';
  return (p.idea?panel(escapeHTML(p.title),note(p.idea)+(p.tested>0&&p.committed!=null?note('Demand test: '+p.committed+' reservations from '+p.tested+' prospects.'):'')):'')+'<section class="brief"><div><span class="brief-label">REVIEW FINDING</span><h2>'+escapeHTML(finding)+'</h2><p>'+escapeHTML(reason)+'</p>'+(r.missingEvidence.length?note('Evidence to verify: '+r.missingEvidence.map(fieldName).join(', ')): '')+actions('tab','Inspect proposal evidence','data-tab="Proposal"')+actions('tab','Compare responses','data-tab="Scenarios"')+'</div><div class="forecast"><span>Historical funding forecast</span><strong>'+percent(r.f?.p)+'</strong><small>'+escapeHTML(r.f?.method||history?.winner||'Model unavailable')+' </small>'+actions('nav','Check model performance','data-page="history"')+'</div></section>';
}
const outcomes=[
  ['Request changes','Send a plan to revise'],
  ['Hold for evidence','Ask for missing proof'],
  ['Accept','Approve this version'],
  ['Reject','Close this proposal']
];
let desk=null;
function unresolved(s){
  return [
    s.funded===false?'Pledges fall short of the goal':null,
    s.gap>0?money(s.gap)+' needed before payout':null,
    s.contribution<0?money(-s.contribution)+' loss after listed costs':null,
    s.capacityGap>0?s.capacityGap+' orders exceed capacity':null,
    s.unit!==null&&s.unit<=0?'No positive margin per reward':null,
    [s.funded,s.gap,s.unit,s.capacityGap].some(v=>v===null)||(s.funded&&s.contribution===null)?'Financial inputs incomplete':null
  ].filter(Boolean);
}
function reviewDraft(r){
  const key=state.caseId+'/'+state.revision;
  if(desk?.key===key&&state.options[desk.index])return desk;
  const counts=state.options.map(o=>unresolved(scenario(state.proposal,o.changes)).length);
  const index=counts.indexOf(Math.min(...counts));
  const outcome=unresolved(r.s).length?'Request changes':recommendation(r)==='Ready for employee review'?'Accept':'Hold for evidence';
  desk={key,suggested:index,index:Math.max(0,index),outcome,backup:'',messages:{},override:''};
  return desk;
}
function planVisual(option){
  const p=state.proposal,s=scenario(p,option.changes),base=scenario(p);
  const values=[['Projected pledges',s.pledged,base.pledged],['Cash gap',s.gap,base.gap],['After listed costs',s.contribution,base.contribution]];
  const levels=[['Backers expected',s.backers],['To fund',s.needed],['To break even',s.breakEven],['Delivery capacity',option.changes.capacity??p.capacity]];
  const maximum=Math.max(1,...levels.map(([,n])=>n||0));
  const blockers=unresolved(s);
  return '<section class="plan-instrument"><small>LAUNCH PROJECTION</small><h2>'+escapeHTML(option.name)+'</h2><p>'+escapeHTML(option.why)+'</p><dl class="plan-values">'+values.map(([label,n,old])=>'<div><dt>'+label+'</dt><dd>'+money(n)+'</dd><small>Submitted '+money(old)+'</small></div>').join('')+'</dl>'+
    '<div class="backer-scale" aria-label="Backer thresholds on a common scale">'+levels.map(([label,n])=>'<div><span>'+label+'</span><i aria-hidden="true"><b style="width:'+((n||0)/maximum*100)+'%"></b></i><strong>'+(n??'—')+'</strong></div>').join('')+'</div>'+
    '<p class="plan-verdict">'+escapeHTML(blockers.join(' · ')||'Funding, cash, margin and capacity checks pass at these assumptions.')+'</p></section>';
}
function modelEvidence(){
  const {train,test}=recentModel.metrics;
  return train.n.toLocaleString()+' distinct US campaigns trained the ranking model. Probabilities were calibrated on early 2026 launches ('+percent(recentModel.calibrationPrevalence)+' successful). On the later test set ('+test.n+' campaigns, '+test.start+' to '+test.end+'), the model ranked outcomes with ROC AUC '+test.auc.toFixed(3)+'. At a 50% cutoff it was correct '+percent(test.accuracy_at_50)+' of the time, compared with '+percent(test.funded/test.n)+' for the simple “every campaign succeeds” reference. Its probability error was '+test.brier.toFixed(3)+' Brier versus '+test.constant_base_rate_brier.toFixed(3)+' for a fixed calibration-period success rate. The test cohort had '+percent(test.funded/test.n)+' successes. Across this group the average estimate was '+percent(test.mean)+'. This is a classroom prototype signal, not a reliable approval decision.';
}
function calibrationChart(){
  const bins=recentModel.metrics.test.calibration_bins;
  return '<div class="calibration-chart" role="img" aria-label="Average model estimate compared with observed funding rate in six equal sized groups">'+bins.map((bin,index)=>'<div class="calibration-bin"><span>Group '+(index+1)+'</span><div class="calibration-bars"><i style="height:'+bin.predicted*100+'%"></i><b style="height:'+bin.observed*100+'%"></b></div><strong>'+percent(bin.predicted)+' / '+percent(bin.observed)+'</strong><small>'+bin.n+' campaigns</small></div>').join('')+'</div><p class="fine">Each group has about the same number of projects. Purple shows the average estimate. Orange shows the observed funding rate.</p>';
}
const comparisonMetrics=[
  ['Backers to fund','needed'],['Expected backers','backers'],['Conversion needed','requiredConversion',percent],
  ['Goal coverage','coverageRatio',percent],['Pledge surplus or shortfall','fundingBuffer',money],['Capacity utilization','capacityUse',percent],['Reward margin','marginRate',percent],['Projected pledges','pledged',money],['Estimated receipts after fees','netReceipt',money],
  ['Upfront cash shortage','gap',money],['Margin per reward','unit',money],['Backers to break even','breakEven'],
  ['Surplus after listed costs','contribution',money],['Orders beyond capacity','capacityGap']
];
function comparisonMatrix(options,p){
  const results=options.map(o=>scenario(p,o.changes));
  const rows=comparisonMetrics.filter(([,k])=>results.some(v=>v[k]!=null));
  if(!rows.length)return note('Add funding, reward, audience or cost inputs to compare plans.');
  return '<div class="table-wrap comparison"><table><thead><tr><th>Measure</th>'+options.map(o=>'<th>'+escapeHTML(o.name)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(([label,key,format])=>'<tr><th>'+label+'</th>'+results.map(r=>'<td>'+(r[key]==null?'—':format?format(r[key]):r[key].toLocaleString())+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function turnoutCurve(p,changes){
  const v={...p,...changes};
  if(missing(v.conversion)||!v.goal||!v.price||!v.leads)return '';
  const rates=[...new Set([.5,.75,1,1.25,1.5].map(f=>Math.min(100,Math.round(v.conversion*f*100)/100)))];
  const runs=rates.map(rate=>scenario(v,{conversion:rate}));
  const max=Math.max(v.goal,...runs.map(s=>s.pledged));
  return '<div class="turnout"><h3>How sensitive is this plan to turnout?</h3>'+note('Each row changes only the percentage of contacts who pledge. The vertical marker is the funding goal.')+rates.map((rate,i)=>'<div class="turnout-row"><span>'+rate+'%</span><i><b style="width:'+runs[i].pledged/max*100+'%"></b><em style="left:'+Math.min(99.5,v.goal/max*100)+'%"></em></i><strong>'+money(runs[i].pledged)+'</strong></div>').join('')+'</div>';
}
function benchResult(changes){
  return turnoutCurve(state.proposal,changes)+comparisonMatrix([state.options[0],{name:'Your calculation',changes}],state.proposal);
}
function planBench(o){
  const values={...state.proposal,...o.changes};
  return '<section class="panel bench"><small>SCENARIO CALCULATOR</small><h2>Test your own assumptions</h2>'+note('Start with '+o.name+'. Edit a figure to see its effect immediately.')+'<div class="bench-fields">'+revisionKeys.map(k=>'<label>'+fieldName(k)+(fields[k][1]==='percent'?' (%)':'')+'<input type="number" step="any" data-assumption="'+k+'" value="'+escapeHTML(values[k]??'')+'"></label>').join('')+'</div><div id="bench-result">'+benchResult(o.changes)+'</div>'+actions('save-calculation','Save as employee alternative','class="primary"')+'</section>';
}
function benchValues(){
  const changes={};
  for(const k of revisionKeys){
    const raw=q('[data-assumption="'+k+'"]').value;
    const v=numeric(k,raw);
    if(v===null&&(raw!==''||!missing(state.proposal[k])))return null;
    if(v!==null&&v!==state.proposal[k])changes[k]=v;
  }
  return changes;
}
function scenarioDesk(r){
  if(!state.options.length)return note('Run the review to calculate scenarios.');
  const d=reviewDraft(r),o=state.options[d.index];
  return '<div class="scenario-desk"><section class="plan-list"><h2>Compare plans</h2>'+state.options.map((opt,i)=>actions('pick-plan',escapeHTML(opt.name)+'<small>'+ (i===d.suggested?'Fewest unresolved financial checks':i===0?'Submitted plan':opt.human?'Employee alternative':'Modeled alternative')+'</small>','data-index="'+i+'" aria-pressed="'+(i===d.index)+'"')).join('')+'</section><div>'+planVisual(o)+
    scenarioBrief(o,state.proposal,scenario(state.proposal,o.changes))+(o.human?note(o.request)+note(o.pros)+note(o.cons):'')+
    actions('compose','Use this plan in a decision →','class="journey-cta"')+'</div></div>'+panel('Compare every plan',comparisonMatrix(state.options,state.proposal))+planBench(o);
}
function draftMessage(d,r){
  const o=state.options[d.index],s=scenario(state.proposal,o.changes);
  const selected=Object.entries(o.changes).map(([k,v])=>fieldName(k)+' '+fmt(k,v)).join(', ');
  const result=unresolved(s);
  if(d.outcome==='Reject')return '';
  if(d.outcome==='Accept')return 'Your proposal has been accepted for onboarding.';
  if(d.outcome==='Hold for evidence')return 'Please provide '+(r.missingEvidence.length?r.missingEvidence.map(fieldName).join(', ').toLowerCase():'supporting evidence for your launch assumptions')+' so we can complete your review.';
  return (selected?'Please test these revised terms: '+selected+'. ':'Please revise your submitted plan. ')+o.why+' '+(result.length?'Still to resolve: '+result.join('; ')+'. ':'These figures meet the modeled financial checks. ')+
    (o.changes.deposit!==undefined?'Send the updated supplier quote. ':'')+(o.changes.price!==undefined?'Include evidence of demand at the revised price. ':'')+'Submit the revised figures and supporting evidence for review.';
}
function decisionDesk(r){
  if(!state.ran||!state.options.length)return note('Run the review to prepare a decision.');
  const d=reviewDraft(r),o=state.options[d.index],changes=d.outcome==='Request changes';
  const signed=state.published?.revision===state.revision?state.published:null;
  if(signed&&!d.editing)return panel(savedReviewWorkspace?'Practice decision saved':'Decision shared',tag(signed.decision)+note(signed.message)+(signed.decision==='Request changes'?comparisonMatrix([{name:'Submitted',changes:{}},signed.option],signed.proposal||state.proposal)+note((savedReviewWorkspace?'Practice plan: ':'Awaiting a creator-authorized revision. Plan: ')+signed.option.name+' · Fallback: '+(signed.backup?.name||'Employee follow-up')):'')+actions('amend','Amend decision','class="secondary"')+actions('nav','Campaign board','data-page="board" class="secondary"'));
  const message=d.messages[d.outcome+'/'+d.index]??draftMessage(d,r);
  return '<div class="decision-desk"><div class="decision-controls"><h2>Choose an outcome</h2>'+outcomes.map(([name,help])=>actions('set-outcome',name+'<small>'+help+'</small>','data-outcome="'+name+'" aria-pressed="'+(d.outcome===name)+'"')).join('')+
    '</div><section class="dispatch"><small>CREATOR MESSAGE · VERSION '+state.revision+'</small><h2>'+escapeHTML(d.outcome)+'</h2>'+
    (changes?'<div class="dispatch-plan"><strong>'+escapeHTML(o.name)+'</strong>'+actions('tab','Compare plans','class="secondary" data-tab="Scenarios"')+'</div>':'')+
    panel('Decision evidence',note('Submitted plan · '+(unresolved(r.s).join(' · ')||'Financial checks pass under the submitted assumptions.'))+(changes?comparisonMatrix([state.options[0],...(d.index?[o]:[])],state.proposal)+note(o.why):'')+(r.missingEvidence.length?note('Evidence requested: '+r.missingEvidence.map(fieldName).join(', ')):'')+(changes?note('The creator reviews these terms and authorizes their revision. The submitted figures stay in effect until then.') :''))+
    '<label for="decision-note">What the creator will receive</label><textarea id="decision-note" rows="5" placeholder="Explain your decision and the specific finding behind it.">'+escapeHTML(message)+'</textarea>'+
    (d.outcome==='Accept'&&supportScreen(state.proposal).eligible?'<label><input id="required-support" type="checkbox"> Require enrollment before acceptance takes effect</label>':'')+
    (changes?'<label for="backup">If the creator cannot make this change</label><select id="backup"><option value="">Return to employee for follow-up</option>'+state.options.map((opt,i)=>i===d.index?'':'<option value="'+i+'" '+(d.backup===String(i)?'selected':'')+'>'+escapeHTML(opt.name)+'</option>').join('')+'</select>':'')+
    (d.outcome==='Accept'&&recommendation(r)!=='Ready for employee review'?'<label for="override-reason">Internal reason for accepting open findings</label><input id="override-reason" value="'+escapeHTML(d.override)+'">':'')+
    actions('publish',savedReviewWorkspace?'Save practice decision ↗':'Share decision with creator ↗','class="journey-cta"')+'</section></div>';
}
function employee() {
  const r=review(state.proposal,history);const p=state.proposal;
  const tabs=['Proposal','Analysis','Scenarios','Recommendation'];
  let content='';
  if(currentTab==='Proposal') content=panel('Proposal evidence',note(state.source)+proposalEvidence()+structuredEvidence(p));
  if(currentTab==='Analysis') content=state.ran?brief(r,p)+'<div class="review-grid">'+panel('Weighted review',metricTable(r)+
      '<details class="rubric-edit"><summary>Edit rubric weights</summary><div class="form-row">'+weights.map(([name,weight],i)=>'<label>'+name+' (%)<input class="weight-input" type="number" min="1" max="95" value="'+weight+'"></label>').join('')+'</div>'+actions('weights','Save weights','class="secondary"')+'</details>')+
    '<section class="panel highlight"><h2>Cash before payout</h2><div class="big">'+money(r.s.gap)+'</div><p class="muted">Estimated funding gap before campaign payout</p><dl><div><dt>Cash available</dt><dd>'+money(p.cash)+'</dd></div><div><dt>Supplier deposit</dt><dd>'+money(p.deposit)+'</dd></div><div><dt>Weighted score</dt><dd>'+(r.aggregate==null?'—':r.aggregate+' / 100')+'</dd></div></dl></section></div>'+
    panel('Submitted launch economics',comparisonMatrix([state.options[0]||{name:'Submitted',changes:{}}],p))+structuredEvidence(p)+panel('Forecast evidence',note(modelEvidence())+actions('nav','Explore the test cohort <span aria-hidden="true">↗</span>','data-page="history" class="cohort-link"')) :
    '<section class="panel empty"><h2>Run the proposal review</h2><p class="muted">Review funding likelihood, cash, reward economics, demand, market evidence, and capacity.</p></section>';
  if(currentTab==='Scenarios') content=scenarioDesk(r);
  if(currentTab==='Recommendation'){
    const eligible=supportScreen(p).eligible;
    const intake=eligible&&state.log.some(e=>e.caseId===state.caseId&&e.action==='Creator requested intelligence');
    content=supportPolicyPanel(p,true)+(intake?note('The creator requested advisor support.'):'')+decisionDesk(r);
    if(state.enrolled&&canEnroll())content+=intelligencePanel(state.caseId,state,true);
  }
  return header('Campaign review','Evaluate campaign viability, funding scenarios, and evidence.',actions('run',runProgress!==null?'Review running…':'Run proposal review','class="primary" '+(runProgress!==null?'disabled':'')))+
    (savedReviewWorkspace?'<div class="casebar">'+tag('Demo proposal')+' <strong>'+escapeHTML(p.title)+'</strong>'+actions('nav','Back to campaign board','class="secondary" data-page="board"')+'</div>':'<div class="casebar"><label for="case-select">Campaign</label><select id="case-select"><option value="">'+escapeHTML(p.title||'Untitled proposal')+'</option>'+templates.map((t,i)=>'<option value="'+i+'">Load '+escapeHTML(t.title)+'</option>').join('')+'</select>'+
    tag('Version '+state.revision)+' '+tag(state.status,'lime')+'</div>')+'<nav class="step-nav" aria-label="Review sections">'+tabs.map((t,i)=>actions('tab','<span>'+(i+1)+'</span>'+t,'class="'+(currentTab===t?'selected':'')+'" data-tab="'+t+'"')).join('')+'</nav>'+
    (runProgress!==null?'<div class="run-status" role="status"><progress value="'+runProgress+'" max="6"></progress>'+escapeHTML(runProgress?weights[runProgress-1][0]+' checked':'Preparing proposal')+'</div>':'')+content;
}
function revisionInput(key,p){
  const kind=fields[key][1];
  return '<label>'+escapeHTML(fieldName(key))+(kind==='percent'?' (%)':'')+'<input id="new-'+key+'" type="number" min="0" step="'+(kind==='number'?'1':'.01')+'" value="'+escapeHTML(p[key]??'')+'"></label>';
}
function creatorRevision(p){
  if(!canRevise())return '';
  const decision=state.published;
  return panel('Requested changes',note(decision.option?.name||'Reviewer revision')+
    (decision.option?actions('apply-plan','Use the recommended figures','class="secondary"'):'')+
    note('Send revised figures and evidence for another review.'))+
    panel('If this option is unavailable',note('Next action · '+(decision.backup?.name||'Hold for employee follow-up'))+'<label for="blocked-reason">What prevented this change?</label><input id="blocked-reason">'+actions('unable','Record obstacle and continue','class="secondary"'))+
    panel('Try a revision','<div class="form-row">'+revisionKeys.slice(0,3).map(key=>revisionInput(key,p)).join('')+'</div><details><summary>More proposal inputs</summary><div class="form-row">'+revisionKeys.slice(3).map(key=>revisionInput(key,p)).join('')+'</div></details><div id="rev-preview"></div><label for="proof">Proof or explanation</label><textarea id="proof" rows="2" placeholder="For example, supplier quote R-15 confirms the lower deposit."></textarea>'+'<label class="permission"><input id="permission" type="checkbox"> I authorize the figures shown above and submit them for a new employee review.</label>'+actions('revision','Authorize and submit revision','class="primary"'));
}
function creator() {
  const p=state.proposal;
  if(page==='support'&&state.enrolled&&canEnroll()) {
    const s=scenario(p);
    return header('Kairos Intelligence','Your guidance, campaign progress and decisions.')+intelligencePanel(state.caseId,state,false)+
      (state.published?panel('Latest employee decision',tag(state.published.decision,'lime')+note(state.published.message)+(state.published.option?.name?note('Suggested option · '+state.published.option.name):'')+(state.published.option?.human?tag('Human recommended · AI reviewed'):'')+
        (state.published.decision==='Accept'?'<p class="outcome">'+tag('Onboarding unlocked','lime')+'</p>':'')+(Object.keys(state.published.option?.changes||{}).length&&state.published.decision==='Request changes'?actions('apply-plan','Use this option in a revision','class="primary"'):'')):'')+
      (state.published?.options?.length>0?panel('Scenarios reviewed by Kickstarter',compareCards(state.published.options,state.published.proposal||state.proposal)):'')+
      panel('Campaign support plan','<ol class="essentials"><li>'+escapeHTML(s.breakEven===null?'Confirm the variable costs and fees before setting the budget.':'Budget for at least '+s.breakEven+' rewards to cover listed fixed costs at the current price.')+'</li><li>'+escapeHTML(s.gap===null?'Record available project cash and the supplier’s deposit.':s.gap>0?'Obtain a revised quote or secure '+cash(s.gap)+' before payout.':'Confirm the deposit timing in writing with the supplier.')+'</li><li>'+escapeHTML(s.requiredConversion===null?'Identify one reachable audience and measure its interest before launch.':'Send a sample of your list to a prelaunch page and measure sign-ups. Recheck whether '+pct(s.requiredConversion)+' pledge conversion from your full list is plausible.')+'</li></ol>')+creatorRevision(p);
  }
  if(page==='proposal'||page==='support'){
    if(!state.caseId)return header('Submission status','No proposal has been submitted.')+
      actions('nav','Open new proposal','data-page="intake" class="primary"');
    const decision=state.published?.revision===state.revision?state.published:null;
    const eligible=supportScreen(p).eligible;
    const submitted=state.log.some(e=>e.caseId===state.caseId&&e.action==='Proposal submitted');
    const requested=state.log.some(e=>e.caseId===state.caseId&&e.action==='Creator requested intelligence');
    const latest=updatesFor(state.caseId)[0]?.details;
    const progress=isLive(state.caseId)?panel('Campaign progress',latest&&p.goal?fundingMeter(latest,p.goal)+note('Day '+latest.day+' · '+latest.backers+' backers. '+latest.note):note('Your launch is confirmed. Progress appears here when a checkpoint is recorded.')):'';
    return header('Submission status',escapeHTML(p.title||'Current proposal'))+panel(state.status,
      note(decision?decision.message:'The employee can open this case in Campaign review.')+
      (eligible&&decision?.supportRequired?note('Enrollment is required before this acceptance takes effect.'):'')+
      (eligible&&!decision&&submitted?(requested?note('Advisor request sent.'):actions('request-intelligence','Request Kairos Intelligence')):'')+
      (decision?.decision==='Hold for evidence'?'<label for="hold-proof">Your response to the reviewer</label><textarea id="hold-proof" maxlength="2000" rows="3"></textarea>'+actions('send-proof','Send evidence for review','class="primary"'):'')+
      (canEnroll()?'<div class="support-actions">'+(state.enrolled?actions('enter','Open Kairos Intelligence ↗','class="primary"'):actions('enroll','Accept invitation &amp; enroll','class="primary"'))+actions('decline','Decline support','class="secondary"')+'</div>':''))+
      supportPolicyPanel(p)+progress+(!eligible?creatorRevision(p):'')+(p.goal?preflight(p):'');
  }
  return proposalJourney();
}
function analytics() {
  if(!history) return header('Historical data',historyError||'Loading the held-out campaign records…');
  const cases=recentModel.cases.filter(c=>c.title.toLowerCase().includes(filter.toLowerCase())||c.category.toLowerCase().includes(filter.toLowerCase()));
  const h=cases[selected];
  return header('Historical data','Explore the 2026 deployment evaluation and the separate 2017 research benchmark.')+
    panel('2017 research benchmark', '<details class="metric-file"><summary>Inspect historical research and source files</summary>'+
      '<section><h4>Expanded random forest · 0.739 ROC AUC</h4><p>The historical experiment trained on 197,981 campaigns. Its 2017 test AUC had a 95% bootstrap interval of 0.733–0.745. The deployment model below uses gradient boosting and a newer test cohort.</p></section>'+
      '<section><h4>Funding concentration and forecast error</h4><p>The top 1% of funded campaigns accounted for 38% of funded dollars. The 2017 funded-dollar model came in 21% below actual totals. The recent-history benchmark was closer.</p></section>'+
      '<section><h4>Research outputs</h4><p>The source includes segment rates, category errors, uncertainty intervals, pilot sizing and the data preparation and SQLite scripts.</p><a href="https://github.com/masayilenqobani/campaign-ledger/commit/2727287893dc405d4717f53369d2ad7aaadb8cd3" target="_blank" rel="noopener noreferrer">Open the research source ↗</a></section></details>')+
    '<div class="review-grid">'+panel('Historical reveal','<label for="history-filter">Find a campaign or category</label><input id="history-filter" value="'+escapeHTML(filter)+'"><label for="historical-case">Case</label><select id="historical-case">'+cases.map((c,i)=>'<option value="'+i+'" '+(i===selected?'selected':'')+'>'+escapeHTML(c.title)+'</option>').join('')+'</select>'+
      (h?'<p>'+tag(h.category)+' '+tag(h.launch)+'</p><div class="reveal-kpis"><div><span>Funding goal</span><strong>'+money(h.goal)+'</strong></div><div><span>Model forecast</span><strong>'+percent(h.probability)+'</strong></div></div>'+
      (revealed?'<p class="outcome">'+tag(h.funded?'Actually funded':'Actually fell short','lime')+' '+('The forecast gave this campaign a '+percent(h.probability)+' chance of funding. '+(h.probability>=.5?'It leaned toward reaching the goal. ':'It leaned toward falling short. ')+(h.funded?'Backers ultimately funded it.':'It ultimately fell short.'))+'</p>':actions('reveal','Reveal actual outcome','class="primary"')):note('No matching cases in the demo set.')))+
      panel('Latest out-of-time test · '+recentModel.metrics.test.n+' campaigns','<div class="metric-tiles"><div><small>Ranking · ROC AUC</small><strong>'+recentModel.metrics.test.auc.toFixed(3)+'</strong></div><div><small>Correct at 50% cutoff</small><strong>'+percent(recentModel.metrics.test.accuracy_at_50)+'</strong></div><div><small>All-success reference</small><strong>'+percent(recentModel.metrics.test.funded/recentModel.metrics.test.n)+'</strong></div><div><small>Probability error · Brier</small><strong>'+recentModel.metrics.test.brier.toFixed(3)+'</strong></div><div><small>Fixed-rate reference</small><strong>'+recentModel.metrics.test.constant_base_rate_brier.toFixed(3)+'</strong></div></div>'+note('ROC AUC measures ranking, not accuracy. The 50% cutoff test was less accurate than simply predicting every campaign would fund. Lower Brier error means closer probability estimates. The fixed reference uses the earlier calibration period. These probabilities are not dependable enough to approve or reject a proposal.')+calibrationChart()+note(modelEvidence()))+'</div>'+
      panel('Evaluation timeline','<div class="table-wrap"><table><tr><th>Use</th><th>Launch dates</th><th>Campaigns</th><th>Actually funded</th></tr>'+Object.entries(recentModel.metrics).map(([k,m])=>'<tr><th>'+({train:'Learn patterns',calibration:'Adjust probabilities',selection:'Later validation',test:'Final test'})[k]+'</th><td>'+m.start+' – '+m.end+'</td><td>'+m.n.toLocaleString()+'</td><td>'+percent(m.funded/m.n)+'</td></tr>').join('')+'</table></div>'+note('One row per project. Only resolved US-dollar US projects with a duration of 1–60 days enter the evaluation. Pledged amounts and final backer counts are excluded from prediction.'));
}
function audit() {
  const events=role==='employee'?state.log:state.log.filter(e=>e.caseId===state.caseId&&(e.actor===people.creator||e.action==='Employee decision shared'));
  return header('Activity log','Inspect proposal versions, model runs, and decisions.',actions('export','Export activity log','class="secondary"'))+
    panel('Recorded events',events.length?'<div class="timeline">'+events.map(e=>'<details><summary><strong>'+escapeHTML(e.action)+'</strong><span>'+escapeHTML(e.actor)+' · v'+e.revision+' · '+escapeHTML(new Date(e.time).toLocaleString())+'</span></summary><pre>'+escapeHTML(JSON.stringify(e.details,null,2))+'</pre></details>').join('')+'</div>':note('Events appear when a proposal, review, or decision is recorded.'));
}
function render() {
  if(savedReviewWorkspace&&['board','live-list'].includes(page)){
    state=savedReviewWorkspace;
    savedReviewWorkspace=null;
    weights.forEach((row,i)=>row[1]=state.weights?.[i]??defaultWeights[i]);
    desk=null;
  }
  q('#app').innerHTML=!role?roles():shell(page==='log'?audit():page==='history'?analytics():page==='intake'?creator():role==='employee'?(['board','live-list'].includes(page)?campaignBoard():page==='replay'?replayCampaign():page==='live'?liveCampaign():employee()):creator());
  if(role==='creator'&&page==='support') previewRevision();
}
function archiveActive(){
  if(!state.caseId)return;
  const {archive,log,weights,...record}=state;
  state.archive={...(archive||{}),[state.caseId]:JSON.parse(JSON.stringify(record))};
}
function updateProposal(text,parsed,source) {
  archiveActive();
  state.caseId=crypto.randomUUID();state.revision=0;state.enrolled=false;state.published=null;state.onHold=false;state.text=text;state.proposal=parsed.values;state.evidence=parsed.evidence;state.source=source;
  state.conflicts=parsed.conflicts||[];state.revision++;state.ran=false;
  state.options=[];state.status='Ready for review';pending=null;
  log('Proposal submitted',{source,fields:Object.keys(parsed.values).length,conflicts:state.conflicts,proposal:parsed.values,evidence:parsed.evidence});
}
async function call(path,body,type) {
  const saving=path==='/api/workspace' || path==='/api/intelligence';
  const headers={'Content-Type':type};
  if(saving){
    if(workspaceBlocked)throw Error('Load the saved workspace to continue.');
    headers['If-Match']='"'+workspaceVersion+'"';
  }
  const res=await fetch(path,{method:'POST',body,headers});
  const result=await res.json();
  if(result.code==='workspace_changed'){
    workspaceBlocked=true;
    q('#save-conflict').hidden=false;
    q('#app').inert=true;
    q('#reload-workspace').focus();
  }
  if(!res.ok)throw Error(result.error);
  if(saving)workspaceVersion=result.version;
  return result;
}
async function localModel(prompt) {
  try {return (await call('/api/interpret',JSON.stringify({prompt}),'application/json')).result;}
  catch{return null;}
}
function getRevision() {
  return Object.fromEntries(revisionKeys.flatMap(key=>{
    const raw=q('#new-'+key)?.value;
    const value=numeric(key,raw);
    return value===null?[]:[[key,value]];
  }));
}
function previewRevision() {
  if(q('#rev-preview')) {
    const r=scenario(state.proposal,getRevision());
    q('#rev-preview').innerHTML='<div class="mini-kpis"><span>Funding '+money(r.pledged)+'</span><span>Cash gap '+money(r.gap)+'</span><span>After listed costs '+money(r.contribution)+'</span></div>';
  }
}
document.addEventListener('change',async (event)=>{
  const el=event.target;
  if(el.id==='backup'&&desk)desk.backup=el.value;
  if(role==='employee'&&el.id==='case-select'&&el.value!==''){
    const proposal=templates[Number(el.value)]; const text=sampleText(proposal);
    if(runProgress!==null){toast('Finish the current review first.');return;}
    updateProposal(text,{...parseProposal(text),values:{...proposal}},'Synthetic case · '+proposal.title);state.published=null;state.chosen=null;save();currentTab='Analysis';render();
  }
  if(el.id==='historical-case'){selected=Number(el.value);revealed=false;render();}
  if(el.id==='history-filter'){filter=el.value;selected=0;revealed=false;render();}

});
document.addEventListener('input',e=>{if(e.target.dataset?.assumption){const changes=benchValues();q('#bench-result').innerHTML=changes?benchResult(changes):note('Check the edited values to recalculate.');return;}if(desk&&e.target.id==='decision-note')desk.messages[desk.outcome+'/'+desk.index]=e.target.value;if(desk&&e.target.id==='override-reason')desk.override=e.target.value;if(e.target.id==='demand-rate'){q('#demand-chart').innerHTML=demandChart(page==='proposal'?state.proposal:draftValues(),Number(e.target.value));return;}if(e.target.dataset?.tierCell!==undefined)syncTiers();if(e.target.dataset?.answer){answers[e.target.dataset.answer]=e.target.value;rememberDraft();}if(e.target.id.startsWith('new-'))previewRevision();});
document.addEventListener('click',async (event)=>{
  const b=event.target.closest('button[data-action]');
  if(!b)return;
  if(b.id==='reload-workspace'){location.reload();return;}
  let a=b.dataset.action;
  if(!role && ['directory','live-directory','close-directory'].includes(a)){
    choosingDesk=a==='close-directory'?'':a==='live-directory'?'live-role':'role';
    render();
    q(choosingDesk?'.person-card':'.launch-card')?.focus();
    return;
  }
  if(!role && a==='choose-specialist' && choosingDesk){
    specialist=specialists.find(person=>person.key===b.dataset.key)||specialists[0];
    if(typeof sessionStorage!=='undefined')sessionStorage.setItem('ledger-specialist',specialist.key);
    a=choosingDesk;
    choosingDesk='';
  }
  if(role==='creator'&&page==='intake'&&(a==='add-tier'||a==='remove-tier')){
    const editor=q('#tier-editor');
    if(a==='add-tier')editor.insertAdjacentHTML('beforeend',tierRow(''));
    else if(editor.children.length>1)b.closest('fieldset').remove();
    syncTiers();return;
  }
  if(runProgress!==null||working){toast('Let the current operation finish.');return;}
  if(!role&&['role','creator-role','live-role'].includes(a)){
    working=true;
    const requestedRole=a==='creator-role'?'creator':'employee';
    try{
      const session=await call('/api/login',JSON.stringify({role:requestedRole}),'application/json');
      await enterSession(session,a==='live-role'?'live-list':'board');
    }
    catch(error){toast(error.message);}
    finally{working=false;}
    return;
  }
  if(a==='switch'){
    working=true;
    try{
      await writes;
      await call('/api/logout','{}','application/json');
      const unsaved=writeFailed;
      clearSession();
      sessionChannel?.postMessage('signed-out');
      if(unsaved)toast('A workspace change could not be saved.');
    }catch(error){toast(error.message);}
    finally{working=false;}
    return;
  }
  const employeeActions=['demo-review','refresh-board','launch-case','open-live','open-review','restore','tab','run','weights','save-calculation','suggestion','compare','add-option','publish','reveal'];
  const creatorActions=['submit-reviewed','edit-chapter','previous-step','enter','enroll','decline','unable','apply-plan','revision','choose-plan'];
  if(!role||(employeeActions.includes(a)&&role!=='employee')||(creatorActions.includes(a)&&role!=='creator'))return;
  if(a==='reset-demo'&&role==='creator'){
    if(!window.confirm('Start a fresh GridSignal rehearsal? This clears shared GridSignal demo attempts and replaces the draft in this tab with the prefilled sample.'))return;
    working=true;
    b.disabled=true;
    try{
      await writes;
      const session=await call('/api/workspace',JSON.stringify({role,action:'Reset GridSignal demo'}),'application/json');
      resetJourney();
      await enterSession(session);
      answers=demoAnswers();
      chapter=chapters.length;
      rememberDraft();
      page='intake';
      render();
      q('.page-head h1')?.focus();
      toast('GridSignal reset. Your fresh sample is ready to submit.');
    }catch(error){toast(error.message);}
    finally{working=false;b.disabled=false;}
    return;
  }
  if(a==='demo-analysis'&&role==='creator'&&page==='intake'&&chapter===0){
    if(q('#answer-title')?.value?.trim()||q('#answer-idea')?.value?.trim()){toast('Your draft already has answers. Clear the first step to try the sample.');return;}
    answers=demoAnswers();chapter=chapters.length;rememberDraft();render();return;
  }
  if(a==='submit-reviewed'){await submitReviewed();return;}
  if(a==='edit-chapter'||a==='previous-step'){
    if(page!=='intake')return;
    chapter=a==='edit-chapter'?Number(b.dataset.index):Math.max(0,chapter-1);
    rememberDraft();render();q('#chapter-title')?.focus();return;
  }
  if(['pick-plan','compose','set-outcome','amend'].includes(a)){
    if(role!=='employee'||!state.options.length)return;
    const d=reviewDraft(review(state.proposal,history));
    if(a==='pick-plan'){d.index=Number(b.dataset.index);if(d.backup===String(d.index))d.backup='';}
    if(a==='compose'){d.outcome='Request changes';d.editing=true;currentTab='Recommendation';}
    if(a==='set-outcome')d.outcome=b.dataset.outcome;
    if(a==='amend'){
      const last=state.published;
      d.outcome=last.decision;
      d.index=Math.max(0,state.options.findIndex(o=>o.name===last.option.name));
      const backupIndex=state.options.findIndex(o=>o.name===last.backup?.name);
      d.backup=backupIndex<0?'':String(backupIndex);
      d.messages[d.outcome+'/'+d.index]=last.message;
      d.editing=true;
    }
    render();return;
  }
  if(role==='employee'&&(a==='replay-live'||a==='replay-next')){
    if(a==='replay-live'){
      replayIndex=Number(b.dataset.example)||0;
      if(!templates[replayIndex])replayIndex=0;
      replayStep=0;
    }
    else replayStep=Math.min(replayStep+1,2);
    page='replay';render();return;
  }
  if(a==='demo-review'&&page==='board'){
    const proposal=templates[Number(b.dataset.id)];
    if(!proposal)return;
    const text=sampleText(proposal);
    savedReviewWorkspace=state;
    state={...initial,caseId:'practice-'+b.dataset.id,text,proposal,source:'Synthetic demo · '+proposal.title,
      evidence:parseProposal(text).evidence,ran:true,options:optionsFor(proposal),log:[],status:'Reviewed'};
    page='review';pending=null;desk=null;currentTab='Analysis';render();return;
  }
  if(a==='refresh-board'){await refreshBoard(true);return;}
  if(a==='launch-case'||a==='open-live'){
    const id=b.dataset.id,record=allCases()[id];if(!record)return;
    if(a==='launch-case'&&record.status==='Accepted'&&!isLive(id))logForCase(id,'Campaign launch confirmed',{});
    if(isLive(id)){liveId=id;page='live';render();}return;
  }
  if(a==='restore'||a==='open-review'){
    const id=b.dataset.id,record=allCases()[id];if(!record)return;
    if(id!==state.caseId){
      archiveActive();delete state.archive[id];
      state={...initial,...record,archive:state.archive,log:state.log,weights:state.weights};
    }
    page='review';pending=null;currentTab='Analysis';
    if(!state.ran&&history){
      state.options=optionsFor(state.proposal);state.ran=true;state.status=state.status==='Ready for review'?'Reviewed':state.status;
      log('Proposal review completed',{forecast:forecast(state.proposal,history)?.p,recommendation:recommendation(review(state.proposal,history)),options:state.options});
    }
    render();return;
  }
  if(a==='request-intelligence'&&role==='creator'&&supportScreen(state.proposal).eligible&&!state.published){log('Creator requested intelligence');await writes;render();return;}
  if(a==='decline'&&!canEnroll())return;
  if(a==='decline'&&state.published?.decision==='Accept'&&!state.published.supportRequired){state.enrolled=false;state.status='Accepted';log('Creator declined support');page='proposal';render();return;}
  if(a==='decline'){role='creator';state.onHold=true;state.enrolled=false;state.status='Support declined · employee follow-up';log('Creator declined support');page='proposal';render();return;}
  if(a==='enter'||a==='enroll'){
    if(!canEnroll()||(a==='enter'&&!state.enrolled))return;
    if(a==='enter'){page='support';render();return;}
    const was=JSON.stringify(state);state.enrolled=true;if(state.published.supportRequired)state.status='Accepted';
    writeFailed=false;log('Creator enrolled');await writes;
    if(writeFailed){state=JSON.parse(was);render();return;}
    page='support';render();return;
  }
  if(a==='suggestion'){q('#human').value=b.dataset.question;q('#human').focus();return;}
  if(a==='unable'&&canRevise()){
    const reason=q('#blocked-reason').value.trim();if(!reason){toast('Record why this option is unavailable.');return;}
    const plan=state.published;log('Scenario unavailable',{name:plan.option.name,reason});
    if(plan.backup){plan.option=plan.backup;plan.backup=null;plan.message='Fallback activated. Verify its assumptions before submitting a revision.';log('Fallback activated',{option:plan.option});}
    else{state.status='Held for employee follow-up';state.onHold=true;state.enrolled=false;log('Options exhausted · returned to employee review',{reason});page='proposal';}
    render();return;
  }
  if(runProgress!==null||working){toast('Let the current operation finish.');return;}
  if(a==='nav'){
    const next=b.dataset.page;
    const allowed=role==='employee'?['board','live-list','history','log']:['proposal','intake','log',...(state.enrolled&&canEnroll()?['support']:[])];
    if(allowed.includes(next)){page=next;render();}
    return;
  }
  if(a==='tab'){currentTab=b.dataset.tab;render();return;}
  if(a==='run'){
    b.disabled=true;currentTab='Analysis';runProgress=0;render();
    for(let step=1;step<=6;step++){
      await new Promise(resolve=>setTimeout(resolve,230));
      runProgress=step;render();
    }
    const r=review(state.proposal,history);
    state.options=[...optionsFor(state.proposal),...state.options.filter(option=>option.human)];state.ran=true;if(!state.published||state.published.revision!==state.revision)state.status='Reviewed';
    log('Proposal review completed',{recommendation:recommendation(r),forecast:r.f?.p??null,
      rubric:weights.map(([name,weight],i)=>({name,weight,score:r.points[i],evidence:r.details[i]})),options:state.options});
    runProgress=null;render();toast('Review ready');return;
  }
  if(a==='weights'){
    const values=Array.from(document.querySelectorAll('.weight-input'),el=>Number(el.value));
    if(values.some(w=>!Number.isInteger(w)||w<1)||values.reduce((sum,w)=>sum+w,0)!==100){toast('Enter positive whole percentages that total 100%.');return;}
    state.weights=values;weights.forEach((row,i)=>row[1]=values[i]);
    log('Review rubric weights updated',{weights});render();toast('Review weights updated');return;
  }
  if(a==='save-calculation'){
    const changes=benchValues();
    if(!changes||!Object.keys(changes).length){toast('Enter a valid change from the submitted figures.');return;}
    const same=state.options.findIndex(o=>revisionKeys.every(k=>o.changes[k]===changes[k]));
    if(same>=0){toast('This calculation already appears in Compare plans.');return;}
    const d=reviewDraft(review(state.proposal,history));
    const option={name:'Employee alternative '+(1+state.options.filter(o=>o.human).length),human:true,changes,
      why:Object.entries(changes).map(([k,v])=>fieldName(k)+' → '+fmt(k,v)).join(' · '),request:'Employee-entered assumptions',
      pros:'Calculated against the submitted figures.',cons:unresolved(scenario(state.proposal,changes)).join(' · ')||'Verify the changed assumptions with the creator.'};
    state.options.push(option);d.index=state.options.length-1;log('Human recommendation added',option);render();toast('Alternative saved');return;
  }
  if(a==='publish'){
    const draft=reviewDraft(review(state.proposal,history));
    const decision=draft.outcome;
    if(!q('#decision-note').value.trim()){toast('Add the reason for this decision.');return;}
    if(decision==='Accept' && recommendation(review(state.proposal,history))!=='Ready for employee review'){
      const reason=q('#override-reason').value.trim();
      if(!reason){toast('Record why accepting the open findings is appropriate.');q('#override-reason').focus();return;}
      log('Employee acceptance override',{reason});
    }
    const backup=decision==='Request changes'?q('#backup').value:'',primary=String(draft.index);
    if(decision==='Request changes'&&backup===primary){toast('Choose a distinct fallback or hold for follow-up.');return;}
    state.onHold=decision==='Hold for evidence';
    state.enrolled=false;state.published={reviewerKey:specialist.key,supportRequired:supportScreen(state.proposal).eligible&&decision==='Accept'&&!!q('#required-support')?.checked,decisionId:crypto.randomUUID(),backup:decision==='Request changes'&&backup!==''?state.options[Number(backup)]:null,revision:state.revision,decision,message:q('#decision-note').value,option:state.options[decision==='Request changes'?draft.index:0],options:state.options,proposal:state.proposal};
    state.status=decision==='Request changes'?'Changes requested':decision==='Accept'?(state.published.supportRequired?'Awaiting required enrollment':'Accepted'):decision==='Reject'?'Rejected':'Held for employee follow-up';
    draft.editing=false;log(savedReviewWorkspace?'Practice decision saved':'Employee decision shared',state.published);render();toast(savedReviewWorkspace?'Practice decision saved':'Creator can now see the decision');return;
  }
  if(a==='send-proof'&&role==='creator'){
    const proof=q('#hold-proof').value.trim();
    if(!proof){toast('Add the evidence the reviewer requested.');return;}
    working=true;
    try{
      await writes;
      const event={time:new Date().toISOString(),details:{proof,decisionId:state.published.decisionId}};
      await call('/api/workspace',JSON.stringify({role,action:'Evidence supplied',state:{caseId:state.caseId},event}),'application/json');
      await enterSession(await (await fetch('/api/session')).json());
      toast('Evidence received for review.');
    }catch(error){toast(error.message);}finally{working=false;}
    return;
  }
  if(a==='apply-plan'&&canRevise()){
    const option=state.published?.option;
    if(option)for(const [k,v] of Object.entries(option.changes)){const input=q('#new-'+k);if(input)input.value=v;}
    const extra=q('#new-fee')?.closest('details');if(extra)extra.open=true;previewRevision();q('#rev-preview').scrollIntoView({block:'center'});return;
  }
  if(a==='choose-plan'){state.chosen=Number(b.dataset.price);log('Creator chose support tier',{price:state.chosen});render();toast('Plan choice saved');return;}
  if(a==='revision'&&canRevise()){
    if(!q('#permission').checked){toast('Confirm the revised figures before submitting.');return;}
    const proof=q('#proof').value.trim();
    if(!proof){toast('Enter supporting proof or an explanation first.');q('#proof').focus();return;}
    for(const k of revisionKeys){if(q('#new-'+k).value!==''&&numeric(k,q('#new-'+k).value)===null){toast('Check '+fieldName(k).toLowerCase()+'.');return;}}
    await writes;const previous=JSON.stringify(state);writeFailed=false;working=true;
    const changes=getRevision();const values={...state.proposal,...changes};values.fundingEstimate=forecast(values);
    const evidence={...state.evidence};for(const k of Object.keys(changes)){if(changes[k]!==state.proposal[k])evidence[k]='Creator revision · '+proof;}
    state.revision++;state.proposal=values;state.evidence=evidence;state.text=state.text+'\n\nRevision '+state.revision+'\n'+Object.entries(changes).map(([k,v])=>fieldName(k)+': '+v).join('\n')+'\nProof: '+proof;
    state.conflicts=state.conflicts.filter(k=>!(k in changes));state.options=[];state.ran=false;state.status='Revision submitted';state.enrolled=false;
    role='creator';log('Creator revision submitted',{proof,changes,proposal:values,authorized:true,decisionId:state.published?.decisionId,option:state.published?.option.name});await writes;working=false;
    if(writeFailed){state=JSON.parse(previous);try{await enterSession(await (await fetch('/api/session')).json());}catch{}toast('Revision could not be saved. Review the latest decision before retrying.');return;}
    page='proposal';render();toast('Revision is ready for a second review');return;
  }
  if(a==='reveal'){revealed=true;log('Historical outcome revealed',{title:recentModel.cases.filter(c=>c.title.toLowerCase().includes(filter.toLowerCase())||c.category.toLowerCase().includes(filter.toLowerCase()))[selected]?.title});render();return;}
  if(a==='export'){
    const events=role==='employee'?state.log:state.log.filter(e=>e.caseId===state.caseId&&(e.actor===people.creator||e.action==='Employee decision shared'));
    const url=URL.createObjectURL(new Blob([JSON.stringify(events,null,2)],{type:'application/json'}));
    const link=document.createElement('a');link.href=url;link.download='campaign-activity.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
});
render();

fetch('/api/session').then(response=>response.json()).then(session=>{
  if(session.role&&!role&&!working)enterSession(session);
}).catch(()=>toast('Start Kairos with Launch.command.'));
