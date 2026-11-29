FROM node:22-alpine AS frontend-build

WORKDIR /frontend
COPY package.json package-lock.json ./
RUN npm ci

COPY index.html vite.config.js postcss.config.js tailwind.config.js ./
COPY src/ ./src/

ARG VITE_API_URL=/api
ENV VITE_API_URL=${VITE_API_URL}
RUN npm run build

FROM nginx:alpine AS frontend

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=frontend-build /frontend/dist/ /usr/share/nginx/html/
EXPOSE 80

FROM ubuntu:22.04 AS hadoop-base

ARG HADOOP_VERSION=3.3.6

ENV DEBIAN_FRONTEND=noninteractive \
    HADOOP_HOME=/usr/local/hadoop \
    HADOOP_CONF_DIR=/usr/local/hadoop/etc/hadoop \
    JAVA_HOME=/usr/lib/jvm/java-11-openjdk-amd64 \
    HADOOP_LOG_DIR=/tmp/hadoop/logs \
    HADOOP_PID_DIR=/tmp/hadoop/pids \
    HADOOP_TMP_DIR=/tmp/hadoop/tmp \
    PATH=/usr/local/hadoop/bin:/usr/local/hadoop/sbin:/usr/lib/jvm/java-11-openjdk-amd64/bin:$PATH

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        ca-certificates \
        curl \
        openjdk-11-jre-headless \
        procps \
        python3 \
        python3-pip \
        tar \
    && mkdir -p "$HADOOP_HOME" \
    && curl --retry 5 --retry-connrefused -fsSL \
        "https://archive.apache.org/dist/hadoop/common/hadoop-${HADOOP_VERSION}/hadoop-${HADOOP_VERSION}.tar.gz" \
        | tar -xz --strip-components=1 -C "$HADOOP_HOME" \
    && rm -rf /var/lib/apt/lists/* \
    && hadoop version | grep -q "Hadoop ${HADOOP_VERSION}"

COPY docker/hadoop/conf/ "$HADOOP_HOME/etc/hadoop/"
COPY docker/hadoop/entrypoint.sh /usr/local/bin/hadoop-entrypoint

RUN groupadd --gid 1000 hadoop \
    && useradd --uid 1000 --gid hadoop --create-home --shell /bin/bash hadoop \
    && mkdir -p \
        /hadoop/dfs/name \
        /hadoop/dfs/data \
        /hadoop/dfs/namesecondary \
        /hadoop/yarn/local \
        /hadoop/yarn/logs \
        /tmp/hadoop/logs \
        /tmp/hadoop/pids \
        /tmp/hadoop/tmp \
        /app/uploads \
        /app/logs \
        /app/results \
        /app/data \
    && chmod 0755 /usr/local/bin/hadoop-entrypoint \
    && chown -R hadoop:hadoop \
        /hadoop \
        /tmp/hadoop \
        /home/hadoop \
        /app

FROM hadoop-base AS hadoop

USER hadoop
ENTRYPOINT ["/usr/local/bin/hadoop-entrypoint"]
CMD ["namenode"]

FROM hadoop-base AS api

COPY backend/requirements.txt /tmp/requirements.txt
RUN python3 -m pip install --no-cache-dir -r /tmp/requirements.txt \
    && rm /tmp/requirements.txt

COPY --chown=hadoop:hadoop backend/app/ /app/app/
COPY --chown=hadoop:hadoop docker/mapreduce/mapper.py /opt/wordcount/mapper.py
COPY --chown=hadoop:hadoop docker/mapreduce/reducer.py /opt/wordcount/reducer.py

ENV PYTHONPATH=/app \
    PYTHONUNBUFFERED=1

WORKDIR /app
USER hadoop
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
