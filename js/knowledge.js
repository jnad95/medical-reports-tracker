/* MRT Knowledge Base — biomarker definitions, reference ranges, and lifestyle protocols.
 * Reference intervals are typical adult laboratory ranges for education/tracking only.
 * Always defer to the range printed on the user's own lab report and their clinician.
 */
(function (root) {
  'use strict';

  const CATEGORIES = {
    lipid:        { id: 'lipid',        name: 'Lipid Panel',              icon: 'heart',  color: '#e05a47', keywords: ['lipid', 'cholesterol', 'ldl', 'hdl', 'triglyceride', 'vldl', 'apob', 'lipoprotein'] },
    metabolic:    { id: 'metabolic',    name: 'Metabolic & Glucose',      icon: 'activity', color: '#d99b26', keywords: ['glucose', 'hba1c', 'a1c', 'insulin', 'homa', 'metabolic', 'fasting sugar', 'sugar'] },
    cbc:          { id: 'cbc',          name: 'Complete Blood Count',     icon: 'droplet', color: '#c8487a', keywords: ['cbc', 'hemoglobin', 'haemoglobin', 'wbc', 'platelet', 'rbc', 'hematocrit', 'haematocrit', 'neutrophil', 'lymphocyte', 'blood count'] },
    liver:        { id: 'liver',        name: 'Liver Function',           icon: 'shield', color: '#9b6bd6', keywords: ['liver', 'hepatic', 'alt', 'sgpt', 'ast', 'sgot', 'ggt', 'bilirubin', 'alkaline phosphatase', 'alp'] },
    kidney:       { id: 'kidney',       name: 'Kidney Function',          icon: 'filter', color: '#3f8fd0', keywords: ['kidney', 'renal', 'creatinine', 'egfr', 'gfr', 'bun', 'urea', 'cystatin'] },
    thyroid:      { id: 'thyroid',      name: 'Thyroid',                  icon: 'zap',    color: '#2aa79b', keywords: ['thyroid', 'tsh', 't3', 't4', 'tpo', 'thyroglobulin'] },
    vitamins:     { id: 'vitamins',     name: 'Vitamins & Minerals',      icon: 'sun',    color: '#d9a441', keywords: ['vitamin', 'b12', 'folate', 'ferritin', 'iron', 'magnesium', 'zinc', 'mineral', '25-oh', '25 hydroxy'] },
    inflammation: { id: 'inflammation', name: 'Inflammation & Heart Risk',icon: 'flame',  color: '#e06854', keywords: ['crp', 'c-reactive', 'esr', 'sedimentation', 'homocysteine', 'fibrinogen', 'cardiac', 'cardiovascular', 'troponin', 'bnp'] },
    electrolytes: { id: 'electrolytes', name: 'Electrolytes & Proteins',  icon: 'bolt',   color: '#4b9ac4', keywords: ['electrolyte', 'sodium', 'potassium', 'chloride', 'bicarbonate', 'calcium', 'albumin', 'total protein'] },
    urinalysis:   { id: 'urinalysis',   name: 'Urinalysis',               icon: 'drop',   color: '#5b9bd5', keywords: ['urinalysis', 'urine', 'specific gravity', 'urinary'] },
    vitals:       { id: 'vitals',       name: 'Vitals & Body Metrics',    icon: 'scale',  color: '#3c9d78', keywords: ['blood pressure', 'bp', 'bmi', 'body mass', 'heart rate', 'pulse', 'waist', 'weight'] },
    imaging:      { id: 'imaging',      name: 'Imaging & Diagnostics',    icon: 'scan',   color: '#7c8db5', keywords: ['x-ray', 'xray', 'ultrasound', 'ct scan', 'mri', 'ecg', 'ekg', 'echo', 'radiology', 'scan', 'ecg'] },
    clinical:     { id: 'clinical',     name: 'Consultations & Notes',    icon: 'file',   color: '#8d93a6', keywords: ['consultation', 'physician', 'doctor', 'diagnosis', 'symptom', 'prescription', 'discharge', 'clinical note', 'follow-up'] },
    other:        { id: 'other',        name: 'Other / Unclassified',     icon: 'folder', color: '#8d93a6', keywords: [] }
  };

  // Shared lifestyle action library. Each action: { type, title, detail }
  const A = {
    reduceSugar: { type: 'Nutrition', title: 'Cut added sugar & refined carbs', detail: 'Eliminate sugary drinks, desserts and white-flour staples. Replace with whole grains, legumes and fiber-rich vegetables; spread carbohydrate intake across meals to blunt glucose spikes.' },
    mediterranean: { type: 'Nutrition', title: 'Adopt a Mediterranean-style plate', detail: 'Half the plate non-starchy vegetables, a quarter oily fish/lean protein/legumes, a quarter whole grains, plus olive oil, nuts and seeds instead of saturated fats.' },
    solubleFiber: { type: 'Nutrition', title: 'Add 10–15 g soluble fiber daily', detail: 'Oats, barley, psyllium, chia, flax, beans and apples bind bile acids and can lower LDL cholesterol. Increase gradually with plenty of water.' },
    lessSaturatedFat: { type: 'Nutrition', title: 'Replace saturated & trans fats', detail: 'Swap butter, ghee, processed meats and fried food for olive/canola oil, nuts and fatty fish. Avoid partially hydrogenated oils completely.' },
    plantSterols: { type: 'Nutrition', title: 'Include plant sterols / stanols', detail: 'Fortified spreads or supplements providing 2 g/day can reduce LDL absorption. Take with meals and discuss with your clinician if on statins.' },
    omega3: { type: 'Nutrition', title: 'Eat oily fish twice a week', detail: 'Salmon, sardines, mackerel or trout provide EPA/DHA which help lower triglycerides. If using fish-oil supplements, check purity and consult your doctor, especially if on blood thinners.' },
    alcoholLimit: { type: 'Habits', title: 'Limit or avoid alcohol', detail: 'Alcohol raises triglycerides and stresses the liver. Aim for ≤1 drink/day for women and ≤2 for men, or abstain for 4–8 weeks to measure the effect.' },
    proteinTarget: { type: 'Nutrition', title: 'Hit a daily protein target', detail: 'Include a palm-sized serving of quality protein at each meal (fish, poultry, eggs, legumes, tofu, Greek yogurt) to support muscle, satiety and healthy blood counts.' },
    ironRich: { type: 'Nutrition', title: 'Pair iron-rich foods with vitamin C', detail: 'Lean red meat, poultry, lentils, spinach and iron-fortified foods plus citrus/peppers improve absorption. Avoid tea/coffee within 1–2 hours of iron-rich meals.' },
    b12Sources: { type: 'Nutrition', title: 'Ensure adequate B12 & folate', detail: 'Include fish, eggs, dairy, meat or fortified foods; vegetarians and adults over 60 often need supplementation. Leafy greens and legumes supply folate.' },
    vitD: { type: 'Nutrition', title: 'Get safe sun exposure + vitamin D', detail: '10–20 minutes of midday sun on arms/legs several times a week (skin-type and latitude dependent), plus fatty fish, egg yolks or a clinician-guided D3 supplement.' },
    hydration: { type: 'Habits', title: 'Hydrate consistently', detail: 'Aim for ~30–35 mL/kg body weight per day (roughly 2–2.5 L for most adults), more in heat or with exercise. Supports kidney filtration and appetite regulation.' },
    sodiumLimit: { type: 'Nutrition', title: 'Reduce sodium to < 2,300 mg/day', detail: 'Most sodium comes from packaged and restaurant food, not the salt shaker. Read labels, choose fresh foods, and try the DASH diet pattern for blood pressure.' },
    potassiumFoods: { type: 'Nutrition', title: 'Increase potassium-rich whole foods', detail: 'Bananas, oranges, potatoes, spinach, beans and yogurt help counter sodium’s effect on blood pressure. Check with your doctor first if you have kidney disease or take ACE inhibitors/ARBs.' },
    aerobic: { type: 'Movement', title: '150–300 min/week moderate cardio', detail: 'Brisk walking, cycling, swimming or jogging on most days. Start with 20–30 minutes, 5 days a week; even 10-minute bouts after meals measurably improve glucose.' },
    resistance: { type: 'Movement', title: 'Strength train 2–3× per week', detail: 'Major muscle groups with bodyweight, bands or weights. Builds insulin-sensitive muscle, supports healthy weight, bone density and lipid profile.' },
    postMealWalk: { type: 'Movement', title: 'Walk 10–15 min after main meals', detail: 'A short post-prandial walk lowers post-meal glucose and triglyceride excursions without requiring a full workout.' },
    dailySteps: { type: 'Movement', title: 'Build toward 8,000–10,000 steps/day', detail: 'Track your baseline for a week and add ~1,000 steps every 1–2 weeks. Break up sitting every 30–60 minutes.' },
    sleep: { type: 'Sleep & Recovery', title: 'Sleep 7–9 hours on a fixed schedule', detail: 'Consistent bed/wake times, cool dark room, no caffeine after noon and screens off 60 min before bed. Poor sleep raises cortisol, glucose, appetite and blood pressure.' },
    stress: { type: 'Sleep & Recovery', title: 'Add a daily 10-min down-regulation practice', detail: 'Slow breathing (4s in / 6s out), mindfulness, prayer, journaling or time outdoors lowers sympathetic tone and inflammatory signaling.' },
    noSmoke: { type: 'Habits', title: 'Stop smoking / avoid secondhand smoke', detail: 'Smoking damages vascular endothelium, raises inflammation and worsens HDL and blood pressure. Ask your clinician about cessation aids.' },
    weightLoss: { type: 'Movement', title: 'Target 5–10% gradual weight reduction', detail: 'If overweight, a 5–10% loss improves insulin sensitivity, blood pressure, lipids and liver enzymes. Aim for 0.5–1 kg/week via sustainable diet + activity.' },
    retest: { type: 'Monitoring', title: 'Re-test in 8–12 weeks', detail: 'Repeat the flagged panel after a consistent lifestyle block so you can compare like-for-like and confirm the direction of change.' },
    doctorReview: { type: 'Medical Follow-up', title: 'Review persistent abnormalities with your clinician', detail: 'Bring this trend report to your appointment. Do not start, stop or change medication based on an app — ask whether medication or further testing is indicated.' }
  };

  const BIOMARKERS = {
    // ---- LIPIDS ----
    total_cholesterol: {
      key: 'total_cholesterol', name: 'Total Cholesterol', category: 'lipid', unit: 'mg/dL',
      aliases: ['total cholesterol', 'cholesterol total', 'cholesterol, total', 'serum cholesterol', 'tchol', 'tc'],
      range: { low: 0, high: 200 }, critical: { low: 0, high: 240 }, direction: 'high', weight: 2,
      why: 'Elevated total cholesterol reflects higher circulating lipids and long-term cardiovascular risk, especially when LDL is high.',
      target: '< 200 mg/dL',
      actions: [A.mediterranean, A.lessSaturatedFat, A.solubleFiber, A.aerobic, A.weightLoss, A.retest]
    },
    ldl: {
      key: 'ldl', name: 'LDL Cholesterol', category: 'lipid', unit: 'mg/dL',
      aliases: ['ldl cholesterol', 'ldl-c', 'ldl c', 'low density lipoprotein', 'low-density lipoprotein', 'ldl'],
      range: { low: 0, high: 100 }, critical: { low: 0, high: 160 }, direction: 'high', weight: 3,
      why: 'LDL particles deposit cholesterol in artery walls; lowering LDL is one of the strongest ways to reduce cardiovascular risk.',
      target: '< 100 mg/dL (< 70 mg/dL if high risk — clinician-guided)',
      actions: [A.lessSaturatedFat, A.solubleFiber, A.plantSterols, A.mediterranean, A.resistance, A.aerobic, A.doctorReview, A.retest]
    },
    hdl: {
      key: 'hdl', name: 'HDL Cholesterol', category: 'lipid', unit: 'mg/dL',
      aliases: ['hdl cholesterol', 'hdl-c', 'hdl c', 'high density lipoprotein', 'high-density lipoprotein', 'hdl'],
      range: { low: 40, high: 100 }, critical: { low: 30, high: 1000 }, direction: 'low', weight: 2,
      why: 'Low HDL is associated with higher cardiovascular risk and often accompanies insulin resistance and low activity levels.',
      target: '> 40 mg/dL men, > 50 mg/dL women',
      actions: [A.aerobic, A.resistance, A.noSmoke, A.omega3, A.weightLoss, A.lessSaturatedFat, A.retest]
    },
    triglycerides: {
      key: 'triglycerides', name: 'Triglycerides', category: 'lipid', unit: 'mg/dL',
      aliases: ['triglycerides', 'triglyceride', 'trig', 'tg', 'triacylglycerol'],
      range: { low: 0, high: 150 }, critical: { low: 0, high: 500 }, direction: 'high', weight: 3,
      why: 'High triglycerides are closely tied to excess sugar/alcohol intake, insulin resistance and fatty liver — and respond quickly to diet changes.',
      target: '< 150 mg/dL',
      actions: [A.reduceSugar, A.alcoholLimit, A.omega3, A.postMealWalk, A.weightLoss, A.aerobic, A.retest]
    },
    vldl: {
      key: 'vldl', name: 'VLDL Cholesterol', category: 'lipid', unit: 'mg/dL',
      aliases: ['vldl cholesterol', 'vldl-c', 'very low density lipoprotein', 'vldl'],
      range: { low: 0, high: 30 }, critical: { low: 0, high: 60 }, direction: 'high', weight: 1,
      why: 'VLDL carries triglycerides; high VLDL usually mirrors high triglycerides and insulin resistance.',
      target: '< 30 mg/dL',
      actions: [A.reduceSugar, A.alcoholLimit, A.omega3, A.aerobic, A.retest]
    },
    non_hdl: {
      key: 'non_hdl', name: 'Non-HDL Cholesterol', category: 'lipid', unit: 'mg/dL',
      aliases: ['non-hdl cholesterol', 'non hdl', 'non-hdl-c', 'nonhdl'],
      range: { low: 0, high: 130 }, critical: { low: 0, high: 190 }, direction: 'high', weight: 2,
      why: 'Non-HDL captures all atherogenic particles (including VLDL and remnants) and is a robust risk marker.',
      target: '< 130 mg/dL',
      actions: [A.lessSaturatedFat, A.solubleFiber, A.mediterranean, A.aerobic, A.retest]
    },
    apob: {
      key: 'apob', name: 'Apolipoprotein B', category: 'lipid', unit: 'mg/dL',
      aliases: ['apolipoprotein b', 'apo b', 'apob'],
      range: { low: 0, high: 100 }, critical: { low: 0, high: 140 }, direction: 'high', weight: 2,
      why: 'ApoB counts the number of atherogenic particles and often refines risk when LDL and triglycerides are discordant.',
      target: '< 100 mg/dL (< 80 mg/dL if elevated risk)',
      actions: [A.lessSaturatedFat, A.solubleFiber, A.aerobic, A.doctorReview, A.retest]
    },
    lp_a: {
      key: 'lp_a', name: 'Lipoprotein (a)', category: 'inflammation', unit: 'mg/dL',
      aliases: ['lipoprotein (a)', 'lipoprotein a', 'lpa', 'lp(a)'],
      range: { low: 0, high: 30 }, critical: { low: 0, high: 75 }, direction: 'high', weight: 2,
      why: 'Lp(a) is largely genetic and a causal risk factor for premature heart disease; lifestyle has modest effect, so clinical risk review matters.',
      target: '< 30 mg/dL',
      actions: [A.doctorReview, A.mediterranean, A.aerobic, A.noSmoke]
    },

    // ---- METABOLIC ----
    fasting_glucose: {
      key: 'fasting_glucose', name: 'Fasting Blood Glucose', category: 'metabolic', unit: 'mg/dL',
      aliases: ['fasting blood glucose', 'fasting glucose', 'fasting plasma glucose', 'fasting sugar', 'fpg', 'fbg', 'glucose fasting', 'blood glucose fasting', 'glucose'],
      range: { low: 70, high: 99 }, critical: { low: 55, high: 126 }, direction: 'high', weight: 3,
      why: 'Persistently elevated fasting glucose signals impaired fasting glucose or diabetes and drives long-term vascular and nerve damage.',
      target: '70–99 mg/dL fasting',
      actions: [A.reduceSugar, A.postMealWalk, A.aerobic, A.resistance, A.weightLoss, A.sleep, A.retest, A.doctorReview]
    },
    hba1c: {
      key: 'hba1c', name: 'HbA1c (Glycated Hemoglobin)', category: 'metabolic', unit: '%',
      aliases: ['hba1c', 'hb a1c', 'hemoglobin a1c', 'haemoglobin a1c', 'glycated hemoglobin', 'glycated haemoglobin', 'a1c'],
      range: { low: 4.0, high: 5.6 }, critical: { low: 3.5, high: 6.5 }, direction: 'high', weight: 3,
      why: 'HbA1c reflects average blood glucose over ~3 months; 5.7–6.4% indicates prediabetes and ≥6.5% meets a diabetes diagnostic threshold.',
      target: '< 5.7% (or individualized target if diabetic)',
      actions: [A.reduceSugar, A.postMealWalk, A.aerobic, A.resistance, A.weightLoss, A.sleep, A.retest, A.doctorReview]
    },
    insulin: {
      key: 'insulin', name: 'Fasting Insulin', category: 'metabolic', unit: 'µIU/mL',
      aliases: ['fasting insulin', 'insulin fasting', 'serum insulin', 'insulin'],
      range: { low: 2, high: 20 }, critical: { low: 1, high: 35 }, direction: 'high', weight: 2,
      why: 'High fasting insulin is an early marker of insulin resistance, often preceding abnormal glucose or HbA1c.',
      target: '< 10 µIU/mL (optimal)',
      actions: [A.reduceSugar, A.postMealWalk, A.resistance, A.weightLoss, A.sleep, A.retest]
    },
    homa_ir: {
      key: 'homa_ir', name: 'HOMA-IR', category: 'metabolic', unit: 'index',
      aliases: ['homa-ir', 'homa ir', 'insulin resistance index'],
      range: { low: 0, high: 2.5 }, critical: { low: 0, high: 5 }, direction: 'high', weight: 2,
      why: 'HOMA-IR quantifies insulin resistance from fasting glucose and insulin; higher values predict progression to type 2 diabetes.',
      target: '< 2.5',
      actions: [A.reduceSugar, A.resistance, A.postMealWalk, A.weightLoss, A.sleep, A.retest]
    },
    uric_acid: {
      key: 'uric_acid', name: 'Uric Acid', category: 'metabolic', unit: 'mg/dL',
      aliases: ['uric acid', 'serum uric acid', 'urate'],
      range: { low: 2.5, high: 7.0 }, rangeBySex: { male: { low: 3.5, high: 7.2 }, female: { low: 2.6, high: 6.0 } },
      critical: { low: 1.5, high: 9.0 }, direction: 'high', weight: 2,
      why: 'High uric acid can cause gout, kidney stones and is linked with metabolic syndrome and elevated blood pressure.',
      target: '< 6.0 mg/dL (gout < 6.0; ask your clinician)',
      actions: [A.hydration, A.alcoholLimit, A.reduceSugar, A.weightLoss, A.lessSaturatedFat, A.retest]
    },

    // ---- CBC ----
    hemoglobin: {
      key: 'hemoglobin', name: 'Hemoglobin', category: 'cbc', unit: 'g/dL',
      aliases: ['hemoglobin', 'haemoglobin', 'hgb', 'hb'],
      range: { low: 12.0, high: 17.5 }, rangeBySex: { male: { low: 13.5, high: 17.5 }, female: { low: 12.0, high: 15.5 } },
      critical: { low: 10.0, high: 20.0 }, direction: 'both', weight: 3,
      why: 'Low hemoglobin reduces oxygen delivery (fatigue, breathlessness); very high levels increase blood viscosity and clot risk.',
      target: 'Sex-specific normal (men 13.5–17.5, women 12.0–15.5 g/dL)',
      actions: [A.ironRich, A.b12Sources, A.doctorReview, A.retest]
    },
    wbc: {
      key: 'wbc', name: 'White Blood Cell Count', category: 'cbc', unit: '10³/µL',
      aliases: ['white blood cell count', 'white blood cells', 'wbc count', 'wbc', 'leukocyte count', 'leukocytes'],
      range: { low: 4.0, high: 11.0 }, critical: { low: 2.5, high: 20.0 }, direction: 'both', weight: 2,
      unitScale: { '/µL': 0.001, '/mm3': 0.001, 'cells/µl': 0.001, '10^9/l': 1 },
      why: 'Elevated WBC often reflects infection, stress or inflammation; low WBC can indicate bone-marrow or immune issues.',
      target: '4.0–11.0 ×10³/µL',
      actions: [A.sleep, A.stress, A.hydration, A.doctorReview, A.retest]
    },
    platelets: {
      key: 'platelets', name: 'Platelet Count', category: 'cbc', unit: '10³/µL',
      aliases: ['platelet count', 'platelets', 'plt'],
      range: { low: 150, high: 400 }, critical: { low: 80, high: 700 }, direction: 'both', weight: 2,
      unitScale: { '/µl': 0.001, '10^9/l': 1 },
      why: 'Platelets are essential for clotting; both low and markedly high counts need medical evaluation.',
      target: '150–400 ×10³/µL',
      actions: [A.alcoholLimit, A.doctorReview, A.retest]
    },
    rbc: {
      key: 'rbc', name: 'Red Blood Cell Count', category: 'cbc', unit: '10⁶/µL',
      aliases: ['red blood cell count', 'red blood cells', 'rbc count', 'rbc', 'erythrocytes'],
      range: { low: 4.1, high: 5.9 }, rangeBySex: { male: { low: 4.5, high: 5.9 }, female: { low: 4.1, high: 5.1 } },
      critical: { low: 3.0, high: 7.0 }, direction: 'both', weight: 1,
      why: 'Abnormal RBC count helps distinguish anemia, dehydration and polycythemia.',
      target: 'Sex-specific normal range',
      actions: [A.ironRich, A.b12Sources, A.hydration, A.doctorReview]
    },
    hematocrit: {
      key: 'hematocrit', name: 'Hematocrit', category: 'cbc', unit: '%',
      aliases: ['hematocrit', 'haematocrit', 'hct', 'pcv', 'packed cell volume'],
      range: { low: 36, high: 52 }, rangeBySex: { male: { low: 40, high: 52 }, female: { low: 36, high: 46 } },
      critical: { low: 30, high: 60 }, direction: 'both', weight: 1,
      why: 'Hematocrit is the proportion of blood made of red cells; dehydration raises it, anemia lowers it.',
      target: 'Sex-specific normal range',
      actions: [A.hydration, A.ironRich, A.doctorReview]
    },
    mcv: {
      key: 'mcv', name: 'Mean Corpuscular Volume', category: 'cbc', unit: 'fL',
      aliases: ['mean corpuscular volume', 'mcv'],
      range: { low: 80, high: 100 }, critical: { low: 70, high: 115 }, direction: 'both', weight: 1,
      why: 'MCV classifies anemia as microcytic (often iron deficiency), normocytic or macrocytic (often B12/folate deficiency).',
      target: '80–100 fL',
      actions: [A.ironRich, A.b12Sources, A.doctorReview]
    },
    ferritin: {
      key: 'ferritin', name: 'Ferritin', category: 'vitamins', unit: 'ng/mL',
      aliases: ['serum ferritin', 'ferritin'],
      range: { low: 30, high: 400 }, rangeBySex: { male: { low: 30, high: 400 }, female: { low: 15, high: 150 } },
      critical: { low: 12, high: 800 }, direction: 'both', weight: 2,
      why: 'Ferritin reflects iron stores; low ferritin precedes anemia and is a common cause of fatigue and hair shedding. High ferritin can indicate inflammation or iron overload.',
      target: '≥ 30 ng/mL (≥ 50 ng/mL if symptomatic or athletic)',
      actions: [A.ironRich, A.b12Sources, A.doctorReview, A.retest]
    },

    // ---- LIVER ----
    alt: {
      key: 'alt', name: 'ALT (SGPT)', category: 'liver', unit: 'U/L',
      aliases: ['alt (sgpt)', 'sgpt', 'alanine aminotransferase', 'alanine transaminase', 'alt'],
      range: { low: 7, high: 40 }, critical: { low: 0, high: 120 }, direction: 'high', weight: 2,
      why: 'ALT rises with hepatocyte injury — commonly fatty liver from excess sugar, alcohol, weight or certain medications.',
      target: '< 40 U/L (men < 30, women < 20 for optimal liver health)',
      actions: [A.alcoholLimit, A.reduceSugar, A.weightLoss, A.aerobic, A.lessSaturatedFat, A.retest, A.doctorReview]
    },
    ast: {
      key: 'ast', name: 'AST (SGOT)', category: 'liver', unit: 'U/L',
      aliases: ['ast (sgot)', 'sgot', 'aspartate aminotransferase', 'aspartate transaminase', 'ast'],
      range: { low: 10, high: 40 }, critical: { low: 0, high: 120 }, direction: 'high', weight: 2,
      why: 'AST is found in liver, muscle and heart; elevation alongside ALT warrants evaluation of liver or muscle stress.',
      target: '< 40 U/L',
      actions: [A.alcoholLimit, A.reduceSugar, A.weightLoss, A.aerobic, A.retest, A.doctorReview]
    },
    alp: {
      key: 'alp', name: 'Alkaline Phosphatase', category: 'liver', unit: 'U/L',
      aliases: ['alkaline phosphatase', 'alk phos', 'alp'],
      range: { low: 44, high: 147 }, critical: { low: 20, high: 350 }, direction: 'high', weight: 1,
      why: 'ALP rises with bile-duct obstruction, cholestasis or bone turnover.',
      target: '44–147 U/L',
      actions: [A.lessSaturatedFat, A.vitD, A.doctorReview, A.retest]
    },
    ggt: {
      key: 'ggt', name: 'GGT', category: 'liver', unit: 'U/L',
      aliases: ['gamma glutamyl transferase', 'gamma-glutamyl transferase', 'gamma gt', 'ggt'],
      range: { low: 9, high: 48 }, critical: { low: 0, high: 150 }, direction: 'high', weight: 2,
      why: 'GGT is particularly sensitive to alcohol and fatty liver and helps confirm whether a raised ALP is liver-derived.',
      target: '< 48 U/L',
      actions: [A.alcoholLimit, A.reduceSugar, A.weightLoss, A.retest, A.doctorReview]
    },
    bilirubin_total: {
      key: 'bilirubin_total', name: 'Total Bilirubin', category: 'liver', unit: 'mg/dL',
      aliases: ['total bilirubin', 'bilirubin total', 'bilirubin, total', 'serum bilirubin', 'bilirubin'],
      range: { low: 0.1, high: 1.2 }, critical: { low: 0, high: 2.5 }, direction: 'high', weight: 1,
      why: 'High bilirubin can indicate impaired liver clearance, bile obstruction or hemolysis (Gilbert syndrome is a common benign cause).',
      target: '0.1–1.2 mg/dL',
      actions: [A.hydration, A.alcoholLimit, A.doctorReview, A.retest]
    },

    // ---- KIDNEY & ELECTROLYTES ----
    creatinine: {
      key: 'creatinine', name: 'Creatinine', category: 'kidney', unit: 'mg/dL',
      aliases: ['serum creatinine', 'creatinine'],
      range: { low: 0.6, high: 1.2 }, rangeBySex: { male: { low: 0.7, high: 1.3 }, female: { low: 0.6, high: 1.1 } },
      critical: { low: 0.4, high: 2.0 }, direction: 'high', weight: 3,
      why: 'Creatinine is a filtration marker; rising values suggest declining kidney function, dehydration or increased muscle mass.',
      target: 'Sex-specific normal; stable over time',
      actions: [A.hydration, A.sodiumLimit, A.alcoholLimit, A.doctorReview, A.retest]
    },
    egfr: {
      key: 'egfr', name: 'eGFR (Kidney Filtration)', category: 'kidney', unit: 'mL/min/1.73m²',
      aliases: ['egfr', 'e.g.f.r.', 'estimated glomerular filtration rate', 'gfr'],
      range: { low: 60, high: 130 }, critical: { low: 45, high: 200 }, direction: 'low', weight: 3,
      why: 'eGFR estimates kidney filtering capacity. Values below 60 on repeated tests warrant kidney-protective management.',
      target: '≥ 60 mL/min/1.73m²',
      actions: [A.hydration, A.sodiumLimit, A.alcoholLimit, A.doctorReview, A.retest]
    },
    bun: {
      key: 'bun', name: 'BUN (Blood Urea Nitrogen)', category: 'kidney', unit: 'mg/dL',
      aliases: ['blood urea nitrogen', 'bun', 'urea nitrogen', 'urea'],
      range: { low: 7, high: 20 }, critical: { low: 3, high: 40 }, direction: 'high', weight: 1,
      why: 'BUN rises with dehydration, high protein intake, GI bleeding or reduced kidney perfusion/filtration.',
      target: '7–20 mg/dL',
      actions: [A.hydration, A.sodiumLimit, A.retest]
    },
    cystatin_c: {
      key: 'cystatin_c', name: 'Cystatin C', category: 'kidney', unit: 'mg/L',
      aliases: ['cystatin c', 'cystatin-c'],
      range: { low: 0.5, high: 1.0 }, critical: { low: 0.3, high: 1.5 }, direction: 'high', weight: 2,
      why: 'Cystatin C is a muscle-independent marker of kidney filtration that complements creatinine.',
      target: '0.5–1.0 mg/L',
      actions: [A.hydration, A.sodiumLimit, A.doctorReview, A.retest]
    },
    sodium: {
      key: 'sodium', name: 'Sodium', category: 'electrolytes', unit: 'mmol/L',
      aliases: ['sodium', 'na+', 'na'],
      range: { low: 135, high: 145 }, critical: { low: 128, high: 152 }, direction: 'both', weight: 2,
      why: 'Sodium regulates fluid balance and nerve/muscle function; abnormalities are often driven by hydration or kidney/heart issues.',
      target: '135–145 mmol/L',
      actions: [A.hydration, A.sodiumLimit, A.doctorReview]
    },
    potassium: {
      key: 'potassium', name: 'Potassium', category: 'electrolytes', unit: 'mmol/L',
      aliases: ['potassium', 'k+'],
      range: { low: 3.5, high: 5.1 }, critical: { low: 3.0, high: 5.8 }, direction: 'both', weight: 3,
      why: 'Potassium is vital for heart rhythm; both low and high values can be dangerous and may need prompt medical attention.',
      target: '3.5–5.1 mmol/L',
      actions: [A.hydration, A.potassiumFoods, A.doctorReview]
    },
    chloride: {
      key: 'chloride', name: 'Chloride', category: 'electrolytes', unit: 'mmol/L',
      aliases: ['chloride', 'cl-'],
      range: { low: 98, high: 107 }, critical: { low: 90, high: 115 }, direction: 'both', weight: 1,
      why: 'Chloride tracks acid-base and fluid balance alongside sodium and bicarbonate.',
      target: '98–107 mmol/L',
      actions: [A.hydration, A.doctorReview]
    },
    bicarbonate: {
      key: 'bicarbonate', name: 'Bicarbonate (CO₂)', category: 'electrolytes', unit: 'mmol/L',
      aliases: ['bicarbonate', 'co2', 'carbon dioxide combining power', 'total co2'],
      range: { low: 22, high: 29 }, critical: { low: 18, high: 34 }, direction: 'both', weight: 1,
      why: 'Bicarbonate buffers blood pH; abnormal values point to metabolic acidosis or alkalosis.',
      target: '22–29 mmol/L',
      actions: [A.hydration, A.doctorReview]
    },
    calcium: {
      key: 'calcium', name: 'Calcium', category: 'electrolytes', unit: 'mg/dL',
      aliases: ['calcium total', 'serum calcium', 'calcium'],
      range: { low: 8.6, high: 10.2 }, critical: { low: 7.8, high: 11.2 }, direction: 'both', weight: 2,
      why: 'Calcium is essential for bones, nerves and muscle contraction; persistent abnormalities need evaluation of parathyroid, vitamin D and kidney health.',
      target: '8.6–10.2 mg/dL',
      actions: [A.vitD, A.hydration, A.doctorReview, A.retest]
    },
    albumin: {
      key: 'albumin', name: 'Albumin', category: 'electrolytes', unit: 'g/dL',
      aliases: ['serum albumin', 'albumin'],
      range: { low: 3.5, high: 5.0 }, critical: { low: 2.8, high: 5.8 }, direction: 'low', weight: 1,
      why: 'Low albumin can reflect inadequate protein intake, inflammation, liver synthesis issues or urinary loss.',
      target: '3.5–5.0 g/dL',
      actions: [A.proteinTarget, A.doctorReview, A.retest]
    },
    total_protein: {
      key: 'total_protein', name: 'Total Protein', category: 'electrolytes', unit: 'g/dL',
      aliases: ['total protein', 'protein total', 'serum total protein'],
      range: { low: 6.0, high: 8.3 }, critical: { low: 5.0, high: 9.5 }, direction: 'both', weight: 1,
      why: 'Total protein reflects albumin plus globulins and supports immune and nutritional status.',
      target: '6.0–8.3 g/dL',
      actions: [A.proteinTarget, A.doctorReview]
    },

    // ---- THYROID ----
    tsh: {
      key: 'tsh', name: 'TSH (Thyroid Stimulating Hormone)', category: 'thyroid', unit: 'mIU/L',
      aliases: ['tsh', 'thyroid stimulating hormone', 'thyrotropin'],
      range: { low: 0.4, high: 4.0 }, critical: { low: 0.1, high: 10.0 }, direction: 'both', weight: 3,
      why: 'High TSH usually signals an underactive thyroid (hypothyroidism); low TSH can signal overactivity. Both affect energy, weight, mood and heart rate.',
      target: '0.4–4.0 mIU/L (often 0.5–2.5 when treating hypothyroidism)',
      actions: [A.sleep, A.stress, A.doctorReview, A.retest]
    },
    free_t4: {
      key: 'free_t4', name: 'Free T4', category: 'thyroid', unit: 'ng/dL',
      aliases: ['free t4', 'ft4', 'thyroxine free'],
      range: { low: 0.8, high: 1.8 }, critical: { low: 0.5, high: 2.5 }, direction: 'both', weight: 2,
      why: 'Free T4 is the active thyroid hormone; interpreted together with TSH to classify thyroid function.',
      target: '0.8–1.8 ng/dL',
      actions: [A.doctorReview, A.retest]
    },
    free_t3: {
      key: 'free_t3', name: 'Free T3', category: 'thyroid', unit: 'pg/mL',
      aliases: ['free t3', 'ft3', 'triiodothyronine free'],
      range: { low: 2.3, high: 4.2 }, critical: { low: 1.5, high: 6.0 }, direction: 'both', weight: 1,
      why: 'Free T3 is the most biologically active thyroid hormone and helps detect hyperthyroidism or conversion issues.',
      target: '2.3–4.2 pg/mL',
      actions: [A.doctorReview, A.retest]
    },

    // ---- VITAMINS & MINERALS ----
    vitamin_d: {
      key: 'vitamin_d', name: 'Vitamin D (25-OH)', category: 'vitamins', unit: 'ng/mL',
      aliases: ['vitamin d 25-hydroxy', '25-hydroxy vitamin d', '25-hydroxyvitamin d', '25 oh vitamin d', '25-oh vitamin d', 'vitamin d, 25', 'vit d', 'vitamin d', '25(oh)d', 'calciferol'],
      range: { low: 30, high: 100 }, critical: { low: 20, high: 150 }, direction: 'low', weight: 2,
      unitScale: { 'nmol/l': 0.4 },
      why: 'Low vitamin D is common and affects bone mineralization, immune function, muscle strength and mood.',
      target: '30–60 ng/mL (75–150 nmol/L)',
      actions: [A.vitD, A.aerobic, A.retest, A.doctorReview]
    },
    vitamin_b12: {
      key: 'vitamin_b12', name: 'Vitamin B12', category: 'vitamins', unit: 'pg/mL',
      aliases: ['vitamin b12', 'vit b12', 'b12', 'cobalamin', 'cyanocobalamin'],
      range: { low: 200, high: 900 }, critical: { low: 150, high: 1500 }, direction: 'low', weight: 2,
      unitScale: { 'pmol/l': 0.738 },
      why: 'Low B12 causes fatigue, tingling, anemia and cognitive symptoms; risk is higher with vegetarian/vegan diets, age >60 or digestion issues.',
      target: '> 300 pg/mL',
      actions: [A.b12Sources, A.doctorReview, A.retest]
    },
    folate: {
      key: 'folate', name: 'Folate (Vitamin B9)', category: 'vitamins', unit: 'ng/mL',
      aliases: ['folate', 'folic acid', 'vitamin b9'],
      range: { low: 3.0, high: 20.0 }, critical: { low: 2.0, high: 40 }, direction: 'low', weight: 1,
      why: 'Folate is needed for DNA synthesis and red-cell formation; low levels can cause macrocytic anemia.',
      target: '> 3.0 ng/mL',
      actions: [A.b12Sources, A.doctorReview]
    },
    iron: {
      key: 'iron', name: 'Serum Iron', category: 'vitamins', unit: 'µg/dL',
      aliases: ['serum iron', 'iron total', 'iron'],
      range: { low: 60, high: 170 }, critical: { low: 35, high: 250 }, direction: 'both', weight: 1,
      why: 'Serum iron fluctuates with diet and time of day; interpret alongside ferritin, TIBC and transferrin saturation.',
      target: '60–170 µg/dL',
      actions: [A.ironRich, A.doctorReview]
    },
    tibc: {
      key: 'tibc', name: 'Total Iron Binding Capacity', category: 'vitamins', unit: 'µg/dL',
      aliases: ['total iron binding capacity', 'tibc'],
      range: { low: 250, high: 450 }, critical: { low: 180, high: 550 }, direction: 'both', weight: 1,
      why: 'TIBC rises when iron stores are low and falls with inflammation or iron overload.',
      target: '250–450 µg/dL',
      actions: [A.ironRich, A.doctorReview]
    },
    transferrin_saturation: {
      key: 'transferrin_saturation', name: 'Transferrin Saturation', category: 'vitamins', unit: '%',
      aliases: ['transferrin saturation', 'tsat'],
      range: { low: 20, high: 50 }, critical: { low: 10, high: 70 }, direction: 'both', weight: 1,
      why: 'Shows how much iron is actually available for red-cell production.',
      target: '20–50%',
      actions: [A.ironRich, A.doctorReview]
    },
    magnesium: {
      key: 'magnesium', name: 'Magnesium', category: 'vitamins', unit: 'mg/dL',
      aliases: ['magnesium', 'mg level'],
      range: { low: 1.7, high: 2.2 }, critical: { low: 1.3, high: 2.8 }, direction: 'low', weight: 1,
      why: 'Magnesium supports muscle, nerve, heart rhythm, sleep and glucose metabolism; low intake is widespread.',
      target: '1.7–2.2 mg/dL',
      actions: [A.hydration, A.mediterranean, A.sleep, A.doctorReview]
    },
    zinc: {
      key: 'zinc', name: 'Zinc', category: 'vitamins', unit: 'µg/dL',
      aliases: ['serum zinc', 'zinc'],
      range: { low: 70, high: 120 }, critical: { low: 50, high: 180 }, direction: 'both', weight: 1,
      why: 'Zinc supports immune function, wound healing and taste; deficiency can follow poor intake or malabsorption.',
      target: '70–120 µg/dL',
      actions: [A.proteinTarget, A.mediterranean, A.doctorReview]
    },

    // ---- INFLAMMATION ----
    crp: {
      key: 'crp', name: 'hs-CRP / C-Reactive Protein', category: 'inflammation', unit: 'mg/L',
      aliases: ['high sensitivity c-reactive protein', 'hs-crp', 'hs crp', 'c-reactive protein', 'c reactive protein', 'crp'],
      range: { low: 0, high: 3.0 }, critical: { low: 0, high: 10.0 }, direction: 'high', weight: 3,
      why: 'CRP is a systemic inflammation marker; chronically elevated levels track cardiometabolic risk and may reflect infection, injury or autoimmune activity.',
      target: '< 1.0 mg/L optimal (< 3.0 mg/L normal)',
      actions: [A.mediterranean, A.aerobic, A.weightLoss, A.noSmoke, A.sleep, A.stress, A.omega3, A.doctorReview, A.retest]
    },
    esr: {
      key: 'esr', name: 'ESR (Sedimentation Rate)', category: 'inflammation', unit: 'mm/hr',
      aliases: ['erythrocyte sedimentation rate', 'sedimentation rate', 'esr'],
      range: { low: 0, high: 20 }, critical: { low: 0, high: 60 }, direction: 'high', weight: 1,
      why: 'ESR rises non-specifically with inflammation, infection or anemia.',
      target: '< 20 mm/hr',
      actions: [A.mediterranean, A.aerobic, A.sleep, A.doctorReview, A.retest]
    },
    homocysteine: {
      key: 'homocysteine', name: 'Homocysteine', category: 'inflammation', unit: 'µmol/L',
      aliases: ['homocysteine', 'hcy'],
      range: { low: 5, high: 15 }, critical: { low: 0, high: 25 }, direction: 'high', weight: 2,
      why: 'Elevated homocysteine is associated with vascular risk and often reflects low folate, B12 or B6.',
      target: '< 10 µmol/L optimal',
      actions: [A.b12Sources, A.mediterranean, A.noSmoke, A.doctorReview]
    },

    // ---- URINALYSIS (ordinal text results mapped numerically) ----
    urine_protein: {
      key: 'urine_protein', name: 'Urine Protein', category: 'urinalysis', unit: 'dipstick',
      aliases: ['urine protein', 'protein in urine', 'urinary protein', 'proteinuria'],
      range: { low: 0, high: 0 }, critical: { low: 0, high: 2 }, direction: 'high', weight: 2,
      ordinal: { negative: 0, neg: 0, trace: 0.5, '1+': 1, '+1': 1, '2+': 2, '+2': 2, '3+': 3, '+3': 3, '4+': 4, '+4': 4 },
      why: 'Protein in urine can be an early sign of kidney filtration damage, especially when persistent or accompanied by high blood pressure or diabetes.',
      target: 'Negative / trace',
      actions: [A.hydration, A.sodiumLimit, A.doctorReview, A.retest]
    },
    urine_glucose: {
      key: 'urine_glucose', name: 'Urine Glucose', category: 'urinalysis', unit: 'dipstick',
      aliases: ['urine glucose', 'glucose in urine', 'urinary glucose', 'glycosuria'],
      range: { low: 0, high: 0 }, critical: { low: 0, high: 2 }, direction: 'high', weight: 2,
      ordinal: { negative: 0, neg: 0, trace: 0.5, '1+': 1, '+1': 1, '2+': 2, '+2': 2, '3+': 3, '+3': 3, '4+': 4, '+4': 4 },
      why: 'Glucose spilling into urine suggests blood glucose has exceeded the kidney threshold and needs metabolic evaluation.',
      target: 'Negative',
      actions: [A.reduceSugar, A.postMealWalk, A.hydration, A.doctorReview, A.retest]
    },
    urine_ketones: {
      key: 'urine_ketones', name: 'Urine Ketones', category: 'urinalysis', unit: 'dipstick',
      aliases: ['urine ketones', 'ketones in urine', 'urinary ketones', 'ketonuria'],
      range: { low: 0, high: 0 }, critical: { low: 0, high: 2 }, direction: 'high', weight: 2,
      ordinal: { negative: 0, neg: 0, trace: 0.5, '1+': 1, '+1': 1, '2+': 2, '+2': 2, '3+': 3, '+3': 3, '4+': 4, '+4': 4 },
      why: 'Ketones appear with prolonged fasting, very low-carb diets, dehydration, or uncontrolled diabetes (a medical urgency when high with high glucose).',
      target: 'Negative',
      actions: [A.hydration, A.reduceSugar, A.doctorReview]
    },
    urine_blood: {
      key: 'urine_blood', name: 'Urine Blood', category: 'urinalysis', unit: 'dipstick',
      aliases: ['urine blood', 'blood in urine', 'hematuria', 'haematuria', 'urine rbc'],
      range: { low: 0, high: 0 }, critical: { low: 0, high: 2 }, direction: 'high', weight: 2,
      ordinal: { negative: 0, neg: 0, trace: 0.5, '1+': 1, '+1': 1, '2+': 2, '+2': 2, '3+': 3, '+3': 3, '4+': 4, '+4': 4 },
      why: 'Blood in urine can indicate infection, stones or kidney/urinary tract conditions and should be evaluated by a clinician.',
      target: 'Negative',
      actions: [A.hydration, A.doctorReview, A.retest]
    },
    urine_ph: {
      key: 'urine_ph', name: 'Urine pH', category: 'urinalysis', unit: 'pH',
      aliases: ['urine ph', 'urinary ph', 'ph of urine'],
      range: { low: 4.5, high: 8.0 }, critical: { low: 4.0, high: 8.5 }, direction: 'both', weight: 1,
      why: 'Urine pH reflects acid-base balance and can influence stone formation.',
      target: '4.5–8.0',
      actions: [A.hydration, A.doctorReview]
    },
    urine_specific_gravity: {
      key: 'urine_specific_gravity', name: 'Urine Specific Gravity', category: 'urinalysis', unit: '',
      aliases: ['specific gravity', 'urine specific gravity', 'sg urine'],
      range: { low: 1.005, high: 1.030 }, critical: { low: 1.001, high: 1.040 }, direction: 'both', weight: 1,
      why: 'Specific gravity indicates urine concentration and hydration status.',
      target: '1.005–1.030',
      actions: [A.hydration, A.retest]
    },

    // ---- VITALS ----
    systolic_bp: {
      key: 'systolic_bp', name: 'Systolic Blood Pressure', category: 'vitals', unit: 'mmHg',
      aliases: ['systolic blood pressure', 'systolic bp', 'systolic', 'bp systolic'],
      range: { low: 90, high: 120 }, critical: { low: 80, high: 140 }, direction: 'high', weight: 3,
      why: 'Elevated systolic pressure stiffens and damages arteries over time, raising stroke and heart-disease risk.',
      target: '< 120 mmHg (individualized by clinician)',
      actions: [A.sodiumLimit, A.potassiumFoods, A.aerobic, A.resistance, A.weightLoss, A.alcoholLimit, A.sleep, A.stress, A.retest, A.doctorReview]
    },
    diastolic_bp: {
      key: 'diastolic_bp', name: 'Diastolic Blood Pressure', category: 'vitals', unit: 'mmHg',
      aliases: ['diastolic blood pressure', 'diastolic bp', 'diastolic', 'bp diastolic'],
      range: { low: 60, high: 80 }, critical: { low: 50, high: 90 }, direction: 'high', weight: 2,
      why: 'Persistent diastolic elevation increases cardiovascular and kidney strain.',
      target: '< 80 mmHg',
      actions: [A.sodiumLimit, A.potassiumFoods, A.aerobic, A.weightLoss, A.alcoholLimit, A.sleep, A.retest]
    },
    heart_rate: {
      key: 'heart_rate', name: 'Resting Heart Rate', category: 'vitals', unit: 'bpm',
      aliases: ['resting heart rate', 'heart rate', 'pulse rate', 'pulse'],
      range: { low: 60, high: 100 }, critical: { low: 45, high: 120 }, direction: 'both', weight: 1,
      why: 'A persistently high resting heart rate can reflect deconditioning, stress, poor sleep, fever or thyroid issues.',
      target: '60–100 bpm (fit adults often 50–70)',
      actions: [A.aerobic, A.sleep, A.stress, A.hydration, A.doctorReview]
    },
    bmi: {
      key: 'bmi', name: 'BMI (Body Mass Index)', category: 'vitals', unit: 'kg/m²',
      aliases: ['body mass index', 'bmi'],
      range: { low: 18.5, high: 24.9 }, critical: { low: 17.0, high: 30.0 }, direction: 'both', weight: 2,
      why: 'BMI is a simple screening measure; central (waist) fat and metabolic markers refine the actual risk picture.',
      target: '18.5–24.9 kg/m² (waist < 90 cm men / < 80 cm women)',
      actions: [A.weightLoss, A.mediterranean, A.aerobic, A.resistance, A.reduceSugar, A.sleep]
    },
    waist: {
      key: 'waist', name: 'Waist Circumference', category: 'vitals', unit: 'cm',
      aliases: ['waist circumference', 'waist measurement', 'waist size', 'waist'],
      range: { low: 55, high: 90 }, rangeBySex: { male: { low: 65, high: 90 }, female: { low: 60, high: 80 } },
      critical: { low: 50, high: 105 }, direction: 'high', weight: 2,
      unitScale: { 'in': 2.54, 'inch': 2.54, 'inches': 2.54 },
      why: 'Visceral (abdominal) fat is more strongly linked to insulin resistance and fatty liver than BMI alone.',
      target: '< 90 cm men / < 80 cm women',
      actions: [A.weightLoss, A.reduceSugar, A.aerobic, A.resistance, A.sleep]
    }
  };

  // Sorted alias index: longest aliases first so "fasting glucose" wins over "glucose".
  const ALIAS_INDEX = [];
  Object.values(BIOMARKERS).forEach(function (def) {
    def.aliases.forEach(function (alias) {
      ALIAS_INDEX.push({ alias: alias.toLowerCase(), key: def.key, len: alias.length });
    });
  });
  ALIAS_INDEX.sort(function (a, b) { return b.len - a.len; });

  function getRange(def, sex) {
    if (sex && def.rangeBySex && def.rangeBySex[sex]) return def.rangeBySex[sex];
    return def.range;
  }

  function getBiomarker(name) {
    if (!name) return null;
    return BIOMARKERS[name] || null;
  }

  function findBiomarkerByLabel(label) {
    if (!label) return null;
    const clean = String(label).toLowerCase()
      .replace(/[®™]/g, '')
      .replace(/[(),[\]:;]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    // Exact match first (longest aliases already ordered).
    for (let i = 0; i < ALIAS_INDEX.length; i++) {
      const entry = ALIAS_INDEX[i];
      const re = new RegExp('(^|[^a-z0-9])' + escapeRegex(entry.alias) + '($|[^a-z0-9])', 'i');
      if (re.test(clean)) return BIOMARKERS[entry.key];
    }
    // Word-prefix match for labels like "Cholesterol, LDL" or "Vitamin D 25-OH".
    for (let i = 0; i < ALIAS_INDEX.length; i++) {
      const entry = ALIAS_INDEX[i];
      if (entry.alias.length >= 5 && clean.indexOf(entry.alias) !== -1) return BIOMARKERS[entry.key];
    }
    return null;
  }

  function escapeRegex(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  const API = {
    CATEGORIES: CATEGORIES,
    BIOMARKERS: BIOMARKERS,
    ALIAS_INDEX: ALIAS_INDEX,
    ACTIONS: A,
    getRange: getRange,
    getBiomarker: getBiomarker,
    findBiomarkerByLabel: findBiomarkerByLabel,
    escapeRegex: escapeRegex
  };

  root.MRT = root.MRT || {};
  root.MRT.knowledge = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
