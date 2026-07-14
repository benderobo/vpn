import unittest
import sys
import os

sys.path.append(os.path.join(os.path.dirname(__file__), 'src'))

from meshstick.ch341_driver import CH341Driver
from meshstick.sx1262_driver import SX1262Driver

class MockUSBDev:
    def write(self, ep, data):
        pass
    def read(self, ep, length):
        return bytearray([0] * length)

class TestCH341Driver(unittest.TestCase):
    def test_gpio_direction(self):
        driver = CH341Driver()
        driver.dev = MockUSBDev()
        driver.gpio_set_direction(0, 'out')
        self.assertTrue(driver.gpio_dir & 0x01)
        driver.gpio_set_direction(0, 'in')
        self.assertFalse(driver.gpio_dir & 0x01)

    def test_gpio_write(self):
        driver = CH341Driver()
        driver.dev = MockUSBDev()
        driver.gpio_write(2, 1)
        self.assertTrue(driver.gpio_out & 0x04)
        driver.gpio_write(2, 0)
        self.assertFalse(driver.gpio_out & 0x04)

class TestSX1262Driver(unittest.TestCase):
    def test_init(self):
        ch341 = CH341Driver()
        ch341.dev = MockUSBDev()
        radio = SX1262Driver(ch341)
        # Should not crash on mock
        radio.init()
        self.assertTrue(True)

if __name__ == '__main__':
    unittest.main()
