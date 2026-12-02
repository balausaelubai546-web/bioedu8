// BioEdu 8 — негізгі бағдарлама (ҚМЖ, тапсырмалар, ойындар, журнал, кітап)
// ============ КӨМЕКШІ ФУНКЦИЯЛАР ============
const $ = s => document.querySelector(s);
const esc = s => String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LS = {get:(k,d)=>{try{return JSON.parse(localStorage.getItem('bio8_'+k))??d}catch(e){return d}}, set:(k,v)=>{try{localStorage.setItem('bio8_'+k,JSON.stringify(v))}catch(e){alert('Сақтау мүмкін болмады')}}};
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuffle(a,r=Math.random){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const TOP = T.map(x=>({n:x[0],sec:x[1],page:x[2],title:x[3],goal:x[4],terms:x[5],brain:x[6],labs:x[7]}));
const byN = n => TOP.find(t=>t.n==n);
const yt = q => 'https://www.youtube.com/results?search_query='+encodeURIComponent(q);
const img = q => 'https://www.google.com/search?tbm=isch&q='+encodeURIComponent(q);

const defOf = term => DEFS[term] || null;
function defTerms(t){ return t.terms.filter(x=>defOf(x)).map(x=>({term:x,def:defOf(x)})); }
function poolFor(t){ // тақырып + сол бөлімнің басқа тақырыптары
 let p=defTerms(t); if(p.length<6){ TOP.filter(o=>o.sec==t.sec&&o.n!=t.n).forEach(o=>defTerms(o).forEach(d=>{if(!p.find(q=>q.term==d.term))p.push(Object.assign({extra:1},d))})) }
 return p;
}

// ============ ТАПСЫРМА ГЕНЕРАТОРЛАРЫ ============
function genMCQ(t,count=5,seed=1,hard=true){
 const r=rng(t.n*1000+seed), pool=poolFor(t), own=shuffle(pool.filter(p=>!p.extra),r), rest=shuffle(pool.filter(p=>p.extra),r);
 const items=own.concat(rest), qs=[]; let k=0;
 const otherSec=()=>{const o=shuffle(TOP.filter(x=>x.sec!=t.sec),r)[0];return o.terms[Math.floor(r()*o.terms.length)]};
 for(let i=0;qs.length<count && i<count*3;i++){
  const it=items[k%items.length]; const type=hard?i%4:i%2;
  if(type===0||type===1){ k++;
   let dis=shuffle(pool.filter(p=>p.term!==it.term),r).slice(0,3);
   while(dis.length<3){const x=otherSec();if(x!==it.term&&!dis.find(d=>d.term===x))dis.push({term:x,def:DEFS[x]||x})}
   if(type===0) qs.push({q:`«${it.def}» — бұл анықтама қай ұғымға сәйкес?`,opts:shuffle([it.term,...dis.map(d=>d.term)],r),a:it.term});
   else qs.push({q:`«${it.term}» ұғымының дұрыс анықтамасын таңдаңыз:`,opts:shuffle([it.def,...dis.map(d=>d.def)],r),a:it.def});
  } else if(type===2 && pool.length>=5){ // қате жұпты табу
   const four=shuffle(pool,r).slice(0,4), w=four[0], sw=shuffle(pool.filter(p=>!four.includes(p)),r)[0];
   const opts=four.map((p,j)=>j===0?`${p.term} — ${sw.def}`:`${p.term} — ${p.def}`);
   qs.push({q:'Қай жұп ҚАТЕ берілген?',opts:shuffle(opts,r),a:opts[0]});
  } else { // артық ұғым
   const three=shuffle(t.terms,r).slice(0,3), odd=otherSec();
   if(three.length<3||three.includes(odd)) continue;
   qs.push({q:`Қай ұғым «${t.title}» тақырыбына ЖАТПАЙДЫ?`,opts:shuffle([...three,odd],r),a:odd});
  }
 }
 return qs.slice(0,count);
}
function genMatch(t,k=5,seed=1){ const r=rng(t.n*77+seed); return shuffle(poolFor(t),r).slice(0,k); }
function genTF(t,k=5,seed=1){ const r=rng(t.n*31+seed), p=shuffle(poolFor(t),r).slice(0,k), all=poolFor(t);
 return p.map((it,i)=>{ const wrong=r()<.45 && all.length>1; const other=all.filter(x=>x.term!==it.term)[Math.floor(r()*(all.length-1))];
  return wrong&&other?{s:`${it.term} — ${other.def}`,a:false,fix:`${it.term} — ${it.def}`}:{s:`${it.term} — ${it.def}`,a:true}; }); }
function genBlank(t,k=5,seed=1){ const r=rng(t.n*13+seed); return shuffle(defTerms(t).length?defTerms(t):poolFor(t),r).slice(0,k).map(x=>({def:x.def,hint:x.term[0]+'…'+' ('+x.term.length+' әріп)',a:x.term})); }

// Деңгейлік тапсырмалар (оқу жетістігін жетілдіру)
function levelTasks(t,lvl,seed=1){
 const a=t.terms, r=rng(t.n+seed), two=shuffle(a,r).slice(0,2);
 if(lvl==='A') return {name:'А деңгейі — қолдау (білу, түсіну)',items:[
  {type:'match',title:'1. Ұғымдарды анықтамаларымен сәйкестендір.',data:genMatch(t,4,seed)},
  {type:'blank',title:'2. Анықтаманы оқып, ұғымды жаз (бірінші әрпі берілген).',data:genBlank(t,4,seed)},
  {type:'text',title:`3. Оқулықтың ${t.page}-бетіндегі суретті пайдаланып, «${a[0]}» және «${a[1]||a[0]}» ұғымдарына 1 сөйлемнен түсінік жаз.`}]};
 if(lvl==='B') return {name:'В деңгейі — бекіту (қолдану)',items:[
  {type:'mcq',title:'1. Тест (бір дұрыс жауап).',data:genMCQ(t,5,seed)},
  {type:'tf',title:'2. «Дұрыс» немесе «Бұрыс» деп белгіле. Бұрыс болса, түзет.',data:genTF(t,4,seed)},
  {type:'text',title:`3. Тірек сөздерді (${a.slice(0,5).join(', ')}) пайдаланып, тақырып бойынша 5 сөйлемнен тұратын байланысты мәтін құрастыр.`}]};
 return {name:'С деңгейі — тереңдету (талдау, жинақтау, бағалау)',items:[
  {type:'venn',title:`1. «${two[0]}» мен «${two[1]||a[0]}» ұғымдарын Венн диаграммасы арқылы салыстыр (2 ұқсастық, 3 айырмашылық).`},
  {type:'text',title:`2. Себеп-салдар: «${t.brain[0]}» сұрағына ғылыми түсініктеме бер (5–6 сөйлем, кемі 3 термин қолдан).`},
  {type:'text',title:`3. Мини-зерттеу: ${(EXPS[t.sec]||[])[0]?EXPS[t.sec][0].t+' — '+EXPS[t.sec][0].d:'тақырып бойынша бақылау жүргіз.'} Болжам → нәтиже → қорытынды жаз.`},
  {type:'text',title:`4. Кейс: Сыныптасың: «${t.brain[1]||t.brain[0]}» деп сұрады. Оған ${t.terms.slice(0,3).join(', ')} ұғымдарын қолданып, ғылыми түсіндірме жаз. Қандай тәжірибе арқылы дәлелдеуге болады?`},
  {type:'text',title:`5. Бағалау: «${t.title}» тақырыбындағы білім күнделікті өмірде қалай қолданылады? 2 мысал келтіріп, өз пікіріңді дәлелде.`}]};
}

// ============ ҚМЖ ГЕНЕРАТОРЫ ============
const PSY=["«Жүректен жүрекке» — оқушылар шеңбер бойы бір-біріне жылы тілек айтады","«Күн шуағы» — әр оқушы бүгінгі көңіл-күйін бір сөзбен айтады","«Сәлемдесу әліппесі» — оқушылар бір-бірімен ым-ишара арқылы амандасады","«Мен бүгін...» — оқушылар «Мен бүгін ... боламын» деп сөйлемді аяқтайды","«Тілек ағашы» — оқушылар стикерге бір тілек жазып, тақтаға жапсырады"];
const HWQ=["«Отбасы – шағын тексеріс тобы»: сұрақтарын ауызша сұрап","Wordwall «Карусель» ойыны арқылы алдыңғы тақырыптың ұғымдарын сұрап","«Ыстық орындық» әдісі арқылы алдыңғы тақырып бойынша 4–5 сұрақ қойып","«Сұрақтар шынжыры» әдісімен (оқушылар бір-біріне сұрақ қояды)"];
const GROUPM=[
 {n:'Тарсия',d:'Әр топқа тарсия (үшбұрыш пазл) беріледі: үшбұрыштың қырларында ұғым мен анықтама жазылған, оқушылар сәйкестендіріп, тұтас фигура құрастырады.',res:'Тарсия үлгісі (үшбұрыш қиындылар, ұғым↔анықтама)'},
 {n:'Кластер',d:'Әр топ өз бөлігі бойынша ортасында негізгі ұғым тұрған кластер құрастырып, қорғайды.',res:'ақ парақ, маркер, оқулық'},
 {n:'Викторина «Кім жылдам?»',d:'Мұғалім Kahoot/Quizizz викторинасын іске қосады, топтар кезекпен жауап береді.',res:'Quizizz: https://quizizz.com, Kahoot: https://kahoot.com'},
 {n:'INSERT кестесі',d:'Топтар оқулық мәтінін оқып, «V – білемін, + – жаңа, – – келіспеймін, ? – сұрағым бар» белгілерімен кестеге түсіреді.',res:'INSERT кестесінің үлгісі, оқулық'},
 {n:'«Галереяны аралау»',d:'Әр топ өз бөлігі бойынша сызба-инфографика жасап, қабырғаға іледі; топтар кезекпен аралап, стикермен пікір қалдырады.',res:'А3 парақ, стикерлер, маркер'},
 {n:'«Жигсо (Ажурлы ара)»',d:'Әр топ мүшесі тақырыптың бір бөлігін оқып, «сарапшылар тобында» талқылап, өз тобына түсіндіреді.',res:'Оқулық мәтінінің бөліктері'}];
const REFL=[
 {n:'«Бағдаршам»',d:'Жасыл – бәрін түсіндім; сары – сұрағым бар; қызыл – көмек керек. Оқушылар түсті стикерді тақтаға жапсырады.',img:'🟢🟡🔴'},
 {n:'«Нысана»',d:'Оқушылар нысанаға нүкте қояды: ортаға жақын — тақырыпты толық меңгердім.',img:'🎯'},
 {n:'«Білім ағашы»',d:'Жасыл жапырақ — түсіндім, сары — ішінара, қызыл — түсінбедім; ағашқа жапсырады.',img:'🌳'},
 {n:'«Смайликтер»',d:'Оқушылар өз көңіл-күйіне сай смайликті таңдап, бір сөйлеммен себебін айтады.',img:'😀 🙂 😐'}];
const HOMEW=[
 t=>`«${t.title}» тақырыбына шығармашылық эссе жазу (150–200 сөз): «${t.brain[0]}» сұрағына жауап беріп, кемі 4 тірек сөзді қолдану.`,
 t=>`«${t.terms[0]}» ұғымына синквейн құрастыру және тақырып бойынша А4 форматында инфографика (постер) жасау.`,
 t=>`Ізденушілік тапсырма: ${(EXPS[t.sec]||[{t:'бақылау',d:'тақырып бойынша үйде бақылау жүргізу'}])[0].t} — ${(EXPS[t.sec]||[{d:''}])[0].d} Нәтижесін суретке түсіріп, 5 сөйлем қорытынды жазу.`,
 t=>`«${t.title}» тақырыбы бойынша қызықты ғылыми дерек (факт) тауып, оны дәлелдейтін 1 минуттық баяндама (немесе қысқа видео) дайындау.`];

function kmzh(o){
 const t=byN(o.n), r=rng(t.n*7+(o.seed||1)), prev=byN(t.n-1);
 const lab=(t.labs||[])[0]; const L=lab!=null?LABS[lab]:null;
 const gm=GROUPM[(t.n+(o.seed||1))%GROUPM.length], rf=REFL[(t.n+(o.seed||0))%REFL.length];
 const psy=PSY[(t.n+(o.seed||0))%PSY.length], hwq=HWQ[t.n%HWQ.length];
 const match=genMatch(t,5,o.seed||1), mcq=genMCQ(t,5,o.seed||1);
 const thirds=[[],[],[]]; t.terms.forEach((x,i)=>thirds[i%3].push(x));
 const code=o.code?`${esc(o.code)} – `:'';
 const four=shuffle(t.terms,r).slice(0,4);
 const v=esc(o.value||VALUES[new Date(o.date||Date.now()).getMonth()+1]||'');
 let pairBlock, indBlock;
 const descMatch = match.map(m=>`- «${esc(m.term)}» ұғымын анықтамасымен дұрыс сәйкестендіреді (1б)`).join('<br>');
 const actMatch = match.map(m=>`- «${esc(m.term)}» ұғымын анықтамасымен дұрыс сәйкестендіреді;`).join('<br>');
 const descMcq = mcq.map((q,i)=>`- ${i+1}-тест сұрағына дұрыс жауап береді (1б)`).join('<br>');
 if(L){
   const st=L.steps.slice(0,4);
   pairBlock={time:'9 мин',name:`(ЖҚ) Зертханалық жұмыс: «${esc(L.t)}»`,
    teach:`Оқушыларды жұпқа бөліп, қауіпсіздік ережесін еске салады. Нұсқаулық береді:<br>${st.map((s,i)=>`${i+1}) ${esc(s)}`).join('<br>')}<br>Қорытынды сұрақ: ${esc(L.q)}`,
    stud:'Оқушылар:<br>'+st.map(s=>'- '+esc(s.replace(/ңдар\.?$/,'йды').replace(/ңдер\.?$/,'йді'))).join('<br>')+'<br>- қорытынды сұраққа дұрыс жауап береді',
    eval:`Дескриптор – ${st.length+1} балл:<br>${st.map((s,i)=>`- ${i+1}-қадамды дұрыс орындағаны үшін (1б)`).join('<br>')}<br>- Қорытынды сұраққа дәлелді жауап бергені үшін (1б)`,
    res:`Құралдар: ${esc(L.need)}<br>Оқулық, ${L.p}-бет, зертханалық жұмыс нұсқаулығы`};
   indBlock={time:'5 мин',name:'(Ж) Жеке жұмыс: тест',score:mcq.length};
 } else {
   pairBlock={time:'6 мин',name:'(ЖҚ) Жұптық жұмыс: «Сәйкестендір»',
    teach:'Жұптарға жұмыс парағын таратады: ұғымдарды анықтамаларымен сәйкестендіру (Қосымша 1).',
    stud:'Оқушылар:<br>'+actMatch, eval:`Дескриптор – ${match.length} балл:<br>`+descMatch,
    res:'Жұмыс парағы (Қосымша 1)<br>Wordwall «Сәйкестендіру» нұсқасы: https://wordwall.net/kk'};
   indBlock={time:'5 мин',name:'(Ж) Жеке жұмыс: тест',score:mcq.length};
 }
 const pairScore = L ? L.steps.slice(0,4).length+1 : match.length;
 const total = pairScore + mcq.length;
 const rows=[];
 const row=(st,teach,stud,ev,res)=>rows.push(`<tr><td>${st}</td><td>${teach}</td><td>${stud}</td><td>${ev}</td><td>${res}</td></tr>`);
 row('<b>Сабақтың басы</b><br>I. Ұйымдастыру кезеңі<br>1 мин','Оқушылармен амандасып, түгендейді. Сабаққа дайындығын тексереді.','Оқушылар мұғаліммен амандасады, сабаққа дайындалады.','ҚБ: мадақтау','');
 row('Психологиялық ахуал<br>2 мин',esc(psy)+'.','Оқушылар жаттығуға белсенді қатысып, жағымды көңіл-күй орнатады.','ҚБ: «Жарайсың!», мадақтау','Тренинг үлгісі, музыка');
 row('Үй тапсырмасын сұрау (Ұ)<br>2 мин',`${hwq} тексереді${prev?` (§${prev.n}. ${esc(prev.title)})`:''}.`,'Оқушылар өткен тақырып бойынша сұрақтарға жауап береді.','ҚБ: «Бас бармақ» әдісі','Wordwall «Карусель»: https://wordwall.net/kk');
 row('Тақырыпты ашу<br>1 мин',`Тақтада 4 сурет көрсетеді: ${four.map(esc).join(', ')}. Суреттерге қарап бүгінгі тақырыпты болжауды ұсынады.`,'Оқушылар суреттердегі ортақ байланысты тауып, тақырыпты анықтайды.','ҚБ: мадақтау',`Суреттер (4 сурет):<br>${four.map(x=>`<a href="${img('биология '+x)}" target="_blank">${esc(x)} (сурет)</a>`).join('<br>')}`);
 row('Сабақтың мақсатымен таныстыру<br>1 мин',`Тақырыпты жазғызып, сабақ мақсатын таныстырады: ${esc(t.goal)}.`,'Оқушылар дәптерге күнін, тақырыпты жазады.','','Оқулық, '+t.page+'-бет');
 row('(Ұ) «Миға шабуыл»<br>3 мин','Сұрақтар қояды:<br>'+t.brain.map((q,i)=>`${i+1}. ${esc(q)}`).join('<br>'),'Оқушылар өз ойларын айтып, болжам жасайды.','ҚБ: «Екі жұлдыз, бір тілек»','Слайд/презентация');
 row('<b>Сабақтың ортасы</b><br>Жаңа білімді меңгеру<br>7 мин',`Видеоролик көрсетеді, кейін тақырыпты түсіндіреді. Негізгі ұғымдар:<br>${t.terms.map(x=>'- '+esc(x)+(defOf(x)?': '+esc(defOf(x)):'')).join('<br>')}`,'Оқушылар видеоны көріп, тыңдап, негізгі ұғымдарды дәптерге жазады.','ҚБ: кері байланыс',`Видео сабақ: <a href="${yt('8 сынып биология '+t.title)}" target="_blank">YouTube: ${esc(t.title)}</a><br>3D модель: <a href="https://www.mozaweb.com/kk" target="_blank">Mozaik3D (mozaweb.com)</a><br>Оқулық: §${t.n}, ${t.page}-бет`);
 row(`(Т) Топтық жұмыс: «${gm.n}»<br>8 мин`,`Сыныпты 3 топқа бөледі.<br>${esc(gm.d)}<br>1-топ: ${thirds[0].map(esc).join(', ')}<br>2-топ: ${thirds[1].map(esc).join(', ')}<br>3-топ: ${thirds[2].map(esc).join(', ')}`,'Оқушылар топпен бірлесіп тапсырманы орындайды, нәтижесін қорғайды.','ҚБ: өзара бағалау «Екі жұлдыз, бір тілек», «Үш шапалақ»',esc(gm.res));
 row(`${pairBlock.name}<br>${pairBlock.time}`,pairBlock.teach,pairBlock.stud,pairBlock.eval,pairBlock.res);
 row(`${indBlock.name}<br>${indBlock.time}`,'Әр оқушыға 5 сұрақтан тұратын тест береді (Қосымша 2). Онлайн нұсқасы: сайттағы «Оқушыға» бөлімі.','Оқушылар:<br>'+mcq.map((q,i)=>`- ${i+1}-сұраққа дұрыс жауап береді;`).join('<br>'),`Дескриптор – ${mcq.length} балл:<br>`+descMcq,'Тест парағы (Қосымша 2)<br>Quizizz: https://quizizz.com');
 if(!L) row('Сергіту сәті<br>2 мин','«Дұрыс болса — отыр, бұрыс болса — тұр» ойыны: мұғалім тақырып бойынша пікірлер айтады.','Оқушылар қозғалыс арқылы жауап береді.','ҚБ: мадақтау','');
 row('Бекіту<br>'+(L?'4':'2')+' мин','Жауаптарды бірге тексеріп, жиі жіберілген қателерді талдайды. Жалпы балл есептеледі: максимум '+total+' балл.','Оқушылар жауаптарын тексеріп, қателерін түзетеді.','ҚБ: кері байланыс','');
 row('<b>Сабақтың соңы</b><br>Рефлексия<br>2 мин',`${rf.n}: ${esc(rf.d)}`,'Оқушылар сабақтан алған әсерін бағалайды.','ҚБ',`${rf.img} ${rf.n} үлгісі (сурет/стикерлер)`);
 row('Үй тапсырмасы<br>1 мин',esc(HOMEW[(t.n+(o.seed||0))%HOMEW.length](t))+`<br>Оқулық: §${t.n} оқу.`,'Оқушылар үй тапсырмасын күнделікке жазады.','','Оқулық, '+t.page+'-бет');

 const head=`<table><tr><td style="width:30%"><b>Бөлім:</b></td><td>${t.sec}-бөлім. ${esc(SECTIONS[t.sec])}</td></tr>
 <tr><td><b>Педагогтың аты-жөні:</b></td><td>${esc(o.teacher||'')}</td></tr>
 <tr><td><b>Күні:</b></td><td>${esc(o.date?o.date.split('-').reverse().join('.'):'')}</td></tr>
 <tr><td><b>Сынып:</b> ${esc(o.cls||'8')}</td><td><b>Қатысушылар саны:</b> ${esc(o.present||'')} &nbsp;&nbsp; <b>Қатыспағандар саны:</b> ${esc(o.absent||'0')}</td></tr>
 <tr><td><b>Сабақтың тақырыбы:</b></td><td>§${t.n}. ${esc(t.title)}${L?(typeof lab==='number'?'. Зертханалық жұмыс №'+lab:'. №'+String(lab).slice(1)+' модельдеу'):''}</td></tr>
 <tr><td><b>Осы сабақта қол жеткізілетін оқу мақсаттары:</b></td><td>${code}${esc(t.goal.charAt(0).toLowerCase()+t.goal.slice(1))}</td></tr>
 <tr><td><b>Сабақтың мақсаты:</b></td><td><b>Барлығы:</b> ${esc(t.terms.slice(0,3).join(', '))} ұғымдарын білу және анықтамасын айту;<br><b>Көпшілігі:</b> тақырыптағы құрылымдар мен олардың қызметі арасындағы байланысты түсіну және түсіндіре білу;<br><b>Кейбірі:</b> алған білімін салыстыру, талдау арқылы өмірлік жағдаяттарда қолдануды үйрену.</td></tr>
 <tr><td><b>Құндылықтар:</b></td><td>${v}</td></tr>
 <tr><td><b>Апта дәйексөзі:</b></td><td>${esc(o.quote||'')}</td></tr></table>`;
 const body=`<h3 style="text-align:center;font-family:'Times New Roman';color:#000">Сабақтың барысы</h3><table><tr><th>Сабақтың кезеңі/ уақыты</th><th>Мұғалімнің әрекеті</th><th>Оқушының әрекеті</th><th>Бағалау</th><th>Ресурстар</th></tr>${rows.join('')}</table>`;
 const app1=`<h3 style="font-family:'Times New Roman';color:#000">Қосымша 1. Жұмыс парағы: «Сәйкестендір»</h3><table><tr><th>Ұғым</th><th>Анықтама</th></tr>${(()=>{const d=shuffle(match.map(m=>m.def),r);return match.map((m,i)=>`<tr><td>${i+1}. ${esc(m.term)}</td><td>${String.fromCharCode(1040+i)}) ${esc(d[i])}</td></tr>`).join('')})()}</table>`;
 const app2=`<h3 style="font-family:'Times New Roman';color:#000">Қосымша 2. Тест</h3>`+mcq.map((q,i)=>`<p>${i+1}. ${esc(q.q)}<br>${q.opts.map((x,j)=>`${'ABCD'[j]}) ${esc(x)}`).join('<br>')}</p>`).join('')+`<p><i>Жауап кілті: ${mcq.map((q,i)=>`${i+1}–${'ABCD'[q.opts.indexOf(q.a)]}`).join(', ')}</i></p>`;
 return `<h3 style="text-align:center;font-family:'Times New Roman';color:#000">Қысқа мерзімді жоспар</h3>`+head+body+(L?'':app1)+app2;
}

// ============ ФАЙЛ ЖҮКТЕУ (Word .docx, CSV, JSON) ============
let DL=null; try{ if(window.claude&&window.claude.use) window.claude.use('downloads').then(d=>{DL=d}).catch(()=>{}) }catch(e){}
async function saveFile(name,data,mime){
 if(DL){ try{ await DL.save({filename:name,data}); return; }
  catch(e){ const c=e&&e.code; if(c==='declined')return; if(c==='rate_limited'){alert('Сәл күтіп, қайта басыңыз.');return}
   if(c==='host_unavailable'){alert('Бұл қолданбада файл сақталмайды. Сайтты браузерде немесе компьютерде ашыңыз.');return} } }
 const b=data instanceof Blob?data:new Blob([data],{type:mime||'application/octet-stream'}); const a=document.createElement('a');
 a.href=URL.createObjectURL(b); a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
// Қарапайым ZIP (сығусыз) — .docx жасау үшін
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(u){let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=CRC[(c^u[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
function zip(files){ const enc=new TextEncoder(), parts=[], cen=[]; let off=0;
 for(const [name,text] of files){ const nm=enc.encode(name), d=enc.encode(text), c=crc32(d);
  const h=new DataView(new ArrayBuffer(30)); h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);
  h.setUint32(14,c,true);h.setUint32(18,d.length,true);h.setUint32(22,d.length,true);h.setUint16(26,nm.length,true);
  parts.push(new Uint8Array(h.buffer),nm,d);
  const ch=new DataView(new ArrayBuffer(46)); ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,0x0800,true);
  ch.setUint32(16,c,true);ch.setUint32(20,d.length,true);ch.setUint32(24,d.length,true);ch.setUint16(28,nm.length,true);ch.setUint32(42,off,true);
  cen.push(new Uint8Array(ch.buffer),nm); off+=30+nm.length+d.length; }
 const cs=cen.reduce((a,b)=>a+b.length,0), e=new DataView(new ArrayBuffer(22)); e.setUint32(0,0x06054b50,true);
 e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
 return new Blob([...parts,...cen,new Uint8Array(e.buffer)],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}); }
function xmlEsc(t){return t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
// HTML → нағыз Word (WordprocessingML)
function html2docx(html,portrait){
 const dom=new DOMParser().parseFromString('<body>'+html+'</body>','text/html').body;
 const run=(t,f)=>t?`<w:r><w:rPr>${f.b?'<w:b/>':''}${f.i?'<w:i/>':''}</w:rPr><w:t xml:space="preserve">${xmlEsc(t)}</w:t></w:r>`:'';
 const para=(runs,o={})=>`<w:p><w:pPr>${o.c?'<w:jc w:val="center"/>':''}${o.ind?'<w:ind w:firstLine="567"/>':''}</w:pPr>${runs}</w:p>`;
 function inline(node,f,out){ // out: массив абзацтар (әрқайсысы runs жолы)
  for(const n of node.childNodes){
   if(n.nodeType===3){const t=n.textContent.replace(/\s+/g,' ');if(t.trim()||out[out.length-1])out[out.length-1]+=run(t,f);continue}
   if(n.nodeType!==1)continue; const tg=n.tagName;
   if(n.classList&&n.classList.contains('ans')&&!document.body.classList.contains('showans'))continue;
   if(tg==='BR'){out.push('');continue}
   if(tg==='SVG'||tg==='svg'){out.push(run('[Венн диаграммасы: екі қиылысқан шеңбер сызыңыз]',{i:1}));continue}
   if(['P','DIV','LI','H3','H2','OL','UL'].includes(tg)){if(out[out.length-1])out.push('');inline(n,f,out);out.push('');continue}
   inline(n,{b:f.b||tg==='B'||tg==='STRONG'||tg==='TH',i:f.i||tg==='I'||tg==='EM'},out);
  }
  return out;}
 const paras=(node,f,o)=>inline(node,f,['']).filter((x,i,a)=>x||a.length===1).map(r=>para(r,o)).join('')||para('');
 let body='';
 for(const n of dom.childNodes){
  if(n.nodeType===3){if(n.textContent.trim())body+=para(run(n.textContent.trim(),{}),{ind:1});continue}
  if(n.nodeType!==1)continue;
  if(n.tagName==='TABLE'){
   body+='<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>'+['top','left','bottom','right','insideH','insideV'].map(x=>`<w:${x} w:val="single" w:sz="4" w:space="0" w:color="000000"/>`).join('')+'</w:tblBorders><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr>';
   for(const tr of n.querySelectorAll('tr')){body+='<w:tr>';for(const td of tr.children){const cs=+td.getAttribute('colspan')||1;body+=`<w:tc><w:tcPr>${cs>1?`<w:gridSpan w:val="${cs}"/>`:''}</w:tcPr>${paras(td,{b:td.tagName==='TH'},{c:td.tagName==='TH'})}</w:tc>`}body+='</w:tr>'}
   body+='</w:tbl>'+para('');continue}
  if(n.tagName.toLowerCase()==='svg'){body+=para(run('[Венн диаграммасы: екі қиылысқан шеңбер сызыңыз]',{i:1}));continue}
  const h=/^H\d$/.test(n.tagName), c=h||n.style.textAlign==='center';
  body+=paras(n,{b:h},{c,ind:!c&&!h});
 }
 const pg=portrait?'<w:pgSz w:w="11906" w:h="16838"/>':'<w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/>';
 return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr>${pg}<w:pgMar w:top="567" w:right="567" w:bottom="567" w:left="567" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>`;
}
function downloadWord(html,name,portrait){
 const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main', R='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
 const files=[
  ['[Content_Types].xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/></Types>`],
  ['_rels/.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="word/document.xml"/></Relationships>`],
  ['word/_rels/document.xml.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/styles" Target="styles.xml"/><Relationship Id="rId2" Type="${R}/settings" Target="settings.xml"/></Relationships>`],
  ['word/styles.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="${W}"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman"/><w:color w:val="000000"/><w:sz w:val="28"/><w:szCs w:val="28"/><w:lang w:val="kk-KZ"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults></w:styles>`],
  ['word/settings.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings xmlns:w="${W}"><w:hideSpellingErrors/><w:hideGrammaticalErrors/></w:settings>`],
  ['word/document.xml',html2docx(html,portrait)]];
 saveFile(name.replace(/[\\/:*?"<>|«»]/g,'')+'.docx',zip(files));
}

// ============ КІТАП (PDF) — IndexedDB ============
const IDB={db:null,open(){return new Promise((res,rej)=>{if(this.db)return res(this.db);const q=indexedDB.open('bio8',1);q.onupgradeneeded=()=>q.result.createObjectStore('f');q.onsuccess=()=>{this.db=q.result;res(this.db)};q.onerror=()=>rej(q.error)})},
 async put(k,v){const d=await this.open();return new Promise((res,rej)=>{const tx=d.transaction('f','readwrite');tx.objectStore('f').put(v,k);tx.oncomplete=res;tx.onerror=()=>rej(tx.error)})},
 async get(k){const d=await this.open();return new Promise(res=>{const q=d.transaction('f').objectStore('f').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>res(null)})}};
let BOOKURL=null;
async function bookUrl(){ if(BOOKURL) return BOOKURL;
 try{const b=await IDB.get('book'); if(b){BOOKURL=URL.createObjectURL(b);return BOOKURL}}catch(e){}
 try{const r=await fetch('book.pdf',{method:'HEAD'}); if(r.ok){BOOKURL='book.pdf';return BOOKURL}}catch(e){}
 return null; }
async function openBook(page){ const u=await bookUrl(); if(!u){ if(confirm('Кітап әлі жүктелмеген. «Кітап» бөліміне өтіп, PDF файлды жүктейсіз бе?')) go('book'); return; }
 go('book',{page}); }

// ============ НАВИГАЦИЯ ============
const VIEWS=[['home','🏠 Басты'],['topics','📚 Тақырыптар'],['kmzh','📝 ҚМЖ құрастыру'],['tasks','🧩 Тапсырмалар'],['games','🎮 Ойындар'],['labs','🔬 Тәжірибелер'],['students','👥 Оқушылар'],['learn','🎓 Оқушыға'],['book','📖 Кітап']];
let STATE={view:'home',p:{}};
function go(v,p={}){STATE={view:v,p};location.hash=v+(p.n?'/'+p.n:'');render();window.scrollTo(0,0)}
function navDraw(){ $('#nav').innerHTML=VIEWS.map(([k,l])=>`<button class="${STATE.view==k?'on':''}" onclick="go('${k}')">${l}</button>`).join('') }
function topicSelect(id,sel){ let h=`<select id="${id}">`; for(const s in SECTIONS){h+=`<optgroup label="${s}-бөлім. ${esc(SECTIONS[s])}">`+TOP.filter(t=>t.sec==s).map(t=>`<option value="${t.n}" ${t.n==sel?'selected':''}>§${t.n}. ${esc(t.title)}</option>`).join('')+'</optgroup>'} return h+'</select>'; }
function render(){ navDraw(); const f=VIEWS_FN[STATE.view]||VIEWS_FN.home; $('#app').innerHTML=''; f(STATE.p); }

const VIEWS_FN={};
// ---------- БАСТЫ ----------
VIEWS_FN.home=()=>{
 const st=LS.get('classes',{}), sc=LS.get('scores',[]), nSt=Object.values(st).reduce((a,b)=>a+b.length,0);
 $('#app').innerHTML=`<div class="card"><h2>Қош келдіңіз!</h2>
 <p>Бұл платформа 8-сынып «Биология» оқулығының (14 бөлім, 60 тақырып, 14 зертханалық жұмыс, 2 модельдеу) негізінде құрылған. Мұнда ҚМЖ-ны бір батырмамен жасап, Word-қа жүктей аласыз, деңгейлік тапсырма парақтарын басып шығарасыз, оқушылар тізімін жүргізіп, олардың нәтижесін бақылайсыз.</p>
 <div class="row"><div class="card" style="margin:0"><b style="font-size:26px">60</b><div class="mut">тақырып</div></div><div class="card" style="margin:0"><b style="font-size:26px">16</b><div class="mut">зертханалық жұмыс/модельдеу</div></div><div class="card" style="margin:0"><b style="font-size:26px">${nSt}</b><div class="mut">оқушы</div></div><div class="card" style="margin:0"><b style="font-size:26px">${sc.length}</b><div class="mut">бағалау жазбасы</div></div></div></div>
 <div class="card"><h3>Жылдам бастау</h3><label>Тақырып</label>${topicSelect('hq',1)}
 <div style="margin-top:8px"><button class="btn" onclick="go('kmzh',{n:+$('#hq').value})">📝 ҚМЖ жасау</button><button class="btn o" onclick="go('tasks',{n:+$('#hq').value})">🧩 Тапсырмалар</button><button class="btn o" onclick="go('topic',{n:+$('#hq').value})">📚 Тақырып беті</button><button class="btn o" onclick="go('learn',{n:+$('#hq').value})">🎓 Оқушыға тест</button><button class="btn o" onclick="go('games',{n:+$('#hq').value})">🎮 Тақта ойындары</button></div></div>
 <div class="card"><h3>Баптаулар</h3><div class="row"><div><label>Педагогтың аты-жөні</label><input id="sT" value="${esc(LS.get('set',{}).teacher||'')}"></div><div><label>Мектеп</label><input id="sS" value="${esc(LS.get('set',{}).school||'')}"></div></div>
 <button class="btn g" style="margin-top:8px" onclick="LS.set('set',{teacher:$('#sT').value,school:$('#sS').value});alert('Сақталды')">Сақтау</button>
 <button class="btn o" onclick="backup()">💾 Барлық деректерді сақтық көшірмеге жүктеу</button><label class="btn o" style="width:auto">📂 Көшірмеден қалпына келтіру<input type="file" accept=".json" style="display:none" onchange="restore(this.files[0])"></label>
 <p class="mut">Деректер (оқушылар, бағалар, ҚТЖ кодтары) осы браузерде сақталады. Басқа құрылғыға көшіру үшін сақтық көшірмені пайдаланыңыз.</p></div>`;
};
function backup(){const d={};for(const k of ['classes','scores','codes','set','quotes'])d[k]=LS.get(k,null);saveFile('bioedu8-backup.json',JSON.stringify(d),'application/json')}
function restore(f){if(!f)return;f.text().then(s=>{const d=JSON.parse(s);for(const k in d)if(d[k]!=null)LS.set(k,d[k]);alert('Қалпына келтірілді');render()})}

// ---------- ТАҚЫРЫПТАР ----------
VIEWS_FN.topics=()=>{
 let h=`<div class="card"><h2>Оқулық тақырыптары</h2><input id="q" placeholder="🔍 Тақырып не термин бойынша іздеу..." oninput="filterT()"></div><div id="tl"></div>`;
 $('#app').innerHTML=h; filterT();
};
function filterT(){ const q=($('#q')?.value||'').toLowerCase(); let h='';
 for(const s in SECTIONS){ const ts=TOP.filter(t=>t.sec==s&&(!q||(t.title+' '+t.terms.join(' ')).toLowerCase().includes(q))); if(!ts.length)continue;
  h+=`<h3>${s}-бөлім. ${esc(SECTIONS[s])}</h3><div class="grid">`+ts.map(t=>`<div class="tile" onclick="go('topic',{n:${t.n}})"><b>§${t.n}. ${esc(t.title)}</b><span class="tag">${t.page}-бет</span>${t.labs.map(l=>`<span class="tag lab">${typeof l==='number'?'№'+l+' зертханалық':l.replace('М','№')+' модельдеу'}</span>`).join('')}</div>`).join('')+'</div>'; }
 $('#tl').innerHTML=h||'<p class="mut">Ештеңе табылмады.</p>'; }

VIEWS_FN.topic=({n})=>{ const t=byN(n||1); const codes=LS.get('codes',{});
 const defs=t.terms.map(x=>`<tr><td><b>${esc(x)}</b></td><td>${esc(defOf(x)||'— (оқулық мәтінінен қараңыз)')}</td></tr>`).join('');
 $('#app').innerHTML=`<div class="card"><span class="tag">${t.sec}-бөлім. ${esc(SECTIONS[t.sec])}</span><h2>§${t.n}. ${esc(t.title)}</h2>
 <p><b>Оқу мақсаты (оқулық бойынша):</b> ${esc(t.goal)}</p>
 <div class="flex"><label style="margin:0">ҚТЖ коды:</label><input id="cd" style="max-width:160px" placeholder="мыс. 8.1.2.1" value="${esc(codes[t.n]||'')}"><button class="btn s" onclick="const c=LS.get('codes',{});c[${t.n}]=$('#cd').value.trim();LS.set('codes',c);alert('Сақталды — ҚМЖ-ға автоматты қойылады')">Сақтау</button></div>
 <p class="mut">ҚТЖ кодын мектебіңіздің бекітілген ҚТЖ-сынан бір рет енгізсеңіз, ол барлық ҚМЖ-ға өзі қойылады.</p>
 <div><button class="btn" onclick="go('kmzh',{n:${t.n}})">📝 ҚМЖ жасау</button><button class="btn o" onclick="go('tasks',{n:${t.n}})">🧩 Тапсырма парағы</button><button class="btn o" onclick="go('learn',{n:${t.n}})">🎓 Оқушыға тест</button><button class="btn o" onclick="go('games',{n:${t.n}})">🎮 Тақта ойындары</button><button class="btn o" onclick="openBook(${t.page})">📖 Кітаптан ашу (${t.page}-бет)</button><a class="btn o" target="_blank" href="${yt('8 сынып биология '+t.title)}">▶️ Видео сабақ</a></div></div>
 <div class="card"><h3>Миға шабуыл сұрақтары</h3><ol>${t.brain.map(q=>`<li>${esc(q)}</li>`).join('')}</ol>
 <h3>Тірек сөздер және анықтамалар</h3><table class="t">${defs}</table></div>
 ${t.labs.map(l=>labCard(l)).join('')}
 <div class="card"><h3>Тақырыпқа кіріктіретін тәжірибелер</h3>${(EXPS[t.sec]||[]).map(e=>`<p><b>🧪 ${esc(e.t)}</b><br><span class="mut">Керекті құрал: ${esc(e.m)}</span><br>${esc(e.d)}</p>`).join('')}</div>`;
};
function labCard(l){ const L=LABS[l]; if(!L)return''; return `<div class="card"><h3>🔬 ${typeof l==='number'?'№'+l+' зертханалық жұмыс':''} ${esc(L.t)}</h3><p class="mut">Оқулық, ${L.p}-бет · Құралдар: ${esc(L.need)}</p><ol>${L.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol><p><b>Қорытынды сұрақ:</b> ${esc(L.q)}</p><button class="btn s o" onclick="openBook(${L.p})">📖 Кітаптан ашу</button></div>`; }

// ---------- ҚМЖ ----------
VIEWS_FN.kmzh=({n})=>{ const s=LS.get('set',{}); const today=new Date().toISOString().slice(0,10); const m=new Date().getMonth()+1;
 $('#app').innerHTML=`<div class="card noprint"><h2>ҚМЖ құрастыру</h2>
 <div class="row"><div style="grid-column:1/-1"><label>Тақырып</label>${topicSelect('kn',n||1)}</div>
 <div><label>Педагог</label><input id="kt" value="${esc(s.teacher||'')}"></div><div><label>Күні</label><input id="kd" type="date" value="${today}"></div>
 <div><label>Сынып</label><input id="kc" value="8 «А»"></div><div><label>Қатысушылар саны</label><input id="kp" type="number" value=""></div><div><label>Қатыспағандар</label><input id="ka" type="number" value="0"></div>
 <div><label>ҚТЖ коды</label><input id="kcode" placeholder="мыс. 8.1.2.1"></div>
 <div style="grid-column:1/-1"><label>Құндылық (Біртұтас тәрбие)</label><input id="kv" value="${esc(VALUES[m]||'')}"></div>
 <div style="grid-column:1/-1"><label>Апта дәйексөзі</label><input id="kq" value="${esc(LS.get('quotes',{})[today.slice(0,7)]||'')}" placeholder="Апта дәйексөзін енгізіңіз"></div></div>
 <div style="margin-top:10px"><button class="btn" onclick="mkK(1)">⚙️ ҚМЖ жасау</button><button class="btn o" onclick="mkK(++KSEED)">🔄 Басқа нұсқа</button><button class="btn g" onclick="downloadWord($('#kmzh').innerHTML,'ҚМЖ §'+$('#kn').value)">⬇️ Word-қа жүктеу</button><button class="btn o" onclick="window.print()">🖨 Басып шығару</button></div>
 <p class="mut">Дайын ҚМЖ-ны төмендегі терезеде тікелей түзетуге болады (мәтінді басып, жазыңыз), содан кейін Word-қа жүктеңіз. Word файл альбомдық форматта, Times New Roman 14, өрістері 1 см.</p></div>
 <div id="kmzh" contenteditable="true"></div>`;
 $('#kn').onchange=()=>{ $('#kcode').value=LS.get('codes',{})[$('#kn').value]||''; mkK(1) };
 $('#kcode').value=LS.get('codes',{})[n||1]||''; mkK(1);
};
let KSEED=1;
function mkK(seed){ KSEED=seed; const q=LS.get('quotes',{}); q[$('#kd').value.slice(0,7)]=$('#kq').value; LS.set('quotes',q);
 if($('#kcode').value.trim()){const c=LS.get('codes',{});c[$('#kn').value]=$('#kcode').value.trim();LS.set('codes',c)}
 $('#kmzh').innerHTML=kmzh({n:+$('#kn').value,teacher:$('#kt').value,date:$('#kd').value,cls:$('#kc').value,present:$('#kp').value,absent:$('#ka').value,code:$('#kcode').value.trim(),value:$('#kv').value,quote:$('#kq').value,seed}); }

// ---------- ТАПСЫРМАЛАР ----------
VIEWS_FN.tasks=({n,lvl})=>{
 $('#app').innerHTML=`<div class="card noprint"><h2>Тапсырмалар банкі және жетілдіру тапсырмалары</h2>
 <div class="row"><div style="grid-column:span 2"><label>Тақырып</label>${topicSelect('tn',n||1)}</div><div><label>Түрі</label><select id="tl2">
 <option value="all">Толық жұмыс парағы (барлық түрі)</option><option value="A" ${lvl=='A'?'selected':''}>Жетілдіру: А деңгейі (қолдау)</option><option value="B" ${lvl=='B'?'selected':''}>Жетілдіру: В деңгейі (бекіту)</option><option value="C" ${lvl=='C'?'selected':''}>Жетілдіру: С деңгейі (тереңдету)</option><option value="bjb">ТЖБ/БЖБ үлгісі (10 балл)</option></select></div></div>
 <div style="margin-top:8px"><button class="btn" onclick="mkW(1)">⚙️ Жасау</button><button class="btn o" onclick="mkW(++WSEED)">🔄 Басқа нұсқа</button><button class="btn o" onclick="document.body.classList.toggle('showans')">🔑 Жауаптарды көрсету/жасыру</button><button class="btn g" onclick="downloadWord($('#ws').innerHTML,'Тапсырма §'+$('#tn').value,true)">⬇️ Word</button><button class="btn o" onclick="window.print()">🖨 Басып шығару</button></div>
 <p class="mut">Деңгейлер: А — оқу жетістігі төмен оқушыға (қолдау), В — орташа (бекіту), С — жоғары (тереңдету). «Оқушылар» бөлімі нәтижеге қарай деңгейді автоматты ұсынады.</p></div>
 <div class="ws" id="ws"></div>`;
 $('#tn').onchange=$('#tl2').onchange=()=>mkW(1); mkW(1);
};
let WSEED=1;
function renderItem(it,i){ let h=`<p><b>${esc(it.title)}</b></p>`;
 if(it.type==='match'){const d=shuffle(it.data.map(x=>x.def),rng(i+WSEED));h+=`<table><tr><th>Ұғым</th><th>Анықтама</th></tr>${it.data.map((m,j)=>`<tr><td>${j+1}. ${esc(m.term)}</td><td>${String.fromCharCode(1040+j)}) ${esc(d[j])}</td></tr>`).join('')}</table><p class="ans">Жауабы: ${it.data.map((m,j)=>`${j+1}–${String.fromCharCode(1040+d.indexOf(m.def))}`).join(', ')}</p>`}
 if(it.type==='blank') h+=it.data.map((b,j)=>`<p>${j+1}) ${esc(b.def)} — ____________ <span class="mut">[${esc(b.hint)}]</span><span class="ans">Жауабы: ${esc(b.a)}</span></p>`).join('');
 if(it.type==='mcq') h+=it.data.map((q,j)=>`<p>${j+1}. ${esc(q.q)}<br>${q.opts.map((x,k)=>`${'ABCD'[k]}) ${esc(x)}`).join('<br>')}<span class="ans">Жауабы: ${'ABCD'[q.opts.indexOf(q.a)]}</span></p>`).join('');
 if(it.type==='tf') h+=`<table><tr><th>Пікір</th><th>Д / Б</th></tr>${it.data.map((s,j)=>`<tr><td>${j+1}. ${esc(s.s)}<span class="ans">${s.a?'Дұрыс':'Бұрыс. Дұрысы: '+esc(s.fix)}</span></td><td style="width:70px"></td></tr>`).join('')}</table>`;
 if(it.type==='venn') h+=`<svg viewBox="0 0 420 200" width="420" style="max-width:100%"><circle cx="150" cy="100" r="90" fill="none" stroke="#000"/><circle cx="270" cy="100" r="90" fill="none" stroke="#000"/><text x="80" y="20" font-size="13">1-ұғым</text><text x="290" y="20" font-size="13">2-ұғым</text><text x="190" y="104" font-size="12">ортақ</text></svg>`;
 if(it.type==='text') h+='<p>____________________________________________________________<br>____________________________________________________________<br>____________________________________________________________</p>';
 return h; }
function mkW(seed){ WSEED=seed; const t=byN(+$('#tn').value), l=$('#tl2').value, s=LS.get('set',{});
 let h=`<p style="text-align:center"><b>§${t.n}. ${esc(t.title)}</b></p><p>Аты-жөні: ______________________ Сынып: 8 «___» Күні: __________</p>`;
 if(l==='A'||l==='B'||l==='C'){ const L=levelTasks(t,l,seed); h+=`<p style="text-align:center"><b>${L.name}</b></p>`+L.items.map(renderItem).join(''); }
 else if(l==='bjb'){ const mc=genMCQ(t,4,seed), m=genMatch(t,3,seed), two=t.terms.slice(0,2);
  h+=`<p style="text-align:center"><b>Бөлім бойынша жиынтық бағалау үлгісі (10 балл)</b></p><p>Оқу мақсаты: ${esc(t.goal)}</p><p>Бағалау критерийі: тақырыптың негізгі ұғымдарын біледі, түсіндіреді және қолданады.</p><p>Ойлау дағдыларының деңгейі: білу және түсіну, қолдану, жоғары деңгей дағдылары.</p>`+
  renderItem({type:'mcq',title:'1-тапсырма. Тест (4 балл)',data:mc},1)+renderItem({type:'match',title:'2-тапсырма. Сәйкестендір (3 балл)',data:m},2)+
  `<p><b>3-тапсырма (3 балл).</b> «${esc(two[0])}» және «${esc(two[1]||two[0])}» ұғымдарын салыстырып, олардың маңызын түсіндір.</p><p>____________________________________________________________<br>____________________________________________________________</p>`+
  `<table><tr><th>Бағалау критерийі</th><th>Дескриптор</th><th>Балл</th></tr><tr><td>Негізгі ұғымдарды біледі</td><td>${mc.map((q,i)=>`${i+1}-тест сұрағына дұрыс жауап береді`).join('<br>')}</td><td>${mc.map(()=>'1').join('<br>')}</td></tr><tr><td>Ұғымдарды анықтамасымен байланыстырады</td><td>${m.map(x=>`«${esc(x.term)}» ұғымын дұрыс сәйкестендіреді`).join('<br>')}</td><td>${m.map(()=>'1').join('<br>')}</td></tr><tr><td>Салыстырады, түсіндіреді</td><td>1-ұғымның ерекшелігін жазады<br>2-ұғымның ерекшелігін жазады<br>Маңызын дәлелдейді</td><td>1<br>1<br>1</td></tr><tr><td colspan="2"><b>Барлығы</b></td><td><b>10</b></td></tr></table>`; }
 else { h+=renderItem({type:'mcq',title:'1. Тест. Бір дұрыс жауапты белгіле.',data:genMCQ(t,6,seed)},1)+renderItem({type:'match',title:'2. Ұғымдарды анықтамаларымен сәйкестендір.',data:genMatch(t,5,seed)},2)+renderItem({type:'tf',title:'3. Дұрыс па, бұрыс па? Бұрыс болса, түзет.',data:genTF(t,4,seed)},3)+renderItem({type:'blank',title:'4. Анықтаманы оқып, ұғымды жаз.',data:genBlank(t,3,seed)},4)+renderItem({type:'venn',title:`5. «${t.terms[0]}» мен «${t.terms[1]||t.terms[0]}» ұғымдарын Венн диаграммасы арқылы салыстыр.`},5)+renderItem({type:'text',title:`6. Ойлан, жауап бер: ${t.brain[t.brain.length-1]}`},6)+renderItem({type:'text',title:`7. Шығармашылық: «${t.terms[0]}» ұғымына синквейн құрастыр.`},7); }
 $('#ws').innerHTML=h; }

// ---------- ТӘЖІРИБЕЛЕР ----------
VIEWS_FN.labs=()=>{ const links=k=>TOP.filter(t=>t.labs.includes(k)).map(t=>`<span class="tag" style="cursor:pointer" onclick="go('topic',{n:${t.n}})">§${t.n}</span>`).join('');
 $('#app').innerHTML=`<div class="card"><h2>Зертханалық жұмыстар мен тәжірибелер</h2><p class="mut">Оқулықтағы 14 зертханалық жұмыс, 2 модельдеу және әр бөлімге кіріктіруге болатын қарапайым (үйде де жасауға болатын) тәжірибелер.</p></div>
 <div class="grid">${Object.keys(LABS).map(k=>{const L=LABS[k];const kk=isNaN(k)?`'${k}'`:k;return `<div class="tile" onclick="showLab(${kk})"><b>${isNaN(k)?k.replace('М','№')+' модельдеу':'№'+k+' зертханалық жұмыс'}</b>${esc(L.t)}<br>${links(isNaN(k)?k:+k)}</div>`}).join('')}</div>
 <div id="labv"></div><div class="card"><h3>Бөлімдер бойынша тәжірибелер</h3>${Object.keys(EXPS).map(s=>`<p><b>${s}-бөлім. ${esc(SECTIONS[s])}</b></p><ul>${EXPS[s].map(e=>`<li><b>${esc(e.t)}</b> (${esc(e.m)}) — ${esc(e.d)}</li>`).join('')}</ul>`).join('')}</div>`; };
function showLab(k){ $('#labv').innerHTML=labCard(k); $('#labv').scrollIntoView({behavior:'smooth'}); }

// ---------- ОҚУШЫЛАР ----------
function curCls(){ const c=LS.get('classes',{}); let k=LS.get('cur',null); if(!k||!c[k]) k=Object.keys(c)[0]||null; return k; }
VIEWS_FN.students=()=>{ const C=LS.get('classes',{}), k=curCls(), S=k?C[k]:[], sc=LS.get('scores',[]).filter(x=>x.cls===k);
 const tps=[...new Set(sc.map(x=>x.topic))].sort((a,b)=>a-b);
 const pct=(st,tp)=>{const a=sc.filter(x=>x.student===st&&(tp==null||x.topic==tp));if(!a.length)return null;return Math.round(100*a.reduce((s,x)=>s+x.score,0)/a.reduce((s,x)=>s+x.max,0))};
 const cl=p=>p==null?'':p>=80?'hi':p>=50?'mid':'lo';
 $('#app').innerHTML=`<div class="card"><h2>Оқушылар тізімі және оқу жетістіктері</h2>
 <div class="flex"><select id="cs" style="max-width:220px" onchange="LS.set('cur',this.value);render()">${Object.keys(C).map(x=>`<option ${x==k?'selected':''}>${esc(x)}</option>`).join('')||'<option value="">— сынып жоқ —</option>'}</select>
 <input id="nc" placeholder="Жаңа сынып, мыс. 8 «А»" style="max-width:220px"><button class="btn" onclick="addCls()">+ Сынып қосу</button>${k?`<button class="btn r s" onclick="delCls()">Сыныпты өшіру</button>`:''}</div></div>
 ${k?`<div class="card"><h3>${esc(k)} — оқушылар (${S.length})</h3>
 <label>Оқушыларды қосу (әр жолға бір аты-жөні; Excel-ден көшіріп қоюға болады)</label><textarea id="ns" rows="4" placeholder="Әлиев Нұрсұлтан&#10;Бекова Айгерім"></textarea><button class="btn" style="margin-top:6px" onclick="addSt()">+ Тізімге қосу</button>
 <div style="overflow-x:auto;margin-top:10px"><table class="t"><tr><th>№</th><th>Аты-жөні</th>${tps.map(t=>`<th title="${esc(byN(t).title)}">§${t}</th>`).join('')}<th>Орташа</th><th>Жетілдіру</th><th></th></tr>
 ${S.map((s,i)=>{const p=pct(s);const lvl=p==null?'':p<50?'A':p<80?'B':'C';const weak=tps.filter(t=>{const q=pct(s,t);return q!=null&&q<50});
  return `<tr><td>${i+1}</td><td>${esc(s)}</td>${tps.map(t=>{const q=pct(s,t);return `<td class="sc ${cl(q)}">${q==null?'':q+'%'}</td>`}).join('')}<td class="sc ${cl(p)}">${p==null?'—':p+'%'}</td>
  <td>${lvl?`<button class="btn s ${lvl=='A'?'r':'o'}" onclick="go('tasks',{n:${weak[0]||tps[tps.length-1]||1},lvl:'${lvl}'})">${lvl} деңгей${weak.length?' · §'+weak.join(', §'):''}</button>`:''}</td><td><button class="btn s r" onclick="delSt(${i})">✕</button></td></tr>`}).join('')}</table></div>
 <p class="mut">🟩 80%+ жоғары (С деңгей — тереңдету) · 🟨 50–79% орташа (В — бекіту) · 🟥 50%-дан төмен (А — қолдау). «Жетілдіру» батырмасы оқушыға сәйкес тапсырма парағын ашады.</p></div>
 <div class="card"><h3>Баға қою</h3><div class="row"><div><label>Оқушы</label><select id="gs"><option value="*">— Барлық сынып (кесте) —</option>${S.map(s=>`<option>${esc(s)}</option>`).join('')}</select></div><div style="grid-column:span 2"><label>Тақырып</label>${topicSelect('gt',tps[tps.length-1]||1)}</div>
 <div><label>Жұмыс түрі</label><select id="gk"><option>Тест</option><option>Жұмыс парағы</option><option>Зертханалық жұмыс</option><option>БЖБ</option><option>ТЖБ</option><option>Ауызша</option></select></div><div><label>Максимум балл</label><input id="gm" type="number" value="10"></div></div>
 <div id="gin" style="margin-top:8px"></div><button class="btn g" onclick="saveGrades()">✔ Сақтау</button></div>
 <div class="card"><button class="btn o" onclick="csv()">⬇️ Журналды Excel (CSV) жүктеу</button><button class="btn o" onclick="window.print()">🖨 Басып шығару</button><button class="btn r" onclick="if(confirm('Осы сыныптың барлық бағасын өшіру?')){const kk=curCls();LS.set('scores',LS.get('scores',[]).filter(x=>x.cls!==kk));render()}">Бағаларды тазалау</button></div>`:'<div class="card mut">Алдымен сынып қосыңыз.</div>'}`;
 if(k){ const gi=()=>{const v=$('#gs').value;$('#gin').innerHTML=v==='*'?`<table class="t">${S.map((s,i)=>`<tr><td>${esc(s)}</td><td style="width:120px"><input type="number" min="0" data-i="${i}" class="gv"></td></tr>`).join('')}</table>`:`<label>Балл</label><input type="number" id="g1" min="0">`}; $('#gs').onchange=gi; gi(); }
};
function addCls(){const n=$('#nc').value.trim();if(!n)return;const c=LS.get('classes',{});c[n]=c[n]||[];LS.set('classes',c);LS.set('cur',n);render()}
function delCls(){const k=curCls();if(!confirm(k+' сыныбын өшіресіз бе?'))return;const c=LS.get('classes',{});delete c[k];LS.set('classes',c);LS.set('cur',null);render()}
function addSt(){const k=curCls(),c=LS.get('classes',{});$('#ns').value.split('\n').map(s=>s.replace(/^\d+[.)]\s*/,'').trim()).filter(Boolean).forEach(s=>{if(!c[k].includes(s))c[k].push(s)});c[k].sort((a,b)=>a.localeCompare(b,'kk'));LS.set('classes',c);render()}
function delSt(i){const k=curCls(),c=LS.get('classes',{});if(!confirm(c[k][i]+' — өшіру?'))return;c[k].splice(i,1);LS.set('classes',c);render()}
function saveGrades(){const k=curCls(),S=LS.get('classes',{})[k],sc=LS.get('scores',[]),t=+$('#gt').value,max=+$('#gm').value||10,kind=$('#gk').value,d=new Date().toISOString().slice(0,10);
 if($('#gs').value==='*'){document.querySelectorAll('.gv').forEach(e=>{if(e.value!=='')sc.push({cls:k,student:S[+e.dataset.i],topic:t,kind,score:Math.min(+e.value,max),max,date:d})})}
 else{const v=$('#g1').value;if(v==='')return alert('Балл енгізіңіз');sc.push({cls:k,student:$('#gs').value,topic:t,kind,score:Math.min(+v,max),max,date:d})}
 LS.set('scores',sc);render()}
function csv(){const k=curCls(),sc=LS.get('scores',[]).filter(x=>x.cls===k);let s='﻿Сынып;Оқушы;Тақырып;Жұмыс түрі;Балл;Максимум;Пайыз;Күні\n';sc.forEach(x=>s+=[x.cls,x.student,'§'+x.topic+' '+byN(x.topic).title,x.kind,x.score,x.max,Math.round(100*x.score/x.max)+'%',x.date].join(';')+'\n');saveFile('журнал '+k.replace(/[«»"]/g,'')+'.csv',s,'text/csv')}

// ---------- ОҚУШЫҒА (интерактив) ----------
let L={};
VIEWS_FN.learn=({n})=>{ const C=LS.get('classes',{}), k=curCls();
 $('#app').innerHTML=`<div class="card"><h2>🎓 Оқушыға арналған жаттығулар</h2>
 <div class="row"><div style="grid-column:span 2"><label>Тақырып</label>${topicSelect('ln',n||1)}</div>
 <div><label>Сынып</label><select id="lc">${Object.keys(C).map(x=>`<option ${x==k?'selected':''}>${esc(x)}</option>`).join('')}<option value="">— тізімсіз —</option></select></div><div><label>Оқушы</label><select id="ls"></select></div></div>
 <div style="margin-top:8px"><button class="btn" onclick="startQuiz()">📝 Тест (8 сұрақ)</button><button class="btn o" onclick="startMatch()">🔗 Сәйкестендіру</button><button class="btn o" onclick="startTF()">✅ Дұрыс/Бұрыс</button><button class="btn o" onclick="startFlash()">🃏 Флеш-карталар</button><button class="btn o" onclick="go('games',{n:+$('#ln').value})">🎮 Ойындар</button></div>
 <p class="mut">Тест нәтижесі таңдалған оқушының журналына автоматты түрде жазылады.</p></div><div class="card" id="lv"><p class="mut">Жаттығу түрін таңдаңыз.</p></div>`;
 const fill=()=>{const c=$('#lc').value;$('#ls').innerHTML=(C[c]||[]).map(s=>`<option>${esc(s)}</option>`).join('')||'<option value="">—</option>'}; $('#lc').onchange=fill; fill();
};
function startQuiz(){const t=byN(+$('#ln').value);L={t,qs:genMCQ(t,8,Math.floor(Math.random()*1e6)),i:0,ok:0};drawQ()}
function drawQ(){const q=L.qs[L.i];if(!q)return finishQ();
 $('#lv').innerHTML=`<div class="mut">${L.i+1} / ${L.qs.length}</div><div class="bar"><i style="width:${100*L.i/L.qs.length}%"></i></div><h3>${esc(q.q)}</h3>${q.opts.map((o,j)=>`<button class="opt" onclick="ansQ(this,${j})">${'ABCD'[j]}) ${esc(o)}</button>`).join('')}`}
function ansQ(b,j){const q=L.qs[L.i];const bs=document.querySelectorAll('.opt');bs.forEach(x=>x.disabled=true);const ok=q.opts[j]===q.a;if(ok)L.ok++;b.classList.add(ok?'ok':'no');bs[q.opts.indexOf(q.a)].classList.add('ok');setTimeout(()=>{L.i++;drawQ()},ok?700:1600)}
function finishQ(){const p=Math.round(100*L.ok/L.qs.length);const st=$('#ls').value,c=$('#lc').value;
 if(st&&c){const sc=LS.get('scores',[]);sc.push({cls:c,student:st,topic:L.t.n,kind:'Онлайн тест',score:L.ok,max:L.qs.length,date:new Date().toISOString().slice(0,10)});LS.set('scores',sc)}
 const lvl=p<50?'A':p<80?'B':'C';
 $('#lv').innerHTML=`<h2>Нәтиже: ${L.ok} / ${L.qs.length} (${p}%)</h2><p>${p>=80?'🌟 Керемет! Тақырыпты жақсы меңгердің.':p>=50?'👍 Жақсы! Тағы біраз жаттығу керек.':'💪 Тақырыпты қайталап, қайта көріп шық.'}</p>${st?`<p class="mut">${esc(st)} журналына жазылды.</p>`:''}
 <button class="btn" onclick="startQuiz()">Қайта бастау</button><button class="btn o" onclick="go('tasks',{n:${L.t.n},lvl:'${lvl}'})">Ұсынылған тапсырма: ${lvl} деңгейі</button>`}
function startMatch(){const t=byN(+$('#ln').value);const it=genMatch(t,5,Math.floor(Math.random()*1e6));L={it,d:shuffle(it.map(x=>x.def)),sel:null,done:0,err:0};
 $('#lv').innerHTML=`<h3>Ұғымды басып, оның анықтамасын таңда</h3><div class="pair"><div>${it.map((x,i)=>`<button id="mt${i}" onclick="mSel(${i})">${esc(x.term)}</button>`).join('')}</div><div>${L.d.map((d,i)=>`<button id="md${i}" onclick="mDef(${i})">${esc(d)}</button>`).join('')}</div></div><p id="mr" class="mut"></p>`}
function mSel(i){document.querySelectorAll('[id^=mt]').forEach(b=>b.classList.remove('sel'));$('#mt'+i).classList.add('sel');L.sel=i}
function mDef(j){if(L.sel==null)return;if(L.it[L.sel].def===L.d[j]){$('#mt'+L.sel).classList.add('done');$('#md'+j).classList.add('done');$('#mt'+L.sel).disabled=$('#md'+j).disabled=true;L.done++;L.sel=null;if(L.done===L.it.length)$('#mr').innerHTML=`<b>✅ Барлығы дұрыс! Қате саны: ${L.err}</b> <button class="btn s" onclick="startMatch()">Тағы</button>`}else{L.err++;$('#md'+j).style.borderColor='#c62828';setTimeout(()=>$('#md'+j).style.borderColor='',600)}}
function startTF(){const t=byN(+$('#ln').value);L={tf:genTF(t,6,Math.floor(Math.random()*1e6)),i:0,ok:0};drawTF()}
function drawTF(){const s=L.tf[L.i];if(!s){$('#lv').innerHTML=`<h2>Нәтиже: ${L.ok}/${L.tf.length}</h2><button class="btn" onclick="startTF()">Қайта</button>`;return}
 $('#lv').innerHTML=`<div class="mut">${L.i+1}/${L.tf.length}</div><h3>${esc(s.s)}</h3><button class="btn g" onclick="aTF(true)">Дұрыс</button><button class="btn r" onclick="aTF(false)">Бұрыс</button><p id="tfr"></p>`}
function aTF(v){const s=L.tf[L.i];const ok=v===s.a;if(ok)L.ok++;$('#tfr').innerHTML=(ok?'✅ Дұрыс!':'❌ Қате.')+(s.a?'':' Дұрысы: '+esc(s.fix));setTimeout(()=>{L.i++;drawTF()},ok?700:2200)}
function startFlash(){const t=byN(+$('#ln').value);L={c:shuffle(poolFor(t).filter(x=>!x.extra).length?poolFor(t).filter(x=>!x.extra):poolFor(t)),i:0,f:false};drawF()}
function drawF(){const c=L.c[L.i];if(!c){$('#lv').innerHTML='<p class="mut">Бұл тақырыпта анықтамасы бар ұғымдар аз.</p>';return}
 $('#lv').innerHTML=`<div class="mut">${L.i+1}/${L.c.length} · картаны бас</div><div class="flash" onclick="L.f=!L.f;drawF()">${L.f?esc(c.def):'<b>'+esc(c.term)+'</b>'}</div><div style="margin-top:8px"><button class="btn o" onclick="L.i=(L.i-1+L.c.length)%L.c.length;L.f=false;drawF()">◀</button><button class="btn o" onclick="L.i=(L.i+1)%L.c.length;L.f=false;drawF()">▶</button></div>`}


// ============ ИНТЕРАКТИВТІ ТАҚТАҒА АРНАЛҒАН ОЙЫНДАР ============
const KZ='АӘБВГҒДЕЁЖЗИЙКҚЛМНҢОӨПРСТУҰҮФХҺЦЧШЩЪЫІЬЭЮЯ'.split('');
let G={teams:[{n:'1-топ',s:0},{n:'2-топ',s:0},{n:'3-топ',s:0}],timer:null};
const GAMES=[
 ['quiz','🏆 Топтық викторина','3 топ кезекпен жауап береді, 30 секунд таймер, ұпай тақтасы'],
 ['drag','🔗 Сүйреп сәйкестендір','Ұғымды сүйреп, анықтамасына апар (тақтада саусақпен)'],
 ['sort','🧺 Сұрыпта','Ұғымдарды тиесілі тақырып себетіне сүйре'],
 ['wheel','🎡 Сәттілік дөңгелегі','Дөңгелек ұғымды немесе оқушыны таңдайды'],
 ['hang','🔤 Сөзді тап','Анықтама бойынша сөзді әріптеп тап (7 мүмкіндік)'],
 ['anag','🔀 Анаграмма','Шашылған әріптерден ұғымды құрастыр'],
 ['mem','🃏 Жұбын тап','Ұғым мен анықтама карталарын аш, жұбын тап'],
 ['odd','🚫 Артығын тап','4 сөздің ішінен тақырыпқа жатпайтынын тап'],
 ['seq','🔢 Ретін тап','Қан айналымы, асқорыту, эмбриогенез т.б. кезеңдерін дұрыс ретпен қой']];
const SEQS={
 12:['Ауыз қуысы','Жұтқыншақ','Өңеш','Асқазан','Ұлтабар','Ащы ішек','Тоқ ішек'],
 23:['Сол қарынша','Қолқа','Артериялар','Капиллярлар','Веналар','Қуыс вена','Оң жүрекше'],
 26:['Көкет пен қабырға бұлшық еттері жиырылады','Кеуде қуысы ұлғаяды','Өкпедегі қысым төмендейді','Ауа өкпеге енеді'],
 28:['Бүйрек','Несепағар','Қуық','Несеп шығару өзегі'],
 39:['Құлақ қалқаны','Есту жолы','Дабыл жарғағы','Балғашық','Төстік','Үзеңгі','Ұлу'],
 38:['Мөлдір қабық','Қарашық','Көз бұршағы','Шыны тәрізді дене','Тор қабық','Көру жүйкесі'],
 45:['Профаза','Метафаза','Анафаза','Телофаза'],
 49:['Зигота','Бөлшектену','Бластула','Гаструла','Нейрула','Органогенез'],
 54:['Күн энергиясы','Продуценттер','I реттік консументтер','II реттік консументтер','Редуценттер'],
 25:['Альвеоладағы ауа','Капилляр қабырғасы','Қан плазмасы','Эритроцит','Оксигемоглобин'],
 47:['Спора','Өскінше (гаметофит)','Гаметалар','Ұрықтану','Зигота','Спорофит']};
VIEWS_FN.games=({n})=>{
 $('#app').innerHTML=`<div class="card noprint"><h2>🎮 Интерактивті тақтаға арналған ойындар</h2>
 <div class="row"><div style="grid-column:span 2"><label>Тақырып</label>${topicSelect('gn',n||1)}</div></div>
 <div class="grid" style="margin-top:10px">${GAMES.map(g=>`<div class="tile" onclick="startGame('${g[0]}')"><b>${g[1]}</b><span class="mut">${g[2]}</span></div>`).join('')}</div></div>
 <div id="gbox" class="card gbox"><p class="mut">Ойынды таңдаңыз. Тақтада ойнау үшін «⛶ Толық экран» батырмасын басыңыз.</p></div>`;
};
function gT(){return byN(+$('#gn').value)}
function gHead(title){return `<div class="flex" style="justify-content:space-between"><h2 style="margin:0">${title}</h2><div><button class="btn o s" onclick="fullG()">⛶ Толық экран</button><button class="btn o s" onclick="startGame(G.cur)">🔄 Қайта</button></div></div>`}
function fullG(){const e=$('#gbox');if(document.fullscreenElement)document.exitFullscreen();else if(e.requestFullscreen)e.requestFullscreen()}
function scoreBoard(){return `<div class="teams">${G.teams.map((t,i)=>`<div class="team ${G.turn===i?'on':''}"><input value="${esc(t.n)}" onchange="G.teams[${i}].n=this.value"><b>${t.s}</b><span><button onclick="G.teams[${i}].s++;redrawSB()">+</button><button onclick="G.teams[${i}].s--;redrawSB()">−</button></span></div>`).join('')}</div>`}
function redrawSB(){const e=document.querySelector('.teams');if(e)e.outerHTML=scoreBoard()}
function startGame(k){clearInterval(G.timer);G.cur=k;G.turn=0;const t=gT();({quiz:gQuiz,drag:gDrag,sort:gSort,wheel:gWheel,hang:gHang,anag:gAnag,mem:gMem,odd:gOdd,seq:gSeq})[k](t);$('#gbox').scrollIntoView({behavior:'smooth'})}
function win(msg){return `<div class="win">🎉 ${msg}</div>`}

// 1. Топтық викторина
function gQuiz(t){G.q=genMCQ(t,9,Math.floor(Math.random()*1e6));G.i=0;drawGQ()}
function drawGQ(){clearInterval(G.timer);const q=G.q[G.i];
 if(!q){$('#gbox').innerHTML=gHead('🏆 Топтық викторина')+scoreBoard()+win('Ойын аяқталды! Жеңімпаз: '+esc(G.teams.slice().sort((a,b)=>b.s-a.s)[0].n));return}
 let sec=30;$('#gbox').innerHTML=gHead('🏆 Топтық викторина')+scoreBoard()+`<div class="mut big">${G.i+1}/${G.q.length} · Кезек: <b>${esc(G.teams[G.turn].n)}</b> · <span id="tm">⏱ ${sec}</span></div><div class="gq">${esc(q.q)}</div><div class="gopts">${q.opts.map((o,j)=>`<button class="opt big" onclick="gAns(this,${j})">${'ABCD'[j]}) ${esc(o)}</button>`).join('')}</div>`;
 G.timer=setInterval(()=>{sec--;const e=$('#tm');if(e)e.textContent='⏱ '+sec;if(sec<=0){clearInterval(G.timer);gAns(null,-1)}},1000)}
function gAns(b,j){clearInterval(G.timer);const q=G.q[G.i],bs=document.querySelectorAll('.gopts .opt');bs.forEach(x=>x.disabled=true);const ok=j>=0&&q.opts[j]===q.a;
 if(ok)G.teams[G.turn].s+=2;else if(b)b.classList.add('no');bs[q.opts.indexOf(q.a)].classList.add('ok');redrawSB();
 setTimeout(()=>{G.i++;G.turn=(G.turn+1)%G.teams.length;drawGQ()},ok?1200:2200)}

// Сүйреу механизмі (тінтуір + сенсорлық тақта)
function makeDrag(onDrop){document.querySelectorAll('.chip[data-k]').forEach(ch=>{ch.onpointerdown=e=>{if(ch.classList.contains('placed'))return;e.preventDefault();
 const g=ch.cloneNode(true),r=ch.getBoundingClientRect();g.classList.add('ghost');g.style.width=r.width+'px';document.body.appendChild(g);
 const mv=ev=>{g.style.left=(ev.clientX-r.width/2)+'px';g.style.top=(ev.clientY-20)+'px';document.querySelectorAll('.drop').forEach(d=>d.classList.remove('hov'));const el=document.elementFromPoint(ev.clientX,ev.clientY);const d=el&&el.closest('.drop');if(d)d.classList.add('hov')};
 mv(e);const up=ev=>{document.removeEventListener('pointermove',mv);document.removeEventListener('pointerup',up);g.remove();document.querySelectorAll('.drop').forEach(d=>d.classList.remove('hov'));
  const el=document.elementFromPoint(ev.clientX,ev.clientY);const d=el&&el.closest('.drop');if(d)onDrop(ch,d)};
 document.addEventListener('pointermove',mv);document.addEventListener('pointerup',up)}})}
function bad(el){el.classList.add('shake');setTimeout(()=>el.classList.remove('shake'),500)}

// 2. Сүйреп сәйкестендір
function gDrag(t){const it=genMatch(t,6,Math.floor(Math.random()*1e6));G.left=it.length;G.err=0;
 $('#gbox').innerHTML=gHead('🔗 Сүйреп сәйкестендір')+`<div class="dragwrap"><div class="chips">${shuffle(it).map(x=>`<div class="chip" data-k="${esc(x.term)}">${esc(x.term)}</div>`).join('')}</div><div>${shuffle(it).map(x=>`<div class="drop" data-k="${esc(x.term)}"><span class="slot">?</span> ${esc(x.def)}</div>`).join('')}</div></div><p id="gr" class="mut big"></p>`;
 makeDrag((ch,d)=>{if(ch.dataset.k===d.dataset.k){d.querySelector('.slot').textContent=ch.dataset.k;d.classList.add('okd');ch.classList.add('placed');if(--G.left===0)$('#gr').innerHTML=win('Барлығы дұрыс! Қате саны: '+G.err)}else{G.err++;bad(d)}})}

// 3. Сұрыпта
function gSort(t){const others=shuffle(TOP.filter(o=>o.sec==t.sec&&o.n!=t.n)).slice(0,1);const alt=others[0]||shuffle(TOP.filter(o=>o.n!=t.n))[0];const third=shuffle(TOP.filter(o=>o.sec!=t.sec))[0];
 const groups=[t,alt,third];const chips=[];groups.forEach(g=>shuffle(g.terms).slice(0,4).forEach(x=>{if(!chips.find(c=>c.x===x))chips.push({x,g:g.n})}));G.left=chips.length;G.err=0;
 $('#gbox').innerHTML=gHead('🧺 Сұрыпта: ұғымды өз тақырыбына апар')+`<div class="chips">${shuffle(chips).map(c=>`<div class="chip" data-k="${c.g}">${esc(c.x)}</div>`).join('')}</div><div class="baskets">${groups.map(g=>`<div class="drop basket" data-k="${g.n}"><b>§${g.n}. ${esc(g.title)}</b><div class="in"></div></div>`).join('')}</div><p id="gr" class="mut big"></p>`;
 makeDrag((ch,d)=>{if(ch.dataset.k===d.dataset.k){const c=ch.cloneNode(true);c.removeAttribute('data-k');d.querySelector('.in').appendChild(c);ch.classList.add('placed');ch.style.visibility='hidden';if(--G.left===0)$('#gr').innerHTML=win('Тамаша! Қате саны: '+G.err)}else{G.err++;bad(d)}})}

// 4. Сәттілік дөңгелегі
function gWheel(t){const C=LS.get('classes',{}),k=curCls();G.wm=G.wm||'terms';
 $('#gbox').innerHTML=gHead('🎡 Сәттілік дөңгелегі')+scoreBoard()+`<div class="flex"><select id="wm" style="max-width:260px" onchange="G.wm=this.value;gWheel(gT())"><option value="terms" ${G.wm=='terms'?'selected':''}>Ұғымдар (анықтамасын айт)</option><option value="brain" ${G.wm=='brain'?'selected':''}>Миға шабуыл сұрақтары</option><option value="st" ${G.wm=='st'?'selected':''}>Оқушылар (${esc(k||'сынып жоқ')})</option></select><button class="btn" onclick="spin()">🎡 Айналдыру</button></div>
 <div style="text-align:center"><div class="wptr">▼</div><canvas id="wc" width="460" height="460" style="max-width:100%"></canvas></div><div id="wres" class="big"></div>`;
 G.wItems=G.wm==='st'?(C[k]||['Сынып тізімі бос']):G.wm==='brain'?TOP.filter(o=>o.sec==t.sec).flatMap(o=>o.brain).slice(0,12):t.terms.slice(0,12);G.ang=0;drawWheel()}
function drawWheel(){const c=$('#wc');if(!c)return;const x=c.getContext('2d'),n=G.wItems.length,R=225,cols=['#1f6feb','#1a7f37','#b26b00','#8250df','#c62828','#0a7ea4','#bf3989','#57606a'];
 x.clearRect(0,0,460,460);x.save();x.translate(230,230);x.rotate(G.ang);
 for(let i=0;i<n;i++){x.beginPath();x.moveTo(0,0);x.arc(0,0,R,i*2*Math.PI/n,(i+1)*2*Math.PI/n);x.fillStyle=cols[i%cols.length];x.fill();x.strokeStyle='#fff';x.stroke();
  x.save();x.rotate((i+.5)*2*Math.PI/n);x.fillStyle='#fff';x.font=(n>10?'12':'14')+'px Arial';x.textAlign='right';const s=String(G.wItems[i]);x.fillText(s.length>26?s.slice(0,25)+'…':s,R-10,5);x.restore()}
 x.restore();x.beginPath();x.arc(230,230,22,0,7);x.fillStyle='#fff';x.fill()}
function spin(){const n=G.wItems.length,target=G.ang+Math.PI*2*(5+Math.random()*3);const st=G.ang,t0=performance.now(),D=3500;
 (function f(now){const p=Math.min(1,(now-t0)/D),e=1-Math.pow(1-p,3);G.ang=st+(target-st)*e;drawWheel();if(p<1)requestAnimationFrame(f);else{
  const a=((-Math.PI/2-G.ang)%(2*Math.PI)+2*Math.PI)%(2*Math.PI);const i=Math.floor(a/(2*Math.PI/n));const it=G.wItems[i];
  $('#wres').innerHTML=G.wm==='terms'?`<div class="gq">«${esc(it)}» — анықтамасын айт!</div><button class="btn o" onclick="this.nextElementSibling.style.display='block'">Жауабын көрсету</button><div style="display:none" class="ans2">${esc(DEFS[it]||'')}</div>`:`<div class="gq">${esc(it)}</div>`}})(t0)}

// 5. Сөзді тап
function gHang(t){const c=shuffle(poolFor(t).filter(p=>/^[А-ЯӘҒҚҢӨҰҮІҺЁа-яәғқңөұүіһё-]{4,14}$/.test(p.term)));if(!c.length){$('#gbox').innerHTML=gHead('🔤 Сөзді тап')+'<p>Бұл тақырыпта қолайлы сөз жоқ, басқа тақырып таңдаңыз.</p>';return}
 G.w=c[0].term.toUpperCase();G.def=c[0].def;G.got=new Set(['-']);G.miss=0;drawHang()}
function drawHang(){const done=[...G.w].every(ch=>G.got.has(ch)),lost=G.miss>=7;
 $('#gbox').innerHTML=gHead('🔤 Сөзді тап')+`<div class="gq">💡 ${esc(G.def)}</div><div class="word">${[...G.w].map(ch=>`<span>${G.got.has(ch)||lost?ch:'&nbsp;'}</span>`).join('')}</div>
 <div class="mut big">Қате: ${G.miss}/7 ${'❤️'.repeat(7-G.miss)}</div>${done?win('Дұрыс таптың!'):lost?`<div class="win" style="background:#fde7e7">Ойын бітті. Жауабы: ${esc(G.w)}</div>`:`<div class="kb">${KZ.map(l=>`<button ${G.got.has(l)||G.tried?.has(l)?'disabled':''} onclick="hk('${l}')">${l}</button>`).join('')}</div>`}`}
function hk(l){G.tried=G.tried||new Set();G.tried.add(l);if(G.w.includes(l))G.got.add(l);else G.miss++;drawHang()}

// 6. Анаграмма
function gAnag(t){G.an=shuffle(poolFor(t).filter(p=>/^[^\s]{4,13}$/.test(p.term))).slice(0,5);G.i=0;G.ok=0;drawAn()}
function drawAn(){const it=G.an[G.i];if(!it){$('#gbox').innerHTML=gHead('🔀 Анаграмма')+win(`Нәтиже: ${G.ok}/${G.an.length}`);return}
 const w=it.term.toUpperCase();let sh;do{sh=shuffle([...w])}while(sh.join('')===w&&w.length>1);G.ans=[];G.sh=sh;
 $('#gbox').innerHTML=gHead('🔀 Анаграмма')+`<div class="mut big">${G.i+1}/${G.an.length}</div><div class="gq">💡 ${esc(it.def)}</div><div class="word" id="aw"></div><div class="kb" id="ak">${sh.map((l,i)=>`<button id="al${i}" onclick="aPick(${i})">${l}</button>`).join('')}</div><button class="btn o" onclick="drawAn()">↺ Тазалау</button><button class="btn r" onclick="G.i++;drawAn()">Өткізу</button><p id="ar" class="big"></p>`}
function aPick(i){$('#al'+i).disabled=true;G.ans.push(G.sh[i]);$('#aw').innerHTML=G.ans.map(c=>`<span>${c}</span>`).join('');const w=G.an[G.i].term.toUpperCase();
 if(G.ans.length===w.length){if(G.ans.join('')===w){G.ok++;$('#ar').innerHTML='✅ Дұрыс!';setTimeout(()=>{G.i++;drawAn()},1000)}else{$('#ar').innerHTML='❌ Қате, қайта көр';setTimeout(drawAn,900)}}}

// 7. Жұбын тап (memory)
function gMem(t){const it=shuffle(poolFor(t)).slice(0,6);G.cards=shuffle(it.flatMap((x,i)=>[{p:i,s:x.term,k:'t'},{p:i,s:x.def,k:'d'}]));G.open=[];G.found=0;G.moves=0;drawMem()}
function drawMem(){$('#gbox').innerHTML=gHead('🃏 Жұбын тап')+scoreBoard()+`<div class="mut big">Кезек: <b>${esc(G.teams[G.turn].n)}</b> · Жүріс: ${G.moves}</div><div class="mem">${G.cards.map((c,i)=>`<div class="mc ${c.f?'f':''} ${G.open.includes(i)||c.f?'o':''} ${c.k}" onclick="mFlip(${i})">${G.open.includes(i)||c.f?esc(c.s):'🌱'}</div>`).join('')}</div>${G.found===G.cards.length/2?win('Барлық жұп табылды!'):''}`}
function mFlip(i){if(G.open.length>=2||G.open.includes(i)||G.cards[i].f)return;G.open.push(i);drawMem();
 if(G.open.length===2){G.moves++;const [a,b]=G.open.map(j=>G.cards[j]);setTimeout(()=>{if(a.p===b.p&&a.k!==b.k){a.f=b.f=true;G.found++;G.teams[G.turn].s++}else G.turn=(G.turn+1)%G.teams.length;G.open=[];drawMem()},a.p===b.p?600:1500)}}

// 8. Артығын тап
function gOdd(t){G.q=[];const r=Math.random;for(let i=0;i<6;i++){const th=shuffle(t.terms).slice(0,3);const o=shuffle(TOP.filter(x=>x.sec!=t.sec))[0];const odd=o.terms[Math.floor(r()*o.terms.length)];G.q.push({opts:shuffle([...th,odd]),a:odd,why:`«${odd}» — ${o.sec}-бөлім (§${o.n}. ${o.title}) ұғымы`})}G.i=0;G.ok=0;drawOdd()}
function drawOdd(){const q=G.q[G.i];if(!q){$('#gbox').innerHTML=gHead('🚫 Артығын тап')+win(`Нәтиже: ${G.ok}/${G.q.length}`);return}
 $('#gbox').innerHTML=gHead('🚫 Артығын тап')+`<div class="mut big">${G.i+1}/${G.q.length}</div><div class="gq">Қай ұғым артық? Неліктен?</div><div class="gopts">${q.opts.map((o,j)=>`<button class="opt big" onclick="oAns(this,${j})">${esc(o)}</button>`).join('')}</div><p id="or" class="big"></p>`}
function oAns(b,j){const q=G.q[G.i];document.querySelectorAll('.gopts .opt').forEach(x=>x.disabled=true);const ok=q.opts[j]===q.a;if(ok)G.ok++;b.classList.add(ok?'ok':'no');$('#or').innerHTML=(ok?'✅ ':'❌ ')+esc(q.why);setTimeout(()=>{G.i++;drawOdd()},2200)}

// 9. Ретін тап
function gSeq(t){const keys=Object.keys(SEQS).map(Number);const k=SEQS[t.n]?t.n:keys.reduce((a,b)=>Math.abs(b-t.n)<Math.abs(a-t.n)?b:a);G.seq=SEQS[k];G.sk=k;G.cur2=shuffle(G.seq);drawSeq()}
function drawSeq(){const ok=G.cur2.every((x,i)=>x===G.seq[i]);
 $('#gbox').innerHTML=gHead('🔢 Ретін тап')+`<div class="gq">§${G.sk}. ${esc(byN(G.sk).title)} — кезеңдерді дұрыс ретпен орналастыр (көрсеткілермен жылжыт)</div>${G.sk!=+$('#gn').value?'<p class="mut">Бұл тақырыпқа реттілік ойыны жоқ, ең жақын тақырыптағы ойын ашылды.</p>':''}
 <div class="seq">${G.cur2.map((x,i)=>`<div class="si ${ok?'okd':''}"><b>${i+1}</b> ${esc(x)}<span><button onclick="sMv(${i},-1)">▲</button><button onclick="sMv(${i},1)">▼</button></span></div>`).join('')}</div>${ok?win('Реті дұрыс!'):'<button class="btn o" onclick="sCheck()">Тексеру</button><p id="sr" class="big"></p>'}`}
function sMv(i,d){const j=i+d;if(j<0||j>=G.cur2.length)return;[G.cur2[i],G.cur2[j]]=[G.cur2[j],G.cur2[i]];drawSeq()}
function sCheck(){const n=G.cur2.filter((x,i)=>x===G.seq[i]).length;$('#sr').innerHTML=`${n}/${G.seq.length} кезең өз орнында`}

// ---------- КІТАП ----------
VIEWS_FN.book=async({page})=>{
 $('#app').innerHTML=`<div class="card noprint"><h2>📖 Оқулық (PDF)</h2><p class="mut">Оқулықтың PDF файлын бір рет жүктеңіз — ол осы браузерде сақталады. Сайтты GitHub Pages-ке қойсаңыз, файлды <b>book.pdf</b> деп атап, index.html-дің жанына салыңыз — сонда барлық құрылғыда өзі ашылады.</p>
 <div class="flex"><label class="btn">📂 PDF таңдау<input type="file" accept="application/pdf" style="display:none" onchange="saveBook(this.files[0])"></label>
 <span>Бет:</span><input id="bp" type="number" style="max-width:90px" value="${page||3}"><button class="btn o" onclick="showBook(+$('#bp').value)">Ашу</button><button class="btn o" onclick="bookNewTab()">Жаңа бетте ашу</button></div>
 <label>Тақырыпқа өту</label><select id="bt" onchange="showBook(+this.value)"><option value="">— тақырып таңдаңыз —</option>${TOP.map(t=>`<option value="${t.page}">§${t.n}. ${esc(t.title)} (${t.page}-бет)</option>`).join('')}<option value="246">Зертханалық жұмыстар (246-бет)</option><option value="260">Глоссарий (260-бет)</option></select></div><div id="bv"></div>`;
 showBook(page||3);
};
async function saveBook(f){ if(!f)return; try{await IDB.put('book',f);BOOKURL=null;alert('Кітап сақталды!');showBook(3)}catch(e){BOOKURL=URL.createObjectURL(f);showBook(3)} }
async function showBook(p){ const u=await bookUrl(); if(!$('#bv'))return; $('#bp')&&($('#bp').value=p);
 $('#bv').innerHTML=u?`<iframe class="pdf" src="${u}#page=${p}"></iframe><p class="mut">Телефонда PDF көрінбесе, «Жаңа бетте ашу» батырмасын басыңыз.</p>`:'<div class="card mut">Кітап әлі жүктелмеген. Жоғарыдағы «PDF таңдау» батырмасын басыңыз.</div>'; }
async function bookNewTab(){const u=await bookUrl(); if(u) window.open(u+'#page='+$('#bp').value,'_blank')}

// ---------- ІСКЕ ҚОСУ ----------
(function(){ const h=location.hash.slice(1).split('/'); if(h[0]&&VIEWS_FN[h[0]]){STATE={view:h[0],p:h[1]?{n:+h[1]}:{}}} render(); })();
