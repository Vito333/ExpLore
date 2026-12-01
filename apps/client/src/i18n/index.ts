import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const resources = {
  it: {
    translation: {
      'tab.map': 'Mappa',
      'tab.ranking': 'Classifica',
      'tab.profile': 'Profilo',
      'consent.title': 'Prima di iniziare',
      'consent.fallback': 'Useremo la tua posizione solo mentre giochi, per sbloccare i luoghi.',
      'consent.nickname': 'Soprannome',
      'consent.team': 'Nome della squadra',
      'consent.start': 'Inizia a giocare',
      'consent.error': 'Registrazione non riuscita: serve la connessione.',
      'poi.locked': 'Raggiungi il luogo per sbloccare il racconto e il quiz.',
      'poi.read': 'Ho letto il racconto',
      'poi.back': 'Indietro',
      'quiz.correct': 'Giusto!',
      'quiz.wrong': 'Sbagliato.',
      'quiz.done': 'Missione completata! Punti in attesa di conferma.',
      'unlocked': 'Sbloccato: {{title}}',
      'points.provisional': 'Punti provvisori',
      'points.official': 'Punti ufficiali',
      'pending': 'Azioni da inviare',
      'ranking.stale': 'Dati non aggiornati (sei offline).',
      'profile.delete': 'Cancella i miei dati',
      'profile.deleteConfirm': 'Vuoi cancellare account e dati? Non si può annullare.',
      'dev.simulate': 'Simula arrivo a',
    },
  },
  en: {
    translation: {
      'tab.map': 'Map',
      'tab.ranking': 'Ranking',
      'tab.profile': 'Profile',
      'consent.title': 'Before you start',
      'consent.fallback': 'We use your location only while you play, to unlock places.',
      'consent.nickname': 'Nickname',
      'consent.team': 'Team name',
      'consent.start': 'Start playing',
      'consent.error': 'Registration failed: a connection is required.',
      'poi.locked': 'Reach the place to unlock the story and the quiz.',
      'poi.read': 'I have read the story',
      'poi.back': 'Back',
      'quiz.correct': 'Correct!',
      'quiz.wrong': 'Wrong.',
      'quiz.done': 'Mission complete! Points awaiting confirmation.',
      'unlocked': 'Unlocked: {{title}}',
      'points.provisional': 'Provisional points',
      'points.official': 'Official points',
      'pending': 'Actions to send',
      'ranking.stale': 'Outdated data (you are offline).',
      'profile.delete': 'Delete my data',
      'profile.deleteConfirm': 'Delete your account and data? This cannot be undone.',
      'dev.simulate': 'Simulate arrival at',
    },
  },
};

void i18n.use(initReactI18next).init({
  resources,
  lng: navigator.language.startsWith('it') ? 'it' : 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

export default i18n;
