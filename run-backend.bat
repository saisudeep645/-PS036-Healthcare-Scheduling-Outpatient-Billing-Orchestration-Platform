@echo off
REM Starts all six services, each in its own window. Order matters: Eureka first.
start "eureka-server" cmd /k "cd backend\eureka-server && mvn spring-boot:run"
timeout /t 25 /nobreak > nul
start "auth-service" cmd /k "cd backend\auth-service && mvn spring-boot:run"
start "doctor-service" cmd /k "cd backend\doctor-service && mvn spring-boot:run"
start "appointment-service" cmd /k "cd backend\appointment-service && mvn spring-boot:run"
start "billing-service" cmd /k "cd backend\billing-service && mvn spring-boot:run"
timeout /t 20 /nobreak > nul
start "api-gateway" cmd /k "cd backend\api-gateway && mvn spring-boot:run"
