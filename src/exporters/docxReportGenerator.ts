import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  PageBreak,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import type { ConfusionMatrix, FairnessPipelineOutput } from '../ml/types';
import { triggerBlobDownload, type SubmissionMetadata } from './submissionMeta';

const pct = (v: number) => `${(v * 100).toFixed(1)}%`;

const FONT_NAME = 'Arial';
const COLOR_DARK = '0F172A';
const COLOR_TEAL = '0F766E';
const COLOR_MUTED = '475569';
const COLOR_BORDER = 'CBD5E1';
const COLOR_HEADER_BG = '0F766E';
const COLOR_ZEBRA_BG = 'F8FAFC';

function rtlParagraph(
  text: string,
  options?: {
    bold?: boolean;
    size?: number;
    color?: string;
    spacingAfter?: number;
    spacingBefore?: number;
    alignment?: (typeof AlignmentType)[keyof typeof AlignmentType];
    heading?: (typeof HeadingLevel)[keyof typeof HeadingLevel];
  }
): Paragraph {
  return new Paragraph({
    bidirectional: true,
    alignment: options?.alignment ?? AlignmentType.RIGHT,
    heading: options?.heading,
    spacing: {
      before: options?.spacingBefore ?? 50,
      after: options?.spacingAfter ?? 110,
      line: 260,
    },
    children: [
      new TextRun({
        text,
        rightToLeft: true,
        font: FONT_NAME,
        bold: options?.bold ?? false,
        size: options?.size ?? 20, // 10pt for crisp academic density within 10 pages
        color: options?.color ?? COLOR_DARK,
      }),
    ],
  });
}

function rtlBullet(title: string, body: string): Paragraph {
  return new Paragraph({
    bidirectional: true,
    alignment: AlignmentType.RIGHT,
    spacing: { before: 30, after: 80, line: 260 },
    indent: { right: 280 },
    children: [
      new TextRun({
        text: `• ${title}: `,
        rightToLeft: true,
        font: FONT_NAME,
        bold: true,
        size: 20,
        color: COLOR_DARK,
      }),
      new TextRun({
        text: body,
        rightToLeft: true,
        font: FONT_NAME,
        size: 20,
        color: COLOR_MUTED,
      }),
    ],
  });
}

function sectionTitle(num: string, title: string): Paragraph {
  return new Paragraph({
    bidirectional: true,
    alignment: AlignmentType.RIGHT,
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 220, after: 110 },
    border: {
      bottom: {
        color: COLOR_TEAL,
        space: 4,
        style: BorderStyle.SINGLE,
        size: 8,
      },
    },
    children: [
      new TextRun({
        text: `${num}. ${title}`,
        rightToLeft: true,
        font: FONT_NAME,
        bold: true,
        size: 26,
        color: COLOR_TEAL,
      }),
    ],
  });
}

function subTitle(title: string): Paragraph {
  return rtlParagraph(title, {
    bold: true,
    size: 21,
    color: COLOR_DARK,
    spacingBefore: 140,
    spacingAfter: 70,
  });
}

function buildRtlTable(headers: string[], rows: string[][]): Table {
  const cellBorders = {
    top: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER },
    bottom: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER },
    left: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER },
    right: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER },
  };

  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map(
      (h) =>
        new TableCell({
          borders: cellBorders,
          shading: { fill: COLOR_HEADER_BG, type: ShadingType.CLEAR },
          margins: { top: 65, bottom: 65, left: 75, right: 75 },
          children: [
            new Paragraph({
              bidirectional: true,
              alignment: AlignmentType.RIGHT,
              children: [
                new TextRun({
                  text: h,
                  rightToLeft: true,
                  font: FONT_NAME,
                  bold: true,
                  size: 16,
                  color: 'FFFFFF',
                }),
              ],
            }),
          ],
        })
    ),
  });

  const bodyRows = rows.map(
    (row, idx) =>
      new TableRow({
        children: row.map(
          (cellText, cIdx) =>
            new TableCell({
              borders: cellBorders,
              shading:
                idx % 2 === 1
                  ? { fill: COLOR_ZEBRA_BG, type: ShadingType.CLEAR }
                  : undefined,
              margins: { top: 55, bottom: 55, left: 75, right: 75 },
              children: [
                new Paragraph({
                  bidirectional: true,
                  alignment: cIdx === 0 ? AlignmentType.RIGHT : AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: cellText,
                      rightToLeft: true,
                      font: FONT_NAME,
                      bold: cIdx === 0,
                      size: 16,
                      color: COLOR_DARK,
                    }),
                  ],
                }),
              ],
            })
        ),
      })
  );

  return new Table({
    visuallyRightToLeft: true,
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [headerRow, ...bodyRows],
  });
}

function buildConfusionMatrixTable(cm: ConfusionMatrix): Table {
  const pos = cm.tp + cm.fn;
  const neg = cm.fp + cm.tn;
  return buildRtlTable(
    ['בפועל \\ חיזוי', 'חיזוי: שבץ (1)', 'חיזוי: ללא שבץ (0)', 'סה״כ'],
    [
      ['בפועל: שבץ (1)', `TP = ${cm.tp}`, `FN = ${cm.fn}`, String(pos)],
      ['בפועל: ללא שבץ (0)', `FP = ${cm.fp}`, `TN = ${cm.tn}`, String(neg)],
      ['סה״כ חיזויים', String(cm.tp + cm.fp), String(cm.fn + cm.tn), String(pos + neg)],
    ]
  );
}

export async function generateWordReport(
  pipeline: FairnessPipelineOutput,
  meta: SubmissionMetadata
): Promise<void> {
  const { eda, models, sweeps, requirements } = pipeline;
  const baseline = models.find((m) => m.id === 'baseline')!;
  const champion = models.find((m) => m.isChampion)!;

  const sweepSections: (Paragraph | Table)[] = [];
  sweeps.forEach((sw, idx) => {
    sweepSections.push(
      subTitle(`טבלה ${idx + 4}: ${sw.methodTitleHe} — פרמטר נבדק: ${sw.parameterNameHe}`)
    );
    sweepSections.push(rtlParagraph(sw.parameterDescriptionHe, { size: 19, color: COLOR_MUTED }));
    sweepSections.push(
      buildRtlTable(
        [
          'ערך פרמטר',
          'Accuracy (≥85%)',
          'Precision',
          `Recall (≥${pct(requirements.minRecall)})`,
          'F1',
          'ΔTPR גיל',
          'ΔTPR מגדר',
          'ΔTPR מגורים',
          'DI מגדר/מגורים',
          'סטטוס',
        ],
        sw.trials.map((t) => [
          `${t.paramLabel}${t.isSelected ? ' ★' : ''}`,
          pct(t.accuracy),
          pct(t.precision),
          pct(t.recall),
          pct(t.f1),
          pct(t.ageEopGap),
          pct(t.genderEopGap),
          pct(t.residenceEopGap),
          `${t.genderDI.toFixed(2)} / ${t.residenceDI.toFixed(2)}`,
          t.requirements.meetsAll ? 'PASS' : 'FAIL',
        ])
      )
    );
  });

  const doc = new Document({
    creator: meta.studentNames,
    title: `${meta.systemName} - דו"ח פרויקט מסכם`,
    description: meta.projectTitle,
    sections: [
      {
        properties: {
          page: {
            margin: { top: 900, bottom: 900, left: 850, right: 850 },
          },
        },
        children: [
          // ===================== COVER PAGE =====================
          rtlParagraph(`קורס: ${meta.courseName}`, {
            bold: true,
            size: 24,
            color: COLOR_TEAL,
            alignment: AlignmentType.CENTER,
            spacingBefore: 1000,
            spacingAfter: 180,
          }),
          rtlParagraph(`דו"ח פרויקט מסכם — ${meta.systemName}`, {
            bold: true,
            size: 42,
            color: COLOR_DARK,
            alignment: AlignmentType.CENTER,
            spacingBefore: 180,
            spacingAfter: 200,
          }),
          rtlParagraph(meta.projectTitle, {
            size: 24,
            color: COLOR_MUTED,
            alignment: AlignmentType.CENTER,
            spacingAfter: 500,
          }),
          rtlParagraph('מערכת תומכת החלטה קלינית (CDSS) לחיזוי מוקדם של סיכון לאירוע מוחי', {
            bold: true,
            size: 21,
            color: COLOR_TEAL,
            alignment: AlignmentType.CENTER,
            spacingAfter: 700,
          }),
          buildRtlTable(
            ['שדה', 'פרטים'],
            [
              ['מגישים / סטודנטים', meta.studentNames],
              ['מספרי ת.ז.', meta.studentIds],
              ['מרצה / צוות הקורס', meta.lecturerName],
              ['תאריך הגשה', meta.submissionDate],
              ['קישור למערכת החיה', meta.systemUrl],
              ['קישור למאגר הקוד (Git / Drive)', meta.repositoryUrl],
            ]
          ),
          new Paragraph({ children: [new PageBreak()] }),

          // ===================== CHAPTER 1 =====================
          sectionTitle('1', 'הבעיה הרפואית, אסימטריית FN מול FP ודרישות המודל'),
          rtlParagraph(
            `אירוע מוחי (Stroke) הוא אחד מגורמי התמותה והנכות הנוירולוגית הקבועה המובילים בעולם. זיהוי מוקדם של מטופלים בסיכון גבוה מאפשר טיפול מונע מציל חיים. עם זאת, במאגרים רפואיים אמיתיים שיעור מקרי השבץ נמוך מאוד (~${eda.positiveRatePct}%), מה שמוביל מודלי למידת מכונה סטנדרטיים ל"פרדוקס הדיוק" ולאפליה שיטתית נגד אוכלוסיות בייצוג חסר.`
          ),
          rtlBullet(
            'מה מסוכן יותר — FN או FP ולמה?',
            'False Negative (החמצת מטופל בסיכון אמיתי לשבץ) מסוכן ויקר בסדרי גודל מ-False Positive (התראת שווא). FN עלול להסתיים במוות או בנכות קבועה כתוצאה מהיעדר טיפול מונע, בעוד FP מוביל לבדיקות דם, מדידת לחץ דם ופגישת רופא משפחה בלבד — עלות נמוכה והפיכה. יחד עם זאת, נדרש לשמור על Accuracy ≥ 85% כדי למנוע הצפת המערכת הרפואית בהתראות שווא.'
          ),
          rtlBullet(
            'מי נפגע מהטיה אלגוריתמית במערכת זו',
            'מטופלים מתחת לגיל 65 (ייצוג חסר קיצוני בקרב מקרי השבץ), נשים (תסמינים קרדיו-וסקולריים לא-טיפוסיים ותת-אבחון היסטורי), ותושבי אזורים כפריים (פערי נגישות לרפואה מונעת ותת-תיעוד).'
          ),

          subTitle('טבלה 1: דרישות הסף הרשמיות למודל הסופי (Model Acceptance Requirements)'),
          buildRtlTable(
            ['דרישת סף מחייבת', 'ערך יעד', 'מודל בסיס', 'המודל המנצח', 'סטטוס במנצח'],
            [
              [
                'דיוק כללי מינימלי (Accuracy)',
                `≥ ${pct(requirements.minAccuracy)}`,
                pct(baseline.overall.accuracy),
                pct(champion.overall.accuracy),
                champion.requirements.accuracyPass ? 'PASS' : 'FAIL',
              ],
              [
                'רגישות גילוי שבץ (Recall / TPR)',
                `≥ ${pct(requirements.minRecall)}`,
                pct(baseline.overall.recall),
                pct(champion.overall.recall),
                champion.requirements.recallPass ? 'PASS' : 'FAIL',
              ],
              [
                'מדד הוגנות 1: פער Equal Opportunity (Max ΔTPR מגדר ומגורים)',
                `≤ ${pct(requirements.maxEqualOpportunityGap)}`,
                pct(baseline.requirements.maxEopGap),
                pct(champion.requirements.maxEopGap),
                champion.requirements.eopGapPass ? 'PASS' : 'FAIL',
              ],
              [
                'מדד הוגנות 2: Disparate Impact (מגדר ומגורים)',
                `≥ ${requirements.minDisparateImpact.toFixed(2)}`,
                baseline.requirements.minGenderResDI.toFixed(2),
                champion.requirements.minGenderResDI.toFixed(2),
                champion.requirements.disparateImpactPass ? 'PASS' : 'FAIL',
              ],
            ]
          ),

          // ===================== CHAPTER 2 =====================
          sectionTitle('2', 'מאגר הנתונים, חלוקות דמוגרפיות וניתוח ראשוני (EDA)'),
          rtlParagraph(
            `נבחר מאגר הנתונים הציבורי Kaggle Stroke Prediction Dataset (N = ${eda.totalRecords.toLocaleString('he-IL')}), הכולל 10 מאפיינים קליניים ודמוגרפיים ותכונת מטרה בינארית (stroke ∈ {0,1}) בשכיחות של ${eda.positiveRatePct}% בלבד (יחס חוסר איזון 1:${eda.imbalanceRatio}). המאגר פוצל בפיצול מרובד 80/20 (${eda.trainSize.toLocaleString('he-IL')} לאימון ו-${eda.testSize.toLocaleString('he-IL')} לבדיקה), תוך הנדסת שני מאפייני אינטראקציה קליניים ונרמול Z-Score על סט האימון בלבד למניעת Data Leakage.`
          ),
          subTitle('טבלה 2: החלוקות הדמוגרפיות שנבחרו (Protected Attributes) וניתוח ייצוג חסר'),
          buildRtlTable(
            ['חלוקה דמוגרפית', 'מספר מטופלים', 'חלק באוכלוסייה', 'מקרי שבץ', 'שיעור שבץ', 'חלק ממקרי השבץ'],
            [
              ...eda.byAgeGroup.map((g) => [
                `גיל: ${g.labelHe}`,
                g.total.toLocaleString('he-IL'),
                `${g.totalPct}%`,
                String(g.strokes),
                `${g.strokeRatePct}%`,
                `${g.shareOfStrokesPct}%`,
              ]),
              ...eda.byGender.map((g) => [
                `מגדר: ${g.labelHe}`,
                g.total.toLocaleString('he-IL'),
                `${g.totalPct}%`,
                String(g.strokes),
                `${g.strokeRatePct}%`,
                `${g.shareOfStrokesPct}%`,
              ]),
              ...eda.byResidence.map((g) => [
                `מגורים: ${g.labelHe}`,
                g.total.toLocaleString('he-IL'),
                `${g.totalPct}%`,
                String(g.strokes),
                `${g.strokeRatePct}%`,
                `${g.shareOfStrokesPct}%`,
              ]),
            ]
          ),

          // ===================== CHAPTER 3 =====================
          sectionTitle('3', 'תוצאות מודל הבסיס (Baseline): מטריצת בלבול ונתוני סיווג'),
          rtlParagraph(
            `מודל הבסיס (רגרסיה לוגיסטית סטנדרטית על נתונים גולמיים, סף 0.50) ממחיש בצורה חדה את פרדוקס הדיוק: Accuracy = ${pct(baseline.overall.accuracy)}, Precision = ${pct(baseline.overall.precision)}, Specificity = ${pct(baseline.overall.specificity)}, F1 = ${pct(baseline.overall.f1)}, ROC-AUC = ${pct(baseline.overall.rocAuc)}, אך Recall = ${pct(baseline.overall.recall)} בלבד! בנוסף נכשל המודל במדדי ההוגנות: ΔTPR גיל = ${pct(baseline.fairness.ageGroup.equalOpportunityGap)}, ΔTPR מגורים = ${pct(baseline.fairness.residenceType.equalOpportunityGap)}, DI מגדר = ${baseline.fairness.gender.disparateImpact.toFixed(2)}, DI מגורים = ${baseline.fairness.residenceType.disparateImpact.toFixed(2)}.`
          ),
          subTitle(`טבלה 3: מטריצת הבלבול של מודל הבסיס (Test Set, N = ${eda.testSize.toLocaleString('he-IL')})`),
          buildConfusionMatrixTable(baseline.overall.confusion),

          new Paragraph({ children: [new PageBreak()] }),

          // ===================== CHAPTER 4 =====================
          sectionTitle('4', 'ניסויי פרמטרים (Hyperparameter Sweeps) לכל שיטת איזון'),
          rtlParagraph(
            `במסגרת שלב ג׳ יישמנו חמש גישות איזון מכל שלוש הרמות (Pre-processing, In-processing, Post-processing ושילוב אופטימלי). עבור כל שיטה בדקנו 4 ערכי פרמטרים שונים (יחסי SMOTE, שיעורי Undersampling, ערכי λ באילוץ ההוגנות, וספי החלטה τ) להערכת העמידה בדרישת Accuracy ≥ 85% ובמדדי ההוגנות:`
          ),
          ...sweepSections,

          new Paragraph({ children: [new PageBreak()] }),

          // ===================== CHAPTER 5 =====================
          sectionTitle('5', 'השוואה מסכמת ותוצאות המודל המנצח בערך הספציפי הנבחר'),
          subTitle('טבלה 9: השוואה מסכמת בין כל המודלים לפי הפרמטר האופטימלי לכל שיטה'),
          buildRtlTable(
            [
              'מודל / שיטה',
              'פרמטר נבחר',
              'Accuracy',
              'Recall ↑',
              'F1',
              'AUC',
              'ΔTPR גיל',
              'ΔTPR מגדר',
              'ΔTPR מגורים',
              'DI מגדר/מגורים',
              'סטטוס',
            ],
            models.map((m) => [
              m.shortNameHe,
              m.selectedParamHe,
              pct(m.overall.accuracy),
              pct(m.overall.recall),
              pct(m.overall.f1),
              pct(m.overall.rocAuc),
              pct(m.fairness.ageGroup.equalOpportunityGap),
              pct(m.fairness.gender.equalOpportunityGap),
              pct(m.fairness.residenceType.equalOpportunityGap),
              `${m.fairness.gender.disparateImpact.toFixed(2)} / ${m.fairness.residenceType.disparateImpact.toFixed(2)}`,
              m.requirements.meetsAll ? 'PASS' : 'FAIL',
            ])
          ),

          subTitle(
            `טבלה 10: מטריצת הבלבול של המודל המנצח (${champion.selectedParamHe}, Test Set N = ${eda.testSize.toLocaleString('he-IL')})`
          ),
          rtlParagraph(
            `המודל המנצח (${champion.selectedParamHe}) הוא המודל היחיד העומד ב-100% מכל דרישות הסף: Accuracy = ${pct(champion.overall.accuracy)} (מעל ${pct(requirements.minAccuracy)}), Recall = ${pct(champion.overall.recall)} (זיהוי ${champion.overall.confusion.tp} מתוך ${champion.overall.confusion.tp + champion.overall.confusion.fn} מקרי שבץ, לעומת ${baseline.overall.confusion.tp} בלבד בבסיס!), Precision = ${pct(champion.overall.precision)}, F1 = ${pct(champion.overall.f1)}, ROC-AUC = ${pct(champion.overall.rocAuc)}.`
          ),
          buildConfusionMatrixTable(champion.overall.confusion),
          subTitle('טבלה 11: מדדי הוגנות נבחרים של המודל המנצח לפי תת-אוכלוסיות'),
          buildRtlTable(
            ['משתנה רגיש', 'קבוצה מוחלשת (TPR)', 'קבוצת רוב (TPR)', 'ΔTPR (יעד ≤8%)', 'Equalized Odds', 'Disparate Impact'],
            (['ageGroup', 'gender', 'residenceType'] as const).map((k) => {
              const f = champion.fairness[k];
              return [
                f.attributeLabelHe,
                `${f.groups[0].groupLabelHe}: ${pct(f.groups[0].recall)}`,
                `${f.groups[1].groupLabelHe}: ${pct(f.groups[1].recall)}`,
                pct(f.equalOpportunityGap),
                pct(f.equalizedOddsGap),
                f.disparateImpact.toFixed(2),
              ];
            })
          ),

          // ===================== CHAPTER 6 =====================
          sectionTitle('6', 'ארכיטקטורת התוכנה העובדת, שקיפות (XAI) ומסקנות אתיות'),
          rtlParagraph(
            `מערכת ${meta.systemName} משלבת את המודל הסופי המנצח (${champion.selectedParamHe}) בתוך אפליקציית Web חיה המאפשרת לרופא או למשתמש להזין 10 מדדי מטופל ולקבל חיזוי סיכון מיידי, השוואה חיה מול מודל הבסיס, וגרף שקיפות Linear SHAP המנמק בדיוק אילו גורמים העלו או הפחיתו את ההסתברות.`
          ),
          rtlBullet(
            'תובנה מרכזית',
            'שיטה בודדת (SMOTE, Hybrid, In-processing או Post-processing בנפרד) לא הספיקה לעמוד בכל הדרישות במקביל. רק השילוב בין פונקציית הפסד משוקללת-הוגנות (λ=0.55) לכיול ספי קוהורט מדויק השיג גם דיוק מעל 92% וגם הוגנות מלאה ללא נתונים סינתטיים.'
          ),
          rtlBullet(
            'מגבלות והמלצות להטמעה',
            'המערכת פועלת במתכונת Human-in-the-Loop בלבד ואינה מחליפה אבחון רופא. לפני הטמעה בבתי חולים יש לבצע תיקוף פרוספקטיבי מקומי, הוספת מדדי מעבדה משלימים (LDL, לחץ דם סיסטולי רציף ואק״ג), וניטור רבעוני שוטף ל-Data Drift ולפערי ΔTPR.'
          ),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  triggerBlobDownload(blob, '2_EquiStroke_Final_Report.docx');
}
