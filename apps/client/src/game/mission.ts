export type MissionState =
  | 'locked'
  | 'available'
  | 'inProgress'
  | 'completed'
  | 'verified'
  | 'rejected';
export type MissionEvent = 'ENTER' | 'START' | 'COMPLETE' | 'VERIFIED' | 'REJECTED';

const TABLE: Record<MissionState, Partial<Record<MissionEvent, MissionState>>> = {
  locked: { ENTER: 'available' },
  available: { START: 'inProgress' },
  inProgress: { COMPLETE: 'completed' },
  completed: { VERIFIED: 'verified', REJECTED: 'rejected' },
  verified: {},
  rejected: {},
};

export function nextState(state: MissionState, event: MissionEvent): MissionState {
  return TABLE[state][event] ?? state; // evento non valido: si resta dov'è
}
