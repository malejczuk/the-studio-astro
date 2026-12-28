{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const num=n=>Math.round(n).toLocaleString('en-US'),pl=(n,w)=>num(n)+' '+w+(n===1?'':'s');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const MODES={land:'By land',car:'By car',moto:'By motorcycle',foot:'On foot',air:'By plane',sea:'By boat'};
const ICON={hike:'M14 6l-3.750 5 2.850 3.800L11.500 16C9.810 13.750 7 10 7 10l-6 8h22z',car:'M18.920 6.010C18.720 5.420 18.160 5 17.500 5h-11c-.66 0-1.210.42-1.420 1.010L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8zM6.500 16a1.500 1.500 0 1 1 0-3 1.500 1.500 0 0 1 0 3zm11 0a1.500 1.500 0 1 1 0-3 1.500 1.500 0 0 1 0 3zM5 11l1.500-4.500h11L19 11z',moto:'M19.440 9.030L15.410 5H11v2h3.590l2 2H5c-2.800 0-5 2.200-5 5s2.200 5 5 5c2.460 0 4.450-1.690 4.900-4h1.650l2.770-2.770c-.21.54-.32 1.140-.32 1.770 0 2.800 2.200 5 5 5s5-2.200 5-5c0-2.650-1.970-4.770-4.560-4.970zM7.820 15C7.400 16.150 6.280 17 5 17c-1.630 0-3-1.370-3-3s1.370-3 3-3c1.280 0 2.400.85 2.820 2H5v2zM19 17c-1.660 0-3-1.340-3-3s1.340-3 3-3 3 1.340 3 3-1.340 3-3 3z',foot:'M13.500 5.500c1.100 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zM9.800 8.900L7 23h2.100l1.800-8 2.100 2v6h2v-7.500l-2.100-2 .6-3C14.800 12 16.800 13 19 13v-2c-1.900 0-3.500-1-4.300-2.400l-1-1.600c-.4-.6-1-1-1.700-1-.3 0-.5.1-.8.1L6 8.300V13h2V9.600z',land:'M4 16V6c0-3 3-3.5 8-3.5S20 3 20 6v10c0 .9-.4 1.6-1 2.200V20a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-1H8v1a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-1.800C4.400 17.600 4 16.900 4 16zm3.500 1a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3zm9 0a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3zM6 11h12V6H6z',air:'M21 16v-2l-8-5V3.500a1.500 1.500 0 0 0-3 0V9l-8 5v2l8-2.500V19l-2 1.500V22l3.500-1 3.500 1v-1.500L13 19v-5.500z',sea:'M4 15l-1.500-4L6 10V5h4V2h4v3h4v5l3.500 1L20 15c-1 0-2-.6-2.700-1.300C15.800 15 13.700 15 12 13.700 10.300 15 8.200 15 6.700 13.700 6 14.400 5 15 4 15zM8 7v2.400L12 8l4 1.400V7zM2 17c1.700 0 3-.5 4.700-1.600 1.700 1.300 3.600 1.300 5.300 0 1.700 1.300 3.600 1.300 5.300 0C19 16.500 20.300 17 22 17v2c-1.700 0-3.200-.4-4.700-1.200-1.700.9-3.600.9-5.300 0-1.700.9-3.600.9-5.300 0C5.200 18.600 3.700 19 2 19z'};
const icon=m=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[m]}"/></svg>`;
const DASH={land:'',car:'',moto:'',foot:'4 4',air:'7 5',sea:'0.1 6'},WID={land:4,car:4,moto:4,foot:4,air:2.5,sea:4},BUTT={air:1,foot:1};
const line=(m,v)=>v?`<svg class="ln" viewBox="0 0 4 44" aria-hidden="true"><path d="M2 2V42" stroke="var(--red)" stroke-width="${WID[m]}" stroke-dasharray="${DASH[m]}" stroke-linecap="${BUTT[m]?'butt':'round'}"/></svg>`:`<svg viewBox="0 0 46 10" aria-hidden="true"><path d="M3 5H43" stroke="var(--red)" stroke-width="${WID[m]}" stroke-dasharray="${DASH[m]}" stroke-linecap="${BUTT[m]?'butt':'round'}"/></svg>`;

// Example shown only while no trip is saved
const EX={name:'Andes to Atlantic',start:'',stops:[
['Lima','LMA','Lima Province','PE','Peru',-12.0432,-77.0282,7737002,152,4,'land','Ceviche for lunch every single day. Walked the Barranco cliffs at sunset.'],
['Cusco','08','Cuzco Department','PE','Peru',-13.5226,-71.9673,428450,3369,8,'air','Two slow days to get used to the altitude, then the trek.'],
['Puno','21','Puno','PE','Peru',-15.8422,-70.0199,128637,3825,2,'land',''],
['La Paz','04','La Paz Department','BO','Bolivia',-16.5,-68.15,2004652,3782,6,'land','The cable cars are public transit with the best view in the city.'],
['Uyuni','07','Potosí Department','BO','Bolivia',-20.4597,-66.825,10293,3673,1,'land','Overnight bus, frozen windows. Salt flats at dawn made up for it.'],
['San Pedro de Atacama','03','Antofagasta','CL','Chile',-22.9111,-68.2011,2000,2444,4,'land',''],
['Santiago','12','Santiago Metropolitan','CL','Chile',-33.4569,-70.6483,4837295,556,3,'air',''],
['Mendoza','13','Mendoza','AR','Argentina',-32.8908,-68.8272,114893,746,5,'land','Bikes and vineyards, in that order.'],
['Buenos Aires','07','Buenos Aires F.D.','AR','Argentina',-34.6131,-58.3772,2891082,31,14,'air','Meant to stay five days.'],
['Colonia del Sacramento','04','Colonia','UY','Uruguay',-34.4626,-57.8398,21714,30,1,'sea','Ferry across the River Plate, then nothing but cobblestones.'],
['Montevideo','10','Montevideo','UY','Uruguay',-34.9033,-56.1882,1270737,34,3,'land','']
].map(a=>({n:a[0],r:a[2],cc:a[3],c:a[4],lat:a[5],lon:a[6],pop:a[7],ele:a[8],days:a[9],mode:a[10],note:a[11]}))};
EX.stops[0].plan=['Land late, taxi to Barranco, sleep','Old town and the San Francisco catacombs','Surf lesson in Miraflores, ceviche after','Huaca Pucllana at sunset'];EX.stops[1].plan=['Coca tea and absolutely nothing else','San Pedro market, then San Blas on foot','Sacred Valley: Pisac and Ollantaytambo','Start of the trek'];

const S={trips:new Map(),cur:null,via:-1,sel:-1,day:-1,close:-1,ck:0,edit:false,ready:false,backend:null,undo:[]};
const fin=(v,d)=>v!==null&&v!==''&&Number.isFinite(+v)?+v:d;
const spot=s=>({n:String(s?.n??''),r:String(s?.r??''),cc:String(s?.cc??''),c:String(s?.c??''),lat:fin(s?.lat,0),lon:fin(s?.lon,0),pop:fin(s?.pop,null),ele:fin(s?.ele,null),note:String(s?.note??''),...(s?.pin?{pin:true}:{}),...(s?.star?{star:true}:{}),...(s?.est?{est:true}:{})});
const DAY=/^\d{4}-\d\d-\d\d$/;
const clean=t=>({name:String(t?.name??''),start:/^\d{4}-\d\d-\d\d$/.test(t?.start)?t.start:'',made:fin(t?.made,0),stops:(Array.isArray(t?.stops)?t.stops:[]).map(s=>({...spot(s),days:Math.max(0,fin(s.days,1)),mode:MODES[s.mode]?s.mode:'land',...(s.home?{home:true}:{}),...(Array.isArray(s.plan)&&s.plan.some(x=>x)?{plan:Array.from(s.plan,x=>String(x??''))}:{}),...(Array.isArray(s.hikes)&&s.hikes.length?{hikes:s.hikes.map(x=>({n:String(x?.n??''),km:Math.max(0,fin(x?.km,0))}))}:{}),...(Array.isArray(s.via)&&s.via.length?{via:s.via.map(v=>{const{note,...q}=spot(v);return q}).filter((v,i,a)=>!i||v.n!==a[i-1].n||v.lat!==a[i-1].lat)}:{}),...(Array.isArray(s.trips)&&s.trips.length?{trips:s.trips.map(d=>({...spot(d),...(DAY.test(d?.date)?{date:d.date}:{})}))}:{})}))});
const trip=()=>S.trips.get(S.cur)||EX,isEx=()=>!S.trips.has(S.cur),SITE=!window.claude?.use,shared=()=>S.cur==='shared'&&S.trips.has('shared'),can=()=>S.edit&&S.ready&&!isEx()&&!shared();

// Dates
const pd=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)},plus=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const fmt=(d,y)=>d.toLocaleDateString('en-US',{month:'short',day:'numeric',...(y?{year:'numeric'}:{})});
const iso=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-'),gap=(a,b)=>Math.round((Date.UTC(b.getFullYear(),b.getMonth(),b.getDate())-Date.UTC(a.getFullYear(),a.getMonth(),a.getDate()))/864e5);
const span=(a,b)=>gap(a,b)<1?fmt(a):a.getMonth()===b.getMonth()?fmt(a)+'–'+b.getDate():fmt(a)+' – '+fmt(b);
function dates(t){if(!t.start)return null;let n=0;return t.stops.map(s=>{const a=plus(pd(t.start),n);n+=s.days;return[a,plus(pd(t.start),n)]})}

// A first or last stop can be left out of the totals: home, usually
const isHome=(t,i)=>!!t.stops[i]?.home&&(i===0||i===t.stops.length-1),counted=(t,i)=>!isHome(t,i)&&!isHome(t,i-1),core=t=>t.stops.filter((s,i)=>!isHome(t,i));
const lands=t=>{const m=new Map();for(const s of core(t))if(s.cc){if(!m.has(s.cc))m.set(s.cc,{cc:s.cc,c:s.c,nights:0,stops:[]});const l=m.get(s.cc);l.nights+=s.days;l.stops.push(s)}return[...m.values()]};
const byMode=t=>{const by=Object.fromEntries(Object.keys(MODES).map(m=>[m,0])),hikes=core(t).flatMap(s=>s.hikes||[]);let away=0;t.stops.forEach((s,i)=>{if(i)counted(t,i)?by[s.mode]+=legMi(t,i):away+=legMi(t,i)});return{by,away,hikes:hikes.length,hikeKm:d3.sum(hikes,x=>x.km)}};
const flags=new Map(),flagSrc=new Map(),flag=cc=>flagSrc.has(cc)?`<img class="fl" src="${flagSrc.get(cc)}" alt="">`:'<i class="fl"></i>';

// Geometry, in longitude and latitude
const near=(l,ref)=>l+360*Math.round((ref-l)/360);
const MI=3958.8,dist=(a,b)=>d3.geoDistance([a.lon,a.lat],[b.lon,b.lat])*MI;
const my=la=>Math.log(Math.tan(Math.PI/4+Math.max(-84,Math.min(84,la))*Math.PI/360)),unmy=y=>(2*Math.atan(Math.exp(y))-Math.PI/2)*180/Math.PI;
// Dots grow almost in step with nights, and long trips are scaled so the longest stay is never huge
const rad=d=>{if(d<=0)return 3.5;const m=Math.max(1,G.maxd||1),R=Math.min(34,2.400+3.900*m**.88);return 4+(R-4)*Math.min(1,d/m)**.88};
const legMi=(t,i)=>{let m=0,a=t.stops[i-1];for(const b of[...(t.stops[i].via||[]),t.stops[i]]){m+=dist(a,b);a=b}return m};
let G={legs:[],dots:[],at:[],vias:[]};
function geom(){const t=trip(),ds=dates(t),now=new Date();let ref=0;const at=[],legs=[],vias=[],m=new Map();
 t.stops.forEach((s,i)=>{const fut=!!ds&&ds[i][0]>now;let p=[i?near(s.lon,ref):s.lon,s.lat];
  if(i){let a=at[i-1],o=t.stops[i-1],pts=[a];
   for(const w of[...(s.via||[]),s]){let b=[near(w.lon,a[0]),w.lat];
    if(s.mode==='air'){const f=d3.geoInterpolate([o.lon,o.lat],[w.lon,w.lat]);let r=a[0];for(let k=1;k<=48;k++){const q=f(k/48);r=near(q[0],r);pts.push([r,q[1]])}b=pts.at(-1)}
    else{const y0=my(a[1])*57.3,y1=my(b[1])*57.3,dx=b[0]-a[0],dy=y1-y0,bow=s.mode==='sea'&&!s.via?.length?.16:0,cx=(a[0]+b[0])/2-dy*bow,cy=(y0+y1)/2+dx*bow;for(let k=1;k<=24;k++){const u=k/24;pts.push([(1-u)**2*a[0]+2*u*(1-u)*cx+u*u*b[0],unmy(((1-u)**2*y0+2*u*(1-u)*cy+u*u*y1)/57.3)])}}
    if(w!==s)vias.push({p:b,n:w.n,leg:i-1,fut});a=b;o=w}
   p=a;const cum=[0];for(let k=1;k<pts.length;k++)cum.push(cum[k-1]+d3.geoDistance(pts[k-1],pts[k])*MI);
   legs.push({mode:s.mode,pts,cum,fut})}
  ref=p[0];at.push(p);
  const k=s.lat.toFixed(3)+','+ref.toFixed(3);if(!m.has(k))m.set(k,{p,days:0,ids:[],n:s.n,fut:true});const d=m.get(k);d.days+=s.days;d.ids.push(i);d.fut=d.fut&&fut});
 const dots=[...m.values()];for(const d of dots)d.star=d.ids.some(i=>t.stops[i].star);G={legs,at,vias,dots,maxd:d3.max(dots,d=>d.days)}}
// Point a fraction of the way along a leg, by distance
function along(l,f){const T=l.cum.at(-1)*f;let k=1;while(k<l.cum.length-1&&l.cum[k]<T)k++;const r=(T-l.cum[k-1])/Math.max(1e-9,l.cum[k]-l.cum[k-1]),a=l.pts[k-1],b=l.pts[k];return{k:k-1+Math.min(1,Math.max(0,r)),p:[a[0]+(b[0]-a[0])*r,a[1]+(b[1]-a[1])*r]}}

// Close view: one destination with its day trips
const same=i=>G.dots.find(d=>d.ids.includes(i));
const dayDots=()=>{const d=S.close>=0&&same(S.close);if(!d)return[];return d.ids.flatMap(i=>(trip().stops[i].trips||[]).map((q,j)=>({i,j,n:q.n,star:q.star,p:[near(q.lon,d.p[0]),q.lat],base:d.p})))};
const closePts=()=>{const d=same(S.close);return d?[d.p,...dayDots().map(q=>q.p)]:[]};

// Base map: satellite pictures packed with the page, borders on top
let countries=new Map(),labels=[],geo=null,fineAsked=false;
const sheets=new Map();
const sheet=u=>{if(sheets.has(u)){const v=sheets.get(u);sheets.delete(u);sheets.set(u,v);return v}const p=fetch(u).then(r=>{if(!r.ok)throw Error(u);return r.blob()}).then(b=>createImageBitmap(b));sheets.set(u,p);p.catch(()=>sheets.delete(u));
 for(const k of sheets.keys()){if(sheets.size<=7)break;if(k==='sat/base.webp'||k===u)continue;sheets.delete(k)}return p};
// Each sheet carries 4 extra pixels around its edge, so neighboring tiles blend without a visible line
async function satTile({url}){const[z,x,y]=url.replace('sat://','').split('/').map(Number);let im,s,X,Y,o;if(z<=3){im=await sheet('sat/base.webp');s=4096>>z;X=x*s;Y=y*s;o=Math.min(1024,Math.max(512,s))}else{const k=z-3;im=await sheet(`sat/${x>>k}-${y>>k}.webp`);s=3072>>k;X=(x&(1<<k)-1)*s+4;Y=(y&(1<<k)-1)*s+4;o=1024}
 const c=document.createElement('canvas');c.width=c.height=o;const g=c.getContext('2d',{alpha:false}),f=o/s,p=z<=3?0:3;g.imageSmoothingQuality='high';g.drawImage(im,X-p,Y-p,s+2*p,s+2*p,-p*f,-p*f,o+2*p*f,o+2*p*f);return{data:await createImageBitmap(c)}}
const cut=(a,b)=>Math.abs(Math.abs(a[0])-180)<.1&&Math.abs(Math.abs(b[0])-180)<.1;
const mesh=m=>{const o=[];for(const l of m.coordinates){let c=[l[0]];for(let i=1;i<l.length;i++){if(cut(l[i],l[i-1])||Math.abs(l[i][0]-l[i-1][0])>180){if(c.length>1)o.push(c);c=[]}c.push(l[i])}if(c.length>1)o.push(c)}return{type:'MultiLineString',coordinates:o}};
function build(topo){const o=topo.objects.countries,f=topojson.feature(topo,o);labels=[];
 for(const g of f.features){g.properties={iso:String(g.id??'').padStart(3,'0'),name:g.properties.name==='Macedonia'?'North Macedonia':g.properties.name};if(!g.geometry||g.properties.name==='Antarctica')continue;const fix=P=>P.map(R=>{let q=null;return R.map(c=>[q=q===null?c[0]:near(c[0],q),c[1]])});g.geometry=g.geometry.type==='Polygon'?{type:'Polygon',coordinates:fix(g.geometry.coordinates)}:{type:'MultiPolygon',coordinates:g.geometry.coordinates.map(fix)};let best=null,ba=0;for(const P of g.geometry.type==='Polygon'?[g.geometry.coordinates]:g.geometry.coordinates){const a=Math.abs(d3.polygonArea(P[0]));if(a>ba){ba=a;best=P[0]}}
  if(best){const e=d3.extent(best,c=>c[0]);labels.push({n:g.properties.name,p:d3.polygonCentroid(best),w:e[1]-e[0],a:ba})}}
 labels.sort((a,b)=>b.a-a.a);return{land:f,inner:mesh(topojson.mesh(topo,o,(a,b)=>a!==b)),coast:mesh(topojson.mesh(topo,o,(a,b)=>a===b))}}
const L={sea:'#bfe3ee',land:'#fbfbf2',seen:'#ffe39a',coast:'#5b9db4',border:'#b9b49a',ink:'#13242e',mut:'#6d6c5c',red:'#d3202c',provOn:'#ffd873',provOff:'#d3d6d2',provLine:'#fff',edge:'#fff',halo:'#fffffff0',later:'#7f8c93'};
const D={sea:'#0d1c24',land:'#22373f',seen:'#4d5033',coast:'#4c7485',border:'#4b626b',ink:'#f3f6f0',mut:'#92a6ab',red:'#ff5a55',provOn:'#6f6a35',provOff:'#2c3539',provLine:'#0d1c24',edge:'#0d1c24',halo:'#0d1c24ee',later:'#93a3aa'};
const V={sea:'#0a2340',land:'#3d4a2c',seen:'#ffffff',coast:'#cfe6f2',border:'#e6ebe0',ink:'#ffffff',mut:'#e4ebe6',red:'#ff3a30',provOn:'#ffe08a',provOff:'#4a5055',provLine:'#ffffff',edge:'#ffffff',halo:'#08131dd0',later:'#d5dde0'};
const dark=()=>{const t=document.documentElement.dataset.theme;return t?t==='dark':matchMedia('(prefers-color-scheme:dark)').matches};
const pref=(k,d)=>{try{return localStorage.getItem('route-map-'+k)||d}catch{return d}},keep=(k,v)=>{try{localStorage.setItem('route-map-'+k,v)}catch{}};
let look=pref('look','sat');const pal=()=>look==='sat'?V:dark()?D:L;
const none={type:'FeatureCollection',features:[]};
function style(){const C=pal(),sat=look==='sat',g=(d,o={})=>({type:'geojson',data:d,...o}),seen=['in',['get','iso'],['literal',seenIso()]];return{version:8,projection:{type:'globe'},sky:{'sky-color':'#0a1626','horizon-color':'#7db7e8','fog-color':'#9cc7ea','sky-horizon-blend':.6,'horizon-fog-blend':.6,'fog-ground-blend':.95,'atmosphere-blend':['interpolate',['linear'],['zoom'],0,.9,5,.7,7,0]},
 sources:{sat:{type:'raster',tiles:['sat://{z}/{x}/{y}'],tileSize:512,maxzoom:6},low:{type:'raster',tiles:['sat://{z}/{x}/{y}'],tileSize:512,maxzoom:2},land:g(geo?.land||none,{tolerance:.2}),inner:g(geo?.inner||none,{tolerance:.2}),coast:g(geo?.coast||none,{tolerance:.2}),rivers:g(riv||none),prov:g(provData(),{tolerance:.2})},
 layers:[{id:'bg',type:'background',paint:{'background-color':C.sea}},{id:'low',type:'raster',source:'low',layout:{visibility:sat?'visible':'none'},paint:{'raster-fade-duration':0}},{id:'sat',type:'raster',source:'sat',layout:{visibility:sat?'visible':'none'},paint:{'raster-fade-duration':0}},
 {id:'land',type:'fill',source:'land',layout:{visibility:sat?'none':'visible'},paint:{'fill-color':C.land,'fill-antialias':false}},
 {id:'seen',type:'fill',source:'land',filter:seen,paint:{'fill-color':C.seen,'fill-opacity':sat?.13:1,'fill-antialias':false}},
 {id:'provfill',type:'fill',source:'prov',paint:{'fill-color':['case',['boolean',['feature-state','on'],false],C.provOn,C.provOff],'fill-opacity':sat?['case',['boolean',['feature-state','on'],false],.2,.66]:1,'fill-antialias':false}},
 {id:'provline',type:'line',source:'prov',paint:{'line-color':C.provLine,'line-opacity':sat?.6:1,'line-width':['interpolate',['linear'],['zoom'],3,.4,8,1.300]}},
 {id:'rivers',type:'line',source:'rivers',minzoom:4.500,paint:{'line-color':sat?'#5f9cc4':C.coast,'line-opacity':['interpolate',['linear'],['zoom'],4.500,0,6.500,.75],'line-width':['interpolate',['linear'],['zoom'],5,.5,9,2]}},
 {id:'inner',type:'line',source:'inner',paint:{'line-color':C.border,'line-opacity':sat?.55:1,'line-width':['interpolate',['linear'],['zoom'],1,.4,7,1.300]}},
 {id:'coast',type:'line',source:'coast',paint:{'line-color':C.coast,'line-opacity':sat?['interpolate',['linear'],['zoom'],3,.15,7,.6]:1,'line-width':['interpolate',['linear'],['zoom'],1,.4,7,1.200]}},
 {id:'seenline',type:'line',source:'land',filter:seen,paint:{'line-color':C.edge,'line-opacity':sat?.85:0,'line-width':1.200}}]}}
let riv=null,provs=null,showProv=pref('prov','on')==='on';
const provOf=s=>{const l=provs?.get(s.cc);if(!l)return null;return l.find(f=>f.properties.n===s.r)||l.find(f=>d3.geoContains(f,[s.lon,s.lat]))||null};
const provData=()=>({type:'FeatureCollection',features:showProv&&provs?lands(trip()).flatMap(l=>provs.get(l.cc)||[]):[]});
// Light up the provinces slept in; during a replay, only those reached so far
function applyProv(m,reach){const src=m?.getSource('prov');if(!src)return;const t=trip(),ds=dates(t),now=new Date(),k=lands(t).map(l=>l.cc).join()+showProv+!!provs,on=showProv&&provs?[...new Set(t.stops.filter((s,i)=>s.days>0&&!isHome(t,i)&&(reach!==undefined?i<=reach:!ds||ds[i][0]<=now)).map(s=>provOf(s)?.id).filter(x=>x!==undefined))]:[],q=k+'|'+on.join();
 if(m._pd!==k){m._pd=k;src.setData(provData())}if(m._ps!==q){m._ps=q;m.removeFeatureState({source:'prov'});for(const id of on)m.setFeatureState({source:'prov',id},{on:true})}}
const seenIso=()=>[...new Set(core(trip()).map(s=>countries.get(s.cc)?.[1]).filter(Boolean))];

const cv=$('c'),ctx=cv.getContext('2d');let M=null,cw=0,ch=0,show=null,seenKey='';
maplibregl.addProtocol('sat',satTile);
const makeMap=(el,o)=>new maplibregl.Map({container:el,style:style(),attributionControl:false,maxPitch:65,minZoom:.4,maxZoom:14,fadeDuration:0,renderWorldCopies:false,...o});
try{M=makeMap($('gl'),{center:[15,25],zoom:1.300,dragRotate:true})}catch(e){$('load').textContent='This browser can’t draw the 3D map. Try a recent Chrome, Safari, Edge or Firefox.'}
const redraw=()=>M?.triggerRepaint();
const restyle=()=>{if(!M)return;M._pd=M._ps='';M.setStyle(style(),{diff:true});redraw()};
const feed=m=>{for(const k of['land','inner','coast'])m.getSource(k)?.setData(geo[k]);if(riv)m.getSource('rivers')?.setData(riv);m._pd=''};
function tint(){applyProv(M,show?S.fi:undefined);const k=seenIso().join();if(k===seenKey||!M?.isStyleLoaded?.())return;seenKey=k;for(const l of['seen','seenline'])if(M.getLayer(l))M.setFilter(l,['in',['get','iso'],['literal',seenIso()]])}
function getFine(){if(fineAsked)return;fineAsked=true;Promise.all([d3.json('world-10m.json'),d3.json('rivers.json')]).then(([t,r])=>{geo=build(t);riv={type:'FeatureCollection',features:r.map(x=>({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:x[1]}}))};if(M)feed(M);redraw()}).catch(()=>{fineAsked=false})}

// Everything on top of the map: route, dots, names
function paint(g,m,w,h,dpr,o){const C=pal(),u=o.u||1,z=m.getZoom();g.setTransform(dpr,0,0,dpr,0,0);if(!o.keep)g.clearRect(0,0,w,h);
 const used=[...(o.block||[])],clash=(x,y,a,b)=>used.some(r=>x<r[2]&&x+a>r[0]&&y<r[3]&&y+b>r[1]);
 const sc=p=>{const q=m.project(p);return[q.x,q.y]},mid=m.getCenter(),hid=p=>{if(d3.geoDistance([mid.lng,mid.lat],p)>(z>5?.7:1.500))return true;if(z>5)return false;try{return m.transform.isLocationOccluded(new maplibregl.LngLat(near(p[0],m.getCenter().lng),p[1]))}catch{return false}};
 const F=o.film,pr=F?F.prog:Infinity;let head=null;const marks=[];
 const stroke=(pts,mode,c,wd,al)=>{g.beginPath();let on=false;for(const p of pts){if(!p){on=false;continue}on?g.lineTo(...p):g.moveTo(...p);on=true}g.lineJoin=g.lineCap='round';g.setLineDash([]);
  if(mode!=='air'&&mode!=='sea'&&mode!=='foot'){g.strokeStyle=C.edge;g.globalAlpha=al*.9;g.lineWidth=(wd+2.6)*u;g.stroke()}
  if(mode==='air'){g.setLineDash([10*u,6*u]);g.lineCap='butt'}if(mode==='sea')g.setLineDash([.1,8*u]);if(mode==='foot'){g.setLineDash([5*u,5*u]);g.lineCap='butt'}
  if(mode==='air'||mode==='sea'||mode==='foot'){g.strokeStyle=C.halo;g.globalAlpha=al*.55;g.lineWidth=(wd+2.4)*u;g.stroke()}
  g.globalAlpha=al;g.strokeStyle=c;g.lineWidth=wd*u;g.stroke();g.setLineDash([]);g.globalAlpha=1};
 const wide={air:2.6,sea:4.4,foot:3.6};
 for(const pass of[0,1])G.legs.forEach((l,i)=>{const wait=F?pr<=i:l.fut;if(wait===!!pass)return;const n=l.pts.length-1,s=l.pts.map(p=>hid(p)?null:sc(p)),a=s[0],b=s[n],len=a&&b?Math.hypot(b[0]-a[0],b[1]-a[1]):0;
  if(l.mode==='air'&&len)s.forEach((p,k)=>{if(p)p[1]-=Math.sin(k/n*Math.PI)*Math.min(len*.14,h*.12)});
  const W=wide[l.mode]||3.8,later=wait;
  if(later){stroke(s,l.mode,C.later,W*.8,F?.5:.85)}
  else if(pr>=i+1)stroke(s,l.mode,C.red,W,1);
  else{const q=along(l,pr-i),k=Math.floor(q.k),r=q.k-k,x=s[k],y=s[Math.min(n,k+1)],tip=x&&y?[x[0]+(y[0]-x[0])*r,x[1]+(y[1]-x[1])*r]:null;stroke([tip,...s.slice(k+1)],l.mode,C.later,W*.8,.5);stroke([...s.slice(0,k+1),tip],l.mode,C.red,W,1);
   if(tip){const c=s[Math.max(0,k-1)]||x,e=s[Math.min(n,k+2)]||y;head={p:tip,mode:l.mode,an:Math.atan2(e[1]-c[1],e[0]-c[0])}}}
  if(!F&&len>56*u){let k=Math.round(n/2);const p=s[k],v=s[k-1];if(p&&v)marks.push([p,l.mode,Math.atan2(p[1]-v[1],p[0]-v[0]),later])}});
 // places passed through
 const mini=[];for(const v of G.vias){if(hid(v.p)||pr<v.leg)continue;const s=sc(v.p);if(G.dots.some(d=>Math.abs(d.p[0]-v.p[0])+Math.abs(d.p[1]-v.p[1])<.02))continue;g.beginPath();g.arc(...s,3.6*u,0,7);g.fillStyle='#fff';g.fill();g.strokeStyle=!F&&v.fut?C.later:C.red;g.lineWidth=2.2*u;g.stroke();mini.push({n:v.n,s,r:4*u,ids:[],small:1})}
 // dots, big first
 const n=trip().stops,done=d=>F?d3.sum(d.ids,i=>i<F.i?n[i].days:i===F.i?n[i].days*F.stay:0):d.days;
 const vis=G.dots.filter(d=>!hid(d.p)).map(d=>({...d,s:sc(d.p),later:F?d.ids[0]>F.i:d.fut,r:rad(F&&d.ids[0]>F.i?0:done(d))*u*(o.ds||1)})).sort((a,b)=>b.r-a.r);
 const dot=d=>{g.beginPath();g.arc(...d.s,d.r,0,7);if(d.later){g.fillStyle=C.halo;g.fill();g.strokeStyle=C.later;g.lineWidth=2.6*u;g.stroke()}else{g.fillStyle=C.red;g.fill();g.strokeStyle=C.edge;g.lineWidth=2.4*u;g.stroke()}};
 for(const[p,mode,an,later]of marks){if(vis.some(d=>Math.hypot(d.s[0]-p[0],d.s[1]-p[1])<d.r+13*u)||used.some(q=>Math.hypot((q[0]+q[2])/2-p[0],(q[1]+q[3])/2-p[1])<24*u))continue;badge(g,p,mode,an,12*u,later?C.later:C.red,later?'#13242e':'#fff');used.push([p[0]-13*u,p[1]-13*u,p[0]+13*u,p[1]+13*u])}
 for(const d of vis){dot(d);if(!F&&d.ids.includes(o.sel)&&!(o.day>=0)){g.beginPath();g.arc(...d.s,d.r+5*u,0,7);g.strokeStyle=C.ink;g.lineWidth=2.5*u;g.stroke()}used.push([d.s[0]-d.r,d.s[1]-d.r,d.s[0]+d.r,d.s[1]+d.r])}
 // day trips, close view only
 const dd=F?[]:dayDots().map(d=>({...d,s:sc(d.p),r:6.5*u,ids:[],on:o.sel===d.i&&o.day===d.j})),dc=look==='sat'?'#ffd23f':C.ink;
 for(const d of dd){g.beginPath();g.moveTo(...sc(d.base));g.lineTo(...d.s);g.strokeStyle=dc;g.globalAlpha=.7;g.lineWidth=1.6*u;g.setLineDash([3*u,4*u]);g.stroke();g.setLineDash([]);g.globalAlpha=1}
 for(const d of dd){g.beginPath();g.arc(...d.s,d.r,0,7);g.fillStyle=dc;g.fill();g.strokeStyle=C.halo;g.lineWidth=2.5*u;g.stroke();if(d.on){g.beginPath();g.arc(...d.s,d.r+5*u,0,7);g.strokeStyle=C.ink;g.stroke()}used.push([d.s[0]-d.r,d.s[1]-d.r,d.s[0]+d.r,d.s[1]+d.r])}
 if(dd.length){const b=vis.find(d=>d.ids.includes(S.close));if(b)dot(b)}
 if(head){badge(g,head.p,head.mode,head.an,21*u,C.red,'#fff',1);used.push([head.p[0]-24*u,head.p[1]-24*u,head.p[0]+24*u,head.p[1]+24*u])}
 // names
 g.lineJoin='round';g.textBaseline='middle';g.textAlign='left';
 const top=d=>F?(d.ids.includes(F.i)?1:0):d.on||d.ids.includes(o.sel)?1:0;
 for(const d of [...vis,...dd,...mini].sort((a,b)=>top(b)-top(a)||(a.small||0)-(b.small||0))){if(F&&d.later)continue;const big=F&&top(d)&&!head,fs=(d.small?13:big?21:15)*u,nm=(d.star?'★ ':'')+d.n;g.font=`${big?800:600} ${fs}px Overpass,sans-serif`;const tw=g.measureText(nm).width,H=fs*1.2,e=d.r+7*u,[x,y]=d.s;if(x<-60||x>w+60||y<-40||y>h+40)continue;
  const tries=[[x+e,y-H/2],[x-e-tw,y-H/2],[x-tw/2,y-e-H+4*u],[x-tw/2,y+e-4*u],[x+e*.7,y-e*.7-H],[x+e*.7,y+e*.7],[x-e*.7-tw,y-e*.7-H],[x-e*.7-tw,y+e*.7]];if(big)tries.unshift([x-tw/2,y-e-H]);
  const c=tries.find(q=>!clash(q[0],q[1],tw,H)&&q[0]>4&&q[0]+tw<w-4);if(!c&&!top(d))continue;const q=c||tries[0];used.push([q[0]-3,q[1],q[0]+tw+3,q[1]+H]);
  g.strokeStyle=C.halo;g.lineWidth=(big?5:4)*u;g.strokeText(nm,q[0],q[1]+H/2+1);g.fillStyle=C.ink;g.fillText(nm,q[0],q[1]+H/2+1);if(d.star){g.fillStyle=look==='sat'||dark()?'#ffd23f':'#b97f00';g.fillText('★',q[0],q[1]+H/2+1);g.fillStyle=C.ink}
  if(big){const s=n[F.i],t=[s.c,s.ele===null?'':(s.est?'about ':'')+high(s.ele,s.est)].filter(Boolean).join(', ');g.font=`600 ${14*u}px Overpass,sans-serif`;const t2=g.measureText(t).width,X=x-t2/2,Y=y+d.r+17*u;g.strokeText(t,X,Y);g.fillText(t,X,Y);used.push([X,Y-9*u,X+t2,Y+9*u])}}
 const small=(t,x,y)=>{g.strokeStyle=C.halo;g.lineWidth=3*u;g.globalAlpha=.9;g.strokeText(t,x,y);g.fillStyle=C.mut;g.fillText(t,x,y);g.globalAlpha=1};
 if((S.close>=0||z>7.400)&&places.length&&!F){const b=m.getBounds(),c=m.getCenter().lng,a=[];for(const q of places){if(!q.pop||q.lat<b.getSouth()||q.lat>b.getNorth())continue;const l=near(q.lon,c);if(l>b.getWest()&&l<b.getEast())a.push([q,l])}
  a.sort((x,y)=>y[0].pop-x[0].pop);g.font=`400 ${13*u}px Overpass,sans-serif`;let k=0;for(const[q,l]of a.slice(0,70)){if(k>15)break;const[x,y]=sc([l,q.lat]),tw=g.measureText(q.n).width;if(clash(x-4*u,y-8*u,tw+14*u,16*u))continue;g.beginPath();g.arc(x,y,2.5*u,0,7);g.fillStyle=C.mut;g.fill();small(q.n,x+7*u,y+1);used.push([x-4*u,y-8*u,x+tw+10*u,y+8*u]);k++}}
 const k=512*2**z/360;for(const l of labels){if(l.w*k<56*u)continue;const lo=[near(l.p[0],m.getCenter().lng),l.p[1]];if(hid(lo))continue;const[x,y]=sc(lo);if(x<0||x>w||y<0||y>h)continue;const f=Math.min(19,13+l.w*k/170)*u;g.font=`400 ${f}px Overpass,sans-serif`;const tw=g.measureText(l.n).width;if(tw>l.w*k*1.05||clash(x-tw/2,y-f/2,tw,f))continue;small(l.n,x-tw/2,y);used.push([x-tw/2,y-f/2,x+tw/2,y+f/2])}}
const P2={};function badge(g,p,mode,an,r,bg,fg,ring){g.save();g.translate(...p);if(ring){g.beginPath();g.arc(0,r*.12,r*1.15,0,7);g.fillStyle='#0005';g.fill()}g.beginPath();g.arc(0,0,r,0,7);g.fillStyle=bg;g.fill();g.strokeStyle='#fff';g.lineWidth=ring?r*.13:r*.12;g.stroke();const s=r/16;if(mode==='air')g.rotate(an+Math.PI/2);else if(mode!=='sea'&&Math.cos(an)<0&&mode!=='land')g.scale(-1,1);g.scale(s,s);g.translate(-12,-12);g.fillStyle=fg;g.fill(P2[mode]||=new Path2D(ICON[mode]));g.restore()}

// Camera
$('grab').hidden=false;
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,phone=()=>matchMedia('(max-width:640px)').matches;
const box=P=>{const[a,b]=d3.extent(P,p=>p[0]),[c,d]=d3.extent(P,p=>p[1]);return[[a,c],[b,d]]};
const allPts=()=>[...G.at,...G.legs.flatMap(l=>l.pts)],corePts=()=>{const t=trip(),P=[...G.at.filter((_,i)=>!isHome(t,i)),...G.legs.filter((_,i)=>counted(t,i+1)).flatMap(l=>l.pts)];return P.length?P:allPts()};
function whole(m,pad,P=corePts(),max=7.500){if(!P.length)return{center:[15,25],zoom:1.300,pitch:0,bearing:0};const b=box(P);
 if(b[1][0]-b[0][0]>150)return{center:[(b[0][0]+b[1][0])/2,Math.max(-35,Math.min(35,(b[0][1]+b[1][1])/2))],zoom:Math.max(.5,Math.log2(Math.min(m.getContainer().clientWidth,m.getContainer().clientHeight)/512*2.600)),pitch:0,bearing:0};
 m.setPadding({top:0,right:0,bottom:0,left:0});const c=m.cameraForBounds(b,{padding:pad,maxZoom:max,bearing:0});return{center:[c.center.lng,c.center.lat],zoom:c.zoom,pitch:0,bearing:0}}
const PAD=()=>phone()?{top:112,right:46,bottom:Math.min(sheetH,ch*.55)+30,left:46}:{top:84,right:84,bottom:46,left:70};
const go=(c,ms=900)=>{if(!M)return;calm()||!ms?M.jumpTo(c):M.easeTo({...c,duration:ms})};
// On a phone the trip panel is a sheet: pull it up to fill the screen, or down until only the map is left
const PEEK=34;let sheet_='half',sheetH=0,fitted=true,before=null;
const snapH=k=>{const H=innerHeight;return k==='full'?H:k==='half'?Math.round(H*.46):PEEK};
function setSheet(k,quiet){sheet_=k;const on=phone();sheetH=on?snapH(k):0;document.body.style.setProperty('--sh',sheetH+'px');document.body.dataset.sheet=on?k:'';$('grab').setAttribute('aria-label',k==='down'?'Show the trip panel':k==='half'?'Fill the screen with the trip panel':'Show the map');if(on&&!quiet&&fitted&&S.close<0&&!show&&k!=='full')fit(350)}
{const g=$('grab');let y0=0,h0=0,t0=0,on=false,moved=false;
 g.addEventListener('pointerdown',e=>{if(!phone())return;on=true;moved=false;y0=e.clientY;h0=$('side').offsetHeight;t0=e.timeStamp;g.setPointerCapture(e.pointerId);document.body.classList.add('pull')});
 g.addEventListener('pointermove',e=>{if(!on)return;if(Math.abs(e.clientY-y0)>4)moved=true;document.body.style.setProperty('--sh',Math.max(PEEK,Math.min(innerHeight,h0+y0-e.clientY))+'px')});
 const end=e=>{if(!on)return;on=false;document.body.classList.remove('pull');if(!moved){setSheet(sheet_);return}const h=h0+y0-e.clientY,v=(y0-e.clientY)/Math.max(1,e.timeStamp-t0),K=['down','half','full'];let k;if(Math.abs(v)>.5){const at=K.findIndex(x=>snapH(x)>=h);k=v>0?K[at<0?2:at]:K[Math.max(0,(at<0?3:at)-1)]}else k=K.reduce((a,b)=>Math.abs(snapH(b)-h)<Math.abs(snapH(a)-h)?b:a);before=null;setSheet(k)};
 g.addEventListener('pointerup',end);g.addEventListener('pointercancel',end);
 g.addEventListener('click',()=>{if(moved){moved=false;return}before=null;setSheet(sheet_==='down'?'half':sheet_==='half'?'full':'half')})}
const tuck=()=>{if(phone()&&sheet_!=='down'){before=sheet_==='full'?'half':sheet_;setSheet('down',true)}},untuck=()=>{if(phone()&&before){setSheet(before,true);before=null}};
$('wide').onclick=()=>{const w=document.body.classList.toggle('wide');$('wide').textContent=w?'Show list':'Hide list'};
addEventListener('resize',()=>setSheet(sheet_,true));
const near1=()=>$('map').classList.toggle('near',S.close>=0);
const fit=ms=>{if(!M)return;if(S.close>=0){S.close=-1;S.day=-1;card()}near1();if(!show)untuck();fitted=true;M.keyboard.enable();go(whole(M,PAD()),ms)};
const nearTowns=()=>can()?loadPlaces():Promise.resolve();
function closeUp(i){S.close=i;S.day=-1;near1();tuck();card();const P=closePts();if(M){M.keyboard.disable();const c=whole(M,phone()?{top:64,right:56,bottom:Math.min(ch*.62,$('card').hidden?90:$('card').offsetHeight+PEEK+34),left:56}:{top:90,right:cw>560?380:80,bottom:50,left:60},P,P.length<2?8.300:9.400);S.ck=c.zoom;calm()?M.jumpTo(c):M.flyTo({...c,duration:1500,essential:true})}getFine();card();list();nearTowns().then(redraw).catch(()=>{})}
if(M){let first=true;const size=()=>{const r=$('gl').getBoundingClientRect();if(!r.width)return;cw=r.width;ch=r.height;const d=devicePixelRatio||1;if(cv.width!==Math.round(cw*d)||cv.height!==Math.round(ch*d)){cv.width=Math.round(cw*d);cv.height=Math.round(ch*d);M.resize();redraw();setTimeout(redraw,60)}if(first){first=false;fit(0)}};
 const ro=new ResizeObserver(size);ro.observe($('gl'));size();
 M.on('render',()=>{if(!cw)return;tint();if(show)show();else{paint(ctx,M,cw,ch,devicePixelRatio||1,{sel:S.sel,day:S.day});place()}});
 M.on('zoom',e=>{if(M.getZoom()>5.200)getFine();if(e.originalEvent)fitted=false;if(!show&&S.close>=0&&e.originalEvent&&M.getZoom()<S.ck-2.300){S.close=-1;S.day=-1;near1();M.keyboard.enable();card()}});
 M.on('movestart',e=>{if(e.originalEvent)fitted=false});
 M.on('error',e=>console.warn('map',e.error?.message));
 M.on('mousemove',e=>{if(pin===null&&!show)M.getCanvas().style.cursor=hit(e.point)?'pointer':''});
 M.on('click',e=>{if(show){stopFilm();return}if(pin!==null){dropPin(e.lngLat.lng,e.lngLat.lat);return}const d=hit(e.point);if(d?.base){S.sel=d.i;S.day=d.j;card();list();redraw()}else if(d)select(d.ids.includes(S.sel)?S.sel:d.ids[0]);else select(-1)});
 M.getCanvas().setAttribute('aria-label','Map of the route. Every stop is also in the list.')}
new MutationObserver(()=>restyle()).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>restyle());document.fonts?.ready.then(redraw);
const hit=q=>{let b=null,bd=1e9;const go=(d,r)=>{const s=M.project(d.p),x=Math.hypot(s.x-q.x,s.y-q.y)-r;if(x<11&&x<bd){bd=x;b=d}};for(const d of dayDots())go(d,7);for(const d of G.dots)go(d,rad(d.days));return b};
let pin=null;
function select(i){S.sel=i;S.day=-1;if(i>=0&&M&&(S.close<0||!same(S.close)?.ids.includes(i)))closeUp(i);else{if(i>=0)S.close=i;card();list();redraw()}if(i>=0){const x=document.querySelector('.stop.on'),b=x?.getBoundingClientRect(),p=$('side').getBoundingClientRect();if(b&&(b.top<p.top||b.bottom>p.bottom))x.scrollIntoView({block:'nearest'})}}

// Detail card
function place(){const c=$('card');if(c.hidden||cw<=0||phone())return;if(S.close>=0){c.style.left=cw-c.offsetWidth-12+'px';c.style.top='66px';return}const p=S.day>=0?dayDots().find(d=>d.i===S.sel&&d.j===S.day)?.p||G.at[S.sel]:G.at[S.sel];if(!p)return;const{x,y}=M.project(p),r=(S.day>=0?7:rad(trip().stops[S.sel].days))+16,w=c.offsetWidth,h=c.offsetHeight;
 let l=x+r;if(l+w>cw-10)l=x-r-w;if(l<10)l=Math.max(10,Math.min(cw-w-10,x-w/2));c.style.left=l+'px';c.style.top=Math.max(66,Math.min(ch-h-10,y-h/2))+'px'}
// Units
S.tab=pref('tab','info');let unit=pref('unit','km');const far=(mi,d)=>num(unit==='km'?mi*1.609344:mi)+(unit==='km'?' km':' mi'),ft=m=>m*3.28084;
const hk=(km,u=1)=>(Math.round((unit==='km'?km:km/1.609344)*10)/10).toLocaleString('en-US')+(u?unit==='km'?' km':' mi':''),toKm=v=>unit==='km'?v:v*1.609344;
const high=(m,est)=>{const v=unit==='km'?m:ft(m);return num(est?Math.round(v/10)*10:v)+(unit==='km'?' m':' ft')};
const figs=(s,e)=>`<div><dt>Elevation${s.pin&&e?(unit==='km'?' (m)':' (ft)'):''}</dt><dd>${s.pin&&e?`<input id="ce" inputmode="numeric" aria-label="Elevation" value="${s.ele===null?'':Math.round(unit==='km'?s.ele:ft(s.ele))}">`:s.ele===null?'Unknown':(s.est?'~':'')+high(s.ele,s.est)}</dd></div><div><dt>Population</dt><dd>${s.pin&&e?`<input id="cp" inputmode="numeric" aria-label="Population" value="${s.pop??''}">`:s.pop?num(s.pop):'Unknown'}</dd></div>`;
const starB=s=>can()?`<button class="star" id="sr" aria-pressed="${!!s.star}" aria-label="Favorite" title="Favorite">${s.star?'★':'☆'}</button>`:s.star?'<span class="star" title="Favorite">★</span>':'';
const title=(s,e)=>`<button class="plain x" id="cx" aria-label="Close">×</button>${starB(s)}<div>${s.pin&&e?`<input id="cn" aria-label="Place name" value="${esc(s.n)}" maxlength="80" style="width:calc(100% - 84px);font-weight:600">`:`<h2>${esc(s.n)}</h2>`}<div>${esc([s.r,s.c].filter(Boolean).join(', '))}</div></div>`;
function card(){const c=$('card'),t=trip(),s=t.stops[S.sel];if(!s){c.hidden=true;return}c.hidden=false;const e=can(),i=S.sel,ds=dates(t),d=same(i),q=S.day>=0?s.trips?.[S.day]:null,on=(id,ev,f)=>$(id)?.addEventListener(ev,f),get=t=>q?t.stops[i].trips[S.day]:t.stops[i];
 if(!q)S.day=-1;const up=S.close>=0&&d.ids.includes(S.close),tr=s.trips||[],P=e&&S.tab==='plan',hks=s.hikes||[],scr=c.scrollTop,was=c.dataset.k,key=i+S.tab+S.day;c.dataset.k=key;
 if(q)c.innerHTML=`${title(q,e)}<div class="mut">Day trip from ${esc(s.n)}, ${far(dist(s,q))} away</div><dl>${figs(q,e)}</dl>
 ${e?`<label class="mut" for="dd">Date<input id="dd" type="date" value="${esc(q.date||'')}" ${ds?`min="${iso(ds[i][0])}" max="${iso(ds[i][1])}"`:''}></label>`:q.date?`<div><b>${fmt(pd(q.date),1)}</b></div>`:''}
 ${e?`<label class="mut">Notes<textarea id="cnote" maxlength="8000" placeholder="What was it like?">${esc(q.note)}</textarea></label>`:q.note?`<p>${esc(q.note)}</p>`:''}
 <div class="row act"><button id="bk">Back to ${esc(s.n)}</button>${e?'<button id="rm">Remove</button>':''}</div>`;
 else c.innerHTML=`${title(s,P)}
 ${e?`<div class="seg" id="tab" role="group" aria-label="Show"><button value="info" aria-pressed="${!P}">Info</button><button value="plan" aria-pressed="${P}">Plan</button></div>`:''}
 <div class="nav"><button id="pv" ${i?`aria-label="Previous stop, ${esc(t.stops[i-1].n)}"`:'disabled'}>‹ <span>${i?esc(t.stops[i-1].n):'Start'}</span></button><button id="fr">${up?'Zoom out':'Zoom in'}</button><button id="nx" ${t.stops[i+1]?`aria-label="Next stop, ${esc(t.stops[i+1].n)}"`:'disabled'}><span>${t.stops[i+1]?esc(t.stops[i+1].n):'End'}</span> ›</button></div>
 ${d.ids.length>1?`<div class="row act">${d.ids.map((q,j)=>`<button id="v${j}" data-v="${q}" ${q===i?'class="go"':''}>${ds?span(...ds[q]):'Visit '+(j+1)}</button>`).join('')}</div>`:''}
 ${P?`<div class="two"><label class="mut">Arrive<input id="da" type="date" value="${ds?iso(ds[i][0]):''}"></label><label class="mut">Leave<input id="dl" type="date" value="${ds?iso(ds[i][1]):''}" ${ds?`min="${iso(ds[i][0])}"`:''}></label></div>
 <div class="row st"><button id="dm1" aria-label="One night less">−</button><input id="cd" inputmode="numeric" aria-label="Nights stayed" value="${s.days}"><button id="dp1" aria-label="One night more">+</button><span>${s.days===1?'night':'nights'}${d.ids.length>1?' this visit':''}</span></div>`
 :`<dl class="f3"><div><dt>Nights</dt><dd>${num(d.days)}${d.ids.length>1?`<small>over ${d.ids.length} visits</small>`:''}</dd></div>${figs(s,P)}</dl>
 <dl class="f2">${ds?`<div><dt>Dates</dt><dd>${span(...ds[i])}</dd></div>`:''}${i?`<div><dt>Getting here</dt><dd class="gh">${icon(s.mode)}${far(legMi(t,i))}</dd></div>`:''}</dl>`}
 ${P&&s.pin?`<dl>${figs(s,true)}</dl>`:''}
 ${P&&(!i||i===t.stops.length-1)?`<label class="ck"><input type="checkbox" id="hm" ${s.home?'checked':''}><span>${i?'End':'Start'} point only: leave it out of the distance, countries and places</span></label>`:''}
 ${e?`<label class="mut">Notes<textarea id="cnote" maxlength="8000" placeholder="What was it like?">${esc(s.note)}</textarea></label>`:s.note?`<p>${esc(s.note)}</p>`:''}
 ${P?`<div class="hk"><b>Hikes${s.hikes?.length?`, ${hk(d3.sum(s.hikes,x=>x.km))}`:''}</b>${(s.hikes||[]).map((x,j)=>`<div><input data-hn="${j}" aria-label="Hike name" maxlength="80" value="${esc(x.n)}"><input data-hk="${j}" inputmode="decimal" aria-label="Distance" value="${hk(x.km,0)}"><span>${unit}</span><button data-hx="${j}" aria-label="Remove ${esc(x.n)}">×</button></div>`).join('')}<div><input id="hn" aria-label="New hike name" maxlength="80" placeholder="Add a hike"><input id="hd" inputmode="decimal" aria-label="Distance" placeholder="0"><span>${unit}</span><button id="ha" aria-label="Add hike">+</button></div></div>`:hks.length?`<div><b>Hikes, ${hk(d3.sum(s.hikes,x=>x.km))}</b>${s.hikes.map(x=>`<div class="hv"><span>${esc(x.n)}</span><span>${hk(x.km)}</span></div>`).join('')}</div>`:''}
 ${tr.length||P?`<div><b>Day trips</b>${tr.map((q,j)=>`<button class="dt" data-d="${j}" id="dt${j}"><i></i><span>${esc(q.n)}</span><span class="mut">${q.date?fmt(pd(q.date))+', ':''}${far(dist(s,q))}</span></button>`).join('')}${P?`<input id="dq" type="text" role="combobox" aria-expanded="false" aria-controls="dhits" autocomplete="off" aria-label="Add a day trip" placeholder="Add a day trip"><ul class="hits" id="dhits" role="listbox" hidden></ul>`:''}</div>`:''}
 ${P?`<div class="row act"><button id="up" ${i?'':'disabled'}>Move earlier</button><button id="dn" ${i<t.stops.length-1?'':'disabled'}>Move later</button><button id="rm">Remove</button></div>`:''}`;
 c.scrollTop=was===key?scr:0;c.querySelectorAll('#tab button').forEach(b=>b.onclick=()=>{S.tab=b.value;keep('tab',S.tab);card();$('tab')?.querySelector(`[value=${S.tab}]`)?.focus()});
 on('cx','click',()=>select(-1));on('bk','click',()=>{S.day=-1;card();redraw()});on('fr','click',()=>up?zoomOut():closeUp(i));on('pv','click',()=>{select(i-1);$('pv')?.focus()});on('nx','click',()=>{select(i+1);$('nx')?.focus()});
 on('sr','click',()=>{edit(t=>{const x=get(t);if(x.star)delete x.star;else x.star=true});$('sr')?.focus()});on('hm','change',ev=>setHome(i,ev.target.checked));
 c.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>select(+b.dataset.v));
 c.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{const j=+b.dataset.d;if(!up)closeUp(i);S.sel=i;S.day=j;card();list();redraw()});if(!e){place();return}
 const setD=n=>edit(t=>{t.stops[i].days=Math.max(0,Math.min(3650,Math.round(n)||0))});
 on('dm1','click',()=>setD(s.days-1));on('dp1','click',()=>setD(s.days+1));on('cd','change',ev=>setD(+ev.target.value));
 on('da','change',ev=>{if(DAY.test(ev.target.value))arrive(i,pd(ev.target.value))});on('dl','change',ev=>{if(DAY.test(ev.target.value))leave(i,pd(ev.target.value))});
 on('dd','change',ev=>edit(t=>{const v=ev.target.value;if(DAY.test(v))get(t).date=v;else delete get(t).date}));
 on('cnote','focus',()=>snap());on('cnote','input',ev=>{get(trip()).note=ev.target.value;save()});
 on('cn','change',ev=>edit(t=>{get(t).n=ev.target.value.trim()||'Unnamed place'}));
 const n=v=>{v=v.replace(/[, ]/g,'');return v===''||!Number.isFinite(+v)?null:+v};
 on('ce','change',ev=>edit(t=>{const v=n(ev.target.value);get(t).ele=v===null?null:unit==='km'?v:v/3.28084}));on('cp','change',ev=>edit(t=>{get(t).pop=n(ev.target.value)}));
 on('up','click',()=>moveStop(i,i-1));on('dn','click',()=>moveStop(i,i+1));
 const dec=v=>{v=v.trim().replace(/\s|km|mi/gi,'');v=/^\d+,\d{1,2}$/.test(v)?v.replace(',','.'):v.replace(/,/g,'');return v!==''&&+v>=0&&+v<10000?+v:null};
 // Typing in a hike row must not redraw the card, or Tab would lose its place
 const quiet=f=>{snap();f(trip().stops[i]);save();panel();list();const b=c.querySelector('.hk>b');if(b)b.textContent=`Hikes, ${hk(d3.sum(trip().stops[i].hikes||[],x=>x.km))}`};
 c.querySelectorAll('[data-hn]').forEach(x=>x.onchange=()=>quiet(s=>{s.hikes[+x.dataset.hn].n=x.value.trim()||'Hike'}));
 c.querySelectorAll('[data-hk]').forEach(x=>x.onchange=()=>{const v=dec(x.value),h=trip().stops[i].hikes[+x.dataset.hk];if(v===null){x.value=hk(h.km,0);say('Enter the distance as a number.');return}quiet(()=>{h.km=toKm(v)})});
 c.querySelectorAll('[data-hx]').forEach(x=>x.onclick=()=>edit(t=>{const h=t.stops[i].hikes;h.splice(+x.dataset.hx,1);if(!h.length)delete t.stops[i].hikes}));
 if($('hn')){const d=S.hd?.i===i?S.hd:S.hd={i,n:'',k:''};$('hn').value=d.n;$('hd').value=d.k;$('hn').oninput=()=>d.n=$('hn').value;$('hd').oninput=()=>d.k=$('hd').value;
  const add=()=>{const n=d.n.trim(),v=dec(d.k);if(!n&&!d.k.trim()){$('hn').focus();return}if(v===null){say('How long was the hike? Enter the distance as a number.');$('hd').focus();return}S.hd=null;edit(t=>(t.stops[i].hikes||=[]).push({n:n||'Hike',km:toKm(v)}));$('hn')?.focus()};
  $('ha').onclick=add;$('hn').onkeydown=e=>{if(e.key==='Enter')$('hd').focus()};$('hd').onkeydown=e=>{if(e.key==='Enter')add()}}
 if($('dq'))combo($('dq'),$('dhits'),()=>[s,true],x=>addDay(i,x),x=>startPin(x,i));
 on('rm','click',()=>{const j=S.day;if(q){S.day=-1;edit(t=>{t.stops[i].trips.splice(j,1);if(!t.stops[i].trips.length)delete t.stops[i].trips})}else{S.sel=-1;S.close=-1;edit(t=>t.stops.splice(i,1))}say(`Removed ${(q||s).n}. Undo brings it back.`)});place()}
// Stays follow on from each other, so a date moves the neighbor's edge too
function leave(i,b){const t=trip(),ds=dates(t);if(!ds){edit(t=>{t.start=iso(plus(b,-d3.sum(t.stops.slice(0,i+1),s=>s.days)))});return}
 const n=gap(ds[i][0],b);if(n<0||n>3650){say('That is before you arrived.');card();return}edit(t=>{t.stops[i].days=n})}
function arrive(i,a){const t=trip(),ds=dates(t);if(!ds){edit(t=>{t.start=iso(plus(a,-d3.sum(t.stops.slice(0,i),s=>s.days)))});return}
 const pre=i?gap(ds[i-1][0],a):0,own=gap(a,ds[i][1]);if(pre<0||pre>3650){say(`That is before you got to ${t.stops[i-1].n}.`);card();return}
 edit(t=>{if(i)t.stops[i-1].days=pre;else t.start=iso(a);if(own>0&&own<=3650)t.stops[i].days=own});if(i)say(`${t.stops[i-1].n} now ends the day you arrived.`)}
function addDay(i,x){const{days,mode,...q}=x;if(!trip().stops[i])return;edit(t=>(t.stops[i].trips||=[]).push({...q,note:''}));S.sel=i;closeUp(i);say(`Added ${q.n} as a day trip.`)}
function setHome(i,on){edit(t=>{if(on)t.stops[i].home=true;else delete t.stops[i].home});say(on?`${trip().stops[i].n} is left out of the totals.`:`${trip().stops[i].n} counts again.`)}
function moveStop(a,b){if(a===b)return;S.via=-1;const o=trip().stops,cur=o[S.sel],cl=o[S.close];edit(t=>{const[s]=t.stops.splice(a,1);t.stops.splice(b,0,s);S.sel=cur?t.stops.indexOf(cur):-1;S.close=cl?t.stops.indexOf(cl):-1})}

// Side panel
let dragged=false;
function list(){const t=trip(),e=can(),ds=dates(t),now=new Date(),fo=document.activeElement?.id;
 $('stops').className=e?'ed':'';
 $('stops').innerHTML=t.stops.map((s,i)=>{const r=Math.max(7,rad(s.days)*1.250),o=t.stops[i-1],fut=ds&&ds[i][0]>now;return(i?`<li class="leg${fut?' fut':''}">${line(s.mode,1)}<div class="lg">${e?`<label class="md">${icon(s.mode)}<select id="m${i}" data-m="${i}" aria-label="How you got to ${esc(s.n)}">${Object.keys(MODES).map(m=>`<option value="${m}" ${m===s.mode?'selected':''}>${MODES[m]}</option>`).join('')}</select></label>`:`<span class="md">${icon(s.mode)}${MODES[s.mode]}</span>`}<span class="km">${far(legMi(t,i))}${counted(t,i)?'':', not counted'}</span>${(s.via||[]).map((v,j)=>`<span class="via">via ${esc(v.n)}${e?`<button data-vx="${i},${j}" aria-label="Remove ${esc(v.n)}">×</button>`:''}</span>`).join('')}${e?S.via===i?`<div class="vq"><input id="vq" type="text" role="combobox" aria-expanded="false" aria-controls="vhits" autocomplete="off" aria-label="Passing through" placeholder="Passing through…"><ul class="hits" id="vhits" role="listbox" hidden></ul></div>`:`<button class="addv" id="w${i}" data-v="${i}">+ via</button>`:''}</div></li>`:'')+
 `<li class="stop${i===S.sel?' on':''}" data-s="${i}"><span class="dot"><i class="${fut?'fut':''}" style="width:${r}px;height:${r}px"></i></span><button class="nm" id="s${i}" data-go="${i}"><b>${esc(s.n)}</b><span class="mut">${esc([s.r,s.c].filter(Boolean).join(', '))}${s.trips?.length?`<br>${pl(s.trips.length,'day trip')}`:''}${s.hikes?.length?`<br>${pl(s.hikes.length,'hike')}, ${hk(d3.sum(s.hikes,x=>x.km))}`:''}</span></button><span class="days">${ds&&ds[i][0]<=now&&now<ds[i][1]?'<em>You’re here</em>':''}${ds?`<b>${span(...ds[i])}</b>`:''}<span>${s.days?pl(s.days,'night'):'passing'}</span></span>${e?`<button class="star" id="f${i}" data-f="${i}" aria-pressed="${!!s.star}" aria-label="Favorite ${esc(s.n)}">${s.star?'★':'☆'}</button><span class="grip" title="Drag to reorder" aria-hidden="true"><svg viewBox="0 0 10 16"><circle cx="2" cy="2" r="1.500"/><circle cx="8" cy="2" r="1.500"/><circle cx="2" cy="8" r="1.500"/><circle cx="8" cy="8" r="1.500"/><circle cx="2" cy="14" r="1.500"/><circle cx="8" cy="14" r="1.500"/></svg></span>`:s.star?'<span class="star">★</span>':''}${isHome(t,i)?`<div class="hb">Not counted in the totals${e?` <button data-h="${i}" data-on="">Count it</button>`:''}</div>`:e&&t.stops.length>2&&(!i||i===t.stops.length-1)&&s.cc!==t.stops[i?i-1:1].cc?`<div class="hb"><button data-h="${i}" data-on="1">Leave out of totals</button></div>`:''}</li>`}).join('')||(isEx()?'':'<li class="mut">No stops yet. Add your first city above, or paste the whole list.</li>');
 if($('vq')){combo($('vq'),$('vhits'),()=>[t.stops[S.via-1],true],x=>addVia(S.via,x),x=>startPin(x,-1,S.via));$('vq').onkeydown=(f=>k=>{if(k.key==='Escape'&&$('vhits').hidden){S.via=-1;list()}else f(k)})($('vq').onkeydown);$('vq').focus({preventScroll:true})}
 else if(fo&&/^[mswf]\d/.test(fo))$(fo)?.focus({preventScroll:true})}
function addVia(i,x){const{days,mode,...q}=x;S.via=-1;const l=trip().stops[i].via?.at(-1);if(l&&l.n===q.n&&l.lat===q.lat){list();return}edit(t=>(t.stops[i].via||=[]).push(q));say(`Now going via ${q.n}.`)}
$('stops').addEventListener('click',e=>{const g=e.target.closest('[data-go]'),v=e.target.closest('[data-v]'),x=e.target.closest('[data-vx]'),f=e.target.closest('[data-f]'),h=e.target.closest('[data-h]');if(dragged)return;if(f)edit(t=>{const s=t.stops[+f.dataset.f];if(s.star)delete s.star;else s.star=true});else if(h)setHome(+h.dataset.h,!!h.dataset.on);else if(x){const[i,j]=x.dataset.vx.split(',').map(Number);edit(t=>{t.stops[i].via.splice(j,1);if(!t.stops[i].via.length)delete t.stops[i].via})}else if(v){S.via=+v.dataset.v;list()}else if(g)select(+g.dataset.go)});
$('stops').addEventListener('change',e=>{const i=e.target.dataset.m;if(i)edit(t=>{t.stops[+i].mode=e.target.value})});
// Drag a row anywhere with a mouse; on a touch screen, by its handle, so the list still scrolls
{let from=-1,to=-1,y0=0,on=false,row=null,sy=0;const L=$('stops'),S1=$('side'),rows=()=>[...L.querySelectorAll('.stop')];
 L.addEventListener('pointerdown',e=>{dragged=false;const d=e.target.closest('.stop');if(!d||!can()||e.button||e.target.closest('.star,.hb')||e.pointerType!=='mouse'&&!e.target.closest('.grip,.dot'))return;from=to=+d.dataset.s;y0=e.clientY;sy=S1.scrollTop;row=d;on=false});
 L.addEventListener('pointermove',e=>{if(from<0)return;if(!on){if(Math.abs(e.clientY-y0)<5)return;on=dragged=true;L.setPointerCapture(e.pointerId);L.classList.add('dragging');row.classList.add('lift')}e.preventDefault();
  const b=S1.getBoundingClientRect();if(e.clientY<b.top+44)S1.scrollTop-=12;if(e.clientY>b.bottom-44)S1.scrollTop+=12;row.style.transform=`translateY(${e.clientY-y0+S1.scrollTop-sy}px)`;
  const r=rows();to=r.findIndex((x,i)=>{if(i===from)return false;const b=x.getBoundingClientRect();return e.clientY<b.top+b.height/2});if(to<0)to=r.length;const same=to===from||to===from+1;r.forEach((x,i)=>{x.classList.toggle('over',!same&&i===to);x.classList.toggle('under',!same&&to===r.length&&i===r.length-1)})});
 const end=ok=>{if(from<0)return;const f=from,t=to>from?to-1:to,was=on;from=-1;on=false;L.classList.remove('dragging');if(!was)return;setTimeout(()=>dragged=false,0);if(ok&&t!==f&&t>=0){moveStop(f,t);say('Moved. Undo puts it back.')}else list()};L.addEventListener('pointerup',()=>end(true));L.addEventListener('pointercancel',()=>end(false))}
function panel(){const t=trip(),e=can(),ex=isEx();document.body.classList.toggle('ex',ex);
 const sh=shared();$('eg').hidden=!(ex||sh)||!(S.edit&&S.ready);$('egt').textContent=sh?'Someone shared this trip with you.':'This is an example route. Tap any dot to look around.';$('keepit').hidden=!sh;$('bar').hidden=ex||sh&&S.trips.size<2;$('new').hidden=!(S.edit&&S.ready);$('share').hidden=t.stops.length<1||ex;$('view').hidden=!t.stops.length&&!e;$('safe').hidden=!SITE||!e;$('find').hidden=!e;$('del').hidden=!e;$('sd').hidden=!e;$('name').hidden=!e;$('h').hidden=e;$('h').textContent=t.name||'Untitled trip';
 if(document.activeElement!==$('name'))$('name').value=t.name;if(document.activeElement!==$('start'))$('start').value=t.start;
 $('pick').innerHTML=[...S.trips].sort((a,b)=>b[1].made-a[1].made).map(([id,x])=>`<option value="${esc(id)}">${esc(x.name||'Untitled trip')}</option>`).join('');$('pick').value=S.cur??'';$('undo').disabled=!S.undo.length;
 const n=t.stops,cn=core(t),ls=lands(t),days=d3.sum(cn,s=>s.days),{by,away,hikes,hikeKm}=byMode(t);$('make').hidden=n.length<2;
 const ds=dates(t);$('when').textContent=ds?.length?`${fmt(ds[0][0],1)} to ${fmt(ds.at(-1)[1],1)}`:'';
 $('stats').innerHTML=n.length?[[new Set(cn.map(s=>s.lat+','+s.lon)).size,'places'],[ls.length,'countries'],[days,'nights']].map(([v,l])=>`<div><dt>${v===1?({places:'place',countries:'country',nights:'night'})[l]:l}</dt><dd>${num(v)}</dd></div>`).join(''):'';
 $('modes').innerHTML=Object.keys(by).filter(m=>by[m]>0).map(m=>`<div>${line(m)}<span>${MODES[m]}</span><b>${far(by[m])}</b></div>`).join('')+(hikes?`<div><span class="hi">${icon('hike')}</span><span>${pl(hikes,'hike')}</span><b>${hk(hikeKm)}</b></div>`:'')+(away?`<div class="mut"><span></span><span>Getting there and back</span><span>${far(away)}, not counted</span></div>`:'');
 $('lands').innerHTML=ls.map(l=>{const a=provs?.get(l.cc),k=new Set(l.stops.filter(s=>s.days>0).map(s=>provOf(s)?.id).filter(x=>x!==undefined)).size;return`<li>${flag(l.cc)}<b>${esc(l.c)}</b><span class="mut">${pl(l.nights,'night')}${a&&a.length>1&&k?`, ${k} of ${a.length} provinces`:''}</span></li>`}).join('');
 const fv=n.flatMap((s,i)=>[...(s.star?[[i,-1,s.n]]:[]),...(s.trips||[]).flatMap((q,j)=>q.star?[[i,j,q.n]]:[])]).filter((f,i,a)=>a.findIndex(x=>x[2]===f[2])===i);
 $('favs').innerHTML=fv.length?'<span class="star">★</span>'+fv.map(([i,j,x])=>`<button data-i="${i}" data-j="${j}">${esc(x)}</button>`).join(''):'';profile(t)}
$('favs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;select(+b.dataset.i);if(+b.dataset.j>=0){S.day=+b.dataset.j;card();redraw()}});
function profile(t){const n=core(t).filter(s=>s.ele!==null),b=$('prof');if(n.length<2){b.innerHTML='';return}
 const tot=d3.sum(n,s=>Math.max(s.days,.4))+(n.length-1)*.8,hi=d3.max(n,s=>s.ele),lo=Math.min(0,d3.min(n,s=>s.ele)),top=n.find(s=>s.ele===hi),y=e=>76-(e-lo)/Math.max(hi-lo,300)*70;let x=0;const P=[];n.forEach((s,i)=>{if(i)x+=.8;P.push([x,y(s.ele)]);x+=Math.max(s.days,.4);P.push([x,y(s.ele)])});
 const d='M'+P.map(p=>(p[0]/tot*340).toFixed(1)+' '+p[1].toFixed(1)).join('L');
 b.innerHTML=`<div class="mut" style="margin-bottom:6px">Highest stop: <b style="color:var(--ink)">${esc(top.n)}, ${high(hi,top.est)}</b></div><svg viewBox="0 0 340 78" preserveAspectRatio="none" role="img" aria-label="Elevation over the trip"><path d="${d}L340 78L0 78Z" fill="var(--hill)"/><path d="${d}" fill="none" stroke="var(--ink)" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>`}
// Day by day: one row per date, with what is planned and any travel that day
function dayRows(t){const n=t.stops;if(!n.length)return[];let b=0;const base=n.map(s=>{const x=b;b+=s.days;return x}),st=t.start?pd(t.start):null,R=[];
 for(let D=0;D<=Math.min(b,400);D++){let i=n.length-1,o=n[i].days;if(D<b){i=n.findIndex((s,k)=>base[k]<=D&&D<base[k]+s.days);o=D-base[i]}const date=st?plus(st,D):null;
  R.push({D,date,i,o,arr:n.map((_,k)=>k).filter(k=>k&&base[k]===D),trips:date?n.flatMap(s=>(s.trips||[]).filter(q=>q.date===iso(date))):[]})}return R}
const wd=d=>d.toLocaleDateString('en-US',{weekday:'short'});
const HOW={land:'by land',car:'by car',moto:'by motorcycle',foot:'on foot',air:'by plane',sea:'by boat'};
const hop=(t,k)=>`${t.stops[k-1].n} to ${t.stops[k].n}${t.stops[k].via?.length?' via '+t.stops[k].via.map(v=>v.n).join(' and '):''}, ${far(legMi(t,k))} ${HOW[t.stops[k].mode]}`;
let view=pref('view','route');
function days(){const el=$('days'),t=trip(),e=can(),now=iso(new Date());document.body.classList.toggle('vd',view==='days');setSeg('view',view);if(view!=='days')return;if(el.contains(document.activeElement)&&document.activeElement.tagName==='TEXTAREA')return;
 const R=dayRows(t);el.innerHTML=(e&&R.length&&!t.start?'<li class="mut">Set a start date above to see real dates here.</li>':'')+R.map(d=>{const s=t.stops[d.i],p=s.plan?.[d.o]||'',today=d.date&&iso(d.date)===now;return`<li class="day${today?' today':''}"><div class="dn"><b>${d.date?wd(d.date):'Day'}</b><span>${d.date?fmt(d.date):d.D+1}</span></div><div class="db"><button class="nm" data-go="${d.i}"><b>${esc(s.n)}</b>${d.date?`<span class="mut">${today?'Today':'Day '+(d.D+1)}</span>`:''}</button>${d.arr.map(k=>`<div class="tr">${icon(t.stops[k].mode)}<span>${esc(hop(t,k))}</span></div>`).join('')}${d.trips.map(q=>`<div class="tr"><i class="dd"></i><span>Day trip to ${esc(q.n)}</span></div>`).join('')}${e?`<textarea rows="1" id="p${d.i}-${d.o}" data-i="${d.i}" data-o="${d.o}" maxlength="2000" aria-label="Plan for ${d.date?fmt(d.date):'day '+(d.D+1)}" placeholder="What’s the plan?">${esc(p)}</textarea>`:p?`<p>${esc(p)}</p>`:''}</div></li>`}).join('')||(e?'<li class="mut">Add some stops first, then plan each day here.</li>':'');
 el.querySelectorAll('textarea').forEach(grow)}
const grow=x=>{x.style.height='auto';x.style.height=x.scrollHeight+2+'px'};
$('days').addEventListener('focusin',e=>{if(e.target.dataset.o!==undefined)snap()});
$('days').addEventListener('input',e=>{const x=e.target,o=+x.dataset.o,s=trip().stops[+x.dataset.i];if(!s||!can())return;const p=s.plan||=[];while(p.length<=o)p.push('');p[o]=x.value;while(p.length&&!p.at(-1))p.pop();if(!p.length)delete s.plan;grow(x);save()});
$('days').addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g)select(+g.dataset.go)});
$('view').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;view=b.value;keep('view',view);days()});

// Sharing. The whole trip travels inside the link, after the #, so it is never sent to any server
const b64=u=>{let s='';for(const c of u)s+=String.fromCharCode(c);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},un64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
async function pack(t,notes){const o=clean(JSON.parse(JSON.stringify(t)));delete o.made;for(const s of o.stops){if(!notes)delete s.note;else if(!s.note)delete s.note;for(const q of s.trips||[])if(!notes||!q.note)delete q.note;for(const x of[s,...(s.trips||[]),...(s.via||[])])for(const k of['pop','ele'])if(x[k]===null)delete x[k]}const u=new TextEncoder().encode(JSON.stringify(o));
 if(!window.CompressionStream)return'j'+b64(u);return'z'+b64(new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()))}
async function unpack(c){let u=un64(c.slice(1));if(c[0]==='z'){const rd=new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),P=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;n+=value.length;if(n>6e5)throw Error('too big');P.push(value)}u=new Uint8Array(await new Blob(P).arrayBuffer())}
 const o=JSON.parse(new TextDecoder().decode(u));if(!Array.isArray(o?.stops)||!o.stops.length||o.stops.length>300)throw Error('not a trip');return clean(o)}
const asText=t=>{const out=[t.name||'My trip'];for(const d of dayRows(t)){const s=t.stops[d.i];out.push('',`${d.date?`${wd(d.date)}, ${fmt(d.date)}`:'Day '+(d.D+1)}: ${s.n}`,...d.arr.map(k=>`  ${hop(t,k)}`),...d.trips.map(q=>`  Day trip to ${q.n}`),...(s.plan?.[d.o]?s.plan[d.o].split('\n').map(x=>'  '+x):[]))}return out.join('\n')};
const copy=async x=>{try{await navigator.clipboard.writeText(x);return true}catch{const a=document.createElement('textarea');a.value=x;$('sdlg').append(a);a.select();const ok=document.execCommand?.('copy');a.remove();return ok}};
let link='';const relink=async()=>{link='';const c=await pack(trip(),$('snote').checked).catch(()=>'');link=c&&location.origin+location.pathname+'#t='+c;$('slen').textContent=link.length>12000?'This trip has a lot of text, so the link is very long and some chat apps may cut it off. Leaving notes out helps.':''};
$('share').onclick=()=>{$('sm').textContent='';$('ssite').hidden=!SITE;$('snote').checked=false;if(SITE)relink();$('sdlg').showModal()};$('sx').onclick=()=>$('sdlg').close();$('snote').onchange=relink;
$('slink').onclick=async()=>{if(!link)return;if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({title:trip().name||'My trip',url:link});return}catch(e){if(e?.name==='AbortError')return}}$('sm').textContent=await copy(link)?'Link copied. Paste it in any chat.':'Could not copy the link.'};
$('scopy').onclick=async()=>{$('sm').textContent=await copy(asText(trip()))?'Copied. Paste it into WhatsApp or an email.':'Could not copy the list.'};
const leaveShared=()=>{if(SITE&&location.hash.startsWith('#t='))history.replaceState(null,'',location.pathname);S.trips.delete('shared')};
$('keepit').onclick=()=>{const t=JSON.parse(JSON.stringify(trip())),id=nid();leaveShared();t.made=Date.now();S.trips.set(id,t);S.cur=id;S.undo=[];save(id);all();say('Saved to your trips.')};

function all(){geom();const L=trip().stops.length;if(S.sel>=L)S.sel=-1;if(S.close>=L)S.close=-1;near1();panel();list();days();card();redraw()}
let mt;const say=(m,keep)=>{$('msg').textContent=m;clearTimeout(mt);if(!keep)mt=setTimeout(()=>$('msg').textContent='',6000)};

// Editing and saving
function snap(){const j=JSON.stringify(trip());if(S.undo.at(-1)?.j!==j)S.undo.push({id:S.cur,j});if(S.undo.length>60)S.undo.shift();$('undo').disabled=false}
function edit(f){if(!can())return;snap();f(trip());all();save()}
$('undo').onclick=()=>{let u;do u=S.undo.pop();while(u&&u.id===S.cur&&u.j===JSON.stringify(trip()));if(u&&S.trips.has(u.id)){S.cur=u.id;S.trips.set(u.id,JSON.parse(u.j));all();save()}else panel()};
const dirty=new Set(),saving=new Set();let busy=false,st;
function save(id=S.cur){dirty.add(id);clearTimeout(st);st=setTimeout(flush,700)}
async function flush(){if(busy||!S.backend)return;busy=true;let bad=false;
 for(const id of[...dirty]){const t=S.trips.get(id);dirty.delete(id);if(!t)continue;saving.add(id);try{await S.backend.set(id,JSON.parse(JSON.stringify(t)))}catch(e){dirty.add(id);bad=e?.code||'error'}saving.delete(id)}
 busy=false;if(bad==='invalid_argument'){S.edit=false;dirty.clear();all();say('You can look at this trip but not change it.',true)}else if(bad){say('Not saved yet. Trying again.',true);clearTimeout(st);st=setTimeout(flush,5000)}else{if(dirty.size)flush();else say('Saved')}}
const nid=()=>'t'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function create(){const id=nid();S.trips.set(id,{name:'My trip',start:'',made:Date.now(),stops:[]});S.cur=id;S.sel=S.day=S.close=-1;S.undo=[];all();return id}
$('new').onclick=()=>{if(shared())leaveShared();create();save();near1();fit();$('name').select()};
$('mine').onclick=()=>{leaveShared();create();fit(0);loadPlaces();openPaste()};
$('pick').onchange=e=>{if(shared())leaveShared();S.cur=e.target.value;S.sel=S.day=S.close=-1;all();fit()};
$('name').onfocus=()=>snap();$('name').oninput=e=>{trip().name=e.target.value;save();const o=$('pick').selectedOptions[0];if(o)o.textContent=e.target.value||'Untitled trip'};
$('start').onchange=e=>edit(t=>{t.start=e.target.value});
let arm=0;$('del').onclick=async()=>{const b=$('del');if(!arm){b.textContent='Delete for good?';arm=setTimeout(()=>{arm=0;b.textContent='Delete trip'},4000);return}clearTimeout(arm);arm=0;b.textContent='Delete trip';const id=S.cur;dirty.delete(id);while(busy)await sleep(80);try{await S.backend?.del(id)}catch{say('Could not delete it. Try again.');return}S.trips.delete(id);S.undo=S.undo.filter(u=>u.id!==id);newest();all();fit()};
const newest=()=>{S.cur=[...S.trips].filter(x=>x[0]!=='shared').sort((a,b)=>b[1].made-a[1].made)[0]?.[0]??null;S.sel=S.day=S.close=-1};

// City lookup
let places=[],regions=new Map(),pl8=null,loaded=0;
const norm=s=>s.toLowerCase().replace(/[øłßđæœı]/g,c=>({'ø':'o','ł':'l','ß':'ss','đ':'d','æ':'ae','œ':'oe','ı':'i'})[c]).normalize('NFD').replace(/[^\p{L}\p{N}]/gu,'');
const CA={usa:'US',us:'US',america:'US',unitedstatesofamerica:'US',uk:'GB',greatbritain:'GB',britain:'GB',holland:'NL',czechrepublic:'CZ',turkey:'TR',turkiye:'TR',burma:'MM',ivorycoast:'CI',capeverde:'CV',swaziland:'SZ',macedonia:'MK',easttimor:'TL',uae:'AE',korea:'KR'};
const cReady=d3.json('countries.json').then(a=>{countries=new Map(a.map(r=>[r[0],[r[1],r[2],norm(r[1])]]));redraw()});
// Later words count too, so “Holbox” finds “Isla Holbox”
const tails=n=>{const w=n.split(/[\s-]+/);return w.length<2?'':w.slice(1).map((_,i)=>'~'+norm(w.slice(i+1).join(''))).join('')+'~'};
function loadPlaces(){return pl8||=(async()=>{await cReady;regions=new Map((await d3.json('regions.json')).map(r=>[r[0],[r[1],norm(r[1])]]));
 for(const f of['places-large.json','places-small.json']){const a=await d3.json(f);for(const r of a)places.push({n:r[0],cc:r[1],a:r[2],lat:r[3],lon:r[4],pop:r[5],ele:r[6],est:!!r[8],k:norm(r[0]),al:(r[7]?'|'+r[7].replace(/ /g,'')+'|':'')+tails(r[0])});loaded++;}})().catch(e=>{pl8=null;throw e})}
const quals=(p,q)=>{const c=countries.get(p.cc),r=regions.get(p.cc+'.'+p.a);return CA[q]?CA[q]===p.cc:q===p.cc.toLowerCase()||q===p.a.toLowerCase()&&isNaN(q)||(q.length>2&&(c?.[2].startsWith(q)||r?.[1].startsWith(q)))};
function match(text,prev,exact,nearby){const parts=text.split(',').map(norm).filter(Boolean);if(!parts.length)return[];
 const run=(k,qs)=>{const out=[];for(const p of places){let s;if(p.k===k)s=3;else if(p.al.includes('|'+k+'|'))s=2.6;else if(k.length>2&&p.al.includes('~'+k+'~'))s=1;else if(!exact&&k.length>1&&(p.k.startsWith(k)||p.al.includes('|'+k)||k.length>2&&p.al.includes('~'+k)))s=0;else continue;if(!qs.every(q=>quals(p,q)))continue;s+=Math.log10(p.pop+100)*1.2+(p.est?3.5:0);if(prev)s-=nearby?Math.min(9,dist(prev,p)/30):Math.min(2.2,dist(prev,p)/2500);out.push([s,p])}return out.sort((a,b)=>b[0]-a[0]).map(x=>x[1])};
 let r=run(parts[0],parts.slice(1));if(!r.length&&parts.length===1){const w=text.trim().split(/\s+/);for(let i=w.length-1;i>0&&!r.length;i--)r=run(norm(w.slice(0,i).join('')),[norm(w.slice(i).join(''))])}return r}
const off1=(a,b)=>{if(Math.abs(a.length-b.length)>1)return false;let i=0;while(i<a.length&&a[i]===b[i])i++;return a.slice(i+1)===b.slice(i+1)||a.slice(i)===b.slice(i+1)||a.slice(i+1)===b.slice(i)};
function best(text,prev){const m=match(text,prev,true)[0]||match(text,prev)[0],k=norm(text);if(!prev||text.includes(',')||k.length<5||m&&dist(prev,m)<600)return m;return places.filter(p=>Math.abs(p.lat-prev.lat)<4&&off1(p.k,k)&&dist(prev,p)<250).sort((a,b)=>dist(prev,a)-dist(prev,b))[0]||m}
const toStop=(p,days,mode)=>({n:p.n,r:regions.get(p.cc+'.'+p.a)?.[0]||'',cc:p.cc,c:countries.get(p.cc)?.[0]||p.cc,lat:p.lat,lon:p.lon,pop:p.pop||null,ele:p.ele,days,mode,...(p.est?{est:true}:{})});
const XY=/^(.*?)[\s,(]*(-?\d{1,2}\.\d+)\s*°?\s*[,;\s]\s*(-?\d{1,3}\.\d+)\s*°?\)?\s*$/;
function combo(q,u,ref,take,pin){let hits=[],hi=0,xy=null;const id=u.id+'o',shut=()=>{u.hidden=true;q.setAttribute('aria-expanded',false)};
 const go=h=>{const v=q.value.trim();q.value='';shut();if(h==='pin')pin(v);else if(h==='xy')take(at(xy[1].trim()||'Unnamed place',+xy[2],+xy[3]));else if(hits[+h])take(toStop(hits[+h],2))};
 const search=()=>{const v=q.value.trim();if(!v)return shut();xy=v.match(XY);if(xy&&(Math.abs(xy[2])>85||Math.abs(xy[3])>180))xy=null;u.hidden=false;q.setAttribute('aria-expanded',true);
  if(!loaded){u.innerHTML='<li class="mut">Loading cities…</li>';pl8?.then(()=>q.value.trim()===v&&search());return}
  const[r,nb]=ref();hits=xy?[]:match(v,r,false,nb).slice(0,nb?5:7);hi=0;const last=xy?['xy',`Place “${esc(xy[1].trim()||'Unnamed place')}” at ${esc(xy[2])}, ${esc(xy[3])}`]:['pin',`Not listed? <b>Place “${esc(v)}” on the map</b><br><span class="mut">Or type a name, then coordinates copied from Google Maps</span>`];
  u.innerHTML=hits.map((p,i)=>{const s=toStop(p);return`<li role="option" id="${id}${i}" data-h="${i}" aria-selected="${!i}"><b>${esc(p.n)}</b> <span class="mut">${esc([s.r,s.c].filter(Boolean).join(', '))}${nb?`, ${far(dist(r,p))}`:p.pop?', pop. '+num(p.pop):''}</span></li>`}).join('')+(loaded<2&&hits.length<3&&!xy?'<li class="mut">Loading smaller towns…</li>':'')+`<li role="option" id="${id}${hits.length}" data-h="${last[0]}" aria-selected="${!hits.length}">${last[1]}</li>`;
  if(loaded<2)pl8?.then(()=>q.value.trim()===v&&!u.hidden&&search());if(nb){place();const k=$('card');k.scrollTop+=Math.max(0,u.getBoundingClientRect().bottom-k.getBoundingClientRect().bottom+12)}};
 q.oninput=search;q.onfocus=()=>{loadPlaces().catch(()=>say('Could not load the city list. Check your connection.',true));search()};q.onblur=()=>setTimeout(shut,180);
 q.onkeydown=e=>{if(u.hidden)return;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();hi=Math.max(0,Math.min(hits.length,hi+(e.key==='ArrowDown'?1:-1)));u.querySelectorAll('[role=option]').forEach((l,i)=>l.setAttribute('aria-selected',i===hi));q.setAttribute('aria-activedescendant',id+hi)}else if(e.key==='Enter'&&loaded){e.preventDefault();go(hi<hits.length?hi:xy?'xy':'pin')}else if(e.key==='Escape'){e.stopPropagation();shut()}};
 u.onpointerdown=e=>e.preventDefault();u.onclick=e=>{const l=e.target.closest('[data-h]');if(l)go(l.dataset.h)}}
const guess=p=>{const l=trip().stops.at(-1);return l&&dist(l,p)>900?'air':'land'};
function add(s){S.sel=trip().stops.length;S.tab='plan';edit(t=>t.stops.push({...s,note:''}));fit()}
let pinDay=-1,pinVia=-1;
function startPin(v,i=-1,w=-1){pin=v;pinDay=i;pinVia=w;S.via=-1;if(i>=0)closeUp(i);$('map').classList.add('pin');tuck();$('hint').hidden=false;$('hint').textContent=`Click the map where ${v} is. Esc cancels.`;S.sel=S.day=-1;card();list();redraw()}
const unpin=()=>{pin=null;$('map').classList.remove('pin');$('hint').hidden=true};
function at(n,lat,lon){const w={lat,lon};let b=null,bd=1e9;for(const p of places){if(Math.abs(p.lat-lat)>3)continue;const d=dist(w,p);if(d<bd){bd=d;b=p}}const s=b&&bd<60?toStop(b):{r:'',cc:'',c:''};delete s.est;return{...s,n,lat:+lat.toFixed(5),lon:+lon.toFixed(5),pop:null,ele:null,days:2,pin:true}}
function dropPin(lon,lat){const n=pin,i=pinDay,w=pinVia;unpin();const s=at(n,lat,((lon+180)%360+360)%360-180);if(w>=0)addVia(w,s);else if(i>=0)addDay(i,s);else add({...s,mode:guess(s)})}
combo($('q'),$('hits'),()=>[trip().stops.at(-1),false],s=>add({...s,days:2,mode:guess(s)}),v=>startPin(v));
addEventListener('keydown',e=>{if(e.key==='Escape'){if(show)stopFilm();else if(pin!==null)unpin();else if(!$('dlg').open&&S.day>=0){S.day=-1;card();redraw()}else if(!$('dlg').open&&S.close>=0){S.sel=-1;fit();list()}else if(!$('dlg').open&&S.sel>=0)select(-1)}
 else if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&S.sel>=0&&!show&&!document.querySelector('dialog[open]')&&!e.target.closest?.('input,textarea,select')){const i=S.sel+(e.key==='ArrowLeft'?-1:1);if(trip().stops[i]){e.preventDefault();select(i)}}});

// Pasted list
const MR=[['air',/^(by )?(plane|air|airplane|fly|flying|flew|flight)$/i],['sea',/^(by )?(boat|sea|ferry|ship|cruise|sail|sailing|sailboat)$/i],['moto',/^(by )?(motorbike|motorcycle|moto|scooter)$/i],['car',/^(by )?(car|van|taxi|campervan|driving|drove)$/i],['foot',/^((by|on) )?(foot|walk|walking|walked|hike|hiking|hiked|trek|trekking)$/i],['land',/^(by )?(land|bus|train|bike|bicycle|hitchhiking)$/i]];
// “Berat: Aug 9-11 (2 nights) booked” keeps its dates, nights and note
const MON='jan feb mar apr may jun jul aug sep oct nov dec'.split(' '),DR=/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? (\d{1,2})(?:,? (\d{4}))?(?:\s*(?:-|–|—|to)\s*(?:(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? )?(\d{1,2})(?:,? (\d{4}))?)?/i;
function dated(l){const m=l.match(/^\s*(?:\d+[.)]|[-*•])?\s*([^:]{2,60}):\s*(.+)$/),d=m&&m[2].match(DR);if(!d)return null;
 const mi=x=>MON.indexOf(x.toLowerCase().slice(0,3)),now=new Date(),mk=y=>new Date(y,mi(d[1]),+d[2]);
 const y=+(d[3]||d[6]||0),a=y?mk(y):[-1,0,1].map(k=>mk(now.getFullYear()+k)).sort((p,q)=>Math.abs(p-now)-Math.abs(q-now))[0];
 let days=1;if(d[5]){const b=new Date(a.getFullYear(),d[4]?mi(d[4]):a.getMonth(),+d[5]);if(b<a)b.setFullYear(b.getFullYear()+1);days=Math.round((b-a)/864e5)}
 const note=m[2].replace(DR,'').replace(/\(\s*\d+\s*(?:nights?|days?)\s*[,;]?\s*/i,'(').replace(/\(\s*\)/g,'').replace(/^[\s,;>-]+|\s+$/g,'').replace(/^\(([^()]*)\)$/,'$1');
 return{city:m[1].trim(),days,mode:/\bferry\b/i.test(note)?'sea':null,note,date:a}}
function parse(l){let via=null;l=l.replace(/[\s,(]*\bvia ([^,;()0-9]+?)\)?(?=\s*(?:$|[,;:(]|\d|by ))/i,(m,v)=>{via=v.trim();return''});const w=dated(l);if(w)return{...w,via};let s=l.replace(/^\s*(\d+[.)]|[-*•])\s+/,'').replace(/[()]/g,','),days=null,mode=null;
 s=s.replace(/(?:,|\s|:|-|–)*\b(?:by|on) (foot|\w+)/i,(m,w)=>{const f=MR.find(r=>r[1].test('by '+w));if(f){mode=f[0];return','}return m});
 s=s.replace(/[\s,:–-]*\b(\d+(?:\.\d+)?)\s*(days?|d|nights?|n|weeks?|wks?|w|months?)\b/i,(m,n,u)=>{days=Math.round(n*(/^w/i.test(u)?7:/^m/i.test(u)?30:1));return','});
 const p=s.split(/[,\t]/).map(x=>x.trim()).filter(Boolean).filter(x=>{const f=MR.find(r=>r[1].test(x));if(f)mode=f[0];return!f});
 if(days===null){const a=p.findIndex((x,i)=>i&&/^\d+$/.test(x));if(a>0)days=+p.splice(a,1)[0];else if(p.length){const m=p.at(-1).match(/^(.*\D)\s+(\d{1,3})$/);if(m){days=+m[2];p[p.length-1]=m[1].replace(/[\s:–-]+$/,'')}}}
 return{city:p.join(', '),days,mode,via}}
function openPaste(){$('dm').textContent='';$('dlg').showModal();$('txt').focus()}
$('paste').onclick=()=>{loadPlaces().catch(()=>{});openPaste()};$('dx').onclick=()=>$('dlg').close();
$('dlg').addEventListener('close',()=>{if(!trip().stops.length&&!isEx()&&!dirty.has(S.cur)&&trip().name==='My trip'&&S.trips.size===1){S.trips.delete(S.cur);S.cur=null;all();fit()}});
$('dgo').onclick=async()=>{const raw=$('txt').value.trim();if(!raw)return;$('dgo').disabled=true;$('dm').textContent='Finding your cities…';
 try{await loadPlaces()}catch{$('dm').textContent='Could not load the city list. Check your connection and try again.';$('dgo').disabled=false;return}
 let ls=raw.split('\n').flatMap(l=>dated(l)?[l]:l.split(/;|→|->| > /)).map(x=>x.trim()).filter(Boolean);
 if(ls.length===1&&ls[0].split(',').length>2&&!match(parse(ls[0]).city,null,true).length)ls=ls[0].split(',').map(x=>x.trim()).filter(Boolean);
 const bad=[],got=[];let first,prev=trip().stops.length?JSON.parse(JSON.stringify(trip().stops.at(-1))):null;const old=prev;for(const l of ls){const dt=l.match(/^\s*(?:\+|day ?trips?(?: to)?\s*:?)\s*(.+)$/i);if(dt&&prev){const f=x=>match(x,prev,true,true).find(m=>dist(prev,m)<250),one=f(dt[1]);for(const x of one?[dt[1]]:dt[1].split(/,|&|\band\b/).map(x=>x.trim()).filter(Boolean)){const m=one||f(x);if(!m){bad.push('+ '+x);continue}const{days,mode,...q}=toStop(m);(prev.trips||=[]).push({...q,note:''})}if(got.length)got.at(-1).trips=prev.trips;continue}const p=parse(l),m=p.city&&best(p.city,prev);if(!m){bad.push(l);continue}const s=toStop(m,p.days??1,p.mode||'land');if(p.via&&prev){const v=match(p.via,prev,true,true)[0]||match(p.via,prev,false,true)[0];if(v){const{days,mode,...q}=toStop(v);s.via=[q]}else bad.push(`${l} (couldn’t place “${p.via}”)`)}got.push({...s,note:p.note||''});first??=p.date;prev=s}
 $('dgo').disabled=false;S.sel=-1;if(got.length||old?.trips?.length>(trip().stops.at(-1)?.trips?.length||0)){edit(t=>{if(!t.start&&!t.stops.length&&first)t.start=[first.getFullYear(),first.getMonth()+1,first.getDate()].map(n=>String(n).padStart(2,'0')).join('-');if(old?.trips&&t.stops.length)t.stops.at(-1).trips=old.trips;t.stops.push(...got)});fit()}
 if(bad.length){$('txt').value=bad.join('\n');$('dm').textContent=`${got.length?'Added '+pl(got.length,'stop')+'. ':''}Couldn’t find the ${bad.length===1?'one':'ones'} above. Try another spelling, or close this and place it on the map from the search box. New ones go at the end of the list.`}
 else{$('txt').value='';$('dlg').close();say(`Added ${pl(got.length,'stop')}.`)}};

// Map buttons
const zoomOut=()=>{S.sel=-1;fit();card();list()};$('fit').onclick=zoomOut;$('zi').onclick=()=>M?.zoomIn();$('zo').onclick=()=>M?.zoomOut();
const setSeg=(id,v)=>$(id).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.value===v)),onSeg=(id,f)=>$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(b){setSeg(id,b.value);f(b.value)}});
setSeg('look',look);onSeg('look',v=>{look=v;keep('look',v);seenKey='';restyle()});
const pvb=()=>$('pvs').setAttribute('aria-pressed',showProv);pvb();$('pvs').onclick=()=>{showProv=!showProv;keep('prov',showProv?'on':'off');pvb();restyle()};
setSeg('unit',unit);onSeg('unit',v=>{unit=v;keep('unit',v);all()});

// Replay: one timeline drives both the live view and the video
const ease=x=>x<.5?2*x*x:1-(2-2*x)**2/2,mix=(a,b,f)=>a+(b-a)*f;
const blend=(a,b,f)=>({center:[mix(a.center[0],b.center[0],f),unmy(mix(my(a.center[1]),my(b.center[1]),f))],zoom:mix(a.zoom,b.zoom,f),pitch:mix(a.pitch,b.pitch,f),bearing:0});
function film(m,view,secs,pad){const t=trip(),n=t.stops,w=m.getContainer().clientWidth,h=m.getContainer().clientHeight,roomy=P=>{const{alt,...a}=pad,x=whole(m,a,P),y=alt&&whole(m,alt,P);return y&&y.zoom>x.zoom?y:x},all=roomy(corePts()),full=roomy(allPts()),seg=[],base=[0],km=[0],follow=view==='follow';
 n.forEach((s,i)=>{base.push(base[i]+s.days);if(i)km.push(km[i-1]+(counted(t,i)?legMi(t,i):0))});const wide=i=>counted(t,Math.max(0,Math.min(n.length-2,i))+1)?all:full;const total=base[n.length];
 const zl=G.legs.map(l=>{const b=box(l.pts),y=(b[0][1]+b[1][1])/2,mi=Math.max(6,l.cum.at(-1)*.75);return Math.max(1.700,Math.min(7.600,Math.log2(24901*Math.cos(y*Math.PI/180)*Math.min(w,h)*.62/(512*mi))))});
 const zs=n.map((_,i)=>Math.min(7.900,Math.max(zl[i-1]??0,zl[i]??0,3)+.3)),cam=(i)=>({center:G.at[i],zoom:zs[i],pitch:48,bearing:0});
 const push=(d,f)=>seg.push({d,f});
 push(follow?1.900:.8,f=>({cam:follow?blend(wide(0),cam(0),ease(f)):wide(0),prog:0,i:0,stay:0,mi:0,day:0,intro:1-f}));
 n.forEach((s,i)=>{const mv=!follow&&i>0&&wide(i-1)!==wide(i);push(.55+Math.min(1.300,s.days*.13)+(mv?1:0),f=>({cam:follow?cam(i):mv?blend(wide(i-1),wide(i),ease(f)):wide(i),prog:i,i,stay:f,mi:km[i],day:base[i]+f*s.days}));
  if(i<n.length-1){const l=G.legs[i];push(Math.max(1.300,Math.min(3.400,1+.95*Math.log10(1+l.cum.at(-1)/25)))*(follow?1:.75),f=>{const e=ease(f),p=along(l,e).p;return{cam:follow?{center:p,zoom:f<.5?mix(zs[i],zl[i],ease(f*2)):mix(zl[i],zs[i+1],ease(f*2-1)),pitch:48,bearing:0}:wide(i),prog:i+Math.min(.9999,e),i,stay:1,mi:km[i]+(counted(t,i+1)?l.cum.at(-1)*e:0),day:base[i+1]}})}});
 const z=n.length-1,end={prog:Infinity,i:z,stay:1,mi:km[z]||0,day:base[n.length]};push(1.500,f=>({...end,cam:blend(follow?cam(z):wide(z),all,ease(f)),sum:f*f}));push(2.800,()=>({...end,cam:all,sum:1}));
 let dur=d3.sum(seg,s=>s.d);const natural=dur;if(secs){const hold=Math.max(.8,Math.min(3.200,secs*.12)),k=(secs-hold)/(dur-seg.at(-1).d);seg.forEach((s,i)=>s.d=i===seg.length-1?hold:s.d*k)}dur=0;for(const s of seg){s.t=dur;dur+=s.d}
 return{dur,natural,total,at:x=>{x=Math.max(0,Math.min(dur-1e-4,x));const s=seg.findLast(s=>s.t<=x);return s.f((x-s.t)/s.d)}}}
function hud(g,w,h,dpr,q,total,safe=0,sz=1){const t=trip(),u=Math.min(w,h)/400*sz,ds=t.start?pd(t.start):null;g.setTransform(dpr,0,0,dpr,0,0);g.textBaseline='alphabetic';g.lineJoin='round';
 const grd=g.createLinearGradient(0,0,0,150*u+safe);grd.addColorStop(0,'#050b12d9');grd.addColorStop(1,'#050b1200');g.fillStyle=grd;g.fillRect(0,0,w,150*u+safe);
 const x=18*u;let y=safe+30*u;g.fillStyle='#fff';g.textAlign='left';g.font=`600 ${15*u}px Overpass,sans-serif`;g.fillText(t.name||'My trip',x,y,w*.6);
 const d=Math.min(total,Math.floor(q.day+1e-6)+1);g.font=`800 ${44*u}px Overpass,sans-serif`;y+=43*u;const s=`Day ${d}`;g.fillText(s,x,y);const sw=g.measureText(s).width;g.font=`600 ${16*u}px Overpass,sans-serif`;g.globalAlpha=.85;g.fillText(`of ${total}`,x+sw+8*u,y);g.globalAlpha=1;
 if(ds){y+=24*u;g.font=`600 ${17*u}px Overpass,sans-serif`;g.fillText(fmt(plus(ds,Math.min(total,Math.floor(q.day+1e-6))),1),x,y)}
 g.textAlign='right';g.font=`800 ${24*u}px Overpass,sans-serif`;g.fillText(far(q.mi),w-x,safe+34*u);g.textAlign='left';
 const got=lands({stops:t.stops.map((s,i)=>i<=(q.i??1e9)&&!isHome(t,i)?s:{...s,cc:''})});flagRow(g,got.slice(-12),w-x,safe+44*u,u,'right');
 if(q.sum){const n=core(t),ls=lands(t),cs=ls.length,B=sumBox(w,h,u,safe,sz),{c,bw,bh,cells,per}=B,bx=(w-bw)/2,by=h-bh-B.gap,e=n.filter(s=>s.ele!==null).sort((a,b)=>b.ele-a.ele)[0],R=[[far(q.mi),'traveled'],[num(new Set(n.map(s=>s.lat+','+s.lon)).size),'places'],[num(cs),cs===1?'country':'countries'],[num(total),total===1?'day':'days']];
  g.globalAlpha=q.sum;g.fillStyle='#06101ae6';g.beginPath();g.roundRect(bx,by,bw,bh,12*c);g.fill();g.fillStyle='#fff';g.textAlign='center';const F=(k,z)=>g.font=`${k} ${z*c}px Overpass,sans-serif`,cw=[1.500,1,1,1],S=4.500;let X=bx;R.forEach(([a,b],i)=>{const W=bw*cw[i]/S;F(800,25);g.fillText(a,X+W/2,by+38*c,W-8*c);F(400,13.500);g.fillText(b,X+W/2,by+57*c);X+=W});
  let y=by+72*c;if(cs===1){F(600,15);const nw=g.measureText(ls[0].c).width;flagRow(g,ls,w/2-(nw+32*c)/2,y,c,'left');g.textAlign='left';g.fillText(ls[0].c,w/2-(nw+32*c)/2+32*c,y+13*c);g.textAlign='center'}else flagRow(g,ls.slice(0,11),w/2,y,c,'center');
  y+=30*c;g.fillStyle='#ffffff2e';g.fillRect(bx+16*c,y,bw-32*c,1*c);
  for(let k=0;k<cells.length;k+=per){const row=cells.slice(k,k+per),W=(bw-16*c)/Math.max(row.length,Math.min(per,3)),x0=w/2-W*row.length/2;row.forEach(([m,a,b],i)=>{const cx=x0+W*(i+.5);F(800,16);const tw=g.measureText(a).width,L=cx-(tw+21*c)/2;g.save();g.translate(L,y+10*c);g.scale(c*.7,c*.7);g.fillStyle='#ff7a72';g.fill(P2[m]||=new Path2D(ICON[m]));g.restore();g.fillStyle='#fff';g.textAlign='left';g.fillText(a,L+21*c,y+24*c);g.textAlign='center';F(400,13);g.fillText(b,cx,y+41*c)});y+=46*c}
  if(e){F(600,14.500);g.fillStyle='#fff';g.fillText(`Highest stop: ${e.n}, ${high(e.ele,e.est)}`,w/2,y+22*c,bw-20*c)}g.globalAlpha=1;g.textAlign='left'}
 }
// The end card grows with the number of ways traveled, and the map makes room for it
function sumBox(w,h,u,safe,sz=1){const t=trip(),{by,hikes,hikeKm}=byMode(t),cells=[...Object.keys(MODES).filter(m=>by[m]>0).map(m=>[m,far(by[m]),MODES[m].toLowerCase()]),...(hikes?[['hike',hk(hikeKm),pl(hikes,'hike')]]:[])],tall=h>w*1.200,broad=w>h*1.300,c=tall||sz<1?u:u*.74,per=broad?7:4,bw=Math.min(w-32*u,(broad?Math.max(370,cells.length*92):370)*c),bh=(110+46*Math.ceil(cells.length/per)+(core(t).some(s=>s.ele!==null)?30:0))*c;return{c,cells,per,bw,bh,gap:Math.max(14*u,safe*1.200)}}
function flagRow(g,ls,x,y,u,al){const W=25.500*u,H=17*u,gap=6*u,per=al==='right'?4:11;for(let i=0;i<ls.length;i+=per){const row=ls.slice(i,i+per),tw=row.length*W+(row.length-1)*gap;let X=al==='right'?x-tw:al==='center'?x-tw/2:x;const Y=y+i/per*(H+gap);for(const l of row){const im=flags.get(l.cc);if(im?.complete&&im.naturalWidth){g.drawImage(im,X,Y,W,H);g.strokeStyle='#ffffff66';g.lineWidth=.8*u;g.strokeRect(X,Y,W,H)}X+=W+gap}}}
const hudBox=(w,h,safe)=>{const u=Math.min(w,h)/400;return[[0,0,Math.min(w*.7,215*u),safe+106*u],[w-140*u,0,w,safe+72*u]]};
let camView=pref('cam','follow'),running=0;setSeg('cam',camView);onSeg('cam',v=>{camView=v;keep('cam',v);if(show){stopFilm();startFilm()}});
const SAFE=()=>58,FP=(w,h,safe=SAFE())=>{const tall=h>w*1.200,B=sumBox(w,h,Math.min(w,h)/400,safe),bottom=Math.min(h*.56,B.bh+B.gap+h*.045);return tall?{top:h*.24,right:w*.14,bottom,left:w*.12}:{top:safe+h*.07,right:w*.14,bottom,left:Math.min(w*.52,Math.min(w,h)*.6),alt:{top:safe+h*.29,right:w*.14,bottom,left:w*.1}}};
function stopFilm(){cancelAnimationFrame(running);show=null;untuck();$('play').textContent='Play route';$('map').classList.remove('film');fit(500);redraw()}
function startFilm(){if(!G.legs.length||!M){say('Add at least two stops to play the route.');return}S.close=-1;near1();select(-1);tuck();getFine();$('map').classList.add('film');$('play').textContent='Stop';const f=film(M,camView,0,FP(cw,ch));let t0=null,q=f.at(0);S.fi=0;
 show=()=>{paint(ctx,M,cw,ch,devicePixelRatio||1,{film:q,block:hudBox(cw,ch,SAFE())});hud(ctx,cw,ch,devicePixelRatio||1,q,f.total,SAFE())};
 const step=t=>{t0??=t;const x=(t-t0)/1000;if(x>=f.dur){stopFilm();return}q=f.at(x);S.fi=q.i;M.jumpTo(q.cam);redraw();running=requestAnimationFrame(step)};running=requestAnimationFrame(step)}
$('play').onclick=()=>show?stopFilm():startFilm();

// A second, off-screen map draws pictures and video frames at full size
async function studio(w,h,px){const el=document.createElement('div');el.style.cssText=`position:fixed;left:-9999px;top:0;width:${w}px;height:${h}px`;document.body.append(el);const m=makeMap(el,{interactive:false,pixelRatio:px,center:[15,25],zoom:2});
 await new Promise((r,j)=>{m.once('load',r);setTimeout(()=>j(Error('The map took too long to load')),30000)});if(geo)feed(m);m.setFilter('seen',['in',['get','iso'],['literal',seenIso()]]);m.setFilter('seenline',['in',['get','iso'],['literal',seenIso()]]);
 const c=document.createElement('canvas');c.width=w*px;c.height=h*px;const g=c.getContext('2d',{alpha:false});
 return{m,c,async draw(cam,over,reach){applyProv(m,reach);m.jumpTo(cam);m.redraw();const t=performance.now();while(!m.areTilesLoaded()&&performance.now()-t<6000){await sleep(12);m.redraw()}m.redraw();g.setTransform(1,0,0,1,0,0);g.fillStyle='#05080d';g.fillRect(0,0,c.width,c.height);g.drawImage(m.getCanvas(),0,0,c.width,c.height);over(g)},end(){m.remove();el.remove()}}}
const fname=x=>(trip().name.replace(/[^\p{L}\p{N} _-]/gu,'').trim()||'My trip')+x;
async function picture(){const w=1200,h=900,st=await studio(w,h,2);try{const one=S.close>=0,t=trip(),mi=d3.sum(t.stops,(s,i)=>i&&counted(t,i)?legMi(t,i):0),tot=d3.sum(core(t),s=>s.days);await st.draw(one?whole(st.m,{top:90,right:200,bottom:90,left:200},closePts(),10):whole(st.m,{top:80,right:150,bottom:sumBox(w,h,Math.min(w,h)/400*.62,0,.62).bh+60,left:150}),g=>{paint(g,st.m,w,h,2,{u:1.500,keep:1});if(one){g.font='800 44px Overpass,sans-serif';g.fillStyle='#fff';g.strokeStyle='#08131d';g.lineWidth=8;g.textBaseline='alphabetic';g.strokeText(t.stops[S.close].n,40,70);g.fillText(t.stops[S.close].n,40,70)}else{const u=Math.min(w,h)/400;g.save();g.beginPath();g.rect(0,0,w,h);g.clip();g.font=`800 ${26*u}px Overpass,sans-serif`;g.textBaseline='alphabetic';g.lineJoin='round';g.strokeStyle='#08131dd0';g.lineWidth=6*u/2;g.strokeText(t.name||'My trip',18*u,36*u);g.fillStyle='#fff';g.fillText(t.name||'My trip',18*u,36*u);g.restore();stats(g,w,h,mi,tot)}});return await new Promise(r=>st.c.toBlob(r,'image/png'))}finally{st.end()}}
function stats(g,w,h,mi,tot){const c=document.createElement('canvas');c.width=w*2;c.height=h*2;const x=c.getContext('2d');hud(x,w,h,2,{sum:1,mi,day:tot},tot,0,.62);const y=Math.round((h-sumBox(w,h,Math.min(w,h)/400*.62,0,.62).bh-40)*2);g.setTransform(1,0,0,1,0,0);g.drawImage(c,0,y,w*2,h*2-y,0,y,w*2,h*2-y)}

// Video, made one frame at a time so it never stutters
const SIZE={tall:[540,960],square:[540,540],wide:[960,540]};let vs={shape:'tall',cam:'follow',secs:0},making=null,made=null;
for(const k of['shape','cam']){setSeg('v'+k,vs[k]);onSeg('v'+k,v=>{vs[k]=v;vlen()})}
const vlen=()=>{if(!M||!G.legs.length)return;const n=Math.round(film(M,vs.cam,0,FP(cw,ch)).natural),v=vs.secs||n;$('vsec').max=Math.max(60,n*2,v);$('vsec').value=v;$('vsn').value=v;$('vm').textContent=`An easy pace for this trip is ${n} seconds.`};
$('vsec').oninput=e=>{vs.secs=+e.target.value;$('vsn').value=vs.secs};$('vsn').onchange=e=>{vs.secs=Math.max(4,Math.min(300,Math.round(+e.target.value)||0));vlen()};
const vstate=s=>{$('vset').hidden=s!=='set';$('vprog').hidden=s!=='run';$('vout').hidden=s!=='done';$('vgo').hidden=s!=='set';$('vsave').hidden=s!=='done';$('vagain').hidden=s!=='done';$('vx').textContent=s==='run'?'Stop':'Close'};
$('video').onclick=()=>{if(G.legs.length<1){say('Add at least two stops to make a video.');return}if(show)stopFilm();S.close=-1;near1();select(-1);fit(300);getFine();vs.cam=camView;setSeg('vcam',camView);vstate('set');vlen();$('vdlg').showModal()};
$('vagain').onclick=()=>{vstate('set');vlen()};$('vx').onclick=()=>$('vdlg').close();$('vdlg').addEventListener('close',()=>{if(making)making.stop=true;$('vid').pause()});
async function pickCodec(w,h){if(!window.VideoEncoder)return null;for(const[codec,mux]of[['avc1.640028','avc'],['avc1.4d0028','avc'],['avc1.42e028','avc'],['vp09.00.40.08','vp9'],['av01.0.08M.08','av1']]){const c={codec,width:w,height:h,bitrate:12e6,framerate:30};try{if((await VideoEncoder.isConfigSupported(c)).supported)return{c,mux}}catch{}}return null}
async function render(onp,job){const[w,h]=SIZE[vs.shape],px=2,W=w*px,H=h*px,k=await pickCodec(W,H);if(!k)throw Error('This browser can’t make videos. Try Chrome, Edge or an up-to-date Safari.');
 await document.fonts?.load('800 20px Overpass').catch(()=>{});for(let i=0;!riv&&i<80;i++)await sleep(100);
 const st=await studio(w,h,px);let err=null;try{const mux=new Mp4Muxer.Muxer({target:new Mp4Muxer.ArrayBufferTarget(),video:{codec:k.mux,width:W,height:H,frameRate:30},fastStart:'in-memory'}),enc=new VideoEncoder({output:(c,m)=>mux.addVideoChunk(c,m),error:e=>err=e});enc.configure(k.c);
  const safe=vs.shape==='tall'?56:0,f=film(st.m,vs.cam,vs.secs,FP(w,h,safe)),N=Math.round(f.dur*30);
  for(let i=0;i<N;i++){if(job.stop)return null;if(err)throw err;const q=f.at(i/30);await st.draw(q.cam,g=>{paint(g,st.m,w,h,px,{film:q,keep:1,u:1.150,ds:vs.shape==='tall'?1:.72,block:hudBox(w,h,safe)});hud(g,w,h,px,q,f.total,safe)},q.i);const fr=new VideoFrame(st.c,{timestamp:Math.round(i*1e6/30),duration:33333});enc.encode(fr,{keyFrame:i%60===0});fr.close();while(enc.encodeQueueSize>6)await sleep(4);if(i%3===0){onp(i/N);await sleep(0)}}
  await enc.flush();mux.finalize();return new Blob([mux.target.buffer],{type:'video/mp4'})}finally{st.end()}}
$('vgo').onclick=async()=>{const job=making={stop:false};vstate('run');$('vbar').value=0;$('vpm').textContent='Getting the map ready…';let t0=performance.now();
 try{const b=await render(p=>{$('vbar').value=p;const s=(performance.now()-t0)/1000;if(!p)t0=performance.now();$('vpm').textContent=p>.04?`${Math.round(p*100)}%, about ${Math.max(1,Math.round(s/p-s))} seconds left. Keep this tab open.`:'Drawing frames…'},job);if(!b)return;made=b;if($('vid').src)URL.revokeObjectURL($('vid').src);$('vid').src=URL.createObjectURL(b);vstate('done');$('vid').play().catch(()=>{})}
 catch(e){vstate('set');$('vm').textContent=e?.message||'The video could not be made. Try again.'}finally{if(making===job)making=null}};

// Start
setSheet('half',true);
geom();panel();list();days();
d3.json('flags.json').then(a=>{for(const[c,v]of a)flagSrc.set(c,'data:image/svg+xml,'+encodeURIComponent(v));for(const[c,v]of flagSrc){const i=new Image();i.src=v;flags.set(c,i)}panel()}).catch(()=>{});
const loadProvs=()=>d3.json('provinces.json').then(t=>{const m=new Map();topojson.feature(t,t.objects.p).features.forEach((f,i)=>{f.id=i+1;const a=f.properties.a;m.has(a)?m.get(a).push(f):m.set(a,[f])});provs=m;panel();redraw()}).catch(()=>{});setTimeout(loadProvs,900);
d3.json('world-50m.json').then(t=>{if(geo)return;geo=build(t);const f=()=>{feed(M);redraw()};if(M){M.getSource('land')?f():M.once('load',f)}}).catch(()=>{});
if(M)M.once('idle',()=>{$('load').hidden=true});
const local={KEY:'route-map-trips',read(){try{return JSON.parse(localStorage.getItem(this.KEY))||{}}catch{return{}}},put(o){localStorage.setItem(this.KEY,JSON.stringify(o))},async set(id,t){const o=this.read();o[id]=t;this.put(o)},async del(id){const o=this.read();delete o[id];this.put(o)}};
const H=window.claude?.hot;let kept=H?.data||{};
H?.snapshot?.(()=>({cur:S.cur,txt:$('txt').value,open:$('dlg').open,dirty:[...dirty].map(id=>[id,S.trips.get(id)])}));
function begin(){const was=S.ready;S.ready=true;if(!was){for(const[id,t]of kept.dirty||[])if(t&&S.edit){S.trips.set(id,clean(t));save(id)}if(S.trips.has(kept.cur))S.cur=kept.cur;if(kept.txt)$('txt').value=kept.txt;if(kept.open&&can())openPaste()}if(!S.trips.has(S.cur))newest();const f=!was&&!isEx();all();if(f&&cw)fit(0);if(can()&&!was)setTimeout(()=>loadPlaces().catch(()=>{}),1200)}
const siteSave={async save({filename,data}){const type=filename.endsWith('.mp4')?'video/mp4':'image/png',f=new File([data],filename,{type});if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return}catch(e){if(e?.name==='AbortError')throw{code:'declined'}}}
 const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}};
(async()=>{const use=n=>window.claude?.use?window.claude.use(n).catch(()=>null):Promise.resolve(null);
 use('downloads').then(d=>{if(SITE)d=siteSave;if(!d)return;$('png').hidden=$('video').hidden=false;$('png').onclick=async()=>{say('Drawing the image…',true);try{await d.save({filename:fname('.png'),data:await picture()});say('Image saved.')}catch(e){say(e?.code==='declined'?'Image not saved.':'The image could not be saved.')}};
 $('vsave').onclick=async()=>{try{await d.save({filename:fname('.mp4'),data:made});$('vsave').textContent='Saved'}catch(e){if(e?.code!=='declined')$('vsave').textContent='Could not save, try again'}}});
 if(window.claude?.use)say('Loading saved trips…',true);
 const[db,user]=await Promise.all([use('db'),use('user')]);
 if(!db){if(SITE){if(location.hash.startsWith('#t=')){try{S.trips.set('shared',await unpack(location.hash.slice(3)));S.cur='shared';if(trip().stops.some(s=>s.plan))view='days'}catch{say('This link is incomplete, so the trip could not be opened. Ask for it again.',true)}}addEventListener('hashchange',()=>{if(location.hash.startsWith('#t='))location.reload()});navigator.storage?.persist?.().catch(()=>{});S.edit=true;S.backend=local;for(const[id,t]of Object.entries(local.read()))S.trips.set(id,clean(t));begin()}else{say('Saved trips are not available in this view.',true);panel()}return}
 S.edit=(await user?.canEdit?.().catch(()=>null))??true;
 S.backend={set:(id,t)=>db.doc('trips/'+id).set(t),del:id=>db.doc('trips/'+id).delete()};
 const slow=setTimeout(()=>say('Still trying to reach your saved trips.',true),10000);
 db.collection('trips').onSnapshot(s=>{const ids=new Set(s.docs.map(d=>d.id)),live=s.metadata.fromCache===false;let changed=false;for(const d of s.docs)if(!dirty.has(d.id)&&!saving.has(d.id)&&!d.metadata.hasPendingWrites){const n=clean(d.data()),o=S.trips.get(d.id);if(!o||JSON.stringify(clean(o))!==JSON.stringify(n)){S.trips.set(d.id,n);changed=true}}
  if(live){clearTimeout(slow);if(!S.ready)say('');for(const id of[...S.trips.keys()])if(!ids.has(id)&&!dirty.has(id)&&!busy&&S.trips.get(id).stops.length){S.trips.delete(id);changed=true}}
  // Only redraw when something really changed, so a finished save never interrupts typing
  if(live&&!S.ready)begin();else if(live){if(changed){if(!S.trips.has(S.cur))newest();all()}}else if(!S.ready){if(!S.trips.has(S.cur)){newest();all();if(cw)fit(0)}}else if(changed)all()},e=>{clearTimeout(slow);S.ready=false;all();say('The connection to your saved trips was lost. Reload the page to go on.',true)})})();
}
