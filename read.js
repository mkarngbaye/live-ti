// Live.T1: reads labels and looks up barcodes with no paid services.
// Everything here runs on the phone, except lookups to the free Open Food Facts databases.
{
const norm=s=>LC.norm(s);
// ---------- storage: one saved copy on this phone ----------
const KEY='live-t1',load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return{}}};
let S=load();const subs=[];
const write=n=>{localStorage.setItem(KEY,JSON.stringify(n));S=n;for(const[c,cb]of subs)cb(snap(c))};
const snap=c=>({docs:Object.keys(S).filter(k=>k.startsWith(c+'/')).map(k=>({id:k.slice(c.length+1),data:()=>S[k]}))});
const db={collection:c=>({get:async()=>snap(c),onSnapshot:cb=>{subs.push([c,cb]);cb(snap(c))}}),
  doc:p=>({get:async()=>({exists:p in S,data:()=>S[p]}),set:async v=>write({...S,[p]:JSON.parse(JSON.stringify(v))}),delete:async()=>{const n={...S};delete n[p];write(n)}})};
const backup=()=>JSON.stringify({app:'Live.T1',at:Date.now(),data:S});
function restore(t){const b=JSON.parse(t);if(b?.app!=='Live.T1'||!b.data||typeof b.data!=='object')throw Error('not a backup');
  const ok=Object.fromEntries(Object.entries(b.data).filter(([k,v])=>/^(scans|folders|feedback|prefs)\/[\w-]+$/.test(k)&&v&&typeof v==='object'));write({...S,...ok});return Object.keys(ok).filter(k=>k.startsWith('scans/')).length}

// ---------- text to ingredients ----------
const lev=(a,b,max)=>{if(Math.abs(a.length-b.length)>max)return 99;let p=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){const c=[i];let lo=i;for(let j=1;j<=b.length;j++){c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));if(c[j]<lo)lo=c[j]}if(lo>max)return 99;p=c}return p[b.length]};
const cache={},all=cat=>cache[cat]||=LC.list(cat).filter(n=>n.length>4);
const digits=s=>s.replace(/\D/g,'');
// Fixes small misreads ("Phenoxyethano1") by matching the rulebook. Numbers must match exactly.
function fix(cat,raw){
  if(LC.find(cat,raw))return raw;
  const n=norm(raw.replace(/\([^)]*\)/g,' ')).replace(LC.PRE,''),letters=n.replace(/([a-z])[1|]|[1|]([a-z])/g,(m,a,b)=>a?a+'l':'l'+b).replace(/([a-z])0|0([a-z])/g,(m,a,b)=>a?a+'o':'o'+b);
  if(LC.find(cat,letters))return(/organic/i.test(raw)?'Organic ':'')+letters;
  const max=n.length>=18?3:n.length>=10?2:n.length>=6?1:0;if(!max)return raw;let best=null,bd=max+1,tie=false;
  for(const c of all(cat)){for(const v of[n,letters]){if(digits(c)!==digits(v))continue;const d=lev(v,c,Math.min(max,bd));if(d<bd){bd=d;best=c;tie=false}else if(d===bd&&d<=max&&c!==best)tie=true}}
  return best&&!tie?(/organic/i.test(raw)?'Organic ':'')+best:raw;
}
// Two known ingredients run together because a comma was missed.
function split(cat,raw){
  if(LC.find(cat,raw))return[raw];const w=raw.replace(/[()]/g,' ').split(/\s+/).filter(Boolean);if(w.length<2||w.length>14)return[raw];
  const memo={},go=i=>{if(i===w.length)return[];if(i in memo)return memo[i];memo[i]=null;for(let j=w.length;j>i;j--){const p=w.slice(i,j).join(' ');if(norm(p).length>3&&LC.find(cat,p)){const r=go(j);if(r)return memo[i]=[p,...r]}}return null};
  return go(0)||[raw];
}
// Garbled line with real ingredients inside it: keep the parts we recognize.
function salvage(cat,raw){
  if(LC.find(cat,raw))return[raw];const w=raw.replace(/[()]/g,' ').split(/\s+/).filter(Boolean),hits=[],left=[];if(w.length<2)return[raw];
  for(let i=0;i<w.length;){let got=0;for(let j=Math.min(w.length,i+8);j>i&&!got;j--){const p=w.slice(i,j).join(' ');if(norm(p).length<6)continue;const f=fix(cat,p);if(LC.find(cat,f)){hits.push(f);got=j-i}}if(got)i+=got;else left.push(w[i++])}
  const rest=left.filter(x=>x.replace(/[^A-Za-z]/g,'').length>4);
  return hits.length>1||(hits.length&&!rest.length)?[...hits,...(rest.length?[rest.join(' ')]:[])]:[raw];
}
const close=(s,i)=>{const o=s[i],c={'(':')','[':']','{':'}'}[o];let d=0;for(let j=i;j<s.length&&j<i+900;j++){if(s[j]===o)d++;else if(s[j]===c&&!--d)return j}return -1};
function parts(s){const out=[];let cur='';for(let i=0;i<s.length;i++){const ch=s[i];
  if('([{'.includes(ch)){const e=close(s,i);if(e<0){cur+=' ';continue}cur+='('+s.slice(i+1,e)+')';i=e}
  else if(',;•·|:'.includes(ch)&&!(ch===','&&/\d/.test(s[i-1]||'')&&/\d/.test(s[i+1]||''))||(ch==='.'&&/^\s+[A-Z]/.test(s.slice(i+1))&&!/\b(no|st|vit|l|s|b)$/i.test(cur))){out.push(cur);cur=''}
  else cur+=ch}out.push(cur);return out.map(t=>t.trim()).filter(Boolean)}
function flat(cat,s,marks){return parts(s).flatMap(p=>{
  p=p.replace(/^\s*(and\/or|and|or)\s+/i,'').replace(/\b(contains?|less than|containing)?\s*(less than\s*)?(<\s*)?\d+(\.\d+)?\s*%\s*(or less\s*)?(of)?\s*(each of|the following)?\s*:?/gi,' ').replace(/\b(may contain|contains one or more of( the following)?|less than of|contains or less of)\s*(\+\/-)?\s*:?/gi,' ').replace(/^[\w ]{3,30}ingredients?\s*:/i,'').trim();
  const m=/^([^(]*)\(([\s\S]*)\)\s*([^()]*)$/.exec(p);
  if(m&&/[,;]/.test(m[2])){const head=(m[1]+' '+m[3]).trim();if(cat!=='Food'&&LC.find(cat,head))return flat(cat,head,marks);const inner=flat(cat,m[2],marks);return inner.length?inner:[head]}
  const org=marks&&marks.some(k=>p.includes(k));p=p.replace(/[*†‡§^°~"“”]+/g,' ').replace(/^[^A-Za-z0-9(]+|[^A-Za-z0-9)]+$/g,'').replace(/\s+/g,' ').trim();
  if(p.replace(/[^A-Za-z]/g,'').length<3||p.length>110)return[];return[org&&!/organic/i.test(p)?'Organic '+p:p]})}
const STOP=/\b(contains\s*:|contains\s+(milk|wheat|soy|eggs?|tree|peanuts?|fish|sesame|coconut)\b|allergen|allergy|may contain traces|manufactured|distributed|dist\.? by|made in|produced|packed (for|by)|directions|how to use|suggested use|warnings?\b|caution|keep out|net wt|nutrition facts|supplement facts|best (by|before)|store in|refrigerate|certified organic by|www\.|https?:|questions|\*+\s*(certified )?organic|©|recycle|do not mix|precautionary|first aid)/i;
const FIN=['water repellent','water resistant','waterproof','stain resistant','wrinkle free','wrinkle resistant','non iron','no iron','easy care','antimicrobial','anti odor','odor resistant','flame resistant','flame retardant','pfas free','pfc free'];
// What kind of product it is: [name, category, words on the package].
const TYPES=[
  ['deodorant','Cosmetics',/deodorant|anti-?perspirant/],['shampoo','Cosmetics',/shampoo/],['hair conditioner','Cosmetics',/conditioner/],['body wash','Cosmetics',/body wash|shower gel/],['hand soap','Cosmetics',/hand (soap|wash)/],['bar soap','Cosmetics',/bar soap|castile/],['toothpaste','Cosmetics',/tooth ?paste/],['mouthwash','Cosmetics',/mouth ?wash|mouth rinse/],['sunscreen','Cosmetics',/sunscreen|\bspf\b/],['lip balm','Cosmetics',/lip (balm|mask|oil|butter|gloss)|chapstick/],['lipstick','Cosmetics',/lipstick/],['face wash','Cosmetics',/face wash|facial cleanser|cleanser/],['face cream','Cosmetics',/face cream|moisturi[sz]er|night cream/],['body lotion','Cosmetics',/lotion|body (cream|butter)/],['hair gel','Cosmetics',/hair gel|pomade|styling/],['makeup','Cosmetics',/mascara|foundation|concealer|eyeshadow|blush/],['perfume','Cosmetics',/perfume|cologne|eau de/],
  ['multivitamin','Supplements',/multi-?vitamin/],['protein powder','Supplements',/protein powder|whey protein/],['vitamin D','Supplements',/vitamin d3?/],['vitamin C','Supplements',/vitamin c\b/],['magnesium','Supplements',/magnesium/],['omega 3','Supplements',/omega-? ?3|fish oil/],['probiotic','Supplements',/probiotic/],['creatine','Supplements',/creatine/],
  ['dish soap','Cleaning',/dish (soap|liquid)/],['dishwasher detergent','Cleaning',/dishwasher/],['laundry detergent','Cleaning',/laundry|detergent/],['disinfecting wipes','Cleaning',/disinfect\w* wipes/],['glass cleaner','Cleaning',/glass cleaner|window cleaner/],['toilet cleaner','Cleaning',/toilet/],['bleach','Cleaning',/bleach/],['all purpose cleaner','Cleaning',/all.?purpose|multi.?surface|cleaner|disinfectant/],
  ['peanut butter','Food',/(peanut|almond|nut) butter/],['cereal','Food',/cereal/],['granola','Food',/granola/],['snack bar','Food',/(granola|protein|snack|energy) bar/],['bread','Food',/bread|bagel|buns?\b/],['tortillas','Food',/tortilla/],['crackers','Food',/cracker/],['chips','Food',/chips|crisps/],['popcorn','Food',/popcorn/],['cookies','Food',/cookie|biscuit/],['chocolate','Food',/chocolate/],['candy','Food',/candy|gummies/],['ice cream','Food',/ice cream/],['yogurt','Food',/yogh?urt/],['plant milk','Food',/(oat|almond|soy|coconut) ?milk/],['milk','Food',/\bmilk\b/],['cheese','Food',/cheese/],['butter','Food',/\bbutter\b/],['pasta sauce','Food',/(pasta|marinara|tomato) sauce/],['pasta','Food',/pasta|spaghetti|macaroni/],['soup','Food',/soup|broth/],['juice','Food',/juice/],['energy drink','Food',/energy drink/],['soda','Food',/soda|cola/],['sports drink','Food',/sports drink|electrolyte/],['coffee','Food',/coffee/],['tea','Food',/\btea\b/],['salad dressing','Food',/dressing/],['ketchup','Food',/ketchup/],['mayonnaise','Food',/mayo/],['salsa','Food',/salsa/],['jam','Food',/\bjam\b|jelly|preserves/],['hot dogs','Food',/hot dog|sausage|frank/],['nuts','Food',/\bnuts\b|cashews|pistachio/],['rice','Food',/\brice\b/],
  ['t-shirt','Clothing',/t-?shirt|\btee\b/],['underwear','Clothing',/underwear|boxers|briefs|\bbra\b/],['socks','Clothing',/socks/],['pants','Clothing',/pants|jeans|trousers|leggings/],['hoodie','Clothing',/hoodie|sweatshirt|sweater/],['jacket','Clothing',/jacket|coat/]];
const type=(t,cat)=>TYPES.find(([,c,r])=>(!cat||cat==='Auto'||cat==='Other'||c===cat)&&r.test(String(t).toLowerCase()))?.[0]||'';
const BODY=/for external use|\bparfum|\baqua\b|cosmetic|dermatolog|underarm|deodorant|perspirant|shampoo|\bspf\b|glyceryl|propanediol|phenoxy|hexylglycerin|polysorbate|laureth|stearate|dimethicon|limonene|linalool|citronellol|geraniol|barbadensis|hyaluron|paraben|peg-\d|ceteareth|tocopher/ig;
function guess(t){
  if(/\d\s*%\s*(organic |recycled |pima |merino )*(cotton|polyester|nylon|wool|linen|spandex|elastane|rayon|viscose|acrylic|silk|modal|lyocell|cashmere|polyamide|hemp|leather)/i.test(t))return'Clothing';
  if(/supplement facts|dietary supplement/i.test(t))return'Supplements';if(/nutrition facts|\bcalories\b/i.test(t))return'Food';
  const p=parts((/ingredients?\s*[:;.]?([\s\S]*)/i.exec(t)||[])[1]||t).slice(0,40),sc={Food:.5,Cosmetics:new Set((t.match(BODY)||[]).map(m=>m.toLowerCase())).size,Cleaning:/disinfect|detergent|cleaner|dish(washing)?|laundry|eye irrit/i.test(t)?2:0};
  for(const x of p)if(!/^(water|aqua|glycerin)$/i.test(x))for(const k of['Food','Cosmetics','Cleaning'])if(LC.find(k,x)||LC.find(k,fix(k,x)))sc[k]++;
  return Object.keys(sc).reduce((a,b)=>sc[b]>sc[a]?b:a);
}
function parse(text,cat,ocr){
  let t=String(text).replace(/\r/g,'').replace(/[‐‑–—]/g,'-').replace(/-\n\s*/g,'-');const flatT=t.replace(/\s+/g,' ');
  if(!cat||cat==='Auto')cat=guess(flatT);let list=[];
  if(cat==='Clothing'){
    for(const m of flatT.matchAll(/(\d{1,3})\s*%\s*([A-Za-z][A-Za-z -]{2,40})/g)){const w=m[2].split(/\b(lining|shell|body|trim|exclusive|made|machine|wash|filling|sleeves?|rib|contrast|and)\b/i)[0].trim();if(w&&+m[1]<=100)list.push(`${+m[1]}% ${split('Clothing',w)[0]}`)}
    if(!list.length)list=parts(flatT.replace(/^.*?(materials?|fabric|content)\s*:/i,'')).filter(w=>w.length<40);
    const n=norm(flatT);for(const f of FIN)if(n.includes(f)&&!(f==='water repellent'&&/pf[ac]s? free/.test(n)&&list.push('PFAS free')))list.push(f[0].toUpperCase()+f.slice(1));
  }else{
    const h=/\b[il1]n?gred[il1]ents?\b\s*[:;.]?/i.exec(flatT);let b=h?flatT.slice(h.index+h[0].length):flatT;const e=STOP.exec(b);if(e&&e.index>3)b=b.slice(0,e.index);
    b=b.replace(/\b(other|inactive|active)?\s*ingredients?\s*:/gi,', ');
    const marks=['*','†','‡'].filter(k=>new RegExp(`\\${k}\\s*(=\\s*)?(certified\\s+)?organic`,'i').test(flatT));
    const raw=flat(cat,b,marks),j=[];
    // One ingredient cut in two by a misread comma.
    for(let i=0;i<raw.length;i++){const two=raw[i]+' '+(raw[i+1]||'');if(raw[i+1]&&!LC.find(cat,raw[i])&&!LC.find(cat,raw[i+1])&&LC.find(cat,two)){j.push(two);i++}else j.push(raw[i])}
    list=j.flatMap(p=>split(cat,p)).map(p=>fix(cat,p));if(ocr)list=list.flatMap(p=>salvage(cat,p));
  }
  const seen=new Set();list=list.filter(n=>{const k=norm(n);return k&&!seen.has(k)&&seen.add(k)}).slice(0,90);
  return{category:cat,list,facts:nutrition(flatT),certs:certs(flatT),seal:/usda organic|certified organic by|cosmos organic|\bgots\b/i.test(flatT)};
}
const certs=t=>[['USDA Organic',/usda organic|certified organic by/i],['GOTS',/\bgots\b|global organic textile/i],['OEKO-TEX',/oeko/i],['NSF',/\bnsf\b/i],['USP',/usp verified/i],['Informed Sport',/informed (sport|choice)/i],['COSMOS',/\bcosmos\b/i]].filter(([,r])=>r.test(t)).map(([n])=>n);
function nutrition(t){
  t=t.replace(/(\s)[Oo](?=\s?m?c?g\b)/g,'$10').replace(/(\d)[Oo](?=\s?m?c?g\b)/g,'$10').replace(/(\d),(\d{3})/g,'$1$2');
  const g=(re)=>{const m=re.exec(t);return m?+m[1]:null},f={};if(!/calories|sodium|total fat|daily value|amount per|supplement facts/i.test(t))return f;
  f.sugar=g(/includes\s*(\d+(?:\.\d+)?)\s*g?\s*(?:of\s*)?added/i)??g(/added sugars?\s*(\d+(?:\.\d+)?)\s*g/i);if(f.sugar==null&&g(/total sugars?\s*(\d+(?:\.\d+)?)\s*g/i)===0)f.sugar=0;
  f.sodium=g(/sodium\s*(\d+(?:\.\d+)?)\s*mg/i);f.satfat=g(/sat(?:urated|\.)?\s*fat\s*(\d+(?:\.\d+)?)\s*g/i);f.protein=g(/protein\s*(\d+(?:\.\d+)?)\s*g/i);f.carbs=g(/total carb[a-z.]*\s*(\d+(?:\.\d+)?)\s*g/i);f.fiber=g(/fiber\s*(\d+(?:\.\d+)?)\s*g/i);f.calories=g(/calories\s*(\d{1,4})\b/i);
  for(const[k,r,u]of[['iron','iron','mg'],['calcium','calcium','mg'],['potassium','potassium','mg'],['magnesium','magnesium','mg'],['zinc','zinc','mg'],['vitd','vitamin d3?','mcg'],['vitc','vitamin c','mg'],['b12','vitamin b-?12','mcg'],['folate','folate','mcg']])f[k]=g(new RegExp(`${r}\\s*(?:\\([^)]*\\)\\s*)?(\\d+(?:\\.\\d+)?)\\s*${u}\\b`,'i'));
  return f;
}

// ---------- photo to text, on the phone ----------
const here=f=>new URL(f,location.href).href,tag=src=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=src;e.onload=ok;e.onerror=()=>{e.remove();no({code:'offline'})};document.head.append(e)});
let eng;const engine=on=>eng||=(async()=>{if(!window.Tesseract)await tag('ocr.js');const w=await Tesseract.createWorker('eng',1,{workerPath:here('ocr-worker.js'),corePath:here('ocr-core.js'),langPath:here('.').replace(/\/$/,''),workerBlobURL:false,logger:m=>eng.on?.(m)});await w.setParameters({tessedit_pageseg_mode:'3',preserve_interword_spaces:'0'});return w})().catch(e=>{eng=null;throw e});
// Evens out lighting so pale print on a colored box reads like black on white.
function even(im,invert,turn,o={}){
  const W=im.naturalWidth||im.width,H=im.naturalHeight||im.height,k=Math.min(3,(o.size||2200)/Math.max(W,H)),gain=o.gain||4,base=o.base||215,c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true}),w=Math.round(W*k),h=Math.round(H*k);
  c.width=turn?h:w;c.height=turn?w:h;if(turn){x.translate(turn>0?h:0,turn>0?0:w);x.rotate(turn*Math.PI/2)}x.drawImage(im,0,0,w,h);
  const d=x.getImageData(0,0,c.width,c.height),p=d.data,cw=c.width,ch=c.height,g=new Float32Array(cw*ch),I=new Float64Array((cw+1)*(ch+1)),r=Math.round(cw/(o.r||45));
  for(let i=0;i<g.length;i++)g[i]=.3*p[i*4]+.59*p[i*4+1]+.11*p[i*4+2];
  for(let y=0;y<ch;y++){let s=0;for(let q=0;q<cw;q++){s+=g[y*cw+q];I[(y+1)*(cw+1)+q+1]=I[y*(cw+1)+q+1]+s}}
  for(let y=0;y<ch;y++)for(let q=0;q<cw;q++){const x0=Math.max(0,q-r),x1=Math.min(cw,q+r+1),y0=Math.max(0,y-r),y1=Math.min(ch,y+r+1),m=(I[y1*(cw+1)+x1]-I[y0*(cw+1)+x1]-I[y1*(cw+1)+x0]+I[y0*(cw+1)+x0])/((x1-x0)*(y1-y0));
    let v=(g[y*cw+q]-m)*(invert?-1:1);v=Math.max(0,Math.min(255,base+v*gain));const i=(y*cw+q)*4;p[i]=p[i+1]=p[i+2]=v}
  x.putImageData(d,0,0);return c;
}
async function photo(blob,cat,tell){
  const w=await engine(),url=URL.createObjectURL(blob);let best={text:'',n:-99};
  try{const im=new Image();im.src=url;await im.decode();let i=0;
    for(const[inv,turn,o,m]of[[0,0,{gain:6,r:70},'6'],[1,0,{gain:6,r:70},'6'],[0,0,{gain:2.5},'3'],[1,0,{gain:2.5},'3'],[0,1,{gain:4},'3'],[0,-1,{gain:4},'3']]){i++;eng.on=m=>m.status==='recognizing text'&&tell?.(i,Math.round(m.progress*100));
      await w.setParameters({tessedit_pageseg_mode:m});const{data}=await w.recognize(even(im,inv,turn,o)),r=parse(data.text,cat,true),k=r.list.filter(x=>LC.find(r.category,x)).length,v=Object.values(r.facts).filter(v=>v!=null).length,n=k*2-(r.list.length-k)*.5+v*2;
      if(n>best.n)best={text:data.text,n};if((k>=5&&k>=r.list.length*.85)||v>=5||(r.category==='Clothing'&&k>=2)||(i===4&&best.n>=6))break}
  }finally{URL.revokeObjectURL(url)}
  return best.text;
}
// Front of the package: the biggest words are usually the brand and name.
async function front(blob,tell){
  const w=await engine(),url=URL.createObjectURL(blob);let all=[],txt='';
  try{const im=new Image();im.src=url;await im.decode();let i=0;await w.setParameters({tessedit_pageseg_mode:'11'});
    for(const[inv,o]of[[0,{size:1400,r:8}],[1,{size:1400,r:8}]]){i++;eng.on=m=>m.status==='recognizing text'&&tell?.(i,Math.round(m.progress*100));const{data}=await w.recognize(even(im,inv,0,o));txt+=' '+data.text;
      for(const q of data.words||[]){const t=q.text.replace(/[^A-Za-z0-9&'-]/g,'');if(q.confidence>=70&&/[A-Za-z]{3}/.test(t))all.push({t,h:q.bbox.y1-q.bbox.y0,y:q.bbox.y0,x:q.bbox.x0})}}
  }finally{URL.revokeObjectURL(url)}
  const seen=new Set();all=all.sort((a,b)=>b.h-a.h).filter(q=>{const k=q.t.toLowerCase();return!seen.has(k)&&seen.add(k)});const big=all.slice(0,5).filter(q=>q.h>=(all[0]?.h||0)*.3).sort((a,b)=>Math.abs(a.y-b.y)<20?a.x-b.x:a.y-b.y);
  const kind=type(txt);return{text:txt,name:big.map(q=>q.t[0]+q.t.slice(1).toLowerCase()).join(' '),type:kind,category:TYPES.find(t=>t[0]===kind)?.[1]||'',seal:/usda organic|certified organic|cosmos organic/i.test(txt.replace(/\s+/g,' ')),certs:certs(txt)};
}

// ---------- barcode to product ----------
const HOST={food:'https://world.openfoodfacts.org',beauty:'https://world.openbeautyfacts.org',product:'https://world.openproductsfacts.org'},NAME={food:'Open Food Facts',beauty:'Open Beauty Facts',product:'Open Products Facts'};
const IMG=/^https:\/\/[a-z]+\.open(food|beauty|products)facts\.(org|net)\//;
const FIELDS='code,product_name,product_name_en,brands,lang,ingredients_text,ingredients_text_en,nutriments,serving_quantity,labels_tags,categories_tags,image_front_small_url';
async function get(url){const a=new AbortController(),t=setTimeout(()=>a.abort(),15000);try{const r=await fetch(url,{signal:a.signal});if(r.status===404)return null;if(r.status===429||r.status===503)throw{code:'slow'};if(!r.ok)throw{code:'down'};return await r.json()}catch(e){throw e?.code&&typeof e.code==='string'?e:{code:navigator.onLine===false?'offline':'down'}}finally{clearTimeout(t)}}
function facts(p){
  const n=p.nutriments||{},q=+p.serving_quantity||0,v=(k,m=1)=>{let x=n[k+'_serving'];if(x==null||x==='')x=q&&n[k+'_100g']!=null?n[k+'_100g']*q/100:null;return x==null||!isFinite(x)?null:Math.round(x*m*10)/10};
  const f={sugar:v('added-sugars'),sodium:v('sodium',1e3),satfat:v('saturated-fat'),protein:v('proteins'),carbs:v('carbohydrates'),calories:v('energy-kcal'),fiber:v('fiber'),iron:v('iron',1e3),calcium:v('calcium',1e3),potassium:v('potassium',1e3),magnesium:v('magnesium',1e3),zinc:v('zinc',1e3),vitd:v('vitamin-d',1e6),vitc:v('vitamin-c',1e3),b12:v('vitamin-b12',1e6),folate:v('vitamin-b9',1e6)??v('folates',1e6)};
  if(f.sugar==null&&v('sugars')===0)f.sugar=0;
  // Volunteers type these in, so throw out amounts that can't be right.
  for(const[k,[,,dv]]of Object.entries(LC.NUT))if(f[k]>dv*(k==='calories'||k==='carbs'||k==='protein'?1.5:30))f[k]=null;if(f.sodium>6000)f.sodium=null;return f;
}
function product(p,db){
  const cats=p.categories_tags||[],lab=p.labels_tags||[],has=r=>cats.some(c=>r.test(c)),en=p.ingredients_text_en||(p.lang==='en'||!p.lang?p.ingredients_text:'')||'';
  const category=db==='food'?(has(/dietary-supplement|vitamins|protein-powders|bodybuilding/)?'Supplements':'Food'):db==='beauty'?'Cosmetics':has(/clean|detergent|laundry|dish|bleach|household/)?'Cleaning':has(/cloth|textile|apparel/)?'Clothing':'Other';
  const first=String(p.brands||'').split(',')[0].trim(),nm=String(p.product_name_en||p.product_name||'').trim(),name=nm&&first&&!norm(nm).includes(norm(first))?first+' '+nm:nm||first;
  const r=en?parse('Ingredients: '+en.replace(/_/g,''),category):{list:[]};
  return{name,category,list:r.list,facts:facts(p),seal:lab.some(l=>/^en:(organic|usda-organic|eu-organic|ecocert|cosmos-organic|gots)/.test(l)),certs:[['USDA Organic',/usda-organic/],['NSF',/nsf/],['USP',/usp-verified/],['Informed Sport',/informed-/]].filter(([,x])=>lab.some(l=>x.test(l))).map(([n])=>n),
    img:IMG.test(p.image_front_small_url||'')?p.image_front_small_url:'',barcode:String(p.code||''),cats,db,type:type(name+' '+cats.join(' ').replace(/en:|-/g,' '),category),foreign:!en&&!!p.ingredients_text,sources:p.code?[{title:NAME[db],url:`${HOST[db]}/product/${encodeURIComponent(p.code)}`}]:[]};
}
async function barcode(code){
  const q=`/api/v2/product/${code}.json?fields=${FIELDS}`;let half=null,err=null,ok=0;
  const got=await Promise.all(Object.keys(HOST).map(async k=>{try{const j=await get(HOST[k]+q);ok++;return j?.product&&j.status!==0?product(j.product,k):null}catch(e){err=e;return null}}));
  for(const r of got)if(r){if(r.list.length)return r;half||=r}
  if(half)return half;if(err&&ok<3)throw err;return null;
}
const DBS=c=>c==='Cosmetics'?['beauty','food']:c==='Food'||c==='Supplements'?['food']:c==='Cleaning'?['product','beauty']:['food','beauty','product'];
const find=(k,q,org,n)=>get(`${HOST[k]}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&sort_by=unique_scans_n&page_size=${n}${org?'&tagtype_0=labels&tag_contains_0=contains&tag_0=organic':''}&fields=${FIELDS}`).then(j=>(j?.products||[]).map(p=>product(p,k)).filter(p=>p.name&&p.barcode));
async function search(q,cat){
  let err=null;const l=(await Promise.all(DBS(cat).map(k=>find(k,q,0,10).catch(e=>{err=e;return[]})))).flat();if(!l.length&&err)throw err;return l.filter((p,i)=>l.findIndex(q=>q.barcode===p.barcode)===i);
}
// Something to switch to, every time: organic first, then cleaner. "need" means the person wants organic.
async function swaps(x,ctx,need){
  const out=[],seen=new Set([norm(x.name)]),q=x.type,tag=(x.cats||[]).filter(c=>/^en:/.test(c)).at(-1);let err=null,ok=0;
  const take=(l,org)=>{for(const r of l){const k=norm(r.name);if(!r.list.length||seen.has(k)||r.barcode===x.barcode||(org&&!r.seal)||(x.category!=='Other'&&r.category!==x.category))continue;
    const s=LC.score({...r,seal:r.seal||null},ctx);if(s.todo.length>s.list.length*.2||s.blank||s.noFacts||s.ingredients.some(g=>g.why.startsWith('On your avoid')))continue;
    if(org&&x.level!=='certified'?s.score<x.score-1:s.score<=x.score)continue;seen.add(k);out.push({...s,pick:r.seal?'Organic':'Cleaner, not organic'})}};
  const tries=[];for(const org of need?[1,0]:[0]){if(tag&&x.db)tries.push([org,()=>get(`${HOST[x.db]}/api/v2/search?categories_tags=${encodeURIComponent(tag)}${x.db==='food'?'&countries_tags=en:united-states':''}${org?'&labels_tags=en:organic':''}&sort_by=unique_scans_n&page_size=50&fields=${FIELDS}`).then(j=>(j?.products||[]).map(p=>product(p,x.db)))]);
    if(q&&x.category!=='Clothing')tries.push([org,()=>find(DBS(x.category)[0],q,org,50)])}
  for(const[org,f]of tries){if(out.length>=3||(!org&&out.length))break;try{take(await f(),org);ok++}catch(e){err=e;if(e.code==='offline'||e.code==='slow')break}}
  if(!ok&&err)throw err;return out.sort((a,b)=>(b.seal?1:0)-(a.seal?1:0)||b.score-a.score).slice(0,3);
}
globalThis.RD={db,backup,restore,parse,photo,barcode,search,swaps,tag,front,type,TYPES,IMG};
if(typeof navigator!=='undefined')navigator.storage?.persist?.().catch?.(()=>{});
}
