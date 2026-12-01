import { useTranslation } from 'react-i18next';
import type { Lang, Poi } from '../content/types';
import { answerQuestion, viewStory } from '../game/actions';
import type { PoiProgress } from '../game/progress';

interface Props {
  poi: Poi;
  progress: PoiProgress;
  lang: Lang;
  onChange: () => void;
  onBack: () => void;
}

export default function PoiPage({ poi, progress, lang, onChange, onBack }: Props) {
  const { t } = useTranslation();
  const text = poi.i18n[lang];

  return (
    <section>
      <button onClick={onBack}>← {t('poi.back')}</button>
      <h2>{text.title}</h2>
      {!progress.visited ? (
        <p>{t('poi.locked')}</p>
      ) : (
        <>
          <p>{text.story}</p>
          {!progress.storyViewed && (
            <button
              onClick={() => {
                void viewStory(poi).then(onChange);
              }}
            >
              {t('poi.read')}
            </button>
          )}
          {progress.storyViewed &&
            text.quiz.map((q) => {
              const given = progress.answers[q.id];
              return (
                <div key={q.id} style={{ marginTop: 16 }}>
                  <strong>{q.question}</strong>
                  <div style={{ display: 'grid', gap: 6, marginTop: 6 }}>
                    {q.options.map((opt, i) => (
                      <button
                        key={i}
                        disabled={given !== undefined}
                        onClick={() => {
                          void answerQuestion(poi, q.id, i).then(onChange);
                        }}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                  {given !== undefined && (
                    <p>
                      {given === q.correctIndex ? t('quiz.correct') : t('quiz.wrong')} {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          {progress.missionDone && <p><strong>{t('quiz.done')}</strong></p>}
        </>
      )}
      {poi.source && <small>Fonte: {poi.source.name}</small>}
    </section>
  );
}
