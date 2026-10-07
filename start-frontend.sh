#!/bin/bash

# FableChat frontend launcher

set -e

echo "=== FableChat frontend ==="
echo ""

if ! command -v node &> /dev/null; then
    echo "Error: Node.js was not found. Install it from https://nodejs.org/."
    exit 1
fi

cd personachat

if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    pnpm install
fi

echo "Starting the frontend on port 3020..."
echo ""
pnpm dev
