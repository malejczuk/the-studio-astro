import fs from 'fs';import * as C from 'topojson-client';import * as P from 'topojson-simplify';
let t=JSON.parse(fs.readFileSync('src/prov.topo.json'));const g=t.objects.p.geometries;
const places=['large','small'].flatMap(f=>JSON.parse(fs.readFileSync(`../../public/trips/places-${f}.json`)));const reg=new Map(JSON.parse(fs.readFileSync('../../public/trips/regions.json')));
const by={};for(const p of places)(by[p[1]]??=[]).push(p);
const inR=(r,x,y)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const[a,b]=r[i],[d,e]=r[j];if((b>y)!==(e>y)&&x<(d-a)*(y-b)/(e-b)+a)c=!c}return c};
const out=[],stat={};const groups=new Map();
g.forEach((o,i)=>{const f=C.feature(t,o).geometry,ps=f.type==='Polygon'?[f.coordinates]:f.coordinates,v={};
 for(const P of ps){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const[x,y]of P[0]){a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)}for(const q of by[o.properties.a]||[]){const x=q[4],y=q[3];if(x<a||x>c||y<b||y>d||!q[2])continue;if(inR(P[0],x,y)&&!P.slice(1).some(h=>inR(h,x,y)))v[q[2]]=(v[q[2]]||0)+1+Math.log10(1+q[5])/4}}
 if(!Object.keys(v).length){const x=(ps[0][0].reduce((s,c)=>s+c[0],0))/ps[0][0].length,y=(ps[0][0].reduce((s,c)=>s+c[1],0))/ps[0][0].length;let b=null,bd=.2;for(const q of by[o.properties.a]||[]){const d=Math.hypot(q[4]-x,q[3]-y);if(d<bd&&q[2]){bd=d;b=q}}if(b)v[b[2]]=1}
 const best=Object.entries(v).sort((x,y)=>y[1]-x[1])[0]?.[0];const cc=o.properties.a,k=best&&reg.has(cc+'.'+best)?cc+'.'+best:cc+'#'+i;if(!groups.has(k))groups.set(k,{a:cc,n:reg.get(k)||o.properties.n,m:[]});groups.get(k).m.push(o)});
const geos=[...groups.values()].filter(x=>x.n).map(x=>({...(x.m.length>1?C.mergeArcs(t,x.m):x.m[0]),properties:{a:x.a,n:x.n}}));
t.objects={p:{type:'GeometryCollection',geometries:geos.map(({type,arcs,properties})=>({type,arcs,properties}))}};
// drop arcs no longer used
const used=new Map(),arcs=[];const re=a=>Array.isArray(a)?a.map(re):(()=>{const i=a<0?~a:a;if(!used.has(i)){used.set(i,arcs.length);arcs.push(t.arcs[i])}const n=used.get(i);return a<0?~n:n})();for(const x of t.objects.p.geometries)x.arcs=re(x.arcs);t.arcs=arcs;
const abs=C.feature(t,t.objects.p);const {topology}=await import('topojson-server');let u=topology({p:abs},1e5);u=P.presimplify(u);u=P.simplify(u,1.5e-4);u=C.quantize(u,6e4);
fs.writeFileSync('../../public/trips/provinces.json',JSON.stringify(u));for(const x of geos)stat[x.properties.a]=(stat[x.properties.a]||0)+1;
console.log(geos.length,fs.statSync('../../public/trips/provinces.json').size/1e6,['AL','ES','IT','FR','GB','VN','SI','PE','MX','TH','PT','MA','BO','CL','ID','NP','IN'].map(c=>c+stat[c]).join(' '));
for(const c of['AL','ES','VN','GB'])console.log(c,geos.filter(x=>x.properties.a===c).map(x=>x.properties.n).join(', '));
