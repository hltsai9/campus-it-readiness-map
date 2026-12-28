// The camera wall: every camera of the map on screen or in turn, and the right ones in front when an alert comes in.
{
const $=i=>document.getElementById(i),esc=h;
/* ---------- drawn camera pictures, in place of real video */
const aisle=(floor,wall,led,extra='')=>{let s=`<path d="M0 0h160v90H0z" fill="${wall}"/><path d="M0 90h160L94 47H66z" fill="${floor}"/><path d="M74 0h12l-4 28h-4z" fill="#dfe7ef"/><path d="M66 28h28v19H66z" fill="#56637a"/>`;const X=[0,24,40,51,59,66],T=[2,12,18,23,26,28],B=[88,74,64,57,51,47];
for(let i=0;i<5;i++){const a=X[i],b=X[i+1];s+=`<path d="M${a} ${T[i]}L${b} ${T[i+1]}V${B[i+1]}L${a} ${B[i]}zM${160-a} ${T[i]}L${160-b} ${T[i+1]}V${B[i+1]}L${160-a} ${B[i]}z" fill="#141a26" stroke="#3c475b" stroke-width=".7"/>`;for(const k of[.2,.4,.6,.8]){const y=(T[i]+T[i+1])/2+((B[i]+B[i+1])/2-(T[i]+T[i+1])/2)*k;s+=`<circle cx="${(a+b)/2}" cy="${y}" r="${1-.13*i}" fill="${led}"/><circle cx="${160-(a+b)/2}" cy="${y}" r="${1-.13*i}" fill="${led}"/>`}}return s+extra};
const bg=(w,f)=>`<path d="M0 0h160v66H0z" fill="${w}"/><path d="M0 66h160v24H0z" fill="${f}"/>`;
const S={front:aisle('#46536a','#2b3548','#69d3a6'),back:aisle('#5a4a4c','#352c33','#f0b46a','<path d="M24 14L51 24M136 14L109 24" stroke="#d98b4a" stroke-width="1.6"/>'),network:aisle('#3f5a58','#24383a','#7fd0f5','<path d="M10 6L60 27M150 6L100 27" stroke="#e7c64f" stroke-width="1.6"/>'),
door:bg('#4c586d','#66738a')+'<path d="M56 14h48v54H56z" fill="#93a1b7" stroke="#cfd8e4" stroke-width="1.5"/><path d="M62 20h36v18H62z" fill="#5b687e"/><circle cx="98" cy="46" r="2" fill="#333e50"/><path d="M44 36h7v11h-7z" fill="#69d3a6"/>',
open:bg('#4c586d','#66738a')+'<path d="M56 14h48v54H56z" fill="#121824" stroke="#cfd8e4" stroke-width="1.5"/><path d="M104 14l22 8v56l-22-10z" fill="#93a1b7" stroke="#cfd8e4"/><path d="M44 36h7v11h-7z" fill="#ffb347"/>',
power:bg('#5a5344','#746b56')+[0,1,2,3].map(i=>`<path d="M${10+i*36} 16h31v54h-31z" fill="#dcd2b6" stroke="#8a7f61"/><path d="M${15+i*36} 22h21v9h-21z" fill="#26352d"/><circle cx="${26+i*36}" cy="42" r="2.4" fill="#4dbb8a"/><path d="M${15+i*36} 52h21M${15+i*36} 57h21M${15+i*36} 62h21" stroke="#a3987a"/>`).join(''),
battery:bg('#4e5144','#67694f')+[12,34,56].map(y=>`<path d="M8 ${y+15}h144v3H8z" fill="#2b2f27"/>`+[...Array(9)].map((_,i)=>`<path d="M${11+i*16} ${y}h13v15h-13z" fill="#38424f" stroke="#8c98a8" stroke-width=".7"/><path d="M${13+i*16} ${y-2}h3v2h-3zm6 0h3v2h-3z" fill="${'#d0574f'}"/>`).join('')).join(''),
cool:bg('#3d4d5e','#566779')+[0,1,2].map(i=>`<path d="M${9+i*49} 10h43v62h-43z" fill="#cdd8e2" stroke="#8597aa"/><circle cx="${30+i*49}" cy="34" r="15" fill="#92a7bd" stroke="#596d82" stroke-width="1.5"/><path d="M${30+i*49} 20v28M${16+i*49} 34h28" stroke="#596d82" stroke-width="1.5"/><path d="M${15+i*49} 57h31M${15+i*49} 62h31" stroke="#8597aa"/>`).join(''),
load:bg('#59606b','#7b828c')+'<path d="M38 8h84v60H38z" fill="#a9b1bd"/><path d="M38 18h84M38 28h84M38 38h84M38 48h84M38 58h84" stroke="#828b99"/><path d="M8 50h22v20H8zM128 44h24v26h-24z" fill="#b08a5c" stroke="#7c5f3c"/><path d="M8 58h22M140 44v26" stroke="#7c5f3c"/>',
plain:bg('#5b6579','#79849a')+'<path d="M14 12h38v26H14z" fill="#8fa3ba" stroke="#c4cedc"/><path d="M33 12v26" stroke="#c4cedc"/><path d="M20 60h50v4H20zM24 64h4v18h-4zM62 64h4v18h-4zM92 54h54v4H92zM96 58h4v20h-4zM138 58h4v20h-4z" fill="#3a4458"/><path d="M36 46h20v12H36zM108 41h20v11h-20z" fill="#1d2636" stroke="#c4cedc"/>',
corr:'<path d="M0 0h160v90H0z" fill="#69768c"/><path d="M0 90h160L98 52H62z" fill="#8a96aa"/><path d="M0 0h160L98 24H62z" fill="#515d72"/><path d="M62 24h36v28H62z" fill="#a5b0c1"/><path d="M12 12l22 9v44l-22 11zM148 12l-22 9v44l22 11z" fill="#8492a8" stroke="#c4cedc"/><path d="M76 2h8l-2 18h-4z" fill="#eef3f8"/>'};
$('defs').innerHTML=Object.entries(S).map(([k,v])=>`<symbol id="s-${k}" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice">${v}</symbol>`).join('')+'<symbol id="s-dend" viewBox="0 0 160 90"><path d="M74 31h12v16H74z" fill="#93a1b7" stroke="#e6ecf4" stroke-width=".8"/><path d="M76 33h8v5h-8z" fill="#5b687e"/><path d="M70 38h2v3h-2z" fill="#69d3a6"/></symbol><symbol id="s-oend" viewBox="0 0 160 90"><path d="M74 31h12v16H74z" fill="#0c111b" stroke="#e6ecf4" stroke-width=".8"/><path d="M86 31l5 2v16l-5-2z" fill="#93a1b7" stroke="#e6ecf4" stroke-width=".5"/><path d="M70 38h2v3h-2z" fill="#ffb347"/></symbol><symbol id="s-man" viewBox="0 0 160 90"><path d="M69 84h22v3H69z" fill="#000" opacity=".3"/><circle cx="80" cy="40" r="5" fill="#d9a878"/><path d="M74 38a6 6 0 0112 0z" fill="#fff"/><path d="M72 47h16l-1 19h-3l-1 19h-3l0-16-1 16h-3l-1-19h-2z" fill="#28407c"/><path d="M73 47h14v14H73z" fill="#e8ef54"/><path d="M73 53h14" stroke="#fff" stroke-width="2"/></symbol>';
/* ---------- rooms and cameras come from the map */
const map=new CamMap($('map'));self.cameraMap=map;
let cams=[],rooms=[],byId={};
const floors=()=>[...new Set(map.b.inside.map(i=>i.f))].filter(f=>f<=map.b.floors).sort((a,b)=>a-b);
const item=id=>map.b.inside.find(i=>i.id===id);
function build(){const old=byId,many=map.b.floors>1;rooms=[];cams=[];byId={};
 floors().forEach(f=>{map.b.inside.filter(i=>i.f===f&&i.k==='room').forEach(i=>rooms.push({id:i.id,f,it:i,n:inName(i),cams:0}))});
 const cnt={};rooms.forEach(r=>(cnt[r.n]=cnt[r.n]||[]).push(r));Object.values(cnt).forEach(l=>{if(l.length>1){const fl=new Set(l.map(r=>r.f)).size===l.length;l.forEach((r,i)=>r.n+=fl?`, floor ${r.f}`:` ${i+1}`)}});
 floors().forEach(f=>map.floor(f).cams.forEach(c=>{const o=old[c.id]||{moved:0,mv:0,off:false},r=c.room&&rooms.find(r=>r.id===c.room.id);if(r)r.cams++;
  const n={id:c.id,f,r:r||null,l:c.label,v:c.pic,info:c,moved:o.moved,mv:o.mv,off:o.off};cams.push(n);byId[c.id]=n}));
 const ord=r=>r?rooms.indexOf(r):1e3;cams=cams.map((c,i)=>[c,i]).sort((a,b)=>ord(a[0].r)-ord(b[0].r)||a[1]-b[1]).map(x=>x[0])}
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
$('kind').innerHTML=Object.entries(SRC).map(([s,l])=>`<optgroup label="${l}">`+Object.entries(K).filter(e=>e[1].s===s).map(([k,v])=>`<option value="${k}">${v.n}</option>`).join('')+'</optgroup>').join('');
const RANK={Critical:3,Major:2,Minor:1};
let alerts=[],aid=0,sel=null,hold=false,paused=false,page=0,left=10,filter='',srcF='',back=0,shown=[],per=1,pages=1,turn=0,mf=1;
const now=()=>Date.now(),hm=t=>new Date(t).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}),hms=t=>new Date(t).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit'});
const pick=a=>a[Math.floor(Math.random()*a.length)],cur=()=>sel&&sel.a?alerts.find(x=>x.id===sel.a):null;
const live=l=>{const s=l.filter(i=>i.f<=map.b.floors),r=s.filter(i=>{const m=inRoomAt(map.b.inside.filter(q=>q.f===i.f),i.x,i.y);return m});return r.length?r:s};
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
 records(a);alerts.unshift(a);const c=cur();
 if(d.m==='soft'){if(!sel&&!hold)a.seen=true}
 else if(!hold&&(!c||RANK[d.sev]>=RANK[K[c.k].sev]))choose({a:a.id});
 $('say').textContent=`New alert: ${d.t}`;draw()}
function place(a){const d=K[a.k],r=a.r&&room(a.r),i=a.it&&item(a.it),n=r?r.n:a.f?`Floor ${a.f}`:'';if(d.m==='soft')return'No place needed';if(!a.f)return'Location unknown';
 if(i&&i.k==='racks')return`${n}, ${d.m==='row'?inName(i).toLowerCase().replace(/^row (.*)/,(m,x)=>'row '+(i.name||x)):'rack '+inRackTag(i,a.no)}`;if(i&&i.k==='camera')return byId[i.id]?name(byId[i.id]):n;return i&&i.k==='door'?`${n}, ${doorName(i)}`:i&&i.name?`${n}, ${i.name}`:n}
function how(a){return a.picked?'Room picked by 1st line, still to be confirmed':{rack:'The alert named the rack',row:'All of them are in one row',name:'Rack found by name in the rack list',none:'The alert named no place',soft:'Software only, so the cameras stay as they are',sensor:'The sensor’s place is known',room:'The sensor’s place is known',told:'The caller said where they are',cam:'The camera’s place is on the map'}[K[a.k].m]}
/* which cameras come to the front, and why: worked out from what each camera sees on the map */
function related(a){const d=K[a.k],out=[],R=a.r,F=a.f?map.floor(a.f):null;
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
function choose(s){sel=s;back=0;page=0;left=+$('sec').value;const a=cur();if(a){a.seen=true;a.rel=related(a);if(a.f)mf=a.f}else if(s&&s.c&&byId[s.c])mf=byId[s.c].f}
/* ---------- drawing */
function pic(c,o={}){const man=o.man??(c.mv>now()),v=o.open&&c.v==='door'?'open':c.v;
 return`<button class="cam ${o.cls||''}" data-cam="${esc(c.id)}" aria-label="${esc(name(c))}${c.off?', no picture':''}${man?', someone moving':''}">${c.off?'<svg viewBox="0 0 160 90"><path d="M0 0h160v90H0z" fill="#20242f"/><text x="80" y="49" fill="#c9ccd8" font-size="11" text-anchor="middle">No picture</text></svg>':`<svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><use href="#s-${v}"/>${/front|back|network/.test(c.v)&&Object.keys(c.info.doors).length?`<use href="#s-${o.open?'oend':'dend'}"/>`:''}${man?`<g class="walk"><use href="#s-man" width="160" height="90"/></g>`:''}</svg>`}${o.why?`<span class="why">${esc(o.why)}</span>`:o.rec?`<span class="rec">${esc(o.rec)}</span>`:man?'<span class="mv">Movement</span>':''}${o.nots?'':'<span class="ts"></span>'}<span class="nm">${esc(o.short?c.l:rn(c)+' · '+c.l)}</span></button>`}
function focusCams(){if(!sel)return[];if(sel.c){const c=byId[sel.c];return c?[{c,why:''},...cams.filter(x=>x!==c&&x.r&&x.r===c.r).slice(0,4).map(c=>({c,why:'Same room'}))]:[]}const a=cur();return a?a.rel:[]}
function bigPic(){const f=focusCams();if(!f.length)return'';const a=cur(),d=a&&K[a.k];let man,open=false,rec='';
 if(a){const lv=back===0,w=d.who;man=lv?(f[0].c.mv>now()||!!(w&&w[1]===0)):!!(w&&back>=w[0]&&back<=w[1]);open=d.open&&Object.keys(f[0].c.info.doors).length&&(lv||back>=d.ev[0][0]);rec=lv?'Live':`Recorded, ${-back} min before the alert`}
 return pic(f[0].c,{cls:'big'+(a?' hot':''),man,open,rec:rec||'Live'})}
const evText=(a,l,p)=>!p||!a.per?l:l==='Door opened, not closed'?`${a.per} went in, door left open`:`${a.per} went in`;
const ago=(t,a)=>{const m=Math.round((a.t-t)/6e4);return m<1?'just before':`${m} min before`};
const whoLine=(o,a,t)=>o.in?`in ${hm(o.in)}, ${ago(o.in,a)}${o.out?`, out ${hm(o.out)}`:''}`:`refused at ${hm(o.no)}, ${ago(o.no,a)}`;
function whoText(a){const r=room(a.r);if(!r)return'Who went in: room not known';const w=wentIn(r,a.t);return!w.doors?`Who went in: no door on the map leads into ${r.n}`:`Who went into ${r.n} in the hour before (badge records):\n${w.list.map(o=>`- ${o.who}, ${o.team}: ${whoLine(o,a)}${o.in&&!o.out?', in the room when the alert came in':''}`).join('\n')||'- nobody'}`}
/* the row of people. The slider moves it back in time too. */
function drawWho(){const el=$('who'),a=cur();if(!el||!a)return;const r=room(a.r),t=a.t+back*6e4;if(!r){el.innerHTML='';return}const w=wentIn(r,t),ins=w.list.filter(o=>o.in&&!o.out),mv=back===0&&!ins.length&&w.doors&&cams.find(c=>c.r===r&&c.mv>now());
 const card=o=>`<div class="pp${o.in&&!o.out?' in':o.no&&!o.in?' no':''}"><b>${esc(o.who)}</b> <span class="sm">${esc(o.team)}</span><span class="tag">${o.in&&!o.out?'In the room':o.in?'Left before':'Refused'}</span><small>${whoLine(o,a)} · ${esc(doorName(item(o.in?o.door:o.nodoor)))}</small></div>`;
 el.innerHTML=!w.doors?`<p class="sm">No door on the map leads into ${esc(r.n)}, so badge records can’t be matched to it.</p>`
 :`<p class="${ins.length?'inn':''}"><b>${ins.length?`${ins.length} ${ins.length>1?'people':'person'} in the room`:'Nobody in the room'}</b><span class="sm">${back?`${-back} min before the alert`:'When the alert came in'}, by badge</span></p>`+w.list.map(card).join('')+(mv?'<p class="gap">A camera in this room sees movement, but nobody badged in.</p>':'')}
const inside=a=>{const r=a.r&&room(a.r);return r?wentIn(r,a.t).list.filter(o=>o.in&&!o.out).length:0};
function drawFocus(){const el=$('focus'),f=focusCams(),a=cur();
 if(!sel||(!a&&!f.length)){el.hidden=true;el.innerHTML='';return}el.hidden=false;const d=a&&K[a.k];
 let x=`<div class="fh"><div><h2>${a?`<span class="${d.sev}">${d.sev}:</span> ${esc(d.t)}`:esc(name(f[0].c))}</h2><p class="sm">${a?`<b class="pl">${esc(place(a))}</b> · ${hm(a.t)} · ${esc(d.d)} · ${esc(how(a))}`:'You opened this camera. The rest stay on screen below.'}</p></div>${a?'<button id="copy">Copy details</button><button id="done">Close alert</button>':''}<button id="all">Back to all cameras</button></div>`;
 if(a&&a.k==='smoke')x+='<div class="ask"><b>Follow your emergency procedure first. The cameras only help you see.</b></div>';
 if(a&&a.miss)x+=`<p class="gap">${a.it&&item(a.it).k==='racks'?'No working camera sees the front of this rack, so this is the next best view.':'No working camera sees this spot, so this is the closest one.'}</p>`;
 if(a&&!a.f&&d.m==='none')x+=`<div class="ask"><b>Which room is this device in?</b>${rooms.filter(r=>r.cams).map(r=>`<button data-pick="${esc(r.id)}">${esc(r.n)}</button>`).join('')}</div>`;
 if(a&&a.r)x+='<div id="who"></div>';
 if(f.length)x+=`<div class="pics"><div id="big">${bigPic()}</div><div class="rel">${f.slice(1).map(({c,why})=>pic(c,{why,open:d&&d.open&&Object.keys(c.info.doors).length&&c.r&&c.r.id===a.r,nots:true})).join('')}</div></div>`;
 if(a&&f.length){const at=t=>(t+10)*10;x+=`<div id="time"><b class="sm">10 min before</b><div class="tl">${d.ev.map(([t,l,p])=>`<em class="${t<-7?'l':t>-3?'r':''}" style="left:${at(t)}%">${esc(evText(a,l,p))}</em>`).join('')}${d.ev.length?'':'<em class="l none" style="left:0">No door entry or planned work nearby</em>'}<label class="vh" for="back">Minutes before the alert</label><input type="range" id="back" min="-10" max="0" step="0.5" value="${back}"></div><button id="live">Live</button></div>`}
 el.innerHTML=x;drawWho();
 const on=(i,fn)=>{const b=$(i);if(b)b.onclick=fn};
 on('all',()=>{choose(null);draw()});on('done',()=>{if(a.k==='cam'&&byId[a.it])byId[a.it].off=false;alerts=alerts.filter(q=>q!==a);const n=alerts.filter(q=>K[q.k].m!=='soft').sort((p,q)=>RANK[K[q.k].sev]-RANK[K[p.k].sev]||q.t-p.t)[0];choose(n&&!hold?{a:n.id}:null);draw()});
 on('live',()=>{back=0;$('back').value=0;upBig()});
 on('copy',e=>{const b=e.currentTarget,t=`${d.sev}: ${d.t}\nDevice: ${d.d}\nPlace: ${place(a)} (${how(a)})\nTime: ${hm(a.t)}\n${d.ev.map(([m,l,p])=>`${hm(a.t+m*6e4)} ${evText(a,l,p)}`).join('\n')||'No door entry or planned work nearby in the last 10 minutes'}\n${whoText(a)}\nCameras to look at: ${f.map(q=>name(q.c)).join('; ')}`;const say=m=>{b.textContent=m;setTimeout(()=>b.textContent='Copy details',1800)};try{navigator.clipboard.writeText(t).then(()=>say('Copied'),()=>say('Copy was blocked'))}catch(q){say('Copy was blocked')}});
 if($('back'))$('back').oninput=e=>{back=+e.target.value;upBig()};
 el.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{const r=room(b.dataset.pick);Object.assign(a,{r:r.id,f:r.f,x:r.it.x,y:r.it.y,picked:true});records(a);a.rel=related(a);mf=r.f;draw()})}
function upBig(){const b=$('big');if(b){b.innerHTML=bigPic();stamp()}drawWho()}
/* how many pictures fit, and how large */
const GAP=6,MIN=160;
function fit(n,W,H){let b={w:0,c:1};for(let c=1;c<=n;c++){const r=Math.ceil(n/c),w=Math.min((W-(c-1)*GAP)/c,((H-(r-1)*GAP)/r)*16/9);if(w>b.w)b={w,c}}return b}
const rest=()=>{const pin=new Set(focusCams().map(f=>f.c.id));return cams.filter(c=>!pin.has(c.id)&&(filter===''||(c.r&&c.r.id===filter)))};
function drawWall(){const w=$('wall'),list=rest(),N=list.length,W=w.clientWidth||1000,small=matchMedia('(max-width:899px)').matches,mode=$('per').value;
 let H=small?1e5:Math.max(170,w.clientHeight),g;
 if(small){const c=Math.max(2,Math.floor((W+GAP)/(190+GAP)));per=mode==='all'?N:mode==='auto'?Math.min(N,c*4):Math.min(N,+mode);g={c:Math.min(c,Math.max(per,2)),w:(W-(c-1)*GAP)/c}}
 else{if(mode==='all')per=N;else if(mode==='auto'){per=N;while(per>1&&fit(per,W,H).w<MIN)per--}else per=Math.min(N,+mode);g=fit(Math.max(per,1),W,H)}
 pages=Math.max(1,Math.ceil(N/Math.max(per,1)));page=(page%pages+pages)%pages;
 shown=[...Array(Math.min(per,N))].map((_,i)=>list[(page*per+i)%N]);
 w.style.gridTemplateColumns=`repeat(${g.c},${Math.floor(g.w)}px)`;const tiny=g.w<150;
 w.innerHTML=shown.map(c=>pic(c,{cls:(tiny?'tiny':''),short:filter!==''})).join('');stamp();drawStat(N);drawRooms()}
function drawStat(N){const rot=pages>1,sec=+$('sec').value,r=filter!==''&&room(filter),where=!r?(sel&&focusCams().length?'other cameras':'cameras'):`${sel&&focusCams().length?'other ':''}cameras in ${r.n}`;
 $('msg').innerHTML=!cams.length?'<b>There are no cameras on the map yet.</b> Open the map to place them.':!N?'No other cameras here.':rot?`<b>${shown.length} of ${N} ${esc(where)}</b> on screen. ${paused?'Rotation is paused.':`Every camera comes back within ${pages*sec} seconds.`}`:N===1?`<b>1 ${esc(where.replace('cameras','camera'))}</b> on screen.`:`<b>All ${N} ${esc(where)}</b> on screen.`;
 for(const i of['prev','next','pause'])$(i).hidden=!rot;$('bar').style.visibility=rot?'visible':'hidden';miss()}
const onNow=()=>new Set(shown.map(c=>c.id).concat(focusCams().map(f=>f.c.id)));
function miss(){const on=onNow(),m=cams.find(c=>c.mv>now()&&!on.has(c.id)&&(filter===''||(c.r&&c.r.id===filter))),b=$('miss');b.hidden=!m;if(m){b.textContent=`Movement off screen: ${name(m)}. Show`;b.dataset.m=m.id}}
/* the small floor map, and the rooms under it */
function drawRooms(){const on=onNow(),a=cur(),fl=floors();if(!fl.includes(mf))mf=fl[0]||1;const W=inWalls(map.b),F=map.floor(mf),l=map.b.inside.filter(i=>i.f===mf),fc=focusCams(),box=(i,c,x='')=>`<path class="${c}" ${x}d="${inRect(-inSize(i)[0]/2,-inSize(i)[1]/2,...inSize(i))}" transform="translate(${i.x} ${i.y})${i.ang?` rotate(${i.ang})`:''}"/>`,lead=fc[0]&&fc[0].c.f===mf?fc[0].c:null;
 $('fl').innerHTML=fl.length>1?fl.map(f=>`<button data-f="${f}" aria-pressed="${f===mf}" aria-label="Floor ${f}">${f}</button>`).join(''):'';
 $('mini').innerHTML=`<svg viewBox="-1 -1 ${W[0]+2} ${W[1]+2}" role="group" aria-label="Floor ${mf}: cameras and rooms"><path class="out" d="${inRect(0,0,W[0],W[1])}"/>`
 +l.filter(i=>i.k==='room').map(i=>box(i,'r'+(filter===i.id?' pick':'')+(alerts.some(q=>q.r===i.id)?' hit':''),`data-r="${esc(i.id)}" `)).join('')+l.filter(i=>i.k==='racks').map(i=>box(i,'k')).join('')+l.filter(i=>CAM_UNIT[i.k]&&i.k!=='desk').map(i=>box(i,'u')).join('')
 +(lead?`<path class="cone" d="${F.shape(lead.info.it)}"/>`:'')
 +cams.filter(c=>c.f===mf).map(c=>`<g data-cam="${esc(c.id)}" class="c${c.off?' off':on.has(c.id)?' on':''}${fc.some(q=>q.c===c)?' fc':''}" transform="translate(${c.info.it.x} ${c.info.it.y}) rotate(${c.info.it.ang})"><title>${esc(name(c))}${c.off?', no picture':''}</title><circle r="1.5" fill="transparent"/><path d="M0 -.85L.62 .6H-.62z"/></g>`).join('')
 +alerts.filter(q=>q.f===mf&&q.r&&inside(q)).map(q=>{const i=room(q.r).it;return`<g class="ppl" transform="translate(${i.x+i.w/2-1.7} ${i.y+i.d/2-1.6})"><title>${inside(q)} in the room by badge</title><circle r="1.35"/><path d="M0 -.85a.42 .42 0 1 1 0 .84a.42 .42 0 1 1 0 -.84zM-.72 .85a.72 .72 0 0 1 1.44 0z"/></g>`}).join('')+alerts.filter(q=>q.f===mf&&q.x!=null).map(q=>`<circle class="spot${q===a?' now':''}" cx="${q.x}" cy="${q.y}" r="${q===a?1.1:.7}"/>`).join('')+'</svg>';
 $('rooms').innerHTML=rooms.filter(r=>r.f===mf).sort((p,q)=>(q.cams>0)-(p.cams>0)).map(r=>{const n=alerts.filter(q=>q.r===r.id).length;return`<button class="rm ${n?'hit':''}" data-r="${esc(r.id)}" aria-pressed="${filter===r.id}"${r.cams?'':' disabled'}><b>${esc(r.n)}</b><span class="sm">${r.cams?`${r.cams} camera${r.cams>1?'s':''}`:'No camera'}${n?', alert':''}</span></button>`}).join('')||'<p class="sm">No rooms are drawn on this floor yet.</p>'}
function drawAlerts(){const l=alerts.filter(a=>!srcF||K[a.k].s===srcF).sort((x,y)=>RANK[K[y.k].sev]-RANK[K[x.k].sev]||y.t-x.t);$('acount').textContent=`${alerts.length} open, most severe first`;
 $('src').innerHTML=[['','All'],['sys','Systems'],['site','On-site'],['ppl','People, cameras']].map(([k,t])=>`<button data-s="${k}" aria-pressed="${srcF===k}">${t}</button>`).join('');
 $('alerts').innerHTML=l.map(a=>{const d=K[a.k];return`<button class="al" data-a="${a.id}" aria-pressed="${!!(sel&&sel.a===a.id)}"><span class="row"><span class="sev ${d.sev}">${d.sev}</span><span>${a.seen?'':'<span class="new">New</span> '}<small>${hm(a.t)}</small></span></span><b>${esc(d.t)}</b><small>${esc(place(a))}<br>${SRC[d.s]}</small>${inside(a)?`<span class="inr">${inside(a)} in the room</span>`:''}</button>`}).join('')||`<p class="sm">${alerts.length?'No alerts from this source.':'No open alerts. Send a sample one from the bar at the top.'}</p>`}
function stamp(){const t=hms(now()),a=cur();document.querySelectorAll('.cam .ts').forEach(e=>e.textContent=e.closest('.big')&&back&&a?hms(a.t+back*6e4):t)}
function draw(){drawAlerts();drawFocus();drawWall()}
/* ---------- controls */
$('send').onclick=()=>fire($('kind').value);
$('alerts').onclick=e=>{const b=e.target.closest('[data-a]');if(b){choose({a:+b.dataset.a});draw()}};
$('src').onclick=e=>{const b=e.target.closest('[data-s]');if(b){srcF=b.dataset.s;drawAlerts()}};
const openCam=e=>{const b=e.target.closest('[data-cam]');if(b&&!(sel&&sel.c===b.dataset.cam)){choose({c:b.dataset.cam});draw();return true}return!!b};
$('rsec').onclick=e=>{const f=e.target.closest('[data-f]');if(f){mf=+f.dataset.f;drawRooms();return}if(openCam(e))return;const b=e.target.closest('[data-r]');if(b&&!b.disabled){const r=b.dataset.r;if(!room(r).cams)return;filter=filter===r?'':r;page=0;left=+$('sec').value;drawWall()}};
document.querySelector('main').addEventListener('click',openCam);
$('per').onchange=()=>{page=0;drawWall()};$('sec').onchange=()=>{left=+$('sec').value;drawWall()};
const go=n=>{page+=n;left=+$('sec').value;drawWall()};$('prev').onclick=()=>go(-1);$('next').onclick=()=>go(1);
$('pause').onclick=()=>{paused=!paused;$('pause').setAttribute('aria-pressed',paused);$('pause').textContent=paused?'Resume':'Pause';drawWall()};
$('hold').onclick=()=>{hold=!hold;$('hold').setAttribute('aria-pressed',hold);$('hold').textContent=hold?'View is held':'Hold this view';$('say').textContent=hold?'New alerts will wait in the list':'New alerts can change the view'};
$('wm').onclick=()=>{const w=document.body.classList.toggle('wallmode');$('wm').setAttribute('aria-pressed',w);$('wm').textContent=w?'Leave wall screen':'Wall screen';drawWall()};
$('miss').onclick=()=>{const i=rest().findIndex(c=>c.id===$('miss').dataset.m);if(i>=0){page=Math.floor(i/per);left=+$('sec').value;drawWall()}};
/* ---------- the two views: #cameras and #map */
let dirtyMap=false;map.listeners.push(()=>{dirtyMap=true});
function fromMap(){build();const has=id=>map.b.inside.some(i=>i.id===id);
 alerts=alerts.filter(a=>(!a.it||(has(a.it)&&(a.no===undefined||[...Array(item(a.it).n)].some((_,i)=>inRackNo(item(a.it),i)===a.no))))&&(!a.r||room(a.r)));
 alerts.forEach(a=>{if(a.it)spot(a,item(a.it),a.no);if(a.k==='cam'&&byId[a.it])byId[a.it].off=true;a.rel=related(a)});
 acc=acc.filter(q=>has(q.door));
 cams.forEach(c=>{if(c.off&&!alerts.some(a=>a.k==='cam'&&a.it===c.id))c.off=false});
 if(filter!==''&&!room(filter))filter='';if(sel&&!cur()&&!(sel.c&&byId[sel.c]))choose(null)}
function route(){const m=location.hash==='#map';document.body.classList.toggle('mapping',m);for(const[i,v]of[['tcam',!m],['tmap',m]]){if(v)$(i).setAttribute('aria-current','page');else $(i).removeAttribute('aria-current')}
 map.show(m);if(!m){if(dirtyMap){dirtyMap=false;fromMap()}draw()}}
addEventListener('hashchange',route);
/* ---------- time: clock, rotation, sample movement */
function tick(){turn++;$('clock').textContent=hms(now());if(document.body.classList.contains('mapping'))return;stamp();
 if(turn%9===2){const c=pick(cams.filter(c=>!c.off));if(c){c.mv=now()+12e3;c.moved=now()}}
 let dirty=false;cams.forEach(c=>{const m=c.mv>now();if(m!==!!c.was){c.was=m;dirty=true}});
 if(pages>1&&!paused){left--;if(left<=0){left=+$('sec').value;page++;dirty=true}}
 const s=+$('sec').value;document.querySelector('#bar i').style.width=pages>1&&!paused?`${(1-left/s)*100}%`:'0';
 if(dirty){const f=document.activeElement&&document.activeElement.closest?document.activeElement.closest('main [data-cam]'):null,k=f&&f.dataset.cam;drawWall();if(back===0&&$('big')&&sel)upBig();if(k){const b=[...document.querySelectorAll('main [data-cam]')].find(q=>q.dataset.cam===k);if(b)b.focus()}}else miss()}
if(map.fileError){const p=document.createElement('p');p.className='gap';p.textContent=map.fileError;$('focus').before(p)}
build();alerts=[{id:++aid,k:'soft',t:now()-11*6e4,seen:true,r:null,it:null,f:null}];
route();$('clock').textContent=hms(now());setInterval(tick,1000);
let rz;const ro=new ResizeObserver(()=>{clearTimeout(rz);rz=setTimeout(()=>{if(!document.body.classList.contains('mapping'))drawWall()},60)});ro.observe(document.querySelector('main'));
}
