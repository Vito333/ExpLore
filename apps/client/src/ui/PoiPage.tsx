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
  const answered = text.quiz.filter((q) => progress.answers[q.id] !== undefined).length;

  return (
    <section className="poi">
      <button className="btn-ghost back" onClick={onBack}>
        ← {t('poi.back')}
      </button>

      <div className="poi-head">
        <h2>{text.title}</h2>
        <span className={progress.visited ? 'chip chip-good' : 'chip'}>
          {progress.visited ? `✓ ${t('poi.unlockedTag')}` : `🔒 ${t('poi.lockedTag')}`}
        </span>
      </div>

      {!progress.visited ? (
        <p className="notice">{t('poi.locked')}</p>
      ) : (
        <>
          <article className="card story">
            <p>{text.story}</p>
          </article>

          {!progress.storyViewed && (
            <button
              className="btn-primary"
              onClick={() => {
                void viewStory(poi).then(onChange);
              }}
            >
              {t('poi.read')}
            </button>
          )}

          {progress.storyViewed && (
            <>
              <h3 className="section-title">
                {t('poi.quizTitle')} · {answered}/{text.quiz.length}
              </h3>
              {text.quiz.map((q) => {
                const given = progress.answers[q.id];
                const ok = given === q.correctIndex;
                return (
                  <div key={q.id} className="card">
                    <p className="q">{q.question}</p>
                    <div className="options" role="group" aria-label={q.question}>
                      {q.options.map((opt, i) => {
                        const isRight = given !== undefined && i === q.correctIndex;
                        const isWrong = given === i && i !== q.correctIndex;
                        return (
                          <button
                            key={i}
                            className={`option${isRight ? ' is-correct' : ''}${isWrong ? ' is-wrong' : ''}`}
                            disabled={given !== undefined}
                            onClick={() => {
                              void answerQuestion(poi, q.id, i).then(onChange);
                            }}
                          >
                            {isRight ? '✓ ' : isWrong ? '✗ ' : ''}
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {given !== undefined && (
                      <p className={`feedback ${ok ? 'feedback-good' : 'feedback-bad'}`} role="status">
                        <strong>{ok ? t('quiz.correct') : t('quiz.wrong')}</strong> {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </>
          )}

          {progress.missionDone && (
            <p className="notice notice-good">
              <strong>{t('quiz.done')}</strong>
            </p>
          )}
        </>
      )}

      {poi.source && (
        <p className="source">
          {t('poi.source')}: {poi.source.name}
        </p>
      )}
    </section>
  );
}
