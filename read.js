// Live.T1: reads labels and looks up barcodes with no paid services.
// Everything here runs on the phone, except lookups to the free Open Food Facts databases.
{
const norm=s=>LC.norm(s);
// ---------- storage: one saved copy on this phone ----------
// One damaged save shouldn't break the app, so anything that doesn't look right is skipped.
const good=([k,v])=>v&&typeof v==='object'&&!Array.isArray(v)&&(k.startsWith('prefs/')||v.id)&&(!k.startsWith('scans/')||(typeof v.name==='string'&&(v.list==null||(Array.isArray(v.list)&&v.list.every(n=>typeof n==='string')))))&&(!/^(groc|folders)\//.test(k)||typeof v.name==='string');
const KEY='live-t1',load=()=>{try{const j=JSON.parse(localStorage.getItem(KEY));return j&&typeof j==='object'&&!Array.isArray(j)?Object.fromEntries(Object.entries(j).filter(good)):{}}catch{return{}}};
let S=load();const subs=[];
const write=n=>{localStorage.setItem(KEY,JSON.stringify(n));S=n;for(const[c,cb]of subs)cb(snap(c))};
const snap=c=>({docs:Object.keys(S).filter(k=>k.startsWith(c+'/')).map(k=>({id:k.slice(c.length+1),data:()=>S[k]}))});
const db={collection:c=>({get:async()=>snap(c),onSnapshot:cb=>{subs.push([c,cb]);cb(snap(c))}}),
  doc:p=>({get:async()=>({exists:p in S,data:()=>S[p]}),set:async v=>write({...S,[p]:JSON.parse(JSON.stringify(v))}),delete:async()=>{const n={...S};delete n[p];write(n)}})};
// The USDA key stays out of backups.
const backup=()=>JSON.stringify({app:'Live.T1',at:Date.now(),data:Object.fromEntries(Object.entries(S).filter(([k])=>k!=='prefs/usda'))});
function restore(t){const b=JSON.parse(t);if(b?.app!=='Live.T1'||!b.data||typeof b.data!=='object')throw Error('not a backup');
  const ok=Object.fromEntries(Object.entries(b.data).filter(([k,v])=>/^(scans|folders|feedback|prefs|groc)\/[\w-]+$/.test(k)&&good([k,v])));write({...S,...ok});return Object.keys(ok).filter(k=>k.startsWith('scans/')).length}

// ---------- text to ingredients ----------
const lev=(a,b,max)=>{if(Math.abs(a.length-b.length)>max)return 99;let p=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){const c=[i];let lo=i;for(let j=1;j<=b.length;j++){c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));if(c[j]<lo)lo=c[j]}if(lo>max)return 99;p=c}return p[b.length]};
const cache={},all=cat=>cache[cat]||=LC.list(cat).filter(n=>n.length>4);
const digits=s=>s.replace(/\D/g,'');
// Fixes small misreads ("Phenoxyethano1") by matching the rulebook. Numbers must match exactly.
function fix(cat,raw){
  if(LC.find(cat,raw)||LC.unrated(cat,raw))return raw;
  const n=norm(raw.replace(/\([^)]*\)/g,' ')).replace(LC.PRE,''),letters=n.replace(/([a-z])[1|]|[1|]([a-z])/g,(m,a,b)=>a?a+'l':'l'+b).replace(/([a-z])0|0([a-z])/g,(m,a,b)=>a?a+'o':'o'+b);
  if(LC.find(cat,letters))return(/organic/i.test(raw)?'Organic ':'')+letters;
  const max=n.length>=18?3:n.length>=10?2:n.length>=6?1:0;if(!max)return raw;let best=null,bd=max+1,tie=false;
  for(const c of all(cat)){for(const v of[n,letters]){if(digits(c)!==digits(v)||(n.length<8&&c[0]!==v[0]))continue;const d=lev(v,c,Math.min(max,bd));if(d<bd){bd=d;best=c;tie=false}else if(d===bd&&d<=max&&c!==best)tie=true}}
  return best&&!tie?(/organic/i.test(raw)?'Organic ':'')+best:raw;
}
// Two known ingredients run together because a comma was missed.
function split(cat,raw){
  if(LC.find(cat,raw)||LC.unrated(cat,raw))return[raw];const w=raw.replace(/[()]/g,' ').split(/\s+/).filter(Boolean);if(w.length<2||w.length>14)return[raw];
  const memo={},go=i=>{if(i===w.length)return[];if(i&&i<w.length-1&&/^(and|&|with)$/i.test(w[i]))return go(i+1);if(i in memo)return memo[i];memo[i]=null;for(let j=w.length;j>i;j--){const p=w.slice(i,j).join(' ');if(norm(p).length>3&&LC.find(cat,p)){const r=go(j);if(r)return memo[i]=[p,...r]}}return null};
  return go(0)||[raw];
}
// Garbled line with real ingredients inside it: keep the parts we recognize.
function salvage(cat,raw){
  if(LC.find(cat,raw)||LC.unrated(cat,raw))return[raw];const w=raw.replace(/[()]/g,' ').split(/\s+/).filter(Boolean),hits=[],left=[];if(w.length<2)return[raw];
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
  if(/^(made (of|from|with)|ingredients?|contains?|includ(es|ing))$/i.test(p))return[];
  if(p.replace(/[^A-Za-z]/g,'').length<3||p.length>110)return[];return[org&&!/organic/i.test(p)?'Organic '+p:p]})}
const STOP=/\b(contains\s*:|contains\s+(milk|wheat|soy|eggs?|tree|peanuts?|fish|sesame|coconut)\b|allergen|allergy|may contain traces|manufactured|distributed|dist\.? by|made in|produced|packed (for|by)|directions|how to use|suggested use|warnings?\b|caution|keep out|net wt|nutrition facts|supplement facts|best (by|before)|store in|refrigerate|certified organic by|www\.|https?:|questions|\*+\s*(certified )?organic|©|recycle|do not mix|precautionary|first aid)/i;
const FIN=['water repellent','water resistant','waterproof','stain resistant','wrinkle free','wrinkle resistant','non iron','no iron','easy care','antimicrobial','anti odor','odor resistant','flame resistant','flame retardant','pfas free','pfc free'];
// What kind of product it is: [name, category, words on the package].
const TYPES=[
  ['hand sanitizer','Body care',/sanitizer/],['baby wipes','Body care',/wipes/],['nail polish remover','Cosmetics',/polish remover/],['body scrub','Body care',/(body|sugar|salt|face) scrub/],['bubble bath','Body care',/bubble bath|bath (salt|bomb|soak)/],['face serum','Body care',/(face|facial|vitamin c|retinol|hyaluronic|niacinamide|skin).*serum/],['toner','Body care',/\btoner\b/],['hand cream','Body care',/hand (cream|lotion|balm)/],['body oil','Body care',/body oil/],['cleansing oil','Body care',/cleansing (oil|balm)|micellar|makeup remover/],['petroleum jelly','Body care',/petroleum jelly|vaseline/],['deodorant','Body care',/deodorant|anti-?perspirant/],['shampoo','Body care',/shampoo/],['hair conditioner','Body care',/conditioner/],['body wash','Body care',/body wash|shower gel/],['hand soap','Body care',/hand (soap|wash)/],['bar soap','Body care',/bar soap|castile/],['toothpaste','Body care',/tooth ?paste/],['mouthwash','Body care',/mouth ?wash|mouth rinse/],['sunscreen','Body care',/sunscreen|\bspf\b/],['lip balm','Body care',/lip (balm|mask|butter)|chapstick/],['lipstick','Cosmetics',/lipstick|lip (gloss|stain|liner|oil)/],['face wash','Body care',/face wash|facial cleanser|cleanser/],['face cream','Body care',/face cream|moisturi[sz]er|night cream/],['body lotion','Body care',/lotion|body (cream|butter)/],['hair gel','Body care',/hair gel|pomade|styling/],['makeup','Cosmetics',/mascara|foundation|concealer|eye ?shadow|eye ?liner|blush|bronzer|highlighter|brow|setting (spray|powder)|primer|nail polish|makeup|\bpalette/],['perfume','Cosmetics',/perfume|cologne|eau de/],
  ['ice cream','Food',/ice cream|gelato|sorbet|frozen yogurt/],['chocolate milk','Food',/chocolate milk/],['popsicles','Food',/popsicle|ice pop|fruit bars?\b/],['protein powder','Food',/protein (powder|shake)/],['rice cakes','Food',/rice cakes?|corn cakes?|whole grain (free )?cakes?|free cakes/],['cookies','Food',/cookie|gingerbread|sweet thins|biscotti/],['cottage cheese','Food',/cottage cheese/],['cream cheese','Food',/cream cheese/],['sour cream','Food',/sour cream/],['whipped cream','Food',/whipped (cream|topping)/],['cheese puffs','Food',/cheese (puffs|balls|curls)|cheetos/],['pretzels','Food',/pretzel/],['chips','Food',/tortilla chips|potato chips|veggie (straws|chips)/],['crackers','Food',/cracker/],['peanut butter cups','Food',/butter cups/],['nut and seed butter','Food',/(sunflower|cashew|hazelnut|seed) butter|tahini/],['sparkling water','Food',/sparkling water|seltzer|la ?croix/],['lemonade','Food',/lemonade/],['kombucha','Food',/kombucha/],['coconut water','Food',/coconut water/],['eggs','Food',/\beggs\b/],['jerky','Food',/jerky|meat sticks?/],['trail mix','Food',/trail mix/],['hummus','Food',/hummus/],['applesauce','Food',/apple ?sauce/],['oatmeal','Food',/oatmeal|rolled oats|old fashioned oats|\boats\b/],['pancake mix','Food',/pancake/],['waffles','Food',/waffle/],['chicken nuggets','Food',/nuggets|breaded chicken/],['bacon','Food',/bacon/],['maple syrup','Food',/maple syrup/],['barbecue sauce','Food',/(barbecue|bbq) sauce/],['soy sauce','Food',/soy sauce|tamari|aminos/],['frozen pizza','Food',/pizza/],['veggie burger','Food',/(veggie|plant.based) (burger|patt)/],['muffins','Food',/muffin/],['donuts','Food',/do(ugh)?nut/],['tofu','Food',/tofu/],['canned tuna','Food',/tuna/],['olive oil','Food',/olive oil/],['dried fruit','Food',/dried (mango|fruit|cranberr|apricot|apple|banana|cherr|pineapple)|raisins/],['mints','Food',/\bmints\b|breath mint|altoids|tic ?tac|\bpeppermints\b/],['gum','Food',/(chewing|bubble) ?gum|\bgum\b(?! (arabic|drops))/],
  ['peanut butter','Food',/(peanut|almond|nut) butter/],['cereal','Food',/cereal/],['granola','Food',/granola/],['snack bar','Food',/(granola|protein|snack|energy) bar/],['bread','Food',/bread|bagel|buns?\b/],['tortillas','Food',/tortilla/],['crackers','Food',/cracker/],['chips','Food',/chips|crisps/],['popcorn','Food',/popcorn/],['cookies','Food',/cookie|biscuit/],['chocolate','Food',/chocolate/],['fruit snacks','Food',/fruit (snack|gumm|chew|leather)|superfruit/],['candy','Food',/candy|gumm(y|ies)/],['ice cream','Food',/ice cream/],['yogurt','Food',/yogh?urt/],['plant milk','Food',/(oat|almond|soy|coconut) ?milk/],['milk','Food',/\bmilk\b/],['cheese','Food',/cheese/],['butter','Food',/\bbutter\b/],['pasta sauce','Food',/(pasta|marinara|tomato) sauce|marinara/],['pasta','Food',/pasta|spaghetti|macaroni/],['soup','Food',/soup|broth/],['juice','Food',/juice/],['energy drink','Food',/energy drink/],['soda','Food',/\bsoda\b|\bcola\b|ginger ale|root beer/],['sports drink','Food',/sports drink|electrolyte|gatorade/],['coffee','Food',/coffee/],['tea','Food',/\btea\b/],['salad dressing','Food',/dressing/],['ketchup','Food',/ketchup/],['mayonnaise','Food',/mayo/],['salsa','Food',/salsa/],['jam','Food',/\bjam\b|jelly|preserves/],['hot dogs','Food',/hot dog|sausage|frank/],['nuts','Food',/\bnuts\b|cashews|pistachio|almonds|walnuts|pecans|peanuts/],['rice','Food',/\brice\b/],['beans','Food',/\bbeans\b|chickpeas|lentils/],['honey','Food',/\bhoney\b/]];
const skin=c=>c==='Body care'||c==='Cosmetics',OUT=c=>!skin(c)&&c!=='Food';
// Same rulebook for both. Makeup is Cosmetics, everything else you put on your body is Body care.
const sort=(cat,kind,list=[])=>!skin(cat)?cat:TYPES.find(t=>t[0]===kind&&skin(t[1]))?.[1]||(list.filter(n=>/iron oxide|\bmica\b|\bci ?\d{5}|\blake\b|carmine|ultramarine/i.test(n)).length>1?'Cosmetics':'Body care');
const type=(t,cat)=>TYPES.find(([,c,r])=>(!cat||cat==='Auto'||c===cat||(skin(c)&&skin(cat)))&&r.test(String(t).toLowerCase()))?.[0]||'';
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
    for(let i=0;i<raw.length;i++){if(cat==='Food'&&i&&/^(flour|flours)$/i.test(raw[i])&&/\b(rice|oats?|wheat|corn|quinoa|cassava|almonds?|coconut|potato|chickpeas?)$/i.test(raw[i-1])){j[j.length-1]+=' flour';continue}const two=raw[i]+' '+(raw[i+1]||'');if(raw[i+1]&&!LC.find(cat,raw[i])&&!LC.find(cat,raw[i+1])&&LC.find(cat,two)){j.push(two);i++}else j.push(raw[i])}
    list=j.flatMap(p=>split(cat,p)).map(p=>fix(cat,p));if(ocr)list=list.flatMap(p=>salvage(cat,p));
  }
  const seen=new Set();list=list.filter(n=>{const k=norm(n);return k&&!seen.has(k)&&seen.add(k)}).slice(0,90);
  return{category:cat,list,facts:nutrition(flatT),certs:certs(flatT),seal:/usda organic|certified organic by|cosmos organic|\bgots\b/i.test(flatT)};
}
const certs=t=>[['USDA Organic',/usda organic|certified organic by/i],['GOTS',/\bgots\b|global organic textile/i],['OEKO-TEX',/oeko/i],['NSF',/\bnsf\b/i],['USP',/usp verified/i],['Informed Sport',/informed (sport|choice)/i],['COSMOS',/\bcosmos\b/i]].filter(([,r])=>r.test(t)).map(([n])=>n);
function nutrition(t){
  t=t.replace(/\b(sugars?|protein|fiber|fat|carbohydrates?)(\d)/gi,'$1 $2').replace(/tota[il]\s*sugars?\s*(\d+)9\b(?!\s*m?g)/i,'Total Sugars $1g').replace(/\blg\b/g,'1g').replace(/(\s)[Oo](?=\s?m?c?g\b)/g,'$10').replace(/(\d)[Oo](?=\s?m?c?g\b)/g,'$10').replace(/(\d),(\d{3})/g,'$1$2');
  // Letters that are really zeros: 14O, 1OOmg.
  t=t.replace(/\b(\d+[Oo]+|[Oo])(?=(?:\s?m?c?g)?\b)/g,m=>m.replace(/[Oo]/g,'0')).replace(/\bincl\b\.?/gi,'Includes').replace(/includes\s+added sugars?\s*(\d+(?:\.\d+)?)\s*g/gi,'Includes $1g Added Sugars');
  const g=(re)=>{const m=re.exec(t);return m?+m[1]:null},f={};if(!/calories|sodium|total fat|daily value|amount per|supplement facts/i.test(t))return f;
  f.sugar=g(/includes\s*(\d+(?:\.\d+)?)\s*g?\s*(?:of\s*)?added/i)??g(/added sugars?\s*(\d+(?:\.\d+)?)\s*g/i);if(f.sugar==null&&g(/total sugars?\s*(\d+(?:\.\d+)?)\s*g/i)===0)f.sugar=0;
  f.sodium=g(/sodium\s*(\d+(?:\.\d+)?)\s*mg/i);const none=/not a significant source of([^.]*)/i.exec(t)?.[1]||'';f.satfat=g(/sat(?:urated|\.)?\s*fat\s*(\d+(?:\.\d+)?)\s*g/i);f.protein=g(/protein\s*(\d+(?:\.\d+)?)\s*g/i);f.carbs=g(/total carb[a-z.]*\s*(\d+(?:\.\d+)?)\s*g/i);f.fiber=g(/fiber\s*(\d+(?:\.\d+)?)\s*g/i);f.calories=g(/calories\s*(\d{1,4})\b/i);
  f.total=g(/total sugars?\s*(\d+(?:\.\d+)?)\s*g/i);if(f.total==null&&/(^|total |[^d] )sugars?/i.test(none))f.total=0;if(f.sugar==null&&(/added sugar/i.test(none)||f.total===0))f.sugar=0;if(f.satfat==null&&(/saturated/i.test(none)||/total fat\s*0\s*g/i.test(t)))f.satfat=0;if(f.sodium==null&&/sodium/i.test(none))f.sodium=0;
  for(const[k,r,u]of[['iron','iron','mg'],['calcium','calcium','mg'],['potassium','potassium','mg'],['magnesium','magnesium','mg'],['zinc','zinc','mg'],['vitd','vitamin d3?','mcg'],['vitc','vitamin c','mg'],['b12','vitamin b-?12','mcg'],['folate','folate','mcg']])f[k]=g(new RegExp(`${r}\\s*(?:\\([^)]*\\)\\s*)?(\\d+(?:\\.\\d+)?)\\s*${u}\\b`,'i'));
  f.fat=g(/total fat\s*(\d+(?:\.\d+)?)\s*g/i);f.trans=g(/trans\s*fat\s*(\d+(?:\.\d+)?)\s*g/i);f.chol=g(/cholesterol\s*(?:less than\s*)?(\d+(?:\.\d+)?)\s*mg/i);
  if(f.trans==null&&(/trans/i.test(none)||f.fat===0))f.trans=0;if(f.chol==null&&/cholesterol/i.test(none))f.chol=0;
  return f;
}

// ---------- photo to text, on the phone ----------
const here=f=>new URL(f,location.href).href,tag=src=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=src;e.onload=ok;e.onerror=()=>{e.remove();no({code:'offline'})};document.head.append(e)});
let eng;const engine=on=>eng||=(async()=>{if(!window.Tesseract)await tag('ocr.js');const w=await Tesseract.createWorker('eng',1,{workerPath:here('ocr-worker.js'),corePath:here('ocr-core.js'),langPath:here('.').replace(/\/$/,''),workerBlobURL:false,logger:m=>eng.on?.(m)});await w.setParameters({tessedit_pageseg_mode:'3',preserve_interword_spaces:'0'});return w})().catch(e=>{eng=null;throw e});
// Evens out lighting so pale print on a colored box reads like black on white.
function even(im,invert,turn,o={}){
  const W=im.naturalWidth||im.width,H=im.naturalHeight||im.height,sx=o.wide||1,k=Math.min(3,(o.size||2200)/Math.max(W*sx,H)),gain=o.gain||4,base=o.base||215,c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true}),w=Math.round(W*sx*k),h=Math.round(H*k);
  c.width=turn?h:w;c.height=turn?w:h;if(turn){x.translate(turn>0?h:0,turn>0?0:w);x.rotate(turn*Math.PI/2)}x.drawImage(im,0,0,w,h);
  const d=x.getImageData(0,0,c.width,c.height),p=d.data,cw=c.width,ch=c.height,g=new Float32Array(cw*ch),I=new Float64Array((cw+1)*(ch+1)),r=Math.round(cw/(o.r||45));
  for(let i=0;i<g.length;i++)g[i]=.3*p[i*4]+.59*p[i*4+1]+.11*p[i*4+2];
  for(let y=0;y<ch;y++){let s=0;for(let q=0;q<cw;q++){s+=g[y*cw+q];I[(y+1)*(cw+1)+q+1]=I[y*(cw+1)+q+1]+s}}
  for(let y=0;y<ch;y++)for(let q=0;q<cw;q++){const x0=Math.max(0,q-r),x1=Math.min(cw,q+r+1),y0=Math.max(0,y-r),y1=Math.min(ch,y+r+1),m=(I[y1*(cw+1)+x1]-I[y0*(cw+1)+x1]-I[y1*(cw+1)+x0]+I[y0*(cw+1)+x0])/((x1-x0)*(y1-y0));
    let v=(g[y*cw+q]-m)*(invert?-1:1);v=Math.max(0,Math.min(255,base+v*gain));const i=(y*cw+q)*4;p[i]=p[i+1]=p[i+2]=v}
  x.putImageData(d,0,0);return c;
}
// Several reads of the same label, combined: an ingredient one read garbled is often clean in another.
const pairs=s=>{const n=norm(s).replace(/ /g,''),m=new Set();for(let i=0;i<n.length-1;i++)m.add(n.slice(i,i+2));return m},alike=(a,b)=>{const x=pairs(a),y=pairs(b);let h=0;for(const p of x)if(y.has(p))h++;return 2*h/(x.size+y.size||1)};
function merge(reads,cat){
  const best=reads.reduce((a,b)=>b.n>a.n?b:a),ok=x=>LC.find(cat,x),out=best.list.map(x=>({x,ok:!!ok(x)})),key=x=>norm(x).replace(/^organic /,'');
  const ex=x=>LC.exact(cat,x),cand=new Map();
  for(const r of reads)if(r!==best)r.list.forEach((x,i)=>{if(!ok(x))return;const k=ex(x)||key(x),c=cand.get(k)||{x,n:0,ex:!!ex(x),at:i/r.list.length};c.n++;cand.set(k,c)});
  const twin=(a,b)=>ex(a)&&ex(b)?ex(a)===ex(b):alike(a,b)>.5;
  for(const c of[...cand.values()].sort((a,b)=>b.ex-a.ex||b.n-a.n)){
    const t=out.findIndex(o=>twin(o.x,c.x));if(t>=0){if(c.ex&&!ex(out[t].x))out[t]={x:c.x,ok:true};continue}
    let bi=-1,bs=.34;out.forEach((o,i)=>{if(o.ok)return;const s=alike(o.x,c.x)-Math.abs(i/out.length-c.at)*.3;if(s>bs){bs=s;bi=i}});
    if(bi>=0)out[bi]={x:c.x,ok:true};else if(c.ex&&(c.n>1||norm(c.x).length>9))out.splice(Math.round(c.at*out.length),0,{x:c.x,ok:true})}
  // The same ingredient twice: keep the clean spelling.
  for(let i=out.length-1;i>=0;i--)if(!ex(out[i].x)&&out.some((o,j)=>j!==i&&ex(o.x)&&alike(o.x,out[i].x)>.5))out.splice(i,1);
  // Scraps left over once the real ingredients are in.
  return out.filter(o=>o.ok||norm(o.x).replace(/ /g,'').length>6).map(o=>o.x);
}
async function photo(blob,cat,tell){
  const w=await engine(),url=URL.createObjectURL(blob);let reads=[];
  try{const im=new Image();im.src=url;await im.decode();let i=0;
    const good=r=>(r.k>=8&&r.k>=r.list.length*.92)||r.v>=5,many=()=>Math.max(0,...reads.map(r=>r.k));
    for(const[inv,turn,o,m]of[[0,0,{gain:2.5,wide:1.6},'6'],[0,0,{gain:3,r:20,size:1600,wide:1.6},'6'],[0,0,{gain:6,r:70},'6'],[0,0,{gain:3,r:20,wide:1.6},'4'],[0,0,{gain:2.5,wide:1.35},'6'],[1,0,{gain:6,r:70},'6'],[1,0,{gain:2.5,wide:1.35},'6'],[0,1,{gain:4},'3'],[0,-1,{gain:4},'3']]){
      i++;if((inv||turn)&&many()>=6)break;eng.on=m=>m.status==='recognizing text'&&tell?.(i,Math.round(m.progress*100));
      await w.setParameters({tessedit_pageseg_mode:m});const{data}=await w.recognize(even(im,inv,turn,o)),r=parse(data.text,cat,true),k=r.list.filter(x=>LC.find(r.category,x)).length,v=Object.values(r.facts).filter(v=>v!=null).length;
      reads.push({...r,text:data.text,k,v,n:k*2-(r.list.length-k)*.5+v*2});if(good(reads.at(-1)))break}
  }finally{URL.revokeObjectURL(url)}
  const top=reads.reduce((a,b)=>b.n>a.n?b:a);if(top.k<3)return top.text;
  const same=reads.filter(r=>r.category===top.category&&r.k>=3);
  return'Ingredients: '+merge(same,top.category).map(x=>x.replace(/[,;:]/g,' ')).join(', ')+'. Contains: '+top.text.replace(/ingredients?/ig,' ');
}
// ---------- whole photo, no cropping ----------
// Finds the ingredients and the nutrition label in a full photo, then zooms in on each.
const cut=(im,x,y,w,h)=>{const W=im.naturalWidth,H=im.naturalHeight;x=Math.max(0,x);y=Math.max(0,y);w=Math.min(W-x,w);h=Math.min(H-y,h);const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));c.getContext('2d').drawImage(im,x,y,w,h,0,0,c.width,c.height);return new Promise(r=>c.toBlob(r,'image/jpeg',.93))};
function spots(ws,W,H){
  const out={ing:[],nut:null},has=(t,r)=>r.test(t.replace(/[^A-Za-z:]/g,''));
  // Words of the paragraph that starts at word a: lines close together, starting near the same left edge.
  const para=(a,down)=>{let bot=a.y1,right=a.x1,gap=a.h*2.1;for(const w of ws.filter(w=>w.y0>=a.y0-a.h&&w.x0>a.x0-a.h*1.5).sort((p,q)=>p.y0-q.y0)){if(w.y0>bot+gap)break;if(w.y0>a.y0+a.h*down)break;bot=Math.max(bot,w.y1);right=Math.max(right,w.x1)}return{bot,right}};
  const box=a=>{const p=para(a,26),right=Math.max(p.right+a.h*2,a.x0+a.h*18),bot=Math.max(p.bot+a.h,a.y0+a.h*4);return[a.x0-a.h*1.2,a.y0-a.h*1.2,right-a.x0+a.h*1.2,bot-a.y0+a.h*1.4]};
  for(const a of ws.filter(w=>has(w.t,/^\W*[il1]?ngredients?:/i)).slice(0,2))out.ing.push(box(a));
  // "*Certified Organic Ingredient" sits right under the list, so look above it.
  const a=ws.find(w=>has(w.t,/^Ingredient$/));if(a){const near=ws.filter(w=>Math.abs(w.y0-a.y0)<a.h*4&&Math.abs(w.x0-a.x0)<a.h*24),l=Math.min(...near.map(w=>w.x0)),r=Math.max(...near.map(w=>w.x1));out.ing.push([l-a.h*2,a.y0-a.h*16,r-l+a.h*4,a.h*16.6])}
  for(const a of ws.filter(w=>/^(Ingredients|INGREDIENTS)$/.test(w.t)).slice(0,1))out.ing.push(box(a));
  const n=['calories','sodium','carbohydrate','includes','protein','cholesterol','fiber'].map(k=>ws.find(w=>w.t.toLowerCase().replace(/[^a-z]/g,'').startsWith(k))).filter(Boolean);
  if(n.length>=2){const l=Math.min(...n.map(w=>w.x0)),t=Math.min(...n.map(w=>w.y0)),b=Math.max(...n.map(w=>w.y1)),h=n.map(w=>w.h).sort((p,q)=>p-q)[n.length>>1];out.nut=[l-h*2,t-h*3,h*22,b-t+h*15]}
  return out;
}
async function look(blob,cat,tell){
  const w=await engine(),url=URL.createObjectURL(blob);
  try{const im=new Image();im.src=url;await im.decode();const W=im.naturalWidth,H=im.naturalHeight;let best={ws:[],text:''},sp=null;
    await w.setParameters({tessedit_pageseg_mode:'11'});
    for(const inv of[0,1]){eng.on=m=>m.status==='recognizing text'&&tell?.('Finding the label',Math.round(m.progress*100));const{data}=await w.recognize(even(im,inv,0,{gain:3,r:40,size:2400})),k=Math.min(3,2400/Math.max(W,H));
      const ws=(data.words||[]).filter(x=>x.confidence>45&&/[A-Za-z]{3}/.test(x.text)).map(x=>({t:x.text,x0:x.bbox.x0/k,y0:x.bbox.y0/k,x1:x.bbox.x1/k,y1:x.bbox.y1/k,h:(x.bbox.y1-x.bbox.y0)/k})),s=spots(ws,W,H);
      if(!sp||(s.ing.length&&!sp.ing.length)||ws.length>best.ws.length*1.5){best={ws,text:data.text};sp=s}if(sp.ing.length)break}
    let text='',known=0;
    for(const r of sp.ing){const t=await photo(await cut(im,...r),cat,(n,p)=>tell?.('Reading the ingredients',p)),q=parse(t,cat,true),k=q.list.filter(x=>LC.find(q.category,x)).length;if(k>known){text=t;known=k}if(k>=3&&k>=q.list.length*.6)break}
    let nut='';if(sp.nut){await w.setParameters({tessedit_pageseg_mode:'6'});eng.on=m=>m.status==='recognizing text'&&tell?.('Reading the nutrition label',Math.round(m.progress*100));
      let top=-1;for(const o of[{gain:3,r:20},{gain:2.5}]){const t=(await w.recognize(await (async()=>{const b=await cut(im,...sp.nut),u=URL.createObjectURL(b),i=new Image();i.src=u;await i.decode();const c=even(i,0,0,{...o,size:1700});URL.revokeObjectURL(u);return c})())).data.text,v=Object.values(nutrition(t)).filter(x=>x!=null).length;if(v>top){top=v;nut=t}if(v>=7)break}}
    // No "Ingredients" heading found: a dense label still gets the old full read.
    if(!text&&!sp.nut&&best.ws.length>40)text=await photo(blob,cat,(n,p)=>tell?.('Reading the label',p));
    return{label:!!(text||nut),text,nut,all:best.text,words:best.ws.length};
  }finally{URL.revokeObjectURL(url)}
}
// Front of the package: the biggest words are usually the brand and name.
async function front(blob,tell){
  const w=await engine(),url=URL.createObjectURL(blob),votes=new Map();let txt='';
  // Big letters read best small. Look at a few versions and keep words that show up more than once.
  const plain=(im,size,m)=>{const k=size/Math.max(im.naturalWidth,im.naturalHeight),c=document.createElement('canvas');c.width=im.naturalWidth*k;c.height=im.naturalHeight*k;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,c.width,c.height);const d=x.getImageData(0,0,c.width,c.height),p=d.data;
    for(let i=0;i<p.length;i+=4)p[i]=p[i+1]=p[i+2]=m==='r'?p[i]:m==='b'?p[i+2]:.3*p[i]+.59*p[i+1]+.11*p[i+2];x.putImageData(d,0,0);return c};
  try{const im=new Image();im.src=url;await im.decode();await w.setParameters({tessedit_pageseg_mode:'11'});let i=0;const all=[[700,'g'],[700,'r'],[1100,'g'],[1100,'r'],[1100,'b']];
    for(const[size,m]of all){i++;eng.on=e=>e.status==='recognizing text'&&tell?.(i,Math.round((i-1+e.progress)/all.length*100));const{data}=await w.recognize(plain(im,size,m)),k=1000/size;txt+=' '+data.text;const got=new Set();
      for(const q of data.words||[]){const t=q.text.replace(/^[^A-Za-z]+|[^A-Za-z0-9]+$/g,'');if(q.confidence<65||!/[A-Za-z]{3}/.test(t))continue;const key=t.toLowerCase();if(got.has(key))continue;got.add(key);const v=votes.get(key)||{t,n:0,h:[],y:[],x:[]};v.n++;v.h.push((q.bbox.y1-q.bbox.y0)*k);v.y.push((q.bbox.y0+q.bbox.y1)/2*k);v.x.push(q.bbox.x0*k);votes.set(key,v)}}
  }finally{URL.revokeObjectURL(url)}
  const mid=a=>[...a].sort((p,q)=>p-q)[a.length>>1];let l=[...votes].map(([key,v])=>({key,n:v.n,h:mid(v.h),y:mid(v.y),x:mid(v.x)}));
  // Drop broken pieces: "ummies" goes when "gummies" is there.
  l=l.filter(a=>!l.some(b=>b!==a&&b.key.length>a.key.length&&b.key.includes(a.key)&&Math.abs(a.y-b.y)<40));
  const twice=l.filter(a=>a.n>1),use=(twice.length>=2?twice:l).sort((a,b)=>b.h-a.h),big=use.filter(a=>a.h>=(use[0]?.h||0)*.13&&!/^(net|with|and|the|no|added|made|free|oz)$/.test(a.key)).slice(0,6),rows=[];
  for(const a of big.sort((a,b)=>a.y-b.y)){const r=rows.at(-1);if(r&&Math.abs(r[0].y-a.y)<Math.max(r[0].h,a.h)*.5)r.push(a);else rows.push([a])}
  const name=rows.flatMap(r=>r.sort((a,b)=>a.x-b.x)).map(a=>a.key[0].toUpperCase()+a.key.slice(1)).join(' '),clean=name+' '+l.map(a=>a.key).join(' '),kind=type(clean);
  return{text:txt,name,type:kind,category:TYPES.find(t=>t[0]===kind)?.[1]||'',seal:/usda organic|certified organic|cosmos organic/i.test(txt.replace(/\s+/g,' ')),nongmo:/non.?gmo/i.test(txt),certs:certs(txt)};
}

// ---------- barcode anywhere in a photo ----------
// Barcodes are packed with side-by-side stripes, so find the stripiest spots first and only try those.
async function findBars(blob,ok){
  if(!window.ZXing)await tag('zxing.js');const Z=ZXing,F=Z.BarcodeFormat,hint=new Map([[Z.DecodeHintType.TRY_HARDER,true],[Z.DecodeHintType.POSSIBLE_FORMATS,[F.EAN_13,F.UPC_A,F.EAN_8]]]),url=URL.createObjectURL(blob);
  try{const im=new Image();im.src=url;await im.decode();const W=im.naturalWidth,H=im.naturalHeight,s=720/Math.max(W,H),w=Math.round(W*s),h=Math.round(H*s),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,w,h);const p=x.getImageData(0,0,w,h).data,g=(a,b)=>p[(b*w+a)*4+1],n=24,spots=[];
    for(let by=0;by+n*2<=h;by+=n)for(let bx=0;bx+n*2<=w;bx+=n){let u=0,v=0;for(let b=by;b<by+n*2-1;b+=2)for(let a=bx;a<bx+n*2-1;a++){u+=Math.abs(g(a+1,b)-g(a,b));v+=Math.abs(g(a,b+1)-g(a,b))}spots.push({x:bx+n,y:by+n,v:Math.abs(u-v),t:v>u})}
    spots.sort((a,b)=>b.v-a.v);const pick=[];for(const q of spots){if(pick.every(o=>Math.hypot(o.x-q.x,o.y-q.y)>70))pick.push(q);if(pick.length>=6)break}
    const c2=document.createElement('canvas'),y=c2.getContext('2d',{willReadFrequently:true});c2.width=c2.height=900;
    const t0=performance.now();for(const q of pick)for(const size of[.26,.42])for(const a of[0,14,-14,28,-28]){if(performance.now()-t0>3500)return'';const d=Math.max(W,H)*size,k=900/d;y.setTransform(1,0,0,1,0,0);y.fillStyle='#fff';y.fillRect(0,0,900,900);y.translate(450,450);y.rotate((a+(q.t?90:0))*Math.PI/180);y.scale(k,k);y.drawImage(im,-q.x/s,-q.y/s);
      try{const t=ok(new Z.MultiFormatReader().decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(c2))),hint).getText());if(t)return t}catch{}await new Promise(r=>setTimeout(r))}
  }finally{URL.revokeObjectURL(url)}return'';
}

// ---------- barcode to product ----------
// The free list allows 10 searches a minute. So answers are kept on the phone for a week, and we stop asking before we hit the limit.
const asked=[];let rest=0;
async function ask(url,max=9){
  const now=Date.now(),c=await globalThis.caches?.open('live-search').catch(()=>null),old=c&&await c.match(url).catch(()=>null);
  if(old&&now-old.headers.get('x-at')<6048e5)return old.json();
  while(asked[0]<now-6e4)asked.shift();
  if(now<rest||asked.length>=max){if(old)return old.json();throw{code:'slow'}}
  asked.push(now);let j;try{j=await get(url)}catch(e){if(e.code==='slow')rest=now+6e4;if(old)return old.json();throw e}
  if(c&&j)try{await c.put(url,new Response(JSON.stringify(j),{headers:{'x-at':String(now)}}));const k=await c.keys();for(const o of k.slice(0,Math.max(0,k.length-60)))await c.delete(o)}catch{}
  return j}
const HOST={food:'https://world.openfoodfacts.org',beauty:'https://world.openbeautyfacts.org'},NAME={food:'Open Food Facts',beauty:'Open Beauty Facts'};
const IMG=/^https:\/\/[a-z]+\.open(food|beauty)facts\.(org|net)\//;
const FIELDS='code,product_name,product_name_en,brands,lang,ingredients_text,ingredients_text_en,nutriments,serving_quantity,labels_tags,categories_tags,countries_tags,image_front_small_url';
async function get(url){const a=new AbortController(),t=setTimeout(()=>a.abort(),15000);try{const r=await fetch(url,{signal:a.signal});if(r.status===404)return null;if(r.status===403||r.status===401)throw{code:'key'};if(r.status===429||r.status===503)throw{code:'slow'};if(!r.ok)throw{code:'down'};return await r.json()}catch(e){throw e?.code&&typeof e.code==='string'?e:{code:navigator.onLine===false?'offline':'down'}}finally{clearTimeout(t)}}
function facts(p){
  const n=p.nutriments||{},q=+p.serving_quantity||0,v=(k,m=1)=>{let x=n[k+'_serving'];if(x==null||x==='')x=q&&n[k+'_100g']!=null?n[k+'_100g']*q/100:null;return x==null||!isFinite(x)?null:Math.round(x*m*10)/10};
  const f={sugar:v('added-sugars'),total:v('sugars'),sodium:v('sodium',1e3),satfat:v('saturated-fat'),fat:v('fat'),trans:v('trans-fat'),chol:v('cholesterol',1e3),protein:v('proteins'),carbs:v('carbohydrates'),calories:v('energy-kcal'),fiber:v('fiber'),iron:v('iron',1e3),calcium:v('calcium',1e3),potassium:v('potassium',1e3),magnesium:v('magnesium',1e3),zinc:v('zinc',1e3),vitd:v('vitamin-d',1e6),vitc:v('vitamin-c',1e3),b12:v('vitamin-b12',1e6),folate:v('vitamin-b9',1e6)??v('folates',1e6)};
  if(f.sugar==null&&v('sugars')===0)f.sugar=0;
  // Volunteers type these in, so throw out amounts that can't be right.
  for(const[k,[,,dv]]of Object.entries(LC.NUT))if(f[k]>dv*(k==='calories'||k==='carbs'||k==='protein'?1.5:30))f[k]=null;if(f.sodium>6000)f.sodium=null;return f;
}
// Is it sold in the US? 2 yes, 1 maybe, 0 no sign of it. US barcodes start with 0 or 1 once written out in 13 digits.
// Volunteers mark the countries, so a foreign barcode marked "US" only counts as a maybe.
const usCode=c=>{const d=bare(c);return d.length>8&&d.length<13},soldUS=(code,lands)=>{const us=(lands||[]).includes('en:united-states'),own=usCode(code);return us&&own?2:us||own?1:0};
function product(p,db){
  const cats=p.categories_tags||[],lab=p.labels_tags||[],has=r=>cats.some(c=>r.test(c)),en=p.ingredients_text_en||(p.lang==='en'||!p.lang?p.ingredients_text:'')||'';
  const category=db==='food'?(has(/dietary-supplement|vitamins/)&&!has(/protein-powder/)?'Supplements':'Food'):db==='beauty'?'Cosmetics':'Other';
  const first=String(p.brands||'').split(',')[0].trim(),nm=String(p.product_name_en||p.product_name||'').trim(),name=nm&&first&&!norm(nm).includes(norm(first))?first+' '+nm:nm||first;
  const r=en?parse('Ingredients: '+en.replace(/_/g,''),category):{list:[]};
  const kind=type(name,category)||type(cats.join(' ').replace(/en:|-/g,' '),category);
  return{name,category:sort(category,kind,r.list),list:r.list,facts:facts(p),seal:lab.some(l=>/^en:(organic|usda-organic|eu-organic|ecocert|cosmos-organic|gots)/.test(l)),certs:[['USDA Organic',/usda-organic/],['NSF',/nsf/],['USP',/usp-verified/],['Informed Sport',/informed-/]].filter(([,x])=>lab.some(l=>x.test(l))).map(([n])=>n),
    img:IMG.test(p.image_front_small_url||'')?p.image_front_small_url:'',barcode:String(p.code||''),us:soldUS(p.code,p.countries_tags),cats,db,type:kind,foreign:!en&&!!p.ingredients_text,sources:p.code?[{title:NAME[db],url:`${HOST[db]}/product/${encodeURIComponent(p.code)}`}]:[]};
}
// ---------- USDA FoodData Central: brand and store-brand food, by barcode ----------
const USDA='https://api.nal.usda.gov/fdc/v1',ukey=()=>S['prefs/usda']?.key||'';
const NUM={539:'sugar',269:'total',307:'sodium',606:'satfat',204:'fat',605:'trans',601:'chol',203:'protein',205:'carbs',208:'calories',291:'fiber',303:'iron',301:'calcium',306:'potassium',304:'magnesium',309:'zinc',328:'vitd',401:'vitc',418:'b12',417:'folate'};
const title=s=>String(s||'').trim().replace(/\s+/g,' ').toLowerCase().replace(/(^|[\s(&\/-])([a-z])/g,(m,a,b)=>a+b.toUpperCase());
const uget=(path,q,key=ukey())=>get(`${USDA}${path}?api_key=${encodeURIComponent(key)}${q||''}`);
function ufacts(p){
  // Amounts come per 100 g or ml, so turn them into one serving.
  const f={},q=/^(g|grm|ml|mlt)$/i.test(p.servingSizeUnit||'')?+p.servingSize||0:0;if(!q)return f;
  for(const n of p.foodNutrients||[]){const no=n.nutrientNumber??n.number??n.nutrient?.number,v=n.value??n.amount;if(v==null)continue;const k=NUM[no];if(k)f[k]=Math.round(v*q/10)/10}
  if(f.sugar==null&&f.total===0)f.sugar=0;for(const[k,[,,dv]]of Object.entries(LC.NUT))if(f[k]>dv*30)f[k]=null;return f;
}
function uproduct(p){
  const brand=title(p.brandName||p.brandOwner).replace(/,? (Inc|Llc|Co|Corp|Company|Ltd)\b\.?.*$/i,''),d=title(p.description),name=brand&&!norm(d).includes(norm(brand))?brand+' '+d:d;
  const r=p.ingredients?parse('Ingredients: '+p.ingredients,'Food'):{list:[]},supp=/supplement|vitamin/i.test(p.foodCategory||p.brandedFoodCategory||'')&&!/protein/i.test(d);
  return{name,category:supp?'Supplements':'Food',list:r.list,facts:ufacts(p),seal:false,certs:[],barcode:String(p.gtinUpc||''),cats:[],db:'',type:type(d,'Food')||type(p.foodCategory||'','Food'),img:'',foreign:false,sources:p.fdcId?[{title:'USDA FoodData Central',url:'https://fdc.nal.usda.gov/food-details/'+encodeURIComponent(p.fdcId)+'/nutrients'}]:[]};
}
async function ubarcode(code){
  if(!ukey())return null;const b=bare(code),forms=[...new Set([12,13,14].map(n=>b.padStart(n,'0')))].filter(x=>x.length>=b.length);
  const j=await uget('/foods/search',`&query=${encodeURIComponent(forms.join(' '))}&dataType=Branded&pageSize=25`),day=p=>Date.parse(p.publishedDate||p.publicationDate||0)||0;
  const hit=(j?.foods||[]).filter(p=>bare(p.gtinUpc)===b).sort((a,c)=>(c.ingredients?1:0)-(a.ingredients?1:0)||day(c)-day(a))[0];if(!hit)return null;
  if(!hit.servingSize)try{Object.assign(hit,Object.fromEntries(Object.entries(await uget('/food/'+encodeURIComponent(hit.fdcId))||{}).filter(([k])=>/^serving|^foodNutrients$/.test(k))))}catch{}
  return uproduct(hit);
}
const usearch=async(q,n=10)=>{if(!ukey())return[];const j=await uget('/foods/search',`&query=${encodeURIComponent(q.split(/\s+/).map(w=>'+'+w.replace(/[^\w'-]/g,'')).filter(w=>w.length>1).join(' '))}&dataType=Branded&pageSize=${n}`),seen=new Set();
  return(j?.foods||[]).filter(p=>p.gtinUpc&&!seen.has(bare(p.gtinUpc))&&seen.add(bare(p.gtinUpc))).map(uproduct).filter(p=>p.name)};
// Tries a key before saving it.
async function usdaKey(key){const j=await uget('/foods/search','&query=oats&dataType=Branded&pageSize=1',key);if(!Array.isArray(j?.foods))throw{code:'down'};await db.doc('prefs/usda').set({key})}
// Products added to Live itself (products.js). Checked first, works with no signal.
const bare=c=>String(c||'').replace(/\D/g,'').replace(/^0+/,''),mine=p=>({name:p.name,category:p.category,list:p.ingredients.split(';').map(x=>x.trim()).filter(Boolean),facts:p.facts||{},link:p.link||'',seal:!!p.organic,certs:p.seals||[],barcode:p.barcode,cats:[],db:'',type:type(p.name,p.category),img:'',own:true,sources:p.link?[{title:p.from||'Where the ingredients came from',url:p.link}]:[]});
async function barcode(code){
  const own=(globalThis.PRODUCTS||[]).find(p=>bare(p.barcode)===bare(code));if(own){const m=mine(own),k=skin(m.category)?'beauty':'food';
    // Our list has no pictures, so borrow one if the free list answers fast.
    const j=await Promise.race([get(`${HOST[k]}/api/v2/product/${code}.json?fields=code,image_front_small_url`).catch(()=>null),new Promise(r=>setTimeout(r,2500))]),i=j?.product?.image_front_small_url||'';return{...m,img:IMG.test(i)?i:''}}
  const q=`/api/v2/product/${code}.json?fields=${FIELDS}`;let half=null,err=null,ok=0;
  let u=null,uerr=null;const up=ubarcode(code).then(r=>u=r,e=>{uerr=e});
  const got=await Promise.all(Object.keys(HOST).map(async k=>{try{const j=await get(HOST[k]+q);ok++;return j?.product&&j.status!==0?product(j.product,k):null}catch(e){err=e;return null}}));
  await up;
  // USDA first for ingredients. The free database adds the picture, organic seal and swaps.
  if(u?.list.length){const o=got.find(r=>r&&r.db==='food');
    // Unless the USDA list is cut short and the free one isn't.
    if(o?.list.length>u.list.length&&(LC.cut(u)||(u.list.length<4&&o.list.length>=u.list.length*2)))u.list=o.list;
    return o?{...u,barcode:code,img:o.img,seal:o.seal,certs:o.certs,cats:o.cats,db:o.cats.length?o.db:'',type:u.type||o.type,facts:{...o.facts,...Object.fromEntries(Object.entries(u.facts).filter(([,v])=>v!=null))},sources:[...u.sources,...o.sources]}:{...u,barcode:code}}
  for(const r of got)if(r){if(r.list.length)return r;half||=r}
  half||=u;
  if(half)return half;if(err&&ok<2)throw err;if(uerr)throw uerr;return null;
}
const DBS=c=>skin(c)?['beauty']:c==='Food'?['food']:['food','beauty'];
// org: 0 everything, 1 organic, 2 sold in the US, 3 both.
const find=(k,q,org,n,max)=>ask(`${HOST[k]}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&sort_by=unique_scans_n&page_size=${n}${org===2||org===3?'&tagtype_1=countries&tag_contains_1=contains&tag_1=united-states':''}${org===1||org===3?'&tagtype_0=labels&tag_contains_0=contains&tag_0=organic':''}&fields=${FIELDS}`,max).then(j=>(j?.products||[]).map(p=>product(p,k)).filter(p=>p.name&&p.barcode));
// Everyday foods: every word you typed has to start a word in the name. Closest name first.
function fresh(q){const one=w=>w.replace(/(oes|ies|s)$/,m=>m==='ies'?'y':m==='oes'?'o':''),ws=norm(q).split(' ').filter(Boolean).map(one);if(!ws.length||ws.join('').length<3)return[];
  return(globalThis.FRESH||[]).map(p=>{const n=norm(p.name).split(' ').map(one);return[p,ws.every(w=>n.some(x=>x.startsWith(w)))?(n[0]===ws[0]?0:5)+n.length:99]}).filter(x=>x[1]<99).sort((a,b)=>a[1]-b[1]).slice(0,4).map(x=>x[0])}
async function search(q,cat){
  const words=norm(q).split(' ').filter(w=>w.length>2),own=(globalThis.PRODUCTS||[]).filter(p=>words.length&&words.filter(w=>norm(p.name).includes(w)).length>=Math.max(1,words.length*.6)).map(mine);
  let err=null;const l=(await Promise.all(DBS(cat).map(k=>find(k,q,0,10).catch(e=>{err=e;return[]})))).flat();if(!skin(cat)){const u=await usearch(q).catch(e=>{err=e;return[]});l.push(...u.filter(p=>!l.some(o=>bare(o.barcode)===bare(p.barcode))));}l.sort((a,b)=>(b.list.length?1:0)-(a.list.length?1:0)||(b.us??2)-(a.us??2));l.unshift(...(skin(cat)?[]:fresh(q)),...own);if(!l.length&&err)throw err;const r=l.filter((p,i)=>!OUT(p.category)&&(p.fresh||l.findIndex(q=>q.barcode===p.barcode)===i));
  r.miss=err?.code||'';return r; // miss: part of the search didn't answer, so there could be more.
}
// Something to switch to, every time: organic first, then cleaner. "need" means the person wants organic.
async function swaps(x,ctx,need){
  const pt=s=>LC.main(s,ctx.goals),base=x.blank?-1:pt(x),out=[],seen=new Set([norm(x.name)]),q=x.type,tag=(x.cats||[]).filter(c=>/^en:/.test(c)).at(-1),spare=[];let err=null,ok=0;
  // mode: 'org' certified or made of organic ingredients, 'better' scores higher, 'like' same kind of thing at any score.
  const take=(l,mode,min=2)=>{for(const r of l){const k=norm(r.name),us=r.us??2;if(out.length>=3)return;if(us<min)continue;if(!r.list.length||seen.has(k)||(r.barcode&&bare(r.barcode)===bare(x.barcode))||(skin(x.category)?!skin(r.category):r.category!==x.category))continue;
    const s=LC.score({...r,seal:r.seal||null},ctx);if(s.todo.length>s.list.length*.2||s.blank||(s.noFacts&&!r.own&&LC.lead(ctx.goals)==='health')||s.ingredients.some(g=>g.why.startsWith('On your avoid')))continue;
    const org=s.level==='certified'?'Organic':x.category==='Food'&&s.level==='some'&&/organic/i.test(r.name)?'Organic ingredients':'';
    if(mode==='org'?!org||(x.level==='certified'?pt(s)<=base:pt(s)<base-1):mode==='better'&&pt(s)<=base)continue;
    seen.add(k);out.push({...s,away:us===0,pick:org||(mode==='like'&&pt(s)<=base?'Similar, not organic':(LC.lead(ctx.goals)==='health'&&s.health!=null?'Healthier':'Cleaner')+', not organic')})}};
  const own=(globalThis.PRODUCTS||[]).map(mine).filter(p=>q&&p.type===q);if(need)take(own,'org');else take(own,'better');
  const tries=[],got=[],same=l=>l.filter(p=>p.type===q);
  for(const org of need?[1,0]:[0]){
    // USDA first: it allows far more searches.
    if(q&&x.category==='Food'&&ukey())tries.push([org,()=>usearch((org?'organic ':'')+q,50).then(same)]);
    if(tag&&x.db)tries.push([org,()=>ask(`${HOST[x.db]}/api/v2/search?categories_tags=${encodeURIComponent(tag)}${x.db==='food'?'&countries_tags=en:united-states':''}${org?'&labels_tags=en:organic':''}&sort_by=unique_scans_n&page_size=50&fields=${FIELDS}`,7).then(j=>(j?.products||[]).map(p=>product(p,x.db)))]);
    if(q)tries.push([org,()=>find(DBS(x.category)[0],q,org+2,50,7)])}
  for(const[org,f]of tries){if(out.length>=3)break;try{const l=await f();ok++;spare.push(...l);got.push([l,org?'org':'better']);take(l,org?'org':'better')}catch(e){err=e;if(e.code==='offline')break}}
  // Sure to be sold here goes first. Then the maybes.
  for(const[l,m]of got)take(l,m,1);
  // Nothing cleaner? Still show what else is out there, with honest scores.
  if(out.length<3&&q){const l=[...own,...same(spare)];take(l,'like');take(l,'like',1)}
  // Only foreign ones left? Show them, but say so.
  if(!out.length)for(const[l,m]of got)take(l,m,0);
  if(err?.code==='slow'&&!out.length||!ok&&err&&!out.length)throw err;
  // USDA has no pictures or organic seals, so look those up by barcode. That has its own, bigger limit.
  await Promise.all(out.map(async(s,i)=>{if(s.img||!s.barcode||skin(s.category))return;try{const j=await get(`${HOST.food}/api/v2/product/${bare(s.barcode).padStart(12,'0')}.json?fields=code,labels_tags,image_front_small_url`),p=j?.product;if(!p)return;
    const o=product(p,'food');out[i]={...s,img:o.img};if(o.seal&&!s.seal)out[i]={...LC.score({...s,img:o.img,seal:true},ctx),pick:'Organic'}}catch{}}));
  const rank=s=>s.pick==='Organic'?2:s.pick==='Organic ingredients'?1:0;return out.sort((a,b)=>rank(b)-rank(a)||pt(b)-pt(a)||b.score-a.score);
}
globalThis.RD={findBars,look,nutrition,usdaKey,ukey,db,backup,restore,parse,photo,barcode,search,swaps,tag,front,type,sort,skin,OUT,TYPES,IMG};
if(typeof navigator!=='undefined')navigator.storage?.persist?.().catch?.(()=>{});
}
