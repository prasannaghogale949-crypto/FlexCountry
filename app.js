const BASE='https://recqixiprmkbirzyvjlw.supabase.co/rest/v1/';
const KEY='sb_publishable_srhBxOEbXkG7eRiThK__VA_7e_rApox';
const $=id=>document.getElementById(id);
const region=new Intl.DisplayNames(['en'],{type:'region'});
const name=c=>region.of(c);
const flag=c=>String.fromCodePoint(...[...c].map(x=>127397+x.charCodeAt(0)));
const label=c=>`${flag(c)} ${name(c)}`;
const RIVALS=[['IN','PK'],['US','CN'],['BR','AR']];
let codes=[],board=[],feed=[],state,offset=0,selected=null,lastLeader=null,seen=null;

async function api(path,body){
  const r=await fetch(BASE+path,{method:body?'POST':'GET',headers:{apikey:KEY,'Content-Type':'application/json'},body:body&&JSON.stringify(body)});
  const d=await r.json(); if(!r.ok) throw new Error(d.message); return d;
}
function el(tag,text,cls){const e=document.createElement(tag); if(text!=null)e.textContent=text; if(cls)e.className=cls; return e;}
function btn(text,fn){const b=el('button',text); b.onclick=fn; return b;}
const points=c=>board.find(x=>x.country_code===c)?.points||0;
const needed=c=>board[0]&&board[0].country_code!==c?board[0].points-points(c)+1:0;

function openPay(code,amount){
  if(code)$('fCountry').value=code;
  $('fAmount').value=amount||5; $('fError').textContent=''; $('dlg').showModal();
}
function share(code){
  const gap=needed(code);
  const text=(gap?`${name(code)} needs $${gap} to take #1.`:`${name(code)} is #1.`)+' Help defend the flag! (test)';
  const url=location.protocol.startsWith('http')?location.href:'';
  open('https://wa.me/?text='+encodeURIComponent(text+' '+url));
}

async function makeCard(c,certificate){
  await document.fonts.load('800 100px "Big Shoulders Display"');
  const cv=el('canvas'); cv.width=1080; cv.height=1920; const g=cv.getContext('2d');
  const color=certificate||c.amount_usd>=50?'#ffd166':c.amount_usd>=10?'#c9a2ff':'#8fb4ff';
  g.fillStyle='#0d1626'; g.fillRect(0,0,1080,1920); g.strokeStyle=color; g.lineWidth=18; g.strokeRect(50,50,980,1820); g.textAlign='center';
  const w=(t,y,s,f='#edf3fd')=>{g.fillStyle=f; g.font=`800 ${s}px "Big Shoulders Display", Impact`; g.fillText(t,540,y,900);};
  if(certificate)w("Country's Pride",300,130,color);
  w(flag(c.country_code),600,260); w(name(c.country_code),800,150);
  w(certificate?'Weekly champion':'#'+String(c.serial_no).padStart(4,'0'),1100,certificate?110:260,color);
  w('@'+c.handle,1300,100);
  w('Week of '+c.week_start.slice(0,10),1500,60,'#9db0cc');
  if(certificate)w(`Verify: ${c.country_code}-${c.week_start.slice(0,10)}-${c.handle}`,1620,45,'#9db0cc');
  if(certificate||c.is_test)w('TEST',1780,70,'#ff7086');
  const a=el('a'); a.href=cv.toDataURL(); a.download=`${c.country_code}-${c.handle}.png`; a.click();
}

function render(){
  const [a,b]=board, pa=a?.points||0, pb=b?.points||0;
  $('heroA').textContent=a?label(a.country_code):'Your country';
  $('heroB').textContent=b?label(b.country_code):'Its rival';
  $('ptsA').textContent='$'+pa; $('ptsB').textContent='$'+pb;
  $('knot').style.left=(pa+pb?Math.min(90,Math.max(10,pb/(pa+pb)*100)):50)+'%';
  const q=$('search').value.toLowerCase();
  const rows=codes.map(c=>({c,p:points(c),r:board.find(x=>x.country_code===c)?.position}))
    .sort((a,b)=>(a.r||999)-(b.r||999)||name(a.c).localeCompare(name(b.c)));
  $('board').replaceChildren(...rows.filter(x=>name(x.c).toLowerCase().includes(q)).map(x=>{
    const row=el('div',null,'row'), end=el('span',null,'end');
    row.append(el('span',`${x.r?x.r+'.':'–'} ${label(x.c)}${x.p?' 👑':''}`));
    end.append(el('b','$'+x.p),btn('Roster',()=>{selected=x.c;roster().then(()=>$('rosterBox').scrollIntoView({behavior:'smooth'}));}),
      btn(needed(x.c)?`Take #1: $${needed(x.c)}`:'Back',()=>openPay(x.c,needed(x.c))),btn('Share',()=>share(x.c)));
    row.append(end); return row;
  }));
  $('duels').replaceChildren(...RIVALS.map(([a,b])=>{
    const box=el('div',null,'box'), s=el('div',null,'split'), bar=el('div',null,'bar'), i=el('i');
    const pa=points(a), pb=points(b);
    s.append(el('span',`${label(a)} $${pa}`),el('span',`$${pb} ${label(b)}`));
    i.style.width=(pa+pb?pa/(pa+pb)*100:50)+'%'; bar.append(i); box.append(s,bar); return box;
  }));
}

async function roster(){
  if(!selected)return;
  const rows=await api(`contributors?week_start=eq.${encodeURIComponent(state.week)}&country_code=eq.${selected}&order=position`);
  $('rosterBox').hidden=false; $('rosterTitle').textContent=`${label(selected)} roster`;
  const top=rows[0];
  $('roster').replaceChildren(...(rows.length?rows.map(p=>{
    const row=el('div',null,'row'+(p.total>=50?' patron':p.total>=10?' knight':''));
    const badges=[p.total>=10&&'✔',p.weeks>1&&p.weeks+'x',p.founder&&'Founder'].filter(Boolean).join(' ');
    row.append(el('b',`${p.position===1?'👑 ':''}@${p.handle} ${badges}`));
    if(p.position===1&&p.title)row.append(el('span',p.title,'soft'));
    const end=el('span',null,'end'); end.append(el('b','$'+p.total),btn('Card',async()=>{
      const [c]=await api(`cards?week_start=eq.${encodeURIComponent(state.week)}&country_code=eq.${selected}&handle=eq.${p.handle}&order=id.desc&limit=1`); makeCard(c);}));
    if(p.position===1)end.append(btn(`Overthrow for $${top.total+1}`,()=>openPay(selected,top.total+1)));
    row.append(end); return row;
  }):[el('p','No one yet. Be the first citizen.','soft')]));
}

async function hall(){
  const rows=await api('hall_of_champions?order=week_start.desc&limit=20');
  $('hall').replaceChildren(...(rows.length?rows.map(h=>{
    const row=el('div',null,'row');
    row.append(el('span',`${h.week_start.slice(0,10)} · ${label(h.country_code)} $${h.points} · @${h.handle}`),btn('Certificate',()=>makeCard(h,true)));
    return row;
  }):[el('p','The first champion is crowned at the next reset.','soft')]));
  const h=rows[0];
  if(h&&Date.parse(state.week)-Date.parse(h.week_start)===604800000){
    const a=el('a',`Spotlight: ${label(h.country_code)} champion @${h.handle}`,'box'); a.href='https://instagram.com/'+h.handle; a.target='_blank'; a.rel='noopener'; a.style.display='block'; a.style.color='var(--gold)';
    $('spotlight').replaceChildren(a);
  } else $('spotlight').replaceChildren();
}

async function load(){
  try{
    state=await api('rpc/board_state',{}); offset=Date.parse(state.now)-Date.now();
    const w=encodeURIComponent(state.week);
    [board,feed]=await Promise.all([api(`leaderboard?week_start=eq.${w}&order=position`),api(`cards?week_start=eq.${w}&order=id.desc&limit=10`)]);
    if(feed.length){
      $('ticker').textContent=feed.map(f=>`${f.amount_usd>=50?'🐳':'💧'} @${f.handle} dropped $${f.amount_usd} for ${label(f.country_code)}`).join('     •     ');
    } else $('ticker').textContent='Waiting for the first drop…';
    const leader=board[0]?.country_code;
    if(lastLeader&&leader&&leader!==lastLeader)$('alert').textContent=`Overtake! ${label(leader)} is now #1.`;
    else if(seen!==null&&feed[0]?.id>seen&&feed[0].amount_usd>=50)$('alert').textContent=`Royal Patron @${feed[0].handle} just backed ${label(feed[0].country_code)}!`;
    lastLeader=leader; seen=feed[0]?.id||0;
    render(); await roster(); await hall();
  }catch(e){$('alert').textContent='Error: '+e.message;}
}

function tick(){
  if(!state)return;
  const s=Math.max(0,Math.floor((Date.parse(state.ends_at)-Date.now()-offset)/1000));
  $('clock').textContent=(state.overtime?'SUDDEN DEATH: ':'Resets in ')+`${Math.floor(s/86400)}d ${Math.floor(s/3600)%24}h ${Math.floor(s/60)%60}m ${s%60}s`;
}

$('back').onclick=()=>openPay();
$('close').onclick=()=>$('dlg').close();
$('search').oninput=render;
$('pay').onclick=async()=>{
  const handle=$('fHandle').value.trim().replace(/^@/,'').toLowerCase(), amount=Number($('fAmount').value);
  if(!/^[a-z0-9_.]{2,30}$/.test(handle)){$('fError').textContent='Use 2–30 letters, numbers, _ or . for the handle.';return;}
  if(!Number.isInteger(amount)||amount<1||amount>10000){$('fError').textContent='Enter a whole amount from 1 to 10000.';return;}
  $('pay').disabled=true;
  try{
    const c=await api('rpc/test_pay',{p_country:$('fCountry').value,p_handle:handle,p_amount:amount,p_title:$('fTitle').value||null});
    $('dlg').close(); selected=c.country_code; await load(); await makeCard(c);
  }catch(e){$('fError').textContent=e.message;}
  $('pay').disabled=false;
};

(async()=>{
  try{
    codes=(await api('countries?select=code')).map(c=>c.code);
    $('fCountry').append(...[...codes].sort((a,b)=>name(a).localeCompare(name(b))).map(c=>{const o=el('option',label(c));o.value=c;return o;}));
    $('fCountry').value='IN';
    await load(); tick(); setInterval(load,8000); setInterval(tick,1000);
  }catch(e){$('alert').textContent='Error: '+e.message;}
})();
