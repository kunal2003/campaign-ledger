# Kairos · Campaign Intelligence

Double-click **Launch.command** on your Mac. Leave its Terminal window open while you use [the local app](http://127.0.0.1:8765). From Terminal you can also run `python3 server.py` in this folder. It uses a loopback-only Python server. No API key, request credits, or paid service is required for the prepared demo.

## Deploying on Vercel

This project serves its HTML, CSS, and JavaScript as static files and runs its existing Python request handlers as Vercel Functions. For hosted use, campaign state must live in Postgres: Vercel Functions have a read-only project filesystem, so the local `runtime-workspace.json` file cannot be used for durable hosted saves. The app creates its small shared-state table the first time it connects.

1. In Vercel, choose **Add New → Project**, import `kunal2003/campaign-ledger` from GitHub, and keep the project root at `./`.
2. Choose **Other** as the framework preset. Leave the build command and output directory blank; Vercel serves the frontend files and detects the Python functions in `api/`.
3. From the project’s **Storage** area, connect a Postgres integration such as Neon or Supabase. Make sure the project receives `POSTGRES_URL` or `DATABASE_URL`.
4. In **Settings → Environment Variables**, add `SESSION_SECRET` with a long random value. For example, run `python3 -c "import secrets; print(secrets.token_urlsafe(48))"` locally and paste its output into Vercel. Do not commit the secret.
5. Deploy. After environment variables are added, redeploy once so the functions receive them. The same GitHub `main` branch can then trigger future deployments automatically.

The Vercel Python runtime is currently documented as Beta. Proposal review, history, campaign updates, and PDF text extraction are handled by the hosted functions; their shared state is stored in the connected Postgres database. The optional local Ollama interpreter is unavailable on Vercel unless a separate reachable model service is configured. This remains a class prototype: its workspace choice is a demo role selector, not real employee identity verification, so use synthetic/demo campaign data only.

## A five-minute demo

For a repeat rehearsal, choose **Creator → Reset demo case**. Confirm to clear prior GridSignal attempts and open a new prefilled analysis. The reviewer sees the fresh proposal after you submit it.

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

GridSignal, Paper Trail, and Sunday Prints are synthetic. Creator support opens after demo enrollment. Pricing awaits a cost model. Scenario improvements are forecasts conditional on the stated inputs. Measuring the effect of Campaign Intelligence requires a pilot. Demo personas share a browser on one Mac. Activity is exportable JSON.

## Campaign Intelligence eligibility

Standard launch analysis, proposal review, revisions and funding progress are open to all demo campaigns. A U.S. campaign in USD is eligible for advisor consideration when the stated goal × 5% platform fee × 5 percentage points of assumed funding lift covers $48 in direct advisor time (48 minutes at $60/hour). The threshold is $19,200 at these assumptions. Eligibility does not approve a campaign or enroll a creator. A reviewer decision and creator consent are required. This is a marginal screen for the pilot, with no measured causal lift.

In **Live campaigns**, compare **Corner Zine** ($200, standard progress) with **GridSignal** ($30,000, simulated advisor workspace). The server checks the same screen when a creator requests support or enrolls, and requires active enrollment before saving advisor guidance. Ineligible authors can answer a change request, use a fallback and submit a revision through Submission status.

## Earlier model experiments

On Windows, run `Launch.bat` with Python 3 installed. The local guided form and prepared examples run without macOS PDFKit or Ollama.

### Reproduce the historical benchmark

The historical research and table outputs come from [the team research commit](https://github.com/masayilenqobani/campaign-ledger/commit/2727287893dc405d4717f53369d2ad7aaadb8cd3). The 2017 experiments and SQLite research store are separate from the app's 2026 evaluation and operational workspace. The raw Kaggle archive (`ks-projects-201801.csv`) is required and is not included. Install the R packages data.table, jsonlite, ranger, rpart and nnet.

```sh
Rscript prepare_data.R path/to/ks-projects-201801.csv data
Rscript analysis.R data/campaigns.rds data/history_reproduced.json
Rscript proposal_analysis.R data/campaigns.rds data/benchmark
python sql/build_store.py path/to/ks-projects-201801.csv data/campaigns.sqlite
```

Reference output sits in `results/`. The historical targeting simulation assumes $150 per advised case and a modeled funding lift. The app's illustrative advisor eligibility screen uses $48 in direct advisor time and a separate assumed five-point lift.

The Python pipeline consumes the CSV export of the validated cohort. Export with `Rscript -e 'write.csv(readRDS("campaigns.rds"),"cohort.csv",row.names=FALSE)'`. Install pandas, numpy, scikit-learn and xgboost. Run `python ml/train.py cohort.csv` and `python ml/text_evaluation.py cohort.csv`. XGBoost on macOS needs an OpenMP runtime. The model comparison, calibration bins and separate validation-only title experiment are in ml/. For optional semantic title retrieval install sentence-transformers and run `python ml/related.py cohort.csv "your title"`. First use downloads the free encoder.

The real archive has category, subcategory, launch dates, goal, currency, country, duration, title and outcome. Final pledges and final backer count are excluded from training. Private waitlists, production terms, ad spend, reward details, readiness, full pitch text and hour-48 observations were unavailable as verified pre-launch predictors. These remain creator-reported evidence or scenario inputs. Archived titles may have been edited after launch, so the title experiment is exploratory. The four labeled synthetic fixtures exercise business cases independently of historical training. An unknown numeric creator metric is stored as null. Zero means observed zero. Price, cost, advertising and goals are entered in USD.
