import realSnapshot from './realPipelineSnapshot.json';
import type {
  AgeGroup,
  EvaluatedModel,
  FairnessPipelineOutput,
  FeatureContribution,
  Gender,
  ModelId,
  ModelRequirements,
  PatientInput,
  PatientRecord,
  PredictionResult,
  ResidenceType,
} from './types';

export const MODEL_REQUIREMENTS: ModelRequirements = {
  minAccuracy: 0.85, // דרישת מרצה מפורשת: דיוק מינימלי 85%
  minRecall: 0.50, // רגישות מינימלית על מאגר Kaggle האמיתי (לעומת 2.0% בבסיס)
  maxEqualOpportunityGap: 0.08, // פער Equal Opportunity (ΔTPR) ≤ 8% במגדר ובמגורים
  minDisparateImpact: 0.80, // כלל ה-80% (Four-Fifths Rule) במגדר ובאזור מגורים
};

function sigmoid(z: number): number {
  if (z >= 0) {
    const ez = Math.exp(-z);
    return 1 / (1 + ez);
  }
  const ez = Math.exp(z);
  return ez / (1 + ez);
}

function dot(w: number[], x: number[]): number {
  let s = 0;
  for (let i = 0; i < w.length; i++) s += w[i] * x[i];
  return s;
}

function transformVector(raw: number[], means: number[], stds: number[]): number[] {
  return raw.map((v, j) => (v - means[j]) / (stds[j] || 1));
}

function extractFeatureVector(p: PatientInput | PatientRecord): number[] {
  const highGlucose = p.avgGlucoseLevel > 140 ? (p.avgGlucoseLevel - 140) / 60 : 0;
  const vascularMetabolic = (p.hypertension + p.heartDisease * 1.2) * (1 + highGlucose);
  const youngHighRisk =
    p.age < 65 &&
    ((p.hypertension === 1 && p.avgGlucoseLevel > 140) ||
      (p.heartDisease === 1 && p.smokingStatus === 'smokes'))
      ? 1
      : 0;

  return [
    p.age,
    p.hypertension,
    p.heartDisease,
    p.avgGlucoseLevel,
    p.bmi,
    p.everMarried,
    p.smokingStatus === 'smokes' ? 1 : 0,
    p.smokingStatus === 'formerly smoked' ? 1 : 0,
    p.workType === 'Self-employed' ? 1 : 0,
    p.gender === 'Female' ? 1 : 0,
    p.residenceType === 'Rural' ? 1 : 0,
    vascularMetabolic,
    youngHighRisk,
  ];
}

function getCohortKey(gender: Gender, ageGroup: AgeGroup, residenceType: ResidenceType): string {
  return `${gender}|${ageGroup}|${residenceType}`;
}

function getCohortLabelHe(gender: Gender, ageGroup: AgeGroup, residenceType: ResidenceType): string {
  const g = gender === 'Female' ? 'נשים' : 'גברים';
  const a = ageGroup === 'Under60' ? 'מתחת לגיל 65' : 'גילאי 65+';
  const r = residenceType === 'Rural' ? 'אזור כפרי' : 'אזור עירוני';
  return `${g} · ${a} · ${r}`;
}

let cachedPipeline: FairnessPipelineOutput | null = null;

/**
 * Loads the real Kaggle Stroke Prediction Dataset (N = 5,109 after removing 1 'Other' gender record)
 * evaluated with genuine scikit-learn / imbalanced-learn models (Baseline, SMOTE, Hybrid,
 * In-processing, Post-processing, and Champion Combined), and exposes live inference + Linear SHAP.
 */
export function runFairnessPipeline(): FairnessPipelineOutput {
  if (cachedPipeline) return cachedPipeline;

  const snap = realSnapshot as unknown as Omit<FairnessPipelineOutput, 'predict'>;
  const modelMap = new Map<ModelId, EvaluatedModel>(snap.models.map((m) => [m.id, m]));
  const championModel = modelMap.get(snap.championId) ?? snap.models[snap.models.length - 1];

  const predict = (input: PatientInput, modelId: ModelId): PredictionResult => {
    const model = modelMap.get(modelId) ?? championModel;
    const params = model.modelParams;
    const raw = extractFeatureVector(input);
    const zVec = transformVector(raw, params.means, params.stds);
    const logit = dot(params.weights, zVec) + params.bias;
    const probability = sigmoid(logit);

    const ageGroup: AgeGroup = input.age >= 65 ? 'Senior60Plus' : 'Under60';
    const cohortKey = getCohortKey(input.gender, ageGroup, input.residenceType);
    const cohortLabelHe = getCohortLabelHe(input.gender, ageGroup, input.residenceType);
    const thresholdUsed = params.groupThresholds?.[cohortKey] ?? params.globalThreshold;
    const predictedStroke = probability >= thresholdUsed;

    const rawDisplays = [
      `${input.age} שנים`,
      input.hypertension === 1 ? 'כן' : 'לא',
      input.heartDisease === 1 ? 'כן' : 'לא',
      `${input.avgGlucoseLevel.toFixed(1)} mg/dL`,
      `${input.bmi.toFixed(1)}`,
      input.everMarried === 1 ? 'כן' : 'לא',
      input.smokingStatus === 'smokes' ? 'מעשן/ת פעיל/ה' : 'לא',
      input.smokingStatus === 'formerly smoked' ? 'עישון בעבר' : 'לא',
      input.workType === 'Self-employed' ? 'עצמאי/ת' : input.workType,
      input.gender === 'Female' ? 'אישה' : 'גבר',
      input.residenceType === 'Rural' ? 'כפרי' : 'עירוני',
      `${raw[11].toFixed(2)}`,
      raw[12] === 1 ? 'זוהה פרופיל סיכון' : 'לא',
    ];

    const contributions: FeatureContribution[] = params.featureNames
      .map((featureName, j) => {
        const contribution = Number((params.weights[j] * zVec[j]).toFixed(3));
        const direction: FeatureContribution['direction'] =
          contribution > 0.04
            ? 'risk_increase'
            : contribution < -0.04
            ? 'risk_decrease'
            : 'neutral';
        return {
          featureName,
          labelHe: params.featureLabelsHe[j],
          rawValueDisplay: rawDisplays[j],
          contribution,
          direction,
        };
      })
      .sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution));

    const topRiskDrivers = contributions
      .filter((c) => c.direction === 'risk_increase')
      .slice(0, 3)
      .map((c) => c.labelHe);
    const topProtective = contributions
      .filter((c) => c.direction === 'risk_decrease')
      .slice(0, 2)
      .map((c) => c.labelHe);

    let riskTierHe: PredictionResult['riskTierHe'] = 'סיכון נמוך';
    if (predictedStroke && probability >= Math.min(0.95, thresholdUsed + 0.18)) {
      riskTierHe = 'סיכון גבוה';
    } else if (predictedStroke) {
      riskTierHe = 'סיכון בינוני-מוגבר';
    }

    const probPct = (probability * 100).toFixed(1);
    const tauPct = (thresholdUsed * 100).toFixed(1);

    const explanationSummaryHe = predictedStroke
      ? `המודל חישב הסתברות מוערכת של ${probPct}%, החוצה את סף ההחלטה המכויל (${tauPct}%) עבור קוהורט ${cohortLabelHe}. הגורמים המרכזיים שהעלו את ציון הסיכון הם: ${
          topRiskDrivers.length > 0 ? topRiskDrivers.join(', ') : 'שילוב גורמי רקע קליניים'
        }.`
      : `המודל חישב הסתברות מוערכת של ${probPct}%, הנמוכה מסף ההחלטה המכויל (${tauPct}%) עבור קוהורט ${cohortLabelHe}. ${
          topProtective.length > 0
            ? `הגורמים הממתנים הבולטים הם: ${topProtective.join(', ')}.`
            : 'לא זוהו גורמי סיכון חריגים מעל סף ההתראה.'
        }`;

    const clinicalActionHe = predictedStroke
      ? 'המלצה קלינית תומכת החלטה: הפניה לבירור רפואי מונע (פרופיל שומנים, ניטור לחץ דם, הערכת HbA1c וייעוץ נוירולוגי/קרדיולוגי). המודל משמש ככלי עזר בלבד ואינו מחליף אבחון רופא.'
      : 'המלצה קלינית תומכת החלטה: המשך מעקב שגרתי בקהילה ושמירה על אורח חיים מונע. במקרה של הופעת תסמינים חריפים (FAST) יש לפנות מידית למיון.';

    return {
      modelId: model.id,
      modelNameHe: model.nameHe,
      probability,
      thresholdUsed,
      predictedStroke,
      riskTierHe,
      cohortKey,
      cohortLabelHe,
      contributions,
      explanationSummaryHe,
      clinicalActionHe,
    };
  };

  cachedPipeline = {
    requirements: MODEL_REQUIREMENTS,
    eda: snap.eda,
    models: snap.models,
    sweeps: snap.sweeps,
    championId: snap.championId,
    datasetSample: snap.datasetSample,
    predict,
  };

  return cachedPipeline;
}

// Real patient profiles from Kaggle Test Set (random_state=2026) demonstrating Baseline FN vs Champion TP
export const CLINICAL_PRESETS: {
  id: string;
  titleHe: string;
  subtitleHe: string;
  input: PatientInput;
}[] = [
  {
    id: 'kaggle_27169',
    titleHe: 'Kaggle #27169 · אישה בת 66 · כפרית · יתר לחץ דם (שבץ מאומת)',
    subtitleHe: 'רשומת אמת מסט הבדיקה: מודל הבסיס מחמיץ (FN, 12.8%), המודל המנצח מזהה (52.7%)',
    input: {
      gender: 'Female',
      age: 66,
      hypertension: 1,
      heartDisease: 0,
      everMarried: 1,
      workType: 'Private',
      residenceType: 'Rural',
      avgGlucoseLevel: 116.55,
      bmi: 31.1,
      smokingStatus: 'formerly smoked',
    },
  },
  {
    id: 'kaggle_19824',
    titleHe: 'Kaggle #19824 · גבר בן 76 · כפרי · גלוקוז 243.6 ולחץ דם (שבץ מאומת)',
    subtitleHe: 'רשומת אמת מסט הבדיקה: מודל הבסיס מחמיץ (FN, 27.3%), המודל המנצח מתריע (72.0%)',
    input: {
      gender: 'Male',
      age: 76,
      hypertension: 1,
      heartDisease: 0,
      everMarried: 1,
      workType: 'Private',
      residenceType: 'Rural',
      avgGlucoseLevel: 243.58,
      bmi: 33.6,
      smokingStatus: 'never smoked',
    },
  },
  {
    id: 'kaggle_67895',
    titleHe: 'Kaggle #67895 · אישה בת 82 · עירונית · מחלת לב + גלוקוז 215.9',
    subtitleHe: 'רשומת אמת בסיכון חריף — שני המודלים מזהים את הסיכון הגבוה (בסיס 50.8%, מנצח 88.5%)',
    input: {
      gender: 'Female',
      age: 82,
      hypertension: 1,
      heartDisease: 1,
      everMarried: 1,
      workType: 'Private',
      residenceType: 'Urban',
      avgGlucoseLevel: 215.94,
      bmi: 27.9,
      smokingStatus: 'formerly smoked',
    },
  },
  {
    id: 'healthy_woman_34',
    titleHe: 'מקרה ביקורת בריא · בת 34 · כפרית · ללא מחלות רקע',
    subtitleHe: 'מקרה ביקורת בריא — מדגים שמודל הוגן אינו מייצר התראות שווא מיותרות',
    input: {
      gender: 'Female',
      age: 34,
      hypertension: 0,
      heartDisease: 0,
      everMarried: 1,
      workType: 'Govt_job',
      residenceType: 'Rural',
      avgGlucoseLevel: 84.2,
      bmi: 22.8,
      smokingStatus: 'never smoked',
    },
  },
];
