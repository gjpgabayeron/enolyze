# Final Project Requirement

*Machine Learning Model Development and Deployment (Web or Mobile)*

| Item | Details |
| --- | --- |
| Course, Year and Section | ________________________ |
| Group Members' Names | Group project (5–6 members) ________________________ |
| Final Presentation / Demo | ________________________ |

## Contents

1. [Project Overview](#1-project-overview)
2. [Learning Outcomes](#2-learning-outcomes)
3. [Algorithm Options](#3-algorithm-options)
4. [Technical Requirements](#4-technical-requirements-should-be-included-in-the-documentation)
   - [4.1 Machine Learning Pipeline](#41-machine-learning-pipeline)
   - [4.2 Required Evaluation Metrics](#42-required-evaluation-metrics)
   - [4.3 Deployment Requirements](#43-deployment-requirements)
5. [Deliverables](#5-deliverables)
6. [Dataset Options](#6-dataset-options)
   - [6.1 Synthetic Datasets](#61-synthetic-datasets-provided-by-the-instructor)
   - [6.2 Publicly Available Online Datasets](#62-publicly-available-online-datasets)
7. [Grading Rubric](#7-grading-rubric)
8. [Notes](#8-notes)

---

## 1. Project Overview

Each group will identify a real-world problem, build a machine learning model that addresses it, and deploy that model inside a working web or mobile application that a non-technical user can operate. The project covers the full ML lifecycle: problem framing, data understanding, preprocessing, model building, evaluation, deployment, and documentation.

Groups are free to use **any machine learning algorithm** — a classic algorithm, an ensemble method, or a hybrid approach — provided the choice is justified with evidence from experiments. Groups must use one of the ten datasets listed in [Section 6](#6-dataset-options) or propose their own dataset for instructor approval.

## 2. Learning Outcomes

Upon completion of this project, students should be able to:

1. Frame a real-world problem as a supervised machine learning task (classification or regression).
2. Perform exploratory data analysis (EDA) and apply appropriate preprocessing and feature engineering.
3. Train, tune, and compare multiple machine learning algorithms using sound validation techniques.
4. Select and justify a final model using appropriate evaluation metrics.
5. Deploy a trained model into a functional web or mobile application.
6. Communicate technical results clearly through documentation, presentation, and a live demo.
7. Discuss the ethical, fairness, and data-privacy implications of the deployed model.

## 3. Algorithm Options

Groups may choose from any of the categories below.

| Category | Examples | Notes |
| --- | --- | --- |
| Classic | Logistic/Linear Regression, k-Nearest Neighbors, Naïve Bayes, Decision Tree, Support Vector Machine, NN | Good baselines; often easier to interpret and deploy. |
| Ensemble | Random Forest, Extra Trees, AdaBoost, Gradient Boosting, XGBoost, LightGBM, CatBoost, Bagging, Voting, Stacking | Usually stronger on tabular data; explain the ensemble strategy used. |
| Hybrid | Stacked models with a meta-learner; clustering + classifier (e.g., K-Means features fed to a classifier); PCA/feature selection + model; GA- or PSO-optimized hyperparameters; rule-based + ML pipelines | The hybrid design must be diagrammed and its benefit shown against single models. |

**Minimum requirement:** train and compare at least three (3) algorithms, one of which must be a simple baseline (e.g., Logistic Regression, Linear Regression, or a Decision Tree). The final model must be chosen based on validation results, not preference.

## 4. Technical Requirements (Should be included in the documentation)

### 4.1 Machine Learning Pipeline

- **Problem definition:** state the problem, target users, target variable, and type of ML task.
- **Exploratory data analysis:** summary statistics, distributions, class balance, correlation analysis, and at least five (5) meaningful visualizations with interpretation.
- **Preprocessing:** handle missing values, outliers, encoding of categorical variables, scaling/normalization, and class imbalance (if present). Several datasets intentionally contain missing values.
- **Feature engineering/selection:** create or select features and explain why.
- **Data splitting:** use a train/validation/test split or k-fold cross-validation (k ≥ 5). For time-ordered data, use a time-based split — no random shuffling.
- **Hyperparameter tuning:** Grid Search, Random Search, Bayesian optimization (e.g., Optuna), or a metaheuristic.
- **Evaluation:** report the metrics listed below on a held-out test set that was never used for training or tuning.
- **Interpretability:** show feature importance and explanations for the final model.
- **Model persistence:** save the final model and preprocessing pipeline (e.g., joblib, pickle, TensorFlow Lite) so the app uses exactly the same transformations.

### 4.2 Required Evaluation Metrics

| Task | Metrics to Report |
| --- | --- |
| Classification | Accuracy, Precision, Recall, F1-score (macro and per class), Confusion Matrix, ROC-AUC (binary) or macro ROC-AUC (multiclass) |
| Regression | MAE, RMSE, R², and a predicted-vs-actual plot; MAPE is optional |

### 4.3 Deployment Requirements

The model must be accessible through one of the following:

- **Web application:** Flask, FastAPI, Django, Streamlit, Gradio, or a React/Vue front end calling a Python API.
- **Mobile application:** Android (Kotlin/Java), Flutter, or React Native — either calling a hosted model API or running the model on-device (TensorFlow Lite, ONNX Runtime Mobile, Core ML).

The application must include, at a minimum:

- An input form or file upload with input validation (ranges, required fields, data types).
- A prediction result shown in plain language, with the confidence/probability where applicable.
- An explanation of the prediction (e.g., top contributing features).
- An "About the Model" page showing the algorithm used, the dataset source, and test performance.
- Graceful error handling (no raw stack traces shown to users).
- A live deployment link (e.g., Render, Railway, Supabase, PythonAnywhere, Hugging Face Spaces, Streamlit Community Cloud, Expo) or an installable APK for mobile.

**Optional enhancements (bonus):** user accounts, prediction history stored in a database, batch prediction via CSV upload, preprocessing automation, dashboard charts, model retraining module, or dark mode/accessibility features.

## 5. Deliverables

| # | Deliverable | Description |
| --- | --- | --- |
| 1 | **Project Proposal** (1–2 pages; include in the documentation) | Problem statement, chosen dataset, target users, planned algorithms, and platform (web or mobile). Member's contribution (in percentage, with description of work/task performed). |
| 2 | **Jupyter/Colab notebook or Python** | Complete, runnable notebook covering EDA, preprocessing, model training, comparison, tuning, and evaluation, with markdown explanations. |
| 3 | **Source code repository** | GitHub repository with the app code, saved model, `requirements.txt` (or equivalent), and a README with setup and run instructions. Alternatively, upload runnable source code (zip) to Google Drive. |
| 4 | **Deployed application** | Public URL (web) or APK file (mobile) that the instructor can test. |
| 5 | **Technical report** | IMRaD format: Introduction, Methodology, Results and Discussion, Conclusion and Recommendations, References (APA 7th). |
| 6 | **Presentation and live demo** | 15-minute presentation plus a 5-minute Q&A. Every member must present and answer questions. |

## 6. Dataset Options

Groups choose one dataset from the ten below. No two groups in the same section may use the same dataset unless the instructor approves. Datasets outside this list require written approval during proposal week.

### 6.1 Synthetic Datasets (provided by the instructor)

These five datasets were generated for this course and are set in a Philippine/Western Visayas context. They contain realistic noise, and some contain missing values that students must handle. Because they are synthetic, findings must not be presented as real-world facts.

| # | Dataset / File | Rows × Cols | Target | Task | Suggested Algorithms |
| --- | --- | --- | --- | --- | --- |
| S1 | **Student Academic Risk**<br>`S1_student_academic_risk.csv` | 2,500 × 15 | `at_risk` (0/1) | Binary classification (imbalanced ~70/30) | Logistic Regression, Random Forest, XGBoost, SMOTE + ensemble |
| S2 | **Rice Yield – Western Visayas**<br>`S2_rice_yield_western_visayas.csv` | 2,000 × 15 | `yield_tons_per_ha` | Regression | Linear/Polynomial Regression, Random Forest, Gradient Boosting, SVR |
| S3 | **Barangay Flood Risk**<br>`S3_barangay_flood_risk.csv` | 1,800 × 13 | `flood_risk_level` (Low / Moderate / High / Severe) | Multiclass classification (ordinal, imbalanced) | Decision Tree, kNN, LightGBM, Stacking |
| S4 | **Iloilo Coffee Shop Daily Sales**<br>`S4_iloilo_coffee_shop_daily_sales.csv` | 4,384 × 13 | `cups_sold` (or `revenue_php`) | Regression / time-series forecasting | Linear Regression with lag features, Random Forest, XGBoost; time-based split required |
| S5 | **Student Stress Level**<br>`S5_student_stress_level.csv` | 2,200 × 14 | `stress_level` (Low / Moderate / High) | Multiclass classification | Naïve Bayes, SVM, Random Forest, Voting/Stacking ensemble |

### 6.2 Publicly Available Online Datasets

| # | Dataset | Size | Target / Task | Source and Notes |
| --- | --- | --- | --- | --- |
| O1 | **Student Performance (UCI)** | 649 students × 30 features (Portuguese course); a math-course file is also included | G3 final grade (0–20); can be binned into pass/fail — regression or classification | [UCI: Student Performance](https://archive.ics.uci.edu/dataset/320/student+performance). Note: G1 and G2 are strongly correlated with G3. Groups must build at least one model that excludes G1/G2. |
| O2 | **Telco Customer Churn** (IBM sample data, via Kaggle) | 7,043 customers × 21 columns | Churn (Yes/No) — binary classification (imbalanced) | [Kaggle: Telco Customer Churn](https://www.kaggle.com/datasets/blastchar/telco-customer-churn). `TotalCharges` is stored as text and has blank values; clean it before modeling. |
| O3 | **Filipino Family Income and Expenditure** (PSA FIES extract) | About 41,500 households × 60 columns | Total household income, or an income class derived from it — regression or classification | [OpenML: FIES](https://www.openml.org/d/43443). Also on Kaggle. Original survey: Philippine Statistics Authority (psada.psa.gov.ph). Good for local relevance. |
| O4 | **Heart Disease** (UCI, Cleveland) | 303 patients × 13 features | `num` (0 = absent, 1–4 = present); usually binarized — binary classification | [UCI: Heart Disease](https://archive.ics.uci.edu/dataset/45/heart+disease). Small dataset with a few missing values; use cross-validation. Can be loaded with `ucimlrepo` (id=45). |
| O5 | **Wine Quality** (UCI) | 6,497 samples (1,599 red + 4,898 white) × 11 features | `quality` (score 0–10) — regression or multiclass classification (imbalanced) | [UCI: Wine Quality](https://archive.ics.uci.edu/dataset/186/wine+quality). Classes are ordered and unbalanced; consider grouping into Low/Medium/High. |

**Citation:** Groups using an online dataset must cite the original source (creators, year, repository, DOI/URL) in APA 7th format and observe its license terms.

## 7. Grading Rubric

### 7.1 Standard Rubric

| Criterion | Weight | What Is Assessed |
| --- | --- | --- |
| Problem Framing and Proposal | 5% | Clear, relevant problem; appropriate dataset and target; defined users. |
| EDA and Preprocessing | 15% | Thorough exploration; correct handling of missing values, encoding, scaling, imbalance; no data leakage. |
| Model Development and Comparison | 20% | At least 3 algorithms including a baseline; sound validation; tuning; justified final choice. |
| Evaluation and Interpretability | 15% | Correct metrics on a held-out test set; error analysis; feature importance. |
| Deployment and App Functionality | 20% | Working, accessible app; input validation; clear results and explanations; good usability. |
| Technical Report | 10% | Complete IMRaD structure, correct citations, clear writing, reproducible methodology. |
| Presentation and Live Demo | 10% | Clarity, time management, successful demo, quality of answers by all members. |
| Code Quality and Repository | 5% | Organized code, README, requirements file, commit history showing every member's work. |
| **TOTAL** | **100%** | |

### 7.2 Alternate Rubric (video presentation)

| Criterion | Weight | What Is Assessed |
| --- | --- | --- |
| Problem Framing and Proposal | 5% | Clear, relevant problem; appropriate dataset and target; defined users. |
| EDA and Preprocessing | 15% | Thorough exploration; correct handling of missing values, encoding, scaling, imbalance; no data leakage. |
| Model Development and Comparison | 20% | At least 3 algorithms including a baseline; sound validation; tuning; justified final choice. |
| Evaluation and Interpretability | 20% | Correct metrics on a held-out test set; error analysis; feature importance. |
| Deployment and App Functionality | 20% | Working, accessible app; input validation; clear results and explanations; good usability. |
| Video Presentation | 15% | Clarity, successful demonstration of the functionality of the prototype. (No face-to-face or online presentation anymore.) |
| Code Quality and Repository | 5% | Organized code, README, requirements file, commit history showing every member's work. |
| **TOTAL** | **100%** | |

**Individual grade:** The group score may be adjusted for each member based on performance during Q&A.

## 8. Notes

- **Academic integrity:** Copying projects, notebooks, or code from classmates, past students, or online sources without attribution is plagiarism and will be dealt with under university policy.
- **Use of AI tools:** Generative AI tools (e.g., ChatGPT, Claude, Copilot) may be used for learning and debugging only if disclosed in an "AI Use Statement" in the report. Include the prompt used in the documentation. All members must be able to explain every part of the code and the model.
- **Data ethics and privacy:** Do not collect or upload personal data without consent, in compliance with the Data Privacy Act of 2012 (RA 10173). Discuss possible bias and misuse of your model in the report.
- **Synthetic data disclaimer:** Apps built on the synthetic datasets must state that predictions are for educational purposes only and are not for real academic, agricultural, disaster, financial, or medical decisions.
- **Submission:** Web/mobile app APK or link, plus documentation (technical requirements and deliverables). Zip and upload to Google Drive, then send the link or the whole file via email to **vgvette34@gmail.com**.

### Key dates

| Milestone | Date |
| --- | --- |
| Submission deadline | **December 7, 2026** |
| Presentation | December 8–11, 2026 |
| Late submission | Subject to the deduction policy announced in class. |
