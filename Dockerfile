# Single container: the React frontend is built and served as static files by the Spring Boot API.
FROM node:20-alpine AS web
WORKDIR /web
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM maven:3.9-eclipse-temurin-21 AS api
WORKDIR /api
COPY backend/pom.xml ./
RUN mvn -q -B dependency:go-offline
COPY backend/src ./src
COPY --from=web /web/dist ./src/main/resources/static
RUN mvn -q -B package -DskipTests

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY --from=api /api/target/tekser.jar app.jar
RUN addgroup -S tekser && adduser -S tekser -G tekser && chown tekser /app
USER tekser
ENV PORT=4000
EXPOSE 4000
ENTRYPOINT ["java", "-jar", "app.jar"]
