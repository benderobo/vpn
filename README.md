# MeshStick for Reticulum

This project provides support for the USB LoRa modem "MeshStick" in the Reticulum network stack.
It includes a user-space driver for the CH341 USB-to-SPI bridge and the SX1262 LoRa module.

## Architecture

The stack consists of three main components:
1. `ch341_driver.py`: A `pyusb`-based driver for the CH341 chip in MEM/SPI mode, with GPIO support for controlling CS, RESET, BUSY, and IRQ lines.
2. `sx1262_driver.py`: A driver for the Semtech SX1262 LoRa transceiver, handling SPI communication, register access, and state management.
3. `MeshStickInterface.py`: A custom Reticulum interface that integrates the driver stack into the Reticulum ecosystem, allowing standard RNS communication over the MeshStick hardware.

## Requirements

- Python 3
- `pyusb` (for libusb interaction)
- `rnstransport` (Reticulum Network Stack)
- `libusb-1.0` installed on your system.

## Setup & Run

1. Clone the repository.
2. Ensure you have the udev rules set up so that your user can access the CH341 USB device, or run as root.
3. Add the `MeshStickInterface` to your Reticulum config.

Example Reticulum `config`:
```ini
[[MeshStick]]
  type = MeshStickInterface
  frequency = 868000000
  bandwidth = 125000
  tx_power = 22
  spreading_factor = 9
  coding_rate = 5
```

## Disclaimer
This is an experimental driver.
