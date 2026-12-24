import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Loader2 } from 'lucide-react';
import { generatePowerPointDeck } from '../exporters/pptxDeckGenerator';
import type { SubmissionMetadata } from '../exporters/submissionMeta';
import { CLINICAL_PRESETS } from '../ml/fairnessEngine';
import type { FairnessPipelineOutput } from '../ml/types';

interface PresentationPreviewViewProps {
  pipeline: FairnessPipelineOutput;
  meta: SubmissionMetadata;
}

const pct = (v: number) => `${(v * 100).toFixed(1)}%`;

interface SlideSpec {
  num: number;
  kicker: string;
  title: string;
  bullets: string[];
  highlight?: string;
  isCover?: boolean;
}

export const PresentationPreviewView: React.FC<PresentationPreviewViewProps> = ({
  pipeline,
  meta,
}) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [exporting, setExporting] = useState(false);

  const { eda, models, sweeps, requirements } = pipeline;
  const baseline = models.find((m) => m.id === 'baseline')!;
  const champion = models.find((m) => m.isChampion)!;
  const smoteSweep = sweeps.find((s) => s.modelId === 'smote')!;
  const hybridSweep = sweeps.find((s) => s.modelId === 'hybrid_sampling')!;
  const inSweep = sweeps.find((s) => s.modelId === 'in_processing')!;
  const postSweep = sweeps.find((s) => s.modelId === 'post_processing')!;
  const demoPreset = CLINICAL_PRESETS[0];
  const demoBase = pipeline.predict(demoPreset.input, 'baseline');
  const demoChamp = pipeline.predict(demoPreset.input, 'champion');

  const slides: SlideSpec[] = [
    {
      num: 1,
      kicker: meta.courseName,
      title: `${meta.systemName} — ${meta.projectTitle}`,
      bullets: [
        `מגישים: ${meta.studentNames} · ת.ז.: ${meta.studentIds}`,
        `מרצה: ${meta.lecturerName} · תאריך הגשה: ${meta.submissionDate}`,
        `קישור למערכת החיה: ${meta.systemUrl}`,
      ],
      isCover: true,
    },
    {
      num: 2,
      kicker: 'שלב א׳ · הבעיה הרפואית והצד האתי',
      title: 'חיזוי אירוע מוחי: מה מסוכן יותר — FN או FP ולמה?',
      bullets: [
        'False Negative (FN) מסוכן בהרבה מ-FP: החמצת חולה בסיכון לשבץ עלולה להסתיים במוות או בנכות נוירולוגית בלתי הפיכה.',
        'False Positive (FP) כרוך בעלות נמוכה והפיכה (בדיקות דם, לחץ דם ופגישת רופא משפחה), אך נגביל אותו בדרישת Accuracy ≥ 85%.',
        'מטופלים מתחת לגיל 65 (' + `${eda.byAgeGroup[0].totalPct}% מהמאגר אך רק ${eda.byAgeGroup[0].shareOfStrokesPct}% מהשבצים), נשים ותושבי אזורים כפריים נפגעים ראשונים מהטיות המודל.`,
      ],
      highlight: 'מטרת הפרויקט: השגת דיוק גבוה (≥85%) לצד הגנה קלינית שוויונית לכלל האוכלוסיות.',
    },
    {
      num: 3,
      kicker: 'שלב א׳ · מאגר הנתונים',
      title: 'Kaggle Stroke Prediction Dataset והחלוקות הדמוגרפיות שנבחרו',
      bullets: [
        `מאגר ציבורי: N = ${eda.totalRecords.toLocaleString('he-IL')} מטופלים · שכיחות שבץ ${eda.positiveRatePct}% (${eda.positiveCount} מקרים, יחס 1:${eda.imbalanceRatio}).`,
        `פיצול מרובד 80/20 (${eda.trainSize.toLocaleString('he-IL')} אימון / ${eda.testSize.toLocaleString('he-IL')} בדיקה) + 2 אינטראקציות מטבוליות-וסקולריות ללא Data Leakage.`,
        `חלוקה 1 — קבוצת גיל: מתחת לגיל 65 (${eda.byAgeGroup[0].totalPct}%) מול 65+ (${eda.byAgeGroup[1].totalPct}%).`,
        `חלוקה 2 — מגדר: נשים (${eda.byGender[0].totalPct}%) מול גברים (${eda.byGender[1].totalPct}%).`,
        `חלוקה 3 — אזור מגורים: כפרי (${eda.byResidence[0].totalPct}%) מול עירוני (${eda.byResidence[1].totalPct}%).`,
      ],
    },
    {
      num: 4,
      kicker: 'שלב א׳ · ניתוח ראשוני (EDA Visualizations)',
      title: 'חוסר איזון חריף וייצוג חסר בנתונים הגולמיים',
      bullets: [
        `יחס חוסר איזון קיצוני של 1:${eda.imbalanceRatio} (${eda.positiveCount} חיוביים מול ${eda.negativeCount.toLocaleString('he-IL')} שליליים).`,
        `פער גיל בולט: קבוצת <65 מהווה ${eda.byAgeGroup[0].totalPct}% מהמאגר אך רק ${eda.byAgeGroup[0].shareOfStrokesPct}% ממקרי השבץ.`,
        `גיל ממוצע בשבץ: ${eda.avgAgeStroke} מול ${eda.avgAgeNoStroke}; גלוקוז ממוצע: ${eda.avgGlucoseStroke} מול ${eda.avgGlucoseNoStroke} mg/dL.`,
      ],
      highlight: 'בקובץ ה-PowerPoint המיוצא משובץ בשקף זה גרף עמודות מובנה של ה-EDA.',
    },
    {
      num: 5,
      kicker: 'שלב ב׳ · דרישות סף ומדדי הוגנות',
      title: `דרישות המודל המחייבות: דיוק ≥ ${pct(requirements.minAccuracy)} + מדדי הוגנות`,
      bullets: [
        `דרישה 1 (ביצועים): Accuracy ≥ ${pct(requirements.minAccuracy)} — בקרת התראות שווא ואמינות קלינית.`,
        `דרישה 2 (ביצועים): Recall (TPR) ≥ ${pct(requirements.minRecall)} — מניעת פרדוקס הדיוק וצמצום FN.`,
        `דרישה 3 (הוגנות 1): Equal Opportunity Gap (Max ΔTPR) ≤ ${pct(requirements.maxEqualOpportunityGap)} במגדר ובאזור מגורים (לצד ניטור קבוצת גיל).`,
        `דרישה 4 (הוגנות 2): Disparate Impact (DI) ≥ ${requirements.minDisparateImpact.toFixed(2)} במגדר ובאזור מגורים (כלל 80%).`,
      ],
      highlight: 'רק מודל העומד ב-100% מארבע הדרישות מאושר להטמעה במערכת.',
    },
    {
      num: 6,
      kicker: 'שלב ב׳ · תוצאות מודל הבסיס',
      title: 'מודל הבסיס (Baseline): מטריצת בלבול, נתוני סיווג והטיה',
      bullets: [
        `מטריצת בלבול (N=${eda.testSize.toLocaleString('he-IL')}): TP=${baseline.overall.confusion.tp}, FN=${baseline.overall.confusion.fn} (החמצות!), FP=${baseline.overall.confusion.fp}, TN=${baseline.overall.confusion.tn}.`,
        `מדדי סיווג: Accuracy=${pct(baseline.overall.accuracy)}, Precision=${pct(baseline.overall.precision)}, Recall=${pct(baseline.overall.recall)} (FAIL!), F1=${pct(baseline.overall.f1)}, AUC=${pct(baseline.overall.rocAuc)}.`,
        `מדדי הוגנות: ΔTPR גיל=${pct(baseline.fairness.ageGroup.equalOpportunityGap)} (FAIL), ΔTPR מגורים=${pct(baseline.fairness.residenceType.equalOpportunityGap)} (FAIL), DI מגדר=${baseline.fairness.gender.disparateImpact.toFixed(2)} (FAIL).`,
      ],
      highlight: 'בקובץ ה-PowerPoint משובצים בשקף זה גם טבלת מטריצת בלבול וגם גרף TPR מול FNR.',
    },
    {
      num: 7,
      kicker: 'שלב ג׳ · Pre-processing וניסויי פרמטרים (1/3)',
      title: 'Pre-processing: טבלאות ביצועים עבור ערכי SMOTE ו-Undersampling שונים',
      bullets: [
        `SMOTE (4 יחסים): ${smoteSweep.trials.map((t) => `${t.paramLabel} → Acc ${pct(t.accuracy)}, Rec ${pct(t.recall)}, ΔTPR גיל ${pct(t.ageEopGap)}`).join(' | ')}.`,
        `Hybrid Sampling (4 שיעורי Undersampling): ${hybridSweep.trials.map((t) => `${t.paramLabel} → Acc ${pct(t.accuracy)}, Rec ${pct(t.recall)}, DI מגדר ${t.genderDI.toFixed(2)}`).join(' | ')}.`,
        'מסקנה: שיטות Pre-processing שומרות על Accuracy > 90%, אך אף ערך אינו עומד בו-זמנית בכל מדדי ה-ΔTPR וה-DI.',
      ],
    },
    {
      num: 8,
      kicker: 'שלב ג׳ · In-processing ו-Post-processing (2/3)',
      title: 'טבלאות ביצועים עבור ערכי λ שונים (In-proc) וספי החלטה τ (Post-proc)',
      bullets: [
        `In-processing (4 משקלי w_FN): ${inSweep.trials.map((t) => `${t.paramLabel} → Acc ${pct(t.accuracy)}, Rec ${pct(t.recall)}, ΔTPR מגדר ${pct(t.genderEopGap)}, DI מגדר ${t.genderDI.toFixed(2)}`).join(' | ')}.`,
        `Post-processing (4 יעדי כיול τ): ${postSweep.trials.map((t) => `${t.paramLabel} → Acc ${pct(t.accuracy)}, Rec ${pct(t.recall)}, ΔTPR מגדר ${pct(t.genderEopGap)}`).join(' | ')}.`,
        'תובנה: אף שיטה בודדת אינה משיגה יחד Accuracy ≥ 85%, Recall ≥ 50%, ΔTPR ≤ 8% ו-DI ≥ 0.80 — נדרש שילוב In-processing + כיול ספי קוהורטים.',
      ],
    },
    {
      num: 9,
      kicker: 'שלב ג׳ · השוואה אנליטית מסכמת (3/3)',
      title: 'השוואת כל 6 המודלים (לפי הערך הנבחר לכל שיטה) מול דרישות הסף',
      bullets: models.map(
        (m) =>
          `${m.shortNameHe} (${m.selectedParamHe}): Acc ${pct(m.overall.accuracy)} · Rec ${pct(m.overall.recall)} · ΔTPR גיל ${pct(m.fairness.ageGroup.equalOpportunityGap)} · DI מגדר/מגורים ${m.fairness.gender.disparateImpact.toFixed(2)}/${m.fairness.residenceType.disparateImpact.toFixed(2)} → ${m.requirements.meetsAll ? 'PASS' : 'FAIL'}`
      ),
    },
    {
      num: 10,
      kicker: 'שלב ג׳ · תוצאות המודל המנצח בערך הספציפי הנבחר',
      title: `המודל הסופי (${champion.selectedParamHe}): מטריצת בלבול + 100% PASS`,
      bullets: [
        `מטריצת בלבול (N=${eda.testSize.toLocaleString('he-IL')}): TP=${champion.overall.confusion.tp}, FN=${champion.overall.confusion.fn} (ירידה מ-${baseline.overall.confusion.fn} בבסיס!), FP=${champion.overall.confusion.fp}, TN=${champion.overall.confusion.tn}.`,
        `מדדי סיווג: Accuracy=${pct(champion.overall.accuracy)} (PASS ≥${pct(requirements.minAccuracy)}), Recall=${pct(champion.overall.recall)} (PASS ≥${pct(requirements.minRecall)}), Precision=${pct(champion.overall.precision)}, F1=${pct(champion.overall.f1)}, ROC-AUC=${pct(champion.overall.rocAuc)}.`,
        `מדדי הוגנות: ΔTPR מגדר=${pct(champion.fairness.gender.equalOpportunityGap)}, מגורים=${pct(champion.fairness.residenceType.equalOpportunityGap)} (כולם ≤${pct(requirements.maxEqualOpportunityGap)} PASS) · ΔTPR גיל=${pct(champion.fairness.ageGroup.equalOpportunityGap)} (סיכון ביולוגי).`,
        `Disparate Impact: מגדר=${champion.fairness.gender.disparateImpact.toFixed(2)}, מגורים=${champion.fairness.residenceType.disparateImpact.toFixed(2)} (כולם ≥0.80 PASS).`,
      ],
      highlight: 'המודל היחיד שעובר את כל 4 מבחני הקבלה במקביל, ללא יצירת חולים סינתטיים.',
    },
    {
      num: 11,
      kicker: 'שלב ד׳ · תוכנה עובדת והדגמת מסך',
      title: 'ארכיטקטורת EquiStroke AI והדגמת חיזוי חי ושקיפות (XAI)',
      bullets: [
        '5 שכבות: ממשק קליני (React/TS) → נרמול + אינטראקציות → מודל In-processing (w=0.35×IR) → כיול ספי קוהורט (יעד τ=54%) → מנוע שקיפות Linear SHAP.',
        `מקרה מבחן חי: ${demoPreset.titleHe} — גיל ${demoPreset.input.age}, יתר לחץ דם, גלוקוז ${demoPreset.input.avgGlucoseLevel.toFixed(1)} mg/dL, BMI ${demoPreset.input.bmi.toFixed(1)}.`,
        `מודל הבסיס מחמיץ אותה (${pct(demoBase.probability)} < ${pct(demoBase.thresholdUsed)} → ללא התראה), בעוד המודל הסופי מתריע (${pct(demoChamp.probability)} ≥ סף ${pct(demoChamp.thresholdUsed)}) ומסביר לרופא כל גורם סיכון.`,
      ],
    },
    {
      num: 12,
      kicker: 'סיכום ומסקנות',
      title: 'תובנות מרכזיות, מגבלות והמלצות להטמעה בעולם האמיתי',
      bullets: [
        `ניתן להשיג גם דיוק גבוה (${pct(champion.overall.accuracy)} ≥ 85%) וגם הוגנות מלאה — אך רק באמצעות בדיקת פרמטרים מסודרת ושילוב In-processing + Post-processing.`,
        'מגבלות: היעדר מדדי מעבדה משלימים (LDL, אק״ג, לחץ דם סיסטולי רציף) וצורך בסינון קליני אנושי.',
        'המלצות: פריסת Human-in-the-Loop בלבד, ניטור רבעוני של Data Drift ופערי ΔTPR/DI, ותיקוף מקומי לפני שימוש קליני.',
      ],
    },
  ];

  const activeSlide = slides[currentIdx];

  const handleDownloadPptx = async () => {
    setExporting(true);
    try {
      await generatePowerPointDeck(pipeline, meta);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-5 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5">
            <span>תוצר הגשה #3</span>
            <span aria-hidden="true">·</span>
            <span>מצגת להגנה ולשיפוט (12 שקפים כולל טבלאות Sweep ומטריצות בלבול)</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            תצוגה מקדימה של מצגת הפרויקט
          </h1>
        </div>
        <button
          type="button"
          onClick={handleDownloadPptx}
          disabled={exporting}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
        >
          {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          <span>הורד מצגת PowerPoint (.pptx)</span>
        </button>
      </div>

      <div
        className={`rounded-xl border border-slate-200 overflow-hidden shadow-xs aspect-[16/9] max-h-[540px] w-full flex flex-col justify-between p-8 sm:p-12 ${
          activeSlide.isCover ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'
        }`}
      >
        <div>
          <div
            className={`text-xs sm:text-sm font-semibold ${
              activeSlide.isCover ? 'text-teal-300' : 'text-teal-700'
            }`}
          >
            שקף {activeSlide.num} מתוך 12 · {activeSlide.kicker}
          </div>
          <h2
            className={`mt-3 font-bold tracking-tight leading-snug ${
              activeSlide.isCover ? 'text-2xl sm:text-4xl text-white' : 'text-xl sm:text-3xl text-slate-900'
            }`}
          >
            {activeSlide.title}
          </h2>
          <div
            className={`mt-4 h-px w-full ${activeSlide.isCover ? 'bg-teal-700/70' : 'bg-slate-200'}`}
          />
          <ul className="mt-5 space-y-2.5">
            {activeSlide.bullets.map((b, i) => (
              <li
                key={i}
                className={`text-xs sm:text-sm leading-relaxed flex items-start gap-2.5 ${
                  activeSlide.isCover ? 'text-slate-200' : 'text-slate-700'
                }`}
              >
                <span
                  className={`font-bold shrink-0 ${
                    activeSlide.isCover ? 'text-teal-400' : 'text-teal-700'
                  }`}
                >
                  •
                </span>
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          {activeSlide.highlight ? (
            <div
              className={`text-xs sm:text-sm font-medium ${
                activeSlide.isCover ? 'text-teal-200' : 'text-teal-800'
              }`}
            >
              {activeSlide.highlight}
            </div>
          ) : (
            <div />
          )}
          <div className="text-xs font-mono-num shrink-0 text-slate-400">
            EquiStroke AI · {activeSlide.num} / 12
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white border border-slate-200 rounded-lg p-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            disabled={currentIdx === 0}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md disabled:opacity-40 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
            <span>שקף קודם</span>
          </button>
          <button
            type="button"
            onClick={() => setCurrentIdx((i) => Math.min(slides.length - 1, i + 1))}
            disabled={currentIdx === slides.length - 1}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md disabled:opacity-40 transition-colors"
          >
            <span>שקף הבא</span>
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {slides.map((s, idx) => (
            <button
              key={s.num}
              type="button"
              onClick={() => setCurrentIdx(idx)}
              className={`w-8 h-8 rounded-md text-xs font-mono-num font-semibold transition-colors ${
                idx === currentIdx
                  ? 'bg-teal-700 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {s.num}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
