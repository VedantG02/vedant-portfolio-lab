export type Track = 'software' | 'embedded' | 'both';

export interface GallerySlide {
  badge: string;
  tone: 'live' | 'future';
  title: string;
  caption: string;
  image?: string;
  steps?: string[];
}

export interface ProjectItem {
  id: string;
  track: Track;
  spanWide?: boolean;
  eyebrow: string;
  num: string;
  title: string;
  summary: string;
  tags: string[];
  details: string;
  externalUrl?: string;
  externalLabel?: string;
  gallery: GallerySlide[];
}

export const PROJECTS: ProjectItem[] = [
  {
    id: 'doceditor-openxml',
    track: 'software',
    spanWide: true,
    eyebrow: 'PROFESSIONAL / SAGITEC R&D',
    num: '01',
    title: 'DocEditor & OpenXML Document Engineering',
    summary:
      'Browser-based DocEditor features and DOCX-to-HTML correspondence rendering inside the Xelence low-code platform—mapping specialized bookmarks, nested tables, and conditional rules without Office COM interop.',
    tags: ['C# / .NET', 'DocEditor', 'OpenXML', 'OpenXmlPowerTools'],
    details:
      'Built server-side XML AST parsing and in-browser template editing fidelity while keeping proprietary source code private.',
    gallery: [
      {
        badge: 'PRODUCTION ARCHITECTURE',
        tone: 'live',
        title: 'DOCX → OpenXML → DocEditor HTML Flow',
        caption:
          'Deterministic XML parsing maps WordprocessingML bookmarks, tables, and headers/footers directly into browser-editable templates.',
        steps: ['01 .DOCX Template', '02 OpenXmlPowerTools AST', '03 Bookmark & Rule Resolver', '04 DocEditor Browser View']
      }
    ]
  },
  {
    id: 'reporting-logging',
    track: 'software',
    eyebrow: 'PROFESSIONAL / SAGITEC R&D',
    num: '02',
    title: 'Multi-Format Reporting & Audit Logging',
    summary:
      'Enterprise HTML/PDF/XLSX report workflows featuring nested HTML table flattening for Excel, style preservation, and structured diagnostic logging across report export and email send pipelines.',
    tags: ['C#', 'JavaScript', 'XLSX Export', 'Observability'],
    details:
      'Captures timing, duration, and active filters across export & email send operations while preserving cell styling on complex reports.',
    gallery: [
      {
        badge: 'PRODUCTION ARCHITECTURE',
        tone: 'live',
        title: 'HTML Report → Flattened XLSX / PDF + Telemetry',
        caption:
          'Flattens nested HTML tables into clean Excel grids and logs duration, filters, and status on every export or email send.',
        steps: ['HTML Report DOM', 'Nested Table Flattener', 'Styled XLSX / PDF', 'Export & Email Logs']
      }
    ]
  },
  {
    id: 'power-pulse',
    track: 'embedded',
    spanWide: true,
    eyebrow: 'IOT & POWER PULSE · ONGOING',
    num: '03',
    title: 'Power Pulse: Smart Consumption & Cutoff',
    summary:
      'Evolved from an Arduino/C++ appliance protection prototype into Power Pulse—integrating ESP32 + sensors with a real-time software platform to visualize power draw and catch abnormal spikes.',
    tags: ['C++', 'Arduino IDE', 'ESP32', 'Control Logic'],
    details:
      'Connects physical sensing and threshold cutoff safety with an interactive real-time software visualization roadmap.',
    gallery: [
      {
        badge: 'CURRENT PROTOTYPE',
        tone: 'live',
        title: 'Sense → Evaluate → Cutoff Loop',
        caption: 'Current prototype samples power draw, evaluates thresholds in C++, and triggers safe cutoff protection.',
        steps: ['AC Load', 'Current Sensor', 'MCU Threshold Logic', 'Protective Cutoff']
      },
      {
        badge: 'FUTURE VISION · V2 TARGET',
        tone: 'future',
        title: 'Power Pulse V2 Enclosure & CT Clamp',
        caption: 'Planned hardware evolution featuring an enclosed ESP32 node, OLED wattage readout, and non-invasive CT clamp.',
        image: './gallery/iot-power-v2-concept.jpg'
      }
    ]
  },
  {
    id: 'robocon-embedded',
    track: 'embedded',
    eyebrow: 'ROBOTICS / MACHINES & EMBEDDED',
    num: '04',
    title: 'ROBOCON 2023 & Firmware Direction',
    summary:
      'Represented PICT at national-level ROBOCON 2023. Grounded in digital electronics, sensors, and actuator control—now building Embedded C, bus protocols, and automation depth.',
    tags: ['ROBOCON 2023', 'Digital Electronics', 'Embedded C (Learning)'],
    details:
      'Combines hardware fundamentals from PICT (8.5 CGPA) with 2+ years of C#/.NET R&D engineering rigor.',
    gallery: [
      {
        badge: 'FUTURE VISION · LAB TARGET',
        tone: 'future',
        title: 'Target Embedded Motor & Control Node',
        caption: 'Future lab focus: transitioning from dev boards to clean carrier PCBs with UART/SPI/PWM debugging.',
        image: './gallery/robotics-firmware-v2-concept.jpg'
      }
    ]
  },
  {
    id: 'anpr-springer',
    track: 'both',
    eyebrow: 'PUBLISHED RESEARCH / SMARTCOM 2024',
    num: '05',
    title: 'Automatic Number Plate Recognition',
    summary:
      'Real-time number plate localization and OCR tuned for Indian driving conditions using Python & OpenCV. Published in Springer Lecture Notes in Networks and Systems.',
    tags: ['Python', 'OpenCV', 'OCR', 'Springer LNNS'],
    details:
      'Handles non-standard fonts and lighting noise across four computer-vision stages.',
    externalUrl: 'https://doi.org/10.1007/978-981-97-1323-3_20',
    externalLabel: 'Springer DOI ↗',
    gallery: [
      {
        badge: 'FUTURE VISION · EDGE GATE',
        tone: 'future',
        title: 'Automated Edge Parking Deployment',
        caption: 'Future edge-automation target connecting ANPR vision inference to an embedded parking barrier.',
        image: './gallery/anpr-edge-vision-concept.jpg'
      }
    ]
  },
  {
    id: 'atm-simulator',
    track: 'software',
    eyebrow: 'ACADEMIC / DATABASE SYSTEMS',
    num: '06',
    title: 'ATM Simulator & Relational Ledger',
    summary:
      'Java and JDBC desktop simulator implementing deposits, withdrawals, balance enquiries, and timestamped SQL audit history backed by MySQL.',
    tags: ['Java', 'JDBC', 'MySQL', 'OOP'],
    details: 'Practiced clean OOP separation, parameterized JDBC calls, and ACID balance checks.',
    gallery: [
      {
        badge: 'ACADEMIC ARCHITECTURE',
        tone: 'live',
        title: 'Three-Layer Java + JDBC Flow',
        caption: 'Clean separation between UI events, JDBC data access, and MySQL transaction history.',
        steps: ['Java Swing UI', 'JDBC Prepared Statements', 'MySQL Accounts & Audit']
      }
    ]
  }
];

export const LEARNING_TRACKS = [
  {
    title: 'Embedded C & Bare-Metal',
    status: 'ACTIVE',
    detail: 'Bit manipulation, volatile registers, ISRs, circular buffers & non-blocking state machines.'
  },
  {
    title: 'MCU Buses & Timers',
    status: 'NEXT UP',
    detail: 'UART framing, I2C pull-ups & addressing, SPI clock modes, PWM & ADC filtering.'
  },
  {
    title: 'Power Pulse & IoT Telemetry',
    status: 'ACTIVE',
    detail: 'ESP32 sensor acquisition, CT clamp sensing, opto-isolated relays & real-time telemetry.'
  },
  {
    title: 'Industrial Automation & RTOS',
    status: 'ROADMAP',
    detail: 'FreeRTOS tasks/queues, watchdogs, Modbus RTU & C#-to-hardware diagnostics.'
  }
];
