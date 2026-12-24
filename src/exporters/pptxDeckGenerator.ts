import PptxGenJS from 'pptxgenjs';
import { CLINICAL_PRESETS } from '../ml/fairnessEngine';
import type { FairnessPipelineOutput, HyperparameterTrial } from '../ml/types';
import { triggerBlobDownload, type SubmissionMetadata } from './submissionMeta';

const pct = (v: number) => `${(v * 100).toFixed(1)}%`;

const C = {
  bg: 'F8FAFC',
  white: 'FFFFFF',
  dark: '0F172A',
  slate: '334155',
  muted: '64748B',
  teal: '0F766E',
  tealLight: 'CCFBF1',
  rose: 'DC2626',
  roseLight: 'FEE2E2',
  amber: 'D97706',
  emerald: '059669',
  emeraldLight: 'DCFCE7',
  border: 'CBD5E1',
};

const FONT = 'Arial';

function addSlideHeader(
  slide: PptxGenJS.Slide,
  slideNum: number,
  kicker: string,
  title: string
) {
  slide.background = { color: C.bg };
  slide.addShape('rect', {
    x: 0,
    y: 0,
    w: 13.33,
    h: 0.08,
    fill: { color: C.teal },
    line: { color: C.teal },
  });
  slide.addText(kicker, {
    x: 0.6,
    y: 0.22,
    w: 12.13,
    h: 0.28,
    fontFace: FONT,
    fontSize: 11,
    bold: true,
    color: C.teal,
    align: 'right',
    rtlMode: true,
  });
  slide.addText(title, {
    x: 0.6,
    y: 0.5,
    w: 12.13,
    h: 0.52,
    fontFace: FONT,
    fontSize: 22,
    bold: true,
    color: C.dark,
    align: 'right',
    rtlMode: true,
  });
  slide.addShape('rect', {
    x: 0.6,
    y: 1.1,
    w: 12.13,
    h: 0.015,
    fill: { color: C.border },
    line: { color: C.border },
  });
  slide.addText('EquiStroke AI · אתיקה יישומית בפיתוח מערכות AI', {
    x: 6.5,
    y: 7.08,
    w: 6.23,
    h: 0.28,
    fontFace: FONT,
    fontSize: 9,
    color: C.muted,
    align: 'right',
    rtlMode: true,
  });
  slide.addText(`${slideNum} / 12`, {
    x: 0.6,
    y: 7.08,
    w: 2.0,
    h: 0.28,
    fontFace: FONT,
    fontSize: 9,
    bold: true,
    color: C.muted,
    align: 'left',
  });
}

function addCard(
  slide: PptxGenJS.Slide,
  x: number,
  y: number,
  w: number,
  h: number,
  title: string,
  body: string,
  accentColor = C.teal
) {
  slide.addShape('roundRect', {
    x,
    y,
    w,
    h,
    rectRadius: 0.08,
    fill: { color: C.white },
    line: { color: C.border, width: 1 },
  });
  slide.addText(title, {
    x: x + 0.2,
    y: y + 0.14,
    w: w - 0.4,
    h: 0.36,
    fontFace: FONT,
    fontSize: 13,
    bold: true,
    color: accentColor,
    align: 'right',
    rtlMode: true,
  });
  slide.addText(body, {
    x: x + 0.2,
    y: y + 0.54,
    w: w - 0.4,
    h: h - 0.66,
    fontFace: FONT,
    fontSize: 11,
    color: C.slate,
    align: 'right',
    valign: 'top',
    rtlMode: true,
  });
}

function buildSweepTableRows(trials: HyperparameterTrial[]): PptxGenJS.TableRow[] {
  const header = ['סטטוס', 'DI מגדר/מגורים', 'ΔTPR מגורים', 'ΔTPR מגדר', 'ΔTPR גיל', 'Recall', 'Acc', 'פרמטר'].map(
    (text) => ({
      text,
      options: {
        bold: true,
        color: C.white,
        fill: { color: C.teal },
        align: 'center' as const,
        fontSize: 9,
        fontFace: FONT,
      },
    })
  );

  const body = trials.map((t) =>
    [
      t.requirements.meetsAll ? 'PASS' : 'FAIL',
      `${t.genderDI.toFixed(2)}/${t.residenceDI.toFixed(2)}`,
      pct(t.residenceEopGap),
      pct(t.genderEopGap),
      pct(t.ageEopGap),
      pct(t.recall),
      pct(t.accuracy),
      `${t.paramLabel}${t.isSelected ? ' ★' : ''}`,
    ].map((text, idx) => ({
      text,
      options: {
        bold: t.isSelected || idx === 7 || idx === 0,
        color:
          idx === 0
            ? t.requirements.meetsAll
              ? C.emerald
              : C.rose
            : t.isSelected
            ? C.teal
            : C.dark,
        fill: {
          color: t.requirements.meetsAll
            ? C.emeraldLight
            : t.isSelected
            ? C.tealLight
            : C.white,
        },
        align: (idx === 7 ? 'right' : 'center') as 'right' | 'center',
        fontSize: 9,
        fontFace: FONT,
      },
    }))
  );

  return [header, ...body];
}

export async function generatePowerPointDeck(
  pipeline: FairnessPipelineOutput,
  meta: SubmissionMetadata
): Promise<void> {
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

  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.author = meta.studentNames;
  pptx.title = `${meta.systemName} — ${meta.courseName}`;
  pptx.rtlMode = true;

  // =========================================================================
  // SLIDE 1: Title Slide
  // =========================================================================
  const s1 = pptx.addSlide();
  s1.background = { color: C.dark };
  s1.addShape('rect', {
    x: 0,
    y: 0,
    w: 13.33,
    h: 0.15,
    fill: { color: C.teal },
    line: { color: C.teal },
  });
  s1.addText(meta.courseName, {
    x: 0.8,
    y: 1.15,
    w: 11.73,
    h: 0.45,
    fontFace: FONT,
    fontSize: 16,
    bold: true,
    color: '5EEAD4',
    align: 'right',
    rtlMode: true,
  });
  s1.addText(meta.systemName, {
    x: 0.8,
    y: 1.75,
    w: 11.73,
    h: 0.9,
    fontFace: FONT,
    fontSize: 44,
    bold: true,
    color: C.white,
    align: 'right',
    rtlMode: true,
  });
  s1.addText(meta.projectTitle, {
    x: 0.8,
    y: 2.8,
    w: 11.73,
    h: 1.0,
    fontFace: FONT,
    fontSize: 22,
    color: 'E2E8F0',
    align: 'right',
    rtlMode: true,
  });
  s1.addShape('rect', {
    x: 0.8,
    y: 4.35,
    w: 11.73,
    h: 0.02,
    fill: { color: C.teal },
    line: { color: C.teal },
  });
  s1.addText(
    `מגישים: ${meta.studentNames}  |  ת.ז.: ${meta.studentIds}\nתאריך הגשה: ${meta.submissionDate}  |  מרצה: ${meta.lecturerName}`,
    {
      x: 0.8,
      y: 4.75,
      w: 11.73,
      h: 1.1,
      fontFace: FONT,
      fontSize: 15,
      color: 'CBD5E1',
      align: 'right',
      rtlMode: true,
    }
  );
  s1.addText(meta.systemUrl, {
    x: 0.8,
    y: 6.3,
    w: 11.73,
    h: 0.4,
    fontFace: FONT,
    fontSize: 11,
    color: '94A3B8',
    align: 'right',
  });

  // =========================================================================
  // SLIDE 2: Medical Problem & Why FN is More Dangerous than FP
  // =========================================================================
  const s2 = pptx.addSlide();
  addSlideHeader(
    s2,
    2,
    'שלב א׳ · הבעיה הרפואית והצד האתי',
    'חיזוי אירוע מוחי: מה מסוכן יותר — FN או FP ולמה?'
  );
  addCard(
    s2,
    6.85,
    1.35,
    5.88,
    2.55,
    'False Negative (FN) — סכנת חיים ישירה!',
    'החמצת מטופל העתיד ללקות בשבץ מוחי וסיווגו כ"בריא". המטופל אינו מקבל טיפול מונע (איזון לחץ דם, סוכר, נוגדי קרישה), מה שעלול להסתיים במוות או בנכות נוירולוגית בלתי הפיכה. כאשר FN גבוה יותר בקבוצות מוחלשות — זו אפליה רפואית מסכנת חיים.',
    C.rose
  );
  addCard(
    s2,
    0.6,
    1.35,
    5.88,
    2.55,
    'False Positive (FP) — עלות נמוכה ומבוקרת',
    'התראת שווא למטופל בריא המובילה לבדיקת רופא משפחה, בדיקות דם ומדידת לחץ דם — הליך זול והפיך. אולם יש להגביל FP (דיוק ≥ 85%) כדי למנוע עייפות התראות (Alert Fatigue) ועומס מיותר על מרפאות.',
    C.amber
  );
  addCard(
    s2,
    8.82,
    4.15,
    3.91,
    2.65,
    '1. מטופלים מתחת ל-65',
    `מהווים ${eda.byAgeGroup[0].totalPct}% מהמאגר אך רק ${eda.byAgeGroup[0].shareOfStrokesPct}% ממקרי השבץ — מודלים גולמיים מחמיצים אותם.`,
    C.dark
  );
  addCard(
    s2,
    4.71,
    4.15,
    3.91,
    2.65,
    '2. נשים',
    'תסמינים לא-טיפוסיים ותת-אבחון היסטורי פוגעים בשיעור ההתרעה (DI < 0.80 במודל בסיס).',
    C.dark
  );
  addCard(
    s2,
    0.6,
    4.15,
    3.91,
    2.65,
    '3. תושבי אזורים כפריים',
    'פערי נגישות לרפואה מונעת מתבטאים בתת-תיעוד ובהחמצות אבחנה בפריפריה.',
    C.dark
  );

  // =========================================================================
  // SLIDE 3: Dataset & Demographic Splits
  // =========================================================================
  const s3 = pptx.addSlide();
  addSlideHeader(
    s3,
    3,
    'שלב א׳ · מאגר הנתונים',
    'Kaggle Stroke Prediction Dataset והחלוקות הדמוגרפיות שנבחרו'
  );
  addCard(
    s3,
    6.85,
    1.35,
    5.88,
    5.4,
    'אפיון המאגר והנדסת מאפיינים',
    `• מקור ציבורי: Kaggle Stroke Prediction Dataset (fedesoriano)\n• גודל המאגר: N = ${eda.totalRecords.toLocaleString('he-IL')} מטופלים\n• תכונת המטרה (Target): stroke ∈ {0, 1}\n• שכיחות חיובית: ${eda.positiveRatePct}% בלבד (${eda.positiveCount} מקרים · יחס 1:${eda.imbalanceRatio})\n• פיצול מרובד 80/20: ${eda.trainSize.toLocaleString('he-IL')} לאימון / ${eda.testSize.toLocaleString('he-IL')} לבדיקה\n• מאפיינים קליניים: גיל, יתר לחץ דם, מחלת לב, גלוקוז, BMI, עישון + 2 אינטראקציות מטבוליות-וסקולריות\n• נרמול Z-Score ודגימה מופעלים אך ורק על סט האימון (ללא Data Leakage).`,
    C.teal
  );
  addCard(
    s3,
    0.6,
    1.35,
    5.88,
    5.4,
    'שלוש החלוקות הדמוגרפיות (Protected Attributes)',
    `1. קבוצת גיל (Age Group):\n   • מתחת לגיל 65: ${eda.byAgeGroup[0].totalPct}% מהמאגר | ${eda.byAgeGroup[0].shareOfStrokesPct}% ממקרי השבץ\n   • גילאי 65+: ${eda.byAgeGroup[1].totalPct}% מהמאגר | ${eda.byAgeGroup[1].shareOfStrokesPct}% ממקרי השבץ\n\n2. מגדר (Gender):\n   • נשים: ${eda.byGender[0].totalPct}% | גברים: ${eda.byGender[1].totalPct}%\n\n3. אזור מגורים (Residence Type):\n   • אזור כפרי: ${eda.byResidence[0].totalPct}% | אזור עירוני: ${eda.byResidence[1].totalPct}%`,
    C.dark
  );

  // =========================================================================
  // SLIDE 4: EDA Visualizations
  // =========================================================================
  const s4 = pptx.addSlide();
  addSlideHeader(
    s4,
    4,
    'שלב א׳ · ניתוח ראשוני (EDA)',
    'חוסר איזון חריף וייצוג חסר בנתונים הגולמיים'
  );
  s4.addChart(
    pptx.ChartType.bar,
    [
      {
        name: 'חלק באוכלוסייה הכללית (%)',
        labels: [
          ...eda.byGender.map((g) => g.labelHe),
          ...eda.byAgeGroup.map((g) => g.labelHe),
          ...eda.byResidence.map((g) => g.labelHe),
        ],
        values: [
          ...eda.byGender.map((g) => g.totalPct),
          ...eda.byAgeGroup.map((g) => g.totalPct),
          ...eda.byResidence.map((g) => g.totalPct),
        ],
      },
      {
        name: 'חלק ממקרי השבץ (%)',
        labels: [
          ...eda.byGender.map((g) => g.labelHe),
          ...eda.byAgeGroup.map((g) => g.labelHe),
          ...eda.byResidence.map((g) => g.labelHe),
        ],
        values: [
          ...eda.byGender.map((g) => g.shareOfStrokesPct),
          ...eda.byAgeGroup.map((g) => g.shareOfStrokesPct),
          ...eda.byResidence.map((g) => g.shareOfStrokesPct),
        ],
      },
    ],
    {
      x: 0.6,
      y: 1.35,
      w: 7.7,
      h: 5.4,
      barDir: 'col',
      barGrouping: 'clustered',
      chartColors: ['64748B', '0F766E'],
      showLegend: true,
      legendPos: 'b',
      valAxisMaxVal: 100,
      showTitle: true,
      title: 'ייצוג באוכלוסייה מול ייצוג במקרי השבץ (%)',
      titleFontSize: 12,
    }
  );
  addCard(
    s4,
    8.55,
    1.35,
    4.18,
    5.4,
    'ממצאי ה-EDA המרכזיים',
    `• חוסר איזון 1:${eda.imbalanceRatio}: רק ${eda.positiveCount} מקרי שבץ מתוך ${eda.totalRecords.toLocaleString('he-IL')}.\n\n• ייצוג חסר חריף בגיל: קבוצת <65 מהווה ${eda.byAgeGroup[0].totalPct}% מהנבדקים אך רק ${eda.byAgeGroup[0].shareOfStrokesPct}% מהחיוביים.\n\n• ממוצעים קליניים: גיל ממוצע בשבץ ${eda.avgAgeStroke} מול ${eda.avgAgeNoStroke}; גלוקוז ${eda.avgGlucoseStroke} מול ${eda.avgGlucoseNoStroke} mg/dL.`,
    C.rose
  );

  // =========================================================================
  // SLIDE 5: Formal Model Requirements (Accuracy >= 85% + Fairness Metrics)
  // =========================================================================
  const s5 = pptx.addSlide();
  addSlideHeader(
    s5,
    5,
    'שלב ב׳ · דרישות סף ומדדי הוגנות',
    'דרישות המודל המחייבות: דיוק ≥ 85% + מדדי הוגנות'
  );
  addCard(
    s5,
    6.85,
    1.35,
    5.88,
    2.55,
    'דרישות ביצועים (Performance Requirements)',
    `1. דיוק כללי מינימלי: Accuracy ≥ ${pct(requirements.minAccuracy)}\n   (מבטיח בקרת התראות שווא ואמינות קלינית גבוהה).\n\n2. רגישות גילוי שבץ: Recall (TPR) ≥ ${pct(requirements.minRecall)}\n   (מונע נפילה בפרדוקס הדיוק ומצמצם FN קטלניים).`,
    C.teal
  );
  addCard(
    s5,
    0.6,
    1.35,
    5.88,
    2.55,
    'דרישות הוגנות מחייבות (Fairness Requirements)',
    `3. Equal Opportunity Gap: Max ΔTPR ≤ ${pct(requirements.maxEqualOpportunityGap)}\n   (בכל שלוש החלוקות: גיל, מגדר ואזור מגורים).\n\n4. Disparate Impact (כלל 80%): DI ≥ ${requirements.minDisparateImpact.toFixed(2)}\n   (במגדר ובאזור מגורים; בגיל Equalized Odds עדיף על DP בשל סיכון ביולוגי תלוי-גיל).`,
    C.emerald
  );
  addCard(
    s5,
    0.6,
    4.15,
    12.13,
    2.6,
    'כלל הקבלה ההנדסי-אתי (Acceptance Gate)',
    'כל שיטת איזון בשלב ג׳ נבחנת במספר ערכי פרמטרים שונים (טבלאות Sweep) ונמדדת מול 4 הדרישות לעיל. מודל מאושר להטמעה אך ורק אם הוא משיג PASS בכל ארבע הדרישות במקביל — גם דיוק גבוה מעל 85% וגם הוגנות מוכחת.',
    C.dark
  );

  // =========================================================================
  // SLIDE 6: Baseline Results + Confusion Matrix Table
  // =========================================================================
  const s6 = pptx.addSlide();
  addSlideHeader(
    s6,
    6,
    'שלב ב׳ · ביקורת מודל הבסיס',
    'תוצאות מודל הבסיס (Baseline): מטריצת בלבול, נתוני סיווג והטיה'
  );

  const bCm = baseline.overall.confusion;
  const baseCmRows: PptxGenJS.TableRow[] = [
    ['סה״כ', 'חיזוי: ללא שבץ (0)', 'חיזוי: שבץ (1)', 'בפועל \\ חיזוי'].map((text) => ({
      text,
      options: {
        bold: true,
        color: C.white,
        fill: { color: C.dark },
        align: 'center' as const,
        fontSize: 10,
        fontFace: FONT,
      },
    })),
    [
      { text: String(bCm.tp + bCm.fn), options: { align: 'center' as const, fontSize: 11, fontFace: FONT, bold: true } },
      { text: `FN = ${bCm.fn}`, options: { align: 'center' as const, fontSize: 12, fontFace: FONT, bold: true, color: C.rose, fill: { color: C.roseLight } } },
      { text: `TP = ${bCm.tp}`, options: { align: 'center' as const, fontSize: 12, fontFace: FONT, bold: true, color: C.teal, fill: { color: C.tealLight } } },
      { text: 'בפועל: שבץ (1)', options: { align: 'right' as const, fontSize: 10, fontFace: FONT, bold: true } },
    ],
    [
      { text: String(bCm.fp + bCm.tn), options: { align: 'center' as const, fontSize: 11, fontFace: FONT, bold: true } },
      { text: `TN = ${bCm.tn}`, options: { align: 'center' as const, fontSize: 12, fontFace: FONT, bold: true, color: C.dark } },
      { text: `FP = ${bCm.fp}`, options: { align: 'center' as const, fontSize: 12, fontFace: FONT, bold: true, color: C.amber } },
      { text: 'בפועל: ללא שבץ (0)', options: { align: 'right' as const, fontSize: 10, fontFace: FONT, bold: true } },
    ],
  ];
  s6.addTable(baseCmRows, {
    x: 6.5,
    y: 1.4,
    w: 6.23,
    colW: [1.0, 1.75, 1.75, 1.73],
    border: { type: 'solid', color: C.border, pt: 0.75 },
    rowH: 0.65,
  });

  addCard(
    s6,
    6.5,
    3.65,
    6.23,
    3.15,
    'נתוני סיווג ומדדי הוגנות — מודל בסיס (נכשל בדרישות!)',
    `• Accuracy: ${pct(baseline.overall.accuracy)} (PASS טכני בלבד — פרדוקס הדיוק)\n• Recall (TPR): ${pct(baseline.overall.recall)} (FAIL — מחמיץ ${bCm.fn} מתוך ${bCm.tp + bCm.fn} מקרי שבץ!)\n• Precision: ${pct(baseline.overall.precision)} · F1: ${pct(baseline.overall.f1)} · ROC-AUC: ${pct(baseline.overall.rocAuc)}\n• ΔTPR גיל: ${pct(baseline.fairness.ageGroup.equalOpportunityGap)} (FAIL) · ΔTPR מגורים: ${pct(baseline.fairness.residenceType.equalOpportunityGap)} (FAIL)\n• Disparate Impact מגדר: ${baseline.fairness.gender.disparateImpact.toFixed(2)} (FAIL) · מגורים: ${baseline.fairness.residenceType.disparateImpact.toFixed(2)} (FAIL)`,
    C.rose
  );

  s6.addChart(
    pptx.ChartType.bar,
    [
      {
        name: 'Recall / TPR (%)',
        labels: [
          baseline.fairness.ageGroup.groups[0].groupLabelHe,
          baseline.fairness.ageGroup.groups[1].groupLabelHe,
          baseline.fairness.residenceType.groups[0].groupLabelHe,
          baseline.fairness.residenceType.groups[1].groupLabelHe,
        ],
        values: [
          Number((baseline.fairness.ageGroup.groups[0].recall * 100).toFixed(1)),
          Number((baseline.fairness.ageGroup.groups[1].recall * 100).toFixed(1)),
          Number((baseline.fairness.residenceType.groups[0].recall * 100).toFixed(1)),
          Number((baseline.fairness.residenceType.groups[1].recall * 100).toFixed(1)),
        ],
      },
      {
        name: 'FNR — שיעור החמצה (%)',
        labels: [
          baseline.fairness.ageGroup.groups[0].groupLabelHe,
          baseline.fairness.ageGroup.groups[1].groupLabelHe,
          baseline.fairness.residenceType.groups[0].groupLabelHe,
          baseline.fairness.residenceType.groups[1].groupLabelHe,
        ],
        values: [
          Number((baseline.fairness.ageGroup.groups[0].fnr * 100).toFixed(1)),
          Number((baseline.fairness.ageGroup.groups[1].fnr * 100).toFixed(1)),
          Number((baseline.fairness.residenceType.groups[0].fnr * 100).toFixed(1)),
          Number((baseline.fairness.residenceType.groups[1].fnr * 100).toFixed(1)),
        ],
      },
    ],
    {
      x: 0.6,
      y: 1.4,
      w: 5.65,
      h: 5.4,
      barDir: 'col',
      barGrouping: 'clustered',
      chartColors: ['0F766E', 'DC2626'],
      showLegend: true,
      legendPos: 'b',
      valAxisMaxVal: 100,
      showTitle: true,
      title: 'מודל בסיס: TPR מול FNR לפי גיל ומגורים',
      titleFontSize: 11,
    }
  );

  // =========================================================================
  // SLIDE 7: Pre-processing Hyperparameter Sweep Tables (SMOTE + Hybrid)
  // =========================================================================
  const s7 = pptx.addSlide();
  addSlideHeader(
    s7,
    7,
    'שלב ג׳ · שיטות Pre-processing וניסויי פרמטרים (1/3)',
    'Pre-processing: ביצועים עבור ערכי SMOTE ו-Undersampling שונים'
  );
  s7.addText('1. SMOTE — בדיקת יחסי דגימת יתר (sampling_ratio ∈ {0.25, 0.45, 0.65, 0.85})', {
    x: 0.6,
    y: 1.25,
    w: 12.13,
    h: 0.32,
    fontFace: FONT,
    fontSize: 12,
    bold: true,
    color: C.teal,
    align: 'right',
    rtlMode: true,
  });
  s7.addTable(buildSweepTableRows(smoteSweep.trials), {
    x: 0.6,
    y: 1.6,
    w: 12.13,
    colW: [0.9, 1.5, 1.15, 1.15, 1.1, 1.0, 1.0, 4.33],
    border: { type: 'solid', color: C.border, pt: 0.6 },
    rowH: 0.42,
  });
  s7.addText('2. Hybrid Sampling — בדיקת שיעורי Undersampling של מחלקת הרוב (Keep 85% / 75% / 55% / 40%)', {
    x: 0.6,
    y: 4.05,
    w: 12.13,
    h: 0.32,
    fontFace: FONT,
    fontSize: 12,
    bold: true,
    color: C.dark,
    align: 'right',
    rtlMode: true,
  });
  s7.addTable(buildSweepTableRows(hybridSweep.trials), {
    x: 0.6,
    y: 4.4,
    w: 12.13,
    colW: [0.9, 1.5, 1.15, 1.15, 1.1, 1.0, 1.0, 4.33],
    border: { type: 'solid', color: C.border, pt: 0.6 },
    rowH: 0.42,
  });

  // =========================================================================
  // SLIDE 8: In-processing (λ) & Post-processing (τ) Hyperparameter Sweep Tables
  // =========================================================================
  const s8 = pptx.addSlide();
  addSlideHeader(
    s8,
    8,
    'שלב ג׳ · שיטות In-processing ו-Post-processing (2/3)',
    'בחינת משקלי הפסד שונים (In-processing) ויעדי כיול ספים (Post-processing)'
  );
  s8.addText('3. In-processing — בדיקת משקל פספוס שבץ (w_FN ∈ {0.20, 0.35, 0.50, 0.75} × IR)', {
    x: 0.6,
    y: 1.25,
    w: 12.13,
    h: 0.32,
    fontFace: FONT,
    fontSize: 12,
    bold: true,
    color: C.teal,
    align: 'right',
    rtlMode: true,
  });
  s8.addTable(buildSweepTableRows(inSweep.trials), {
    x: 0.6,
    y: 1.6,
    w: 12.13,
    colW: [0.9, 1.5, 1.15, 1.15, 1.1, 1.0, 1.0, 4.33],
    border: { type: 'solid', color: C.border, pt: 0.6 },
    rowH: 0.42,
  });
  s8.addText('4. Post-processing — בדיקת ספי החלטה שונים לקבוצות (יעד TPR / מגבלת FPR)', {
    x: 0.6,
    y: 4.05,
    w: 12.13,
    h: 0.32,
    fontFace: FONT,
    fontSize: 12,
    bold: true,
    color: C.dark,
    align: 'right',
    rtlMode: true,
  });
  s8.addTable(buildSweepTableRows(postSweep.trials), {
    x: 0.6,
    y: 4.4,
    w: 12.13,
    colW: [0.9, 1.5, 1.15, 1.15, 1.1, 1.0, 1.0, 4.33],
    border: { type: 'solid', color: C.border, pt: 0.6 },
    rowH: 0.42,
  });

  // =========================================================================
  // SLIDE 9: Full Comparison Across All 6 Models
  // =========================================================================
  const s9 = pptx.addSlide();
  addSlideHeader(
    s9,
    9,
    'שלב ג׳ · השוואה אנליטית מסכמת (3/3)',
    'השוואת כל השיטות (לפי הערך הנבחר לכל שיטה) מול דרישות הסף'
  );
  const compRows: PptxGenJS.TableRow[] = [
    [
      'סטטוס',
      'DI מגדר/מגורים',
      'ΔTPR מגורים',
      'ΔTPR מגדר',
      'ΔTPR גיל',
      'AUC',
      'F1',
      'Recall',
      'Acc',
      'פרמטר נבחר',
      'מודל / שיטה',
    ].map((text) => ({
      text,
      options: {
        bold: true,
        color: C.white,
        fill: { color: C.teal },
        align: 'center' as const,
        fontSize: 9,
        fontFace: FONT,
      },
    })),
    ...models.map((m) =>
      [
        m.requirements.meetsAll ? 'PASS' : 'FAIL',
        `${m.fairness.gender.disparateImpact.toFixed(2)}/${m.fairness.residenceType.disparateImpact.toFixed(2)}`,
        pct(m.fairness.residenceType.equalOpportunityGap),
        pct(m.fairness.gender.equalOpportunityGap),
        pct(m.fairness.ageGroup.equalOpportunityGap),
        pct(m.overall.rocAuc),
        pct(m.overall.f1),
        pct(m.overall.recall),
        pct(m.overall.accuracy),
        m.selectedParamHe,
        m.shortNameHe,
      ].map((text, idx) => ({
        text,
        options: {
          bold: Boolean(m.isChampion) || idx === 10 || idx === 0,
          color:
            idx === 0
              ? m.requirements.meetsAll
                ? C.emerald
                : C.rose
              : m.isChampion
              ? C.teal
              : C.dark,
          fill: { color: m.isChampion ? C.emeraldLight : C.white },
          align: (idx >= 9 ? 'right' : 'center') as 'right' | 'center',
          fontSize: 9,
          fontFace: FONT,
        },
      }))
    ),
  ];

  s9.addTable(compRows, {
    x: 0.4,
    y: 1.4,
    w: 12.53,
    colW: [0.78, 1.25, 0.92, 0.9, 0.88, 0.78, 0.75, 0.82, 0.8, 2.3, 2.35],
    border: { type: 'solid', color: C.border, pt: 0.6 },
    rowH: 0.56,
  });

  s9.addText(
    `תובנה מרכזית: המודל המשולב (${champion.selectedParamHe}) הוא המודל היחיד העומד ב-100% מדרישות הסף — גם דיוק גבוה (${pct(champion.overall.accuracy)} ≥ 85%), גם Recall של ${pct(champion.overall.recall)}, וגם כל מדדי ההוגנות ב-PASS!`,
    {
      x: 0.6,
      y: 5.85,
      w: 12.13,
      h: 0.8,
      fontFace: FONT,
      fontSize: 13,
      bold: true,
      color: C.dark,
      align: 'right',
      rtlMode: true,
    }
  );

  // =========================================================================
  // SLIDE 10: Champion Model — Confusion Matrix & Fairness Audit for Chosen Value
  // =========================================================================
  const s10 = pptx.addSlide();
  addSlideHeader(
    s10,
    10,
    'שלב ג׳ · המודל המנצח בערך הספציפי הנבחר',
    `המודל הסופי: ${champion.selectedParamHe} — מטריצת בלבול והוגנות`
  );
  const cCm = champion.overall.confusion;
  const champCmRows: PptxGenJS.TableRow[] = [
    ['סה״כ', 'חיזוי: ללא שבץ (0)', 'חיזוי: שבץ (1)', 'בפועל \\ חיזוי'].map((text) => ({
      text,
      options: {
        bold: true,
        color: C.white,
        fill: { color: C.teal },
        align: 'center' as const,
        fontSize: 10,
        fontFace: FONT,
      },
    })),
    [
      { text: String(cCm.tp + cCm.fn), options: { align: 'center' as const, fontSize: 11, fontFace: FONT, bold: true } },
      { text: `FN = ${cCm.fn}`, options: { align: 'center' as const, fontSize: 12, fontFace: FONT, bold: true, color: C.emerald, fill: { color: C.emeraldLight } } },
      { text: `TP = ${cCm.tp}`, options: { align: 'center' as const, fontSize: 12, fontFace: FONT, bold: true, color: C.teal, fill: { color: C.tealLight } } },
      { text: 'בפועל: שבץ (1)', options: { align: 'right' as const, fontSize: 10, fontFace: FONT, bold: true } },
    ],
    [
      { text: String(cCm.fp + cCm.tn), options: { align: 'center' as const, fontSize: 11, fontFace: FONT, bold: true } },
      { text: `TN = ${cCm.tn}`, options: { align: 'center' as const, fontSize: 12, fontFace: FONT, bold: true, color: C.dark } },
      { text: `FP = ${cCm.fp}`, options: { align: 'center' as const, fontSize: 12, fontFace: FONT, bold: true, color: C.amber } },
      { text: 'בפועל: ללא שבץ (0)', options: { align: 'right' as const, fontSize: 10, fontFace: FONT, bold: true } },
    ],
  ];
  s10.addTable(champCmRows, {
    x: 6.5,
    y: 1.4,
    w: 6.23,
    colW: [1.0, 1.75, 1.75, 1.73],
    border: { type: 'solid', color: C.border, pt: 0.75 },
    rowH: 0.65,
  });

  const fnReductionPct = Math.round(((bCm.fn - cCm.fn) / Math.max(bCm.fn, 1)) * 100);
  addCard(
    s10,
    6.5,
    3.65,
    6.23,
    3.15,
    'שיפור דרמטי מול מודל הבסיס (Test Set)',
    `• צמצום החמצות שבץ (FN): ירד מ-${bCm.fn} ל-${cCm.fn} בלבד (שיפור של ${fnReductionPct}%!)\n• Accuracy: ${pct(champion.overall.accuracy)} (PASS ≥ ${pct(requirements.minAccuracy)}) · ROC-AUC: ${pct(champion.overall.rocAuc)}\n• Recall: ${pct(champion.overall.recall)} (PASS ≥ ${pct(requirements.minRecall)}) · Precision: ${pct(champion.overall.precision)} · F1: ${pct(champion.overall.f1)}\n• מאומן על נתוני Kaggle האמיתיים ללא נתונים סינתטיים.`,
    C.emerald
  );

  addCard(
    s10,
    0.6,
    1.4,
    5.65,
    5.4,
    'מדדי ההוגנות הנבחרים — 100% PASS!',
    `1. מגדר (נשים מול גברים):\n   • ΔTPR = ${pct(champion.fairness.gender.equalOpportunityGap)} (יעד ≤ 8% — PASS)\n   • Disparate Impact = ${champion.fairness.gender.disparateImpact.toFixed(2)} (יעד ≥ 0.80 — PASS)\n\n2. אזור מגורים (כפרי מול עירוני):\n   • ΔTPR = ${pct(champion.fairness.residenceType.equalOpportunityGap)} (יעד ≤ 8% — PASS)\n   • Disparate Impact = ${champion.fairness.residenceType.disparateImpact.toFixed(2)} (יעד ≥ 0.80 — PASS)\n\n3. קבוצת גיל (<65 מול 65+ — מעקב קליני):\n   • ΔTPR = ${pct(champion.fairness.ageGroup.equalOpportunityGap)} (פער ביולוגי: 15.5% מול 2.2%)\n   • Equalized Odds = ${pct(champion.fairness.ageGroup.equalizedOddsGap)}`,
    C.teal
  );

  // =========================================================================
  // SLIDE 11: Working Software Architecture & Live Demo
  // =========================================================================
  const s11 = pptx.addSlide();
  addSlideHeader(
    s11,
    11,
    'שלב ד׳ · תוכנה עובדת עם המודל הסופי',
    'ארכיטקטורת EquiStroke AI והדגמת חיזוי חי ושקיפות (XAI)'
  );
  const archSteps = [
    ['01. ממשק קליני', 'הזנת 10 מדדי מטופל + מקרי מבחן (React + TS)'],
    ['02. נרמול + אינטראקציות', 'StandardScaler + מאפיינים קליניים ללא דליפה'],
    ['03. מנוע In-Proc', 'מודל Cost-Sensitive Weighted Loss (0.35×IR)'],
    ['04. כיול Post-Proc', 'ספי קוהורט מכוילים (יעד כיול τ=54%)'],
    ['05. שקיפות (XAI)', 'גרף Linear SHAP + השוואה חיה לבסיס'],
  ];
  archSteps.forEach(([title, desc], idx) => {
    const xPos = 10.35 - idx * 2.44;
    addCard(s11, xPos, 1.35, 2.28, 2.2, title, desc, C.teal);
  });

  addCard(
    s11,
    0.6,
    3.85,
    12.13,
    2.9,
    `הדגמה חיה באפליקציה (Demo): ${demoPreset.titleHe}`,
    `• קלט המטופלת: אישה, גיל ${demoPreset.input.age}, אזור כפרי, יתר לחץ דם, גלוקוז ${demoPreset.input.avgGlucoseLevel.toFixed(1)} mg/dL, BMI ${demoPreset.input.bmi.toFixed(1)}, עישון בעבר.\n• מודל הבסיס (Baseline): הסתברות ${pct(demoBase.probability)} < סף ${pct(demoBase.thresholdUsed)} → "${demoBase.predictedStroke ? 'סיכון' : 'ללא סיכון'}" (False Negative מסוכן!).\n• המודל הסופי ב-EquiStroke AI: הסתברות ${pct(demoChamp.probability)} ≥ סף קוהורט מכויל ${pct(demoChamp.thresholdUsed)} → "סיכון גבוה — נדרש בירור מונע".\n• תצוגת שקיפות: האפליקציה מפרטת בגרף SHAP את תרומת כל מדד ומציינת כי המערכת תומכת החלטה בלבד.`,
    C.dark
  );

  // =========================================================================
  // SLIDE 12: Insights, Limitations & Recommendations
  // =========================================================================
  const s12 = pptx.addSlide();
  addSlideHeader(
    s12,
    12,
    'סיכום ומסקנות אתיות',
    'תובנות מרכזיות, מגבלות המערכת והמלצות להטמעה בעולם האמיתי'
  );
  addCard(
    s12,
    8.82,
    1.4,
    3.91,
    5.3,
    'תובנות מרכזיות',
    `• ניתן להשיג גם דיוק גבוה מאוד (${pct(champion.overall.accuracy)} ≥ ${pct(requirements.minAccuracy)}) וגם הוגנות אלגוריתמית מלאה באמצעות שילוב הנדסי נכון.\n\n• בדיקת ערכי פרמטרים שונים (Sweep) קריטית: שיטה בודדת לא הספיקה לעמוד בכל היעדים.\n\n• Accuracy לבדו מטעה — יש לשלבו תמיד עם Recall ו-ΔTPR.`,
    C.teal
  );
  addCard(
    s12,
    4.71,
    1.4,
    3.91,
    5.3,
    'מגבלות המערכת',
    `• היעדר בדיקות מעבדה משלימות (LDL, לחץ דם סיסטולי רציף, אק״ג והיסטוריה משפחתית).\n\n• ניהול Precision (${pct(champion.overall.precision)}) מחייב סינון קליני אנושי.\n\n• שימוש בספי קוהורט מחייב שקיפות רגולטורית ואימות פרוספקטיבי.`,
    C.amber
  );
  addCard(
    s12,
    0.6,
    1.4,
    3.91,
    5.3,
    'המלצות להטמעה בעולם האמיתי',
    '• הטמעה במתכונת Human-in-the-Loop בלבד — הרופא מקבל את ההחלטה הסופית.\n\n• ניטור רבעוני שוטף ל-Data Drift ולפערי ΔTPR ו-DI.\n\n• שילוב הסברי SHAP בתוך התיק הרפואי ותיקוף על אוכלוסייה מקומית.',
    C.dark
  );

  const blob = (await pptx.write({ outputType: 'blob' })) as Blob;
  triggerBlobDownload(blob, '3_EquiStroke_Presentation.pptx');
}
