.DEFAULT_GOAL := help

# ── Config ────────────────────────────────────────────────────────────────────
PORT         ?= 3000
DATA_PATH    ?=
JOHRI_CONFIG ?=

# Resolve which data directory to initialise
# Priority: DATA_PATH > JOHRI_CONFIG (if it's a dir) > ./data
ifeq ($(DATA_PATH),)
  INIT_DIR = $(if $(JOHRI_CONFIG),$(JOHRI_CONFIG),$(CURDIR)/data)
else
  INIT_DIR = $(DATA_PATH)
endif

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
	@echo "    make init         Initialise an empty data directory"
	@echo "    make dev          Start development server (hot reload)"
	@echo "    make start        Build and start production server"
	@echo ""
	@echo "  Options (pass as make args):"
	@echo "    PORT=4000                         Custom port (default: 3000)"
	@echo "    DATA_PATH=/path/to/data           Path to data directory"
	@echo "    JOHRI_CONFIG=/path/to/dir-or-file JOHRI_CONFIG env var"
	@echo ""
	@echo "  Examples:"
	@echo "    make init DATA_PATH=~/my-jewellery"
	@echo "    make dev  DATA_PATH=~/my-jewellery"
	@echo "    make dev  JOHRI_CONFIG=~/my-jewellery PORT=4000"
	@echo "    make start DATA_PATH=~/my-jewellery"
	@echo ""

.PHONY: init
init:
	@echo "Initialising data directory: $(INIT_DIR)"
	@mkdir -p "$(INIT_DIR)/articles"
	@if [ ! -f "$(INIT_DIR)/prices.ledger" ]; then \
		printf '# Gold price history\n# Format: P YYYY/MM/DD HH:MM:SS METAL PRICE_PER_GRAM INR\n#\n# Example:\n# P 2025/06/17 00:00:00 GOLD 10000 INR\n# P 2025/06/17 00:00:00 SILVER 100 INR\n# P 2025/06/17 00:00:00 PLATINUM 3000 INR\n# P 2025/06/17 00:00:00 DIAMOND 500000 INR\n' > "$(INIT_DIR)/prices.ledger"; \
		echo "  Created prices.ledger"; \
	else \
		echo "  prices.ledger already exists — skipped"; \
	fi
	@echo "  Done. Add articles as YAML files in $(INIT_DIR)/articles/"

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
