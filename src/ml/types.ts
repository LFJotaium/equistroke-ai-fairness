export type Gender = 'Female' | 'Male';
export type ResidenceType = 'Urban' | 'Rural';
export type AgeGroup = 'Under60' | 'Senior60Plus';
export type WorkType = 'Private' | 'Self-employed' | 'Govt_job' | 'Never_worked';
export type SmokingStatus = 'never smoked' | 'formerly smoked' | 'smokes' | 'Unknown';

export type ProtectedAttributeKey = 'gender' | 'ageGroup' | 'residenceType';

export type ModelId =
  | 'baseline'
  | 'smote'
  | 'hybrid_sampling'
  | 'in_processing'
  | 'post_processing'
  | 'champion';

export type MitigationCategory =
  | 'Baseline'
  | 'Pre-processing'
  | 'In-processing'
  | 'Post-processing'
  | 'Hybrid (In + Post)';

export interface ModelRequirements {
  minAccuracy: number; // 0.85 (85%)
  minRecall: number; // 0.50 (50%)
  maxEqualOpportunityGap: number; // 0.08 (8%) across Gender & Residence
  minDisparateImpact: number; // 0.80 (80% rule for Gender & Residence)
}

export interface RequirementCheckResult {
  accuracyPass: boolean;
  recallPass: boolean;
  eopGapPass: boolean;
  disparateImpactPass: boolean;
  meetsAll: boolean;
  maxEopGap: number;
  minGenderResDI: number;
}

export interface PatientRecord {
  id: number;
  gender: Gender;
  age: number;
  ageGroup: AgeGroup;
  hypertension: 0 | 1;
  heartDisease: 0 | 1;
  everMarried: 0 | 1;
  workType: WorkType;
  residenceType: ResidenceType;
  avgGlucoseLevel: number;
  bmi: number;
  smokingStatus: SmokingStatus;
  stroke: 0 | 1;
}

export interface PatientInput {
  gender: Gender;
  age: number;
  hypertension: 0 | 1;
  heartDisease: 0 | 1;
  everMarried: 0 | 1;
  workType: WorkType;
  residenceType: ResidenceType;
  avgGlucoseLevel: number;
  bmi: number;
  smokingStatus: SmokingStatus;
}

export interface ConfusionMatrix {
  tp: number;
  fp: number;
  tn: number;
  fn: number;
}

export interface ClassificationMetrics {
  accuracy: number;
  precision: number;
  recall: number; // TPR
  specificity: number; // TNR
  f1: number;
  fpr: number;
  fnr: number;
  rocAuc: number;
  selectionRate: number;
  confusion: ConfusionMatrix;
}

export interface SubgroupMetrics extends ClassificationMetrics {
  groupValue: string;
  groupLabelHe: string;
  sampleCount: number;
  positiveCount: number;
  positiveRateActual: number;
  thresholdUsed: number;
}

export interface AttributeFairnessSummary {
  attribute: ProtectedAttributeKey;
  attributeLabelHe: string;
  unprivilegedLabelHe: string;
  privilegedLabelHe: string;
  groups: SubgroupMetrics[];
  equalOpportunityGap: number; // |TPR_priv - TPR_unpriv|
  fprGap: number; // |FPR_priv - FPR_unpriv|
  equalizedOddsGap: number; // max(|TPR diff|, |FPR diff|)
  demographicParityDiff: number; // |SR_priv - SR_unpriv|
  disparateImpact: number; // min(SR_a, SR_b) / max(SR_a, SR_b)
  fnrGap: number; // |FNR_unpriv - FNR_priv|
}

export interface HyperparameterTrial {
  paramLabel: string;
  paramDetailHe: string;
  isSelected: boolean;
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  rocAuc: number;
  ageEopGap: number;
  genderEopGap: number;
  residenceEopGap: number;
  equalizedOddsMax: number;
  genderDI: number;
  residenceDI: number;
  confusion: ConfusionMatrix;
  requirements: RequirementCheckResult;
}

export interface MethodSweepSummary {
  modelId: ModelId;
  methodTitleHe: string;
  categoryHe: string;
  parameterNameHe: string;
  parameterDescriptionHe: string;
  selectedParamLabel: string;
  trials: HyperparameterTrial[];
}

export interface TrainedModelWeights {
  weights: number[];
  bias: number;
  featureNames: string[];
  featureLabelsHe: string[];
  means: number[];
  stds: number[];
  globalThreshold: number;
  groupThresholds?: Record<string, number>;
}

export interface EvaluatedModel {
  id: ModelId;
  nameHe: string;
  shortNameHe: string;
  category: MitigationCategory;
  categoryHe: string;
  selectedParamHe: string;
  descriptionHe: string;
  technicalDetailsHe: string;
  overall: ClassificationMetrics;
  fairness: Record<ProtectedAttributeKey, AttributeFairnessSummary>;
  requirements: RequirementCheckResult;
  compositeFairnessScore: number;
  modelParams: TrainedModelWeights;
  isChampion?: boolean;
}

export interface EdaGroupStat {
  groupKey: string;
  labelHe: string;
  total: number;
  totalPct: number;
  strokes: number;
  strokeRatePct: number;
  shareOfStrokesPct: number;
}

export interface EdaSummary {
  totalRecords: number;
  trainSize: number;
  testSize: number;
  positiveCount: number;
  negativeCount: number;
  positiveRatePct: number;
  imbalanceRatio: number;
  avgAgeStroke: number;
  avgAgeNoStroke: number;
  avgGlucoseStroke: number;
  avgGlucoseNoStroke: number;
  byGender: EdaGroupStat[];
  byAgeGroup: EdaGroupStat[];
  byResidence: EdaGroupStat[];
  intersectional: {
    labelHe: string;
    total: number;
    strokes: number;
    strokeRatePct: number;
  }[];
  ageHistogram: {
    bin: string;
    noStroke: number;
    stroke: number;
  }[];
}

export interface FeatureContribution {
  featureName: string;
  labelHe: string;
  rawValueDisplay: string;
  contribution: number;
  direction: 'risk_increase' | 'risk_decrease' | 'neutral';
}

export interface PredictionResult {
  modelId: ModelId;
  modelNameHe: string;
  probability: number;
  thresholdUsed: number;
  predictedStroke: boolean;
  riskTierHe: 'סיכון גבוה' | 'סיכון בינוני-מוגבר' | 'סיכון נמוך';
  cohortKey: string;
  cohortLabelHe: string;
  contributions: FeatureContribution[];
  explanationSummaryHe: string;
  clinicalActionHe: string;
}

export interface FairnessPipelineOutput {
  requirements: ModelRequirements;
  eda: EdaSummary;
  models: EvaluatedModel[];
  sweeps: MethodSweepSummary[];
  championId: ModelId;
  datasetSample: PatientRecord[];
  predict: (input: PatientInput, modelId: ModelId) => PredictionResult;
}
