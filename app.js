(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sections = $('#routes');
  const jump = all('.jump button');
  const slides = all('.mo-ph__ch');
  let current = 0;
  function active() {
    const live = sections.classList.contains('is-live');
    current = Math.max(0,slides.findIndex(el => el.classList.contains('is-on')));
    jump.forEach((el,i) => {
      el.setAttribute('aria-current',String(current === i));
      slides[i].inert = live && current !== i;
    });
  }
  new MutationObserver(active).observe(sections,{attributes:true,subtree:true,attributeFilter:['class']});
  active();
  jump.forEach((b,i) => b.onclick=()=>{
    const y=sections.getBoundingClientRect().top + window.scrollY;
    const travel = sections.offsetHeight - sections.firstElementChild.offsetHeight;
    window.scrollTo({top:y+[0,0.49,0.90][i]*travel,behavior:reduced.matches?'instant':'smooth'});
  });
  const menu=$('.burger');
  function showMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open?'Закрыть меню':'Открыть меню');
    $('#nav').classList.toggle('visible', open);
  }
  menu.onclick=()=>showMenu(menu.getAttribute('aria-expanded')==='false');
  document.addEventListener('click',e=> {if(!menu.contains(e.target)) showMenu(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape' && $('#nav').classList.contains('visible')){showMenu(false);menu.focus()}});
  document.addEventListener("focusin",e=>{if(!e.target.matches(":focus-visible"))return;const r=e.target.getBoundingClientRect();if(r.bottom>innerHeight || r.top<0)e.target.scrollIntoView({behavior:"instant",block:"center"})});
  const key="gesh-orders-v1";
  let memory=[], sessionOnly=false;
  window.readOrders = () => {
    try {
      if(!sessionOnly){
        const rows=JSON.parse(localStorage.getItem(key)||'[]');
        if(Array.isArray(rows))memory=rows;
      }
    } catch {sessionOnly=true}
    return memory.map(row=>({...row}));
  };
  window.saveOrders = rows => {
    memory = rows.map(row=>({...row}));
    if(!sessionOnly)try{localStorage.setItem(key,JSON.stringify(memory))} catch{sessionOnly=true}
  };
  const modal = $('#booking'), form=$('#trip'), done=$('#done');
  const dates = $('.dates'), field = form.elements;
  const dateFormat = new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
  const days = ['вс','пн','вт','ср','чт','пт','сб'];
  const localNow = () => new Date(Date.now()+7*3600000);
  const iso = date => date.toISOString().slice(0,10);
  function syncDate(){
    const now=localNow(), value=field.date.value;
    for(const b of dates.children)b.setAttribute('aria-pressed',String(value===b.dataset.date));
    $('.journeyDay span').textContent = value ? new Date(value).toLocaleDateString('ru-RU',{timeZone:'UTC'}) : 'Дата';
    const selected = field.time.value || '10:00';
    field.time.replaceChildren();
    for(let i=8;i<=17;i++){
      const label = String(i).padStart(2,'0')+':00';
      if(value===iso(now) && i<=now.getUTCHours())continue;
      field.time.add(new Option(label,label,false,label===selected));
    }
    if(!field.time.options.length)field.time.add(new Option('Другая дата',''));
  }
  function calendar() {
    const now=localNow();
    if(now.getUTCHours()>=17)now.setUTCDate(now.getUTCDate()+1);
    field.date.min=iso(now);
    if(field.date.value < field.date.min)field.date.value=field.date.min;
    dates.replaceChildren();
    for(let i=0;i<7;i++){
      const d=new Date(now.getTime()+i*86400000);
      const b=document.createElement('button');b.type='button';b.dataset.date=iso(d);
      b.setAttribute('aria-label',dateFormat.format(d));b.textContent=d.getUTCDate();
      const sub=document.createElement('small');sub.textContent=days[d.getUTCDay()];b.append(sub);
      b.onclick=()=>{field.date.value=iso(d);syncDate()};
      dates.append(b);
    }
    syncDate();
  }
  field.date.onchange=syncDate;
  const qty={guests:2,machines:1};
  const rates=[11000,15000,null];
  const groupPrice=()=>rates[field.route.value] ? rates[field.route.value]*qty.machines : null;
  field.route.onchange=countUI;
  function countUI(){
    const minMachines=Math.ceil(qty.guests/2);
    qty.machines=Math.max(minMachines,Math.min(qty.guests,qty.machines));
    const amount=groupPrice();
    $('#estimate').textContent=amount
      ? 'За группу ≈ '+money(amount)+' · '+qty.machines+' × '+money(rates[field.route.value])
      : 'Выезд и цена по запросу';
    for(const group of all('.counts [data-for]')){
      const prop=group.dataset.for, buttons=group.querySelectorAll('button');
      group.querySelector('output').textContent=qty[prop];
      buttons[0].disabled=qty[prop]===(prop==='machines'?minMachines:1);
      buttons[1].disabled=prop==='machines' ? qty.machines>=qty.guests : qty.guests>=99;
    }
  }
  for(const group of all('.counts [data-for]')){
    const prop=group.dataset.for;
    group.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
      qty[prop]+=i?1:-1;
      countUI();
    });
  }
  function start(route){
    $('#bookTitle').textContent='Ваша поездка';
    form.hidden=false;done.hidden=true;
    if(route != null)field.route.value=route;
    calendar();countUI();
    if(!modal.open)modal.showModal();
    modal.scrollTop=0;
  }
  all('.book').forEach(b=>b.onclick=()=>start(b.dataset.route));
  function close(){
    if(reduced.matches){modal.close();return}
    if(modal.classList.contains('leaving'))return;
    modal.classList.add('leaving');
    setTimeout(()=>{modal.close();modal.classList.remove('leaving')},235)
  }
  $('.close').onclick=close;
  modal.onclick=e=>{if(e.target===modal&&e.clientX<modal.getBoundingClientRect().left)close()};
  $('.again').onclick=()=>{form.reset();qty.guests=2;qty.machines=1;start()};
  function plural(n,a,b,c){return n+' '+(n%100>10&&n%100<15?c:n%10===1?a:n%10>1&&n%10<5?b:c)}
  form.onsubmit=e=>{
    e.preventDefault();
    if(form.hidden)return;
    if(field.date.value+'T'+field.time.value<=localNow().toISOString().slice(0,16)){calendar();field.time.focus();return}
    const old=window.readOrders();
    const [name,contact]=field.guest.value.split(' · ');
    const order={id:'G-'+String(old.length+1).padStart(3,'0'),route:+field.route.value,date:field.date.value,time:field.time.value,...qty,estimate:groupPrice(),name,contact:contact+' · Демо',status:'new'};
    window.saveOrders([order,...old]);
    guestTicket(order.id);
  };
  const tripStatus={new:'На проверке', pending:'Ждём предоплату',confirmed:'Бронь подтверждена',rejected:'Заявка отклонена'};
  const money=n=>Number(n).toLocaleString('ru-RU')+' ₽';
  function guestTicket(id) {
    const orders=window.readOrders();
    const order=orders.find(o=>o.id===id)||orders[0];
    if(!order)return start();
    const sel=$('#switchTrip');
    sel.replaceChildren(...orders.map(o=>new Option(o.id+' · '+o.name+' · '+new Date(o.date).toLocaleDateString('ru-RU',{timeZone:'UTC'}),o.id,false,o.id===order.id)));
    sel.hidden=orders.length<2;
    sel.onchange=()=>guestTicket(sel.value);
    $('#bookTitle').textContent=order.status==='new'?'Заявка создана':'Ваша поездка';
    $('.ticket').textContent=order.id+' · '+tripStatus[order.status];
    $('.stamp').textContent=field.route.options[order.route].textContent+'\n'+dateFormat.format(new Date(order.date))+' в '+order.time+'\n'+plural(order.guests,'гость','гостя','гостей')+' · '+plural(order.machines,'снегоход','снегохода','снегоходов');
    if(order.status==='new' && 'estimate' in order)
      $('.stamp').textContent+='\n'+(order.estimate?'За группу ≈ '+money(order.estimate):'Цена по запросу');
    const ans=$('.answer');
    ans.hidden=order.status==='new';
    ans.textContent='';
    if(order.status==='pending'){
      const due=new Date(order.deadline+'Z').toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit',timeZone:'UTC'});
      ans.textContent='За группу '+money(order.total)+'\nПредоплата '+money(order.deposit)+' до '+due+' по времени Шерегеша.';
      if(order.deadline<=localNow().toISOString().slice(0,16))ans.textContent+=' Срок истёк. Уточните условия у менеджера.';
    } else if(order.status==='confirmed'){
      ans.textContent='За группу '+money(order.total)+'\nВнесено '+money(order.deposit)+' · Остаток '+money(order.total-order.deposit);
    }else if(order.status==='rejected')ans.textContent='Это время недоступно. Выберите другую дату в новой заявке.';
    $('#done .notice').textContent=(order.status==='new'?'Поездка ещё не подтверждена. ':'')+'Демо без реального бронирования, отправки данных и оплаты.';
    form.hidden=true;done.hidden=false;$('.past').hidden=false;
    if(!modal.open)modal.showModal();
    modal.scrollTop=0;
    $('#done .deskLink').dataset.id=order.id;
    $('#done .deskLink').focus({preventScroll:true});
  }
  $('.past').hidden=!window.readOrders().length;
  $('.past').onclick=()=>guestTicket();
  document.addEventListener('view-ticket',e=>guestTicket(e.detail));
  window.addEventListener('storage',e=>{
    if(e.key!==key)return;
    $('.past').hidden=!window.readOrders().length;
    if(modal.open&&!done.hidden)guestTicket($('#done .deskLink').dataset.id)
  });
  all('.deskLink').forEach(b=>b.onclick=()=>{
    if(modal.open)modal.close();
    window.openDesk(b.dataset.id)
  });
  // Lightweight snow in three depth ranges. Stop the canvas when off screen.
  const canvas=$('#powder'),ctx=canvas.getContext('2d'),hero=$('.hero'),weather=$('.weather');
  let width,height,flakes,wind=0,target=0,frame=0,t0=0,show=true,enabled=true;
  function size(){
    width=hero.clientWidth;height=hero.clientHeight;
    const scale=Math.min(window.devicePixelRatio||1,1.6);
    canvas.width=width*scale;canvas.height=height*scale;
    ctx.setTransform(scale,0,0,scale,0,0);
    flakes=Array.from({length:Math.min(210,Math.round(width*height/4400))},()=>{
      const depth=Math.random()**2;
      return {x:Math.random()*width,y:Math.random()*height,r:.55+depth*2.35,depth,phase:Math.random()*6.28};
    });
  }
  function tick(t){
    const dt=Math.min(.04,(t-t0)/1000);t0=t;
    ctx.clearRect(0,0,width,height);
    wind+=(target-wind)*Math.min(1,dt*3);
    ctx.fillStyle='white';
    for(const p of flakes){
      const drift=Math.sin(t*.00145+p.phase);
      p.x+=dt*(-20+drift*16+wind*60)*(p.depth+.6);
      p.y+=dt*(22+p.depth*67);
      if(p.y>height+5){p.y=-4;p.x=Math.random()*width}
      if(p.x< -5)p.x=width+4;
      if(p.x>width+5)p.x=-4;
      ctx.globalAlpha=(.33+.2*drift+.19*p.depth)*Math.min(1,t/900);
      ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,2*Math.PI);ctx.fill();
    }
    frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);
    ctx.clearRect(0,0,width,height);
    if(enabled&&show&&!reduced.matches&&!document.hidden&&!document.querySelector('dialog[open]'))frame=requestAnimationFrame(tick);
  }
  hero.addEventListener('pointermove',e=>{target=2*e.clientX/width-1;hero.style.setProperty("--px",(-target*9)+"px");hero.style.setProperty("--py",(6-12*e.clientY/height)+"px")},{passive:true});
  hero.onpointerleave=()=>{target=0;hero.style.removeProperty("--px");hero.style.removeProperty("--py")};
  weather.onclick=()=>{
    enabled=!enabled;
    weather.title=enabled?'Выключить снег':'Включить снег';
    weather.setAttribute('aria-label',weather.title);
    weather.setAttribute('aria-pressed',String(enabled));
    sync()
  };
  const dialogs=new MutationObserver(sync);
  all('dialog').forEach(d=>dialogs.observe(d,{attributes:true,attributeFilter:['open']}));
  size();
  new ResizeObserver(size).observe(hero);
  new IntersectionObserver(([e])=>{show=e.isIntersecting;sync()}).observe(hero);
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',sync);
})();
