export type ClientStackParamList = {
  Home: undefined;
  Record: undefined;
  Review: undefined;
  Confirm: undefined;
  Missing: undefined;
  Matching: undefined;
  Matched: undefined;
  Tracker: { caseId: string };
};

export type LawyerStackParamList = {
  Cases: undefined;
  Detail: { caseId: string };
};
