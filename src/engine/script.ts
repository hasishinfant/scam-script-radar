import type { Fact, FactId, Signal, Stage, StageNumber } from './types.js';

/**
 * The digital-arrest scam script, as documented in I4C / MHA advisories and
 * Indian police case reports: bait -> fake officer -> fake proof -> fear ->
 * isolation -> money. Each stage carries a prediction of the scammer's next move.
 */
export const STAGES: Record<StageNumber, Stage> = {
  1: {
    number: 1,
    name: 'The bait',
    meaning: 'They scare you with a problem: a parcel, your SIM, your Aadhaar or your bank account.',
    next: 'They will "transfer" you to someone posing as police, CBI, customs or a cyber crime officer.',
    sayThis: 'I did not do anything wrong. I will check this myself on the official website. Goodbye.',
  },
  2: {
    number: 2,
    name: 'The fake officer',
    meaning: 'Someone now claims to be police, CBI, ED, customs, RBI or TRAI.',
    next: 'They will ask you to join a video call and show a uniform, an ID card or a police station.',
    sayThis: 'Tell me your name and police station. I will call the station on its official number myself.',
  },
  3: {
    number: 3,
    name: 'The fake proof',
    meaning: 'They show uniforms, ID cards, a police station or "official" papers to look real.',
    next: 'They will accuse you of a serious crime, like money laundering or drugs, and threaten arrest.',
    sayThis: 'Send the notice to my home address by post. I will visit the police station with my family.',
  },
  4: {
    number: 4,
    name: 'The fear',
    meaning: 'They say you are part of a crime and threaten arrest or jail.',
    next: 'They will say you are under "digital arrest" and must not hang up or tell anyone.',
    sayThis: 'I will speak to my family and a lawyer first. I am ending this call now.',
  },
  5: {
    number: 5,
    name: 'Cutting you off',
    meaning: 'They keep you on the call and stop you from talking to anyone.',
    next: 'They will ask you to move money to a "safe", "RBI" or "verification" account to clear your name.',
    sayThis: 'I am hanging up now and calling my family.',
  },
  6: {
    number: 6,
    name: 'Taking your money',
    meaning: 'They ask for money, an OTP, bank details or remote access to your phone.',
    next: 'If you pay once, they will ask for more again and again. The money will not come back.',
    sayThis: 'I will not pay or share anything. I am hanging up.',
  },
};

export const FACTS: Record<FactId, Fact> = {
  digital_arrest_not_real: {
    id: 'digital_arrest_not_real',
    text: 'There is no such thing as "digital arrest" in Indian law. Nobody can arrest you over a phone or video call.',
    source: 'Indian Cyber Crime Coordination Centre (I4C), Ministry of Home Affairs advisory',
  },
  police_no_video: {
    id: 'police_no_video',
    text: 'Police, CBI, ED and customs never question or arrest anyone over a WhatsApp or Skype video call.',
    source: 'I4C, Ministry of Home Affairs advisory',
  },
  no_agency_takes_money: {
    id: 'no_agency_takes_money',
    text: 'No police, CBI, ED, customs or RBI officer will ever ask you to transfer money. There is no "safe account" or "verification account".',
    source: 'I4C advisory and Reserve Bank of India',
  },
  never_share_otp: {
    id: 'never_share_otp',
    text: 'No bank, police or government officer will ever ask for your OTP, PIN or password.',
    source: 'Reserve Bank of India',
  },
  trai_never_disconnects: {
    id: 'trai_never_disconnects',
    text: 'TRAI does not call people to cut off their mobile numbers.',
    source: 'Telecom Regulatory Authority of India (TRAI) / Department of Telecommunications',
  },
  courier_no_police: {
    id: 'courier_no_police',
    text: 'Courier companies do not transfer your call to the police. This hand-over is a known scam trick.',
    source: 'I4C advisory on courier / parcel scams',
  },
  no_screen_share: {
    id: 'no_screen_share',
    text: 'No officer needs remote access to your phone. Apps like AnyDesk or screen sharing let scammers see your bank details.',
    source: 'Reserve Bank of India and CERT-In advisories',
  },
};

/** Words a victim uses to describe being asked for something. */
const ASKED = ['ask', 'asks', 'asked', 'asking', 'want', 'wants', 'wanted', 'need', 'needs', 'needed', 'demand', 'demands', 'demanded', 'give', 'share', 'tell', 'send', 'enter', 'read out', 'type'];

/** Catalogue of signals, in display order. Ids are stable and used by Gemini's response schema. */
export const SIGNALS: Signal[] = [
  // Stage 1: the bait
  {
    id: 'parcel_illegal',
    label: 'Says a parcel in your name has drugs or illegal items',
    stage: 1,
    keywords: ['parcel in your name', 'parcel in my name', 'parcel has been seized', 'parcel was seized', 'illegal parcel', 'illegal items', 'illegal consignment', 'drugs', 'mdma', 'contraband', 'passports'],
  },
  {
    id: 'sim_aadhaar_misuse',
    label: 'Says your SIM, phone number or Aadhaar is being misused',
    stage: 1,
    keywords: ['your aadhaar', 'aadhaar is being', 'aadhaar was used', 'aadhaar has been', 'aadhar is being', 'aadhar was used', 'sim card in your name', 'sim card in my name', 'your number is being used', 'misused', 'misuse of your', 'illegal activities'],
  },
  {
    id: 'number_disconnect',
    label: 'Says your phone number will be cut off soon',
    stage: 1,
    keywords: ['will be disconnected', 'number will be blocked', 'number will be suspended', 'within 2 hours', 'trai'],
    contradiction: 'trai_never_disconnects',
  },
  {
    id: 'account_problem',
    label: 'Says your bank account or KYC has a problem',
    stage: 1,
    keywords: ['kyc', 'account blocked', 'account will be frozen', 'account frozen', 'account suspended'],
  },
  // Stage 2: the fake officer
  {
    id: 'claims_authority',
    label: 'Says they are police, CBI, ED, customs, RBI or TRAI',
    stage: 2,
    keywords: ['police officer', 'from police', 'from the police', 'is police', 'am police', 'police here', 'police will', 'police department', 'mumbai police', 'delhi police', 'cyber police', 'cbi', 'enforcement directorate', 'ed officer', 'customs', 'narcotics', 'ncb', 'cyber cell', 'crime branch', 'rbi officer', 'officer', 'inspector'],
    authority: true,
  },
  {
    id: 'transfer_to_officer',
    label: 'Transferred your call to an "officer"',
    stage: 2,
    keywords: ['transferring', 'connecting you', 'connect you to', 'transfer your call', 'senior officer'],
    authority: true,
  },
  // Stage 3: the fake proof
  {
    id: 'video_call',
    label: 'Wants you on a WhatsApp or Skype video call',
    stage: 3,
    keywords: ['video call', 'skype', 'whatsapp video', 'camera on', 'switch on your camera'],
  },
  {
    id: 'shows_uniform',
    label: 'Shows a uniform, ID card or police station',
    stage: 3,
    keywords: ['uniform', 'badge', 'police id', 'showed his id', 'showed me his id', 'showed an id'],
  },
  {
    id: 'sends_documents',
    label: 'Sent an arrest warrant, FIR or court order',
    stage: 3,
    keywords: ['warrant', 'court order', 'legal notice', 'arrest notice', 'police notice', 'fir against', 'fir registered', 'fir number', 'case number'],
  },
  // Stage 4: the fear
  {
    id: 'accuses_crime',
    label: 'Says you are involved in money laundering, drugs or another crime',
    stage: 4,
    keywords: ['money laundering', 'hawala', 'case registered', 'you are involved', 'your name is involved', 'involved in a case', 'criminal case', 'terror funding', 'terrorist funding', 'trafficking'],
  },
  {
    id: 'threatens_arrest',
    label: 'Threatens arrest, jail or police coming to your home',
    stage: 4,
    keywords: ['arrest you', 'will be arrested', 'go to jail', 'sent to jail', 'put you in jail', 'police will come', 'non-bailable'],
  },
  // Stage 5: cutting you off
  {
    id: 'digital_arrest',
    label: 'Says you are under "digital arrest"',
    stage: 5,
    keywords: ['digital arrest', 'digitally arrested', 'under surveillance'],
    contradiction: 'digital_arrest_not_real',
  },
  {
    id: 'stay_on_call',
    label: 'Tells you not to hang up or to keep the camera on',
    stage: 5,
    keywords: ["don't hang up", 'do not hang up', "don't disconnect", 'do not disconnect', 'stay on the call', 'keep the camera', 'keep camera on', 'keep your camera on'],
  },
  {
    id: 'keep_secret',
    label: 'Tells you not to tell your family or anyone',
    stage: 5,
    keywords: ["don't tell anyone", 'do not tell anyone', 'not to tell anyone', 'must not tell', "don't tell your family", 'do not tell your family', "don't tell my family", 'not tell my family', 'not tell your family', 'keep this secret', 'keep this confidential', 'keep it confidential', 'nobody should know', 'national secret'],
  },
  {
    id: 'stay_alone',
    label: 'Tells you to go to a room alone or lock the door',
    stage: 5,
    keywords: ['lock the door', 'room alone', 'go to a room', 'stay alone', 'sit alone'],
  },
  // Stage 6: taking your money
  {
    id: 'transfer_money',
    label: 'Asks you to transfer money (to a "safe" account, for "verification", bail or a fine)',
    stage: 6,
    keywords: [
      'transfer money', 'transfer the money', 'transfer your money', 'transfer funds', 'transfer the amount',
      'send money', 'safe account', 'rbi account', 'verification account', 'secret account',
      'bail amount', 'pay a fine', 'pay the fine', 'pay a penalty', 'pay the penalty', 'break your fd', 'break your fixed deposit',
    ],
    asks: {
      verbs: [...ASKED, 'pay', 'transfer', 'move', 'deposit'],
      things: ['fine', 'penalty', 'bail', 'savings', 'safe account', 'secure account', 'rbi', 'verification account', 'money', 'amount', 'funds', 'fd', 'fixed deposit', 'rupees', 'lakh', 'lakhs'],
    },
    contradiction: 'no_agency_takes_money',
  },
  {
    id: 'share_otp',
    label: 'Asks for an OTP, PIN or password',
    stage: 6,
    keywords: ['share the otp', 'share your otp', 'share otp', 'tell me the otp', 'tell the otp', 'give the otp', 'give me the otp', 'send the otp', 'read the otp', 'read out the otp', 'what is the otp', 'share the o.t.p', 'share your pin', 'tell me your pin', 'enter your pin', 'enter your upi pin', 'your password', 'share the password', 'cvv'],
    asks: { verbs: ASKED, things: ['otp', 'o.t.p', 'pin', 'password', 'cvv', 'one time password'] },
    contradiction: 'never_share_otp',
  },
  {
    id: 'share_bank_details',
    label: 'Asks for bank, Aadhaar or PAN details or your balance',
    stage: 6,
    keywords: ['account number', 'bank details', 'pan card', 'pan number', 'aadhaar number', 'tell me your balance', 'your account balance', 'how much balance', 'check your balance'],
    asks: { verbs: ASKED, things: ['aadhaar', 'aadhar', 'pan', 'bank details', 'account details', 'account number', 'card number', 'card details', 'balance'] },
  },
  {
    id: 'install_app',
    label: 'Asks you to install an app or share your screen',
    stage: 6,
    keywords: ['anydesk', 'teamviewer', 'screen share', 'share your screen', 'install the app', 'install this app', 'install an app', 'download this app', 'apk'],
    asks: { verbs: ['install', 'download'], things: ['anydesk', 'teamviewer', 'quicksupport', 'apk', 'this app', 'an app', 'their app', 'screen sharing'] },
    contradiction: 'no_screen_share',
  },
  // Stage 0: signs of a normal call
  {
    id: 'confirm_own_payment',
    label: 'They only asked me to confirm a payment I made myself',
    stage: 0,
    keywords: [],
  },
  {
    id: 'asked_nothing',
    label: 'They did not ask for money, OTP or any details',
    stage: 0,
    keywords: [],
  },
];

export const SIGNAL_IDS: string[] = SIGNALS.map((s) => s.id);

const SIGNAL_BY_ID = new Map(SIGNALS.map((s) => [s.id, s]));

export function getSignal(id: string): Signal | undefined {
  return SIGNAL_BY_ID.get(id);
}

/** Ways to check a claim through official channels, never through a number the caller gives. */
export const VERIFY_STEPS: string[] = [
  'Hang up. Then call the police station, bank or courier using a number from its official website or the back of your card.',
  'Real police send notices in writing or come in person. They do not do it on video calls.',
  'Talk to a family member or friend before you do anything.',
  'Report the call on Sanchar Saathi "Chakshu" (sancharsaathi.gov.in).',
];

/** Questions a real official can answer but a scammer will avoid. */
export const CALLER_CHALLENGES: string[] = [
  'Ask: "What is your full name, rank and police station? I will call the station myself." A real officer will agree.',
  'Ask them to send the notice by post to your home address.',
  'On video, ask them to turn their head fully to the side or wave a hand in front of their face. AI fake faces often glitch. This is a hint, not proof.',
];
