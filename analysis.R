args <- commandArgs(trailingOnly=TRUE)
stopifnot(length(args) %in% 2:3)
if (length(args)==3) .libPaths(c(args[3], .libPaths()))
library(jsonlite)
d <- readRDS(args[1])
d <- d[d$split %in% c("train","validation","test") & d$state %in% c("successful","failed"),]
d$y <- as.integer(d$state=="successful")
d$loggoal <- log(d$goal)
d$month <- as.integer(format(d$launch_date,"%m"))
d$season_sin <- sin(2*pi*d$month/12)
d$season_cos <- cos(2*pi*d$month/12)
d$main_category <- factor(d$main_category)
train <- d[d$split=="train",]
validation <- d[d$split=="validation",]
test <- d[d$split=="test",]
stopifnot(max(as.Date(train$deadline)) < min(validation$launch_date),
          max(as.Date(validation$deadline)) < min(test$launch_date))
set.seed(6214)
fit <- train[sample(nrow(train), min(18000,nrow(train))),]
formula <- y ~ loggoal + duration + season_sin + season_cos + main_category
matrix_formula <- delete.response(terms(formula))
x <- model.matrix(matrix_formula,fit)[,-1]
avg <- colMeans(x)
scale_by <- apply(x,2,sd)
scale_by[scale_by==0] <- 1
transform <- function(data) scale(model.matrix(matrix_formula,data)[,-1],avg,scale_by)
x <- transform(fit)
cal <- validation[validation$launch_date < as.Date("2016-07-01"),]
validation <- validation[validation$launch_date >= as.Date("2016-07-01"),]
v <- transform(validation)
t <- transform(test)
logit <- glm(formula, fit, family=binomial())
tree <- rpart::rpart(update(formula,factor(y) ~ .),fit,method="class")
nn <- nnet::nnet(x,fit$y,size=5,entropy=TRUE,trace=FALSE,maxit=160,decay=.01)
# Optimize a linear soft-margin SVM using squared hinge loss.
design <- cbind(1,x)
label <- 2*fit$y-1
loss <- function(w) {
  error <- pmax(0,1-label*drop(design%*%w))
  mean(error^2)+.01*sum(w[-1]^2)
}
gradient <- function(w) {
  error <- pmax(0,1-label*drop(design%*%w))
  -2*drop(crossprod(design,label*error))/nrow(design)+.02*c(0,w[-1])
}
svm <- optim(rep(0,ncol(design)),loss,gradient,method="BFGS")$par
cal_data <- data.frame(y=cal$y,score=drop(cbind(1,transform(cal))%*%svm))
svm_calibration <- glm(y~score,cal_data,family=binomial())
at <- function(rows, matrix) {
  rates <- tapply(fit$y,fit$main_category,mean)
  result <- list(
    "Category baseline"=unname(rates[as.character(rows$main_category)]),
    "Logistic regression"=predict(logit,rows,type="response"),
    "Decision tree"=predict(tree,rows,type="prob")[,2],
    "Linear SVM (calibrated)"=predict(svm_calibration,data.frame(score=drop(cbind(1,matrix)%*%svm)),type="response"),
    "Neural network"=drop(predict(nn,matrix,type="raw"))
  )
  if (exists("forest")) result[["Random forest"]] <- predict(forest,rows)$predictions[,2]
  result
}
if (requireNamespace("ranger",quietly=TRUE)) {
  forest <- ranger::ranger(update(formula,factor(y) ~ .),fit,probability=TRUE,num.trees=120,num.threads=2,seed=6214)
}
score <- function(p,y) {
  n <- sum(y); m <- length(y)-n
  list(auc=(sum(rank(p)[y==1])-n*(n+1)/2)/(n*m),
       brier=mean((p-y)^2), tp=sum(p>=.5 & y==1),fp=sum(p>=.5 & y==0),
       fn=sum(p<.5 & y==1),tn=sum(p<.5 & y==0))
}
validation_predictions <- at(validation,v)
holdout <- at(test,t)
candidates <- setdiff(names(validation_predictions),"Category baseline")
winner <- candidates[which.min(sapply(validation_predictions[candidates], function(p) mean((p-validation$y)^2)))]
metrics <- lapply(names(holdout),function(name) c(list(name=name,validationBrier=mean((validation_predictions[[name]]-validation$y)^2)),score(holdout[[name]],test$y)))
pred <- holdout[[winner]]
set.seed(205)
valid <- which(test$main_category %in% c("Technology","Games","Design","Art"))
cases <- unique(c(sample(valid,14),which(pred>.65 & test$y==0)[1],which(pred<.35 & test$y==1)[1]))
cases <- cases[!is.na(cases)]
case_data <- data.frame(title=test$name[cases], id=as.character(test$id[cases]), category=as.character(test$main_category[cases]),
  goal=test$goal[cases],duration=round(test$duration[cases]),launch=as.character(test$launch_date[cases]),
  funded=as.logical(test$y[cases]),probability=as.numeric(pred[cases]))
# Portable probabilities on a precomputed grid. Inputs between grid points use the nearest cell.
grid <- expand.grid(goal=c(500,1000,2500,5000,10000,15000,20000,30000,50000,75000,100000,200000),
 duration=c(15,30,45,60),month=1:12,main_category=levels(train$main_category))
grid$main_category <- factor(grid$main_category,levels=levels(train$main_category))
grid$loggoal <- log(grid$goal)
grid$season_sin <- sin(2*pi*grid$month/12)
grid$season_cos <- cos(2*pi*grid$month/12)
grid$p <- round(at(grid,transform(grid))[[winner]],5)
calibration <- aggregate(cbind(predicted=pred,actual=test$y),list(band=cut(pred,seq(0,1,.1),include.lowest=TRUE)),mean)
calibration$n <- as.integer(table(cut(pred,seq(0,1,.1),include.lowest=TRUE))[as.character(calibration$band)])
write_json(list(winner=winner,metrics=metrics,cases=case_data,grid=grid[,c("goal","duration","month","main_category","p")],
 counts=list(train=nrow(fit),calibration=nrow(cal),validation=nrow(validation),test=nrow(test),testRate=mean(test$y)),
 calibration=calibration),args[2],auto_unbox=TRUE,digits=6)
