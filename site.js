(() => {
  'use strict';
  const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
  const html=document.documentElement;
  const de=html.lang==='de', t=(en,ger)=>de?ger:en;
  const format=(n,d=2)=>n.toLocaleString(html.lang,{maximumFractionDigits:d,minimumFractionDigits:d});
  const theme=$('.theme');
  function showTheme(){
    const dark=html.dataset.theme==='dark';
    theme.setAttribute('aria-pressed',String(dark));
    theme.title=dark?t('Switch to light mode','Zum hellen Design wechseln'):t('Switch to dark mode','Zum dunklen Design wechseln');
    $('meta[name=theme-color]').content=dark?'#0e1c21':'#f6f9fa';
  }
  theme.onclick=()=>{
    html.dataset.theme=html.dataset.theme==='dark'?'light':'dark';
    try{localStorage.setItem('rs-theme',html.dataset.theme)}catch(e){}
    showTheme();
  };
  showTheme();

  // Two fictional copies of one document. The reference amount stays fixed.
  const samples=all('[data-amount]');
  const original=Number(samples[0].dataset.amount);
  function compareDocument(button){
    const amount=Number(button.dataset.amount);
    const matches=amount===original;
    for(const choice of samples) choice.setAttribute('aria-pressed',String(choice===button));
    $('.bank-demo').dataset.match=String(matches);
    $('#doc-value').textContent=format(amount,0);
    const values=t('Document ','Dokument ')+format(amount,0)+t(' KGS. On file ',' KGS. Hinterlegt ')+format(original,0)+' KGS. ';
    $('#comparison').textContent=values+(matches?t('Amount matches.','Betrag stimmt.'):t('Amount differs.','Betrag weicht ab.'));
  }
  for(const sample of samples) sample.onclick=()=>compareDocument(sample);
  compareDocument(samples[0]);
  const menu=$('#menu'), menuBtn=$('.menu-btn');
  function toggleMenu(on){
    menuBtn.setAttribute('aria-expanded',String(on));menu.classList.toggle('open',on);
  }
  menuBtn.onclick=()=>toggleMenu(!menu.classList.contains('open'));
  document.addEventListener('click',e=>{if(!e.target.closest('.menu-btn'))toggleMenu(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.classList.contains('open')){toggleMenu(false);menuBtn.focus()}});
  document.addEventListener('focusin',e=>{if(!e.target.closest('header'))toggleMenu(false)});
  matchMedia('(max-width:780px)').addEventListener('change',()=>toggleMenu(false));
  const allDialogs=all('dialog');
  let active,lastAnchor,restore;
  function route(){
    let id=location.hash.slice(1);
    if(id==='titanic'){
      id='catalogue';
      input.value='Titanic';category='all';filter();
    }
    const dlg=allDialogs.find(d=>d.id==='case-'+id);
    if(active&&active!==dlg){const old=active;active=null;old.close()}
    if(dlg&&!dlg.open){
      active=dlg;dlg.showModal();dlg.scrollTop=0;
      if(id==='catalogue'&&innerWidth>720)$('#search').focus({preventScroll:true});
    }
    if(!dlg&&restore){restore.focus({preventScroll:true});restore=null}
  }
  function hide(){
    if(!active)return;
    if(history.state?.rsCase===active.id){history.back()}
    else {history.replaceState(null,'',lastAnchor||'#work');route();$('#work').scrollIntoView()}
  }
  for(const a of all('[data-show]')){
    a.onclick=e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
      e.preventDefault();restore=a;lastAnchor=['#about','#contact','#experience','#education','#work','#downloads','#top'].includes(location.hash)?location.hash:'#work';
      try{history.pushState({rsCase:'case-'+a.dataset.show},'',a.getAttribute('href'))}
      catch(e){location.hash=a.dataset.show}
      route();
    };
  }
  for(const d of allDialogs){
    d.querySelector('.close').onclick=hide;
    d.oncancel=e=>{e.preventDefault();hide()};
    d.onclick=e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)hide()}};
  }
  addEventListener('popstate',route);addEventListener('hashchange',route);
  for(const a of all('[data-locale]')){
    a.addEventListener('click',e=>{
      if(a.hasAttribute('aria-current')){e.preventDefault();return}
      if(e.metaKey||e.ctrlKey||e.shiftKey)return;
      const section=['downloads','contact','education','about','experience','work'].find(id=>$('#'+id).getBoundingClientRect().top<=innerHeight*.42);
      a.hash=section?'#'+section:'';
    });
  }

  // Local search across both language versions, including repository technologies.
  const input=$('#search'),entries=all('#results li'),filters=all('[data-type]');
  let category='all';
  const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  function filter(){
    const tokens=normalize(input.value).trim().split(/\s+/);
    let count=0;
    for(const li of entries){
      const matches=category==='all'||li.dataset.group===category;
      li.hidden=!(matches&&tokens.every(q=>normalize(li.dataset.index).includes(q)));
      if(!li.hidden)count++;
    }
    filters.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.type===category)));
    $('#found').textContent=count+' / '+entries.length+' '+t('projects','Projekte');$('#none').hidden=count>0;
  }
  filters.forEach(b=>b.onclick=()=>{category=b.dataset.type;filter()});
  input.oninput=filter;
  $('#clear').onclick=()=>{input.value='';category='all';filter();input.focus()};
  filter();
  if(location.hash==='#titanic'||allDialogs.some(d=>d.id==='case-'+location.hash.slice(1)))route();
  // Only aggregated results are bundled. All comparisons use the same test rows.
  const crm=JSON.parse($('#data').textContent);
  const counts=JSON.parse($('#counts').textContent);
  const whole=n=>format(n,0);
  const percent=(n,total)=>format(100*n/total,1)+t('%','\u00a0%');
  function select(buttons,chosen){
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===chosen)));
  }
  function options(name,update,initial=0){
    const box=$('#case-'+name);
    const buttons=Array.from(box.querySelectorAll('[data-pick]'));
    function choose(i){
      select(buttons,i);
      box.querySelector('.insight').textContent=update(box,i);
    }
    buttons.forEach((b,i)=>b.onclick=()=>choose(i));
    choose(initial);
    return choose;
  }
  function bar(box,cls,value,total,showRate=true){
    const suffix=showRate?' · '+percent(value,total):' / '+whole(total);
    box.querySelector('.'+cls+' b').textContent=whole(value)+suffix;
    box.querySelector('.'+cls+' i').style.width=100*value/total+'%';
  }

  const weight=$('#cost-weight'),extra=$('#extra-visitors');
  weight.oninput=()=>{
    const k=Number(weight.value),state=k*445+368,model=k*398+595;
    $('#factor').textContent=format(k,1)+'×';
    const winner=state<model?t('State median','Regionaler Median'):t('Regression','Regression');
    $('#penalty').textContent=winner+' · '+format(Math.min(state,model),1)+t(' vs ',' statt ')+format(Math.max(state,model),1)+t(' penalty points',' Strafpunkte');
  };
  extra.oninput=()=>{
    const additional=Number(extra.value),sum=8+additional;
    $('#extra-count').textContent=additional+' / 11';
    $('#scenario-rate').textContent=t('Scenario','Szenario')+' · '+sum+' / 26 · '+percent(sum,26);
  };
  weight.oninput();extra.oninput();
  const margin=$('#margin');
  let deliveryView=0;
  const setWindow=options('delivery',(box,view)=>{
    deliveryView=view;
    const days=Number(margin.value);
    const duration=whole(days)+(days===1?t(' day',' Tag'):t(' days',' Tage'));
    const limit='±'+duration;
    $('#days').textContent=limit;
    margin.setAttribute('aria-valuetext',limit);
    const [median,model]=counts.delivery.map(series=>series[days-1][view]);
    bar(box,'base',median,18603);
    bar(box,'model',model,18603);
    const diff=whole(Math.abs(model-median));
    if(view===1){
      return t(whole(model)+' orders arrived more than '+duration+' later than the individual forecast. That’s '+diff+' fewer than with a single estimate.',
        whole(model)+' Lieferungen kamen mehr als '+whole(days)+(days===1?' Tag':' Tage')+' später als einzeln vorhergesagt. Das sind '+diff+' weniger als bei einer festen Lieferzeit.');
    }
    const winner=model>median?t('the forecast per order','der Einzelprognose'):t('one estimate for all','einer festen Lieferzeit');
    return t('With '+winner+', '+diff+' more forecasts were within '+duration+' of the actual delivery time.',
      'Mit '+winner+' lagen '+diff+' Prognosen mehr im gewählten Zeitfenster.');
  });
  margin.oninput=()=>setWindow(deliveryView);

  const sources=all('[data-channel]');
  let currentSource=0,denominator=0;
  const showSource=options('crm',(_,view)=>{
    denominator=view;
    select(sources,currentSource);
    sources.forEach((button,j)=>{
      const row=crm[j];
      const base=view===0?row.known_users:row.unique_users;
      button.querySelector('b').textContent=percent(row.converted_users,base);
      button.querySelector('em').style.width=100*row.converted_users/base+'%';
    });
    const row=crm[currentSource];
    const name=sources[currentSource].querySelector('span').textContent;
    const {converted_users:c,known_users:k,unique_users:n,conflicting_users:f,unknown_users:u}=row;
    const size=view===0?k:n;
    const share=percent(c,size);
    const explanation=view===0
      ? t(' visitors with a clear status',' Besuchern mit eindeutigem Status')
      : t(' visitors overall',' Besuchern insgesamt');
    return name+' · '+c+t(' conversions from ',' Abschlüsse bei ')+size+explanation+' ('+share+'). '+
      t('For '+(f+u)+' of '+n+' visitors, the outcome is unclear. '+f+' records conflict and '+u+' are missing.',
        'Bei '+(f+u)+' von '+n+' Besuchern ist das Ergebnis offen. '+f+' Angaben widersprechen sich, '+u+' fehlen.');
  });
  sources.forEach((button,j)=>button.onclick=()=>{currentSource=j;showSource(denominator)});

  options('movies',(box,inner)=>{
    box.querySelector('[data-empty="1"]').hidden=Boolean(inner);
    return inner
      ? t('4 rows, 3 films. The Quiet Atlas drops out because it has no genre. Morning Tram stays despite its missing year.',
          '4 Zeilen, 3 Filme. The Quiet Atlas fällt ohne Genre weg. Morning Tram bleibt trotz fehlender Jahresangabe erhalten.')
      : t('5 rows, 4 films. The Clockmakers appears twice, once per genre. The Quiet Atlas stays even without a genre.',
          '5 Zeilen, 4 Filme. The Clockmakers erscheint zweimal, einmal pro Genre. The Quiet Atlas bleibt auch ohne Genre erhalten.');
  });

  options('signs',(box,actual)=>{
    const row=counts.signs[actual];
    const total=row.reduce((sum,n)=>sum+n,0), correct=row[actual];
    const errors=row.map((n,label)=>({n,label})).filter(m=>m.n && m.label!==actual)
      .sort((a,b)=>b.n-a.n||a.label-b.label);
    const groups=[{n:correct,label:actual},...errors];
    const tiles=[];
    for(const {n,label} of groups){
      for(let i=0;i<n;i++){
        const tile=document.createElement('span');
        tile.className=label===actual?'hit':'miss';
        tile.textContent=String(label);
        tiles.push(tile);
      }
    }
    box.querySelector('.sign-tiles').replaceChildren(...tiles);
    box.querySelector('.right-count').textContent=correct+t(' correct',' richtig');
    box.querySelector('.wrong-count').textContent=(total-correct)+t(' incorrect',' falsch');
    box.querySelector('.signs').dataset.actual=String(actual);
    const score=t('Sign ','Zeichen ')+actual+' · '+correct+t(' of ',' von ')+total+
      t(' correct (',' richtig (')+percent(correct,total)+').';
    const mistakes=errors.map(m=>m.label+' ('+m.n+'×)').join(', ');
    return mistakes ? score+t(' Misread as ',' Verwechselt mit ')+mistakes+'.' : score;
  },2);
  let timer;
  $('.copy').onclick=async()=>{
    const email=$('.email a');
    try{
      await navigator.clipboard.writeText(email.textContent);$('#feedback').textContent=t('Address copied','Adresse kopiert');
    }catch(error){
      const range=document.createRange();range.selectNodeContents(email);const sel=getSelection();sel.removeAllRanges();sel.addRange(range);
      $('#feedback').textContent=t('Address selected. Use Copy.','Adresse markiert. Bitte kopieren.');
    }
    clearTimeout(timer);timer=setTimeout(()=>{$('#feedback').textContent=''},4000);
  };
})();
