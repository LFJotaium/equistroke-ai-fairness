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
import type { EdaSummary, PatientRecord } from '../ml/types';

interface EdaViewProps {
  eda: EdaSummary;
  datasetSample: PatientRecord[];
}

export const EdaView: React.FC<EdaViewProps> = ({ eda, datasetSample }) => {
  const [sampleFilter, setSampleFilter] = useState<'all' | 'stroke' | 'under65'>('all');

  const filteredSample = datasetSample
    .filter((row) => {
      if (sampleFilter === 'stroke') return row.stroke === 1;
      if (sampleFilter === 'under65') return row.age < 65;
      return true;
    })
    .slice(0, 10);

  const demographicChartData = [
    ...eda.byGender.map((g) => ({
      name: g.labelHe,
      category: 'מגדר',
      sharePct: g.totalPct,
      strokeSharePct: g.shareOfStrokesPct,
      strokeRatePct: g.strokeRatePct,
    })),
    ...eda.byAgeGroup.map((g) => ({
      name: g.labelHe,
      category: 'קבוצת גיל',
      sharePct: g.totalPct,
      strokeSharePct: g.shareOfStrokesPct,
      strokeRatePct: g.strokeRatePct,
    })),
    ...eda.byResidence.map((g) => ({
      name: g.labelHe,
      category: 'אזור מגורים',
      sharePct: g.totalPct,
      strokeSharePct: g.shareOfStrokesPct,
      strokeRatePct: g.strokeRatePct,
    })),
  ];

  return (
    <div className="space-y-8">
      {/* Section Header */}
      <div className="border-b border-slate-200 pb-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
          <span>שלב א׳</span>
          <span aria-hidden="true">·</span>
          <span>Kaggle Stroke Prediction Dataset</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">N = {eda.totalRecords.toLocaleString('he-IL')} רשומות קליניות</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">פיצול מרובד 80/20 ({eda.trainSize.toLocaleString('he-IL')} / {eda.testSize.toLocaleString('he-IL')})</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          אפיון המערכת וניתוח ראשוני של הנתונים (EDA)
        </h1>
        <p className="mt-2 max-w-3xl text-sm sm:text-base text-slate-600 leading-relaxed">
          מערכת תומכת החלטה קלינית (CDSS) לחיזוי מוקדם של סיכון לאירוע מוחי (Stroke). בתחום הרפואה,
          הטיות אלגוריתמיות הנובעות מחוסר איזון חריף במחלקת המטרה ומתת-ייצוג של תת-אוכלוסיות עלולות להוביל
          לפספוס אבחנות מצילות חיים בקרב נשים, מבוגרים מתחת לגיל 65 ותושבי אזורים כפריים.
        </p>
      </div>

      {/* KPI Strip — 4-Column Flat Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">גודל מאגר הנתונים</div>
          <div className="mt-2 text-3xl font-bold text-slate-900 font-mono-num">
            {eda.totalRecords.toLocaleString('he-IL')}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            10 מאפיינים קליניים ודמוגרפיים
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">שכיחות אירוע מוחי (Stroke = 1)</div>
          <div className="mt-2 text-3xl font-bold text-rose-700 font-mono-num">
            {eda.positiveRatePct}%
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {eda.positiveCount} חיוביים מול {eda.negativeCount.toLocaleString('he-IL')} שליליים
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">יחס חוסר איזון (Class Imbalance)</div>
          <div className="mt-2 text-3xl font-bold text-amber-700 font-mono-num">
            1 : {eda.imbalanceRatio}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            חוסר איזון חריף במחלקת המטרה
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">גיל ממוצע (שבץ מול ללא שבץ)</div>
          <div className="mt-2 text-3xl font-bold text-teal-800 font-mono-num">
            {eda.avgAgeStroke} <span className="text-base font-normal text-slate-400">/ {eda.avgAgeNoStroke}</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            גלוקוז ממוצע: {eda.avgGlucoseStroke} מול {eda.avgGlucoseNoStroke} mg/dL
          </div>
        </div>
      </div>

      {/* Domain Specification: Target & Protected Attributes */}
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <h2 className="text-lg font-semibold text-slate-900">
          הגדרת תכונת המטרה והמשתנים הרגישים (Protected Attributes)
        </h2>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-4 gap-6 pt-4 border-t border-slate-100">
          <div>
            <div className="text-xs font-medium text-teal-700">תכונת מטרה (Target)</div>
            <div className="mt-1 text-sm font-semibold text-slate-900 font-mono-num">stroke ∈ {'{0, 1}'}</div>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
              חיזוי בינארי האם המטופל מצוי בסיכון לאירוע מוחי הדורש התערבות ובירור רפואי מונע.
            </p>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-500">משתנה רגיש 1</div>
            <div className="mt-1 text-sm font-semibold text-slate-900">מגדר (Gender)</div>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
              נשים ({eda.byGender[0].totalPct}%) מול גברים ({eda.byGender[1].totalPct}%). תסמינים לא-טיפוסיים ותת-אבחון קרדיו-וסקולרי בנשים יוצרים פער בשיעור הזיהוי.
            </p>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-500">משתנה רגיש 2</div>
            <div className="mt-1 text-sm font-semibold text-slate-900">קבוצת גיל (Age Group)</div>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
              מתחת לגיל 65 ({eda.byAgeGroup[0].totalPct}% מהמאגר אך רק {eda.byAgeGroup[0].shareOfStrokesPct}% ממקרי השבץ) מול גילאי 65+. ייצוג חסר קיצוני בחיוביים גורם למודל בסיס להתעלם ממטופלים צעירים יותר בסיכון.
            </p>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-500">משתנה רגיש 3 (גיאוגרפי)</div>
            <div className="mt-1 text-sm font-semibold text-slate-900">אזור מגורים (Residence Type)</div>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
              אזור כפרי ({eda.byResidence[0].totalPct}%) מול אזור עירוני ({eda.byResidence[1].totalPct}%). פערי נגישות לרפואה מונעת מתבטאים בתת-תיעוד של גורמי רקע בפריפריה.
            </p>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Age distribution & Stroke Imbalance */}
        <div className="bg-white border border-slate-200 rounded-lg p-6">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900">
              התפלגות מטופלים ומקרי שבץ לפי קבוצות גיל
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              המחשת חוסר האיזון הכפול: מיעוט קיצוני של מקרי שבץ וריכוזם בקבוצות הגיל המבוגרות
            </p>
          </div>
          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={eda.ageHistogram} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="bin" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '12px',
                    direction: 'rtl',
                  }}
                />
                <Bar dataKey="noStroke" name="ללא אירוע מוחי (0)" fill="#CBD5E1" radius={[3, 3, 0, 0]} />
                <Bar dataKey="stroke" name="אירוע מוחי (1)" fill="#DC2626" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Share of Population vs Share of Positive Stroke Labels */}
        <div className="bg-white border border-slate-200 rounded-lg p-6">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900">
              ייצוג באוכלוסייה לעומת ייצוג במקרי השבץ החיוביים (%)
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              זיהוי תת-ייצוג (Under-representation) של תת-קבוצות דמוגרפיות במחלקת המטרה
            </p>
          </div>
          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={demographicChartData}
                margin={{ top: 10, right: 16, left: 0, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis unit="%" tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip
                  formatter={(value: unknown) => `${value}%`}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '12px',
                    direction: 'rtl',
                  }}
                />
                <Bar dataKey="sharePct" name="חלק באוכלוסייה הכללית (%)" fill="#64748B" radius={[3, 3, 0, 0]} />
                <Bar dataKey="strokeSharePct" name="חלק ממקרי השבץ (%)" fill="#0F766E" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Intersectional Under-representation Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="p-6 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">
            ניתוח הצטלבויות דמוגרפיות (Intersectional EDA: מגדר × גיל × אזור מגורים)
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            פירוט מספר הרשומות ומקרי השבץ בכל אחד מ-8 הקוהורטים — חושף דלילות חריפה בדוגמאות חיוביות מתחת לגיל 65
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="py-3 px-4">קוהורט דמוגרפי</th>
                <th className="py-3 px-4 text-left">סה״כ מטופלים</th>
                <th className="py-3 px-4 text-left">מקרי שבץ (Stroke = 1)</th>
                <th className="py-3 px-4 text-left">שיעור היארעות (%)</th>
                <th className="py-3 px-4">הערכת סיכון לייצוג חסר</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {eda.intersectional.map((row) => {
                const severe = row.strokes < 25;
                return (
                  <tr key={row.labelHe} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-medium text-slate-900">{row.labelHe}</td>
                    <td className="py-3 px-4 text-left font-mono-num text-slate-700">
                      {row.total.toLocaleString('he-IL')}
                    </td>
                    <td className="py-3 px-4 text-left font-mono-num font-semibold text-slate-900">
                      {row.strokes}
                    </td>
                    <td className="py-3 px-4 text-left font-mono-num text-slate-700">
                      {row.strokeRatePct.toFixed(2)}%
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {severe ? (
                        <span className="font-medium text-rose-700">
                          ייצוג חסר חריף בחיוביים — רגישות גבוהה להטיה
                        </span>
                      ) : (
                        <span className="font-medium text-teal-700">
                          ייצוג מספק יחסית במחלקת המטרה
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

      {/* Live Dataset Sample Explorer */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">דגימה מתוך מאגר הנתונים הגולמי</h3>
            <p className="text-xs text-slate-500 mt-1">
              סינון מהיר לבחינת רשומות אמיתיות מהמאגר לפני ביצוע נרמול ואיזון
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
            <button
              type="button"
              onClick={() => setSampleFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                sampleFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              כל הרשומות
            </button>
            <button
              type="button"
              onClick={() => setSampleFilter('stroke')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                sampleFilter === 'stroke'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              מקרי שבץ בלבד
            </button>
            <button
              type="button"
              onClick={() => setSampleFilter('under65')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                sampleFilter === 'under65'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              מתחת לגיל 65
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
              <tr>
                <th className="py-2.5 px-4">מזהה</th>
                <th className="py-2.5 px-4">מגדר</th>
                <th className="py-2.5 px-4 text-left">גיל</th>
                <th className="py-2.5 px-4">מגורים</th>
                <th className="py-2.5 px-4">יתר לחץ דם</th>
                <th className="py-2.5 px-4">מחלת לב</th>
                <th className="py-2.5 px-4 text-left">גלוקוז</th>
                <th className="py-2.5 px-4 text-left">BMI</th>
                <th className="py-2.5 px-4">תוצאה (Stroke)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSample.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 font-mono-num text-slate-500">#{r.id}</td>
                  <td className="py-2.5 px-4 text-slate-800">{r.gender === 'Female' ? 'אישה' : 'גבר'}</td>
                  <td className="py-2.5 px-4 text-left font-mono-num text-slate-900">{r.age}</td>
                  <td className="py-2.5 px-4 text-slate-700">{r.residenceType === 'Rural' ? 'כפרי' : 'עירוני'}</td>
                  <td className="py-2.5 px-4 text-slate-700">{r.hypertension ? 'כן' : 'לא'}</td>
                  <td className="py-2.5 px-4 text-slate-700">{r.heartDisease ? 'כן' : 'לא'}</td>
                  <td className="py-2.5 px-4 text-left font-mono-num text-slate-800">{r.avgGlucoseLevel.toFixed(1)}</td>
                  <td className="py-2.5 px-4 text-left font-mono-num text-slate-800">{r.bmi.toFixed(1)}</td>
                  <td className="py-2.5 px-4 font-semibold">
                    {r.stroke === 1 ? (
                      <span className="text-rose-700">אירוע מוחי (1)</span>
                    ) : (
                      <span className="text-slate-500">ללא אירוע (0)</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
