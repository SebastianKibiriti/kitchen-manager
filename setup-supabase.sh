#!/bin/bash

# Kitchen Manager - Supabase Automated Setup Script
# This script automates the entire Supabase setup process

set -e

echo "╔═══════════════════════════════════════════════════════════════════════╗"
echo "║                  Kitchen Manager - Supabase Setup                    ║"
echo "╚═══════════════════════════════════════════════════════════════════════╝"
echo

# Check if Supabase CLI is installed
if ! command -v supabase &> /dev/null; then
    echo "❌ Supabase CLI not found. Installing..."
    brew install supabase/tap/supabase
fi

echo "✅ Supabase CLI v$(supabase --version)"
echo

# Step 1: Initialize project
read -p "Step 1: Initialize Supabase locally? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    supabase init
    echo "✅ Supabase initialized"
fi

echo

# Step 2: Link to project
read -p "Step 2: Link to your Supabase project? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    read -p "Enter your Supabase Project ID: " PROJECT_ID
    
    if [ -z "$PROJECT_ID" ]; then
        echo "❌ Project ID cannot be empty"
        exit 1
    fi
    
    echo "Linking to project: $PROJECT_ID..."
    supabase link --project-ref "$PROJECT_ID"
    echo "✅ Project linked"
fi

echo

# Step 3: Deploy schema
read -p "Step 3: Deploy database schema & RLS policies? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "Deploying schema..."
    supabase db push
    echo "✅ Schema deployed successfully!"
    echo "   - 5 tables created"
    echo "   - 20+ RLS policies enabled"
    echo "   - 11 indexes added"
fi

echo

# Step 4: Get API keys
read -p "Step 4: Display project status & API keys? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo
    echo "Project Status:"
    echo "═════════════════════════════════════════════════════════════════"
    supabase status
    echo "═════════════════════════════════════════════════════════════════"
    echo
    echo "Copy the values above and update your .env.local:"
    echo "  NEXT_PUBLIC_SUPABASE_URL=<Project URL>"
    echo "  NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>"
fi

echo

# Step 5: Final instructions
echo "╔═══════════════════════════════════════════════════════════════════════╗"
echo "║                        Setup Complete! ✅                            ║"
echo "╚═══════════════════════════════════════════════════════════════════════╝"
echo
echo "Next steps:"
echo "1. Update your .env.local with API keys"
echo "2. Restart dev server: npm run dev"
echo "3. Visit http://localhost:3000"
echo "4. Create an account and test!"
echo
