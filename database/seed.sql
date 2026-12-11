-- DEVELOPMENT SAMPLE DATA ONLY. Do not run on the real shop database.
-- This is the mock data the frontend team had hard-coded in js/data.js, moved here
-- so the whole team works against the same data. Run AFTER schema.sql.

INSERT INTO public.brands (name) VALUES
  ('WYLIE'), ('Arduino'), ('UNI-T'), ('Raspberry Pi'), ('Espressif'),
  ('TEXAS INSTRUMENT'), ('Proskit'), ('HUAHONG');

INSERT INTO public.categories (name_en, parent_id) VALUES
  ('Microcontrollers & Dev Boards', NULL),
  ('Sensors & Wireless Modules', NULL),
  ('Tools, Meters & Soldering', NULL),
  ('Power Supply & Batteries', NULL),
  ('Motors, CNC & Robotics', NULL),
  ('Passive & SMD Components', NULL),
  ('Displays, LEDs & Audio', NULL),
  ('Breadboards, Wires & PCB', NULL);

INSERT INTO public.categories (name_en, parent_id)
SELECT s.name, c.category_id FROM (VALUES
  ('Arduino',                     'Microcontrollers & Dev Boards'),
  ('ESP32 & ESP8266',             'Microcontrollers & Dev Boards'),
  ('Raspberry Pi & DEV Board',    'Microcontrollers & Dev Boards'),
  ('Ultrasonic & Distance',       'Sensors & Wireless Modules'),
  ('Solder Paste & Flux',         'Tools, Meters & Soldering'),
  ('Measuring Devices',           'Tools, Meters & Soldering'),
  ('Step-Down & Buck Modules',    'Power Supply & Batteries'),
  ('Capacitors',                  'Passive & SMD Components')
) AS s(name, parent) JOIN public.categories c ON c.name_en = s.parent AND c.parent_id IS NULL;

INSERT INTO public.products (sku, name_en, description, price, stock_qty, category_id, brand_id)
SELECT v.sku, v.name, v.descr, v.price, v.stock,
       (SELECT category_id FROM public.categories WHERE name_en = v.cat LIMIT 1),
       (SELECT brand_id FROM public.brands WHERE name = v.brand)
FROM (VALUES
  ('WL-200',        'WYLIE Solder Paste 183°C (WL-200) 30g',                    'Low-residue Sn63/Pb37 183°C melting point syringe solder paste for clean SMD rework and BGA/QFP soldering.', 250.00,  40, 'Solder Paste & Flux',      'WYLIE'),
  ('ESP32-30P',     'ESP32 Development Board WiFi & Bluetooth 30-Pin Type-C',   'Dual-core 240MHz microcontroller with integrated 2.4GHz WiFi, Bluetooth BLE, and USB Type-C.',               325.00,  25, 'ESP32 & ESP8266',        'Espressif'),
  ('ARD-UNO-R3',    'Arduino Uno Rev3 Development Board ATmega328P',            'Classic ATmega328P board with 14 digital I/O pins, 6 PWM outputs, and 6 analog inputs.',                      340.00,  30, 'Arduino',                'Arduino'),
  ('LM2596T-5.0',   'LM2596T-5.0 Step-Down Voltage Regulator 5V 3A',            'High-efficiency switching buck regulator converting higher DC input voltages to a regulated 5V up to 3A.',    40.00, 120, 'Step-Down & Buck Modules', 'TEXAS INSTRUMENT'),
  ('HC-SR04',       'HC-SR04 Ultrasonic Distance Sensor Module 3.3V-5V',        'Non-contact ultrasonic ranging module measuring 2cm to 400cm for robotics and obstacle avoidance.',          40.00,  80, 'Ultrasonic & Distance',   NULL),
  ('RPI4-8GB',      'Raspberry Pi 4 Model B 8GB RAM Quad-Core SBC',             'Single-board computer with Broadcom BCM2711 quad-core ARM Cortex-A72 and 8GB LPDDR4 RAM.',                  10500.00,   5, 'Raspberry Pi & DEV Board','Raspberry Pi'),
  ('UT803',         'UNI-T UT803 Benchtop Digital Multimeter True RMS',         'Precision bench multimeter with dual display, True RMS measurement, USB data logging, and PC software.',    7500.00,   3, 'Measuring Devices',      'UNI-T'),
  ('CAP-100UF-25V', 'HUAHONG Aluminum Electrolytic Capacitor 100µF 25V (10 pcs)','Pack of 10 radial aluminum electrolytic capacitors rated 100µF 25V, 105°C, for power rail decoupling.',        15.00, 500, 'Capacitors',              'HUAHONG')
) AS v(sku, name, descr, price, stock, cat, brand);
