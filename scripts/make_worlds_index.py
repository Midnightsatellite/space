"""Builds docs/planets/index.html and docs/planets/fr/index.html: everything in Space Explorer, one lane per family
(Solar System, moons, dwarf planets, comets, around Earth, spacecraft, telescopes, stars, exoplanets, nebulae, galaxies...).
Worlds with their own page link to it; everything else opens straight in Space Explorer (?go=KEY).
Run: python3 scripts/make_worlds_index.py   (the planet-pages workflow runs it too)."""
import html, json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
DOCS = ROOT / 'docs'
SITE = 'https://midnightsatellite.space/space/'
PAGES = {'Sun', 'Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Moon', 'Io', 'Europa', 'Ganymede', 'Callisto',
         'Mimas', 'Enceladus', 'Titan', 'Miranda', 'Triton', 'Ceres', 'Pluto'}

# objects with their own page (comets, meteor showers, stations…): scripts/object_pages.json, built by make_planet_pages.mjs
OBJ = json.loads((ROOT / 'scripts' / 'object_pages.json').read_text())
HREF = {k: o['slug'] + '.html' for k, o in OBJ.items()}
HREF.update({f'LP_L{n}': 'lagrange-points.html' for n in range(1, 6)})
HREF['ISSlive'] = 'iss.html'   # the live ISS tile opens the ISS page (its live window follows the real station)
TILE = {k: o['slug'] for k, o in OBJ.items()}
TILE.update({f'LP_L{n}': f'lagrange-l{n}' for n in range(1, 6)}); TILE['ISSlive'] = 'iss'
for k, o in OBJ.items():
    for al in o.get('alias', []): HREF[al] = o['slug'] + '.html'; TILE[al] = o['slug']
TILE = {k: v for k, v in TILE.items() if (DOCS / 'planets' / 'img' / 'tile' / f'{v}.jpg').exists()}

# one short line for the worlds that have their own page (EN, FR)
LINE = {
 'Sun': ('Our star: 109 Earths would fit across it', 'Notre étoile : 109 Terres tiendraient sur sa largeur'),
 'Mercury': ('The smallest planet, closest to the Sun', 'La plus petite planète, la plus proche du Soleil'),
 'Venus': ('The hottest planet, about 465 °C', 'La planète la plus chaude, environ 465 °C'),
 'Earth': ('Our home, the only world known to have life', 'Notre maison, le seul monde connu où il y a de la vie'),
 'Mars': ('The red planet, with the tallest volcano', 'La planète rouge, avec le plus haut volcan'),
 'Jupiter': ('The biggest planet; its red spot is a giant storm', 'La plus grande planète ; sa tache rouge est une tempête géante'),
 'Saturn': ('Its rings are made mostly of ice', 'Ses anneaux sont surtout faits de glace'),
 'Uranus': ('It rolls around the Sun on its side', 'Elle roule autour du Soleil, couchée sur le côté'),
 'Neptune': ('The fastest winds in the Solar System', 'Les vents les plus rapides du Système solaire'),
 'Moon': ('About 384,000 km from Earth', 'À environ 384 000 km de la Terre'),
 'Io': ('The most volcanic world we know', 'Le monde le plus volcanique que l\'on connaisse'),
 'Europa': ('A hidden ocean under its ice', 'Un océan caché sous sa glace'),
 'Ganymede': ('The biggest moon, larger than Mercury', 'La plus grande lune, plus grande que Mercure'),
 'Callisto': ('One of the most cratered worlds', 'L\'un des mondes les plus criblés de cratères'),
 'Mimas': ('One huge crater covers a third of its width', 'Un énorme cratère couvre un tiers de sa largeur'),
 'Enceladus': ('Geysers spray ice into space', 'Des geysers projettent de la glace dans l\'espace'),
 'Titan': ('Thick orange air and lakes of methane', 'Un air orange épais et des lacs de méthane'),
 'Miranda': ('Cliffs about 20 km high', 'Des falaises d\'environ 20 km de haut'),
 'Triton': ('It orbits Neptune backwards', 'Elle tourne autour de Neptune à l\'envers'),
 'Ceres': ('The biggest object in the asteroid belt', 'Le plus gros objet de la ceinture d\'astéroïdes'),
 'Pluto': ('A heart-shaped plain of ice', 'Une plaine de glace en forme de cœur'),
}

# picture of each tile: T(texture file, spin seconds) · F(gradient colours) · S(star colour) · I(emoji) · N(nebula colours) · G(galaxy colour) · B (black hole)
T = lambda f, s=36: ('tex', f, s)
F = lambda a, b, c: ('flat', a, b, c)
S = lambda c, size=1.0: ('star', c, size)
I = lambda e: ('icon', e)
N = lambda a, b: ('neb', a, b)
G = lambda c: ('gal', c)
B = ('bh',)

# lanes: (emoji, EN title, FR title, [(key, EN name, FR name, EN small, FR small, picture)])
LANES = [
 ('☀️', 'The Solar System', 'Le Système solaire', [
  ('Sun', 'Sun', 'Soleil', '', '', T('sun', 60)), ('Mercury', 'Mercury', 'Mercure', '', '', T('mercury', 40)), ('Venus', 'Venus', 'Vénus', '', '', T('venus', 50)),
  ('Earth', 'Earth', 'Terre', '', '', T('earth-day', 24)), ('Mars', 'Mars', 'Mars', '', '', T('mars', 26)), ('Jupiter', 'Jupiter', 'Jupiter', '', '', T('jupiter', 12)),
  ('Saturn', 'Saturn', 'Saturne', '', '', T('saturn', 14)), ('Uranus', 'Uranus', 'Uranus', '', '', T('uranus', 20)), ('Neptune', 'Neptune', 'Neptune', '', '', T('neptune', 18))]),
 ('🌙', 'Moons', 'Lunes', [
  ('Moon', 'The Moon', 'La Lune', '', '', T('moon', 45)), ('Phobos', 'Phobos', 'Phobos', 'Moon of Mars', 'Lune de Mars', T('phobos', 30)),
  ('Deimos', 'Deimos', 'Deimos', 'Moon of Mars', 'Lune de Mars', T('deimos', 30)), ('Io', 'Io', 'Io', '', '', T('io', 30)), ('Europa', 'Europa', 'Europe', '', '', T('europa', 34)),
  ('Ganymede', 'Ganymede', 'Ganymède', '', '', T('ganymede', 38)), ('Callisto', 'Callisto', 'Callisto', '', '', T('callisto', 42)),
  ('Mimas', 'Mimas', 'Mimas', '', '', T('mimas', 36)), ('Enceladus', 'Enceladus', 'Encelade', '', '', T('enceladus', 32)),
  ('Tethys', 'Tethys', 'Téthys', 'Moon of Saturn', 'Lune de Saturne', T('tethys')), ('Dione', 'Dione', 'Dione', 'Moon of Saturn', 'Lune de Saturne', T('dione')),
  ('Rhea', 'Rhea', 'Rhéa', 'Moon of Saturn', 'Lune de Saturne', T('rhea')), ('Titan', 'Titan', 'Titan', '', '', F('#e9a24f', '#b8661f', '#7a3c10')),
  ('Iapetus', 'Iapetus', 'Japet', 'Moon of Saturn, half dark', 'Lune de Saturne, à moitié sombre', T('iapetus')),
  ('Miranda', 'Miranda', 'Miranda', '', '', T('miranda', 34)), ('Ariel', 'Ariel', 'Ariel', 'Moon of Uranus', 'Lune d\'Uranus', T('ariel')),
  ('Umbriel', 'Umbriel', 'Umbriel', 'Moon of Uranus', 'Lune d\'Uranus', T('umbriel')), ('Titania', 'Titania', 'Titania', 'Moon of Uranus', 'Lune d\'Uranus', T('titania')),
  ('Oberon', 'Oberon', 'Obéron', 'Moon of Uranus', 'Lune d\'Uranus', T('oberon')), ('Triton', 'Triton', 'Triton', '', '', F('#f0d9cc', '#c9a693', '#8a6a5c'))]),
 ('🧊', 'Dwarf planets', 'Planètes naines', [
  ('Ceres', 'Ceres', 'Cérès', '', '', F('#a8a39b', '#6d6a65', '#3e3c39')), ('Pluto', 'Pluto', 'Pluton', '', '', T('pluto', 40)),
  ('Haumea', 'Haumea', 'Haumea', 'Shaped like an egg', 'En forme d\'œuf', F('#f4f1ea', '#c9c2b6', '#7d776d')),
  ('Makemake', 'Makemake', 'Makemake', 'Far beyond Pluto', 'Bien au-delà de Pluton', F('#e7b08c', '#a8694a', '#5e3423')),
  ('Eris', 'Eris', 'Éris', 'Almost as big as Pluto', 'Presque aussi grande que Pluton', F('#f6f6f2', '#c6c7c9', '#7a7c80'))]),
 ('☄️', 'Comets, asteroids and visitors', 'Comètes, astéroïdes et visiteurs', [
  ('Halley', 'Halley\'s Comet', 'Comète de Halley', 'Back in 2061', 'De retour en 2061', I('☄️')), ('Comet67P', 'Comet 67P', 'Comète 67P', 'Where Rosetta landed', 'Là où Rosetta s\'est posée', F('#8a8580', '#4f4b47', '#26231f')),
  ('Vesta', 'Vesta', 'Vesta', 'A giant asteroid', 'Un astéroïde géant', F('#b9ab95', '#7e705b', '#40372b')), ('Psyche', 'Psyche', 'Psyché', 'A metal asteroid', 'Un astéroïde en métal', F('#c9ccd3', '#83868e', '#3d3f45')),
  ('Eros', 'Eros', 'Éros', 'Shaped like a peanut', 'En forme de cacahuète', F('#c6a27a', '#88673f', '#45321b')), ('Bennu', 'Bennu', 'Bennu', 'NASA brought back dust', 'La NASA en a rapporté de la poussière', F('#77726c', '#45413c', '#1d1b19')),
  ('Apophis', 'Apophis', 'Apophis', 'Flies past Earth in 2029', 'Frôle la Terre en 2029', F('#a2988b', '#625a50', '#2c2823')),
  ('Kuiper', 'Kuiper Belt', 'Ceinture de Kuiper', 'Icy worlds past Neptune', 'Des mondes glacés après Neptune', I('🧊')), ('Oort', 'Oort Cloud', 'Nuage d\'Oort', 'Home of comets', 'Le berceau des comètes', I('🌫️')),
  ('IV_oum', '\'Oumuamua', '\'Oumuamua', 'From another star, 2017', 'Venu d\'une autre étoile, 2017', F('#c98a5c', '#8a5330', '#3e2412')),
  ('IV_bor', 'Borisov', 'Borisov', 'Interstellar comet, 2019', 'Comète interstellaire, 2019', I('☄️')), ('IV_atl', '3I/ATLAS', '3I/ATLAS', 'Interstellar comet, 2025', 'Comète interstellaire, 2025', I('☄️'))]),
 ('🌠', 'Meteor showers', 'Pluies d\'étoiles filantes', [
  ('MET_Quadrantids', 'Quadrantids', 'Quadrantides', '3 Jan', '3 janv.', I('🌠')), ('MET_Lyrids', 'Lyrids', 'Lyrides', '22 Apr', '22 avr.', I('🌠')),
  ('MET_EtaAquariids', 'Eta Aquariids', 'Êta Aquarides', '6 May', '6 mai', I('🌠')), ('MET_Perseids', 'Perseids', 'Perséides', '12 Aug', '12 août', I('🌠')),
  ('MET_Draconids', 'Draconids', 'Draconides', '8 Oct', '8 oct.', I('🌠')), ('MET_Orionids', 'Orionids', 'Orionides', '21 Oct', '21 oct.', I('🌠')),
  ('MET_Leonids', 'Leonids', 'Léonides', '17 Nov', '17 nov.', I('🌠')), ('MET_Geminids', 'Geminids', 'Géminides', '14 Dec', '14 déc.', I('🌠')),
  ('MET_Ursids', 'Ursids', 'Ursides', '22 Dec', '22 déc.', I('🌠'))]),
 ('🛰️', 'Around Earth', 'Autour de la Terre', [
  ('ISSlive', 'The ISS, live', 'L\'ISS en direct', 'Where it is right now', 'Où elle est en ce moment', I('🔴')), ('ISS', 'Space Station (ISS)', 'Station spatiale (ISS)', 'People living in space', 'Des humains qui vivent dans l\'espace', I('🛰️')),
  ('Tiangong', 'Tiangong', 'Tiangong', 'China\'s space station', 'La station spatiale chinoise', I('🛰️')), ('Swarms', 'Satellite swarms', 'Essaims de satellites', 'Starlink, GPS…', 'Starlink, GPS…', I('✨')),
  ('Satellite', 'Comms satellite', 'Satellite de télécoms', 'Phone and TV from space', 'Téléphone et télé depuis l\'espace', I('📡')),
  ('LP_L1', 'Lagrange point L1', 'Point de Lagrange L1', 'Parking spot facing the Sun', 'Une place de parking face au Soleil', I('◆')), ('LP_L2', 'Lagrange point L2', 'Point de Lagrange L2', 'Where Webb lives', 'Là où vit Webb', I('◆')),
  ('LP_L3', 'Lagrange point L3', 'Point de Lagrange L3', 'Behind the Sun', 'Derrière le Soleil', I('◆')), ('LP_L4', 'Lagrange point L4', 'Point de Lagrange L4', '60° ahead of Earth', '60° devant la Terre', I('◆')),
  ('LP_L5', 'Lagrange point L5', 'Point de Lagrange L5', '60° behind Earth', '60° derrière la Terre', I('◆'))]),
 ('🧑‍🚀', 'Astronauts and Artemis', 'Astronautes et Artemis', [
  ('ArtemisAll', 'Artemis missions', 'Missions Artemis', 'Back to the Moon', 'Retour vers la Lune', I('📅')), ('AS_trip', 'Artemis II trip', 'Le voyage d\'Artemis II', 'April 2026', 'Avril 2026', I('🚀')),
  ('OrionCraft', 'Orion around the Moon', 'Orion autour de la Lune', '6 April 2026', '6 avril 2026', I('🌘')), ('ArtemisIV', 'Artemis IV', 'Artemis IV', 'South pole landing, 2028', 'Alunissage au pôle Sud, 2028', I('🏁')),
  ('EV_apollo', 'Apollo 11', 'Apollo 11', 'First steps, July 1969', 'Premiers pas, juillet 1969', I('👣'))]),
 ('🏁', 'Moon landing sites', 'Sites d\'alunissage', [(k, n, n, s, sf, I('📍')) for k, n, s, sf in [
  ('MS_A11', 'Apollo 11', '1969', '1969'), ('MS_A12', 'Apollo 12', '1969', '1969'), ('MS_A14', 'Apollo 14', '1971', '1971'), ('MS_A15', 'Apollo 15', 'First Moon car, 1971', 'Première voiture lunaire, 1971'),
  ('MS_A16', 'Apollo 16', '1972', '1972'), ('MS_A17', 'Apollo 17', 'Last people on the Moon, 1972', 'Derniers humains sur la Lune, 1972'), ('MS_L9', 'Luna 9', 'First soft landing, 1966', 'Premier atterrissage en douceur, 1966'),
  ('MS_L17', 'Lunokhod 1', 'First Moon rover, 1970', 'Premier robot roulant, 1970'), ('MS_S1', 'Surveyor 1', '1966', '1966'), ('MS_CE3', 'Chang\'e 3', '2013', '2013'),
  ('MS_CE4', 'Chang\'e 4', 'First on the far side, 2019', 'Le premier sur la face cachée, 2019'), ('MS_CE5', 'Chang\'e 5', 'Brought rocks back, 2020', 'A rapporté des roches, 2020'),
  ('MS_CE6', 'Chang\'e 6', 'Far-side rocks, 2024', 'Roches de la face cachée, 2024'), ('MS_CY3', 'Chandrayaan-3', 'India, near the south pole, 2023', 'Inde, près du pôle Sud, 2023'),
  ('MS_SLIM', 'SLIM', 'Japan, 2024', 'Japon, 2024'), ('MS_IM1', 'Odysseus (IM-1)', 'First private landing, 2024', 'Premier alunissage privé, 2024'), ('MS_BG1', 'Blue Ghost 1', '2025', '2025')]]),
 ('🚀', 'Spacecraft exploring', 'Sondes en exploration', [
  ('Voyager1', 'Voyager 1', 'Voyager 1', 'The farthest thing we ever sent', 'L\'objet le plus lointain jamais envoyé', I('🛰️')), ('Voyager2', 'Voyager 2', 'Voyager 2', 'Visited all four giants', 'A visité les quatre géantes', I('🛰️')),
  ('NewHorizons', 'New Horizons', 'New Horizons', 'Flew past Pluto', 'A survolé Pluton', I('🛰️')), ('Parker', 'Parker Solar Probe', 'Sonde solaire Parker', 'Touches the Sun', 'Touche le Soleil', I('☀️')),
  ('Juno', 'Juno', 'Juno', 'Orbiting Jupiter', 'En orbite autour de Jupiter', I('🛰️')), ('Perseverance', 'Perseverance', 'Perseverance', 'Rover on Mars', 'Robot sur Mars', I('🤖')),
  ('Apollo11', 'Apollo 11', 'Apollo 11', 'The ship, 1969', 'Le vaisseau, 1969', I('🚀'))]),
 ('🔭', 'Space telescopes', 'Télescopes spatiaux', [(k, n, nf, s, sf, I('🔭')) for k, n, nf, s, sf in [
  ('JWST', 'James Webb', 'James Webb', 'Sees in infrared', 'Voit en infrarouge'), ('Hubble', 'Hubble', 'Hubble', 'Since 1990', 'Depuis 1990'),
  ('Roman', 'Roman', 'Roman', 'Launched 2026', 'Lancé en 2026'), ('TESS', 'TESS', 'TESS', 'Planet hunter', 'Chasseur de planètes'),
  ('Kepler', 'Kepler', 'Kepler', 'Found thousands of planets', 'A trouvé des milliers de planètes'), ('Spitzer', 'Spitzer', 'Spitzer', 'Retired', 'Retraité'),
  ('Chandra', 'Chandra', 'Chandra', 'Sees X-rays', 'Voit les rayons X'), ('Fermi', 'Fermi', 'Fermi', 'Sees gamma rays', 'Voit les rayons gamma'),
  ('Swift', 'Swift', 'Swift', '2004–2026', '2004–2026'), ('NuSTAR', 'NuSTAR', 'NuSTAR', 'High-energy X-rays', 'Rayons X de haute énergie'),
  ('IXPE', 'IXPE', 'IXPE', 'X-ray light directions', 'L\'orientation des rayons X'), ('SPHEREx', 'SPHEREx', 'SPHEREx', 'Maps the whole sky', 'Cartographie tout le ciel'),
  ('Pandora', 'Pandora', 'Pandora', '2026', '2026'), ('SPARCS', 'SPARCS', 'SPARCS', '2026', '2026'), ('CUTE', 'CUTE', 'CUTE', '2021–2026', '2021–2026')]]),
 ('🏗️', 'Launch sites', 'Bases de lancement', [(k, n, nf, s, sf, I('🚀')) for k, n, nf, s, sf in [
  ('LS_KSC', 'Kennedy Space Center', 'Centre spatial Kennedy', 'Florida, USA', 'Floride, États-Unis'), ('LS_Starbase', 'Starbase', 'Starbase', 'Texas, USA', 'Texas, États-Unis'),
  ('LS_JSC', 'Johnson Space Center', 'Centre spatial Johnson', '"Houston, we have…"', '« Houston, on a… »'), ('LS_JPL', 'JPL', 'JPL', 'Builds the Mars rovers', 'Construit les robots martiens'),
  ('LS_GSFC', 'Goddard', 'Goddard', 'NASA, Maryland', 'NASA, Maryland'), ('LS_Kourou', 'Kourou', 'Kourou', 'French Guiana', 'Guyane française'),
  ('LS_Baikonur', 'Baikonur', 'Baïkonour', 'Kazakhstan', 'Kazakhstan'), ('LS_Jiuquan', 'Jiuquan', 'Jiuquan', 'China', 'Chine'),
  ('LS_Wenchang', 'Wenchang', 'Wenchang', 'China', 'Chine'), ('LS_Sriharikota', 'Sriharikota', 'Sriharikota', 'India', 'Inde'),
  ('LS_Tanegashima', 'Tanegashima', 'Tanegashima', 'Japan', 'Japon')]]),
 ('⭐', 'Stars', 'Étoiles', [
  ('PinkDwarf', 'Pink star', 'Étoile rose', 'WD J1011+2845', 'WD J1011+2845', S('#ff8fd0', .55)), ('GreenDwarf', 'Green star', 'Étoile verte', 'WD J1330+6435', 'WD J1330+6435', S('#7dff9a', .55)),
  ('Proxima', 'Proxima Centauri', 'Proxima du Centaure', 'The nearest star', 'L\'étoile la plus proche', S('#ff6a3d', .55)), ('AlphaCen', 'Alpha Centauri', 'Alpha du Centaure', 'Two Suns', 'Deux soleils', S('#fff1c8', .8)),
  ('Barnard', 'Barnard\'s Star', 'Étoile de Barnard', '', '', S('#ff7a45', .55)), ('Sirius', 'Sirius', 'Sirius', 'The brightest star at night', 'L\'étoile la plus brillante la nuit', S('#cfe2ff', .9)),
  ('Procyon', 'Procyon', 'Procyon', '', '', S('#fff6dc', .8)), ('TauCeti', 'Tau Ceti', 'Tau Ceti', '', '', S('#ffe7b0', .7)), ('Altair', 'Altair', 'Altaïr', '', '', S('#e8f0ff', .85)),
  ('Vega', 'Vega', 'Véga', '', '', S('#d8e6ff', .9)), ('Fomalhaut', 'Fomalhaut', 'Fomalhaut', '', '', S('#e6efff', .85)), ('Pollux', 'Pollux', 'Pollux', '', '', S('#ffc98a', .9)),
  ('Arcturus', 'Arcturus', 'Arcturus', 'An orange giant', 'Une géante orange', S('#ffb36b', 1)), ('Capella', 'Capella', 'Capella', '', '', S('#fff0b8', 1)),
  ('Aldebaran', 'Aldebaran', 'Aldébaran', 'The bull\'s eye', 'L\'œil du taureau', S('#ff9a55', 1)), ('Regulus', 'Regulus', 'Régulus', '', '', S('#dbe7ff', .9)),
  ('Spica', 'Spica', 'L\'Épi', '', '', S('#c9dbff', .9)), ('Mira', 'Mira', 'Mira', 'It fades and comes back', 'Elle s\'éteint et revient', S('#ff7a4a', 1)),
  ('Canopus', 'Canopus', 'Canopus', '', '', S('#fffaf0', 1)), ('Polaris', 'Polaris', 'L\'étoile Polaire', 'Always points north', 'Indique toujours le nord', S('#fff6d8', .95)),
  ('Betelgeuse', 'Betelgeuse', 'Bételgeuse', 'A red giant', 'Une géante rouge', S('#ff6a3a', 1.15)), ('Antares', 'Antares', 'Antarès', 'Heart of the scorpion', 'Le cœur du scorpion', S('#ff5a3a', 1.15)),
  ('Rigel', 'Rigel', 'Rigel', 'A blue supergiant', 'Une supergéante bleue', S('#bcd3ff', 1.1)), ('Deneb', 'Deneb', 'Deneb', '', '', S('#e9f0ff', 1.1)),
  ('UYScuti', 'UY Scuti', 'UY Scuti', 'One of the biggest stars', 'L\'une des plus grandes étoiles', S('#ff4a2a', 1.3))]),
 ('🪐', 'Exoplanets', 'Exoplanètes', [
  ('ProximaB', 'Proxima b', 'Proxima b', 'The nearest exoplanet', 'L\'exoplanète la plus proche', F('#c48a6a', '#7d4c33', '#3a2116')),
  ('TRAPPIST1', 'TRAPPIST-1', 'TRAPPIST-1', 'Seven Earth-size planets', 'Sept planètes comme la Terre', I('🪐')),
  ('T1e', 'TRAPPIST-1e', 'TRAPPIST-1e', 'Could have water', 'Pourrait avoir de l\'eau', F('#7fa7c9', '#3f6a8c', '#1a3348')),
  ('Peg51b', '51 Pegasi b', '51 Pegasi b', 'The first one found, 1995', 'La première trouvée, 1995', F('#f0c27a', '#b07a32', '#5a3a12')),
  ('HD189733b', 'HD 189733 b', 'HD 189733 b', 'Deep blue, rains glass', 'Bleu profond, pluies de verre', F('#4f8dff', '#2349b8', '#0d1d5c')),
  ('Cnc55e', '55 Cancri e', '55 Cancri e', 'A lava world', 'Un monde de lave', F('#ff9a4a', '#c2421b', '#4a1206')),
  ('TOI700d', 'TOI-700 d', 'TOI-700 d', '', '', F('#8fb3a0', '#4e7562', '#22362c')), ('HD40307g', 'HD 40307 g', 'HD 40307 g', 'A super-Earth', 'Une super-Terre', F('#9ab0d8', '#56709f', '#25334f')),
  ('Kepler452b', 'Kepler-452b', 'Kepler-452b', 'Earth\'s cousin', 'La cousine de la Terre', F('#a9c48a', '#647f48', '#2c3b1c')),
  ('Kepler7b', 'Kepler-7b', 'Kepler-7b', 'Puffy like candy floss', 'Gonflée comme de la barbe à papa', F('#f6e2b8', '#d1a96a', '#7d5a2a'))]),
 ('👻', 'Galaxy of Horrors', 'La galaxie des horreurs', [
  ('HD80606b', 'HD 80606 b', 'HD 80606 b', 'The roasted planet', 'La planète rôtie', F('#ffb070', '#d0541e', '#4a1506')),
  ('AUMicb', 'AU Mic b', 'AU Mic b', 'Flares of fury', 'Éruptions furieuses', F('#ffd07a', '#c76a22', '#4a220a')), ('Lich', 'Lich', 'Lich', 'The zombie worlds', 'Les mondes zombies', I('🧟')),
  ('Poltergeist', 'Poltergeist', 'Poltergeist', 'Orbits a dead star', 'Tourne autour d\'une étoile morte', T('poltergeist')), ('Phobetor', 'Phobetor', 'Phobetor', 'Bathed in radiation', 'Baignée de radiations', T('phobetor')),
  ('Draugr', 'Draugr', 'Draugr', 'The undead planet', 'La planète mort-vivante', F('#9aa7a0', '#58635c', '#232a26')), ('Kepler70b', 'Kepler-70 b', 'Kepler-70 b', 'Kepler\'s inferno', 'L\'enfer de Kepler', F('#ffcf8a', '#e0602a', '#5a1a06')),
  ('WASP12b', 'WASP-12 b', 'WASP-12 b', 'Being eaten by its star', 'Dévorée par son étoile', F('#ff8a5a', '#a8361a', '#3a0d05')),
  ('TrES2b', 'TrES-2 b', 'TrES-2 b', 'Darker than coal', 'Plus noire que le charbon', F('#3b3540', '#1c1820', '#08060a')),
  ('CygX1', 'Cygnus X-1', 'Cygnus X-1', 'Devoured by gravity', 'Dévoré par la gravité', B)]),
 ('✨', 'Star clusters and nebulae', 'Amas d\'étoiles et nébuleuses', [
  ('Pleiades', 'Pleiades', 'Pléiades', 'The seven sisters', 'Les sept sœurs', N('#9cc4ff', '#3a5bd9')), ('Orion', 'Orion Nebula', 'Nébuleuse d\'Orion', 'A star nursery', 'Une pouponnière d\'étoiles', N('#ff7aa8', '#7a3cff')),
  ('Eagle', 'Eagle Nebula', 'Nébuleuse de l\'Aigle', 'The Pillars of Creation', 'Les Piliers de la création', N('#ffc27a', '#2f8f7a')), ('Carina', 'Carina Nebula', 'Nébuleuse de la Carène', '', '', N('#ffb36b', '#3a6bd9')),
  ('Lagoon', 'Lagoon Nebula', 'Nébuleuse de la Lagune', '', '', N('#ff8a9a', '#5a3cbf')), ('Horsehead', 'Horsehead Nebula', 'Tête de Cheval', '', '', N('#ff5a6a', '#2a0f2a')),
  ('Crab', 'Crab Nebula', 'Nébuleuse du Crabe', 'What is left of an exploded star', 'Les restes d\'une étoile explosée', N('#ff9a5a', '#3a8cff')),
  ('Ring', 'Ring Nebula', 'Nébuleuse de l\'Anneau', '', '', N('#7affd6', '#ff6a5a')), ('Helix', 'Helix Nebula', 'Nébuleuse de l\'Hélice', 'The eye of God', 'L\'œil de Dieu', N('#7ad6ff', '#ff5a5a')),
  ('CatsEye', 'Cat\'s Eye Nebula', 'Œil de chat', '', '', N('#7aff9a', '#ff7ad6'))]),
 ('🕳️', 'Black holes', 'Trous noirs', [
  ('SgrA', 'Sagittarius A*', 'Sagittarius A*', 'At the heart of our galaxy', 'Au cœur de notre galaxie', B), ('M87BH', 'M87*', 'M87*', 'The first one photographed', 'Le premier photographié', B),
  ('TON618', 'TON 618', 'TON 618', 'One of the biggest', 'L\'un des plus grands', B), ('GaiaBH1', 'Gaia BH1', 'Gaia BH1', 'The nearest known', 'Le plus proche connu', B),
  ('CygX1', 'Cygnus X-1', 'Cygnus X-1', 'Eating its partner star', 'Il dévore son étoile voisine', B), ('V404Cyg', 'V404 Cygni', 'V404 Cygni', '', '', B)]),
 ('🌌', 'Galaxies', 'Galaxies', [
  ('MilkyWay', 'Milky Way', 'Voie lactée', 'Where are we?', 'Où sommes-nous ?', G('#cfd8ff')), ('Andromeda', 'Andromeda', 'Andromède', 'Our big neighbour', 'Notre grande voisine', G('#ffe2b8')),
  ('Triangulum', 'Triangulum', 'Triangle', '', '', G('#b8d4ff')), ('LMC', 'Large Magellanic Cloud', 'Grand Nuage de Magellan', '', '', G('#e0d0ff')),
  ('SMC', 'Small Magellanic Cloud', 'Petit Nuage de Magellan', '', '', G('#d0e0ff')), ('Whirlpool', 'Whirlpool', 'Tourbillon', '', '', G('#c8d8ff')),
  ('Pinwheel', 'Pinwheel', 'Moulinet', '', '', G('#d8e4ff')), ('Sombrero', 'Sombrero', 'Sombrero', 'Shaped like a hat', 'En forme de chapeau', G('#fff0cc')),
  ('Cartwheel', 'Cartwheel', 'Roue de chariot', '', '', G('#ffd0e0')), ('M87', 'Messier 87', 'Messier 87', 'A giant ball of stars', 'Une boule géante d\'étoiles', G('#ffe8c8')),
  ('CenA', 'Centaurus A', 'Centaurus A', '', '', G('#ffe0b0'))]),
 ('♈', 'Zodiac', 'Zodiaque', [(k, n, nf, '', '', I(e)) for k, n, nf, e in [
  ('Z_Ari', 'Aries', 'Bélier', '♈'), ('Z_Tau', 'Taurus', 'Taureau', '♉'), ('Z_Gem', 'Gemini', 'Gémeaux', '♊'), ('Z_Cnc', 'Cancer', 'Cancer', '♋'),
  ('Z_Leo', 'Leo', 'Lion', '♌'), ('Z_Vir', 'Virgo', 'Vierge', '♍'), ('Z_Lib', 'Libra', 'Balance', '♎'), ('Z_Sco', 'Scorpio', 'Scorpion', '♏'),
  ('Z_Oph', 'Ophiuchus', 'Serpentaire', '⛎'), ('Z_Sgr', 'Sagittarius', 'Sagittaire', '♐'), ('Z_Cap', 'Capricorn', 'Capricorne', '♑'),
  ('Z_Aqr', 'Aquarius', 'Verseau', '♒'), ('Z_Psc', 'Pisces', 'Poissons', '♓')]]),
 ('📅', 'Big sky events', 'Grands événements du ciel', [
  ('EV_solar', 'Total solar eclipse', 'Éclipse totale de Soleil', '2 Aug 2027', '2 août 2027', I('🌑')), ('EV_lunar', 'Total lunar eclipse', 'Éclipse totale de Lune', '3 Mar 2026', '3 mars 2026', I('🌕')),
  ('EV_halley86', 'Halley\'s Comet', 'Comète de Halley', 'Feb 1986', 'Févr. 1986', I('☄️')), ('EV_halley61', 'Halley returns', 'Le retour de Halley', 'Jul 2061', 'Juil. 2061', I('☄️'))]),
 ('🗺️', 'Big views', 'Grandes vues', [
  ('overview', 'Solar System', 'Système solaire', 'Everything around the Sun', 'Tout autour du Soleil', I('🪐')), ('scale', 'True scale', 'Échelle réelle', 'Real sizes and distances', 'Vraies tailles et distances', I('📏')),
  ('night', 'Night sky', 'Ciel nocturne', 'Stars above the rooftops', 'Les étoiles au-dessus des toits', I('🌃')), ('deep', 'Deep space', 'Espace lointain', 'Everything at once', 'Tout à la fois', I('🌌'))]),
]


def esc(s): return html.escape(s, quote=True)


def picture(p, key):
    t = p[0]
    if t == 'tex':
        ring = '<span class="ring"></span>' if key == 'Saturn' else ''
        return f'<span class="globe" style="--tx:url(../{{UP}}tex/mini/{p[1]}.jpg);--sp:{p[2]}s"></span>{ring}'
    if t == 'flat':
        return f'<span class="globe flat" style="--bg:radial-gradient(circle at 35% 35%,{p[1]},{p[2]} 55%,{p[3]})"></span>'
    if t == 'star':
        return f'<span class="sun" style="--c:{p[1]};--k:{p[2]}"></span>'
    if t == 'pic':
        return f'<span class="globe flat pic" style="--bg:url({{UP}}img/tile/{p[1]}.jpg)"></span>'
    if t == 'icon':
        return f'<span class="ico">{p[1]}</span>'
    if t == 'neb':
        return f'<span class="neb" style="--a:{p[1]};--b:{p[2]}"></span>'
    if t == 'gal':
        return f'<span class="gal" style="--c:{p[1]}"></span>'
    return '<span class="bh"></span>'


def page(F):
    UP = '../' if F else ''
    lanes, total = [], 0
    for emo, en, fr, items in LANES:
        tiles = []
        for key, n, nf, s, sf, pic in items:
            name = nf if F else n
            small = (LINE[key][1] if F else LINE[key][0]) if key in LINE else (sf if F else s)
            href = f'{key.lower()}.html' if key in PAGES else HREF.get(key) or f'../{UP}?{"lang=fr&" if F else ""}go={key}&ref=planets-index'
            if key in TILE and (pic[0] == 'icon' or key in OBJ and OBJ[key]['hero']['t'] != 'tex'): pic = ('pic', TILE[key])
            cls = ' star' if key == 'Sun' else (' saturn' if key == 'Saturn' else '')
            tiles.append(f'<a class="w{cls}" href="{esc(href)}"><span class="orb">{picture(pic, key).replace("{UP}", UP)}</span><b>{esc(name)}</b>'
                         + (f'<small>{esc(small)}</small>' if small else '') + '</a>')
        total += len(items)
        lanes.append(f'<section><h2><span>{emo}</span> {esc(fr if F else en)} <em>{len(items)}</em></h2><div class="lane">{"".join(tiles)}</div></section>')
    head = (ROOT / 'scripts' / 'worlds_head.html').read_text()
    hdr = (ROOT / 'scripts' / f'worlds_header_{"fr" if F else "en"}.html').read_text().strip()
    title = 'Tout l\'espace en 3D : planètes, lunes, étoiles, galaxies – Space Explorer' if F else 'All of space in 3D: planets, moons, stars, galaxies – Space Explorer'
    desc = (f'Plus de {total} mondes et objets à explorer en 3D, gratuitement : planètes, lunes, comètes, satellites, télescopes, étoiles, exoplanètes, nébuleuses, trous noirs et galaxies.' if F
            else f'Over {total} worlds and things to explore in 3D, free: planets, moons, comets, satellites, telescopes, stars, exoplanets, nebulae, black holes and galaxies.')
    h1 = 'Tout l\'espace en 3D' if F else 'All of space in 3D'
    lead = ('Choisissez un monde : les planètes, les lunes, les comètes, les pluies d\'étoiles filantes et bien d\'autres ont leur page, avec photos, histoire et quiz ; tout le reste s\'ouvre directement dans Space Explorer. Faites défiler chaque rangée →'
            if F else 'Pick a world: planets, moons, comets, meteor showers and more have their own page with photos, history and a quiz; everything else opens straight in Space Explorer. Scroll each row →')
    go = '🚀 Y aller dans Space Explorer' if F else '🚀 Fly there in Space Explorer'
    foot = 'Cartes des planètes : Solar System Scope (CC BY 4.0) · © Midnight Satellite' if F else 'Planet maps: Solar System Scope (CC BY 4.0) · © Midnight Satellite'
    canon = f'{SITE}planets/{"fr/" if F else ""}'
    head = (head.replace('{LANG}', 'fr' if F else 'en').replace('{TITLE}', esc(title)).replace('{DESC}', esc(desc)).replace('{CANON}', canon)
            .replace('{SITE}', SITE).replace('{UP}', UP))
    chips = ''.join(f'<button type="button" data-lane="{n}">{emo} {esc(fr if F else en)}</button>' for n, (emo, en, fr, items) in enumerate(LANES))
    find = (f'<div class="find"><input type="search" id="q" autocomplete="off" placeholder="{"🔎 Chercher parmi les " + str(total) + " mondes : Saturne, Apollo, trou noir…" if F else "🔎 Search " + str(total) + " worlds: Saturn, Apollo, black hole…"}" aria-label="{"Chercher" if F else "Search"}">'
            f'<div class="chips"><button type="button" class="on" data-lane="all">{"Tout" if F else "All"}</button><button type="button" data-lane="tonight" hidden>🌙 {"Ce soir" if F else "Tonight"}</button>{chips}</div>'
            f'<p class="found" id="found" aria-live="polite"></p></div>')
    lanes = [l.replace('<section>', f'<section data-n="{n}">', 1) for n, l in enumerate(lanes)]
    return (head + f'<body><div class="wrap">\n{hdr}\n<h1>{h1}</h1>\n<p class="lead">{esc(lead)}</p>\n{find}\n' + '\n'.join(lanes)
            + f'\n<a class="go" href="../{UP}?{"lang=fr&" if F else ""}ref=planets-index">{go}</a>\n<footer>{foot}</footer>\n</div>\n{SCROLL}{FIND}</body></html>\n')


# drag-to-scroll and arrow buttons for the lanes (plain JS, no library)
SCROLL = '''<script>
document.querySelectorAll('.lane').forEach(l => {
  const box = document.createElement('div'); box.className = 'arrows';
  for (const d of [-1, 1]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = d < 0 ? '‹' : '›'; b.setAttribute('aria-label', d < 0 ? 'Back' : 'More');
    b.onclick = () => l.scrollBy({ left: d * l.clientWidth * .8, behavior: 'smooth' }); box.appendChild(b); }
  l.parentElement.querySelector('h2').appendChild(box);
  const upd = () => { const more = l.scrollWidth > l.clientWidth + 4; box.hidden = !more; l.classList.toggle('more', more && l.scrollLeft + l.clientWidth < l.scrollWidth - 4); };
  l.addEventListener('scroll', upd, { passive: true }); upd(); addEventListener('resize', upd);
});
</script>'''

FIND = '''<style>
.find{position:sticky;top:0;z-index:20;margin:10px -18px 14px;padding:10px 18px 8px;background:#070b1c;border-bottom:1px solid rgba(255,255,255,.08)}
.find input{width:100%;box-sizing:border-box;padding:12px 16px;border-radius:999px;border:1px solid rgba(255,210,122,.35);background:rgba(255,255,255,.06);color:inherit;font:16px system-ui,sans-serif;outline:0}
.find input:focus{border-color:#ffd27a;background:rgba(255,255,255,.1)}
.chips{display:flex;gap:6px;overflow-x:auto;padding:9px 0 2px;scrollbar-width:none}.chips::-webkit-scrollbar{display:none}
.chips button{flex:none;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:inherit;border-radius:999px;padding:6px 12px;font:600 13px system-ui,sans-serif;cursor:pointer;white-space:nowrap}
.chips button.on{background:#ffd27a;color:#241a00;border-color:#ffd27a}.chips button[data-lane=tonight]{border-color:rgba(150,200,255,.5)}
.found{margin:4px 0 0;font-size:13px;color:#a9b1d6;min-height:1em}.found:empty{display:none}
section[data-n]{scroll-margin-top:140px}a.w:not(.vis) *{animation-play-state:paused!important}section.hide,a.w.hide{display:none!important}
a.w{position:relative}a.w .tn{position:absolute;top:6px;left:50%;transform:translateX(-50%);z-index:3;white-space:nowrap;font:800 10.5px system-ui,sans-serif;letter-spacing:.03em;color:#0b1028;background:#9fd0ff;padding:3px 8px;border-radius:999px;box-shadow:0 0 12px rgba(159,208,255,.6)}
a.w .tn.soon{background:#ffd27a;box-shadow:none}
</style>
<script>
(() => {
const F = document.documentElement.lang === 'fr', T = (en, fr) => F ? fr : en;
const q = document.getElementById('q'), found = document.getElementById('found'), chips = [...document.querySelectorAll('.chips button')], secs = [...document.querySelectorAll('section[data-n]')];
const tiles = [...document.querySelectorAll('a.w')], norm = t => t.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '');
tiles.forEach(a => a.dataset.t = norm(a.textContent + ' ' + (a.closest('section').querySelector('h2')?.textContent || '')));
let lane = 'all';
function apply() {
  const words = norm(q.value.trim()).split(/\\s+/).filter(Boolean); let n = 0;
  secs.forEach(s => { let k = 0;
    s.querySelectorAll('a.w').forEach(a => { const ok = (lane === 'all' || lane === s.dataset.n || (lane === 'tonight' && a.querySelector('.tn'))) && words.every(w => a.dataset.t.includes(w));
      a.classList.toggle('hide', !ok); if (ok) k++; });
    s.classList.toggle('hide', !k); n += k; s.querySelector('.lane')?.dispatchEvent(new Event('scroll')); });
  found.textContent = words.length || lane !== 'all' ? (n ? T(`${n} found`, `${n} trouvé${n > 1 ? 's' : ''}`) : T('Nothing found: try another word', 'Rien trouvé : essayez un autre mot')) : '';
}
q.addEventListener('input', apply);
chips.forEach(b => b.onclick = () => { lane = b.dataset.lane; chips.forEach(c => c.classList.toggle('on', c === b)); apply();
  const first = secs.find(s => !s.classList.contains('hide')); if (first && lane !== 'all') first.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
// what is in the sky tonight: the Moon, the planets you can see, and meteor showers (same maths as the Tonight's sky page)
const D2R = Math.PI / 180, R2D = 180 / Math.PI, DAY = 864e5, J2000 = Date.UTC(2000, 0, 1, 12), norm360 = x => ((x % 360) + 360) % 360, sgn = x => ((x % 360) + 540) % 360 - 180, dOf = t => (t - J2000) / DAY;
{ const norm = norm360;
// ---- same orbit maths as the 3D app (JPL approximate elements; Schlyter Sun & Moon) ----
const EL = { Mercury: [0.38709927, 0.20563593, 252.25032350, 149472.67411175, 77.45779628, 0.16047689], Venus: [0.72333566, 0.00677672, 181.97909950, 58517.81538729, 131.60246718, 0.00268329],
  Earth: [1.00000261, 0.01671123, 100.46457166, 35999.37244981, 102.93768193, 0.32327364], Mars: [1.52371034, 0.09339410, -4.55343205, 19140.30268499, -23.94362959, 0.44441088],
  Jupiter: [5.20288700, 0.04838624, 34.39644051, 3034.74612775, 14.72847983, 0.21252668], Saturn: [9.53667594, 0.05386179, 49.95424423, 1222.49362201, 92.59887831, -0.41897216] };
const kep = (M, e) => { let E = M; for (let i = 0; i < 30; i++) { const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); E -= d; if (Math.abs(d) < 1e-10) break; } return E; };
function helio(p, d) { const [a, e, L0, Lr, w0, wr] = EL[p], T = d / 36525, L = L0 + Lr * T, w = w0 + wr * T, E = kep(norm(L - w) * D2R, e);
  const nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2)), r = a * (1 - e * Math.cos(E)), lon = nu + w * D2R; return [r * Math.cos(lon), r * Math.sin(lon)]; }
function sunLon(d0) { const d = d0 + 1.5, w = 282.9404 + 4.70935e-5 * d, e = 0.016709 - 1.151e-9 * d, M = norm(356.0470 + 0.9856002585 * d) * D2R, E = kep(M, e);
  return norm(Math.atan2(Math.sqrt(1 - e * e) * Math.sin(E), Math.cos(E) - e) * R2D + w); }
function moonLon(d0) { const d = d0 + 1.5, N = norm(125.1228 - 0.0529538083 * d) * D2R, i = 5.1454 * D2R, w = norm(318.0634 + 0.1643573223 * d) * D2R, e = 0.0549, Mdeg = norm(115.3654 + 13.0649929509 * d), M = Mdeg * D2R, E = kep(M, e);
  const xv = Math.cos(E) - e, yv = Math.sqrt(1 - e * e) * Math.sin(E), v = Math.atan2(yv, xv), r = Math.hypot(xv, yv);
  let lon = Math.atan2(r * (Math.sin(N) * Math.cos(v + w) + Math.cos(N) * Math.sin(v + w) * Math.cos(i)), r * (Math.cos(N) * Math.cos(v + w) - Math.sin(N) * Math.sin(v + w) * Math.cos(i))) * R2D;
  const Ms = norm(356.0470 + 0.9856002585 * d), ws = 282.9404 + 4.70935e-5 * d, Lm = Mdeg + w * R2D + N * R2D, Dd = (Lm - Ms - ws) * D2R;
  lon += -1.274 * Math.sin(M - 2 * Dd) + 0.658 * Math.sin(2 * Dd) - 0.186 * Math.sin(Ms * D2R); return norm(lon); }
const elong = (p, t) => { const d = dOf(t), [x, y] = helio(p, d), [ex, ey] = helio('Earth', d); return sgn(Math.atan2(y - ey, x - ex) * R2D - sunLon(d)); };
const moonAng = t => norm(moonLon(dOf(t)) - sunLon(dOf(t)));   // 0 new, 180 full


  const now = Date.now(), tile = slug => tiles.find(a => (a.getAttribute('href') || '').replace(/^.*\\//, '') === slug + '.html');
  const badge = (slug, txt, soon) => { const a = tile(slug); if (!a || a.querySelector('.tn')) return; const i = document.createElement('i'); i.className = 'tn' + (soon ? ' soon' : ''); i.textContent = txt; a.prepend(i); };
  const a = moonAng(now), lit = Math.round((1 - Math.cos(a * D2R)) / 2 * 100);
  if (lit > 3) badge('moon', T(`🌙 Tonight · ${lit}% lit`, `🌙 Ce soir · ${lit} %`));
  for (const [p, s] of [['Mercury', 'mercury'], ['Venus', 'venus'], ['Mars', 'mars'], ['Jupiter', 'jupiter'], ['Saturn', 'saturn']])
    { const e = elong(p, now), inner = p === 'Mercury' || p === 'Venus'; if (Math.abs(e) < (p === 'Mercury' ? 17 : 14)) continue;
      if (e < 0 && (inner || -e < 90)) badge(s, T('🌅 Before dawn', '🌅 Avant l’aube')); else badge(s, T('🌙 Visible tonight', '🌙 Visible ce soir')); }
  const y = new Date().getFullYear();
  for (const [m, d, s] of [[0, 3, 'quadrantids'], [3, 22, 'lyrids'], [4, 5, 'eta-aquariids'], [7, 12, 'perseids'], [9, 8, 'draconids'], [9, 21, 'orionids'], [10, 17, 'leonids'], [11, 13, 'geminids'], [11, 22, 'ursids']])
    for (const yy of [y, y + 1]) { const dd = Math.round((new Date(yy, m, d) - new Date(new Date().toDateString())) / DAY);
      if (dd >= -2 && dd <= 0) badge(s, T('🌠 Tonight', '🌠 Ce soir')); else if (dd > 0 && dd <= 10) badge(s, T(`🌠 In ${dd} day${dd > 1 ? 's' : ''}`, `🌠 Dans ${dd} jour${dd > 1 ? 's' : ''}`), true); }
}
if (document.querySelector('.tn')) document.querySelector('.chips [data-lane=tonight]').hidden = false;
// only tiles on screen spin (213 spinning globes at once were too much for some browsers)
if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('vis', e.isIntersecting)), { rootMargin: '100px' }); tiles.forEach(a => io.observe(a)); }
else tiles.forEach(a => a.classList.add('vis'));
const p0 = new URLSearchParams(location.search).get('q'); if (p0) { q.value = p0; apply(); }
})();
</script>'''

for F in (False, True):
    out = DOCS / 'planets' / ('fr' if F else '') / 'index.html'
    out.write_text(page(F))
print('planet index pages: ' + str(sum(len(l[3]) for l in LANES)) + ' tiles in ' + str(len(LANES)) + ' lanes')
