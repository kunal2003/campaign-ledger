# Nqobani Masayile
args <- commandArgs(trailingOnly = TRUE)
stopifnot(length(args) == 2)
raw <- data.table::fread(args[1], encoding = "UTF-8", data.table = FALSE,
                         colClasses = list(character = c("deadline", "launched")))
launched <- as.POSIXct(raw$launched, tz = "UTC")
deadline <- as.Date(raw$deadline)
d <- data.frame(id = raw$ID, name = raw$name, category = raw$category,
                main_category = raw$main_category, currency = raw$currency, goal = raw$goal,
                pledged = raw$pledged, state = raw$state, backers = raw$backers,
                country = raw$country, usd_pledged = raw[["usd pledged"]],
                usd_pledged_real = raw$usd_pledged_real, usd_goal_real = raw$usd_goal_real,
                launched = raw$launched, launch_date = as.Date(launched), deadline = deadline,
                duration = as.numeric(difftime(as.POSIXct(paste(raw$deadline, "00:00:00"), tz = "UTC"),
                                               launched, units = "days")),
                stringsAsFactors = FALSE)
snapshot <- as.Date("2018-01-02")
eligible <- d$currency == "USD" & !is.na(d$usd_pledged) &
  d$launch_date >= as.Date("2009-04-01") & d$deadline < snapshot
d$split <- NA_character_
d$split[eligible & d$deadline < as.Date("2016-01-01")] <- "train"
d$split[eligible & d$launch_date >= as.Date("2016-01-01") & d$deadline < as.Date("2017-01-01")] <- "validation"
d$split[eligible & d$launch_date >= as.Date("2017-01-01")] <- "test"
dir.create(args[2], showWarnings = FALSE, recursive = TRUE)
saveRDS(d, file.path(args[2], "campaigns.rds"))
write.csv(d, file.path(args[2], "cohort.csv"), row.names = FALSE, fileEncoding = "UTF-8")
resolved <- d$state %in% c("successful", "failed")
print(table(split = d$split[resolved], useNA = "no"))
