# CaféIQ development record

**Date:** 29 November 2026  
**Data note:** Analytics, training data, and sample comments are simulated. Orders and feedback entered through the customer page are saved as submissions in SQLite.

## Changed files

- `frontend/src/App.tsx` — routed Orders to the existing component and connected the other page views.
- `frontend/src/components/layout/Sidebar.tsx`, `Topbar.tsx` — clearer module names while retaining existing navigation keys.
- `frontend/src/pages/Orders.tsx` — read-only, auto-refreshing view of customer orders from SQLite.
- `frontend/src/pages/ModulePage.tsx` — sales, inventory, forecasting, sentiment, advisor, and settings views.
- `frontend/customer.html`, `frontend/src/customer-main.tsx`, `frontend/src/pages/CustomerPage.tsx`, `frontend/src/customer.css` — a separate customer-facing ordering and feedback page at `/customer.html`.
- `frontend/src/App.css` — styling for new module screens, consistent with the existing dark theme.
- `frontend/vite.config.ts` — local `/api` proxy.
- `main.py` — FastAPI endpoints, shared SQLite order/feedback/notification storage, menu and price validation, synthetic-data ML models, and transparent advisor rules.
- `requirements.txt` — Python backend dependencies.
- `render.yaml` — Render static frontend and API deployment blueprint.

## Features

- Existing Orders placeholder bug: `Orders` was imported but unused, and the app routed every non-Overview page to a placeholder. It now renders the existing Orders module.
- Orders are created from the customer website only. The staff Orders page is read-only and refreshes from SQLite every three seconds.
- Customer order and feedback submissions create persistent notification rows in the same SQLite database. The staff app polls every 2.5 seconds, queues pop-up alerts for new unread notifications, shows retained history in the bell, and lets staff mark entries read without deleting them.
- Customer feedback is classified when submitted; the saved sentiment label and model confidence are displayed with each read-only feedback entry.
- Inventory levels and café settings save in browser storage. Analytics figures are clearly marked simulated.
- Customers can browse the same server-provided menu as staff, build a quantity-based pickup order, submit a star rating and comment, and optionally link feedback to the completed order ID. Submissions use the same SQLite database as manager order/feedback views.
- Demand forecast trains scikit-learn `RandomForestRegressor` on 730 reproducible synthetic daily records. No accuracy score is claimed.
- Customer feedback is classified at submission with TF-IDF and Logistic Regression trained on labeled synthetic café comments; the staff view shows the saved model label and probability, not measured accuracy.
- Advisor uses explicit metric-based rules. It is not generative AI. No external generative AI API or secret key is configured.
- Render free tier blueprint is prepared. Its API filesystem is ephemeral, so SQLite orders may reset when the free service restarts or redeploys. Render free web services can sleep after 15 idle minutes and take about a minute to wake.

## Dependencies

- Added `uvicorn[standard]==0.34.0` to `requirements.txt` and installed it into the existing `.venv` after discovering it was missing.
- Existing React, TypeScript, Vite, Recharts, FastAPI, Pandas, NumPy, and scikit-learn dependencies were reused.

## Verification and fixes

- Initial frontend build failed because the imported Orders component was unused, plus unused imports. Connected the component and removed unused imports.
- React lint then found a state reset effect and `Date.now()` in the order handler. Removed the unnecessary effect and used an event-state counter.
- `npm run lint` passes.
- `npm run build` passes. Vite reports a 665 kB JavaScript chunk warning, mainly due to charting dependencies; the build succeeds.
- Staff notifications are stored with orders and feedback, polled across pages/sessions, shown as pop-ups, and retained in history with a mark-read state. `npm run lint` and `npm run build` pass after the change.
- The dual-page build produces both `dist/index.html` (manager dashboard) and `dist/customer.html` (customer portal). Local paths are `/` and `/customer.html`.
- Verified order creation with server-checked menu prices, feedback submission linked to the order, and feedback readback using an isolated temporary SQLite database; no test submissions were added to the project database. The live API serves 10 menu items and the Vite `/api/menu` proxy returns 200.
- Added `CAFEIQ_DB_PATH` so the SQLite file location can be configured without changing code.
- Isolated SQLite flow check confirmed order and feedback submissions each create retained notifications; marking one read changes its read state without removing it from history.
- The manager Orders and Feedback views contain no order-creation, status-edit, or feedback-submission controls; both refresh from the database every three seconds.
- Live local checks returned 200 for the customer page and notification endpoint through both the API and Vite proxy.
- Started the local frontend at `http://127.0.0.1:5174/` and API at `http://127.0.0.1:8000/`.
- HTTP checks returned 200 for the frontend, `/api/health`, and the Vite-proxied `/api/health`.
- Live API checks returned Random Forest forecasts and TF-IDF/LogisticRegression sentiment output. The advisor returned arithmetic-consistent advice (₹42,850 ÷ 284 = ₹150.88 average order value).
- FastAPI's optional `TestClient` could not run because `httpx2` is not installed; live HTTP checks were used instead.
- The browser automation could not verify the current Chrome URL, so no visual browser or human verification is claimed.

## AI integrity record

- AI tool: Codex, used to inspect and modify the project from the user's task instructions.
- Training data and prompts: no external customer data or generative-AI prompt was used. The demand training data is generated by a fixed formula with random seed 42. Sentiment training examples are synthetic, manually labeled strings in `main.py`.
- Actual model outputs: Random Forest predictions and TF-IDF/LogisticRegression sentiment labels/probabilities are produced at API request time. No model accuracy or customer feedback is fabricated; submitted comments are stored separately from synthetic training examples.
- Business advisor: deterministic rules in `main.py`, labeled as such in the interface.
- Human verification/corrections: none completed in this work session; visual confirmation by the project owner remains outstanding.

## Remaining limitations

- No public website URL yet. The project directory has no Git repository or deployment remote, and no hosting account/repository is connected. Render requires a Git-connected repository to deploy; the blueprint is ready once the project is connected.
- SQLite is suitable for the local/course demonstration; Render's free service filesystem is ephemeral. Use a persistent database if order retention across restarts matters.
- Orders created while the API is offline exist only for the current frontend session.
- AI Business Advisor is not a generative AI integration; it is an explainable rules engine.

## Deployment preparation (30 November 2026)

- Added staff-only Basic authentication to order, feedback, and notification read/update endpoints. Customer menu, order submission, and feedback submission remain public. The staff page asks for the password at runtime and holds it only in the browser tab session.
- Render configuration declares `CAFEIQ_STAFF_PASSWORD` as a dashboard-supplied secret. Local development uses a local-only fallback; Render refuses staff reads until the secret is configured.
- Added a root `.gitignore` to exclude SQLite databases, environment files, Python virtual environments, caches, and frontend build/dependency folders. The actual `cafeiq.sqlite3` customer/staff data is not intended for source control.
- No dependency changes for this preparation.
- Frontend lint/build and backend syntax checks pass after the security wiring. No endpoint integration retest has yet been run after this patch.
- Deployment remains pending: the connected GitHub account has no accessible repositories and the project has no remote; the connected Render workspace has no services. A private source repository must be created/provided before code can be pushed and a Render plan reviewed.
