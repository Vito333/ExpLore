export const DOMAIN_EVENTS = [
  'PoiEntered',
  'StoryViewed',
  'QuizAnswered',
  'MissionCompleted',
  'ScoreChanged',
  'TeamChallengeCompleted',
] as const;

export type DomainEventName = (typeof DOMAIN_EVENTS)[number];
