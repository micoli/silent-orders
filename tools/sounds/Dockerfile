# Makes the sounds committed in public/sounds: `npm run sounds`. Neither the game nor its build needs it.
FROM python:3.12-slim-bookworm

RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg curl libarchive-tools && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir --extra-index-url https://download.pytorch.org/whl/cpu -r requirements.txt

ARG KOKORO=https://huggingface.co/hexgrad/Kokoro-82M/resolve/f3ff3571791e39611d31c381e3a41a3af07b4987
COPY models.sha256 /models/kokoro/
RUN cd /models/kokoro \
  && awk '{ print $2 }' models.sha256 | while read -r file; do curl -fsSL --create-dirs -o "$file" "$KOKORO/$file" || exit 1; done \
  && sha256sum -c models.sha256

COPY fetch.sh recordings.sha256 ./
RUN sh fetch.sh recordings.sha256 /recordings

ENV HF_HUB_OFFLINE=1 PYTHONDONTWRITEBYTECODE=1
COPY *.py ./
ENTRYPOINT ["python", "generate.py"]
