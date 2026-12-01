(()=>{
 const fetchJson=async url=>{const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw new Error('Não foi possível consultar '+url);return r.json();};
 const show=item=>{
  const headline=item.title||'',summary=item.summary||'',url=/^\/blog\/[a-z0-9/-]+\/$/.test(item.url||'')?item.url:'/blog/?artigo='+encodeURIComponent(item.id);
  const preview=document.querySelector('.journal-preview');
  if(preview){
   const label=preview.querySelector('.journal-label'),title=preview.querySelector('h3'),p=preview.querySelector('p'),signature=preview.querySelector('.journal-signature');
   if(label)label.textContent=item.category;
   if(title)title.textContent=headline;
   if(p)p.textContent=summary;
   if(signature)signature.textContent=item.author||'Edilene Gaivota';
   let link=preview.querySelector('a.journal-preview-link');
   if(!link){link=document.createElement('a');link.className='text-link journal-preview-link';preview.insertBefore(link,signature||null);}
   link.href=url;link.textContent='Ler a publicação';
  }
  const windowCard=document.querySelector('.editorial-window');
  if(windowCard){
   const label=windowCard.querySelector('.journal-label'),title=windowCard.querySelector('h4'),p=windowCard.querySelector('p'),link=windowCard.querySelector('a');
   if(label)label.textContent='Leitura em destaque';
   if(title)title.textContent=headline;
   if(p)p.textContent=summary;
   if(link){link.href=url;link.textContent='Ler o artigo completo';}
  }
 };
 fetchJson('/data/journal.json').then(journal=>{
  const authored=Array.isArray(journal?.items)?journal.items.filter(item=>item&&item.automatic!==true&&typeof item.id==='string'&&item.id.trim()&&typeof item.title==='string'&&item.title.trim()&&typeof item.summary==='string'&&item.summary.trim()):[];
  if(authored.length)show(authored.find(item=>item.featured===true)||authored[0]);
 }).catch(()=>{});
})();
