import { CASAS, FOTOS } from './dados.js';
const LIC = { 'CC BY-SA 4.0': 'by-sa/4.0', 'CC BY-SA 3.0': 'by-sa/3.0', 'CC BY 2.0': 'by/2.0', CC0: 'zero' }, link = (h, t) => Object.assign(document.createElement('a'), { href: h, textContent: t });
for (const [i, [arq, autor, lic, leg]] of Object.entries(FOTOS)) {
  const li = document.createElement('li'), c = LIC[lic];
  li.append(`${CASAS[i].n}${leg ? ` (ilustrativa: ${leg})` : ''}: `, link('https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(arq.replaceAll(' ', '_')), arq), `, de ${autor}, `, c ? link(c === 'zero' ? 'https://creativecommons.org/publicdomain/zero/1.0/deed.pt-br' : `https://creativecommons.org/licenses/${c}/deed.pt-br`, lic) : lic, '.');
  document.getElementById('fotos').append(li);
}
