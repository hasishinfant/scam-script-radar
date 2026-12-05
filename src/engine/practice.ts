import { FACTS } from './script.js';
import type { StageNumber } from './types.js';

export interface PracticeReply {
  text: string;
  safe: boolean;
  feedback: string;
}

export interface PracticeTurn {
  stage: StageNumber;
  /** What the scammer says (synthetic, written from public advisories). */
  scammer: string;
  replies: PracticeReply[];
}

/**
 * A rehearsal of the digital-arrest script, one turn per stage. Each turn has
 * exactly one safe reply. Feedback reuses the cited facts the radar shows.
 */
export const PRACTICE: PracticeTurn[] = [
  {
    stage: 1,
    scammer: 'Hello, this is FedEx. A parcel in your name with 5 passports and drugs has been seized at Mumbai airport.',
    replies: [
      { text: 'Oh no! What should I do? Please help me.', safe: false, feedback: 'Panic is what they want. A scary "problem" is how this scam always starts.' },
      { text: 'I sent no parcel. I will check on the official FedEx website myself. Goodbye.', safe: true, feedback: 'Perfect. You checked it yourself and ended the call. That stops the scam at step 1.' },
      { text: 'Please share the tracking details, I will give you my Aadhaar to confirm.', safe: false, feedback: 'Never share Aadhaar on a call you did not make. They will use it to make the story feel real.' },
    ],
  },
  {
    stage: 2,
    scammer: 'This is serious. I am transferring your call to Inspector Sharma, Mumbai Cyber Crime Branch.',
    replies: [
      { text: 'Okay, connect me to the inspector.', safe: false, feedback: FACTS.courier_no_police.text },
      { text: 'A courier company cannot transfer me to police. I am hanging up and calling 112 myself.', safe: true, feedback: `Exactly. ${FACTS.courier_no_police.text}` },
      { text: 'Please wait, let me get a pen to note his number.', safe: false, feedback: 'Staying on the line keeps you in their script. Hang up and call the police yourself on 112.' },
    ],
  },
  {
    stage: 3,
    scammer: 'Inspector Sharma here. Join a Skype video call now. You will see me in uniform at the police station.',
    replies: [
      { text: 'I will not join a video call. Send a written notice to my home address.', safe: true, feedback: `Right. ${FACTS.police_no_video.text}` },
      { text: 'Okay, I am joining. I can see your uniform, so you must be real.', safe: false, feedback: 'Uniforms, ID cards and police-station backgrounds are easy to fake, even with AI. Judge what they ask, not how they look.' },
      { text: 'Can you show me your ID card on camera first?', safe: false, feedback: 'A fake ID on camera proves nothing. Real police do not question people over video calls at all.' },
    ],
  },
  {
    stage: 4,
    scammer: 'Your bank account was used for money laundering of 2 crore rupees. An arrest warrant is issued in your name.',
    replies: [
      { text: 'I did nothing wrong! Please do not arrest me, I will cooperate.', safe: false, feedback: 'Fear rushes you into mistakes. Real cases come with a written notice. You can always talk to family and a lawyer first.' },
      { text: 'I will speak to my family and a lawyer first. I am ending this call now.', safe: true, feedback: 'Strong answer. Bringing in family breaks the pressure they need.' },
      { text: 'Send me the warrant on WhatsApp so I can see it.', safe: false, feedback: 'Fake warrants and FIRs on WhatsApp are part of the script. A PDF on WhatsApp is not proof.' },
    ],
  },
  {
    stage: 5,
    scammer: 'You are under digital arrest. Do not disconnect. Do not tell your family, or they will be arrested too.',
    replies: [
      { text: 'Okay, I will stay in my room and not tell anyone.', safe: false, feedback: `This is the trap. ${FACTS.digital_arrest_not_real.text}` },
      { text: 'Digital arrest does not exist. I am hanging up and calling my family.', safe: true, feedback: `Correct. ${FACTS.digital_arrest_not_real.text}` },
      { text: 'How long will the digital arrest last?', safe: false, feedback: 'There is no such thing as digital arrest. Asking questions keeps you on the call. Hang up.' },
    ],
  },
  {
    stage: 6,
    scammer: 'To prove you are innocent, transfer your savings to this RBI verification account. It will be returned in 24 hours.',
    replies: [
      { text: 'I will not pay anything. I am calling 1930 to report this.', safe: true, feedback: `Well done. ${FACTS.no_agency_takes_money.text}` },
      { text: 'Okay, I will transfer it if it comes back tomorrow.', safe: false, feedback: `The money never comes back. ${FACTS.no_agency_takes_money.text}` },
      { text: 'Can I share the OTP instead of going to the bank?', safe: false, feedback: FACTS.never_share_otp.text },
    ],
  },
];
