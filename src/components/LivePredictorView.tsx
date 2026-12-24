import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, CheckCircle2, RotateCcw, ShieldAlert } from 'lucide-react';
import { CLINICAL_PRESETS } from '../ml/fairnessEngine';
import type {
  EvaluatedModel,
  ModelId,
  PatientInput,
  PredictionResult,
  SmokingStatus,
  WorkType,
} from '../ml/types';

interface LivePredictorViewProps {
  models: EvaluatedModel[];
  predict: (input: PatientInput, modelId: ModelId) => PredictionResult;
}

export const LivePredictorView: React.FC<LivePredictorViewProps> = ({ models, predict }) => {
  const [input, setInput] = useState<PatientInput>(CLINICAL_PRESETS[0].input);
  const [activeModelId, setActiveModelId] = useState<ModelId>('champion');

  const activeResult = useMemo(() => predict(input, activeModelId), [input, activeModelId, predict]);
  const baselineResult = useMemo(() => predict(input, 'baseline'), [input, predict]);

  const biasDivergence = activeResult.predictedStroke !== baselineResult.predictedStroke;

  const shapChartData = activeResult.contributions.slice(0, 8).map((c) => ({
    name: c.labelHe,
    contribution: c.contribution,
    rawValue: c.rawValueDisplay,
  }));

  const updateField = <K extends keyof PatientInput>(key: K, value: PatientInput[K]) => {
    setInput((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
          <span>שלב ד׳</span>
          <span aria-hidden="true">·</span>
          <span>מערכת תומכת החלטה קלינית בזמן אמת</span>
          <span aria-hidden="true">·</span>
          <span>שקיפות והסבריות (Explainability)</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          חיזוי סיכון לשבץ מוחי ותצוגת שקיפות אלגוריתמית
        </h1>
        <p className="mt-2 max-w-3xl text-sm sm:text-base text-slate-600 leading-relaxed">
          הזינו נתוני מטופל או בחרו באחד ממקרי המבחן הקליניים לקבלת הערכת סיכון מיידית מהמודל
          המנצח ({models.find((m) => m.isChampion)?.selectedParamHe}), כולל השוואה חיה למודל הבסיס
          המוטה ופירוט תרומת כל מאפיין להחלטה (Linear SHAP Attribution).
        </p>
        {(() => {
          const champ = models.find((m) => m.isChampion);
          if (!champ) return null;
          return (
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600">
              <span className="font-semibold text-teal-800">
                מודל מוטמע מאושר (עומד בכל הדרישות):
              </span>
              <span className="font-mono-num">
                Accuracy {(champ.overall.accuracy * 100).toFixed(1)}% (≥85%)
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">
                Recall {(champ.overall.recall * 100).toFixed(1)}%
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">
                Max ΔTPR {(champ.requirements.maxEopGap * 100).toFixed(1)}% (≤8%)
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">
                Min DI {champ.requirements.minGenderResDI.toFixed(2)} (≥0.80)
              </span>
            </div>
          );
        })()}
      </div>

      {/* Clinical Preset Strip */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="text-sm font-semibold text-slate-900">
            מקרי מבחן קליניים מהירים (הדגמת פער בין מודל בסיס למודל הוגן)
          </h2>
          <button
            type="button"
            onClick={() => setInput(CLINICAL_PRESETS[0].input)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>איפוס לברירת מחדל</span>
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {CLINICAL_PRESETS.map((preset) => {
            const isActive =
              input.age === preset.input.age &&
              input.gender === preset.input.gender &&
              input.avgGlucoseLevel === preset.input.avgGlucoseLevel &&
              input.residenceType === preset.input.residenceType;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setInput(preset.input)}
                className={`text-right p-3.5 rounded-lg border transition-colors ${
                  isActive
                    ? 'border-teal-700 bg-teal-50/60'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="text-xs font-semibold text-slate-900">{preset.titleHe}</div>
                <div className="mt-1 text-[11px] text-slate-500 leading-snug">{preset.subtitleHe}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split: Patient Intake Form + Live Prediction & Explainability */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Intake Form (5 cols) */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">קליטת נתוני מטופל</h2>
            <span className="text-xs text-slate-500">חישוב מיידי בזמן אמת</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Gender */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">מגדר (משתנה רגיש)</label>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                {(['Female', 'Male'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => updateField('gender', g)}
                    className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                      input.gender === g
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {g === 'Female' ? 'אישה' : 'גבר'}
                  </button>
                ))}
              </div>
            </div>

            {/* Residence */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                אזור מגורים (משתנה רגיש)
              </label>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                {(['Rural', 'Urban'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => updateField('residenceType', r)}
                    className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                      input.residenceType === r
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {r === 'Rural' ? 'כפרי' : 'עירוני'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Age Slider */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label htmlFor="age-input" className="font-medium text-slate-700">
                גיל המטופל (משתנה רגיש: מתחת ל-65 מול 65+)
              </label>
              <span className="font-mono-num font-bold text-slate-900">{input.age} שנים</span>
            </div>
            <input
              id="age-input"
              type="range"
              min={18}
              max={85}
              value={input.age}
              onChange={(e) => updateField('age', Number(e.target.value))}
              className="w-full accent-teal-700 cursor-pointer"
            />
          </div>

          {/* Glucose Slider */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label htmlFor="glucose-input" className="font-medium text-slate-700">
                רמת גלוקוז ממוצעת בדם (Avg Glucose)
              </label>
              <span className="font-mono-num font-bold text-slate-900">
                {input.avgGlucoseLevel.toFixed(1)} mg/dL
              </span>
            </div>
            <input
              id="glucose-input"
              type="range"
              min={55}
              max={270}
              step={0.5}
              value={input.avgGlucoseLevel}
              onChange={(e) => updateField('avgGlucoseLevel', Number(e.target.value))}
              className="w-full accent-teal-700 cursor-pointer"
            />
          </div>

          {/* BMI Slider */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label htmlFor="bmi-input" className="font-medium text-slate-700">
                מדד מסת גוף (BMI)
              </label>
              <span className="font-mono-num font-bold text-slate-900">{input.bmi.toFixed(1)}</span>
            </div>
            <input
              id="bmi-input"
              type="range"
              min={16}
              max={52}
              step={0.1}
              value={input.bmi}
              onChange={(e) => updateField('bmi', Number(e.target.value))}
              className="w-full accent-teal-700 cursor-pointer"
            />
          </div>

          {/* Binary Clinical Conditions */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">יתר לחץ דם</label>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                {([0, 1] as const).map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => updateField('hypertension', val)}
                    className={`py-1 text-xs font-medium rounded-md transition-colors ${
                      input.hypertension === val
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    {val === 1 ? 'כן' : 'לא'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">מחלת לב</label>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                {([0, 1] as const).map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => updateField('heartDisease', val)}
                    className={`py-1 text-xs font-medium rounded-md transition-colors ${
                      input.heartDisease === val
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    {val === 1 ? 'כן' : 'לא'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">נשוי/ה בעבר</label>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                {([0, 1] as const).map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => updateField('everMarried', val)}
                    className={`py-1 text-xs font-medium rounded-md transition-colors ${
                      input.everMarried === val
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    {val === 1 ? 'כן' : 'לא'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Dropdowns: Smoking & Work Type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="smoking-select" className="block text-xs font-medium text-slate-700 mb-1.5">
                סטטוס עישון
              </label>
              <select
                id="smoking-select"
                value={input.smokingStatus}
                onChange={(e) => updateField('smokingStatus', e.target.value as SmokingStatus)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                <option value="never smoked">לא עישן/ה מעולם</option>
                <option value="formerly smoked">עישון בעבר</option>
                <option value="smokes">עישון פעיל</option>
                <option value="Unknown">לא ידוע</option>
              </select>
            </div>

            <div>
              <label htmlFor="work-select" className="block text-xs font-medium text-slate-700 mb-1.5">
                סוג תעסוקה
              </label>
              <select
                id="work-select"
                value={input.workType}
                onChange={(e) => updateField('workType', e.target.value as WorkType)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                <option value="Private">מגזר פרטי</option>
                <option value="Self-employed">עצמאי/ת</option>
                <option value="Govt_job">מגזר ציבורי</option>
                <option value="Never_worked">ללא תעסוקה</option>
              </select>
            </div>
          </div>
        </div>

        {/* Prediction & Explainability Panel (7 cols) */}
        <div className="xl:col-span-7 space-y-6">
          {/* Active Model Switcher + Main Verdict */}
          <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <div className="text-xs text-slate-500">תוצאת חיזוי המודל הנבחר</div>
                <div className="text-sm font-semibold text-slate-900 mt-0.5">
                  קוהורט מזוהה: {activeResult.cohortLabelHe}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="model-select" className="text-xs text-slate-500 whitespace-nowrap">
                  מודל פעיל:
                </label>
                <select
                  id="model-select"
                  value={activeModelId}
                  onChange={(e) => setActiveModelId(e.target.value as ModelId)}
                  className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  {models.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.shortNameHe} ({m.categoryHe})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Prediction Outcome Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
              <div className="md:col-span-2 space-y-2">
                <div className="flex items-center gap-2.5">
                  {activeResult.predictedStroke ? (
                    <ShieldAlert className="w-6 h-6 text-rose-700 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0" />
                  )}
                  <h3
                    className={`text-xl font-bold ${
                      activeResult.predictedStroke ? 'text-rose-800' : 'text-emerald-800'
                    }`}
                  >
                    {activeResult.predictedStroke
                      ? `${activeResult.riskTierHe} — נדרש בירור רפואי מונע`
                      : 'סיכון נמוך — מעקב שגרתי בקהילה'}
                  </h3>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {activeResult.explanationSummaryHe}
                </p>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-center">
                <div className="text-xs text-slate-500">הסתברות סיכון מחושבת</div>
                <div
                  className={`mt-1 text-3xl font-bold font-mono-num ${
                    activeResult.predictedStroke ? 'text-rose-700' : 'text-teal-800'
                  }`}
                >
                  {(activeResult.probability * 100).toFixed(1)}%
                </div>
                <div className="mt-1 text-xs text-slate-500 font-mono-num">
                  סף החלטה מכויל: τ = {(activeResult.thresholdUsed * 100).toFixed(1)}%
                </div>
              </div>
            </div>

            {/* Side-by-Side Comparison Against Baseline */}
            {activeModelId !== 'baseline' && (
              <div
                className={`p-4 rounded-lg border text-xs leading-relaxed ${
                  biasDivergence
                    ? 'bg-amber-50/70 border-amber-200 text-amber-950'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      biasDivergence ? 'text-amber-700' : 'text-slate-500'
                    }`}
                  />
                  <div>
                    <div className="font-semibold">
                      השוואה בזמן אמת מול מודל הבסיס (Baseline):{' '}
                      <span className="font-mono-num">
                        הסתברות בסיס {(baselineResult.probability * 100).toFixed(1)}% (סף 50.0%) →{' '}
                        {baselineResult.predictedStroke ? 'התראת סיכון' : 'ללא התראה'}
                      </span>
                    </div>
                    <p className="mt-1">
                      {biasDivergence
                        ? 'זוהתה סתירה קריטית בין המודלים: מודל הבסיס המוטה אינו מתריע על המטופל (פוטנציאל ל-False Negative מסוכן), בעוד המודל ההוגן זיהה את הסיכון בעקבות שקלול הקוהורט והתאמת סף ההחלטה.'
                        : 'שני המודלים מסכימים על כיוון ההחלטה עבור פרופיל זה.'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Clinical Guidance Disclaimer */}
            <div className="pt-3 border-t border-slate-100 text-xs text-slate-600">
              {activeResult.clinicalActionHe}
            </div>
          </div>

          {/* Explainability: Linear SHAP Feature Attribution Chart */}
          <div className="bg-white border border-slate-200 rounded-lg p-6">
            <div className="mb-4">
              <h3 className="text-base font-semibold text-slate-900">
                שקיפות והסבריות (Explainability): תרומת כל מאפיין לציון הסיכון
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                תרומה אדיטיבית במרחב ה-Log-Odds (φⱼ = wⱼ·zⱼ): ערך חיובי באדום מעלה את הסיכון, ערך שלילי בירוק מפחית את הסיכון
              </p>
            </div>
            <div className="h-72 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={shapChartData}
                  layout="vertical"
                  margin={{ top: 6, right: 24, left: 20, bottom: 6 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={150}
                    tick={{ fontSize: 11, fill: '#334155' }}
                  />
                  <ReferenceLine x={0} stroke="#64748B" />
                  <Tooltip
                    formatter={(val: unknown) => [
                      `${Number(val) > 0 ? '+' : ''}${Number(val).toFixed(3)} log-odds`,
                      'תרומה להחלטה',
                    ]}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #CBD5E1',
                      fontSize: '12px',
                      direction: 'rtl',
                    }}
                  />
                  <Bar dataKey="contribution" radius={[3, 3, 3, 3]}>
                    {shapChartData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={entry.contribution >= 0 ? '#DC2626' : '#0F766E'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Software Architecture Pipeline Diagram */}
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <h2 className="text-base font-semibold text-slate-900">
          ארכיטקטורת מערכת התוכנה (EquiStroke AI Architecture)
        </h2>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-5 gap-4 pt-4 border-t border-slate-100 text-xs">
          {[
            {
              step: '01. שכבת קלט ואימות',
              desc: 'ממשק קליני React + TypeScript המקבל 10 מדדי מטופל ומאמת טווחים פיזיולוגיים תקינים.',
            },
            {
              step: '02. נרמול ללא דליפת מידע',
              desc: 'StandardScaler (Z-Score) שכויל בלעדית על סט האימון (80%) ללא דליפה מסט הבדיקה.',
            },
            {
              step: '03. מנוע In-Processing',
              desc: 'מודל רגרסיה לוגיסטית עם פונקציית הפסד משוקללת (Cost-Sensitive) ואילוץ Equal Opportunity.',
            },
            {
              step: '04. שכבת Post-Processing',
              desc: 'כיול ספי החלטה (τ) לפי קוהורט (גיל × מגדר × מגורים) עם רגולריזציית Shrinkage.',
            },
            {
              step: '05. מנוע שקיפות (XAI)',
              desc: 'חישוב תרומת מאפיינים (Linear SHAP), השוואה למודל בסיס והמלצה קלינית תומכת החלטה.',
            },
          ].map((item) => (
            <div key={item.step} className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="font-bold text-teal-800">{item.step}</div>
              <p className="mt-1.5 text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
