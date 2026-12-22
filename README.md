<div align="center">

# MahaFort Guide

### Intelligent Heritage Tourism & Offline Trekking Platform

**Explore heritage. Trek intelligently. Preserve Maharashtra's legacy.**

[![Live Application](https://img.shields.io/badge/Live_Application-Explore_MahaFort-2ea44f?style=for-the-badge)](https://mahafort-guide.pages.dev/)
[![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-CI%2FCD-2088FF?style=for-the-badge&logo=githubactions&logoColor=white)](https://github.com/aniket-gawande/MAHAFORT-GUIDE/actions)

![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=flat-square&logo=express)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Cloudflare](https://img.shields.io/badge/Cloudflare-F38020?style=flat-square&logo=cloudflare&logoColor=white)
![Railway](https://img.shields.io/badge/Railway-131415?style=flat-square&logo=railway)
![PWA](https://img.shields.io/badge/Progressive_Web_App-5A0FC8?style=flat-square)
![OpenStreetMap](https://img.shields.io/badge/OpenStreetMap-7EBC6F?style=flat-square&logo=openstreetmap&logoColor=white)

**Developed by Team Arohan**

Technology Infusion Grand Challenge Asia 2026  
La Trobe University, Australia

[Live Demo](https://mahafort-guide.pages.dev/) ·
[Explore Forts](https://mahafort-guide.pages.dev/forts) ·
[Guardian](https://mahafort-guide.pages.dev/guardian/sinhagad) ·
[Bahirji AI](https://mahafort-guide.pages.dev/bahirji) ·
[Sentinel](https://mahafort-guide.pages.dev/sentinel)

</div>

---

## Overview

MahaFort Guide is an intelligent, offline-capable heritage tourism
and trekking platform designed to make Maharashtra's historic forts
more accessible, discoverable and easier to explore responsibly.

The platform combines historical knowledge, artificial intelligence,
geospatial technology, explainable trekking risk assessments,
downloadable maps and GPS-based trek tracking into a unified
digital ecosystem.

Unlike a traditional tourism information platform, MahaFort is
designed to support users throughout their entire trekking journey:
before departure, during exploration and after completion.

Its long-term vision is to create a scalable regional tourism
intelligence platform connecting trekkers, heritage enthusiasts,
tourism operators and local authorities.

---

## Table of Contents

- [The Problem](#the-problem)
- [Our Solution](#our-solution)
- [Core Features](#core-features)
- [System Architecture](#system-architecture)
- [Offline-First Architecture](#offline-first-architecture)
- [AI and Intelligence Architecture](#ai-and-intelligence-architecture)
- [Technology Stack](#technology-stack)
- [Getting Started](#getting-started)
- [Deployment](#deployment)
- [Testing and Engineering Quality](#testing-and-engineering-quality)
- [Privacy and Safety](#privacy-and-safety)
- [Commercialisation Potential](#commercialisation-potential)
- [Development Roadmap](#development-roadmap)
- [Contributing](#contributing)
- [Team Arohan](#team-arohan)

---

## The Problem

Maharashtra's forts represent an invaluable part of India's cultural,
architectural and historical heritage.

However, visitors frequently face challenges including:

- Fragmented historical and tourism information.
- Limited knowledge of trekking routes and infrastructure.
- Unreliable internet connectivity in remote areas.
- Difficulty assessing changing trekking conditions.
- Limited access to personalized trip planning.
- Difficulty retracing previously travelled paths.
- Scattered community information about trail hazards.
- Limited regional tourism and infrastructure intelligence.

Existing travel platforms often focus primarily on destination
discovery and itinerary planning.

MahaFort explores a more comprehensive approach by integrating
heritage discovery, offline trekking tools, contextual intelligence
and regional tourism insights.

---

## Our Solution

MahaFort introduces an integrated digital ecosystem supporting
three stages of a trekking journey.

| Before the Trek | During the Trek | After the Trek |
|---|---|---|
| Fort discovery | Guardian GPS tracking | Personal trek history |
| Bahirji AI assistance | Downloaded offline maps | Recorded trek statistics |
| Personalized trip planning | Backtrack reference trail | Experience sharing |
| Sentinel risk assessment | Safety information | Community hazard reporting |
| Offline pack preparation | Local trek recording | Tourism insights |

The platform prioritizes accessibility, practical innovation,
responsible exploration, offline reliability and user privacy.

---

## Core Features

### 1. Intelligent Fort Explorer

Discover Maharashtra's historic forts through a structured
regional heritage catalogue.

Capabilities include:

- Fort-specific historical information.
- District-based exploration.
- Trekking difficulty and available route information.
- Visiting information and geographical context.
- Nearby fort recommendations.
- Interactive maps.
- Historical significance and cultural information.
- Personalized trip planning.

The catalogue contains destinations with varying levels of available
information. Missing or unverified information should not be
interpreted as confirmed route or safety guidance.

[Explore Maharashtra's Forts](https://mahafort-guide.pages.dev/forts)

---

### 2. Bahirji AI — Heritage Intelligence Assistant

Named after Bahirji Naik, the renowned intelligence officer
associated with Chhatrapati Shivaji Maharaj, Bahirji AI is
MahaFort's domain-focused conversational assistant.

Bahirji is designed to provide contextual assistance using
MahaFort's heritage knowledge and available application data.

Capabilities include:

- Retrieval-augmented generation (RAG).
- Fort history and destination assistance.
- Contextual search across project knowledge.
- Fort comparisons.
- Source-referenced responses.
- Trip planning assistance.
- User personalization where supported.

Its development focuses on giving users relevant, grounded
information rather than relying solely on general-purpose
AI responses.

[Experience Bahirji AI](https://mahafort-guide.pages.dev/bahirji)

---

### 3. MahaFort Sentinel — Explainable Risk Intelligence

Sentinel provides structured pre-trek risk assessments using
available environmental information, trek characteristics
and user-provided details.

Assessment inputs may include:

- Trekking route and difficulty.
- Weather information.
- Departure time and available daylight.
- Expected trek duration.
- Trekking experience.
- Group size.
- Safety preparedness.
- Available advisories.

Sentinel emphasizes explainable assessments by identifying
contributing factors and supporting comparisons between
different trek plans.

Its outputs are decision-support estimates, not scientifically
validated accident probabilities or guarantees of safety.

[Explore MahaFort Sentinel](https://mahafort-guide.pages.dev/sentinel)

---

### 4. MahaFort Guardian — Live Trek Companion

Guardian transforms MahaFort into a GPS-based trekking companion.

Capabilities include:

- Live device geolocation.
- Recorded GPS breadcrumb trails.
- Distance and elapsed-time tracking.
- Movement and elevation statistics where available.
- Trek start, pause, resume and completion controls.
- Local session persistence.
- Downloaded map integration.
- GPS accuracy indication.
- Clearly labeled simulation mode for testing.

Guardian is designed around local recording so that core trekking
functionality can operate independently of continuous cloud access.

Browser-based location tracking may be interrupted when the device
is locked, the browser is suspended or location permissions are
unavailable.

[Launch Guardian](https://mahafort-guide.pages.dev/guardian/sinhagad)

---

### 5. MahaFort Backtrack — Recorded Return Trail

Backtrack helps trekkers reference previously recorded GPS
positions while returning from a trek.

It uses the user's actual recorded trail rather than generating
an unverified return route.

Capabilities include:

- Recorded breadcrumb visualization.
- Previously recorded waypoint referencing.
- Current location and GPS accuracy information.
- Integration with Guardian's trek session.
- Downloaded map support where available.

Advanced trail matching, deviation detection and return-duration
estimation are part of the continuing development roadmap.

Backtrack is an orientation tool, not a guarantee that a previously
travelled path remains accessible or safe.

---

### 6. Offline Expedition Packs

MahaFort addresses connectivity limitations through downloadable
fort-specific offline packs.

Available pack contents may include:

- Geographical reference maps.
- Fort and base village information.
- Available trekking route descriptions.
- Historical information.
- Safety checklists.
- Emergency contact information.
- Saved itineraries.
- Cached forecasts and advisories.

Offline storage is supported through browser-based persistence
and Progressive Web App infrastructure.

Cached weather and advisories are explicitly treated as snapshots,
not live updates.

[Open Offline Packs](https://mahafort-guide.pages.dev/offline)

---

### 7. Swarajya Campaign Map

An interactive historical visualization connecting forts,
historical campaigns and significant events.

The map provides a geographical perspective on Maharashtra's
heritage through:

- Historical timeline exploration.
- Fort locations.
- Campaign visualization.
- Contextual historical information.

[Explore the Campaign Map](https://mahafort-guide.pages.dev/swarajya-map)

---

### 8. Intelligent Trip Planner

Plan fort exploration through a structured trip planning workflow.

Features include:

- Destination selection.
- Multi-destination itineraries.
- Trip duration and route planning.
- Budget considerations.
- Personalized preferences.
- Trek preparation checklists.
- Sentinel integration.
- Itinerary export and offline preparation.

[Create a Trip](https://mahafort-guide.pages.dev/trip-planner)

---

### 9. Community Hazard Reporting

MahaFort supports community feedback and reporting of
observed trekking and infrastructure issues.

Potential report categories include:

- Damaged pathways.
- Blocked access.
- Slippery sections.
- Infrastructure damage.
- Waste accumulation.
- Other observed trail hazards.

Community reports must be distinguished from verified official
notices and reviewed before being treated as authoritative.

---

## System Architecture

MahaFort follows a modular full-stack architecture combining
a responsive web application, offline persistence, backend
services, geospatial functionality and AI-assisted information
retrieval.

```mermaid
flowchart TD
    U[End Users] --> F[React Progressive Web Application]

    F --> EX[Fort Explorer]
    F --> TP[Trip Planner]
    F --> G[Guardian Live Trek]
    F --> S[Sentinel]
    F --> AI[Bahirji AI]

    G --> GPS[Device Geolocation]
    G --> BT[Backtrack]
    G --> OM[Downloaded Maps]

    F --> SW[Service Worker]
    SW --> C[Application Cache]

    G --> IDB[(IndexedDB)]
    OM --> IDB
    BT --> IDB

    F --> API[Node.js / Express Backend]

    API --> DB[(MongoDB Atlas)]
    API --> FD[Fort Knowledge Dataset]
    API --> AIS[AI and Retrieval Services]
    API --> W[Weather and Advisory Sources]

    AIS --> FD
    S --> API
```

---

## Offline-First Architecture

MahaFort uses an offline-first approach for selected core
trekking workflows.

```mermaid
flowchart LR
    A[Select Fort] --> B[Download Trek Pack]
    B --> C[(Local Browser Storage)]
    C --> D[Start Guardian]
    D --> E[Device GPS Recording]
    E --> F[Recorded Trail]
    F --> G[Backtrack Reference]
    G --> H[Complete Trek]
```

### Offline usage

1. Open MahaFort while connected to the internet.
2. Select a fort.
3. Open Guardian or the fort's offline pack.
4. Download the required trekking resources.
5. Wait for offline readiness confirmation.
6. Enable supported device location services.
7. Start a trek.

Downloaded resources remain associated with the same browser
and device, subject to browser storage policies.

Offline maps do not automatically imply verified trail
geometry or continuous background navigation.

---

## AI and Intelligence Architecture

Bahirji follows a knowledge-grounded approach to conversational
assistance.

```mermaid
flowchart TD
    Q[User Question] --> I[Context and Intent Processing]
    I --> R[Knowledge Retrieval]
    R --> K[Fort Knowledge Sources]
    K --> CTX[Relevant Retrieved Context]
    CTX --> LLM[Language Model]
    LLM --> ANS[Grounded Response]
    ANS --> SRC[Available Source References]
```

### Design principles

- Domain-focused knowledge retrieval.
- Relevant context selection.
- Source attribution.
- User-level data isolation.
- Efficient response generation.
- Explicit handling of unavailable information.
- Deterministic calculations for numerical trek statistics.
- No reliance on an LLM to invent navigation routes.

---

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React.js |
| Styling | Tailwind CSS, CSS |
| Backend | Node.js, Express.js |
| Cloud Database | MongoDB Atlas |
| Fort Knowledge | Structured JSON data |
| Artificial Intelligence | LLM integration and RAG |
| Mapping | Leaflet and OpenStreetMap |
| Device Location | Browser Geolocation API |
| Offline Persistence | IndexedDB |
| Application Caching | Service Workers |
| Application Architecture | Progressive Web App |
| Frontend Hosting | Cloudflare Pages |
| Backend Hosting | Railway |
| Version Control | Git and GitHub |
| CI/CD | GitHub Actions |

---

## Deployment Architecture

```mermaid
flowchart TD
    DEV[Development Team] --> GH[GitHub Repository]
    GH --> CI[GitHub Actions]
    CI --> QA[Build and Quality Checks]
    QA --> CF[Cloudflare Pages]
    GH --> RW[Railway Backend Deployment]

    USER[Web and Mobile Users] --> CF
    CF --> RW
    RW --> MDB[(MongoDB Atlas)]
    RW --> EXT[External Data and AI Services]
```

### Production services

| Service | URL |
|---|---|
| Frontend | https://mahafort-guide.pages.dev/ |
| Backend | https://mahafort-guide-production.up.railway.app/ |
| Repository | https://github.com/aniket-gawande/MAHAFORT-GUIDE |
| CI/CD | https://github.com/aniket-gawande/MAHAFORT-GUIDE/actions |

---

## Getting Started

### Prerequisites

- Node.js — use the version supported by the repository.
- npm.
- Git.
- MongoDB Atlas or a suitable MongoDB environment for
  database-backed functionality.
- External provider credentials for configured AI and
  other optional integrations.

### 1. Clone the repository

```bash
git clone https://github.com/aniket-gawande/MAHAFORT-GUIDE.git

cd MAHAFORT-GUIDE
```

### 2. Install backend dependencies

```bash
cd backend
npm ci
```

### 3. Configure backend environment variables

Create a local `.env` file using the repository's environment
template and configuration requirements.

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
```

Configure the applicable authentication, AI, email and other
integration credentials required by the current implementation.

Never commit actual credentials or production secrets.

### 4. Start the backend

```bash
npm start
```

### 5. Install frontend dependencies

Open a second terminal from the repository root.

```bash
cd frontend
npm ci
```

### 6. Configure the frontend

Use `frontend/.env.example`, where available, to determine
the required environment variables.

Configure the frontend to use the local backend.

### 7. Start the frontend

```bash
npm start
```

### 8. Create a production build

```bash
cd frontend
npm run build
```

The React production build is generated in the `build/`
directory under the existing Create React App architecture.

Consult the current package scripts and repository
configuration before changing build or deployment settings.

---

## Testing and Engineering Quality

MahaFort's engineering approach emphasizes:

- Modular architecture.
- Reusable components.
- Separation of concerns.
- Secure API design.
- Deterministic geospatial calculations.
- Error handling and graceful degradation.
- Offline persistence.
- GPS data validation.
- Automated testing.
- Continuous integration.
- Production deployment verification.

### Testing priorities

| Area | Validation |
|---|---|
| Frontend | Components and user workflows |
| Backend | API behavior and authorization |
| AI | Retrieval relevance and grounded responses |
| GPS | Coordinate filtering and distance calculations |
| Offline | Downloaded resources and session recovery |
| Geospatial | Recorded trail visualization |
| Security | Authentication and user-level isolation |
| Deployment | Production build and service availability |

See the repository's test scripts and GitHub Actions workflows
for the latest test status.

---

## Privacy and Safety

MahaFort is designed to support responsible exploration.

Important principles include:

- Explicit permission for device location access.
- Privacy-conscious handling of recorded GPS information.
- Controlled access to personal trek data.
- Secure handling of API credentials.
- Clear differentiation between real and simulated GPS data.
- Explicit identification of cached information.
- Distinction between community reports and official notices.
- Transparent identification of missing and uncertain information.

MahaFort is a decision-support and heritage exploration platform.

It does not guarantee trekking safety, replace verified navigation
equipment, provide professional rescue services or certify
real-time trail accessibility.

Users should follow official guidance, local access restrictions
and appropriate trekking precautions.

---

## Commercialisation Potential

MahaFort's long-term product strategy explores three
potential customer segments.

### B2C — Trekkers and Heritage Enthusiasts

- Premium personalized trek planning.
- Advanced personal trek analytics.
- Extended offline capabilities.
- Heritage exploration experiences.

### B2B — Tourism Operators and Trek Organizers

- Customized trekking itineraries.
- Digital expedition preparation.
- Group trek management.
- Operator-specific tourism information.
- Tourism analytics and reporting.

### B2G — Local Authorities and Tourism Departments

- Aggregated tourism activity insights.
- Infrastructure issue reporting.
- Regional tourism planning support.
- Digital heritage information management.
- Advisory and issue management dashboards.

The proposed business models are future commercialisation
opportunities, not claims of existing paid customers,
government partnerships or validated market adoption.

An initial pilot with local trekking organizations and tourism
stakeholders would help evaluate adoption, reliability,
operational value and willingness to pay.

---

## Development Roadmap

### Core Platform

- [x] Fort exploration and heritage knowledge
- [x] Interactive Swarajya campaign map
- [x] Intelligent trip planning
- [x] Bahirji AI assistant
- [x] Sentinel pre-trek assessment
- [x] Downloadable offline packs
- [x] Guardian live trek interface
- [x] GPS breadcrumb recording
- [x] Basic Backtrack reference mode
- [x] Cloud-based deployment
- [x] GitHub Actions integration

### Advanced Development

- [ ] Advanced Backtrack trail matching and deviation detection
- [ ] Sentinel 2.0 dynamic trek risk intelligence
- [ ] SafeCircle trusted-contact check-ins
- [ ] Context-aware Bahirji live trek assistance
- [ ] Expanded community hazard intelligence
- [ ] MahaFort Trek Passport
- [ ] Regional Tourism Command Center
- [ ] Expanded multilingual and accessibility support
- [ ] Broader field testing and route verification
- [ ] Tourism operator and stakeholder pilot programmes

This roadmap is maintained as development progresses.

---

## Project Vision

MahaFort aims to evolve into an intelligent regional
heritage tourism ecosystem combining:

```mermaid
flowchart TD
    M[MahaFort Smart City]

    M --> H[Heritage Digitization]
    M --> T[Intelligent Trekking]
    M --> A[Artificial Intelligence]
    M --> O[Offline Accessibility]
    M --> S[Regional Tourism Intelligence]

    T --> G[Guardian]
    T --> B[Backtrack]
    T --> SE[Sentinel]

    A --> BA[Bahirji AI]

    O --> P[Offline Expedition Packs]

    S --> C[Future Tourism Command Center]
```

The long-term objective is to support responsible tourism,
digital heritage preservation, practical trekking assistance
and evidence-informed regional tourism development.

---

## Contributing

Contributions that improve the platform's reliability,
historical accuracy, accessibility and practical impact
are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Implement and test your changes.
4. Commit with a meaningful message.
5. Submit a pull request.

```bash
git checkout -b feature/your-feature

git add .

git commit -m "feat: describe your improvement"

git push origin feature/your-feature
```

When contributing fort information or geographical data:

- Provide reliable sources.
- Respect applicable data and artwork licences.
- Avoid fabricated route coordinates.
- Clearly identify unverified information.
- Protect sensitive user information.

---

## Team Arohan

MahaFort Guide is developed by **Team Arohan**.

The project brings together software engineering, artificial
intelligence, cloud computing, geospatial technology and
heritage tourism research.

Project repository:

https://github.com/aniket-gawande/MAHAFORT-GUIDE

### Competition

**Technology Infusion Grand Challenge Asia 2026**

La Trobe University, Australia.

- [Technology Infusion Grand Challenge](https://www.latrobe.edu.au/grandchallenge)
- [Centre for Technology Infusion](https://www.latrobe.edu.au/research/centres/cti)

---

## Acknowledgements

MahaFort acknowledges the open-source communities and
technologies supporting its development.

- React
- Node.js
- Express.js
- MongoDB
- Leaflet
- OpenStreetMap contributors
- Cloudflare
- Railway
- GitHub

Mapping data and other third-party resources remain subject
to their respective attribution and licensing requirements.

[OpenStreetMap Attribution](https://www.openstreetmap.org/copyright)

---

<div align="center">

## Built for Heritage. Engineered for Exploration.

**MahaFort Guide — Where Heritage Meets Intelligence**

Developed with passion by Team Arohan, India.

[Explore MahaFort](https://mahafort-guide.pages.dev/)

If you find this project valuable, consider giving the
repository a star.

</div>
