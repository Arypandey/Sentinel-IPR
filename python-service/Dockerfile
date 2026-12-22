# Dockerfile — Sentinel IPR Python Code Analysis Service (FastAPI)
# Yeh Dockerfile Python AI service ki image banati hai jo code analysis aur Gemini AI integration karein

FROM python:3.11-slim

WORKDIR /app

# System dependencies install karein (agar koi native module chahiye toh)
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# Requirements pehle copy karein (layer caching ke liye)
COPY requirements.txt ./

# Python dependencies install karein
RUN pip install --no-cache-dir -r requirements.txt

# Source code copy karein
COPY . .

# Port expose karein jisse backend call kar sake
EXPOSE 8000

# Environment variables
ENV PYTHON_SERVICE_PORT=8000
ENV PYTHON_SERVICE_HOST=0.0.0.0
ENV GEMINI_API_KEY=your_gemini_api_key_here
ENV GEMINI_MODEL=gemini-1.5-flash

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/health')" || exit 1

# FastAPI server start karein (uvicorn use karke)
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
