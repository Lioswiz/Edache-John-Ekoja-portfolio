"""Vercel entrypoint for the portfolio FastAPI app.

Vercel's Python runtime imports `app` from this file. The real app lives in
backend/main.py; the repo root is put on sys.path so that import works
whether or not the serverless bundle mirrors the repository layout.
"""

import os
import sys

_HERE = os.path.dirname(os.path.abspath(__file__))
for _root in (os.path.dirname(_HERE), _HERE):
    if os.path.isdir(os.path.join(_root, "backend")) and _root not in sys.path:
        sys.path.insert(0, _root)

from backend.main import app  # noqa: E402
