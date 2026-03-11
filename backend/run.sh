#!/bin/bash
cd "$(dirname "$0")"
python3 -m venv venv 2>/dev/null || true
venv/bin/python -m ensurepip --upgrade 2>/dev/null || true
venv/bin/python -m pip install -q -r requirements.txt
exec venv/bin/python -m uvicorn main:app --host 0.0.0.0 --port 8000
