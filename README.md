# Daily Business Tracker

A lightweight web application for tracking daily business revenue, expenses, and notes with clarity and speed.

## Features

- **Daily Entry System**: Log income, expenses, notes, and partner-related information for each day
- **Dashboard**: View today's and monthly metrics with visual charts (income vs expenses, daily net)
- **History**: Browse past entries with list/calendar views and filtering options
- **Partner Management**: Tag notes to business partners
- **Clean UI**: Minimal, calm design focused on clarity

## Tech Stack

- **Frontend**: Next.js 14 with TypeScript
- **Styling**: Tailwind CSS
- **Charts**: Recharts
- **Backend**: Supabase (Firebase alternative)
- **Date Utilities**: date-fns

## Setup

1. Install dependencies:
```bash
npm install
```

2. Set up Supabase:
   - Create a Supabase project at https://supabase.com
   - Get your project URL and anon key
   - Create a `.env.local` file with:
   ```
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

3. Set up the database schema (see `supabase-schema.sql`)

4. Run the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Database Schema

The application uses the following tables:
- `users` - User accounts
- `daily_entries` - Daily income/expense entries
- `partners` - Business partners
- `partner_notes` - Notes linked to partners and entries
- `expense_items` - Future: itemized expenses (structure ready, UI to be implemented)

## MVP Status

The current implementation is an MVP with:
- ✅ Daily entry system
- ✅ Dashboard with metrics and charts
- ✅ History view with filtering
- ✅ Partner management
- ⚠️ Mock authentication (replace with Supabase Auth)
- ⚠️ Basic error handling (enhance as needed)

## Future Features

- Monthly goals & targets
- Cash flow forecast
- Export (CSV / PDF)
- Multi-currency support
- AI insights
- Mobile app version

