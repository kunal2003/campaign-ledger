# Campaign Intelligence · Prototype 1

Double-click **Launch.command** on your Mac. Leave its Terminal window open while you use [the local app](http://127.0.0.1:8765). From Terminal you can also run `python3 server.py` in this folder. It uses a loopback-only Python server. No API key, request credits, or paid service is required for the prepared demo.

On Windows, double-click **Launch.bat**. It starts the same server with Python 3 (the `py` launcher or `python` on PATH) and opens the app in the default browser. The PDF reader needs macOS; everything else runs on Windows, and `tests/access.py` and `tests/stress.cjs` pass there.

## A five-minute demo

1. Choose **Creator** and select **Try launch analysis with a sample campaign** for the classroom shortcut, or answer the guided questions for your own proposal. Choose **Run launch analysis** to compare the historical funding estimate, financial plan and measured demand. Edit any answer or choose **Submit for employee review**. From the submission status, **Sign out**, then choose **Kickstarter employee** to open the review workspace.
2. On the employee **Campaign board**, choose **Review proposal**. For an accepted campaign, confirm its launch before recording actual pledge and backer totals in **Live campaigns**. Expand a weighted category and **Inspect source evidence** to see its rule, calculation, and proposal inputs.
3. Under **Scenarios**, select a plan, edit its assumptions in the calculator, and save the alternative to compare it with the original.
4. Under **Recommendation**, request changes, choose a primary scenario, and choose a distinct fallback or the employee follow-up hold. Publish the decision.
5. Sign out, then choose **Creator**. Accept the creator invitation to open the support workspace. Report an obstacle to activate the fallback. If that also fails, the case returns to employee follow-up. Alternatively authorize the revised figures and submit proof, then rerun the employee review.
6. Use **Activity log** to trace decisions and **Historical data** to reveal real outcomes.

PDFKit reads selectable text on macOS. Scanned PDFs require an OCR pass before upload. The file is read in a temporary location on your Mac. The local server saves submitted campaigns and review activity locally in runtime-workspace.json after each change. Both roles use that same demo campaign. The local demo opens either role directly. Sessions expire after 30 minutes.

The prepared demo uses field labels and numeric scenario rules. If Ollama is already serving the installed `qwen3.5:4b` model on port 11434, the app can ask it to interpret less structured proposals or employee requests. Quoted evidence and numeric bounds are checked before results are shown. For the prepared example you can leave Ollama off.

## Classroom analytics

The current browser model uses 340,074 distinct resolved US campaigns in USD, with launches through December 2025. Category, goal, category-relative goal, scheduled duration, month and weekday are available before launch. The training pipeline deduplicates the legacy archive and a later Web Robots cohort by project ID and separates periods by launch and deadline. Canceled campaigns count as unfunded. Synthetic proposals are for demonstration only.

Run `python ml/refresh.py legacy-cohort.csv recent-forecast/cohort.csv market/campaigns.csv` with pandas, numpy and scikit-learn to rebuild the forecast, parity fixture and evaluation. The recent cohort was assembled from [Web Robots Kickstarter snapshots](https://webrobots.io/kickstarter-datasets/). A separate early 2026 calibration set adjusts probability levels. The latest available resolved test group contains 579 launches in August–September 2026. It has unusually high observed success and incomplete archive coverage. The model underpredicts average funding in this group. See ml/recent-evaluation.json for the results by period. Private supply costs, audience conversion and campaign assistance are evaluated as assumptions in the calculator.

Relay One, Paper Trail, and Sunday Prints are synthetic. Creator support opens after demo enrollment. Pricing awaits a cost model. Scenario improvements are forecasts conditional on the stated inputs. Measuring the effect of Campaign Intelligence requires a pilot. Demo personas share a browser on one Mac. Activity is exportable JSON.

## Earlier model experiments

The Python pipeline consumes the CSV export of the validated cohort. Export with `Rscript -e 'write.csv(readRDS("campaigns.rds"),"cohort.csv",row.names=FALSE)'`. Install pandas, numpy, scikit-learn and xgboost. Run `python ml/train.py cohort.csv` and `python ml/text_evaluation.py cohort.csv`. XGBoost on macOS needs an OpenMP runtime. The model comparison, calibration bins and separate validation-only title experiment are in ml/. For optional semantic title retrieval install sentence-transformers and run `python ml/related.py cohort.csv "your title"`. First use downloads the free encoder.

The real archive has category, subcategory, launch dates, goal, currency, country, duration, title and outcome. Final pledges and final backer count are excluded from training. Private waitlists, production terms, ad spend, reward details, readiness, full pitch text and hour-48 observations were unavailable as verified pre-launch predictors. These remain creator-reported evidence or scenario inputs. Archived titles may have been edited after launch, so the title experiment is exploratory. The four labeled synthetic fixtures exercise business cases independently of historical training. An unknown numeric creator metric is stored as null. Zero means observed zero. Price, cost, advertising and goals are entered in USD.

## Reproducing the analysis from the raw archive

The Kaggle file `ks-projects-201801.csv` (Mouillé, 2018) is not stored in the repository. With it saved outside the repository:

```
Rscript prepare_data.R path/to/ks-projects-201801.csv data
Rscript analysis.R data/campaigns.rds results/history_reproduced.json
Rscript proposal_analysis.R data/campaigns.rds results
python sql/build_store.py path/to/ks-projects-201801.csv data/campaigns.sqlite
```

`prepare_data.R` applies the cohort rules behind `analysis.R`: US-dollar campaigns with a reported `usd pledged`, launched from April 2009, with a deadline before the January 2, 2018 snapshot. Training deadlines fall before 2016, validation campaigns launch in 2016 and test campaigns launch from 2017. It writes `data/campaigns.rds` and `data/cohort.csv`, the export that `ml/train.py` reads. The rerun of `analysis.R` reproduces the published counts (18,000 / 18,270 / 12,971 / 27,561) and the 43.42% test success rate. Test AUCs match within 0.005, but the lowest-Brier model switches from the random forest to the neural network: the top three validation scores sit within 0.0007 of each other in both runs.

The R scripts need R 4.x with data.table, jsonlite, ranger, rpart and nnet. `proposal_analysis.R` takes about 10 minutes on a laptop. `data/` is ignored by git.

## Results added for the proposal

`results/` holds the outputs of `proposal_analysis.R`, and `summary.json` collects the headline numbers.

| File | Contents |
|---|---|
| outcomes.csv | Terminal states, with canceled and suspended campaigns kept separate |
| segments.csv, odds_ratios.csv | Success rates by category, goal, duration, launch year, month and country; logistic-regression odds ratios with 95% intervals |
| concentration_curve.csv, category_dollars.csv | Concentration of funded dollars: the top 1% of funded campaigns raised 38%, Gini 0.80 |
| model_comparison.csv, learning_curve.csv | Logistic regression and random forest on basic and expanded launch features against a category baseline, trained on all 197,981 training campaigns, with bootstrap intervals. The expanded random forest reaches a 2017 test AUC of 0.739 (0.733–0.745) |
| calibration_winner.csv, subgroup_errors.csv | Calibration by decile and errors by category for the selected model |
| value_model_selection.csv, funded_volume_forecast.csv | Funded dollars as P(funded) × expected pledges if funded. Three value models are compared on 2016; the selected log-link GLM is tested on 2017 against historical and last-year benchmarks |
| targeting_curve.csv, breakeven_uplift.csv, pilot_sample_size.csv | Expected-value targeting of creator support, break-even lift and randomized-pilot sample sizes |

The business assumptions are labeled in the script: a 5% fee, 95% collection, support worth +0.2 log-odds of funding and $150 per supported campaign. Only a randomized pilot can measure the real effect of support.

## SQL store

`sql/schema.sql` separates raw snapshots (`raw_snapshot`, one JSON payload per source row) from validated campaigns (`campaign`, with checks on dates, goals and states). It also holds the time split, model runs and predictions, and the support assignments and settlements a pilot would record. The views `category_outcomes` and `pilot_readout` summarize outcomes and pilot results. `sql/build_store.py` builds the SQLite file from the raw CSV: 378,654 rows pass validation and 7 are rejected.

## Proposal coverage

| Proposal item | Where |
|---|---|
| Segment differences and funding concentration | results/segments.csv, odds_ratios.csv, concentration_curve.csv |
| Logistic regression and random forest against historical benchmarks | results/model_comparison.csv, learning_curve.csv |
| Funded volume from funding probability and expected pledges | results/funded_volume_forecast.csv |
| ROC-AUC, Brier score, calibration, subgroup errors, uncertainty, large-campaign sensitivity | results/ and summary.json |
| Precision and recall | history.json (confusion counts for each model) |
| Pilot economics and break-even scenarios | results/targeting_curve.csv, breakeven_uplift.csv, pilot_sample_size.csv |
| SQL store separating raw snapshots from validated tables | sql/ |
| R Shiny application for category managers | Not built; the app serves creators and reviewers instead |
| Creator-history and text models | Waiting on verified creator IDs; title experiment only (ml/text_evaluation.py) |
| Randomized support pilot | Needs Kickstarter's participation |
