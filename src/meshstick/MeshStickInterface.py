import threading
import time
import logging
import traceback
import RNS

from .ch341_driver import CH341Driver
from .sx1262_driver import SX1262Driver

class MeshStickInterface(RNS.Interfaces.Interface.Interface):
    def __init__(self, owner, name, config=None):
        super().__init__()
        self.owner = owner
        self.name = name
        self.config = config if config else {}

        self.IN = True
        self.OUT = True
        self.HW_MTU = 256 # SX1262 max payload

        self.frequency = int(self.config.get("frequency", 868000000))
        self.bandwidth = int(self.config.get("bandwidth", 125000))
        self.tx_power = int(self.config.get("tx_power", 22))
        self.sf = int(self.config.get("spreading_factor", 9))
        self.cr = int(self.config.get("coding_rate", 5))

        self.r_thread = None
        self.receiving = False
        self.online = False
        self.bitrate = self.bandwidth # approx, actual bitrate is lower

        self.ch341 = CH341Driver()
        self.radio = SX1262Driver(self.ch341)

        self.tx_event = threading.Event()
        self.tx_lock = threading.Lock()

        try:
            self.ch341.open()
            self.radio.init()

            # Set params
            self.radio.set_rf_frequency(self.frequency)
            self.radio.set_tx_params(self.tx_power, 0x04) # 200us ramp time

            # Low Data Rate Optimization: required if symbol time > 16ms
            symbol_time = (1 << self.sf) / self.bandwidth
            ldro = 0x01 if symbol_time > 0.016 else 0x00

            self.radio.set_modulation_params(self.sf, self.bandwidth, self.cr, ldro)

            irq_mask = 0x03 # TxDone | RxDone
            self.radio.set_dio_irq_params(irq_mask, irq_mask, 0x00, 0x00)

            self.radio.set_rx(0xFFFFFF) # Continuous RX
            self.online = True

            self.receiving = True
            self.r_thread = threading.Thread(target=self.rx_loop, daemon=True)
            self.r_thread.start()

            RNS.log(f"MeshStick Interface {self.name} initialized on {self.frequency/1000000} MHz", RNS.LOG_INFO)

        except Exception as e:
            RNS.log(f"Could not initialize MeshStick Interface {self.name}: {e}", RNS.LOG_ERROR)
            self.online = False

    def rx_loop(self):
        while self.receiving:
            try:
                if self.ch341.gpio_read(self.radio.irq_pin) == 1:
                    irq_status = self.radio.get_irq_status()

                    if irq_status & 0x02: # RxDone
                        length, offset = self.radio.get_rx_buffer_status()
                        packet = self.radio.read_buffer(offset, length)
                        rssi, snr = self.radio.get_packet_status()

                        self.radio.clear_irq_status(0xFFFF)

                        if packet:
                            # Pass to Reticulum
                            self.owner.inbound(bytes(packet), self)
                            RNS.log(f"MeshStick {self.name} received {length} bytes (RSSI: {rssi} dBm, SNR: {snr} dB)", RNS.LOG_DEBUG)

                    if irq_status & 0x01: # TxDone
                        self.radio.clear_irq_status(0xFFFF)
                        self.tx_event.set()
                        # processOutgoing handles putting it back to RX

                time.sleep(0.01)
            except Exception as e:
                RNS.log(f"MeshStick rx loop error: {e}", RNS.LOG_ERROR)
                time.sleep(1)

    def processOutgoing(self, data):
        if not self.online:
            return False

        with self.tx_lock:
            try:
                start_time = time.time()
                self.tx_event.clear()

                self.radio.set_standby()

                # Setup packet for transmission
                self.radio.set_packet_params(len(data))
                self.radio.write_buffer(0, data)

                self.radio.set_tx(0) # 0 = no timeout

                # Wait for TX to finish (TxDone IRQ will be caught by rx_loop and set tx_event)
                # Max TX time for Lora ~5s usually
                if not self.tx_event.wait(5.0):
                    RNS.log(f"MeshStick {self.name} TX timeout", RNS.LOG_ERROR)
                    self.radio.set_rx(0xFFFFFF) # Back to RX
                    return False

                self.radio.set_rx(0xFFFFFF) # Back to RX

                tx_time = (time.time() - start_time) * 1000
                RNS.log(f"MeshStick {self.name} transmitted {len(data)} bytes in {tx_time:.1f} ms", RNS.LOG_DEBUG)
                return True
            except Exception as e:
                RNS.log(f"MeshStick TX error: {e}", RNS.LOG_ERROR)
                return False

    def detach(self):
        self.receiving = False
        if self.r_thread:
            self.r_thread.join(timeout=2.0)
        if self.ch341:
            self.ch341.close()
        self.online = False
        RNS.log(f"MeshStick Interface {self.name} detached", RNS.LOG_INFO)
