"""
Serial Reader module for SmartCare AI.
Connects optionally to ESP32 firmware via USB serial JSON lines.
Default mode is mock. Never opens a COM port on import.
"""
import os
import time
import json
import threading
from typing import Optional, Dict, Any, List
from datetime import datetime

try:
    import serial
except ImportError:
    serial = None

from .schemas import DeviceStatus, RawSensorSample

DEFAULT_PORT = os.getenv("SERIAL_PORT", "COM5")
DEFAULT_BAUD = int(os.getenv("SERIAL_BAUD", "115200"))
DEFAULT_MODE = os.getenv("DATA_MODE", "mock").lower()

class SerialDeviceManager:
    def __init__(self):
        self.mode = "mock"
        self.port = DEFAULT_PORT
        self.baud = DEFAULT_BAUD
        self.serial_inst = None
        self.is_connected = False
        self.port_open = False
        self.max30102_detected = False
        self.mpu6050_detected = False
        self.last_seen_timestamp: Optional[str] = None
        self.status_message = "Mock demo mode active (hardware disconnected)"
        self.latest_sample: Optional[Dict[str, Any]] = None
        self.sample_history: List[Dict[str, Any]] = []
        self._max_history = 100

        self._thread: Optional[threading.Thread] = None
        self._running = False
        self._lock = threading.Lock()

    def get_status(self) -> DeviceStatus:
        with self._lock:
            return DeviceStatus(
                mode=self.mode,
                configured_port=self.port,
                baud_rate=self.baud,
                is_connected=self.is_connected,
                port_open=self.port_open,
                last_seen_timestamp=self.last_seen_timestamp,
                max30102_detected=self.max30102_detected,
                mpu6050_detected=self.mpu6050_detected,
                status_message=self.status_message
            )

    def get_latest_sample(self) -> Optional[Dict[str, Any]]:
        with self._lock:
            return self.latest_sample

    def set_mode(self, new_mode: str, port: Optional[str] = None, baud: Optional[int] = None) -> DeviceStatus:
        new_mode = new_mode.lower()
        if new_mode not in ["mock", "hardware"]:
            raise ValueError(f"Invalid mode '{new_mode}'. Allowed: 'mock', 'hardware'")

        with self._lock:
            if port:
                self.port = port
            if baud:
                self.baud = baud

            if new_mode == "mock":
                self._stop_serial_thread()
                self.mode = "mock"
                self.is_connected = False
                self.port_open = False
                self.max30102_detected = False
                self.mpu6050_detected = False
                self.status_message = "Mock demo mode active"
            else:
                self.mode = "hardware"
                self._start_serial_thread()

        return self.get_status()

    def _start_serial_thread(self):
        self._stop_serial_thread()
        self._running = True
        self._thread = threading.Thread(target=self._reader_loop, daemon=True)
        self._thread.start()

    def _stop_serial_thread(self):
        self._running = False
        if self.serial_inst:
            try:
                self.serial_inst.close()
            except Exception:
                pass
            self.serial_inst = None
        if self._thread and self._thread.is_alive():
            self._thread.join(timeout=1.0)
        self._thread = None

    def _reader_loop(self):
        if serial is None:
            with self._lock:
                self.is_connected = False
                self.port_open = False
                self.status_message = "pyserial library is not installed"
            return

        while self._running:
            # Try to connect if not open
            if not self.serial_inst:
                try:
                    self.serial_inst = serial.Serial(self.port, self.baud, timeout=1.0)
                    with self._lock:
                        self.port_open = True
                        self.is_connected = True
                        self.status_message = f"Connected to {self.port} at {self.baud} baud"
                except Exception as e:
                    with self._lock:
                        self.is_connected = False
                        self.port_open = False
                        self.max30102_detected = False
                        self.mpu6050_detected = False
                        self.status_message = f"Hardware mode: could not open {self.port} ({str(e)}). Waiting to reconnect..."
                    time.sleep(2.0)
                    continue

            # Read line
            try:
                raw_bytes = self.serial_inst.readline()
                if not raw_bytes:
                    continue

                line = raw_bytes.decode("utf-8", errors="replace").strip()
                if not line:
                    continue

                self._parse_line(line)
            except Exception as e:
                with self._lock:
                    self.is_connected = False
                    self.port_open = False
                    self.max30102_detected = False
                    self.mpu6050_detected = False
                    self.status_message = f"Serial read error: {str(e)}"
                if self.serial_inst:
                    try:
                        self.serial_inst.close()
                    except Exception:
                        pass
                    self.serial_inst = None
                time.sleep(1.0)

    def _parse_line(self, line: str):
        try:
            data = json.loads(line)
        except json.JSONDecodeError:
            # Ignore malformed or partial lines
            return

        now_iso = datetime.now().isoformat()

        with self._lock:
            self.last_seen_timestamp = now_iso
            msg_type = data.get("type", "sample")

            # Update flags
            self.max30102_detected = bool(data.get("max30102_ok", False))
            self.mpu6050_detected = bool(data.get("mpu6050_ok", False))

            if msg_type == "sample":
                sample = {
                    "type": "sample",
                    "device_id": data.get("device_id", "SMARTCARE-ESP32-01"),
                    "sequence": data.get("sequence"),
                    "uptime_ms": data.get("uptime_ms", 0),
                    "max30102_ok": self.max30102_detected,
                    "mpu6050_ok": self.mpu6050_detected,
                    "red": data.get("red"),
                    "ir": data.get("ir"),
                    "accel_x_mps2": data.get("accel_x_mps2"),
                    "accel_y_mps2": data.get("accel_y_mps2"),
                    "accel_z_mps2": data.get("accel_z_mps2"),
                    "gyro_x_rads": data.get("gyro_x_rads"),
                    "gyro_y_rads": data.get("gyro_y_rads"),
                    "gyro_z_rads": data.get("gyro_z_rads"),
                    "timestamp": now_iso
                }
                self.latest_sample = sample
                self.sample_history.append(sample)
                if len(self.sample_history) > self._max_history:
                    self.sample_history.pop(0)

                sensors_info = []
                if self.max30102_detected:
                    sensors_info.append("MAX30102 OK")
                else:
                    sensors_info.append("MAX30102 Not Detected")

                if self.mpu6050_detected:
                    sensors_info.append("MPU6050 OK")
                else:
                    sensors_info.append("MPU6050 Not Detected")

                self.status_message = f"Streaming from {self.port} ({', '.join(sensors_info)})"

            elif msg_type == "status":
                self.status_message = f"Device status update received ({data.get('device_id', 'ESP32')})"

# Global singleton
serial_manager = SerialDeviceManager()
