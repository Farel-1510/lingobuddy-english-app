export const UNITS = [
  {
    id: 'unit-1',
    number: 1,
    title: 'Salam & Perkenalan',
    subtitle: 'Menyapa orang dan memperkenalkan diri dengan ramah',
    color: '#58CC02',
    shadow: '#46A302',
    guide: {
      summary: 'Di Unit 1 kamu belajar menyapa sesuai waktu, menanyakan kabar, memperkenalkan nama & asal, serta berpamitan dengan sopan.',
      patterns: [
        { en: 'Good morning / afternoon / evening', id: 'Selamat pagi / siang-sore / malam' },
        { en: 'My name is ... / I am from ...', id: 'Nama saya ... / Saya berasal dari ...' },
        { en: 'Nice to meet you!', id: 'Senang bertemu denganmu!' }
      ],
      tips: 'Bunyi "th" pada "thank" dan "the" diucapkan dengan ujung lidah menyentuh gigi atas secara lembut.'
    },
    lessons: [
      {
        id: 'u1-l1',
        title: 'Sapaan Dasar',
        xp: 20,
        exercises: [
          {
            type: 'listen_speak',
            prompt: 'Dengarkan lalu baca kalimat ini dengan lantang:',
            speaker: 'Emma',
            avatar: '👩🏻',
            english: 'Hello, good morning! How are you today?',
            indonesian: 'Halo, selamat pagi! Apa kabar hari ini?',
            phonetic: 'he-lou, gud mor-ning! hau ar yu tu-dei?',
            tip: 'Tekankan nada naik sedikit di akhir kalimat tanya "today?".'
          },
          {
            type: 'dialogue_choice',
            prompt: 'Pilih balasan yang paling tepat:',
            speaker: 'Emma',
            avatar: '👩🏻',
            english: 'Good morning! How are you today?',
            indonesian: 'Selamat pagi! Apa kabarmu hari ini?',
            options: [
              { text: "I'm doing great, thank you!", meaning: 'Saya baik-baik saja, terima kasih!', correct: true },
              { text: 'My name is apple.', meaning: 'Nama saya apel.', correct: false },
              { text: 'See you yesterday.', meaning: 'Sampai jumpa kemarin.', correct: false }
            ]
          },
          {
            type: 'listen_arrange',
            prompt: 'Dengarkan audio dan susun kata menjadi kalimat yang benar:',
            english: 'Nice to meet you',
            indonesian: 'Senang bertemu denganmu',
            distractors: ['name', 'morning']
          },
          {
            type: 'listen_speak',
            prompt: 'Sekarang giliranmu membalas sapaan:',
            speaker: 'Leo',
            avatar: '👨🏽',
            english: "I'm fine, thank you. And how about you?",
            indonesian: 'Saya baik, terima kasih. Kalau kamu bagaimana?',
            phonetic: 'aim fain, theng-kyu. end hau a-baut yu?',
            tip: 'Kata "thank" diucapkan dengan ujung lidah menyentuh gigi atas (th).'
          }
        ]
      },
      {
        id: 'u1-l2',
        title: 'Memperkenalkan Diri',
        xp: 25,
        exercises: [
          {
            type: 'listen_speak',
            prompt: 'Dengarkan dan latih cara memperkenalkan nama dan asal:',
            speaker: 'Nadia',
            avatar: '👩🏽‍💻',
            english: 'Hi, my name is Nadia. I am from Indonesia.',
            indonesian: 'Hai, nama saya Nadia. Saya berasal dari Indonesia.',
            phonetic: 'hai, mai neim is Na-di-a. ai em from In-do-ni-sya.',
            tip: '"Name" dibaca "neim", bukan "nam".'
          },
          {
            type: 'dialogue_choice',
            prompt: 'Teman barumu bertanya:',
            speaker: 'Leo',
            avatar: '👨🏽',
            english: 'Where do you live right now?',
            indonesian: 'Di mana kamu tinggal sekarang?',
            options: [
              { text: 'I live in Jakarta.', meaning: 'Saya tinggal di Jakarta.', correct: true },
              { text: 'I am twenty years.', meaning: 'Saya dua puluh tahun.', correct: false },
              { text: 'Yes, I like coffee.', meaning: 'Ya, saya suka kopi.', correct: false }
            ]
          },
          {
            type: 'listen_arrange',
            prompt: 'Susun kalimat perkenalan berikut:',
            english: 'What is your name',
            indonesian: 'Siapa namamu?',
            distractors: ['where', 'fine']
          },
          {
            type: 'listen_speak',
            prompt: 'Ucapkan kalimat penutup perkenalan ini:',
            speaker: 'Nadia',
            avatar: '👩🏽‍💻',
            english: 'It is very nice to meet you!',
            indonesian: 'Senang sekali bertemu denganmu!',
            phonetic: 'it is ve-ri nais tu mit yu!',
            tip: 'Ucapkan "very" dengan huruf V (bibir bawah menyentuh gigi atas).'
          }
        ]
      },
      {
        id: 'u1-l3',
        title: 'Berpamitan',
        xp: 25,
        exercises: [
          {
            type: 'listen_speak',
            prompt: 'Dengarkan cara berpamitan dengan sopan:',
            speaker: 'Emma',
            avatar: '👩🏻',
            english: 'I have to go now. See you tomorrow!',
            indonesian: 'Saya harus pergi sekarang. Sampai jumpa besok!',
            phonetic: 'ai hev tu gou nau. si yu tu-mo-rou!',
            tip: '"Now" dibaca "nau", dan "tomorrow" dibaca "tu-mo-rou".'
          },
          {
            type: 'listen_arrange',
            prompt: 'Susun kalimat berikut sesuai audio:',
            english: 'Have a great day',
            indonesian: 'Semoga harimu menyenangkan',
            distractors: ['night', 'sorry']
          },
          {
            type: 'listen_speak',
            prompt: 'Ucapkan salam perpisahan ini:',
            speaker: 'Leo',
            avatar: '👨🏽',
            english: 'Goodbye! Take care of yourself.',
            indonesian: 'Selamat tinggal! Jaga dirimu baik-baik.',
            phonetic: 'gud-bai! teik ker ov yor-self.',
            tip: '"Take care" dibaca menyambung: "teik ker".'
          }
        ]
      }
    ]
  },
  {
    id: 'unit-2',
    number: 2,
    title: 'Percakapan Sehari-hari',
    subtitle: 'Ungkapan sopan, meminta tolong, dan obrolan ringan',
    color: '#1CB0F6',
    shadow: '#1899D6',
    guide: {
      summary: 'Unit 2 melatih ungkapan sopan sehari-hari seperti meminta maaf, berterima kasih, meminta tolong, dan memulai obrolan ringan.',
      patterns: [
        { en: 'Excuse me, could you ...?', id: 'Permisi, bisakah Anda ...?' },
        { en: "I'm sorry, I didn't catch that.", id: 'Maaf, saya kurang menangkap maksudnya.' },
        { en: 'What do you like to do?', id: 'Apa yang suka kamu lakukan?' }
      ],
      tips: 'Tambahkan "please" atau "could you" agar permintaan terdengar jauh lebih sopan.'
    },
    lessons: [
      {
        id: 'u2-l1',
        title: 'Sopan Santun',
        xp: 25,
        exercises: [
          {
            type: 'listen_speak',
            prompt: 'Dengarkan lalu baca kalimat meminta izin ini:',
            speaker: 'Maya',
            avatar: '👩🏻‍🏫',
            english: 'Excuse me, could you help me for a moment?',
            indonesian: 'Permisi, bisakah Anda membantu saya sebentar?',
            phonetic: 'eks-kyus mi, kud yu help mi for e mou-ment?',
            tip: 'Huruf "l" pada "could" tidak dibaca (dibaca "kud").'
          },
          {
            type: 'dialogue_choice',
            prompt: 'Seseorang berkata "Thank you so much!" kepadamu. Balasannya?',
            speaker: 'Maya',
            avatar: '👩🏻‍🏫',
            english: 'Thank you so much for your help!',
            indonesian: 'Terima kasih banyak atas bantuanmu!',
            options: [
              { text: "You're welcome! Happy to help.", meaning: 'Sama-sama! Senang bisa membantu.', correct: true },
              { text: 'Excuse me, goodbye.', meaning: 'Permisi, selamat tinggal.', correct: false },
              { text: 'I do not know.', meaning: 'Saya tidak tahu.', correct: false }
            ]
          },
          {
            type: 'listen_speak',
            prompt: 'Latih kalimat permintaan maaf ini:',
            speaker: 'Leo',
            avatar: '👨🏽',
            english: "I'm sorry, I didn't hear you clearly.",
            indonesian: 'Maaf, saya tidak mendengarmu dengan jelas.',
            phonetic: 'aim so-ri, ai di-dent hir yu klir-li.',
            tip: '"Hear" dibaca "hir", dan "clearly" dibaca "klir-li".'
          }
        ]
      },
      {
        id: 'u2-l2',
        title: 'Obrolan Ringan',
        xp: 30,
        exercises: [
          {
            type: 'listen_speak',
            prompt: 'Dengarkan dan baca pertanyaan ringan ini:',
            speaker: 'Emma',
            avatar: '👩🏻',
            english: 'What do you usually do on the weekend?',
            indonesian: 'Apa yang biasanya kamu lakukan di akhir pekan?',
            phonetic: 'wat du yu yu-syu-a-li du on dhe wik-end?',
            tip: '"Usually" dibaca "yu-syu-a-li".'
          },
          {
            type: 'listen_arrange',
            prompt: 'Susun jawaban yang tepat:',
            english: 'I like listening to music',
            indonesian: 'Saya suka mendengarkan musik',
            distractors: ['food', 'reading']
          },
          {
            type: 'listen_speak',
            prompt: 'Ucapkan kalimat tentang cuaca hari ini:',
            speaker: 'Leo',
            avatar: '👨🏽',
            english: "The weather is really nice today, isn't it?",
            indonesian: 'Cuacanya sangat bagus hari ini, bukan?',
            phonetic: 'dhe we-dher is ri-li nais tu-dei, i-zent it?',
            tip: '"Weather" dibaca "we-dher".'
          }
        ]
      },
      {
        id: 'u2-l3',
        title: 'Minta Ulangi & Klarifikasi',
        xp: 30,
        exercises: [
          {
            type: 'listen_speak',
            prompt: 'Jika lawan bicara terlalu cepat, ucapkan kalimat ini:',
            speaker: 'Nadia',
            avatar: '👩🏽‍💻',
            english: 'Could you speak a little more slowly, please?',
            indonesian: 'Bisakah Anda berbicara sedikit lebih pelan?',
            phonetic: 'kud yu spik e li-tel mor slou-li, plis?',
            tip: 'Bunyi "sp" di "speak" langsung disambung tanpa vokal "e" di depan.'
          },
          {
            type: 'dialogue_choice',
            prompt: 'Kamu belum mengerti arti suatu kata bahasa Inggris. Apa yang kamu katakan?',
            speaker: 'Maya',
            avatar: '👩🏻‍🏫',
            english: 'Do you understand what I mean?',
            indonesian: 'Apakah kamu mengerti maksud saya?',
            options: [
              { text: 'Sorry, could you say that again?', meaning: 'Maaf, bisakah Anda mengatakannya lagi?', correct: true },
              { text: 'I am eating lunch.', meaning: 'Saya sedang makan siang.', correct: false },
              { text: 'Turn right at the bank.', meaning: 'Belok kanan di bank.', correct: false }
            ]
          },
          {
            type: 'listen_arrange',
            prompt: 'Susun kalimat berikut sesuai audio:',
            english: 'Thank you for explaining',
            indonesian: 'Terima kasih sudah menjelaskan',
            distractors: ['tomorrow', 'jacket']
          }
        ]
      }
    ]
  },
  {
    id: 'unit-3',
    number: 3,
    title: 'Makanan & Kafe',
    subtitle: 'Memesan makanan, minuman, dan membayar di kafe',
    color: '#FF9600',
    shadow: '#E08000',
    guide: {
      summary: 'Unit 3 membantu kamu memesan kopi atau makanan, memilih ukuran, menyebutkan pantangan/alergi, dan meminta tagihan.',
      patterns: [
        { en: 'Can I have ... please?', id: 'Bolehkah saya pesan ...?' },
        { en: 'For here or to go?', id: 'Makan/minum di sini atau dibawa pulang?' },
        { en: 'Can I get the bill, please?', id: 'Boleh saya minta tagihannya?' }
      ],
      tips: 'Di kafe, "to go" (AS) atau "takeaway" (Inggris) berarti dibungkus/bawa pulang.'
    },
    lessons: [
      {
        id: 'u3-l1',
        title: 'Memesan di Kafe',
        xp: 30,
        exercises: [
          {
            type: 'listen_speak',
            prompt: 'Dengarkan cara memesan minuman dengan sopan:',
            speaker: 'Barista',
            avatar: '🧑🏽‍🍳',
            english: 'Can I have a cup of iced coffee, please?',
            indonesian: 'Bolehkah saya pesan segelas es kopi?',
            phonetic: 'ken ai hev e kap ov aist ko-fi, plis?',
            tip: '"Iced" diakhiri bunyi "t" halus: "aist".'
          },
          {
            type: 'dialogue_choice',
            prompt: 'Pelayan bertanya ukuran minumanmu:',
            speaker: 'Barista',
            avatar: '🧑🏽‍🍳',
            english: 'Would you like small, medium, or large?',
            indonesian: 'Apakah Anda mau ukuran kecil, sedang, atau besar?',
            options: [
              { text: 'Medium, please. Less sugar.', meaning: 'Sedang saja. Sedikit gula.', correct: true },
              { text: 'My name is medium.', meaning: 'Nama saya sedang.', correct: false },
              { text: 'Turn left at the corner.', meaning: 'Belok kiri di tikungan.', correct: false }
            ]
          },
          {
            type: 'listen_speak',
            prompt: 'Ucapkan kalimat meminta bon/tagihan ini:',
            speaker: 'Nadia',
            avatar: '👩🏽‍💻',
            english: 'Excuse me, can I get the bill please?',
            indonesian: 'Permisi, boleh saya minta tagihannya?',
            phonetic: 'eks-kyus mi, ken ai get dhe bil plis?',
            tip: 'Nada ramah dengan kata "please" di akhir selalu disukai.'
          }
        ]
      },
      {
        id: 'u3-l2',
        title: 'Menikmati Makanan',
        xp: 30,
        exercises: [
          {
            type: 'listen_speak',
            prompt: 'Dengarkan dan baca pujian untuk makanan:',
            speaker: 'Emma',
            avatar: '👩🏻',
            english: 'This food is delicious! What do you recommend?',
            indonesian: 'Makanan ini lezat! Apa yang kamu rekomendasikan?',
            phonetic: 'dhis fud is de-li-syes! wat du yu re-ko-mend?',
            tip: '"Delicious" dibaca "de-li-syes".'
          },
          {
            type: 'listen_arrange',
            prompt: 'Susun kalimat berikut:',
            english: 'I am allergic to peanuts',
            indonesian: 'Saya alergi kacang tanah',
            distractors: ['water', 'coffee']
          }
        ]
      },
      {
        id: 'u3-l3',
        title: 'Pesan Antar & Bawa Pulang',
        xp: 30,
        exercises: [
          {
            type: 'listen_speak',
            prompt: 'Latih kalimat berikut saat ingin membungkus makanan:',
            speaker: 'Barista',
            avatar: '🧑🏽‍🍳',
            english: 'I would like two sandwiches to go, please.',
            indonesian: 'Saya mau pesan dua sandwich untuk dibawa pulang.',
            phonetic: 'ai wud laik tu send-wi-ches tu gou, plis.',
            tip: '"Would" dibaca "wud" (huruf L tidak dibaca).'
          },
          {
            type: 'dialogue_choice',
            prompt: 'Pelayan bertanya apakah kamu ingin tambahan air putih:',
            speaker: 'Barista',
            avatar: '🧑🏽‍🍳',
            english: 'Would you like a glass of water?',
            indonesian: 'Apakah Anda ingin segelas air putih?',
            options: [
              { text: 'Yes, please. Just regular water.', meaning: 'Ya, tolong. Air biasa saja.', correct: true },
              { text: 'It is five minutes walk.', meaning: 'Lima menit jalan kaki.', correct: false },
              { text: 'See you tomorrow morning.', meaning: 'Sampai jumpa besok pagi.', correct: false }
            ]
          },
          {
            type: 'listen_arrange',
            prompt: 'Susun kalimat memesan meja:',
            english: 'A table for two please',
            indonesian: 'Meja untuk dua orang, tolong',
            distractors: ['shirt', 'station']
          }
        ]
      }
    ]
  },
  {
    id: 'unit-4',
    number: 4,
    title: 'Arah & Transportasi',
    subtitle: 'Bertanya arah jalan, stasiun, dan lokasi penting',
    color: '#CE82FF',
    shadow: '#A55EEA',
    guide: {
      summary: 'Unit 4 mengajarkan cara bertanya lokasi tempat umum dan memahami petunjuk arah seperti lurus, belok kiri/kanan, dan jarak.',
      patterns: [
        { en: 'How do I get to ...?', id: 'Bagaimana cara saya pergi ke ...?' },
        { en: 'Go straight / Turn left / Turn right', id: 'Jalan lurus / Belok kiri / Belok kanan' },
        { en: 'It is across from / next to ...', id: 'Lokasinya di seberang / di sebelah ...' }
      ],
      tips: 'Pada kata "walk" dan "talk", huruf "l" tidak diucapkan ("wok", "tok").'
    },
    lessons: [
      {
        id: 'u4-l1',
        title: 'Menanyakan Jalan',
        xp: 35,
        exercises: [
          {
            type: 'listen_speak',
            prompt: 'Dengarkan cara bertanya arah ke stasiun:',
            speaker: 'Traveler',
            avatar: '🧳',
            english: 'Excuse me, how do I get to the train station?',
            indonesian: 'Permisi, bagaimana cara saya ke stasiun kereta?',
            phonetic: 'eks-kyus mi, hau du ai get tu dhe trein stei-syen?',
            tip: '"Station" dibaca "stei-syen".'
          },
          {
            type: 'dialogue_choice',
            prompt: 'Kamu diminta menjelaskan arah. Mana jawaban yang tepat?',
            speaker: 'Traveler',
            avatar: '🧳',
            english: 'Is the museum far from here?',
            indonesian: 'Apakah museumnya jauh dari sini?',
            options: [
              { text: 'Go straight and turn right.', meaning: 'Jalan lurus lalu belok kanan.', correct: true },
              { text: 'I like museum very much.', meaning: 'Saya sangat suka museum.', correct: false },
              { text: 'It costs five dollars.', meaning: 'Harganya lima dolar.', correct: false }
            ]
          },
          {
            type: 'listen_speak',
            prompt: 'Baca petunjuk arah ini dengan jelas:',
            speaker: 'Local',
            avatar: '👨🏻',
            english: 'Walk straight for two blocks, then turn left.',
            indonesian: 'Jalan lurus sejauh dua blok, lalu belok kiri.',
            phonetic: 'wok streit for tu bloks, dhen tern left.',
            tip: 'Huruf "l" pada "walk" tidak dibaca (dibaca "wok").'
          }
        ]
      },
      {
        id: 'u4-l2',
        title: 'Naik Transportasi Umum',
        xp: 35,
        exercises: [
          {
            type: 'listen_speak',
            prompt: 'Latih kalimat menanyakan halte atau jadwal bus:',
            speaker: 'Traveler',
            avatar: '🧳',
            english: 'Does this bus go to the city center?',
            indonesian: 'Apakah bus ini pergi ke pusat kota?',
            phonetic: 'das dhis bas gou tu dhe si-ti sen-ter?',
            tip: '"Center" dibaca "sen-ter".'
          },
          {
            type: 'listen_arrange',
            prompt: 'Susun kalimat bertanya posisi lokasi:',
            english: 'Where is the nearest hospital',
            indonesian: 'Di mana rumah sakit terdekat?',
            distractors: ['sugar', 'jacket']
          },
          {
            type: 'listen_speak',
            prompt: 'Ucapkan kalimat meminta berhenti kepada sopir taksi:',
            speaker: 'Nadia',
            avatar: '👩🏽‍💻',
            english: 'You can drop me off right here, thank you.',
            indonesian: 'Anda bisa menurunkan saya di sini saja, terima kasih.',
            phonetic: 'yu ken drop mi of rait hir, theng-kyu.',
            tip: '"Right" dibaca "rait" (gh tidak dibaca).'
          }
        ]
      },
      {
        id: 'u4-l3',
        title: 'Posisi & Jarak',
        xp: 35,
        exercises: [
          {
            type: 'listen_speak',
            prompt: 'Dengarkan dan baca kalimat penjelas lokasi:',
            speaker: 'Local',
            avatar: '👨🏻',
            english: 'The bank is right across from the supermarket.',
            indonesian: 'Banknya tepat berada di seberang supermarket.',
            phonetic: 'dhe bengk is rait e-kros from dhe su-per-mar-ket.',
            tip: '"Across" dibaca "e-kros".'
          },
          {
            type: 'dialogue_choice',
            prompt: 'Seseorang bertanya berapa lama berjalan kaki ke taman:',
            speaker: 'Traveler',
            avatar: '🧳',
            english: 'How long does it take to walk there?',
            indonesian: 'Berapa lama waktu berjalan kaki ke sana?',
            options: [
              { text: 'About ten minutes on foot.', meaning: 'Sekitar sepuluh menit jalan kaki.', correct: true },
              { text: 'Yes, I have a blue shirt.', meaning: 'Ya, saya punya kemeja biru.', correct: false },
              { text: 'Can I pay by card?', meaning: 'Bisakah saya bayar pakai kartu?', correct: false }
            ]
          },
          {
            type: 'listen_arrange',
            prompt: 'Susun kalimat arah berikut:',
            english: 'It is next to the hotel',
            indonesian: 'Lokasinya di sebelah hotel',
            distractors: ['drink', 'name']
          }
        ]
      }
    ]
  },
  {
    id: 'unit-5',
    number: 5,
    title: 'Belanja & Harga',
    subtitle: 'Bertanya harga, ukuran, dan membayar di toko',
    color: '#FF4B4B',
    shadow: '#D93838',
    guide: {
      summary: 'Unit 5 membekali kamu kosakata belanja: menanyakan harga, mencoba pakaian, mencari ukuran lain, dan memilih cara bayar.',
      patterns: [
        { en: 'How much does this cost?', id: 'Berapa harga barang ini?' },
        { en: 'Do you have a smaller / larger size?', id: 'Apakah ada ukuran lebih kecil / besar?' },
        { en: 'Can I pay by card or cash?', id: 'Boleh bayar pakai kartu atau tunai?' }
      ],
      tips: 'Gunakan "How much is this?" untuk satu barang, dan "How much are these?" untuk beberapa barang.'
    },
    lessons: [
      {
        id: 'u5-l1',
        title: 'Tanya Harga & Bayar',
        xp: 35,
        exercises: [
          {
            type: 'listen_speak',
            prompt: 'Dengarkan dan baca kalimat menanyakan harga:',
            speaker: 'Shopper',
            avatar: '🛍️',
            english: 'How much does this jacket cost?',
            indonesian: 'Berapa harga jaket ini?',
            phonetic: 'hau mach das dhis je-ket kost?',
            tip: '"Much" dibaca "mach", dan "does" dibaca "das".'
          },
          {
            type: 'listen_arrange',
            prompt: 'Susun pertanyaan tentang metode pembayaran:',
            english: 'Can I pay by card',
            indonesian: 'Bisakah saya membayar dengan kartu?',
            distractors: ['color', 'morning']
          },
          {
            type: 'listen_speak',
            prompt: 'Latih kalimat mencari ukuran lain:',
            speaker: 'Shopper',
            avatar: '🛍️',
            english: 'Do you have this shirt in a larger size?',
            indonesian: 'Apakah Anda punya kemeja ini dalam ukuran lebih besar?',
            phonetic: 'du yu hev dhis syert in e lar-jer sais?',
            tip: '"Shirt" dibaca "syert" dengan bunyi vokal tengah.'
          }
        ]
      },
      {
        id: 'u5-l2',
        title: 'Mencoba & Memilih Barang',
        xp: 35,
        exercises: [
          {
            type: 'listen_speak',
            prompt: 'Ucapkan kalimat meminta izin mencoba baju:',
            speaker: 'Shopper',
            avatar: '🛍️',
            english: 'Where is the fitting room, please?',
            indonesian: 'Di mana ruang pasnya, permisi?',
            phonetic: 'wer is dhe fi-ting rum, plis?',
            tip: '"Fitting room" berarti ruang ganti/coba baju.'
          },
          {
            type: 'dialogue_choice',
            prompt: 'Penjaga toko bertanya pendapatmu tentang sepatu yang kamu coba:',
            speaker: 'Penjaga',
            avatar: '👩🏽',
            english: 'How do those shoes fit you?',
            indonesian: 'Bagaimana ukuran sepatu itu di kakimu?',
            options: [
              { text: 'They fit me really well!', meaning: 'Ukurannya pas sekali di saya!', correct: true },
              { text: 'Go straight for two blocks.', meaning: 'Jalan lurus dua blok.', correct: false },
              { text: 'I am allergic to peanuts.', meaning: 'Saya alergi kacang.', correct: false }
            ]
          },
          {
            type: 'listen_arrange',
            prompt: 'Susun kalimat berikut sesuai audio:',
            english: 'I will take this one',
            indonesian: 'Saya ambil yang ini saja',
            distractors: ['hello', 'weather']
          }
        ]
      },
      {
        id: 'u5-l3',
        title: 'Diskon & Struk Belanja',
        xp: 40,
        exercises: [
          {
            type: 'listen_speak',
            prompt: 'Latih kalimat menanyakan promo atau diskon:',
            speaker: 'Shopper',
            avatar: '🛍️',
            english: 'Is there any discount on this item?',
            indonesian: 'Apakah ada diskon untuk barang ini?',
            phonetic: 'is dher e-ni dis-kaunt on dhis ai-tem?',
            tip: '"Item" dibaca "ai-tem".'
          },
          {
            type: 'dialogue_choice',
            prompt: 'Kasir bertanya apakah kamu butuh struk belanja:',
            speaker: 'Kasir',
            avatar: '🧑🏽',
            english: 'Would you like your receipt in the bag?',
            indonesian: 'Apakah struknya mau dimasukkan ke dalam tas?',
            options: [
              { text: 'Yes, please. Thank you!', meaning: 'Ya, tolong. Terima kasih!', correct: true },
              { text: 'My name is Nadia.', meaning: 'Nama saya Nadia.', correct: false },
              { text: 'The train station is far.', meaning: 'Stasiun kereta jauh.', correct: false }
            ]
          },
          {
            type: 'listen_speak',
            prompt: 'Ucapkan terima kasih setelah selesai membayar:',
            speaker: 'Shopper',
            avatar: '🛍️',
            english: 'Thank you! Have a wonderful day.',
            indonesian: 'Terima kasih! Semoga harimu indah.',
            phonetic: 'theng-kyu! hev e wan-der-ful dei.',
            tip: 'Ucapkan "wonderful" dengan penekanan di suku kata pertama: WAN-der-ful.'
          }
        ]
      }
    ]
  }
];

export const CONVERSATION_PACKS = [
  {
    id: 'conv-greeting',
    title: 'Perkenalan Pertama',
    level: 'Pemula',
    icon: '👋',
    lines: [
      {
        speaker: 'Emma',
        avatar: '👩🏻',
        english: 'Hi there! My name is Emma. What is your name?',
        indonesian: 'Hai! Nama saya Emma. Siapa namamu?',
        phonetic: 'hai dher! mai neim is E-ma. wat is yor neim?'
      },
      {
        speaker: 'Kamu',
        avatar: '🙋',
        english: 'Hello Emma! Nice to meet you. I am Nadia.',
        indonesian: 'Halo Emma! Senang bertemu denganmu. Saya Nadia.',
        phonetic: 'he-lou E-ma! nais tu mit yu. ai em Na-di-a.'
      },
      {
        speaker: 'Emma',
        avatar: '👩🏻',
        english: 'Where are you from, Nadia?',
        indonesian: 'Kamu berasal dari mana, Nadia?',
        phonetic: 'wer ar yu from, Na-di-a?'
      },
      {
        speaker: 'Kamu',
        avatar: '🙋',
        english: 'I am from Indonesia. I am learning English today.',
        indonesian: 'Saya dari Indonesia. Saya sedang belajar bahasa Inggris hari ini.',
        phonetic: 'ai em from In-do-ni-sya. ai em ler-ning Ing-glisy tu-dei.'
      }
    ]
  },
  {
    id: 'conv-cafe',
    title: 'Memesan di Kafe',
    level: 'Pemula',
    icon: '☕',
    lines: [
      {
        speaker: 'Barista',
        avatar: '🧑🏽‍🍳',
        english: 'Good afternoon! What would you like to order?',
        indonesian: 'Selamat siang! Anda mau pesan apa?',
        phonetic: 'gud af-ter-nun! wat wud yu laik tu or-der?'
      },
      {
        speaker: 'Kamu',
        avatar: '🙋',
        english: 'Can I have one iced latte and a croissant, please?',
        indonesian: 'Boleh saya pesan satu es latte dan satu croissant?',
        phonetic: 'ken ai hev wan aist la-te end e kwa-song, plis?'
      },
      {
        speaker: 'Barista',
        avatar: '🧑🏽‍🍳',
        english: 'Sure! Is that for here or to go?',
        indonesian: 'Tentu! Minum di sini atau dibawa pulang?',
        phonetic: 'syur! is dhet for hir or tu gou?'
      },
      {
        speaker: 'Kamu',
        avatar: '🙋',
        english: 'For here, please. How much is the total?',
        indonesian: 'Di sini saja. Berapa totalnya?',
        phonetic: 'for hir, plis. hau mach is dhe tou-tel?'
      }
    ]
  },
  {
    id: 'conv-direction',
    title: 'Bertanya Arah Jalan',
    level: 'Dasar',
    icon: '🗺️',
    lines: [
      {
        speaker: 'Kamu',
        avatar: '🙋',
        english: 'Excuse me, where is the nearest bus stop?',
        indonesian: 'Permisi, di mana halte bus terdekat?',
        phonetic: 'eks-kyus mi, wer is dhe ni-rest bas stop?'
      },
      {
        speaker: 'Warga',
        avatar: '👨🏻',
        english: 'Go straight ahead and turn right at the traffic light.',
        indonesian: 'Jalan lurus ke depan lalu belok kanan di lampu merah.',
        phonetic: 'gou streit e-hed end tern rait et dhe tre-fik lait.'
      },
      {
        speaker: 'Kamu',
        avatar: '🙋',
        english: 'Is it far from here?',
        indonesian: 'Apakah jauh dari sini?',
        phonetic: 'is it far from hir?'
      },
      {
        speaker: 'Warga',
        avatar: '👨🏻',
        english: 'Not really, it takes about five minutes on foot.',
        indonesian: 'Tidak juga, sekitar lima menit dengan berjalan kaki.',
        phonetic: 'not ri-li, it teiks e-baut faiv mi-nits on fut.'
      }
    ]
  },
  {
    id: 'conv-shopping',
    title: 'Belanja di Toko',
    level: 'Dasar',
    icon: '🛍️',
    lines: [
      {
        speaker: 'Penjaga',
        avatar: '👩🏽',
        english: 'Hello! Can I help you find anything today?',
        indonesian: 'Halo! Ada yang bisa saya bantu cari hari ini?',
        phonetic: 'he-lou! ken ai help yu faind e-ni-thing tu-dei?'
      },
      {
        speaker: 'Kamu',
        avatar: '🙋',
        english: 'Yes, I am looking for a blue t-shirt.',
        indonesian: 'Ya, saya sedang mencari kaos warna biru.',
        phonetic: 'yes, ai em lu-king for e blu ti-syert.'
      },
      {
        speaker: 'Kamu',
        avatar: '🙋',
        english: 'Do you have a smaller size? This one is too big.',
        indonesian: 'Apakah ada ukuran lebih kecil? Yang ini terlalu besar.',
        phonetic: 'du yu hev e smo-ler sais? dhis wan is tu big.'
      },
      {
        speaker: 'Penjaga',
        avatar: '👩🏽',
        english: 'Of course! Let me check in the back for you.',
        indonesian: 'Tentu saja! Biar saya cek di gudang belakang untuk Anda.',
        phonetic: 'ov kors! let mi chek in dhe bek for yu.'
      }
    ]
  }
];

export const ASSESSMENT_TESTS = [
  {
    id: 'test-basic-1',
    title: 'Tes Evaluasi Dasar (Level 1)',
    description: 'Menguji kemampuan listening, pemahaman dialog, dan cara membaca kalimat sapaan hingga kafe.',
    icon: '📝',
    questions: [
      {
        type: 'blind_listening_choice',
        prompt: 'Dengarkan audio baik-baik (tanpa melihat teks), lalu pilih artinya:',
        english: 'Good morning! How are you today?',
        options: [
          { text: 'Selamat pagi! Apa kabarmu hari ini?', correct: true },
          { text: 'Selamat malam! Siapa namamu?', correct: false },
          { text: 'Permisi, di mana stasiun kereta?', correct: false }
        ]
      },
      {
        type: 'reading_check',
        prompt: 'Baca kalimat ini dengan jelas untuk uji warna pelafalan:',
        english: 'Nice to meet you. I am from Indonesia.',
        indonesian: 'Senang bertemu denganmu. Saya dari Indonesia.',
        phonetic: 'nais tu mit yu. ai em from In-do-ni-sya.'
      },
      {
        type: 'blind_listening_choice',
        prompt: 'Dengarkan pertanyaan pelayan kafe, lalu pilih balasan yang paling tepat:',
        english: 'Is that for here or to go?',
        options: [
          { text: 'For here, please.', correct: true },
          { text: 'Turn left at the corner.', correct: false },
          { text: 'My name is Nadia.', correct: false }
        ]
      },
      {
        type: 'reading_check',
        prompt: 'Uji pelafalan memesan minuman:',
        english: 'Can I have a cup of iced coffee, please?',
        indonesian: 'Bolehkah saya pesan segelas es kopi?',
        phonetic: 'ken ai hev e kap ov aist ko-fi, plis?'
      },
      {
        type: 'reading_check',
        prompt: 'Uji pelafalan menanyakan arah:',
        english: 'Excuse me, how do I get to the train station?',
        indonesian: 'Permisi, bagaimana cara saya ke stasiun kereta?',
        phonetic: 'eks-kyus mi, hau du ai get tu dhe trein stei-syen?'
      }
    ]
  },
  {
    id: 'test-basic-2',
    title: 'Tes Evaluasi Percakapan (Level 2)',
    description: 'Menguji kalimat sopan santun, petunjuk arah, dan belanja di toko.',
    icon: '🎓',
    questions: [
      {
        type: 'blind_listening_choice',
        prompt: 'Dengarkan kalimat berikut lalu pilih arti yang benar:',
        english: 'Walk straight for two blocks, then turn left.',
        options: [
          { text: 'Jalan lurus dua blok, lalu belok kiri.', correct: true },
          { text: 'Belok kanan lalu masuk ke kafe.', correct: false },
          { text: 'Apakah ada ukuran lebih besar?', correct: false }
        ]
      },
      {
        type: 'reading_check',
        prompt: 'Baca kalimat meminta tolong dengan sopan:',
        english: 'Excuse me, could you help me for a moment?',
        indonesian: 'Permisi, bisakah Anda membantu saya sebentar?',
        phonetic: 'eks-kyus mi, kud yu help mi for e mou-ment?'
      },
      {
        type: 'reading_check',
        prompt: 'Uji pelafalan bertanya harga & membayar:',
        english: 'How much does this jacket cost? Can I pay by card?',
        indonesian: 'Berapa harga jaket ini? Bisakah saya bayar dengan kartu?',
        phonetic: 'hau mach das dhis je-ket kost? ken ai pei bai kard?'
      },
      {
        type: 'blind_listening_choice',
        prompt: 'Dengarkan kalimat kasir, lalu pilih balasan yang sesuai:',
        english: 'Would you like your receipt in the bag?',
        options: [
          { text: 'Yes, please. Thank you!', correct: true },
          { text: 'I am allergic to peanuts.', correct: false },
          { text: 'The weather is nice today.', correct: false }
        ]
      }
    ]
  }
];
