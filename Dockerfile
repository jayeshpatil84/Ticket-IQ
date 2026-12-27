FROM python:3.12-slim
WORKDIR /app
COPY requirements*.txt ./
RUN pip install --no-cache-dir -r requirements.txt -r requirements-st.txt
COPY api.py ml.py data.py common.py train.py ./
RUN python train.py
CMD ["uvicorn", "api:app", "--host", "0.0.0.0", "--port", "8000"]
