# Projeto multimódulo Java Mail (Panorama)
# Build separado para cada container (executar a partir de java-mail/):
#   docker build --target java-mail-core -t panorama-javamail .
#   docker build --target cron-job -t panorama-cronjob .

# Etapa 1: Build multimódulo (Maven com OpenJDK 21)
FROM maven:3.9-eclipse-temurin-21 AS builder
WORKDIR /app

# Copia os POMs do projeto pai e de cada módulo
COPY pom.xml .
COPY java-mail-core/pom.xml ./java-mail-core/
COPY cron-job-module/pom.xml ./cron-job-module/

# Copia o código-fonte de cada módulo
COPY java-mail-core/src ./java-mail-core/src
COPY cron-job-module/src ./cron-job-module/src

# Compila e empacota todos os módulos, gerando os fat JARs em /app/jar
RUN mkdir -p /app/jar && mvn clean package -DskipTests -B

# Etapa 2a: Runtime do módulo cron-job-module (container UP com cron interno)
FROM eclipse-temurin:21-jre AS cron-job
WORKDIR /app

RUN apt-get update \
    && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends cron tzdata \
    && rm -rf /var/lib/apt/lists/*

COPY --from=builder /app/jar/servico-cronjob.jar app.jar
COPY cron-entrypoint.sh /app/entrypoint.sh
COPY run-cronjob.sh /app/run-cronjob.sh

RUN sed -i 's/\r$//' /app/entrypoint.sh /app/run-cronjob.sh \
    && chmod +x /app/entrypoint.sh /app/run-cronjob.sh

ENTRYPOINT ["/app/entrypoint.sh"]

# Etapa 2b: Runtime do módulo java-mail-core (target padrão)
FROM eclipse-temurin:21-jre AS java-mail-core
WORKDIR /app

COPY --from=builder /app/jar/servico-javamail.jar app.jar

ENTRYPOINT ["java", "-jar", "app.jar"]
