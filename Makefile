.DEFAULT_GOAL := help

# ── Config ────────────────────────────────────────────────────────────────────
PORT        ?= 3000
DATA_PATH   ?=
JOHRI_CONFIG ?=

# Build the env flags passed to Next.js
ENV_FLAGS =
ifneq ($(DATA_PATH),)
  ENV_FLAGS += DATA_PATH=$(DATA_PATH)
endif
ifneq ($(JOHRI_CONFIG),)
  ENV_FLAGS += JOHRI_CONFIG=$(JOHRI_CONFIG)
endif
ifneq ($(PORT),3000)
  ENV_FLAGS += PORT=$(PORT)
endif

# ── Targets ───────────────────────────────────────────────────────────────────

.PHONY: help
help:
	@echo ""
	@echo "  Johri — Jewelry Tracker"
	@echo ""
	@echo "  Usage:"
	@echo "    make dev          Start development server (hot reload)"
	@echo "    make start        Build and start production server"
	@echo ""
	@echo "  Options (pass as make args):"
	@echo "    PORT=4000                     Custom port (default: 3000)"
	@echo "    DATA_PATH=/path/to/data       Path to data directory"
	@echo "    JOHRI_CONFIG=/path/to/johri.yaml  Path to config file"
	@echo ""
	@echo "  Examples:"
	@echo "    make dev"
	@echo "    make dev DATA_PATH=~/my-jewellery-data"
	@echo "    make dev JOHRI_CONFIG=~/johri.yaml PORT=4000"
	@echo "    make start"
	@echo "    make start JOHRI_CONFIG=~/johri.yaml"
	@echo ""

.PHONY: install
install: node_modules

node_modules: package.json
	npm install
	@touch node_modules

.PHONY: dev
dev: install
	$(ENV_FLAGS) npm run dev -- --port $(PORT)

.PHONY: build
build: install
	$(ENV_FLAGS) npm run build

.PHONY: start
start: build
	$(ENV_FLAGS) npm run start -- --port $(PORT)

.PHONY: clean
clean:
	rm -rf .next

.PHONY: clean-all
clean-all: clean
	rm -rf node_modules
