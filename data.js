// Rent Red Flags: example content. Not legal advice.
window.RRF_DATA = {
  worries: [
    { id: 'deposit', label: 'Getting my deposit back', emoji: '💰' },
    { id: 'utilities', label: 'Surprise bills', emoji: '💡' },
    { id: 'eviction', label: 'Being kicked out', emoji: '🚪' },
    { id: 'repairs', label: 'Who fixes things', emoji: '🔧' },
    { id: 'fees', label: 'Hidden costs', emoji: '🧾' }
  ],
  questions: [
    {
      id: 'q1',
      text: 'Is the deposit written down, about one month?',
      short: 'Deposit amount',
      hint: 'Find "deposit" near the rent amount.',
      worries: ['deposit', 'fees'],
      why: {
        no: 'A big or unwritten deposit is easy to lose.',
        unsure: 'No written amount means you can\'t prove what you paid.'
      },
      ask: 'Could you write the deposit amount in the contract, please?'
    },
    {
      id: 'q2',
      text: 'Does it say when you get the deposit back?',
      short: 'Deposit return rules',
      hint: 'Look for a return date and reasons it can be kept.',
      worries: ['deposit'],
      why: {
        no: 'The landlord could keep it or pay it back late.',
        unsure: 'Vague rules lead to fights over your money.'
      },
      ask: 'Could you add when I get the deposit back, and why it could be kept?'
    },
    {
      id: 'q3',
      text: 'Does it say who pays heating, water and power?',
      short: 'Who pays the bills',
      hint: 'Check that winter heating is named.',
      worries: ['utilities', 'fees'],
      why: {
        no: 'You could get big surprise bills, especially for heating.',
        unsure: 'If bills aren\'t named, you may pay extra later.'
      },
      ask: 'Could you write which bills are in the rent and which I pay?'
    },
    {
      id: 'q4',
      text: 'Is the notice period the same for both of you?',
      short: 'Notice period',
      hint: 'Search for "notice" or "ending the contract".',
      worries: ['eviction'],
      why: {
        no: 'You could be told to leave fast, while you\'re stuck.',
        unsure: 'You won\'t know how much time you have to move.'
      },
      ask: 'Could you write the notice period, the same for both of us?'
    },
    {
      id: 'q5',
      text: 'Does the landlord pay to fix normal wear?',
      short: 'Who pays for repairs',
      hint: 'Look for a "repairs" section.',
      worries: ['repairs', 'fees'],
      why: {
        no: 'You might pay for things that just get old, like a boiler.',
        unsure: 'Unclear repair rules turn small problems into arguments.'
      },
      ask: 'Could you confirm you pay for normal wear, and who I call?'
    },
    {
      id: 'q6',
      text: 'Is there a move-in photo list of damage?',
      short: 'Move-in photos / damage list',
      hint: 'Check for signed photos or a list of furniture.',
      worries: ['deposit', 'repairs'],
      why: {
        no: 'You could be blamed for damage that was already there.',
        unsure: 'Take dated photos on day one, just in case.'
      },
      ask: 'Could we walk through the flat and sign a photo list together?'
    },
    {
      id: 'q7',
      text: 'Can you read the whole contract easily?',
      short: 'Contract language',
      hint: 'If you need a translator for key parts, pick No.',
      worries: ['fees', 'eviction'],
      why: {
        no: 'You might agree to rules or costs you didn\'t see.',
        unsure: 'Get unclear parts checked before you sign.'
      },
      ask: 'Could I get the contract, or its key parts, in English first?'
    },
    {
      id: 'q8',
      text: 'Does it say when the rent can go up?',
      short: 'Rent increase rules',
      hint: 'Look for "increase" or "indexation" near the rent.',
      worries: ['fees', 'eviction'],
      why: {
        no: 'The rent could jump in the middle of your studies.',
        unsure: 'You can\'t plan your budget for the year.'
      },
      ask: 'Could you write when and how much the rent can go up?'
    }
  ],
  // Tap-to-learn words. `match` finds the word in question, hint and result texts.
  glossary: [
    { id: 'deposit', term: 'Deposit', match: /\bdeposits?\b/i,
      text: 'Money you pay at the start that you should get back when you leave, minus real damage.' },
    { id: 'notice', term: 'Notice period', match: /\bnotice(?:\s+periods?)?\b/i,
      text: 'How many days before leaving you or the landlord must tell the other side.' },
    { id: 'indexation', term: 'Indexation', match: /\bindexation\b/i,
      text: 'A rule that lets rent rise each year, usually with inflation.' },
    { id: 'wear', term: 'Normal wear and tear', match: /\b(?:normal\s+)?wear(?:\s+and\s+tear)?\b/i,
      text: 'Small damage from everyday living (faded paint, worn floor) that you should not pay for.' },
    { id: 'declaration', term: 'Declaration', match: /\bdeclar(?:ations?|e|ed|ing)\b|\bregister(?:ing)?\s+your\s+address\b/i,
      text: 'Registering this flat as your official home address; some landlords don\'t allow it.' },
    { id: 'utilities', term: 'Utilities', match: /\butilit(?:y|ies)(?:\s+bills?)?\b|\bbills?\b/i,
      text: 'Bills for heating, water, electricity, gas and building upkeep.' }
  ],
  // Things to check in person at the viewing. Ticks are saved per flat (flat.viewing).
  viewing: [
    { id: 'mould', label: 'Mould or damp smell' },
    { id: 'windows', label: 'Windows close and seal' },
    { id: 'water', label: 'Water pressure and hot water' },
    { id: 'meters', label: 'Photo of all meters (water, power, gas)' },
    { id: 'noise', label: 'Noise from street/neighbours' },
    { id: 'internet', label: 'Internet available' },
    { id: 'heating', label: 'Heating works' },
    { id: 'appliances', label: 'Fridge, stove, washer work' },
    { id: 'lock', label: 'Lock and door safe' },
    { id: 'bills', label: 'Ask to see last winter\'s bills' }
  ],
  cities: [
    { id: 'vilnius', name: 'Vilnius' },
    { id: 'kaunas', name: 'Kaunas' },
    { id: 'klaipeda', name: 'Klaipėda' },
    { id: 'siauliai', name: 'Šiauliai' },
    { id: 'panevezys', name: 'Panevėžys' },
    { id: 'marijampole', name: 'Marijampolė' },
    { id: 'palanga', name: 'Palanga' }
  ],
  // avg = rough rent estimate in €/m² per month (2025-26). Estimates only.
  districts: [
    { id: 'senamiestis', name: 'Senamiestis', avg: 18.5, city: 'vilnius' },
    { id: 'naujamiestis', name: 'Naujamiestis', avg: 17, city: 'vilnius' },
    { id: 'uzupis', name: 'Užupis', avg: 17, city: 'vilnius' },
    { id: 'zverynas', name: 'Žvėrynas', avg: 16.5, city: 'vilnius' },
    { id: 'snipiskes', name: 'Šnipiškės', avg: 16.5, city: 'vilnius' },
    { id: 'antakalnis', name: 'Antakalnis', avg: 14.5, city: 'vilnius' },
    { id: 'zirmunai', name: 'Žirmūnai', avg: 14, city: 'vilnius' },
    { id: 'baltupiai', name: 'Baltupiai', avg: 13, city: 'vilnius' },
    { id: 'verkiai', name: 'Verkiai', avg: 13, city: 'vilnius' },
    { id: 'jeruzale', name: 'Jeruzalė', avg: 12.5, city: 'vilnius' },
    { id: 'seskine', name: 'Šeškinė', avg: 12.5, city: 'vilnius' },
    { id: 'virsuliskes', name: 'Viršuliškės', avg: 12, city: 'vilnius' },
    { id: 'lazdynai', name: 'Lazdynai', avg: 12, city: 'vilnius' },
    { id: 'karoliniskes', name: 'Karoliniškės', avg: 12, city: 'vilnius' },
    { id: 'pasilaiciai', name: 'Pašilaičiai', avg: 11.5, city: 'vilnius' },
    { id: 'fabijoniskes', name: 'Fabijoniškės', avg: 11.5, city: 'vilnius' },
    { id: 'justiniskes', name: 'Justiniškės', avg: 11.5, city: 'vilnius' },
    { id: 'pilaite', name: 'Pilaitė', avg: 11, city: 'vilnius' },
    { id: 'naujininkai', name: 'Naujininkai', avg: 10.5, city: 'vilnius' },

    { id: 'kaunas-centras', name: 'Centras', avg: 12.5, city: 'kaunas' },
    { id: 'kaunas-senamiestis', name: 'Senamiestis', avg: 13, city: 'kaunas' },
    { id: 'kaunas-zaliakalnis', name: 'Žaliakalnis', avg: 11, city: 'kaunas' },
    { id: 'kaunas-silainiai', name: 'Šilainiai', avg: 9.5, city: 'kaunas' },
    { id: 'kaunas-dainava', name: 'Dainava', avg: 9.5, city: 'kaunas' },
    { id: 'kaunas-eiguliai', name: 'Eiguliai', avg: 9.5, city: 'kaunas' },
    { id: 'kaunas-aleksotas', name: 'Aleksotas', avg: 10, city: 'kaunas' },
    { id: 'kaunas-vilijampole', name: 'Vilijampolė', avg: 9, city: 'kaunas' },
    { id: 'kaunas-petrasiunai', name: 'Petrašiūnai', avg: 8, city: 'kaunas' },
    { id: 'kaunas-panemune', name: 'Panemunė', avg: 10.5, city: 'kaunas' },

    { id: 'klaipeda-centras', name: 'Centras', avg: 11, city: 'klaipeda' },
    { id: 'klaipeda-senamiestis', name: 'Senamiestis', avg: 12, city: 'klaipeda' },
    { id: 'klaipeda-melnrage', name: 'Melnragė', avg: 11.5, city: 'klaipeda' },
    { id: 'klaipeda-debreceno', name: 'Debreceno', avg: 9, city: 'klaipeda' },
    { id: 'klaipeda-banduziai', name: 'Bandužiai', avg: 8.5, city: 'klaipeda' },
    { id: 'klaipeda-smiltele', name: 'Smiltelė', avg: 8.5, city: 'klaipeda' },
    { id: 'klaipeda-vingis', name: 'Vingis', avg: 8.5, city: 'klaipeda' },
    { id: 'klaipeda-laukininkai', name: 'Laukininkai', avg: 9, city: 'klaipeda' },

    { id: 'siauliai-centras', name: 'Centras', avg: 7.5, city: 'siauliai' },
    { id: 'siauliai-lieporiai', name: 'Lieporiai', avg: 6, city: 'siauliai' },
    { id: 'siauliai-dainai', name: 'Dainai', avg: 6, city: 'siauliai' },
    { id: 'siauliai-gubernija', name: 'Gubernija', avg: 5.5, city: 'siauliai' },
    { id: 'siauliai-rekyva', name: 'Rėkyva', avg: 5, city: 'siauliai' },
    { id: 'siauliai-zokniai', name: 'Zokniai', avg: 5, city: 'siauliai' },

    { id: 'panevezys-centras', name: 'Centras', avg: 7.5, city: 'panevezys' },
    { id: 'panevezys-klaipedos', name: 'Klaipėdos', avg: 6, city: 'panevezys' },
    { id: 'panevezys-molainiai', name: 'Molainiai', avg: 6, city: 'panevezys' },
    { id: 'panevezys-tulpiu', name: 'Tulpių', avg: 6, city: 'panevezys' },
    { id: 'panevezys-pilenai', name: 'Pilėnai', avg: 6, city: 'panevezys' },
    { id: 'panevezys-kniaudiskiai', name: 'Kniaudiškiai', avg: 5.5, city: 'panevezys' },

    { id: 'marijampole-centras', name: 'Centras', avg: 7, city: 'marijampole' },
    { id: 'marijampole-deguciai', name: 'Degučiai', avg: 6, city: 'marijampole' },
    { id: 'marijampole-mokolai', name: 'Mokolai', avg: 5.5, city: 'marijampole' },
    { id: 'marijampole-tarpuciai', name: 'Tarpučiai', avg: 5.5, city: 'marijampole' },
    { id: 'marijampole-tautkaiciai', name: 'Tautkaičiai', avg: 5.5, city: 'marijampole' },
    { id: 'marijampole-ryngaudai', name: 'Ryngaudai', avg: 5.5, city: 'marijampole' },

    { id: 'palanga-centras', name: 'Centras', avg: 15, city: 'palanga' },
    { id: 'palanga-kunigiskiai', name: 'Kunigiškiai', avg: 12, city: 'palanga' },
    { id: 'palanga-vanagupe', name: 'Vanagupė', avg: 13, city: 'palanga' },
    { id: 'palanga-sventoji', name: 'Šventoji', avg: 11, city: 'palanga' },
    { id: 'palanga-nemirseta', name: 'Nemirseta', avg: 12, city: 'palanga' },
    { id: 'palanga-budriai', name: 'Būdriai', avg: 10, city: 'palanga' }
  ],
  heatingTypes: ['Central', 'Gas', 'Electric', 'Geothermal / heat pump', 'Other'],
  buildingTypes: ['Brick (mūrinis)', 'Block (blokinis)', 'Monolithic', 'Wooden', 'Other'],
  flatTypes: [
    { id: 'flat', label: 'Flat' },
    { id: 'house', label: 'House' },
    { id: 'coliving', label: 'Co-living / room' }
  ],
  // Fake example flats. exampleKey stops the same example being added twice.
  exampleFlats: [{
    id: 'example',
    createdAt: '2026-12-09T08:00:00.000Z',
    isExample: true,
    exampleKey: 'ex1',
    photos: [],
    city: 'vilnius',
    district: 'jeruzale',
    street: 'Pavyzdžio g. 1',
    price: 890,
    deposit: 890,
    m2: 73,
    rooms: 3,
    floor: 4,
    floorsTotal: 4,
    availableFrom: '2027-01-01',
    minLeaseMonths: 12,
    maxPeople: 4,
    pets: 'depends',
    declaration: 'yes',
    buildYear: 2003,
    buildingType: 'Brick (mūrinis)',
    heating: 'Electric',
    utilitiesEst: 150,
    type: 'flat',
    answers: {
      q1: 'yes',
      q2: 'no',
      q3: 'unsure',
      q4: 'yes',
      q5: 'unsure',
      q6: 'no',
      q7: 'yes',
      q8: 'yes'
    }
  }, {
    id: 'example2',
    createdAt: '2026-12-09T08:00:00.000Z',
    isExample: true,
    exampleKey: 'ex2',
    photos: [],
    city: 'vilnius',
    district: 'naujamiestis',
    street: 'Bandomoji g. 7',
    price: 600,
    deposit: 600,
    m2: 45,
    rooms: 2,
    floor: 3,
    floorsTotal: 5,
    availableFrom: '2027-02-01',
    minLeaseMonths: 6,
    maxPeople: 2,
    pets: 'no',
    declaration: 'yes',
    buildYear: 1975,
    buildingType: 'Block (blokinis)',
    heating: 'Gas',
    utilitiesEst: 90,
    type: 'flat',
    answers: {
      q1: 'yes',
      q2: 'yes',
      q3: 'yes',
      q4: 'no',
      q5: 'unsure',
      q6: 'yes',
      q7: 'yes',
      q8: 'yes'
    }
  }]
};
