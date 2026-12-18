# One container for the app: the built front end and the Python API.
# Data lives in /data (demomap/, demosop/, demologo/ and the change log in /data/.changes).
# Mount a folder there. If it is empty, the demo folders from the repo are copied in on first start.
#   docker build -t campus-map .
#   docker run -p 8000:8000 -v /srv/campus-map:/data -e CAMPUS_OWNER=your-name campus-map
# The app runs as user and group 1001, so a mounted folder must be writable by 1001
# (sudo chown -R 1001:1001 /srv/campus-map).
FROM node:22-slim AS web
WORKDIR /src/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
COPY demomap/ /src/demomap/
COPY demosop/ /src/demosop/
COPY demologo/ /src/demologo/
RUN npx vite build

FROM python:3.12-slim
WORKDIR /app
COPY backend/requirements.txt backend/
RUN pip install --no-cache-dir -r backend/requirements.txt
COPY backend/ backend/
COPY --from=web /src/frontend/dist frontend/dist
COPY demomap/ /seed/demomap/
COPY demosop/ /seed/demosop/
COPY demologo/ /seed/demologo/
ENV CAMPUS_DATA_DIR=/data CAMPUS_STATIC_DIR=/app/frontend/dist PYTHONDONTWRITEBYTECODE=1
RUN groupadd --gid 1001 app && useradd --uid 1001 --gid 1001 --no-create-home --shell /usr/sbin/nologin app \
 && mkdir -p /data && chown 1001:1001 /data
VOLUME /data
USER 1001:1001
EXPOSE 8000
WORKDIR /app/backend
CMD ["sh", "-c", "for d in demomap demosop demologo; do [ -e /data/$d/index.json ] || cp -r /seed/$d /data/; done; exec uvicorn main:app --host 0.0.0.0 --port 8000"]
