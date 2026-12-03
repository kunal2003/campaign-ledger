const fields = {
  title:['Campaign name','text'], category:['Category','text'], goal:['Funding goal','money'],
  price:['Reward price','money'], cost:['Variable cost per reward','money'],
  fixed:['Fixed project costs','money'], cash:['Cash available','money'],
  deposit:['Supplier deposit before payout','money'], leads:['Reachable leads','number'],
  conversion:['Expected conversion','percent'], capacity:['Supplier capacity','number'],
  duration:['Campaign duration','number'], month:['Launch month','number'],
  fee:['Fees assumption','percent'], quote:['Supplier quote','text'], prototype:['Prototype evidence','text'],
  traction:['Traction evidence','text'], market:['Market evidence','text']
};
const relay = {
  title:'Relay One',category:'Technology',goal:30000,price:100,cost:55,fixed:12000,
  cash:5000,deposit:8000,leads:4000,conversion:8,capacity:450,duration:30,month:4,fee:9,
  quote:'Supplier quote R-14 specifies an $8,000 deposit before production.',
  prototype:'Two working prototypes demonstrated to 20 pilot users.',
  traction:'4,000 opt-in leads from an email waitlist. Pledge conversion has not been measured.',
  market:'Local-first home energy monitor for renters. Comparable retail products range from $89 to $149.'
};
const templates = [
  relay,
  {...relay,title:'Paper Trail',category:'Games',goal:18000,price:40,cost:22,fixed:6000,cash:6000,deposit:2500,leads:3000,conversion:15,capacity:650,fee:10,prototype:'Playtest prototype completed.',quote:'Printer estimate Q-22.',traction:'Waitlist conversion is an assumption.',market:'Tabletop games priced between $35 and $55.'},
  {...relay,title:'Sunday Prints',category:'Art',goal:2500,price:25,cost:8,fixed:900,cash:900,deposit:350,leads:500,conversion:20,capacity:220,quote:'Local print shop estimate.',prototype:'Artist proofs available.',traction:'500 subscribers to the studio mailing list.',market:'Existing subscribers and local art fair visitors.'}
];
const weights=[['Funding outlook',20],['Financial health',20],['Unit economics',20],['Traction',15],['Market opportunity',10],['Ability to deliver',15]];
const cash = x => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(x);
const pct = x => (x*100).toFixed(1)+'%';
const bound=(x,min=0,max=1)=>Math.max(min,Math.min(x,max));
const ratio=(a,b)=>b>0 ? a/b : 0;
const missing = x => x === undefined || x === null || x === '';
const numeric = (key,value) => {
  if (missing(value)) return null;
  const raw = String(value).trim();
  const match = raw.match(/^(-?\s*\$?\s*[\d,]+(?:\.\d+)?)\s*(?:%|(?:days|units|people|leads|backers|months?)\b)?\s*$/i);
  if (!match) return null;
  const number = Number(match[1].replace(/[^0-9.\-]/g,''));
  if (!Number.isFinite(number) || number<0 || number>1e9) return null;
  if (['fee','conversion'].includes(key) && number>100) return null;
  if (key==='month' && (!Number.isInteger(number)||number<1||number>12)) return null;
  if (['leads','capacity','duration'].includes(key) && !Number.isInteger(number)) return null;
  if (['price','goal','duration'].includes(key) && number<=0) return null;
  return number;
};
const normalize = (key, value) => fields[key][1]==='text' ? String(value??'').trim().slice(0,1200) || null : numeric(key,value);
const sampleText = values => Object.entries(fields).map(([key,[label]])=>label+': '+values[key]).join('\n');
function parseProposal(text) {
  const evidence={}, values={}, conflicts=[];
  let page = '';
  const aliases={title:['title','project name','company name'],goal:['goal','funding target'],
    cost:['variable cost','unit cost'],fixed:['fixed costs'],cash:['cash on hand','available cash'],
    deposit:['supplier deposit','production deposit'],leads:['waitlist size','leads'],
    conversion:['conversion','conversion rate'],capacity:['capacity','production capacity'],
    duration:['duration','campaign length'],month:['launch month'],fee:['fees','fee rate']};
  for (const raw of text.split(/\r?\n/)) {
    const line=raw.trim();
    if (/^\[Page \d+\]$/.test(line)) { page=line+' ';continue; }
    const sep=line.indexOf(':');
    if (sep<0) continue;
    const label=line.slice(0,sep).toLowerCase();
    const key=Object.keys(fields).find(k=>[fields[k][0].toLowerCase(),...(aliases[k]||[])].includes(label));
    if (!key) continue;
    const value=normalize(key,line.slice(sep+1));
    if (value===null) continue;
    if (key in values && values[key]!==value) {
      if (!conflicts.includes(key)) conflicts.push(key);
      evidence[key]+=' · '+page+line;
    } else {values[key]=value;evidence[key]=page+line;}
  }
  for (const key of conflicts) delete values[key];
  return {values,evidence,conflicts};
}
function forecast(p,data) {
  if (!data) return null;
  const grid=data.grid.filter(r=>r.main_category.toLowerCase()===p.category?.toLowerCase()&&r.month===p.month);
  if (!grid.length||!p.goal||!p.duration||p.goal<500||p.goal>200000||p.duration<15||p.duration>60) return null;
  const distance=r=>Math.abs(Math.log(p.goal/r.goal))+Math.abs(p.duration-r.duration)/30;
  return grid.reduce((best,row)=>distance(row)<distance(best)?row:best);
}
function scenario(p,changes={}) {
  const v={...p,...changes};
  const has=(...keys)=>keys.every(key=>!missing(v[key]));
  const needed=has('goal','price') ? Math.ceil(v.goal/v.price):null;
  const backers=has('leads','conversion') ? Math.floor(v.leads*v.conversion/100+1e-9):null;
  const pledged=backers!==null&&has('price')?backers*v.price:null;
  const funded=pledged!==null&&has('goal')?pledged>=v.goal:null;
  const unit=has('price','cost','fee')?v.price*(1-v.fee/100)-v.cost:null;
  return {needed,backers,pledged,funded,unit,
    gap:has('deposit','cash')?Math.max(0,v.deposit-v.cash):null,
    contribution:funded&&unit!==null&&has('fixed')?unit*backers-v.fixed:null,
    netReceipt:funded&&has('fee')?pledged*(1-v.fee/100):funded===false?0:null,
    breakEven:unit>0&&has('fixed')?Math.ceil(v.fixed/unit):null,
    requiredConversion:needed!==null&&v.leads>0?needed/v.leads:null,
    capacityGap:backers!==null&&has('capacity')?Math.max(0,backers-v.capacity):null};
}
function review(p,data) {
  const f=forecast(p,data); const s=scenario(p);
  const points=[
    f?.p==null?null:f.p,
    s.gap===null?null:(p.deposit===0?1:bound(p.cash/p.deposit)),
    s.unit===null||s.needed===null||s.breakEven===null&&s.unit>0?null:s.unit<=0?0:s.breakEven===0?1:bound(s.needed/s.breakEven),
    s.requiredConversion===null||missing(p.conversion)?null:bound(p.conversion/100/s.requiredConversion)*(p.traction?.trim()&&!/not been measured|assumption|unverified|untested/i.test(p.traction)?1:.6),
    p.market?.trim()? .6 : null,
    s.capacityGap===null?null:(bound(ratio(p.capacity,s.backers||1))*(p.quote&&p.prototype?1:.6))
  ];
  const details=[
    f?('2017 test-period estimate from nearest grid cell · '+cash(f.goal)+' goal, '+f.duration+' days.'):'Add a supported goal, category, month, and duration.',
    s.gap===null?'Cash and deposit figures required.':cash(s.gap)+' gap before campaign payout.',
    s.unit===null?'Price, variable cost and fees required.':cash(s.unit)+' per reward after estimated fees and variable costs.',
    s.requiredConversion===null?'Goal, price and reachable leads required.':pct(s.requiredConversion)+' of listed leads must pledge. Check how the creator estimated conversion.',
    p.market?'Market claim supplied. Validate comparable prices and audience reach.':'Add target audience and competing product evidence.',
    s.capacityGap===null?'Capacity and expected backers required.':s.capacityGap+' expected orders above stated capacity.'
  ];
  const coverage=weights.reduce((n,[,w],i)=>n+(points[i]===null?0:w),0);
  const aggregate=coverage===100?Math.round(weights.reduce((n,[,w],i)=>n+w*points[i],0)):null;
  return {f,s,points,details,coverage,aggregate};
}
function suggest(text) {
  const patterns={
    deposit:'(?:supplier |production )?deposit',cash:'(?:available )?cash(?: available)?',goal:'(?:funding )?goal',
    price:'(?:reward )?price',conversion:'(?:waitlist )?conversion(?: rate)?',cost:'(?:variable )?(?:unit )?cost(?: per reward)?',
    capacity:'(?:supplier )?capacity',leads:'(?:reachable )?leads',fixed:'fixed costs'
  };
  return Object.fromEntries(Object.entries(patterns).flatMap(([key,pattern])=>{
    const m=text.match(new RegExp('\\b'+pattern+'\\s*(?:(?:should be|would be|from\\s+\\$?[\\d,.]+%?\\s+to|to|at|of|is|=|:)\\s*)?\\$?([\\d,]+(?:\\.\\d+)?)','i'));
    const n=m?numeric(key,m[1]):null;
    return n===null?[]:[[key,n]];
  }));
}
if(typeof module!=='undefined') module.exports={parseProposal,sampleText,relay,scenario,review,forecast,suggest};
