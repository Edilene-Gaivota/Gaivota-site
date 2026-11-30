(()=>{'use strict';
 const modal=document.querySelector('#screenshot-dialog');let returnFocus=null;
 if(modal){const image=modal.querySelector('img'),caption=modal.querySelector('p');
 document.querySelectorAll('#artigo-completo figure').forEach(figure=>{const source=figure.querySelector('img'),button=document.createElement('button');button.type='button';button.className='figure-expand';button.textContent='Ampliar esta tela';button.setAttribute('aria-label','Ampliar: '+figure.querySelector('figcaption').textContent);button.addEventListener('click',()=>{returnFocus=button;image.src=source.src;image.alt=source.alt;caption.textContent=figure.querySelector('figcaption').textContent;modal.showModal();});figure.insertBefore(button,figure.querySelector('.figure-source'));});
 const close=()=>{modal.close();returnFocus?.focus();};modal.querySelector('button').addEventListener('click',close);modal.addEventListener('cancel',e=>{e.preventDefault();close();});modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}});}
 document.querySelector('[data-print]')?.addEventListener('click',()=>window.print());
})();
