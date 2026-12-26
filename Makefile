.PHONY: ci lint lint-fix format format-check typecheck test build manuscript

ci: lint format-check typecheck test build

# Import a frozen Yarnomancy edition using the downloader shipped with the game.
manuscript:
	@test -n "$$EDITION" || { echo "Usage: make manuscript EDITION=homeomorph-act-one-v1" >&2; exit 2; }
	@$(if $(SULION_PTY_ID),with-cred --) sh -ec '\
		export YARNOMANCY_TOKEN="$${AHARA_API_KEY:?Missing AHARA_API_KEY}"; \
		exec node frontend/node_modules/@yarnomancy/campaign/export.mjs \
			https://api.yarnomancy.ahara.io/mcp "$$EDITION" the-campaign-as-played \
			frontend/src/content/homeomorph.yarn'

lint:
	cd frontend && pnpm exec eslint .

lint-fix:
	cd frontend && pnpm exec eslint . --fix

format:
	cd frontend && pnpm exec prettier --write . ../docs ../README.md ../AGENTS.md ../CLAUDE.md ../CHANGELOG.md ../platform.yml ../.github

format-check:
	cd frontend && pnpm exec prettier --check . ../docs ../README.md ../AGENTS.md ../CLAUDE.md ../CHANGELOG.md ../platform.yml ../.github

typecheck:
	cd frontend && pnpm exec tsc -b

test:
	cd frontend && pnpm exec vitest run

build:
	cd frontend && pnpm run build
