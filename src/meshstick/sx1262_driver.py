import time
from .ch341_driver import CH341Driver

class SX1262Driver:
    # Basic OP codes for SX1262
    OP_SET_SLEEP = 0x84
    OP_SET_STANDBY = 0x80
    OP_SET_PACKET_TYPE = 0x8A
    OP_SET_RF_FREQUENCY = 0x86
    OP_SET_PA_CONFIG = 0x95
    OP_SET_TX_PARAMS = 0x8E
    OP_SET_BUFFER_BASE_ADDRESS = 0x8F
    OP_SET_MODULATION_PARAMS = 0x8B
    OP_SET_PACKET_PARAMS = 0x8C
    OP_SET_DIO_IRQ_PARAMS = 0x08
    OP_SET_CAD_PARAMS = 0x88
    OP_SET_CAD = 0xC5
    OP_SET_TX = 0x83
    OP_SET_RX = 0x82
    OP_READ_BUFFER = 0x1E
    OP_WRITE_BUFFER = 0x0E
    OP_READ_REGISTER = 0x1D
    OP_WRITE_REGISTER = 0x0D
    OP_CLEAR_IRQ_STATUS = 0x02
    OP_GET_IRQ_STATUS = 0x12
    OP_GET_STATUS = 0xC0
    OP_GET_RX_BUFFER_STATUS = 0x13
    OP_GET_PACKET_STATUS = 0x14
    OP_SET_DIO2_AS_RF_SWITCH_CTRL = 0x9D
    OP_SET_DIO3_AS_TCXO_CTRL = 0x97

    def __init__(self, spi_driver: CH341Driver, cs_pin=0, reset_pin=2, busy_pin=4, irq_pin=6):
        self.spi = spi_driver
        self.cs_pin = cs_pin
        self.reset_pin = reset_pin
        self.busy_pin = busy_pin
        self.irq_pin = irq_pin

    def reset(self):
        self.spi.gpio_write(self.reset_pin, 0)
        time.sleep(0.01)
        self.spi.gpio_write(self.reset_pin, 1)
        time.sleep(0.02)
        self.wait_on_busy()

    def wait_on_busy(self):
        while self.spi.gpio_read(self.busy_pin) == 1:
            time.sleep(0.001)

    def write_command(self, opcode, data):
        self.wait_on_busy()
        payload = bytearray([opcode]) + bytearray(data)
        self.spi.spi_transfer(self.cs_pin, payload)

    def read_command(self, opcode, length):
        self.wait_on_busy()
        payload = bytearray([opcode, 0x00]) + bytearray([0x00] * length)
        res = self.spi.spi_transfer(self.cs_pin, payload)
        return res[2:]

    def read_register(self, address, length):
        self.wait_on_busy()
        payload = bytearray([self.OP_READ_REGISTER, (address >> 8) & 0xFF, address & 0xFF, 0x00]) + bytearray([0x00] * length)
        res = self.spi.spi_transfer(self.cs_pin, payload)
        return res[4:]

    def write_register(self, address, data):
        self.wait_on_busy()
        payload = bytearray([self.OP_WRITE_REGISTER, (address >> 8) & 0xFF, address & 0xFF]) + bytearray(data)
        self.spi.spi_transfer(self.cs_pin, payload)

    def init(self):
        self.spi.gpio_set_direction(self.cs_pin, 'out')
        self.spi.gpio_set_direction(self.reset_pin, 'out')
        self.spi.gpio_set_direction(self.busy_pin, 'in')
        self.spi.gpio_set_direction(self.irq_pin, 'in')

        self.spi.gpio_write(self.cs_pin, 1)

        self.reset()
        self.set_standby()
        self.set_packet_type(1) # 1 = LORA

        self.write_command(self.OP_SET_DIO3_AS_TCXO_CTRL, [0x01, 0x01, 0x00, 0x01]) # DIO3 TCXO 1.7V, 3ms timeout
        self.write_command(self.OP_SET_DIO2_AS_RF_SWITCH_CTRL, [0x01]) # DIO2 as RF switch

    def set_sleep(self, sleep_config=0x00):
        self.write_command(self.OP_SET_SLEEP, [sleep_config])

    def set_standby(self):
        self.write_command(self.OP_SET_STANDBY, [0x00])

    def set_packet_type(self, packet_type):
        self.write_command(self.OP_SET_PACKET_TYPE, [packet_type])

    def set_rf_frequency(self, frequency_hz):
        freq_reg = int(frequency_hz / (32000000 / (2 ** 25)))
        data = [(freq_reg >> 24) & 0xFF, (freq_reg >> 16) & 0xFF, (freq_reg >> 8) & 0xFF, freq_reg & 0xFF]
        self.write_command(self.OP_SET_RF_FREQUENCY, data)

    def set_tx_params(self, power, ramp_time):
        self.write_command(self.OP_SET_TX_PARAMS, [power, ramp_time])

    def set_modulation_params(self, sf, bw, cr, ldro):
        bw_map = {125000: 0x04, 250000: 0x05, 500000: 0x06}
        bw_val = bw_map.get(bw, 0x04)
        cr_map = {5: 0x01, 6: 0x02, 7: 0x03, 8: 0x04}
        cr_val = cr_map.get(cr, 0x01)

        self.write_command(self.OP_SET_MODULATION_PARAMS, [sf, bw_val, cr_val, ldro])

    def set_packet_params(self, payload_length):
        self.write_command(self.OP_SET_PACKET_PARAMS, [0x00, 0x08, 0x00, payload_length, 0x01, 0x00])

    def write_buffer(self, offset, data):
        self.write_command(self.OP_WRITE_BUFFER, [offset] + list(data))

    def read_buffer(self, offset, length):
        self.wait_on_busy()
        payload = bytearray([self.OP_READ_BUFFER, offset, 0x00]) + bytearray([0x00] * length)
        res = self.spi.spi_transfer(self.cs_pin, payload)
        return res[3:]

    def set_tx(self, timeout):
        timeout_val = int(timeout / 0.015625)
        self.write_command(self.OP_SET_TX, [(timeout_val >> 16) & 0xFF, (timeout_val >> 8) & 0xFF, timeout_val & 0xFF])

    def set_rx(self, timeout):
        if timeout == 0xFFFFFF:
            self.write_command(self.OP_SET_RX, [0xFF, 0xFF, 0xFF])
        else:
            timeout_val = int(timeout / 0.015625)
            self.write_command(self.OP_SET_RX, [(timeout_val >> 16) & 0xFF, (timeout_val >> 8) & 0xFF, timeout_val & 0xFF])

    def set_cad_params(self, cad_symbol_num, cad_det_peak, cad_det_min, cad_exit_mode, cad_timeout):
        data = [cad_symbol_num, cad_det_peak, cad_det_min, cad_exit_mode,
                (cad_timeout >> 16) & 0xFF, (cad_timeout >> 8) & 0xFF, cad_timeout & 0xFF]
        self.write_command(self.OP_SET_CAD_PARAMS, data)

    def set_cad(self):
        self.write_command(self.OP_SET_CAD, [])

    def get_irq_status(self):
        res = self.read_command(self.OP_GET_IRQ_STATUS, 2)
        return (res[0] << 8) | res[1]

    def clear_irq_status(self, irq_mask):
        self.write_command(self.OP_CLEAR_IRQ_STATUS, [(irq_mask >> 8) & 0xFF, irq_mask & 0xFF])

    def get_rx_buffer_status(self):
        res = self.read_command(self.OP_GET_RX_BUFFER_STATUS, 2)
        return res[0], res[1] # payloadLength, rxStartBufferPointer

    def set_dio_irq_params(self, irq_mask, dio1_mask, dio2_mask, dio3_mask):
        data = [
            (irq_mask >> 8) & 0xFF, irq_mask & 0xFF,
            (dio1_mask >> 8) & 0xFF, dio1_mask & 0xFF,
            (dio2_mask >> 8) & 0xFF, dio2_mask & 0xFF,
            (dio3_mask >> 8) & 0xFF, dio3_mask & 0xFF
        ]
        self.write_command(self.OP_SET_DIO_IRQ_PARAMS, data)

    def get_packet_status(self):
        res = self.read_command(self.OP_GET_PACKET_STATUS, 3)
        rssi = -res[0] / 2
        snr = res[1] / 4 if res[1] < 128 else (res[1] - 256) / 4
        return rssi, snr
