// =====================================================================
// Inside view: tap "Inside" on a planet, moon or star and a wedge slides out of the real 3D globe,
// showing its layers to scale (the thinnest ones are drawn a little thicker so you can see them).
// Three kinds of data, shown with a badge:
//   measured  - from space missions (seismometers, gravity maps, magnetic fields)
//   estimate  - worked out from size, mass and a flyby; scientists still argue about the details
//   model     - exoplanets and other stars: nobody can look inside, this is the best guess
// Layer sizes: NASA fact sheets and the mission results named in each entry (InSight, Juno, Cassini,
// Galileo, Dawn, New Horizons, GRAIL/Apollo seismometers, helioseismology).
// =====================================================================
import * as THREE from 'three';
const SS = window.SS;
const { scene, camera, bodies, sim } = SS;
const fr = () => SS.lang === 'fr';

// colours
const C = {
  icore: '#ffe28a', ocore: '#f39a3a', lmantle: '#c4502c', umantle: '#d8683a', crust: '#8a6248', rcrust: '#9b8570',
  melt: '#ff6a2a', rock: '#8c7460', hrock: '#a0806a', ocean: '#2f86e0', deepocean: '#1f5fb8', ice: '#d6ecff', hpice: '#9cc4e8',
  mud: '#6d6a52', metalH: '#6b78b8', molH: '#c9a878', molH_s: '#d8c08a', atmo: '#efd9a8', ices: '#3fc6d8', ices_n: '#3f7fd8',
  sCore: '#fff6c8', sRad: '#ffc04a', sConv: '#ff7a24', rdCore: '#ffd08a', rdConv: '#ff5a2a', fuzzy: '#9a7a6a'
};
// [outer edge as a fraction of the radius, colour, EN name, FR name, EN note, FR note]
const W = {
  Sun: { km: 696000, kind: 'measured', glow: true, src: ['Helioseismology: sound waves ringing through the Sun (SOHO, SDO)', 'Héliosismologie : les ondes sonores qui font vibrer le Soleil (SOHO, SDO)'], L: [
    [.25, C.sCore, 'Core', 'Cœur', 'About 15 million °C. Hydrogen fuses into helium here.', 'Environ 15 millions de °C. L\'hydrogène y fusionne en hélium.'],
    [.70, C.sRad, 'Radiative zone', 'Zone radiative', 'Light bounces around here for over 100,000 years.', 'La lumière y rebondit pendant plus de 100 000 ans.'],
    [1, C.sConv, 'Convective zone', 'Zone convective', 'Boils like a pan of soup, carrying heat to the surface.', 'Elle bout comme une casserole de soupe et monte la chaleur jusqu\'à la surface.']] },
  Mercury: { km: 2440, kind: 'measured', src: ['MESSENGER gravity and spin measurements', 'Mesures de gravité et de rotation de MESSENGER'], L: [
    [.41, C.icore, 'Solid inner core', 'Noyau interne solide', 'Iron, solid because of the huge pressure.', 'Du fer, solide à cause de l\'énorme pression.'],
    [.83, C.ocore, 'Liquid outer core', 'Noyau externe liquide', 'The biggest core for its size of any planet.', 'Le plus gros noyau, pour sa taille, de toutes les planètes.'],
    [.986, C.lmantle, 'Mantle', 'Manteau', 'Only about 400 km of rock around all that iron.', 'Seulement 400 km de roche autour de tout ce fer.'],
    [1, C.crust, 'Crust', 'Croûte', 'About 35 km thick.', 'Environ 35 km d\'épaisseur.']] },
  Venus: { km: 6052, kind: 'estimate', src: ['Size and mass, compared with Earth (no seismometer has survived the heat yet)', 'Taille et masse, comparées à la Terre (aucun sismomètre n\'a encore survécu à la chaleur)'], L: [
    [.50, C.ocore, 'Iron core', 'Noyau de fer', 'About half of Venus\'s width, a lot like Earth\'s.', 'Environ la moitié de la largeur de Vénus, comme sur Terre.'],
    [.995, C.lmantle, 'Mantle', 'Manteau', 'Hot rock that may still feed volcanoes today.', 'De la roche chaude qui alimente peut-être encore des volcans.'],
    [1, C.crust, 'Crust', 'Croûte', 'About 30 km of rock under 465 °C air.', 'Environ 30 km de roche sous un air à 465 °C.']] },
  Earth: { km: 6371, kind: 'measured', src: ['Earthquake waves recorded all over the world', 'Les ondes des séismes enregistrées partout dans le monde'], L: [
    [.192, C.icore, 'Inner core', 'Noyau interne', 'Solid iron and nickel, about as hot as the Sun\'s surface.', 'Du fer et du nickel solides, presque aussi chauds que la surface du Soleil.'],
    [.546, C.ocore, 'Outer core', 'Noyau externe', 'Liquid iron. Its swirling makes Earth\'s magnetic field.', 'Du fer liquide. Ses tourbillons créent le champ magnétique terrestre.'],
    [.895, C.lmantle, 'Lower mantle', 'Manteau inférieur', 'Solid rock that still flows, a few cm a year.', 'De la roche solide qui coule quand même, de quelques cm par an.'],
    [.994, C.umantle, 'Upper mantle', 'Manteau supérieur', 'Where the magma for volcanoes comes from.', 'C\'est de là que vient le magma des volcans.'],
    [1, C.crust, 'Crust', 'Croûte', 'Thinner, for its size, than the skin of an apple.', 'Plus fine, à cette échelle, que la peau d\'une pomme.']] },
  Moon: { km: 1737, kind: 'measured', src: ['Apollo seismometers and NASA\'s GRAIL gravity map', 'Les sismomètres d\'Apollo et la carte de gravité GRAIL de la NASA'], L: [
    [.14, C.icore, 'Inner core', 'Noyau interne', 'A small ball of solid iron.', 'Une petite boule de fer solide.'],
    [.19, C.ocore, 'Liquid outer core', 'Noyau externe liquide', 'A thin layer of molten iron.', 'Une fine couche de fer fondu.'],
    [.28, C.melt, 'Partly molten layer', 'Couche partiellement fondue', 'Soft, half-melted rock around the core.', 'De la roche molle, à moitié fondue, autour du noyau.'],
    [.977, C.rock, 'Mantle', 'Manteau', 'Cold, stiff rock: moonquakes are rare and weak.', 'De la roche froide et rigide : les séismes lunaires sont rares et faibles.'],
    [1, C.rcrust, 'Crust', 'Croûte', 'Thicker on the far side than on the side we see.', 'Plus épaisse sur la face cachée que sur la face visible.']] },
  Mars: { km: 3390, kind: 'measured', src: ['NASA\'s InSight lander listened to marsquakes from 2018 to 2022', 'L\'atterrisseur InSight de la NASA a écouté les séismes martiens de 2018 à 2022'], L: [
    [.18, C.icore, 'Solid inner core', 'Noyau interne solide', 'Found in InSight\'s quake data in 2025.', 'Découvert en 2025 dans les données sismiques d\'InSight.'],
    [.49, C.ocore, 'Liquid iron core', 'Noyau de fer liquide', 'Full of light elements such as sulphur.', 'Rempli d\'éléments légers comme le soufre.'],
    [.54, C.melt, 'Molten rock layer', 'Couche de roche fondue', 'A hidden layer of liquid rock, found in 2023.', 'Une couche cachée de roche liquide, découverte en 2023.'],
    [.985, C.lmantle, 'Mantle', 'Manteau', 'Rock rich in iron: that\'s why Mars is red.', 'De la roche riche en fer : c\'est pour ça que Mars est rouge.'],
    [1, C.crust, 'Crust', 'Croûte', 'About 40 to 70 km thick.', 'Environ 40 à 70 km d\'épaisseur.']] },
  Jupiter: { km: 69911, kind: 'measured', blend: true, src: ['NASA\'s Juno probe, measuring Jupiter\'s gravity since 2016', 'La sonde Juno de la NASA, qui mesure la gravité de Jupiter depuis 2016'], L: [
    [.30, C.fuzzy, 'Fuzzy core', 'Noyau diffus', 'Not a solid ball: rock and ice mixed into the hydrogen.', 'Pas une boule solide : roche et glace mélangées à l\'hydrogène.'],
    [.80, C.metalH, 'Metallic hydrogen', 'Hydrogène métallique', 'Squeezed so hard it conducts electricity like a metal.', 'Tellement comprimé qu\'il conduit l\'électricité comme un métal.'],
    [.99, C.molH, 'Liquid hydrogen', 'Hydrogène liquide', 'No surface anywhere: gas slowly turns to liquid.', 'Aucune surface : le gaz devient peu à peu liquide.'],
    [1, C.atmo, 'Clouds', 'Nuages', 'The bands and storms we see, such as the Great Red Spot.', 'Les bandes et les tempêtes qu\'on voit, comme la Grande Tache rouge.']] },
  Saturn: { km: 58232, kind: 'measured', blend: true, src: ['Cassini: gravity, and waves in the rings made by the planet shaking', 'Cassini : la gravité, et les vagues dans les anneaux créées par les vibrations de la planète'], L: [
    [.22, C.fuzzy, 'Fuzzy core', 'Noyau diffus', 'Rock and ice blending into hydrogen.', 'Roche et glace qui se mélangent à l\'hydrogène.'],
    [.50, C.metalH, 'Metallic hydrogen', 'Hydrogène métallique', 'Makes Saturn\'s magnetic field.', 'Il crée le champ magnétique de Saturne.'],
    [.99, C.molH_s, 'Liquid hydrogen', 'Hydrogène liquide', 'Helium "rain" may fall through it.', 'De la « pluie » d\'hélium y tombe peut-être.'],
    [1, C.atmo, 'Clouds', 'Nuages', 'Saturn would float in a big enough bathtub.', 'Saturne flotterait dans une baignoire assez grande.']] },
  Uranus: { km: 25362, kind: 'estimate', blend: true, src: ['Size, mass and spin from Voyager 2 (1986)', 'Taille, masse et rotation mesurées par Voyager 2 (1986)'], L: [
    [.20, C.rock, 'Rocky core', 'Noyau rocheux', 'About the size of Earth.', 'À peu près de la taille de la Terre.'],
    [.75, C.ices, 'Icy mantle', 'Manteau glacé', 'Hot, slushy water, ammonia and methane: "ice" only in name.', 'Eau, ammoniac et méthane chauds et pâteux : de la « glace » de nom seulement.'],
    [1, C.atmo.replace('ef', 'c8'), 'Hydrogen and helium', 'Hydrogène et hélium', 'Methane in the air makes it blue-green.', 'Le méthane dans l\'air la rend bleu-vert.']] },
  Neptune: { km: 24622, kind: 'estimate', blend: true, src: ['Size, mass and spin from Voyager 2 (1989)', 'Taille, masse et rotation mesurées par Voyager 2 (1989)'], L: [
    [.25, C.rock, 'Rocky core', 'Noyau rocheux', 'A bit bigger than Earth.', 'Un peu plus gros que la Terre.'],
    [.80, C.ices_n, 'Icy mantle', 'Manteau glacé', 'It may rain diamonds in here.', 'Il y pleut peut-être des diamants.'],
    [1, '#9cc0ea', 'Hydrogen and helium', 'Hydrogène et hélium', 'The fastest winds in the Solar System.', 'Les vents les plus rapides du Système solaire.']] },
  Io: { km: 1822, kind: 'measured', src: ['Galileo and Juno gravity and magnetic measurements', 'Mesures de gravité et de magnétisme de Galileo et Juno'], L: [
    [.45, C.ocore, 'Iron core', 'Noyau de fer', 'Iron and iron sulphide.', 'Du fer et du sulfure de fer.'],
    [.97, C.melt, 'Hot mantle', 'Manteau brûlant', 'Squeezed by Jupiter\'s pull, it heats up and feeds 400 volcanoes.', 'Pétri par l\'attraction de Jupiter, il chauffe et alimente 400 volcans.'],
    [1, '#e0c040', 'Crust', 'Croûte', 'Covered in yellow sulphur.', 'Couverte de soufre jaune.']] },
  Europa: { km: 1561, kind: 'measured', src: ['Galileo: gravity and a magnetic signal from salty water', 'Galileo : la gravité et un signal magnétique venant d\'une eau salée'], L: [
    [.40, C.ocore, 'Metal core', 'Noyau métallique', '', ''],
    [.915, C.rock, 'Rocky mantle', 'Manteau rocheux', 'Its sea floor may have hot vents, like Earth\'s.', 'Son fond marin a peut-être des sources chaudes, comme sur Terre.'],
    [.985, C.ocean, 'Salty ocean', 'Océan salé', 'Holds about twice as much water as all Earth\'s oceans.', 'Contient environ deux fois plus d\'eau que tous les océans de la Terre.'],
    [1, C.ice, 'Ice shell', 'Coquille de glace', 'About 15 to 25 km of ice on top of the ocean.', 'Environ 15 à 25 km de glace au-dessus de l\'océan.']] },
  Ganymede: { km: 2634, kind: 'measured', src: ['Galileo, and Hubble watching its northern lights wobble', 'Galileo, et Hubble qui a observé le balancement de ses aurores'], L: [
    [.25, C.ocore, 'Iron core', 'Noyau de fer', 'Makes its own magnetic field, the only moon that does.', 'Il crée son propre champ magnétique : la seule lune qui en ait un.'],
    [.50, C.rock, 'Rocky mantle', 'Manteau rocheux', '', ''],
    [.90, C.hpice, 'Deep ice', 'Glace profonde', 'Ice squeezed into forms that don\'t exist on Earth.', 'De la glace comprimée sous des formes qui n\'existent pas sur Terre.'],
    [.94, C.ocean, 'Salty ocean', 'Océan salé', 'More water than all of Earth\'s oceans.', 'Plus d\'eau que tous les océans de la Terre.'],
    [1, C.ice, 'Ice crust', 'Croûte de glace', 'About 150 km thick.', 'Environ 150 km d\'épaisseur.']] },
  Callisto: { km: 2410, kind: 'estimate', src: ['Galileo flybys: gravity and a faint magnetic signal', 'Survols de Galileo : la gravité et un faible signal magnétique'], L: [
    [.60, C.mud, 'Rock and ice mix', 'Mélange de roche et de glace', 'Never fully separated into layers.', 'Jamais complètement séparé en couches.'],
    [.90, C.hpice, 'Icy mantle', 'Manteau glacé', '', ''],
    [.93, C.ocean, 'Possible ocean', 'Océan possible', 'Maybe a thin layer of salty water.', 'Peut-être une fine couche d\'eau salée.'],
    [1, C.ice, 'Ice crust', 'Croûte de glace', 'The most cratered surface in the Solar System.', 'La surface la plus cratérisée du Système solaire.']] },
  Titan: { km: 2575, kind: 'measured', src: ['Cassini gravity measurements, 2004–2017', 'Mesures de gravité de Cassini, 2004–2017'], L: [
    [.78, C.hrock, 'Rocky core', 'Noyau rocheux', 'Rock soaked with water.', 'De la roche gorgée d\'eau.'],
    [.85, C.hpice, 'Deep ice', 'Glace profonde', '', ''],
    [.96, C.ocean, 'Salty ocean', 'Océan salé', 'Hidden far below its lakes of methane.', 'Caché bien en dessous de ses lacs de méthane.'],
    [1, C.ice, 'Ice shell', 'Coquille de glace', 'Under a thick orange sky.', 'Sous un épais ciel orange.']] },
  Enceladus: { km: 252, kind: 'measured', src: ['Cassini flew through its geysers and measured its wobble', 'Cassini a traversé ses geysers et mesuré son balancement'], L: [
    [.73, C.hrock, 'Rocky core', 'Noyau rocheux', 'Soft and porous: water flows through it and warms up.', 'Mou et poreux : l\'eau le traverse et s\'y réchauffe.'],
    [.92, C.ocean, 'Global ocean', 'Océan global', 'It sprays into space through cracks at the south pole.', 'Il jaillit dans l\'espace par des fissures au pôle Sud.'],
    [1, C.ice, 'Ice shell', 'Coquille de glace', 'Only about 5 km thin at the south pole.', 'Épaisse d\'à peine 5 km au pôle Sud.']] },
  Mimas: { km: 198, kind: 'estimate', src: ['Cassini: the way it wobbles as it orbits (2024 study)', 'Cassini : la façon dont elle se balance sur son orbite (étude de 2024)'], L: [
    [.55, C.hrock, 'Rocky core', 'Noyau rocheux', '', ''],
    [.87, C.ocean, 'Young ocean', 'Jeune océan', 'Maybe only 5 to 15 million years old.', 'Peut-être vieux de seulement 5 à 15 millions d\'années.'],
    [1, C.ice, 'Ice shell', 'Coquille de glace', 'About 25 km thick.', 'Environ 25 km d\'épaisseur.']] },
  Miranda: { km: 236, kind: 'estimate', src: ['Voyager 2 images of its surface (2024 study)', 'Images de sa surface par Voyager 2 (étude de 2024)'], L: [
    [.60, C.hrock, 'Rocky core', 'Noyau rocheux', '', ''],
    [.87, C.ocean, 'Possible ocean', 'Océan possible', 'Its strange surface hints at water below.', 'Sa surface étrange laisse deviner de l\'eau en dessous.'],
    [1, C.ice, 'Ice shell', 'Coquille de glace', '', '']] },
  Triton: { km: 1353, kind: 'estimate', src: ['Voyager 2 flyby (1989)', 'Survol de Voyager 2 (1989)'], L: [
    [.70, C.hrock, 'Rock and metal core', 'Noyau de roche et de métal', '', ''],
    [.78, C.ocean, 'Possible ocean', 'Océan possible', '', ''],
    [1, '#e8dcd6', 'Ice shell', 'Coquille de glace', 'Nitrogen geysers shoot up through it.', 'Des geysers d\'azote la traversent.']] },
  Pluto: { km: 1188, kind: 'estimate', src: ['New Horizons flyby (2015)', 'Survol de New Horizons (2015)'], L: [
    [.72, C.hrock, 'Rocky core', 'Noyau rocheux', '', ''],
    [.87, C.ocean, 'Hidden ocean', 'Océan caché', 'Probably still liquid under the "heart".', 'Sans doute encore liquide sous le « cœur ».'],
    [1, '#f0e2d0', 'Ice shell', 'Coquille de glace', 'Water ice as hard as rock, with nitrogen ice on top.', 'De la glace d\'eau dure comme la roche, recouverte de glace d\'azote.']] },
  Ceres: { km: 470, kind: 'estimate', src: ['NASA\'s Dawn orbiter, 2015–2018', 'La sonde Dawn de la NASA, en orbite de 2015 à 2018'], L: [
    [.82, C.hrock, 'Rocky mantle', 'Manteau rocheux', 'Rock that was soaked in water long ago.', 'De la roche autrefois gorgée d\'eau.'],
    [.91, C.mud, 'Salty mud', 'Boue salée', 'Pockets of brine still leak up to the surface.', 'Des poches de saumure remontent encore jusqu\'à la surface.'],
    [1, C.rcrust, 'Crust', 'Croûte', 'Ice, salts and rock, about 40 km thick.', 'Glace, sels et roche, environ 40 km d\'épaisseur.']] },
  ProximaB: { km: 7300, kind: 'model', src: ['Only its mass is known: this is a rocky world like Earth, as a best guess', 'Seule sa masse est connue : ici, un monde rocheux comme la Terre, au mieux de nos connaissances'], L: [
    [.52, C.ocore, 'Iron core', 'Noyau de fer', '', ''],
    [.985, C.lmantle, 'Mantle', 'Manteau', '', ''],
    [1, C.ocean, 'Ocean or rock?', 'Océan ou roche ?', 'Nobody knows yet if it has water.', 'Personne ne sait encore s\'il y a de l\'eau.']] },
  Kepler452b: { km: 10200, kind: 'model', src: ['Only its size is known (1.6 × Earth): a best guess', 'Seule sa taille est connue (1,6 × la Terre) : notre meilleure hypothèse'], L: [
    [.50, C.ocore, 'Iron core', 'Noyau de fer', '', ''],
    [.97, C.lmantle, 'Thick mantle', 'Manteau épais', 'Bigger than Earth, so its rock would be squeezed harder.', 'Plus grosse que la Terre : sa roche serait encore plus comprimée.'],
    [1, C.crust, 'Crust', 'Croûte', 'If it is rocky at all: it could also be a gas world.', 'Si elle est rocheuse : ce pourrait aussi être un monde de gaz.']] },
  Kepler7b: { km: 103000, kind: 'model', blend: true, src: ['Size and mass: it is as light as packing foam', 'Taille et masse : elle est aussi légère que du polystyrène'], L: [
    [.08, C.rock, 'Small core', 'Petit noyau', '', ''],
    [.40, C.metalH, 'Metallic hydrogen', 'Hydrogène métallique', '', ''],
    [.98, C.molH, 'Hot hydrogen', 'Hydrogène chaud', 'Puffed up by the heat of its star.', 'Gonflé par la chaleur de son étoile.'],
    [1, C.atmo, 'Clouds', 'Nuages', '', '']] },
  Proxima: { km: 107000, kind: 'model', glow: true, src: ['Models of small red stars', 'Modèles de petites étoiles rouges'], L: [
    [.35, C.rdCore, 'Core', 'Cœur', 'Burns its hydrogen very slowly: it will shine for trillions of years.', 'Brûle son hydrogène très lentement : elle brillera des milliers de milliards d\'années.'],
    [1, C.rdConv, 'Convective zone', 'Zone convective', 'The whole star boils, so all its fuel gets used.', 'Toute l\'étoile bout, donc tout son carburant finit par servir.']] },
  TRAPPIST1: { km: 83000, kind: 'model', glow: true, src: ['Models of small red stars', 'Modèles de petites étoiles rouges'], L: [
    [.35, C.rdCore, 'Core', 'Cœur', '', ''],
    [1, C.rdConv, 'Convective zone', 'Zone convective', 'Barely bigger than Jupiter, but 90 times heavier.', 'À peine plus grosse que Jupiter, mais 90 fois plus lourde.']] },
  Kepler452: { km: 770000, kind: 'model', glow: true, src: ['Models of Sun-like stars', 'Modèles d\'étoiles comme le Soleil'], L: [
    [.25, C.sCore, 'Core', 'Cœur', 'Like the Sun, but about 1.5 billion years older.', 'Comme le Soleil, mais environ 1,5 milliard d\'années plus vieille.'],
    [.70, C.sRad, 'Radiative zone', 'Zone radiative', '', ''],
    [1, C.sConv, 'Convective zone', 'Zone convective', '', '']] },
};
const KIND = { measured: ['Measured by space missions', 'Mesuré par des missions spatiales', '#6fe39a'],
  estimate: ['Best estimate', 'Meilleure estimation', '#ffd36a'], model: ['Model: nobody can see inside', 'Modèle : personne ne peut voir l\'intérieur', '#ff9ad0'] };
const NAMES_FR = { Sun: 'Soleil', Mercury: 'Mercure', Venus: 'Vénus', Earth: 'Terre', Moon: 'Lune', Mars: 'Mars', Jupiter: 'Jupiter', Saturn: 'Saturne', Uranus: 'Uranus', Neptune: 'Neptune',
  Io: 'Io', Europa: 'Europe', Ganymede: 'Ganymède', Callisto: 'Callisto', Titan: 'Titan', Enceladus: 'Encelade', Mimas: 'Mimas', Miranda: 'Miranda', Triton: 'Triton', Pluto: 'Pluton', Ceres: 'Cérès',
  ProximaB: 'Proxima b', Kepler452b: 'Kepler-452b', Kepler7b: 'Kepler-7b', Proxima: 'Proxima du Centaure', TRAPPIST1: 'TRAPPIST-1', Kepler452: 'Kepler-452' };
const NAMES_EN = { ProximaB: 'Proxima b', Kepler452b: 'Kepler-452b', Kepler7b: 'Kepler-7b', Proxima: 'Proxima Centauri', TRAPPIST1: 'TRAPPIST-1', Kepler452: 'Kepler-452' };
const nm = k => fr() ? (NAMES_FR[k] || k) : (NAMES_EN[k] || k);
const num = n => Math.round(n).toLocaleString(fr() ? 'fr-FR' : 'en-GB');

// ---------- geometry ----------
const OCT = new THREE.Vector3(1, 1, 1).normalize();
const inOct = (a, b, c) => a.x + b.x + c.x > 0 && a.y + b.y + c.y > 0 && a.z + b.z + c.z > 0;
// a copy of the globe's own sphere, split into "everything but the front octant" and "the octant"
function splitSphere(src) {
  const p = src.parameters, g = new THREE.SphereGeometry(p.radius, Math.max(64, p.widthSegments), Math.max(32, p.heightSegments));
  const pos = g.attributes.position, idx = g.index.array, keep = [], cut = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < idx.length; i += 3) {
    a.fromBufferAttribute(pos, idx[i]); b.fromBufferAttribute(pos, idx[i + 1]); c.fromBufferAttribute(pos, idx[i + 2]);
    (inOct(a, b, c) ? cut : keep).push(idx[i], idx[i + 1], idx[i + 2]);
  }
  const g2 = g.clone(); g.setIndex(keep); g2.setIndex(cut);
  return [g, g2];
}
// the layers, painted as rings on a square texture (centre = middle, edge = surface)
function ringTexture(w) {
  const S = 1024, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d'), R = S / 2, L = w.L;
  // the thinnest layers are drawn at least 1.6% of the radius, so you can see them
  const edges = []; let prev = 0;
  for (const l of L) { const e = Math.max(l[0], prev + 0.016); edges.push(Math.min(1, e)); prev = e; }
  if (prev > 1) { const k = 1 / prev; for (let i = 0; i < edges.length; i++) edges[i] *= k; }
  edges[edges.length - 1] = 1;
  for (let i = L.length - 1; i >= 0; i--) {
    const r1 = edges[i] * R, r0 = (i ? edges[i - 1] : 0) * R, col = L[i][1];
    const gr = g.createRadialGradient(R, R, r0, R, R, r1);
    const dark = shade(col, -0.22), light = shade(col, w.glow ? 0.3 : 0.12);
    if (w.blend && i) { gr.addColorStop(0, shade(L[i - 1][1], 0)); gr.addColorStop(0.35, light); } else gr.addColorStop(0, light);
    gr.addColorStop(1, dark);
    g.fillStyle = gr; g.beginPath(); g.arc(R, R, r1, 0, Math.PI * 2); g.fill();
  }
  // fine grain so it looks like material, not flat paint
  const im = g.getImageData(0, 0, S, S), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 18; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(im, 0, 0);
  // thin dark lines between layers
  if (!w.blend) { g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3; for (const e of edges.slice(0, -1)) { g.beginPath(); g.arc(R, R, e * R, 0, Math.PI * 2); g.stroke(); } }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return { tex: t, edges };
}
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255;
  const f = v => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
// three quarter-discs closing the cut: on the planes x=0, y=0 and z=0
function faces(r, tex, glow) {
  const mat = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: glow ? 1 : 0.62, roughness: 0.9, side: THREE.DoubleSide });
  const grp = new THREE.Group(), geo = new THREE.CircleGeometry(r * 0.999, 64, 0, Math.PI / 2);
  const zf = new THREE.Mesh(geo, mat);                                       // z=0, x>0, y>0
  const xf = new THREE.Mesh(geo, mat); xf.rotation.y = -Math.PI / 2;         // x=0, z>0, y>0
  const yf = new THREE.Mesh(geo, mat); yf.rotation.x = Math.PI / 2;          // y=0, x>0, z>0
  grp.add(zf, xf, yf); return grp;
}

// ---------- open / close ----------
let open = null;
function globeOf(key) {
  const B = bodies[key]; if (!B) return null;
  let best = null;
  B.obj.traverse(o => {
    if (!o.isMesh || o.geometry?.type !== 'SphereGeometry' || o.material?.transparent) return;
    const r = o.geometry.parameters.radius;
    if (r <= B.radius * 1.02 && (!best || r > best.geometry.parameters.radius)) best = o;
  });
  return best;
}
// the rotation that turns the open corner towards the camera, a little from above
function aim(mesh, parent) {
  const centre = mesh.getWorldPosition(new THREE.Vector3());
  const toCam = camera.position.clone().sub(centre).normalize();
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  const want = toCam.addScaledVector(up, 0.3).normalize().applyQuaternion(parent.getWorldQuaternion(new THREE.Quaternion()).invert());
  return new THREE.Quaternion().setFromUnitVectors(OCT, want);
}
function show(key, opt = {}) {
  close(true);
  const w = W[key], mesh = globeOf(key); if (!w || !mesh) return;
  const B = bodies[key], r = mesh.geometry.parameters.radius, parent = mesh.parent;
  const [shellG, plugG] = splitSphere(mesh.geometry);
  const { tex, edges } = ringTexture(w);
  // hide the real globe and the hazy shells around it (atmosphere, clouds)
  const hidden = [mesh];
  B.obj.traverse(o => { if (o.isMesh && o !== mesh && o.geometry?.type === 'SphereGeometry' && o.material?.transparent && o.geometry.parameters.radius < r * 1.3) hidden.push(o); });
  hidden.forEach(o => o.userData._iv = o.visible);
  hidden.forEach(o => o.visible = false);

  const cut = new THREE.Group(); cut.position.copy(mesh.position); cut.scale.copy(mesh.scale);
  cut.quaternion.copy(aim(mesh, parent));
  parent.add(cut);
  const shell = new THREE.Mesh(shellG, mesh.material); cut.add(shell);
  const inside = faces(r, tex, w.glow); cut.add(inside);
  // the piece that slides out
  const plug = new THREE.Group(); plug.add(new THREE.Mesh(plugG, mesh.material));
  const back = faces(r, tex, w.glow); plug.add(back);
  cut.add(plug);
  // numbered dots on the cut, one per layer, spread round the quarter-disc so they don't overlap
  const dots = w.L.map((l, i) => {
    const mid = ((i ? edges[i - 1] : 0) + edges[i]) / 2 * r;
    const a = (0.2 + 0.6 * (w.L.length > 1 ? i / (w.L.length - 1) : 0.5)) * Math.PI / 2;
    return new THREE.Vector3(Math.cos(a) * mid, Math.sin(a) * mid, r * 0.002);
  });
  open = { key, cut, plug, hidden, mesh, parent, edges, still: 0, last: camera.position.clone(), t: 0, closing: false, dots, w, r, lang: SS.lang };
  panel(); dotEls();
  // phones: the planet card steps aside, and the planet moves up into the free space above the layer card
  if (!opt.plain && innerWidth <= 760 && innerHeight > innerWidth) {
    const info = document.getElementById('info'); if (info) { open.infoVis = info.style.visibility; info.style.visibility = 'hidden'; }
    const H = innerHeight, half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const want = r / (0.4 * half);                           // planet about 40% of the screen height
    open.wantDist = want;   // eased out to this in the frame loop
    camera.setViewOffset(innerWidth, H, 0, Math.round(H * 0.23), innerWidth, H); open.offset = true;
  }
}
function close(now) {
  if (!open) return;
  if (!now && !open.closing) { open.closing = true; open.t = 0; return; }
  open.hidden.forEach(o => o.visible = o.userData._iv ?? true);
  open.cut.parent?.remove(open.cut);
  open.cut.traverse(o => { if (o.isMesh) { o.geometry.dispose?.(); if (o.material !== open.hidden[0].material) { o.material.map?.dispose?.(); o.material.dispose?.(); } } });
  if (open.offset) camera.clearViewOffset();
  if (open.infoVis !== undefined) { const info = document.getElementById('info'); if (info) info.style.visibility = open.infoVis; }
  open = null; box.style.display = 'none'; dotsBox.innerHTML = ''; syncBtn();
}

// ---------- the card and the numbered dots ----------
const box = document.createElement('div');
box.id = 'insideBox';
box.style.cssText = 'position:fixed;left:16px;bottom:96px;width:min(340px,calc(100vw - 32px));max-height:min(58vh,520px);overflow:auto;background:rgba(10,14,30,.86);backdrop-filter:blur(8px);border:1px solid rgba(255,190,110,.35);border-radius:14px;padding:12px 14px;font:13px/1.4 system-ui,sans-serif;color:#eef;z-index:8;display:none';
document.body.appendChild(box);
const dotsBox = document.createElement('div');
dotsBox.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:4;pointer-events:none';
document.body.appendChild(dotsBox);
const st = document.createElement('style');
st.textContent = `.inDot{position:absolute;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;background:rgba(10,14,30,.85);border:1.5px solid #fff;color:#fff;font:bold 11px/17px system-ui;text-align:center;box-shadow:0 0 6px rgba(0,0,0,.6)}
#insideBox .row{display:flex;gap:9px;align-items:flex-start;margin:7px 0}#insideBox .sw{flex:0 0 22px;height:22px;border-radius:50%;color:#000;font:bold 11px/22px system-ui;text-align:center}
#insideBox b{font-size:13.5px}#insideBox .sub{opacity:.72;font-size:12px}
.insideBtn{margin:8px 0 2px;padding:7px 12px;border-radius:18px;border:1px solid rgba(255,190,110,.6);background:rgba(255,150,60,.16);color:#ffd9a8;font:600 13px system-ui;cursor:pointer}
.insideBtn:hover{background:rgba(255,150,60,.3)}
@media (max-width:760px){#insideBox{left:8px!important;right:72px!important;width:auto!important;bottom:138px!important;max-height:38vh!important;padding:10px 12px!important}#insideBox .row{margin:5px 0}}`;
document.head.appendChild(st);
function panel() {
  const o = open, w = o.w, F = fr(), i = F ? 1 : 0, k = KIND[w.kind];
  const rows = w.L.map((l, j) => {
    const inner = j ? w.L[j - 1][0] : 0, thick = (l[0] - inner) * w.km;
    const size = j === 0 ? (F ? `rayon ${num(thick)} km` : `${num(thick)} km radius`) : (F ? `${num(thick)} km d'épaisseur` : `${num(thick)} km thick`);
    const note = l[4 + i];
    return `<div class="row"><div class="sw" style="background:${l[1]}">${j + 1}</div><div><b>${l[2 + i]}</b> <span class="sub">· ${w.kind === 'model' ? '~' : ''}${size}</span>${note ? `<div class="sub">${note}</div>` : ''}</div></div>`;
  }).join('');
  box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><div style="font:700 16px system-ui">${F ? 'À l\'intérieur de' : 'Inside'} ${nm(o.key)}</div>
    <button id="insideX" style="background:none;border:none;color:#fff;font-size:20px;cursor:pointer;line-height:1" aria-label="close">✕</button></div>
    <div style="display:inline-block;margin:5px 0 2px;padding:2px 9px;border-radius:10px;font-size:11.5px;font-weight:600;color:#000;background:${k[2]}">${k[i]}</div>
    ${rows}<div class="sub" style="margin-top:6px">${F ? 'Source : ' : 'Source: '}${w.src[i]}</div>
    <div class="sub" style="margin-top:3px">${F ? 'Les couches les plus fines sont dessinées un peu plus épaisses pour qu\'on les voie.' : 'The thinnest layers are drawn a bit thicker so you can see them.'}</div>`;
  box.style.display = 'block';
  box.querySelector('#insideX').onclick = () => close();
  syncBtn();
}
function dotEls() { dotsBox.innerHTML = open.dots.map((_, j) => `<div class="inDot">${j + 1}</div>`).join(''); }
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
let btnT = 0, lastNow = performance.now();
sim.push(() => {
  // real time, not simulation time: the animation must run even when the clock is paused or sped up
  const now = SS.interior?.clock ? SS.interior.clock() * 1000 : performance.now(), dt = Math.max(0, Math.min(0.3, (now - lastNow) / 1000)); lastNow = now;
  // make sure the focused world's card always has its button, however the card was drawn
  if ((btnT += dt) > 0.5) { btnT = 0; const k = SS.getFocus?.(); if (k && W[k] && !document.querySelector('#info .insideBtn')) addBtn(k); }
  if (!open) return;
  const o = open; o.t += dt;
  if (o.lang !== SS.lang) { o.lang = SS.lang; panel(); }
  // phones: ease the camera back so the whole planet fits above the layer card
  if (o.wantDist && !o.closing && o.t < 3.5) {
    const c = o.mesh.getWorldPosition(tmp2), d = camera.position.distanceTo(c);
    if (d < o.wantDist * 0.98) camera.position.sub(c).multiplyScalar(1 + (o.wantDist / d - 1) * 0.2).add(c);
  }
  // while the camera is still flying in, keep the open corner turned towards it; then it stays put
  if (!o.closing && o.still < 0.5) {
    const moved = camera.position.distanceTo(o.last) > o.r * 0.002; o.last.copy(camera.position);
    o.still = moved ? 0 : o.still + dt;
    o.cut.quaternion.slerp(aim(o.mesh, o.parent), o.t < 0.1 ? 1 : 0.25);
  }
  // slide the wedge out (or back in when closing)
  const k = Math.min(1, o.t / 0.9), e = 1 - Math.pow(1 - k, 3), s = o.closing ? e : 1 - e;
  o.plug.visible = s > 0.02;
  o.plug.position.copy(OCT).multiplyScalar(o.r * 1.6 * (1 - s));
  o.plug.scale.setScalar(Math.max(0.001, s));
  if (o.closing && k >= 1) { close(true); return; }
  // keep the numbered dots on the cut
  const show = !o.closing && k >= 1 && SS.getFocus?.() === o.key;
  const els = dotsBox.children;
  o.dots.forEach((p, j) => {
    const el = els[j]; if (!el) return;
    tmp.copy(p).applyMatrix4(o.cut.matrixWorld); const toCam = camera.position.clone().sub(tmp);
    tmp.project(camera);
    const ok = show && tmp.z < 1 && toCam.dot(new THREE.Vector3(0, 0, 1).applyQuaternion(o.cut.getWorldQuaternion(new THREE.Quaternion()))) > 0;
    el.style.display = ok ? 'block' : 'none';
    el.style.left = ((tmp.x + 1) / 2 * innerWidth) + 'px'; el.style.top = ((1 - tmp.y) / 2 * innerHeight) + 'px';
    el.style.borderColor = o.w.L[j][1];
  });
});

// ---------- the "Inside" button on the info card ----------
function syncBtn() {
  const b = document.querySelector('#info .insideBtn'); if (!b) return;
  const on = open && !open.closing && open.key === b.dataset.k;
  b.textContent = on ? (fr() ? '✕ Refermer' : '✕ Close it up') : (fr() ? '🔬 Voir l\'intérieur' : '🔬 See inside');
}
function addBtn(key) {
  const info = document.getElementById('info'); if (!info || !W[key] || !globeOf(key)) return;
  if (info.querySelector('.insideBtn')) return;
  const b = document.createElement('button'); b.className = 'insideBtn'; b.dataset.k = key;
  b.onclick = e => { e.stopPropagation(); if (open && open.key === key && !open.closing) close(); else show(key); syncBtn(); };
  const head = info.querySelector('h3, h2, b') || info.firstChild;
  head && head.nextSibling ? info.insertBefore(b, head.nextSibling) : info.appendChild(b);
  syncBtn();
}
{
  const prev = SS.onFocus;
  SS.onFocus = key => {
    if (open && open.key !== key) close(true);
    prev(key);
    setTimeout(() => addBtn(key), 0);
  };
  // the card is redrawn when the language changes: put the button back
  const prevL = SS.setLang;
  if (prevL) SS.setLang = (...a) => { const r = prevL(...a); setTimeout(() => { const k = SS.getFocus?.(); if (k) addBtn(k); }, 0); return r; };
  new MutationObserver(() => { const k = SS.getFocus?.(); if (k && W[k] && !document.querySelector('#info .insideBtn')) addBtn(k); })
    .observe(document.getElementById('info'), { childList: true });
}
SS.interior = { W, show, close, isOpen: () => !!open, state: () => open, clock: null };
// links like ?go=Jupiter&inside=1 (from the planet pages) open the inside view once the camera has arrived
{ const q = new URLSearchParams(location.search), k = q.get('go');
  if (q.get('inside') === '1' && k && W[k]) { let n = 0; const t = setInterval(() => { n++;
    const c = SS.bodies[k] && SS.bodies[k].obj.getWorldPosition(new THREE.Vector3());
    if (SS.getFocus?.() === k && c && camera.position.distanceTo(c) < SS.bodies[k].radius * 14) { clearInterval(t); setTimeout(() => show(k), 600); }
    else if (n > 60) clearInterval(t); }, 500); } }
