// Regras e textos aprovados: valores em milhares.
export const COR=['#7B4A21','#2F78B7','#7D4FA6','#D9731E','#C2272D','#E3B21C','#2C8F4A','#2B2B2B'];
export const GRUPO=['Zona Norte','Mercados','Fé','Centro Histórico','Lazer','Rio e praia','Atalaia','Nobres'];
export const CASA=[50,50,100,100,150,150,200,200];
const L=(n,g,p)=>({n,g,p}),C=(n,p,m)=>({n,c:1,p,m}),S={n:'Sorte ou Revés',s:1};
export const CASAS=[{n:'Início',t:'Receba $ 200.000 a cada volta.'},L('Orlinha do Bairro Industrial',0,60),S,L('Parque da Cidade',0,80),{n:'Receita Federal',t:'Pague $ 200.000.'},C('Aeroporto',200,6),L('Mercado Antônio Franco',1,100),S,L('Mercado Maria Virgínia',1,100),L('Mercado Thales Ferraz',1,120),
{n:'Detenção',t:'Só de visita, sem pagar nada.'},L('Paróquia São José',2,140),C('Teleférico',150,4.5),L('Catedral Metropolitana',2,160),L('Colina do Santo Antônio',2,160),C('Rodoviária',150,4.5),L('Centro de Turismo',3,180),S,L('Palácio Olímpio Campos',3,200),L('Ponte do Imperador',3,200),
{n:'Feriado',t:'Descanse e aproveite a brisa.'},L('Batistão',4,220),S,L('Calçadão da Praia Formosa',4,220),L('Parque da Sementeira',4,240),C('Ponte Aracaju–Barra',200,6),L('Praia de Aruana',5,260),L('Orla do Pôr do Sol',5,260),C('Catamarã',150,4.5),L('Croa do Goré',5,280),
{n:'Vá para a Detenção',t:'Siga direto, sem receber pelo Início.'},L('Lagos da Orla',6,300),L('Projeto Tamar',6,300),S,L('Passarela do Caranguejo',6,320),C('Feira do Turista',150,4.5),S,L('Museu da Gente Sergipana',7,350),{n:'Restituição',t:'Receba $ 100.000.'},L('Arcos da Orla',7,400)];
export const CARTAS=[['Seu bloco arrastou a multidão no Pré-Caju',200],['Seu trio de forró lotou o São João',150],['Verão com hotel cheio na Atalaia',150],['Sua barraca foi a mais procurada da orla',150],['Caranguejada esgotada no domingo',100],['Seu artesanato encantou os turistas',100],['Passeio à Croa do Goré lotado',100],['Safra de caju generosa',100],['Venceu o concurso de quadrilha',50],['Sua foto do pôr do sol foi premiada',50],['Vendeu todo o amendoim cozido',50],['Sorvete de mangaba virou febre',50],['Ganhou a corrida na orla',50],['Achou dinheiro na areia',25],['Ganhou uma rifa no bairro',25],['Habeas Corpus: guarde para sair da Detenção',0],
['A maresia estragou a fachada',-150],['Choveu no dia do seu show',-100],['Reforma no casarão do Centro',-100],['O barco quebrou no Vaza-Barris',-100],['O som do trio pifou',-100],['Multa por estacionar na orla',-50],['A maré levou suas cadeiras',-50],['Pagou a caranguejada da turma',-50],['O pneu furou na ponte',-50],['Exagerou nas compras do mercado',-50],['Perdeu o celular no bloco',-50],['O ar-condicionado quebrou no verão',-50],['Fantasia de quadrilha nova',-30],['Esqueceu o protetor solar',-25],['O vento levou seu guarda-sol',-25],['Vá para a Detenção, sem receber pelo Início',0]];
// e = efeito: h altura, ms por casa, giro/salto em voltas, p partícula, som em Hz
export const BONECOS=[
{k:'caju',n:'Caju',nv:1,d:'Pula alto e amassa um pouquinho ao cair.',e:{h:.95,ms:430,mola:.26,p:'folha',som:[330]}},
{k:'caranguejo',n:'Caranguejo',nv:1,d:'Vai de ladinho, balançando as garras.',e:{h:.32,ms:380,lado:1,gingado:.2,p:'lama',som:[220,247]}},
{k:'sanfoneiro',n:'Sanfoneiro',nv:1,d:'Abre um acorde de forró a cada casa.',e:{h:.6,ms:460,gingado:.1,p:'nota',som:[262,330,392],acorde:1}},
{k:'dancarina',n:'Dançarina',nv:1,d:'Gira a saia no ar e solta bandeirinhas.',e:{h:.65,ms:500,giro:1,p:'bandeira',som:[392,494]}},
{k:'papagaio',n:'Papagaio',nv:3,d:'Voa direto até a casa final.',e:{voa:1,ms:300,p:'pena',som:[880,1046]}},
{k:'tartaruga',n:'Tartaruga',nv:6,d:'Desliza com calma, como se nadasse.',e:{h:.16,ms:640,gingado:.2,p:'areia',som:[165]}},
{k:'pescador',n:'Pescador',nv:9,d:'Salta de poça em poça espirrando água.',e:{h:.6,ms:450,anel:'#8FD6E0',p:'gota',som:[294]}},
{k:'vendedora',n:'Vendedora de amendoim',nv:12,d:'Pula e deixa amendoins pelo caminho.',e:{h:.6,ms:440,mola:.12,p:'amendoim',som:[349]}},
{k:'rendeira',n:'Rendeira',nv:15,d:'Flutua leve e borda uma renda em cada casa.',e:{h:.38,ms:560,renda:1,p:'brilho',som:[523]}},
{k:'vaqueiro',n:'Vaqueiro',nv:18,d:'Galopa ligeiro levantando poeira.',e:{h:.42,ms:260,galope:.24,p:'areia',som:[147,196]}},
{k:'foliao',n:'Folião do Pré-Caju',nv:21,d:'Pula lá em cima numa chuva de confete.',e:{h:1.25,ms:520,giro:.5,p:'confete',som:[440,554,659]}},
{k:'cangaceiro',n:'Cangaceiro',nv:25,d:'Dá uma cambalhota e risca estrelas no ar.',e:{h:1.15,ms:560,salto:1,p:'estrela',som:[196,294]}},
{k:'inacio',n:'Inácio Barbosa',nv:28,d:'Um quarteirão nasce onde ele pisa.',e:{h:.5,ms:560,predios:1,p:'brilho',som:[262]}},
{k:'ze',n:'Zé Peixe',nv:50,d:'Mergulha numa casa e sai nadando na outra.',e:{mergulha:1,ms:760,anel:'#5CC6D0',p:'gota',som:[196,147]}}];

export const HABEAS=15,CADEIA=30; // posição da carta Habeas Corpus e da casa Vá para a Detenção
