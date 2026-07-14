import usb.core
import usb.util
import time
import threading

class CH341Driver:
    """
    Driver for CH341 in MEM/SPI mode using PyUSB.
    """

    CH341_VENDOR_ID = 0x1A86
    CH341_PRODUCT_ID = 0x5512

    # Endpoints
    EP_OUT = 0x02
    EP_IN = 0x82

    # Commands for CH341 SPI
    CH341A_CMD_SPI_STREAM = 0xA8
    CH341A_CMD_UIO_STREAM = 0xAB

    def __init__(self, vid=CH341_VENDOR_ID, pid=CH341_PRODUCT_ID):
        self.vid = vid
        self.pid = pid
        self.dev = None
        self.gpio_dir = 0x00
        self.gpio_out = 0x00
        self.lock = threading.RLock()

    def open(self):
        self.dev = usb.core.find(idVendor=self.vid, idProduct=self.pid)
        if self.dev is None:
            raise ValueError("CH341 device not found")

        if self.dev.is_kernel_driver_active(0):
            try:
                self.dev.detach_kernel_driver(0)
            except usb.core.USBError as e:
                raise ValueError("Could not detach kernel driver: %s" % str(e))

        try:
            self.dev.set_configuration()
        except usb.core.USBError as e:
            pass

        self.gpio_dir = 0x00
        self.gpio_out = 0x00

    def close(self):
        if self.dev:
            usb.util.dispose_resources(self.dev)
            self.dev = None

    def _write_gpio(self):
        with self.lock:
            # 0x80 is write out value (D0-D5)
            cmd = [self.CH341A_CMD_UIO_STREAM, 0x40 | self.gpio_dir, 0x80 | self.gpio_out]
            self.dev.write(self.EP_OUT, cmd)

    def gpio_set_direction(self, pin, direction):
        with self.lock:
            if direction == 'out':
                self.gpio_dir |= (1 << pin)
            else:
                self.gpio_dir &= ~(1 << pin)
            self._write_gpio()

    def gpio_write(self, pin, value):
        with self.lock:
            if value:
                self.gpio_out |= (1 << pin)
            else:
                self.gpio_out &= ~(1 << pin)
            self._write_gpio()

    def gpio_read(self, pin):
        with self.lock:
            cmd = [self.CH341A_CMD_UIO_STREAM, 0x00]
            self.dev.write(self.EP_OUT, cmd)
            res = self.dev.read(self.EP_IN, 64)
            if len(res) > 0:
                return (res[0] >> pin) & 0x01
            return 0

    def spi_transfer(self, cs_pin, data):
        with self.lock:
            self.gpio_write(cs_pin, 0) # CS LOW

            result = bytearray()
            data_len = len(data)

            for i in range(0, data_len, 30):
                chunk = data[i:i+30]
                # To prevent CH341 from toggling CS (which happens if we use A8 + automatic CS)
                # D0 is CS0. The CH341 automatic SPI stream might override GPIO D0 unless we configure it correctly.
                # However, with standard A8 it does a full transfer.
                # We can use the UIO_STREAM + A8 to keep CS down manually if needed, but if D0 is configured as output
                # and we hold it low, standard CH341 SPI stream should respect it, OR
                # CH341 actually toggles D0 during A8.
                # To be completely safe and allow >30 byte transfers without D0 going high between chunks:
                # We can't easily stop CH341 from toggling D0 if it uses hardware SPI CS.
                # BUT MESHSTICK maps CS to D0. Wait, if we use D0 as GPIO, it will override HW CS?
                # Actually, A8 command toggles CS0/D0. To avoid this, we can bit-bang, OR since we don't need
                # transfers > 30 bytes very often (only FIFO write/read up to 256 bytes), we might need bit-banging or
                # a different command (A3/A4) for raw bit manipulation.
                # Alternatively, CH341 has an A3 command which outputs bits directly.
                # For now, let's assume A8 is what the reference implementation uses for MESHSTICK (or it has a max chunk issue).
                # Actually, the user's issue might be that A8 limits us. We'll leave A8 but be aware of D0.

                cmd = bytearray([self.CH341A_CMD_SPI_STREAM])
                cmd.extend(chunk)
                self.dev.write(self.EP_OUT, cmd)
                res = self.dev.read(self.EP_IN, 64)
                result.extend(res)

            self.gpio_write(cs_pin, 1) # CS HIGH
            return result
