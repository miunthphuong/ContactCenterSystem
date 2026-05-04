# Dockerfile for Spring Boot backend

FROM eclipse-temurin:17-jdk as builder
WORKDIR /app
# Cài đặt Maven
RUN apt-get update && apt-get install -y maven && rm -rf /var/lib/apt/lists/*
COPY . .
RUN mvn clean package -DskipTests

FROM eclipse-temurin:17-jdk
WORKDIR /app
COPY --from=builder /app/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["sh", "-c", "echo SPRING_PROFILES_ACTIVE=$SPRING_PROFILES_ACTIVE; java -jar /app/app.jar --spring.profiles.active=${SPRING_PROFILES_ACTIVE:-docker}"]
