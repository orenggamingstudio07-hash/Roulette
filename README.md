# Monte Carlo VIP — American Roulette

A full-stack **American Roulette (38-pocket, `0` & `00`)** platform featuring a luxury casino player UI, an operations & risk admin dashboard, and a cryptographically Provably Fair Java Spring Boot backend.

## Architecture

- **`backend/`** — Java 21 / Spring Boot 4.2.0, Spring Data JPA, H2 in-memory database, Bean Validation.
  - Canonical 38-pocket American wheel (`0`, `00`, `1–36`) in [`AmericanWheel.java`](backend/src/main/java/com/casino/roulette/engine/AmericanWheel.java).
  - Provably Fair RNG using `SecureRandom` server seeds, SHA-256 pre-spin commitments, and `HMAC-SHA256` with rejection sampling in [`ProvablyFairRng.java`](backend/src/main/java/com/casino/roulette/engine/ProvablyFairRng.java) to eliminate modulo bias.
  - Complete bet validation & settlement for Straight (`35:1`), Split (`17:1`), Street (`11:1`), Corner (`8:1`), Top Line / Basket `0-00-1-2-3` (`6:1`), Six Line (`5:1`), Column & Dozen (`2:1`), and Even-Money outside bets (`1:1`).
- **`frontend/`** — React + Vite + Tailwind CSS v4 luxury player table (`http://localhost:5173`).
  - Animated SVG American wheel & counter-rotating ivory ball landing on the exact winning pocket.
  - Full interactive betting felt with hover-highlighted inside/outside bet hotspots, Call Bets, casino chip rack, undo/clear/2x/rebet controls, Web Audio API sound effects, and Provably Fair verification modal.
- **`admin/`** — React + Vite + Tailwind CSS v4 operations & risk console (`http://localhost:5174`).
  - Live GGR, Handle, Actual vs Theoretical RTP (94.74%), outcome color distribution, 38-pocket heatmap, expandable round/seed audit log, player bankroll/status controls, and live table limits configuration.

## Running Locally

1. **Start Backend** (port `8080`):
   ```powershell
   cd backend
   .\mvnw.cmd spring-boot:run
   ```
2. **Start Player Frontend** (port `5173`):
   ```powershell
   cd frontend
   npm run dev
   ```
3. **Start Admin Dashboard** (port `5174`):
   ```powershell
   cd admin
   npm run dev
   ```
