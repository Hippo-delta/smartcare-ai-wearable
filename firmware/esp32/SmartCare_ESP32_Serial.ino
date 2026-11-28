/*
  SmartCare AI — ESP32 sensor streaming firmware

  Hardware:
    ESP32 Dev Module
    MAX30102: VIN -> 3V3, GND -> GND, SDA -> GPIO21, SCL -> GPIO22
    MPU6050:  VCC -> 3V3 (check breakout rating), GND -> GND,
              SDA -> GPIO21, SCL -> GPIO22

  Serial output: one JSON object per line, 115200 baud.
  Python handles signal processing / experimental anomaly detection.
  This sketch sends raw sensor samples; it does NOT diagnose disease.

  Required Arduino libraries:
    - SparkFun MAX3010x Pulse and Proximity Sensor Library
    - Adafruit MPU6050
    - Adafruit Unified Sensor
    - Adafruit BusIO (dependency)
*/

#include <Wire.h>
#include <Adafruit_MPU6050.h>
#include <Adafruit_Sensor.h>
#include "MAX30105.h"

#define SDA_PIN 21
#define SCL_PIN 22
#define SERIAL_BAUD 115200

Adafruit_MPU6050 mpu;
MAX30105 maxSensor;

bool mpuReady = false;
bool maxReady = false;

uint32_t lastIR = 0;
uint32_t lastRed = 0;
uint32_t lastStatusMs = 0;
uint32_t sampleSequence = 0;

void printNullableFloat(bool valid, float value, int decimals = 4) {
  if (valid) Serial.print(value, decimals);
  else Serial.print("null");
}

void emitStatus() {
  Serial.print("{\"type\":\"status\",\"device_id\":\"SMARTCARE-ESP32-01\",\"uptime_ms\":");
  Serial.print(millis());
  Serial.print(",\"max30102_ok\":");
  Serial.print(maxReady ? "true" : "false");
  Serial.print(",\"mpu6050_ok\":");
  Serial.print(mpuReady ? "true" : "false");
  Serial.println("}");
}

void emitSample() {
  sensors_event_t accel, gyro, temperature;
  bool motionValid = false;

  if (mpuReady) {
    mpu.getEvent(&accel, &gyro, &temperature);
    motionValid = true;
  }

  Serial.print("{\"type\":\"sample\",\"device_id\":\"SMARTCARE-ESP32-01\",\"sequence\":");
  Serial.print(sampleSequence++);
  Serial.print(",\"uptime_ms\":");
  Serial.print(millis());
  Serial.print(",\"max30102_ok\":");
  Serial.print(maxReady ? "true" : "false");
  Serial.print(",\"mpu6050_ok\":");
  Serial.print(mpuReady ? "true" : "false");

  Serial.print(",\"red\":");
  if (maxReady) Serial.print(lastRed); else Serial.print("null");
  Serial.print(",\"ir\":");
  if (maxReady) Serial.print(lastIR); else Serial.print("null");

  Serial.print(",\"accel_x_mps2\":");
  printNullableFloat(motionValid, motionValid ? accel.acceleration.x : 0.0f);
  Serial.print(",\"accel_y_mps2\":");
  printNullableFloat(motionValid, motionValid ? accel.acceleration.y : 0.0f);
  Serial.print(",\"accel_z_mps2\":");
  printNullableFloat(motionValid, motionValid ? accel.acceleration.z : 0.0f);

  Serial.print(",\"gyro_x_rads\":");
  printNullableFloat(motionValid, motionValid ? gyro.gyro.x : 0.0f);
  Serial.print(",\"gyro_y_rads\":");
  printNullableFloat(motionValid, motionValid ? gyro.gyro.y : 0.0f);
  Serial.print(",\"gyro_z_rads\":");
  printNullableFloat(motionValid, motionValid ? gyro.gyro.z : 0.0f);
  Serial.println("}");
}

void setup() {
  Serial.begin(SERIAL_BAUD);
  delay(800);

  Wire.begin(SDA_PIN, SCL_PIN);
  Wire.setClock(100000);

  // Start each sensor independently so one missing sensor does not stop the other.
  mpuReady = mpu.begin(0x68, &Wire);
  if (!mpuReady) mpuReady = mpu.begin(0x69, &Wire);

  if (mpuReady) {
    mpu.setAccelerometerRange(MPU6050_RANGE_8_G);
    mpu.setGyroRange(MPU6050_RANGE_500_DEG);
    mpu.setFilterBandwidth(MPU6050_BAND_21_HZ);
  }

  maxReady = maxSensor.begin(Wire, I2C_SPEED_STANDARD);
  if (maxReady) {
    // LED brightness, sample average, LED mode (2 = red + IR),
    // sample rate, pulse width, ADC range.
    maxSensor.setup(0x1F, 4, 2, 50, 411, 4096);
    maxSensor.setPulseAmplitudeRed(0x1F);
    maxSensor.setPulseAmplitudeIR(0x1F);
    maxSensor.setPulseAmplitudeGreen(0);
  }

  emitStatus();
}

void loop() {
  if (maxReady) {
    maxSensor.check();
    while (maxSensor.available()) {
      lastRed = maxSensor.getRed();
      lastIR = maxSensor.getIR();
      maxSensor.nextSample();
      emitSample();
    }
  }

  // Send periodic status so the Python app can show sensor availability
  // even when no MAX30102 samples arrive.
  if (millis() - lastStatusMs >= 2000) {
    lastStatusMs = millis();
    emitStatus();
  }

  delay(1);
}
