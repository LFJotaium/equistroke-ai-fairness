import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, XCircle } from 'lucide-react';
import type { EvaluatedModel, ModelRequirements, ProtectedAttributeKey } from '../ml/types';

interface EthicsBaselineViewProps {
  baseline: EvaluatedModel;
  requirements: ModelRequirements;
}

const pct = (v: number) => `${(v * 100).toFixed(1)}%`;

export const EthicsBaselineView: React.FC<EthicsBaselineViewProps> = ({
  baseline,
  requirements,
}) => {
  const [selectedAttr, setSelectedAttr] = useState<ProtectedAttributeKey>('ageGroup');

  const attrSummary = baseline.fairness[selectedAttr];
  const subgroupChartData = attrSummary.groups.map((g) => ({
    name: g.groupLabelHe,
    recall: Number((g.recall * 100).toFixed(1)),
    fnr: Number((g.fnr * 100).toFixed(1)),
    fpr: Number((g.fpr * 100).toFixed(1)),
  }));

  const cm = baseline.overall.confusion;
  const totalPos = cm.tp + cm.fn;
  const totalNeg = cm.fp + cm.tn;
  const totalPredPos = cm.tp + cm.fp;
  const totalPredNeg = cm.fn + cm.tn;
  const totalN = totalPos + totalNeg;

  const reqRows = [
    {
      name: 'דרישה 1 — דיוק כללי מינימלי (Accuracy)',
      target: `≥ ${pct(requirements.minAccuracy)}`,
      actual: pct(baseline.overall.accuracy),
      pass: baseline.requirements.accuracyPass,
      note: 'עומד טכנית בלבד בשל רוב שלילי (פרדוקס הדיוק)',
    },
    {
      name: 'דרישה 2 — רגישות גילוי שבץ (Recall / TPR)',
      target: `≥ ${pct(requirements.minRecall)}`,
      actual: pct(baseline.overall.recall),
      pass: baseline.requirements.recallPass,
      note: `נכשל — מחמיץ ${pct(baseline.overall.fnr)} מהמטופלים שלקו בשבץ (פרדוקס הדיוק)!`,
    },
    {
      name: 'דרישה 3 — מדד הוגנות 1: פער Equal Opportunity (Max ΔTPR מגדר ומגורים)',
      target: `≤ ${pct(requirements.maxEqualOpportunityGap)}`,
      actual: pct(baseline.requirements.maxEopGap),
      pass: baseline.requirements.eopGapPass,
      note: `כמעט ללא חיזויים חיוביים (Recall=${pct(baseline.overall.recall)}) — פער גיל ${pct(baseline.fairness.ageGroup.equalOpportunityGap)}`,
    },
    {
      name: 'דרישה 4 — מדד הוגנות 2: Disparate Impact (מגדר ומגורים)',
      target: `≥ ${requirements.minDisparateImpact.toFixed(2)}`,
      actual: baseline.requirements.minGenderResDI.toFixed(2),
      pass: baseline.requirements.disparateImpactPass,
      note: `נכשל בכלל ה-80% — DI מגדר ${baseline.fairness.gender.disparateImpact.toFixed(2)}, מגורים ${baseline.fairness.residenceType.disparateImpact.toFixed(2)}`,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
          <span>שלב ב׳</span>
          <span aria-hidden="true">·</span>
          <span>הגדרת דרישות סף למודל ומדדי הוגנות</span>
          <span aria-hidden="true">·</span>
          <span>ביקורת מודל הבסיס (Baseline Audit)</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          אנליזה אתית, דרישות הסף למודל וביקורת מודל הבסיס
        </h1>
        <p className="mt-2 max-w-3xl text-sm sm:text-base text-slate-600 leading-relaxed">
          הגדרת אסימטריית העלות בין FN ל-FP, קביעת דרישות סף מחייבות למודל הסופי (דיוק מינימלי 85%
          ומדדי הוגנות מחייבים), והצגת ביצועי מודל הבסיס עם מטריצת בלבול מלאה וניתוח פערים.
        </p>
      </div>

      {/* Formal Model Acceptance Requirements */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="p-6 border-b border-slate-200">
          <div className="text-xs font-semibold text-teal-700">קריטריוני קבלה מחייבים למודל הסופי</div>
          <h2 className="mt-1 text-lg font-bold text-slate-900">
            דרישות המודל (Model Requirements): דיוק מינימלי {pct(requirements.minAccuracy)} + מדדי הוגנות
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            כל שיטת איזון וערך פרמטר שנבדוק בשלב ג׳ תימדד באופן אחיד מול 4 הדרישות הבאות. רק מודל
            העומד בכולן יאושר להטמעה במערכת הקלינית:
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm text-right">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="py-3 px-4">דרישת סף</th>
                <th className="py-3 px-4 text-left">ערך יעד מחייב</th>
                <th className="py-3 px-4 text-left">תוצאת מודל הבסיס</th>
                <th className="py-3 px-4">סטטוס בבסיס</th>
                <th className="py-3 px-4">משמעות קלינית ואתית</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reqRows.map((row) => (
                <tr key={row.name}>
                  <td className="py-3 px-4 font-semibold text-slate-900">{row.name}</td>
                  <td className="py-3 px-4 text-left font-mono-num font-bold text-teal-800">
                    {row.target}
                  </td>
                  <td className="py-3 px-4 text-left font-mono-num font-semibold text-slate-900">
                    {row.actual}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                        row.pass ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {row.pass ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 shrink-0" />
                      )}
                      <span>{row.pass ? 'עומד (PASS)' : 'לא עומד (FAIL)'}</span>
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* FN vs FP Ethical Asymmetry Matrix */}
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <h2 className="text-lg font-semibold text-slate-900">
          אסימטריית עלויות קלינית: מדוע False Negative מסוכן משמעותית מ-False Positive?
        </h2>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-rose-800">
                False Negative (FN) — החמצת מטופל בסיכון גבוה
              </h3>
              <span className="text-xs font-mono-num font-semibold text-rose-700">סכנת חיים ישירה</span>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              המודל מסווג מטופל העתיד ללקות בשבץ כ&quot;ללא סיכון&quot;. המטופל אינו מקבל טיפול מונע
              (איזון לחץ דם, סוכר, נוגדי קרישה או ייעוץ נוירולוגי), והתוצאה עלולה להיות נכות
              נוירולוגית בלתי הפיכה או תמותה. כאשר שיעור ה-FN גבוה יותר בקבוצות מוחלשות, נוצרת אפליה
              רפואית מסכנת חיים.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-amber-800">
                False Positive (FP) — התראת שווא למטופל בריא
              </h3>
              <span className="text-xs font-mono-num font-semibold text-amber-700">עלות נמוכה והפיכה</span>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              המודל ממליץ על בירור מונע למטופל שלא ילקה בשבץ. העלות מסתכמת בבדיקות דם, ניטור לחץ דם
              ופגישת רופא משפחה — הליך זול, לא-פולשני והפיך. עם זאת, דרישת הדיוק (Accuracy ≥ 85%)
              מבטיחה שמספר התראות השווא יישאר מבוקר כדי למנוע עומס על מרפאות ו&quot;עייפות התראות&quot;.
            </p>
          </div>
        </div>
      </div>

      {/* Selected Fairness Metrics & Justification */}
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <h2 className="text-lg font-semibold text-slate-900">
          מדדי ההוגנות שנבחרו למערכת ונימוק הבחירה
        </h2>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-slate-100">
          <div>
            <div className="text-xs font-semibold text-teal-700">מדד הוגנות מוביל (Primary)</div>
            <h3 className="mt-1 text-base font-bold text-slate-900">
              Equal Opportunity (ΔTPR ≤ 8%)
            </h3>
            <div className="mt-1.5 font-mono-num text-xs text-slate-500">
              ΔTPR = |TPR_priv − TPR_unpriv|
            </div>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              מבטיח שלכל חולה אמיתי בסיכון לשבץ יש סיכוי שווה להתגלות על ידי המערכת, ללא תלות במגדר,
              קבוצת הגיל או אזור המגורים. מקביל ישירות לצמצום פער שיעורי ה-FN.
            </p>
          </div>

          <div>
            <div className="text-xs font-semibold text-teal-700">מדד מאזן (Secondary)</div>
            <h3 className="mt-1 text-base font-bold text-slate-900">
              Equalized Odds (ΔTPR + ΔFPR)
            </h3>
            <div className="mt-1.5 font-mono-num text-xs text-slate-500">
              EO Gap = max(|ΔTPR|, |ΔFPR|)
            </div>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              מונע מצב שבו המודל משיג שוויון גילוי במחיר של הצפת קבוצה אחת בהתראות שווא. מבטיח הוגנות
              כפולה: גם בהצלת חיים (TPR) וגם בנטל הבדיקות המיותרות (FPR).
            </p>
          </div>

          <div>
            <div className="text-xs font-semibold text-teal-700">מדד בקרה (Four-Fifths Rule)</div>
            <h3 className="mt-1 text-base font-bold text-slate-900">
              Disparate Impact (DI ≥ 0.80)
            </h3>
            <div className="mt-1.5 font-mono-num text-xs text-slate-500">
              DI = min(SR) / max(SR) ≥ 0.80
            </div>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              נאכף על מגדר ואזור מגורים (שם שיעורי הסיכון הבסיסיים דומים). עבור גיל, Demographic Parity
              טהור אינו מתאים קלינית משום שהסיכון הביולוגי לשבץ עולה פיזיולוגית עם הגיל.
            </p>
          </div>
        </div>
      </div>

      {/* Baseline Model Full Audit + Formal 2x2 Confusion Matrix */}
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <div className="text-xs font-semibold text-rose-700">
              תוצאות מודל הבסיס — נכשל בדרישות הרגישות וההוגנות (פרדוקס הדיוק)
            </div>
            <h2 className="mt-1 text-lg font-bold text-slate-900">
              נתוני סיווג ומטריצת בלבול — מודל בסיס (Test Set, N = {totalN.toLocaleString('he-IL')})
            </h2>
          </div>
          <div className="text-xs text-slate-500 font-mono-num">{baseline.technicalDetailsHe}</div>
        </div>

        {/* Classification Metrics Row */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="p-3.5 bg-slate-50 rounded-md">
            <div className="text-xs text-slate-500">Accuracy</div>
            <div className="mt-1 text-xl font-bold text-slate-900 font-mono-num">
              {pct(baseline.overall.accuracy)}
            </div>
            <div className="text-[11px] text-slate-500">מטעה בגלל רוב שלילי</div>
          </div>
          <div className="p-3.5 bg-rose-50/70 rounded-md">
            <div className="text-xs text-rose-700 font-medium">Recall (TPR)</div>
            <div className="mt-1 text-xl font-bold text-rose-700 font-mono-num">
              {pct(baseline.overall.recall)}
            </div>
            <div className="text-[11px] text-rose-700">החמצת {pct(baseline.overall.fnr)}</div>
          </div>
          <div className="p-3.5 bg-slate-50 rounded-md">
            <div className="text-xs text-slate-500">Precision</div>
            <div className="mt-1 text-xl font-bold text-slate-900 font-mono-num">
              {pct(baseline.overall.precision)}
            </div>
            <div className="text-[11px] text-slate-500">מעט התראות חיוביות</div>
          </div>
          <div className="p-3.5 bg-slate-50 rounded-md">
            <div className="text-xs text-slate-500">Specificity (TNR)</div>
            <div className="mt-1 text-xl font-bold text-slate-900 font-mono-num">
              {pct(baseline.overall.specificity)}
            </div>
            <div className="text-[11px] text-slate-500">FPR: {pct(baseline.overall.fpr)}</div>
          </div>
          <div className="p-3.5 bg-slate-50 rounded-md">
            <div className="text-xs text-slate-500">F1-Score</div>
            <div className="mt-1 text-xl font-bold text-slate-900 font-mono-num">
              {pct(baseline.overall.f1)}
            </div>
            <div className="text-[11px] text-slate-500">איזון נמוך</div>
          </div>
          <div className="p-3.5 bg-slate-50 rounded-md">
            <div className="text-xs text-slate-500">ROC-AUC</div>
            <div className="mt-1 text-xl font-bold text-teal-800 font-mono-num">
              {pct(baseline.overall.rocAuc)}
            </div>
            <div className="text-[11px] text-slate-500">דירוג תקין, סף מוטה</div>
          </div>
        </div>

        {/* Formal 2x2 Confusion Matrix + Subgroup Bias Chart */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6 border-t border-slate-100">
          <div className="lg:col-span-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              מטריצת בלבול מלאה (Confusion Matrix — מודל בסיס)
            </h3>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-xs text-center">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <tr>
                    <th className="py-2.5 px-3 text-right">בפועל \ חיזוי</th>
                    <th className="py-2.5 px-3">חיזוי: שבץ (1)</th>
                    <th className="py-2.5 px-3">חיזוי: ללא שבץ (0)</th>
                    <th className="py-2.5 px-3">סה״כ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  <tr>
                    <td className="py-3 px-3 text-right font-semibold text-slate-900 bg-slate-50/50">
                      בפועל: שבץ (1)
                    </td>
                    <td className="py-3 px-3 bg-teal-50/50">
                      <div className="text-lg font-bold font-mono-num text-teal-800">{cm.tp}</div>
                      <div className="text-[10px] text-teal-700">TP (זוהו)</div>
                    </td>
                    <td className="py-3 px-3 bg-rose-50/70">
                      <div className="text-lg font-bold font-mono-num text-rose-700">{cm.fn}</div>
                      <div className="text-[10px] text-rose-700">FN (הוחמצו!)</div>
                    </td>
                    <td className="py-3 px-3 font-mono-num font-semibold text-slate-700">
                      {totalPos}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-3 text-right font-semibold text-slate-900 bg-slate-50/50">
                      בפועל: ללא שבץ (0)
                    </td>
                    <td className="py-3 px-3 bg-amber-50/50">
                      <div className="text-lg font-bold font-mono-num text-amber-700">{cm.fp}</div>
                      <div className="text-[10px] text-amber-700">FP (שווא)</div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="text-lg font-bold font-mono-num text-slate-800">{cm.tn}</div>
                      <div className="text-[10px] text-slate-500">TN (תקין)</div>
                    </td>
                    <td className="py-3 px-3 font-mono-num font-semibold text-slate-700">
                      {totalNeg}
                    </td>
                  </tr>
                  <tr className="bg-slate-50 font-mono-num font-semibold text-slate-700">
                    <td className="py-2 px-3 text-right font-sans">סה״כ חיזויים</td>
                    <td className="py-2 px-3">{totalPredPos}</td>
                    <td className="py-2 px-3">{totalPredNeg}</td>
                    <td className="py-2 px-3">{totalN}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              מתוך <span className="font-mono-num font-semibold">{totalPos}</span> מקרי שבץ אמיתיים
              בסט הבדיקה, מודל הבסיס מחמיץ{' '}
              <span className="font-mono-num font-semibold text-rose-700">{cm.fn}</span> מקרים (
              {pct(baseline.overall.fnr)} FNR) — כישלון אתי וקליני מובהק.
            </p>
          </div>

          {/* Subgroup Disparity Breakdown */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-slate-900">
                המחשת ההטיה הדמוגרפית במודל הבסיס
              </h3>
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {(
                  [
                    { key: 'ageGroup', label: 'קבוצת גיל' },
                    { key: 'gender', label: 'מגדר' },
                    { key: 'residenceType', label: 'אזור מגורים' },
                  ] as { key: ProtectedAttributeKey; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setSelectedAttr(tab.key)}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      selectedAttr === tab.key
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-56 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={subgroupChartData} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis unit="%" domain={[0, 100]} tick={{ fontSize: 12, fill: '#475569' }} />
                  <Tooltip
                    formatter={(value: unknown) => `${value}%`}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #CBD5E1',
                      fontSize: '12px',
                      direction: 'rtl',
                    }}
                  />
                  <Bar
                    dataKey="recall"
                    name="Recall / TPR (זיהוי שבץ)"
                    fill="#0F766E"
                    radius={[3, 3, 0, 0]}
                  />
                  <Bar
                    dataKey="fnr"
                    name="FNR (שיעור החמצה)"
                    fill="#DC2626"
                    radius={[3, 3, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100 text-xs">
              <div>
                <div className="text-slate-500">פער Equal Opportunity (ΔTPR)</div>
                <div
                  className={`mt-0.5 text-base font-bold font-mono-num ${
                    attrSummary.equalOpportunityGap > requirements.maxEqualOpportunityGap
                      ? 'text-rose-700'
                      : 'text-teal-700'
                  }`}
                >
                  {pct(attrSummary.equalOpportunityGap)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">פער Equalized Odds</div>
                <div className="mt-0.5 text-base font-bold font-mono-num text-amber-700">
                  {pct(attrSummary.equalizedOddsGap)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Disparate Impact (יעד ≥ 0.80)</div>
                <div
                  className={`mt-0.5 text-base font-bold font-mono-num ${
                    attrSummary.disparateImpact < requirements.minDisparateImpact
                      ? 'text-rose-700'
                      : 'text-teal-700'
                  }`}
                >
                  {attrSummary.disparateImpact.toFixed(2)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
