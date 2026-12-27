"""Machine learning pipeline for TicketIQ category & priority prediction."""

import json
import os
import re
import joblib
from sklearn.base import BaseEstimator, TransformerMixin
from sklearn.calibration import CalibratedClassifierCV
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import f1_score
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.pipeline import make_pipeline, make_union
from sklearn.svm import LinearSVC

from common import clean
from data import VOCAB, rows


class Embed(TransformerMixin, BaseEstimator):
    """Scikit-learn transformer that encodes text using SentenceTransformers."""

    _model = None

    def fit(self, X, y=None):
        return self

    def transform(self, X):
        from sentence_transformers import SentenceTransformer

        if Embed._model is None:
            Embed._model = SentenceTransformer("all-MiniLM-L6-v2")
        return Embed._model.encode(list(X), normalize_embeddings=True)


# Severity and impact rules, evaluated from highest to lowest urgency.
RULES = [
    (
        "Critical",
        r"ransomware|breach|compromised|exposed|data loss|production (is )?down|"
        r"outage|all (users|customers)|entire (company|office)",
    ),
    (
        "High",
        r"crash|cannot|can't|unable|fail|down\b|urgent|blocked|phishing|"
        r"malware|unreachable|out of memory|full\b",
    ),
    (
        "Low",
        r"how (do|to)|request|would like|need .*(install|access)|minor|cosmetic|question",
    ),
]


def priority(text: str) -> str:
    """Assign ticket priority using keyword/impact rules."""
    lowered = text.lower()
    return next((level for level, pattern in RULES if re.search(pattern, lowered)), "Medium")


def train(extra=()) -> dict:
    """Train candidate classifiers with grouped CV and save the best model.

    Args:
        extra: Iterable of (text, category) tuples from admin corrections.

    Returns:
        Dictionary containing the winning model name and macro-F1 scores.
    """
    data = rows() + [(text, cat, f"fb:{text}") for text, cat in extra]

    # Only train on categories that have at least 10 examples.
    counts = {cat: sum(1 for _, c, _ in data if c == cat) for _, cat, _ in data}
    data = [row for row in data if counts[row[1]] >= 10]

    X, y, groups = map(list, zip(*data))
    vx, vy = list(VOCAB.values()), list(VOCAB.keys())  # Extra domain vocabulary (train-only)

    def make_tfidf():
        return make_union(
            TfidfVectorizer(preprocessor=clean, ngram_range=(1, 2), sublinear_tf=True),
            TfidfVectorizer(preprocessor=clean, analyzer="char_wb", ngram_range=(3, 5)),
        )

    def make_lr():
        return LogisticRegression(C=10, max_iter=3000)

    models = {
        "tfidf_logreg": make_pipeline(make_tfidf(), make_lr()),
        "tfidf_svm": make_pipeline(make_tfidf(), CalibratedClassifierCV(LinearSVC())),
    }

    try:
        import sentence_transformers  # noqa: F401 - optional dependency

        models["minilm_logreg"] = make_pipeline(Embed(), make_lr())
    except ImportError:
        pass

    # Group by template root so paraphrased frames never leak between train & test folds.
    cv = StratifiedGroupKFold(n_splits=4, shuffle=True, random_state=42)
    scores = {}
    for name, pipeline in models.items():
        oof_preds = list(y)
        for train_idx, test_idx in cv.split(X, y, groups):
            pipeline.fit([X[i] for i in train_idx] + vx, [y[i] for i in train_idx] + vy)
            for idx, pred in zip(test_idx, pipeline.predict([X[i] for i in test_idx])):
                oof_preds[idx] = pred
        scores[name] = round(float(f1_score(y, oof_preds, average="macro")), 3)

    best_name = max(scores, key=scores.get)
    os.makedirs("models", exist_ok=True)
    joblib.dump(models[best_name].fit(X + vx, y + vy), "models/category.joblib")

    metrics = {"best": best_name, "cv_f1_macro": scores}
    with open("models/metrics.json", "w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2)

    print(f"Best model: {best_name} | CV Macro-F1: {scores}")
    return metrics
