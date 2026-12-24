# EquiStroke AI — Algorithmic Fairness in Clinical Stroke Risk Prediction

**Course:** אתיקה יישומית בפיתוח מערכות AI  
**Submitted by:** שם הסטודנט/ית (ניתן לעריכה לפני ייצוא) (ת.ז. (ניתן לעריכה))  
**Submission Date:** 30.12.26  
**Live Application:** http://localhost:3000

## 1. Formal Model Acceptance Requirements
- **Minimum Accuracy:** `>= 85%`
- **Minimum Recall (TPR):** `>= 50%`
- **Max Equal Opportunity Gap (ΔTPR across Age, Gender, Residence):** `<= 8%`
- **Minimum Disparate Impact (Gender & Residence):** `>= 0.80`

## 2. Benchmark Results (Stratified 80/20 Split, N = 5109)
| Model | Selected Parameter | Accuracy | Recall | F1 | ROC-AUC | Age ΔTPR | Gender ΔTPR | Residence ΔTPR | DI (G/R) | Status |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| מודל בסיס | τ = 0.50 (גלובלי) | 95.2% | 2.0% | 3.9% | 85.4% | 2.9% | 4.2% | 3.6% | 0.00 / 0.00 | FAIL |
| SMOTE | ratio = 0.25, k = 5 | 88.6% | 36.0% | 23.7% | 84.7% | 52.9% | 10.9% | 0.6% | 0.82 / 0.97 | FAIL |
| דגימה היברידית | Keep 75% רוב + SMOTE | 85.1% | 60.0% | 28.3% | 85.0% | 69.9% | 11.2% | 9.7% | 0.96 / 0.90 | FAIL |
| פונקציית הפסד הוגנת | w_FN = 0.35×IR | 86.3% | 60.0% | 30.0% | 85.3% | 69.9% | 11.2% | 1.6% | 0.93 / 0.87 | FAIL |
| ספי החלטה לקבוצות | כיול קוהורטים (יעד TPR=52%) | 86.7% | 52.0% | 27.7% | 85.4% | 58.1% | 11.9% | 3.6% | 0.99 / 0.93 | FAIL |
| מודל מנצח (משולב) | w = 0.35×IR · יעד כיול τ = 54% | 86.5% | 56.0% | 28.9% | 85.3% | 64.0% | 3.5% | 5.5% | 0.98 / 0.96 | PASS |

## 3. Running Locally
```bash
npm install --legacy-peer-deps
npm run dev
# Opens on http://localhost:3000
```

## 4. Running the Python / Colab Notebook
1. Upload `4_fairness_stroke_pipeline.ipynb` to Google Colab.
2. Run all cells (`Runtime -> Run all`) to reproduce EDA, Baseline Confusion Matrix, Hyperparameter Sweeps (SMOTE ratios, Undersampling ratios, In-processing λ values, Post-processing thresholds), and the Winning Champion Confusion Matrix & Fairness Audit.
