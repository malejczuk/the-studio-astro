import fs from 'fs';import * as S from 'topojson-server';import * as P from 'topojson-simplify';import * as C from 'topojson-client';import{geoContains,geoCentroid,geoArea}from 'd3-geo';
const j=JSON.parse(fs.readFileSync('src/adm1.geojson'));const cnt={};
const f=j.features.filter(x=>x.geometry).map(x=>{const p=x.properties;let a=p.iso_a2;if(!/^[A-Z]{2}$/.test(a))a=(p.iso_3166_2||'').slice(0,2);if(!/^[A-Z]{2}$/.test(a))a={KOS:'XK',NOR:'NO',FRA:'FR'}[p.adm0_a3]||'';cnt[a]=(cnt[a]||0)+1;return{type:'Feature',properties:{a,n:p.name_en||p.name||'',g:p.region||''},geometry:x.geometry}}).filter(x=>x.properties.a);
console.log(f.length,Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,25).join(' '));
for(const c of['AL','ES','IT','FR','GB','PE','MX','TH','VN','PT','GR','MA','SI','XK','CA','JP','PH'])console.log(c,cnt[c],f.filter(x=>x.properties.a===c).slice(0,40).map(x=>x.properties.n+(x.properties.g?'/'+x.properties.g:'')).join(', ').slice(0,330));
let t=S.topology({p:{type:'FeatureCollection',features:f}},2e5);t=P.presimplify(t);t=P.simplify(t,2e-5);t=C.quantize(t,2e5);
fs.writeFileSync('src/prov.topo.json',JSON.stringify(t));console.log(fs.statSync('src/prov.topo.json').size/1e6);
const fl=fs.readdirSync('node_modules/country-flag-icons/3x2').filter(x=>/^[A-Z]{2}\.svg$/.test(x)).map(x=>[x.slice(0,2),fs.readFileSync('node_modules/country-flag-icons/3x2/'+x,'utf8').replace('<svg ','<svg width="90" height="60" ')]);
fs.writeFileSync('../../public/trips/flags.json','[\n'+fl.map(x=>JSON.stringify(x)).join(',\n')+'\n]');console.log(fl.length,fl[1][1].slice(0,160));
