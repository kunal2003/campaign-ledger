# Nqobani Masayile
args <- commandArgs(trailingOnly = TRUE)
stopifnot(length(args) == 2)
suppressPackageStartupMessages(library(jsonlite))
out <- args[2]
dir.create(out, showWarnings = FALSE, recursive = TRUE)
d <- readRDS(args[1])
save_csv <- function(x, name) write.csv(x, file.path(out, name), row.names = FALSE)
auc <- function(p, y) {
  n1 <- sum(y); n0 <- length(y) - n1
  (sum(rank(p)[y == 1]) - n1 * (n1 + 1) / 2) / (n1 * n0)
}
brier <- function(p, y) mean((p - y)^2)
summary_out <- list()

ended <- d[d$launch_date >= as.Date("2009-04-01") & d$deadline < as.Date("2018-01-02"), ]
outcomes <- as.data.frame(table(state = ended$state), responseName = "campaigns")
outcomes$share <- round(outcomes$campaigns / sum(outcomes$campaigns), 4)
save_csv(outcomes, "outcomes.csv")

r <- ended[ended$state %in% c("successful", "failed"), ]
r$y <- as.integer(r$state == "successful")
r$days <- ceiling(r$duration - 1e-6)
goal_band <- cut(r$usd_goal_real, c(0, 1000, 2500, 5000, 10000, 25000, 50000, 1e5, Inf), right = FALSE,
                 labels = c("Under $1k", "$1k-2.5k", "$2.5k-5k", "$5k-10k", "$10k-25k", "$25k-50k",
                            "$50k-100k", "$100k+"))
day_band <- cut(r$days, c(0, 20, 29, 30, 44, 59, Inf), labels = c("1-20", "21-29", "30", "31-44", "45-59", "60+"))
top_countries <- names(sort(table(r$country), decreasing = TRUE))[1:8]
country <- ifelse(r$country %in% top_countries, r$country, "Other")
seg <- function(dimension, g) {
  g <- droplevels(factor(g))
  n <- tapply(r$y, g, length); f <- tapply(r$y, g, sum); v <- tapply(r$usd_pledged_real * r$y, g, sum)
  data.frame(dimension = dimension, level = names(n), campaigns = as.integer(n), funded = as.integer(f),
             success_rate = round(as.numeric(f / n), 4), funded_usd = round(as.numeric(v)), row.names = NULL)
}
segments <- rbind(seg("Category", r$main_category), seg("Goal (USD)", goal_band),
                  seg("Duration (days)", day_band), seg("Launch year", format(r$launch_date, "%Y")),
                  seg("Launch month", factor(month.abb[as.integer(format(r$launch_date, "%m"))], levels = month.abb)),
                  seg("Country", country))
save_csv(segments, "segments.csv")
summary_out$resolved <- list(campaigns = nrow(r), funded = sum(r$y), success_rate = mean(r$y),
                             all_ended = nrow(ended), canceled = sum(ended$state == "canceled"),
                             suspended = sum(ended$state == "suspended"))

funded <- sort(r$usd_pledged_real[r$y == 1], decreasing = TRUE)
share_curve <- cumsum(funded) / sum(funded)
top_share <- function(q) share_curve[max(1, ceiling(q * length(funded)))]
asc <- rev(funded)
gini <- (length(asc) + 1 - 2 * sum(cumsum(asc)) / sum(asc)) / length(asc)
grid <- seq(0, 1, by = 0.01)
save_csv(data.frame(top_share_of_funded_campaigns = grid,
                    share_of_funded_usd = round(c(0, sapply(grid[-1], top_share)), 4)), "concentration_curve.csv")
cat_n <- tapply(r$y, r$main_category, sum)
cat_usd <- tapply(r$usd_pledged_real * r$y, r$main_category, sum)
save_csv(data.frame(category = names(cat_n), share_of_funded_campaigns = round(as.numeric(cat_n / sum(cat_n)), 4),
                    share_of_funded_usd = round(as.numeric(cat_usd / sum(cat_usd)), 4),
                    median_funded_usd = round(as.numeric(tapply(r$usd_pledged_real[r$y == 1], r$main_category[r$y == 1], median)))),
         "category_dollars.csv")
summary_out$concentration <- list(funded_campaigns = length(funded), funded_usd = sum(funded),
                                  mean_funded_usd = mean(funded), median_funded_usd = median(funded),
                                  top_1pct_share = top_share(0.01), top_10pct_share = top_share(0.10),
                                  top_20pct_share = top_share(0.20), gini = gini,
                                  million_dollar_campaigns = sum(funded >= 1e6),
                                  million_dollar_share = sum(funded[funded >= 1e6]) / sum(funded))

r$dur <- relevel(day_band, ref = "30")
r$cat <- relevel(factor(r$main_category), ref = "Film & Video")
r$ctry <- relevel(factor(country), ref = "US")
r$year <- factor(format(r$launch_date, "%Y"))
association <- glm(y ~ log2(usd_goal_real) + dur + cat + ctry + year, family = binomial(), data = r)
co <- summary(association)$coefficients
ci <- confint.default(association)
odds <- data.frame(term = rownames(co), odds_ratio = round(exp(co[, 1]), 3), low = round(exp(ci[, 1]), 3),
                   high = round(exp(ci[, 2]), 3), p_value = signif(co[, 4], 3), row.names = NULL)
save_csv(odds[odds$term != "(Intercept)", ], "odds_ratios.csv")

m <- d[d$split %in% c("train", "validation", "test") & d$state %in% c("successful", "failed"), ]
m$y <- as.integer(m$state == "successful")
m$loggoal <- log(m$goal)
month <- as.integer(format(m$launch_date, "%m"))
m$season_sin <- sin(2 * pi * month / 12)
m$season_cos <- cos(2 * pi * month / 12)
m$weekday <- factor(format(m$launch_date, "%u"))
m$sub <- paste(m$main_category, m$category, sep = "/")
train <- m[m$split == "train", ]
validation <- m[m$split == "validation", ]
test <- m[m$split == "test", ]

features <- function(fit, rows) {
  med <- tapply(fit$goal, fit$sub, median)
  reference <- med[rows$sub]
  reference[is.na(reference)] <- median(fit$goal)
  rows$relgoal <- log(rows$goal / reference)
  seen <- sort(unique(fit$sub))
  majority <- tapply(fit$sub, fit$main_category, function(s) names(which.max(table(s))))
  sub <- ifelse(rows$sub %in% seen, rows$sub, majority[rows$main_category])
  sub[is.na(sub)] <- names(which.max(table(fit$sub)))
  rows$sub_f <- factor(sub, levels = seen)
  mains <- sort(unique(fit$main_category))
  main <- ifelse(rows$main_category %in% mains, rows$main_category, names(which.max(table(fit$main_category))))
  rows$main_f <- factor(main, levels = mains)
  rows
}
basic <- y ~ loggoal + duration + season_sin + season_cos + main_f
expanded <- y ~ loggoal + duration + season_sin + season_cos + weekday + sub_f
forest_expanded <- y ~ loggoal + relgoal + duration + season_sin + season_cos + weekday + main_f + sub_f
logit <- function(formula, fit, rows) {
  model <- glm(formula, family = binomial(), data = fit)
  suppressWarnings(predict(model, rows, type = "response"))
}
forest <- function(formula, fit, rows) {
  fit$y <- factor(fit$y)
  model <- ranger::ranger(formula, data = fit, probability = TRUE, num.trees = 300, min.node.size = 25,
                          respect.unordered.factors = "order", num.threads = 4, seed = 6214)
  predict(model, rows)$predictions[, "1"]
}
evaluate <- function(fit) {
  rows <- rbind(validation, test)
  f <- features(fit, fit)
  g <- features(fit, rows)
  rates <- tapply(fit$y, fit$main_category, mean)
  list(index = rows$split,
       predictions = list("Category baseline" = unname(rates[rows$main_category]),
                          "Logistic (basic)" = logit(basic, f, g),
                          "Random forest (basic)" = forest(basic, f, g),
                          "Logistic (expanded)" = logit(expanded, f, g),
                          "Random forest (expanded)" = forest(forest_expanded, f, g)))
}

set.seed(6214)
learning <- NULL
for (size in c(1000, 2000, 5000, 18000, 50000, 100000, nrow(train))) {
  fit <- if (size < nrow(train)) train[sample(nrow(train), size), ] else train
  f <- features(fit, fit)
  g <- features(fit, test)
  learning <- rbind(learning, data.frame(training_rows = size,
                                         logistic_auc = round(auc(logit(expanded, f, g), test$y), 4),
                                         forest_auc = round(auc(forest(forest_expanded, f, g), test$y), 4)))
  print(tail(learning, 1))
}
save_csv(learning, "learning_curve.csv")

full <- evaluate(train)
is_val <- full$index == "validation"
is_test <- full$index == "test"
models <- names(full$predictions)
comparison <- do.call(rbind, lapply(models, function(name) {
  p <- full$predictions[[name]]
  data.frame(model = name, validation_brier = round(brier(p[is_val], validation$y), 5),
             validation_auc = round(auc(p[is_val], validation$y), 4),
             test_brier = round(brier(p[is_test], test$y), 5), test_auc = round(auc(p[is_test], test$y), 4))
}))
candidates <- comparison[comparison$model != "Category baseline", ]
winner <- candidates$model[which.min(candidates$validation_brier)]
set.seed(205)
boot <- replicate(300, {
  i <- sample(nrow(test), replace = TRUE)
  sapply(models, function(name) c(auc(full$predictions[[name]][is_test][i], test$y[i]),
                                  brier(full$predictions[[name]][is_test][i], test$y[i])))
}, simplify = "array")
comparison$auc_low <- round(apply(boot[1, , ], 1, quantile, 0.025), 4)
comparison$auc_high <- round(apply(boot[1, , ], 1, quantile, 0.975), 4)
comparison$brier_low <- round(apply(boot[2, , ], 1, quantile, 0.025), 5)
comparison$brier_high <- round(apply(boot[2, , ], 1, quantile, 0.975), 5)
lift_vs_baseline <- boot[1, winner, ] - boot[1, "Category baseline", ]
save_csv(comparison, "model_comparison.csv")
print(comparison)

p <- full$predictions[[winner]][is_test]
decile <- cut(rank(p, ties.method = "first"), 10, labels = FALSE)
save_csv(data.frame(decile = 1:10, mean_predicted = round(as.numeric(tapply(p, decile, mean)), 4),
                    observed_rate = round(as.numeric(tapply(test$y, decile, mean)), 4),
                    campaigns = as.integer(table(decile))), "calibration_winner.csv")
groups <- split(seq_len(nrow(test)), test$main_category)
subgroups <- do.call(rbind, lapply(names(groups), function(name) {
  i <- groups[[name]]
  data.frame(category = name, campaigns = length(i), observed_rate = round(mean(test$y[i]), 4),
             mean_predicted = round(mean(p[i]), 4), bias_points = round(100 * (mean(p[i]) - mean(test$y[i])), 1),
             auc = round(auc(p[i], test$y[i]), 4), brier = round(brier(p[i], test$y[i]), 4))
}))
save_csv(subgroups[order(subgroups$bias_points), ], "subgroup_errors.csv")

won_rows <- train[train$y == 1, ]
won <- features(won_rows, won_rows)
val_won <- validation[validation$y == 1, ]
val_f <- features(won_rows, val_won)
test_f <- features(won_rows, test)
value_formula <- usd_pledged_real ~ loggoal + duration + season_sin + season_cos + sub_f
log_fit <- lm(update(value_formula, log(.) ~ .), data = won)
smear <- mean(exp(residuals(log_fit)))
smear_by <- tapply(exp(residuals(log_fit)), won$main_category, mean)
category_smear <- function(rows) {
  s <- smear_by[rows$main_category]
  s[is.na(s)] <- smear
  s
}
glm_fit <- glm(value_formula, family = quasipoisson(link = "log"), data = won, control = glm.control(maxit = 100))
value_methods <- list(
  "Log-linear, one smearing factor" = function(f, rows) exp(predict(log_fit, f)) * smear,
  "Log-linear, smearing by category" = function(f, rows) exp(predict(log_fit, f)) * category_smear(rows),
  "Log-link GLM (quasi-Poisson)" = function(f, rows) predict(glm_fit, f, type = "response"))
value_check <- do.call(rbind, lapply(names(value_methods), function(name) {
  pred <- value_methods[[name]](val_f, val_won)
  ratio <- tapply(pred, val_won$main_category, sum) / tapply(val_won$usd_pledged_real, val_won$main_category, sum)
  data.frame(method = name,
             validation_total_error_pct = round(100 * (sum(pred) / sum(val_won$usd_pledged_real) - 1), 1),
             validation_category_mae_pct = round(100 * mean(abs(ratio - 1)), 1))
}))
value_method <- value_check$method[which.min(value_check$validation_category_mae_pct)]
save_csv(value_check, "value_model_selection.csv")
print(value_check)
if_funded <- value_methods[[value_method]](test_f, test)
saveRDS(data.frame(id = test$id, probability = p, if_funded = if_funded), file.path(dirname(args[1]), "test_predictions.rds"))
expected <- p * if_funded
actual <- test$usd_pledged_real * test$y
hist_rate <- tapply(train$usd_pledged_real * train$y, train$main_category, mean)
recent_rate <- tapply(validation$usd_pledged_real * validation$y, validation$main_category, mean)
by_cat <- split(seq_len(nrow(test)), test$main_category)
forecast <- do.call(rbind, lapply(names(by_cat), function(name) {
  i <- by_cat[[name]]
  data.frame(category = name, campaigns = length(i), actual_funded_usd = round(sum(actual[i])),
             model_forecast_usd = round(sum(expected[i])),
             historical_benchmark_usd = round(length(i) * hist_rate[[name]]),
             recent_benchmark_usd = round(length(i) * recent_rate[[name]]))
}))
forecast$model_error_pct <- round(100 * (forecast$model_forecast_usd / forecast$actual_funded_usd - 1), 1)
forecast$historical_error_pct <- round(100 * (forecast$historical_benchmark_usd / forecast$actual_funded_usd - 1), 1)
forecast$recent_error_pct <- round(100 * (forecast$recent_benchmark_usd / forecast$actual_funded_usd - 1), 1)
save_csv(forecast[order(-forecast$actual_funded_usd), ], "funded_volume_forecast.csv")
big <- test$usd_pledged_real >= 1e6 & test$y == 1
top10 <- sort(actual, decreasing = TRUE)[1:10]
summary_out$volume <- list(actual_usd = sum(actual), model_usd = sum(expected),
                           historical_usd = sum(forecast$historical_benchmark_usd),
                           recent_usd = sum(forecast$recent_benchmark_usd),
                           model_mae_by_category_pct = mean(abs(forecast$model_error_pct)),
                           historical_mae_by_category_pct = mean(abs(forecast$historical_error_pct)),
                           recent_mae_by_category_pct = mean(abs(forecast$recent_error_pct)),
                           million_dollar_campaigns = sum(big), million_dollar_usd = sum(actual[big]),
                           top10_share = sum(top10) / sum(actual),
                           actual_usd_without_million = sum(actual[!big]), model_usd_without_million = sum(expected[!big]),
                           median_if_funded_predicted = median(if_funded),
                           median_if_funded_actual = median(test$usd_pledged_real[test$y == 1]),
                           value_model = value_method)

fee <- 0.05; collection <- 0.95; lift <- 0.2; cost <- 150
uplift <- plogis(qlogis(p) + lift) - p
net <- uplift * if_funded * fee * collection - cost
ranked <- order(net, decreasing = TRUE)
by_probability <- order(p, decreasing = TRUE)
k <- unique(round(seq(1, nrow(test), length.out = 250)))
save_csv(data.frame(campaigns_supported = k, share_supported = round(k / nrow(test), 4),
                    expected_value_ranked = round(cumsum(net[ranked])[k]),
                    highest_probability_first = round(cumsum(net[by_probability])[k]),
                    random_order = round(mean(net) * k)), "targeting_curve.csv")
best_k <- which.max(cumsum(net[ranked]))
chosen <- ranked[seq_len(best_k)]
summary_out$targeting <- list(fee = fee, collection_rate = collection, log_odds_lift = lift, cost_per_campaign = cost,
                              campaigns = nrow(test), best_k = best_k, best_share = best_k / nrow(test),
                              best_net_usd = sum(net[chosen]), support_all_net_usd = sum(net),
                              same_k_highest_probability_net_usd = sum(net[by_probability[seq_len(best_k)]]),
                              chosen_mean_probability = mean(p[chosen]), chosen_median_if_funded = median(if_funded[chosen]),
                              chosen_mean_uplift_points = 100 * mean(uplift[chosen]),
                              all_median_if_funded = median(if_funded))
pledge_levels <- quantile(if_funded, c(0.25, 0.5, 0.75, 0.9))
costs <- c(50, 100, 150, 250, 500)
breakeven <- expand.grid(cost_usd = costs, pledge_quantile = names(pledge_levels))
breakeven$expected_pledges_if_funded <- round(pledge_levels[breakeven$pledge_quantile])
breakeven$breakeven_uplift_points <- round(100 * breakeven$cost_usd / (fee * collection * breakeven$expected_pledges_if_funded), 1)
save_csv(breakeven, "breakeven_uplift.csv")
base <- mean(p[chosen])
pilot <- do.call(rbind, lapply(c(0.02, 0.03, 0.05, 0.08), function(delta) {
  n <- power.prop.test(p1 = base, p2 = min(0.99, base + delta), power = 0.8, sig.level = 0.05)$n
  data.frame(baseline_rate = round(base, 3), detectable_uplift_points = 100 * delta, campaigns_per_arm = ceiling(n))
}))
save_csv(pilot, "pilot_sample_size.csv")

summary_out$models <- list(winner = winner, train_rows = nrow(train), validation_rows = nrow(validation),
                           test_rows = nrow(test), test_rate = mean(test$y),
                           winner_auc_gain_vs_baseline = mean(lift_vs_baseline),
                           winner_auc_gain_low = unname(quantile(lift_vs_baseline, 0.025)),
                           winner_auc_gain_high = unname(quantile(lift_vs_baseline, 0.975)))
write_json(summary_out, file.path(out, "summary.json"), auto_unbox = TRUE, digits = 6, pretty = TRUE)
cat("Winner:", winner, "\n")
