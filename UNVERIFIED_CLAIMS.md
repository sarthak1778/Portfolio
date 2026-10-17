# Technical Claims & Scope Audit: UNVERIFIED_CLAIMS.md

This document records technical assertions, attendee counts, and hardware claims that were flagged during the security and content hardening audit. Claims have been softened or qualified in production code pending direct verification from Sarthak Choudhary.

---

## 1. Event Scale & Attendee Counts

### Claim: "1,200+ delegates / attendees" at Aero India 2025 and College Cultural Conventions
- **Original Locations**: `data/profile-data.js` (achievementsSummary, experience, achievements), `index.html` (LinkedIn cards, experience descriptions).
- **Audit Assessment**: While Aero India as an international aerospace expo hosts thousands of attendees, individual volunteer coordination scope (e.g., specific gate, hall, or delegation) should not claim arbitrary aggregate figures without official coordinator accreditation.
- **Action Taken in Code**:
  - Removed "1,200+" claim from public text.
  - Retained authentic volunteer scope: *"Volunteered at Aero India 2025, managing event logistics, delegate routing, and ground operations at Asia's premier aerospace exposition."*
  - Marked with `// TODO(confirm): 1,200 attendees` in comments for Sarthak's review.
- **Review Decision Required**: Confirm exact volunteer section/delegation size or leave qualified as "ground operations & delegate logistics".

---

## 2. Microcontroller & IoT Protocols

### Claim: "MQTT Communication" on ESP8266 Plant Monitoring
- **Original Locations**: `index.html` (FAQ answer line 6110), `data/profile-data.js` (aboutAreas technology tag line 69).
- **Audit Assessment**: The Smart Plant Monitoring prototype is implemented using HTTP/REST GET/POST commands to ThingSpeak Cloud APIs via ESP8266 AT commands/Wi-Fi libraries. Native MQTT broker publishing (e.g., Mosquitto, AWS IoT Core) was not verified in the codebase.
- **Action Taken in Code**:
  - Softened to *"Wi-Fi Telemetry, HTTP/REST Cloud Logging, and ThingSpeak API"* to strictly match physical implementation.
- **Review Decision Required**: If an active MQTT broker setup exists on an ESP32 branch, supply the repo or keep HTTP/REST description.

---

## 3. Circuit Fabrication vs Prototyping

### Claim: "Custom Circuit Design"
- **Original Locations**: `index.html` (FAQ answer line 6110).
- **Audit Assessment**: Project documentation shows circuit breadboards, jumper wiring, and module interconnection (relay shields, sensor breakouts, LCD I2C) rather than fabricated custom PCBs (e.g., KiCad/Altium gerber fabrication).
- **Action Taken in Code**:
  - Softened to *"hardware circuit integration and sensor interfacing"* rather than claiming custom fabricated PCB design.
- **Review Decision Required**: Confirm if custom PCB fabrication was performed (e.g., gerbers sent to JLCPCB/PCBWay), or keep the accurate prototype integration terminology.

---

## 4. On-Device Machine Learning (TinyML)

### Claim: "TinyML / AI" in Core Capabilities Pill
- **Original Locations**: `index.html` (Core Capabilities card line 5242).
- **Audit Assessment**: The hybrid neural network motor control system is simulated in MATLAB/Simulink (Deep Learning Toolbox). Edge inference deployment (TensorFlow Lite for Microcontrollers / TinyML on Cortex-M) is marked as a *future roadmap item* (deployment to TI C2000 / STM32F4) rather than current running firmware.
- **Action Taken in Code**:
  - Replaced `<span class="overview-pill">TinyML / AI</span>` with `<span class="overview-pill">Applied AI &amp; ML</span>`.
- **Review Decision Required**: Approved as Applied AI/ML; switch to TinyML once microcontroller deployment firmware is committed.

---

## 5. Ambassadorship Title Exactness

### Claim: "Google Gemini Campus Ambassador" vs "Google Student Ambassador 2026"
- **Original Locations**: Hero strip, About summary, experience list, LinkedIn cards, form options.
- **Audit Assessment**: Official Google appointment is **Google Student Ambassador 2026** (May 2026 – Present, GID: 4918), under which Google Gemini workshops and developer enablement are conducted.
- **Action Taken in Code**:
  - Elevated primary title to `"Google Student Ambassador 2026"`.
  - Qualified Gemini work as the dedicated program initiative and student enablement focus within the ambassadorship.
- **Status**: Aligned with canonical credential.
