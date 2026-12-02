# Metodologia do Simulador Gaivota de INSS de Obra

**Versão documental:** 1.0  
**Motor de cálculo documentado:** `simulador-inss-obra/engine.mjs`, versão 1.0.0  
**Data de referência da revisão:** 2 de dezembro de 2026  
**Finalidade:** demonstração e estimativa orientativa de um cenário predial delimitado.

## 1 Objetivo e natureza do resultado

O simulador permite explorar como área, destinação, categoria, tipo construtivo, perfil do responsável e remunerações informadas alteram uma estimativa de contribuições relacionadas à aferição de obra. O resultado deve ser identificado como **estimativa do cenário informado** ou, no modo de demonstração, como **resultado de exemplo didático**.

O valor exibido não representa apuração oficial, documento de arrecadação, certidão, parecer sobre o enquadramento da obra ou confirmação de crédito. O sistema não consulta o Cadastro Nacional de Obras (CNO), o eSocial, a DCTFWeb ou o Serviço Eletrônico para Aferição de Obras (SERO). Também não transmite declarações.

As referências normativas orientam a lógica selecionada, mas o programa implementa um subconjunto de situações. Não se promete reprodução integral do SERO nem equivalência oficial de centavos.

## 2 Escopo de utilização

### 2.1 Cenário numérico abrangido

O cálculo abrange uma obra predial com **uma destinação, uma categoria e um tipo construtivo**, considerando toda a área informada e período integralmente não atingido pela decadência. São oferecidos os seguintes grupos:

| Parâmetro | Opções do cálculo simplificado |
|---|---|
| Responsável | Pessoa física; pessoa jurídica no cenário de aferição indireta |
| Destinação | Residencial unifamiliar comum; residencial multifamiliar comum; comercial de salas e lojas; galpão industrial |
| Categoria | Obra nova; acréscimo; reforma; demolição |
| Tipo | Alvenaria; madeira ou mista, conforme o enquadramento informado |
| Áreas | Principal; complementar coberta; complementar descoberta |
| Tributação de PJ | Regra comum ou Simples Nacional, sempre sem desoneração no cenário numérico |
| Abatimento opcional | Remuneração elegível de empregados, informada pelo usuário já no valor apropriado à referência do cenário |

**Casa popular, conjunto habitacional popular e edifício de garagens têm tratamento próprio e estão fora deste cálculo simplificado.** Não devem ser classificados automaticamente como casa comum, prédio residencial comum ou comercial de salas e lojas. Projetos mistos, com mais de uma categoria ou destinação, também exigem análise própria.

### 2.2 Orientação para PJ com contabilidade regular

Quando o usuário informa contabilidade regular, o programa apresenta orientação e não uma estimativa numérica de custo total da obra. A Receita admite a aferição por contabilidade regular para pessoa jurídica com escrituração e declarações adequadas. Nessa forma de aferição, o SERO não gera novo DARF da aferição.

Isso não significa que todas as contribuições da obra sejam inexistentes. Recolhimentos mensais, documentação, escrituração e eventuais débitos anteriores continuam sujeitos à verificação. Ter apenas CNPJ ou contratar um contador não comprova, por si só, contabilidade regular.

Uma resposta “não sei” sobre a contabilidade permite examinar exclusivamente o cenário indireto, acompanhado dessa ressalva. Ela não comprova irregularidade nem impede que a empresa utilize outro procedimento após análise.

### 2.3 Situações encaminhadas para análise

O programa apresenta orientação, sem valor genérico, quando identifica obra não predial ou outra destinação, situação especial declarada, dúvida sobre o Simples Nacional ou uso/dúvida de desoneração da folha. Obras rodoviárias, redes, infraestrutura, instalações e contratos medidos por unidades distintas de metro quadrado não devem receber a fórmula predial automaticamente.

## 3 Referência de custo: VAU

### 3.1 Demonstração com VAU fictício

No modo **Testar exemplo**, utiliza-se:

\[
VAU_{demonstração} = R\$\ 2.000,00/m^2
\]

Esse número é fictício e permanece igual para todas as unidades da Federação e destinações. Foi escolhido para permitir experimentar o funcionamento do sistema sem apresentar uma tabela não verificada como oficial.

A seleção de UF nesse modo identifica o contexto do exemplo, mas **não altera o VAU nem torna o resultado uma previsão regional**. O resultado, o detalhamento e qualquer resumo exportado devem conservar a identificação de demonstração.

### 3.2 VAU informado manualmente

No modo manual, o usuário informa o VAU, a competência e confirma a correspondência com a UF e a destinação escolhidas. Essa confirmação é uma declaração do usuário; o programa não autentica o número junto à Receita.

O VAU oficial pode ser consultado no SERO, na funcionalidade **Consultar Tabela VAU**, por ano e UF. O cálculo oficial utiliza a referência aplicável ao mês da aferição. Informar uma competência anterior produz apenas um cenário com aquela referência de custo; isso não simula integralmente as regras ou a situação fiscal de uma aferição histórica.

Esta versão **não contém tabela oficial automática de VAU por UF e mês**, nem estima uma tabela futura pela inflação ou pelo CUB. Uma futura carga administrativa de dados deve registrar competência, UF, destinação, valor, origem documental e data de conferência. Valores sem verificação não devem receber a identificação de tabela oficial conferida.

## 4 Entradas e interpretação das áreas

A área principal corresponde à área construída considerada no grupo principal do cenário. A área do terreno não integra a fórmula. As áreas complementares são informadas separadamente e não podem estar simultaneamente incluídas na metragem principal.

Garagens ou estacionamentos térreos fora da projeção principal, piscinas e quadras podem constituir áreas complementares nas condições previstas. Varandas, sacadas e terraços sobre lajes não devem receber essa classificação apenas por serem abertos. O enquadramento precisa corresponder ao projeto e aos dados do CNO.

No acréscimo, informa-se somente a parte acrescida. O cenário pressupõe que não existam outras categorias ou destinações simultâneas que alterem os critérios do projeto.

As entradas numéricas aceitam até duas casas decimais. A notação brasileira é reconhecida: `1.500` significa mil e quinhentos; `150,25` significa cento e cinquenta vírgula vinte e cinco. O ponto decimal também é aceito quando não ambíguo, como `150.25`.

## 5 Fórmula implementada

Sejam:

- \(A_p\): área principal informada, em metros quadrados;
- \(A_c\): área complementar coberta, em metros quadrados;
- \(A_d\): área complementar descoberta, em metros quadrados;
- \(e\): coeficiente de equivalência da área principal;
- \(m\): percentual de mão de obra;
- \(c\): fator da categoria;
- \(s\): fator social de pessoa física, ou 1 para PJ;
- \(R\): remunerações elegíveis informadas para abatimento.

### 5.1 Área equivalente e custo do cenário

\[
A_{equivalente} = A_p \times e + A_c \times 0,50 + A_d \times 0,25
\]

\[
Custo_{cenário} = A_{equivalente} \times VAU
\]

O custo calculado é um componente da estimativa por aferição indireta. Não representa orçamento, custo efetivamente incorrido ou valor de mercado do imóvel.

### 5.2 Remuneração e base após abatimento

\[
RMT_{cenário} = Custo_{cenário} \times m \times c \times s
\]

\[
R_{aplicada} = \min(R, RMT_{cenário})
\]

\[
Base_{cenário} = \max(0, RMT_{cenário} - R_{aplicada})
\]

A sigla RMT designa remuneração de mão de obra total. O valor de RMT deste programa é o resultado das premissas simplificadas selecionadas, antes do abatimento opcional informado.

### 5.3 Contribuições

\[
Estimativa = \sum_i arredondar_{centavos}(Base_{cenário} \times alíquota_i)
\]

Somam-se os componentes aplicáveis. O total não deve ser identificado como guia, cobrança ou valor oficialmente apurado.

## 6 Parâmetros do motor

### 6.1 Equivalência da área principal

| Destinação | Área principal do cenário | Coeficiente |
|---|---:|---:|
| Residencial unifamiliar | Até 1.000,00 m² | 89% |
| Residencial unifamiliar | Acima de 1.000,00 m² | 85% |
| Residencial multifamiliar | Até 1.000,00 m² | 90% |
| Residencial multifamiliar | Acima de 1.000,00 m² | 86% |
| Comercial de salas e lojas | Até 3.000,00 m² | 86% |
| Comercial de salas e lojas | Acima de 3.000,00 m² | 83% |
| Galpão industrial | Qualquer área admitida | 95% |

As faixas são aplicadas à área principal integral do cenário; não são uma composição progressiva de parcelas. O uso da área informada como referência pressupõe que ela represente toda a área principal daquela destinação no projeto abrangido.

### 6.2 Mão de obra e categoria

| Tipo construtivo do cenário | Percentual de mão de obra |
|---|---:|
| Alvenaria | 20% |
| Madeira ou mista | 15% |

O tipo madeira ou mista não se caracteriza apenas pela existência de telhado de madeira. A classificação depende das características construtivas e da documentação.

| Categoria | Fator aplicado |
|---|---:|
| Obra nova | 100% |
| Acréscimo | 100% |
| Reforma | 35% |
| Demolição | 10% |

### 6.3 Fator social

Para PF, considera-se a soma **bruta**, antes das reduções, das áreas principal e complementares da única categoria do cenário:

\[
A_{bruta} = A_p + A_c + A_d
\]

| Área bruta total | Fator aplicado |
|---|---:|
| Até 100,00 m² | 20% |
| Acima de 100,00 até 200,00 m² | 40% |
| Acima de 200,00 até 300,00 m² | 55% |
| Acima de 300,00 até 400,00 m² | 70% |
| Acima de 400,00 m² | 90% |

Para PJ, o motor utiliza 100%, sem fator social. As faixas de PF não são progressivas: uma pequena mudança de área junto ao limite pode modificar o fator aplicado à remuneração integral do cenário.

### 6.4 Componentes de contribuição

| Código de receita | Componente | Alíquota do cenário comum |
|---|---|---:|
| 1138-31 | Patronal | 20% |
| 1082-31 | Segurados | 8% |
| 1646-31 | GILRAT | 3% |
| 1170-31 | Salário-educação | 2,5% |
| 1176-31 | INCRA | 0,2% |
| 1200-31 | SEBRAE | 0,6% |
| 1184-31 | SESI | 1,5% |
| 1181-31 | SENAI | 1% |
| — | **Total comum** | **36,8%** |

Para PJ com opção válida pelo Simples Nacional na data da conclusão da aferição, o cenário exclui os cinco componentes de terceiros, que somam 5,8%, e utiliza **31%**. Esse tratamento pressupõe ausência de desoneração e de outras particularidades.

Os percentuais do quadro são parâmetros de aferição simplificada. Não devem ser usados para calcular uma folha individual ou substituir o enquadramento efetivo de RAT/FAP e demais regras mensais da empresa.

## 7 Abatimentos e situações não calculadas

### 7.1 Remunerações informadas

O campo de remuneração não recebe o valor de DARF, GPS, retenção de nota fiscal ou preço de uma empreitada. Ele representa exclusivamente remuneração elegível de empregados, vinculada à obra e ao período, já considerada no valor apropriado à referência adotada.

O sistema não confirma a entrega de declarações, a vinculação ao CNO, a legitimidade do aproveitamento, a inexistência de duplicidade nem a atualização monetária. Deixar o campo em branco assume zero para esse cenário; não significa que a obra efetivamente não tenha remunerações aproveitáveis.

Um saldo matemático igual a zero não comprova regularidade. Se a remuneração exceder a RMT estimada, o excesso não gera crédito de restituição ou compensação no simulador.

### 7.2 Fator de ajuste da PF

O motor pode avisar quando as remunerações informadas atingem 50% da RMT em obras de até 350 m² ou 70% em obras maiores. Esse aviso identifica apenas um limiar matemático do cenário.

O programa **não aplica o fator de ajuste**. A aplicação depende de requisitos cumulativos, inclusive relativos às declarações e ao período de execução, que não são verificados. Atingir o limiar não é confirmação do benefício.

### 7.3 Demais exclusões

Não são calculados automaticamente:

- decadência total ou parcial, datas de execução e documentos comprobatórios;
- desoneração, reoneração gradual, CPRB, opções anuais ou enquadramento por CNO;
- créditos de concreto usinado, argamassa usinada ou massa asfáltica;
- reduções por pré-moldados ou pré-fabricados;
- créditos de contribuinte individual e MEI por código de receita;
- aproveitamentos de ARO/DISO, GPS espontânea, processos e aferições anteriores;
- isenções, imunidades, trabalho não remunerado ou condições especiais de entidades;
- casa popular, conjunto habitacional popular e edifício de garagens;
- projetos com várias destinações, categorias ou tipos construtivos;
- aferições parciais, obras inacabadas e transferência de responsabilidade;
- apuração por contrato, medição, nota fiscal ou orçamento de obra não predial;
- juros, multas, parcelamentos, honorários, taxas e custos de cartório.

O crédito de concreto não é universal: no SERO, depende da informação de uso e dos critérios próprios. Sua exclusão deve continuar visível nas premissas, pois pode aumentar a estimativa em relação a um caso que tenha direito ao abatimento.

A Lei nº 14.973/2024 introduziu transição de reoneração. Por isso, a descrição de substituição integral encontrada na versão de agosto de 2024 do manual não deve ser convertida em alíquota automática atual de uma obra desonerada.

## 8 Precisão e arredondamento

O motor trabalha com áreas informadas em centésimos de metro quadrado. Preserva até quatro casas na área equivalente, calcula o custo em centavos, arredonda a RMT em centavos e arredonda separadamente cada componente de contribuição. A soma resulta do total desses componentes arredondados.

Mesmo quando o VAU foi corretamente informado, a escolha de etapas intermediárias, os agrupamentos oficiais, créditos não incluídos e outras regras podem produzir diferenças de centavos ou diferenças substanciais em relação ao SERO. Essa limitação impede anunciar o resultado como reprodução da memória oficial.

## 9 Exemplo didático reproduzível

Considere uma casa residencial comum de **120 m²**, obra nova, em alvenaria, sem áreas complementares e sem remunerações informadas. Utilize o **VAU fictício de R$ 2.000,00/m²**.

| Etapa | Cálculo | Resultado do cenário |
|---|---|---:|
| Área equivalente | 120 × 89% | 106,80 m² |
| Custo do cenário | 106,80 × R$ 2.000,00 | R$ 213.600,00 |
| Remuneração antes do fator social | R$ 213.600,00 × 20% | R$ 42.720,00 |
| RMT da PF | R$ 42.720,00 × 40% | R$ 17.088,00 |
| Estimativa da PF | Componentes de 36,8%, arredondados separadamente | **R$ 6.288,39** |

Mantidas as demais premissas, a PJ não recebe fator social:

| Perfil do cenário | Base estimada | Resultado didático |
|---|---:|---:|
| PJ na regra comum, sem desoneração | R$ 42.720,00 | R$ 15.720,96 |
| PJ no Simples Nacional, sem desoneração | R$ 42.720,00 | R$ 13.243,20 |

Esses exemplos demonstram o motor. Não correspondem à tabela VAU oficial de São Paulo, de outra UF ou de qualquer competência.

## 10 Referências

BRASIL. Presidência da República. **Lei nº 12.546, de 14 de dezembro de 2011**. Texto compilado. Brasília, DF: Presidência da República, 2011. Disponível em: https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2011/lei/l12546compilado.htm. Acesso em: 2 dez. 2026.

BRASIL. Presidência da República. **Lei nº 14.973, de 16 de setembro de 2024**. Estabelece regime de transição para a contribuição substitutiva prevista nos arts. 7º e 8º da Lei nº 12.546, de 14 de dezembro de 2011, e dá outras providências. Brasília, DF: Presidência da República, 2024. Disponível em: https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2024/lei/l14973.htm. Acesso em: 2 dez. 2026.

BRASIL. Secretaria Especial da Receita Federal do Brasil. **Instrução Normativa RFB nº 2.021, de 16 de abril de 2021**. Dispõe sobre as contribuições previdenciárias e as contribuições destinadas a outras entidades ou fundos incidentes sobre o valor da remuneração da mão de obra utilizada na execução de obras de construção civil. Brasília, DF: Receita Federal do Brasil, 2021. Disponível em: https://normas.receita.fazenda.gov.br/sijut2consulta/link.action?idAto=116968. Acesso em: 2 dez. 2026. Referência normativa central; verificar o texto vigente e suas alterações antes de ampliar o escopo.

BRASIL. Secretaria Especial da Receita Federal do Brasil. **Manual do Sero**. Versão 3.0, de 12 de agosto de 2024. Brasília, DF: Receita Federal do Brasil, 2024. Página de disponibilização atualizada em 8 jul. 2026. Disponível em: https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/manuais/manual-do-sero/manual-do-sero.pdf. Acesso em: 2 dez. 2026. Seções consultadas: 14; 17 a 19; 21 a 23; 26. A data da página de disponibilização não altera a data interna da versão do manual.

BRASIL. Secretaria Especial da Receita Federal do Brasil. **Aferição de Obras (Sero)**. Brasília, DF: Receita Federal do Brasil, 2026. Disponível em: https://www.gov.br/receitafederal/pt-br/assuntos/construcao-civil/sero/sero. Acesso em: 2 dez. 2026.

BRASIL. Secretaria Especial da Receita Federal do Brasil. **Como regularizar minha obra**. Brasília, DF: Receita Federal do Brasil, 2024. Disponível em: https://www.gov.br/receitafederal/pt-br/assuntos/construcao-civil/sero/afericao/como-regularizar. Acesso em: 2 dez. 2026.

BRASIL. Secretaria Especial da Receita Federal do Brasil. **Como regularizar por contabilidade regular**. Brasília, DF: Receita Federal do Brasil, 2024. Disponível em: https://www.gov.br/receitafederal/pt-br/assuntos/construcao-civil/sero/contabilidade. Acesso em: 2 dez. 2026.

BRASIL. Secretaria Especial da Receita Federal do Brasil. **Construção Civil: perguntas frequentes**. Brasília, DF: Receita Federal do Brasil, [s. d.]. Disponível em: https://www.gov.br/receitafederal/pt-br/acesso-a-informacao/perguntas-frequentes/construcao-civil/construcao-civil. Acesso em: 2 dez. 2026.

