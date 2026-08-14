# Yardex - Enterprise Multi-Branch Truck Yard & Driver Management System

A comprehensive truck yard management system built for The Cannaland Terminal operations. Manage multiple branches, track truck entries/exits, handle driver lodging, process payments, and automate notifications.

## Features

- **Multi-Branch Management**: Manage multiple yard locations from a central dashboard
- **Feature Flags System**: Enable/disable features system-wide or per branch during development
- **Booking System**: Online, walk-in, and WhatsApp booking support
- **Truck Entry/Exit Tracking**: Real-time tracking with overstay detection
- **Driver Lodging**: Room management and booking
- **Payment Processing**: Mobile Money (MTN, Vodafone, AirtelTigo) and cash
- **Notifications**: WhatsApp (wasenderapi) and SMS (mNotify) notifications
- **Role-Based Access**: Super Admin, Branch Manager, Gate Officer, Accountant
- **Real-Time Dashboards**: Revenue, occupancy, and performance metrics
- **V2 Ready**: Prepared for ANPR/Vision AI integration

## Tech Stack

- **Frontend**: Next.js 16 (App Router), TailwindCSS, shadcn/ui
- **Backend**: Server Actions (no REST APIs)
- **Auth**: BetterAuth with RBAC
- **Database**: Prisma ORM + Neon PostgreSQL
- **Payments**: Mobile Money abstraction layer
- **Notifications**: WhatsApp (wasenderapi), SMS (mNotify), Email (Resend)

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL database (Neon recommended)
- API keys for WhatsApp, SMS, and payment providers

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd yardex
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp env.template .env
# Edit .env with your configuration
```

4. Generate Prisma client and run migrations:
```bash
npx prisma generate
npx prisma db push
```

5. (Optional) Seed the database with initial data:
```bash
npx prisma db seed
```

6. Initialize feature flags:
```bash
npm run db:seed-flags
```

7. Start the development server:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

## Project Structure

```
yardex/
├── app/                      # Next.js App Router pages
│   ├── (dashboard)/          # Protected dashboard routes
│   ├── api/                  # API routes (auth, webhooks)
│   ├── auth/                 # Authentication pages
│   ├── book/                 # Public booking portal
│   └── page.tsx              # Landing page
├── components/
│   ├── client/               # Client components (forms, tables, modals)
│   └── ui/                   # shadcn/ui components
├── lib/
│   ├── actions/              # Server actions
│   ├── services/             # Business logic (notifications, payments)
│   ├── types/                # TypeScript types
│   ├── auth.ts               # BetterAuth configuration
│   ├── constants.ts          # App constants
│   ├── db.ts                 # Prisma client
│   └── rbac.ts               # Role-based access control
├── prisma/
│   └── schema.prisma         # Database schema
└── env.template              # Environment variables template
```

## User Roles

| Role | Access |
|------|--------|
| **Super Admin** | All branches, all features, system settings |
| **Branch Manager** | Assigned branch, reports, staff management |
| **Gate Officer** | Assigned branch, entry/exit, bookings |
| **Accountant** | Assigned branch, payments, reports |

## API Endpoints

### Webhooks

- `POST /api/webhooks/whatsapp` - WhatsApp message webhook
- `POST /api/webhooks/payment` - Mobile Money callback webhook
- `GET/POST /api/auth/*` - BetterAuth endpoints

## WhatsApp Bot Commands

Drivers can interact with the system via WhatsApp:

- `BOOK` - Start a new booking
- `STATUS <ref>` - Check booking status
- `CANCEL <ref>` - Cancel a booking
- `PAY` - Confirm payment
- `HELP` - Show available commands

## Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Import to Vercel
3. Configure environment variables
4. Deploy

### Environment Variables for Production

Set all variables from `env.template` in your Vercel project settings.

### Webhook URLs

Configure these webhook URLs in your provider dashboards:

- **WhatsApp**: `https://yourdomain.com/api/webhooks/whatsapp`
- **MTN MoMo**: `https://yourdomain.com/api/webhooks/payment`
- **Vodafone Cash**: `https://yourdomain.com/api/webhooks/payment`
- **AirtelTigo**: `https://yourdomain.com/api/webhooks/payment`

## Development

### Generate Prisma Client

After schema changes:
```bash
npx prisma generate
```

### Database Migrations

```bash
npx prisma db push        # Development
npx prisma migrate dev    # Create migration
npx prisma migrate deploy # Production
```

### Linting

```bash
npm run lint
```

## V2 - Vision AI Integration (Future)

The system is prepared for ANPR (Automatic Number Plate Recognition) integration:

- `Camera` model for camera management
- `VisionEvent` model for detection events
- `PlateScanLog` for plate scan history
- Feature flag: `VISION_ENABLED=false`

When ready, the vision microservice will communicate via webhooks to the existing entry/exit system.

## License

Proprietary - The Cannaland Terminal

## Support

For support, contact the development team.
