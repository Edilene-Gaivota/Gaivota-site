/**
 * Gaivota — estimativa predial por aferição indireta.
 * Fontes e limites em /docs/metodologia-simulador-inss.md.
 * Não substitui o SERO; não aplica decadência, CPRB ou fator de ajuste.
 */
export const VERSION = '1.0.0';
export const DEMO_VAU = 2000;
export const UFS = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');
export const DESTINATIONS = Object.freeze({casa:'Casa residencial',multifamiliar:'Prédio residencial',comercial:'Comercial — salas e lojas',galpao:'Galpão industrial',other:'Outra obra / não predial'});
export const CATEGORIES = Object.freeze({nova:'Obra nova',acrescimo:'Acréscimo',reforma:'Reforma',demolicao:'Demolição'});
export const CONTRIBUTIONS = Object.freeze([
  {code:'1138-31',label:'Contribuição patronal',basisPoints:2000},
  {code:'1082-31',label:'Contribuição dos segurados',basisPoints:800},
  {code:'1646-31',label:'GILRAT',basisPoints:300},
  {code:'1170-31',label:'Salário-educação',basisPoints:250,thirdParty:true},
  {code:'1176-31',label:'INCRA',basisPoints:20,thirdParty:true},
  {code:'1200-31',label:'SEBRAE',basisPoints:60,thirdParty:true},
  {code:'1184-31',label:'SESI',basisPoints:150,thirdParty:true},
  {code:'1181-31',label:'SENAI',basisPoints:100,thirdParty:true}
]);

// Aceita a convenção brasileira e ponto decimal não ambíguo, sem remover lixo.
// "1.500" é mil e quinhentos. Não converte valores vazios obrigatórios em zero.
export function parseDecimal(value, {optional=false}={}) {
  if (typeof value === 'number') return Number.isFinite(value) && value >= 0 && Math.abs(value*100-Math.round(value*100)) < 0.000001 ? value : NaN;
  if (typeof value !== 'string') return NaN;
  let s = value.trim().replace(/^R\$\s*/, '');
  if (!s) return optional ? 0 : NaN;
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s)) s = s.replaceAll('.','').replace(',','.');
  else if (/^\d+(,\d{1,2})?$/.test(s)) s = s.replace(',','.');
  else if (!/^\d+\.\d{1,2}$/.test(s)) return NaN;
  const n=Number(s);
  return Number.isFinite(n) && n >= 0 ? n : NaN;
}

function roundedDivision(numerator, denominator) {
  const n=BigInt(numerator), d=BigInt(denominator);
  return Number((n+d/2n)/d);
}
const hundredths=n=>Math.round(n*100);
export function equivalencePercent(destination, mainArea) {
  if(destination==='casa') return mainArea<=1000 ? 89 : 85;
  if(destination==='multifamiliar') return mainArea<=1000 ? 90 : 86;
  if(destination==='comercial') return mainArea<=3000 ? 86 : 83;
  if(destination==='galpao') return 95;
  throw new RangeError('Destinação fora do cálculo predial simplificado.');
}
export function socialPercent(totalArea) {
  if(totalArea<=100) return 20;
  if(totalArea<=200) return 40;
  if(totalArea<=300) return 55;
  if(totalArea<=400) return 70;
  return 90;
}
export function calculateContributions(baseCents, simples=false) {
  if(!Number.isSafeInteger(baseCents) || baseCents<0) throw new RangeError('Base inválida.');
  return CONTRIBUTIONS.filter(row=>!simples || !row.thirdParty).map(row=>({...row,rate:row.basisPoints/100,amountCents:roundedDivision(BigInt(baseCents)*BigInt(row.basisPoints),10000)}));
}

export function normalize(raw={}) {
  return {
    person:raw.person, accounting:raw.accounting || 'unknown', taxRegime:raw.taxRegime || 'unknown', payrollRelief:raw.payrollRelief || 'no',
    uf:raw.uf, destination:raw.destination, category:raw.category || 'nova', structure:raw.structure || 'alvenaria',
    area:parseDecimal(raw.area), covered:parseDecimal(raw.covered ?? '',{optional:true}), uncovered:parseDecimal(raw.uncovered ?? '',{optional:true}),
    remuneration:parseDecimal(raw.remuneration ?? '',{optional:true}), specialCase:raw.specialCase===true,
    reference:raw.reference || 'demo', vau:raw.reference==='demo' || !raw.reference ? DEMO_VAU : parseDecimal(raw.vau),
    referenceMonth:raw.referenceMonth || '', vauConfirmed:raw.vauConfirmed===true
  };
}

export function orientation(input) {
  if(input.person==='pj' && input.accounting==='regular') return {
    kind:'regular-accounting', title:'O caminho é a contabilidade regular.', amountCents:null,
    explanation:'Quando a obra é aferida por contabilidade regular e cumpre os requisitos, o SERO não gera novo DARF da aferição. Isso não significa que o INSS de toda a obra seja zero.',
    warnings:['É necessário conferir os lançamentos da obra nos livros Diário e Razão ou na ECD, as declarações exigidas e os recolhimentos mensais. Eventuais débitos anteriores permanecem sujeitos à regularização.'],
    nextSteps:['Confirmar a escrituração completa e regular da obra.','Conferir CNO, declarações e recolhimentos com o contador responsável.','Selecionar a aferição por contabilidade regular no SERO, se preenchidos os requisitos.']
  };
  const reasons=[];
  if(input.person==='pj' && input.payrollRelief!=='no') reasons.push('A desoneração e a reoneração gradual dependem do enquadramento da empresa, do CNO e das competências da execução. Este cálculo simplificado não aplica uma alíquota única a essa situação.');
  if(input.person==='pj' && input.taxRegime==='unknown') reasons.push('Precisamos confirmar se a empresa é optante pelo Simples Nacional na data da conclusão da aferição. Isso muda as contribuições a terceiros.');
  if(input.destination==='other') reasons.push('Obras não prediais, como redes, pavimentação e instalações, e projetos com mais de uma destinação exigem dados e critérios próprios. Não é adequado estimá-las pela área de uma casa.');
  if(input.specialCase) reasons.push('Partes antigas, aferição parcial, mudança de responsável, pré-moldados, isenção ou outras particularidades precisam de análise dos documentos antes da estimativa.');
  return reasons.length ? {kind:'review',title:'Vamos olhar os detalhes da sua obra.',amountCents:null,explanation:'As informações indicam um caso que precisa de análise específica. Por isso, não foi calculado um valor genérico.',warnings:reasons,nextSteps:['Separar projeto ou alvará, dados do CNO e período da execução.','Reunir folha e documentos vinculados à obra, quando houver.','Conversar com a Gaivota para definir a forma de aferição.']} : null;
}

export function validate(input, {step=3,asOfMonth=new Date().toISOString().slice(0,7)}={}) {
  const errors=[];
  const add=(field,message)=>errors.push({field,message});
  if(!['pf','pj'].includes(input.person)) add('person','Escolha pessoa física ou pessoa jurídica.');
  if(input.person==='pj') {
    if(!['unknown','regular','indirect'].includes(input.accounting)) add('accounting','Confira a opção de contabilidade.');
    if(!['standard','simples','unknown'].includes(input.taxRegime)) add('tax-regime','Confira o regime da empresa.');
    if(!['no','yes','unknown'].includes(input.payrollRelief)) add('payroll-relief','Confira a informação sobre desoneração.');
  }
  if(step===1 || errors.length || orientation(input)) return errors;
  if(!UFS.includes(input.uf)) add('uf','Selecione a UF em que a obra está localizada.');
  if(!Object.hasOwn(DESTINATIONS,input.destination)) add('destination','Selecione o uso da construção.');
  if(!Object.hasOwn(CATEGORIES,input.category)) add('category','Selecione a categoria da obra.');
  if(!['alvenaria','mista'].includes(input.structure)) add('structure','Selecione o tipo de construção.');
  if(!Number.isFinite(input.area)||input.area<=0||input.area>1000000) add('area','Informe a área principal entre 0,01 e 1.000.000 m², com até duas casas decimais.');
  for(const [field,label] of [['covered','complementar coberta'],['uncovered','complementar descoberta']]) {
    if(!Number.isFinite(input[field])||input[field]<0||input[field]>1000000) add(field,`Confira a área ${label}. Use um valor positivo ou zero, com até duas casas decimais.`);
  }
  if(!Number.isFinite(input.remuneration)||input.remuneration<0||input.remuneration>1000000000000) add('remuneration','Informe uma remuneração válida, com até duas casas decimais. Deixe em branco quando não souber.');
  if(step===2) return errors;
  if(!['demo','manual'].includes(input.reference)) add('reference','Escolha como deseja testar a simulação.');
  if(input.reference==='manual') {
    if(!Number.isFinite(input.vau)||input.vau<=0||input.vau>100000) add('vau','Informe o VAU do SERO entre R$ 0,01 e R$ 100.000,00 por m², com até duas casas decimais.');
    if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(input.referenceMonth)||input.referenceMonth<'2021-06'||input.referenceMonth>asOfMonth) add('reference-month','Informe o mês da tabela VAU, de junho de 2021 até o mês atual.');
    if(!input.vauConfirmed) add('vau-confirm','Confirme que o VAU corresponde à UF, à destinação e ao mês selecionados.');
  }
  return errors;
}

export function simulate(raw,options={}) {
  const input=normalize(raw), errors=validate(input,{...options,step:3});
  if(errors.length) return {kind:'invalid',errors};
  const route=orientation(input);
  if(route) return {...route,input,version:VERSION};
  const area100=hundredths(input.area), covered100=hundredths(input.covered), uncovered100=hundredths(input.uncovered);
  const totalArea=(area100+covered100+uncovered100)/100;
  const equivalence=equivalencePercent(input.destination,input.area);
  // Pesos em centésimos de centésimo de m², preservados até calcular o custo.
  const weighted=BigInt(area100)*BigInt(equivalence)+BigInt(covered100)*50n+BigInt(uncovered100)*25n;
  const equivalentArea=Number(weighted)/10000;
  const costCents=roundedDivision(weighted*BigInt(hundredths(input.vau)),10000);
  const laborPercent=input.structure==='alvenaria'?20:15;
  const categoryPercent={nova:100,acrescimo:100,reforma:35,demolicao:10}[input.category];
  const social=input.person==='pf'?socialPercent(totalArea):100;
  const rmtCents=roundedDivision(BigInt(costCents)*BigInt(laborPercent)*BigInt(categoryPercent)*BigInt(social),1000000);
  const declaredCents=hundredths(input.remuneration);
  const appliedRemunerationCents=Math.min(rmtCents,declaredCents);
  const baseCents=Math.max(0,rmtCents-appliedRemunerationCents);
  const simples=input.person==='pj'&&input.taxRegime==='simples';
  const contributions=calculateContributions(baseCents,simples);
  const amountCents=contributions.reduce((sum,row)=>sum+row.amountCents,0);
  const warnings=[];
  if(input.reference==='demo') warnings.push('VAU fictício de R$ 2.000,00/m², igual para todas as UFs e destinações neste exemplo. Este valor demonstra a conta; não prevê o valor da sua obra nem corresponde à tabela oficial.');
  else {
    warnings.push('VAU informado por você, sem validação automática junto à Receita. O SERO usa o VAU do mês em que a aferição é realizada.');
    if(input.referenceMonth!==(options.asOfMonth||new Date().toISOString().slice(0,7))) warnings.push('A competência informada é anterior ao mês atual. O resultado é um cenário histórico; atualize o VAU para uma aferição atual.');
  }
  if(input.person==='pj'&&input.accounting==='unknown') warnings.push('A contabilidade ainda não foi confirmada. Este resultado é apenas o cenário de aferição indireta; uma PJ com contabilidade regular pode seguir outro procedimento.');
  if(simples) warnings.push('O cenário considera opção válida pelo Simples Nacional na data da conclusão da aferição, sem desoneração da folha. As contribuições a terceiros de 5,8% não foram incluídas.');
  if(input.structure==='mista') warnings.push('O enquadramento como madeira ou mista depende do material da estrutura e das paredes externas e da documentação comprobatória. Apenas telhado de madeira não define esse enquadramento.');
  if(input.covered>0||input.uncovered>0) warnings.push('As áreas complementares devem ter a mesma destinação e tipo desta simulação. Piscina, quadra e estacionamento térreo fora da projeção principal podem se enquadrar; varanda, sacada e terraço sobre laje não recebem automaticamente a redução de área complementar.');
  if(input.category==='acrescimo') warnings.push('A área informada deve corresponder somente ao acréscimo, sem somar a área preexistente. Projetos com mais de uma categoria simultânea precisam de análise própria.');
  if(declaredCents>rmtCents) warnings.push('A remuneração informada supera a base estimada. O saldo da simulação foi limitado a zero; isso não representa crédito disponível para restituição ou compensação.');
  const adjustmentThreshold=totalArea<=350?50:70;
  const adjustmentPossible=input.person==='pf'&&rmtCents>0&&declaredCents*100>=rmtCents*adjustmentThreshold;
  if(adjustmentPossible) warnings.push(`As remunerações informadas alcançam ${adjustmentThreshold}% da RMT deste cenário. Pode existir enquadramento no fator de ajuste, mas ele depende também das declarações e dos demais requisitos. O simulador não aplicou esse benefício nem zerou o saldo por esse motivo.`);
  if(input.person==='pf'&&input.destination==='casa'&&totalArea<=70) warnings.push('Área até 70 m² não garante isenção. Uso próprio, padrão, outros imóveis e contratação de mão de obra são alguns dos elementos que precisam ser verificados.');
  if(input.person==='pf') warnings.push('O fator social usa a área bruta total da categoria, em faixas. A mudança de faixa pode produzir uma alteração maior no resultado; não é uma tabela progressiva.');
  const assumptions=[
    'Uma destinação, uma categoria e um tipo construtivo, com aferição de toda a área informada. A área do terreno não entra na conta.',
    'Período integralmente não decadente. Não foram examinadas datas nem documentos da execução.',
    'Sem desoneração/CPRB, isenção especial, pré-moldados, crédito de concreto usinado ou créditos específicos por código de receita.',
    'Somente a remuneração elegível de empregados informada foi abatida, sem atualização automática. Guias, notas, retenções, MEI e autônomos não são abatidos nesse campo.',
    'Não aplica o fator de ajuste. Não inclui juros, multas, honorários, taxas ou custos cartorários.',
    'Áreas equivalentes preservadas com até quatro casas decimais; custo e RMT arredondados em centavos, contribuições arredondadas por código. O processamento do SERO pode produzir diferenças de arredondamento.'
  ];
  return {kind:'calculation',version:VERSION,input,demo:input.reference==='demo',totalArea,equivalentArea,equivalence,laborPercent,categoryPercent,socialPercent:social,costCents,rmtCents,declaredCents,appliedRemunerationCents,baseCents,contributions,totalRate:simples?31:36.8,amountCents,warnings,assumptions,adjustmentPossible};
}
