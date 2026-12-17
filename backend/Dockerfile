# Сборка внутри контейнера: на Mac не нужен ни Gradle, ни JDK.
FROM gradle:9.8.0-jdk25 AS build
WORKDIR /app
COPY settings.gradle build.gradle ./
RUN gradle -q --no-daemon dependencies
COPY src ./src
RUN gradle -q --no-daemon bootJar -x test

FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=build /app/build/libs/war-atlas.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java","-jar","/app/app.jar"]
