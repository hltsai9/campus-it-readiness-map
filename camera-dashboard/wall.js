// The camera wall: every camera of the map on screen or in turn, and the right ones in front when an alert comes in.
{
const $=i=>document.getElementById(i),esc=h;
/* ---------- drawn camera pictures, in place of real video */
/* The simple pictures are drawn in scene.js. This is their sample person, 50 units tall with the feet at 80, 86. */
const MAN='<symbol id="s-man" viewBox="0 0 160 90"><path d="M70 85h20v2H70z" fill="#000" opacity=".3"/><path d="M75.4 61h9.4l.6 12-.6 12.5h-3.2L80.4 68l-1.2 17.5H76L74.8 73z" fill="#1b1e23"/><path d="M76.6 45.6q3.4-1.2 6.8 0 3.2.8 3.6 4l1.2 12.2-1.9.3-1.7-9-.1 10.4h-9l-.1-10.4-1.7 9-1.9-.3L73 49.6q.4-3.2 3.6-4z" fill="#2c3a4e"/><path d="M78.6 42h2.8v4.2h-2.8z" fill="#a37b62"/><ellipse cx="80" cy="40" rx="2.9" ry="3.7" fill="#a37b62"/><path d="M77 40.5q-.6-4.8 3-4.8t3 4.8q-1-2.6-3-2.6t-3 2.6z" fill="#1d1a18"/></symbol>';
/* ---------- rooms and cameras come from the map */
/* the realistic pictures of footage.js. A browser that can't draw them gets the simple ones of scene.js. */
const foot=new Footage({paused:()=>document.body.classList.contains('mapping')});foot.start();
const map=new CamMap($('map'));self.cameraMap=map;
let cams=[],rooms=[],byId={};
const floors=()=>mapFloors(map.b).filter(f=>map.b.inside.some(i=>i.f===f));
const item=id=>map.b.inside.find(i=>i.id===id);
function build(){const old=byId;rooms=[];cams=[];byId={};
 floors().forEach(f=>{map.b.inside.filter(i=>i.f===f&&i.k==='room').forEach(i=>rooms.push({id:i.id,f,it:i,n:inName(i),cams:0}))});
 const cnt={};rooms.forEach(r=>(cnt[r.n]=cnt[r.n]||[]).push(r));Object.values(cnt).forEach(l=>{if(l.length>1){const fl=new Set(l.map(r=>r.f)).size===l.length;l.forEach((r,i)=>r.n+=fl?`, floor ${r.f}`:` ${i+1}`)}});
 floors().forEach(f=>map.floor(f).cams.forEach(c=>{const o=old[c.id]||{moved:0,mv:0,off:false},r=c.room&&rooms.find(r=>r.id===c.room.id);if(r)r.cams++;
  const n={id:c.id,f,r:r||null,l:c.label,v:c.pic,info:c,moved:o.moved,mv:o.mv,off:o.off};cams.push(n);byId[c.id]=n}));
 const ord=r=>r?rooms.indexOf(r):1e3;cams=cams.map((c,i)=>[c,i]).sort((a,b)=>ord(a[0].r)-ord(b[0].r)||a[1]-b[1]).map(x=>x[0]);
 const P={};cams.forEach((c,i)=>{const p=P[c.f]=P[c.f]||scParts(map.b.inside.filter(q=>q.f===c.f),...inWalls(map.b));c.parts=p;c.shots={};if(foot.on)return;const s=camScene(p,c.info,'');c.pid='s-c'+i;c.svg=s.svg;c.man=s.man});
 if(!foot.on)fill($('defs'),MAN+cams.map(c=>`<symbol id="${c.pid}" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice">${c.svg}</symbol>`).join(''))}
/* one picture of a camera: which door stands open, with or without someone, small or large. The key follows what is in the picture, so a change elsewhere on the map keeps it. */
const asks={},hash=s=>{let a=5381,b=52711;for(let i=0;i<s.length;i++){const x=s.charCodeAt(i);a=a*33^x;b=b*31^x}return(a>>>0).toString(36)+(b>>>0).toString(36)};
function shot(c,door,man,big){const v=[door||'',man?1:0,big?1:0].join('|');if(c.shots[v])return c.shots[v];const scene=ftScene(c.parts,c.info,door||'',man?1+cams.indexOf(c)%4:0),size=big?FT_BIG:FT_TILE,key=hash(JSON.stringify(scene.views))+(big?'b':'');return c.shots[v]=asks[key]={key,scene,size}}
/* puts the kept pictures on the page and asks for the missing ones: those on screen first, then the cameras that come next */
function shots(){if(!foot.on)return;const l=[...document.querySelectorAll('.shot')].map(e=>{const k=e.dataset.k.split(' ');if(k[0]!==e.dataset.is||!e.dataset.on)foot.paint(e,k);return k}),want=[];
 l.forEach(k=>{if(!k.some(x=>foot.has(x)))want.push(asks[k[k.length-1]])});l.forEach(k=>want.push(asks[k[0]]));
 const r=rest(),from=page*per;r.map((_,i)=>r[(from+i)%r.length]).concat(cams).forEach(c=>{if(!c.off)want.push({...shot(c),later:true})});foot.want(want)}
foot.painted=k=>document.querySelectorAll('.shot').forEach(e=>{const l=e.dataset.k.split(' ');if(l.includes(k))foot.paint(e,l)});
const SIMPLE='These are the simple pictures, because this browser stopped while it worked out the realistic ones. Closing other tabs and opening the page again usually helps.',cams0=()=>map.b.inside.some(i=>i.k==='cam'||i.k==='camera');
foot.failed=()=>{note(SIMPLE);build();if(!document.body.classList.contains('mapping'))draw()};
/* the door that stands open in a picture: the alert's own, else the closest one it sees */
const openDoor=c=>{const a=cur(),l=Object.entries(c.info.doors).sort((p,q)=>p[1]-q[1]).map(x=>x[0]);return a&&l.includes(a.it)?a.it:l[0]};
const rn=c=>c.r?c.r.n:`Floor ${c.f}`,name=c=>`${rn(c)}, ${c.l}`,room=id=>rooms.find(r=>r.id===id);
/* ---------- alert kinds, three sources */
const SRC={sys:'From your systems',site:'From on-site sensors',ppl:'From people and cameras'};
const K={
dev:{s:'sys',sev:'Critical',n:'One device down, rack known',t:'Switch unreachable',d:'sample-switch-07',at:'rack',m:'rack',ev:[[-6,'Planned cable work starts'],[-3,'Door opened',1]],who:[-2.5,0]},
nam:{s:'sys',sev:'Major',n:'One device down, only the name known',t:'Server not responding',d:'sample-server-12',at:'rack',m:'name',ev:[],who:null},
non:{s:'sys',sev:'Major',n:'Device alert with no location',t:'Power supply fault',d:'sample-device-88',m:'none',ev:[],who:null},
many:{s:'sys',sev:'Critical',n:'Many devices down in one row',t:'9 devices down in one row',d:'9 sample devices, grouped',at:'rack',m:'row',ev:[[-4,'Planned power work starts']],who:null},
soft:{s:'sys',sev:'Minor',n:'Software only',t:'Disk space low',d:'sample-app-05',m:'soft',ev:[],who:null},
pow:{s:'site',sev:'Critical',n:'Power, UPS or battery',t:'UPS running on battery',d:'sample-ups-2',at:['ups','battery','switchgear','panel','generator'],m:'room',ev:[[-1,'Second UPS takes the load']],who:null},
temp:{s:'site',sev:'Major',n:'High temperature',t:'Cold aisle at 31 °C',d:'sample-sensor-21',at:'rack',m:'sensor',ev:[[-9,'Door opened, not closed',1]],who:null,open:true},
leak:{s:'site',sev:'Critical',n:'Water leak',t:'Water under the floor',d:'sample-leak-03',at:['cooling','chiller','pump','tank'],m:'room',ev:[],who:null},
smoke:{s:'site',sev:'Critical',n:'Smoke or fire',t:'Smoke detected',d:'sample-smoke-04',at:['battery','ups','switchgear'],m:'room',ev:[[-7,'Door opened',1]],who:[-6.5,-4]},
door:{s:'site',sev:'Major',n:'Door or access',t:'Door open too long',d:'sample-door-02',at:['door'],m:'room',ev:[[-2,'Badge used',1]],who:[-2,-1],open:true},
call:{s:'ppl',sev:'Major',n:'Call from someone on site',t:'Technician reports a loud noise',d:'Phone call to 1st line',at:['cooling','chiller','ups'],m:'told',ev:[[-5,'Door opened',1]],who:[-4.5,0]},
plan:{s:'ppl',sev:'Minor',n:'Planned work starts',t:'Planned work: replace cables',d:'sample-change-31',at:'rack',m:'rack',ev:[[-1,'Door opened',1]],who:[-.5,0]},
cam:{s:'ppl',sev:'Minor',n:'Camera offline',t:'Camera stopped sending pictures',d:'Camera system',m:'cam',ev:[],who:null}};
Object.defineProperty(K,'find',{value:{sev:'',m:'find',ev:[],who:null}}); // a device someone looked up. Not in the list of sample alerts.
fill($('kind'), Object.entries(SRC).map(([s,l])=>`<optgroup label="${l}">`+Object.entries(K).filter(e=>e[1].s===s).map(([k,v])=>`<option value="${k}">${v.n}</option>`).join('')+'</optgroup>').join(''));
const RANK={Critical:3,Major:2,Minor:1};
let alerts=[],aid=0,sel=null,hold=false,paused=false,page=0,left=10,filter='',srcF='',back=0,shown=[],per=1,pages=1,turn=0,mf=1;
const now=()=>Date.now(),hm=t=>new Date(t).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}),hms=t=>new Date(t).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit'});
const pick=a=>a[Math.floor(Math.random()*a.length)],cur=()=>sel?sel.q||(sel.a?alerts.find(x=>x.id===sel.a):null):null;
const live=l=>{const s=l,r=s.filter(i=>{const m=inRoomAt(map.b.inside.filter(q=>q.f===i.f),i.x,i.y);return m});return r.length?r:s};
/* ---------- badge records of the access control system (made up here). One record: t time, door the door's id on the map, who, team, d in, out or no (refused).
   A door on the map is matched to the access system by its name, so a room's records are those of the doors in its walls. */
const PEOPLE=[['Sample person A','Network team'],['Sample person B','Facilities'],['Sample person C','Contractor'],['Sample person D','Server team'],['Sample person E','Security']];
let acc=[];const HOUR=36e5;
const onFloor=f=>map.b.inside.filter(i=>i.f===f),doorsOf=r=>r?onFloor(r.f).filter(i=>i.k==='door'&&(doorInto(onFloor(r.f),i)||{}).id===r.id):[],doorName=i=>doorLabel(onFloor(i.f),i);
function badge(r,min,who,d,t){const l=doorsOf(r);if(l.length)acc.push({t:t+min*6e4,door:l[who%l.length].id,who:PEOPLE[who][0],team:PEOPLE[who][1],d})}
/* who went into a room in the hour before a time, newest first, and who was still inside */
function wentIn(r,t){const ds=doorsOf(r).map(i=>i.id),l=acc.filter(q=>ds.includes(q.door)&&q.t<=t&&q.t>t-HOUR).sort((p,q)=>p.t-q.t),by={};
 l.forEach(q=>{const o=by[q.who]=by[q.who]||{who:q.who,team:q.team,seen:0};o.seen=q.t;if(q.d==='in'){o.in=q.t;o.door=q.door;o.out=0}else if(q.d==='out')o.out=q.t;else{o.no=q.t;o.nodoor=q.door}});
 return{doors:ds.length,list:Object.values(by).sort((p,q)=>(!!q.in&&!q.out)-(!!p.in&&!p.out)||q.seen-p.seen)}}
function records(a){const r=room(a.r),d=K[a.k];if(!r||a.logged===a.r)return;a.logged=a.r;const n=a.id%3; // the sample people of this alert
 badge(r,-48,(n+1)%5,'in',a.t);badge(r,-31,(n+1)%5,'out',a.t);
 const e=d.ev.find(x=>x[2]);if(e){a.per=PEOPLE[n][0];badge(r,e[0],n,'in',a.t);if(d.who&&d.who[1]<0&&a.k!=='smoke')badge(r,d.who[1],n,'out',a.t)}
 if(a.k==='door')badge(r,-3,(n+3)%5,'no',a.t)}
/* a: k kind, r room id, f floor, it item id, no rack number, x y the spot */
function spot(a,it,no){a.it=it.id;a.f=it.f;a.x=it.x;a.y=it.y;if(it.k==='racks'){a.no=no;for(let i=0;i<it.n;i++)if(inRackNo(it,i)===no)[a.x,a.y]=inAt(it,-it.n*it.rw/2+(i+.5)*it.rw,0)}const l=map.b.inside.filter(i=>i.f===it.f),d=it.k==='camera'?camRoom(l,it):it.k==='door'?doorInto(l,it):inRoomAt(l,it.x,it.y);a.r=d?d.id:null}
function fire(k,where){const d=K[k],a={id:++aid,k,t:now(),seen:false,r:null,it:null,f:null};
 if(where){const i=item(where.id);if(i)spot(a,i,where.no)}
 else if(k==='cam'){const l=cams.filter(c=>!c.off);if(l.length)spot(a,pick(l).info.it)}
 else if(d.at==='rack'){const l=live(map.b.inside.filter(i=>i.k==='racks'));if(l.length){const i=pick(l);spot(a,i,inRackNo(i,Math.floor(Math.random()*i.n)))}}
 else if(d.at){let l=map.b.inside.filter(i=>d.at.includes(i.k));if(k==='door'){const c=l.filter(i=>(room((doorInto(onFloor(i.f),i)||{}).id)||{}).cams);if(c.length)l=c}const b=d.at.map(q=>live(l.filter(i=>i.k===q))).find(x=>x.length);if(b)spot(a,pick(b))}
 if(d.at&&!a.it){const l=rooms.filter(r=>r.cams);if(l.length){const r=pick(l);Object.assign(a,{r:r.id,f:r.f,x:r.it.x,y:r.it.y})}}
 if(k==='cam'&&a.it)byId[a.it].off=true;
 if((k==='dev'||k==='nam')&&a.it&&item(a.it).k==='racks')a.d=sampleDevice(item(a.it),a.no,k==='dev'?'switch':'server'); // the name the made-up list has for that rack
 records(a);alerts.unshift(a);const c=cur();
 if(d.m==='soft'){if(!sel&&!hold)a.seen=true}
 else if(!hold&&(!c||RANK[d.sev]>=(RANK[K[c.k].sev]||0)))choose({a:a.id});
 $('say').textContent=`New alert: ${d.t}`;draw()}
function place(a){const d=K[a.k],r=a.r&&room(a.r),i=a.it&&item(a.it),n=r?r.n:a.f?`Floor ${a.f}`:'';if(d.m==='soft')return'No place needed';if(!a.f)return'Location unknown';
 if(i&&i.k==='racks')return`${n}, ${d.m==='row'?inName(i).toLowerCase().replace(/^row (.*)/,(m,x)=>'row '+(i.name||x)):'rack '+inRackTag(i,a.no)}`;if(i&&i.k==='camera')return byId[i.id]?name(byId[i.id]):n;return i&&i.k==='door'?`${n}, ${doorName(i)}`:i&&i.name?`${n}, ${i.name}`:n}
function how(a){if(a.k==='find')return a.src;return a.picked?'Room picked by 1st line, still to be confirmed':{rack:'The alert named the rack',row:'All of them are in one row',name:'Rack found by name in the rack list',none:'The alert named no place',soft:'Software only, so the cameras stay as they are',sensor:'The sensor’s place is known',room:'The sensor’s place is known',told:'The caller said where they are',cam:'The camera’s place is on the map'}[K[a.k].m]}
/* which cameras come to the front, and why: worked out from what each camera sees on the map */
function related(a){if(a.k==='find')return aroundDevice(a);const d=K[a.k],out=[],R=a.r,F=a.f?map.floor(a.f):null;
 const add=(l,why)=>{const c=l.find(c=>c&&!c.off&&!out.some(o=>o.c===c));if(c){out.push({c,why});return true}return false},ids=l=>(l||[]).map(q=>byId[q.c]);
 if(d.m==='soft')return out;
 const here=cams.filter(c=>c.r&&c.r.id===R),dist=c=>Math.hypot(c.info.it.x-a.x,c.info.it.y-a.y);
 const doors=ids(Object.values(F?F.door:{}).flat()).filter(c=>here.includes(c)),doorsBy=()=>here.filter(c=>Object.keys(c.info.doors).length).sort((p,q)=>(q.v==='door')-(p.v==='door')||dist(p)-dist(q));
 const unit=(kinds,only)=>{const l=[];floors().forEach(f=>{const U=map.floor(f).unit;Object.keys(U).forEach(id=>{const i=item(id);if(i&&kinds.includes(i.k)&&(!only||inRoomAt(map.b.inside.filter(q=>q.f===f),i.x,i.y)?.id===R))U[id].forEach(q=>l.push([f===a.f?q.s+Math.hypot(i.x-a.x,i.y-a.y):1e3+q.s,byId[q.c]]))})});return l.sort((p,q)=>p[0]-q[0]).map(x=>x[1])};
 const PWR=['ups','switchgear','panel','generator'],COOL=['cooling','chiller','pump','tank'],net=()=>cams.filter(c=>c.v==='network'&&c.r&&c.r.id!==R),corr=()=>cams.filter(c=>c.r&&c.r.it.use==='hall'&&c.f===a.f).sort((p,q)=>dist(p)-dist(q));
 const it=a.it&&item(a.it);
 if(!a.f){cams.filter(c=>c.v==='door').concat(cams.filter(c=>c.r&&c.r.it.use==='hall')).slice(0,8).forEach(c=>{if(out.length<3)add([c],'A door')});return out}
 if(it&&it.k==='racks'){const fr=ids(F.front[it.id+':'+a.no]),bk=ids(F.back[it.id+':'+a.no]);a.miss=!fr.some(c=>!c.off);
  const first=()=>add(fr,'')||(bk.length&&add(bk,''));
  if(a.k==='temp'){first();add(unit(COOL,true),'Cooling in this room');add(doorsBy(),'Is the door open?');add(bk,'Hot side of the rack');add(unit(COOL),'Other cooling')}
  else if(a.k==='many'){first();add(unit(PWR),'Power');add(doorsBy(),'Way into the room');add(bk,'Back of the same row');add(net(),'Network')}
  else{first();add(bk,'Back of the same rack');add(doorsBy(),'Way into the room');add(net(),'Network');add(unit(PWR),'Power')}}
 else if(it&&it.k==='camera'){const c=byId[it.id],mine=[];if(c){const S=o=>new Set(Object.keys(o.info.front).concat(Object.keys(o.info.back),Object.keys(o.info.doors),Object.keys(o.info.units))),w=S(c);here.filter(o=>o!==c).map(o=>[[...S(o)].filter(x=>w.has(x)).length,o]).sort((p,q)=>q[0]-p[0]||dist(p[1])-dist(q[1])).forEach(x=>mine.push(x))}
  mine.forEach(([n,o],i)=>{if(out.length<3)add([o],i?(n?'Sees part of the same area':'Same room'):'')});add(corr(),'Corridor')}
 else{const at=it?ids((it.k==='door'?F.door:F.unit)[it.id]):[];a.miss=!!it&&!at.some(c=>!c.off);
  if(at.length)add(at,'');else add(here.slice().sort((p,q)=>dist(p)-dist(q)),'');
  if(a.k==='pow'){add(doorsBy(),'Way into the room');add(unit(['battery']),'Batteries');add(unit(PWR),'Other power units');add(cams.filter(c=>c.v==='front'),'Racks it feeds')}
  else if(a.k==='leak'){add(here.filter(c=>c.v==='front').sort((p,q)=>dist(p)-dist(q)),'Racks beside it');add(at,'Another angle');add(doorsBy(),'Way into the room');add(unit(COOL),'Other cooling')}
  else if(a.k==='smoke'){add(doorsBy(),'Way in and out');add(corr(),'Escape route');add(unit(PWR),'Power');add(corr(),'Escape route')}
  else if(a.k==='door'){add(at,'Other side of the door');add(here.filter(c=>c.v!=='door'),'Inside the room');add(corr(),'Corridor')}
  else{add(at,'Another angle');add(doorsBy(),'Way into the room');add(corr(),'Corridor')}}
 cams.filter(c=>c.moved&&now()-c.moved<9e5).sort((x,y)=>y.moved-x.moved).forEach(c=>{if(out.length<5&&out.length)add([c],`Someone moved here ${hm(c.moved)}`)});
 if(out.length<3)here.concat(cams.filter(c=>c.f===a.f).sort((p,q)=>dist(p)-dist(q))).forEach(c=>{if(out.length<3)add([c],out.length?(c.r&&c.r.id===R?'Same room':'Closest camera'):'')});
 return out.slice(0,5)}
/* every camera that has to do with a looked-up device: those that see its rack, then the doors, then the rest of its room */
function aroundDevice(a){const out=[],F=map.floor(a.f),it=a.it&&item(a.it),ids=l=>(l||[]).map(q=>byId[q.c]),add=(l,why)=>l.forEach(c=>{if(c&&!c.off&&!out.some(o=>o.c===c))out.push({c,why})}),dist=c=>Math.hypot(c.info.it.x-a.x,c.info.it.y-a.y);
 const here=cams.filter(c=>c.r&&c.r.id===a.r).sort((p,q)=>dist(p)-dist(q)),front=ids(it&&F.front[it.id+':'+a.no]),back=ids(it&&F.back[it.id+':'+a.no]),doors=Object.values(F.door).flat().map(q=>byId[q.c]).filter(c=>doorsOf(room(a.r)).some(i=>i.id in c.info.doors));
 a.miss=!!it&&!front.some(c=>!c.off)&&!back.some(c=>!c.off);
 if(front[0])add([front[0]],'Front of the rack');if(back[0])add([back[0]],'Back of the rack');add(front,'Front of the rack');add(back,'Back of the rack');
 const way=doors.filter(c=>here.includes(c)).concat(doors.filter(c=>!here.includes(c)));add(way,'Way into the room');add(here,'Same room');
 if(!out.length)add(cams.filter(c=>c.f===a.f).sort((p,q)=>dist(p)-dist(q)).slice(0,4),'Closest camera');return out}
function choose(s){sel=s;back=0;page=0;left=+$('sec').value;const a=cur();if(a){a.seen=true;a.rel=related(a);if(a.f)mf=a.f}else if(s&&s.c&&byId[s.c])mf=byId[s.c].f}
/* ---------- drawing */
/* an icon for why a camera is in front. The plain cases, like the same room, need none. */
const WHY=[[/moved here/,'walk'],[/door|way in|escape/i,'door'],[/power|batter/i,'bolt'],[/network/i,'network'],[/cooling/i,'cold'],[/rack|row/i,'rack'],[/angle|closest|part of/i,'camera']],whyIc=t=>(WHY.find(x=>x[0].test(t))||[])[1],SEV={Critical:'critical',Major:'major',Minor:'minor'};
const evIc=t=>/badge|went in/i.test(t)?'went':/door/i.test(t)?'door':/ups|power/i.test(t)?'bolt':'wrench';
function film(c,door,man,big){const b=shot(c),k=[...new Set([shot(c,door,man,big),shot(c,door,man),b].map(s=>s.key))];return`<canvas class="shot" width="2" height="2" data-k="${k.join(' ')}" aria-hidden="true"></canvas>${b.scene.near?'<span class="note">A wall is right in front</span>':''}`}
function pic(c,o={}){const man=o.man??(c.mv>now()),od=o.open&&openDoor(c),m=c.man;
 return`<button class="cam ${o.cls||''}" data-cam="${esc(c.id)}" aria-label="${o.num?`Camera ${o.num}. `:''}${esc(name(c))}${c.off?', no picture':''}${man?', someone moving':''}${o.why?`. ${esc(o.why)}`:''}">${c.off?`<span class="none">${ic('camoff')}</span>`:foot.on?film(c,od,man,/\bbig\b/.test(o.cls||'')):`<svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${od?camScene(c.parts,c.info,od).svg:`<use href="#${c.pid}"/>`}${man&&m?`<g transform="translate(${m.x} ${m.y}) scale(${m.s/50}) translate(-80 -86)"><g class="walk"><use href="#s-man" width="160" height="90"/></g></g>`:''}</svg>`}${o.num?`<span class="num" aria-hidden="true">${o.num}</span>`:''}${o.rec?`<span class="rec">${ic('past')}${esc(o.rec)}</span>`:o.why&&whyIc(o.why)?`<span class="why">${ic(whyIc(o.why))}</span>`:man&&!/\bbig\b/.test(o.cls||'')?`<span class="mv">${ic('walk')}</span>`:''}<span class="nm">${esc(o.short?c.l:rn(c)+' · '+c.l)}${o.why?`<i>${esc(o.why)}</i>`:c.off?'<i>No picture</i>':man&&!/\bbig\b/.test(o.cls||'')?'<i>Someone is moving here</i>':''}</span></button>`}
function focusCams(){if(!sel)return[];if(sel.c){const c=byId[sel.c];return c?[{c,why:''},...cams.filter(x=>x!==c&&x.r&&x.r===c.r).slice(0,4).map(c=>({c,why:'Same room'}))]:[]}const a=cur();return a?a.rel.slice(0,5):[]}
function bigPic(){const f=focusCams();if(!f.length)return'';const a=cur(),d=a&&K[a.k];let man,open=false,rec='';
 if(a){const lv=back===0,w=d.who;man=lv?(f[0].c.mv>now()||!!(w&&w[1]===0)):!!(w&&back>=w[0]&&back<=w[1]);open=d.open&&Object.keys(f[0].c.info.doors).length&&(lv||back>=d.ev[0][0]);rec=lv?'':`${-back} min before`}
 return pic(f[0].c,{num:1,cls:'big'+(a&&a.k!=='find'?' hot':''),man,open,rec,why:a&&back===0?f[0].why:''})}
const evText=(a,l,p)=>!p||!a.per?l:l==='Door opened, not closed'?`${a.per} went in, door left open`:`${a.per} went in`;
const ago=(t,a)=>{const m=Math.round((a.t-t)/6e4),f=a.k==='find';return m<1?(f?'just now':'just before'):`${m} min ${f?'ago':'before'}`};
const whoLine=(o,a,t)=>o.in?`in ${hm(o.in)}, ${ago(o.in,a)}${o.out?`, out ${hm(o.out)}`:''}`:`refused at ${hm(o.no)}, ${ago(o.no,a)}`;
function whoText(a){const r=room(a.r);if(!r)return'Who went in: room not known';const w=wentIn(r,a.t);return!w.doors?`Who went in: no door on the map leads into ${r.n}`:`Who went into ${r.n} in the hour before (badge records):\n${w.list.map(o=>`- ${o.who}, ${o.team}: ${whoLine(o,a)}${o.in&&!o.out?(a.k==='find'?', in the room now':', in the room when the alert came in'):''}`).join('\n')||'- nobody'}`}
/* the row of people. The slider moves it back in time too. */
function drawWho(){const el=$('who'),a=cur();if(!el||!a)return;const r=room(a.r),t=a.t+back*6e4;if(!r){fill(el, '');return}const w=wentIn(r,t),ins=w.list.filter(o=>o.in&&!o.out),mv=back===0&&!ins.length&&w.doors&&cams.find(c=>c.r===r&&c.mv>now());
 const card=o=>{const st=o.in&&!o.out?'In the room':o.in?'Left before':'Refused at the door',s=`${st}: ${whoLine(o,a)}, ${doorName(item(o.in?o.door:o.nodoor))}`;return`<button type="button" class="pp${o.in&&!o.out?' in':o.no&&!o.in?' no':''}" data-read aria-label="${esc(`${o.who}, ${o.team}. ${s}`)}" data-tip="${esc(s)}">${ic(o.in&&!o.out?'person':o.in?'left':'no')}<b>${esc(o.who)}</b><span class="sm">${esc(o.team)}</span></button>`};
 fill(el, !w.doors?`<p class="sm">No door on the map leads into ${esc(r.n)}, so badge records can’t be matched to it.</p>`
 :`<p class="${ins.length?'inn':''}"><b>${ins.length?`${ins.length} ${ins.length>1?'people':'person'} in the room`:'Nobody in the room'}</b><span class="vh">, ${back?`${-back} min before the alert`:a.k==='find'?'now':'when the alert came in'}, by badge</span></p>`+w.list.map(card).join('')+(mv?'<p class="gap">A camera in this room sees movement, but nobody badged in.</p>':''))}
const inside=a=>{const r=a.r&&room(a.r);return r?wentIn(r,a.t).list.filter(o=>o.in&&!o.out).length:0};
function drawFocus(){const el=$('focus'),f=focusCams(),a=cur();
 if(!sel||(!a&&!f.length)){el.hidden=true;fill(el, '');document.body.classList.remove('bigmap');return}el.hidden=false;const d=a&&K[a.k];
 const lead=f.length?bigPic():'';let x=`<div class="fh"><h2>${a?(a.k==='find'?`${ic('rack')}<span><i class="vh">Device </i>${esc(a.d)}</span>`:`<span class="${d.sev}" data-tip="${d.sev}">${ic(SEV[d.sev])}<i class="vh">${d.sev}:</i></span><span>${esc(d.t)}</span>`):esc(name(f[0].c))}</h2>${a?`<p class="pl" tabindex="0" data-read data-tip="${esc(how(a))}">${esc(place(a))}<span class="vh">. ${esc(how(a))}</span></p>${a.k==='find'?'':`<p class="sm">${hm(a.t)} · ${esc(a.d||d.d)}</p>`}`:''}</div>`;
 const acts=`<div class="acts">${a&&a.k!=='find'?`<button id="done">${ic('check')}Close alert</button>`:''}<span></span>${a?`<button id="copy" class="ib" aria-label="Copy the details" data-tip="Copy the details">${ic('copy')}</button>`:''}<button id="all" class="ib" aria-label="Back to all cameras" data-tip="Back to all cameras">${ic('grid')}</button></div>`;
 if(a&&a.k==='smoke')x+='<div class="ask"><b>Follow your emergency procedure first. The cameras only help you see.</b></div>';
 if(a&&a.miss)x+=`<p class="gap">${a.it&&item(a.it).k==='racks'?a.k==='find'?'No working camera sees this rack, so these are the closest ones.':'No working camera sees the front of this rack, so this is the next best view.':'No working camera sees this spot, so this is the closest one.'}</p>`;
 if(a&&!a.f&&d.m==='none')x+=`<div class="ask"><b>Which room is this device in?</b>${rooms.filter(r=>r.cams).map(r=>`<button data-pick="${esc(r.id)}">${esc(r.n)}</button>`).join('')}</div>`;
 if(a&&a.r)x+='<div id="who"></div>';
 let tl='';const tiles=f.slice(1).map(({c,why},i)=>pic(c,{num:i+2,why,open:d&&d.open&&Object.keys(c.info.doors).length&&c.r&&c.r.id===a.r,nots:true,cls:'near'})).join('');
 if(a&&f.length&&a.k!=='find'){const at=t=>(t+10)*10;tl=`<div id="time"><div class="tl">${d.ev.map(([t,l,p])=>{const s=`${evText(a,l,p)}, ${-t} min before`;return`<button type="button" class="ev" style="left:${at(t)}%" data-read data-at="${t}" aria-label="${esc(s)}" data-tip="${esc(s)}">${ic(evIc(evText(a,l,p)))}</button>`}).join('')}<label class="vh" for="back">Minutes before the alert</label><input type="range" id="back" min="-10" max="0" step="0.5" value="${back}" aria-valuetext="${back?`${-back} minutes before`:'Live'}"></div><button id="live" class="ib" aria-label="Back to live" data-tip="Back to live"${back?'':' hidden'}>${ic('live')}</button></div>`}
 fill(el, (lead?`<div class="lead${a&&a.k!=='find'?' hot':''}"><div id="big">${lead}</div>${tl}</div>`:'')+`<div id="info">${x}${acts}</div>${f.length?'<div id="imap"></div>':''}`+tiles);drawWho();document.body.classList.toggle('bigmap',f.length>0);
 const on=(i,fn)=>{const b=$(i);if(b)b.onclick=fn};
 on('all',()=>{choose(null);draw()});on('done',()=>{if(a.k==='cam'&&byId[a.it])byId[a.it].off=false;alerts=alerts.filter(q=>q!==a);const n=alerts.filter(q=>K[q.k].m!=='soft').sort((p,q)=>RANK[K[q.k].sev]-RANK[K[p.k].sev]||q.t-p.t)[0];choose(n&&!hold?{a:n.id}:null);draw()});
 const seek=v=>{back=v;const b=$('back');b.value=v;b.setAttribute('aria-valuetext',v?`${-v} minutes before`:'Live');$('live').hidden=!v;upBig()};on('live',()=>{seek(0);$('back').focus()});el.querySelectorAll('.ev').forEach(b=>b.onclick=()=>seek(+b.dataset.at));
 on('copy',e=>{const b=e.currentTarget,t=a.k==='find'?`Device: ${a.d}\nPlace: ${place(a)} (${how(a)})\nTime: ${hm(a.t)}\n${whoText(a)}\nCameras to look at: ${a.rel.map(q=>name(q.c)).join('; ')}`:`${d.sev}: ${d.t}\nDevice: ${a.d||d.d}\nPlace: ${place(a)} (${how(a)})\nTime: ${hm(a.t)}\n${d.ev.map(([m,l,p])=>`${hm(a.t+m*6e4)} ${evText(a,l,p)}`).join('\n')||'No door entry or planned work nearby in the last 10 minutes'}\n${whoText(a)}\nCameras to look at: ${f.map(q=>name(q.c)).join('; ')}`;const say=m=>{iconOn(b,m==='Copied'?'check':'no',m);showTip(b);$('say').textContent=m;setTimeout(()=>{iconOn(b,'copy','Copy the details');hideTip()},1800)};try{navigator.clipboard.writeText(t).then(()=>say('Copied'),()=>say('Copy was blocked'))}catch(q){say('Copy was blocked')}});
 if($('back'))$('back').oninput=e=>seek(+e.target.value);
 el.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{const r=room(b.dataset.pick);Object.assign(a,{r:r.id,f:r.f,x:r.it.x,y:r.it.y,picked:true});records(a);a.rel=related(a);mf=r.f;draw()})}
function upBig(){const b=$('big');if(b){fill(b, bigPic());stamp();shots()}drawWho()}
/* how many pictures fit, and how large */
const GAP=4,MIN=150;
/* columns and rows for n cells in W by H, with cells that come close to a camera's shape. Beside an alert, one cell fewer is fine. */
function grid(n,W,H,foc,min){let b=null;for(let c=foc?3:1;c<=Math.max(n,3);c++)for(const r of new Set([Math.ceil(n/c),foc?Math.floor(n/c):0])){if(r<(foc?2:1)||(foc&&min>8&&c<5&&r<4)||c*r<Math.max(n-1,min||0)||(!foc&&c*r<n))continue;const w=(W-(c-1)*GAP)/c,h=(H-(r-1)*GAP)/r,s=Math.min(w/1.6,h)-Math.max(0,c*r-n)*1.5;if(!b||s>b.s)b={c,r,w,h,s}}return b||{c:Math.max(1,n),r:1,w:W,h:H,s:0}}
const dev=()=>{const a=cur();return a&&a.k==='find'&&filter===''?a:null}; // while a device is open, the wall shows only its cameras
const rest=()=>{if(dev())return dev().rel.slice(5).map(o=>o.c);const pin=new Set(focusCams().map(f=>f.c.id));return cams.filter(c=>!pin.has(c.id)&&(filter===''||(c.r&&c.r.id===filter)))};
function drawWall(){const w=$('wall'),S=$('screen'),list=rest(),N=list.length,W=S.clientWidth||1000,H=Math.max(200,S.clientHeight),small=matchMedia('(max-width:899px)').matches,mode=$('per').value,F=focusCams().length,open=!$('focus').hidden;
 const extra=open?(F?F+7:0)+2:0,own=F?F+4:0; // cells taken by the open alert: a lead picture of four, its facts in two, the map in four, its other pictures
 let g;S.classList.toggle('open',open);S.classList.toggle('flow',small);
 if(small){const c=Math.max(2,Math.floor((W+GAP)/(190+GAP)));per=mode==='all'?N:mode==='auto'?Math.min(N,c*4):Math.min(N,Math.max(+mode-F,c));g={c,w:(W-(c-1)*GAP)/c};S.style.gridTemplateRows=''}
 else{let n=mode==='all'||mode==='auto'?N:Math.min(N,Math.max(0,+mode-own));g=grid(n+extra,W,H,open,extra);if(mode!=='all')while(n>1&&Math.min(g.w,g.h*1.6)<MIN){n--;g=grid(n+extra,W,H,open,extra)}per=Math.min(n,g.c*g.r-extra);S.style.gridTemplateRows=`repeat(${g.r},minmax(0,1fr))`}
 S.style.gridTemplateColumns=`repeat(${g.c},minmax(0,1fr))`;S.classList.toggle('narrow',!small&&g.c<5);const tiny=g.w<150;
 pages=Math.max(1,Math.ceil(N/Math.max(per,1)));page=(page%pages+pages)%pages;
 shown=[...Array(Math.min(per,N))].map((_,i)=>list[(page*per+i)%N]);
 fill(w, shown.map(c=>pic(c,{cls:(tiny?'tiny':''),short:filter!=='',why:dev()?(dev().rel.find(o=>o.c===c)||{}).why:''})).join(''));stamp();shots();drawStat(N);drawRooms()}
function drawStat(N){const rot=pages>1,sec=+$('sec').value,r=filter!==''&&room(filter),where=dev()?'other cameras around this device':!r?(sel&&focusCams().length?'other cameras':'cameras'):`${sel&&focusCams().length?'other ':''}cameras in ${r.n}`;
 fill($('msg'), !cams.length?'<b>There are no cameras on the map yet.</b> Open the map to place them.':!N?(dev()?'These are all the cameras around this device.':'No other cameras here.'):rot?`<b>${shown.length} of ${N} ${esc(where)}</b> on screen. ${paused?'Rotation is paused.':`Every camera comes back within ${pages*sec} seconds.`}`:N===1?`<b>1 ${esc(where.replace('cameras','camera'))}</b> on screen.`:`<b>All ${N} ${esc(where)}</b> on screen.`);if(!foot.on&&cams.length){const s=document.createElement('span');s.className='plain';s.textContent=' Simple pictures: this browser can’t draw the realistic ones.';$('msg').append(s)}
 for(const i of['prev','next','pause','pg'])$(i).hidden=!rot;$('pg').textContent=`${page+1}/${pages}`;$('bar').style.visibility=rot?'visible':'hidden';miss()}
const onNow=()=>new Set(shown.map(c=>c.id).concat(focusCams().map(f=>f.c.id)));
function miss(){const on=onNow(),m=cams.find(c=>c.mv>now()&&!on.has(c.id)&&(filter===''||(c.r&&c.r.id===filter))),b=$('miss');b.hidden=!m;if(m){iconOn(b,'walk',`Movement off screen: ${name(m)}. Press to show it`);b.dataset.m=m.id}}
/* the small floor map, and the rooms under it */
/* row and rack numbers on the map: always for the rack or row of the open alert, and for all of them while the switch is on */
let nums=false;const NUMS='map-numbers';try{nums=localStorage.getItem(NUMS)==='1'}catch(e){}
const numsTip=()=>nums?'Hide row and rack numbers':'Show row and rack numbers';
function setNums(v){nums=v;try{localStorage.setItem(NUMS,v?'1':'0')}catch(e){}hideTip();drawRooms()}
/* a small sign with a name on it. k: metres in a pixel */
const sign=(c,x,y,t,s,k)=>{const n=v=>+v.toFixed(2),w=(t.length*s*.6+6)*k,h=(s+4)*k;return`<g class="${c}"><rect x="${n(x-w/2)}" y="${n(y-h/2)}" width="${n(w)}" height="${n(h)}" rx="${n(2*k)}"/><text x="${n(x)}" y="${n(y+s*.35*k)}" font-size="${n(s*k)}" text-anchor="middle">${esc(t)}</text></g>`};
function rowNums(i,k,hit,off){const n=v=>+v.toFixed(2),r=(i.ang||0)*Math.PI/180,up=Math.abs(Math.sin(r))>.9,deep=i.rd/k,s=Math.min(9,deep*.8),need=up?s+2:s*1.2+3,step=[1,2,5,10,20].find(q=>q*i.rw/k>=need)||50,len=i.n*i.rw,lo=inRackNo(i,0)<inRackNo(i,i.n-1)?0:i.n-1,dir=lo?-1:1,name=i.name||'',ns=Math.min(10,Math.max(8,deep-3)),nw=up?ns+4:name.length*ns*.6+6,ok=name&&nw*k<=len*.7,free=ok?nw*k:0;let o='';
 if(nums)for(let q=0;q<i.n;q++){const no=inRackNo(i,q),[x,y]=inAt(i,(q+.5)*i.rw-len/2,0);o+=`<rect class="rk" data-tip="${esc('Rack '+inRackTag(i,no))}" x="${n(-i.rw/2)}" y="${n(-i.rd/2)}" width="${n(i.rw)}" height="${n(i.rd)}" transform="translate(${n(x)} ${n(y)})${i.ang?` rotate(${i.ang})`:''}"/>`;
  const from=(Math.abs(q-lo)+.5)*i.rw,hw=len/2-(up?s*.5:s*.62+1)*k,[X,Y]=inAt(i,Math.max(-hw,Math.min(hw,(q+.5)*i.rw-len/2)),0);if(deep>=9&&no%step===0&&from-s*.6*k>=free&&!(off&&x>off[0]-s*.6*k&&x<off[1]+s*.6*k&&Math.abs(y-off[2])<off[3]))o+=`<text class="no" x="${n(X)}" y="${n(Y+s*.35*k)}" font-size="${n(s*k)}" text-anchor="middle">${String(no).padStart(2,'0')}</text>`}
 if(ok&&(nums||hit)){const[x,y]=inAt(i,dir*(nw*k/2-len/2),0);o+=sign('rw'+(hit?' hit':''),x,y,name,ns,k)}return o}
/* a floor plan w by h pixels large. The cameras of the open alert carry the numbers of their pictures, in discs of the given radius that move apart where they would overlap. */
function plan(w,h,px){const a=cur(),on=onNow(),W=inWalls(map.b),F=map.floor(mf),l=map.b.inside.filter(i=>i.f===mf),fc=focusCams(),k=Math.max((W[0]+2)/w,(W[1]+2)/h),R=px*k,n=v=>+v.toFixed(2);
 const all=alerts.concat(sel&&sel.q||[]).filter(q=>q.f===mf),box=(i,c,x='')=>`<path class="${c}" ${x}d="${inRect(-inSize(i)[0]/2,-inSize(i)[1]/2,...inSize(i))}" transform="translate(${i.x} ${i.y})${i.ang?` rotate(${i.ang})`:''}"/>`;
 const D=fc.map((q,i)=>({c:q.c,n:i+1,x:q.c.info.it.x,y:q.c.info.it.y})).filter(d=>d.c.f===mf),at=a&&a.f===mf&&a.x!=null?{x:a.x,y:a.y,fix:1}:null,P=at?[at,...D]:D;
 for(let t=0;t<60;t++)P.forEach((p,i)=>P.slice(i+1).forEach(q=>{let x=q.x-p.x,y=q.y-p.y,d=Math.hypot(x,y);const m=2*R+2*k-d;if(m<=0)return;if(d<.01){x=1;y=0;d=1}const s=p.fix?1:.5;q.x+=x/d*m*s;q.y+=y/d*m*s;if(!p.fix){p.x-=x/d*m*.5;p.y-=y/d*m*.5}}));
 const hitRow=at&&a.it?l.find(i=>i.id===a.it&&i.k==='racks'):null;
 const tip=(c,t)=>`data-cam="${esc(c.id)}" data-tip="${esc(t+name(c))}${c.off?', no picture':''}"`;
 const signOf=()=>{const t=K[a.k].m==='row'?(hitRow.name?/^row/i.test(hitRow.name)?hitRow.name:'Row '+hitRow.name:''):(hitRow.name?'':'Rack ')+inRackTag(hitRow,a.no),s=px<12?9:12,w=(t.length*s*.6+6)*k,x=at.x+(px*.8+3)*k+w/2;X=x+w/2>W[0]+.8?at.x-(px*.8+3)*k-w/2:x,m=(px*.8+1)*k;return t?{svg:sign('tag',X,at.y,t,s,k),off:[Math.min(at.x-m,X-w/2),Math.max(at.x+m,X+w/2),at.y,(s+6)*k]}:null},hs=hitRow&&signOf();
 return`<svg viewBox="-1 -1 ${W[0]+2} ${W[1]+2}" role="group" aria-label="Floor ${mf}: cameras and rooms"><path class="out" d="${inRect(0,0,W[0],W[1])}"/>`
 +l.filter(i=>i.k==='room').map(i=>box(i,'r'+(filter===i.id?' pick':'')+((px<12?alerts.some(q=>q.r===i.id):a&&a.k!=='find'&&a.r===i.id)?' hit':''),`data-r="${esc(i.id)}" data-tip="${esc((room(i.id)||{}).n||'')}" `)).join('')+l.filter(i=>i.k==='racks').map(i=>box(i,'k'+(i===hitRow?' hit':''))).join('')+l.filter(i=>CAM_UNIT[i.k]&&i.k!=='desk').map(i=>box(i,'u')).join('')
 +D.map(d=>`<path class="cone${d.n===1?' one':''}" data-cam="${esc(d.c.id)}" d="${F.shape(d.c.info.it)}"/>`).join('')+'<path class="cone hov" d="M0 0"/>'+l.filter(i=>i.k==='racks').map(i=>rowNums(i,k,i===hitRow,i===hitRow&&hs&&hs.off)).join('')
 +cams.filter(c=>c.f===mf&&!D.some(d=>d.c===c)).map(c=>`<g ${tip(c,'')} class="c${c.off?' off':on.has(c.id)?' on':''}" transform="translate(${c.info.it.x} ${c.info.it.y}) rotate(${c.info.it.ang})"><circle r="${n(9*k)}" fill="transparent"/><path transform="scale(${n(px*.62*k)})" d="M0 -.85L.62 .6H-.62z"/></g>`).join('')
 +all.filter(q=>px<12&&q.r&&inside(q)).map(q=>{const i=room(q.r).it;return`<g class="ppl" transform="translate(${i.x+i.w/2-1.7} ${i.y+i.d/2-1.6})"><title>${inside(q)} in the room by badge</title><circle r="1.35"/><path d="M0 -.85a.42 .42 0 1 1 0 .84a.42 .42 0 1 1 0 -.84zM-.72 .85a.72 .72 0 0 1 1.44 0z"/></g>`}).join('')
 +all.filter(q=>q.x!=null&&q!==a).map(q=>`<circle class="spot" cx="${q.x}" cy="${q.y}" r="${n(4*k)}"/>`).join('')+(at?`<g class="spot now" transform="translate(${at.x} ${at.y})"><circle r="${n(px*.8*k)}"/><path d="M0 ${n(-px*.42*k)}V${n(px*.08*k)}M0 ${n(px*.4*k)}v.01" stroke-width="${n(2*k)}"/></g>`:'')+(hs?hs.svg:'')
 +D.map(d=>{const i=d.c.info.it;return(Math.hypot(d.x-i.x,d.y-i.y)>R*.5?`<path class="ldr" stroke-width="${n(1.5*k)}" d="M${n(i.x)} ${n(i.y)}L${n(d.x)} ${n(d.y)}"/>`:'')+`<g ${tip(d.c,`${d.n}. `)} class="c fc${d.c.off?' off':''}" transform="translate(${n(d.x)} ${n(d.y)})"><circle r="${n(R)}"/><text text-anchor="middle" y="${n(R*.4)}" font-size="${n(R*1.15)}" font-weight="700">${d.n}</text></g>`}).join('')+'</svg>'}
/* pointing at a picture lights up its camera on the maps, with what it sees, and the other way round */
let litId='';
function lit(id){litId=id;const c=byId[id];document.querySelectorAll('.lit').forEach(e=>e.classList.remove('lit'));if(c)document.querySelectorAll('[data-cam]').forEach(e=>{if(e.dataset.cam===id)e.classList.add('lit')});document.querySelectorAll('.cone.hov').forEach(p=>p.setAttribute('d',c&&c.f===mf&&!focusCams().some(q=>q.c===c)?map.floor(mf).shape(c.info.it):'M0 0'))}
function drawRooms(){const fl=floors();if(!fl.includes(mf))mf=fl[0]||1;const fc=focusCams();
 fill($('fl'), fl.length>1?fl.map(f=>`<button data-f="${f}" aria-pressed="${f===mf}" aria-label="Floor ${f}">${f}</button>`).join(''):fl[0]>1?`<span class="sm one">Floor ${fl[0]}</span>`:'');
 $('nums').setAttribute('aria-pressed',nums);$('nums').setAttribute('aria-label',numsTip());$('nums').dataset.tip=numsTip();
 fill($('mini'),plan(300,280,8));if($('imap'))fill($('imap'),plan($('imap').clientWidth||560,$('imap').clientHeight||420,12)+`<button type="button" class="ib nums" data-nums aria-pressed="${nums}" aria-label="${numsTip()}" data-tip="${numsTip()}">${ic('hash')}</button>`
  +[...new Set(fc.map(q=>q.c.f))].filter(f=>f!==mf).map(f=>`<button type="button" class="ofl" data-f="${f}" aria-label="Show floor ${f}: camera ${fc.map((q,i)=>q.c.f===f?i+1:0).filter(Boolean).join(', ')}" data-tip="Show floor ${f}">${fc.map((q,i)=>q.c.f===f?`<b>${i+1}</b>`:'').join('')}Floor ${f}</button>`).join(''));
 fill($('rooms'), rooms.filter(r=>r.f===mf).sort((p,q)=>(q.cams>0)-(p.cams>0)).map(r=>{const n=alerts.filter(q=>q.r===r.id).length;return`<button class="rm ${n?'hit':''}" data-r="${esc(r.id)}" aria-pressed="${filter===r.id}"${r.cams?'':' disabled'}><b>${esc(r.n)}</b><span class="sm">${r.cams?`${r.cams} camera${r.cams>1?'s':''}`:'No camera'}${n?', alert':''}</span></button>`}).join('')||'<p class="sm">No rooms are drawn on this floor yet.</p>');lit(litId)}
function drawAlerts(){const l=alerts.filter(a=>!srcF||K[a.k].s===srcF).sort((x,y)=>RANK[K[y.k].sev]-RANK[K[x.k].sev]||y.t-x.t);fill($('side'),ic('bell')+(alerts.length?`<span class="n${alerts.some(a=>K[a.k].sev==='Critical')?' hot':''}">${alerts.length}</span>`:''));$('side').setAttribute('aria-label',`Alerts, ${alerts.length} open`);$('side').dataset.tip=`Alerts, ${alerts.length} open`;
 fill($('src'), [['','list','All alerts'],['sys','rack',SRC.sys],['site','sensor',SRC.site],['ppl','people',SRC.ppl]].map(([k,i,t])=>`<button class="ib" data-s="${k}" aria-pressed="${srcF===k}" aria-label="${t}" data-tip="${t}">${ic(i)}</button>`).join(''));
 fill($('alerts'), l.map(a=>{const d=K[a.k],n=inside(a);return`<button class="al${a.seen?'':' fresh'}" data-a="${a.id}" aria-pressed="${!!(sel&&sel.a===a.id)}" data-tip="${esc(`${d.sev}${a.seen?'':', new'}. ${SRC[d.s]}${n?`. ${n} in the room`:''}`)}"><span class="${d.sev}">${ic(SEV[d.sev])}<i class="vh">${d.sev}${a.seen?'':', new'}:</i></span><span class="tx"><b>${esc(d.t)}</b><small>${d.m==='soft'?SRC[d.s]:esc(place(a))}</small></span><span class="rt"><small>${hm(a.t)}</small>${n?`<span class="inr">${ic('person')}${n}<i class="vh"> in the room</i></span>`:''}</span></button>`}).join('')||`<p class="sm">${alerts.length?'None from this source':'No open alerts'}</p>`)}
function stamp(){const t=hms(now()),a=cur();document.querySelectorAll('.cam .ts').forEach(e=>e.textContent=e.closest('.big')&&back&&a?hms(a.t+back*6e4):t)}
function draw(){drawAlerts();drawFocus();drawWall()}
/* ---------- controls */
$('send').onclick=()=>fire($('kind').value);
$('alerts').onclick=e=>{const b=e.target.closest('[data-a]');if(b){choose({a:+b.dataset.a});draw()}};
$('src').onclick=e=>{const b=e.target.closest('[data-s]');if(b){srcF=b.dataset.s;drawAlerts()}};
const openCam=e=>{const b=e.target.closest('[data-cam]');if(b&&!(sel&&sel.c===b.dataset.cam)){choose({c:b.dataset.cam});draw();return true}return!!b};
$('rsec').onclick=e=>{if(e.target.closest('[data-nums]')){setNums(!nums);return}const f=e.target.closest('[data-f]');if(f){mf=+f.dataset.f;drawRooms();return}if(openCam(e))return;const b=e.target.closest('[data-r]');if(b&&!b.disabled){const r=b.dataset.r;if(!room(r).cams)return;filter=filter===r?'':r;page=0;left=+$('sec').value;drawWall()}};
document.querySelector('main').addEventListener('click',e=>{if(e.target.closest('#imap [data-nums]')){setNums(!nums);const b=document.querySelector('#imap [data-nums]');if(b)b.focus();return}const f=e.target.closest('#imap [data-f]');if(f){mf=+f.dataset.f;hideTip();drawRooms();const b=document.querySelector('#imap [data-f]');if(b)b.focus()}else openCam(e)});
for(const t of['pointerover','focusin'])$('body').addEventListener(t,e=>{const b=e.target.closest('[data-cam]'),i=b?b.dataset.cam:'';if(i!==litId)lit(i)});$('body').addEventListener('pointerleave',()=>lit(''));
/* ---------- find a device: from the text to a name, from the name to a room and rack, from there to the cameras */
let asked=0;
function findMsg(t,bad,more){const p=$('fmsg');p.hidden=!t;p.className=bad?'bad':'';fill(p,esc(t)+(more||''))}
function openDevice(r){const L=self.DEVICE_LOOKUP,p=placeDevice(map.b.inside,r),said=[r.room,r.rack&&'rack '+r.rack].filter(Boolean).join(', '),a={k:'find',id:0,t:now(),d:r.name,res:r,r:null,it:null,f:null,src:r.src?`Room and rack from ${r.src}`:L?'Room and rack from your device website':'Room and rack from the made-up list'};
 if(p.none){findMsg(p.manyRooms?`${r.name} is in ${said}, but more than one place on the map has that name.`:`${r.name} is in ${said}, but the map has no such place. Check the names on the map.`,true);return false}
 if(p.it)spot(a,p.it,p.no);else Object.assign(a,{r:p.room.id,f:p.room.f,x:p.room.x,y:p.room.y});
 records(a);filter='';choose({q:a});
 findMsg(p.noRack?`The map has no rack ${r.rack} in ${inName(p.room)}, so these are the cameras of the whole room.`:p.noRoom?`The map has no room called ${r.room}, so this is the only rack ${r.rack} on it.`:p.many?`More than one rack ${r.rack} is drawn in that room. This is the first.`:'');return true}
async function find(){const n=++asked;await devicesReady;if(n!==asked)return;const l=deviceNames($('dev').value,self.DEVICE_LOOKUP&&self.DEVICE_LOOKUP.names,deviceList.map);
 if(!l.length){findMsg($('dev').value.trim()?'There is no device name in this text. Type the name on its own.':'Type a device name, or paste an alert.',true);return}
 $('go').disabled=true;findMsg(`Looking for ${l[0]}`);let r=null,err='';try{r=await findDevice(l,map.b.inside)}catch(e){err=e.message||'The lookup did not work.'}
 if(n!==asked)return;$('go').disabled=false;
 if(err)findMsg(err,true);
 else if(!r){const like=l.length>1?[]:likeDevice(l[0]),st=lookupState(),bt=(d,t)=>`<button type="button" ${d}>${esc(t)}</button>`;findMsg((l.length>1?`None of these is a known device: ${l.join(', ')}.`:`${l[0]} is not a known device.`)+(st?' '+st:'')+(like.length?' Close to it:':''),true,like.map(x=>bt(`data-dev="${esc(x)}"`,x)).join('')+(location.protocol==='file:'&&!deviceList.map?bt('data-csv','Choose devices.csv'):''))}
 else if(openDevice(r)){const o=l.filter(x=>x!==r.name&&x.split('.')[0]!==r.name);if(o.length&&$('fmsg').hidden)findMsg('Also in the text:',false,o.map(x=>`<button type="button" data-dev="${esc(x)}">${esc(x)}</button>`).join(''));$('say').textContent=`${r.name}: ${place(cur())}`;draw()}}
$('find').onsubmit=e=>{e.preventDefault();find()};
$('dev').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();find()}};
$('fmsg').onclick=e=>{const b=e.target.closest('[data-dev]');if(b){$('dev').value=b.dataset.dev;find()}
 if(e.target.closest('[data-csv]')){const i=document.createElement('input');i.type='file';i.accept='.csv,.txt';i.onchange=async()=>{const f=i.files[0];if(!f)return;useDevices(fileText(await f.arrayBuffer()));hint();if(deviceList.error)findMsg(deviceList.error,true,'<button type="button" data-csv>Choose another file</button>');else find()};i.click()}};
function hint(){const i=map.b.inside.find(i=>i.k==='racks'&&i.name)||map.b.inside.find(i=>i.k==='racks');$('dev').placeholder='Device or alert';$('dev').dataset.tip='Type a device name, or paste an alert'+(!self.DEVICE_LOOKUP&&!deviceList.map&&i?`, like ${sampleDevice(i,inRackNo(i,Math.min(6,i.n-1)),'switch')}`:'')}
$('per').onchange=()=>{page=0;drawWall()};$('sec').onchange=()=>{left=+$('sec').value;drawWall()};
const go=n=>{page+=n;left=+$('sec').value;drawWall()};$('prev').onclick=()=>go(-1);$('next').onclick=()=>go(1);
$('pause').onclick=()=>{paused=!paused;iconOn($('pause'),paused?'play':'pause',paused?'Start changing cameras again':'Stop changing cameras');showTip($('pause'));drawWall()};
const setHold=v=>{hold=v;$('hold').setAttribute('aria-pressed',hold);$('held').hidden=!hold;$('say').textContent=hold?'New alerts will wait in the list':'New alerts can change the view'};
$('hold').onclick=()=>setHold(!hold);$('held').onclick=()=>{setHold(false);hideTip();$('more').focus()};
const setWall=v=>{document.body.classList.toggle('wallmode',v);openMenu(false);drawWall();(v?$('unwall'):$('more')).focus()};$('wm').onclick=()=>setWall(true);$('unwall').onclick=()=>setWall(false);
const flip=(b,box)=>{$(b).onclick=()=>{const o=$(box).hidden;$(box).hidden=!o;$(b).setAttribute('aria-expanded',o)}};flip('try','tryit');flip('rl','rooms');
/* the settings menu */
const openMenu=v=>{$('menu').hidden=!v;$('more').setAttribute('aria-expanded',v)};$('more').onclick=()=>{hideTip();openMenu($('menu').hidden)};
document.addEventListener('pointerdown',e=>{if(!$('menu').hidden&&!e.target.closest('#mbox'))openMenu(false)});
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!$('menu').hidden){openMenu(false);$('more').focus()}else if(document.body.classList.contains('wallmode'))setWall(false)});
/* camera names: on hover, or always for those who switch them on */
const NAMES='camera-names',setNames=v=>{document.body.classList.toggle('names',v);$('names').setAttribute('aria-pressed',v)};try{setNames(localStorage.getItem(NAMES)==='1')}catch(e){}
$('names').onclick=()=>{const v=!document.body.classList.contains('names');setNames(v);try{localStorage.setItem(NAMES,v?'1':'0')}catch(e){}};
$('side').onclick=()=>{const o=document.body.classList.toggle('sided');$('side').setAttribute('aria-pressed',o);drawWall()};
/* dark or light: as the computer has it, until someone picks one here */
const THEME='camera-theme',root=document.documentElement,sysDark=matchMedia('(prefers-color-scheme: dark)');
const isDark=()=>root.dataset.theme?root.dataset.theme==='dark':sysDark.matches,themeName=()=>iconOn($('theme'),isDark()?'sun':'moon',isDark()?'Light view':'Dark view');
try{const t=localStorage.getItem(THEME);if(t==='dark'||t==='light')root.dataset.theme=t}catch(e){}
$('theme').onclick=()=>{root.dataset.theme=isDark()?'light':'dark';try{localStorage.setItem(THEME,root.dataset.theme)}catch(e){}themeName();showTip($('theme'))};
if(sysDark.addEventListener)sysDark.addEventListener('change',themeName);new MutationObserver(themeName).observe(root,{attributes:true,attributeFilter:['data-theme']});themeName();
$('miss').onclick=()=>{const i=rest().findIndex(c=>c.id===$('miss').dataset.m);if(i>=0){page=Math.floor(i/per);left=+$('sec').value;drawWall()}};
/* ---------- the two views: #cameras and #map */
let dirtyMap=false;map.listeners.push(()=>{dirtyMap=true});
function fromMap(){build();const has=id=>map.b.inside.some(i=>i.id===id);
 alerts=alerts.filter(a=>(!a.it||(has(a.it)&&(a.no===undefined||[...Array(item(a.it).n)].some((_,i)=>inRackNo(item(a.it),i)===a.no))))&&(!a.r||room(a.r)));
 alerts.forEach(a=>{if(a.it)spot(a,item(a.it),a.no);if(a.k==='cam'&&byId[a.it])byId[a.it].off=true;a.rel=related(a)});
 acc=acc.filter(q=>has(q.door));
 cams.forEach(c=>{if(c.off&&!alerts.some(a=>a.k==='cam'&&a.it===c.id))c.off=false});
 if(filter!==''&&!room(filter))filter='';if(sel&&sel.q&&!openDevice(sel.q.res))choose(null);if(sel&&!cur()&&!(sel.c&&byId[sel.c]))choose(null);hint()}
function route(){const m=location.hash==='#map';document.body.classList.toggle('mapping',m);for(const[i,v]of[['tcam',!m],['tmap',m]]){if(v)$(i).setAttribute('aria-current','page');else $(i).removeAttribute('aria-current')}
 map.show(m);if(!m){if(dirtyMap){dirtyMap=false;fromMap()}draw();foot.kick()}}
addEventListener('hashchange',route);
/* ---------- time: clock, rotation, sample movement */
/* the demo: with the wall open and no alert on it for this many seconds, a sample alert comes in by itself. The next one waits until this one is closed. 0 turns it off. */
const DEMO=20,DEMOS=['dev','temp','pow','door','leak','smoke','call','many'];let demoFor=0,demoNo=0;
function demo(){if(!DEMO||!cams.length||hold||sel||!$('menu').hidden||$('dev').value.trim()||alerts.some(a=>K[a.k].m!=='soft')){demoFor=0;return}if(++demoFor>=DEMO){demoFor=0;fire(DEMOS[demoNo++%DEMOS.length])}}
function tick(){turn++;$('clock').textContent=hms(now());if(document.body.classList.contains('mapping')){demoFor=0;return}stamp();demo();
 if(turn%9===2){const c=pick(cams.filter(c=>!c.off));if(c){c.mv=now()+12e3;c.moved=now()}}
 let dirty=false;cams.forEach(c=>{const m=c.mv>now();if(m!==!!c.was){c.was=m;dirty=true}});
 if(pages>1&&!paused){left--;if(left<=0){left=+$('sec').value;page++;dirty=true}}
 const s=+$('sec').value;document.querySelector('#bar i').style.width=pages>1&&!paused?`${(1-left/s)*100}%`:'0';
 if(dirty){const f=document.activeElement&&document.activeElement.closest?document.activeElement.closest('main [data-cam]'):null,k=f&&f.dataset.cam;drawWall();if(back===0&&$('big')&&sel)upBig();if(k){const b=[...document.querySelectorAll('main [data-cam]')].find(q=>q.dataset.cam===k);if(b)b.focus()}}else miss()}
if(map.fileError){const p=document.createElement('p');p.className='gap w';p.textContent=map.fileError;$('body').before(p)}
/* which version this is, and whether all files are from the same one */
const VERSION='2026-12-30.1451',verOf=v=>String(v||'').replace(/["'\s]/g,''),vers=[root.dataset.version,typeof FT_VERSION==='undefined'?'':FT_VERSION,getComputedStyle(root).getPropertyValue('--version')].map(verOf);
$('ver').textContent=`Version ${VERSION}`;
function note(t){const n=$('note');n.hidden=!t;fill(n,t?`${esc(t)}<button type="button" id="gotit">Hide</button>`:'');if(t)$('gotit').onclick=()=>note('')}
if(vers.some(v=>v!==VERSION))note('Some files of this page are from an older version. Reload with Ctrl+Shift+R (Cmd+Shift+R on a Mac). If this stays, replace the whole folder and keep only your maps folder.');
else if(!foot.on&&cams0())note(SIMPLE);
build();hint();devicesReady.then(hint);alerts=[{id:++aid,k:'soft',t:now()-11*6e4,seen:true,r:null,it:null,f:null}];
route();$('clock').textContent=hms(now());setInterval(tick,1000);
let rz;const ro=new ResizeObserver(()=>{clearTimeout(rz);rz=setTimeout(()=>{if(!document.body.classList.contains('mapping'))drawWall()},60)});ro.observe($('screen'));
}
