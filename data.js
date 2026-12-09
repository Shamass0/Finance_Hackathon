// Rent Red Flags: example content. Not legal advice.
window.RRF_DATA = {
  worries: [
    { id: 'deposit', label: 'Getting my deposit back', emoji: '💰' },
    { id: 'utilities', label: 'Surprise utility bills', emoji: '💡' },
    { id: 'eviction', label: 'Being asked to leave suddenly', emoji: '🚪' },
    { id: 'repairs', label: 'Who fixes what breaks', emoji: '🔧' },
    { id: 'fees', label: 'Hidden fees and rent hikes', emoji: '🧾' }
  ],
  questions: [
    {
      id: 'q1',
      text: 'Is the deposit amount written in the contract, and is it about one month of rent?',
      hint: 'Look for a line called "deposit" or "security deposit" near the rent amount.',
      worries: ['deposit', 'fees'],
      why: {
        no: 'A deposit that is not written down or is far above one month of rent is hard to prove and easy to dispute later.',
        unsure: 'If you cannot find the deposit amount in writing, you may struggle to prove what you paid.'
      },
      ask: 'Could you please add the exact deposit amount to the contract, and confirm it is about one month of rent?'
    },
    {
      id: 'q2',
      text: 'Does the contract say when and how I get my deposit back, and why it could be kept?',
      hint: 'Check the end-of-contract or deposit section for a return date and a list of reasons.',
      worries: ['deposit'],
      why: {
        no: 'Without clear return rules, the landlord could keep your deposit for almost any reason or delay it for months.',
        unsure: 'Vague return rules leave room for arguments about when and why money is kept.'
      },
      ask: 'Could you please write in the contract how many days after I move out I get my deposit back and for which reasons part of it can be kept?'
    },
    {
      id: 'q3',
      text: 'Does the contract clearly list who pays for heating, water and electricity?',
      hint: 'Look for a utilities section; check if winter heating is named on its own.',
      worries: ['utilities', 'fees'],
      why: {
        no: 'Unclear utility costs can mean surprise bills, especially for heating in winter, which can be the biggest one.',
        unsure: 'If heating, water or electricity is not named, you might be asked to pay extra later.'
      },
      ask: 'Could you please confirm in writing which utilities, including winter heating, are included in the rent and which I pay myself?'
    },
    {
      id: 'q4',
      text: 'Is the notice period for ending the contract written down, and does it apply to both me and the landlord?',
      hint: 'Search for "notice", "termination" or "ending the contract".',
      worries: ['eviction'],
      why: {
        no: 'If notice is missing or only binds you, the landlord might ask you to leave quickly while you are stuck.',
        unsure: 'An unclear notice period can leave you unsure how much time you have to move out or leave.'
      },
      ask: 'Could you please confirm the notice period in the contract and that it is the same for both of us?'
    },
    {
      id: 'q5',
      text: 'Does the contract make it clear who pays for repairs, with the landlord covering normal wear and tear?',
      hint: 'Look for a "repairs" or "maintenance" section.',
      worries: ['repairs', 'fees'],
      why: {
        no: 'You could end up paying for things that break from normal use, like an old boiler or worn-out fittings.',
        unsure: 'If repair duties are vague, small problems can turn into arguments about who pays.'
      },
      ask: 'Could you please confirm that you cover repairs from normal wear and tear, and tell me who to contact when something breaks?'
    },
    {
      id: 'q6',
      text: 'Do we have move-in photos or an inventory list of the furniture and any existing damage?',
      hint: 'Check for an attached list or photos, often signed at the handover.',
      worries: ['deposit', 'repairs'],
      why: {
        no: 'Without proof of the starting condition, you may be blamed for damage that was already there.',
        unsure: 'If you are not sure the condition was recorded, take dated photos on day one to protect yourself.'
      },
      ask: 'Could we please go through the flat together and sign an inventory with photos of the furniture and any existing damage?'
    },
    {
      id: 'q7',
      text: 'Is the contract in a language I fully understand?',
      hint: 'Read the first page; if you need a translator for key parts, tick No or Not sure.',
      worries: ['fees', 'eviction'],
      why: {
        no: 'If you cannot read it, you might agree to rules or costs you did not notice.',
        unsure: 'Parts you only half understand can hide costs or duties, so get them checked before signing.'
      },
      ask: 'Could you please give me a version of the contract in English, or a translation of the key parts, before I sign?'
    },
    {
      id: 'q8',
      text: 'Does the contract say how and when the rent can go up?',
      hint: 'Look near the rent section for "rent change", "increase" or "indexation".',
      worries: ['fees', 'eviction'],
      why: {
        no: 'With no rules on rent rises, the price could jump in the middle of your studies.',
        unsure: 'Unclear rules on rent changes make it hard to plan your budget for the whole year.'
      },
      ask: 'Could you please write in the contract when the rent can change, by how much, and how much notice I will get?'
    }
  ],
  districts: [
    { id: 'senamiestis', name: 'Senamiestis', avg: 18.5 },
    { id: 'naujamiestis', name: 'Naujamiestis', avg: 17 },
    { id: 'uzupis', name: 'Užupis', avg: 17 },
    { id: 'zverynas', name: 'Žvėrynas', avg: 16.5 },
    { id: 'snipiskes', name: 'Šnipiškės', avg: 16.5 },
    { id: 'antakalnis', name: 'Antakalnis', avg: 14.5 },
    { id: 'zirmunai', name: 'Žirmūnai', avg: 14 },
    { id: 'baltupiai', name: 'Baltupiai', avg: 13 },
    { id: 'verkiai', name: 'Verkiai', avg: 13 },
    { id: 'jeruzale', name: 'Jeruzalė', avg: 12.5 },
    { id: 'seskine', name: 'Šeškinė', avg: 12.5 },
    { id: 'virsuliskes', name: 'Viršuliškės', avg: 12 },
    { id: 'lazdynai', name: 'Lazdynai', avg: 12 },
    { id: 'karoliniskes', name: 'Karoliniškės', avg: 12 },
    { id: 'pasilaiciai', name: 'Pašilaičiai', avg: 11.5 },
    { id: 'fabijoniskes', name: 'Fabijoniškės', avg: 11.5 },
    { id: 'justiniskes', name: 'Justiniškės', avg: 11.5 },
    { id: 'pilaite', name: 'Pilaitė', avg: 11 },
    { id: 'naujininkai', name: 'Naujininkai', avg: 10.5 }
  ],
  heatingTypes: ['Central', 'Gas', 'Electric', 'Geothermal / heat pump', 'Other'],
  buildingTypes: ['Brick (mūrinis)', 'Block (blokinis)', 'Monolithic', 'Wooden', 'Other'],
  flatTypes: [
    { id: 'flat', label: 'Flat' },
    { id: 'house', label: 'House' },
    { id: 'coliving', label: 'Co-living / room' }
  ],
  exampleFlat: {
    id: 'example',
    createdAt: '2026-12-09T08:00:00.000Z',
    isExample: true,
    photos: [],
    district: 'jeruzale',
    street: 'Maumedžių g. 25',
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
  }
};
