import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Download,
  FileDown,
  Menu,
  Presentation,
  Scale,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { EdaView } from './components/EdaView';
import { EthicsBaselineView } from './components/EthicsBaselineView';
import { LivePredictorView } from './components/LivePredictorView';
import { MitigationComparisonView } from './components/MitigationComparisonView';
import { PresentationPreviewView } from './components/PresentationPreviewView';
import { SubmissionHubView } from './components/SubmissionHubView';
import {
  getDefaultSubmissionMetadata,
  type SubmissionMetadata,
} from './exporters/submissionMeta';
import { runFairnessPipeline } from './ml/fairnessEngine';

type NavTabId =
  | 'eda'
  | 'ethics'
  | 'mitigation'
  | 'predictor'
  | 'presentation'
  | 'submission';

const NAV_ITEMS: {
  id: NavTabId;
  label: string;
  stageTag: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'eda', label: 'אפיון וניתוח נתונים (EDA)', stageTag: 'שלב א׳', icon: BarChart3 },
  { id: 'ethics', label: 'אתיקה ומודל בסיס', stageTag: 'שלב ב׳', icon: Scale },
  { id: 'mitigation', label: 'שיטות איזון והשוואה', stageTag: 'שלב ג׳', icon: SlidersHorizontal },
  { id: 'predictor', label: 'חיזוי חי ושקיפות (XAI)', stageTag: 'שלב ד׳', icon: Activity },
  { id: 'presentation', label: 'תצוגת מצגת (12 שקפים)', stageTag: 'הגנה', icon: Presentation },
  { id: 'submission', label: 'מרכז הגשה וייצוא קבצים', stageTag: 'הגשה', icon: FileDown },
];

export default function App() {
  const pipeline = useMemo(() => runFairnessPipeline(), []);
  const [activeTab, setActiveTab] = useState<NavTabId>('eda');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [meta, setMeta] = useState<SubmissionMetadata>(() => getDefaultSubmissionMetadata());

  const baselineModel = pipeline.models.find((m) => m.id === 'baseline')!;
  const currentNav = NAV_ITEMS.find((item) => item.id === activeTab)!;

  const handleSelectTab = (id: NavTabId) => {
    setActiveTab(id);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Desktop Persistent Sidebar (RTL Right Rail) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-68 lg:shrink-0 bg-white border-l border-slate-200 sticky top-0 h-screen">
        <div className="px-6 py-5 border-b border-slate-200">
          <div className="text-lg font-extrabold tracking-tight text-slate-900">
            EquiStroke AI
          </div>
          <div className="mt-1 text-xs text-slate-500">
            אתיקה יישומית בפיתוח מערכות AI
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="ניווט ראשי">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-right ${
                  isActive
                    ? 'bg-teal-50 text-teal-800 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-teal-700' : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="text-[11px] text-slate-400 shrink-0">{item.stageTag}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 text-xs text-slate-500 space-y-1">
          <div className="font-medium text-slate-700">Kaggle Stroke Dataset</div>
          <div className="tabular-nums">
            N = {pipeline.eda.totalRecords.toLocaleString('he-IL')} · הגשה {meta.submissionDate}
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Navigation */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[85vw] bg-white h-full border-l border-slate-200 flex flex-col shadow-xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <span className="text-base font-extrabold text-slate-900">EquiStroke AI</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="סגור תפריט"
                className="p-1.5 text-slate-500 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectTab(item.id)}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-right ${
                      isActive
                        ? 'bg-teal-50 text-teal-800 font-semibold'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    <span className="text-[11px] text-slate-400">{item.stageTag}</span>
                  </button>
                );
              })}
            </nav>
          </div>
          <button
            type="button"
            aria-label="סגור רקע תפריט"
            className="flex-1 bg-slate-900/40"
            onClick={() => setMobileNavOpen(false)}
          />
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Contextual Top Bar (Minimal SaaS Contract) */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="פתח תפריט ניווט"
              className="lg:hidden p-1.5 -mr-1.5 text-slate-600 hover:text-slate-900"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-500 truncate">
              <span className="font-semibold text-slate-900 whitespace-nowrap">EquiStroke AI</span>
              <span aria-hidden="true">/</span>
              <span className="truncate">{currentNav.label}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleSelectTab('submission')}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>ייצוא קבצי הגשה</span>
          </button>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-8 py-8">
          {activeTab === 'eda' && (
            <EdaView eda={pipeline.eda} datasetSample={pipeline.datasetSample} />
          )}
          {activeTab === 'ethics' && (
            <EthicsBaselineView baseline={baselineModel} requirements={pipeline.requirements} />
          )}
          {activeTab === 'mitigation' && (
            <MitigationComparisonView
              models={pipeline.models}
              sweeps={pipeline.sweeps}
              requirements={pipeline.requirements}
            />
          )}
          {activeTab === 'predictor' && (
            <LivePredictorView models={pipeline.models} predict={pipeline.predict} />
          )}
          {activeTab === 'presentation' && (
            <PresentationPreviewView pipeline={pipeline} meta={meta} />
          )}
          {activeTab === 'submission' && (
            <SubmissionHubView pipeline={pipeline} meta={meta} onChangeMeta={setMeta} />
          )}
        </main>
      </div>
    </div>
  );
}
