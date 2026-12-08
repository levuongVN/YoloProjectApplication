# TomatoCare AI – Agent Rules

## Workspace

- This directory is the single monorepo root. Never create a nested `YoloProjectApplication` or a second Git repository.
- Keep frontend, backend, model tooling, SQL, documentation, tests and scripts inside this workspace.
- Reuse existing files and preserve working code and user changes.
- Use relative paths in code, scripts and documentation. Never commit secrets, `.env` files, model weights or machine-specific paths.

## Required stack and boundaries

- Frontend: React, Vite, TypeScript, Tailwind CSS, shadcn/ui Radix components adapted to project tokens, React Router, Axios, TanStack Query, Lucide, Recharts and Motion.
- Backend: ASP.NET Core Web API on .NET 10 LTS, EF Core, Npgsql, REST, OpenAPI/Swagger and Supabase-compatible JWT validation.
- AI: ASP.NET Core runs the official YOLO26-M FP32 artifact through Microsoft ONNX Runtime CPU. Validate artifact identity and tensor metadata at startup. Python and Ultralytics are optional parity tools.
- Runtime flow: React -> .NET API + ONNX Runtime. Production defaults to ONNX and fails closed if the model is unavailable.
- Supabase provides PostgreSQL, Auth and private Storage. Never expose a service-role/secret key in frontend code.
- Keep the architecture layered but pragmatic. Do not add Kubernetes, Redis, queues or unrelated infrastructure.

## Product and data safety

- The UI is Vietnamese; code identifiers are English.
- Mock predictions must be explicitly labelled `Chế độ mô phỏng – chưa sử dụng AI thật`.
- Never invent accuracy, user counts, production statistics or medical/agronomic claims.
- Disease guidance comes from reviewed database content with sources, never generated at prediction time.
- Guest images are not persisted without explicit consent.
- Keep the active recognition file in React memory. Each image element owns and revokes its object URL. A reload opens the empty result screen.
- Use the shared response schema for mock and API mode. Add a contract test when changing it and update `docs/API.md`.
- Enforce ownership and Admin authorization in the .NET API even when the database connection can bypass RLS.
- Enable RLS on exposed tables, grant least privilege and use `auth.uid()` ownership checks. Roles must come from trusted app metadata/server-side data, not editable user metadata.
- Supabase SQL migrations in `database/supabase/migrations` own the PostgreSQL schema. ASP.NET Core supplies the verified user subject to its dedicated PostgreSQL session. Keep direct browser grants closed on business tables and use the private Storage API through .NET.
- Bind private requests and callbacks to the initiating account. Storage maintenance uses the same prediction advisory lock as save/delete and a separate local maintenance credential.

- Admin routes must use the server profile and the Admin policy. Keep admin cache scoped to the initiating account and admin feedback limited to metadata. Report saved images separately from detections and label time ranges for aggregates.

## Frontend design reference

- Use `references/tomatocare_ai_phase_2_frontend_demo.tsx` as the official visual reference. Follow the Phase 2.1 design and the Phase 2.2 refinements in `docs/UI_REDESIGN.md` and `docs/UI_POLISH.md`.
- Keep the reference outside the application bundle. Reuse its visual assets and interaction patterns within the existing React Router, service and validation layers.
- Distinguish reference photographs, processed samples and the illustrative 3D inspector. Record authors, sources and licenses in `docs/IMAGE_SOURCES.md`. API mode uploads sample bytes and uses the service response and confidence status.

## Quality gates

- Before changing code, inspect the repository and relevant documentation.
- After each phase, run the relevant build, lint and tests. Never claim completion while known errors remain.
- Frontend checks: `npm ci`, `npm run lint`, `npm run build`, `npm test`, and `npm run test:e2e` with Chromium.
- Maintain `README.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/API.md`, `docs/AI_INTEGRATION.md`, `docs/TASKS.md` and `docs/DECISIONS.md`.
- Local defaults: frontend 5173, backend HTTP 5080 bound to localhost. Document any fallback port.
- Keep dedicated regression evidence in the relevant phase folder. Use the locked splits for AI integration checks and record sample SHA-256. Technical image fixtures are for software regression. Use scoped synthetic or temporary data for load, storage and role tests. Mark unverified cases explicitly.

- Docker production-like local runs separately on 5196 by default. Keep backend private, mount the official artifact read-only, and persist the Data Protection key ring outside the container. Follow `docs/DOCKER_GUIDE.md`.
