const ALL_CATEGORIES = [
  '3D Printed Product', '3D Printer', '7-Segment & LCD', 'Aluminum Profile',
  'Arduino', 'Audio & Sound', 'Batteries & Chargers', 'Bread Boards & Wires',
  'Cables & Converters', 'Capacitors', 'Connectors', 'Crystal & Inductors',
  'Diodes & Regulator & Bridge', 'Fan', 'Heat Sink', 'ICS',
  'LED & LED Strip & IR & Fuse', 'Magnet', 'Measuring Devices', 'Microcontrollers',
  'Module', 'Motors & Robotics', 'Nickel Chromium Wire', 'PCB', 'Power Supply',
  'Raspberry Pi & DEV Board', 'Relay & Buzzer', 'Resistor', 'Screws & Nuts',
  'Sensors', 'Smart Board', 'SMD Component', 'Solar Panel',
  'Switches & Dip Switch', 'T-Block & Pin Header', 'TEXAS INSTRUMENT',
  'Thyristors', 'Tools', 'Transformer', 'Transistor & TIP & MOSFET',
  'Triacs', 'Varistor', 'Wholesale', 'Wireless', 'Cable Accessories'
];

const CATEGORY_DIRECTORY = [
  {
    title: 'Microcontrollers & Dev Boards',
    icon: 'cpu',
    count: 155,
    description: 'Arduino, ESP32, Raspberry Pi, and STM32 development boards for embedded & IoT builds.',
    subcategories: ['Arduino Uno & Mega', 'ESP32 & ESP8266 WiFi/BT', 'Raspberry Pi Boards', 'STM32 & Smart Boards']
  },
  {
    title: 'Sensors & Wireless Modules',
    icon: 'radio',
    count: 193,
    description: 'Ultrasonic, temperature/humidity, gas, IR, LoRa, and Bluetooth telemetry sensors.',
    subcategories: ['Ultrasonic & Distance', 'Temperature & Humidity', 'RF, LoRa & Bluetooth', 'Motion & Gas Sensors']
  },
  {
    title: 'Tools, Meters & Soldering',
    icon: 'wrench',
    count: 1428,
    description: 'Solder paste, digital multimeters, oscilloscope probes, irons, and precision lab tools.',
    subcategories: ['Solder Paste & Flux', 'UNI-T Multimeters & Scopes', 'Soldering Stations & Tips', 'Strippers, Tweezers & Cutters']
  },
  {
    title: 'Power Supply & Batteries',
    icon: 'battery-charging',
    count: 396,
    description: 'Buck/boost step-down converters, Li-ion cells, BMS chargers, and bench power supplies.',
    subcategories: ['Step-Down & Buck Modules', '18650 Cells & BMS', 'DC Bench Power Supplies', 'AC-DC Adapters & Relays']
  },
  {
    title: 'Motors, CNC & Robotics',
    icon: 'bot',
    count: 120,
    description: 'DC gear motors, servo actuators, stepper drivers, aluminum profiles, and chassis parts.',
    subcategories: ['DC Motors & Micro Servos', 'Stepper Motors & Drivers', 'CNC & 3D Printer Parts', 'Wheels, Brackets & Screws']
  },
  {
    title: 'Passive & SMD Components',
    icon: 'layers',
    count: 840,
    description: 'Electrolytic & ceramic capacitors, resistors, MOSFETs, diodes, relays, and pin headers.',
    subcategories: ['Capacitors & Resistors', 'MOSFETs, Diodes & ICs', 'SMD Component Kits', 'Connectors & Pin Headers']
  },
  {
    title: 'Displays, LEDs & Audio',
    icon: 'monitor',
    count: 210,
    description: 'OLED/LCD screens, 7-segment displays, addressable LED strips, buzzers, and amplifiers.',
    subcategories: ['LCD, OLED & 7-Segment', 'LEDs & LED Strips', 'Audio Amplifiers & Buzzers', 'Switches & Keypads']
  },
  {
    title: 'Breadboards, Wires & PCB',
    icon: 'cable',
    count: 310,
    description: 'Jumper wires, solderless breadboards, heat shrink tubing, and prototyping PCBs.',
    subcategories: ['Breadboards & Jumper Wires', 'Cables & USB Converters', 'Heat Shrink & Cable Ties', 'Copper Clad & Proto PCBs']
  }
];

const BRANDS_LIST = [
  { name: 'WYLIE®', badge: 'Soldering', products: 84 },
  { name: 'Arduino', badge: 'Dev Boards', products: 62 },
  { name: 'UNI-T', badge: 'Instruments', products: 145 },
  { name: 'Raspberry Pi', badge: 'Single Board', products: 48 },
  { name: 'Espressif', badge: 'WiFi / BLE', products: 54 },
  { name: 'TEXAS INSTRUMENT', badge: 'Analog & ICs', products: 118 },
  { name: 'Proskit', badge: 'Hand Tools', products: 96 },
  { name: 'HUAHONG', badge: 'Capacitors', products: 73 }
];

let PRODUCTS = [
  {
    id: 'wylie-wl200',
    sku: 'WL-200',
    name: 'WYLIE® Solder Paste 183°C (WL-200) 30g',
    category: 'Tools',
    brand: 'WYLIE®',
    price: 250.00,
    oldPrice: 290.00,
    badge: 'Sale',
    badgeColor: 'red',
    rating: 4.9,
    popular: true,
    isNew: true,
    iconType: 'solder',
    shortDesc: 'Low-residue Sn63/Pb37 183°C melting point syringe solder paste for clean SMD rework and BGA/QFP soldering.',
    specs: ['Alloy: Sn63 / Pb37', 'Melting Point: 183°C', 'Net Weight: 30g Syringe', 'Application: SMD & PCB Rework']
  },
  {
    id: 'esp32-c',
    sku: 'ESP32-30P',
    name: 'ESP32 Development Board WiFi & Bluetooth 30-Pin Type-C',
    category: 'Microcontrollers',
    brand: 'Espressif',
    price: 325.00,
    oldPrice: null,
    badge: 'Hot',
    badgeColor: 'blue',
    rating: 4.9,
    popular: true,
    isNew: false,
    iconType: 'board',
    shortDesc: 'Dual-core 240MHz Xtensa LX6 microcontroller with integrated 2.4GHz WiFi, Bluetooth 4.2 BLE, and USB Type-C.',
    specs: ['MCU: Dual-Core 240MHz', 'Wireless: WiFi + BLE', 'Connector: USB Type-C', 'Logic Level: 3.3V']
  },
  {
    id: 'arduino-uno-r3',
    sku: 'ARD-UNO-R3',
    name: 'Arduino Uno Rev3 Development Board ATmega328P',
    category: 'Arduino',
    brand: 'Arduino',
    price: 340.00,
    oldPrice: 380.00,
    badge: 'Sale',
    badgeColor: 'red',
    rating: 4.8,
    popular: true,
    isNew: false,
    iconType: 'board',
    shortDesc: 'Classic ATmega328P microcontroller board with 14 digital I/O pins, 6 PWM outputs, and 6 analog inputs.',
    specs: ['Controller: ATmega328P', 'Operating Voltage: 5V', 'Digital I/O: 14 Pins (6 PWM)', 'Flash Memory: 32KB']
  },
  {
    id: 'lm2596-stepdown',
    sku: 'LM2596T-5.0',
    name: 'LM2596T-5.0 Step-Down Voltage Regulator 5V 3A',
    category: 'Power Supply',
    brand: 'TEXAS INSTRUMENT',
    price: 40.00,
    oldPrice: null,
    badge: 'New',
    badgeColor: 'blue',
    rating: 4.7,
    popular: true,
    isNew: true,
    iconType: 'power',
    shortDesc: 'High-efficiency switching buck regulator converting higher DC input voltages down to a regulated 5V up to 3A.',
    specs: ['Output: 5V Fixed / Buck', 'Max Current: 3A', 'Switching Freq: 150kHz', 'Thermal Protection: Built-in']
  },
  {
    id: 'hc-sr04-sensor',
    sku: 'HC-SR04',
    name: 'HC-SR04 Ultrasonic Distance Sensor Module 3.3V-5V',
    category: 'Sensors',
    brand: 'Espressif',
    price: 40.00,
    oldPrice: 55.00,
    badge: 'Sale',
    badgeColor: 'red',
    rating: 4.8,
    popular: true,
    isNew: false,
    iconType: 'sensor',
    shortDesc: 'Non-contact ultrasonic ranging module measuring 2cm to 400cm with high accuracy for robotics and obstacle avoidance.',
    specs: ['Range: 2cm – 400cm', 'Accuracy: Up to 3mm', 'Supply: 3.3V – 5V DC', 'Frequency: 40kHz']
  },
  {
    id: 'rpi4-8gb',
    sku: 'RPI4-8GB',
    name: 'Raspberry Pi 4 Model B 8GB RAM Quad-Core SBC',
    category: 'Raspberry Pi & DEV Board',
    brand: 'Raspberry Pi',
    price: 10500.00,
    oldPrice: null,
    badge: 'Hot',
    badgeColor: 'blue',
    rating: 5.0,
    popular: true,
    isNew: true,
    iconType: 'board',
    shortDesc: 'High-performance single-board computer featuring Broadcom BCM2711 quad-core ARM Cortex-A72 and 8GB LPDDR4 RAM.',
    specs: ['CPU: Quad-Core 1.5GHz', 'Memory: 8GB LPDDR4', 'Video: Dual 4K Micro-HDMI', 'Networking: Gigabit Ethernet + WiFi']
  },
  {
    id: 'unit-ut803',
    sku: 'UT803',
    name: 'UNI-T UT803 Benchtop Digital Multimeter True RMS',
    category: 'Measuring Devices',
    brand: 'UNI-T',
    price: 7500.00,
    oldPrice: 8200.00,
    badge: 'Sale',
    badgeColor: 'red',
    rating: 4.9,
    popular: false,
    isNew: true,
    iconType: 'meter',
    shortDesc: 'Precision laboratory bench multimeter with dual display, True RMS measurement, USB data logging, and PC software.',
    specs: ['Display: 60,000 Count Dual LCD', 'True RMS AC/DC Voltage & Current', 'Interface: USB Data Logging', 'Safety: CAT II 1000V']
  },
  {
    id: 'cap-100uf',
    sku: 'CAP-100UF-25V',
    name: 'HUAHONG Aluminum Electrolytic Capacitor 100µF 25V',
    category: 'Capacitors',
    brand: 'HUAHONG',
    price: 15.00,
    oldPrice: null,
    badge: 'New',
    badgeColor: 'blue',
    rating: 4.7,
    popular: false,
    isNew: true,
    iconType: 'power',
    shortDesc: 'Pack of 10 radial aluminum electrolytic filter capacitors rated at 100µF 25V, 105°C for power rail decoupling.',
    specs: ['Capacitance: 100µF', 'Voltage Rating: 25V DC', 'Temp Rating: 105°C', 'Pack: 10 Pieces']
  }
];
