"""Shared text-cleaning helpers for TicketIQ NLP pipelines."""

import re


def clean(text: str) -> str:
    """Normalize ticket text by removing URLs, Jira markup, and long IDs."""
    text = re.sub(r"https?://\S+|\{[^}]*\}", " ", text.lower())
    return re.sub(r"[^a-z0-9_+#.\s]|\d{4,}", " ", text).strip()
