// Voyage en briques : 8 mondes de 8 niveaux.
// Une ligne de 5 signes est la moitié gauche, l'autre moitié est son reflet ; une ligne de 10 signes est complète.
// . vide, 1 à 5 brique d'une couleur, d deux coups, t trois coups, x acier, b bombe, v verre, m mobile, f fantôme,
// c cadeau, k clé, l cadenas, n jumelle, r repousse.
export const WORLDS = [
  { id: 'prairie', name: 'Prairie', maps: [
    '11111/22222/33333',
    '..111/.2222/33333/.4444/..555',
    '..122/.1223/.2233/..122/....4/..4.4/...44',
    '1.1.1/.2.2./3.3.3/.4.4./5c5c5',
    '....1/...11/..111/.1111/.2222/.2332/.2332/.2222',
    'ddddd/1...1/1.2.1/1.2.1/1...1/ddddd',
    '11..3/1211./12213/.1113/.4413/44.../4c4..',
    '..111/.1111/11d11/11d11/11111/1d111/.1ddd/..111',
  ] },
  { id: 'ocean', name: 'Océan', maps: [
    '1...1/22.22/33333/.444./..5..',
    '..2222..../.222222..2/22d2222.22/2222222222/22222222.2/.222222..2/..2222....',
    'vvvvv/11111/vvvvv/22222/vvvvv',
    '...33/.3434/34343/34343/.3434/..343/....n',
    '1v2v3/1v2v3/1v2v3/1v2v3/n.n.n',
    '..444/.4444/4d444/44444/4.4.4/4.4.4/..4.4/c....',
    '11111/1vvvv/1vccv/1vvvv/1vnvv/11111',
    '....5/...5./....5/.5555/....5/5...5/55..5/.5555/...nn',
  ] },
  { id: 'desert', name: 'Désert', maps: [
    '....3/...33/..333/.3333/33333',
    '11111/22222/33333/x...x',
    '...11/...11/1..11/1..11/11111/...11/...11',
    '11111/1b1b1/11111/22222/2b2b2/22222',
    'x.x.x/ddddd/1c1c1/1b111/xx.11',
    '..x44/.x444/x4b44/.4444/..444/...44',
    '3...3/.3.33/..333/.33b3/..333/.3.33/3...3',
    '....d/..ddd/ddddd/1x1x1/1x1x1/1x1x1/1b1b1/ddddd',
  ] },
  { id: 'foret', name: 'Forêt', maps: [
    '....2/...22/..222/.2222/...22/..222/.2222/22222/....5',
    'fffff/11111/fffff/22222/fffff',
    'm..../11111/m..../22222/m....',
    '1..../11111/1d1c1/1dd11/11113/.1111/.1111/..1..',
    '..444/.4544/44445/54444/...33/...33/...33',
    'f1f1f/1f1f1/m.m../b.b.b/2f2f2',
    'xx..2/2222./2..xx/2.222/2...c/xx..2/....2',
    'm.2.m/22b22/f2n2f/22b22/m.2.m/ddddd',
  ] },
  { id: 'banquise', name: 'Banquise', maps: [
    '1.1.1/.111./11t11/.111./1.1.1',
    '..111/.1t11/.1113/.1vvv/11vvv/11vvv/.1vvv/..33.',
    '22222/rrrrr/11111/rrrrr/c.c.c',
    'ttttt/t1t1t/1.1.1/1.1../..1../..b..',
    '..111/.1111/11111/11vvv/11v..',
    'x1x1x/11111/r.r.r/vvvvv/n.t.n',
    '....v/...vv/..vtt/.vttt/vtttt/r.r.r',
    'ttttt/t...t/t.c.t/t.n.t/t...b/ttttr',
  ] },
  { id: 'ville', name: 'Ville', maps: [
    '..1../2.1.3/2.1.3/2413c/24133/24133',
    'lllll/l1c1l/lllll/...../k...2',
    '11111/1v1v1/11111/1v1v1/11111/1v1v1',
    'm..../m.m../....m/m...m/33333',
    'xxxxx/xcccx/xlllx/...../2k222',
    '1..../1...1/1..1./1.1../ddddd/x...x/x...x',
    'b.b.b/ddddd/lflfl/ddddd/k.n.k',
    '....x/...tt/..ltt/..lcc/.dltt/.dlnn/ddlbb/k.d..',
  ] },
  { id: 'volcan', name: 'Volcan', maps: [
    '....3/...33/..3b3/.33b3/33333',
    'bbbbb/11111/1d1d1/11111/bbbbb',
    '3..../33.../333b./3333b/33333/ttttt',
    'm.b.m/ddddd/rbrbr/ddddd/22222',
    '4.4.4/.4444/4b4d4/44444/.4444/x..44/....c',
    'xbxbx/t1t1t/1t1t1/b.b.b/f.f.f',
    '1.1.1/x.x.x/1b1b1/1.1.1/tbtbt/....n',
    '5..5./.5.5b/..555/...tt/..ttt/.ttbt/tttbt/ttktl',
  ] },
  { id: 'espace', name: 'Espace', maps: [
    '..222/.2222/.2222/55555/.2222/.2222/..222',
    '....1/...11/...1v/...11/..111/.1111/.3.33/...3c',
    '1..../.1111/11d11/11111/1.111/1.1../..11.',
    '..fff/.f.../f..x./f..xb/f..x./.f.../..fff',
    'm..m./ttttt/m..m./rrrrr/nlnln/k...k',
    '1f1f1/f2f2f/t3b3t/f2f2f/1f1f1/m...m',
    'x.x.x/lcllc/ltttl/lnbnl/x.x.x/.k.k.',
    'ttttt/xlclx/tbfbt/lnlnl/mm.../ddddd/k.r.k',
  ] },
];
export const PER_WORLD = 8, LEVELS = WORLDS.length * PER_WORLD;
/** Plan du niveau n (à partir de 0) : lignes de 10 signes. */
export const mapOf = n => WORLDS[Math.floor(n / PER_WORLD)].maps[n % PER_WORLD].split('/').map(r => (r.length === 5 ? r + [...r].reverse().join('') : r));

/** Un niveau s'ouvre quand le précédent est réussi. Le premier de chaque monde est toujours ouvert. */
export const isOpen = (won, n) => n % PER_WORLD === 0 || !!won[n - 1] || !!won[n];
/** Étoiles selon les vies perdues : 3, 2 ou 1. */
export const starsFor = lost => Math.max(1, 3 - lost);
