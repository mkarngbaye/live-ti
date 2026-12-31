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
const digits=s=>s.replace(/\D/g,'');
const cache={},all=cat=>cache[cat]||=LC.list(cat).filter(n=>n.length>4).map(n=>[n,digits(n)]);
// Fixes small misreads ("Phenoxyethano1") by matching the rulebook. Numbers must match exactly.
const fixed=new Map();function fix(cat,raw){const k=cat+raw;if(fixed.has(k))return fixed.get(k);const r=fix0(cat,raw);if(fixed.size>20000)fixed.clear();fixed.set(k,r);return r}
function fix0(cat,raw){
  if(LC.find(cat,raw)||LC.unrated(cat,raw))return raw;
  const n=norm(raw.replace(/\([^)]*\)/g,' ')).replace(LC.PRE,''),letters=n.replace(/([a-z])[1|]|[1|]([a-z])/g,(m,a,b)=>a?a+'l':'l'+b).replace(/([a-z])0|0([a-z])/g,(m,a,b)=>a?a+'o':'o'+b);
  if(LC.find(cat,letters))return(/organic/i.test(raw)?'Organic ':'')+letters;
  const max=n.length>=18?3:n.length>=10?2:n.length>=6?1:0;if(!max)return raw;let best=null,bd=max+1,tie=false;
  const tries=[...new Set([n,letters])].map(v=>[v,digits(v)]);
  for(const[c,cd]of all(cat)){if(Math.abs(c.length-n.length)>max)continue;for(const[v,vd]of tries){if(cd!==vd||(n.length<8&&c[0]!==v[0]))continue;const d=lev(v,c,Math.min(max,bd));if(d<bd){bd=d;best=c;tie=false}else if(d===bd&&d<=max&&c!==best)tie=true}}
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
// A label typed with no commas: "TAPIOCA STARCH ARROWROOT COCONUT SUGAR". Pull out the longest names we know, in order.
function runon(p){
  const w=p.replace(/\((for|to) [^)]*\)|\*/gi,' ').replace(/[()]/g,' ').split(/\s+/).filter(Boolean),out=[];let un=[],lost=0,hits=0;if(w.length>160)return null;const push=()=>{if(un.length){out.push(un.join(' '));lost+=un.length;un=[]}};
  for(let i=0;i<w.length;){let got=0;for(let k=Math.min(7,w.length-i);k>0&&!got;k--){const t=w.slice(i,i+k).join(' ');if(norm(t).length>2&&!/^(red|yellow|blue|green)$/i.test(t)&&LC.exact('Food',t))got=k}
    // "Flour" or "flavor" alone belongs to the word before it; "artificial" belongs to the word after it.
    if(got===1&&i&&/^(flou?r|flavou?r(ing)?s?|oils?|extracts?|concentrates?|colou?r(ing)?s?|starch|powder|gum|juice|protein|syrup|sauce|solids|acid|blend|mix)[.,]?$/i.test(w[i])&&(un.length||out.length&&(!/ /.test(out.at(-1))||/^(artificial|natural) \S+$/i.test(out.at(-1))))){if(un.length)un.push(w[i]);else out.push(out.pop()+' '+w[i]);i++;continue}
    if(got){const f=un.length&&un.every(x=>/^(artificial|natural|organic|dried|modified|refined|bleached|hydrogenated|partially)$/i.test(x))?un.splice(0).join(' ')+' ':'';push();out.push(f+w.slice(i,i+got).join(' '));hits++;i+=got}else if(/^(and|or|and\/or|&|with|contains|of|the|to|for|as|a|from|made|in)$/i.test(w[i])&&hits)return null;else un.push(w[i++])}
  push();return hits>2&&lost<=w.length*.4?out:null}
// Headings and filler words on food labels that aren't ingredients.
const NOISE=/^((one or more of )?(the )?following( ingredients)?|each|(cookie |cake |pie |pizza |bread )?(filling|topping|toppings|crust|dough|sauce|coating|breading|batter|base|wrapper|cake|cookie|cone|wafer|bun|shell|spread|dressing|center|glaze|marinade|gravy|noodles?|tortilla|bread|dip|mix|seasoning blend|blend)|(cured|breaded|battered|coated|predusted|dusted|topped|filled|glazed|marinated|enriched|fortified|basted|colored|seasoned|battered and breaded|bacon cured|pork cured|beef cured|ham cured)( with| in)?( water)?|(breading |set |fried |cooked |par ?fried |pre ?fried |browned )+in vegetable oil|dehydrated|dried|organic|enriched|unbleached|unbromated|bleached|boneless|skinless|non gmo|gluten free|kosher|(to|for) (maintain|preserve|retain|protect|help|color|freshness|promote|prevent).*|contains .{0,12}(percent|or less).*|(contains )?(2|two|less than).{0,14}(or less|of).{0,24}|emulsifier|vegetable( source)?|vitamin|natural|artificial|ingredients not in.*|rainforest alliance certified|diluted with water.*|fair trade.*|trivial.*|dietarily insignificant.*|not a significant.*|percent daily.*|may also contain.*|(contains |containing )?up to a.*|a solution of water|solution|water and|rubbed with|minimum|granular|powder|solids|cooked|whole|white|including|vegan|dairy free|if seeded|ingredients may vary.*|sodium caseinate is not.*|phenylketonurics|(pre ?)?browned in.*|(fried|cooked|par ?fried) in .*(oil|fat).*|breading (is )?set in.*|cultured|nonfat|salad|organic ingredients?|processed with alkali|.*trivial amount.*)$/;
function flat(cat,s,marks){return parts(s).flatMap(p=>{
  p=p.replace(/^\s*(and\/or|and|or)\s+/i,'').replace(/\b(contains?|less than|containing)?\s*(less than\s*)?(<\s*)?\d+(\.\d+)?\s*%\s*(or less\s*)?(of)?\s*(each of|the following)?\s*:?/gi,' ').replace(/\b(may contain|contains one or more of( the following)?|less than of|contains or less of)\s*(\+\/-)?\s*:?/gi,' ').replace(/^[\w ]{3,30}ingredients?\s*:/i,'').trim();
  // No comma after the brackets: "FLOUR BLEND (CASHEW, FLAX) TAPIOCA STARCH ARROWROOT". Read the rest as its own list.
  if(cat==='Food'){const o=p.indexOf('('),e=o<0?-1:close(p,o);if(e>0&&/[,;]/.test(p.slice(o,e))&&p.slice(e+1).trim().split(/\s+/).length>3)return[...flat(cat,p.slice(0,e+1),marks),...flat(cat,p.slice(e+1),marks)]}
  const m=/^([^(]*)\(([\s\S]*)\)\s*([^()]*)$/.exec(p);
  if(m&&/[,;]/.test(m[2])){const head=(m[1]+' '+m[3]).trim();if(cat!=='Food'&&LC.find(cat,head))return flat(cat,head,marks);const inner=flat(cat,m[2],marks);return inner.length?inner:[head]}
  const org=marks&&marks.some(k=>p.includes(k));p=p.replace(/[*†‡§^°~"“”]+/g,' ').replace(/^[^A-Za-z0-9(]+|[^A-Za-z0-9)]+$/g,'').replace(/\s+/g,' ').trim();
  if(/^(made (of|from|with)|ingredients?|contains?|includ(es|ing))$/i.test(p)||(cat==='Food'&&NOISE.test(norm(p))))return[];
  if(cat==='Food'&&p.split(' ').length>4&&!LC.exact(cat,p)){const g=runon(p);if(g)return g}
  if(p.replace(/[^A-Za-z]/g,'').length<3||p.length>110)return[];return[org&&!/organic/i.test(p)?'Organic '+p:p]})}
const STOP=/\b(contains\s*:|contains\s+(milk|wheat|soy|eggs?|tree|peanuts?|fish|sesame|coconut)\b|allergen|allergy|may contain traces|manufactured|distributed|dist\.? by|made in|produced|packed (for|by)|directions|how to use|suggested use|warnings?\b|bottled (at|by|from|in)\b|please recycle|caution|keep out|net wt|nutrition facts|supplement facts|best (by|before)|store in|refrigerate|certified organic by|www\.|https?:|questions|\*+\s*(certified )?organic(ally grown)?( ingredients?)?\s*($|[.;])|©|recycle|do not mix|precautionary|first aid)/i;
const FIN=['water repellent','water resistant','waterproof','stain resistant','wrinkle free','wrinkle resistant','non iron','no iron','easy care','antimicrobial','anti odor','odor resistant','flame resistant','flame retardant','pfas free','pfc free'];
// What kind of product it is: [name, category, words on the package].
// A bar is a bar, whatever it's made of: cereal bars go with bars, not with boxes of cereal. Baking mixes, candy and frozen bars don't count.
const BARS=/\b(cereal|granola|muesli|breakfast|protein|snack|energy|nutrition|fiber|meal|oat|oats|oatmeal|multi-?grain|whole grain|grain|baked|nut|seed)( baked)? bars?\b(?! (mix|soap))/,NOTBAR=/chees(?!ecake)|cheddar|gouda|mozzarella|monterey|ice cream|frozen|baking mix|ready mix|sundae|soap|shampoo/,isBar=t=>BARS.test(t)&&!NOTBAR.test(t);
const TYPES=[
  ['snack bar','Food',{test:isBar,source:BARS.source}],
  ['hand sanitizer','Body care',/sanitizer/],['baby wipes','Body care',/wipes/],['nail polish remover','Cosmetics',/polish remover/],['body scrub','Body care',/(body|sugar|salt|face) scrub/],['bubble bath','Body care',/bubble bath|bath (salt|bomb|soak)/],['face serum','Body care',/(face|facial|vitamin c|retinol|hyaluronic|niacinamide|skin).*serum/],['toner','Body care',/\btoner\b/],['hand cream','Body care',/hand (cream|lotion|balm)/],['body oil','Body care',/body oil/],['cleansing oil','Body care',/cleansing (oil|balm)|micellar|makeup remover/],['petroleum jelly','Body care',/petroleum jelly|vaseline/],['deodorant','Body care',/deodorant|anti-?perspirant/],['shampoo','Body care',/shampoo/],['hair conditioner','Body care',/conditioner/],['body wash','Body care',/body wash|shower gel/],['hand soap','Body care',/hand (soap|wash)/],['bar soap','Body care',/bar soap|castile/],['toothpaste','Body care',/tooth ?paste/],['mouthwash','Body care',/mouth ?wash|mouth rinse/],['sunscreen','Body care',/sunscreen|\bspf\b/],['lip balm','Body care',/lip (balm|mask|butter)|chapstick/],['lipstick','Cosmetics',/lipstick|lip (gloss|stain|liner|oil)/],['face wash','Body care',/face wash|facial cleanser|cleanser/],['face cream','Body care',/face cream|moisturi[sz]er|night cream/],['body lotion','Body care',/lotion|body (cream|butter)/],['hair gel','Body care',/hair gel|pomade|styling/],['makeup','Cosmetics',/mascara|foundation|concealer|eye ?shadow|eye ?liner|blush|bronzer|highlighter|\bbrows?\b|eyebrow|setting (spray|powder)|primer|nail polish|makeup|\bpalette/],['perfume','Cosmetics',/perfume|cologne|eau de/],
  ['mac and cheese','Food',/\bmac(aroni)?( (&|and|n|'n'?) |'?n'? ?)cheese|shells (&|and) (cheese|white cheddar|real aged cheddar)/],['ice cream','Food',/ice cream|gelato|sorbet|frozen yogurt/],['chocolate milk','Food',/chocolate milk/],['popsicles','Food',/popsicle|ice pop|fruit bars?\b/],['protein powder','Food',/protein (powder|shake)/],['rice cakes','Food',/rice cakes?|corn cakes?|whole grain (free )?cakes?|free cakes/],['cookies','Food',/cookie|gingerbread|sweet thins|biscotti/],['cottage cheese','Food',/cottage cheese/],['cream cheese','Food',/cream cheese/],['sour cream','Food',/sour cream/],['whipped cream','Food',/whipped (cream|topping)/],['cheese puffs','Food',/cheese (puffs|balls|curls)|cheetos/],['pretzels','Food',/pretzel/],['chips','Food',/tortilla chips|potato chips|veggie (straws|chips)/],['crackers','Food',/cracker/],['peanut butter cups','Food',/butter cups/],['nut and seed butter','Food',/(sunflower|cashew|hazelnut|seed) butter|tahini/],['sparkling water','Food',/sparkling water|seltzer|la ?croix/],['lemonade','Food',/lemonade/],['water','Food',/(^|\b(spring|purified|drinking|distilled|mineral|artesian|alkaline|bottled|smart|vitamin|electrolyte|enhanced|natural) ?)water\b/],['kombucha','Food',/kombucha/],['coconut water','Food',/coconut water/],['eggs','Food',/\beggs\b/],['jerky','Food',/jerky|meat sticks?/],['trail mix','Food',/trail mix/],['hummus','Food',/hummus/],['applesauce','Food',/apple ?sauce/],['oatmeal','Food',/oatmeal|rolled oats|old fashioned oats|\boats\b/],['pancake mix','Food',/pancake/],['waffles','Food',/waffle/],['chicken nuggets','Food',/nuggets|breaded chicken/],['bacon','Food',/bacon/],['maple syrup','Food',/maple syrup/],['barbecue sauce','Food',/(barbecue|bbq) sauce/],['soy sauce','Food',/soy sauce|tamari|aminos/],['frozen pizza','Food',/pizza/],['veggie burger','Food',/(veggie|plant.based) (burger|patt)/],['muffins','Food',/muffin/],['donuts','Food',/do(ugh)?nut/],['tofu','Food',/tofu/],['canned tuna','Food',/tuna/],['olive oil','Food',/olive oil/],['dried fruit','Food',/dried (mango|fruit|cranberr|apricot|apple|banana|cherr|pineapple)|raisins/],['mints','Food',/\bmints\b|breath mint|altoids|tic ?tac|\bpeppermints\b/],['gum','Food',/(chewing|bubble) ?gum|\bgum\b(?! (arabic|drops))/],
  ['peanut butter','Food',/(peanut|almond|nut) butter/],['cereal','Food',/cereal/],['granola','Food',/granola/],['snack bar','Food',/(granola|protein|snack|energy) bar/],['bread','Food',/bread|bagel|buns?\b/],['tortillas','Food',/tortilla/],['crackers','Food',/cracker/],['chips','Food',/chips|crisps/],['popcorn','Food',/popcorn/],['cookies','Food',/cookie|biscuit/],['chocolate','Food',/chocolate/],['fruit snacks','Food',/fruit (snack|gumm|chew|leather)|superfruit/],['candy','Food',/candy|gumm(y|ies)|jelly beans/],['ice cream','Food',/ice cream/],['yogurt','Food',/yogh?urt/],['plant milk','Food',/(oat|almond|soy|coconut) ?milk/],['milk','Food',/\bmilk\b/],['cheese','Food',/cheese/],['butter','Food',/\bbutter\b/],['pasta sauce','Food',/(pasta|marinara|tomato) sauce|marinara/],['pasta','Food',/pasta|spaghetti|macaroni/],['soup','Food',/soup|broth/],['juice','Food',/juice/],['energy drink','Food',/energy drink/],['soda','Food',/\bsoda\b|\bcola\b|ginger ale|root beer/],['sports drink','Food',/sports drink|electrolyte|gatorade/],['coffee','Food',/coffee/],['tea','Food',/\btea\b/],['salad dressing','Food',/dressing/],['ketchup','Food',/ketchup/],['mayonnaise','Food',/mayo/],['salsa','Food',/salsa/],['jam','Food',/\bjam\b|jelly|preserves/],['hot dogs','Food',/hot dog|sausage|frank/],['nuts','Food',/\bnuts\b|cashews|pistachio|almonds|walnuts|pecans|peanuts/],['rice','Food',/\brice\b/],['beans','Food',/\bbeans\b|chickpeas|lentils/],['honey','Food',/\bhoney\b/]];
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
  let t=String(text).replace(/\r/g,'').replace(/[‐‑–—]/g,'-').replace(/-\n\s*/g,'-');if(ocr)t=t.replace(/\bcal\w{0,5}\s?ch[l1i]or[l1i]de\b/gi,'calcium chloride');const flatT=t.replace(/\s+/g,' ');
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
  f.serv=g(/serving size[^(]{0,40}\(\s*(\d+(?:\.\d+)?)\s*g\b/i)??g(/serving size\s*(\d+(?:\.\d+)?)\s*g\b/i);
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
  // Cheap cameras and dark rooms leave grain. Measure it on the smooth parts of the photo, and soften only as much as needed.
  if(o.calm){const e=[];for(let i=cw*3+3;i<g.length-cw*3-3;i+=Math.max(7,Math.round(g.length/20011)))e.push(Math.abs(4*g[i]-g[i-1]-g[i+1]-g[i-cw]-g[i+cw]));e.sort((a,b)=>a-b);const n=e[Math.floor(e.length*.3)]||0,loops=n>14?2:n>6?1:0;
    for(let k=0;k<loops;k++){const b=new Float32Array(g);for(let y=1;y<ch-1;y++)for(let q=1,i=y*cw+1;q<cw-1;q++,i++)g[i]=(b[i]*4+(b[i-1]+b[i+1]+b[i-cw]+b[i+cw])*2+b[i-cw-1]+b[i-cw+1]+b[i+cw-1]+b[i+cw+1])/16}}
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
  const w=await engine(),url=URL.createObjectURL(blob),t0=performance.now();let reads=[];
  try{const im=new Image();im.src=url;await im.decode();let i=0;
    const good=r=>(r.k>=8&&r.k>=r.list.length*.92)||r.v>=5,many=()=>Math.max(0,...reads.map(r=>r.k));
    for(const[inv,turn,o,m]of[[0,0,{gain:2.5,wide:1.6},'6'],[0,0,{gain:3,r:20,size:1600,wide:1.6,calm:1},'6'],[0,0,{gain:6,r:70},'6'],[0,0,{gain:3,r:20,wide:1.6},'4'],[0,0,{gain:2.5,wide:1.35,calm:1},'6'],[1,0,{gain:6,r:70},'6'],[1,0,{gain:2.5,wide:1.35},'6'],[0,1,{gain:4},'3'],[0,-1,{gain:4},'3']]){
      i++;if((inv||turn)&&many()>=6)break;const spent=performance.now()-t0;if(spent>40000||(spent>20000&&many()>=3))break; // Don't keep anyone waiting for a slightly better read.
eng.on=m=>m.status==='recognizing text'&&tell?.(i,Math.round(m.progress*100));
      await w.setParameters({tessedit_pageseg_mode:m});const{data}=await w.recognize(even(im,inv,turn,o)),r=parse(data.text,cat,true),k=r.list.filter(x=>LC.find(r.category,x)).length,v=Object.values(r.facts).filter(v=>v!=null).length;
      reads.push({...r,text:data.text,k,v,n:k*2-(r.list.length-k)*.5+v*2});if(good(reads.at(-1)))break}
  }finally{URL.revokeObjectURL(url)}
  const top=reads.reduce((a,b)=>b.n>a.n?b:a);if(top.k<3)return top.text;
  const same=reads.filter(r=>r.category===top.category&&r.k>=3);
  return'Ingredients: '+merge(same,top.category).map(x=>x.replace(/[,;:]/g,' ')).join(', ')+'. Contains: '+top.text.replace(/ingredients?/ig,' ');
}
// ---------- whole photo, no cropping ----------
// Finds the ingredients and the nutrition label in a full photo, then zooms in on each.
// Labels on jars and cans bend. Words next to each other on a line show how much, so the photo can be straightened first.
function bend(ws){
  const p=[];for(const a of ws){let b=null;for(const w of ws)if(w!==a&&w.x0>a.x1-a.h*.3&&w.x0-a.x1<a.h*2.2&&Math.abs(w.h-a.h)<a.h*.45&&Math.abs((w.y0+w.y1-a.y0-a.y1)/2)<a.h*.8&&(!b||w.x0<b.x0))b=w;
    if(b)p.push({x:(a.x0+a.x1+b.x0+b.x1)/4,s:((b.y0+b.y1)-(a.y0+a.y1))/((b.x0+b.x1)-(a.x0+a.x1))})}
  if(p.length<8)return null;p.sort((a,b)=>a.x-b.x);const mid=l=>{const v=l.map(q=>q.s).sort((a,b)=>a-b);return v[v.length>>1]},n=p.length,k=Math.max(3,Math.floor(n/3)),A=p.slice(0,k),C=p.slice(n-k),xa=A.reduce((t,q)=>t+q.x,0)/k,xc=C.reduce((t,q)=>t+q.x,0)/k,sa=mid(A),sc=mid(C),all=mid(p);
  // Slope at x, as a straight line between the left third and the right third.
  const g=xc-xa>40?Math.max(-.0006,Math.min(.0006,(sc-sa)/(xc-xa))):0,x0=(xa+xc)/2,at=g?(sa+sc)/2:all;
  if(Math.abs(at)<.02&&Math.abs(sa)<.035&&Math.abs(sc)<.035)return null;
  const lo=p[0].x,hi=p[n-1].x;return x=>{const q=Math.max(lo,Math.min(hi,x)),in_=v=>at*(v-x0)+g*(v-x0)**2/2,end=at+g*(q-x0);return in_(q)+(x-q)*end}}
function straighten(im,f){const W=im.naturalWidth||im.width,H=im.naturalHeight||im.height,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);for(let i=0;i<W;i+=2)x.drawImage(im,i,0,2,H,i,-f(i+1),2,H);return c}
const cut=(im,x,y,w,h)=>{const W=im.naturalWidth||im.width,H=im.naturalHeight||im.height;x=Math.max(0,x);y=Math.max(0,y);w=Math.min(W-x,w);h=Math.min(H-y,h);const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));c.getContext('2d').drawImage(im,x,y,w,h,0,0,c.width,c.height);return new Promise(r=>c.toBlob(r,'image/jpeg',.93))};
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
  try{let im=new Image();im.src=url;await im.decode();const W=im.naturalWidth,H=im.naturalHeight;let best={ws:[],text:''},sp=null,flatd=false;
    await w.setParameters({tessedit_pageseg_mode:'11'});
    for(let inv=0;inv<2;inv++){eng.on=m=>m.status==='recognizing text'&&tell?.('Finding the label',Math.round(m.progress*100));const{data}=await w.recognize(even(im,inv,0,{gain:3,r:40,size:2400,calm:1})),k=Math.min(3,2400/Math.max(W,H));
      const ws=(data.words||[]).filter(x=>x.confidence>45&&/[A-Za-z]{3}/.test(x.text)).map(x=>({t:x.text,x0:x.bbox.x0/k,y0:x.bbox.y0/k,x1:x.bbox.x1/k,y1:x.bbox.y1/k,h:(x.bbox.y1-x.bbox.y0)/k})),s=spots(ws,W,H);
      if(!sp||(s.ing.length&&!sp.ing.length)||ws.length>best.ws.length*1.5){best={ws,text:data.text};sp=s}
      // Bent label? Straighten it and look again, once.
      if(!flatd){const f=bend(ws);if(f){flatd=true;im=straighten(im,f);best={ws:[],text:best.text};sp=null;inv--;continue}}
      if(sp.ing.length)break}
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
  let eight='';
  // Live's own reader first: it handles blur, shade, grain and curved jars.
  if(!globalThis.barsFrom)await tag('bars.js');
  {const u=URL.createObjectURL(blob);try{const im=new Image();im.src=u;await im.decode();const W=im.naturalWidth,H=im.naturalHeight;let part=false;const near=new Map(),big=Math.max(W,H),sizes=[...new Set([2000,1400,2600].map(m=>Math.min(m,big)))];for(const f of[.8,.62])if(sizes.length<3)sizes.push(big*f);
    // Look at two sizes and only trust a number both agree on, with at least one of them sure. One look can get the first few digits wrong.
    for(const m of sizes){const k=Math.min(1,m/Math.max(W,H)),c=document.createElement('canvas');c.width=Math.round(W*k);c.height=Math.round(H*k);c.getContext('2d',{willReadFrequently:true}).drawImage(im,0,0,c.width,c.height);const r=barsFrom(c,{ms:900,spots:7}),t=r.code||r.guess;if(t&&ok(t)){if(near.has(t)&&(r.code||near.get(t)))return ok(t);near.set(t,!!r.code||near.get(t))}part||=r.maybe;await new Promise(r=>setTimeout(r))}if(part)eight=null}catch{}finally{URL.revokeObjectURL(u)}}
  if(!window.ZXing)await tag('zxing.js');const Z=ZXing,F=Z.BarcodeFormat,hint=new Map([[Z.DecodeHintType.TRY_HARDER,true],[Z.DecodeHintType.POSSIBLE_FORMATS,[F.EAN_13,F.UPC_A,F.EAN_8]]]),url=URL.createObjectURL(blob);
  try{const im=new Image();im.src=url;await im.decode();const W=im.naturalWidth,H=im.naturalHeight,s=720/Math.max(W,H),w=Math.round(W*s),h=Math.round(H*s),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,w,h);const p=x.getImageData(0,0,w,h).data,g=(a,b)=>p[(b*w+a)*4+1],n=24,spots=[];
    for(let by=0;by+n*2<=h;by+=n)for(let bx=0;bx+n*2<=w;bx+=n){let u=0,v=0;for(let b=by;b<by+n*2-1;b+=2)for(let a=bx;a<bx+n*2-1;a++){u+=Math.abs(g(a+1,b)-g(a,b));v+=Math.abs(g(a,b+1)-g(a,b))}spots.push({x:bx+n,y:by+n,v:Math.abs(u-v),t:v>u})}
    spots.sort((a,b)=>b.v-a.v);const pick=[];for(const q of spots){if(pick.every(o=>Math.hypot(o.x-q.x,o.y-q.y)>70))pick.push(q);if(pick.length>=6)break}
    const c2=document.createElement('canvas'),y=c2.getContext('2d',{willReadFrequently:true});c2.width=c2.height=900;
    const t0=performance.now();for(const q of pick)for(const size of[.26,.42,.16])for(const a of[0,14,-14,28,-28,7,-7]){if(performance.now()-t0>6000)return'';const d=Math.max(W,H)*size,k=900/d;y.setTransform(1,0,0,1,0,0);y.fillStyle='#fff';y.fillRect(0,0,900,900);y.translate(450,450);y.rotate((a+(q.t?90:0))*Math.PI/180);y.scale(k,k);y.drawImage(im,-q.x/s,-q.y/s);
      try{const t=ok(new Z.MultiFormatReader().decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(c2))),hint).getText());
        // Stripes and folds can pass for a short 8-number code, so those have to read the same twice.
        if(t&&(t.length>8||t===eight))return t;if(t&&eight!==null)eight=t}catch{}await new Promise(r=>setTimeout(r))}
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
const FIELDS='code,product_name,product_name_en,brands,lang,ingredients_text,ingredients_text_en,nutriments,serving_quantity,serving_quantity_unit,labels_tags,categories_tags,countries_tags,image_front_small_url';
async function get(url){const a=new AbortController(),t=setTimeout(()=>a.abort(),15000);try{const r=await fetch(url,{signal:a.signal});if(r.status===404)return null;if(r.status===403||r.status===401)throw{code:'key'};if(r.status===429||r.status===503)throw{code:'slow'};if(!r.ok)throw{code:'down'};return await r.json()}catch(e){throw e?.code&&typeof e.code==='string'?e:{code:navigator.onLine===false?'offline':'down'}}finally{clearTimeout(t)}}
function facts(p){
  const n=p.nutriments||{},q=+p.serving_quantity||0,v=(k,m=1)=>{let x=n[k+'_serving'];if(x==null||x==='')x=q&&n[k+'_100g']!=null?n[k+'_100g']*q/100:null;return x==null||!isFinite(x)?null:Math.round(x*m*10)/10};
  const f={sugar:v('added-sugars'),total:v('sugars'),sodium:v('sodium',1e3),satfat:v('saturated-fat'),fat:v('fat'),trans:v('trans-fat'),chol:v('cholesterol',1e3),protein:v('proteins'),carbs:v('carbohydrates'),calories:v('energy-kcal'),fiber:v('fiber'),iron:v('iron',1e3),calcium:v('calcium',1e3),potassium:v('potassium',1e3),magnesium:v('magnesium',1e3),zinc:v('zinc',1e3),vitd:v('vitamin-d',1e6),vitc:v('vitamin-c',1e3),b12:v('vitamin-b12',1e6),folate:v('vitamin-b9',1e6)??v('folates',1e6)};
  if(f.sugar==null&&v('sugars')===0)f.sugar=0;
  if(q&&/^g/i.test(p.serving_quantity_unit||''))f.serv=q; // grams only, so drinks don't count as a small serving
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
  const r=en?parse('Ingredients: '+en.replace(/_/g,''),category):{list:db==='food'?plainWater(name+' '+(cats.some(c=>/^en:(spring|mineral|natural-mineral|purified|drinking|artesian)-waters$/.test(c))&&!cats.some(c=>/flavou?red/.test(c))?'spring water':'')):[]};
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
  if(/^g/i.test(p.servingSizeUnit))f.serv=Math.round(q*10)/10;else f.ml=Math.round(q);if(f.calories!=null)f.calories=Math.round(f.calories);
  if(f.sugar==null&&f.total===0)f.sugar=0;for(const[k,[,,dv]]of Object.entries(LC.NUT))if(f[k]>dv*30)f[k]=null;return f;
}
// USDA names repeat themselves: "Trader Joe's, Acacia Honey" or "Strawberry Greek Yogurt, Strawberry". Say it once.
function tidyName(brand,d){const w=s=>norm(s).split(' ').filter(Boolean),bw=w(brand).join('');let t=d.split(/\s*,\s+/).filter(Boolean);
  if(t.length>1&&bw&&w(t[0]).join('')===bw)t=[t[0]+' '+t[1],...t.slice(2)];
  while(t.length>1){const last=w(t.at(-1)),rest=new Set(w(t.slice(0,-1).join(' ')));if(last.every(x=>rest.has(x)))t.pop();else break}
  const n=t.join(', '),k=w(n).join('');return brand&&!k.includes(bw)&&!k.includes(bw.replace(/s$/,''))?brand+' '+n:n}
const NOBRAND=/^(n\/?a|none|unbranded|not a branded item|no brand)\b[\s,]*/i;
// A bottle of plain water often has no ingredients list, because water is the only thing in it. Anything flavored doesn't count.
const plainWater=n=>{const t=norm(n);return/\b(spring|purified|drinking|distilled|mineral|artesian|alkaline) water\b/.test(t)&&!/flavor|essence|infused|lemon|lime|berr|orange|cherry|peach|mango|melon|grape|cucumber|mint|vitamin|enhanced|enhancer|coconut|tea|juice|sweet|zero|energy|protein|caffeine/.test(t)?[/(spring|purified|distilled|mineral|artesian) water/.exec(t)?.[0].replace(/^./,m=>m.toUpperCase())||'Water']:[]};
// The USDA files every product under a store section. "Honey ham" is a cold cut, not honey, so the name only counts when it fits the section.
// section: the kinds that belong there. The first is the usual one, "" means Live has no picks for the usual one.
const SECTION=Object.fromEntries(Object.entries({
  'Candy':'candy,chocolate,fruit snacks,peanut butter cups,gum,mints','Popcorn, Peanuts, Seeds & Related Snacks':'nuts,popcorn,trail mix,pretzels,dried fruit','Cheese':'cheese,cottage cheese,cream cheese','Cookies & Biscuits':'cookies,crackers,rice cakes','Biscuits/Cookies':'cookies,crackers,rice cakes','Ice Cream & Frozen Yogurt':'ice cream,popsicles','Other Frozen Desserts':'popsicles,ice cream','Chips, Pretzels & Snacks':'chips,pretzels,cheese puffs,popcorn,rice cakes','Snacks':'chips,pretzels,cheese puffs,popcorn,fruit snacks,crackers','Other Snacks':',jerky,chips,cheese puffs,rice cakes,pretzels','Chocolate':'chocolate,candy,peanut butter cups',
  'Breads & Buns':'bread,tortillas,muffins','Pickles, Olives, Peppers & Relishes':'','Cakes, Cupcakes, Snack Cakes':',donuts,muffins,cookies','Fruit & Vegetable Juice, Nectars & Fruit Drinks':'juice,lemonade,coconut water,tea,sports drink','Seasoning Mixes, Salts, Marinades & Tenderizers':'','Snack, Energy & Granola Bars':'snack bar','Cereal':'cereal,oatmeal,granola','Processed Cereal Products':'cereal,oatmeal,granola,snack bar','Soda':'soda,lemonade,energy drink,sparkling water,sports drink,kombucha,tea','Dips & Salsa':'salsa,hummus,sour cream','Ketchup, Mustard, BBQ & Cheese Sauce':',ketchup,barbecue sauce,mayonnaise','Yogurt':'yogurt','Pasta by Shape & Type':'pasta','Wholesome Snacks':',dried fruit,applesauce,chips,fruit snacks,nuts,popsicles','Pre-Packaged Fruit & Vegetables':',beans,dried fruit','Salad Dressing & Mayonnaise':'salad dressing,mayonnaise',
  'Water':'water,sparkling water,sports drink,lemonade,coconut water,energy drink,tea','Frozen Dinners & Entrees':',mac and cheese','Other Drinks':',coffee,kombucha,juice,lemonade,tea,plant milk,soda,energy drink,sports drink,coconut water','Sausages, Hotdogs & Brats':',hot dogs,bacon','Pepperoni, Salami & Cold Cuts':'','Milk':'milk,chocolate milk,plant milk,yogurt','Frozen Appetizers & Hors D\'oeuvres':',chicken nuggets','Vegetable & Cooking Oils':',olive oil','Canned Vegetables':',beans','Powdered Drinks':',tea,lemonade,sports drink,coffee,protein powder','Baking Decorations & Dessert Toppings':',whipped cream','Crackers & Biscotti':'crackers,cookies,rice cakes','Frozen Vegetables':'','Frozen Fish & Seafood':'','Oriental, Mexican & Ethnic Sauces':',soy sauce,salsa','Prepared Pasta & Pizza Sauces':'pasta sauce','Other Deli':',hummus,frozen pizza','Pizza':'frozen pizza','Cake, Cookie & Cupcake Mixes':',cookies,pancake mix,muffins','Jam, Jelly & Fruit Spreads':'jam','Canned Fruit':',applesauce','Canned & Bottled Beans':'beans','Other Soups':'soup','Canned Soup':'soup','Tomatoes':',pasta sauce',
  'Croissants, Sweet Rolls, Muffins & Other Pastries':',muffins,donuts,cookies','Nut & Seed Butters':'nut and seed butter,peanut butter','Other Meats':',tofu,veggie burger,jerky,bacon,hot dogs','Herbs & Spices':'','Iced & Bottle Tea':'tea,lemonade,kombucha','Frozen Fruit & Fruit Juice Concentrates':',juice,lemonade','Other Cooking Sauces':',pasta sauce,barbecue sauce,soy sauce','Energy, Protein & Muscle Recovery Drinks':',protein powder,energy drink,sports drink','Syrups & Molasses':',maple syrup','Rice':'rice,rice cakes','Butter & Spread':'butter','Vegetable and Lentil Mixes':',beans','Granulated, Brown & Powdered Sugar':'','Chewing Gum & Mints':'gum,mints','Mexican Dinner Mixes':',tortillas','Bacon, Sausages & Ribs':'bacon,hot dogs','Pasta Dinners':',mac and cheese,pasta','Cream':',sour cream,whipped cream','Tea Bags':'tea','Milk Additives':',coffee','Entrees, Sides & Small Meals':'','Honey':'honey','Plant Based Milk':'plant milk','Crusts & Dough':',frozen pizza,cookies','Flours & Corn Meal':'','Deli Salads':'','Fish & Seafood':'','Canned Seafood':',canned tuna','Cooked & Prepared':'','Puddings & Custards':'','Meat/Poultry/Other Animals - Prepared/Processed':',chicken nuggets,bacon,jerky,hot dogs','Frozen Patties and Burgers':',veggie burger,chicken nuggets','Chili & Stew':'','Other Grains & Seeds':'','Prepared Subs & Sandwiches':'','Frozen Bread & Dough':',bread,cookies,muffins','Non Alcoholic Beverages - Ready to Drink':',juice,soda,sparkling water,lemonade,energy drink,plant milk,tea,coffee','Bread & Muffin Mixes':',muffins,pancake mix','Frozen Breakfast Sandwiches, Biscuits & Meals':'','All Noodles':',soup,pasta','French Fries, Potatoes & Onion Rings':'','Canned Tuna':'canned tuna','Sport Drinks':'sports drink','Flavored Snack Crackers':'crackers,rice cakes','Canned Condensed Soup':'soup','Prepared Soups':'soup','Plant Based Water':'coconut water','Frozen Sausages, Hotdogs & Brats':'hot dogs','Frozen Bacon, Sausages & Ribs':'bacon,hot dogs','Frozen Pancakes, Waffles, French Toast & Crepes':'waffles,pancake mix','Cheese/Cheese Substitutes':'cheese,cream cheese,cottage cheese','Confectionery Products':'candy,chocolate,gum,mints','Nuts/Seeds - Prepared/Processed':'nuts,trail mix','Popcorn (Shelf Stable)':'popcorn','Cereal/Muesli Bars':'snack bar','Yogurt/Yogurt Substitutes':'yogurt','Bread':'bread','Milk/Milk Substitutes':'milk,chocolate milk,plant milk','Pizza Mixes & Other Dry Dinners':',mac and cheese,frozen pizza,pasta','Lunch Snacks & Combinations':'','Prepared Wraps and Burittos':'','Breakfast Sandwiches, Biscuits & Meals':'','Poultry, Chicken & Turkey':',chicken nuggets,hot dogs','Canned Meat':'','Flavored Rice Dishes':'rice','Coffee':'coffee','Eggs & Egg Substitutes':'eggs','Pancakes, Waffles, French Toast & Crepes':'waffles,pancake mix'}).map(([k,v])=>[k,v.split(',')]));
// Words that are often just a flavor: "honey ham", "butter crackers". They only count as the very last word.
const FLAVOR=/^(honey|cheese|bacon|butter|milk|juice|chocolate|beans|rice|eggs|bread|jam|tea|coffee|nuts|candy|olive oil|pasta|salsa)$/;
function kindOf(d,sec,brand){const s=SECTION[sec],t=d.toLowerCase(),fits=t=>s&&TYPES.find(([n,c,r])=>c==='Food'&&s.includes(n)&&r.test(t))?.[0];
  const w=t.split(',')[0].trim().split(/\s+/),end=TYPES.find(([n,c,r])=>c==='Food'&&(n==='mac and cheese'?r.test(t):r.test(w.slice(FLAVOR.test(n)?-1:-2).join(' '))))?.[0];
  if(end==='mac and cheese')return end;if(isBar(t)&&!/^(candy|chocolate|ice cream|other frozen|cake, cookie|baking|breakfast sand|frozen|confection)/i.test(sec))return'snack bar';return fits(t)||fits(brand.toLowerCase()+' '+t)||end||(s?s[0]:type(sec,'Food'))}
function uproduct(p){
  const brand=title(p.brandName||p.brandOwner).replace(NOBRAND,'').replace(/,? (Inc|Llc|Co|Corp|Company|Ltd)\b\.?.*$/i,''),d=title(p.description),name=tidyName(brand,d);
  const r=p.ingredients?parse('Ingredients: '+p.ingredients,'Food'):{list:plainWater(d)},supp=/supplement|vitamin/i.test(p.foodCategory||p.brandedFoodCategory||'')&&!/protein/i.test(d);
  return{name,category:supp?'Supplements':'Food',list:r.list,facts:ufacts(p),seal:false,certs:[],barcode:String(p.gtinUpc||''),cats:[],db:'',type:kindOf(d,p.foodCategory||'',brand),img:'',foreign:false,sources:p.fdcId?[{title:'USDA FoodData Central',url:'https://fdc.nal.usda.gov/food-details/'+encodeURIComponent(p.fdcId)+'/nutrients'}]:[]};
}
// ---------- the USDA list that ships with Live ----------
// usda-1.bin and up hold hundreds of small zipped pieces. The index says which piece has what, so a scan only loads one piece (about 25 KB).
let uidx;const uindex=()=>uidx||=get(here('usda-index.json')).then(j=>{if(!j?.v)throw{code:'down'};return j}).catch(e=>{uidx=null;throw e});
const pieces=new Map();
function piece(o,at,len){ // o: which file, at: where it starts, len: how long
  const id=o+':'+at;if(pieces.has(id))return pieces.get(id);
  const p=(async()=>{const a=new AbortController(),t=setTimeout(()=>a.abort(),15000);try{const r=await fetch(here(`usda-${o}.bin`),{headers:{Range:`bytes=${at}-${at+len-1}`},signal:a.signal});if(r.status!==206){a.abort();throw{code:'down'}}
    return await new Response(new Blob([await r.arrayBuffer()]).stream().pipeThrough(new DecompressionStream('gzip'))).text()}catch(e){throw e?.code&&typeof e.code==='string'?e:{code:navigator.onLine===false?'offline':'down'}}finally{clearTimeout(t)}})();
  pieces.set(id,p);p.catch(()=>pieces.delete(id));if(pieces.size>160)pieces.delete(pieces.keys().next().value);return p}
// Last piece whose first entry comes at or before what we want.
const seek=(l,ok)=>{let a=0,b=l.length-1,r=-1;while(a<=b){const m=(a+b)>>1;if(ok(l[m])){r=m;a=m+1}else b=m-1}return r};
// One line of the list, turned back into what the USDA would have sent.
function uline(l,j){const[g,id,brand,d,cat,ing,q,u,day,nut]=l.split('\t'),n=nut.split(',');
  const p=uproduct({gtinUpc:g.padStart(12,'0'),fdcId:id,brandName:brand,description:d,foodCategory:j.cats[+cat],ingredients:ing,servingSize:+q||0,servingSizeUnit:u,foodNutrients:j.nums.map((k,i)=>({nutrientNumber:k,value:n[i]===''||n[i]==null?null:+n[i]}))});
  if(p.sources[0])p.sources[0].title+=`, label from ${day}`;return p}
async function ufile(code){const b=bare(code);if(b.length<6||b.length>13)return null;const j=await uindex(),k=+b,i=seek(j.bar,x=>x[3]<=k);if(i<0)return null;const t=await piece(...j.bar[i]),m=t.split('\n').find(l=>l.startsWith(b+'\t'));return m?uline(m,j):null}
// Words people type, matched to names. Comes back in order: products kept most up to date first.
const stem=w=>w.length>3?w.replace(/ies$/,'y').replace(/([^s])s$/,'$1'):w,uwords=s=>[...new Set(norm(s).split(' ').map(stem).filter(w=>w.length>1))];
// ---------- names while you type ----------
let brandl;const brands=j=>brandl||=(j.brand?piece(...j.brand).then(t=>t.split('\n').map(l=>{const[n,c]=l.split('\t');return{n,c:+c,k:norm(n)}})):Promise.resolve([])).catch(e=>{brandl=null;throw e});
// Brands first, then products. The last word can be half typed.
async function hint(q,alive=()=>true){
  const t=norm(q);if(t.length<2)return{brands:[],items:[]};const j=await uindex(),[B,V]=await Promise.all([brands(j),words(j)]),flat=t.replace(/ s\b/g,'s').replace(/ /g,''),fk=b=>b.f??=b.k.replace(/ /g,'');
  let b=B.filter(x=>fk(x).startsWith(flat)),rest=b.length<3&&t.length>2?B.filter(x=>x.k.includes(' '+t)):[];b=[...b,...rest].slice(0,3);
  if(/^(coke|coca ?cola)$/.test(t))b=[...B.filter(x=>fk(x)==='cocacola'),...b.filter(x=>fk(x)!=='cocacola')].slice(0,3);
  const out={brands:b.map(x=>({name:x.n,count:x.c})),items:[]};if(!alive()||t.length<3)return out;
  let ws=t.split(' ').filter(w=>w.length>1);const last=ws.pop();if(!last)return out;ws=ws.filter(w=>!SMALL.has(w));
  const pre=[...V].filter(([v])=>v.startsWith(stem(last))||v.startsWith(last)).sort((a,b)=>b[1]-a[1]).slice(0,8).map(x=>x[0]),sets=await Promise.all([...ws.map(w=>ids(j,w)),Promise.all((pre.length?pre:[last]).map(v=>ids(j,v))).then(l=>new Set(l.flatMap(s=>[...s])))]);if(!alive())return out;
  const top=meet(sets).sort((a,b)=>a-b).slice(0,14);
  // Nothing spelled that way: the closest brand name, or else the closest products.
  if(!top.length&&!b.length&&flat.length>4){const max=flat.length>9?3:flat.length>6?2:1,d=x=>{const k=fk(x);let m=9;for(const n of[-1,0,1])m=Math.min(m,lev(k.slice(0,flat.length+n),flat,max));return m};
    const c=B.filter(x=>x.k[0]===t[0]&&Math.abs(fk(x).length-flat.length)<4).map(x=>[d(x),x]).filter(x=>x[0]<=max).sort((a,b)=>a[0]-b[0]||b[1].c-a[1].c).slice(0,2);
    if(c.length){out.brands=c.filter(x=>x[0]===c[0][0]).map(x=>({name:x[1].n,count:x[1].c}));return out}
    const l=await ufind(q);out.items=l.slice(0,5);return out}
  const names=new Map();await Promise.all([...new Set(top.map(i=>Math.floor(i/j.per)))].map(async k=>names.set(k,(await piece(...j.name[k])).split('\n'))));const seen=new Set();
  out.items=top.map((i,o)=>{const l=names.get(Math.floor(i/j.per))?.[i%j.per];if(!l)return null;const p=lazy(l),k=norm(p.name);if(seen.has(k))return null;seen.add(k);return{p,x:(k.replace(/ /g,'').startsWith(flat)?0:20)+o}}).filter(Boolean).sort((a,b)=>a.x-b.x);
  // When it's a brand, stick to that brand.
  const own=out.items.filter(x=>x.x<20);if(b.length&&own.length)out.items=own;else if(b.some(x=>fk(x)===flat))out.items=[];out.items=out.items.slice(0,6).map(x=>x.p);return out}
// A line from the name list, before the full label is looked up.
const lazy=l=>{const[g,nm,c,ty]=l.split('\t');return{name:nm.replace(NOBRAND,''),barcode:g.padStart(12,'0'),list:Array(+c).fill(''),lazy:true,category:'Food',img:'',type:ty||'',us:2,sources:[]}};
// What people call things, and small words that don't matter.
const NICK={coke:'coca cola',oj:'orange juice',pb:'peanut butter',pbj:'peanut butter jelly',evoo:'extra virgin olive oil',acv:'apple cider vinegar',mtn:'mountain',bbq:'barbecue'},SMALL=new Set(['and','the','of','with','for','in','by','a']);
let vocab;const words=j=>vocab||=(j.vocab?piece(...j.vocab).then(t=>new Map(t.split('\n').map(l=>{const i=l.lastIndexOf(' ');return[l.slice(0,i),+l.slice(i+1)]}))):Promise.resolve(new Map())).catch(e=>{vocab=null;throw e});
// Every product id that has this word. "annies" also tries "annie", since the box says Annie's.
async function ids(j,w){const un=l=>{let s=0;return l.split('\t')[1].split(',').map(d=>s+=parseInt(d,36))},out=new Set();
  for(const v of new Set([stem(w),w,w.replace(/s$/,'')])){if(v.length<2)continue;const i=seek(j.word,x=>x[3]<=v);if(i<0)continue;const h=(await piece(...j.word[i])).split('\n').find(l=>l.startsWith(v+'\t'));if(h)for(const x of un(h))out.add(x)}
  return out}
async function starts(j,w){const i=seek(j.word,x=>x[3]<=w);if(i<0||w.length<4)return new Set();const o=new Set();for(const l of (await piece(...j.word[i])).split('\n').filter(l=>l.startsWith(w)).slice(0,40)){let s=0;for(const d of l.split('\t')[1].split(','))o.add(s+=parseInt(d,36))}return o}
// Closest real words to a misspelled one: "cherios" to "cheerio".
function near(V,w,k){const n=stem(w),max=w.length>=7?2:w.length>=4?1:0;if(!max)return[];const o=[];for(const[v,c]of V){if(Math.abs(v.length-n.length)>max||v[0]!==n[0]||/\d/.test(v))continue;const d=lev(n,v,max);if(d<=max)o.push([v,d,c])}
  o.sort((a,b)=>a[1]-b[1]||b[2]-a[2]);return(k>3?o:o.filter(x=>x[1]===o[0]?.[1])).slice(0,k).map(x=>x[0])}
const meet=l=>{l=[...l].sort((a,b)=>a.size-b.size);return[...(l[0]||[])].filter(x=>l.every(s=>s.has(x)))};
// Finds everything that matches, best kept products first. The list comes back 60 at a time: call .next() for more.
async function ufind(q){
  const j=await uindex();const t=norm(q).replace(/\b([a-z]) and ([a-z]{1,2})\b/g,'$1&$2');
  let ws=[...new Set(t.split(' ').filter(w=>w.length>1))];if(ws.some(w=>!SMALL.has(w)))ws=ws.filter(w=>!SMALL.has(w));const none=Object.assign([],{next:null});if(!ws.length)return none;
  const sets=await Promise.all(ws.map(async w=>{const o=await ids(j,w);if(NICK[w])for(const x of meet(await Promise.all(NICK[w].split(' ').map(v=>ids(j,v)))))o.add(x);return o}));let guess=false,found=sets.every(s=>s.size)?meet(sets).sort((a,b)=>a-b):[];
  if(found.length<12){ // Not much there. Try it run together, split apart, half typed, or misspelled.
    const V=await words(j),more=new Set(found),add=async l=>{const s=await Promise.all(l.map(w=>typeof w==='string'?ids(j,w):w));if(s.length&&s.every(x=>x.size))for(const x of meet(s).sort((a,b)=>a-b))more.add(x)},has=w=>V.has(stem(w))||V.has(w)||V.has(w.replace(/s$/,''));
    for(let i=0;i<ws.length-1;i++)if(has(ws[i]+ws[i+1]))await add([...ws.slice(0,i),ws[i]+ws[i+1],...ws.slice(i+2)]);
    for(let i=0;i<ws.length;i++){const w=ws[i];if(w.length<5)continue;let b=null;for(let k=2;k<=w.length-2;k++){const x=w.slice(0,k),y=w.slice(k),c=v=>Math.max(V.get(v)||0,V.get(stem(v))||0),m=Math.min(c(x),c(y));if(m>5&&(!b||m>b[2]))b=[x,y,m]}if(b){const s=meet([await ids(j,b[0]),await ids(j,b[1])]);if(s.length)await add([...ws.slice(0,i),new Set(s),...ws.slice(i+1)])}}
    if(!more.size&&!sets.at(-1).size){const s=await starts(j,ws.at(-1));if(s.size)await add([...ws.slice(0,-1),s])}
    // A rare word is often a typo that's also in somebody's product name, so check those too.
    if(more.size<3&&sets.some(x=>x.size<30)||!more.size){const fixedUp=await Promise.all(ws.map(async(w,i)=>{if(sets[i].size>=30&&ws.length>1&&more.size)return sets[i];const o=new Set(sets[i]);if(sets[i].size<400||!more.size)for(const v of near(V,w,ws.length>1?8:3))for(const x of await ids(j,v))o.add(x);return o.size?o:w.length>=6?starts(j,w.slice(0,5)):o}));guess=true;await add(fixedUp);
      // Still nothing: let one word be wrong.
      if(!more.size&&ws.length>2)for(let i=0;i<ws.length;i++)await add(fixedUp.filter((x,k)=>k!==i))}
    // One odd word shouldn't sink the whole search: leave out words nobody uses.
    if(!more.size&&ws.length>1){const known=sets.filter(s=>s.size);if(known.length&&known.length<ws.length)await add(known)}
    found=[...more]}
  const want=norm(q),seen=new Set();let at=0;
  const page=async()=>{const n=guess&&!at?180:60,top=found.slice(at,at+n);at+=n;const names=new Map();await Promise.all([...new Set(top.map(i=>Math.floor(i/j.per)))].map(async k=>names.set(k,(await piece(...j.name[k])).split('\n'))));const out=[];
    top.forEach((i,o)=>{const l=names.get(Math.floor(i/j.per))?.[i%j.per];if(!l)return;const p=lazy(l),name=p.name,k=norm(name);if(seen.has(k))return;seen.add(k);
      out.push({p,x:k===want?-99:(guess&&lev(k.slice(0,want.length+1),want,3)<=3?-20:0)+(k.startsWith(ws[0].replace(/s$/,''))?0:4)+Math.max(0,uwords(name).length-ws.length),o})});
    const l=out.sort((a,b)=>a.x-b.x||a.o-b.o).map(o=>o.p);l.next=at<found.length?page:null;return l};
  return page()}
// Hand-off for "organic and cleaner picks": the best of each kind, worked out ahead of time.
async function upicks(q){const j=await uindex(),e=j.pick[q];if(e)return(await piece(...e)).split('\n').map(l=>uline(l,j));
  // No ready-made picks for this kind? Search the built-in list for organic ones.
  const l=(await ufind(q==='water'?'natural spring water':'organic '+q)).slice(0,10);return(await Promise.all(l.map(p=>ubarcode(p.barcode).catch(()=>null)))).filter(Boolean)}
// ---------- stores ----------
// stores.json says which stores are in each state. usda-stores.bin has each store's own products that passed the clean rule below.
let sidx;const stores=()=>sidx||=get(here('stores.json')).then(j=>{if(!j?.at)throw{code:'down'};return j}).catch(e=>{sidx=null;throw e});
const kept=new Map();function spicks(key){if(!kept.has(key)){kept.clear();const p=(async()=>{const[j,u]=await Promise.all([stores(),uindex()]),e=j.at[key];const c=j.chk?.[key];return e?(await piece(...e)).split('\n').map(l=>{const p=uline(l,u);if(!l.split('\t')[2])p.name='Store Brand '+p.name;return c?{...p,chk:c.on,see:c.u[bare(p.barcode)]||''}:p}):[]})();kept.set(key,p);p.catch(()=>kept.delete(key))}return kept.get(key)}
// Cereal bars get cereal bars first, then other bars.
const CBAR=/cereal bar|breakfast bar|nutri-?grain|fruit (&|and) (whole )?grain|oat(meal)? bar|multi-?grain bar/;let cbl;const cbars=()=>cbl||=Promise.all([stores(),uindex()]).then(async([j,u])=>j.bars?(await piece(...j.bars)).split('\n').map(l=>uline(l,u)):[]).catch(e=>{cbl=null;throw e});
// Two letters for the state a ZIP code is in, from its first 3 numbers. Nothing leaves the phone.
const ZIPS='005NY006-010MA028RI030NH039ME050VT055MA056VT060CT070NJ090-100NY150PA197DE200DC201VA202DC206MD220VA247WV269-270NC290SC300GA320FL340-341FL343-344FL345-346FL348-349FL350AL370TN386MS398GA400KY428-430OH460IN480MI500IA529-530WI550MN568-570SD578-580ND589-590MT600IL630MO659-660KS680NE694-700LA715-716AR730OK733TX734OK750TX800CO817-820WY832ID839-840UT848-850AZ866-870NM885TX889NV900CA962-967HI969-970OR980WA995AK'.match(/\d{3}(?:-|[A-Z]{2})/g).map(x=>[+x.slice(0,3),x.slice(3)]);
const zip=z=>{const d=String(z||'').replace(/\D/g,'');if(d.length!==5)return'';let s='';for(const[n,v]of ZIPS)if(+d.slice(0,3)>=n)s=v;return s==='-'?'':s};
// THE CLEAN RULE: a swap can't have one flagged ingredient, or one we don't know. No "Watch", no "Avoid", no mystery.
// Brands that only one store sells. No use sending somebody at Aldi to find a Whole Foods brand.
const HOUSE=/^(365|field day|store brand|clear american|freshness guaranteed|smart way|good graces|value corner|limited time original|engine 2|whole foods|trader (joe|giotto|jos)|good & gather|market pantry|favorite day|simply balanced|archer farms|great value|marketside|sam'?s choice|kirkland|member'?s mark|kroger|simple truth|private selection|signature (select|farms|cafe|kitchens|reserve)|o organics|open nature|lucerne|nature'?s promise|ahold|giant|food lion|taste of inspirations|nature'?s place|hannaford|publix|greenwise|winn[- ]dixie|se grocers|h-?e-?b|central market|hill country fare|laura lynn|harvest farms|hy-?vee|essential everyday|wild harvest|culinary circle|cub|lunds|meijer|schnucks|culinaria|fresh thyme|wegmans|shop ?rite|wholesome pantry|bowl (&|and) basket|weis|price chopper|pics|market district|nature'?s basket|wellsley|winco|first street|sun harvest|raley'?s|nob hill|stater bros|sprouts|harris teeter|gold emblem|nice!|7-?select|lidl|preferred selection)\b/i;
const spotless=s=>!s.blank&&s.known>0&&!s.todo.length&&!s.unr.length&&!s.ingredients.some(g=>g.rating==='Watch'||g.rating==='Avoid');
// Closest match first: tomato soup should turn up tomato soup. Every one of these is already a good pick.
const PLAIN=/^(organic|original|classic|natural|naturally|flavored|flavor|pack|count|with|from|made|style|free|real|premium|brand|food|foods|market|simply)$/;
const closest=(l,x)=>{const own=new Set(norm(x.type).split(' ').map(stem)),w=[...new Set(norm(x.name).split(' ').filter(k=>k.length>3&&!PLAIN.test(k)&&!/\d/.test(k)).map(stem))].filter(k=>!own.has(k));if(!w.length)return l;
  const pts=p=>{const n=new Set(norm(p.name).split(' ').map(stem));return w.filter(k=>n.has(k)).length};return l.map((p,i)=>[p,pts(p),i]).sort((a,b)=>b[1]-a[1]||a[2]-b[2]).map(a=>a[0])}
async function ubarcode(code){
  if(ukey())try{const r=await uapi(code);if(r)return r}catch(e){if(e.code==='offline')throw e}
  return ufile(code)}
async function uapi(code){
  const b=bare(code),forms=[...new Set([12,13,14].map(n=>b.padStart(n,'0')))].filter(x=>x.length>=b.length);
  const j=await uget('/foods/search',`&query=${encodeURIComponent(forms.join(' '))}&dataType=Branded&pageSize=25`),day=p=>Date.parse(p.publishedDate||p.publicationDate||0)||0;
  const hit=(j?.foods||[]).filter(p=>bare(p.gtinUpc)===b).sort((a,c)=>(c.ingredients?1:0)-(a.ingredients?1:0)||day(c)-day(a))[0];if(!hit)return null;
  if(!hit.servingSize)try{Object.assign(hit,Object.fromEntries(Object.entries(await uget('/food/'+encodeURIComponent(hit.fdcId))||{}).filter(([k])=>/^serving|^foodNutrients$/.test(k))))}catch{}
  return uproduct(hit);
}
const usearch2=async(q,n)=>{const j=await uget('/foods/search',`&query=${encodeURIComponent(q.split(/\s+/).map(w=>'+'+w.replace(/[^\w'-]/g,'')).filter(w=>w.length>1).join(' '))}&dataType=Branded&pageSize=${n}`),seen=new Set();
  return(j?.foods||[]).filter(p=>p.gtinUpc&&!seen.has(bare(p.gtinUpc))&&seen.add(bare(p.gtinUpc))).map(uproduct).filter(p=>p.name)};
// Tries a key before saving it.
async function usdaKey(key){const j=await uget('/foods/search','&query=oats&dataType=Branded&pageSize=1',key);if(!Array.isArray(j?.foods))throw{code:'down'};await db.doc('prefs/usda').set({key})}
// Products added to Live itself (products.js). Checked first, works with no signal.
const bare=c=>String(c||'').replace(/\D/g,'').replace(/^0+/,''),mine=p=>({name:p.name,category:p.category,list:p.ingredients.split(';').map(x=>x.trim()).filter(Boolean),facts:p.facts||{},link:p.link||'',seal:!!p.organic,certs:p.seals||[],barcode:p.barcode,cats:[],db:'',type:p.types?.[0]||type(p.name,p.category),types:p.types,sold:p.sold,chk:p.chk||'',note:p.note||'',img:'',own:true,sources:p.link?[{title:p.from||'Where the ingredients came from',url:p.link}]:[]});
async function barcode(code){
  const own=(globalThis.PRODUCTS||[]).find(p=>bare(p.barcode)===bare(code));if(own){const m=mine(own),k=skin(m.category)?'beauty':'food';
    // Our list has no pictures, so borrow one if the free list answers fast.
    const j=await Promise.race([get(`${HOST[k]}/api/v2/product/${code}.json?fields=code,image_front_small_url`).catch(()=>null),new Promise(r=>setTimeout(r,2500))]),i=j?.product?.image_front_small_url||'';return{...m,img:IMG.test(i)?i:''}}
  const q=`/api/v2/product/${code}.json?fields=${FIELDS}`;let half=null,err=null,ok=0;
  let u=null,uerr=null;const up=ubarcode(code).then(r=>u=r,e=>{uerr=e});
  // The free lists can be slow. Once the USDA list has it, give them three more seconds for the picture and seal, then move on.
  const got=Object.keys(HOST).map(()=>null),all=Promise.all(Object.keys(HOST).map(async(k,i)=>{try{const j=await get(HOST[k]+q);ok++;got[i]=j?.product&&j.status!==0?product(j.product,k):null}catch(e){err=e}}));
  await up;await(u?.list.length?Promise.race([all,new Promise(r=>setTimeout(r,3000))]):all);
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
  const words=norm(q).split(' ').filter(w=>w.length>2),own=(globalThis.PRODUCTS||[]).filter(p=>words.length&&words.filter(w=>norm(p.name).includes(w)).length>=Math.max(1,words.length*.6)&&(cat==='Auto'||!cat||skin(cat)===skin(p.category))).map(mine);
  let err=null,more=null;const l=(await Promise.all(DBS(cat).map(k=>find(k,q,0,10).catch(e=>{err=e;return[]})))).flat();if(!skin(cat)){const u=await ufind(q).catch(e=>{err=e;return[]});more=u.next;l.push(...u.filter(p=>!l.some(o=>bare(o.barcode)===bare(p.barcode))));if(ukey())for(const p of await usearch2(q,10).catch(()=>[]))if(!l.some(o=>bare(o.barcode)===bare(p.barcode)))l.push(p);}l.sort((a,b)=>(b.list.length?1:0)-(a.list.length?1:0)||(b.us??2)-(a.us??2));l.unshift(...(skin(cat)?[]:fresh(q)),...own);if(!l.length&&err)throw err;const r=l.filter((p,i)=>!OUT(p.category)&&(p.fresh||l.findIndex(q=>bare(q.barcode)===bare(p.barcode))===i));
  r.miss=err?.code||'';r.next=more;return r; // miss: part of the search didn't answer, so there could be more.
}
// Something to switch to, every time: organic first, then cleaner. "need" means the person wants organic.
// fast: just the built-in list for food, for checking a whole cart at once. Goes online only when that has nothing.
// Mascara gets mascara, foundation gets foundation.
const MAKE=[/mascara/,/foundation|powder|conceal|cover.?up|(bb|cc) cream|skin tint/,/blush|bronz|highlight/,/shadow|palette/,/liner|brow/,/primer|setting/],mkind=n=>MAKE.findIndex(r=>r.test(String(n).toLowerCase()));
async function swaps(x,ctx,need,fast){
  const sk=skin(x.category),shop=ctx.shop&&(sk||x.category==='Food'&&ctx.shop.kind!=='b')?ctx.shop:null;let at=false;const pt=s=>LC.main(s,ctx.goals),base=x.blank?-1:pt(x),out=[],seen=new Set([norm(x.name)]),q=x.type,tag=(x.cats||[]).filter(c=>/^en:/.test(c)).at(-1),spare=[];let err=null,ok=0;
  // mode: 'org' certified or made of organic ingredients, 'better' scores higher, 'like' same kind of thing at any score.
  const take=(l,mode,min=2,max=3)=>{for(const r of l){const k=norm(r.name),us=r.us??2;if(out.length>=max)return;if(us<min||(shop&&!at&&!r.sold&&HOUSE.test(r.name)))continue;if(shop&&ctx.skip?.has(r.barcode?bare(r.barcode):r.sold?'n:'+k:'-'))continue;if(q==='makeup'&&mkind(x.name)>=0&&mkind(r.name)!==mkind(x.name))continue;if(!r.list.length||seen.has(k)||(r.barcode&&bare(r.barcode)===bare(x.barcode))||(skin(x.category)?!skin(r.category):r.category!==x.category))continue;
    const s=LC.score({...r,seal:r.seal||null},ctx);if(s.todo.length>s.list.length*.2||s.blank||(s.noFacts&&!r.own&&LC.lead(ctx.goals)==='health')||!spotless(s)||s.ingredients.some(g=>g.why.startsWith('On your avoid')))continue;
    const org=s.level==='certified'?'Organic':x.category==='Food'&&s.level==='some'&&/organic/i.test(r.name)||r.sold&&s.level==='some'?'Organic ingredients':'';
    if(mode==='org'?!org||(x.level==='certified'?pt(s)<=base:pt(s)<base-1):mode==='better'&&pt(s)<=base)continue;
    seen.add(k);out.push({...s,away:us===0,...(at?{sb:shop.name,chk:r.chk||'',see:r.sold?.[shop.name]||r.see||''}:{}),pick:org||(mode==='like'&&pt(s)<=base?'Similar, not organic':(LC.lead(ctx.goals)==='health'&&s.health!=null?'Healthier':'Cleaner')+', not organic')})}};
  // Their store's own products come first. If they want organic and the store has none, one spot is saved for one from somewhere else.
  const care=sk&&q?(globalThis.PRODUCTS||[]).map(mine).filter(p=>p.sold&&p.types.includes(q)):[];
  let mineAt=[];if(sk){if(shop){mineAt=care.filter(p=>p.sold[shop.name]);at=true;if(need)take(mineAt,'org');take(mineAt,'better');at=false}}else if(shop?.key&&q)try{mineAt=closest((await spicks(shop.key)).filter(p=>p.type===q),x);if(q==='snack bar'&&CBAR.test(String(x.name).toLowerCase()))mineAt.sort((a,b)=>CBAR.test(b.name.toLowerCase())-CBAR.test(a.name.toLowerCase()));ok++;at=true;if(need)take(mineAt,'org');take(mineAt,'better',2,need&&!out.length?2:3)}catch(e){err=e}finally{at=false}
  const own=(globalThis.PRODUCTS||[]).map(mine).filter(p=>q&&(p.type===q||p.types?.includes(q)));if(need)take(own,'org');if(!need||sk)take(own,'better');
  const tries=[],got=[],same=l=>l.filter(p=>p.type===q);
  for(const org of need?[1,0]:[0]){
    if(q==='snack bar'&&x.category==='Food'&&CBAR.test(String(x.name).toLowerCase()))tries.push([org,()=>cbars().then(l=>closest(l.filter(p=>p.type===q),x))]);
    // Our own USDA picks first: no limits. Then the live USDA list, if there's a key.
    if(q&&x.category==='Food')tries.push([org,()=>upicks(q).then(l=>{const m=l.filter(p=>p.type===q);return closest(m.length>2?m:l,x)})]);
    if(q&&x.category==='Food'&&ukey())tries.push([org,()=>usearch2((org?'organic ':'')+q,50).then(same)]);
    if(tag&&x.db)tries.push([org,()=>ask(`${HOST[x.db]}/api/v2/search?categories_tags=${encodeURIComponent(tag)}${x.db==='food'?'&countries_tags=en:united-states':''}${org?'&labels_tags=en:organic':''}&sort_by=unique_scans_n&page_size=50&fields=${FIELDS}`,7).then(j=>(j?.products||[]).map(p=>product(p,x.db)))]);
    if(q)tries.push([org,()=>find(DBS(x.category)[0],q,org+2,50,7)])}
  for(const[org,f]of tries){if(out.length>=(fast?2:3))break;try{const l=await f();ok++;spare.push(...l);got.push([l,org?'org':'better']);take(l,org?'org':'better')}catch(e){err=e;if(e.code==='offline')break}}
  // Sure to be sold here goes first. Then the maybes.
  for(const[l,m]of got)take(l,m,1);
  // Nothing cleaner? Still show what else is out there, with honest scores.
  if(out.length<3&&q){at=true;take(mineAt,'like',2,need&&!out.some(o=>o.pick.startsWith('Organic'))?2:3);at=false;const l=[...own,...same(spare)];take(l,'like');take(l,'like',1)}
  // Only foreign ones left? Show them, but say so.
  if(!out.length)for(const[l,m]of got)take(l,m,0);
  if(err?.code==='slow'&&!out.length||(!ok||fast)&&err&&!out.length)throw err;
  // USDA has no pictures or organic seals, so look those up by barcode. That has its own, bigger limit.
  if(!fast)await Promise.all(out.map(async(s,i)=>{if(s.img||!s.barcode||skin(s.category))return;try{const j=await get(`${HOST.food}/api/v2/product/${bare(s.barcode).padStart(12,'0')}.json?fields=code,labels_tags,image_front_small_url`),p=j?.product;if(!p)return;
    const o=product(p,'food');out[i]={...s,img:o.img};if(o.seal&&!s.seal)out[i]={...LC.score({...s,img:o.img,seal:true},ctx),pick:'Organic'}}catch{}}));
  const cbar=q==='snack bar'&&CBAR.test(String(x.name).toLowerCase()),rank=s=>(s.sb?10:0)+(cbar&&CBAR.test(s.name.toLowerCase())?5:0)+(s.pick==='Organic'?2:s.pick==='Organic ingredients'?1:0);return out.sort((a,b)=>rank(b)-rank(a)||pt(b)-pt(a)||b.score-a.score);
}
// What kind of product a name means. For food, a flavor word doesn't count: "honey ham" isn't honey.
const kind=(n,cat)=>{const t=String(n).toLowerCase();if(/(chocolate|baking) chips/.test(t))return'chocolate';if(/jelly beans/.test(t))return'candy';if(skin(cat))return type(n,cat);const k=type(n,cat),c=TYPES.find(x=>x[0]===k)?.[1];if(cat!=='Food'&&skin(c))return k;
  return kindOf(n,'','')||TYPES.find(([m,c,r])=>c==='Food'&&(FLAVOR.test(m)?new RegExp('('+r.source+')s? (slices?|sticks?|shreds?|blend|loaf|bars?|strips|patties|spread|links)$').test(t.split(',')[0].trim()):r.test(t)))?.[0]||''};
// How clear is this photo? Says what went wrong, so the next try works.
async function clarity(blob){const u=URL.createObjectURL(blob);try{const im=new Image();im.src=u;await im.decode();const k=Math.min(1,900/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas'),W=c.width=Math.round(im.naturalWidth*k),H=c.height=Math.round(im.naturalHeight*k),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,W,H);
  const p=x.getImageData(0,0,W,H).data,g=new Float32Array(W*H);let sum=0,hot=0;for(let i=0;i<g.length;i++){g[i]=p[i*4]*.3+p[i*4+1]*.59+p[i*4+2]*.11;sum+=g[i];if(g[i]>251)hot++}
  const e=[];for(let y=2;y<H-2;y+=2)for(let q=2;q<W-2;q+=2){const i=y*W+q;e.push(Math.abs(4*g[i]-g[i-2]-g[i+2]-g[i-2*W]-g[i+2*W]))}e.sort((a,b)=>b-a);const edge=e[Math.floor(e.length*.03)],light=sum/g.length;
  return light<50?'dark':hot/g.length>.16?'glare':edge<34?'blurry':''}catch{return''}finally{URL.revokeObjectURL(u)}}
globalThis.RD={clarity,plainWater,kind,hint,fresh,uindex,uproduct,uwords,ufile,ufind,upicks,stores,spicks,zip,spotless,bare,findBars,look,nutrition,usdaKey,ukey,db,backup,restore,parse,photo,barcode,search,swaps,tag,front,type,sort,skin,OUT,TYPES,IMG};
if(typeof navigator!=='undefined')navigator.storage?.persist?.().catch?.(()=>{});
}
