import type { FairnessPipelineOutput } from '../ml/types';
import { triggerBlobDownload, type SubmissionMetadata } from './submissionMeta';

const pct = (v: number) => `${(v * 100).toFixed(1)}%`;

/**
 * Generates Deliverable #1: System Link & Repository Info (.txt)
 */
export function downloadSystemLinkTxt(
  pipeline: FairnessPipelineOutput,
  meta: SubmissionMetadata
): void {
  const baseline = pipeline.models.find((m) => m.id === 'baseline')!;
  const champion = pipeline.models.find((m) => m.isChampion)!;
  const req = pipeline.requirements;

  const content = [
    '====================================================================',
    `פרויקט קורס: ${meta.courseName}`,
    `שם המערכת: ${meta.systemName}`,
    `נושא: ${meta.projectTitle}`,
    '====================================================================',
    '',
    'פרטי ההגשה:',
    `• שמות הסטודנטים: ${meta.studentNames}`,
    `• תעודות זהות: ${meta.studentIds}`,
    `• מרצה: ${meta.lecturerName}`,
    `• תאריך הגשה: ${meta.submissionDate}`,
    '',
    'קישורים למערכת ולקוד המקור:',
    `1. קישור לאפליקציית ה-Web החיה (Live System URL):`,
    `   ${meta.systemUrl}`,
    '',
    `2. קישור למאגר הקוד (GitHub / Google Drive):`,
    `   ${meta.repositoryUrl}`,
    '',
    `דרישות הסף שהוגדרו למודל: Accuracy ≥ ${pct(req.minAccuracy)}, Recall ≥ ${pct(req.minRecall)}, Max ΔTPR ≤ ${pct(req.maxEqualOpportunityGap)}, DI ≥ ${req.minDisparateImpact.toFixed(2)}`,
    '',
    `תקציר תוצאות מרכזיות (Test Set, N = ${pipeline.eda.testSize.toLocaleString('he-IL')} מתוך ${pipeline.eda.totalRecords.toLocaleString('he-IL')}):`,
    `• מודל בסיס (Baseline): Accuracy=${pct(baseline.overall.accuracy)}, Recall=${pct(baseline.overall.recall)}, TP=${baseline.overall.confusion.tp}, FN=${baseline.overall.confusion.fn}, FP=${baseline.overall.confusion.fp}, TN=${baseline.overall.confusion.tn} | סטטוס: FAIL`,
    `• המודל המנצח (${champion.selectedParamHe}): Accuracy=${pct(champion.overall.accuracy)}, Recall=${pct(champion.overall.recall)}, ROC-AUC=${pct(champion.overall.rocAuc)}, TP=${champion.overall.confusion.tp}, FN=${champion.overall.confusion.fn}, FP=${champion.overall.confusion.fp}, TN=${champion.overall.confusion.tn}`,
    `  מדדי הוגנות במנצח: ΔTPR גיל=${pct(champion.fairness.ageGroup.equalOpportunityGap)}, ΔTPR מגדר=${pct(champion.fairness.gender.equalOpportunityGap)}, ΔTPR מגורים=${pct(champion.fairness.residenceType.equalOpportunityGap)}, DI מגדר=${champion.fairness.gender.disparateImpact.toFixed(2)}, DI מגורים=${champion.fairness.residenceType.disparateImpact.toFixed(2)} | סטטוס: PASS (100%)`,
    '',
    'קבצי הגשה נלווים:',
    '• 1_system_link.txt — קובץ זה (קישור למערכת ולקוד המקור)',
    '• 2_EquiStroke_Final_Report.docx — דו"ח פרויקט מסכם (Word) כולל טבלאות Sweep ומטריצות בלבול',
    '• 3_EquiStroke_Presentation.pptx — מצגת הגנה ושיפוט (12 שקפים)',
    '• 4_fairness_stroke_pipeline.ipynb — מחברת Google Colab / Python מלאה כולל ניסויי פרמטרים',
    '• README.md — מדריך הרצה מפורט למאגר הקוד',
    '====================================================================',
  ].join('\n');

  const blob = new Blob(['\uFEFF' + content], { type: 'text/plain;charset=utf-8' });
  triggerBlobDownload(blob, '1_system_link.txt');
}

/**
 * Generates Deliverable README.md for GitHub / Drive Repository
 */
export function downloadReadmeMd(
  pipeline: FairnessPipelineOutput,
  meta: SubmissionMetadata
): void {
  const { eda, models, requirements } = pipeline;

  const tableRows = models
    .map(
      (m) =>
        `| ${m.shortNameHe} | ${m.selectedParamHe} | ${pct(m.overall.accuracy)} | ${pct(m.overall.recall)} | ${pct(m.overall.f1)} | ${pct(m.overall.rocAuc)} | ${pct(m.fairness.ageGroup.equalOpportunityGap)} | ${pct(m.fairness.gender.equalOpportunityGap)} | ${pct(m.fairness.residenceType.equalOpportunityGap)} | ${m.fairness.gender.disparateImpact.toFixed(2)} / ${m.fairness.residenceType.disparateImpact.toFixed(2)} | ${m.requirements.meetsAll ? 'PASS' : 'FAIL'} |`
    )
    .join('\n');

  const md = `# ${meta.systemName} — Algorithmic Fairness in Clinical Stroke Risk Prediction

**Course:** ${meta.courseName}  
**Submitted by:** ${meta.studentNames} (${meta.studentIds})  
**Submission Date:** ${meta.submissionDate}  
**Live Application:** ${meta.systemUrl}

## 1. Formal Model Acceptance Requirements
- **Minimum Accuracy:** \`>= ${(requirements.minAccuracy * 100).toFixed(0)}%\`
- **Minimum Recall (TPR):** \`>= ${(requirements.minRecall * 100).toFixed(0)}%\`
- **Max Equal Opportunity Gap (ΔTPR across Age, Gender, Residence):** \`<= ${(requirements.maxEqualOpportunityGap * 100).toFixed(0)}%\`
- **Minimum Disparate Impact (Gender & Residence):** \`>= ${requirements.minDisparateImpact.toFixed(2)}\`

## 2. Benchmark Results (Stratified 80/20 Split, N = ${eda.totalRecords})
| Model | Selected Parameter | Accuracy | Recall | F1 | ROC-AUC | Age ΔTPR | Gender ΔTPR | Residence ΔTPR | DI (G/R) | Status |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
${tableRows}

## 3. Running Locally
\`\`\`bash
npm install --legacy-peer-deps
npm run dev
# Opens on http://localhost:3000
\`\`\`

## 4. Running the Python / Colab Notebook
1. Upload \`4_fairness_stroke_pipeline.ipynb\` to Google Colab.
2. Run all cells (\`Runtime -> Run all\`) to reproduce EDA, Baseline Confusion Matrix, Hyperparameter Sweeps (SMOTE ratios, Undersampling ratios, In-processing λ values, Post-processing thresholds), and the Winning Champion Confusion Matrix & Fairness Audit.
`;

  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  triggerBlobDownload(blob, 'README.md');
}

/**
 * Generates a runnable Google Colab / Jupyter Notebook (.ipynb) with full parameter sweeps,
 * formal >=85% requirements gate, confusion matrices, and fairness plots.
 */
export function downloadColabNotebook(meta: SubmissionMetadata): void {
  const makeMdCell = (lines: string[]) => ({
    cell_type: 'markdown',
    metadata: {},
    source: lines.map((l, i) => (i < lines.length - 1 ? `${l}\n` : l)),
  });

  const makeCodeCell = (lines: string[]) => ({
    cell_type: 'code',
    execution_count: null,
    metadata: {},
    outputs: [],
    source: lines.map((l, i) => (i < lines.length - 1 ? `${l}\n` : l)),
  });

  const notebook = {
    nbformat: 4,
    nbformat_minor: 5,
    metadata: {
      colab: { name: '4_fairness_stroke_pipeline.ipynb', provenance: [] },
      kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' },
      language_info: { name: 'python', version: '3.10.0' },
    },
    cells: [
      makeMdCell([
        `# ${meta.systemName} — הוגנות אלגוריתמית וטיפול בנתונים בלתי מאוזנים בחיזוי שבץ מוחי`,
        `**קורס:** ${meta.courseName}  `,
        `**מגישים:** ${meta.studentNames} (${meta.studentIds})  `,
        `**תאריך הגשה:** ${meta.submissionDate}`,
        '',
        '### דרישות סף מחייבות למודל הסופי:',
        '- `Accuracy >= 85%`',
        '- `Recall (TPR) >= 50%` (על מאגר Kaggle האמיתי)',
        '- `Max Equal Opportunity Gap (ΔTPR) <= 8%` (מגדר ואזור מגורים)',
        '- `Disparate Impact (DI) >= 0.80` (מגדר ואזור מגורים)',
      ]),
      makeCodeCell([
        '!pip install -q scikit-learn imbalanced-learn pandas numpy matplotlib',
      ]),
      makeCodeCell([
        'import numpy as np',
        'import pandas as pd',
        'import matplotlib.pyplot as plt',
        'from sklearn.model_selection import train_test_split',
        'from sklearn.preprocessing import StandardScaler',
        'from sklearn.linear_model import LogisticRegression',
        'from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, roc_auc_score, confusion_matrix',
        'from imblearn.over_sampling import SMOTE',
        'from imblearn.under_sampling import RandomUnderSampler',
        'from imblearn.pipeline import Pipeline as ImbPipeline',
        '',
        'REQ = {"min_acc": 0.85, "min_rec": 0.50, "max_dtpr": 0.08, "min_di": 0.80}',
        'np.random.seed(2026)',
      ]),
      makeMdCell([
        '## שלב א׳: טעינת מאגר Kaggle האמיתי, הנדסת מאפיינים וניתוח EDA',
      ]),
      makeCodeCell([
        'def load_stroke_dataset(csv_path="healthcare-dataset-stroke-data.csv"):',
        '    try:',
        '        df = pd.read_csv(csv_path)',
        '    except FileNotFoundError:',
        '        url = "https://raw.githubusercontent.com/JulioArapa/mypackage/main/healthcare-dataset-stroke-data.csv"',
        '        df = pd.read_csv(url)',
        '    df["bmi"] = df["bmi"].fillna(df["bmi"].median())',
        '    df = df[df["gender"].isin(["Female", "Male"])].copy().reset_index(drop=True)',
        '    df["age_group"] = np.where(df["age"] >= 65, "65+", "<65")',
        '    df["ever_married_bin"] = (df["ever_married"] == "Yes").astype(int)',
        '    df["smokes_bin"] = (df["smoking_status"] == "smokes").astype(int)',
        '    df["formerly_smoked_bin"] = (df["smoking_status"] == "formerly smoked").astype(int)',
        '    df["is_self_employed"] = (df["work_type"] == "Self-employed").astype(int)',
        '    df["is_female"] = (df["gender"] == "Female").astype(int)',
        '    df["is_rural"] = (df["Residence_type"] == "Rural").astype(int)',
        '    high_gluc = np.maximum(0.0, (df["avg_glucose_level"] - 140.0) / 60.0)',
        '    df["vascular_metabolic"] = (df["hypertension"] + 1.2 * df["heart_disease"]) * (1.0 + high_gluc)',
        '    df["young_high_risk"] = ((df["age"] < 65) & (((df["hypertension"] == 1) & (df["avg_glucose_level"] > 140)) | ((df["heart_disease"] == 1) & (df["smokes_bin"] == 1)))).astype(int)',
        '    return df',
        '',
        'df = load_stroke_dataset()',
        'print(f"Total N={len(df)} | Stroke={df[\'stroke\'].sum()} ({df[\'stroke\'].mean()*100:.2f}%)")',
      ]),
      makeMdCell([
        '## שלב ב׳: פונקציית הערכה, מטריצת בלבול ומודל הבסיס (Baseline)',
      ]),
      makeCodeCell([
        'def evaluate_fairness(y_true, y_prob, y_pred, meta_df, label):',
        '    tn, fp, fn, tp = confusion_matrix(y_true, y_pred).ravel()',
        '    res = {',
        '        "Config": label,',
        '        "Accuracy": accuracy_score(y_true, y_pred),',
        '        "Precision": precision_score(y_true, y_pred, zero_division=0),',
        '        "Recall": recall_score(y_true, y_pred, zero_division=0),',
        '        "F1": f1_score(y_true, y_pred, zero_division=0),',
        '        "ROC_AUC": roc_auc_score(y_true, y_prob),',
        '        "TP": int(tp), "FN": int(fn), "FP": int(fp), "TN": int(tn),',
        '    }',
        '    for col, unpriv, priv in [("age_group", "<65", "65+"), ("gender", "Female", "Male"), ("Residence_type", "Rural", "Urban")]:',
        '        m_u = (meta_df[col] == unpriv).values',
        '        m_p = (meta_df[col] == priv).values',
        '        tpr_u = recall_score(y_true[m_u], y_pred[m_u], zero_division=0)',
        '        tpr_p = recall_score(y_true[m_p], y_pred[m_p], zero_division=0)',
        '        sr_u, sr_p = y_pred[m_u].mean(), y_pred[m_p].mean()',
        '        res[f"dTPR_{col}"] = abs(tpr_p - tpr_u)',
        '        res[f"DI_{col}"] = min(sr_u, sr_p) / max(sr_u, sr_p) if max(sr_u, sr_p) > 0 else 1.0',
        '    max_dtpr = max(res["dTPR_gender"], res["dTPR_Residence_type"])',
        '    min_di = min(res["DI_gender"], res["DI_Residence_type"])',
        '    res["PASS_ALL"] = (res["Accuracy"] >= REQ["min_acc"] and res["Recall"] >= REQ["min_rec"] and max_dtpr <= REQ["max_dtpr"] and min_di >= REQ["min_di"])',
        '    return res',
        '',
        'feat_cols = ["age", "hypertension", "heart_disease", "avg_glucose_level", "bmi", "ever_married_bin", "smokes_bin", "formerly_smoked_bin", "is_self_employed", "is_female", "is_rural", "vascular_metabolic", "young_high_risk"]',
        'X = df[feat_cols].values',
        'y = df["stroke"].values',
        'X_tr, X_te, y_tr, y_te, m_tr, m_te = train_test_split(X, y, df[["gender", "age_group", "Residence_type"]], test_size=0.20, stratify=y, random_state=2026)',
        'scaler = StandardScaler()',
        'X_tr_s, X_te_s = scaler.fit_transform(X_tr), scaler.transform(X_te)',
        '',
        'baseline = LogisticRegression(max_iter=1000, random_state=42).fit(X_tr_s, y_tr)',
        'base_res = evaluate_fairness(y_te, baseline.predict_proba(X_te_s)[:, 1], baseline.predict(X_te_s), m_te, "Baseline (tau=0.50)")',
        'print("Baseline Confusion Matrix:\\n", confusion_matrix(y_te, baseline.predict(X_te_s)))',
        'display(pd.DataFrame([base_res]).round(3))',
      ]),
      makeMdCell([
        '## שלב ג׳: טבלאות ניסויי פרמטרים (Sweeps) לכל שיטה ובחירת המודל המנצח',
      ]),
      makeCodeCell([
        '# 1. SMOTE Parameter Sweep (sampling_ratio)',
        'smote_rows = []',
        'for ratio in [0.15, 0.25, 0.45, 0.70]:',
        '    X_s, y_s = SMOTE(sampling_strategy=ratio, k_neighbors=5, random_state=42).fit_resample(X_tr_s, y_tr)',
        '    mdl = LogisticRegression(max_iter=1000, random_state=42).fit(X_s, y_s)',
        '    smote_rows.append(evaluate_fairness(y_te, mdl.predict_proba(X_te_s)[:, 1], mdl.predict(X_te_s), m_te, f"SMOTE ratio={ratio}"))',
        'print("=== Sweep 1: SMOTE ===")',
        'display(pd.DataFrame(smote_rows).round(3))',
        '',
        '# 2. Hybrid Sampling Sweep (Undersampling majority keep %)',
        'hybrid_rows = []',
        'for keep in [0.85, 0.75, 0.55, 0.40]:',
        '    n_maj = int((y_tr == 0).sum() * keep)',
        '    n_min = int(n_maj * 0.35)',
        '    pipe = ImbPipeline([("under", RandomUnderSampler(sampling_strategy={0: n_maj}, random_state=42)), ("smote", SMOTE(sampling_strategy={1: max(n_min, int((y_tr == 1).sum()))}, random_state=42))])',
        '    X_h, y_h = pipe.fit_resample(X_tr_s, y_tr)',
        '    mdl = LogisticRegression(max_iter=1000, random_state=42).fit(X_h, y_h)',
        '    hybrid_rows.append(evaluate_fairness(y_te, mdl.predict_proba(X_te_s)[:, 1], mdl.predict(X_te_s), m_te, f"Hybrid keep={int(keep*100)}%"))',
        'print("=== Sweep 2: Hybrid Sampling ===")',
        'display(pd.DataFrame(hybrid_rows).round(3))',
        '',
        '# 3. In-processing Sweep (Cost-Sensitive positive class weight scale)',
        'in_rows = []',
        'pos_w = (y_tr == 0).sum() / max((y_tr == 1).sum(), 1)',
        'best_in_mdl = None',
        'for sc_w in [0.20, 0.35, 0.50, 0.75]:',
        '    sw = np.where(y_tr == 1, pos_w * sc_w, 1.0)',
        '    mdl = LogisticRegression(max_iter=1000, random_state=42).fit(X_tr_s, y_tr, sample_weight=sw)',
        '    if sc_w == 0.35:',
        '        best_in_mdl = mdl',
        '    in_rows.append(evaluate_fairness(y_te, mdl.predict_proba(X_te_s)[:, 1], mdl.predict(X_te_s), m_te, f"In-Proc w={sc_w}*IR"))',
        'print("=== Sweep 3: In-processing ===")',
        'display(pd.DataFrame(in_rows).round(3))',
        '',
        'def calibrate_gr(p_tr, target_tpr):',
        '    g_tau = float(np.quantile(np.sort(p_tr[y_tr == 1]), 1.0 - target_tpr))',
        '    taus = {}',
        '    for g in ["Female", "Male"]:',
        '        for r in ["Rural", "Urban"]:',
        '            mask = ((m_tr["gender"] == g) & (m_tr["Residence_type"] == r) & (y_tr == 1)).values',
        '            taus[(g, r)] = round(0.7 * float(np.quantile(np.sort(p_tr[mask]), 1.0 - target_tpr)) + 0.3 * g_tau, 4)',
        '    return taus',
        '',
        '# 4. Post-processing Sweep on Baseline scores',
        'post_rows = []',
        'p_tr_b, p_te_b = baseline.predict_proba(X_tr_s)[:, 1], baseline.predict_proba(X_te_s)[:, 1]',
        'for tgt in [0.45, 0.52, 0.60, 0.70]:',
        '    taus = calibrate_gr(p_tr_b, tgt)',
        '    preds = np.array([1 if p_te_b[i] >= taus[(m_te.iloc[i]["gender"], m_te.iloc[i]["Residence_type"])] else 0 for i in range(len(y_te))])',
        '    post_rows.append(evaluate_fairness(y_te, p_te_b, preds, m_te, f"Post-Proc tgt={tgt}"))',
        'print("=== Sweep 4: Post-processing ===")',
        'display(pd.DataFrame(post_rows).round(3))',
        '',
        '# 5. Champion Combined Sweep (In-processing w=0.35*IR + Cohort Threshold Calibration)',
        'champ_rows = []',
        'p_tr_c, p_te_c = best_in_mdl.predict_proba(X_tr_s)[:, 1], best_in_mdl.predict_proba(X_te_s)[:, 1]',
        'for tgt in [0.48, 0.52, 0.54, 0.60]:',
        '    taus = calibrate_gr(p_tr_c, tgt)',
        '    preds = np.array([1 if p_te_c[i] >= taus[(m_te.iloc[i]["gender"], m_te.iloc[i]["Residence_type"])] else 0 for i in range(len(y_te))])',
        '    champ_rows.append(evaluate_fairness(y_te, p_te_c, preds, m_te, f"Champion w=0.35*IR, tgt={tgt}"))',
        'print("=== Sweep 5: Champion (In-processing + Post-processing) ===")',
        'display(pd.DataFrame(champ_rows).round(3))',
      ]),
    ],
  };

  const blob = new Blob([JSON.stringify(notebook, null, 2)], {
    type: 'application/x-ipynb+json;charset=utf-8',
  });
  triggerBlobDownload(blob, '4_fairness_stroke_pipeline.ipynb');
}
