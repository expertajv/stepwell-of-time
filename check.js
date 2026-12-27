// Run "node check.js" after editing data.js or links.js.
const fs=require('fs');const src=['data.js','links.js'].map(f=>fs.readFileSync(__dirname+'/'+f,'utf8')).join('\n');
const {EVENTS,LINKS,THEMES,CHAINS}=new Function(src+';return{EVENTS,LINKS,THEMES,CHAINS}')();
const ms=fs.readFileSync(__dirname+'/models.js','utf8');let bad=0;const say=(...a)=>{bad++;console.log(...a)};
const ix=k=>{const f=EVENTS.map((e,i)=>e[3].startsWith(k)?i:-1).filter(i=>i>=0);if(f.length!==1)say('name matches',f.length,'events:',k);return f[0]};
EVENTS.forEach((e,i)=>{if(i&&e[0]<EVENTS[i-1][0])say('out of order:',e[3]);if(!new RegExp('^'+e[6]+'\\b','m').test(ms))say('no model:',e[6])});
const seen=new Set();LINKS.forEach(l=>{const a=ix(l[0]),b=ix(l[1]);if(a>=b)say('effect before cause:',l[0],'>',l[1]);const k=a+'-'+b;if(seen.has(k))say('twice:',l[0],l[1]);seen.add(k)});
THEMES.forEach(t=>t.who.forEach(w=>ix(w[0])));
CHAINS.forEach(c=>c.path.forEach((k,i)=>{if(i&&!seen.has(ix(c.path[i-1])+'-'+ix(k)))say('no link in',c.id,':',c.path[i-1],'>',k)}));
const used=new Set();LINKS.forEach(l=>{used.add(ix(l[0]));used.add(ix(l[1]))});THEMES.forEach(t=>t.who.forEach(w=>used.add(ix(w[0]))));
console.log(EVENTS.length,'events,',LINKS.length,'links,',THEMES.length,'shared stories,',CHAINS.length,'chains. Unconnected:',EVENTS.filter((e,i)=>!used.has(i)).map(e=>e[3]).join('; '));
process.exit(bad?1:0);
