// Valori da allineare con docs/regole-gioco.md (li decide Vito)
export const SCORE_RULES = {
  visit: 10,
  story: 5,
  quizCorrect: 10,
  mission: 20,
} as const;

// Controlli anti-baro lato server
export const MAX_SPEED_MPS = 17; // oltre questa velocità tra due visite = impossibile
export const MAX_ACCURACY_TOLERANCE_M = 50; // quanta imprecisione GPS perdoniamo
