# Enolyze

A tool for exploring how a wine's measured chemistry relates to its expected quality
score. It is a model-sensitivity explorer: it shows _associations inside a dataset_,
never causes, and never a recommendation.

## Language

**Template**
The representative real wine row loaded into the sliders when a wine type is chosen.
It is a starting point for exploration, not an average and not an ideal.
_Avoid_: baseline, preset, sample wine

**Baseline score**
The model's estimate for the template, unchanged. The reference point every delta is
measured against.
_Avoid_: baseline, original score, starting quality

**Reference model**
The mean predictor and the ridge regression used only to make "better than nothing"
checkable during experiments. It never ships in the app.
_Avoid_: baseline model, benchmark

**Variant**
The identity of the deployed model — for example "pooled with a red flag" versus "two
separate models". Displayed in the UI and written into artifacts.
_Avoid_: model type, version (a version is a build of a variant)

**Level**
The experiment arm (0, 1, 2) that produced a variant. Levels exist only in experiment
records; the app never knows about them.
_Avoid_: variant, tier

**Delta**
The change in expected score between the template and the current slider values.
_Avoid_: difference, improvement

**Value delta**
The change in a single slider's _input value_ — chemical units, not score points. It
frequently has the opposite sign to that slider's contribution.
_Avoid_: delta, change

**Contribution**
The part of the score delta attributable to one changed slider, computed by scoring a
counterfactual in which only that slider moved.
_Avoid_: effect, impact, weight

**Interaction residual**
The part of the delta that one-at-a-time contributions cannot explain. Always shown,
even when zero.
_Avoid_: error, leftover

**Modeled feature**
A parameter that enters scoring and can therefore produce a contribution.
_Avoid_: active feature, input

**Readonly feature**
A parameter displayed to the user but excluded from scoring, because the model does not
use it. It can never produce a contribution.
_Avoid_: disabled feature, non-model feature

**Extreme tail**
A value outside the 5th–95th percentile of the training data for that wine type. Unusual,
but observed.
_Avoid_: outlier

**Out-of-train range**
A value outside the minimum–maximum ever observed in training. The model is extrapolating.
_Avoid_: invalid value

**Typical model error**
The global residual standard deviation turned into a ± band around a prediction. It
describes the model, not the wine, and is not a confidence interval.
_Avoid_: uncertainty, error bars, confidence

**Realism warning**
An advisory note that the entered combination is chemically implausible or outside the
data. It never blocks a request and never disables a slider.
_Avoid_: validation error, blocker
