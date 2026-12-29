// The ideas that make the table make sense: families, big questions, and the patterns behind each colouring.

export const FAMILIES = {
  alkali: {
    name: 'Alkali metals', one: 'Alkali metal', where: 'Column 1, below hydrogen',
    share: 'Soft, silvery and violently reactive. They fizz or explode in water, so they are stored under oil and never found pure in nature.',
    why: 'Each has a single outer electron that it gives away very easily. The further down, the looser that electron is held, so the reactions get fiercer.',
  },
  alkaline: {
    name: 'Alkaline earth metals', one: 'Alkaline earth metal', where: 'Column 2',
    share: 'Light, fairly reactive metals that build hard things: bones, shells, chalk, cement. Several give fireworks their colours.',
    why: 'Two outer electrons, both given away, so they always form 2+ ions.',
  },
  transition: {
    name: 'Transition metals', one: 'Transition metal', where: 'Columns 3 to 12, the middle block',
    share: 'The familiar strong, dense metals: iron, copper, gold. Many have coloured compounds, several possible charges, and speed up reactions.',
    why: 'They are filling an inner “d” shell. Those electrons can join in bonding in varying numbers, which gives the variety.',
  },
  post: {
    name: 'Post-transition metals', one: 'Post-transition metal', where: 'Right of the middle block, below the staircase',
    share: 'Softer metals with low melting points, good for solder, cans and alloys.',
    why: 'Their inner shells are full, so fewer electrons are left to bind the metal together strongly.',
  },
  metalloid: {
    name: 'Metalloids', one: 'Metalloid', where: 'The staircase between metals and nonmetals',
    share: 'Shiny but brittle in-betweens. Several are semiconductors, the basis of electronics.',
    why: 'They hold their electrons neither loosely nor tightly, so they conduct only a little, and we can tune how much.',
  },
  nonmetal: {
    name: 'Reactive nonmetals', one: 'Reactive nonmetal', where: 'Upper right, plus hydrogen',
    share: 'The chemistry of life: carbon, hydrogen, oxygen, nitrogen, phosphorus and sulfur make up almost all of your body.',
    why: 'They need a few more electrons to fill their shell, so they share them with each other and build molecules.',
  },
  halogen: {
    name: 'Halogens', one: 'Halogen', where: 'Column 17, second from the right',
    share: 'Coloured, poisonous and very reactive nonmetals that form salts with metals. Many disinfect.',
    why: 'Each is one electron short of a full shell and grabs one wherever it can. The smallest, fluorine, pulls hardest.',
  },
  noble: {
    name: 'Noble gases', one: 'Noble gas', where: 'Column 18, the right edge',
    share: 'Colourless gases that barely react and glow in lamps. Used where nothing must happen: welding, bulbs, storage.',
    why: 'Their outer shell is already full, so they have no reason to give, take or share electrons.',
  },
  lanthanide: {
    name: 'Lanthanides', one: 'Lanthanide', where: 'The upper detached row, 57 to 71',
    share: 'The rare earths: soft silvery metals that behave almost identically. Prized for magnets, lasers and glowing colours.',
    why: 'They differ only in a deep inner “f” shell, while the outer electrons that do the chemistry stay the same.',
  },
  actinide: {
    name: 'Actinides', one: 'Actinide', where: 'The lower detached row, 89 to 103',
    share: 'Heavy, radioactive metals. Uranium and thorium are mined; nearly everything after uranium is made by people.',
    why: 'Their nuclei hold so many protons that repulsion slowly wins and the nucleus breaks apart.',
  },
};

// need: how many of the points must be mentioned. show: what lights up on the table afterwards.
export const IDEAS = [
  { id: 'order', q: 'What are the elements in the table put in order of?', need: 1, points: [['The number of protons, called the atomic number', 'proton|atomic number|nuclear charge']], a: 'Each step to the right adds one proton to the nucleus. That number is the element’s identity: change it and you have a different element.', show: 'H He Li Be B C N O F Ne' },
  { id: 'column', q: 'Why do elements in the same column behave alike?', need: 1, points: [['They have the same number of outer electrons', 'outer|valence|same number of electron|same electron|electron']], a: 'Chemistry is done by the outer electrons. Lithium, sodium and potassium all have one, so they all react in the same way.', show: 'Li Na K Rb Cs Fr' },
  { id: 'row', q: 'What changes in the atom when a new row of the table begins?', need: 1, points: [['A new electron shell begins', 'shell|level|layer|orbit|energy']], a: 'The row number tells you how many shells the atom has. Sodium starts row 3 because its 11th electron has to open a third shell.', show: 'Na Mg Al Si P S Cl Ar' },
  { id: 'noble', q: 'Why do the noble gases hardly ever react?', need: 1, points: [['Their outer shell is already full', 'full|complet|octet|filled|eight']], a: 'Atoms react to reach a full outer shell. The noble gases already have one, so there is nothing to gain.', show: 'He Ne Ar Kr Xe Rn' },
  { id: 'alkali', q: 'Why are the alkali metals so violently reactive?', need: 1, points: [['They have a single outer electron that is easily lost', 'one|single|1 |lose|loses|give|donat|lost']], a: 'Losing one electron leaves them with a full shell, so they push it onto almost anything, including water.', show: 'Li Na K Rb Cs Fr' },
  { id: 'halogen', q: 'Why are the halogens so eager to react?', need: 1, points: [['They are one electron short of a full shell', 'one|single|1 |short|need|gain|missing|seven|7|take|full']], a: 'With seven outer electrons, they need just one more. That makes them the natural partners of the alkali metals, which have one to spare.', show: 'F Cl Br I At' },
  { id: 'salt', q: 'What happens between a sodium atom and a chlorine atom when they make salt?', need: 1, points: [['Sodium gives its electron to chlorine, and the charged ions attract', 'give|gives|transfer|donat|lose|loses|gain|take|ion|attract|opposite|steal']], a: 'Both end up with full shells. Na⁺ and Cl⁻ then stick together because opposite charges attract. That is an ionic bond.', show: 'Na Cl' },
  { id: 'down1', q: 'Why does potassium react more fiercely than sodium, and caesium more fiercely still?', need: 1, points: [['The outer electron is further from the nucleus and held more weakly', 'far|further|distance|away|shield|weak|shell|loose|bigger|larger|easier']], a: 'Each step down adds a shell. The outer electron sits further out, shielded by the ones inside, and leaves more easily.', show: 'Li Na K Rb Cs' },
  { id: 'down17', q: 'Going down the halogens, do they get more or less reactive, and why?', need: 1, points: [['Less reactive', 'less|decreas|weaker'], ['The incoming electron would sit further from the nucleus', 'far|further|distance|away|shield|shell|bigger|larger']], a: 'It is the reverse of the alkali metals. Halogens have to pull an electron in, and a small atom like fluorine pulls much harder than a big one like iodine.', show: 'F Cl Br I' },
  { id: 'sizeacross', q: 'Do atoms get bigger or smaller from left to right along a row, and why?', need: 2, points: [['Smaller', 'small|shrink|decreas'], ['More protons pull the same shell in tighter', 'proton|nucle|charge|pull|attract']], a: 'The shell stays the same while the nucleus gets stronger, so the whole atom is drawn inwards.', show: 'Na Mg Al Si P S Cl Ar' },
  { id: 'sizedown', q: 'Do atoms get bigger or smaller going down a column, and why?', need: 2, points: [['Bigger', 'big|larg|grow|increas'], ['Each row adds a shell', 'shell|layer|level|orbit']], a: 'More shells mean a wider atom. The largest atoms are therefore at the bottom left, the smallest at the top right.', show: 'Li Na K Rb Cs' },
  { id: 'en', q: 'In which corner of the table do you find the elements that pull hardest on electrons, and which element is the champion?', need: 1, points: [['The top right, leaving out the noble gases', 'top right|upper right|right'], ['Fluorine', 'fluor']], a: 'This pull is called electronegativity. It rises to the right (more protons) and upwards (fewer shells), and peaks at fluorine.', show: 'N O F Cl' },
  { id: 'metal', q: 'Why do metals conduct electricity and bend instead of shattering?', need: 1, points: [['Their outer electrons move freely between the atoms', 'free|sea|deloc|mobile|loose|move|shar|flow']], a: 'Metal atoms pool their outer electrons into a shared “sea”. It carries current, and it keeps holding the atoms together while they slide past each other.', show: 'Cu Ag Au Al Fe' },
  { id: 'stairs', q: 'What lies along the staircase between metals and nonmetals, and why does modern technology depend on it?', need: 1, points: [['Metalloids', 'metalloid|semimetal|semi metal'], ['Semiconductors, used for chips', 'semicond|chip|electronic|transistor|silicon|comput']], a: 'Silicon and germanium conduct only a little. Adding traces of a neighbour, such as boron or phosphorus, switches that on in a controlled way, which is how a transistor works.', show: 'B Si Ge As Sb Te' },
  { id: 'dblock', q: 'Which electrons give transition metals their coloured compounds and many possible charges?', need: 1, points: [['The electrons in the inner d shell', 'd electron|d orbital|d shell|d block|d sub|inner|d.|3d']], a: 'The d electrons lie close in energy to the outer ones, so a variable number can take part. Light can also shift them between levels, which produces the colours.', show: 'Ti V Cr Mn Fe Co Ni Cu' },
  { id: 'fblock', q: 'Why are the lanthanides so hard to tell apart chemically?', need: 1, points: [['They differ only in a deep inner f shell, and their outer electrons are the same', 'inner|f electron|f orbital|f shell|4f|same outer|outer|deep']], a: 'Each new electron goes into the hidden 4f shell. From the outside the atoms look nearly identical, which is why it took a century to separate them all.', show: 'La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu' },
  { id: 'below', q: 'Why are two rows drawn separately below the table?', need: 1, points: [['To save space: in place, the table would be 32 columns wide', 'space|fit|wide|width|room|page|long']], a: 'They really belong in rows 6 and 7, between columns 2 and 4. It is only a matter of layout.', show: 'La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr' },
  { id: 'blocks', q: 'Why is the table built from blocks 2, 6, 10 and 14 columns wide?', need: 1, points: [['That is how many electrons each kind of subshell (s, p, d, f) can hold', 'electron|orbital|subshell|hold|s p|spdf|capacity']], a: 'The s subshell holds 2 electrons, p holds 6, d holds 10 and f holds 14. The shape of the table is a picture of how electrons fill the atom.', show: 'Na Mg Sc Ti V Cr Mn Fe Co Ni Cu Zn B C N O F Ne' },
  { id: 'hydrogen', q: 'Hydrogen sits above the alkali metals but is not one of them. Why is it placed there?', need: 1, points: [['It also has one outer electron', 'one|single|1 |electron']], a: 'It has one electron like they do, but it is a nonmetal gas that usually shares that electron. It is best seen as a family of its own.', show: 'H Li Na K' },
  { id: 'isotope', q: 'Two atoms are the same element but have different masses. What is different about them?', need: 1, points: [['The number of neutrons: they are isotopes', 'neutron|isotop']], a: 'The protons fix the element, while the neutrons can vary. Carbon-12 and carbon-14 behave the same chemically, but carbon-14 is radioactive.', show: 'C' },
  { id: 'mass', q: 'Why is chlorine’s atomic mass 35.45 and not a whole number?', need: 1, points: [['It is the average of a natural mix of isotopes', 'isotop|averag|mix|mean']], a: 'About three quarters of chlorine atoms weigh 35 and one quarter weigh 37. The table lists the average.', show: 'Cl' },
  { id: 'gaps', q: 'How could Mendeleev describe elements that nobody had discovered yet?', need: 1, points: [['The repeating pattern left gaps, and the neighbours told him what belonged there', 'gap|pattern|space|neighbour|neighbor|repeat|column|period|missing|hole']], a: 'He put similar elements in columns and trusted the pattern over the data. Gallium, scandium and germanium then turned up and matched his predictions.', show: 'Sc Ga Ge Tc' },
  { id: 'heavy', q: 'Why is every element heavier than lead radioactive?', need: 1, points: [['So many protons repel each other that the nucleus cannot hold together', 'proton|repel|repuls|big|large|unstable|too many|too heavy|strong force|neutron']], a: 'The strong force that binds the nucleus only works between close neighbours, while the protons’ repulsion reaches right across it. Past lead, repulsion wins in the end.', show: 'Bi Po At Rn Fr Ra Ac Th Pa U' },
  { id: 'allotrope', q: 'Diamond and graphite are both pure carbon. Why are they so different?', need: 1, points: [['Their atoms are arranged and bonded differently', 'arrang|structur|bond|allotrop|layer|lattice|shape|crystal']], a: 'In diamond every atom is locked to four others in all directions. In graphite the atoms form flat sheets that slide over each other. Such forms are called allotropes.', show: 'C' },
  { id: 'stars', q: 'Where were the atoms heavier than helium, such as the iron in your blood, made?', need: 1, points: [['Inside stars, and when stars explode or collide', 'star|supernova|fusion|sun|explo']], a: 'Stars fuse light elements into heavier ones, up to iron. Most of the heaviest, such as gold, come from violent events like colliding neutron stars.', show: 'C O Fe Au U' },
  { id: 'superheavy', q: 'How are elements 104 to 118 made?', need: 1, points: [['By smashing lighter nuclei together in an accelerator', 'smash|collid|accelerat|fus|fire|beam|shoot|bombard|crash']], a: 'For example, calcium nuclei are fired at californium to make oganesson. Very rarely two fuse, and the new atom usually lasts a fraction of a second.', show: 'Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og' },
  { id: 'twins', q: 'Hafnium is a whole row below zirconium, yet the two are almost the same size. What sits between them that explains it?', need: 1, points: [['The lanthanides: 14 extra protons pull the atom in', 'lanthan|rare earth|4f|f block|contract|proton|f electron']], a: 'The f electrons added along the lanthanides shield poorly, so the atoms shrink step by step. This “lanthanide contraction” cancels out the extra shell.', show: 'Zr Hf Nb Ta La Lu' },
  { id: 'gold', q: 'Why is gold yellow when most metals are silvery?', need: 1, points: [['Its inner electrons move so fast that relativity shifts its colours', 'relativ|fast|speed|light|blue|absorb|einstein']], a: 'With 79 protons, gold’s inner electrons reach over half the speed of light. That shifts its energy levels so that it absorbs blue light and looks yellow.', show: 'Cu Ag Au Hg' },
];

// Colourings for the Explore view.
export const LENSES = {
  family: { name: 'Families', text: 'Elements with the same outer electrons line up in columns. Click a family to see what its members share, and why.' },
  mastery: { name: 'My progress', text: 'Your average across all skills. Each element fills in as you learn it.' },
  block: { name: 'Blocks (s, p, d, f)', text: 'The kind of subshell being filled. The s block is 2 columns wide, p is 6, d is 10 and f is 14, because that is how many electrons each can hold.' },
  state: { name: 'Solid, liquid or gas', text: 'At room temperature almost everything is solid. Only mercury and bromine are liquid, and the gases gather at the upper right, plus hydrogen.' },
  en: { name: 'Electronegativity', unit: '', text: 'How hard an atom pulls on shared electrons. It rises to the right and upwards, and peaks at fluorine.' },
  r: { name: 'Atomic radius', unit: ' pm', text: 'Atoms shrink along each row as more protons pull on the same shell, and jump in size when a new row opens a new shell.' },
  mp: { name: 'Melting point', unit: ' °C', text: 'Highest in the middle of the transition metals, where the most electrons take part in bonding. Carbon and tungsten lead.' },
  den: { name: 'Density', unit: ' g/cm³', text: 'Heavy atoms packed tightly: it peaks at osmium and iridium. Gases are close to zero.' },
  year: { name: 'Year discovered', unit: '', text: 'Metals found pure in nature came first. Electricity freed the reactive ones around 1807, and accelerators added the bottom row.' },
};
