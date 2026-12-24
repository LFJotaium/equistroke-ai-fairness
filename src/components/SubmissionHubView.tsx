import React, { useState } from 'react';
import {
  CheckCircle2,
  Code2,
  Download,
  FileSpreadsheet,
  FileText,
  Link2,
  Loader2,
  Presentation,
} from 'lucide-react';
import { generateWordReport } from '../exporters/docxReportGenerator';
import { generatePowerPointDeck } from '../exporters/pptxDeckGenerator';
import type { SubmissionMetadata } from '../exporters/submissionMeta';
import {
  downloadColabNotebook,
  downloadReadmeMd,
  downloadSystemLinkTxt,
} from '../exporters/textAndCodeExporters';
import type { FairnessPipelineOutput } from '../ml/types';

interface SubmissionHubViewProps {
  pipeline: FairnessPipelineOutput;
  meta: SubmissionMetadata;
  onChangeMeta: (next: SubmissionMetadata) => void;
}

export const SubmissionHubView: React.FC<SubmissionHubViewProps> = ({
  pipeline,
  meta,
  onChangeMeta,
}) => {
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [downloadedKeys, setDownloadedKeys] = useState<Record<string, boolean>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const updateField = <K extends keyof SubmissionMetadata>(
    key: K,
    value: SubmissionMetadata[K]
  ) => {
    onChangeMeta({ ...meta, [key]: value });
  };

  const runExport = async (key: string, fn: () => Promise<void> | void) => {
    setBusyKey(key);
    setErrorMsg(null);
    try {
      await fn();
      setDownloadedKeys((prev) => ({ ...prev, [key]: true }));
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? `שגיאה בייצוא הקובץ: ${err.message}` : 'אירעה שגיאה בייצוא הקובץ.'
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleDownloadAll = async () => {
    setBusyKey('all');
    setErrorMsg(null);
    try {
      downloadSystemLinkTxt(pipeline, meta);
      await new Promise((r) => setTimeout(r, 250));
      await generateWordReport(pipeline, meta);
      await new Promise((r) => setTimeout(r, 350));
      await generatePowerPointDeck(pipeline, meta);
      await new Promise((r) => setTimeout(r, 300));
      downloadColabNotebook(meta);
      await new Promise((r) => setTimeout(r, 200));
      downloadReadmeMd(pipeline, meta);
      setDownloadedKeys({
        txt: true,
        docx: true,
        pptx: true,
        ipynb: true,
        readme: true,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? `שגיאה בהורדת החבילה: ${err.message}` : 'אירעה שגיאה בהורדת הקבצים.'
      );
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
            <span>מרכז הגשה וייצוא</span>
            <span aria-hidden="true">·</span>
            <span>תאריך הגשה: {meta.submissionDate}</span>
            <span aria-hidden="true">·</span>
            <span>התאמה מלאה לכל דרישות הקורס</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            הפקת קבצי ההגשה: TXT, דו״ח Word, מצגת PowerPoint ומחברת Colab
          </h1>
          <p className="mt-2 max-w-3xl text-sm sm:text-base text-slate-600 leading-relaxed">
            עדכנו את פרטי הסטודנטים והקישורים מטה — כל המסמכים מופקים בזמן אמת מתוך התוצאות המדעיות
            המדויקות של מנוע למידת המכונה במערכת, ללא פערים או סתירות בין הדו״ח, המצגת והקוד.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadAll}
          disabled={busyKey !== null}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
        >
          {busyKey === 'all' ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Download className="w-4 h-4" />
          )}
          <span>הורד את כל 5 קבצי ההגשה</span>
        </button>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-lg border border-rose-200 bg-rose-50 text-sm text-rose-800">
          {errorMsg}
        </div>
      )}

      {/* Editable Student & Link Details */}
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <h2 className="text-base font-semibold text-slate-900 mb-4">
          פרטי המגישים והקישורים (מוטמעים אוטומטית בשער הדו״ח, בשקף 1 ובקובץ ה-TXT)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label htmlFor="meta-names" className="block text-xs font-medium text-slate-700 mb-1.5">
              שמות הסטודנטים (יחיד או זוג)
            </label>
            <input
              id="meta-names"
              type="text"
              value={meta.studentNames}
              onChange={(e) => updateField('studentNames', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div>
            <label htmlFor="meta-ids" className="block text-xs font-medium text-slate-700 mb-1.5">
              מספרי תעודת זהות
            </label>
            <input
              id="meta-ids"
              type="text"
              value={meta.studentIds}
              onChange={(e) => updateField('studentIds', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div>
            <label htmlFor="meta-lecturer" className="block text-xs font-medium text-slate-700 mb-1.5">
              שם המרצה / הקורס
            </label>
            <input
              id="meta-lecturer"
              type="text"
              value={meta.lecturerName}
              onChange={(e) => updateField('lecturerName', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div>
            <label htmlFor="meta-sysurl" className="block text-xs font-medium text-slate-700 mb-1.5">
              קישור למערכת החיה (Live Web App URL)
            </label>
            <input
              id="meta-sysurl"
              type="url"
              dir="ltr"
              value={meta.systemUrl}
              onChange={(e) => updateField('systemUrl', e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono-num bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="meta-repourl" className="block text-xs font-medium text-slate-700 mb-1.5">
              קישור ל-GitHub / Google Drive (לשילוב בקובץ ה-TXT ובשער הדו״ח)
            </label>
            <input
              id="meta-repourl"
              type="url"
              dir="ltr"
              value={meta.repositoryUrl}
              onChange={(e) => updateField('repositoryUrl', e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono-num bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>
        </div>
      </div>

      {/* Primary 3 Required Deliverables */}
      <div className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">
          שלושת קבצי ההגשה הנדרשים (בהתאם להנחיות ההגשה)
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Deliverable 1: TXT */}
          <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between gap-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-teal-700">1. קובץ קישור למערכת</span>
                <Link2 className="w-5 h-5 text-slate-400" />
              </div>
              <h3 className="mt-2 text-lg font-bold text-slate-900">1_system_link.txt</h3>
              <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                קובץ TXT מובנה ומוכן להגשה הכולל את הקישור למערכת החיה, הקישור ל-Git/Drive, פרטי
                הסטודנטים ותקציר מדדי הביצוע וההוגנות של מודל הבסיס מול המודל המנצח.
              </p>
            </div>
            <button
              type="button"
              onClick={() => runExport('txt', () => downloadSystemLinkTxt(pipeline, meta))}
              disabled={busyKey !== null}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              {downloadedKeys.txt ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>הורד קובץ TXT</span>
            </button>
          </div>

          {/* Deliverable 2: Word Report (.docx) */}
          <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between gap-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-teal-700">2. דו״ח פרויקט מסכם ב-Word</span>
                <FileText className="w-5 h-5 text-slate-400" />
              </div>
              <h3 className="mt-2 text-lg font-bold text-slate-900">2_EquiStroke_Final_Report.docx</h3>
              <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                מסמך Word תקני בעברית (RTL מלא, עד 10 עמודים) הכולל דף שער, תקציר מנהלים, בחירת המאגר
                וטבלאות EDA, אנליזת FN מול FP ומדדי הוגנות, השוואת 6 המודלים, ארכיטקטורה ומסקנות אתיות.
              </p>
            </div>
            <button
              type="button"
              onClick={() => runExport('docx', () => generateWordReport(pipeline, meta))}
              disabled={busyKey !== null}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
            >
              {busyKey === 'docx' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : downloadedKeys.docx ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>הורד דו״ח Word (.docx)</span>
            </button>
          </div>

          {/* Deliverable 3: PowerPoint Deck (.pptx) */}
          <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between gap-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-teal-700">3. מצגת להגנה ולשיפוט</span>
                <Presentation className="w-5 h-5 text-slate-400" />
              </div>
              <h3 className="mt-2 text-lg font-bold text-slate-900">3_EquiStroke_Presentation.pptx</h3>
              <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                מצגת PowerPoint מקצועית בת 12 שקפים (16:9, עברית RTL) התואמת במדויק למבנה השקפים
                בהנחיות הקורס — כולל גרפי EDA והטיות מובנים וטבלת השוואת ביצועים מלאה.
              </p>
            </div>
            <button
              type="button"
              onClick={() => runExport('pptx', () => generatePowerPointDeck(pipeline, meta))}
              disabled={busyKey !== null}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
            >
              {busyKey === 'pptx' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : downloadedKeys.pptx ? (
                <CheckCircle2 className="w-4 h-4 text-teal-300" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>הורד מצגת PowerPoint (.pptx)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Repository / Code Deliverables */}
      <div className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">
          קבצי קוד מקור ותיעוד למאגר (GitHub / Google Drive Repository)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Code2 className="w-4 h-4 text-teal-700" />
                <span>4_fairness_stroke_pipeline.ipynb (Google Colab / Python)</span>
              </div>
              <p className="text-xs text-slate-600">
                מחברת Python נקייה ומודולרית (scikit-learn + imbalanced-learn) לשחזור מלא של שלבי ה-EDA,
                מודל הבסיס, SMOTE, Hybrid, Cost-Sensitive Loss וכיול ספי ההחלטה.
              </p>
            </div>
            <button
              type="button"
              onClick={() => runExport('ipynb', () => downloadColabNotebook(meta))}
              disabled={busyKey !== null}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {downloadedKeys.ipynb ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>הורד מחברת Colab</span>
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <FileSpreadsheet className="w-4 h-4 text-teal-700" />
                <span>README.md (תיעוד והנחיות הרצה)</span>
              </div>
              <p className="text-xs text-slate-600">
                קובץ תיעוד מפורט למאגר הקוד הכולל מבנה תיקיות, טבלת תוצאות מדויקת והוראות הרצה מלאות
                עבור אפליקציית ה-Web ומחברת ה-Python.
              </p>
            </div>
            <button
              type="button"
              onClick={() => runExport('readme', () => downloadReadmeMd(pipeline, meta))}
              disabled={busyKey !== null}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {downloadedKeys.readme ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>הורד README.md</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
