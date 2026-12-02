import {simulate,normalize,validate,orientation,DESTINATIONS,CATEGORIES,DEMO_VAU} from './engine.mjs';

const $=id=>document.getElementById(id);
const form=$('sim-form');
const sections=[...form.querySelectorAll('[data-step]')];
const money=cents=>(cents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const number=(value,max=2)=>value.toLocaleString('pt-BR',{maximumFractionDigits:max});
const percent=value=>`${number(value)}%`;
const monthName=value=>/^\d{4}-\d{2}$/.test(value)?`${value.slice(5)}/${value.slice(0,4)}`:value;
const dateParts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit'}).formatToParts(new Date());
const currentMonth=`${dateParts.find(p=>p.type==='year').value}-${dateParts.find(p=>p.type==='month').value}`;
let currentStep=1;
let lastResult=null;
let printDetails=[];

function element(tag,text,className) {
  const node=document.createElement(tag);
  if(text!==undefined) node.textContent=text;
  if(className) node.className=className;
  return node;
}
function radio(name) {return form.querySelector(`input[name="${name}"]:checked`)?.value;}
function readInputs() {
  return {person:radio('person'),accounting:$('accounting').value,taxRegime:$('tax-regime').value,payrollRelief:$('payroll-relief').value,
    uf:$('uf').value,destination:$('destination').value,area:$('area').value,category:$('category').value,structure:$('structure').value,
    covered:$('covered').value,uncovered:$('uncovered').value,remuneration:$('remuneration').value,specialCase:$('special-case').checked,
    reference:radio('reference'),vau:$('vau').value,referenceMonth:$('reference-month').value,vauConfirmed:$('vau-confirm').checked};
}
function appendList(container,items) {
  const list=element('ul');
  items.forEach(item=>list.append(element('li',item)));
  container.replaceChildren(list);
}
function definitionList(container,rows) {
  const dl=element('dl');
  rows.forEach(([label,value])=>{const group=element('div');group.append(element('dt',label),element('dd',value));dl.append(group);});
  container.replaceChildren(dl);
}
function clearErrors() {
  $('form-errors').replaceChildren();
  $('form-errors').hidden=true;
  form.querySelectorAll('[aria-invalid]').forEach(el=>el.removeAttribute('aria-invalid'));
}
function showErrors(errors) {
  const box=$('form-errors');
  box.replaceChildren(element('strong','Vamos conferir estas informações:'));
  const list=element('ul');
  errors.forEach(({field,message})=>{
    const li=element('li'),control=$(field)||form.querySelector(`input[name="${field}"]`);
    if(control) {
      control.setAttribute('aria-invalid','true');
      const details=control.closest('details');
      if(details) details.open=true;
      const link=element('a',message);link.href=`#${control.id || 'sim-form'}`;
      link.addEventListener('click',event=>{event.preventDefault();control.focus();});li.append(link);
    } else li.textContent=message;
    list.append(li);
  });
  box.append(list);box.hidden=false;box.focus();
}
function showStep(step,{focus=true}={}) {
  clearErrors();currentStep=step;form.hidden=false;$('result').hidden=true;
  sections.forEach(section=>{section.hidden=Number(section.dataset.step)!==step;});
  form.querySelectorAll('[data-progress-step]').forEach(item=>{
    const n=Number(item.dataset.progressStep);item.classList.toggle('is-active',n===step);item.classList.toggle('is-complete',n<step);
    if(n===step) item.setAttribute('aria-current','step');else item.removeAttribute('aria-current');
  });
  if(focus) $(`step-title-${step}`).focus();
  syncUI();
}
function syncUI() {
  const raw=readInputs(),input=normalize(raw),pj=raw.person==='pj',regular=pj&&raw.accounting==='regular';
  $('pj-options').hidden=!pj;
  ['tax-regime','payroll-relief'].forEach(id=>{$(id).closest('.field').hidden=regular;});
  const manual=raw.reference==='manual';
  $('reference-demo').hidden=manual;$('reference-manual').hidden=!manual;
  const firstNext=sections[0].querySelector('[data-next]');
  firstNext.textContent=regular?'Ver orientação para a empresa':'Continuar';
  definitionList($('live-summary'),[
    ['Responsável',pj?'Pessoa jurídica':'Pessoa física'],
    ['Construção',DESTINATIONS[raw.destination] || 'A informar'],
    ['Estado',raw.uf],
    ['Área principal',Number.isFinite(input.area)&&input.area>0?`${number(input.area)} m²`:'A informar'],
    ['Referência',regular?'Contabilidade regular':manual?`VAU informado · ${monthName(raw.referenceMonth) || 'mês a informar'}`:'Exemplo didático']
  ]);
}
function nextStep() {
  clearErrors();const input=normalize(readInputs());
  const errors=validate(input,{step:currentStep,asOfMonth:currentMonth});
  if(errors.length) return showErrors(errors);
  const routed=orientation(input);
  // A orientação sobre contabilidade e regime dispensa metragens e VAU.
  if(routed&&(currentStep===2||input.person==='pj')) return calculate();
  showStep(Math.min(3,currentStep+1));
}
function setTable(id,rows) {
  const table=$(id),tbody=table.tagName==='TBODY'?table:table.querySelector('tbody');
  tbody.replaceChildren();
  rows.forEach(cells=>{const tr=element('tr');cells.forEach((value,index)=>{const cell=element(index===0?'th':'td',String(value));if(index===0)cell.scope='row';tr.append(cell);});tbody.append(tr);});
}
function renderWarnings(warnings) {
  const container=$('result-warnings');container.replaceChildren();container.hidden=!warnings.length;
  if(!warnings.length)return;
  container.append(element('p',warnings[0]));
  if(warnings.length>1) {
    const details=element('details'),summary=element('summary','Conferir os cuidados deste cenário'),content=element('div');
    appendList(content,warnings.slice(1));details.append(summary,content);container.append(details);
  }
}
function inputRows(result) {
  const input=result.input,rows=[['Responsável',input.person==='pf'?'Pessoa física':'Pessoa jurídica']];
  if(result.kind!=='calculation') {
    if(input.person==='pj')rows.push(['Contabilidade',{regular:'Regular, conforme informado',indirect:'Aferição indireta',unknown:'Ainda não confirmada'}[input.accounting]]);
    if(input.destination==='other')rows.push(['Tipo de obra','Outra obra / enquadramento específico']);
    return rows;
  }
  rows.push(['Estado',input.uf],['Uso da construção',DESTINATIONS[input.destination]],['Intervenção',CATEGORIES[input.category]],
    ['Área principal',`${number(input.area)} m²`],['Complementares',`${number(input.covered)} m² coberta · ${number(input.uncovered)} m² descoberta`],
    ['Tipo construtivo',input.structure==='alvenaria'?'Alvenaria':'Madeira / mista'],
    [result.demo?'VAU fictício':'VAU informado',`${money(Math.round(input.vau*100))}/m²`],
    ['Referência',result.demo?'Sem competência oficial':monthName(input.referenceMonth)]);
  if(input.person==='pj')rows.push(['Regime',input.taxRegime==='simples'?'Simples Nacional na aferição':'Fora do Simples Nacional']);
  return rows;
}
function renderResult(result) {
  $('copy-status')?.remove();$('copy-fallback')?.remove();
  lastResult=result;const calculation=result.kind==='calculation';
  $('result-mode').textContent=calculation?(result.demo?'EXEMPLO DIDÁTICO · VAU FICTÍCIO':'ESTIMATIVA · VAU INFORMADO'):'ORIENTAÇÃO PARA O SEU CASO';
  $('result-title').textContent=calculation?(result.demo?'Veja a conta deste exemplo.':'Sua estimativa preliminar.') : result.title;
  $('result-subtitle').textContent=calculation?'Contribuições estimadas na aferição, conforme as premissas abaixo.':'O procedimento depende do enquadramento e dos documentos da obra.';
  $('result-amount').textContent=calculation?money(result.amountCents):result.kind==='regular-accounting'?'Sem novo DARF da aferição':'Análise individual';
  $('result-amount').classList.toggle('orientation-amount',!calculation);
  $('result-explanation').replaceChildren(element('p',calculation?(result.demo?'Este é um cenário de teste com índice fictício. Para simular sua obra, informe o VAU correspondente consultado no SERO.':'Este valor foi calculado com o VAU que você informou. A conferência do índice, da documentação e dos créditos é necessária para a apuração definitiva.'):result.explanation));
  renderWarnings(result.warnings);
  definitionList($('result-inputs'),inputRows(result));
  $('breakdown').closest('section').hidden=!calculation;
  $('rate-breakdown').closest('details').hidden=!calculation;
  $('assumptions-title').textContent=calculation?'O que esta simulação considera':'Próximos passos';
  appendList($('result-assumptions'),calculation?result.assumptions:result.nextSteps);
  let record=$('result-record');
  if(!record){record=element('p',undefined,'result-record');record.id='result-record';$('result-assumptions').parentElement.after(record);}
  record.textContent=`Simulação em ${new Date().toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo'})} · método ${result.version}. Fontes: Receita Federal, Manual do SERO v. 3.0 (2024) e orientações de regularização, consultadas em 02/12/2026. `;
  const manualLink=element('a','Consultar Manual do SERO');manualLink.href='https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/manuais/manual-do-sero/manual-do-sero.pdf';manualLink.target='_blank';manualLink.rel='noopener noreferrer';record.append(manualLink,element('br'),element('span','gaivota-consultoria-contabil.pages.dev/simulador-inss-obra/'));
  if(calculation) {
    setTable('breakdown',[
      ['Área principal × equivalência',`${number(result.input.area)} m² × ${percent(result.equivalence)}`],
      ['Complementares consideradas',`${number(result.input.covered)} m² × 50% + ${number(result.input.uncovered)} m² × 25%`],
      ['Área equivalente total',`${number(result.equivalentArea,4)} m²`],
      ['Custo de referência (área equivalente × VAU)',money(result.costCents)],
      ['Percentual de mão de obra',percent(result.laborPercent)],
      ['Percentual da categoria',percent(result.categoryPercent)],
      [result.input.person==='pf'?'Fator social (sobre a remuneração)':'Fator social',''+percent(result.socialPercent)+(result.input.person==='pj'?' — sem redutor para PJ':'')],
      ['Remuneração total estimada (RMT)',money(result.rmtCents)],
      ['Remuneração elegível abatida',money(result.appliedRemunerationCents)],
      ['Base residual da simulação',money(result.baseCents)],
      ['Contribuições — soma por código',`${money(result.amountCents)} (${percent(result.totalRate)})`]
    ]);
    setTable('rate-breakdown',[...result.contributions.map(row=>[`${row.label} · ${row.code}`,percent(row.rate),money(row.amountCents)]),['Total',percent(result.totalRate),money(result.amountCents)]]);
  }
  const message=['Olá, Edilene! Fiz uma simulação no site da Gaivota e gostaria de analisar a minha obra.',...inputRows(result).map(([key,value])=>`${key}: ${value}.`),
    calculation?`Resultado ${result.demo?'didático com VAU fictício':'preliminar com VAU informado'}: ${money(result.amountCents)}.`:result.explanation,
    'Entendo que o cenário depende da documentação e não corresponde a uma guia emitida.'].join('\n');
  $('contact-link').href=`https://wa.me/5511926660609?text=${encodeURIComponent(message)}`;
  form.hidden=true;$('result').hidden=false;$('result-title').focus();
  syncUI();
}
function calculate() {
  clearErrors();const result=simulate(readInputs(),{asOfMonth:currentMonth});
  if(result.kind==='invalid') {
    const first=result.errors[0].field,el=$(first)||form.querySelector(`input[name="${first}"]`),section=el?.closest('[data-step]');
    if(section)showStep(Number(section.dataset.step),{focus:false});
    return showErrors(result.errors);
  }
  renderResult(result);
}
function reportText(result) {
  if(!result)return '';
  const rows=['GAIVOTA CONSULTORIA CONTÁBIL — SIMULAÇÃO DE INSS DE OBRA',
    result.kind==='calculation'?(result.demo?'EXEMPLO DIDÁTICO — VAU FICTÍCIO':'ESTIMATIVA PRELIMINAR — VAU INFORMADO'):'ORIENTAÇÃO DE ENQUADRAMENTO',
    `Emitido em ${new Date().toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo'})}.`,
    '',...inputRows(result).map(([label,value])=>`${label}: ${value}`)];
  if(result.kind==='calculation')rows.push('',`Área equivalente: ${number(result.equivalentArea,4)} m²`,`Custo de referência: ${money(result.costCents)}`,
    `Mão de obra: ${percent(result.laborPercent)}; categoria: ${percent(result.categoryPercent)}; fator social: ${percent(result.socialPercent)}`,
    `RMT: ${money(result.rmtCents)}`,`Remuneração abatida: ${money(result.appliedRemunerationCents)}`,`Base residual: ${money(result.baseCents)}`,
    ...result.contributions.map(row=>`${row.code} — ${row.label} (${percent(row.rate)}): ${money(row.amountCents)}`),
    `TOTAL DO CENÁRIO: ${money(result.amountCents)}`);
  else rows.push('',result.explanation);
  rows.push('','CUIDADOS E LIMITES',...result.warnings.map(text=>`• ${text}`),...(result.assumptions||result.nextSteps||[]).map(text=>`• ${text}`),
    '','Fonte: Receita Federal, Manual do SERO, versão 3.0 (2024), e orientações de regularização. Consulta: 02/12/2026.',
    'https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/manuais/manual-do-sero/manual-do-sero.pdf',
    'https://gaivota-consultoria-contabil.pages.dev/simulador-inss-obra/');
  return rows.join('\n');
}

form.addEventListener('input',event=>{
  event.target.removeAttribute?.('aria-invalid');
  if(['uf','destination','vau','reference-month'].includes(event.target.id))$('vau-confirm').checked=false;
  syncUI();
});
form.addEventListener('change',event=>{
  if(['uf','destination','vau','reference-month'].includes(event.target.id))$('vau-confirm').checked=false;
  syncUI();
});
form.querySelectorAll('[data-next]').forEach(button=>button.addEventListener('click',nextStep));
form.querySelectorAll('[data-prev]').forEach(button=>button.addEventListener('click',()=>showStep(Math.max(1,currentStep-1))));
form.addEventListener('submit',event=>{event.preventDefault();if(currentStep<3)nextStep();else calculate();});
$('example').addEventListener('click',()=>{
  form.reset();$('reference-month').value=currentMonth;
  Object.entries({area:'150',uf:'SP',destination:'casa',category:'nova',structure:'alvenaria'}).forEach(([id,value])=>{$(id).value=value;});
  syncUI();calculate();
});
$('edit').addEventListener('click',()=>showStep(lastResult?.kind==='regular-accounting'||lastResult?.input.person==='pj'?1:2));
$('reset').addEventListener('click',()=>{form.reset();$('reference-month').value=currentMonth;$('details-options').open=false;$('copy-status')?.remove();$('copy-fallback')?.remove();lastResult=null;showStep(1);});
$('copy').addEventListener('click',async()=>{
  const text=reportText(lastResult);
  let status=$('copy-status');if(!status){status=element('p',undefined,'copy-status');status.id='copy-status';status.setAttribute('role','status');$('copy').parentElement.after(status);}
  try{await navigator.clipboard.writeText(text);status.textContent='Resultado copiado com os dados, as premissas e os limites da simulação.';}
  catch {
    status.textContent='Selecione e copie o texto abaixo:';
    let fallback=$('copy-fallback');if(!fallback){fallback=element('textarea');fallback.id='copy-fallback';fallback.readOnly=true;fallback.rows=9;fallback.setAttribute('aria-label','Resultado completo para copiar');status.after(fallback);}
    fallback.value=text;fallback.focus();fallback.select();
  }
});
$('print').addEventListener('click',()=>{if(lastResult)window.print();});
window.addEventListener('beforeprint',()=>{
  printDetails=[...$('result').querySelectorAll('details')].map(node=>({node,open:node.open}));
  printDetails.forEach(({node})=>{node.open=true;});
});
window.addEventListener('afterprint',()=>{printDetails.forEach(({node,open})=>{node.open=open;});printDetails=[];});
$('reference-month').value=currentMonth;$('reference-month').max=currentMonth;$('reference-month').min='2021-06';
showStep(1,{focus:false});
