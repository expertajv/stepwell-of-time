{
const $=s=>document.querySelector(s), N=EVENTS.length, PI=Math.PI, TAU=PI*2;
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), mix=(a,b,t)=>a+(b-a)*t, smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};

// ---------- the spiral: every event gets a distance s along one path ----------
const R0=9, W=7, RISE=3.3;                      // first radius, terrace width, climb per turn
const dec=y=>Math.log10(Math.max(1,2032-y));
const S=[3];
for(let i=1;i<N;i++){const gap=EVENTS[i][0]>3000?2.2:dec(EVENTS[i-1][0])-dec(EVENTS[i][0]);S.push(S[i-1]+4.5+Math.min(7,gap*7))}
const eraIx=ERAS.map(e=>EVENTS.findIndex(v=>v[0]>=e[0]));
eraIx.forEach((k,j)=>{if(j)for(let i=k;i<N;i++)S[i]+=2.4});   // room for a gate
const LEN=S[N-1]+5;
const radius=s=>Math.sqrt(R0*R0+s*W/PI), angle=r=>(r-R0)/W*TAU;
const HERE=EVENTS.findIndex(e=>e[3]==='You are here');
const TOP=(radius(S[HERE])-R0)/W*RISE;           // ground level is where "You are here" stands
const height=a=>Math.min(TOP,a/TAU*RISE);
const spot=s=>{const r=radius(s),a=angle(r);return{r,a,y:height(a),x:Math.cos(a)*r,z:Math.sin(a)*r}};
const REND=radius(LEN), AEND=angle(REND);
const at=S.map(spot), eraAt=eraIx.map((k,j)=>spot(j?S[k]-3.6:.2));
const eraOf=i=>{let e=0;eraIx.forEach((k,j)=>{if(i>=k)e=j});return e};

// ---------- connections ----------
const found={},ix=k=>found[k]??(found[k]=EVENTS.findIndex(e=>e[3].startsWith(k)));
const causes=EVENTS.map(()=>[]),effects=EVENTS.map(()=>[]),shared=EVENTS.map(()=>[]);
LINKS.forEach(([a,b,why])=>{a=ix(a);b=ix(b);causes[b].push([a,why]);effects[a].push([b,why])});
THEMES.forEach(t=>{t.at=t.who.map(q=>[ix(q[0]),q[1]]).sort((a,b)=>a[0]-b[0]);t.route=t.at.map(q=>q[0]);t.at.forEach(q=>shared[q[0]].push(t))});
CHAINS.forEach(c=>{c.route=c.path.map(ix);c.at=c.route.map((i,n)=>[i,n?effects[c.route[n-1]].find(q=>q[0]===i)[1]:''])});

// ---------- interface that works without the 3D ----------
let sel=-1, playing=0, timer=0, way=null;      // way: the shared story or chain being walked
const on={s:true,w:true,i:true,m:true,r:true};
const show=id=>{for(const p of['intro','card','web'])$('#'+p).hidden=p!==id};
const top=$('#top');
top.innerHTML='<button id="join">Connections</button><button id="open">Find</button><button id="whole">Whole well</button>'+Object.keys(STRANDS).map(k=>`<button class="${k}" id="s-${k}" aria-pressed="true" title="Show or hide ${STRANDS[k].name}"><i></i>${STRANDS[k].short}</button>`).join('');
$('#eras').innerHTML=ERAS.map((e,j)=>`<button data-j="${j}">${e[1]}</button>`).join('');
const scrub=$('#scrub');scrub.max=N-1;
const line=$('#line svg');
const drawLine=()=>{
  const w=line.clientWidth,h=line.clientHeight,x=i=>6+(S[i]/S[N-1])*(w-12),lane={s:0,w:1,i:2,m:3,r:4},lh=(h-6)/5;
  let o=eraIx.map((k,j)=>{const a=j?x(k)-3:0,b=j<ERAS.length-1?x(eraIx[j+1])-3:w;return`<rect x="${a}" y="0" width="${Math.max(0,b-a)}" height="${h}" fill="${j%2?'#5a0f33':'#6d1a42'}"/>`}).join('');
  o+=EVENTS.map((e,i)=>`<rect x="${x(i)-(w>700?1.5:1)}" y="${3+lane[e[1]]*lh+(e[7]?1:lh*.25)}" width="${w>700?3:2}" height="${e[7]?lh-2:lh*.5}" fill="${STRANDS[e[1]].lit}" opacity="${on[e[1]]?1:.18}"/>`).join('');
  if(way&&sel<0)way.route.forEach(i=>o+=`<rect x="${x(i)-2}" y="0" width="4" height="${h}" fill="#fff"/>`);
  if(sel>=0)o+=`<rect x="${x(sel)-2}" y="0" width="4" height="${h}" fill="#fff"/><path d="M${x(sel)-8} 0h16l-8 10z" fill="#fff"/>`;
  line.innerHTML=o;
};
const lineRO=new ResizeObserver(drawLine);lineRO.observe(line);

const nearby=i=>Object.keys(STRANDS).filter(k=>k!==EVENTS[i][1]).map(k=>{let b=-1;EVENTS.forEach((e,j)=>{if(e[1]===k&&(b<0||Math.abs(j-i)<Math.abs(b-i)))b=j});return b}).sort((a,b)=>Math.abs(a-i)-Math.abs(b-i)).slice(0,2);
const ref=(i,t)=>`<button class="${EVENTS[i][1]}" data-i="${i}"><i></i><b>${EVENTS[i][3]}</b>${t?`<small>${t}</small>`:''}</button>`;
const markEra=j=>{const box=$('#eras');[...box.children].forEach((b,k)=>{b.setAttribute('aria-current',k===j);if(k===j)box.scrollTo({left:b.offsetLeft-box.clientWidth/2+b.offsetWidth/2,behavior:calm?'auto':'smooth'})})};
function choose(i,keep,route){
  sel=i;if(!route)way=null;const e=EVENTS[i],st=STRANDS[e[1]];
  show('card');const card=$('#card');card.className='panel '+e[1];card.scrollTop=0;
  $('#kind span').textContent=st.name;$('#card h2').textContent=e[3];$('#when').textContent=e[2];
  $('#where').textContent=e[4];$('#text').textContent=e[5];$('#note').hidden=!st.note;$('#note').textContent=st.note||'';
  const a=$('#src');a.hidden=!e[8];if(e[8]){a.href=e[8];a.textContent='Source: '+new URL(e[8]).hostname.replace('www.','')}
  $('#way').hidden=!way;if(way)$('#way').textContent=`← ${way.name}, stop ${way.route.indexOf(i)+1} of ${way.route.length}`;
  const told=way&&way.who&&way.at.find(q=>q[0]===i),list=(t,a)=>a.length?`<h3>${t}</h3>`+a.map(q=>ref(...q)).join(''):'';
  $('#refs').innerHTML=(told?`<div class="say"><h3>In this story</h3><p>${told[1]}</p></div>`:'')+list('Because of',causes[i])+list('Led to',effects[i])
    +(shared[i].length?'<h3>Shared with other peoples</h3>'+shared[i].map(t=>`<button class="plain" data-t="${t.id}"><b>${t.name}</b><small>${t.one}</small></button>`).join(''):'')+list('Next to it on the path',nearby(i).map(j=>[j]));
  $('#above').hidden=!(causes[i].length+effects[i].length);
  scrub.value=i;scrub.setAttribute('aria-valuetext',e[2]+', '+e[3]);markEra(eraOf(i));
  drawLine();if(!keep)stop();else queue();
  View.go(i);View.arcs();
}
function whole(){stop();sel=-1;way=null;show('intro');drawLine();markEra(-1);View.arcs();View.whole()}
// the connections panel: a list, or one shared story or chain
function join(id){
  stop();sel=-1;way=[...THEMES,...CHAINS].find(t=>t.id===id)||null;show('web');$('#web').scrollTop=0;$('#back').hidden=!way;
  const item=t=>`<button class="plain" data-t="${t.id}"><b>${t.name}</b><small>${t.one}</small></button>`;
  $('#web h2').textContent=way?way.name:'Connections';$('#web header p').textContent=way?way.one:'Different peoples told alike stories, and one event leads to the next.';
  if(!way)$('#body').innerHTML='<div><h3>What the world has in common</h3>'+THEMES.map(item).join('')+'</div><div><h3>What led to what</h3>'+CHAINS.map(item).join('')+'</div>';
  else{way.route.forEach(i=>on[EVENTS[i][1]]=true);
    $('#body').innerHTML='<button class="go" id="walk">Walk this path</button>'+(way.how?`<div class="say"><h3>How they are related</h3><p>${way.how}</p></div><div class="say sc"><h3>What science says</h3><p>${way.sci}</p></div>`:'')+'<div>'+way.at.map(q=>ref(...q)).join('')+'</div>';
    $('#walk').onclick=()=>{setPlay(1);choose(way.route[0],true,true)}}
  paint();markEra(-1);View.arcs();View.whole();
}
const step=(d,keep)=>{
  if(way&&sel>=0){const k=way.route.indexOf(sel)+d;if(k>=0&&k<way.route.length)choose(way.route[k],keep,true);else{stop();if(d>0)join(way.id)}return}
  if(way&&sel<0)return choose(way.route[d>0?0:way.route.length-1],keep,true);
  let i=sel<0?(d>0?-1:N):sel;do i+=d;while(i>=0&&i<N&&!on[EVENTS[i][1]]);if(i>=0&&i<N)choose(i,keep);else stop()};
function queue(){clearTimeout(timer);if(playing)timer=setTimeout(()=>step(1,true),3400+EVENTS[sel][5].length*44)}
function setPlay(v){playing=v;$('#run').innerHTML=v?'<svg viewBox="0 0 20 20"><path d="M4 3h4v14H4zM12 3h4v14h-4z"/></svg>':'<svg viewBox="0 0 20 20"><path d="M5 2v16l12-8z"/></svg>';$('#run').setAttribute('aria-label',v?'Pause the tour':'Play the tour')}
function stop(){setPlay(0);clearTimeout(timer)}
function play(){if(playing)return stop();setPlay(1);if(way)step(1,true);else if(sel<0||sel===N-1)choose(0,true);else step(1,true)}

$('#start').onclick=()=>choose(0);$('#shut').onclick=whole;$('#whole').onclick=whole;$('#shut2').onclick=whole;$('#join').onclick=$('#join2').onclick=()=>join();$('#back').onclick=()=>join();$('#way').onclick=()=>join(way.id);$('#above').onclick=()=>View.above();
$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1);$('#run').onclick=play;
scrub.oninput=()=>{let i=+scrub.value;if(!on[EVENTS[i][1]]){const d=i>=sel?1:-1;let k=i;while(EVENTS[k]&&!on[EVENTS[k][1]])k+=d;if(!EVENTS[k])return;i=k}choose(i)};
$('#eras').onclick=e=>{const b=e.target.closest('button');if(!b)return;let i=eraIx[b.dataset.j];while(i<N-1&&!on[EVENTS[i][1]])i++;if(on[EVENTS[i][1]])choose(i)};
$('#refs').onclick=$('#body').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.t)return join(b.dataset.t);if(b.dataset.i===undefined)return;const i=+b.dataset.i;ensure(EVENTS[i][1]);choose(i,false,!!way&&!$('#web').hidden)};
const paint=()=>{for(const k in on)$('#s-'+k).setAttribute('aria-pressed',on[k]);drawLine();View.filter()};
const ensure=k=>{if(!on[k]){on[k]=true;paint()}};
for(const k in on)$('#s-'+k).onclick=()=>{on[k]=!on[k];if(!Object.values(on).some(Boolean))for(const q in on)on[q]=true;paint();if(sel>=0&&!on[EVENTS[sel][1]]){const s=sel;step(1);if(sel===s)step(-1)}};
const find=$('#find'),q=$('#q');
const list=()=>{const t=q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);let last=-1,n=0,o='';
  EVENTS.forEach((e,i)=>{const hay=[e[2],e[3],e[4],e[5],STRANDS[e[1]].name].join(' ').toLowerCase();if(!t.every(w=>hay.includes(w)))return;n++;const j=eraOf(i);if(j!==last){o+=`<h3>${ERAS[j][1]}</h3>`;last=j}o+=`<button class="${e[1]}" data-i="${i}"><i></i><b>${e[3]}</b><small>${e[2]}. ${e[4]}</small></button>`});
  $('#list').innerHTML=o;$('#count').textContent=n?`${n} of ${N} events`:'Nothing matches. Try a place, a name or a century.'};
$('#open').onclick=()=>{stop();list();find.showModal();q.select()};q.oninput=list;
q.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();const b=$('#list button');if(b)b.click()}};
$('#list').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i;find.close();ensure(EVENTS[i][1]);choose(i)};
find.onclick=e=>{if(e.target===find)find.close()};
addEventListener('keydown',e=>{if(find.open||e.metaKey||e.ctrlKey||e.altKey)return;const k=e.key,btn=e.target.tagName==='BUTTON';
  if(e.target===scrub&&k.startsWith('Arrow'))return;
  if(k==='ArrowRight'||k==='ArrowUp'){e.preventDefault();step(1)}else if(k==='ArrowLeft'||k==='ArrowDown'){e.preventDefault();step(-1)}
  else if(k==='Escape')whole();else if(k===' '&&!btn){e.preventDefault();play()}else if(k==='/'){e.preventDefault();$('#open').click()}});

// ---------- 3D ----------
var View={go(){},whole(){},filter(){},above(){},arcs(){}};
const ready=()=>{$('#load').hidden=true;$('#start').hidden=false};
const plain=m=>{$('#load').textContent=m;$('#start').hidden=false};
const boot=()=>{
  const T=THREE,cv=$('#view'),stage=$('#stage');
  const gl=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
  gl.outputEncoding=T.sRGBEncoding;gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;gl.shadowMap.autoUpdate=false;
  const lin=c=>new T.Color(c).convertSRGBToLinear();
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.5,900);
  scene.fog=new T.Fog(lin('#f9cdb9'),150,420);scene.background=lin('#f9cdb9');
  scene.add(new T.HemisphereLight(lin('#fff3e6'),lin('#d98a93'),.68));
  const sun=new T.DirectionalLight(lin('#fff0d2'),.6);sun.position.set(68,105,43);sun.castShadow=true;
  const sh=sun.shadow,small=Math.min(screen.width,screen.height)<700;sh.mapSize.set(small?2048:4096,small?2048:4096);
  Object.assign(sh.camera,{left:-REND-6,right:REND+6,top:REND+6,bottom:-REND-6,near:10,far:260});sh.bias=-.0006;sh.normalBias=.06;scene.add(sun);
  const mat=new T.MeshLambertMaterial({vertexColors:true}),two=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});

  // terraces, walls, the water channel and the ground, as strips that follow the spiral
  const pos=[],colr=[];
  const quad=(a,b,c,d,k)=>{pos.push(...a,...b,...c,...a,...c,...d);for(let i=0;i<6;i++)colr.push(k.r,k.g,k.b)};
  const K={floor:lin('#f3aba6'),floor2:lin('#eda09d'),wall:lin('#cd5b72'),edge:lin('#ffeadd'),rill:lin('#1b93a6'),ground:lin('#f6c6b0'),far:lin('#f8cbb6')};
  const pt=(r,a,y)=>[Math.cos(a)*r,y,Math.sin(a)*r], rAt=a=>R0+a/TAU*W;
  const DA=TAU/110;let tile=0;
  for(let a=0;a<AEND;a+=DA,tile++){const b=Math.min(AEND,a+DA),r=rAt(a),q=rAt(b),y=height(a),v=height(b);
    const strip=(i,o,k,h=0)=>quad(pt(r+i,a,y+h),pt(q+i,b,v+h),pt(q+o,b,v+h),pt(r+o,a,y+h),k);
    strip(-W/2,W/2,(tile>>1)%2?K.floor:K.floor2);strip(-W/2,-W/2+.32,K.edge,.05);strip(-3,-2.5,K.rill,.06);
    const hi=x=>x<AEND-TAU?height(x+TAU):TOP, h1=hi(a),h2=hi(b);
    if(h1-y>.01)quad(pt(r+W/2,a,y),pt(q+W/2,b,v),pt(q+W/2,b,h2),pt(r+W/2,a,h1),K.wall);
    if(a<TAU)quad(pt(r-W/2,a,-1.4),pt(q-W/2,b,-1.4),pt(q-W/2,b,v),pt(r-W/2,a,y),K.wall);
    if(a>AEND-TAU-DA){quad(pt(r+W/2,a,TOP),pt(q+W/2,b,TOP),pt(REND+28,b,TOP),pt(REND+28,a,TOP),K.ground);quad(pt(REND+28,a,TOP),pt(REND+28,b,TOP),pt(600,b,TOP),pt(600,a,TOP),K.far)}
  }
  quad(pt(R0-W/2,0,-1.4),pt(R0+W/2,0,-1.4),pt(R0+W/2,0,0),pt(R0-W/2,0,0),K.wall);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colr,3));g.computeVertexNormals();
  const well=new T.Mesh(g,two);well.receiveShadow=true;scene.add(well);

  const put=(geo,x,y,z,ry=0,s=1,cast=true)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.y=ry;m.scale.setScalar(s);m.castShadow=cast;m.receiveShadow=true;scene.add(m);return m};
  const inward=a=>Math.atan2(-Math.cos(a),-Math.sin(a));
  const many=(geo,arr,cast=true)=>{const m=new T.InstancedMesh(geo,mat,arr.length),o=new T.Object3D();arr.forEach((q,i)=>{o.position.set(q[0],q[1],q[2]);o.rotation.set(0,q[3]||0,0);o.scale.set(...(q[4]||[1,1,1]));o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.castShadow=cast;m.receiveShadow=true;m.frustumCulled=false;scene.add(m);return m};
  // the stepped triangles that line every wall of a Rajasthani stepwell
  const stair=Models.raw(({B})=>{for(let i=0;i<6;i++)B(4.3-i*.68,RISE/6,1.25,i%2?'#f9d6c4':'#f3c2ae',0,i*RISE/6,0)});
  const st=[];for(let s=2.4;s<LEN;s+=4.75){const r=radius(s)+W/2,a=angle(radius(s)),y=height(a),h=(a<AEND-TAU?height(a+TAU):TOP)-y;if(h>.5)st.push([Math.cos(a)*r,y-.08,Math.sin(a)*r,inward(a),[1,h/RISE,1]])}
  many(stair,st);
  // gates between eras
  const gate=Models.raw(({B,S,p,onion})=>{for(const z of[-2.55,2.85]){B(.6,4,.6,'#fff',0,0,z);B(.8,.4,.8,p.maroon,0,0,z);B(.8,.25,.8,p.gold,0,3.9,z)}B(.5,.4,7.2,'#fff',0,4.1,.15);B(.5,.4,6.6,'#fff',0,4.95,.15);for(let i=-3;i<=3;i++)B(.3,.5,.3,p.maroon,0,4.48,.15+i*.85);onion(.45,p.gold,0,5.35,.15);for(const z of[-2.4,2.7])onion(.3,p.teal,0,5.35,z)});
  eraAt.forEach((e,j)=>{if(j)put(gate,e.x,e.y,e.z,inward(e.a))});
  // water and lotuses at the bottom
  const pool=new T.Mesh(new T.CircleGeometry(R0+3,64),new T.MeshLambertMaterial({color:lin('#0f8296')}));pool.rotation.x=-PI/2;pool.position.y=-.9;pool.receiveShadow=true;scene.add(pool);
  const rip=new T.MeshBasicMaterial({color:lin('#7fd3dc'),transparent:true,opacity:.55});
  [[0,0,1.6],[0,0,3],[2.6,-2,.9],[-2.4,2.3,1]].forEach(q=>{const m=new T.Mesh(new T.RingGeometry(q[2],q[2]+.07,48),rip);m.rotation.x=-PI/2;m.position.set(q[0],-.86,q[1]);scene.add(m)});
  const lot=Models.raw(({lotus,C})=>{C(1.3,1.3,.06,'#4c9a4a');lotus(1,.05)});
  [[0,0,1.5],[2.6,-2,.7],[-2.4,2.3,.8],[-2.6,-2.4,.55]].forEach(q=>put(lot,q[0],-.88,q[1],q[0],q[2]));
  // ground level: pavilions, trees and far hills
  const chh=Models.raw(({B,C,onion,p})=>{B(5,.5,5,p.stone);for(const x of[-1.8,1.8])for(const z of[-1.8,1.8])C(.18,.22,2.8,'#fff',x,.5,z);B(5.2,.3,5.2,p.stone,0,3.3,0);onion(1.9,'#fff',0,3.6,0)});
  for(let i=0;i<9;i++){const a=AEND+.55+i*TAU/9.6;put(chh,Math.cos(a)*(REND+13),TOP,Math.sin(a)*(REND+13),inward(a),1.25)}
  const tree=Models.raw(({C,S,p})=>{C(.25,.4,2.4,p.brown);S(1.7,p.leaf,0,3.4,0,{s:[1,.85,1]});S(1.1,'#6db55d',.9,2.9,.4);S(1,'#3f8845',-.9,3,-.3)});
  let rnd=7;const ran=()=>(rnd=rnd*16807%2147483647)/2147483647;ran();
  const tr=[];for(let i=0;i<150;i++){const a=ran()*TAU,r=REND+24+ran()*70,s=.7+ran()*.8;tr.push([Math.cos(a)*r,TOP,Math.sin(a)*r,a,[s,s,s]])}many(tree,tr,false);
  const hill=Models.raw(({add})=>add(new T.ConeGeometry(1,1,7),'#d98a93',0,.5,0,{flat:1}));
  const hl=[];for(let i=0;i<46;i++){const a=i/46*TAU+ran()*.1,r=230+ran()*50,h=14+ran()*24;hl.push([Math.cos(a)*r,TOP-1,Math.sin(a)*r,ran()*6,[h*1.6,h,h*1.6]])}many(hill,hl,false);

  // marker under the chosen event
  const mark=new T.Group(),hoop=new T.Mesh(new T.TorusGeometry(2.45,.12,8,48),new T.MeshBasicMaterial({color:lin('#33142a')}));hoop.rotation.x=PI/2;mark.add(hoop);
  const beam=new T.Mesh(new T.CylinderGeometry(2.3,2.3,9,40,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:'varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float h;void main(){gl_FragColor=vec4(1.,.95,.8,.34*(1.-h)*(1.-h));}'}));beam.position.y=4.5;mark.add(beam);mark.visible=false;scene.add(mark);

  const arcs=[],hot=new Set(),clock={value:calm?-1:0};let shade=0;
  const arcMat=(a,b)=>new T.ShaderMaterial({uniforms:{t:clock,a:{value:new T.Color(a)},b:{value:new T.Color(b)}},vertexShader:'varying float u;void main(){u=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float u;uniform float t;uniform vec3 a,b;void main(){float p=fract(u-t);float k=t<0.?u:smoothstep(.72,1.,p);gl_FragColor=vec4(mix(a,b,k),1.);}'});
  const chainM=arcMat('#33142a','#ffd23d'),tale=arcMat('#ffffff','#c91f35');

  // camera: one distance value runs from standing beside an event to seeing the whole well
  let w=1,h=1,far=150;const C={d:150,dt:150,az:0,azt:0,tilt:0,tiltt:0,f:new T.Vector3(0,0,0),ft:new T.Vector3(0,0,0),ox:0,oy:0,idle:true};
  const NEAR=17;
  const fit=()=>{w=stage.clientWidth;h=stage.clientHeight;if(!w||!h)return;gl.setPixelRatio(Math.min(devicePixelRatio||1,2));gl.setSize(w,h,false);cam.aspect=w/h;
    const t=Math.tan(19*PI/180),wide=w>640,iw=wide?w-(w>860?364:300):w,ih=wide?h:h*.6;const old=far;far=clamp(Math.max((REND+2)*.86/(t*ih/h),(REND+2)/(t*iw/h)),90,420);
    if(C.dt>=old*.98){C.dt=far;if(C.idle)C.d=far}};
  const stageRO=new ResizeObserver(fit);fit();stageRO.observe(stage);
  C.d=C.dt=far;C.az=C.azt=at[HERE].a+PI*.72;
  View={
    go(i){const p=at[i];C.idle=false;C.ft.set(p.x,p.y+1.9,p.z);if(C.dt>45)C.dt=w>640?NEAR:NEAR*1.3;let t=p.a+PI+.22;t=C.azt+Math.atan2(Math.sin(t-C.azt),Math.cos(t-C.azt));C.azt=t;C.tiltt*=.4;mark.position.set(p.x,p.y+.06,p.z);if(calm){C.f.copy(C.ft);C.az=C.azt;C.d=C.dt}},
    whole(){C.dt=far;C.tiltt=0;if(calm)C.d=far},
    above(){C.dt=far*1.03;C.tiltt=0;const t=at[sel].a+PI*.5;C.azt+=Math.atan2(Math.sin(t-C.azt),Math.cos(t-C.azt));View.arcs(true)},
    // arcs run from cause to effect, or between tellings of one story
    arcs(big){hot.clear();arcs.splice(0).forEach(m=>{scene.remove(m);m.geometry.dispose()});let l=[];
      if(sel>=0){causes[sel].forEach(q=>l.push([q[0],sel]));effects[sel].forEach(q=>l.push([sel,q[0]]))}
      else if(way)way.route.forEach((i,n)=>{hot.add(i);if(n)l.push([way.route[n-1],i])});
      const m=way&&way.who&&sel<0?tale:chainM,rad=sel<0||big?.3:.09;
      l.forEach(([a,b])=>{hot.add(a);hot.add(b);const p=at[a],q=at[b],d=Math.hypot(p.x-q.x,p.z-q.z),A=new T.Vector3(p.x,p.y+3.6,p.z),B=new T.Vector3(q.x,q.y+3.6,q.z);
        const c=new T.CubicBezierCurve3(A,A.clone().lerp(B,.2).setY(A.y+d*.3+3),A.clone().lerp(B,.8).setY(B.y+d*.3+3),B);
        const t=new T.Mesh(new T.TubeGeometry(c,44,rad,7),m);arcs.push(t);scene.add(t)});shade=50},
    filter(){gl.shadowMap.needsUpdate=true;meshes.forEach((m,i)=>{if(m)m.visible=on[EVENTS[i][1]]})}
  };

  // labels are HTML placed over the scene, most important first, never overlapping
  const tags=$('#tags'),keyE=['The Big Bang','Life begins','The Great Pyramid','Cities of the Indus','The Kurukshetra war','The Buddha','The Taj Mahal is begun','Independence and Partition','Humans on the Moon','You are here','Krishna is born in Mathura','Noah and the flood','The first words of the Quran','The birth of Jesus','Moses leads the Exodus','The asteroid','The first farmers','Ashoka and Kalinga','Satya Yuga begins','The bridge to Lanka','Homo sapiens','The oldest known stone tools','Genghis Khan','The Second World War'];
  const L=[];
  const tag=(txt,cls,p,up,fn,extra)=>{const b=document.createElement('button');b.textContent=txt;b.className=cls;b.tabIndex=-1;b.onclick=fn;tags.append(b);L.push({b,p:new T.Vector3(p.x,p.y+up,p.z),w:0,h:0,vis:false,...extra})};
  ERAS.forEach((e,j)=>tag(e[1],'era',eraAt[j],6.6,()=>{let i=eraIx[j];if(on[EVENTS[i][1]])choose(i);else{sel=i-1;step(1)}},{era:j}));
  EVENTS.forEach((e,i)=>tag(e[3],e[1],at[i],4.2,()=>choose(i),{ev:i,key:keyE.indexOf(e[3])}));
  const measure=()=>L.forEach(l=>{l.w=l.b.offsetWidth;l.h=l.b.offsetHeight});measure();document.fonts&&document.fonts.ready.then(measure);
  let hover=-1;const v=new T.Vector3();
  const label=()=>{
    const close=1-smooth(34,70,C.d),base=stage.getBoundingClientRect(),used=[];
    for(const s of['#intro','#card','#web','#top','#zoom']){const r=$(s).getBoundingClientRect();if(r.width)used.push([r.left-base.left-4,r.top-base.top-4,r.right-base.left+4,r.bottom-base.top+4])}
    const pr=l=>{if(l.ev!==undefined){if(!on[EVENTS[l.ev][1]])return 0;if(l.ev===sel)return close>.5?0:100;if(l.ev===hover)return 99;if(close<=.5&&hot.size)return hot.has(l.ev)?95-[...hot].indexOf(l.ev)*.01:0;if(close>.5){const d=Math.abs(l.ev-sel);return d<9?60-d:0}return l.key>=0?40-l.key:0}
      if(close>.5){const d=l.p.distanceTo(C.f);return d<26?55-d*.2:0}return hot.size?(w>640?20-l.era*.1:0):80-(l.era%2)*10-l.era*.1};
    const max=w>640?24:11;let n=0;
    L.map(l=>[pr(l),l]).sort((a,b)=>b[0]-a[0]).forEach(([k,l])=>{let ok=false;
      if(k>0&&n<max){v.copy(l.p).project(cam);if(v.z<1){const x=(v.x+1)/2*w-l.w/2,y=(1-v.y)/2*h-l.h;const bx=[x-3,y-3,x+l.w+3,y+l.h+3];
        if(x>2&&y>2&&x+l.w<w-2&&y+l.h<h-2&&!used.some(u=>bx[0]<u[2]&&bx[2]>u[0]&&bx[1]<u[3]&&bx[3]>u[1])){ok=true;n++;used.push(bx);l.b.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`}}}
      if(ok!==l.vis){l.vis=ok;l.b.style.visibility=ok?'visible':'hidden'}
      const c=l.ev!==undefined&&l.ev===sel;if(c!==!!l.on){l.on=c;l.b.classList.toggle('on',c)}});
  };

  // picking uses simple upright cylinders
  const meshes=new Array(N).fill(null),hitG=new T.CylinderGeometry(2,2,4.2,8),hits=at.map((p,i)=>{const m=new T.Mesh(hitG);m.position.set(p.x,p.y+2,p.z);m.updateMatrixWorld();m.i=i;return m});
  const ray=new T.Raycaster(),ndc=new T.Vector2();
  const pick=e=>{const r=cv.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);ray.setFromCamera(ndc,cam);const f=ray.intersectObjects(hits.filter(m=>on[EVENTS[m.i][1]]));return f.length?f[0].object.i:-1};
  const fingers=new Map();let moved=0,pinch=0;
  const zoomBy=k=>{C.idle=false;if(sel<0&&k<1&&C.dt>=far*.98)C.ft.set(0,TOP*.4,0);C.dt=clamp(C.dt*k,8,far*1.1)};
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);fingers.set(e.pointerId,[e.clientX,e.clientY]);if(fingers.size===1)moved=0;pinch=0});
  cv.addEventListener('pointermove',e=>{const f=fingers.get(e.pointerId);if(!f){if(e.pointerType==='mouse'){hover=pick(e);cv.style.cursor=hover>=0?'pointer':''}return}
    const dx=e.clientX-f[0],dy=e.clientY-f[1];f[0]=e.clientX;f[1]=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);
    if(fingers.size===1){if(moved>5){C.idle=false;C.azt+=dx*.006;C.tiltt=clamp(C.tiltt+dy*.005,-.6,.8)}}
    else{const[a,b]=[...fingers.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoomBy(pinch/d);pinch=d;moved=99}});
  const up=e=>{if(!fingers.delete(e.pointerId))return;pinch=0;if(e.type==='pointerup'&&moved<=5){const i=pick(e);if(i>=0)choose(i)}};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  stage.addEventListener('wheel',e=>{if(e.target.closest('.panel'))return;e.preventDefault();if(Math.abs(e.deltaX)>Math.abs(e.deltaY)*1.5){C.idle=false;C.azt+=e.deltaX*.002;return}zoomBy(Math.exp(clamp(e.deltaY*(e.deltaMode?16:1),-120,120)*.0022))},{passive:false});
  $('#zin').onclick=()=>zoomBy(.7);$('#zout').onclick=()=>zoomBy(1.43);

  let last=performance.now();const mid=new T.Vector3(0,TOP*.42,0),tgt=new T.Vector3(),sc=new T.Vector3();
  const pose=dt=>{
    const k=1-Math.exp(-dt*3.4);
    if(C.idle&&!calm&&!document.hidden)C.azt+=dt*.03;
    C.f.lerp(C.ft,k);C.az+=(C.azt-C.az)*k;C.tilt+=(C.tiltt-C.tilt)*(1-Math.exp(-dt*9));C.d*=Math.pow(C.dt/C.d,1-Math.exp(-dt*2.8));
    const wide=smooth(32,far*.92,C.d);tgt.lerpVectors(C.f,mid,wide);
    const el=clamp(mix(.46,.86,wide)+C.tilt,.1,1.45),c=Math.cos(el)*C.d;
    cam.position.set(tgt.x+Math.cos(C.az)*c,tgt.y+Math.sin(el)*C.d,tgt.z+Math.sin(C.az)*c);
    // stay above the steps and the ground
    const pr=Math.hypot(cam.position.x,cam.position.z),low=pr>REND-2?TOP+1.2:clamp((pr-R0)/W*RISE+RISE+1,1,TOP+1.2);if(cam.position.y<low)cam.position.y=low;
    cam.lookAt(tgt);
    const big=w>640,panel=['#intro','#card','#web'].map($).find(p=>!p.hidden);const ox=big?-(panel.offsetWidth+16)/2:0,oy=big?0:panel.offsetHeight/2-28;const j=calm||C.first!==1?1:k;C.first=1;C.ox+=(ox-C.ox)*j;C.oy+=(oy-C.oy)*j;
    cam.setViewOffset(w,h,C.ox,C.oy,w,h);
    scene.fog.near=C.d*1.1+45;scene.fog.far=C.d*1.2+330;
  };
  const frame=now=>{
    requestAnimationFrame(frame);if(!w||!h)return;
    const dt=Math.min(.05,(now-last)/1000);last=now;pose(dt);
    mark.visible=sel>=0;if(!calm){hoop.position.y=.12+Math.sin(now*.003)*.08}
    meshes.forEach((m,i)=>{if(m){const far2=C.d>70&&hot.size,s=i===sel?(far2?1.6:1.18):far2?(hot.has(i)?1.5:.62):1;m.scale.lerp(sc.setScalar(s),calm?1:.15)}});
    if(!calm)clock.value=now*.00028%1;if(shade>0&&--shade%5===0)gl.shadowMap.needsUpdate=true;
    gl.render(scene,cam);label();
  };
  requestAnimationFrame(frame);
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();stop()});cv.addEventListener('webglcontextrestored',()=>{gl.shadowMap.needsUpdate=true});

  // carve the miniatures a few at a time so the page stays responsive
  const cache={};let n=0;
  const carve=()=>{const t=performance.now();
    while(n<N&&performance.now()-t<14){const e=EVENTS[n],p=at[n],key=e[6]+e[1];const m=put(cache[key]||(cache[key]=Models.make(e[6],e[1])),p.x,p.y,p.z,inward(p.a));m.visible=on[e[1]];meshes[n]=m;n++}
    gl.shadowMap.needsUpdate=true;$('#load').textContent=`Placing ${n} of ${N} events`;
    if(n<N)setTimeout(carve);else ready()};
  carve();
  const keep=window.claude&&window.claude.hot;
  if(keep&&keep.snapshot){keep.snapshot(()=>({i:sel,on,way:way&&way.id}));const back=d=>{if(!d)return;if(d.on){for(const k in on)on[k]=d.on[k]!==false;paint()}if(d.way)join(d.way);if(d.i>=0&&d.i<N)choose(d.i,false,!!way&&way.route.includes(d.i))};keep.ready?keep.ready(back):back(keep.data)}
};
if(!window.THREE)plain('The 3D library did not load. The timeline and Find still work.');
else try{boot()}catch(err){console.error(err);plain('This browser could not start 3D. The timeline and Find still work.')}
}
