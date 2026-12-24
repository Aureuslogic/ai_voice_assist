(()=>{const $=s=>document.querySelector(s),m=$('#menu'),nav=$('#nav');
document.documentElement.classList.add('js');
if(m)m.onclick=()=>m.setAttribute('aria-expanded',nav.classList.toggle('open'));
// Home page film: plays only while on screen, never for visitors who ask for less motion
const v=$('#film'),b=$('#filmbtn');
if(v){let held=matchMedia('(prefers-reduced-motion: reduce)').matches;
const play=()=>v.play().catch(()=>{}),label=()=>b.textContent=v.paused?'Play':'Pause';
const s=$('#soundbtn');if(s)s.onclick=()=>{v.muted=!v.muted;s.textContent=v.muted?'Turn sound on':'Turn sound off';s.setAttribute('aria-pressed',!v.muted);if(!v.muted){held=false;play()}};
v.onplay=v.onpause=label;
b.onclick=()=>{held=!v.paused;held?v.pause():play()};
new IntersectionObserver(([e])=>{if(!e.isIntersecting)v.pause();else if(!held)play()},{threshold:.35}).observe(v)}
// Before and after routes draw themselves once
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.style.setProperty('--off',0);io.unobserve(e.target)}}),{threshold:.4});
document.querySelectorAll('.route').forEach(p=>{const n=p.getTotalLength();p.style.setProperty('--len',n);p.style.setProperty('--off',n);io.observe(p)})}
// Inbox: open an email, choose, and see what is on file afterwards
const rows=[...document.querySelectorAll('.mail .row')];
rows.forEach(w=>{const g=$('#'+w.getAttribute('aria-controls'));
w.onclick=()=>rows.forEach(x=>{const on=x===w;x.setAttribute('aria-expanded',on);$('#'+x.getAttribute('aria-controls')).hidden=!on});
g.querySelectorAll('.pick button').forEach(p=>p.onclick=()=>{g.querySelectorAll('.pick button').forEach(x=>x.setAttribute('aria-pressed',x===p));g.querySelectorAll('[data-o]').forEach(x=>x.hidden=x.dataset.o!==p.dataset.k);w.querySelector('i').textContent=p.dataset.k})});
// Contents list on article pages follows the reader
const toc=[...document.querySelectorAll('.toc a')];
if(toc.length){const hs=toc.map(a=>$(a.getAttribute('href')));addEventListener('scroll',()=>{let i=0;hs.forEach((h,k)=>{if(h.getBoundingClientRect().top<180)i=k});toc.forEach((a,k)=>a.classList.toggle('on',k===i))},{passive:true})}
// Form against AI slider
const r=$('#vol');
if(r){const draw=()=>{const n=+r.value,a=n*10/60,c=n*6/60;$('#voln').textContent=n;$('#h1v').textContent=a.toFixed(1);$('#h2v').textContent=c.toFixed(1);$('#b1').style.width=a/83.4*100+'%';$('#b2').style.width=c/83.4*100+'%'};r.oninput=draw;draw()}
// What the queue costs, and carry the figures into the contact form
const q=[1,2,3].map(i=>$('#q'+i));
if(q[0]){const gb=n=>'£'+Math.round(n).toLocaleString('en-GB');let hrs;const calc=()=>{const [a,m,v]=q.map(x=>+x.value);hrs=a*m*5/60;const h=Math.round(hrs*2)/2;$('#o1').textContent=a;$('#o2').textContent=m;$('#o3').textContent=gb(v);$('#hrs').textContent=h;$('#yr').textContent=gb(Math.round(h*46*v/100)*100)};q.forEach(x=>x.oninput=calc);calc();
$('#carry').onclick=()=>{const t=$('#c-msg');if(!t.value||t.dataset.auto){t.value=`About ${q[0].value} requests a day need me, at roughly ${q[1].value} minutes each. That is around ${$('#hrs').textContent} hours a week. The last time it went wrong: `;t.dataset.auto=1}};$('#c-msg').addEventListener('input',e=>delete e.target.dataset.auto)}
// Preview copies never send an enquiry
if(!/(greatbusinessplatforms\.com|netlify\.app)$/.test(location.hostname))document.querySelectorAll('form[data-netlify]').forEach(f=>f.addEventListener('submit',e=>{e.preventDefault();const n=f.querySelector('.note');n.hidden=false;n.textContent='This is a preview, so nothing was sent.'}));
})();
