// Live's own barcode reader, for bad cameras: blurry, dark, grainy, glared, or wrapped around a jar.
// The usual reader looks for clean edges. This one lines a picture of all 95 bars up against the photo, bends it to fit,
// scores every digit, and keeps the best number that passes the barcode's own check digit.
{
const LC7=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'].map(s=>[...s].map(Number)),RC=LC7.map(a=>a.map(v=>1-v)),GC=RC.map(a=>[...a].reverse());
// The first number of a 13-digit code is hidden in which style each left digit uses.
const PAR=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
// Every digit drawn as 7 bars with a little blur, next to what comes before and after it.
const soft=(a,l,r,b)=>{const v=[l,...a,r];return a.map((_,i)=>v[i]*b+v[i+1]*(1-2*b)+v[i+2]*b)};
const TL=[0,.12,.24].map(b=>({L:LC7.map(a=>soft(a,1,0,b)),G:GC.map(a=>soft(a,1,0,b)),R:RC.map(a=>soft(a,0,1,b))}));
const at=(P,x)=>{const i=Math.floor(x);if(i<0||i>=P.length-1)return P[i<0?0:P.length-1];const f=x-i;return P[i]*(1-f)+P[i+1]*f};
// How well 7 measured spots fit a digit, whatever the brightness and contrast.
const fit=(v,t)=>{let mv=0,mt=0;for(let i=0;i<7;i++){mv+=v[i];mt+=t[i]}mv/=7;mt/=7;let a=0,b=0,c=0;for(let i=0;i<7;i++){const p=v[i]-mv,q=t[i]-mt;a+=p*q;b+=p*p;c+=q*q}return a/Math.sqrt(b*c+1e-6)};
// One brightness line across the bars, evened out so shade and glare don't matter as much.
function flat(P){const n=P.length,r=Math.max(12,Math.round(n/14)),o=new Float32Array(n);for(let i=0;i<n;i++){let lo=1e9,hi=-1e9;for(let k=Math.max(0,i-r);k<Math.min(n,i+r);k+=2){if(P[k]<lo)lo=P[k];if(P[k]>hi)hi=P[k]}o[i]=hi-lo<8?0:(hi-P[i])/(hi-lo)}return o} // 1 is bar, 0 is space
const GUARD=[[0,1],[1,0],[2,1],[45,0],[46,1],[47,0],[48,1],[49,0],[92,1],[93,0],[94,1]];
// Where bar number m lands on something round. h: how far around the bottle the code goes. c: how far off to the side it sits.
// a and b are small leftovers, for wrinkles and tilt.
const pos=(w,m)=>{let u=m/95;if(w.h>.01){const l=Math.sin(w.c-w.h);u=(Math.sin(w.c-w.h+2*w.h*u)-l)/(Math.sin(w.c+w.h)-l)}return w.x0+(w.x1-w.x0)*(u+w.a*u*(1-u)+w.b*u*(1-u)*(1-2*u))};
const ROUND=[[0,0]];for(const h of[.45,.65,.8,.95,1.08,1.2])for(let c=-.9;c<=.91;c+=.15)if(Math.abs(c)+h<1.45)ROUND.push([h,c]);
function lineUp(F,round){
  const n=F.length,up=[],dn=[],S=new Float32Array(n+1);for(let i=0;i<n;i++)S[i+1]=S[i]+F[i];const mean=(a,b)=>{a=Math.max(0,Math.round(a));b=Math.min(n,Math.round(b));return b>a?(S[b]-S[a])/(b-a):0};
  for(let i=2;i<n-2;i++){const g=F[i+1]-F[i-1];if(g>.22&&g>=F[i]-F[i-2]&&g>=F[i+2]-F[i])up.push(i);if(-g>.22&&-g>=F[i-2]-F[i]&&-g>=F[i]-F[i+2])dn.push(i)}
  const out=[];
  for(const x0 of up)for(const x1 of dn){const L=x1-x0,q=L/95;if(q<1.15||q>14)continue;
    if(mean(x0-5*q,x0-.7*q)>.33||mean(x1+.7*q,x1+5*q)>.33)continue;const ink=mean(x0,x1);if(ink<.25||ink>.7)continue;
    if(round){let best=null;for(const[h,c]of ROUND)for(const a of[0,-.05,.05,-.1,.1]){const w={x0,x1,h,c,a,b:0};let s=0;for(const[m,v]of GUARD){const p=at(F,pos(w,m+.5));s+=v?p:1-p}s-=h*.05+Math.abs(a);if(!best||s>best.s)best={...w,s}}
    if(best.s>7.2)out.push(best);continue}
    // Bags and wrappers bend in their own ways, so try loose bends too.
    let bag=null;for(let a=-.24;a<=.241;a+=.04)for(let b=-.3;b<=.301;b+=.06){const w={x0,x1,h:0,c:0,a,b};let s=0;for(const[m,v]of GUARD){const p=at(F,pos(w,m+.5));s+=v?p:1-p}if(!bag||s>bag.s)bag={...w,s}}
    if(bag.s>7.4)out.push(bag)}
  return out.sort((p,q)=>q.s-p.s).slice(0,14)}
// Nudge the fit until every digit lines up as well as it can.
function tune(F,w){
  const all=[...TL[1].L,...TL[1].G],val=u=>{let s=0;const v=[];for(let d=0;d<12;d++){const m0=d<6?3+7*d:50+7*(d-6);for(let i=0;i<7;i++)v[i]=at(F,pos(u,m0+i+.5));let top=-1;for(const t of d<6?all:TL[1].R){const k=fit(v,t);if(k>top)top=k}s+=top}let g=0;for(const[m,b]of GUARD){const p=at(F,pos(u,m+.5));g+=b?p:1-p}return s+g*.25};
  const q=(w.x1-w.x0)/95;let u={...w},best=val(u);for(const k of[1,.5,.25]){for(let go=0,pass=0;pass<4;pass++){go=0;for(const[n,d]of[['x0',.7*q*k],['x1',.7*q*k],['a',.03*k],...(w.h?[['h',.08*k],['c',.08*k]]:[['b',.04*k]])])for(const e of[d,-d]){const t={...u,[n]:u[n]+e},v=val(t);if(v>best+1e-4){best=v;u=t;go=1;break}}if(!go)break}}
  return u}
const SURE=globalThis.SURE||{weak:3,avg:.9,lead:6};
const LL=s=>-3.5*Math.log(1.004-Math.max(0,s)**2);
// Score table for one line: how well each of the 12 spots fits each digit.
function read(F,w){
  const T=[];let good=0;for(let d=0;d<12;d++){const m0=d<6?3+7*d:50+7*(d-6),q=(pos(w,m0+7)-pos(w,m0))/7,row={L:new Float32Array(10).fill(-1),G:new Float32Array(10).fill(-1),R:new Float32Array(10).fill(-1)};let top=-1;
    for(const sh of[0,-.25,.25,-.5,.5])for(const st of[1,.94,1.06]){const v=[],x=(pos(w,m0)+pos(w,m0+7))/2+sh*q;for(let i=0;i<7;i++)v.push(at(F,x+(i-3)*q*st));
      const pen=Math.abs(sh)*.05+(st===1?0:.02);for(const t of TL)for(const k of d<6?['L','G']:['R'])for(let n=0;n<10;n++){const s=fit(v,t[k][n])-pen;if(s>row[k][n])row[k][n]=s;if(s>top)top=s}}
    good+=top;T.push(row)}
  return{T,good:good/12}}
// Best number whose check digit works out, plus how far ahead of the runner-up it is.
function solve(T,us){
  let best=[];for(let first=0;first<(us?1:10);first++){const par=PAR[first];
    // state: running sum mod 10 -> two best partial numbers
    let st=new Map([[first%10,[{s:0,d:''}]]]);
    for(let i=0;i<12;i++){const row=T[i][i<6?par[i]:'R'],wt=i%2===0?3:1,nx=new Map();for(const[k,l]of st)for(let n=0;n<10;n++){if(!(row[n]>.2))continue;const z=(k+n*wt)%10;let b=nx.get(z);if(!b)nx.set(z,b=[]);for(const p of l)b.push({s:p.s+row[n],d:p.d+n})}
      for(const[z,b]of nx){b.sort((p,q)=>q.s-p.s);nx.set(z,b.slice(0,2))}st=nx}
    for(const p of st.get(0)||[])best.push({s:p.s-(first?1:0),d:first+p.d})}
  best.sort((p,q)=>q.s-p.s);if(!best[0])return null;
  // Was every digit the best-looking choice on its own, or did the check digit have to talk one into it?
  const c=best[0].d,par=PAR[+c[0]];let bent=0,weak=9e9;for(let i=0;i<12;i++){const row=T[i][i<6?par[i]:'R'],v=row[+c[i+1]],alt=[...row].sort((a,b)=>b-a);if(v<alt[0]-1e-6)bent++;weak=Math.min(weak,v)}
  return{code:c,avg:best[0].s/12,lead:best[0].s-(best[1]?.s??0),bent,weak}}
// g: gray pixels. Finds striped patches, then reads lines across each one.
function readBars(g,W,H,o={}){
  if(o.round==null){const a=readBars(g,W,H,{...o,round:false,ms:(o.ms||60)/2});if(a?.sure)return a;const b=readBars(g,W,H,{...o,round:true,ms:(o.ms||60)/2});return b?.sure||!a?b:a}
  const t0=performance.now(),max=o.ms||60,z=Math.max(1,Math.round(Math.max(W,H)/480)),w=Math.floor(W/z),h=Math.floor(H/z),s=new Float32Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let t=0;for(let k=0;k<z;k++)t+=g[(y*z+k)*W+x*z+k];s[y*w+x]=t/z}
  // Stripes all point one way. Glare and print don't.
  const B=24,spots=[],gx=new Float32Array(w*h),gy=new Float32Array(w*h);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){gx[y*w+x]=s[y*w+x+1]-s[y*w+x-1];gy[y*w+x]=s[(y+1)*w+x]-s[(y-1)*w+x]}
  for(let y=0;y+B<=h;y+=B/2)for(let x=0;x+B<=w;x+=B/2){let a=0,b=0,c=0;for(let j=y;j<y+B;j++)for(let i=x;i<x+B;i++){const p=gx[j*w+i],q=gy[j*w+i];a+=p*p;b+=q*q;c+=p*q}const e=a+b,k=Math.hypot(a-b,2*c)/(e+1);spots.push({x:x+B/2,y:y+B/2,v:k*k*Math.sqrt(e),k,th:Math.atan2(2*c,a-b)/2})}
  spots.sort((p,q)=>q.v-p.v);const pick=[];for(const p of spots){if(p.k<.3)continue;if(pick.every(q=>Math.hypot(p.x-q.x,p.y-q.y)>40))pick.push(p);if(pick.length>=(o.spots||5))break}
  let top=null;
  for(const p of pick){
    // Middle of the stripes around this patch, so the line crosses all of them.
    const near=spots.filter(q=>q.k>.35&&q.v>p.v*.3&&Math.hypot(q.x-p.x,q.y-p.y)<170&&Math.abs(Math.sin(q.th-p.th))<.3),sum=near.reduce((t,q)=>t+q.v,0)||1,cx=near.reduce((t,q)=>t+q.x*q.v,0)/sum*z,cy=near.reduce((t,q)=>t+q.y*q.v,0)/sum*z;
    const c0=Math.cos(p.th),s0=Math.sin(p.th),reach=near.reduce((t,q)=>Math.max(t,Math.abs((q.x*z-cx)*c0+(q.y*z-cy)*s0)),0),half=Math.min(Math.max(W,H)*.6,Math.max(90,reach*1.35+B*z*1.6)),tall=near.reduce((t,q)=>Math.max(t,Math.abs(-(q.x*z-cx)*s0+(q.y*z-cy)*c0)),0);
    const N=Math.min(1500,Math.max(420,Math.round(half*2*(half<240?2:1)))),line=(c,d,off,thick)=>{const P=new Float32Array(N);for(let k=-thick;k<=thick;k++){const oy=off+k*1.5;for(let i=0;i<N;i++){const t=(i/(N-1)*2-1)*half,x=cx+t*c-oy*d,y=cy+t*d+oy*c,xi=Math.floor(x),yi=Math.floor(y);if(xi<0||yi<0||xi>=W-1||yi>=H-1){P[i]+=128;continue}const fx=x-xi,fy=y-yi,q=yi*W+xi;P[i]+=(g[q]*(1-fx)+g[q+1]*fx)*(1-fy)+(g[q+W]*(1-fx)+g[q+W+1]*fx)*fy}}for(let i=0;i<N;i++)P[i]/=2*thick+1;return P};
    // Fine angle: straight across the bars is where the line has the most contrast.
    let ba=p.th,bv=-1;for(let a=-.14;a<=.141;a+=.035){const P=line(Math.cos(p.th+a),Math.sin(p.th+a),0,8);let v=0;for(let i=2;i<N;i++)v+=(P[i]-P[i-2])**2;if(v>bv){bv=v;ba=p.th+a}}
    const c=Math.cos(ba),d=Math.sin(ba);
    // Add up what every line says. One line can be fooled by a scratch, all of them together can't.
    const way=[0,1].map(flip=>({flip,sum:[],n:0,avg:0,miss:0}));
    for(const f of[0,.25,-.25,.5,-.5,.12,-.12,.38,-.38,.65,-.65]){
      const P0=line(c,d,f*Math.max(12,tall),o.thick??4);
      for(const y of way){if(y.off)continue;if(performance.now()-t0>max)return top;
        const F=flat(y.flip?Float32Array.from(P0).reverse():P0);let u=null,m=0;
        for(const k of lineUp(F,o.round).slice(0,4)){const t=tune(F,k),q=read(F,t);if(q.good>m){m=q.good;u=q}}
        if(!u||m<.86){y.miss++;continue}
        y.n++;y.avg+=m;const sum=y.sum;u.T.forEach((row,i)=>{const z=sum[i]||={L:new Float32Array(10),G:new Float32Array(10),R:new Float32Array(10)};for(const k of'LGR')for(let v=0;v<10;v++)z[k][v]+=LL(row[k][v])});
        const a=solve(sum,false);if(!a)continue;const v={code:a.code,n:y.n,avg:y.avg/y.n,lead:a.lead,bent:a.bent,weak:a.weak/y.n};y.rank=v.avg*v.lead*(v.bent?.5:1);v.sure=!v.bent&&v.weak>SURE.weak&&v.avg>SURE.avg&&v.lead>SURE.lead;if(!top||(v.sure?1:0)>(top.sure?1:0)||(v.sure===top.sure&&v.avg*v.lead>top.avg*top.lead))top=v;if(v.sure&&v.lead>12)return top}
      // Upside down or right side up? Keep going with whichever makes more sense.
      if(f===-.25||f===.5){const[a,b]=way;const p=a.rank||0,q=b.rank||0;if(p>q*3+3)b.off=true;else if(q>p*3+3)a.off=true}
      if(f===.5&&way.every(y=>!y.n))break}
  }
  return top}
// Same thing, straight from a canvas.
const fromCanvas=(c,o)=>{const W=c.width,H=c.height,p=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,W,H).data,g=new Float32Array(W*H);let sum=0,hot=0;for(let i=0;i<g.length;i++){const v=p[i*4]*.3+p[i*4+1]*.59+p[i*4+2]*.11;g[i]=v;sum+=v;if(v>250)hot++}const r=readBars(g,W,H,o);return{code:r?.sure?r.code:'',guess:r&&r.lead>5?r.code:'',maybe:!!r&&r.avg>.88,light:sum/g.length,glare:hot/g.length}};
globalThis.readBars=readBars;globalThis.barsFrom=fromCanvas;
}
