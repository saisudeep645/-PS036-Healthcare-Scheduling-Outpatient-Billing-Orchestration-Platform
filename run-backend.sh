#!/usr/bin/env bash
# Starts all six services in the background. Logs go to ./logs
mkdir -p logs
run() { (cd "backend/$1" && mvn -q spring-boot:run > "../../logs/$1.log" 2>&1 &) ; echo "started $1"; }
run eureka-server; sleep 25
run auth-service; run doctor-service; run appointment-service; run billing-service
sleep 20
run api-gateway
echo "Eureka: http://localhost:8761   Gateway: http://localhost:8080   Swagger: http://localhost:8080/swagger-ui.html"
