import i18n from 'i18next';

// Testi aggiunti per la nuova grafica (si sommano a quelli già presenti in ./index.ts)
i18n.addResourceBundle(
  'it',
  'translation',
  {
    'app.tagline': 'Scopri Bari camminando: sblocca storie, rispondi ai quiz e gioca in squadra.',
    'map.title': 'Luoghi da scoprire',
    'map.progress': '{{visited}} di {{total}} luoghi visitati',
    'poi.lockedTag': 'Da raggiungere',
    'poi.unlockedTag': 'Sbloccato',
    'poi.source': 'Fonte',
    'poi.quizTitle': 'Metti alla prova ciò che hai letto',
    'ranking.title': 'Classifica delle squadre',
    'ranking.empty': 'Ancora nessuna squadra in classifica.',
    'ranking.points': 'punti',
    'profile.title': 'Il tuo profilo',
    'profile.language': 'Lingua',
    'profile.account': 'Account e dati',
    'toast.close': 'Chiudi il messaggio',
  },
  true,
  false,
);
i18n.addResourceBundle(
  'en',
  'translation',
  {
    'app.tagline': 'Discover Bari on foot: unlock stories, answer quizzes and play as a team.',
    'map.title': 'Places to discover',
    'map.progress': '{{visited}} of {{total}} places visited',
    'poi.lockedTag': 'To reach',
    'poi.unlockedTag': 'Unlocked',
    'poi.source': 'Source',
    'poi.quizTitle': 'Test what you have read',
    'ranking.title': 'Team ranking',
    'ranking.empty': 'No team in the ranking yet.',
    'ranking.points': 'points',
    'profile.title': 'Your profile',
    'profile.language': 'Language',
    'profile.account': 'Account and data',
    'toast.close': 'Close the message',
  },
  true,
  false,
);
