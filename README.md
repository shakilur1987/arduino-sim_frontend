# BD Engineering Lab — Arduino Simulator (Frontend)

A browser-based Arduino and electronics simulation project under development by BD Engineering Lab.

The goal is to make hands-on electronics learning more accessible by letting learners experiment with a virtual Arduino workspace in the browser, without needing physical components for every early-stage experiment.

> **Project status:** Early-stage prototype. Features and APIs are still changing. This repository contains the frontend only; running the compile-and-run workflow also requires the companion compiler backend.

## Current prototype

The current frontend includes:

- An Arduino Uno visual board.
- An interactive breadboard workspace.
- A draggable LED component with placement feedback.
- A Monaco-based C code editor.
- Canvas zoom and pan controls.
- AVR instruction execution using `avr8js` after compiled Intel HEX is received.
- A basic LED state display driven by the simulated ATmega328P port state.

The current implementation is a proof of concept, not yet a complete electrical circuit simulator. Component connectivity, circuit behavior, and supported hardware are limited.

## Technology

- [Next.js](https://nextjs.org/) 16
- [React](https://react.dev/) 19
- [TypeScript](https://www.typescriptlang.org/)
- [Monaco Editor](https://microsoft.github.io/monaco-editor/)
- [avr8js](https://github.com/wokwi/avr8js)
- [Tailwind CSS](https://tailwindcss.com/) 4

## Requirements

- Node.js (use a current LTS release)
- npm
- The companion compiler backend for the compile-and-run feature

## Run the frontend locally

1. Clone this repository:

   ```bash
   git clone https://github.com/shakilur1987/arduino-sim_frontend.git
   cd arduino-sim_frontend
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000).

## Compiler backend

The current `Run Code` implementation sends the source code to:

```text
POST http://localhost:5000/compile
Content-Type: application/json

{ "code": "..." }
```

The frontend expects a JSON response containing a success flag and compiled Intel HEX text. Therefore, the compile-and-run workflow will not work unless a compatible compiler backend is running locally at that address. The frontend API URL is currently hard-coded in `app/page.tsx`; configurable deployment settings are a planned improvement.

Do not expose private server credentials, API keys, or environment files when configuring a deployment.

## Roadmap

Planned areas of development include:

- More reliable component placement and electrical connection logic.
- Additional components such as resistors, push buttons, and buzzers.
- A more complete circuit simulation model.
- Serial monitor and project save/load features.
- Additional microcontroller and sensor support, subject to feasibility.
- Improved documentation, tests, and contributor workflows.

Roadmap items are plans, not currently released features.

## Contributing

This project is in an early development stage. Issues, bug reports, and constructive suggestions are welcome.

Before opening a pull request:

1. Describe the problem or proposed change.
2. Keep changes focused and explain how they were tested.
3. Do not include secrets, credentials, or unrelated generated files.

## License

This project is released under the MIT License. See [LICENSE](./LICENSE) for details.

## Project links

- Live frontend preview: https://arduino-sim-frontend.vercel.app/
- Source code: https://github.com/shakilur1987/arduino-sim_frontend

The live preview may not provide the complete compile-and-run experience while the compiler backend is not configured for the deployed environment.
