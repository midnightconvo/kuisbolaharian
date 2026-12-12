/* =====================================================================
   js/cadangan.js — soal cadangan (urutan muat: 1)
   ---------------------------------------------------------------------
   Isi    : 30 soal tebak tepat (EX), 9 soal statistik (ST), dan daftar nama
            pengecoh untuk saran ketik (EXTRA). Hanya dipakai kalau
            bank-soal.json gagal dimuat.

   KONEKTOR — dipakai oleh file lain:
     • aturan.js    → EX, ST (diubah menjadi SAMPLE)
     • permainan.js → EXTRA (updateNames: saran nama di kolom jawaban)
   ===================================================================== */

const EX = [
  [
    "Siapa pemain bernomor punggung 7 di Real Madrid pada musim 2017/2018?",
    "Cristiano Ronaldo",
    ["ronaldo", "cr7", "cristiano"],
  ],
  ["Negara mana yang menjuarai Piala Dunia 2022 di Qatar?", "Argentina", []],
  ["Negara mana yang menjuarai Euro 2024 di Jerman?", "Spanyol", ["spain", "espana"]],
  ["Negara mana yang menjadi tuan rumah sekaligus juara Piala Dunia pertama tahun 1930?", "Uruguay", []],
  [
    'Siapa pemain yang mencetak gol "Tangan Tuhan" ke gawang Inggris di Piala Dunia 1986?',
    "Diego Maradona",
    ["maradona"],
  ],
  [
    "Siapa pelatih Manchester United dari 1986 hingga 2013?",
    "Sir Alex Ferguson",
    ["alex ferguson", "ferguson", "sir alex"],
  ],
  [
    "Klub mana yang secara mengejutkan menjuarai Liga Inggris musim 2015/2016?",
    "Leicester City",
    ["leicester"],
  ],
  [
    "Siapa pemain Prancis yang menanduk Marco Materazzi di final Piala Dunia 2006?",
    "Zinedine Zidane",
    ["zidane", "zizou"],
  ],
  ["Siapa pencetak satu-satunya gol di final Piala Dunia 2010?", "Andrés Iniesta", ["iniesta"]],
  [
    "Siapa pencetak gol kemenangan Jerman di final Piala Dunia 2014?",
    "Mario Götze",
    ["gotze", "goetze", "mario goetze"],
  ],
  ["Klub mana yang tak terkalahkan sepanjang musim Liga Inggris 2003/2004?", "Arsenal", []],
  ["Klub Italia mana yang dijuluki Si Nyonya Tua (La Vecchia Signora)?", "Juventus", ["juve"]],
  [
    "Siapa pelatih yang membawa Liverpool juara Liga Champions 2019?",
    "Jürgen Klopp",
    ["klopp", "jurgen klopp"],
  ],
  ["Siapa peraih Ballon d'Or 2018 yang memutus dominasi Messi dan Ronaldo?", "Luka Modrić", ["modric"]],
  ["Klub mana yang menjuarai Liga Champions 2005 setelah tertinggal 0-3 dari AC Milan?", "Liverpool", []],
  ["Apa julukan Tim Nasional sepak bola Indonesia?", "Garuda", ["timnas garuda", "skuad garuda"]],
  [
    "Stadion di Jakarta yang dibangun untuk Asian Games 1962 dan menjadi markas Timnas Indonesia?",
    "Gelora Bung Karno",
    ["gbk", "sugbk", "stadion gelora bung karno", "stadion utama gelora bung karno"],
  ],
  [
    "Dengan nama apa Indonesia tampil sebagai tim Asia pertama di Piala Dunia 1938?",
    "Hindia Belanda",
    ["dutch east indies"],
  ],
  ["Siapa pemain yang mencetak hat-trick di final Piala Dunia 2022?", "Kylian Mbappé", ["mbappe"]],
  ["Siapa kapten Italia saat menjuarai Piala Dunia 2006?", "Fabio Cannavaro", ["cannavaro"]],
  [
    "Klub Inggris mana yang dijuluki The Red Devils?",
    "Manchester United",
    ["man united", "man utd", "mu", "manchester utd"],
  ],
  [
    "Siapa pemain pertama yang mencetak gol di lima edisi Piala Dunia berbeda?",
    "Cristiano Ronaldo",
    ["ronaldo", "cr7", "cristiano"],
  ],
  ["Klub Belanda mana yang terkenal dengan akademi De Toekomst?", "Ajax", ["ajax amsterdam", "afc ajax"]],
  ["Klub mana yang menjuarai Liga Champions 2012 lewat adu penalti di Munich?", "Chelsea", []],
  [
    "Siapa pelatih asal Korea Selatan yang menangani Timnas Indonesia pada 2020–2025?",
    "Shin Tae-yong",
    ["shin tae yong", "sty"],
  ],
  ["Negara mana yang menjuarai edisi pertama Piala AFF (Tiger Cup) tahun 1996?", "Thailand", []],
  [
    "Siapa pencetak gol tercepat dalam sejarah Piala Dunia, sekitar 11 detik pada 2002?",
    "Hakan Şükür",
    ["hakan sukur", "sukur"],
  ],
  ["Siapa pemain yang mewarisi nomor 10 Barcelona setelah Messi pergi pada 2021?", "Ansu Fati", ["fati"]],
  [
    "Siapa satu-satunya pemain yang memenangi tiga Piala Dunia?",
    "Pelé",
    ["pele", "edson arantes do nascimento"],
  ],
  ["Klub mana yang menjadi lawan Barcelona dalam laga El Clásico?", "Real Madrid", ["madrid"]],
];
const ST = [
  {
    q: "Siapa pencetak gol terbanyak sepanjang masa Real Madrid (semua kompetisi)?",
    u: "gol",
    l: [
      ["Cristiano Ronaldo", ["ronaldo", "cr7", "cristiano"], 450],
      ["Karim Benzema", ["benzema"], 354],
      ["Raúl", ["raul", "raul gonzalez"], 323],
      ["Alfredo Di Stéfano", ["di stefano", "distefano"], 308],
      ["Santillana", ["carlos santillana"], 290],
    ],
  },
  {
    q: "Siapa pemain dengan penampilan terbanyak untuk Real Madrid?",
    u: "laga",
    l: [
      ["Raúl", ["raul", "raul gonzalez"], 741],
      ["Iker Casillas", ["casillas"], 725],
      ["Manolo Sanchís", ["sanchis", "manuel sanchis"], 710],
      ["Sergio Ramos", ["ramos"], 671],
      ["Karim Benzema", ["benzema"], 648],
    ],
  },
  {
    q: "Siapa pemain dengan penampilan terbanyak untuk Barcelona?",
    u: "laga",
    l: [
      ["Lionel Messi", ["messi", "leo messi"], 778],
      ["Xavi", ["xavi hernandez"], 767],
      ["Sergio Busquets", ["busquets"], 722],
      ["Andrés Iniesta", ["iniesta"], 674],
      ["Gerard Piqué", ["pique"], 616],
    ],
  },
  {
    q: "Siapa pencetak gol terbanyak sepanjang masa Arsenal?",
    u: "gol",
    l: [
      ["Thierry Henry", ["henry"], 228],
      ["Ian Wright", ["wright"], 185],
      ["Cliff Bastin", ["bastin"], 178],
      ["John Radford", ["radford"], 149],
      ["Jimmy Brain", ["brain"], 139],
    ],
  },
  {
    q: "Siapa pencetak gol terbanyak sepanjang masa Chelsea?",
    u: "gol",
    l: [
      ["Frank Lampard", ["lampard"], 211],
      ["Bobby Tambling", ["tambling"], 202],
      ["Kerry Dixon", ["dixon"], 193],
      ["Didier Drogba", ["drogba"], 164],
      ["Peter Osgood", ["osgood"], 150],
    ],
  },
  {
    q: "Siapa pencetak gol terbanyak sepanjang masa Tottenham Hotspur?",
    u: "gol",
    l: [
      ["Harry Kane", ["kane"], 280],
      ["Jimmy Greaves", ["greaves"], 266],
      ["Bobby Smith", ["smith"], 208],
      ["Martin Chivers", ["chivers"], 174],
      ["Son Heung-min", ["son", "son heung min", "sonny"], 173],
    ],
  },
  {
    q: "Siapa pencetak gol terbanyak sepanjang masa Paris Saint-Germain?",
    u: "gol",
    l: [
      ["Kylian Mbappé", ["mbappe"], 256],
      ["Edinson Cavani", ["cavani"], 200],
      ["Zlatan Ibrahimović", ["ibrahimovic", "zlatan"], 156],
      ["Neymar", ["neymar jr"], 118],
      ["Pauleta", [], 109],
    ],
  },
  {
    q: "Siapa pencetak gol terbanyak sepanjang masa Bundesliga?",
    u: "gol",
    l: [
      ["Gerd Müller", ["muller", "mueller", "gerd mueller"], 365],
      ["Robert Lewandowski", ["lewandowski", "lewy"], 312],
      ["Klaus Fischer", ["fischer"], 268],
      ["Jupp Heynckes", ["heynckes"], 220],
      ["Manfred Burgsmüller", ["burgsmuller", "burgsmueller"], 213],
    ],
  },
  {
    q: "Klub mana yang paling banyak menjuarai La Liga (sampai musim 2024/25)?",
    u: "gelar",
    l: [
      ["Real Madrid", ["madrid"], 36],
      ["Barcelona", ["barca", "fc barcelona"], 28],
      ["Atlético Madrid", ["atletico", "atleti", "atletico de madrid"], 11],
      ["Athletic Bilbao", ["athletic club", "bilbao"], 8],
      ["Valencia", [], 6],
    ],
  },
];
const EXTRA = [
  "Lionel Messi",
  "Neymar",
  "Luis Suárez",
  "Kaká",
  "Ronaldinho",
  "Gareth Bale",
  "Wayne Rooney",
  "Steven Gerrard",
  "Paolo Maldini",
  "Francesco Totti",
  "Erling Haaland",
  "Mohamed Salah",
  "Kevin De Bruyne",
  "Thomas Müller",
  "Manuel Neuer",
  "Gianluigi Buffon",
  "Andrea Pirlo",
  "Jude Bellingham",
  "Vinícius Júnior",
  "Lamine Yamal",
  "Pep Guardiola",
  "José Mourinho",
  "Carlo Ancelotti",
  "Arsène Wenger",
  "Bambang Pamungkas",
  "Marselino Ferdinan",
  "Brasil",
  "Jerman",
  "Italia",
  "Prancis",
  "Belanda",
  "Portugal",
  "Inggris",
  "Jepang",
  "Korea Selatan",
  "Vietnam",
  "Malaysia",
  "Manchester City",
  "Bayern München",
  "AC Milan",
  "Inter Milan",
  "Borussia Dortmund",
  "Persib Bandung",
  "Persija Jakarta",
  "Tottenham Hotspur",
  "Paris Saint-Germain",
];
