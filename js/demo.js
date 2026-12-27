/* MRT Demo Dataset — 4 longitudinal reports used by "Load Demo Data" and /samples. */
(function (root) {
  'use strict';

  const SAMPLES = [
    {
      fileName: '2025-01-14_annual-labs.txt',
      title: 'Annual Wellness Panel — Winter 2025',
      text: `NORTHSIDE MEDICAL LABORATORIES
Comprehensive Metabolic, Lipid & CBC Panel
Patient: Alex M.   DOB: 1988-04-02   Sex: Male
Collection Date: 14/01/2025
Report Date: 16/01/2025

TEST\tRESULT\tUNIT\tREFERENCE RANGE\tFLAG
Total Cholesterol\t238\tmg/dL\t< 200\tH
LDL Cholesterol\t162\tmg/dL\t< 100\tHH
HDL Cholesterol\t37\tmg/dL\t> 40\tL
Triglycerides\t224\tmg/dL\t< 150\tH
VLDL Cholesterol\t34\tmg/dL\t5 - 30\tH
HbA1c\t6.4\t%\t4.0 - 5.6\tH
Fasting Glucose: 114 mg/dL (70-99) HIGH
Fasting Insulin: 19.4 µIU/mL (2-20) N
ALT (SGPT)\t58\tU/L\t7 - 40\tH
AST (SGOT)\t44\tU/L\t10 - 40\tH
GGT\t52\tU/L\t9 - 48\tH
Vitamin D, 25-OH: 16 ng/mL [30-100] LOW
Ferritin\t22\tng/mL\t30 - 400\tL
hs-CRP\t4.8\tmg/L\t0 - 3.0\tH
TSH\t2.1\tmIU/L\t0.4 - 4.0\tN
Creatinine\t0.95\tmg/dL\t0.7 - 1.3\tN
eGFR\t94\tmL/min/1.73m2\t> 60\tN
Hemoglobin\t14.2\tg/dL\t13.5 - 17.5\tN
WBC\t6.8\t10^3/uL\t4.0 - 11.0\tN
Platelets\t245\t10^3/uL\t150 - 400\tN
Urine Protein\tTrace\t\tNegative\tA
Blood Pressure: 142/90 mmHg
BMI: 29.2 kg/m2
Resting Heart Rate: 78 bpm

CLINICAL NOTE: Elevated cardiometabolic risk markers. Discuss diet, activity and re-testing in 3 months.`
    },
    {
      fileName: '2025-07-16_followup-labs.txt',
      title: '3-Month Follow-Up Panel — Summer 2025',
      text: `NORTHSIDE MEDICAL LABORATORIES
Follow-Up Lipid, Metabolic & Liver Panel
Patient: Alex M.   Sex: Male
Collection Date: 16/07/2025

TEST\tRESULT\tUNIT\tREFERENCE RANGE\tFLAG
Total Cholesterol\t212\tmg/dL\t< 200\tH
LDL Cholesterol\t138\tmg/dL\t< 100\tH
HDL Cholesterol\t41\tmg/dL\t> 40\tN
Triglycerides\t178\tmg/dL\t< 150\tH
VLDL Cholesterol\t28\tmg/dL\t5 - 30\tN
HbA1c\t5.9\t%\t4.0 - 5.6\tH
Fasting Glucose: 103 mg/dL (70-99) HIGH
Fasting Insulin: 15.2 µIU/mL (2-20) N
ALT (SGPT)\t46\tU/L\t7 - 40\tH
AST (SGOT)\t36\tU/L\t10 - 40\tN
GGT\t41\tU/L\t9 - 48\tN
Vitamin D, 25-OH: 25 ng/mL [30-100] LOW
Ferritin\t28\tng/mL\t30 - 400\tL
hs-CRP\t3.2\tmg/L\t0 - 3.0\tH
TSH\t2.3\tmIU/L\t0.4 - 4.0\tN
Creatinine\t0.94\tmg/dL\t0.7 - 1.3\tN
eGFR\t95\tmL/min/1.73m2\t> 60\tN
Hemoglobin\t14.4\tg/dL\t13.5 - 17.5\tN
WBC\t6.5\t10^3/uL\t4.0 - 11.0\tN
Platelets\t252\t10^3/uL\t150 - 400\tN
Urine Protein\tNegative\t\tNegative\tN
Blood Pressure: 132/84 mmHg
BMI: 27.3 kg/m2
Resting Heart Rate: 74 bpm

CLINICAL NOTE: Improvement across lipids, glucose and liver enzymes. Continue lifestyle program.`
    },
    {
      fileName: '2026-01-15_winter-labs.txt',
      title: 'Annual Review — Winter 2026',
      text: `NORTHSIDE MEDICAL LABORATORIES
Annual Review Panel
Patient: Alex M.   Sex: Male
Collection Date: 15/01/2026

TEST\tRESULT\tUNIT\tREFERENCE RANGE\tFLAG
Total Cholesterol\t196\tmg/dL\t< 200\tN
LDL Cholesterol\t112\tmg/dL\t< 100\tH
HDL Cholesterol\t44\tmg/dL\t> 40\tN
Triglycerides\t162\tmg/dL\t< 150\tH
HbA1c\t5.6\t%\t4.0 - 5.6\tN
Fasting Glucose: 96 mg/dL (70-99) N
Fasting Insulin: 11.8 µIU/mL (2-20) N
ALT (SGPT)\t34\tU/L\t7 - 40\tN
AST (SGOT)\t29\tU/L\t10 - 40\tN
GGT\t32\tU/L\t9 - 48\tN
Vitamin D, 25-OH: 31 ng/mL [30-100] N
Ferritin\t34\tng/mL\t30 - 400\tN
hs-CRP\t2.1\tmg/L\t0 - 3.0\tN
TSH\t2.6\tmIU/L\t0.4 - 4.0\tN
Creatinine\t0.98\tmg/dL\t0.7 - 1.3\tN
eGFR\t91\tmL/min/1.73m2\t> 60\tN
Hemoglobin\t14.5\tg/dL\t13.5 - 17.5\tN
WBC\t6.9\t10^3/uL\t4.0 - 11.0\tN
Platelets\t258\t10^3/uL\t150 - 400\tN
Urine Protein\tNegative\t\tNegative\tN
Blood Pressure: 126/80 mmHg
BMI: 25.8 kg/m2
Resting Heart Rate: 70 bpm

CLINICAL NOTE: Good progress; maintain current routine and recheck in 6 months.`
    },
    {
      fileName: '2026-06-10_spring-labs.txt',
      title: 'Spring Checkup — June 2026',
      text: `NORTHSIDE MEDICAL LABORATORIES
Spring Checkup: Lipids, Metabolic, Inflammation & Micronutrients
Patient: Alex M.   Sex: Male
Collection Date: 10/06/2026

TEST\tRESULT\tUNIT\tREFERENCE RANGE\tFLAG
Total Cholesterol\t204\tmg/dL\t< 200\tH
LDL Cholesterol\t128\tmg/dL\t< 100\tH
HDL Cholesterol\t43\tmg/dL\t> 40\tN
Triglycerides\t176\tmg/dL\t< 150\tH
HbA1c\t5.8\t%\t4.0 - 5.6\tH
Fasting Glucose: 104 mg/dL (70-99) HIGH
Fasting Insulin: 14.1 µIU/mL (2-20) N
ALT (SGPT)\t44\tU/L\t7 - 40\tH
AST (SGOT)\t37\tU/L\t10 - 40\tN
GGT\t39\tU/L\t9 - 48\tN
Vitamin D, 25-OH: 24 ng/mL [30-100] LOW
Vitamin B12: 310 pg/mL (200-900) N
Ferritin\t26\tng/mL\t30 - 400\tL
hs-CRP\t3.6\tmg/L\t0 - 3.0\tH
TSH\t4.6\tmIU/L\t0.4 - 4.0\tH
Creatinine\t1.02\tmg/dL\t0.7 - 1.3\tN
eGFR\t88\tmL/min/1.73m2\t> 60\tN
Hemoglobin\t14.6\tg/dL\t13.5 - 17.5\tN
WBC\t7.2\t10^3/uL\t4.0 - 11.0\tN
Platelets\t260\t10^3/uL\t150 - 400\tN
Urine Protein\tNegative\t\tNegative\tN
Blood Pressure: 138/86 mmHg
BMI: 26.4 kg/m2
Resting Heart Rate: 76 bpm

CLINICAL NOTE: Some markers drifted upward after winter. Reinforce nutrition, sun exposure and activity; repeat in 8–12 weeks.`
    }
  ];

  root.MRT = root.MRT || {};
  root.MRT.demo = { samples: SAMPLES };
  if (typeof module !== 'undefined' && module.exports) module.exports = { samples: SAMPLES };
})(typeof globalThis !== 'undefined' ? globalThis : this);
