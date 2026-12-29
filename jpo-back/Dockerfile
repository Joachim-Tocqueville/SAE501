# Image du back pour l'hébergement (Render...). Inutile en local : voir le README.

# 1. Compilation du .jar (les tests se lancent avant, avec "mvnw test")
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -B -q dependency:go-offline
COPY src src
RUN mvn -B -q package -DskipTests

# 2. Image finale : seulement Java et le .jar
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
RUN useradd --system jpo
USER jpo
# Heure de Paris : sans elle, les horaires des ateliers (présence par QR code) seraient décalés.
# Le reste limite la mémoire et accélère le démarrage sur les petits serveurs gratuits.
ENV JAVA_TOOL_OPTIONS="-Duser.timezone=Europe/Paris -XX:MaxRAMPercentage=60 -XX:+UseSerialGC -XX:TieredStopAtLevel=1"
EXPOSE 8080
CMD ["java", "-jar", "app.jar"]
