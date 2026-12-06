/** Stage numbers of the digital-arrest scam script (1 = first contact, 6 = money taken). */
export type StageNumber = 1 | 2 | 3 | 4 | 5 | 6;

export type FactId =
  | 'digital_arrest_not_real'
  | 'police_no_video'
  | 'no_agency_takes_money'
  | 'never_share_otp'
  | 'trai_never_disconnects'
  | 'courier_no_police'
  | 'no_screen_share';

export interface Fact {
  id: FactId;
  /** Plain-English truth that breaks the scammer's story. */
  text: string;
  /** Where the fact comes from, shown to the user and in the README. */
  source: string;
}

export interface Signal {
  id: string;
  /** Short chip label, written for a scared, non-technical reader. */
  label: string;
  /** Script stage this signal belongs to. 0 = a sign of a normal, legitimate call. */
  stage: StageNumber | 0;
  /** Lower-case phrases used by the offline keyword extractor. */
  keywords: string[];
  /**
   * A request, however it is worded: one of `verbs` followed within a few words
   * by one of `things` ("he asked for my OTP", "wants me to give OTP").
   */
  asks?: { verbs: string[]; things: string[] };
  /** The caller is claiming to be (or hands over to) an authority. */
  authority?: boolean;
  /** Something a real agency never does, by itself proof of a scam pattern. */
  contradiction?: FactId;
}

export interface Stage {
  number: StageNumber;
  name: string;
  /** What is happening at this stage, in one sentence. */
  meaning: string;
  /** Prediction of the scammer's next move after this stage. */
  next: string;
  /** Exact words the user can say. */
  sayThis: string;
}

export type Verdict = 'STOP' | 'CAUTION' | 'LOW_RISK' | 'NEED_INFO';

export interface RadarResult {
  verdict: Verdict;
  /** Furthest script stage reached, or null when no scam signal was found. */
  stage: StageNumber | null;
  stagesSeen: StageNumber[];
  /** What the scammer is likely to ask for next. */
  nextPrediction: string | null;
  /** Plain-English reasons, one per matched signal. */
  reasons: string[];
  /** Facts the caller's demands contradict. */
  facts: Fact[];
  sayThis: string;
  confidence: 'high' | 'medium' | 'low';
  /** Signal ids that drove the result (deduplicated, in catalogue order). */
  signalIds: string[];
}
