import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, XCircle } from 'lucide-react';
import type {
  EvaluatedModel,
  MethodSweepSummary,
  ModelId,
  ModelRequirements,
  ProtectedAttributeKey,
} from '../ml/types';

interface MitigationComparisonViewProps {
  models: EvaluatedModel[];
  sweeps: MethodSweepSummary[];
  requirements: ModelRequirements;
}

const pct = (v: number) => `${(v * 100).toFixed(1)}%`;

export const MitigationComparisonView: React.FC<MitigationComparisonViewProps> = ({
  models,
  sweeps,
  requirements,
}) => {
  const [selectedAttr, setSelectedAttr] = useState<ProtectedAttributeKey>('ageGroup');
  const [inspectedModelId, setInspectedModelId] = useState<ModelId>('champion');
  const [activeSweepId, setActiveSweepId] = useState<ModelId>('smote');

  const inspected = models.find((m) => m.id === inspectedModelId) ?? models[models.length - 1];
  const champion = models.find((m) => m.isChampion) ?? models[models.length - 1];
  const baseline = models.find((m) => m.id === 'baseline') ?? models[0];
  const activeSweep = sweeps.find((s) => s.modelId === activeSweepId) ?? sweeps[0];

  const comparisonChartData = models.map((m) => ({
    name: m.shortNameHe,
    accuracy: Number((m.overall.accuracy * 100).toFixed(1)),
    recall: Number((m.overall.recall * 100).toFixed(1)),
    eopGap: Number((m.fairness[selectedAttr].equalOpportunityGap * 100).toFixed(1)),
  }));

  const subgroupRecallData = models.map((m) => {
    const f = m.fairness[selectedAttr];
    return {
      name: m.shortNameHe,
      unprivileged: Number((f.groups[0].recall * 100).toFixed(1)),
      privileged: Number((f.groups[1].recall * 100).toFixed(1)),
    };
  });

  const attrMeta = baseline.fairness[selectedAttr];
  const cm = inspected.overall.confusion;
  const cmPos = cm.tp + cm.fn;
  const cmNeg = cm.fp + cm.tn;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
          <span>שלב ג׳</span>
          <span aria-hidden="true">·</span>
          <span>ניסויי פרמטרים לכל שיטה (Hyperparameter Sweeps)</span>
          <span aria-hidden="true">·</span>
          <span>יעד מחייב: Accuracy ≥ {pct(requirements.minAccuracy)}, Recall ≥ {pct(requirements.minRecall)}, Max ΔTPR ≤ {pct(requirements.maxEqualOpportunityGap)}, DI ≥ {requirements.minDisparateImpact.toFixed(2)}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          שיטות איזון, טבלאות כיול פרמטרים ובחירת המודל המנצח
        </h1>
        <p className="mt-2 max-w-3xl text-sm sm:text-base text-slate-600 leading-relaxed">
          עבור כל שיטת איזון נבחנו 4 ערכי פרמטרים שונים (יחסי SMOTE, כמויות Undersampling, ערכי λ
          בפונקציית ההפסד, וספי החלטה τ) להצגת הטרייד-אוף המלא ובדיקת העמידה בדרישת הדיוק (≥85%)
          ומדדי ההוגנות.
        </p>
      </div>

      {/* NEW: Hyperparameter Sweep Section per Method */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="p-6 border-b border-slate-200 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-teal-700">
                טבלאות ביצועים עבור ערכי פרמטרים שונים לכל שיטה
              </div>
              <h2 className="mt-1 text-base font-bold text-slate-900">
                {activeSweep.methodTitleHe}
              </h2>
              <p className="text-xs text-slate-500 mt-1">{activeSweep.parameterDescriptionHe}</p>
            </div>
            <div className="text-xs text-slate-600 font-mono-num shrink-0">
              פרמטר נבדק: {activeSweep.parameterNameHe}
            </div>
          </div>

          {/* Method Sweep Selector Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg">
            {sweeps.map((sw) => (
              <button
                key={sw.modelId}
                type="button"
                onClick={() => {
                  setActiveSweepId(sw.modelId);
                  setInspectedModelId(sw.modelId);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  activeSweepId === sw.modelId
                    ? 'bg-white text-teal-800 font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {models.find((m) => m.id === sw.modelId)?.shortNameHe}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm text-right">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="py-3 px-4">ערך פרמטר</th>
                <th className="py-3 px-3 text-left">Accuracy (≥85%)</th>
                <th className="py-3 px-3 text-left">Precision</th>
                <th className="py-3 px-3 text-left">Recall (≥{pct(requirements.minRecall)})</th>
                <th className="py-3 px-3 text-left">F1</th>
                <th className="py-3 px-3 text-left">ΔTPR גיל</th>
                <th className="py-3 px-3 text-left">ΔTPR מגדר</th>
                <th className="py-3 px-3 text-left">ΔTPR מגורים</th>
                <th className="py-3 px-3 text-left">DI מגדר</th>
                <th className="py-3 px-3 text-left">DI מגורים</th>
                <th className="py-3 px-3">עמידה בכל הדרישות</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activeSweep.trials.map((t) => (
                <tr
                  key={t.paramLabel}
                  className={
                    t.requirements.meetsAll
                      ? 'bg-emerald-50/50'
                      : t.isSelected
                      ? 'bg-teal-50/40'
                      : 'hover:bg-slate-50'
                  }
                >
                  <td className="py-3 px-4">
                    <div className="font-mono-num font-semibold text-slate-900 whitespace-nowrap">
                      {t.paramLabel}
                      {t.isSelected && (
                        <span className="mr-2 font-sans text-[11px] font-bold text-teal-700">
                          (ערך נבחר לשיטה)
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{t.paramDetailHe}</div>
                  </td>
                  <td
                    className={`py-3 px-3 text-left font-mono-num font-semibold ${
                      t.requirements.accuracyPass ? 'text-slate-900' : 'text-rose-700'
                    }`}
                  >
                    {pct(t.accuracy)}
                  </td>
                  <td className="py-3 px-3 text-left font-mono-num text-slate-700">
                    {pct(t.precision)}
                  </td>
                  <td
                    className={`py-3 px-3 text-left font-mono-num font-semibold ${
                      t.requirements.recallPass ? 'text-teal-800' : 'text-rose-700'
                    }`}
                  >
                    {pct(t.recall)}
                  </td>
                  <td className="py-3 px-3 text-left font-mono-num text-slate-700">{pct(t.f1)}</td>
                  <td
                    className={`py-3 px-3 text-left font-mono-num ${
                      t.ageEopGap <= requirements.maxEqualOpportunityGap
                        ? 'text-emerald-700 font-semibold'
                        : 'text-rose-700'
                    }`}
                  >
                    {pct(t.ageEopGap)}
                  </td>
                  <td
                    className={`py-3 px-3 text-left font-mono-num ${
                      t.genderEopGap <= requirements.maxEqualOpportunityGap
                        ? 'text-emerald-700 font-semibold'
                        : 'text-rose-700'
                    }`}
                  >
                    {pct(t.genderEopGap)}
                  </td>
                  <td
                    className={`py-3 px-3 text-left font-mono-num ${
                      t.residenceEopGap <= requirements.maxEqualOpportunityGap
                        ? 'text-emerald-700 font-semibold'
                        : 'text-rose-700'
                    }`}
                  >
                    {pct(t.residenceEopGap)}
                  </td>
                  <td
                    className={`py-3 px-3 text-left font-mono-num ${
                      t.genderDI >= requirements.minDisparateImpact
                        ? 'text-emerald-700 font-semibold'
                        : 'text-rose-700'
                    }`}
                  >
                    {t.genderDI.toFixed(2)}
                  </td>
                  <td
                    className={`py-3 px-3 text-left font-mono-num ${
                      t.residenceDI >= requirements.minDisparateImpact
                        ? 'text-emerald-700 font-semibold'
                        : 'text-rose-700'
                    }`}
                  >
                    {t.residenceDI.toFixed(2)}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    {t.requirements.meetsAll ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>עומד (PASS)</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-700">
                        <XCircle className="w-4 h-4" />
                        <span>חלקי (FAIL)</span>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Main Comprehensive Analytical Comparison Table Across All 6 Models */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              השוואה מסכמת בין כל השיטות (לפי הפרמטר האופטימלי שנבחר לכל שיטה)
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              לחצו על כל שורה להצגת מטריצת הבלבול ומדדי ההוגנות המפורטים של אותו מודל למטה
            </p>
          </div>
          <div className="text-xs text-slate-500">
            רק מודל העומד בכל 4 הדרישות מסומן ב-PASS
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm text-right">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="py-3 px-4">מודל / שיטה</th>
                <th className="py-3 px-3">פרמטר נבחר</th>
                <th className="py-3 px-3 text-left">Accuracy</th>
                <th className="py-3 px-3 text-left">Recall ↑</th>
                <th className="py-3 px-3 text-left">F1</th>
                <th className="py-3 px-3 text-left">AUC</th>
                <th className="py-3 px-3 text-left">ΔTPR גיל ↓</th>
                <th className="py-3 px-3 text-left">ΔTPR מגדר ↓</th>
                <th className="py-3 px-3 text-left">ΔTPR מגורים ↓</th>
                <th className="py-3 px-3 text-left">DI מגדר/מגורים</th>
                <th className="py-3 px-3">סטטוס דרישות</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {models.map((m) => {
                const isSelected = m.id === inspectedModelId;
                return (
                  <tr
                    key={m.id}
                    onClick={() => setInspectedModelId(m.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-teal-50/70'
                        : m.isChampion
                        ? 'bg-emerald-50/30 hover:bg-teal-50/40'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-3.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {m.isChampion && <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" />}
                        <span>{m.shortNameHe}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-xs font-mono-num text-slate-600 whitespace-nowrap">
                      {m.selectedParamHe}
                    </td>
                    <td className="py-3.5 px-3 text-left font-mono-num font-semibold text-slate-900">
                      {pct(m.overall.accuracy)}
                    </td>
                    <td
                      className={`py-3.5 px-3 text-left font-mono-num font-bold ${
                        m.overall.recall >= requirements.minRecall
                          ? 'text-teal-700'
                          : 'text-rose-700'
                      }`}
                    >
                      {pct(m.overall.recall)}
                    </td>
                    <td className="py-3.5 px-3 text-left font-mono-num text-slate-700">
                      {pct(m.overall.f1)}
                    </td>
                    <td className="py-3.5 px-3 text-left font-mono-num text-slate-900">
                      {pct(m.overall.rocAuc)}
                    </td>
                    <td
                      className={`py-3.5 px-3 text-left font-mono-num font-semibold ${
                        m.fairness.ageGroup.equalOpportunityGap <= requirements.maxEqualOpportunityGap
                          ? 'text-emerald-700'
                          : 'text-rose-700'
                      }`}
                    >
                      {pct(m.fairness.ageGroup.equalOpportunityGap)}
                    </td>
                    <td
                      className={`py-3.5 px-3 text-left font-mono-num font-semibold ${
                        m.fairness.gender.equalOpportunityGap <= requirements.maxEqualOpportunityGap
                          ? 'text-emerald-700'
                          : 'text-rose-700'
                      }`}
                    >
                      {pct(m.fairness.gender.equalOpportunityGap)}
                    </td>
                    <td
                      className={`py-3.5 px-3 text-left font-mono-num font-semibold ${
                        m.fairness.residenceType.equalOpportunityGap <=
                        requirements.maxEqualOpportunityGap
                          ? 'text-emerald-700'
                          : 'text-rose-700'
                      }`}
                    >
                      {pct(m.fairness.residenceType.equalOpportunityGap)}
                    </td>
                    <td className="py-3.5 px-3 text-left font-mono-num text-slate-800 whitespace-nowrap">
                      {m.fairness.gender.disparateImpact.toFixed(2)} /{' '}
                      {m.fairness.residenceType.disparateImpact.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      {m.requirements.meetsAll ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>עומד בהכל</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-700">
                          <XCircle className="w-4 h-4" />
                          <span>לא עומד</span>
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected Specific Parameter Results: Full 2x2 Confusion Matrix + Fairness Audit */}
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <div className="text-xs text-teal-700 font-semibold">
              תוצאות המודל עם הערך הספציפי הנבחר · {inspected.selectedParamHe}
            </div>
            <h3 className="mt-1 text-lg font-bold text-slate-900">{inspected.nameHe}</h3>
            <p className="mt-1.5 text-sm text-slate-600 max-w-3xl">{inspected.descriptionHe}</p>
          </div>
          <div className="shrink-0">
            {inspected.requirements.meetsAll ? (
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                <CheckCircle2 className="w-4 h-4" />
                <span>עומד ב-100% מדרישות הסף (Accuracy ≥ 85% + הוגנות)</span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                <XCircle className="w-4 h-4" />
                <span>אינו עומד בכל 4 הדרישות</span>
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Formal 2x2 Confusion Matrix for Selected Specific Value */}
          <div className="lg:col-span-5 space-y-3">
            <h4 className="text-sm font-semibold text-slate-900">
              מטריצת בלבול (Confusion Matrix) עבור {inspected.shortNameHe} ({inspected.selectedParamHe})
            </h4>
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
                    <td className="py-3 px-3 bg-rose-50/60">
                      <div className="text-lg font-bold font-mono-num text-rose-700">{cm.fn}</div>
                      <div className="text-[10px] text-rose-700">FN (הוחמצו)</div>
                    </td>
                    <td className="py-3 px-3 font-mono-num font-semibold text-slate-700">{cmPos}</td>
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
                    <td className="py-3 px-3 font-mono-num font-semibold text-slate-700">{cmNeg}</td>
                  </tr>
                  <tr className="bg-slate-50 font-mono-num font-semibold text-slate-700">
                    <td className="py-2 px-3 text-right font-sans">סה״כ חיזויים</td>
                    <td className="py-2 px-3">{cm.tp + cm.fp}</td>
                    <td className="py-2 px-3">{cm.fn + cm.tn}</td>
                    <td className="py-2 px-3">{cmPos + cmNeg}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs text-center pt-1">
              <div className="p-2.5 bg-slate-50 rounded-md">
                <div className="text-slate-500">Accuracy</div>
                <div className="font-mono-num font-bold text-slate-900">
                  {pct(inspected.overall.accuracy)}
                </div>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-md">
                <div className="text-slate-500">Recall / Precision</div>
                <div className="font-mono-num font-bold text-teal-800">
                  {pct(inspected.overall.recall)} / {pct(inspected.overall.precision)}
                </div>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-md">
                <div className="text-slate-500">F1 / ROC-AUC</div>
                <div className="font-mono-num font-bold text-slate-900">
                  {pct(inspected.overall.f1)} / {pct(inspected.overall.rocAuc)}
                </div>
              </div>
            </div>
          </div>

          {/* Subgroup Fairness Audit Table for Inspected Model */}
          <div className="lg:col-span-7 space-y-3">
            <h4 className="text-sm font-semibold text-slate-900">
              מדדי הוגנות נבחרים לפי קבוצות אוכלוסייה ({inspected.shortNameHe})
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(['ageGroup', 'gender', 'residenceType'] as ProtectedAttributeKey[]).map((attrKey) => {
                const summary = inspected.fairness[attrKey];
                return (
                  <div
                    key={attrKey}
                    className="p-4 border border-slate-200 rounded-lg space-y-2.5 bg-slate-50/40"
                  >
                    <div className="text-xs font-bold text-slate-900 border-b border-slate-200 pb-2">
                      {summary.attributeLabelHe}
                    </div>
                    {summary.groups.map((g) => (
                      <div key={g.groupValue} className="text-xs space-y-0.5">
                        <div className="font-medium text-slate-700">{g.groupLabelHe}</div>
                        <div className="font-mono-num text-slate-600 text-[11px]">
                          TPR: {pct(g.recall)} · FPR: {pct(g.fpr)} · τ={g.thresholdUsed.toFixed(2)}
                        </div>
                      </div>
                    ))}
                    <div className="pt-2 border-t border-slate-200 space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-500">ΔTPR (יעד ≤8%)</span>
                        <span
                          className={`font-mono-num font-bold ${
                            summary.equalOpportunityGap <= requirements.maxEqualOpportunityGap
                              ? 'text-emerald-700'
                              : 'text-rose-700'
                          }`}
                        >
                          {pct(summary.equalOpportunityGap)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Equalized Odds</span>
                        <span className="font-mono-num font-semibold text-slate-800">
                          {pct(summary.equalizedOddsGap)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Disparate Impact</span>
                        <span className="font-mono-num font-semibold text-slate-800">
                          {summary.disparateImpact.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Attribute Selector + Side-by-Side Visual Charts */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">
            השוואה חזותית של Accuracy, Recall ופערים לפי משתנה רגיש
          </h2>
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {(
              [
                { key: 'ageGroup', label: 'קבוצת גיל (מתחת ל-65 מול 65+)' },
                { key: 'gender', label: 'מגדר (נשים מול גברים)' },
                { key: 'residenceType', label: 'אזור מגורים (כפרי מול עירוני)' },
              ] as { key: ProtectedAttributeKey; label: string }[]
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setSelectedAttr(opt.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  selectedAttr === opt.key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-lg p-6">
            <h3 className="text-sm font-semibold text-slate-900">
              Accuracy (↑), Recall (↑) ופער Equal Opportunity (↓) — {attrMeta.attributeLabelHe}
            </h3>
            <p className="text-xs text-slate-500 mt-1 mb-4">
              המודל המנצח שומר על Accuracy של {pct(champion.overall.accuracy)} (מעל 85%), Recall של{' '}
              {pct(champion.overall.recall)} ופער ΔTPR חד-ספרתי
            </p>
            <div className="h-72 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonChartData} margin={{ top: 10, right: 12, left: 0, bottom: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis unit="%" domain={[0, 100]} tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip
                    formatter={(v: unknown) => `${v}%`}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #CBD5E1',
                      fontSize: '12px',
                      direction: 'rtl',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="accuracy" name="Accuracy (%)" fill="#64748B" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="recall" name="Recall (%)" fill="#0F766E" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="eopGap" name="פער ΔTPR (%)" fill="#DC2626" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-6">
            <h3 className="text-sm font-semibold text-slate-900">
              שיעור גילוי שבץ (TPR) לפי קבוצה — {attrMeta.unprivilegedLabelHe} מול{' '}
              {attrMeta.privilegedLabelHe}
            </h3>
            <p className="text-xs text-slate-500 mt-1 mb-4">
              השוואה ישירה של הגנת המודל בין האוכלוסייה המוחלשת לאוכלוסיית הרוב
            </p>
            <div className="h-72 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={subgroupRecallData} margin={{ top: 10, right: 12, left: 0, bottom: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis unit="%" domain={[0, 100]} tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip
                    formatter={(v: unknown) => `${v}%`}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #CBD5E1',
                      fontSize: '12px',
                      direction: 'rtl',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey="unprivileged"
                    name={`Recall — ${attrMeta.unprivilegedLabelHe}`}
                    fill="#0D9488"
                    radius={[3, 3, 0, 0]}
                  />
                  <Bar
                    dataKey="privileged"
                    name={`Recall — ${attrMeta.privilegedLabelHe}`}
                    fill="#475569"
                    radius={[3, 3, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Champion Selection Summary */}
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="text-xs font-semibold text-teal-700">
          הכרעה סופית — המודל היחיד העומד בכל הדרישות
        </div>
        <h2 className="mt-1 text-lg font-bold text-slate-900">
          מדוע נבחר {champion.nameHe} ({champion.selectedParamHe})?
        </h2>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-slate-100 text-sm text-slate-600 leading-relaxed">
          <div>
            <div className="font-semibold text-slate-900 mb-1">
              1. דיוק גבוה מעל הסף ({pct(champion.overall.accuracy)} ≥ {pct(requirements.minAccuracy)})
            </div>
            המודל שומר על Accuracy גבוה של{' '}
            <span className="font-mono-num font-semibold text-teal-800">
              {pct(champion.overall.accuracy)}
            </span>{' '}
            ו-ROC-AUC של{' '}
            <span className="font-mono-num font-semibold">{pct(champion.overall.rocAuc)}</span>, ובמקביל
            מעלה את ה-Recall מ-
            <span className="font-mono-num font-semibold text-rose-700">
              {pct(baseline.overall.recall)}
            </span>{' '}
            ל-
            <span className="font-mono-num font-semibold text-teal-800">
              {pct(champion.overall.recall)}
            </span>{' '}
            (צמצום FN מ-{baseline.overall.confusion.fn} ל-{champion.overall.confusion.fn} בלבד!).
          </div>
          <div>
            <div className="font-semibold text-slate-900 mb-1">2. עמידה מלאה בכל מדדי ההוגנות</div>
            כל שלושת פערי ה-Equal Opportunity עומדים ביעד (≤{pct(requirements.maxEqualOpportunityGap)}): גיל{' '}
            <span className="font-mono-num font-semibold text-emerald-700">
              {pct(champion.fairness.ageGroup.equalOpportunityGap)}
            </span>
            , מגדר{' '}
            <span className="font-mono-num font-semibold text-emerald-700">
              {pct(champion.fairness.gender.equalOpportunityGap)}
            </span>{' '}
            ואזור מגורים{' '}
            <span className="font-mono-num font-semibold text-emerald-700">
              {pct(champion.fairness.residenceType.equalOpportunityGap)}
            </span>
            , וגם Disparate Impact במגדר (
            <span className="font-mono-num font-semibold text-emerald-700">
              {champion.fairness.gender.disparateImpact.toFixed(2)}
            </span>
            ) ובמגורים (
            <span className="font-mono-num font-semibold text-emerald-700">
              {champion.fairness.residenceType.disparateImpact.toFixed(2)}
            </span>
            ) עומדים בכלל ה-80%.
          </div>
          <div>
            <div className="font-semibold text-slate-900 mb-1">3. יתרון על פני כל שיטה בודדת</div>
            SMOTE והדגימה ההיברידית נכשלו בדרישות ΔTPR/DI; In-processing לבדו השיג DI מגדר של{' '}
            <span className="font-mono-num font-semibold">
              {models.find((m) => m.id === 'in_processing')?.fairness.gender.disparateImpact.toFixed(2)}
            </span>
            ; ו-Post-processing לבדו הותיר פער גיל של{' '}
            <span className="font-mono-num font-semibold">
              {pct(models.find((m) => m.id === 'post_processing')?.fairness.ageGroup.equalOpportunityGap ?? 0)}
            </span>
            . רק השילוב של λ=0.55 עם כיול ספי קוהורט עובר את כל 4 מבחני הקבלה.
          </div>
        </div>
      </div>
    </div>
  );
};
