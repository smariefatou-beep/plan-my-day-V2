// Sport — le code qui dessine les positions (repris de programme-sport.html).
// Les couleurs viennent de styles.css : --body (corps), --hot (muscle et haltères), --prop (matériel)…
// fig = vue de profil, front = vue de face.
(function (root) {
'use strict';
const db=(x,y)=>`<g fill="var(--hot)"><rect x="${x-11}" y="${y-6}" width="7" height="12" rx="2"/><rect x="${x+4}" y="${y-6}" width="7" height="12" rx="2"/><rect x="${x-5}" y="${y-2}" width="10" height="4"/></g>`;
const box=(x,y,w,h=160-y)=>`<rect x="${x}" y="${y}" width="${w}" height="10" rx="4" fill="var(--prop)"/><path d="M${x+8} ${y+8}V${y+h}M${x+w-8} ${y+8}V${y+h}" stroke="var(--prop)" stroke-width="5"/>`;
const ln=(a,b,c,d,w=2)=>`<path d="M${a} ${b}L${c} ${d}" stroke="var(--soft)" stroke-width="${w}"/>`;
const post=x=>`<rect x="${x}" y="4" width="8" height="156" rx="3" fill="var(--prop)"/>`;
const ik=(a,b,l,m,s)=>{let dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1,q=(l*l-m*m+d*d)/(2*d),h=Math.sqrt(Math.max(0,l*l-q*q));if(d>l+m){q=d*l/(l+m);h=0}return[a[0]+dx*q/d-s*dy*h/d,a[1]+dy*q/d+s*dx*h/d]};
const seg=(c,w,...p)=>`<path d="M${p.map(v=>v.map(n=>n.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const leg=(c,p,k,f,o)=>seg(c,15,p,k)+seg(c,10,k,f)+seg(c,7,f,o||[f[0]+11,f[1]+2]);
const arm=(c,n,e,w)=>seg(c,9,n,e)+seg(c,7,e,w);
const wrap=(s)=>`<svg viewBox="0 0 200 168" aria-hidden="true"><path d="M8 161H192" stroke="var(--line)" stroke-width="3" stroke-linecap="round"/>${s}</svg>`;
const fig=o=>{const B='var(--body)',G='var(--back)',{n,p,f,w}=o;let s=o.pre||'';
if(o.f2)s+=leg(G,p,o.k2||ik(p,o.f2,36,36,-1),o.f2,o.o2);
if(o.w2)s+=arm(G,n,o.e2||ik(n,o.w2,24,22,1),o.w2);
s+=leg(B,p,o.k||ik(p,f,36,36,-1),f,o.o)+seg(B,20,n,p);
s+=`<circle cx="${o.h[0]}" cy="${o.h[1]}" r="10.5" fill="${B}"/>`;
s+=(o.m||[]).map(m=>`<ellipse cx="${m[0]}" cy="${m[1]}" rx="${m[2]}" ry="${m[3]||m[2]}" fill="var(--hot)" transform="rotate(${m[4]||0} ${m[0]} ${m[1]})"/>`).join('');
if(w)s+=arm(o.w2||o.am?B:'var(--back)',n,o.e||ik(n,w,24,22,1),w);
return wrap(s+(o.post||''))};
const front=o=>{const B='var(--body)';let s=o.pre||'';const c=o.y;
for(const d of[-1,1]){const x=v=>100+d*v,k=d>0&&o.kR||o.k,f=d>0&&o.fR||o.f;s+=seg(B,15,[x(8),o.bent?80:c+44],[x(k[0]),k[1]])+seg(B,10,[x(k[0]),k[1]],[x(f[0]),f[1]]);}
s+=o.bent?`<ellipse cx="100" cy="86" rx="21" ry="17" fill="${B}"/><circle cx="100" cy="108" r="10.5" fill="${B}" stroke="var(--pale)" stroke-width="2"/>`:`<path d="M82 ${c-3}Q100 ${c-10} 118 ${c-3}L112 ${c+28}L116 ${c+48}H84L88 ${c+28}Z" fill="${B}"/><circle cx="100" cy="${c-20}" r="10.5" fill="${B}"/>`;
for(const d of[-1,1]){const x=v=>100+d*v;s+=arm(B,[x(17),o.bent?90:c+2],[x(o.e[0]),o.e[1]],[x(o.w[0]),o.w[1]]);s+=o.db?db(x(o.w[0]),o.w[1]):'';if(!o.mR||d>0)s+=`<circle cx="${x(o.m[0])}" cy="${o.m[1]}" r="${o.m[2]}" fill="var(--hot)"/>`;if(o.pad)s+=`<rect x="${x(o.k[0]+10*o.pad)-4}" y="${o.k[1]-12}" width="8" height="26" rx="4" fill="var(--soft)"/>`}
return wrap(s)};
const bar=(x,y)=>`<circle cx="${x}" cy="${y}" r="15" fill="none" stroke="var(--soft)" stroke-width="5"/><circle cx="${x}" cy="${y}" r="4" fill="var(--soft)"/>`;
const seat=`<rect x="66" y="122" width="50" height="9" rx="4" fill="var(--prop)"/><path d="M90 130V160" stroke="var(--prop)" stroke-width="7"/>`;
const back=`<path d="M76 62V122" stroke="var(--prop)" stroke-width="9" stroke-linecap="round"/>`;
const HT=[fig({pre:box(8,114,46),n:[50,106],p:[88,132],f:[134,154],h:[36,93],w:[80,116],m:[[84,138,11,8]],post:bar(90,114)}),fig({pre:box(8,114,46),n:[50,104],p:[95,106],f:[132,154],h:[33,98],w:[88,90],m:[[90,113,12,8]],post:bar(97,88)})];
const st={n:[100,40],p:[98,84],f:[100,154],h:[102,20]};
const HB=`<path d="M96 100V160M60 160H130M96 130L26 144" stroke="var(--prop)" stroke-width="7" fill="none" stroke-linecap="round"/><ellipse cx="98" cy="103" rx="15" ry="8" fill="var(--prop)" transform="rotate(-38 98 103)"/>`;
root.SportDessins = { db, box, ln, post, fig, front, bar, seat, back, HT, st, HB };
})(typeof window !== 'undefined' ? window : globalThis);
