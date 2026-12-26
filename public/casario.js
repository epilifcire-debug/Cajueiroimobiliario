// Onde fica cada casinha, de que tipo e de que cor. Só cores claras, e nunca duas vizinhas iguais, nem na esquina.
export const PAREDES = ['#FFFFFF', '#FFB56B', '#9FD6F5', '#FFA38F', '#FFCB2E', '#F68E88']; // branco, laranja clarinho, azul bebê, salmão, amarelo gema, vermelho clarinho
export const JANELAS = ['#7FB894', '#FFF6E2', '#C99A6B', '#8CC4DC']; // verde-água, creme, madeira clara, azul
export const PERTO = .8;
const QUADRAS = [[-1.45, .45, -4.5, -1.2, 'nsol'], [-1.45, .45, 1.3, 4.5, 'nsol'], [-4.5, -1.45, -1.2, 1.3, 'nsol'], [.45, 1.9, -4.5, -1.2, 'nso']];
export const casas = [];
for (const [x0, x1, z0, z1, lados] of QUADRAS) for (const l of lados) {
  const a = .54, hz = l === 'n' || l === 's', ini = hz ? x0 + .56 : z0 + .93, fim = hz ? x1 - .5 : z1 - .87;
  for (let u = ini; u < fim; u += .375) casas.push({ x: hz ? u : l === 'o' ? x0 + a : x1 - a, z: hz ? (l === 'n' ? z0 + a : z1 - a) : u, r: { n: Math.PI, s: 0, o: -Math.PI / 2, l: Math.PI / 2 }[l] });
}
casas.forEach((c, i) => {
  const perto = casas.slice(0, i).filter(o => Math.hypot(o.x - c.x, o.z - c.z) < PERTO).map(o => o.cor), ordem = PAREDES.map((_, k) => (i + k) % PAREDES.length);
  // laranja, salmão e vermelho são parecidos (ímpares): intercala com branco, azul e amarelo (pares) sempre que dá
  const lado = casas[i - 1]?.cor ?? 1, livres = ordem.filter(k => !perto.includes(k)); c.cor = livres.find(k => k % 2 !== lado % 2) ?? livres[0] ?? ordem[0]; c.janela = (i * 3 + (i >> 2)) % JANELAS.length; c.sobrado = i % 3 === 1;
});
