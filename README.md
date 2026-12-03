# Campaign Intelligence · Prototype 1

Double-click **Launch.command** on your Mac. Leave its Terminal window open while you use [the local app](http://127.0.0.1:8765). From Terminal you can also run `python3 server.py` in this folder. It uses a loopback-only Python server. No API key, request credits, or paid service is required for the prepared demo.

## A five-minute demo

1. Choose **Creator**, then **Try example PDF** and **Submit proposal**. From the submission status, **Sign out**, choose **Kickstarter employee**, and enter the passcode printed in the server’s Terminal window.
2. Run the review. Expand a weighted category and **Inspect source evidence** to see its rule, calculation, and proposal inputs.
3. Under **Scenarios**, select a suggested question or enter a numeric alternative. Review the trade-offs and add it to the comparison.
4. Under **Recommendation**, request changes, choose a primary scenario, and choose a distinct fallback or the employee follow-up hold. Publish the decision.
5. Sign out, then choose **Creator**. Accept the creator invitation to open the support workspace. Report an obstacle to activate the fallback. If that also fails, the case returns to employee follow-up. Alternatively submit a revised plan and proof, then rerun the employee review.
6. Use **Activity log** to trace decisions and **Historical data** to reveal real outcomes.

PDFKit reads selectable text on macOS. Scanned PDFs require an OCR pass before upload. The file is read in a temporary location on your Mac. The local server holds the current demo campaign and activity in memory while running. Both roles use that same demo campaign. Employee sessions expire after 30 minutes. Set `CAMPAIGN_EMPLOYEE_CODE` before starting the server to supply a passcode, or use the generated passcode printed in Terminal.

The prepared demo uses field labels and numeric scenario rules. If Ollama is already serving the installed `qwen3.5:4b` model on port 11434, the app can ask it to interpret less structured proposals or employee requests. Quoted evidence and numeric bounds are checked before results are shown. For the prepared example you can leave Ollama off.

## Classroom analytics

The historical dataset came from the earlier project’s validated Kickstarter archive. Prototype 1 retrains the models in `analysis.R` using an 18,000-row seeded training sample. Each candidate uses goal, campaign duration, launch month and category. The app uses early 2016 records to calibrate the SVM and late 2016 records for model selection and displays test results on 27,561 later campaigns. The sample is limited to U.S.-dollar campaigns explicitly labeled successful or failed. Case-level predictions use actual archived campaign features. New proposal estimates use the nearest point on a portable model grid. The weighted review is a separate rubric, with authored weights and scoring rules. It is a readiness summary.

To reproduce, run `Rscript --vanilla analysis.R /path/to/campaigns.rds history.json /path/to/R-library` using the validated RDS from the previous project. The optional library path can provide the existing ranger installation. jsonlite, rpart, and nnet are needed, and ranger adds Random forest. The bundled output includes all five trained models plus the category benchmark.

Relay One, Paper Trail, and Sunday Prints are synthetic. Creator support opens after demo enrollment. Pricing awaits a cost model. Scenario improvements are forecasts conditional on the stated inputs. Measuring the effect of Campaign Intelligence requires a pilot. Demo personas share a browser on one Mac. Activity is exportable JSON.
