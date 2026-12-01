(()=>{
 const $=s=>document.querySelector(s),list=$('#journal-list'),status=$('#journal-status'),search=$('#journal-search'),filters=[...document.querySelectorAll('[data-topic]')],dialog=$('#journal-article'),box=$('#journal-article-content');
 let items=[],topic='',opener,loading=false,initial=true,dirty=false;
 const topics={'Construção civil':'Regularização de obras','Previdência':'Previdência','Trabalhista e eSocial':'Empresas e trabalho','Obrigações fiscais':'Rotina fiscal'};
 const make=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls||'';if(text!==undefined)e.textContent=text;return e;};
 const normalized=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const date=n=>new Intl.DateTimeFormat('pt-BR',{day:'numeric',month:'long',year:'numeric',timeZone:'America/Sao_Paulo'}).format(typeof n==='string'?new Date(n+'T12:00:00Z'):n);
 const byline=i=>'Por '+(i.author||'Edilene Gaivota');
 const articlePath=i=>typeof i.url==='string'&&/^\/blog\/[a-z0-9/-]+\/$/.test(i.url)?i.url:null;
 function close(){dialog.close();const url=new URL(location.href);url.searchParams.delete('artigo');history.replaceState(null,'',url);opener?.focus();}
 function sourceLink(i){
  const section=make('section','news-references'),list=make('ol'),sources=i.sources?.length?i.sources:[{name:i.sourceName||'Fonte oficial',url:i.sourceUrl}];
  section.append(make('h3','','Referências'));
  sources.forEach(s=>{const entry=make('li'),a=make('a','',s.name);a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';entry.append(a,document.createTextNode('. Disponível em: '+s.url+'. Acesso em: '+date(s.accessedAt||'2026-11-30')+'.'));list.append(entry);});
  section.append(list);return section;
 }
 function paragraphWithLinks(text,links,used){
  const p=make('p');let rest=text;
  while(rest){const candidates=links.filter(l=>!used.has(l.text)&&rest.includes(l.text)).map(l=>({...l,index:rest.indexOf(l.text)})).sort((a,b)=>a.index-b.index);if(!candidates.length){p.append(document.createTextNode(rest));break;}const link=candidates[0];p.append(document.createTextNode(rest.slice(0,link.index)));const a=make('a','',link.text);a.href=link.url;a.target='_blank';a.rel='noopener noreferrer';p.append(a);used.add(link.text);rest=rest.slice(link.index+link.text.length);}
  return p;
 }
 function open(item,button){
  if(articlePath(item)){location.assign(articlePath(item));return;}
  opener=button;box.replaceChildren();
  box.append(make('p','portal-meta',item.category+' · '+(item.dateKind==='updated'?'Documento atualizado em ':'Publicado em ')+date(item.publishedAt)),Object.assign(make('h2','',item.title),{id:'journal-article-title'}),make('p','portal-meta',byline(item)));
  box.append(make('p','',item.summary));
  const usedLinks=new Set();(Array.isArray(item.body)?item.body:item.body.split(/\n\s*\n/)).forEach(p=>box.append(paragraphWithLinks(p,item.inlineLinks||[],usedLinks)));
  if(item.question&&item.answer){const d=make('details'),s=make('summary','',item.question);d.append(s,make('p','',item.answer));box.append(d);}
  if(item.perspective){const aside=make('aside','portal-note');aside.append(make('h3','','Meu olhar sobre o assunto'),make('p','',item.perspective));box.append(aside);}
  if(item.sourceUrl)box.append(sourceLink(item));
  dialog.showModal();const url=new URL(location.href);url.searchParams.set('artigo',item.id);history.replaceState(null,'',url);
 }
 function cardFor(item){
  const card=make('article','portal-card'+(item.featured?' featured':'')),path=articlePath(item),button=make(path?'a':'button',path?'article-read-link':'','Continuar a leitura');if(path)button.href=path;else{button.type='button';button.addEventListener('click',()=>open(item,button));}button.setAttribute('aria-label','Continuar a leitura: '+item.title);
  const priority=item.featured?'EM DESTAQUE · ':'';
  card.append(make('p','portal-meta',priority+item.category+' · '+(item.dateKind==='updated'?'Atualização: ':'')+date(item.publishedAt)));
  card.append(make('h3','',item.title),make('p','',item.summary),make('p','portal-meta',byline(item)),button);return card;
 }
 function render(){
  const term=normalized(search.value.trim()),found=items.filter(i=>(!topic||i.category===topic||topics[i.category]===topic||(topic==='INSS de obras'&&i.category==='Construção civil'&&/sero|inss|previd/i.test(i.title+' '+i.summary)))&&(!term||normalized(i.title+' '+i.summary+' '+i.body+' '+(i.question||'')+' '+(i.answer||'')).includes(term)));
  const articles=found;list.replaceChildren();status.textContent=articles.length===1?'1 publicação':articles.length?articles.length+' publicações':'Nenhuma publicação'+(topic?' neste assunto':'')+(term?' para esta busca':'')+'.';
  if(!articles.length){const card=make('div','portal-empty'),mark=make('span','portal-empty-mark','“'),content=make('div');mark.setAttribute('aria-hidden','true');content.append(make('h3','',items.length?'Vamos tentar outro caminho?':topic?'Este assunto terá seu espaço.':'Nossa primeira leitura está por vir.'),make('p','',items.length?'Não há publicações com esses filtros. Experimente outro assunto ou uma palavra diferente.':'Ainda não publiquei textos'+(topic?' sobre '+topic:' por aqui')+'. Em breve, este espaço vai reunir perguntas e minha perspectiva sobre o que acontece na prática.'));if(term||topic){const reset=make('button','','Ver todos os assuntos');reset.type='button';reset.addEventListener('click',()=>{topic='';search.value='';filters.forEach(b=>b.setAttribute('aria-pressed',String(!b.dataset.topic)));render();});content.append(reset);}card.append(mark,content);list.append(card);return;}
  articles.forEach(i=>list.append(cardFor(i)));
 }
 async function fetchJson(url){const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error();return r.json();}
 async function load(){
  if(loading)return;loading=true;
  try{
   const journal=await fetchJson('/data/journal.json');
   if(!Array.isArray(journal.items))throw Error('Publicações indisponíveis');
   const authored=journal.items.filter(i=>i&&i.automatic!==true),changed=initial||dirty||JSON.stringify(items)!==JSON.stringify(authored);
   items=authored;
   // Do not replace a focused card or interrupt an open article during polling.
   if(changed&&!dialog.open&&!list.contains(document.activeElement)){render();dirty=false;}else{dirty=changed;}
   if(initial){const url=new URL(location.href),id=url.searchParams.get('artigo'),item=items.find(i=>i.id===id);if(item)open(item);else if(id?.startsWith('oficial-')){url.searchParams.delete('artigo');history.replaceState(null,'',url);}initial=false;}
  }catch{status.textContent='As publicações autorais estão indisponíveis no momento.';}
  finally{loading=false;}
 }
 filters.forEach(b=>b.addEventListener('click',()=>{topic=b.dataset.topic;filters.forEach(t=>t.setAttribute('aria-pressed',String(t===b)));render();}));search.addEventListener('input',render);dialog.querySelector('.article-close').addEventListener('click',close);dialog.addEventListener('cancel',e=>{e.preventDefault();close();});dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}});fetch('/api/feedback/session',{cache:'no-store'}).then(r=>r.json()).then(d=>{$('#journal-owner-link').hidden=!d.owner;}).catch(()=>{});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)load();});setInterval(()=>{if(!document.hidden)load();},60000);load();
})();
