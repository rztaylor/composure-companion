# Composure Companion commands. Run `make` to list them. Needs Node 22.18 or later.
#
# The theme is looked for beside the main checkout, so these work from a git worktree too.
# THEME=<folder> takes it from elsewhere; COMPOSURE_VAULT=<folder> installs into another test vault.

MAIN := $(shell dirname "$$(git rev-parse --path-format=absolute --git-common-dir)")
THEME ?= $(MAIN)/../Composure
export COMPOSURE_VAULT ?= $(THEME)/composure-test-vault

.DEFAULT_GOAL := help
.PHONY: help setup run build watch test check lint install clean

help: ## List the commands
	@awk 'BEGIN {FS = ":.*## "} /^[a-z-]+:.*## / {printf "  make %-10s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

setup: node_modules ## Install the dependencies, if they changed

# The commands below need this, so a fresh checkout works without `make setup` first.
node_modules: package-lock.json
	npm ci
	@touch node_modules

run: ## Install the theme and this plugin in the test vault and open it, or reload it
	@$(MAKE) --no-print-directory -C "$(THEME)" run PLUGIN="$(CURDIR)"

build: node_modules ## Check the types and bundle main.js
	@node_modules/.bin/tsc --noEmit
	@node esbuild.config.mjs production

watch: node_modules ## Rebuild main.js on every change, until stopped
	@node esbuild.config.mjs

test: node_modules ## Run the unit tests
	@node --test "test/**/*.test.ts"

check: test build ## Everything CI runs: the tests, then the build

lint: ## Run Obsidian's own lint rules (network)
	@node scripts/obsidian-lint.mjs

install: build ## Build the plugin into the test vault
	@node scripts/install-to-vault.mjs

clean: ## Remove the build and the dependencies
	rm -rf main.js node_modules
